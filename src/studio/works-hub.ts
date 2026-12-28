import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const execFileAsync = promisify(execFile);
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import { sanitizeContentForPR } from '../sanitizer/pr-sanitizer.js';
import type { PublishTier, WorkQualityRating } from './work-rating.js';

export type WorkPlatformKey =
  | 'xhs'
  | 'douyin'
  | 'jike'
  | 'wechat'
  | 'x'
  | 'zhihu'
  | 'juejin'
  | 'devto'
  | 'bilibili'
  | 'youtube'
  | 'bluesky';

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
  douyin: {
    label: '抖音',
    shortLabel: '抖音',
    defaultMethod: 'byo-cua',
    aspectHint: '3:4',
    titleMax: 30,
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
    summaryMax: 100,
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
  youtube: {
    label: 'YouTube',
    shortLabel: 'YouTube',
    defaultMethod: 'postiz',
    aspectHint: '16:9',
    titleMax: 100,
  },
  bluesky: {
    label: 'Bluesky',
    shortLabel: 'Bluesky',
    defaultMethod: 'postiz',
    aspectHint: '16:9',
    bodyMax: 300,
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
  author?: string;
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
  rating?: WorkQualityRating;
  publishWeight?: number;
  publishTier?: PublishTier;
  updatedAt: string;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|svg)$/i;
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

export interface StudioUserConfig {
  contentSources: string[];
  ledgerPath?: string;
  updatedAt: string;
}

export function expandHomePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return trimmed;
  if (trimmed === '~') return os.homedir();
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return path.join(os.homedir(), trimmed.slice(2));
  }
  return path.resolve(trimmed);
}

export function resolveStudioUserConfigPath(): string {
  const envPath = process.env.AIMAKE_STUDIO_CONFIG_PATH?.trim();
  if (envPath) return expandHomePath(envPath);
  return path.join(os.homedir(), '.aimake', 'studio-config.json');
}

const STUDIO_USER_CFG_CACHE = new Map<string, { sig: string; cfg: StudioUserConfig }>();

export async function loadStudioUserConfig(): Promise<StudioUserConfig> {
  const filePath = resolveStudioUserConfigPath();
  let sig: string | null = null;
  try {
    const st = fsSync.statSync(filePath, { bigint: true });
    sig = `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`;
  } catch {
    STUDIO_USER_CFG_CACHE.delete(filePath);
    return { contentSources: [], updatedAt: new Date().toISOString() };
  }
  const cached = STUDIO_USER_CFG_CACHE.get(filePath);
  if (cached && cached.sig === sig) {
    return {
      ...cached.cfg,
      contentSources: cached.cfg.contentSources.slice(),
    };
  }
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StudioUserConfig>;
    const cfg: StudioUserConfig = {
      contentSources: Array.isArray(parsed.contentSources)
        ? parsed.contentSources.map((s) => String(s).trim()).filter(Boolean)
        : [],
      ledgerPath: typeof parsed.ledgerPath === 'string' && parsed.ledgerPath.trim() ? parsed.ledgerPath.trim() : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
    STUDIO_USER_CFG_CACHE.set(filePath, { sig, cfg });
    return { ...cfg, contentSources: cfg.contentSources.slice() };
  } catch {
    STUDIO_USER_CFG_CACHE.delete(filePath);
    return { contentSources: [], updatedAt: new Date().toISOString() };
  }
}

export async function saveStudioUserConfig(next: Partial<StudioUserConfig>): Promise<StudioUserConfig> {
  const current = await loadStudioUserConfig();
  const merged: StudioUserConfig = {
    contentSources: Array.isArray(next.contentSources)
      ? Array.from(new Set(next.contentSources.map((s) => String(s).trim()).filter(Boolean)))
      : current.contentSources,
    ledgerPath:
      next.ledgerPath !== undefined
        ? next.ledgerPath.trim() || undefined
        : current.ledgerPath,
    updatedAt: new Date().toISOString(),
  };
  const filePath = resolveStudioUserConfigPath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpCfg = `${filePath}.${process.pid}.${Date.now()}.${randomUUID()}.tmp`;
  await fs.writeFile(tmpCfg, JSON.stringify(merged, null, 2) + '\n', 'utf-8');
  await fs.rename(tmpCfg, filePath);
  STUDIO_USER_CFG_CACHE.delete(filePath);
  invalidateWorksScanCache();
  return merged;
}

