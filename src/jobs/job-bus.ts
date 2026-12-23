import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { AspectRatio, ExportFormat, SupportedLocale } from '../schema/types.js';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { exportDeckBundle } from '../renderer/exporter-media.js';
import { buildPlgPinnedComment, buildUtmParams, injectUtmParams, type UtmParams } from '../analytics/utm.js';

export type JobStage =
  | 'idea'
  | 'researching'
  | 'assets_pending'
  | 'drafted'
  | 'rendered'
  | 'published';

export type JobChannel =
  | 'xhs'
  | 'wechat'
  | 'x'
  | 'youtube'
  | 'reddit'
  | 'linkedin'
  | 'zhihu'
  | 'juejin'
  | 'web'
  | 'pptx'
  | 'html'
  | 'pdf'
  | 'video';

export type PublishMode =
  | 'api_auto'
  | 'api_draft'
  | 'postiz_draft'
  | 'cdp_draft'
  | 'manual_pack';

export interface JobManifest {
  schemaVersion: 1;
  id: string;
  title: string;
  idea: string;
  template: string;
  aspect: AspectRatio;
  locale: SupportedLocale;
  channels: JobChannel[];
  stage: JobStage;
  createdAt: string;
  updatedAt: string;
}

export interface AssetRequestItem {
  id: string;
  slideIndex: number;
  placement: 'background' | 'inset';
  aspect: AspectRatio;
  width: number;
  height: number;
  filename: string;
  alt: string;
  prompt: string;
  styleHint?: string;
  status: 'pending' | 'ready';
  resolvedPath?: string;
  updatedAt: string;
}

export interface AssetRequestManifest {
  schemaVersion: 1;
  jobId: string;
  requests: AssetRequestItem[];
}

export interface PlatformCopy {
  title: string;
  body: string;
  pinnedComment?: string;
  threadPosts?: string[];
  tags: string[];
}

export interface PublishHandoffItemV2 {
  channel: JobChannel;
  accountId?: string;
  publishMode: PublishMode;
  status: 'pending' | 'draft_saved' | 'published' | 'failed';
  /** Backward-compatible v1 top-level fields mirrored from copy */
  title: string;
  summary: string;
  copy: PlatformCopy;
  files: string[];
  videoFiles?: string[];
  tags: string[];
  targetUrl?: string;
  utm?: UtmParams;
  receiptId?: string;
  externalPostId?: string;
  publishedUrl?: string;
  publishedAt?: string;
}

export interface PublishHandoffV2 {
  schemaVersion: 2;
  jobId: string;
  contentId: string;
  sourceSha256: string;
  title: string;
  template: string;
  aspect: string;
  hookStyle?: string;
  updatedAt: string;
  items: PublishHandoffItemV2[];
}

export type PublishHandoffItem = PublishHandoffItemV2;
export type PublishHandoff = PublishHandoffV2;

export interface JobStatusReport {
  jobDir: string;
  manifest: JobManifest;
  stage: JobStage;
  counts: {
    sources: number;
    assetsRequested: number;
    assetsReady: number;
    assetsPending: number;
    slides: number;
    renders: number;
    handoffItems: number;
    analyticsFiles: number;
  };
  pendingAssets: AssetRequestItem[];
  readyAssets: AssetRequestItem[];
  renders: string[];
  handoffPath?: string;
  nextAction: {
    role: 'research-agent' | 'image-agent' | 'writer-agent' | 'aimake-engine' | 'ops-agent';
    summary: string;
    command?: string;
  };
}

