import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import hljs from 'highlight.js/lib/core';
import langBash from 'highlight.js/lib/languages/bash';
import langCss from 'highlight.js/lib/languages/css';
import langGo from 'highlight.js/lib/languages/go';
import langJavascript from 'highlight.js/lib/languages/javascript';
import langJson from 'highlight.js/lib/languages/json';
import langMarkdown from 'highlight.js/lib/languages/markdown';
import langPython from 'highlight.js/lib/languages/python';
import langRust from 'highlight.js/lib/languages/rust';
import langSql from 'highlight.js/lib/languages/sql';
import langSwift from 'highlight.js/lib/languages/swift';
import langTypescript from 'highlight.js/lib/languages/typescript';
import langXml from 'highlight.js/lib/languages/xml';
import langYaml from 'highlight.js/lib/languages/yaml';
import type {
  DeckDocument,
  DeckLayoutWarning,
  GridItem,
  ParsedGfmTable,
  StepItem,
  TemplateManifest,
  TimelineItem,
} from '../schema/types.js';
import { readerCss, readerScript, readerViewport } from './html-reader.js';
import { readerCitation, readerCitationElement } from './reader-citation.js';
import { composePhotoEssayPage, isPhotoEssay, photoEssayCss } from './photo-essay.js';
import { readCoverImage, readSlideImage } from './cover-image.js';
import { renderMermaidSvg } from './mermaid-svg.js';
import { renderChartSvg } from './chart-svg.js';
import { detectSparseSlideDensityWarnings } from './layout-density.js';
import { VERTICAL_SAFE_ZONE } from '../schema/video-storyboard.js';

hljs.registerLanguage('typescript', langTypescript);
hljs.registerLanguage('ts', langTypescript);
hljs.registerLanguage('javascript', langJavascript);
hljs.registerLanguage('js', langJavascript);
hljs.registerLanguage('python', langPython);
hljs.registerLanguage('py', langPython);
hljs.registerLanguage('bash', langBash);
hljs.registerLanguage('sh', langBash);
hljs.registerLanguage('zsh', langBash);
hljs.registerLanguage('json', langJson);
hljs.registerLanguage('css', langCss);
hljs.registerLanguage('xml', langXml);
hljs.registerLanguage('html', langXml);
hljs.registerLanguage('yaml', langYaml);
hljs.registerLanguage('yml', langYaml);
hljs.registerLanguage('sql', langSql);
hljs.registerLanguage('go', langGo);
hljs.registerLanguage('rust', langRust);
hljs.registerLanguage('swift', langSwift);
hljs.registerLanguage('markdown', langMarkdown);

