import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { sanitizeContentForPR } from '../sanitizer/pr-sanitizer.js';

export type WorkPlatformKey =
  | 'xhs'
  | 'jike'
  | 'wechat'
  | 'x'
  | 'zhihu'
  | 'juejin'
  | 'devto'
  | 'bilibili';

export const WORK_PLATFORM_META: Record<
  WorkPlatformKey,
  {
    label: string;
    shortLabel: string;
    defaultMethod: 'byo-cua' | 'postiz' | 'mcp-direct';
    aspectHint: string;
    titleMax?: number;
    bodyMax?: number;
    summaryMax?: number;
  }
> = {
  xhs: {
    label: '小红书',
    shortLabel: '小红书',
    defaultMethod: 'byo-cua',
    aspectHint: '3:4',
    titleMax: 20,
    bodyMax: 1000,
  },
  jike: {
    label: '即刻',
    shortLabel: '即刻',
    defaultMethod: 'byo-cua',
    aspectHint: '3:4',
    bodyMax: 2000,
  },
  wechat: {
    label: '微信公众号',
    shortLabel: '公众号',
    defaultMethod: 'byo-cua',
    aspectHint: '2.35:1',
    titleMax: 64,
    summaryMax: 120,
  },
  x: {
    label: 'X / Twitter',
    shortLabel: 'X',
    defaultMethod: 'postiz',
    aspectHint: '16:9',
    bodyMax: 280,
  },
  zhihu: {
    label: '知乎',
    shortLabel: '知乎',
    defaultMethod: 'byo-cua',
    aspectHint: '16:9',
  },
  juejin: {
    label: '掘金',
    shortLabel: '掘金',
    defaultMethod: 'byo-cua',
    aspectHint: '16:9',
  },
  devto: {
    label: 'Dev.to',
    shortLabel: 'Dev.to',
    defaultMethod: 'postiz',
    aspectHint: '16:9',
  },
  bilibili: {
    label: 'B站',
    shortLabel: 'B站',
    defaultMethod: 'byo-cua',
    aspectHint: '16:9',
    titleMax: 80,
  },
};

export interface WorkChannelPack {
  platform: WorkPlatformKey;
  label: string;
  title: string;
  body: string;
  summary?: string;
  tags: string[];
  pinnedComment?: string;
  assets: string[];
  status: 'draft' | 'qa_pass' | 'scheduled' | 'published';
  method: 'byo-cua' | 'postiz' | 'mcp-direct';
  scheduledAt?: string;
  postUrl?: string;
  sourceFile?: string;
}

export interface WorkPreflightIssue {
  severity: 'error' | 'warn';
  code: string;
  channel?: WorkPlatformKey;
  message: string;
}

export interface WorkPreflightSummary {
  ok: boolean;
  errorCount: number;
  warnCount: number;
  issues: WorkPreflightIssue[];
}

export interface CreatorWorkPack {
  workId: string;
  title: string;
  sourceKind: 'social-works' | 'jobs' | 'blog';
  dirPath: string;
  packJsonPath?: string;
  primaryMarkdownPath?: string;
  topicCluster?: string;
  coverStyle?: string;
  canonicalUrl?: string;
  coverImage?: string;
  assets: string[];
  videos: string[];
  channels: Partial<Record<WorkPlatformKey, WorkChannelPack>>;
  preflight: WorkPreflightSummary;
  updatedAt: string;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm)$/i;
const PACK_MD_PRIORITY = [
  'POST-PACK.md',
  'HOT-RADAR-PACK.md',
  'BILIBILI-PACK.md',
  'DRAFT-BANK.md',
  'WECHAT-COMEBACK-DRAFT.md',
  'README.md',
];

const PLACEHOLDER_PATTERNS: Array<{ code: string; regex: RegExp; label: string }> = [
  { code: 'UNRESOLVED_PLACEHOLDER', regex: /\[(?:TBD|TODO|Insert[^\]]*|待补充|待填写|XX)\]/gi, label: '未替换方括号占位符' },
  { code: 'UNRESOLVED_TEMPLATE_VAR', regex: /\{\{[A-Za-z0-9_.-]+\}\}/g, label: '未替换双花括号模板变量' },
];

const CREDENTIAL_PATTERN =
  /\b(sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{20,}|xoxb-[a-zA-Z0-9-]+|AIza[0-9A-Za-z_-]{20,})\b/;

async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

