import fs from 'node:fs/promises';
import path from 'node:path';
import type { DeckDocument, DeckSlide, MetricItem } from '../schema/types.js';

export type PromoTheme =
  | 'editorial_light'
  | 'editorial_ivory'
  | 'apple_light'
  | 'clean_blue'
  | 'warm_paper'
  | 'warm_cream'
  | 'warm_indigo'
  | 'studio_dark'
  | 'dark_cinema'
  | 'linear_noir';

export type PromoStyle = 'cinema' | 'editorial' | 'bento' | 'explainer';

export type PromoSceneKind =
  | 'kinetic_hook'
  | 'screenshot_stage'
  | 'dual_stage'
  | 'metrics_evidence'
  | 'cta_close';

export interface PromoStoryboardMetric {
  target: number;
  unit?: string;
  title: string;
  desc?: string;
}

export interface PromoStoryboardCameraKey {
  t: number;
  scale: number;
  focus: [number, number];
  ease?: string;
}

export interface PromoStoryboardScene {
  start: number;
  end: number;
  kind: PromoSceneKind;
  dark?: boolean;
  transition?: string;
  eyebrow?: string;
  headline?: string;
  headline2?: string;
  subtitle?: string;
  image?: string;
  url?: string;
  footer?: string;
  camera?: PromoStoryboardCameraKey[];
  metrics?: PromoStoryboardMetric[];
  pills?: string[];
}

export interface PromoStoryboardV1 {
  schema: 'promo-storyboard/v1';
  product: string;
  brand_wordmark?: string;
  theme: PromoTheme;
  style: PromoStyle;
  duration_sec: number;
  scenes: PromoStoryboardScene[];
}

export interface StoryboardExportOptions {
  productSlug?: string;
  secondsPerSlide?: number;
  slideDurationsMs?: number[];
  url?: string;
}

function toProductSlug(raw: string): string {
  const ascii = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'aimake-deck';
}

function inferTheme(template: string): PromoTheme {
  const lower = (template || '').toLowerCase();
  if (lower.includes('noir') || lower.includes('linear')) {
    return 'linear_noir';
  }
  if (lower.includes('dark') || lower.includes('neon') || lower.includes('cinema')) {
    return 'studio_dark';
  }
  if (lower.includes('ivory')) {
    return 'editorial_ivory';
  }
  if (lower.includes('apple') || lower.includes('bento')) {
    return 'apple_light';
  }
  if (lower.includes('paper') || lower.includes('warm') || lower.includes('cream')) {
    return 'warm_paper';
  }
  if (lower.includes('blue') || lower.includes('tech')) {
    return 'clean_blue';
  }
  return 'editorial_light';
}

function inferStyle(template: string): PromoStyle {
  const lower = (template || '').toLowerCase();
  if (lower.includes('bento') || lower.includes('apple')) return 'bento';
  if (lower.includes('cinema')) return 'cinema';
  if (lower.includes('swiss') || lower.includes('editorial') || lower.includes('paper')) {
    return 'editorial';
  }
  return 'explainer';
}

function parseMetricItem(item: MetricItem): PromoStoryboardMetric {
  const cleaned = item.value.replace(/,/g, '').trim();
  const match = cleaned.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (match) {
    const prefix = match[1].trim();
    const num = Number(match[2]);
    const suffix = match[3].trim();
    const unit = [prefix, suffix].filter(Boolean).join('') || undefined;
    return {
      target: Number.isFinite(num) ? num : 0,
      ...(unit ? { unit } : {}),
      title: item.label,
      ...(item.delta ? { desc: item.delta } : {}),
    };
  }
  return {
    target: 0,
    unit: item.value,
    title: item.label,
    ...(item.delta ? { desc: item.delta } : {}),
  };
}

function inferSceneKind(slide: DeckSlide, index: number, total: number): PromoSceneKind {
  if (index === 0 || slide.layout === 'cover') return 'kinetic_hook';
  if ((index === total - 1 && total > 1) || slide.layout === 'outro') return 'cta_close';
  if (slide.metrics.length > 0 || slide.layout === 'metrics') return 'metrics_evidence';
  if (slide.comparison || slide.layout === 'comparison') return 'dual_stage';
  return 'screenshot_stage';
}

