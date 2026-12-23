import type { JobChannel } from '../jobs/job-bus.js';
import type { SupportedLocale } from '../schema/types.js';

export interface UtmParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
}

export interface BuildUtmInput {
  channel: JobChannel;
  jobId: string;
  template: string;
  campaign?: string;
  medium?: string;
  content?: string;
}

function sanitizeUtmToken(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^\w\-\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

export function defaultUtmMediumForChannel(channel: JobChannel): string {
  switch (channel) {
    case 'wechat':
    case 'zhihu':
    case 'juejin':
      return 'article';
    case 'youtube':
    case 'video':
      return 'video';
    case 'web':
      return 'referral';
    case 'pptx':
    case 'pdf':
    case 'html':
      return 'document';
    default:
      return 'social';
  }
}

export function buildUtmParams(input: BuildUtmInput): UtmParams {
  const source = sanitizeUtmToken(input.channel, 'social');
  const medium = sanitizeUtmToken(
    input.medium || defaultUtmMediumForChannel(input.channel),
    'social'
  );
  const campaign = sanitizeUtmToken(input.campaign || 'aimake-organic', 'aimake-organic');
  const defaultContent = `${sanitizeUtmToken(input.jobId, 'job')}__${sanitizeUtmToken(input.template, 'default')}`;
  const content = input.content ? sanitizeUtmToken(input.content, defaultContent) : defaultContent;

  return {
    utm_source: source,
    utm_medium: medium,
    utm_campaign: campaign,
    utm_content: content,
  };
}

export function injectUtmParams(rawUrl: string, params: UtmParams): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return trimmed;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return trimmed;
  }
  parsed.searchParams.set('utm_source', params.utm_source);
  parsed.searchParams.set('utm_medium', params.utm_medium);
  parsed.searchParams.set('utm_campaign', params.utm_campaign);
  parsed.searchParams.set('utm_content', params.utm_content);
  return parsed.toString();
}

export interface BuildPinnedCommentInput {
  targetUrl?: string;
  template: string;
  locale?: SupportedLocale;
  handle?: string;
}

export function buildPlgPinnedComment(input: BuildPinnedCommentInput): string {
  const handle = (input.handle || '@Aimake Studio').trim();
  const isZh = (input.locale || 'zh-CN').toLowerCase().startsWith('zh');
  if (isZh) {
    const linkPart = input.targetUrl ? ` 同款源码与模板预览：${input.targetUrl}` : '';
    return `本组图文使用 ${handle}（模板 ${input.template}）本地编译生成。${linkPart}`.trim();
  }
  const linkPart = input.targetUrl ? ` Source & template: ${input.targetUrl}` : '';
  return `Compiled locally with ${handle} (template: ${input.template}).${linkPart}`.trim();
}

export type AimakeSiteKey = 'aimake' | 'blog' | 'books' | 'products' | (string & {});

export interface CrossSiteUtmContentInput {
  /** Source site key, e.g. 'aimake', 'blog', 'books', 'products' */
  site: AimakeSiteKey;
  /** Placement slot on the page, e.g. 'hero-cta', 'inline-cta', 'chapter-footer' */
  slot: string;
  /** Page or content slug, e.g. 'builder-seller-loop', 'ch03-agent-loop' */
  slug: string;
  /** Optional experiment variant or template id */
  variant?: string;
}

export interface ParsedCrossSiteUtmContent {
  site: string;
  slot: string;
  slug: string;
  variant?: string;
}

export interface BuildCrossSiteUtmUrlInput extends CrossSiteUtmContentInput {
  /** Destination URL to receive attribution query parameters */
  targetUrl: string;
  /** Optional utm_source override (defaults to sanitized site) */
  source?: string;
  /** Optional utm_medium override (defaults to 'referral') */
  medium?: string;
  /** Optional utm_campaign override (defaults to 'cross-site-organic') */
  campaign?: string;
}

function sanitizeCrossSiteSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-一-龥]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

/**
 * Build a unified cross-site `utm_content` token:
 * `{site}__{slot}__{slug}` or `{site}__{slot}__{slug}__{variant}`.
 */
export function buildCrossSiteUtmContent(input: CrossSiteUtmContentInput): string {
  const site = sanitizeCrossSiteSegment(input.site, 'site');
  const slot = sanitizeCrossSiteSegment(input.slot, 'link');
  const slug = sanitizeCrossSiteSegment(input.slug, 'home');
  const parts = [site, slot, slug];
  if (input.variant && input.variant.trim()) {
    parts.push(sanitizeCrossSiteSegment(input.variant, 'default'));
  }
  return parts.join('__');
}

/**
 * Parse a unified cross-site `utm_content` token back into structured fields.
 * Returns `null` if the string does not follow the 3- or 4-segment convention.
 */
export function parseCrossSiteUtmContent(raw: string): ParsedCrossSiteUtmContent | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parts = trimmed.split('__').filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const [site, slot, slug, variant] = parts;
  if (!site || !slot || !slug) return null;
  return variant ? { site, slot, slug, variant } : { site, slot, slug };
}

/**
 * Build full cross-site UTM params and inject them into `targetUrl`.
 */
export function buildCrossSiteUtmUrl(input: BuildCrossSiteUtmUrlInput): {
  url: string;
  params: UtmParams;
} {
  const site = sanitizeCrossSiteSegment(input.site, 'site');
  const params: UtmParams = {
    utm_source: sanitizeUtmToken(input.source || site, site),
    utm_medium: sanitizeUtmToken(input.medium || 'referral', 'referral'),
    utm_campaign: sanitizeUtmToken(input.campaign || 'cross-site-organic', 'cross-site-organic'),
    utm_content: buildCrossSiteUtmContent(input),
  };
  return {
    url: injectUtmParams(input.targetUrl, params),
    params,
  };
}