const ASPECT_DIMENSIONS: Record<AspectRatio, { width: number; height: number }> = {
  '16:9': { width: 1920, height: 1080 },
  '3:4': { width: 1080, height: 1440 },
  '4:5': { width: 1080, height: 1350 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  article: { width: 1080, height: 1440 },
};

const VALID_ASPECTS = new Set<AspectRatio>(['16:9', '3:4', '4:5', '9:16', '1:1']);
const VALID_CHANNELS = new Set<JobChannel>([
  'xhs',
  'wechat',
  'x',
  'youtube',
  'reddit',
  'linkedin',
  'zhihu',
  'juejin',
  'web',
  'pptx',
  'html',
  'pdf',
  'video',
]);

export function isValidJobChannel(raw: string): raw is JobChannel {
  return VALID_CHANNELS.has(raw as JobChannel);
}

export function defaultPublishModeForChannel(channel: JobChannel): PublishMode {
  switch (channel) {
    case 'x':
    case 'reddit':
    case 'web':
      return 'api_auto';
    case 'wechat':
      return 'api_draft';
    case 'youtube':
    case 'linkedin':
      return 'postiz_draft';
    case 'xhs':
    case 'zhihu':
    case 'juejin':
      return 'cdp_draft';
    default:
      return 'manual_pack';
  }
}

export interface NormalizeHandoffFallback {
  jobId: string;
  title?: string;
  template?: string;
  aspect?: string;
  sourceSha256?: string;
}

export function normalizePublishHandoff(
  raw: unknown,
  fallback?: NormalizeHandoffFallback
): PublishHandoffV2 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const jobId =
    (typeof obj.jobId === 'string' && obj.jobId.trim()) ||
    fallback?.jobId ||
    'unknown-job';
  const title =
    (typeof obj.title === 'string' && obj.title.trim()) ||
    fallback?.title ||
    jobId;
  const template =
    (typeof obj.template === 'string' && obj.template.trim()) ||
    fallback?.template ||
    'unknown';
  const aspect =
    (typeof obj.aspect === 'string' && obj.aspect.trim()) ||
    fallback?.aspect ||
    '3:4';
  const contentId =
    (typeof obj.contentId === 'string' && obj.contentId.trim()) || jobId;
  const sourceSha256 =
    (typeof obj.sourceSha256 === 'string' && obj.sourceSha256.trim()) ||
    fallback?.sourceSha256 ||
    '';
  const hookStyle =
    typeof obj.hookStyle === 'string' && obj.hookStyle.trim()
      ? obj.hookStyle.trim()
      : undefined;
  const updatedAt =
    (typeof obj.updatedAt === 'string' && obj.updatedAt.trim()) ||
    new Date().toISOString();

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: PublishHandoffItemV2[] = [];

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const it = entry as Record<string, unknown>;
    const rawChannel = typeof it.channel === 'string' ? it.channel.trim().toLowerCase() : '';
    if (!isValidJobChannel(rawChannel)) continue;
    const channel: JobChannel = rawChannel;
    const rawStatus = typeof it.status === 'string' ? it.status : 'pending';
    const status: PublishHandoffItemV2['status'] =
      rawStatus === 'published' || rawStatus === 'draft_saved' || rawStatus === 'failed'
        ? rawStatus
        : 'pending';
    const rawCopy =
      it.copy && typeof it.copy === 'object' && !Array.isArray(it.copy)
        ? (it.copy as Record<string, unknown>)
        : null;
    const itemTitle =
      (typeof rawCopy?.title === 'string' && rawCopy.title) ||
      (typeof it.title === 'string' && it.title) ||
      title;
    const itemSummary =
      (typeof it.summary === 'string' && it.summary) ||
      (typeof rawCopy?.body === 'string' && rawCopy.body) ||
      '';
    const itemTags = Array.isArray(rawCopy?.tags)
      ? rawCopy.tags.map((t) => String(t))
      : Array.isArray(it.tags)
        ? it.tags.map((t) => String(t))
        : [];
    const copy: PlatformCopy = {
      title: itemTitle,
      body: (typeof rawCopy?.body === 'string' && rawCopy.body) || itemSummary,
      ...(typeof rawCopy?.pinnedComment === 'string' ? { pinnedComment: rawCopy.pinnedComment } : {}),
      ...(Array.isArray(rawCopy?.threadPosts)
        ? { threadPosts: rawCopy.threadPosts.map((p) => String(p)) }
        : {}),
      tags: itemTags,
    };
    const publishMode: PublishMode =
      typeof it.publishMode === 'string' &&
      ['api_auto', 'api_draft', 'postiz_draft', 'cdp_draft', 'manual_pack'].includes(it.publishMode)
        ? (it.publishMode as PublishMode)
        : defaultPublishModeForChannel(channel);
    const files = Array.isArray(it.files) ? it.files.map((f) => String(f)) : [];
    const videoFiles = Array.isArray(it.videoFiles) ? it.videoFiles.map((f) => String(f)) : undefined;
    const utm =
      it.utm && typeof it.utm === 'object' && !Array.isArray(it.utm)
        ? (it.utm as UtmParams)
        : undefined;

    items.push({
      channel,
      ...(typeof it.accountId === 'string' ? { accountId: it.accountId } : {}),
      publishMode,
      status,
      title: itemTitle,
      summary: itemSummary,
      copy,
      files,
      ...(videoFiles && videoFiles.length > 0 ? { videoFiles } : {}),
      tags: itemTags,
      ...(typeof it.targetUrl === 'string' ? { targetUrl: it.targetUrl } : {}),
      ...(utm ? { utm } : {}),
      ...(typeof it.receiptId === 'string' ? { receiptId: it.receiptId } : {}),
      ...(typeof it.externalPostId === 'string' ? { externalPostId: it.externalPostId } : {}),
      ...(typeof it.publishedUrl === 'string' ? { publishedUrl: it.publishedUrl } : {}),
      ...(typeof it.publishedAt === 'string' ? { publishedAt: it.publishedAt } : {}),
    });
  }

  return {
    schemaVersion: 2,
    jobId,
    contentId,
    sourceSha256,
    title,
    template,
    aspect,
    ...(hookStyle ? { hookStyle } : {}),
    updatedAt,
    items,
  };
}

export function slugifyJobTitle(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'untitled-job';
}

export function dimensionsForAspect(aspect: AspectRatio): { width: number; height: number } {
  return ASPECT_DIMENSIONS[aspect] ?? ASPECT_DIMENSIONS['3:4'];
}