export function defaultSocialWorksDir(): string {
  const fromEnv = process.env.AIMAKE_SOCIAL_WORKS_DIR?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return path.join(os.homedir(), 'Github', 'personal', 'creator-ops', 'social-works');
}

function detectPlatformFromHeading(heading: string): WorkPlatformKey | null {
  const h = heading.toLowerCase();
  if (/小红书|xiaohongshu|\bxhs\b/.test(h)) return 'xhs';
  if (/即刻|\bjike\b/.test(h)) return 'jike';
  if (/公众号|微信|wechat/.test(h)) return 'wechat';
  if (/知乎|zhihu/.test(h)) return 'zhihu';
  if (/掘金|juejin/.test(h)) return 'juejin';
  if (/dev\.to|\bdevto\b/.test(h)) return 'devto';
  if (/b站|bilibili|哔哩/.test(h)) return 'bilibili';
  if (/(?:^|[\s、/（(])x(?:$|[\s、/）)（:])|twitter|thread/.test(h)) return 'x';
  return null;
}

function stripBackticks(val: string): string {
  const trimmed = val.trim();
  if (trimmed.startsWith('`') && trimmed.endsWith('`') && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function extractInlineField(section: string, labelPattern: RegExp): string {
  const lines = section.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const match = line.match(labelPattern);
    if (!match) continue;
    const remainder = (match[1] || '').trim();
    if (remainder) return stripBackticks(remainder);
    for (let j = i + 1; j < lines.length; j += 1) {
      const next = lines[j].trim();
      if (!next) continue;
      if (next.startsWith('**') || next.startsWith('#')) break;
      return stripBackticks(next);
    }
  }
  return '';
}

function extractTags(section: string): string[] {
  const found = new Set<string>();
  const matches = section.match(/#[\u4e00-\u9fffA-Za-z0-9_+-]{1,30}/g) || [];
  for (const tag of matches) {
    if (/^#+$/.test(tag)) continue;
    found.add(tag);
  }
  return Array.from(found);
}

function extractReferencedAssets(section: string, allImages: string[]): string[] {
  if (!allImages.length) return [];
  const hits: string[] = [];
  for (const img of allImages) {
    const base = path.basename(img);
    if (section.includes(base)) {
      hits.push(img);
    }
  }
  return hits;
}

function extractBodyFromSection(section: string): string {
  // 1. Prefer fenced text/markdown block if present (common in Jike / X sections)
  const fenced = section.match(/```(?:text|markdown|md)?\s*\r?\n([\s\S]*?)```/i);
  if (fenced && fenced[1]?.trim()) {
    return fenced[1].trim();
  }

  // 2. Look for **正文** or **文案** marker and capture until next bold metadata heading
  const bodyMarker = section.match(/\*\*(?:正文|文案)[^*\n]*\*\*[：:]?\s*\r?\n([\s\S]*)/);
  if (bodyMarker && bodyMarker[1]) {
    const raw = bodyMarker[1];
    const stopIdx = raw.search(/\r?\n\*\*(?:⚠️|必绑|话题|发后|置顶|配图|封面|发布设置)/);
    return (stopIdx >= 0 ? raw.slice(0, stopIdx) : raw).trim();
  }

  // 3. Fallback: strip heading line, metadata lines, horizontal rules, and stray backtick-only title lines
  const rawLines = section.split(/\r?\n/).slice(1);
  const cleaned: string[] = [];
  let skipNextValueLine = false;
  for (const line of rawLines) {
    const t = line.trim();
    if (/^---+$/.test(t)) continue;
    if (/^\*\*(?:配图|封面图?|标题|摘要|发布设置|⚠️|必绑|发后[^*]*置顶评论|置顶评论)/.test(t)) {
      // If the metadata line ends with colon and has no inline value, skip the immediate value line too
      skipNextValueLine = /[：:]\s*$/.test(t);
      continue;
    }
    if (skipNextValueLine) {
      skipNextValueLine = false;
      if (t) continue;
    }
    cleaned.push(line);
  }
  return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function parseMarkdownWorkPack(
  markdown: string,
  dirPath: string,
  allImages: string[],
  sourceFile: string
): {
  title: string;
  coverImage?: string;
  channels: Partial<Record<WorkPlatformKey, WorkChannelPack>>;
} {
  const h1Match = markdown.match(/^#\s+(.+)$/m);
  const workTitle = h1Match ? h1Match[1].trim() : path.basename(dirPath);

  const coverRef = extractInlineField(markdown, /^\*\*封面图?\*\*[：:]\s*(.*)$/);
  let coverImage: string | undefined;
  if (coverRef) {
    const matched = allImages.find((img) => coverRef.includes(path.basename(img)));
    if (matched) coverImage = matched;
  }
  if (!coverImage && allImages.length > 0) {
    coverImage =
      allImages.find((img) => /cover/i.test(path.basename(img)) && !/-en\./i.test(path.basename(img))) ||
      allImages[0];
  }

  const channels: Partial<Record<WorkPlatformKey, WorkChannelPack>> = {};
  const sectionParts = markdown.split(/\r?\n(?=##\s+)/);

  for (const part of sectionParts) {
    const headMatch = part.match(/^##\s+(.+)$/m);
    if (!headMatch) continue;
    const platform = detectPlatformFromHeading(headMatch[1]);
    if (!platform) continue;

    const meta = WORK_PLATFORM_META[platform];
    const title =
      extractInlineField(part, /^\*\*标题[^*]*\*\*[：:]\s*(.*)$/) || workTitle;
    const summary =
      extractInlineField(part, /^\*\*摘要[^*]*\*\*[：:]\s*(.*)$/) || undefined;
    const pinnedComment =
      extractInlineField(part, /^\*\*(?:发后[^*]*置顶评论|置顶评论|评论区置顶)[^*]*\*\*[：:]\s*(.*)$/) ||
      undefined;
    const body = extractBodyFromSection(part);
    const tags = extractTags(part);
    const referenced = extractReferencedAssets(part, allImages);
    const assets = referenced.length > 0 ? referenced : coverImage ? [coverImage] : allImages.slice(0, 4);

    channels[platform] = {
      platform,
      label: meta.label,
      title,
      body,
      summary,
      tags,
      pinnedComment,
      assets,
      status: 'draft',
      method: meta.defaultMethod,
      sourceFile,
    };
  }

  // Fallback when a single-platform markdown file has no ## platform heading (e.g. BILIBILI-PACK.md or WECHAT-COMEBACK-DRAFT.md)
  if (Object.keys(channels).length === 0) {
    const fileLower = path.basename(sourceFile).toLowerCase();
    let fallbackPlatform: WorkPlatformKey | null = null;
    if (fileLower.includes('bilibili')) fallbackPlatform = 'bilibili';
    else if (fileLower.includes('wechat')) fallbackPlatform = 'wechat';
    else if (fileLower.includes('jike') || dirPath.toLowerCase().includes('jike')) fallbackPlatform = 'jike';
    else fallbackPlatform = 'xhs';

    const meta = WORK_PLATFORM_META[fallbackPlatform];
    channels[fallbackPlatform] = {
      platform: fallbackPlatform,
      label: meta.label,
      title: workTitle,
      body: markdown.replace(/^#\s+.+$/m, '').trim(),
      tags: extractTags(markdown),
      assets: coverImage ? [coverImage] : allImages.slice(0, 4),
      status: 'draft',
      method: meta.defaultMethod,
      sourceFile,
    };
  }

  return { title: workTitle, coverImage, channels };
}

export function getEnvForbiddenTerms(): string[] {
  const raw = process.env.AIMAKE_FORBIDDEN_TERMS || '';
  return raw
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function runWorkPreflight(
  work: Pick<CreatorWorkPack, 'workId' | 'title' | 'dirPath' | 'channels' | 'assets'>,
  opts?: {
    forbiddenTerms?: string[];
    checkFilesExist?: boolean;
  }
): Promise<WorkPreflightSummary> {
  const issues: WorkPreflightIssue[] = [];
  const forbiddenTerms = [
    ...getEnvForbiddenTerms(),
    ...(opts?.forbiddenTerms || []).map((t) => t.trim()).filter(Boolean),
  ];
  const uniqueForbidden = Array.from(new Set(forbiddenTerms));
  const checkFiles = opts?.checkFilesExist !== false;

  const channelEntries = Object.values(work.channels).filter(
    (c): c is WorkChannelPack => Boolean(c)
  );

  if (channelEntries.length === 0) {
    issues.push({
      severity: 'warn',
      code: 'NO_CHANNELS_PARSED',
      message: '未解析到任何平台渠道文案，建议补充 POST-PACK.md 或 pack.json。',
    });
  }

  for (const ch of channelEntries) {
    const combined = [
      ch.title,
      ch.summary || '',
      ch.body,
      ch.pinnedComment || '',
      ...(ch.tags || []),
    ].join('\n');

    // 1. Reuse pr-sanitizer (tokens, emails, internal domains, local paths, IPs, phones)
    const sanitized = sanitizeContentForPR(combined);
    if (!sanitized.clean) {
      for (const f of sanitized.findings) {
        issues.push({
          severity: 'error',
          code: 'PRIVACY_OR_SECRET_LEAK',
          channel: ch.platform,
          message: `[${ch.label}] 检出敏感/隐私信息 (${f.type}: ${f.originalPreview})，发布前必须清理。`,
        });
      }
    }

    if (CREDENTIAL_PATTERN.test(combined)) {
      issues.push({
        severity: 'error',
        code: 'CREDENTIAL_PATTERN_DETECTED',
        channel: ch.platform,
        message: `[${ch.label}] 检出疑似 API Key / 凭证字符串。`,
      });
    }

    // 2. Custom forbidden terms (e.g. real name / employer name configured by user)
    for (const term of uniqueForbidden) {
      if (combined.toLowerCase().includes(term.toLowerCase())) {
        issues.push({
          severity: 'error',
          code: 'FORBIDDEN_TERM_MATCH',
          channel: ch.platform,
          message: `[${ch.label}] 命中自定义隐私红线词「${term}」。`,
        });
      }
    }

    // 3. Unresolved placeholders
    for (const rule of PLACEHOLDER_PATTERNS) {
      const m = combined.match(rule.regex);
      if (m && m.length > 0) {
        issues.push({
          severity: 'error',
          code: rule.code,
          channel: ch.platform,
          message: `[${ch.label}] 存在${rule.label}：${m.slice(0, 3).join(', ')}`,
        });
      }
    }

    // 4. Empty copy check
    if (!ch.title.trim() && !ch.body.trim()) {
      issues.push({
        severity: 'error',
        code: 'EMPTY_COPY',
        channel: ch.platform,
        message: `[${ch.label}] 标题与正文均为空。`,
      });
    }

    // 5. Platform-specific limits
    const meta = WORK_PLATFORM_META[ch.platform];
    if (ch.platform === 'xhs') {
      if (ch.title.trim().length > (meta.titleMax || 20)) {
        issues.push({
          severity: 'error',
          code: 'XHS_TITLE_TOO_LONG',
          channel: 'xhs',
          message: `[小红书] 标题 ${ch.title.trim().length} 字，超出 20 字硬上限。`,
        });
      }
      if (ch.body.trim().length > (meta.bodyMax || 1000)) {
        issues.push({
          severity: 'error',
          code: 'XHS_BODY_TOO_LONG',
          channel: 'xhs',
          message: `[小红书] 正文 ${ch.body.trim().length} 字，超出 1000 字上限。`,
        });
      }
      if (!ch.assets || ch.assets.length === 0) {
        issues.push({
          severity: 'error',
          code: 'COVER_IMAGE_MISSING',
          channel: 'xhs',
          message: '[小红书] 缺少封面/配图，图文笔记至少需要 1 张图片。',
        });
      }
      if (!ch.tags || ch.tags.length === 0) {
        issues.push({
          severity: 'warn',
          code: 'XHS_TAGS_MISSING',
          channel: 'xhs',
          message: '[小红书] 未检测到 #话题标签，建议绑定 3-5 个精准标签。',
        });
      }
    }

    if (ch.platform === 'wechat') {
      if (ch.summary && ch.summary.length > (meta.summaryMax || 120)) {
        issues.push({
          severity: 'warn',
          code: 'WECHAT_SUMMARY_TOO_LONG',
          channel: 'wechat',
          message: `[公众号] 摘要 ${ch.summary.length} 字，建议控制在 120 字以内。`,
        });
      }
      if (!ch.assets || ch.assets.length === 0) {
        issues.push({
          severity: 'warn',
          code: 'COVER_IMAGE_MISSING',
          channel: 'wechat',
          message: '[公众号] 未绑定头图（建议 2.35:1 封面）。',
        });
      }
    }

    if (ch.platform === 'x') {
      const posts = ch.body
        .split(/\n{2,}---+\n{2,}|\n(?=\d+\/\d+\s)/)
        .map((s) => s.trim())
        .filter(Boolean);
      const over = posts.filter((p) => p.length > 280);
      if (over.length > 0) {
        issues.push({
          severity: 'warn',
          code: 'X_POST_OVER_280',
          channel: 'x',
          message: `[X] 有 ${over.length} 条推文超过 280 字符（最长 ${Math.max(...over.map((p) => p.length))} 字符），建议拆 Thread。`,
        });
      }
    }

    // 6. Verify asset files exist on disk
    if (checkFiles) {
      for (const assetPath of ch.assets || []) {
        const resolved = path.isAbsolute(assetPath)
          ? assetPath
          : path.resolve(work.dirPath, assetPath);
        if (!(await pathExists(resolved))) {
          issues.push({
            severity: 'error',
            code: 'MEDIA_FILE_MISSING',
            channel: ch.platform,
            message: `[${ch.label}] 配图文件不存在：${path.basename(assetPath)}`,
          });
        }
      }
    }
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

async function scanSingleWorkDir(
  dirPath: string,
  sourceKind: 'social-works' | 'jobs' | 'blog',
  forbiddenTerms?: string[]
): Promise<CreatorWorkPack | null> {
  const workId = path.basename(dirPath);
  const entries = await fs.readdir(dirPath, { withFileTypes: true }).catch(() => []);
  if (entries.length === 0) return null;

  const images: string[] = [];
  const videos: string[] = [];
  const mdFiles: string[] = [];
  let hasPackJson = false;

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    if (!entry.isFile()) continue;
    if (entry.name === 'pack.json') hasPackJson = true;
    else if (IMAGE_EXT_RE.test(entry.name)) images.push(full);
    else if (VIDEO_EXT_RE.test(entry.name)) videos.push(full);
    else if (/\.md$/i.test(entry.name)) mdFiles.push(full);
  }

  images.sort();
  videos.sort();

  // Select primary markdown file
  let primaryMd: string | undefined;
  for (const preferred of PACK_MD_PRIORITY) {
    const found = mdFiles.find((f) => path.basename(f).toLowerCase() === preferred.toLowerCase());
    if (found) {
      primaryMd = found;
      break;
    }
  }
  if (!primaryMd && mdFiles.length > 0) primaryMd = mdFiles[0];

  if (!hasPackJson && !primaryMd && images.length === 0 && videos.length === 0) {
    return null;
  }

  let title = workId;
  let coverImage: string | undefined = images[0];
  let channels: Partial<Record<WorkPlatformKey, WorkChannelPack>> = {};
  let topicCluster: string | undefined;
  let coverStyle: string | undefined;
  let canonicalUrl: string | undefined;

  if (primaryMd) {
    const rawMd = await fs.readFile(primaryMd, 'utf-8').catch(() => '');
    const parsed = parseMarkdownWorkPack(rawMd, dirPath, images, primaryMd);
    title = parsed.title;
    coverImage = parsed.coverImage || coverImage;
    channels = parsed.channels;
  }

  // Merge secondary platform markdown files (e.g. WECHAT-COMEBACK-DRAFT.md alongside POST-PACK.md)
  for (const mdFile of mdFiles) {
    if (mdFile === primaryMd) continue;
    const baseLower = path.basename(mdFile).toLowerCase();
    if (baseLower === 'readme.md') continue;
    const rawExtra = await fs.readFile(mdFile, 'utf-8').catch(() => '');
    const parsedExtra = parseMarkdownWorkPack(rawExtra, dirPath, images, mdFile);
    for (const [k, v] of Object.entries(parsedExtra.channels)) {
      const pk = k as WorkPlatformKey;
      if (!channels[pk] && v) {
        channels[pk] = v;
      }
    }
  }

  // Merge pack.json if present (authoritative override)
  const packJsonPath = hasPackJson ? path.join(dirPath, 'pack.json') : undefined;
  if (packJsonPath) {
    try {
      const rawJson = await fs.readFile(packJsonPath, 'utf-8');
      const parsedJson = JSON.parse(rawJson) as Record<string, unknown>;
      if (typeof parsedJson.title === 'string' && parsedJson.title.trim()) {
        title = parsedJson.title.trim();
      }
      if (typeof parsedJson.topicCluster === 'string') topicCluster = parsedJson.topicCluster;
      if (typeof parsedJson.coverStyle === 'string') coverStyle = parsedJson.coverStyle;
      if (typeof parsedJson.canonicalUrl === 'string') canonicalUrl = parsedJson.canonicalUrl;

      if (parsedJson.channels && typeof parsedJson.channels === 'object') {
        const rawCh = parsedJson.channels as Record<string, Record<string, unknown>>;
        for (const [key, cfg] of Object.entries(rawCh)) {
          if (!(key in WORK_PLATFORM_META)) continue;
          const pk = key as WorkPlatformKey;
          const meta = WORK_PLATFORM_META[pk];
          const prev = channels[pk];
          let body = prev?.body || '';
          let chTitle = prev?.title || title;
          if (typeof cfg.body === 'string') body = cfg.body;
          else if (typeof cfg.bodyFile === 'string') {
            const bf = path.resolve(dirPath, cfg.bodyFile);
            if (await pathExists(bf)) body = await fs.readFile(bf, 'utf-8');
          }
          if (typeof cfg.title === 'string') chTitle = cfg.title;
          else if (typeof cfg.titleFile === 'string') {
            const tf = path.resolve(dirPath, cfg.titleFile);
            if (await pathExists(tf)) chTitle = (await fs.readFile(tf, 'utf-8')).trim();
          }
          const chAssets = Array.isArray(cfg.assets)
            ? cfg.assets.map((a) => path.resolve(dirPath, String(a)))
            : prev?.assets || (coverImage ? [coverImage] : []);
          channels[pk] = {
            platform: pk,
            label: meta.label,
            title: chTitle,
            body,
            summary: typeof cfg.summary === 'string' ? cfg.summary : prev?.summary,
            tags: Array.isArray(cfg.tags) ? cfg.tags.map(String) : prev?.tags || [],
            pinnedComment:
              typeof cfg.pinnedComment === 'string' ? cfg.pinnedComment : prev?.pinnedComment,
            assets: chAssets,
            status:
              cfg.status === 'published' || cfg.status === 'scheduled' || cfg.status === 'qa_pass'
                ? cfg.status
                : prev?.status || 'draft',
            method:
              cfg.method === 'postiz' || cfg.method === 'mcp-direct' || cfg.method === 'byo-cua'
                ? cfg.method
                : prev?.method || meta.defaultMethod,
            scheduledAt: typeof cfg.scheduledAt === 'string' ? cfg.scheduledAt : prev?.scheduledAt,
            postUrl: typeof cfg.postUrl === 'string' ? cfg.postUrl : prev?.postUrl,
            sourceFile: packJsonPath,
          };
        }
      }
    } catch {
      // ignore malformed pack.json and keep markdown parse
    }
  }

  const stat = await fs.stat(primaryMd || packJsonPath || dirPath).catch(() => null);
  const preflight = await runWorkPreflight(
    { workId, title, dirPath, channels, assets: images },
    { forbiddenTerms }
  );

  // Mark channels with no errors as qa_pass if still draft
  for (const ch of Object.values(channels)) {
    if (!ch || ch.status !== 'draft') continue;
    const hasChError = preflight.issues.some(
      (i) => i.severity === 'error' && (!i.channel || i.channel === ch.platform)
    );
    if (!hasChError) ch.status = 'qa_pass';
  }

  return {
    workId,
    title,
    sourceKind,
    dirPath,
    packJsonPath,
    primaryMarkdownPath: primaryMd,
    topicCluster,
    coverStyle,
    canonicalUrl,
    coverImage,
    assets: images,
    videos,
    channels,
    preflight,
    updatedAt: stat ? stat.mtime.toISOString() : new Date().toISOString(),
  };
}

export async function scanCreatorWorks(opts: {
  workspaceDir: string;
  socialWorksDir?: string;
  jobsDir?: string;
  forbiddenTerms?: string[];
}): Promise<{
  socialWorksDir: string;
  jobsDir: string;
  works: CreatorWorkPack[];
}> {
  const socialWorksDir = path.resolve(opts.socialWorksDir || defaultSocialWorksDir());
  const jobsDir = path.resolve(opts.jobsDir || path.join(opts.workspaceDir, 'jobs'));
  const works: CreatorWorkPack[] = [];
  const seenIds = new Set<string>();

  const scanRoot = async (rootDir: string, kind: 'social-works' | 'jobs') => {
    if (!(await pathExists(rootDir))) return;
    const entries = await fs.readdir(rootDir, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
      const fullDir = path.join(rootDir, entry.name);
      const pack = await scanSingleWorkDir(fullDir, kind, opts.forbiddenTerms);
      if (!pack) continue;
      if (seenIds.has(pack.workId)) {
        pack.workId = `${kind}:${pack.workId}`;
      }
      seenIds.add(pack.workId);
      works.push(pack);
    }
  };

  await scanRoot(socialWorksDir, 'social-works');
  await scanRoot(jobsDir, 'jobs');

  works.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { socialWorksDir, jobsDir, works };
}

export function buildByoCuaPublishPrompt(
  work: CreatorWorkPack,
  platform: WorkPlatformKey,
  opts?: {
    mode?: 'draft-first' | 'direct';
  }
): string {
  const meta = WORK_PLATFORM_META[platform];
  const ch = work.channels[platform];
  const mode = opts?.mode || 'draft-first';
  const title = ch?.title || work.title;
  const body = ch?.body || '';
  const tags = ch?.tags?.length ? ch.tags.join(' ') : '（无额外标签）';
  const pinned = ch?.pinnedComment || '（无）';
  const assets = (ch?.assets?.length ? ch.assets : work.assets).slice(0, 9);
  const assetsBlock =
    assets.length > 0
      ? assets.map((a, idx) => `  ${idx + 1}. ${a}`).join('\n')
      : '  （无配图）';

  const confirmStep =
    mode === 'draft-first'
      ? '3. **安全边界（Draft-First）**：填完并核对排版无错位后，**在点击最终「发布」按钮前先停下，截图发给我确认**。\n4. 等我回复确认后，再点击发布。'
      : '3. 核对标题、正文、配图顺序与话题标签无错位后，直接点击发布。';

  return [
    `你现在的任务是帮我在本机已登录的 Chrome 浏览器中，把一份本地创作包发布到【${meta.label}】。`,
    '',
    '【素材清单】',
    `- 作品 ID：${work.workId}`,
    `- 目标平台：${meta.label} (${platform})`,
    `- 标题：${title}`,
    ch?.summary ? `- 摘要：${ch.summary}` : null,
    `- 来源文件：${ch?.sourceFile || work.primaryMarkdownPath || work.dirPath}`,
    `- 话题标签：${tags}`,
    `- 评论区置顶/补充：${pinned}`,
    '- 配图路径（按顺序上传）：',
    assetsBlock,
    '',
    '【正文内容（严格按原文发布，不要擅自改写语气或添加推销词）】',
    '```text',
    body || '（正文为空，请先在源文件中补充）',
    '```',
    '',
    '【执行步骤与安全边界】',
    `1. 打开 Chrome 中【${meta.label}】创作者后台的发布页。如果检测到未登录或弹出验证码，立即停下让我手动处理。`,
    '2. 按顺序上传全部配图，填入标题、正文和话题标签，检查排版无明显错位。',
    confirmStep,
    '5. 发布完成后进入已发布作品页，复制真实线上 URL 并截一张发布成功截图。',
    '6. 把「真实线上 URL」返回给我（若你有终端权限，直接运行下方回执命令记录上线时间线）：',
    `   aimake receipt record ${work.workId} --platform ${platform} --url "<真实线上URL>" --status published`,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function buildByoCuaInspectPrompt(
  work: Pick<CreatorWorkPack, 'workId' | 'title'>,
  platform: WorkPlatformKey,
  postUrl: string,
  windowLabel: 'T+24h' | 'T+7d' | 'T+30d' = 'T+24h'
): string {
  const meta = WORK_PLATFORM_META[platform];
  return [
    `请你帮我巡检已发布作品在【${meta.label}】的最新数据表现，并抓取高价值评论：`,
    '',
    '【目标作品】',
    `- 作品 ID：${work.workId}`,
    `- 作品标题：${work.title}`,
    `- 线上链接：${postUrl}`,
    `- 巡检窗口：${windowLabel}`,
    '',
    '【执行步骤】',
    '1. 在 Chrome 中打开上述链接或对应平台创作者后台数据页。',
    '2. 读取以下字段（缺失的留空，不要编造）：',
    '   - views（阅读/曝光/播放）',
    '   - likes（点赞）',
    '   - saves（收藏）',
    '   - comments（评论数）',
    '   - shares（转发/分享）',
    '   - top_questions（摘录最多 3 条读者的真实提问或反驳原话）',
    '3. 整理为下面命令并执行（或直接输出给我复制执行）：',
    `   aimake metrics record ${work.workId} --platform ${platform} --window ${windowLabel} --views <N> --likes <N> --saves <N> --comments <N> --shares <N> --notes "<核心评论洞察>"`,
  ].join('\n');
}
