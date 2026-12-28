import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  CORE_10_PLATFORMS,
  getPlatformSpec,
  resolveEffectiveCapabilities,
  type CanonicalPlatformKey,
  type PlatformAccountCapabilities,
  type PlatformAccountProfile,
  type PlatformDeliveryMode,
} from './platform-registry.js';
import { resolveWorkingFfmpegBinary } from '../renderer/exporter-media.js';

const execFileAsync = promisify(execFile);

export interface PlatformLintIssue {
  severity: 'error' | 'warn';
  code: string;
  platform: CanonicalPlatformKey;
  message: string;
}

export interface PlatformLintResult {
  ok: boolean;
  errorCount: number;
  warnCount: number;
  issues: PlatformLintIssue[];
}

export interface PlatformChannelOverride {
  title?: string;
  body?: string;
  summary?: string;
  tags?: string[];
  category?: string;
  coverPaths?: string[];
  mediaPaths?: string[];
  firstReplyCopy?: string;
}

export interface CompileWorkInput {
  workId: string;
  title: string;
  body: string;
  summary?: string;
  tags?: string[];
  canonicalUrl?: string;
  coverImage?: string;
  images?: string[];
  videoPath?: string;
  locale?: 'zh-CN' | 'en';
  styleId?: string;
  category?: string;
  platforms?: CanonicalPlatformKey[];
  accountProfiles?: Partial<Record<CanonicalPlatformKey, PlatformAccountProfile>>;
  channelOverrides?: Partial<Record<CanonicalPlatformKey, PlatformChannelOverride>>;
  /** When true (e.g. CLI --unverified-youtube), strip https:// even from existing channelOverrides.youtube.body. */
  stripUnverifiedYoutubeLinks?: boolean;
}

export interface CompiledPlatformPackage {
  platform: CanonicalPlatformKey;
  label: string;
  locale: 'zh-CN' | 'en';
  deliveryMode: PlatformDeliveryMode;
  singleSessionLock: boolean;
  title: string;
  body: string;
  summary?: string;
  richHtml?: string;
  frontmatterMarkdown?: string;
  mainPost?: string;
  firstReplyCopy?: string;
  tags: string[];
  category?: string;
  coverPaths: string[];
  mediaPaths: string[];
  metadata: Record<string, unknown>;
  preflight: PlatformLintResult;
}

export interface CompiledMultiPlatformBundle {
  workId: string;
  styleId?: string;
  generatedAt: string;
  ok: boolean;
  totalErrors: number;
  totalWarnings: number;
  packages: Record<string, CompiledPlatformPackage>;
}

const URL_RE = /\bhttps?:\/\/[^\s<>()[\]{}"'，。！？；：、（）【】《》\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/gi;
const URL_TEST_RE = /\bhttps?:\/\/[^\s<>()[\]{}"'，。！？；：、（）【】《》\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/i;

function extractUrls(text: string): string[] {
  const matches = text.match(URL_RE) || [];
  return matches
    .map((u) => u.replace(/[.,;:!?]+$/, ''))
    .filter((u) => /^https?:\/\/[^\s]+/i.test(u));
}

function isDoubleWeightChar(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  // CJK Unified Ideographs, Hiragana/Katakana, Hangul, Fullwidth Forms, CJK Punctuation, and astral emoji
  return (
    cp > 0xffff ||
    (cp >= 0x1100 && cp <= 0x11ff) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7af) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe10 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6)
  );
}

/** Measure X (Twitter) weighted character length (CJK/fullwidth/emoji = 2, ASCII/Latin = 1). */
export function measureXWeightedLength(text: string): number {
  let weight = 0;
  for (const ch of Array.from(text)) {
    weight += isDoubleWeightChar(ch) ? 2 : 1;
  }
  return weight;
}

/** Surrogate-safe truncation by Unicode code points (never splits emoji surrogate pairs). */
function truncateCodePoints(text: string, maxCodePoints: number, suffix = '…'): string {
  const chars = Array.from(text);
  if (chars.length <= maxCodePoints) return text;
  const suffixChars = Array.from(suffix);
  const keep = Math.max(0, maxCodePoints - suffixChars.length);
  return chars.slice(0, keep).join('').trimEnd() + suffix;
}