export function defaultSocialWorksDir(): string {
  const fromEnv = (process.env.AIMAKE_WORKS_DIR || process.env.AIMAKE_SOCIAL_WORKS_DIR || '').trim();
  if (fromEnv) {
    const first = fromEnv.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)[0];
    if (first) return expandHomePath(first);
  }
  return path.join(process.cwd(), 'works');
}

export async function resolveCreatorContentDirs(opts: {
  workspaceDir: string;
  socialWorksDir?: string;
  contentSources?: string[];
  jobsDir?: string;
}): Promise<string[]> {
  const dirs: string[] = [];
  const pushDir = (raw?: string) => {
    if (!raw || !raw.trim()) return;
    const resolved = expandHomePath(raw);
    if (!dirs.includes(resolved)) dirs.push(resolved);
  };

  // 1. Explicit caller / CLI directory
  pushDir(opts.socialWorksDir);

  // 2. Explicit workspace contentSources[]
  for (const s of opts.contentSources || []) pushDir(s);

  // 3. Env override (AIMAKE_WORKS_DIR or AIMAKE_SOCIAL_WORKS_DIR, comma-separated)
  const envRaw = (process.env.AIMAKE_WORKS_DIR || process.env.AIMAKE_SOCIAL_WORKS_DIR || '').trim();
  if (envRaw) {
    for (const part of envRaw.split(/[,\n]/)) pushDir(part);
  }

  // 4. Workspace config (.aimake/workspace.json) contentSources[]
  try {
    const wsCfgRaw = await fs.readFile(path.join(opts.workspaceDir, '.aimake', 'workspace.json'), 'utf-8');
    const wsCfg = JSON.parse(wsCfgRaw) as { contentSources?: string[] };
    for (const s of wsCfg.contentSources || []) pushDir(s);
  } catch {
    // ignore if workspace.json is absent
  }

  // 5. Convention-over-configuration inside workspaceDir
  pushDir(path.join(opts.workspaceDir, 'works'));
  pushDir(path.join(opts.workspaceDir, 'social-works'));
  pushDir(opts.jobsDir || path.join(opts.workspaceDir, 'jobs'));

  // 6. User-local global config (~/.aimake/studio-config.json)
  const userCfg = await loadStudioUserConfig();
  for (const s of userCfg.contentSources) pushDir(s);

  return dirs;
}

export async function resolveCreatorLedgerPath(opts: {
  workspaceDir: string;
  socialWorksDir?: string;
  contentSources?: string[];
  ledgerPath?: string;
}): Promise<string> {
  if (opts.ledgerPath && opts.ledgerPath.trim()) {
    return expandHomePath(opts.ledgerPath);
  }
  const userCfg = await loadStudioUserConfig();
  if (userCfg.ledgerPath) {
    return expandHomePath(userCfg.ledgerPath);
  }
  const dirs = await resolveCreatorContentDirs(opts);
  for (const d of dirs) {
    const candidate = path.join(d, 'ledger.jsonl');
    if (await pathExists(candidate)) return candidate;
  }
  if (opts.socialWorksDir && opts.socialWorksDir.trim()) {
    return path.join(expandHomePath(opts.socialWorksDir), 'ledger.jsonl');
  }
  return path.join(path.resolve(opts.workspaceDir), '.aimake', 'ledger.jsonl');
}

