import type {
  AspectRatio,
  DeckDocument,
  DeckLayoutLintReport,
  DeckLayoutWarning,
  DeckSlide,
  SlideLayout,
} from '../schema/types.js';

export interface LayoutDensityOptions {
  /** Override minimum body visual units required on text-only interior slides (CJK = 2, Latin/other = 1). */
  minBodyVisualUnits?: number;
  /** Override aspect ratio used for threshold selection (defaults to deck frontmatter aspect). */
  aspect?: AspectRatio;
}

/**
 * Layouts where minimal copy and generous breathing room are intentional by design.
 */
export const EXEMPT_SPARSE_DENSITY_LAYOUTS: ReadonlySet<SlideLayout> = new Set<SlideLayout>([
  'cover',
  'quote',
  'outro',
  'flashcard',
]);

const COVER_SCENE_ID_RE = /^(?:cover|title|hero|opening|intro)$/i;
const SECTION_DIVIDER_SCENE_ID_RE = /^(?:section|chapter|part|divider|interlude|break)(?:[-_\s]?\d+)?$/i;
const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;

const ASPECT_MIN_BODY_VISUAL_UNITS: Record<AspectRatio, number | null> = {
  '3:4': 60,
  '4:5': 60,
  '16:9': 60,
  '9:16': 60,
  '1:1': 50,
  article: null,
};

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]+/g, '')
    .trim();
}

/**
 * Measures visible slide body text (subtitle, paragraphs, bullets, quote text).
 * Excludes title, eyebrow, cite, and hidden speech narration so title-only or
 * narration-only slides do not mask an empty content zone.
 */
export function measureSlideBodyText(slide: DeckSlide): {
  charCount: number;
  visualUnits: number;
} {
  const parts: string[] = [];
  if (slide.subtitle) parts.push(slide.subtitle);
  if (slide.bodyParagraphs?.length) parts.push(...slide.bodyParagraphs);
  if (slide.bullets?.length) parts.push(...slide.bullets);
  if (slide.quote?.text) parts.push(slide.quote.text);

  const normalized = stripInlineMarkdown(parts.join(' '));
  let charCount = 0;
  let visualUnits = 0;

  for (const ch of normalized) {
    if (/\s/.test(ch)) continue;
    charCount += 1;
    visualUnits += CJK_CHAR_RE.test(ch) ? 2 : 1;
  }

  return { charCount, visualUnits };
}

/**
 * Lists all populated visual or structured rich components present on a slide.
 */
export function listSlideRichComponents(slide: DeckSlide): string[] {
  const rich: string[] = [];
  if (slide.imageUrl?.trim() || slide.imagePrompt?.trim()) rich.push('image');
  if (
    (slide.charts && slide.charts.some((c) => c.data && c.data.length > 0)) ||
    (slide.chart && slide.chart.data && slide.chart.data.length > 0)
  ) {
    rich.push('chart');
  }
  if (slide.grid && slide.grid.length > 0) rich.push('grid');
  if (slide.steps && slide.steps.length > 0) rich.push('steps');
  if (slide.table && (slide.table.headers.length > 0 || slide.table.rows.length > 0)) {
    rich.push('table');
  }
  if (slide.timeline && slide.timeline.length > 0) rich.push('timeline');
  if (slide.metrics && slide.metrics.length > 0) rich.push('metrics');
  if (
    slide.comparison &&
    (slide.comparison.leftItems.length > 0 ||
      slide.comparison.rightItems.length > 0 ||
      slide.comparison.leftTitle.trim().length > 0 ||
      slide.comparison.rightTitle.trim().length > 0)
  ) {
    rich.push('comparison');
  }
  if (slide.code && slide.code.code.trim().length > 0) rich.push('code');
  if (slide.diagram && slide.diagram.code.trim().length > 0) rich.push('mermaid');
  return rich;
}

export function hasRichVisualComponent(slide: DeckSlide): boolean {
  return listSlideRichComponents(slide).length > 0;
}