/** Surrogate-safe truncation by X weighted length (never splits emoji surrogate pairs). */
function truncateByWeightedLength(text: string, maxWeight: number, suffix = '...'): string {
  if (measureXWeightedLength(text) <= maxWeight) return text;
  const suffixWeight = measureXWeightedLength(suffix);
  const budget = Math.max(0, maxWeight - suffixWeight);
  let acc = '';
  let weight = 0;
  for (const ch of Array.from(text)) {
    const w = isDoubleWeightChar(ch) ? 2 : 1;
    if (weight + w > budget) break;
    acc += ch;
    weight += w;
  }
  return acc.trimEnd() + suffix;
}
const MD_IMG_DEST_RE = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)/g;
const UNRESOLVED_PLACEHOLDER_RE = /\[(?:TBD|TODO|Insert[^\]]*|待补充|待填写|XX)\]|\{\{[A-Za-z0-9_.-]+\}\}/i;
const MOJIBAKE_RE = /\uFFFD/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripProtocolFromUrls(text: string): string {
  return text.replace(/\bhttps?:\/\//gi, '');
}

function cleanTags(tags: string[] | undefined, maxCount?: number, mode: 'hash' | 'plain' | 'devto' = 'plain'): string[] {
  const out: string[] = [];
  for (const raw of tags || []) {
    const cleaned = String(raw || '').trim().replace(/^#+/, '');
    if (!cleaned) continue;
    let formatted = cleaned;
    if (mode === 'hash') {
      formatted = `#${cleaned}`;
    } else if (mode === 'devto') {
      formatted = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!formatted) continue;
    }
    if (!out.includes(formatted)) out.push(formatted);
    if (maxCount && out.length >= maxCount) break;
  }
  return out;
}

/** Convert Markdown into clean plain paragraphs for Zhihu so raw `**` / `#` / `` ` `` never leak. */
export function stripMarkdownForZhihu(md: string): string {
  const codeBlocks: string[] = [];
  const withPlaceholders = md
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, (block) => {
      const inner = block.replace(/^```[^\n]*\n?/, '').replace(/```$/, '').trim();
      if (!inner) return '';
      const idx = codeBlocks.push(inner) - 1;
      return `\n\u0000AIMAKE_CODEBLOCK_${idx}\u0000\n`;
    });

  const stripped = withPlaceholders
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, alt) => (alt ? `[配图：${alt}]` : ''))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1（$2）')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return stripped.replace(/\u0000AIMAKE_CODEBLOCK_(\d+)\u0000/g, (_, idx) => codeBlocks[Number(idx)] ?? '');
}

/** Convert Markdown into safe inline-styled HTML suitable for WeChat MP or Zhihu rich paste. */
export function compileMarkdownToInlineHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inList = false;
  let inCodeBlock = false;
  let codeLines: string[] = [];

  const inlineFormat = (line: string): string =>
    escapeHtml(line)
      .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#111827;font-weight:700;">$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="background:#f3f4f6;padding:2px 6px;border-radius:4px;font-size:13px;">$1</code>')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, src) => {
        const safeSrc = String(src || '').trim();
        if (!/^https?:\/\//i.test(safeSrc)) return alt ? ('[配图：' + alt + ']') : '';
        return '<img src="' + safeSrc + '" alt="' + alt + '" style="max-width:100%;height:auto;display:block;margin:12px 0;" />';
      })
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  const flushCodeBlock = () => {
    if (!inCodeBlock) return;
    htmlParts.push(
      `<pre style="background:#0f172a;color:#e2e8f0;padding:12px 14px;border-radius:8px;overflow-x:auto;font-size:13px;line-height:1.55;margin:12px 0;"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`
    );
    inCodeBlock = false;
    codeLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      closeList();
      if (inCodeBlock) {
        flushCodeBlock();
      } else {
        inCodeBlock = true;
        codeLines = [];
      }
      continue;
    }
    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }
    if (!line) {
      closeList();
      continue;
    }
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      closeList();
      const level = hMatch[1].length;
      const size = level === 1 ? '22px' : level === 2 ? '18px' : '16px';
      htmlParts.push(
        `<h${level} style="font-size:${size};font-weight:700;color:#111827;margin:20px 0 10px;line-height:1.4;">${inlineFormat(hMatch[2])}</h${level}>`
      );
      continue;
    }
    const liMatch = line.match(/^[-*+]\s+(.+)$/);
    if (liMatch) {
      if (!inList) {
        htmlParts.push('<ul style="margin:10px 0 14px;padding-left:20px;color:#374151;line-height:1.75;">');
        inList = true;
      }
      htmlParts.push(`<li style="margin:6px 0;">${inlineFormat(liMatch[1])}</li>`);
      continue;
    }
    const quoteMatch = line.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      closeList();
      htmlParts.push(
        `<blockquote style="border-left:3px solid #2563eb;padding:8px 14px;margin:14px 0;background:#f8fafc;color:#334155;line-height:1.7;">${inlineFormat(quoteMatch[1])}</blockquote>`
      );
      continue;
    }
    closeList();
    htmlParts.push(
      `<p style="margin:12px 0;color:#1f2937;font-size:15px;line-height:1.8;">${inlineFormat(line)}</p>`
    );
  }
  flushCodeBlock();
  closeList();
  return `<section style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Helvetica Neue',sans-serif;max-width:680px;margin:0 auto;">${htmlParts.join('\n')}</section>`;
}