function escapeHtmlBasic(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function highlightCodeHtml(code: string, lang?: string): string {
  try {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtmlBasic(code);
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function getTemplatesRootDir(): string {
  // Works both from src/renderer/ (tsx) and dist/ (tsup bundle)
  const fromDist = path.resolve(__dirname, '../templates');
  const fromSrc = path.resolve(__dirname, '../../templates');
  return __dirname.endsWith('dist') ? fromDist : fromSrc;
}

export async function listTemplates(customDir?: string): Promise<TemplateManifest[]> {
  const root = customDir || getTemplatesRootDir();
  const entries = await fs.readdir(root, { withFileTypes: true });
  const manifests: TemplateManifest[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const manifestPath = path.join(root, entry.name, 'manifest.json');
    try {
      const raw = await fs.readFile(manifestPath, 'utf8');
      manifests.push(JSON.parse(raw) as TemplateManifest);
    } catch {
      // ignore folders without manifest.json
    }
  }

  return manifests.sort((a, b) => a.id.localeCompare(b.id));
}

export async function loadTemplateBundle(
  templateId: string,
  customDir?: string
): Promise<{ manifest: TemplateManifest; htmlSource: string }> {
  const root = customDir || getTemplatesRootDir();
  const dir = path.join(root, templateId);
  const [manifestRaw, htmlSource] = await Promise.all([
    fs.readFile(path.join(dir, 'manifest.json'), 'utf8'),
    fs.readFile(path.join(dir, 'template.html'), 'utf8'),
  ]);
  return {
    manifest: JSON.parse(manifestRaw) as TemplateManifest,
    htmlSource,
  };
}

export interface CompileHtmlOptions {
  editable?: boolean;
  standaloneReader?: boolean;
  singleSlideIndex?: number;
  customTemplatesDir?: string;
  /** Enables video-stage layout guards (e.g., 9:16 social HUD safe-zone padding). */
  videoMode?: boolean;
  /** Injects a frosted-pill burned-in subtitle overlay controlled by window.aimakeSetSubtitle(text). */
  burnSubtitles?: boolean;
  /** Hides template-embedded .speech-caption blocks (used when subtitles are burned in or placed on a CapCut track). */
  suppressSpeechCaption?: boolean;
  /** Renders a translucent 9:16 safe-zone guide frame (for preview/QA debugging). */
  showSafeZoneGuide?: boolean;
  /** Optional callback invoked for each non-breaking layout warning emitted at compile time. */
  onWarning?: (warning: DeckLayoutWarning) => void;
}

const ASPECT_DIMENSIONS: Record<string, [number, number]> = {
  '16:9': [1920, 1080],
  '3:4': [1080, 1440],
  '9:16': [1080, 1920],
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
};

/**
 * Compiles a DeckDocument + single-file parametric template.html into a self-contained HTML string.
 * Injects locale-aware typography rules (JP strict kinsoku, KR keep-all Pretendard, EN auto-fit)
 * and optional WYSIWYG [data-editable] bridge for Aimake Studio.
 */
function renderTableHtml(table: ParsedGfmTable): string {
  const alignStyle = (align?: 'left' | 'center' | 'right') =>
    align === 'center' ? ' style="text-align:center"' : align === 'right' ? ' style="text-align:right"' : ' style="text-align:left"';

  const ths = table.headers.map((h, i) => `<th${alignStyle(table.alignments?.[i])}>${escapeHtmlBasic(h)}</th>`).join('');
  const trs = table.rows.map((row) => {
    const tds = row.map((cell, i) => `<td${alignStyle(table.alignments?.[i])}>${escapeHtmlBasic(cell)}</td>`).join('');
    return `<tr>${tds}</tr>`;
  }).join('');

  return `
<div class="aimake-table-box">
  <table class="aimake-table">
    <thead><tr>${ths}</tr></thead>
    <tbody>${trs}</tbody>
  </table>
</div>`.trim();
}

function renderStepsHtml(steps: StepItem[]): string {
  const items = steps.map((s) => `
    <div class="aimake-step-item">
      <div class="aimake-step-badge">${escapeHtmlBasic(s.step)}</div>
      <div class="aimake-step-body">
        <div class="aimake-step-title">${escapeHtmlBasic(s.title)}</div>
        ${s.desc ? `<div class="aimake-step-desc">${escapeHtmlBasic(s.desc)}</div>` : ''}
      </div>
    </div>
  `).join('');

  return `<div class="aimake-steps-box">${items}</div>`.trim();
}

function renderTimelineHtml(timeline: TimelineItem[]): string {
  const items = timeline.map((t) => `
    <div class="aimake-timeline-item">
      <div class="aimake-timeline-marker"></div>
      <div class="aimake-timeline-time">${escapeHtmlBasic(t.time)}</div>
      <div class="aimake-timeline-event">${escapeHtmlBasic(t.event)}</div>
      ${t.detail ? `<div class="aimake-timeline-detail">${escapeHtmlBasic(t.detail)}</div>` : ''}
    </div>
  `).join('');

  return `<div class="aimake-timeline-box">${items}</div>`.trim();
}

function renderGridHtml(grid: GridItem[]): string {
  const items = grid.map((g) => `
    <div class="aimake-grid-card">
      <div class="aimake-grid-head">
        <span class="aimake-grid-title">${escapeHtmlBasic(g.title)}</span>
        ${g.tag ? `<span class="aimake-grid-tag">${escapeHtmlBasic(g.tag)}</span>` : ''}
      </div>
      <div class="aimake-grid-content">${escapeHtmlBasic(g.content)}</div>
    </div>
  `).join('');

  return `<div class="aimake-grid-box">${items}</div>`.trim();
}

export async function compileDeckToHtml(
  doc: DeckDocument,
  options: CompileHtmlOptions = {}
): Promise<{ html: string; manifest: TemplateManifest; warnings: DeckLayoutWarning[] }> {
  const safeOptions: CompileHtmlOptions =
    typeof options === 'object' && options !== null ? options : {};
  const { manifest, htmlSource } = await loadTemplateBundle(
    doc.frontmatter.template,
    safeOptions.customTemplatesDir
  );

  const overrideDims =
    doc.frontmatter.aspect && doc.frontmatter.aspect !== manifest.aspect
      ? ASPECT_DIMENSIONS[doc.frontmatter.aspect]
      : undefined;
  const effectiveW = overrideDims ? overrideDims[0] : manifest.width;
  const effectiveH = overrideDims ? overrideDims[1] : manifest.height;
  const effectiveManifest: TemplateManifest = overrideDims
    ? {
        ...manifest,
        aspect: doc.frontmatter.aspect || manifest.aspect,
        width: effectiveW,
        height: effectiveH,
      }
    : manifest;

  const highlightedCodeMap: Record<number, string> = {};
  const diagramSvgMap: Record<number, string> = {};
  const chartSvgMap: Record<number, string[]> = {};
  const tableHtmlMap: Record<number, string> = {};
  const stepsHtmlMap: Record<number, string> = {};
  const timelineHtmlMap: Record<number, string> = {};
  const gridHtmlMap: Record<number, string> = {};
  const coverImages: Record<number, string> = {};
  const figureImages: Record<number, string> = {};
  const photoEssay = isPhotoEssay(doc.frontmatter.edition, manifest.id, doc.frontmatter.aspect);

  await Promise.all(doc.slides.map(async (s, idx) => {
    if (s.code) {
      highlightedCodeMap[idx] = highlightCodeHtml(s.code.code, s.code.lang);
    }
    if (s.diagram) {
      diagramSvgMap[idx] = renderMermaidSvg(s.diagram.code, { aspect: doc.frontmatter.aspect });
    }
    const charts = s.charts ?? (s.chart ? [s.chart] : []);
    if (charts.length) {
      chartSvgMap[idx] = charts.map((chart, chartIndex) => renderChartSvg(chart, {
        isDark: Boolean(effectiveManifest.tags?.includes('dark') || doc.frontmatter.template.includes('dark')),
        accentColor: doc.frontmatter.accentColor,
        idPrefix: `chart-${idx}-${chartIndex}`,
      }));
    }
    if (s.table) {
      tableHtmlMap[idx] = renderTableHtml(s.table);
    }
    if (s.steps && s.steps.length > 0) {
      stepsHtmlMap[idx] = renderStepsHtml(s.steps);
    }
    if (s.timeline && s.timeline.length > 0) {
      timelineHtmlMap[idx] = renderTimelineHtml(s.timeline);
    }
    if (s.grid && s.grid.length > 0) {
      gridHtmlMap[idx] = renderGridHtml(s.grid);
    }
    const cover = await readCoverImage(doc, s);
    if (cover) coverImages[idx] = cover;
    else if (s.imageUrl) {
      const photo = await readSlideImage(doc, s);
      if (photo) figureImages[idx] = photo;
    }
  }));

  const citations = doc.slides.map(slide => readerCitation(slide.cite, slide.citeLabel, doc.frontmatter.locale));
  const slides = doc.slides.map((slide, index) => {
    const reference = citations[index];
    return reference ? { ...slide, cite: reference.href || reference.text, citeLabel: reference.text } : slide;
  });
  const payload = {
    deck: { frontmatter: doc.frontmatter, slides },
    manifest: effectiveManifest,
    options: {
      editable: Boolean(options.editable),
      singleSlideIndex: options.singleSlideIndex ?? null,
    },
    enhancements: {
      citations,
      highlightedCodeMap,
      diagramSvgMap,
      chartSvgMap,
      tableHtmlMap,
      stepsHtmlMap,
      timelineHtmlMap,
      gridHtmlMap,
      coverImages,
      figureImages,
    },
  };

  const isPortrait = effectiveH > effectiveW;
  const verticalLeftClearPx = 48;
  const verticalSubtitleBottomPx = VERTICAL_SAFE_ZONE.height - VERTICAL_SAFE_ZONE.subtitleBandBottomPx;
  const isVertical9x16 =
    (effectiveW === VERTICAL_SAFE_ZONE.width && effectiveH === VERTICAL_SAFE_ZONE.height) ||
    doc.frontmatter.aspect === '9:16';
  const isDarkTheme = Boolean(
    effectiveManifest.tags?.includes('dark') ||
      doc.frontmatter.template.includes('dark') ||
      doc.frontmatter.template.includes('neon')
  );
  const aspectOverrideCss = overrideDims
    ? `\n  .aimake-slide { width: ${effectiveW}px !important; height: ${effectiveH}px !important; }`
    : '';
  const portraitOverrideCss = isPortrait
    ? `\n  .compare-grid { grid-template-columns: 1fr !important; }`
    : '';
  const verticalSafeZoneCss =
    options.videoMode && isVertical9x16
      ? `
  .aimake-slide {
    --aimake-safe-top: ${VERTICAL_SAFE_ZONE.topClearPx}px;
    --aimake-safe-bottom: ${VERTICAL_SAFE_ZONE.bottomClearPx}px;
    --aimake-safe-right: ${VERTICAL_SAFE_ZONE.rightClearPx}px;
    --aimake-safe-left: ${verticalLeftClearPx}px;
    padding-top: max(var(--slide-pad-top, 72px), ${VERTICAL_SAFE_ZONE.topClearPx}px) !important;
    padding-bottom: max(var(--slide-pad-bottom, 72px), ${VERTICAL_SAFE_ZONE.bottomClearPx}px) !important;
    padding-right: max(var(--slide-pad-right, 64px), ${VERTICAL_SAFE_ZONE.rightClearPx}px) !important;
    padding-left: max(var(--slide-pad-left, 48px), ${verticalLeftClearPx}px) !important;
    box-sizing: border-box !important;
  }`
      : '';
  const suppressSpeechCaptionCss =
    options.burnSubtitles || options.suppressSpeechCaption
      ? `
  .aimake-slide .speech-caption {
    display: none !important;
  }`
      : '';
  const subtitleOverlayCss = options.burnSubtitles
    ? `
  .aimake-subtitle-stage {
    position: fixed;
    left: 0;
    right: 0;
    bottom: ${isVertical9x16 ? verticalSubtitleBottomPx : 48}px;
    padding: 0 ${isVertical9x16 ? VERTICAL_SAFE_ZONE.rightClearPx : 96}px 0 ${isVertical9x16 ? verticalLeftClearPx : 96}px;
    display: flex;
    justify-content: center;
    pointer-events: none;
    z-index: 9990;
    box-sizing: border-box;
  }
  .aimake-subtitle-pill {
    display: inline-block;
    max-width: ${isVertical9x16 ? 920 : 1480}px;
    padding: ${isVertical9x16 ? '16px 28px' : '14px 30px'};
    border-radius: 999px;
    background: ${isDarkTheme ? 'rgba(15, 17, 23, 0.78)' : 'rgba(247, 246, 242, 0.88)'};
    color: ${isDarkTheme ? '#F8FAFC' : '#111318'};
    border: 1px solid ${isDarkTheme ? 'rgba(255, 255, 255, 0.16)' : 'rgba(17, 19, 24, 0.12)'};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, ${isDarkTheme ? '0.32' : '0.12'});
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", "Inter", sans-serif;
    font-size: ${isVertical9x16 ? '34px' : '30px'};
    font-weight: 600;
    line-height: 1.38;
    letter-spacing: 0.01em;
    text-align: center;
    white-space: pre-wrap;
    opacity: 0;
    transition: none;
  }
  .aimake-subtitle-pill.is-visible {
    opacity: 1;
  }`
    : '';
  const safeZoneGuideCss =
    options.showSafeZoneGuide && isVertical9x16
      ? `
  .aimake-safe-zone-guide {
    position: fixed;
    top: ${VERTICAL_SAFE_ZONE.topClearPx}px;
    bottom: ${VERTICAL_SAFE_ZONE.bottomClearPx}px;
    left: ${verticalLeftClearPx}px;
    right: ${VERTICAL_SAFE_ZONE.rightClearPx}px;
    border: 2px dashed rgba(244, 63, 94, 0.55);
    border-radius: 16px;
    pointer-events: none;
    z-index: 9980;
    box-sizing: border-box;
  }
  .aimake-safe-zone-badge {
    position: absolute;
    top: 10px;
    left: 12px;
    padding: 4px 10px;
    border-radius: 6px;
    background: rgba(244, 63, 94, 0.85);
    color: #ffffff;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.04em;
  }`
      : '';

  const localeCss = `
<style id="aimake-locale-typography">
  [lang="ja"], [lang="ja"] * {
    line-break: strict;
    word-break: normal;
    overflow-wrap: anywhere;
  }
  [lang="ko"], [lang="ko"] * {
    word-break: keep-all;
    overflow-wrap: break-word;
  }
  [lang="en"], [lang="es"] {
    hyphens: none;
    overflow-wrap: break-word;
  }
  [data-editable="true"]:hover {
    outline: 2px dashed rgba(43, 107, 230, 0.65);
    outline-offset: 4px;
    cursor: text;
  }
  [data-editable="true"]:focus {
    outline: 2px solid #2B6BE6;
    outline-offset: 4px;
    background: rgba(43, 107, 230, 0.08);
    border-radius: 4px;
  }
  /* Offline Highlight.js syntax colors on dark .code-box containers */
  .code-box .hljs-keyword, .code-box .hljs-selector-tag { color: #c084fc; font-weight: 600; }
  .code-box .hljs-string, .code-box .hljs-attr, .code-box .hljs-template-tag { color: #86efac; }
  .code-box .hljs-number, .code-box .hljs-literal, .code-box .hljs-built_in { color: #fbbf24; }
  .code-box .hljs-title, .code-box .hljs-function, .code-box .hljs-section { color: #60a5fa; font-weight: 600; }
  .code-box .hljs-comment, .code-box .hljs-quote { color: #94a3b8; font-style: italic; }
  .code-box .hljs-variable, .code-box .hljs-params { color: #f8fafc; }
  /* Offline Mermaid SVG container */
  .aimake-diagram-box {
    margin-top: 8px;
    padding: 20px 24px;
    border-radius: var(--radius, 14px);
    background: var(--surface, #ffffff);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.1));
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .aimake-mermaid-svg {
    width: 100%;
    max-height: 520px;
    height: auto;
    display: block;
  }
  .aimake-mermaid-fallback {
    width: 100%;
    font-family: var(--mono, ui-monospace, monospace);
  }
  .aimake-mermaid-head {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 700;
    color: var(--accent, #18181b);
    margin-bottom: 10px;
  }
  .aimake-mermaid-code {
    margin: 0;
    font-size: 17px;
    line-height: 1.5;
    color: var(--ink, #141413);
    white-space: pre-wrap;
  }
  .aimake-local-figure { min-height: 0; margin: 0.5em 0; max-width: 100%; }
  .aimake-local-figure img { display: block; width: auto; height: auto; max-width: 100%; max-height: ${Math.round(effectiveH * 0.27)}px; object-fit: contain; }
  .aimake-local-figure figcaption { font-size: 0.69em; margin-top: 0.3em; opacity: 0.78; }
  /* Offline Vector Charts */
  .aimake-chart-box {
    margin-top: 10px;
    padding: 18px 22px;
    border-radius: var(--radius, 14px);
    background: var(--surface, #ffffff);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.1));
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  .aimake-chart-svg {
    width: 100%;
    max-height: 480px;
    height: auto;
    display: block;
  }
  .aimake-chart-grid {
    display: grid;
    grid-template-columns: repeat(var(--chart-columns), minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
    gap: 12px;
    min-height: 0;
    margin-top: 10px;
  }
  .aimake-chart-grid .aimake-chart-box {
    margin-top: 0;
    padding: 8px 10px;
  }
  .aimake-chart-grid .aimake-chart-svg { max-height: 100%; }
  /* GFM Table */
  .aimake-table-box {
    margin-top: 10px;
    width: 100%;
    overflow-x: auto;
    border-radius: var(--radius, 10px);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.1));
    background: var(--surface, #ffffff);
  }
  .aimake-table {
    width: 100%;
    border-collapse: collapse;
    font-size: calc(21px * var(--content-scale, 1));
    line-height: 1.48;
    text-align: left;
  }
  .aimake-table th {
    background: var(--accent-soft, rgba(59, 130, 246, 0.08));
    font-weight: 700;
    color: var(--ink, #141413);
    padding: 18px 20px;
    border-bottom: 2px solid var(--border, rgba(0, 0, 0, 0.1));
  }
  .aimake-table td {
    padding: 17px 20px;
    color: var(--ink, #141413);
    border-bottom: 1px solid var(--border, rgba(0, 0, 0, 0.06));
  }
  .aimake-table tr:last-child td {
    border-bottom: none;
  }
  /* Steps Flow */
  .aimake-steps-box {
    margin-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 18px;
    width: 100%;
  }
  .aimake-step-item {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    padding: 24px 26px;
    border-radius: var(--radius, 12px);
    background: var(--surface, #ffffff);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.08));
  }
  .aimake-step-badge {
    background: var(--accent, #3B82F6);
    color: #ffffff;
    font-size: calc(18px * var(--content-scale, 1));
    font-weight: 700;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 2px;
  }
  .aimake-step-body {
    flex: 1;
  }
  .aimake-step-title {
    font-size: calc(25px * var(--content-scale, 1));
    font-weight: 700;
    line-height: 1.32;
    color: var(--ink, #141413);
  }
  .aimake-step-desc {
    font-size: calc(20px * var(--content-scale, 1));
    line-height: 1.55;
    color: var(--muted, #64748B);
    margin-top: 8px;
  }
  /* Timeline */
  .aimake-timeline-box {
    margin-top: 18px;
    position: relative;
    padding-left: 34px;
    border-left: 3px solid var(--accent, #3B82F6);
    display: flex;
    flex-direction: column;
    gap: 24px;
    width: 100%;
  }
  .aimake-timeline-item {
    position: relative;
    padding: 20px 24px;
    border-radius: var(--radius, 12px);
    background: var(--surface, #ffffff);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.08));
  }
  .aimake-timeline-marker {
    position: absolute;
    left: -44px;
    top: 26px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--accent, #3B82F6);
    border: 3px solid var(--bg, #ffffff);
  }
  .aimake-timeline-time {
    font-family: var(--mono, ui-monospace, monospace);
    font-size: calc(17px * var(--content-scale, 1));
    font-weight: 700;
    letter-spacing: 0.04em;
    color: var(--accent, #3B82F6);
    margin-bottom: 6px;
  }
  .aimake-timeline-event {
    font-size: calc(25px * var(--content-scale, 1));
    font-weight: 700;
    line-height: 1.32;
    color: var(--ink, #141413);
  }
  .aimake-timeline-detail {
    font-size: calc(20px * var(--content-scale, 1));
    line-height: 1.55;
    color: var(--muted, #64748B);
    margin-top: 8px;
  }
  /* Bento Grid */
  .aimake-grid-box {
    margin-top: 14px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
    width: 100%;
  }
  .aimake-grid-card {
    padding: 24px 24px;
    border-radius: var(--radius, 12px);
    background: var(--surface, #ffffff);
    border: var(--bw, 1px) solid var(--border, rgba(0, 0, 0, 0.08));
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .aimake-grid-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .aimake-grid-title {
    font-size: calc(23px * var(--content-scale, 1));
    font-weight: 700;
    line-height: 1.3;
    color: var(--ink, #141413);
  }
  .aimake-grid-tag {
    font-size: calc(15px * var(--content-scale, 1));
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 99px;
    background: var(--accent-soft, rgba(59, 130, 246, 0.1));
    color: var(--accent, #3B82F6);
    flex-shrink: 0;
  }
  .aimake-grid-content {
    font-size: calc(19px * var(--content-scale, 1));
    color: var(--muted, #64748B);
    line-height: 1.55;
  }
  html, body {
    background: transparent !important;
  }${aspectOverrideCss}${portraitOverrideCss}${verticalSafeZoneCss}${suppressSpeechCaptionCss}${subtitleOverlayCss}${safeZoneGuideCss}
  ${photoEssay ? photoEssayCss : ''}
</style>`;

  const bootstrapScript = `
<script id="aimake-bootstrap">
  window.__AIMAKE_PAYLOAD__ = ${JSON.stringify(payload).replace(/<\//g, '<\\/')};
  window.addEventListener('DOMContentLoaded', () => {
    if (typeof window.renderDeck === 'function') {
      window.renderDeck(window.__AIMAKE_PAYLOAD__.deck, window.__AIMAKE_PAYLOAD__.options);
    }
    ${options.burnSubtitles ? `
    (() => {
      let stage = document.getElementById('aimake-subtitle-stage');
      if (!stage) {
        stage = document.createElement('div');
        stage.id = 'aimake-subtitle-stage';
        stage.className = 'aimake-subtitle-stage';
        const pill = document.createElement('div');
        pill.id = 'aimake-subtitle-pill';
        pill.className = 'aimake-subtitle-pill';
        stage.appendChild(pill);
        document.body.appendChild(stage);
      }
      window.aimakeSetSubtitle = (text) => {
        const pill = document.getElementById('aimake-subtitle-pill');
        if (!pill) return;
        const clean = typeof text === 'string' ? text.trim() : '';
        if (clean) {
          pill.textContent = clean;
          pill.classList.add('is-visible');
        } else {
          pill.textContent = '';
          pill.classList.remove('is-visible');
        }
      };
    })();
    ` : ''}
    ${options.showSafeZoneGuide && isVertical9x16 ? `
    (() => {
      if (!document.querySelector('.aimake-safe-zone-guide')) {
        const guide = document.createElement('div');
        guide.className = 'aimake-safe-zone-guide';
        const badge = document.createElement('span');
        badge.className = 'aimake-safe-zone-badge';
        badge.textContent = '9:16 SAFE ZONE (y: ${VERTICAL_SAFE_ZONE.topClearPx}–${VERTICAL_SAFE_ZONE.height - VERTICAL_SAFE_ZONE.bottomClearPx})';
        guide.appendChild(badge);
        document.body.appendChild(guide);
      }
    })();
    ` : ''}
    ${photoEssay ? 'const composePhotoEssayPage = ' + composePhotoEssayPage.toString() + ';' : ''}
    const readerCitationElement = ${readerCitationElement.toString()};
    const enh = window.__AIMAKE_PAYLOAD__.enhancements || {};
    const slideEls = document.querySelectorAll('.aimake-slide');
    slideEls.forEach((slideEl, domIdx) => {
      const targetIdx = window.__AIMAKE_PAYLOAD__.options.singleSlideIndex !== null
        ? window.__AIMAKE_PAYLOAD__.options.singleSlideIndex
        : domIdx;
      const slide = window.__AIMAKE_PAYLOAD__.deck.slides[targetIdx];
      const source = slideEl.querySelector('.footer-bar > span');
      const reference = enh.citations[targetIdx];
      if (source && reference) source.replaceChildren(readerCitationElement(reference));
      ${photoEssay ? `
      composePhotoEssayPage(slideEl, enh.figureImages[targetIdx], slide.imagePrompt, slide.imagePlacement);
      ` : `
      if (enh.figureImages[targetIdx]) {
        const figure = document.createElement('figure');
        figure.className = 'aimake-local-figure';
        const image = document.createElement('img');
        image.src = enh.figureImages[targetIdx];
        image.alt = slide.imagePrompt || '';
        figure.append(image);
        if (image.alt) {
          const caption = document.createElement('figcaption');
          caption.textContent = image.alt;
          figure.append(caption);
        }
        (slideEl.querySelector('.content-zone') || slideEl).append(figure);
      }
      `}
      const hlHtml = enh.highlightedCodeMap && enh.highlightedCodeMap[targetIdx];
      if (hlHtml) {
        const codeBox = slideEl.querySelector('.code-box');
        if (codeBox) codeBox.innerHTML = hlHtml;
      }
      const diagSvg = enh.diagramSvgMap && enh.diagramSvgMap[targetIdx];
      if (diagSvg && !slideEl.querySelector('.aimake-diagram-box')) {
        const box = document.createElement('div');
        box.className = 'aimake-diagram-box';
        box.innerHTML = diagSvg;
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        zone.appendChild(box);
      }
      const chartSvgs = enh.chartSvgMap[targetIdx];
      if (chartSvgs?.length && !slideEl.querySelector('.aimake-chart-box')) {
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        let chartContainer = zone;
        if (chartSvgs.length > 1) {
          const grid = document.createElement('div');
          grid.className = 'aimake-chart-grid';
          const columns = Math.min(chartSvgs.length, Math.ceil(Math.sqrt(chartSvgs.length * ${effectiveW / effectiveH})));
          grid.style.setProperty('--chart-columns', columns);
          zone.appendChild(grid);
          chartContainer = grid;
        }
        for (const svg of chartSvgs) {
          const box = document.createElement('div');
          box.className = 'aimake-chart-box';
          box.innerHTML = svg;
          chartContainer.appendChild(box);
        }
      }
      const tableHtml = enh.tableHtmlMap && enh.tableHtmlMap[targetIdx];
      if (tableHtml && !slideEl.querySelector('.aimake-table-box')) {
        const box = document.createElement('div');
        box.innerHTML = tableHtml;
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        if (box.firstElementChild) zone.appendChild(box.firstElementChild);
      }
      const stepsHtml = enh.stepsHtmlMap && enh.stepsHtmlMap[targetIdx];
      if (stepsHtml && !slideEl.querySelector('.aimake-steps-box')) {
        const box = document.createElement('div');
        box.innerHTML = stepsHtml;
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        if (box.firstElementChild) zone.appendChild(box.firstElementChild);
      }
      const timelineHtml = enh.timelineHtmlMap && enh.timelineHtmlMap[targetIdx];
      if (timelineHtml && !slideEl.querySelector('.aimake-timeline-box')) {
        const box = document.createElement('div');
        box.innerHTML = timelineHtml;
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        if (box.firstElementChild) zone.appendChild(box.firstElementChild);
      }
      const gridHtml = enh.gridHtmlMap && enh.gridHtmlMap[targetIdx];
      if (gridHtml && !slideEl.querySelector('.aimake-grid-box')) {
        const box = document.createElement('div');
        box.innerHTML = gridHtml;
        const zone = slideEl.querySelector('.content-zone') || slideEl;
        if (box.firstElementChild) zone.appendChild(box.firstElementChild);
      }
    });
    if (window.__AIMAKE_PAYLOAD__.options.editable || window.self !== window.top) {
      let zoomMode = 'fit';
      let lastScale = -1;
      let rafId = 0;
      const fitStage = () => {
        if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(rafId);
        rafId = (typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : function(fn) { return setTimeout(fn, 16); })(() => {
          const availW = document.documentElement.clientWidth || window.innerWidth;
          const availH = document.documentElement.clientHeight || window.innerHeight;
          const root = document.getElementById('aimake-deck-root');
          if (!root || availW < 100 || availH < 100) return;
          let scale = 1;
          if (zoomMode === 'fit') {
            const scaleW = (availW - 44) / ${effectiveW};
            const scaleH = (availH - 44) / ${effectiveH};
            scale = Math.max(0.18, Math.min(1, scaleW, scaleH));
          } else {
            scale = Number(zoomMode) || 1;
          }
          if (Math.abs(scale - lastScale) > 0.003) {
            lastScale = scale;
            root.style.zoom = String(scale.toFixed(3));
          }
        });
      };
      fitStage();
      window.addEventListener('resize', fitStage);
      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(fitStage).observe(document.documentElement);
      }
      window.addEventListener('message', (ev) => {
        if (ev.data && ev.data.type === 'aimake:zoom') {
          zoomMode = ev.data.mode || 'fit';
          fitStage();
        }
      });
      window.addEventListener('keydown', (e) => {
        const target = e.target;
        const isEditing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (isEditing) return;
        if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'ArrowUp') {
          e.preventDefault();
          window.parent.postMessage({ type: 'aimake:nav', action: 'prev' }, '*');
        } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === ' ') {
          e.preventDefault();
          window.parent.postMessage({ type: 'aimake:nav', action: 'next' }, '*');
        } else if (e.key === 'Escape') {
          e.preventDefault();
          window.parent.postMessage({ type: 'aimake:nav', action: 'escape' }, '*');
        } else if (e.key.toLowerCase() === 'f') {
          e.preventDefault();
          window.parent.postMessage({ type: 'aimake:nav', action: 'fullscreen' }, '*');
        }
      });
    }
    if (window.__AIMAKE_PAYLOAD__.options.editable) {
      document.querySelectorAll('[data-editable="true"]').forEach((el) => {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
        el.addEventListener('blur', () => {
          const slideIndex = Number(el.getAttribute('data-slide-index') || '0');
          const field = el.getAttribute('data-field') || '';
          const value = (el.innerText || '').trim();
          window.parent.postMessage({
            type: 'aimake:edit',
            slideIndex,
            field,
            value
          }, '*');
        });
      });
    }
  });
</script>`;

  let finalHtml = htmlSource.replace(
    /<html([^>]*)>/i,
    (_match, attrs) => {
      const cleanedAttrs = attrs.replace(/\s*\blang=(['"])[^'"]*\1/gi, '');
      return `<html${cleanedAttrs} lang="${doc.frontmatter.locale}">`;
    }
  );
  if (options.standaloneReader) {
    const title = escapeHtmlBasic(doc.frontmatter.title);
    finalHtml = finalHtml.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`);
  }
  const reader = options.standaloneReader
    ? `${readerViewport}<style>${readerCss}</style><script>${readerScript}</script>`
    : '';
  if (finalHtml.includes('</head>')) {
    finalHtml = finalHtml.replace('</head>', () => `${localeCss}\n${bootstrapScript}\n${reader}\n</head>`);
  } else {
    finalHtml = `${localeCss}\n${bootstrapScript}\n${reader}\n${finalHtml}`;
  }

  const allWarnings = detectSparseSlideDensityWarnings(doc, {
    aspect: doc.frontmatter.aspect || effectiveManifest.aspect,
  });
  const warnings =
    typeof safeOptions.singleSlideIndex === 'number'
      ? allWarnings.filter((w) => w.slideIndex === safeOptions.singleSlideIndex)
      : allWarnings;
  if (typeof safeOptions.onWarning === 'function') {
    for (const warning of warnings) {
      safeOptions.onWarning(warning);
    }
  }

  return { html: finalHtml, manifest: effectiveManifest, warnings };
}