export async function seedStarterWorkPack(targetRootDir: string): Promise<{ workId: string; dirPath: string }> {
  const workId = '00-hello-aimake';
  const dirPath = path.join(expandHomePath(targetRootDir), workId);
  await fs.mkdir(dirPath, { recursive: true });
  const coverSvg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440">',
    '  <rect width="1080" height="1440" fill="#F8F7F4"/>',
    '  <rect x="72" y="72" width="936" height="1296" rx="32" fill="#FFFFFF" stroke="#E5E4DF" stroke-width="4"/>',
    '  <rect x="132" y="156" width="140" height="10" rx="5" fill="#2563EB"/>',
    '  <text x="132" y="340" font-family="Inter, -apple-system, sans-serif" font-size="76" font-weight="800" fill="#111827">Aimake Studio</text>',
    '  <text x="132" y="450" font-family="Inter, -apple-system, sans-serif" font-size="60" font-weight="700" fill="#1F2937">本地创作者控制面</text>',
    '  <text x="132" y="560" font-family="Inter, -apple-system, sans-serif" font-size="38" fill="#4B5563">一处写稿 · 多平台预览 · 红线质检 · 热度复盘</text>',
    '  <rect x="132" y="700" width="816" height="440" rx="24" fill="#EFF6FF"/>',
    '  <text x="180" y="810" font-family="Inter, -apple-system, sans-serif" font-size="34" font-weight="700" fill="#1D4ED8">01  作品预览与红线质检门</text>',
    '  <text x="180" y="900" font-family="Inter, -apple-system, sans-serif" font-size="34" font-weight="700" fill="#1D4ED8">02  7 列月历排期 + BYO-CUA 指挥</text>',
    '  <text x="180" y="990" font-family="Inter, -apple-system, sans-serif" font-size="34" font-weight="700" fill="#1D4ED8">03  上线时间线 + Decision-First 复盘</text>',
    '  <text x="132" y="1280" font-family="JetBrains Mono, monospace" font-size="28" fill="#6B7280">STARTER PACK · LOCAL-FIRST</text>',
    '</svg>',
  ].join('\n');
  const postPackMd = [
    '# 示例作品包：用本地创作者工作区跑通多平台发布',
    '',
    '**封面图**：`01-cover.svg`',
    '',
    '## 一、小红书',
    '',
    '**配图**：`01-cover.svg`',
    '',
    '**标题（18 字）**：',
    '`一个本地文件夹，跑通多平台创作与复盘`',
    '',
    '**正文**：',
    '写完一篇内容，最耗精力的往往不是写稿，而是反复切平台改格式、查敏感词、记发布链接和复盘数据。',
    '',
    '现在只需要把文稿和封面放进本地 `works/` 文件夹，Aimake Studio 会自动完成多平台预览、字数与红线质检，并生成 BYO-CUA 发布指令。发完一条回执就能沉淀到上线时间线和热度决策台。',
    '',
    '**话题标签**：`#效率工具` `#AI工作流` `#自媒体运营` `#开源项目` `#内容创作`',
    '',
    '## 二、微信公众号',
    '',
    '**标题**：`本地优先的多平台创作者工作流：从写稿到热度复盘`',
    '',
    '**摘要**：把作品包、发布排期、上线时间线与热度复盘收敛到同一个本地 Git 工作区，零云端锁定。',
    '',
    '**正文**：',
    '这是一个由 Aimake Studio 自动生成的开源示例作品包。你可以直接修改本文件，或在左下角「品牌与设置」中挂载你已有的本地作品目录。',
    '',
    '## 三、X (Twitter)',
    '',
    '```text',
    'Local-first creator control plane: preview multi-platform packs, gate redlines, schedule on a 7-day calendar, and track published receipts in plain ledger.jsonl.',
    '```',
  ].join('\n');
  await fs.writeFile(path.join(dirPath, '01-cover.svg'), coverSvg, 'utf-8');
  await fs.writeFile(path.join(dirPath, 'POST-PACK.md'), postPackMd, 'utf-8');
  invalidateWorksScanCache();
  return { workId, dirPath };
}

