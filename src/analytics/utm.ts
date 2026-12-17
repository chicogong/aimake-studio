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