export function parseJobChannels(raw?: string | JobChannel[]): JobChannel[] {
  if (!raw) return ['xhs', 'wechat'];
  const list = Array.isArray(raw) ? raw : raw.split(',');
  const out: JobChannel[] = [];
  for (const item of list) {
    const normalized = item.trim().toLowerCase() as JobChannel;
    if (VALID_CHANNELS.has(normalized) && !out.includes(normalized)) {
      out.push(normalized);
    }
  }
  return out.length > 0 ? out : ['xhs', 'wechat'];
}

export function normalizeAspect(raw?: string): AspectRatio {
  if (raw && VALID_ASPECTS.has(raw as AspectRatio)) {
    return raw as AspectRatio;
  }
  return '3:4';
}

async function listNonHiddenFiles(dir: string, recursive = false, prefix = ''): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const out: string[] = [];
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isFile()) {
        out.push(rel);
      } else if (recursive && entry.isDirectory()) {
        const nested = await listNonHiddenFiles(path.join(dir, entry.name), true, rel);
        out.push(...nested);
      }
    }
    return out.sort();
  } catch {
    return [];
  }
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface InitJobOptions {
  workspaceDir?: string;
  jobId?: string;
  template?: string;
  aspect?: AspectRatio;
  locale?: SupportedLocale;
  channels?: JobChannel[];
  now?: Date;
}

export async function initJob(
  ideaOrTitle: string,
  opts: InitJobOptions = {}
): Promise<{ jobDir: string; manifest: JobManifest; files: string[] }> {
  const idea = ideaOrTitle.trim();
  if (!idea) {
    throw new Error('Job idea or title must not be empty');
  }
  const now = opts.now ?? new Date();
  const datePrefix = now.toISOString().slice(0, 10);
  const title = idea.length > 60 ? `${idea.slice(0, 60).trim()}…` : idea;
  const slug = slugifyJobTitle(title);
  const id = opts.jobId ? slugifyJobTitle(opts.jobId) : `${datePrefix}-${slug}`;
  const workspaceDir = path.resolve(opts.workspaceDir || process.cwd());
  const jobDir = path.join(workspaceDir, 'jobs', id);

  const template = opts.template || 'xhs-warm-magazine';
  const aspect = normalizeAspect(opts.aspect || (template.includes('16x9') || template.includes('bento') || template.includes('keynote') ? '16:9' : '3:4'));
  const locale: SupportedLocale = opts.locale || 'zh-CN';
  const channels = parseJobChannels(opts.channels);
  const iso = now.toISOString();

  await Promise.all([
    fs.mkdir(path.join(jobDir, 'sources'), { recursive: true }),
    fs.mkdir(path.join(jobDir, 'assets'), { recursive: true }),
    fs.mkdir(path.join(jobDir, 'renders'), { recursive: true }),
    fs.mkdir(path.join(jobDir, 'publish'), { recursive: true }),
    fs.mkdir(path.join(jobDir, 'analytics'), { recursive: true }),
  ]);

  const manifest: JobManifest = {
    schemaVersion: 1,
    id,
    title,
    idea,
    template,
    aspect,
    locale,
    channels,
    stage: 'idea',
    createdAt: iso,
    updatedAt: iso,
  };

  const assetRequests: AssetRequestManifest = {
    schemaVersion: 1,
    jobId: id,
    requests: [],
  };

  const briefContent = [
    `# ${title}`,
    '',
    `- **Job ID**: \`${id}\``,
    `- **Created**: ${iso}`,
    `- **Target Channels**: ${channels.join(', ')}`,
    `- **Template / Aspect**: \`${template}\` (${aspect})`,
    '',
    '## Original Idea',
    '',
    idea,
    '',
    '## Multi-Agent Collaboration Bus',
    '',
    '1. **Research Agent**: Drop verified notes, links, or datasets into `sources/`.',
    '2. **Image Agent**: Check `asset-requests.json` and save generated images into `assets/<filename>`.',
    '3. **Writer Agent**: Draft or refine `draft.deck.md` citing `sources/`.',
    '4. **Aimake Engine**: Run `aimake job assets --sync` and `aimake job render` (or keep `aimake job watch` running).',
    '5. **Ops Agent**: Publish from `publish/handoff.json` and write metrics back to `analytics/metrics.json`.',
    '',
  ].join('\n');

  const initialDeck = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `template: ${template}`,
    `aspect: ${aspect}`,
    `locale: ${locale}`,
    '---',
    '',
    '<!-- scene: cover | layout: cover | eyebrow: AIMAKE JOB -->',
    `# ${title}`,
    `## ${idea}`,
    '',
    '---',
    '',
    '<!-- scene: points | layout: bullets | eyebrow: CORE POINTS -->',
    '# 核心观点与事实依据',
    '',
    '- 待调研 Agent 补充来自 sources/ 的一手事实与数据。',
    '- 待写稿 Agent 精炼结构与视觉节奏。',
    '',
  ].join('\n');

  const jobJsonPath = path.join(jobDir, 'job.json');
  const briefPath = path.join(jobDir, 'brief.md');
  const assetReqPath = path.join(jobDir, 'asset-requests.json');
  const draftPath = path.join(jobDir, 'draft.deck.md');

  await Promise.all([
    fs.writeFile(jobJsonPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'),
    fs.writeFile(briefPath, briefContent, 'utf8'),
    fs.writeFile(assetReqPath, `${JSON.stringify(assetRequests, null, 2)}\n`, 'utf8'),
    fs.writeFile(draftPath, initialDeck, 'utf8'),
  ]);

  return {
    jobDir,
    manifest,
    files: ['job.json', 'brief.md', 'asset-requests.json', 'draft.deck.md'],
  };
}