function roundSec(value: number): number {
  return Math.round(value * 100) / 100;
}

export function compileDeckToStoryboardV1(
  doc: DeckDocument,
  options?: StoryboardExportOptions
): PromoStoryboardV1 {
  const defaultSec = Math.max(
    1,
    options?.secondsPerSlide ?? doc.frontmatter.secondsPerSlide ?? 4
  );
  const theme = inferTheme(doc.frontmatter.template);
  const style = inferStyle(doc.frontmatter.template);
  const darkDefault =
    theme === 'studio_dark' || theme === 'dark_cinema' || theme === 'linear_noir';
  const slides = doc.slides.length > 0
    ? doc.slides
    : [
        {
          index: 0,
          id: 'slide-1',
          layout: 'cover' as const,
          title: doc.frontmatter.title || 'Aimake Deck',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
      ];

  const estimateSlideSpeechSeconds = (slide: DeckSlide): number => {
    const speechText = (slide.speech || '').trim();
    if (!speechText) return defaultSec;
    const hasCjk = /[\u4e00-\u9fa5]/.test(speechText);
    const ms = hasCjk
      ? Math.round(speechText.length * 230)
      : Math.round(speechText.split(/\s+/).length * 400);
    return Math.max(3, ms / 1000);
  };

  let cursor = 0;
  const scenes: PromoStoryboardScene[] = slides.map((slide, index) => {
    const customMs = options?.slideDurationsMs?.[index];
    const span = customMs && customMs > 0 ? Math.max(1, customMs / 1000) : estimateSlideSpeechSeconds(slide);
    const start = roundSec(cursor);
    const end = roundSec(cursor + span);
    cursor = end;

    const kind = inferSceneKind(slide, index, slides.length);
    const subtitle =
      slide.subtitle ||
      slide.bodyParagraphs[0] ||
      slide.quote?.text ||
      slide.speech ||
      undefined;

    const scene: PromoStoryboardScene = {
      start,
      end,
      kind,
      dark: darkDefault,
      transition: index === 0 ? 'cross_dissolve' : 'paper_slide',
      ...(slide.eyebrow ? { eyebrow: slide.eyebrow } : {}),
      headline: slide.title || doc.frontmatter.title,
      ...(subtitle ? { subtitle } : {}),
    };

    if (kind === 'metrics_evidence' && slide.metrics.length > 0) {
      scene.metrics = slide.metrics.map(parseMetricItem);
    }

    if (slide.imageUrl) {
      scene.image = slide.imageUrl;
      scene.camera = [
        { t: 0, scale: 1.0, focus: [0.5, 0.5], ease: 'cubic' },
        { t: roundSec(span), scale: 1.06, focus: [0.5, 0.48], ease: 'cubic' },
      ];
    }

    if (slide.bullets.length > 0) {
      scene.pills = slide.bullets.slice(0, 4);
    }

    if (kind === 'cta_close') {
      if (options?.url) scene.url = options.url;
      scene.footer = doc.frontmatter.handle || doc.frontmatter.author || 'Aimake Studio';
    }

    return scene;
  });

  return {
    schema: 'promo-storyboard/v1',
    product: options?.productSlug || toProductSlug(doc.frontmatter.title || 'aimake-deck'),
    brand_wordmark: doc.frontmatter.author || doc.frontmatter.title || 'Aimake Studio',
    theme,
    style,
    duration_sec: roundSec(Math.max(1, cursor)),
    scenes,
  };
}

export async function exportDeckToStoryboardV1(
  doc: DeckDocument,
  outputPath: string,
  options?: StoryboardExportOptions
): Promise<string[]> {
  const storyboard = compileDeckToStoryboardV1(doc, options);
  const absOut = path.resolve(outputPath);
  await fs.mkdir(path.dirname(absOut), { recursive: true });
  await fs.writeFile(absOut, `${JSON.stringify(storyboard, null, 2)}\n`, 'utf8');
  return [absOut];
}