function detectPlatformFromHeading(heading: string): WorkPlatformKey | null {
  const h = heading.toLowerCase();
  if (/小红书|xiaohongshu|\bxhs\b/.test(h)) return 'xhs';
  if (/抖音|douyin/.test(h)) return 'douyin';
  if (/即刻|\bjike\b/.test(h)) return 'jike';
  if (/公众号|微信|wechat/.test(h)) return 'wechat';
  if (/知乎|zhihu/.test(h)) return 'zhihu';
  if (/掘金|juejin/.test(h)) return 'juejin';
  if (/dev\.to|\bdevto\b/.test(h)) return 'devto';
  if (/b站|bilibili|哔哩/.test(h)) return 'bilibili';
  if (/youtube|\byt\b|油管/.test(h)) return 'youtube';
  if (/bluesky|\bbsky\b/.test(h)) return 'bluesky';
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

function stripListPrefix(line: string): string {
  return line.replace(/^\s*(?:[-*+]\s+|\d+\.\s+)/, '').trim();
}

function extractInlineField(section: string, labelPattern: RegExp): string {
  const lines = section.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = stripListPrefix(lines[i]);
    const match = line.match(labelPattern);
    if (!match) continue;
    const remainder = (match[1] || '').trim();
    if (remainder) return stripBackticks(remainder);
    for (let j = i + 1; j < lines.length; j += 1) {
      const next = stripListPrefix(lines[j]);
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

  // 2. Look for **正文** or **文案** marker (tolerating Markdown list prefixes) and capture until next metadata heading
  const bodyMarker = section.match(/(?:^|\r?\n)\s*(?:[-*+]\s+|\d+\.\s+)?\*\*(?:正文|文案)[^*\n]*\*\*[：:]?\s*\r?\n([\s\S]*)/);
  if (bodyMarker && bodyMarker[1]) {
    const raw = bodyMarker[1];
    const stopIdx = raw.search(/\r?\n\s*(?:[-*+]\s+|\d+\.\s+)?\*\*(?:⚠️|必绑|话题|标签|发后|置顶|配图|封面|发布设置)/);
    return (stopIdx >= 0 ? raw.slice(0, stopIdx) : raw).trim();
  }

  // 3. Fallback: strip heading line, metadata lines, horizontal rules, and stray backtick-only title lines
  const rawLines = section.split(/\r?\n/).slice(1);
  const cleaned: string[] = [];
  let skipNextValueLine = false;
  for (const line of rawLines) {
    const t = stripListPrefix(line);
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

function parseFrontmatterAuthor(markdown: string): string | undefined {
  const fmMatch = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!fmMatch) return undefined;
  const line = fmMatch[1].match(/^(?:author|actor)\s*:\s*(.+)$/im);
  if (!line || !line[1]) return undefined;
  let val = line[1].trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    try {
      val = val.startsWith('"') ? JSON.parse(val) : val.slice(1, -1);
    } catch {
      val = val.slice(1, -1);
    }
  }
  const cleaned = String(val || '').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 64) : undefined;
}

export function parseMarkdownWorkPack(
  markdown: string,
  dirPath: string,
  allImages: string[],
  sourceFile: string
): {
  title: string;
  author?: string;
  coverImage?: string;
  channels: Partial<Record<WorkPlatformKey, WorkChannelPack>>;
} {
  const h1Match = markdown.match(/^#\s+(.+)$/m);
  const workTitle = h1Match ? h1Match[1].trim() : path.basename(dirPath);
  const fmAuthor = parseFrontmatterAuthor(markdown);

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
  // A plain manuscript may contain headings that resemble channel names.
  // Only the wrapper emitted by createPlainMarkdownWork is structural.
  if (/^---\r?\n[^]*?^kind: "article"\r?\n[^]*?^---\r?\n/m.test(markdown) &&
      markdown.startsWith('---') && markdown.includes('## 微信公众号')) {
    const body = markdown.slice(markdown.indexOf('## 微信公众号') + '## 微信公众号'.length).trim();
    channels.wechat = { platform: 'wechat', label: WORK_PLATFORM_META.wechat.label,
      title: workTitle, body, tags: [], assets: allImages, status: 'draft',
      method: WORK_PLATFORM_META.wechat.defaultMethod, sourceFile };
    return { title: workTitle, ...(fmAuthor ? { author: fmAuthor } : {}), coverImage, channels };
  }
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
    const xhsFallbackImages = allImages.filter((f) => !/-en\.[a-z0-9]+$/i.test(f));
    const mergedXhsAssets =
      platform === 'xhs' && xhsFallbackImages.length > 1
        ? (referenced.length > 0
            ? Array.from(new Set([...referenced, ...xhsFallbackImages])).slice(0, 9)
            : xhsFallbackImages.slice(0, 9))
        : null;
    const assets =
      mergedXhsAssets
        ? mergedXhsAssets
        : referenced.length > 0
          ? referenced
          : coverImage
            ? [coverImage]
            : allImages.slice(0, 4);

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

  return { title: workTitle, ...(fmAuthor ? { author: fmAuthor } : {}), coverImage, channels };
}

export function getEnvForbiddenTerms(): string[] {
  const raw = process.env.AIMAKE_FORBIDDEN_TERMS || '';
  return raw
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function runWorkPreflight(
  work: Pick<CreatorWorkPack, 'workId' | 'title' | 'dirPath' | 'channels' | 'assets'> & { videos?: string[] },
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
      } else {
        const hasVideo = (work.videos && work.videos.length > 0) || ch.assets.some((f) => /\.(mp4|mov|webm)$/i.test(f));
        const zhImages = ch.assets.filter(
          (f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f),
        );
        if (!hasVideo && zhImages.length === 1) {
          issues.push({
            severity: 'warn',
            code: 'XHS_SINGLE_IMAGE',
            channel: 'xhs',
            message: '[小红书] 仅 1 张封面图，缺少内页轮播，建议补至 3–4 张再发。',
          });
        }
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

  // Skip retired/superseded works marked with .archived so they don't pollute active preflight redlines
  if (entries.some((e) => e.name === '.archived')) return null;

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
  let author: string | undefined;
  let coverImage: string | undefined = images[0];
  let channels: Partial<Record<WorkPlatformKey, WorkChannelPack>> = {};
  let topicCluster: string | undefined;
  let coverStyle: string | undefined;
  let canonicalUrl: string | undefined;

  if (primaryMd) {
    const rawMd = await fs.readFile(primaryMd, 'utf-8').catch(() => '');
    const parsed = parseMarkdownWorkPack(rawMd, dirPath, images, primaryMd);
    title = parsed.title;
    if (parsed.author) author = parsed.author;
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
    if (!author && parsedExtra.author) author = parsedExtra.author;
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
      if (parsedJson.archived === true) return null;
      if (typeof parsedJson.title === 'string' && parsedJson.title.trim()) {
        title = parsedJson.title.trim();
      }
      const jsonAuthor = typeof parsedJson.author === 'string' ? parsedJson.author : typeof parsedJson.actor === 'string' ? parsedJson.actor : '';
      if (jsonAuthor.trim()) {
        author = jsonAuthor.replace(/\s+/g, ' ').trim().slice(0, 64);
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
    { workId, title, dirPath, channels, assets: images, videos },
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
    ...(author ? { author } : {}),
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

export interface WorksScanResult {
  socialWorksDir: string;
  contentDirs: string[];
  jobsDir: string;
  works: CreatorWorkPack[];
}

const WORKS_SCAN_TTL_MS = 2500;
const WORKS_SCAN_CACHE = new Map<string, { expiresAt: number; result: WorksScanResult }>();
const WORKS_SCAN_INFLIGHT = new Map<string, Promise<WorksScanResult>>();

export function invalidateWorksScanCache(): void {
  WORKS_SCAN_CACHE.clear();
  WORKS_SCAN_INFLIGHT.clear();
}

export async function scanCreatorWorks(opts: {
  workspaceDir: string;
  socialWorksDir?: string;
  contentSources?: string[];
  jobsDir?: string;
  forbiddenTerms?: string[];
  bypassCache?: boolean;
}): Promise<WorksScanResult> {
  const contentDirs = await resolveCreatorContentDirs(opts);
  const socialWorksDir = opts.socialWorksDir
    ? expandHomePath(opts.socialWorksDir)
    : contentDirs[0] || path.join(path.resolve(opts.workspaceDir), 'works');
  const jobsDir = path.resolve(opts.jobsDir || path.join(opts.workspaceDir, 'jobs'));
  const cacheKey = JSON.stringify({
    contentDirs,
    socialWorksDir,
    jobsDir,
    forbidden: [...(opts.forbiddenTerms || []), ...getEnvForbiddenTerms()],
  });

  const now = Date.now();
  if (!opts.bypassCache) {
    const cached = WORKS_SCAN_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.result;
    }
    const inflight = WORKS_SCAN_INFLIGHT.get(cacheKey);
    if (inflight) {
      return inflight;
    }
  }

  const run = (async (): Promise<WorksScanResult> => {
    const rootResults = await Promise.all(
      contentDirs.map(async (rootDir) => {
        const kind: 'social-works' | 'jobs' = path.basename(rootDir) === 'jobs' ? 'jobs' : 'social-works';
        if (!(await pathExists(rootDir))) return [] as Array<{ kind: 'social-works' | 'jobs'; pack: CreatorWorkPack }>;
        const entries = await fs.readdir(rootDir, { withFileTypes: true }).catch(() => []);
        const candidateDirs = entries.filter(
          (e) => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_')
        );
        const packs = await Promise.all(
          candidateDirs.map((entry) =>
            scanSingleWorkDir(path.join(rootDir, entry.name), kind, opts.forbiddenTerms)
          )
        );
        return packs
          .filter((p): p is CreatorWorkPack => Boolean(p))
          .map((pack) => ({ kind, pack }));
      })
    );

    const works: CreatorWorkPack[] = [];
    const seenIds = new Set<string>();
    for (const group of rootResults) {
      for (const { kind, pack } of group) {
        if (seenIds.has(pack.workId)) {
          pack.workId = `${kind}:${pack.workId}`;
        }
        seenIds.add(pack.workId);
        works.push(pack);
      }
    }

    works.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const result: WorksScanResult = { socialWorksDir, contentDirs, jobsDir, works };
    WORKS_SCAN_CACHE.set(cacheKey, { expiresAt: Date.now() + WORKS_SCAN_TTL_MS, result });
    return result;
  })();

  WORKS_SCAN_INFLIGHT.set(cacheKey, run);
  try {
    return await run;
  } finally {
    WORKS_SCAN_INFLIGHT.delete(cacheKey);
  }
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

export const CREATOR_WORKSPACE_GITIGNORE = [
  '# Aimake Studio Creator Workspace — track text/packs/ledger, ignore heavy media & local caches',
  '.DS_Store',
  'Thumbs.db',
  'exports/',
  'publish-bundles/',
  'imports/*.mp4',
  'imports/*.mov',
  'imports/*.mkv',
  'imports/*.wav',
  'imports/*.m4a',
  '.aimake/v3-assets.json',
  '.aimake/device-source-map.json',
  '.aimake/imported-events.jsonl',
  '.aimake/sources-index.json',
  '.aimake/run-history.json',
  '.aimake/studio-runtime.json',
  '.aimake/last-opened-deck.txt',
  '.aimake/feed-history/',
  '.aimake/feed-scheduler.json',
  '.aimake/works/',
  '.aimake/workspace-manifest.json',
  '.aimake/kb-index.json',
  '.aimake/kb-handoff-packs/',
  '',
].join('\n');

export interface CreatorGitStatus {
  isGitRepo: boolean;
  repoRoot?: string;
  repoName?: string;
  branch?: string;
  changedCount: number;
  stagedCount: number;
  untrackedCount: number;
  changedFiles?: string[];
  clean: boolean;
}

async function runGit(cwd: string, args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      timeout: 8000,
      maxBuffer: 2 * 1024 * 1024,
    });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return { ok: false, stdout: String(e.stdout || '').trim(), stderr: String(e.stderr || e.message || '').trim() };
  }
}

const GIT_STATUS_TTL_MS = 3000;
const GIT_STATUS_CACHE = new Map<string, { expiresAt: number; status: CreatorGitStatus }>();
const GIT_STATUS_INFLIGHT = new Map<string, Promise<CreatorGitStatus>>();

export function invalidateGitStatusCache(): void {
  GIT_STATUS_CACHE.clear();
  GIT_STATUS_INFLIGHT.clear();
}

export async function getCreatorGitStatus(targetDir: string, bypassCache = false): Promise<CreatorGitStatus> {
  const absDir = expandHomePath(targetDir);
  const now = Date.now();
  if (!bypassCache) {
    const cached = GIT_STATUS_CACHE.get(absDir);
    if (cached && cached.expiresAt > now) return cached.status;
    const inflight = GIT_STATUS_INFLIGHT.get(absDir);
    if (inflight) return inflight;
  }
  const run = (async (): Promise<CreatorGitStatus> => {
  if (!(await pathExists(absDir))) {
    return { isGitRepo: false, changedCount: 0, stagedCount: 0, untrackedCount: 0, clean: true };
  }
  const top = await runGit(absDir, ['rev-parse', '--show-toplevel']);
  if (!top.ok || !top.stdout) {
    return { isGitRepo: false, changedCount: 0, stagedCount: 0, untrackedCount: 0, clean: true };
  }
  const repoRoot = top.stdout;
  const [branchRes, statusRes] = await Promise.all([
    runGit(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']),
    runGit(repoRoot, ['status', '--porcelain']),
  ]);
  const lines = statusRes.ok && statusRes.stdout ? statusRes.stdout.split(/\r?\n/).filter(Boolean) : [];
  let stagedCount = 0;
  let untrackedCount = 0;
  for (const line of lines) {
    if (line.startsWith('??')) untrackedCount += 1;
    else if (line[0] && line[0] !== ' ') stagedCount += 1;
  }
  return {
    isGitRepo: true,
    repoRoot,
    repoName: path.basename(repoRoot),
    branch: branchRes.ok && branchRes.stdout ? branchRes.stdout : 'main',
    changedCount: lines.length,
    stagedCount,
    untrackedCount,
    changedFiles: lines.slice(0, 12),
    clean: lines.length === 0,
  };
  })();
  GIT_STATUS_INFLIGHT.set(absDir, run);
  try {
    const status = await run;
    GIT_STATUS_CACHE.set(absDir, { expiresAt: Date.now() + GIT_STATUS_TTL_MS, status });
    return status;
  } finally {
    GIT_STATUS_INFLIGHT.delete(absDir);
  }
}

export async function initCreatorGitRepo(workspaceDir: string): Promise<{ initialized: boolean; committed: boolean; commitSha?: string }> {
  const absDir = expandHomePath(workspaceDir);
  invalidateGitStatusCache();
  const status = await getCreatorGitStatus(absDir, true);
  let initialized = false;
  if (!status.isGitRepo) {
    const initRes = await runGit(absDir, ['init', '-b', 'main']);
    if (!initRes.ok) {
      await runGit(absDir, ['init']);
    }
    initialized = true;
  }
  const hasCommit = await runGit(absDir, ['rev-parse', '--verify', 'HEAD']);
  if (hasCommit.ok) {
    return { initialized, committed: false, commitSha: hasCommit.stdout.slice(0, 7) };
  }
  await runGit(absDir, ['add', '-A']);
  const commitRes = await runGit(absDir, [
    '-c', 'user.name=Aimake Studio',
    '-c', 'user.email=studio@aimake.local',
    'commit', '-m', 'chore: init aimake creator workspace',
  ]);
  if (!commitRes.ok) {
    return { initialized, committed: false };
  }
  invalidateGitStatusCache();
  const head = await runGit(absDir, ['rev-parse', '--short', 'HEAD']);
  return { initialized, committed: true, commitSha: head.ok ? head.stdout : undefined };
}

export async function createCreatorGitSnapshot(
  targetDir: string,
  customMessage?: string
): Promise<{ ok: boolean; commitSha?: string; message: string; nothingToCommit?: boolean; error?: string }> {
  invalidateGitStatusCache();
  const status = await getCreatorGitStatus(targetDir, true);
  if (!status.isGitRepo || !status.repoRoot) {
    return { ok: false, message: '', error: 'Target directory is not a Git repository' };
  }
  if (status.clean) {
    return { ok: true, message: 'Working tree clean', nothingToCommit: true };
  }
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const msg = (customMessage || '').trim() || `chore(works): studio snapshot ${stamp}`;
  const addRes = await runGit(status.repoRoot, ['add', '-A']);
  if (!addRes.ok) {
    return { ok: false, message: msg, error: addRes.stderr || 'git add failed' };
  }
  let commitRes = await runGit(status.repoRoot, ['commit', '-m', msg]);
  if (!commitRes.ok && /user\.name|user\.email|Please tell me who you are/i.test(commitRes.stderr)) {
    commitRes = await runGit(status.repoRoot, [
      '-c', 'user.name=Aimake Studio',
      '-c', 'user.email=studio@aimake.local',
      'commit', '-m', msg,
    ]);
  }
  if (!commitRes.ok) {
    return { ok: false, message: msg, error: commitRes.stderr || 'git commit failed' };
  }
  const head = await runGit(status.repoRoot, ['rev-parse', '--short', 'HEAD']);
  invalidateGitStatusCache();
  return { ok: true, commitSha: head.ok ? head.stdout : undefined, message: msg };
}