export async function readJobManifest(jobDir: string): Promise<JobManifest> {
  const abs = path.resolve(jobDir);
  const manifest = await readJsonSafe<JobManifest>(path.join(abs, 'job.json'));
  if (!manifest || !manifest.id) {
    throw new Error(`Not a valid Aimake job directory (missing job.json): ${abs}`);
  }
  return manifest;
}

export async function readAssetRequests(jobDir: string): Promise<AssetRequestManifest> {
  const abs = path.resolve(jobDir);
  const existing = await readJsonSafe<AssetRequestManifest>(path.join(abs, 'asset-requests.json'));
  if (existing && Array.isArray(existing.requests)) {
    return existing;
  }
  const manifest = await readJobManifest(abs);
  return { schemaVersion: 1, jobId: manifest.id, requests: [] };
}

export interface AddAssetRequestInput {
  slideIndex?: number;
  placement?: 'background' | 'inset';
  filename?: string;
  alt?: string;
  prompt: string;
  styleHint?: string;
  aspect?: AspectRatio;
}

export async function addAssetRequest(
  jobDir: string,
  input: AddAssetRequestInput
): Promise<{ item: AssetRequestItem; manifest: AssetRequestManifest }> {
  const abs = path.resolve(jobDir);
  const job = await readJobManifest(abs);
  const reqManifest = await readAssetRequests(abs);

  const slideIndex = Math.max(1, Math.floor(input.slideIndex ?? 1));
  const placement = input.placement === 'background' ? 'background' : 'inset';
  const aspect = normalizeAspect(input.aspect || job.aspect);
  const { width, height } = dimensionsForAspect(aspect);
  const seq = reqManifest.requests.length + 1;
  const id = `asset-${String(seq).padStart(2, '0')}`;
  const rawName = (input.filename || `slide-${String(slideIndex).padStart(2, '0')}-${placement}.png`).trim();
  const safeFilename = path.basename(rawName).replace(/[^\w.\-\u4e00-\u9fa5]/g, '-');
  const assetAbs = path.join(abs, 'assets', safeFilename);
  const exists = fsSync.existsSync(assetAbs);

  const item: AssetRequestItem = {
    id,
    slideIndex,
    placement,
    aspect,
    width,
    height,
    filename: safeFilename,
    alt: (input.alt || input.prompt.slice(0, 40)).trim(),
    prompt: input.prompt.trim(),
    ...(input.styleHint ? { styleHint: input.styleHint.trim() } : {}),
    status: exists ? 'ready' : 'pending',
    ...(exists ? { resolvedPath: `./assets/${safeFilename}` } : {}),
    updatedAt: new Date().toISOString(),
  };

  reqManifest.requests.push(item);
  await fs.writeFile(
    path.join(abs, 'asset-requests.json'),
    `${JSON.stringify(reqManifest, null, 2)}\n`,
    'utf8'
  );
  await getJobStatus(abs);
  return { item, manifest: reqManifest };
}