/**
 * Determines whether a slide is intentionally exempt from sparse interior density checks
 * (cover/title slides, pull-quote slides, outro slides, flashcards, and section dividers).
 */
export function isSparseDensityExemptSlide(slide: DeckSlide): boolean {
  if (EXEMPT_SPARSE_DENSITY_LAYOUTS.has(slide.layout)) {
    return true;
  }
  const sceneId = (slide.id || '').trim();
  if (slide.index === 0 && COVER_SCENE_ID_RE.test(sceneId)) {
    return true;
  }
  if (SECTION_DIVIDER_SCENE_ID_RE.test(sceneId)) {
    return true;
  }
  return false;
}

export function getMinBodyVisualUnitsForAspect(aspect: AspectRatio): number | null {
  return aspect in ASPECT_MIN_BODY_VISUAL_UNITS ? ASPECT_MIN_BODY_VISUAL_UNITS[aspect] : 60;
}

/**
 * Deterministic compile-time / validation check that detects sparse non-cover interior slides
 * with minimal body copy and zero rich visual/structured components.
 */
export function detectSparseSlideDensityWarnings(
  doc: DeckDocument,
  options: LayoutDensityOptions = {}
): DeckLayoutWarning[] {
  const aspect: AspectRatio = options.aspect ?? doc.frontmatter.aspect ?? '3:4';
  const minBodyVisualUnits =
    typeof options.minBodyVisualUnits === 'number'
      ? options.minBodyVisualUnits
      : getMinBodyVisualUnitsForAspect(aspect);

  if (minBodyVisualUnits === null || minBodyVisualUnits <= 0) {
    return [];
  }

  const warnings: DeckLayoutWarning[] = [];

  for (let i = 0; i < doc.slides.length; i++) {
    const slide = doc.slides[i];
    if (isSparseDensityExemptSlide(slide)) continue;
    if (hasRichVisualComponent(slide)) continue;

    const { charCount, visualUnits } = measureSlideBodyText(slide);
    if (visualUnits >= minBodyVisualUnits) continue;

    const slideIndex = typeof slide.index === 'number' ? slide.index : i;
    const slideNumber = slideIndex + 1;
    const suggestions = [
      'Add an editorial lead sentence (## ...) or expand body bullets to anchor the layout.',
      'Add a rich component (image, grid, steps, table, timeline, chart, metrics, code, or mermaid).',
      'Switch to an intentionally minimal layout (layout: quote or layout: outro) for standalone statements or dividers.',
    ];
    const message =
      `[sparse-slide-density] Slide ${slideNumber} (${aspect}, layout: ${slide.layout}) has sparse body copy ` +
      `(${visualUnits}/${minBodyVisualUnits} visual units, ${charCount} chars) and no rich components. ` +
      `Add an editorial lead sentence (## ...), add a rich component (image, grid, steps, table, timeline, chart, or metrics), ` +
      `or switch to a compact layout (quote/outro).`;

    warnings.push({
      code: 'sparse-slide-density',
      severity: 'warning',
      slideNumber,
      slideIndex,
      slideId: slide.id,
      layout: slide.layout,
      aspect,
      template: doc.frontmatter.template,
      bodyCharCount: charCount,
      bodyVisualUnits: visualUnits,
      minBodyVisualUnits,
      message,
      suggestions,
    });
  }

  return warnings;
}

export function lintDeckLayout(
  doc: DeckDocument,
  options: LayoutDensityOptions = {}
): DeckLayoutLintReport {
  const aspect: AspectRatio = options.aspect ?? doc.frontmatter.aspect ?? '3:4';
  const warnings = detectSparseSlideDensityWarnings(doc, { ...options, aspect });
  return {
    valid: warnings.length === 0,
    warningCount: warnings.length,
    slideCount: doc.slides.length,
    aspect,
    template: doc.frontmatter.template,
    warnings,
  };
}

export function formatDeckLayoutWarnings(warnings: DeckLayoutWarning[]): string {
  if (warnings.length === 0) return '';
  return warnings.map((w) => `⚠ ${w.message}`).join('\n');
}