function buildAutoSummary(body: string, targetMax = 65): string {
  const plain = stripMarkdownForZhihu(body).replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  if (plain.length <= targetMax) return plain;
  return truncateCodePoints(plain, Math.max(10, targetMax), '…');
}

export function splitXPostAndReply(
  title: string,
  body: string,
  canonicalUrl?: string,
  explicitFirstReply?: string
): { mainPost: string; firstReplyCopy: string } {
  const foundUrls = Array.from(new Set([...extractUrls(body), ...(canonicalUrl ? [canonicalUrl] : [])]));
  const bodyWithoutUrls = body
    .replace(URL_RE, (match) => {
      const trailing = match.match(/[.,;:!?]+$/)?.[0] || '';
      return trailing;
    })
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  let mainPost = bodyWithoutUrls || title.trim();
  if (measureXWeightedLength(mainPost) > 280) {
    mainPost = truncateByWeightedLength(mainPost, 280, '...');
  }
  const firstReplyCopy =
    explicitFirstReply?.trim() ||
    (foundUrls.length > 0
      ? `Links & live demo:\n${foundUrls.join('\n')}`
      : '');
  return { mainPost, firstReplyCopy };
}

function isPublicHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  return /^https?:\/\//i.test(raw.trim());
}

export function lintCompiledPackage(
  pkg: Omit<CompiledPlatformPackage, 'preflight'>,
  capabilities: PlatformAccountCapabilities
): PlatformLintResult {
  const issues: PlatformLintIssue[] = [];
  const spec = getPlatformSpec(pkg.platform);
  const combined = [pkg.title, pkg.summary || '', pkg.body, pkg.mainPost || '', pkg.firstReplyCopy || ''].join('\n');

  // Shared checks
  if (UNRESOLVED_PLACEHOLDER_RE.test(combined)) {
    issues.push({
      severity: 'error',
      code: 'UNRESOLVED_PLACEHOLDER',
      platform: pkg.platform,
      message: `[${spec.label}] 存在未替换占位符（[TBD]/{{var}}），发布前必须补齐。`,
    });
  }
  if (MOJIBAKE_RE.test(combined)) {
    issues.push({
      severity: 'error',
      code: 'GARBLED_TEXT_DETECTED',
      platform: pkg.platform,
      message: `[${spec.label}] 检出乱码替换字符 (\\uFFFD)，请检查编码。`,
    });
  }

  // Platform-specific rules
  switch (pkg.platform) {
    case 'xhs': {
      if (pkg.title.trim().length > 20) {
        issues.push({
          severity: 'error',
          code: 'XHS_TITLE_OVER_20',
          platform: 'xhs',
          message: `[小红书] 标题 ${pkg.title.trim().length} 字，超出 20 字硬上限。`,
        });
      }
      if (pkg.body.trim().length > 1000) {
        issues.push({
          severity: 'error',
          code: 'XHS_BODY_OVER_1000',
          platform: 'xhs',
          message: `[小红书] 正文 ${pkg.body.trim().length} 字，超出 1000 字上限。`,
        });
      }
      const hasVideo = pkg.mediaPaths.some((m) => /\.(mp4|mov|webm)$/i.test(m));
      if (!hasVideo && pkg.mediaPaths.length === 0) {
        issues.push({
          severity: 'error',
          code: 'XHS_MEDIA_MISSING',
          platform: 'xhs',
          message: '[小红书] 缺少封面/配图，图文笔记至少需要 1 张图片（建议 3–9 张轮播）。',
        });
      } else if (!hasVideo && pkg.mediaPaths.length < 3) {
        issues.push({
          severity: 'warn',
          code: 'XHS_FEW_CAROUSEL_IMAGES',
          platform: 'xhs',
          message: `[小红书] 当前仅 ${pkg.mediaPaths.length} 张配图，建议补齐 3–9 张轮播图提升完读率。`,
        });
      }
      break;
    }

    case 'douyin': {
      const hasCover = pkg.coverPaths.length > 0;
      if (!hasCover) {
        issues.push({
          severity: 'warn',
          code: 'DOUYIN_COVER_MISSING',
          platform: 'douyin',
          message: '[抖音] 未指定 3:4 / 4:3 双比例封面，建议用深色高对比帧避免「封面不佳」限流。',
        });
      } else {
        const brightRisk = pkg.coverPaths.some((p) => /(white|light|screenshot|raw-ui|blank)/i.test(path.basename(p)));
        if (brightRisk) {
          issues.push({
            severity: 'warn',
            code: 'DOUYIN_BRIGHT_COVER_RISK',
            platform: 'douyin',
            message: '[抖音] 封面文件名疑似浅色/白底界面截图，易触发「封面不佳」限流，建议改用深色高对比帧。',
          });
        }
      }
      break;
    }

    case 'bilibili': {
      if (pkg.title.trim().length > 80) {
        issues.push({
          severity: 'error',
          code: 'BILIBILI_TITLE_OVER_80',
          platform: 'bilibili',
          message: `[B站] 标题 ${pkg.title.trim().length} 字，超出 80 字上限。`,
        });
      }
      if (!pkg.category || pkg.category.trim() === '音乐') {
        issues.push({
          severity: 'error',
          code: 'BILIBILI_INVALID_CATEGORY',
          platform: 'bilibili',
          message: '[B站] 分区未设置或仍为默认「音乐」，请显式指定「科技数码」或「知识」等分区。',
        });
      }
      break;
    }

    case 'wechat': {
      if (pkg.title.trim().length > 64) {
        issues.push({
          severity: 'error',
          code: 'WECHAT_TITLE_OVER_64',
          platform: 'wechat',
          message: `[公众号] 标题 ${pkg.title.trim().length} 字，超出 64 字上限。`,
        });
      }
      const sumLen = (pkg.summary || '').trim().length;
      if (sumLen === 0) {
        issues.push({
          severity: 'warn',
          code: 'WECHAT_SUMMARY_MISSING',
          platform: 'wechat',
          message: '[公众号] 未填写独立摘要，系统会自动截取前 41 字导致信息残缺（建议 50–65 字）。',
        });
      } else if (sumLen > 120) {
        issues.push({
          severity: 'error',
          code: 'WECHAT_SUMMARY_OVER_120',
          platform: 'wechat',
          message: `[公众号] 摘要 ${sumLen} 字，超出 120 字上限。`,
        });
      }
      break;
    }

    case 'zhihu': {
      let prose = pkg.body;
      if (pkg.richHtml) {
        const preserved = [...pkg.richHtml.matchAll(/<pre[\s\S]*?<\/pre>/gi), ...pkg.richHtml.matchAll(/<code[\s\S]*?<\/code>/gi)];
        for (const match of preserved) {
          const text = match[0]
            .replace(/<[^>]+>/g, '')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .trim();
          if (text) prose = prose.split(text).join('');
        }
      }
      if (/\*\*[^*]+\*\*|^#{1,6}\s+/m.test(prose)) {
        issues.push({
          severity: 'error',
          code: 'ZHIHU_RAW_MARKDOWN_LEAK',
          platform: 'zhihu',
          message: '[知乎] 正文仍含原始 Markdown 符号（** 或 #），粘贴进知乎编辑器会直接裸露。',
        });
      }
      break;
    }

    case 'juejin': {
      const sumLen = Array.from((pkg.summary || '').trim()).length;
      if (sumLen > 100) {
        issues.push({
          severity: 'error',
          code: 'JUEJIN_SUMMARY_OVER_100',
          platform: 'juejin',
          message: `[掘金] 摘要 ${sumLen} 字，超出 100 字硬上限。`,
        });
      }
      break;
    }

    case 'devto': {
      if (pkg.tags.length > 4) {
        issues.push({
          severity: 'error',
          code: 'DEVTO_TAGS_OVER_4',
          platform: 'devto',
          message: `[Dev.to] 标签数量 ${pkg.tags.length} 超出 4 个上限。`,
        });
      }
      if (capabilities.requiresPublicImageUrls) {
        MD_IMG_DEST_RE.lastIndex = 0;
        const localImgs = Array.from(pkg.body.matchAll(MD_IMG_DEST_RE)).map((m) => m[1]).filter((src) => src && !isPublicHttpUrl(src));
        if (localImgs.length > 0) {
          issues.push({
            severity: 'error',
            code: 'DEVTO_LOCAL_IMAGE_PATH',
            platform: 'devto',
            message: `[Dev.to] 正文包含本地图片路径（${localImgs[0]}），必须先上传图床并替换为公网 URL。`,
          });
        }
        const localCover = pkg.coverPaths.find((c) => c && !isPublicHttpUrl(c));
        if (localCover) {
          issues.push({
            severity: 'warn',
            code: 'DEVTO_LOCAL_COVER_PATH',
            platform: 'devto',
            message: `[Dev.to] cover_image 为本地路径（${path.basename(localCover)}），发布前需替换为公网 URL。`,
          });
        }
      }
      break;
    }

    case 'x': {
      const main = pkg.mainPost ?? pkg.body;
      const weightedLen = measureXWeightedLength(main);
      if (weightedLen > 280) {
        issues.push({
          severity: 'error',
          code: 'X_MAIN_POST_OVER_280',
          platform: 'x',
          message: `[X] 主帖加权长度 ${weightedLen}（原始 ${Array.from(main).length} 字符），超出 280 上限。`,
        });
      }
      if (capabilities.disallowsMainPostLinks && URL_TEST_RE.test(main)) {
        issues.push({
          severity: 'error',
          code: 'X_MAIN_POST_CONTAINS_URL',
          platform: 'x',
          message: '[X] 主帖包含外链 URL，易被降权；请将链接移至首条回复 (firstReplyCopy)。',
        });
      }
      break;
    }

    case 'youtube': {
      if (pkg.title.trim().length > 100) {
        issues.push({
          severity: 'error',
          code: 'YOUTUBE_TITLE_OVER_100',
          platform: 'youtube',
          message: `[YouTube] 标题 ${pkg.title.trim().length} 字符，超出 100 字符上限。`,
        });
      }
      if (!capabilities.httpsLinksAllowed && URL_TEST_RE.test(pkg.body)) {
        issues.push({
          severity: 'error',
          code: 'YOUTUBE_UNVERIFIED_HTTPS_LINK',
          platform: 'youtube',
          message: '[YouTube] 当前账号未开启高级外链权限（httpsLinksAllowed=false），描述中禁止出现 http(s):// 协议头。',
        });
      }
      if (!capabilities.customThumbnailAllowed) {
        issues.push({
          severity: 'warn',
          code: 'YOUTUBE_USE_VIDEO_FRAME_THUMBNAIL',
          platform: 'youtube',
          message: '[YouTube] 当前账号未解锁自定义缩略图（customThumbnailAllowed=false），将自动使用视频帧缩略图。',
        });
      }
      break;
    }

    case 'bluesky': {
      const blueskyLen = Array.from(pkg.body).length;
      if (blueskyLen > 300) {
        issues.push({
          severity: 'error',
          code: 'BLUESKY_BODY_OVER_300',
          platform: 'bluesky',
          message: `[Bluesky] 正文 ${blueskyLen} 字符，超出 300 字符硬上限。`,
        });
      }
      break;
    }

    default:
      break;
  }

  // Enforce registry-defined title/body/summary limits for platforms not covered by a dedicated code above
  const titleLen = Array.from(pkg.title.trim()).length;
  if (
    spec.titleMax &&
    titleLen > spec.titleMax &&
    !issues.some((i) => i.code.includes('TITLE_OVER_'))
  ) {
    issues.push({
      severity: 'error',
      code: `${pkg.platform.toUpperCase()}_TITLE_OVER_${spec.titleMax}`,
      platform: pkg.platform,
      message: `[${spec.label}] 标题 ${titleLen} 字，超出 ${spec.titleMax} 字上限。`,
    });
  }
  const bodyLen = Array.from(pkg.body.trim()).length;
  if (
    spec.bodyMax &&
    pkg.platform !== 'x' &&
    bodyLen > spec.bodyMax &&
    !issues.some((i) => i.code.includes('BODY_OVER_'))
  ) {
    issues.push({
      severity: 'error',
      code: `${pkg.platform.toUpperCase()}_BODY_OVER_${spec.bodyMax}`,
      platform: pkg.platform,
      message: `[${spec.label}] 正文 ${bodyLen} 字，超出 ${spec.bodyMax} 字上限。`,
    });
  }
  const summaryLen = Array.from((pkg.summary || '').trim()).length;
  if (
    spec.summaryMax &&
    summaryLen > spec.summaryMax &&
    !issues.some((i) => i.code.includes('SUMMARY_OVER_'))
  ) {
    issues.push({
      severity: 'error',
      code: `${pkg.platform.toUpperCase()}_SUMMARY_OVER_${spec.summaryMax}`,
      platform: pkg.platform,
      message: `[${spec.label}] 摘要 ${summaryLen} 字，超出 ${spec.summaryMax} 字上限。`,
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warn').length;
  return {
    ok: errorCount === 0,
    errorCount,
    warnCount,
    issues,
  };
}

export function compileSinglePlatform(
  input: CompileWorkInput,
  platform: CanonicalPlatformKey
): CompiledPlatformPackage {
  const spec = getPlatformSpec(platform);
  const profile = input.accountProfiles?.[platform];
  const capabilities = resolveEffectiveCapabilities(platform, profile);
  const override = input.channelOverrides?.[platform];

  const rawTitle = (override?.title ?? input.title ?? '').trim();
  const rawBody = (override?.body ?? input.body ?? '').trim();
  const rawSummary = (override?.summary ?? input.summary ?? '').trim();
  const defaultImages = input.images?.length
    ? input.images
    : input.coverImage
      ? [input.coverImage]
      : [];
  const coverPaths = override?.coverPaths ?? (input.coverImage ? [input.coverImage] : defaultImages.slice(0, 1));
  const videoPrimary = spec.contentKinds[0] === 'video';
  const overrideMedia = override?.mediaPaths;
  const overrideHasVideo = Boolean(overrideMedia?.some((m) => /\.(mp4|mov|webm)$/i.test(m)));
  const mediaPaths =
    videoPrimary && input.videoPath && overrideMedia && !overrideHasVideo
      ? [input.videoPath]
      : overrideMedia ??
        (videoPrimary && input.videoPath
          ? [input.videoPath]
          : defaultImages);

  let title = rawTitle;
  let body = rawBody;
  let summary: string | undefined = rawSummary || undefined;
  let richHtml: string | undefined;
  let frontmatterMarkdown: string | undefined;
  let mainPost: string | undefined;
  let firstReplyCopy: string | undefined = override?.firstReplyCopy;
  let tags = cleanTags(override?.tags ?? input.tags, spec.tagMax, platform === 'xhs' || platform === 'douyin' ? 'hash' : platform === 'devto' ? 'devto' : 'plain');
  const category = override?.category || profile?.defaultCategory || input.category || spec.defaultCategory;
  const metadata: Record<string, unknown> = {
    aspectHints: spec.aspectHints,
    styleId: input.styleId,
    capabilities,
  };

  switch (platform) {
    case 'xhs': {
      title = rawTitle;
      body = stripMarkdownForZhihu(rawBody);
      if (tags.length > 0 && !body.includes(tags[0])) {
        body = `${body}\n\n${tags.join(' ')}`.trim();
      }
      metadata.singleSessionLockNotice = '小红书启用单会话锁，禁止并发自动化标签页。';
      break;
    }

    case 'douyin': {
      title = rawTitle;
      body = stripMarkdownForZhihu(rawBody);
      if (tags.length > 0 && !body.includes(tags[0])) {
        body = `${body}\n${tags.join(' ')}`.trim();
      }
      metadata.dualCoverVariants = ['3:4', '4:3'];
      metadata.darkCoverRecommended = true;
      break;
    }

    case 'bilibili': {
      title = rawTitle;
      body = stripMarkdownForZhihu(rawBody);
      metadata.safeZoneCoverVariants = ['16:9', '4:3'];
      break;
    }

    case 'wechat': {
      summary = rawSummary || buildAutoSummary(rawBody, 62);
      richHtml = compileMarkdownToInlineHtml(rawBody);
      metadata.coverAspect = '2.35:1';
      break;
    }

    case 'zhihu': {
      body = stripMarkdownForZhihu(rawBody);
      richHtml = compileMarkdownToInlineHtml(rawBody);
      metadata.topics = tags.slice(0, 5);
      break;
    }

    case 'juejin': {
      const autoSum = rawSummary || buildAutoSummary(rawBody, 96);
      summary = Array.from(autoSum).length > 100 && !override?.summary ? truncateCodePoints(autoSum, 100, '…') : autoSum;
      break;
    }

    case 'devto': {
      const fmTags = tags.slice(0, 4);
      tags = fmTags;
      const fmLines = [
        '---',
        `title: "${title.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')}"`,
        'published: false',
        ...(fmTags.length > 0 ? [`tags: ${fmTags.join(', ')}`] : []),
        ...(coverPaths[0] && isPublicHttpUrl(coverPaths[0]) ? [`cover_image: ${coverPaths[0]}`] : []),
        ...(input.canonicalUrl && isPublicHttpUrl(input.canonicalUrl) ? [`canonical_url: ${input.canonicalUrl}`] : []),
        '---',
      ];
      frontmatterMarkdown = `${fmLines.join('\n')}\n\n${rawBody}`;
      break;
    }

    case 'x': {
      if (override?.body !== undefined) {
        mainPost = override.body.trim();
        body = mainPost;
        firstReplyCopy = override.firstReplyCopy ?? (input.canonicalUrl ? `Link: ${input.canonicalUrl}` : '');
      } else {
        const split = splitXPostAndReply(rawTitle, rawBody, input.canonicalUrl, override?.firstReplyCopy);
        mainPost = split.mainPost;
        body = split.mainPost;
        firstReplyCopy = split.firstReplyCopy;
      }
      break;
    }

    case 'youtube': {
      let ytBody = rawBody;
      if (!capabilities.httpsLinksAllowed && (!override?.body || input.stripUnverifiedYoutubeLinks)) {
        if (URL_TEST_RE.test(ytBody)) {
          ytBody = stripProtocolFromUrls(ytBody);
          metadata.linksStrippedForUnverifiedAccount = true;
        }
      }
      body = ytBody;
      metadata.coppaNotMadeForKids = true;
      metadata.useVideoFrameThumbnail = !capabilities.customThumbnailAllowed;
      break;
    }

    case 'bluesky': {
      const plain = stripMarkdownForZhihu(rawBody).replace(/\s+/g, ' ').trim();
      const suffix = input.canonicalUrl ? `\n\n${input.canonicalUrl}` : '';
      if (override?.body !== undefined) {
        body = override.body.trim();
      } else if (Array.from(plain).length + Array.from(suffix).length <= 300) {
        body = `${plain}${suffix}`.trim();
      } else {
        const budget = Math.max(20, 300 - Array.from(suffix).length);
        body = `${truncateCodePoints(plain, budget, '…')}${suffix}`.trim();
      }
      metadata.canonicalUrl = input.canonicalUrl;
      break;
    }

    default:
      break;
  }

  const basePkg: Omit<CompiledPlatformPackage, 'preflight'> = {
    platform,
    label: spec.label,
    locale: spec.locale,
    deliveryMode: spec.defaultDelivery,
    singleSessionLock: Boolean(spec.singleSessionLock),
    title,
    body,
    summary,
    richHtml,
    frontmatterMarkdown,
    mainPost,
    firstReplyCopy,
    tags,
    category,
    coverPaths,
    mediaPaths,
    metadata,
  };

  const preflight = lintCompiledPackage(basePkg, capabilities);
  return {
    ...basePkg,
    preflight,
  };
}

export function compileWorkForPlatforms(input: CompileWorkInput): CompiledMultiPlatformBundle {
  const platforms = input.platforms && input.platforms.length > 0 ? input.platforms : [...CORE_10_PLATFORMS];
  const packages: Record<string, CompiledPlatformPackage> = {};
  let totalErrors = 0;
  let totalWarnings = 0;

  for (const p of platforms) {
    const compiled = compileSinglePlatform(input, p);
    packages[p] = compiled;
    totalErrors += compiled.preflight.errorCount;
    totalWarnings += compiled.preflight.warnCount;
  }

  return {
    workId: input.workId,
    styleId: input.styleId,
    generatedAt: new Date().toISOString(),
    ok: totalErrors === 0,
    totalErrors,
    totalWarnings,
    packages,
  };
}

export async function writeCompiledPackToDisk(
  bundle: CompiledMultiPlatformBundle,
  outDir: string
): Promise<{ outDir: string; manifestPath: string; files: string[] }> {
  const absOut = path.resolve(outDir);
  await fs.mkdir(absOut, { recursive: true });
  const files: string[] = [];

  const manifestPath = path.join(absOut, 'compiled-pack.json');
  await fs.writeFile(manifestPath, JSON.stringify(bundle, null, 2) + '\n', 'utf8');
  files.push(manifestPath);

  for (const [platform, pkg] of Object.entries(bundle.packages)) {
    const pDir = path.join(absOut, platform);
    await fs.mkdir(pDir, { recursive: true });

    const jsonPath = path.join(pDir, 'package.json');
    await fs.writeFile(jsonPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
    files.push(jsonPath);

    if (pkg.frontmatterMarkdown) {
      const mdPath = path.join(pDir, 'article.md');
      await fs.writeFile(mdPath, pkg.frontmatterMarkdown + '\n', 'utf8');
      files.push(mdPath);
    } else {
      const txtPath = path.join(pDir, 'copy.txt');
      const lines = [
        pkg.title ? `TITLE:\n${pkg.title}\n` : '',
        pkg.summary ? `SUMMARY:\n${pkg.summary}\n` : '',
        `BODY:\n${pkg.body}\n`,
        pkg.firstReplyCopy ? `FIRST_REPLY:\n${pkg.firstReplyCopy}\n` : '',
        pkg.tags.length ? `TAGS:\n${pkg.tags.join(' ')}\n` : '',
      ].filter(Boolean);
      await fs.writeFile(txtPath, lines.join('\n'), 'utf8');
      files.push(txtPath);
    }

    if (pkg.richHtml) {
      const htmlPath = path.join(pDir, 'rich.html');
      await fs.writeFile(htmlPath, pkg.richHtml + '\n', 'utf8');
      files.push(htmlPath);
    }
  }

  return { outDir: absOut, manifestPath, files };
}

export interface DarkCoverFrameCandidate {
  timestampSec: number;
  filePath: string;
  aspect: '3:4' | '4:3';
}

/**
 * Extract dark-toned, high-contrast cover frame candidates from a video for Douyin (3:4 + 4:3)
 * to avoid bright white-background screenshots triggering platform throttling.
 */
export async function extractDarkCoverFrames(
  videoPath: string,
  outDir: string,
  opts?: { timestampsSec?: number[]; ffmpegBin?: string }
): Promise<{ ok: boolean; candidates: DarkCoverFrameCandidate[]; error?: string }> {
  const ffmpegBin = opts?.ffmpegBin || (await resolveWorkingFfmpegBinary().catch(() => null));
  if (!ffmpegBin) {
    return { ok: false, candidates: [], error: 'ffmpeg is not available on this machine' };
  }
  const absVideo = path.resolve(videoPath);
  const absOut = path.resolve(outDir);
  await fs.mkdir(absOut, { recursive: true });
  const timestamps = opts?.timestampsSec?.length ? opts.timestampsSec : [1.5, 4.0, 8.0];
  const candidates: DarkCoverFrameCandidate[] = [];

  for (const ts of timestamps) {
    for (const aspect of ['3:4', '4:3'] as const) {
      const tag = aspect === '3:4' ? '3x4' : '4x3';
      const cropFilter =
        aspect === '3:4'
          ? 'crop=min(iw\\,ih*3/4):min(ih\\,iw*4/3),scale=1080:1440:force_original_aspect_ratio=increase,crop=1080:1440'
          : 'crop=min(iw\\,ih*4/3):min(ih\\,iw*3/4),scale=1440:1080:force_original_aspect_ratio=increase,crop=1440:1080';
      const outPath = path.join(absOut, `douyin-cover-${ts.toFixed(1)}s-${tag}.jpg`);
      try {
        await execFileAsync(ffmpegBin, [
          '-y',
          '-ss',
          ts.toFixed(2),
          '-i',
          absVideo,
          '-frames:v',
          '1',
          '-vf',
          cropFilter,
          '-q:v',
          '2',
          outPath,
        ]);
        candidates.push({ timestampSec: ts, filePath: outPath, aspect });
      } catch {
        // skip frame beyond video duration
      }
    }
  }

  return { ok: candidates.length > 0, candidates };
}