function splitDeckFrontmatterAndSlides(markdown: string): {
  header: string;
  slides: string[];
} {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const fmMatch = normalized.match(/^(---\n[\s\S]*?\n---\n?)([\s\S]*)$/);
  const header = fmMatch ? fmMatch[1] : '';
  const body = fmMatch ? fmMatch[2] : normalized;

  const slides: string[] = [];
  let buf: string[] = [];
  let fence = '';
  for (const line of body.split('\n')) {
    const trim = line.trim();
    const fenceMatch = trim.match(/^([~`]{3,})/);
    if (fenceMatch && (!fence || trim === fence)) {
      fence = fence ? '' : fenceMatch[1];
      buf.push(line);
      continue;
    }
    if (!fence && /^---+\s*$/.test(trim)) {
      if (buf.join('\n').trim()) slides.push(buf.join('\n').trim());
      buf = [];
      continue;
    }
    buf.push(line);
  }
  if (buf.join('\n').trim()) slides.push(buf.join('\n').trim());
  return { header, slides };
}

function injectAssetIntoSlide(slideRaw: string, asset: AssetRequestItem): { updated: string; changed: boolean } {
  const relPath = `./assets/${asset.filename}`;
  const imageLine = `![${asset.alt}](${relPath})`;
  let next = slideRaw;

  // Update or insert image-placement directive in leading HTML comment when background is requested
  const commentRegex = /<!--([\s\S]*?)-->/;
  const commentMatch = next.match(commentRegex);
  if (commentMatch) {
    const inner = commentMatch[1];
    if (/image-placement\s*:/i.test(inner)) {
      const replacedInner = inner.replace(/(image-placement\s*:\s*)[^|]+/i, `$1${asset.placement} `);
      next = next.replace(commentRegex, `<!--${replacedInner.trimEnd()} -->`);
    } else {
      next = next.replace(commentRegex, `<!--${inner.trimEnd()} | image-placement: ${asset.placement} -->`);
    }
  } else {
    next = `<!-- image-placement: ${asset.placement} -->\n${next}`;
  }

  // Replace existing markdown image pointing to ./assets/ or append cleanly
  const existingAssetImg = /!\[[^\]]*\]\(\.\/assets\/[^)\s]+\)/;
  if (existingAssetImg.test(next)) {
    next = next.replace(existingAssetImg, imageLine);
  } else {
    next = `${next.trimEnd()}\n\n${imageLine}`;
  }

  return { updated: next, changed: next !== slideRaw };
}

export interface SyncAssetsResult {
  jobDir: string;
  readyCount: number;
  pendingCount: number;
  syncedAssets: string[];
  deckUpdated: boolean;
}

export async function syncJobAssets(jobDir: string): Promise<SyncAssetsResult> {
  const abs = path.resolve(jobDir);
  const reqManifest = await readAssetRequests(abs);
  const syncedAssets: string[] = [];
  let manifestChanged = false;
  const nowIso = new Date().toISOString();

  for (const req of reqManifest.requests) {
    const assetAbs = path.join(abs, 'assets', req.filename);
    const exists = fsSync.existsSync(assetAbs);
    const expectedStatus: 'ready' | 'pending' = exists ? 'ready' : 'pending';
    const expectedRel = exists ? `./assets/${req.filename}` : undefined;
    if (req.status !== expectedStatus || req.resolvedPath !== expectedRel) {
      req.status = expectedStatus;
      req.resolvedPath = expectedRel;
      req.updatedAt = nowIso;
      manifestChanged = true;
    }
    if (exists) {
      syncedAssets.push(req.filename);
    }
  }

  if (manifestChanged) {
    await fs.writeFile(
      path.join(abs, 'asset-requests.json'),
      `${JSON.stringify(reqManifest, null, 2)}\n`,
      'utf8'
    );
  }

  // Inject ready assets into draft.deck.md
  const draftPath = path.join(abs, 'draft.deck.md');
  let deckUpdated = false;
  if (fsSync.existsSync(draftPath) && reqManifest.requests.some((r) => r.status === 'ready')) {
    const rawDeck = await fs.readFile(draftPath, 'utf8');
    const { header, slides } = splitDeckFrontmatterAndSlides(rawDeck);
    let anySlideChanged = false;

    for (const req of reqManifest.requests) {
      if (req.status !== 'ready') continue;
      const targetIdx = Math.max(0, Math.min(slides.length - 1, req.slideIndex - 1));
      if (slides[targetIdx] === undefined) continue;
      const { updated, changed } = injectAssetIntoSlide(slides[targetIdx], req);
      if (changed) {
        slides[targetIdx] = updated;
        anySlideChanged = true;
      }
    }

    if (anySlideChanged) {
      const rebuilt = `${header ? `${header.trimEnd()}\n\n` : ''}${slides.join('\n\n---\n\n')}\n`;
      if (rebuilt !== rawDeck) {
        await fs.writeFile(draftPath, rebuilt, 'utf8');
        deckUpdated = true;
      }
    }
  }

  const readyCount = reqManifest.requests.filter((r) => r.status === 'ready').length;
  const pendingCount = reqManifest.requests.length - readyCount;
  await getJobStatus(abs);

  return {
    jobDir: abs,
    readyCount,
    pendingCount,
    syncedAssets,
    deckUpdated,
  };
}

export async function getJobStatus(jobDir: string): Promise<JobStatusReport> {
  const abs = path.resolve(jobDir);
  const manifest = await readJobManifest(abs);
  const reqManifest = await readAssetRequests(abs);

  const [sourceFiles, renderFiles, analyticsFiles] = await Promise.all([
    listNonHiddenFiles(path.join(abs, 'sources')),
    listNonHiddenFiles(path.join(abs, 'renders'), true),
    listNonHiddenFiles(path.join(abs, 'analytics')),
  ]);

  // Refresh live asset presence without mutating draft
  const pendingAssets: AssetRequestItem[] = [];
  const readyAssets: AssetRequestItem[] = [];
  for (const req of reqManifest.requests) {
    const exists = fsSync.existsSync(path.join(abs, 'assets', req.filename));
    if (exists) {
      readyAssets.push({ ...req, status: 'ready', resolvedPath: `./assets/${req.filename}` });
    } else {
      pendingAssets.push({ ...req, status: 'pending', resolvedPath: undefined });
    }
  }

  const draftPath = path.join(abs, 'draft.deck.md');
  let slidesCount = 0;
  let hasRealDraftContent = false;
  if (fsSync.existsSync(draftPath)) {
    const raw = await fs.readFile(draftPath, 'utf8');
    const parsed = parseDeckMarkdown(raw, draftPath);
    slidesCount = parsed.slides.length;
    hasRealDraftContent = !raw.includes('待调研 Agent 补充来自 sources/ 的一手事实与数据') && slidesCount > 0;
  }

  const handoffPath = path.join(abs, 'publish', 'handoff.json');
  const handoffRaw = await readJsonSafe<unknown>(handoffPath);
  const handoff = normalizePublishHandoff(handoffRaw, { jobId: manifest.id, title: manifest.title, template: manifest.template, aspect: manifest.aspect });
  const hasPublished = Boolean(handoff?.items?.some((it) => it.status === 'published'));

  let stage: JobStage = 'idea';
  if (hasPublished) {
    stage = 'published';
  } else if (renderFiles.length > 0) {
    stage = 'rendered';
  } else if (pendingAssets.length > 0) {
    stage = 'assets_pending';
  } else if (hasRealDraftContent || readyAssets.length > 0) {
    stage = 'drafted';
  } else if (sourceFiles.length > 0) {
    stage = 'researching';
  }

  if (manifest.stage !== stage) {
    manifest.stage = stage;
    manifest.updatedAt = new Date().toISOString();
    await fs.writeFile(path.join(abs, 'job.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  const isZh = (manifest.locale || 'zh-CN').toLowerCase().startsWith('zh');
  const relJob = path.relative(process.cwd(), abs) || '.';
  let nextAction: JobStatusReport['nextAction'];
  if (stage === 'idea') {
    nextAction = {
      role: 'research-agent',
      summary: isZh
        ? '将一手资料或链接放入 sources/，或直接编辑 draft.deck.md'
        : 'Drop verified notes or links into sources/, or refine draft.deck.md directly.',
      command: `aimake intake <url-or-file> -w ${relJob}`,
    };
  } else if (stage === 'researching') {
    nextAction = {
      role: 'writer-agent',
      summary: isZh
        ? '基于 sources/ 撰写 draft.deck.md，并在 asset-requests.json 声明配图需求'
        : 'Synthesize sources/ into draft.deck.md and declare needed visuals via asset-requests.json.',
      command: `aimake job assets ${relJob} --add --slide 1 --prompt "..."`,
    };
  } else if (stage === 'assets_pending') {
    nextAction = {
      role: 'image-agent',
      summary: isZh
        ? `还有 ${pendingAssets.length} 张待生成配图，保存到 assets/ 后执行同步`
        : `${pendingAssets.length} pending asset(s) in asset-requests.json. Save generated images into assets/ then sync.`,
      command: `aimake job assets ${relJob} --sync`,
    };
  } else if (stage === 'drafted') {
    nextAction = {
      role: 'aimake-engine',
      summary: isZh
        ? '编译渲染 draft.deck.md 并生成多端发布交付包'
        : 'Render draft.deck.md into deliverable artifacts and generate publish/handoff.json.',
      command: `aimake job render ${relJob}`,
    };
  } else if (stage === 'rendered') {
    nextAction = {
      role: 'ops-agent',
      summary: isZh
        ? '检查 renders/ 成品，并按 publish/handoff.json 完成多端发布'
        : 'Review renders/ and execute platform handoff from publish/handoff.json.',
    };
  } else {
    nextAction = {
      role: 'ops-agent',
      summary: isZh
        ? '在「发布与运营」中记录曝光、点赞与收藏复盘数据'
        : 'Record post-publish performance snapshots into analytics/metrics.json.',
    };
  }

  return {
    jobDir: abs,
    manifest,
    stage,
    counts: {
      sources: sourceFiles.length,
      assetsRequested: reqManifest.requests.length,
      assetsReady: readyAssets.length,
      assetsPending: pendingAssets.length,
      slides: slidesCount,
      renders: renderFiles.length,
      handoffItems: handoff?.items?.length ?? 0,
      analyticsFiles: analyticsFiles.length,
    },
    pendingAssets,
    readyAssets,
    renders: renderFiles,
    handoffPath: handoff ? handoffPath : undefined,
    nextAction,
  };
}

export async function listJobs(workspaceDir = process.cwd()): Promise<JobStatusReport[]> {
  const jobsRoot = path.join(path.resolve(workspaceDir), 'jobs');
  let entries: fsSync.Dirent[];
  try {
    entries = await fs.readdir(jobsRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const results: JobStatusReport[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const candidate = path.join(jobsRoot, entry.name);
    if (!fsSync.existsSync(path.join(candidate, 'job.json'))) continue;
    results.push(await getJobStatus(candidate));
  }
  return results.sort((a, b) => b.manifest.updatedAt.localeCompare(a.manifest.updatedAt));
}

export interface RenderJobOptions {
  formats?: ExportFormat[];
  campaign?: string;
  targetBaseUrl?: string;
  hookStyle?: string;
  videoFiles?: string[];
}

export interface RenderJobResult {
  jobDir: string;
  synced: SyncAssetsResult;
  artifacts: Record<string, string[]>;
  handoffPath: string;
  stage: JobStage;
}

export async function renderJob(jobDir: string, opts: RenderJobOptions = {}): Promise<RenderJobResult> {
  const abs = path.resolve(jobDir);
  const manifest = await readJobManifest(abs);
  const synced = await syncJobAssets(abs);
  const draftPath = path.join(abs, 'draft.deck.md');
  if (!fsSync.existsSync(draftPath)) {
    throw new Error(`draft.deck.md not found in job directory: ${abs}`);
  }

  const raw = await fs.readFile(draftPath, 'utf8');
  const rawMatter = (() => {
    try {
      const parsed = matter(raw);
      return typeof parsed.data?.locale === 'string' ? parsed.data.locale.trim() : '';
    } catch {
      return '';
    }
  })();
  const explicitDeckLocale = (rawMatter || undefined) as SupportedLocale | undefined;
  const doc = parseDeckMarkdown(raw, draftPath);
  const rendersDir = path.join(abs, 'renders');
  await fs.mkdir(rendersDir, { recursive: true });

  const formats: ExportFormat[] =
    opts.formats && opts.formats.length > 0 ? opts.formats : ['html', 'wechat'];

  const artifacts: Record<string, string[]> = {};
  for (const fmt of formats) {
    const outTarget =
      fmt === 'png'
        ? path.join(rendersDir, 'png')
        : fmt === 'wechat'
        ? path.join(rendersDir, 'article.wechat.html')
        : path.join(rendersDir, `deck.${fmt}`);
    artifacts[fmt] = await exportDeckBundle(doc, fmt, outTarget);
  }

  const allFiles = Object.values(artifacts)
    .flat()
    .map((fp) => path.relative(abs, fp));

  const handoffPath = path.join(abs, 'publish', 'handoff.json');
  const existingRaw = await readJsonSafe<unknown>(handoffPath);
  const existingHandoff = normalizePublishHandoff(existingRaw, {
    jobId: manifest.id,
    title: manifest.title,
    template: manifest.template,
    aspect: manifest.aspect,
  });
  const existingByChannel = new Map((existingHandoff?.items ?? []).map((it) => [it.channel, it]));

  const channelFormatMap: Partial<Record<JobChannel, ExportFormat>> = {
    xhs: 'png',
    x: 'png',
    wechat: 'wechat',
    zhihu: 'wechat',
    juejin: 'wechat',
    pptx: 'pptx',
    html: 'html',
    pdf: 'pdf',
  };
  const resolvedTitle = doc.frontmatter.title || manifest.title;
  const resolvedTemplate = doc.frontmatter.template || manifest.template;
  const resolvedAspect = doc.frontmatter.aspect || manifest.aspect;
  const resolvedTags = doc.frontmatter.tags ?? [];
  const summary = doc.slides[0]?.subtitle || doc.slides[0]?.bullets?.[0] || manifest.idea;
  const sourceSha256 = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
  const defaultOrigin = (process.env.AIMAKE_SITE_ORIGIN || ['https:', '', 'aimake.cc'].join('/')).replace(/\/+$/, '');
  const baseWorkUrl = (opts.targetBaseUrl || `${defaultOrigin}/works/${slugifyJobTitle(manifest.id)}/`).trim();

  const handoff: PublishHandoffV2 = {
    schemaVersion: 2,
    jobId: manifest.id,
    contentId: existingHandoff?.contentId || manifest.id,
    sourceSha256,
    title: resolvedTitle,
    template: resolvedTemplate,
    aspect: resolvedAspect,
    ...(opts.hookStyle || existingHandoff?.hookStyle
      ? { hookStyle: opts.hookStyle || existingHandoff?.hookStyle }
      : {}),
    updatedAt: new Date().toISOString(),
    items: manifest.channels.map((channel) => {
      const prev = existingByChannel.get(channel);
      const mappedFmt = channelFormatMap[channel];
      const scoped = mappedFmt && artifacts[mappedFmt]?.length
        ? artifacts[mappedFmt].map((fp) => path.relative(abs, fp))
        : allFiles;
      const utm = buildUtmParams({
        channel,
        jobId: manifest.id,
        template: resolvedTemplate,
        campaign: opts.campaign,
      });
      const targetUrl = injectUtmParams(baseWorkUrl, utm);
      const pinnedComment = buildPlgPinnedComment({
        targetUrl,
        template: resolvedTemplate,
        locale: explicitDeckLocale || manifest.locale,
      });
      const videoFiles = opts.videoFiles?.length ? opts.videoFiles : prev?.videoFiles;
      return {
        channel,
        ...(prev?.accountId ? { accountId: prev.accountId } : {}),
        publishMode: prev?.publishMode ?? defaultPublishModeForChannel(channel),
        status: prev?.status ?? 'pending',
        title: resolvedTitle,
        summary,
        copy: {
          title: resolvedTitle,
          body: prev?.copy?.body || summary,
          pinnedComment: prev?.copy?.pinnedComment || pinnedComment,
          ...(prev?.copy?.threadPosts ? { threadPosts: prev.copy.threadPosts } : {}),
          tags: resolvedTags,
        },
        files: scoped,
        ...(videoFiles && videoFiles.length > 0 ? { videoFiles } : {}),
        tags: resolvedTags,
        targetUrl,
        utm,
        ...(prev?.receiptId ? { receiptId: prev.receiptId } : {}),
        ...(prev?.externalPostId ? { externalPostId: prev.externalPostId } : {}),
        ...(prev?.publishedUrl ? { publishedUrl: prev.publishedUrl } : {}),
        ...(prev?.publishedAt ? { publishedAt: prev.publishedAt } : {}),
      };
    }),
  };

  await fs.mkdir(path.dirname(handoffPath), { recursive: true });
  await fs.writeFile(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`, 'utf8');

  const status = await getJobStatus(abs);
  return {
    jobDir: abs,
    synced,
    artifacts,
    handoffPath,
    stage: status.stage,
  };
}

export interface WatchJobOptions {
  formats?: ExportFormat[];
  debounceMs?: number;
  pollIntervalMs?: number;
  /** Keep the Node event loop alive while watching (used by the long-running CLI command). */
  keepAlive?: boolean;
  onBuild?: (result: RenderJobResult, trigger: string) => void;
  onError?: (err: Error) => void;
}

export interface WatchJobHandle {
  jobDir: string;
  close: () => void;
}

async function snapshotJobMtimes(jobDir: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const name of ['draft.deck.md', 'asset-requests.json']) {
    try {
      const st = await fs.stat(path.join(jobDir, name));
      map.set(`root:${name}`, `${st.mtimeMs}:${st.size}`);
    } catch {
      // ignore missing
    }
  }
  const assetsDir = path.join(jobDir, 'assets');
  try {
    const entries = await fs.readdir(assetsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      try {
        const st = await fs.stat(path.join(assetsDir, entry.name));
        map.set(`assets:${entry.name}`, `${st.mtimeMs}:${st.size}`);
      } catch {
        // ignore race
      }
    }
  } catch {
    // ignore missing
  }
  return map;
}

export async function watchJob(jobDir: string, opts: WatchJobOptions = {}): Promise<WatchJobHandle> {
  const abs = path.resolve(jobDir);
  await readJobManifest(abs);
  await fs.mkdir(path.join(abs, 'assets'), { recursive: true });

  const debounceMs = Math.max(50, opts.debounceMs ?? 200);
  const pollIntervalMs = Math.max(80, opts.pollIntervalMs ?? 200);
  let timer: NodeJS.Timeout | null = null;
  let pollTimer: NodeJS.Timeout | null = null;
  let running = false;
  let pendingTrigger: string | null = null;
  let closed = false;

  let lastSnapshot = await snapshotJobMtimes(abs);

  const runCycle = async (trigger: string) => {
    if (closed) return;
    if (running) {
      pendingTrigger = trigger;
      return;
    }
    running = true;
    try {
      lastSnapshot = await snapshotJobMtimes(abs);
      const res = await renderJob(abs, { formats: opts.formats });
      opts.onBuild?.(res, trigger);
    } catch (err) {
      opts.onError?.(err instanceof Error ? err : new Error(String(err)));
    } finally {
      running = false;
      if (pendingTrigger && !closed) {
        const next = pendingTrigger;
        pendingTrigger = null;
        schedule(next);
      }
    }
  };

  const schedule = (trigger: string) => {
    if (closed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void runCycle(trigger);
    }, debounceMs);
  };

  const startPollingFallback = () => {
    if (pollTimer || closed) return;
    pollTimer = setInterval(async () => {
      if (closed || running) return;
      const next = await snapshotJobMtimes(abs);
      let changedKey: string | null = null;
      for (const [k, sig] of next.entries()) {
        if (lastSnapshot.get(k) !== sig) {
          changedKey = k;
          break;
        }
      }
      if (!changedKey) {
        for (const k of lastSnapshot.keys()) {
          if (!next.has(k)) {
            changedKey = k;
            break;
          }
        }
      }
      lastSnapshot = next;
      if (changedKey) {
        schedule(changedKey);
      }
    }, pollIntervalMs);
    if (!opts.keepAlive) {
      pollTimer.unref?.();
    }
  };

  const watchers: fsSync.FSWatcher[] = [];
  const watchTarget = (target: string, label: string) => {
    try {
      const w = fsSync.watch(target, { persistent: Boolean(opts.keepAlive) }, (_eventType, filename) => {
        const name = filename ? String(filename) : '';
        if (label === 'root' && name && !['draft.deck.md', 'asset-requests.json'].includes(name)) {
          return;
        }
        if (name.startsWith('.')) return;
        schedule(`${label}:${name || 'change'}`);
      });
      w.on('error', () => {
        try {
          w.close();
        } catch {
          // ignore
        }
        startPollingFallback();
      });
      watchers.push(w);
    } catch {
      startPollingFallback();
    }
  };

  watchTarget(abs, 'root');
  watchTarget(path.join(abs, 'assets'), 'assets');
  // Keep a lightweight unref'd mtime+size poll active so macOS FSEvents coalescing
  // immediately after watcher startup can never drop an external agent edit.
  startPollingFallback();

  return {
    jobDir: abs,
    close: () => {
      closed = true;
      if (timer) clearTimeout(timer);
      if (pollTimer) clearInterval(pollTimer);
      for (const w of watchers) {
        try {
          w.close();
        } catch {
          // ignore
        }
      }
    },
  };
}
