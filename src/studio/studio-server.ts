import {
  computeV3Analytics,
  getV3AssetById,
  listV3KitAssets,
  getV3KitAssetById,
  recordV3Receipt,
  importExternalAsset,
  loadV3Assets,
  loadV3Brands,
  patchV3Asset,
  deleteV3Asset,
  saveV3Brands,
  scanAndMergePromoStudio,
  ensureV3WorkspaceLayout,
  type AssetSourcePlatform,
  type StudioAsset,
  type V3BrandStore,
  appendLedgerEvent,
  isAdminOrPendingPostUrl,
  buildCalendarPlan,
  buildPublishedTimeline,
  listPendingDrafts,
  normalizeExtendedPlatform,
  readLedgerEvents,
  type ReceiptStatus,
  buildCreatorInsightsReport,
  pushIdeaToWorkDeck,
} from './v3-media-hub.js';
import {
  buildByoCuaInspectPrompt,
  buildByoCuaPublishPrompt,
  createCreatorGitSnapshot,
  getCreatorGitStatus,
  invalidateWorksScanCache,
  resolveCreatorContentDirs,
  resolveCreatorLedgerPath,
  runWorkPreflight,
  saveStudioUserConfig,
  scanCreatorWorks,
  seedStarterWorkPack,
  WORK_PLATFORM_META,
  type WorkPlatformKey,
} from './works-hub.js';
import { renderV3StudioHtml } from './v3-ui/index.js';
import {
  applyRatingToPreflight,
  PUBLISH_TIER_META,
  migrateLegacyWorkRating,
  readAllWorkRatings,
  readWorkRating,
  adjustWorkRating,
  readStudioViewContext,
  refreshRatingWithPreflight,
  resolveWorkTarget,
  undoWorkRating,
  writeStudioViewContext,
  type PublishTier,
  type WorkRatingAdjustmentInput,
} from './work-rating.js';
import { buildBrandInjectionCss, V3_FLAGSHIP_TEMPLATES } from './v3-flagship.js';
import {
  DEFAULT_WORKDECK_ACTORS,
  normalizeAuthorName,
  readAllWorkAuthors,
  readWorkAuthorWithFallback,
  removeLegacyWorkAuthor,
  resolveEffectiveWorkAuthor,
  writeWorkAuthor,
} from './author-attribution.js';
import {
  BrandSelectionRequiredError,
  BundlePreflightError,
  buildV3PublishBundle,
  createPlainMarkdownWork,
  generateBrandedDeckFromPrompt,
  generateMultiPlatformCopies,
  planFromPrompt,
  type SmartConfirmPlan,
} from './v3-conversational.js';
import {
  applyWorkspaceMigration,
  identifyScannedWorks,
  listWorkRelations,
  planWorkspaceMigration,
  rebuildWorkIdentityIndex,
  resolveWorkIdentity,
  rollbackWorkIdentityReadModel,
  type SourceAccessTier,
} from './work-identity.js';
import {
  analyzeSourceUpdateImpact,
  buildHandoffPack,
  readHandoffPack,
  rebuildKnowledgeBaseIndex,
  revokeSourceAccess,
  searchKnowledgeBase,
} from './knowledge-base.js';
import {
  adoptEditorialRule,
  checkClaimsAgainstProductFacts,
  exportAllHandbooks,
  generateRelativeEditorialPlan,
  getActiveEditorialRules,
  loadHandbook,
  proposeEditorialRule,
  recordProductRelease,
  rejectEditorialRule,
  revokeEditorialRule,
  rollbackEditorialRule,
  saveHandbook,
  validateAttribution,
  type HandbookType,
  type RuleScope,
} from './creator-handbooks.js';
import {
  detachContentSource,
  exportSourceRegistry,
  listMountedSources,
  mountContentSource,
  previewContentSource,
  queryMountedSourceItems,
  readMountedItemContent,
  remapSourceRegistry,
  rescanContentSource,
} from './content-source-scanner.js';
import {
  applyParagraphSuggestion,
  createParagraphSuggestion,
  deriveWorkFromSource,
  linkWorkMedia,
  loadWorkEditorState,
  rejectParagraphSuggestion,
  saveWorkEditorContent,
  undoWorkEditor,
  unlinkWorkMedia,
} from './work-editor.js';
import {
  acceptProposalEdition,
  buildEvidenceBrief,
  createHandoffJob,
  diffProposalEdition,
  inspectByoaJob,
  listByoaJobs,
  recordInstructionCopied,
  resolveUnknownOutcome,
  resumeByoaJob,
  runChannelAdaptProposal,
  submitExternalProposal,
  type ByoaCliEnvelope,
  type HandoffTargetMode,
} from '../jobs/byoa-handoff.js';
import {
  acceptChannelEdition,
  cancelChannelSlot,
  deliverChannelEdition,
  getUnifiedChannelWorkspace,
  importChannelEditionFromE,
  previewChannelEdition,
  reconcileChannelReceipt,
  reconcileSourceChangesForWork,
  rescheduleChannelSlot,
  saveChannelEdition,
  scheduleChannelEdition,
  type ChannelKey,
  classifyUncertainBlock,
  getEditionSourceSnapshot,
} from '../publisher/channel-editions.js';
import {
  addLearningCounterEvidence,
  buildByoaInsightsDashboard,
  confirmLearningCard,
  createLearningCard,
  importMetricSnapshots,
  parseCsvSnapshots,
  revokeLearningCard,
  submitTopicFeedbackToWorkdeck,
  type MetricSnapshotInput,
  type SnapshotWindow,
} from '../analytics/byoa-insights.js';
import {
  createIsolatedSkillEvalPacket,
  installWorkspaceSkill,
  listWorkspaceSkillsCatalog,
} from '../workspace/byoa-skills.js';
import { defaultWorkspaceVault } from '../wiki/workspace-vault.js';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import http from 'node:http';
import zlib from 'node:zlib';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
import type {
  AspectRatio,
  ExportFormat,
} from '../schema/types.js';
import {
  parseDeckMarkdown,
  serializeDeckMarkdown,
} from '../renderer/deck-parser.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import { checkExportBrowser, exportDeckBundle, repairExportDependencies, resolveWorkingFfmpegBinary } from '../renderer/exporter-media.js';
import {
  ingestSource,
  initWikiVault,
  rebuildWikiIndex,
  slugify,
} from '../wiki/wiki-engine.js';
import {
  createWorkspaceDeck,
  detectInstalledAgents,
  readWorkspaceState,
} from '../workspace/index.js';

export const MAX_JSON_BODY_BYTES = 512 * 1024;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function findPackageRoot(): string {
  let cur = __dirname;
  for (let i = 0; i < 5; i++) {
    if (fsSync.existsSync(path.join(cur, 'templates')) && fsSync.existsSync(path.join(cur, 'package.json'))) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, 'templates')) && fsSync.existsSync(path.join(cwd, 'package.json'))) {
    return cwd;
  }
  return path.resolve(__dirname, '..');
}

export interface StudioServerOptions {
  deckPath: string;
  port?: number;
  exportBaseDir?: string;
  vaultDir?: string;
  workspaceDir?: string;
  registryPath?: string;
}

export interface StudioServerHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}

class HttpError extends Error {
  readonly statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function applySecurityHeaders(res: http.ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'no-store');
}

let cachedV3Html: { raw: string; gzip: Buffer; etag: string } | null = null;
function getV3StudioPayload(): { raw: string; gzip: Buffer; etag: string } {
  if (!cachedV3Html) {
    const raw = renderV3StudioHtml();
    const buf = Buffer.from(raw, 'utf8');
    const gzip = zlib.gzipSync(buf, { level: zlib.constants.Z_BEST_SPEED });
    const etag = `"v3-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16)}"`;
    cachedV3Html = { raw, gzip, etag };
  }
  return cachedV3Html;
}

let cachedV3Templates: { raw: Buffer; gzip: Buffer; etag: string } | null = null;
function getV3TemplatesPayload(): { raw: Buffer; gzip: Buffer; etag: string } {
  if (!cachedV3Templates) {
    const raw = Buffer.from(JSON.stringify({ ok: true, templates: V3_FLAGSHIP_TEMPLATES }), 'utf8');
    const gzip = zlib.gzipSync(raw, { level: zlib.constants.Z_BEST_SPEED });
    const etag = `"v3t-${crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16)}"`;
    cachedV3Templates = { raw, gzip, etag };
  }
  return cachedV3Templates;
}

function sendJson(res: http.ServerResponse, statusCode: number, payload: unknown): void {
  const buf = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(buf.length),
  });
  res.end(buf);
}

interface V3CachedJsonEntry {
  raw: Buffer;
  gzip: Buffer | null;
  etag: string;
  expiresAt: number;
  epoch: number;
}
const V3_READ_CACHE_MAX = 128;
const v3ReadCache = new Map<string, V3CachedJsonEntry>();
const v3CacheEpochs = new Map<string, number>();

export function invalidateV3ReadCache(workspaceDir?: string): void {
  if (!workspaceDir) {
    v3ReadCache.clear();
    v3CacheEpochs.clear();
    return;
  }
  const prev = v3CacheEpochs.get(workspaceDir) || 0;
  v3CacheEpochs.set(workspaceDir, prev + 1);
  const prefix = workspaceDir + '\0';
  for (const key of v3ReadCache.keys()) {
    if (key.startsWith(prefix)) v3ReadCache.delete(key);
  }
}

export async function getV3CachedPayload(
  workspaceDir: string,
  cacheKey: string,
  ttlMs: number,
  loader: () => Promise<unknown>,
  etagPrefix = 'v3c',
  bypass = false,
): Promise<{ raw: Buffer; gzip: Buffer | null; etag: string; cacheHit: boolean }> {
  const fullKey = `${workspaceDir}\0${cacheKey}`;
  const epoch = v3CacheEpochs.get(workspaceDir) || 0;
  const now = Date.now();
  if (!bypass) {
    const hit = v3ReadCache.get(fullKey);
    if (hit && hit.epoch === epoch && hit.expiresAt > now) {
      v3ReadCache.delete(fullKey);
      v3ReadCache.set(fullKey, hit);
      return { raw: hit.raw, gzip: hit.gzip, etag: hit.etag, cacheHit: true };
    }
  }
  const payload = await loader();
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const etag = `"${etagPrefix}-${crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16)}"`;
  const gzip = raw.length > 1024 ? zlib.gzipSync(raw, { level: zlib.constants.Z_BEST_SPEED }) : null;
  if (v3ReadCache.size >= V3_READ_CACHE_MAX) {
    const oldest = v3ReadCache.keys().next().value;
    if (oldest) v3ReadCache.delete(oldest);
  }
  v3ReadCache.set(fullKey, { raw, gzip, etag, expiresAt: now + ttlMs, epoch });
  return { raw, gzip, etag, cacheHit: false };
}

async function serveV3Cached(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  workspaceDir: string,
  cacheKey: string,
  ttlMs: number,
  loader: () => Promise<unknown>,
  etagPrefix = 'v3c',
  bypass = false,
): Promise<void> {
  const entry = await getV3CachedPayload(workspaceDir, cacheKey, ttlMs, loader, etagPrefix, bypass);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('ETag', entry.etag);
  res.setHeader('X-Cache', entry.cacheHit ? 'HIT' : 'MISS');
  if (req.headers['if-none-match'] === entry.etag) {
    res.writeHead(304);
    res.end();
    return;
  }
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (entry.gzip && /\bgzip\b/i.test(acceptEnc)) {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Encoding': 'gzip',
      'Vary': 'Accept-Encoding',
      'Content-Length': String(entry.gzip.length),
    });
    res.end(entry.gzip);
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(entry.raw.length),
  });
  res.end(entry.raw);
}

export function isAllowedHostHeader(hostHeader: string | undefined, port: number): boolean {
  if (!hostHeader) return false;
  const normalized = hostHeader.trim().toLowerCase();
  return normalized === `127.0.0.1:${port}` || normalized === `localhost:${port}`;
}

export function isAllowedOriginHeader(originHeader: string | undefined, port: number): boolean {
  if (!originHeader) return true;
  try {
    const parsed = new URL(originHeader.trim());
    const hostWithPort = parsed.host.toLowerCase();
    const expected1 = `127.0.0.1:${port}`;
    const expected2 = `localhost:${port}`;
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (hostWithPort === expected1 || hostWithPort === expected2)
    );
  } catch {
    return false;
  }
}

export function isAllowedRefererHeader(refererHeader: string | undefined, port: number): boolean {
  if (!refererHeader) return true;
  try {
    const parsed = new URL(refererHeader.trim());
    const hostWithPort = parsed.host.toLowerCase();
    const expected1 = `127.0.0.1:${port}`;
    const expected2 = `localhost:${port}`;
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (hostWithPort === expected1 || hostWithPort === expected2)
    );
  } catch {
    return false;
  }
}

function resolveWorkspaceInput(input: string): string {
  if (input === '~' || input.startsWith('~/')) return path.resolve(os.homedir(), input.slice(2));
  return path.resolve(input);
}

export function isForbiddenSystemPath(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  const root = path.parse(resolved).root;
  if (resolved === root) return true;
  const lower = resolved.toLowerCase();
  const forbiddenPrefixes = [
    '/etc',
    '/var',
    '/usr',
    '/bin',
    '/sbin',
    '/sys',
    '/proc',
    '/dev',
    '/System',
    '/Library',
    '/private',
  ];
  return forbiddenPrefixes.some(
    (prefix) => lower === prefix.toLowerCase() || lower.startsWith(prefix.toLowerCase() + path.sep)
  );
}

export function isInsideAppBundle(targetPath: string): boolean {
  const norm = path.resolve(targetPath);
  return norm.includes('.app/Contents/Resources') || norm.includes('.app/Contents/');
}

export function resolveSafeExportBase(targetWs: string, explicitExport?: string): string {
  if (explicitExport) {
    const resolved = path.resolve(explicitExport);
    if (!isInsideAppBundle(resolved)) {
      return resolved;
    }
  }
  if (isInsideAppBundle(targetWs)) {
    return path.join(os.homedir(), 'Downloads', 'Aimake_Exports');
  }
  return path.join(targetWs, 'exports');
}

export function getCurrentWeekString(d = new Date()): string {
  const target = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  target.setUTCDate(target.getUTCDate() + 4 - (target.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `W${weekNo}`;
}



async function readBody(
  req: http.IncomingMessage,
  maxBytes: number,
  label: string
): Promise<Buffer> {
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new HttpError(413, `${label} exceeds maximum size of ${maxBytes} bytes`);
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new HttpError(413, `${label} exceeds maximum size of ${maxBytes} bytes`);
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req: http.IncomingMessage, maxBytes = MAX_JSON_BODY_BYTES): Promise<Record<string, unknown>> {
  const str = (await readBody(req, maxBytes, 'JSON body')).toString('utf8');
  if (!str.trim()) return {};
  try {
    const parsed = JSON.parse(str) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'JSON body must be an object');
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Invalid JSON body');
  }
}

function assertLexicalContainment(rootDir: string, relativeSubPath: string): string {
  if (!relativeSubPath || relativeSubPath.includes('\0')) {
    throw new HttpError(403, 'Invalid path');
  }
  if (path.isAbsolute(relativeSubPath) || relativeSubPath.startsWith('\\')) {
    throw new HttpError(403, 'Absolute paths are forbidden');
  }
  const segments = relativeSubPath.split(/[\\/]+/);
  if (segments.some((seg) => seg === '..')) {
    throw new HttpError(403, 'Path traversal is forbidden');
  }

  const absRoot = path.resolve(rootDir);
  const resolved = path.resolve(absRoot, relativeSubPath);
  if (resolved !== absRoot && !resolved.startsWith(absRoot + path.sep)) {
    throw new HttpError(403, 'Path escapes allowed root');
  }
  return resolved;
}

async function resolveContainedExistingFile(rootDir: string, relativeSubPath: string): Promise<string> {
  const candidate = assertLexicalContainment(rootDir, relativeSubPath);
  const absRoot = path.resolve(rootDir);

  let realRoot: string;
  try {
    realRoot = await fs.realpath(absRoot);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new HttpError(404, 'File not found');
    }
    throw err;
  }

  let realTarget: string;
  try {
    realTarget = await fs.realpath(candidate);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new HttpError(404, 'File not found');
    }
    throw err;
  }

  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    throw new HttpError(403, 'Symlink escapes allowed root');
  }

  const stat = await fs.stat(realTarget);
  if (!stat.isFile()) {
    throw new HttpError(404, 'Requested path is not a file');
  }
  return realTarget;
}

async function resolveContainedWriteTarget(rootDir: string, relativeSubPath: string): Promise<string> {
  const candidate = assertLexicalContainment(rootDir, relativeSubPath);
  const absRoot = path.resolve(rootDir);
  await fs.mkdir(absRoot, { recursive: true });
  const realRoot = await fs.realpath(absRoot);

  const parentDir = path.dirname(candidate);
  await fs.mkdir(parentDir, { recursive: true });
  const realParent = await fs.realpath(parentDir);

  if (realParent !== realRoot && !realParent.startsWith(realRoot + path.sep)) {
    throw new HttpError(403, 'Target directory symlink escapes allowed root');
  }

  try {
    const existingLstat = await fs.lstat(candidate);
    if (existingLstat.isSymbolicLink()) {
      const realExisting = await fs.realpath(candidate);
      if (realExisting !== realRoot && !realExisting.startsWith(realRoot + path.sep)) {
        throw new HttpError(403, 'Target symlink escapes allowed root');
      }
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }

  return path.join(realParent, path.basename(candidate));
}

function mimeTypeForFile(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.pptx')) {
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  }
  if (lower.endsWith('.html')) return 'text/html; charset=utf-8';
  if (lower.endsWith('.srt')) return 'text/plain; charset=utf-8';
  if (lower.endsWith('.vtt')) return 'text/vtt; charset=utf-8';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  return 'application/octet-stream';
}

function parseSingleByteRange(
  rangeHeader: string,
  fileSize: number
): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) return null;

  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return null;
  if (fileSize <= 0) return null;

  if (!startStr) {
    const suffixLength = Number(endStr);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return null;
    const start = Math.max(0, fileSize - suffixLength);
    return { start, end: fileSize - 1 };
  }

  const start = Number(startStr);
  const end = endStr ? Number(endStr) : fileSize - 1;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    start >= fileSize ||
    end < start
  ) {
    return null;
  }

  return { start, end: Math.min(end, fileSize - 1) };
}

function toRelPosix(rootDir: string, absPath: string): string {
  let relative = path.relative(rootDir, absPath);
  if (relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    try {
      relative = path.relative(fsSync.realpathSync(rootDir), fsSync.realpathSync(absPath));
    } catch {
      // A not-yet-created output still has its lexical location.
    }
  }
  return relative.split(path.sep).join('/');
}

/** Resolve the writable project manuscript for both the loopback CLI and the native app. */
export async function openStudioWorkspace(root: string, options: { showcase?: boolean } = {}): Promise<string> {
  const workspace = path.resolve(root);
  const summary = await readWorkspaceState(workspace);
  if (!options.showcase) {
    const lastOpened = await resolveContainedExistingFile(workspace, '.aimake/last-opened-deck.txt')
      .then((file) => fs.readFile(file, 'utf8')).catch(() => '');
    const candidates = [lastOpened.trim(), summary.config.activeDeckRel, summary.decks[0]?.relativePath, 'deck.deck.md'];
    for (const candidate of candidates) {
      if (!candidate || !/\.md$/i.test(candidate)) continue;
      const found = await resolveContainedExistingFile(workspace, candidate).catch(() => undefined);
      if (found) return path.resolve(workspace, candidate);
    }
  }
  if (!options.showcase && summary.config.starter === 'blank') return workspace;
  const created = await createWorkspaceDeck(workspace, {
    title: summary.config.name + ' · 首发分镜', template: summary.config.defaultTemplate, locale: summary.config.locale,
  });
  return created.deckPath;
}

/** Non-destructively archive a workspace Markdown deck into `.aimake/trash/`. */
export async function archiveWorkspaceDeck(
  workspaceDir: string,
  rel: string,
  currentActiveDeckPath?: string,
): Promise<{ deletedRel: string; trashRel: string; nextActiveDeckPath: string; activeDeckRel: string | null }> {
  const trimmed = String(rel || '').trim();
  if (!trimmed) throw new HttpError(400, 'rel is required');
  if (!/\.md$/i.test(trimmed)) throw new HttpError(400, 'Only Markdown deck files can be archived');
  const target = await resolveContainedExistingFile(workspaceDir, trimmed);
  const trashDir = path.join(workspaceDir, '.aimake', 'trash');
  await fs.mkdir(trashDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const trashPath = path.join(trashDir, `${stamp}-${path.basename(target)}`);
  await fs.rename(target, trashPath);
  let nextActiveDeckPath = currentActiveDeckPath || workspaceDir;
  const activeRelBefore = currentActiveDeckPath ? toRelPosix(workspaceDir, currentActiveDeckPath) : null;
  const targetRel = toRelPosix(workspaceDir, target);
  if (currentActiveDeckPath && (
    path.resolve(target) === path.resolve(currentActiveDeckPath) ||
    (activeRelBefore && (activeRelBefore === targetRel || activeRelBefore === trimmed))
  )) {
    const summary = await readWorkspaceState(workspaceDir);
    const nextDeck = summary.decks[0]?.absolutePath;
    nextActiveDeckPath = nextDeck ? path.resolve(nextDeck) : workspaceDir;
  }
  const activeDeckRel = toRelPosix(workspaceDir, nextActiveDeckPath);
  return {
    deletedRel: trimmed,
    trashRel: toRelPosix(workspaceDir, trashPath) || `.aimake/trash/${path.basename(trashPath)}`,
    nextActiveDeckPath,
    activeDeckRel: activeDeckRel && activeDeckRel !== '.' ? activeDeckRel : null,
  };
}

interface V3DeckPreviewCacheEntry {
  html: string;
  etag: string;
  slideCount: number;
}
const v3DeckPreviewCache = new Map<string, V3DeckPreviewCacheEntry>();
const V3_DECK_PREVIEW_CACHE_MAX = 64;

/** Compile a deck preview HTML with mtime + brandHash + slideIndex LRU caching. */
export async function compileV3DeckPreviewCached(
  filePath: string,
  brandCss: string,
  slideParam: string | null,
): Promise<{ html: string; etag: string; slideCount: number; cacheHit: boolean }> {
  const st = await fs.stat(filePath);
  const brandHash = crypto.createHash('sha1').update(brandCss).digest('hex').slice(0, 12);
  const key = `${filePath}|${st.mtimeMs}|${st.size}|${brandHash}|${slideParam ?? 'all'}`;
  const cached = v3DeckPreviewCache.get(key);
  if (cached) {
    // Refresh LRU order
    v3DeckPreviewCache.delete(key);
    v3DeckPreviewCache.set(key, cached);
    return { ...cached, cacheHit: true };
  }
  const rawMd = await fs.readFile(filePath, 'utf8');
  const doc = parseDeckMarkdown(rawMd, filePath);
  const slideIdx = slideParam !== null && slideParam !== ''
    ? Math.max(0, Math.min(doc.slides.length - 1, Number(slideParam) || 0))
    : undefined;
  const compiled = await compileDeckToHtml(doc, {
    singleSlideIndex: slideIdx,
    brandCss,
  });
  const etag = `"v3p-${crypto.createHash('sha1').update(key).digest('hex').slice(0, 16)}"`;
  const entry: V3DeckPreviewCacheEntry = { html: compiled.html, etag, slideCount: doc.slides.length };
  v3DeckPreviewCache.set(key, entry);
  if (v3DeckPreviewCache.size > V3_DECK_PREVIEW_CACHE_MAX) {
    const oldest = v3DeckPreviewCache.keys().next().value;
    if (oldest) v3DeckPreviewCache.delete(oldest);
  }
  return { ...entry, cacheHit: false };
}

export function upsertSlideDirectorFocus(
  rawMarkdown: string,
  slideIndex: number,
  x: number,
  y: number,
  zoom = 1.35
): string {
  const clampedX = Math.max(0, Math.min(1, Number(x) || 0));
  const clampedY = Math.max(0, Math.min(1, Number(y) || 0));
  const clampedZoom = Math.max(1, Math.min(3, Number(zoom) || 1.35));
  const directive = `<!-- director: focus=[${clampedX.toFixed(2)},${clampedY.toFixed(2)}] zoom=${clampedZoom.toFixed(2)} -->`;

  const normalized = rawMarkdown.replace(/\r\n/g, '\n');
  let frontmatterPrefix = '';
  let body = normalized;
  const fmMatch = normalized.match(/^---\n[\s\S]*?\n---\n?/);
  if (fmMatch) {
    frontmatterPrefix = fmMatch[0];
    body = normalized.slice(fmMatch[0].length);
  }

  const slides = body.split(/\n---\n/);
  const idx = Math.max(0, Math.min(slides.length - 1, Math.floor(slideIndex || 0)));
  const currentSlide = slides[idx] ?? '';
  const directorRe = /<!--\s*director:[^>]*-->/i;
  if (directorRe.test(currentSlide)) {
    slides[idx] = currentSlide.replace(directorRe, directive);
  } else {
    const trimmedLeading = currentSlide.replace(/^\n+/, '');
    const leadingNewlines = currentSlide.slice(0, currentSlide.length - trimmedLeading.length);
    slides[idx] = `${leadingNewlines}${directive}\n${trimmedLeading}`;
  }
  return `${frontmatterPrefix}${slides.join('\n---\n')}`;
}

/**
 * Walk upward from `startDir` looking for `.aimake/workspace.json` so passing
 * `decks/foo.deck.md` without `--workspace` still resolves the real workspace root.
 */
export function findNearestWorkspaceRoot(startDir: string): string | undefined {
  let cur = path.resolve(startDir);
  while (true) {
    if (fsSync.existsSync(path.join(cur, '.aimake', 'workspace.json'))) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) return undefined;
    cur = parent;
  }
}

export async function startStudioServer(
  options: StudioServerOptions
): Promise<StudioServerHandle> {
  const studioInstance = crypto.randomUUID();
  let absDeckPath = path.resolve(options.deckPath);
  let workspaceDir = options.workspaceDir
    ? path.resolve(options.workspaceDir)
    : findNearestWorkspaceRoot(path.dirname(absDeckPath)) || path.dirname(absDeckPath);

  let exportBase = resolveSafeExportBase(workspaceDir, options.exportBaseDir);
  try {
    fsSync.mkdirSync(exportBase, { recursive: true });
  } catch (_) {}
  const explicitVaultDir = options.vaultDir ? path.resolve(options.vaultDir) : undefined;

  let actualPort = options.port ?? 0;

  // =========================================================================
  // LIVE FILE WATCHER + SSE BROADCAST ENGINE (<100ms Stage Hot Reload)
  // =========================================================================
  const sseClients = new Set<http.ServerResponse>();
  let watchers: fsSync.FSWatcher[] = [];
  let watchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  const watchedChanges = new Set<string>();
  let lastSelfWriteHash = '';

  function sha256Text(text: string): string {
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  }


  function broadcastSse(payload: Record<string, unknown>): void {
    const wire = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        if (!client.writableEnded && !client.destroyed) {
          client.write(wire, (err) => {
            if (err) sseClients.delete(client);
          });
        } else {
          sseClients.delete(client);
        }
      } catch {
        sseClients.delete(client);
      }
    }
  }

  function closeWatchers(): void {
    for (const w of watchers) {
      try {
        w.close();
      } catch {
        // ignore close errors
      }
    }
    watchers = [];
    watchedChanges.clear();
    if (watchDebounceTimer) {
      clearTimeout(watchDebounceTimer);
      watchDebounceTimer = null;
    }
  }

  function syncLastWriteHashFromDisk(): void {
    try {
      const current = fsSync.readFileSync(absDeckPath, 'utf8');
      lastSelfWriteHash = sha256Text(current);
    } catch {
      lastSelfWriteHash = '';
    }
  }

  function setupWatchers(): void {
    closeWatchers();
    syncLastWriteHashFromDisk();
    const dirsToWatch = new Set<string>([
      ...(absDeckPath === workspaceDir ? [] : [path.dirname(absDeckPath)]),
      path.join(workspaceDir, 'decks'),
      path.join(workspaceDir, 'jobs'),
      path.join(workspaceDir, 'sources'),
      path.join(workspaceDir, 'wiki'),
      path.join(workspaceDir, 'wiki', 'wiki'),
      path.join(workspaceDir, 'raw'),
      path.join(workspaceDir, 'briefs'),
      exportBase,
    ]);

    for (const dir of dirsToWatch) {
      if (!fsSync.existsSync(dir)) continue;
      try {
        const w = fsSync.watch(dir, { persistent: false }, (_eventType, filename) => {
          const name = filename ? String(filename) : '';
          if (name.startsWith('.') && !name.endsWith('.deck.md')) return;
          watchedChanges.add(path.resolve(dir, name));
          if (watchDebounceTimer) clearTimeout(watchDebounceTimer);
          watchDebounceTimer = setTimeout(async () => {
            watchDebounceTimer = null;
            const workspace = workspaceDir;
            const deck = absDeckPath;
            const changed = [...watchedChanges];
            watchedChanges.clear();
            if (changed.includes(deck)) {
              const hash = await fs.readFile(deck, 'utf8').then(sha256Text).catch(() => '');
              if (workspace !== workspaceDir || deck !== absDeckPath) return;
              if (hash !== lastSelfWriteHash) {
                lastSelfWriteHash = hash;
                broadcastSse({ type: 'deck-changed', rel: toRelPosix(workspace, deck),
                  message: '作品已更新', ts: Date.now() });
              }
            }
            const files = changed.filter(file => file !== deck).map(file => toRelPosix(workspace, file));
            if (files.length) broadcastSse({ type: 'workspace-changed', files, ts: Date.now() });
          }, 110);
        });
        w.on('error', () => {
          // ignore transient watcher errors
        });
        watchers.push(w);
      } catch {
        // directory may not support fs.watch on some filesystems
      }
    }
  }

  async function writeRuntimeDiscoveryFile(): Promise<void> {
    if (!actualPort) return;
    try {
      const aimakeMetaDir = path.join(workspaceDir, '.aimake');
      await fs.mkdir(aimakeMetaDir, { recursive: true });
      const project = workspaceDir;
      const active = toRelPosix(project, absDeckPath);
      if (active && !active.startsWith('../') && !path.isAbsolute(active)) {
        const dest = await resolveContainedWriteTarget(project, '.aimake/last-opened-deck.txt');
        const temp = dest + '.' + crypto.randomUUID() + '.tmp';
        try {
          await fs.writeFile(temp, active, { flag: 'wx' });
          await fs.rename(temp, dest);
        } finally {
          await fs.rm(temp, { force: true });
        }
      }
      const runtimePath = path.join(aimakeMetaDir, 'studio-runtime.json');
      await fs.writeFile(
        runtimePath,
        `${JSON.stringify(
          {
            url: `http://127.0.0.1:${actualPort}`,
            port: actualPort,
            pid: process.pid,
            workspaceDir,
            activeDeckPath: active ? absDeckPath : undefined,
            updatedAt: new Date().toISOString(),
          },
          null,
          2
        )}\n`,
        'utf8'
      );
    } catch {
      // non-fatal if workspace is read-only
    }
  }

  async function removeRuntimeDiscoveryFile(dir: string): Promise<void> {
    try {
      const runtimePath = path.join(dir, '.aimake', 'studio-runtime.json');
      const raw = await fs.readFile(runtimePath, 'utf8');
      const parsed = JSON.parse(raw) as { pid?: number; port?: number };
      if (parsed.pid === process.pid || parsed.port === actualPort) {
        await fs.rm(runtimePath, { force: true });
      }
    } catch {
      // ignore if missing
    }
  }


  const server = http.createServer(async (req, res) => {
    applySecurityHeaders(res);

    try {
      // 1. Block DNS rebinding by validating Host header strictly against bound loopback port
      if (!isAllowedHostHeader(req.headers.host, actualPort)) {
        sendJson(res, 400, { error: 'Invalid Host header' });
        return;
      }

      // 2. Anti-CSRF: Validate Sec-Fetch-Site, Origin, and Referer for non-GET/HEAD mutating requests
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const secFetchSite = Array.isArray(req.headers['sec-fetch-site'])
          ? req.headers['sec-fetch-site'][0]
          : req.headers['sec-fetch-site'];
        if (secFetchSite && secFetchSite.trim().toLowerCase() === 'cross-site') {
          sendJson(res, 403, { error: 'Cross-site requests forbidden (Sec-Fetch-Site)' });
          return;
        }

        const origin = Array.isArray(req.headers.origin)
          ? req.headers.origin[0]
          : req.headers.origin;
        if (origin) {
          if (!isAllowedOriginHeader(origin, actualPort)) {
            sendJson(res, 403, { error: 'Cross-site or invalid Origin forbidden' });
            return;
          }
        } else {
          // If Origin is absent, validate Referer against loopback
          const referer = Array.isArray(req.headers.referer)
            ? req.headers.referer[0]
            : req.headers.referer;
          if (referer && !isAllowedRefererHeader(referer, actualPort)) {
            sendJson(res, 403, { error: 'Cross-site or invalid Referer forbidden' });
            return;
          }
        }
      }

      // A request target like "//" or "///" is parsed by WHATWG URL as a
      // protocol-relative URL and throws "Invalid URL" (HTTP 500). Collapse
      // duplicate leading slashes so those requests resolve to a normal path.
      const rawTarget = req.url || '/';
      const requestTarget = rawTarget.startsWith('//') ? '/' + rawTarget.replace(/^\/+/, '') : rawTarget;
      const url = new URL(requestTarget, `http://127.0.0.1:${actualPort}`);

      const vaultDir = explicitVaultDir ?? defaultWorkspaceVault(workspaceDir);

      // =======================================================================
      // LIVE SSE STREAM & EXTERNAL AI STAGE FOCUS NOTIFICATIONS
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          workspaceDir,
          activeDeckRel: absDeckPath === workspaceDir ? '' : toRelPosix(workspaceDir, absDeckPath),
          port: actualPort,
          pid: process.pid,
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write(`data: ${JSON.stringify({ type: 'connected', instance: studioInstance, ts: Date.now() })}\n\n`);
        sseClients.add(res);
        const cleanup = () => {
          sseClients.delete(res);
        };
        res.on('close', cleanup);
        res.on('finish', cleanup);
        res.on('error', cleanup);
        req.on('close', cleanup);
        return;
      }

      if (
        req.method === 'POST' &&
        (url.pathname === '/api/stage/focus' || url.pathname === '/api/events/notify')
      ) {
        const body = await readJsonBody(req);
        const deckRel = body.deckRel ? String(body.deckRel).trim() : '';
        if (deckRel) {
          try {
            const candidate = await resolveContainedExistingFile(workspaceDir, deckRel);
            if (candidate.endsWith('.deck.md')) {
              absDeckPath = candidate;
              setupWatchers();
              await writeRuntimeDiscoveryFile();
            }
          } catch {
            // keep current active deck if deckRel wasn't found
          }
        }
        const slideIndex =
          typeof body.slideIndex === 'number' && Number.isFinite(body.slideIndex)
            ? body.slideIndex
            : undefined;
        const message = body.message
          ? String(body.message)
          : slideIndex !== undefined
            ? `AI 已更新第 ${slideIndex + 1} 页`
            : 'AI 已实时更新工作区作品';
        const revisionId =
          typeof body.revisionId === 'string' && body.revisionId.trim()
            ? body.revisionId.trim()
            : undefined;
        const source =
          typeof body.source === 'string' && body.source.trim()
            ? body.source.trim()
            : 'external';
        broadcastSse({
          type: 'stage-focus',
          rel: toRelPosix(workspaceDir, absDeckPath),
          slideIndex,
          message,
          revisionId,
          source,
          ts: Date.now(),
        });
        sendJson(res, 200, { ok: true, clients: sseClients.size });
        return;
      }

      if (url.pathname.startsWith('/api/v3/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          invalidateV3ReadCache(workspaceDir);
          res.once('finish', () => invalidateV3ReadCache(workspaceDir));
        }
        const resolveV3Context = async (explicitDir?: string) => {
          const brands = await loadV3Brands(workspaceDir);
          const socialWorksDir = explicitDir?.trim()
            ? resolveWorkspaceInput(explicitDir.trim())
            : brands.socialWorksDir;
          const contentDirs = await resolveCreatorContentDirs({
            workspaceDir,
            socialWorksDir,
            contentSources: brands.contentSources,
          });
          const ledgerPath = await resolveCreatorLedgerPath({
            workspaceDir,
            socialWorksDir,
            contentSources: brands.contentSources,
            ledgerPath: brands.ledgerPath,
          });
          const primaryWorksDir = socialWorksDir || contentDirs[0] || path.join(workspaceDir, 'works');
          return { brands, contentDirs, primaryWorksDir, socialWorksDir, ledgerPath };
        };
        const findWorkByIdOrSlug = async <T extends { workId: string; dirPath: string }>(
          works: T[],
          idOrSlug: string
        ): Promise<T | undefined> => {
          const identified = await identifyScannedWorks(workspaceDir, works);
          return identified.find(w => w.workId === idOrSlug || w.legacySlug === idOrSlug);
        };
        if (req.method === 'GET' && url.pathname === '/api/v3/bootstrap') {
          await serveV3Cached(req, res, workspaceDir, 'bootstrap', 15_000, async () => {
            const [layout, brands, assetsStore] = await Promise.all([
              ensureV3WorkspaceLayout(workspaceDir).catch(() => null),
              loadV3Brands(workspaceDir),
              loadV3Assets(workspaceDir),
            ]);
            return {
              ok: true,
              workspace: layout ? { ok: true, ...layout } : null,
              brands,
              assets: assetsStore.assets,
              totalAssets: assetsStore.assets.length,
              templates: V3_FLAGSHIP_TEMPLATES,
              analytics: computeV3Analytics(assetsStore.assets),
              knownActors: [...DEFAULT_WORKDECK_ACTORS],
            };
          }, 'v3boot');
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/workspace') {
          await serveV3Cached(req, res, workspaceDir, 'workspace', 30_000, async () => ({
            ok: true,
            ...(await ensureV3WorkspaceLayout(workspaceDir)),
          }), 'v3ws');
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/brands') {
          await serveV3Cached(req, res, workspaceDir, 'brands', 30_000, async () => ({
            ok: true,
            ...(await loadV3Brands(workspaceDir)),
          }), 'v3br');
          return;
        }
        if ((req.method === 'POST' || req.method === 'PUT') && url.pathname === '/api/v3/brands') {
          const body = await readJsonBody(req);
          const current = await loadV3Brands(workspaceDir);
          const nextSources = Array.isArray(body.contentSources)
            ? body.contentSources.map((s) => String(s || '').trim()).filter(Boolean)
            : typeof body.contentSources === 'string'
              ? body.contentSources.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
              : current.contentSources;
          const nextLedgerPath =
            typeof body.ledgerPath === 'string' ? body.ledgerPath.trim() || undefined : current.ledgerPath;
          const nextPromoDir =
            typeof body.promoStudioDir === 'string' ? body.promoStudioDir.trim() || undefined : current.promoStudioDir;
          const next: V3BrandStore = {
            creator: (body.creator as V3BrandStore['creator']) || current.creator,
            products: Array.isArray(body.products) ? (body.products as V3BrandStore['products']) : current.products,
            contentSources: nextSources,
            ledgerPath: nextLedgerPath,
            promoStudioDir: nextPromoDir,
            socialWorksDir: typeof body.socialWorksDir === 'string' ? body.socialWorksDir.trim() || undefined : current.socialWorksDir,
            updatedAt: new Date().toISOString(),
          };
          const saved = await saveV3Brands(workspaceDir, next);
          await saveStudioUserConfig({
            contentSources: nextSources || [],
            ledgerPath: nextLedgerPath,
          });
          sendJson(res, 200, { ok: true, ...saved });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/assets') {
          await serveV3Cached(req, res, workspaceDir, `assets:${url.search}`, 15_000, async () => {
            const store = await loadV3Assets(workspaceDir);
            const productId = url.searchParams.get('productId') || '';
            const kind = url.searchParams.get('kind') || '';
            const locale = url.searchParams.get('locale') || '';
            const sourcePlatform = url.searchParams.get('sourcePlatform') || '';
            const status = url.searchParams.get('status') || '';
            const authorFilter = (url.searchParams.get('author') || '').trim();
            const filtered = store.assets.filter((item) => {
              if (productId && productId !== 'all' && item.productId !== productId) return false;
              if (kind && kind !== 'all' && item.kind !== kind) return false;
              if (locale && locale !== 'all' && item.locale !== locale) return false;
              if (sourcePlatform && sourcePlatform !== 'all' && item.sourcePlatform !== sourcePlatform) return false;
              if (status && status !== 'all' && item.status !== status) return false;
              if (authorFilter && authorFilter !== 'all') {
                const aNorm = normalizeAuthorName(item.author);
                if (authorFilter === '__none__') {
                  if (aNorm) return false;
                } else if (!aNorm || aNorm.toLowerCase() !== authorFilter.toLowerCase()) {
                  return false;
                }
              }
              return true;
            });
            return {
              ok: true,
              count: filtered.length,
              total: store.assets.length,
              lastPromoScanAt: store.lastPromoScanAt,
              assets: filtered,
            };
          }, 'v3as');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/assets/scan-promo') {
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
          const rawDir = typeof body.mediaDir === 'string' ? body.mediaDir : typeof body.promoDir === 'string' ? body.promoDir : '';
          const promoDir = rawDir.trim() ? rawDir.trim() : undefined;
          const result = await scanAndMergePromoStudio(workspaceDir, promoDir);
          sendJson(res, 200, {
            ok: true,
            scannedCount: result.scannedCount,
            addedCount: result.addedCount,
            configured: result.configured,
            mediaDir: result.mediaDir,
            productsCount: result.brands.products.length,
            assetsCount: result.assets.assets.length,
            lastPromoScanAt: result.assets.lastPromoScanAt,
          });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/assets/import') {
          const body = await readJsonBody(req);
          const title = typeof body.title === 'string' ? body.title.trim() : '';
          const rawFilePath = typeof body.filePath === 'string' ? body.filePath.trim() : '';
          if (!title || !rawFilePath) {
            sendJson(res, 400, { ok: false, error: 'title and filePath are required' });
            return;
          }
          const resolvedFilePath = resolveWorkspaceInput(rawFilePath);
          const resolvedCoverPath =
            typeof body.coverPath === 'string' && body.coverPath.trim()
              ? resolveWorkspaceInput(body.coverPath.trim())
              : undefined;
          const rawKind = String(body.kind || 'video');
          const kind: 'video' | 'voiceover' | 'deck' =
            rawKind === 'voiceover' || rawKind === 'deck' ? rawKind : 'video';
          const validAspects = new Set(['16:9', '9:16', '3:4', '4:5', '1:1']);
          const rawAspect = typeof body.aspectRatio === 'string' ? body.aspectRatio.trim() : '';
          const asset = await importExternalAsset(workspaceDir, {
            kind,
            title,
            productId: typeof body.productId === 'string' && body.productId.trim() ? body.productId.trim() : 'personal-intro',
            projectId: typeof body.projectId === 'string' ? body.projectId.trim() : undefined,
            sourcePlatform: (typeof body.sourcePlatform === 'string' ? body.sourcePlatform.trim() : 'local') as AssetSourcePlatform,
            locale: body.locale === 'en' || body.locale === 'bilingual' ? body.locale : 'zh-CN',
            aspectRatio: validAspects.has(rawAspect) ? (rawAspect as '16:9' | '9:16' | '3:4' | '4:5' | '1:1') : undefined,
            filePath: resolvedFilePath,
            coverPath: resolvedCoverPath,
            voicePersona: typeof body.voicePersona === 'string' ? body.voicePersona.trim() : undefined,
            author: normalizeAuthorName(body.author ?? body.actor),
          });
          sendJson(res, 200, { ok: true, asset });
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/media/stream') {
          const assetId = url.searchParams.get('assetId') || '';
          const part = url.searchParams.get('part') || 'file';
          const variantParam = url.searchParams.get('variant') || '';
          const asset = assetId ? await getV3AssetById(workspaceDir, assetId) : null;
          if (!asset) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          let targetPath =
            part === 'cover'
              ? asset.coverPath
              : variantParam && asset.variants && variantParam in asset.variants
                ? asset.variants[variantParam as keyof typeof asset.variants]
                : asset.filePath;
          // Lazily extract and cache a real video frame thumbnail when coverPath is not yet set
          if (part === 'cover' && !targetPath && asset.kind === 'video' && asset.filePath) {
            const coversDir = path.join(workspaceDir, '.aimake', 'covers');
            const safeName = assetId.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 72) || 'cover';
            const cachedPath = path.join(coversDir, `${safeName}.jpg`);
            if (fsSync.existsSync(cachedPath)) {
              targetPath = cachedPath;
            } else {
              const ffmpegBin = await resolveWorkingFfmpegBinary().catch(() => null);
              if (ffmpegBin && fsSync.existsSync(asset.filePath)) {
                await fs.mkdir(coversDir, { recursive: true });
                const seekSec = Math.max(0.5, Number(asset.posterSec ?? 2) || 2).toFixed(2);
                await execFileAsync(ffmpegBin, [
                  '-y', '-ss', seekSec, '-i', asset.filePath,
                  '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', cachedPath,
                ]).catch(() => {});
                if (fsSync.existsSync(cachedPath)) {
                  targetPath = cachedPath;
                  await patchV3Asset(workspaceDir, assetId, { coverPath: cachedPath }).catch(() => {});
                }
              }
            }
          }
          if (!targetPath) {
            sendJson(res, 404, { ok: false, error: 'Media file not attached' });
            return;
          }
          let stat: fsSync.Stats;
          try {
            stat = await fs.stat(targetPath);
            if (!stat.isFile()) throw new Error('Not a file');
          } catch {
            sendJson(res, 404, { ok: false, error: 'Media file not found on disk' });
            return;
          }
          const fileSize = stat.size;
          const mimeType = mimeTypeForFile(targetPath);
          const mediaEtag = `"m-${fileSize}-${Math.floor(stat.mtimeMs)}"`;
          if (part === 'cover' || mimeType.startsWith('image/')) {
            res.setHeader('Cache-Control', 'private, max-age=3600');
            res.setHeader('ETag', mediaEtag);
            if (req.headers['if-none-match'] === mediaEtag) {
              res.writeHead(304);
              res.end();
              return;
            }
          }
          const rangeHeader = req.headers.range;
          if (rangeHeader) {
            const parsedRange = parseSingleByteRange(rangeHeader, fileSize);
            if (!parsedRange) {
              res.writeHead(416, {
                'Content-Range': `bytes */${fileSize}`,
                'Accept-Ranges': 'bytes',
              });
              res.end();
              return;
            }
            const { start, end } = parsedRange;
            const chunkSize = end - start + 1;
            res.writeHead(206, {
              'Content-Type': mimeType,
              'Accept-Ranges': 'bytes',
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Content-Length': String(chunkSize),
              'Cache-Control': 'private, max-age=3600',
              'ETag': mediaEtag,
            });
            if (req.method === 'HEAD') {
              res.end();
              return;
            }
            const stream = fsSync.createReadStream(targetPath, { start, end, highWaterMark: 256 * 1024 });
            stream.on('error', () => {
              if (!res.headersSent) res.writeHead(500);
              res.end();
            });
            res.on('close', () => { if (!stream.destroyed) stream.destroy(); });
            stream.pipe(res);
            return;
          }
          res.writeHead(200, {
            'Content-Type': mimeType,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(fileSize),
            'Cache-Control': 'private, max-age=3600',
            'ETag': mediaEtag,
          });
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          const stream = fsSync.createReadStream(targetPath);
          stream.on('error', () => {
            if (!res.headersSent) res.writeHead(500);
            res.end();
          });
          res.on('close', () => { if (!stream.destroyed) stream.destroy(); });
          stream.pipe(res);
          return;
        }
        if (
          req.method === 'POST' &&
          url.pathname.startsWith('/api/v3/assets/') &&
          url.pathname.endsWith('/capture-cover')
        ) {
          const encodedId = url.pathname.slice('/api/v3/assets/'.length, -'/capture-cover'.length);
          const assetId = decodeURIComponent(encodedId);
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
          const timeSec = Math.max(0, Number(body.timeSec ?? asset.posterSec ?? 0) || 0);
          const ffmpegBin = await resolveWorkingFfmpegBinary().catch(() => null);
          if (!ffmpegBin) {
            sendJson(res, 503, { ok: false, error: 'ffmpeg is not available on this machine' });
            return;
          }
          const coversDir = path.join(workspaceDir, '.aimake', 'covers');
          await fs.mkdir(coversDir, { recursive: true });
          const safeName = assetId.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 72) || 'cover';
          const outPath = path.join(coversDir, `${safeName}.jpg`);
          await execFileAsync(ffmpegBin, [
            '-y',
            '-ss',
            timeSec.toFixed(2),
            '-i',
            asset.filePath,
            '-frames:v',
            '1',
            '-q:v',
            '2',
            outPath,
          ]);
          const updated = await patchV3Asset(workspaceDir, assetId, { coverPath: outPath });
          sendJson(res, 200, { ok: true, coverPath: outPath, asset: updated });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/templates') {
          const tplPayload = getV3TemplatesPayload();
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('ETag', tplPayload.etag);
          if (req.headers['if-none-match'] === tplPayload.etag) {
            res.writeHead(304);
            res.end();
            return;
          }
          const acceptEnc = String(req.headers['accept-encoding'] || '');
          if (/\bgzip\b/i.test(acceptEnc)) {
            res.writeHead(200, {
              'Content-Type': 'application/json; charset=utf-8',
              'Content-Encoding': 'gzip',
              'Vary': 'Accept-Encoding',
              'Content-Length': String(tplPayload.gzip.length),
            });
            res.end(tplPayload.gzip);
            return;
          }
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': String(tplPayload.raw.length),
          });
          res.end(tplPayload.raw);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/plan') {
          const body = await readJsonBody(req);
          const prompt = String(body.prompt || '').trim();
          if (!prompt) {
            sendJson(res, 400, { ok: false, error: 'prompt is required' });
            return;
          }
          const brands = await loadV3Brands(workspaceDir);
          const selectedProductId = body.selectedProductId ? String(body.selectedProductId) : undefined;
          let plan: SmartConfirmPlan;
          try {
            plan = planFromPrompt(prompt, brands, selectedProductId);
          } catch (err) {
            if (err instanceof BrandSelectionRequiredError) {
              sendJson(res, 409, {
                ok: false,
                code: err.code,
                error: err.message,
                requestedProductId: err.requestedProductId,
                availableProductIds: err.availableProductIds,
              });
              return;
            }
            throw err;
          }
          const agents = await detectInstalledAgents()
            .then((list) => list.map((a) => ({ id: a.id, name: a.name, installed: a.installed })))
            .catch(() => []);
          sendJson(res, 200, { ok: true, plan, agents });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/create') {
          const rawBody = await readJsonBody(req);
          const body = (
            rawBody.plan && typeof rawBody.plan === 'object'
              ? { ...(rawBody.plan as Record<string, unknown>), ...rawBody }
              : rawBody
          ) as Record<string, unknown>;
          const brands = await loadV3Brands(workspaceDir);
          try {
            const basePlan = planFromPrompt(
              String(body.prompt || body.title || '新作品草稿'),
              brands,
              body.productId ? String(body.productId) : undefined
            );
            const matchedProduct = brands.products.find((p) => p.id === String(body.productId || basePlan.productId));
            const plan: SmartConfirmPlan = {
              ...basePlan,
              productId: String(body.productId || basePlan.productId),
              productName: String(body.productName || matchedProduct?.name || basePlan.productName),
              templateId: String(body.templateId || basePlan.templateId),
              aspectRatio: (body.aspectRatio || basePlan.aspectRatio) as SmartConfirmPlan['aspectRatio'],
              locale: (body.locale === 'en' ? 'en' : 'zh-CN'),
              pageCount: Math.max(1, Math.min(8, Number(body.pageCount || basePlan.pageCount) || basePlan.pageCount)),
              title: String(body.title || basePlan.title).trim() || basePlan.title,
            };
            const created = await generateBrandedDeckFromPrompt(workspaceDir, plan, brands);
            sendJson(res, 200, { ok: true, asset: created, plan });
          } catch (err) {
            if (err instanceof BrandSelectionRequiredError) {
              sendJson(res, 409, {
                ok: false,
                code: err.code,
                error: err.message,
                requestedProductId: err.requestedProductId,
                availableProductIds: err.availableProductIds,
              });
              return;
            }
            throw err;
          }
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/decks/preview') {
          const assetId = url.searchParams.get('assetId') || '';
          const slideParam = url.searchParams.get('slide');
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset || !asset.filePath) {
            sendJson(res, 404, { ok: false, error: 'Deck asset not found' });
            return;
          }
          const brands = await loadV3Brands(workspaceDir);
          const brand = brands.products.find((p) => p.id === asset.productId) || brands.products[0];
          const brandCss = brand ? buildBrandInjectionCss(brand, brands.creator) : '';
          const compiled = await compileV3DeckPreviewCached(asset.filePath, brandCss, slideParam);
          if (req.headers['if-none-match'] === compiled.etag) {
            res.writeHead(304, { etag: compiled.etag, 'x-aimake-slide-count': String(compiled.slideCount) });
            res.end();
            return;
          }
          res.writeHead(200, {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': 'no-cache',
            'etag': compiled.etag,
            'x-aimake-cache': compiled.cacheHit ? 'HIT' : 'MISS',
            'x-aimake-slide-count': String(compiled.slideCount),
          });
          res.end(compiled.html);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/decks/update') {
          const body = await readJsonBody(req);
          const assetId = String(body.assetId || '').trim();
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset || !asset.filePath) {
            sendJson(res, 404, { ok: false, error: 'Deck asset not found' });
            return;
          }
          const rawMd = await fs.readFile(asset.filePath, 'utf8');
          const doc = parseDeckMarkdown(rawMd, asset.filePath);
          if (body.templateId) doc.frontmatter.template = String(body.templateId);
          if (body.aspectRatio) doc.frontmatter.aspect = String(body.aspectRatio) as AspectRatio;
          if (body.title) doc.frontmatter.title = String(body.title);
          const nextMd = serializeDeckMarkdown(doc);
          await fs.writeFile(asset.filePath, nextMd, 'utf8');
          const updated = await patchV3Asset(workspaceDir, assetId, {
            aspectRatio: (doc.frontmatter.aspect as StudioAsset['aspectRatio']) || asset.aspectRatio,
            title: doc.frontmatter.title || asset.title,
            templateId: doc.frontmatter.template,
          });
          sendJson(res, 200, { ok: true, asset: updated, templateId: doc.frontmatter.template, aspectRatio: doc.frontmatter.aspect, slideCount: doc.slides.length });
          return;
        }
        if (
          req.method === 'POST' &&
          url.pathname.startsWith('/api/v3/assets/') &&
          url.pathname.endsWith('/generate-copy')
        ) {
          const encodedId = url.pathname.slice('/api/v3/assets/'.length, -'/generate-copy'.length);
          const assetId = decodeURIComponent(encodedId);
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          const brands = await loadV3Brands(workspaceDir);
          const brand = brands.products.find((p) => p.id === asset.productId) || brands.products[0];
          const publishCopies = generateMultiPlatformCopies(asset, brand, brands.creator);
          const updated = await patchV3Asset(workspaceDir, assetId, { publishCopies });
          sendJson(res, 200, { ok: true, publishCopies, asset: updated });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/analytics') {
          await serveV3Cached(req, res, workspaceDir, 'analytics', 15_000, async () => {
            const store = await loadV3Assets(workspaceDir);
            return { ok: true, analytics: computeV3Analytics(store.assets) };
          }, 'v3an');
          return;
        }
        if (
          req.method === 'POST' &&
          url.pathname.startsWith('/api/v3/assets/') &&
          url.pathname.endsWith('/export')
        ) {
          const encodedId = url.pathname.slice('/api/v3/assets/'.length, -'/export'.length);
          const assetId = decodeURIComponent(encodedId);
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset || asset.kind !== 'deck') {
            sendJson(res, 404, { ok: false, error: 'Deck asset not found' });
            return;
          }
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
          const format = String(body.format || 'html') as ExportFormat;
          const rawMd = await fs.readFile(asset.filePath, 'utf8');
          const doc = parseDeckMarkdown(rawMd, asset.filePath);
          const safeId = assetId.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64) || 'deck';
          const outDir = path.join(workspaceDir, 'exports', safeId);
          await fs.mkdir(outDir, { recursive: true });

          if (format === 'html') {
            const brands = await loadV3Brands(workspaceDir);
            const brand = brands.products.find((p) => p.id === asset.productId) || brands.products[0];
            const brandCss = brand ? buildBrandInjectionCss(brand, brands.creator) : '';
            const compiled = await compileDeckToHtml(doc, { standaloneReader: true, brandCss });
            const outFile = path.join(outDir, `${safeId}.html`);
            await fs.writeFile(outFile, compiled.html, 'utf8');
            sendJson(res, 200, { ok: true, format: 'html', outputDir: outDir, files: [outFile] });
            return;
          }

          // Single-file formats must receive a file path. Passing the directory
          // makes PDF fail with EISDIR, and makes PPTX write "<dir>.pptx" beside
          // the directory while the response still points at the empty directory.
          const singleFileExt: Partial<Record<string, string>> = {
            pdf: '.pdf',
            pptx: '.pptx',
            mp4: '.mp4',
            wechat: '.wechat.html',
            storyboard: '.storyboard.json',
          };
          const ext = singleFileExt[format];
          const outTarget = ext ? path.join(outDir, `${safeId}${ext}`) : outDir;
          const artifacts = await exportDeckBundle(doc, format, outTarget);
          sendJson(res, 200, { ok: true, format, outputDir: outDir, files: artifacts });
          return;
        }
        if (
          req.method === 'POST' &&
          url.pathname.startsWith('/api/v3/assets/') &&
          url.pathname.endsWith('/publish-bundle')
        ) {
          const encodedId = url.pathname.slice('/api/v3/assets/'.length, -'/publish-bundle'.length);
          const assetId = decodeURIComponent(encodedId);
          const asset = await getV3AssetById(workspaceDir, assetId);
          if (!asset) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          const brands = await loadV3Brands(workspaceDir);
          try {
            const body = await readJsonBody(req);
            const terms = Array.isArray(body.forbiddenTerms) ? body.forbiddenTerms.map(String) : [];
            const bundle = await buildV3PublishBundle(workspaceDir, asset, brands, terms);
            const updated = await patchV3Asset(workspaceDir, assetId, { publishCopies: bundle.publishCopies });
            sendJson(res, 200, { ok: true, bundleDir: bundle.bundleDir, files: bundle.files, platformRouting: bundle.platformRouting, asset: updated });
          } catch (err) {
            if (err instanceof BundlePreflightError) {
              sendJson(res, 422, { ok: false, error: err.message });
              return;
            }
            if (err instanceof BrandSelectionRequiredError) {
              sendJson(res, 409, {
                ok: false,
                code: err.code,
                error: err.message,
                requestedProductId: err.requestedProductId,
                availableProductIds: err.availableProductIds,
              });
              return;
            }
            throw err;
          }
          return;
        }
        if (
          req.method === 'POST' &&
          url.pathname.startsWith('/api/v3/assets/') &&
          url.pathname.endsWith('/receipt')
        ) {
          const encodedId = url.pathname.slice('/api/v3/assets/'.length, -'/receipt'.length);
          const assetId = decodeURIComponent(encodedId);
          const body = await readJsonBody(req);
          const channel = String(body.channel || '').trim();
          if (!channel) {
            sendJson(res, 400, { ok: false, error: 'channel is required' });
            return;
          }
          const status = body.status === 'drafted' ? 'drafted' : 'published';
          const urlStr = body.url ? String(body.url) : undefined;
          const updated = await recordV3Receipt(workspaceDir, assetId, { channel, status, url: urlStr });
          if (!updated) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          sendJson(res, 200, { ok: true, asset: updated });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/publish-queue') {
          await serveV3Cached(req, res, workspaceDir, 'publish-queue', 15_000, async () => {
            const [assetsDoc, scannedWorks, ratingsMap] = await Promise.all([
              loadV3Assets(workspaceDir),
              scanCreatorWorks({ workspaceDir }),
              readAllWorkRatings(workspaceDir),
            ]);
            const readyAssets = (assetsDoc.assets || [])
              .filter((a) => Boolean(a.readyToPublish) && a.status !== 'published')
              .map((a) => ({
                id: a.id, title: a.title, kind: a.kind, productId: a.productId,
                filePath: a.filePath, coverPath: a.coverPath, favorite: Boolean(a.favorite),
                rating: Number(a.rating || 0), status: a.status, readyToPublish: true, updatedAt: a.updatedAt,
              }));
            const identifiedWorks = await identifyScannedWorks(workspaceDir, scannedWorks.works || []);
            const ratingForWork = (w: { workId: string; legacySlug?: string }) =>
              ratingsMap.get(w.workId) ||
              (w.legacySlug && w.legacySlug !== w.workId ? ratingsMap.get(w.legacySlug) : undefined);
            const readyWorks = identifiedWorks
              .filter((w) => Boolean(ratingForWork(w)?.readyToPublish))
              .map((w) => {
                const r = ratingForWork(w);
                return {
                  workId: w.workId, title: w.title, dirPath: w.dirPath,
                  stars: r?.stars || 0, publishWeight: r?.publishWeight || 0,
                  publishTier: r?.publishTier || 'ready', readyToPublish: true,
                  platforms: Object.keys(w.channels || {}), updatedAt: w.updatedAt,
                };
              });
            return { ok: true, generatedAt: new Date().toISOString(), totalReady: readyAssets.length + readyWorks.length, assets: readyAssets, works: readyWorks };
          }, 'v3pq');
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/kit') {
          const force = url.searchParams.get('refresh') === '1';
          await serveV3Cached(req, res, workspaceDir, 'kit', 30_000, async () => {
            const items = await listV3KitAssets(workspaceDir, force);
            const counts = { all: items.length, bgm: 0, voice: 0, intro_outro: 0, motion_sfx: 0, brand_visual: 0 };
            for (const i of items) {
              if (i.category in counts) counts[i.category as keyof typeof counts]++;
            }
            return { ok: true, items, counts };
          }, 'v3kit', force);
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/kit/stream') {
          const kitId = url.searchParams.get('kitId') || '';
          const item = kitId ? await getV3KitAssetById(workspaceDir, kitId) : null;
          if (!item || !fsSync.existsSync(item.filePath)) {
            sendJson(res, 404, { ok: false, error: 'Kit asset not found' });
            return;
          }
          const stat = await fs.stat(item.filePath);
          const fileSize = stat.size;
          const mimeType = mimeTypeForFile(item.filePath);
          const etag = `"k-${fileSize}-${Math.floor(stat.mtimeMs)}"`;
          if (req.headers['if-none-match'] === etag) {
            res.writeHead(304);
            res.end();
            return;
          }
          const rangeHeader = req.headers.range;
          if (rangeHeader) {
            const parsedRange = parseSingleByteRange(rangeHeader, fileSize);
            if (!parsedRange) {
              res.writeHead(416, { 'Content-Range': `bytes */${fileSize}`, 'Accept-Ranges': 'bytes' });
              res.end();
              return;
            }
            const { start, end } = parsedRange;
            res.writeHead(206, {
              'Content-Type': mimeType,
              'Accept-Ranges': 'bytes',
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Content-Length': String(end - start + 1),
              'Cache-Control': 'private, max-age=86400',
              'ETag': etag,
            });
            if (req.method === 'HEAD') { res.end(); return; }
            const kitRangeStream = fsSync.createReadStream(item.filePath, { start, end, highWaterMark: 256 * 1024 });
            kitRangeStream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
            res.on('close', () => { if (!kitRangeStream.destroyed) kitRangeStream.destroy(); });
            kitRangeStream.pipe(res);
            return;
          }
          res.writeHead(200, {
            'Content-Type': mimeType,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(fileSize),
            'Cache-Control': 'private, max-age=86400',
            'ETag': etag,
          });
          if (req.method === 'HEAD') { res.end(); return; }
          const kitStream = fsSync.createReadStream(item.filePath, { highWaterMark: 256 * 1024 });
          kitStream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
          res.on('close', () => { if (!kitStream.destroyed) kitStream.destroy(); });
          kitStream.pipe(res);
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/review-queue') {
          await serveV3Cached(req, res, workspaceDir, 'review-queue', 15_000, async () => {
            const store = await loadV3Assets(workspaceDir);
            const items = store.assets
              .map((a) => {
                const allComments = Array.isArray(a.comments) ? a.comments : [];
                const openComments = allComments.filter((c) => !c.resolved);
                return {
                  id: a.id, title: a.title, kind: a.kind, productId: a.productId, filePath: a.filePath,
                  hasAudio: a.hasAudio, audioNote: a.audioNote, redoRequested: Boolean(a.redoRequested),
                  redoNote: a.redoNote || '', openComments, resolvedCount: allComments.length - openComments.length, updatedAt: a.updatedAt,
                };
              })
              .filter((x) => x.openComments.length > 0 || x.redoRequested);
            return { ok: true, count: items.length, items };
          }, 'v3rq');
          return;
        }
        if (req.method === 'PATCH' && url.pathname.startsWith('/api/v3/assets/')) {
          const assetId = decodeURIComponent(url.pathname.slice('/api/v3/assets/'.length));
          const body = await readJsonBody(req);
          if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length === 0) {
            sendJson(res, 400, { ok: false, error: 'Request body must be a non-empty JSON object' });
            return;
          }
          if ('author' in body && body.author !== null && typeof body.author !== 'string') {
            sendJson(res, 400, { ok: false, error: 'author must be a string or null' });
            return;
          }
          const updated = await patchV3Asset(workspaceDir, assetId, body as Record<string, never>);
          if (!updated) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          sendJson(res, 200, { ok: true, asset: updated });
          return;
        }
        if (req.method === 'DELETE' && url.pathname.startsWith('/api/v3/assets/')) {
          const assetId = decodeURIComponent(url.pathname.slice('/api/v3/assets/'.length));
          const removed = await deleteV3Asset(workspaceDir, assetId);
          if (!removed) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          broadcastSse({ type: 'workspace-changed', message: `已移除资产：${removed.deleted.title}`, ts: Date.now() });
          sendJson(res, 200, { ok: true, deletedId: assetId, trashedFile: removed.trashedFile });
          return;
        }
        // BYOA A: Plain Markdown work creation & unified work identity / migration APIs
        if (req.method === 'POST' && url.pathname === '/api/v3/works/create-markdown') {
          const body = await readJsonBody(req);
          let content = typeof body.body === 'string' ? body.body : '';
          const sourceFilePath = typeof body.sourceFilePath === 'string' ? body.sourceFilePath.trim() : '';
          let derivedTitle = typeof body.title === 'string' ? body.title.trim() : '';
          if (sourceFilePath && !content) {
            const { contentDirs } = await resolveV3Context();
            const target = path.resolve(workspaceDir, sourceFilePath);
            let resolvedSource: string | undefined;
            if (/\.(?:md|markdown|mdx)$/i.test(target)) {
              for (const dir of [workspaceDir, ...contentDirs]) {
                resolvedSource = await resolveContainedExistingFile(dir, path.relative(dir, target)).catch(() => undefined);
                if (resolvedSource) break;
              }
            }
            if (!resolvedSource) {
              sendJson(res, 400, { ok: false, error: '请选择工作区或已连接目录中的 Markdown 文件。' });
              return;
            }
            content = await fs.readFile(resolvedSource, 'utf-8');
            if (!derivedTitle) {
              derivedTitle = path.basename(resolvedSource, path.extname(resolvedSource));
            }
          }
          const authorInput = normalizeAuthorName(body.author ?? body.actor);
          const created = await createPlainMarkdownWork(workspaceDir, {
            title: derivedTitle || '未命名文章',
            body: content,
            kind: body.kind === 'work-pack' ? 'work-pack' : 'article',
            locale: body.locale === 'en' ? 'en' : 'zh-CN',
            sourceFilePath: sourceFilePath || undefined,
            ...(authorInput ? { author: authorInput } : {}),
          });
          if (authorInput) {
            await writeWorkAuthor(workspaceDir, created.workId, authorInput);
          }
          invalidateWorksScanCache();
          invalidateV3ReadCache(workspaceDir);
          sendJson(res, 200, { ok: true, ...created });
          return;
        }
        // BYOA C: Derive independent workspace draft from read-only mounted source + Unified Editor APIs
        if (req.method === 'POST' && url.pathname === '/api/v3/works/derive-from-source') {
          const body = await readJsonBody(req);
          const sourceWorkId = typeof body.sourceWorkId === 'string' ? body.sourceWorkId.trim() : '';
          if (!sourceWorkId) {
            sendJson(res, 400, { ok: false, error: 'Missing sourceWorkId' });
            return;
          }
          try {
            const derived = await deriveWorkFromSource({
              workspaceDir,
              sourceWorkId,
              chapterPath: typeof body.chapterPath === 'string' ? body.chapterPath : undefined,
              title: typeof body.title === 'string' ? body.title : undefined,
              brandId: typeof body.brandId === 'string' ? body.brandId : undefined,
              productId: typeof body.productId === 'string' ? body.productId : undefined,
              attributionMode:
                body.attributionMode === 'personal' || body.attributionMode === 'product'
                  ? body.attributionMode
                  : undefined,
            });
            const derivedAuthor = normalizeAuthorName(body.author ?? body.actor);
            if (derivedAuthor) {
              await writeWorkAuthor(workspaceDir, derived.workId, derivedAuthor);
            }
            invalidateWorksScanCache();
            invalidateV3ReadCache(workspaceDir);
            sendJson(res, 200, { ok: true, ...(derivedAuthor ? { author: derivedAuthor } : {}), ...derived });
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            sendJson(res, msg.includes('Access denied') ? 403 : 400, { ok: false, error: msg });
          }
          return;
        }
        const editorMatch = url.pathname.match(/^\/api\/v3\/works\/([^/]+)\/(editor|save|suggestions|undo|media)(?:\/(.+))?$/);
        if (editorMatch) {
          const targetWorkId = decodeURIComponent(editorMatch[1]);
          const action = editorMatch[2];
          const sub = editorMatch[3] || '';
          try {
            if (req.method === 'GET' && action === 'editor' && !sub) {
              const state = await loadWorkEditorState({ workspaceDir, workId: targetWorkId });
              sendJson(res, 200, { ok: true, editor: state });
              return;
            }
            if (req.method === 'PUT' && action === 'save' && !sub) {
              const body = await readJsonBody(req);
              if (typeof body.content !== 'string') {
                sendJson(res, 400, { ok: false, error: 'Missing content string' });
                return;
              }
              const saved = await saveWorkEditorContent({
                workspaceDir,
                workId: targetWorkId,
                content: body.content,
                expectedBaseHash: typeof body.expectedBaseHash === 'string' ? body.expectedBaseHash : undefined,
                forceOverwrite: Boolean(body.forceOverwrite),
                summary: typeof body.summary === 'string' ? body.summary : undefined,
              });
              if (!saved.ok) {
                sendJson(res, 409, { ok: false, conflict: saved.conflict, error: saved.conflict.message });
                return;
              }
              sendJson(res, 200, { ok: true, editor: saved.state });
              return;
            }
            if (req.method === 'POST' && action === 'suggestions' && !sub) {
              const body = await readJsonBody(req);
              const paragraphId = typeof body.paragraphId === 'string' ? body.paragraphId : '';
              const proposedText = typeof body.proposedText === 'string' ? body.proposedText : '';
              const reason = typeof body.reason === 'string' ? body.reason : '段落建议';
              if (!paragraphId || typeof body.proposedText !== 'string') {
                sendJson(res, 400, { ok: false, error: 'Missing paragraphId or proposedText' });
                return;
              }
              const suggestion = await createParagraphSuggestion({
                workspaceDir,
                workId: targetWorkId,
                paragraphId,
                proposedText,
                reason,
                author: typeof body.author === 'string' ? body.author : undefined,
              });
              sendJson(res, 200, { ok: true, suggestion });
              return;
            }
            const sugAction = sub.match(/^([^/]+)\/(apply|reject)$/);
            if (req.method === 'POST' && action === 'suggestions' && sugAction) {
              const sugId = decodeURIComponent(sugAction[1]);
              const op = sugAction[2];
              const body = await readJsonBody(req);
              if (op === 'apply') {
                const applied = await applyParagraphSuggestion({
                  workspaceDir,
                  workId: targetWorkId,
                  suggestionId: sugId,
                  expectedBaseHash: typeof body.expectedBaseHash === 'string' ? body.expectedBaseHash : undefined,
                });
                if (!applied.ok) {
                  sendJson(res, 409, { ok: false, conflict: applied.conflict, error: applied.conflict.message });
                  return;
                }
                sendJson(res, 200, { ok: true, editor: applied.state });
                return;
              }
              const rejectedState = await rejectParagraphSuggestion({
                workspaceDir,
                workId: targetWorkId,
                suggestionId: sugId,
              });
              sendJson(res, 200, { ok: true, editor: rejectedState });
              return;
            }
            if (req.method === 'POST' && action === 'undo' && !sub) {
              const body = await readJsonBody(req);
              const undone = await undoWorkEditor({
                workspaceDir, workId: targetWorkId,
                expectedBaseHash: typeof body.expectedBaseHash === 'string' ? body.expectedBaseHash : undefined,
              });
              sendJson(res, 200, { ok: true, ...undone });
              return;
            }
            if (req.method === 'POST' && action === 'media' && sub === 'link') {
              const body = await readJsonBody(req);
              const relativePath = typeof body.relativePath === 'string' ? body.relativePath.trim() : '';
              const role =
                body.role === 'raw' || body.role === 'subtitle' || body.role === 'preview' || body.role === 'final'
                  ? body.role
                  : 'preview';
              if (!relativePath) {
                sendJson(res, 400, { ok: false, error: 'Missing relativePath' });
                return;
              }
              const state = await linkWorkMedia({
                workspaceDir,
                workId: targetWorkId,
                role,
                relativePath,
                sourceId: typeof body.sourceId === 'string' ? body.sourceId : undefined,
                label: typeof body.label === 'string' ? body.label : undefined,
                timecode: typeof body.timecode === 'string' ? body.timecode : undefined,
                scriptNote: typeof body.scriptNote === 'string' ? body.scriptNote : undefined,
                lfsPointer: Boolean(body.lfsPointer),
                missing: Boolean(body.missing),
              });
              sendJson(res, 200, { ok: true, editor: state });
              return;
            }
            if (req.method === 'DELETE' && action === 'media' && sub) {
              const mediaId = decodeURIComponent(sub);
              const state = await unlinkWorkMedia({ workspaceDir, workId: targetWorkId, mediaId });
              sendJson(res, 200, { ok: true, editor: state });
              return;
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            sendJson(res, msg.includes('strictly read-only') ? 403 : msg.startsWith('原稿已更新') ? 409 : 400, { ok: false, error: msg });
            return;
          }
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/identity/migrate') {
          const body = await readJsonBody(req);
          const { contentDirs, ledgerPath } = await resolveV3Context(
            typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined
          );
          const dryRun = body.dryRun !== false;
          const result = dryRun
            ? await planWorkspaceMigration({ workspaceDir, contentSources: contentDirs, ledgerPath })
            : await applyWorkspaceMigration({ workspaceDir, contentSources: contentDirs, ledgerPath });
          sendJson(res, 200, { ...result, ok: true });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/identity/rebuild') {
          const body = await readJsonBody(req);
          const { contentDirs, ledgerPath } = await resolveV3Context(
            typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined
          );
          const result = await rebuildWorkIdentityIndex({ workspaceDir, contentSources: contentDirs, ledgerPath });
          sendJson(res, 200, { ...result, ok: true });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/identity/rollback') {
          const result = await rollbackWorkIdentityReadModel(workspaceDir);
          sendJson(res, 200, { ...result, ok: true });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/identity/resolve') {
          const id = (url.searchParams.get('id') || '').trim();
          if (!id) {
            sendJson(res, 400, { ok: false, error: 'id is required' });
            return;
          }
          const record = await resolveWorkIdentity(workspaceDir, id);
          if (!record) {
            sendJson(res, 404, { ok: false, error: 'Work identity not found' });
            return;
          }
          sendJson(res, 200, { ok: true, record });
          return;
        }
        // Aimake BYOA B: Read-only Local & GitHub Content Source Mount, Preview, Pagination & Static Content Inspector
        if (req.method === 'GET' && url.pathname === '/api/v3/sources') {
          await serveV3Cached(req, res, workspaceDir, 'sources', 15_000, () => listMountedSources(workspaceDir), 'v3src');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/sources/preview') {
          const body = await readJsonBody(req);
          const dirPath = typeof body.dirPath === 'string' ? body.dirPath.trim() : '';
          if (!dirPath) {
            sendJson(res, 400, { ok: false, error: 'dirPath is required' });
            return;
          }
          try {
            const preview = await previewContentSource({
              workspaceDir,
              dirPath,
              label: typeof body.label === 'string' ? body.label : undefined,
              accessTier: typeof body.accessTier === 'string' ? (body.accessTier as any) : undefined,
              projectId: typeof body.projectId === 'string' ? body.projectId : undefined,
              brandId: typeof body.brandId === 'string' ? body.brandId : undefined,
              subpathRules: Array.isArray(body.subpathRules) ? body.subpathRules : undefined,
            });
            sendJson(res, 200, preview);
          } catch (err: any) {
            const msg = String(err?.message || 'Failed to preview source directory');
            sendJson(res, msg.includes('Access denied') ? 403 : 400, { ok: false, error: msg });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/sources/mount') {
          const body = await readJsonBody(req);
          const dirPath = typeof body.dirPath === 'string' ? body.dirPath.trim() : '';
          if (!dirPath) {
            sendJson(res, 400, { ok: false, error: 'dirPath is required' });
            return;
          }
          try {
            const snapshot = await mountContentSource({
              workspaceDir,
              dirPath,
              label: typeof body.label === 'string' ? body.label : undefined,
              accessTier: typeof body.accessTier === 'string' ? (body.accessTier as any) : undefined,
              projectId: typeof body.projectId === 'string' ? body.projectId : undefined,
              brandId: typeof body.brandId === 'string' ? body.brandId : undefined,
              subpathRules: Array.isArray(body.subpathRules) ? body.subpathRules : undefined,
            });
            sendJson(res, 200, { ok: true, source: snapshot });
          } catch (err: any) {
            const msg = String(err?.message || 'Failed to mount source directory');
            sendJson(res, msg.includes('Access denied') ? 403 : 400, { ok: false, error: msg });
          }
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/sources/registry/export') {
          const exported = await exportSourceRegistry(workspaceDir);
          sendJson(res, 200, exported);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/sources/registry/remap') {
          const body = await readJsonBody(req);
          const roots = body.roots && typeof body.roots === 'object' ? (body.roots as Record<string, string>) : null;
          if (!roots || Object.keys(roots).length === 0) {
            sendJson(res, 400, { ok: false, error: 'roots map is required' });
            return;
          }
          try {
            const remapped = await remapSourceRegistry(workspaceDir, roots);
            sendJson(res, 200, remapped);
          } catch (err: any) {
            const msg = String(err?.message || 'Failed to remap source registry');
            sendJson(res, msg.includes('Access denied') ? 403 : 400, { ok: false, error: msg });
          }
          return;
        }
        const sourceContentMatch = url.pathname.match(/^\/api\/v3\/sources\/items\/([^/]+)\/content$/);
        if (req.method === 'GET' && sourceContentMatch) {
          const workId = decodeURIComponent(sourceContentMatch[1]);
          const chapterPath = url.searchParams.get('chapter') || undefined;
          try {
            const result = await readMountedItemContent({ workspaceDir, workId, chapterPath });
            sendJson(res, 200, result);
          } catch (err: any) {
            const msg = String(err?.message || 'Failed to read item content');
            const status = msg.includes('Access denied') || msg.includes('Invalid') ? 403 : 404;
            sendJson(res, status, { ok: false, error: msg });
          }
          return;
        }
        const sourceRescanMatch = url.pathname.match(/^\/api\/v3\/sources\/([^/]+)\/rescan$/);
        if (req.method === 'POST' && sourceRescanMatch) {
          const sourceId = decodeURIComponent(sourceRescanMatch[1]);
          try {
            const result = await rescanContentSource(workspaceDir, sourceId);
            sendJson(res, 200, result);
          } catch (err: any) {
            sendJson(res, 404, { ok: false, error: err?.message || 'Source not found' });
          }
          return;
        }
        const sourceItemsMatch = url.pathname.match(/^\/api\/v3\/sources\/([^/]+)\/items$/);
        if (req.method === 'GET' && sourceItemsMatch) {
          const sourceId = decodeURIComponent(sourceItemsMatch[1]);
          const result = await queryMountedSourceItems({
            workspaceDir,
            sourceId,
            kind: url.searchParams.get('kind') || undefined,
            mediaRole: url.searchParams.get('mediaRole') || undefined,
            locale: url.searchParams.get('locale') || undefined,
            availability: url.searchParams.get('availability') || undefined,
            q: url.searchParams.get('q') || undefined,
            page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : 1,
            pageSize: url.searchParams.get('pageSize') ? Number(url.searchParams.get('pageSize')) : 25,
          });
          sendJson(res, 200, result);
          return;
        }
        const sourceDeleteMatch = url.pathname.match(/^\/api\/v3\/sources\/([^/]+)$/);
        if (req.method === 'DELETE' && sourceDeleteMatch) {
          const sourceId = decodeURIComponent(sourceDeleteMatch[1]);
          try {
            const result = await detachContentSource(workspaceDir, sourceId);
            sendJson(res, 200, result);
          } catch (err: any) {
            sendJson(res, 404, { ok: false, error: err?.message || 'Source not found' });
          }
          return;
        }
        // BYOA D: Traceable Knowledge Base, Authorization Revocation & Four Creator Handbooks
        if (req.method === 'POST' && url.pathname === '/api/v3/kb/rebuild') {
          const index = await rebuildKnowledgeBaseIndex(workspaceDir);
          sendJson(res, 200, { ok: true, index });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/kb/search') {
          const body = await readJsonBody(req);
          const validTiers = new Set(['index_only', 'local_agent', 'external_service', 'public_quote']);
          const requiredTier: SourceAccessTier = typeof body?.requiredTier === 'string' && validTiers.has(body.requiredTier)
            ? (body.requiredTier as SourceAccessTier)
            : 'local_agent';
          const result = await searchKnowledgeBase({
            workspaceDir,
            query: String(body?.query || ''),
            requiredTier,
            brandId: typeof body?.brandId === 'string' ? body.brandId : undefined,
            projectId: typeof body?.projectId === 'string' ? body.projectId : undefined,
            locale: typeof body?.locale === 'string' ? body.locale : undefined,
            branch: typeof body?.branch === 'string' ? body.branch : undefined,
            limit: typeof body?.limit === 'number' ? body.limit : 12,
          });
          sendJson(res, 200, { ok: true, ...result });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/kb/handoff-pack') {
          const body = await readJsonBody(req);
          const validTiers = new Set(['index_only', 'local_agent', 'external_service', 'public_quote']);
          const tierRaw = typeof body?.requiredTier === 'string' ? body.requiredTier : (typeof body?.targetTier === 'string' ? body.targetTier : '');
          const requiredTier: SourceAccessTier = validTiers.has(tierRaw)
            ? (tierRaw as SourceAccessTier)
            : 'external_service';
          if (requiredTier === 'index_only') {
            sendJson(res, 403, { ok: false, error: 'index_only sources cannot be exported in a handoff pack' });
            return;
          }
          try {
            const pack = await buildHandoffPack({
              workspaceDir,
              query: String(body?.query || ''),
              requiredTier,
              brandId: typeof body?.brandId === 'string' ? body.brandId : undefined,
              projectId: typeof body?.projectId === 'string' ? body.projectId : undefined,
              targetRecipient: typeof body?.targetRecipient === 'string' ? body.targetRecipient : 'local-editor',
              allowedPurpose: typeof body?.allowedPurpose === 'string' ? body.allowedPurpose : 'draft_evidence',
              maxSnippets: typeof body?.maxSnippets === 'number' ? body.maxSnippets : 10,
            });
            sendJson(res, 200, { ok: true, pack });
          } catch (err: any) {
            const msg = String(err?.message || 'Failed to build handoff pack');
            const code = msg.includes('Access denied') ? 403 : 422;
            sendJson(res, code, { ok: false, error: msg });
          }
          return;
        }
        const kbPackMatch = url.pathname.match(/^\/api\/v3\/kb\/handoff-pack\/([^/]+)$/);
        if (req.method === 'GET' && kbPackMatch) {
          const packId = decodeURIComponent(kbPackMatch[1]);
          const result = await readHandoffPack(workspaceDir, packId);
          const statusCode = result.valid ? 200 : result.status;
          sendJson(res, statusCode, { ok: result.valid, ...result });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/kb/revoke') {
          const body = await readJsonBody(req);
          const sourceId = String(body?.sourceId || '').trim();
          if (!sourceId) {
            sendJson(res, 400, { ok: false, error: 'sourceId is required' });
            return;
          }
          const validTiers = new Set(['index_only', 'local_agent', 'external_service', 'public_quote']);
          const rawNewTier = typeof body?.newAccessTier === 'string' ? body.newAccessTier : (typeof body?.newTier === 'string' ? body.newTier : '');
          const newAccessTier: SourceAccessTier = validTiers.has(rawNewTier)
            ? (rawNewTier as SourceAccessTier)
            : 'index_only';
          try {
            const result = await revokeSourceAccess({
              workspaceDir,
              sourceId,
              newAccessTier,
              reason: typeof body?.reason === 'string' ? body.reason : undefined,
            });
            sendJson(res, 200, { ok: true, ...result });
          } catch (err: any) {
            sendJson(res, 404, { ok: false, error: err?.message || 'Source not found' });
          }
          return;
        }
        const kbImpactMatch = url.pathname.match(/^\/api\/v3\/kb\/impact\/([^/]+)$/);
        if (req.method === 'GET' && kbImpactMatch) {
          const sourceId = decodeURIComponent(kbImpactMatch[1]);
          const impact = await analyzeSourceUpdateImpact(workspaceDir, sourceId);
          sendJson(res, 200, { ok: true, ...impact });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/handbooks/export') {
          const exported = await exportAllHandbooks(workspaceDir);
          sendJson(res, 200, { ok: true, ...exported });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/handbooks/attribution/validate') {
          const body = await readJsonBody(req);
          const result = await validateAttribution(workspaceDir, {
            brandId: String(body?.brandId || ''),
            attributionMode: body?.attributionMode === 'product' ? 'product' : 'personal',
            publishIdentityId: typeof body?.publishIdentityId === 'string' ? body.publishIdentityId : undefined,
            text: typeof body?.text === 'string' ? body.text : undefined,
            productId: typeof body?.productId === 'string' ? body.productId : undefined,
          });
          sendJson(res, result.valid ? 200 : 422, { ok: result.valid, ...result });
          return;
        }
        const productReleaseMatch = url.pathname.match(/^\/api\/v3\/handbooks\/products\/([^/]+)\/releases$/);
        if (req.method === 'POST' && productReleaseMatch) {
          const productId = decodeURIComponent(productReleaseMatch[1]);
          const body = await readJsonBody(req);
          try {
            const result = await recordProductRelease(workspaceDir, productId, {
              tag: String(body?.tag || ''),
              version: String(body?.version || body?.tag || ''),
              commit: typeof body?.commit === 'string' ? body.commit : undefined,
              releaseDate: typeof body?.releaseDate === 'string' ? body.releaseDate : undefined,
              status: body?.status === 'planned' || body?.status === 'retracted' ? body.status : 'released',
              summary: String(body?.summary || ''),
              featureIds: Array.isArray(body?.featureIds) ? body.featureIds.map(String) : [],
              evidence: Array.isArray(body?.evidence) ? body.evidence : [],
              screenshots: Array.isArray(body?.screenshots) ? body.screenshots.map(String) : [],
              testedScope: String(body?.testedScope || ''),
            });
            sendJson(res, 200, { ok: true, ...result });
          } catch (err: any) {
            sendJson(res, 404, { ok: false, error: err?.message || 'Product not found' });
          }
          return;
        }
        const productClaimsMatch = url.pathname.match(/^\/api\/v3\/handbooks\/products\/([^/]+)\/check-claims$/);
        if (req.method === 'POST' && productClaimsMatch) {
          const productId = decodeURIComponent(productClaimsMatch[1]);
          const body = await readJsonBody(req);
          const result = await checkClaimsAgainstProductFacts(workspaceDir, {
            productId,
            text: String(body?.text || ''),
          });
          sendJson(res, result.ok ? 200 : 422, result);
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/handbooks/editorial/rules/active') {
          const rules = await getActiveEditorialRules(workspaceDir, {
            locale: url.searchParams.get('locale') || undefined,
          });
          sendJson(res, 200, { ok: true, rules });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/handbooks/editorial/rules') {
          const body = await readJsonBody(req);
          try {
            const result = await proposeEditorialRule(workspaceDir, {
              ruleId: typeof body?.ruleId === 'string' ? body.ruleId : undefined,
              title: String(body?.title || ''),
              instruction: String(body?.instruction || ''),
              owner: String(body?.owner || 'creator'),
              source: String(body?.source || 'manual'),
              scope: (typeof body?.scope === 'string' && ['selection', 'work', 'channel', 'product', 'personal_default'].includes(body.scope)
                ? (body.scope as RuleScope)
                : 'work'),
              locale: typeof body?.locale === 'string' ? body.locale : 'zh-CN',
              expiresAt: typeof body?.expiresAt === 'string' ? body.expiresAt : undefined,
            });
            sendJson(res, 200, { ok: true, ...result });
          } catch (err: any) {
            sendJson(res, 422, { ok: false, error: err?.message || 'Invalid editorial rule' });
          }
          return;
        }
        const ruleActionMatch = url.pathname.match(/^\/api\/v3\/handbooks\/editorial\/rules\/([^/]+)\/(adopt|reject|revoke|rollback)$/);
        if (req.method === 'POST' && ruleActionMatch) {
          const ruleId = decodeURIComponent(ruleActionMatch[1]);
          const action = ruleActionMatch[2];
          const body = await readJsonBody(req);
          try {
            let rule;
            if (action === 'adopt') {
              rule = await adoptEditorialRule(
                workspaceDir,
                ruleId,
                typeof body?.confirmedBy === 'string' ? body.confirmedBy : 'creator',
                typeof body?.instruction === 'string' ? body.instruction : undefined,
              );
            } else if (action === 'reject') {
              rule = await rejectEditorialRule(workspaceDir, ruleId, String(body?.actor || 'creator'), typeof body?.note === 'string' ? body.note : undefined);
            } else if (action === 'revoke') {
              rule = await revokeEditorialRule(workspaceDir, ruleId, String(body?.actor || 'creator'), typeof body?.note === 'string' ? body.note : undefined);
            } else {
              rule = await rollbackEditorialRule(
                workspaceDir,
                ruleId,
                typeof body?.targetVersion === 'number' ? body.targetVersion : undefined,
              );
            }
            sendJson(res, 200, { ok: true, rule });
          } catch (err: any) {
            sendJson(res, 404, { ok: false, error: err?.message || 'Rule action failed' });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/handbooks/ops/plan') {
          const body = await readJsonBody(req);
          const plan = await generateRelativeEditorialPlan(workspaceDir, {
            planId: typeof body?.planId === 'string' ? body.planId : undefined,
            productId: String(body?.productId || 'default'),
            releaseTag: String(body?.releaseTag || 'v1.0.0'),
            anchorDate: typeof body?.anchorDate === 'string' ? body.anchorDate : undefined,
            delayed: Boolean(body?.delayed),
            delayReason: typeof body?.delayReason === 'string' ? body.delayReason : undefined,
          });
          sendJson(res, 200, { ok: true, plan });
          return;
        }
        const handbookTypeMatch = url.pathname.match(/^\/api\/v3\/handbooks\/(brand|products|editorial|ops)$/);
        if (handbookTypeMatch && (req.method === 'GET' || req.method === 'PUT')) {
          const type = handbookTypeMatch[1] as HandbookType;
          if (req.method === 'GET') {
            const handbook = await loadHandbook(workspaceDir, type);
            sendJson(res, 200, { ok: true, handbook });
          } else {
            const body = await readJsonBody(req);
            const handbook = await saveHandbook(workspaceDir, type, (body && typeof body === 'object' ? body : {}) as Record<string, unknown>);
            sendJson(res, 200, { ok: true, handbook });
          }
          return;
        }
        // BYOA E: Unified Handoff Jobs, Evidence Briefs, Diff/Accept, Resume & Workspace-Only Skills
        const byoaHttpStatus = (env: ByoaCliEnvelope<unknown>): number => {
          if (env.exitCode === 0) return 200;
          if (env.exitCode === 2) return 400;
          if (env.exitCode === 3) return env.error?.code === 'GRANT_REVOKED' ? 410 : 403;
          if (env.exitCode === 4) return 404;
          if (env.exitCode === 5) return 409;
          if (env.exitCode === 6) return 422;
          return 500;
        };
        if (req.method === 'GET' && url.pathname === '/api/v3/byoa/jobs') {
          await serveV3Cached(req, res, workspaceDir, 'byoa-jobs', 15_000, () => listByoaJobs(workspaceDir), 'v3bj');
          return;
        }
        const byoaJobDetailMatch = url.pathname.match(/^\/api\/v3\/byoa\/jobs\/([^/]+)$/);
        if (req.method === 'GET' && byoaJobDetailMatch) {
          const jobId = decodeURIComponent(byoaJobDetailMatch[1]);
          const result = await inspectByoaJob({ workspaceDir, jobId });
          sendJson(res, byoaHttpStatus(result), result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/brief') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const workId = typeof body.workId === 'string' ? body.workId.trim() : '';
          if (!workId) {
            sendJson(res, 400, { ok: false, error: '请先选择要生成简报的作品（workId）。' });
            return;
          }
          const result = await buildEvidenceBrief({
            workspaceDir,
            workId,
            query: typeof body.query === 'string' ? body.query : undefined,
            projectId: typeof body.projectId === 'string' && body.projectId.trim() ? body.projectId.trim() : undefined,
            brandId: typeof body.brandId === 'string' && body.brandId.trim() ? body.brandId.trim() : undefined,
            handoffMode: (body.handoffMode === 'external_gemini' ? 'external_gemini' : 'offline_file') as HandoffTargetMode,
            dryRun: body.dryRun === true,
            limit: typeof body.limit === 'number' ? body.limit : undefined,
          });
          sendJson(res, byoaHttpStatus(result), result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/handoff') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const workId = typeof body.workId === 'string' ? body.workId.trim() : '';
          if (!workId) {
            sendJson(res, 400, { ok: false, error: '请先选择要交接的作品（workId）。' });
            return;
          }
          const channels = Array.isArray(body.channels)
            ? body.channels.map((x) => String(x).trim()).filter(Boolean)
            : typeof body.channels === 'string'
              ? body.channels.split(',').map((x) => x.trim()).filter(Boolean)
              : undefined;
          const result = await createHandoffJob({
            workspaceDir,
            workId,
            baseRev: typeof body.baseRev === 'string' && body.baseRev.trim() ? body.baseRev.trim() : undefined,
            skillId: typeof body.skillId === 'string' && body.skillId.trim() ? body.skillId.trim() : undefined,
            handoffMode: (body.handoffMode === 'external_gemini' ? 'external_gemini' : 'offline_file') as HandoffTargetMode,
            channels,
            projectId: typeof body.projectId === 'string' && body.projectId.trim() ? body.projectId.trim() : undefined,
            brandId: typeof body.brandId === 'string' && body.brandId.trim() ? body.brandId.trim() : undefined,
            targetAccount: typeof body.targetAccount === 'string' && body.targetAccount.trim() ? body.targetAccount.trim() : undefined,
            dryRun: body.dryRun === true,
          });
          sendJson(res, byoaHttpStatus(result), result);
          return;
        }
        const byoaJobActionMatch = url.pathname.match(/^\/api\/v3\/byoa\/jobs\/([^/]+)\/(copy|adapt|submit|resume|resolve)$/);
        if (req.method === 'POST' && byoaJobActionMatch) {
          const jobId = decodeURIComponent(byoaJobActionMatch[1]);
          const action = byoaJobActionMatch[2];
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          if (action === 'copy') {
            const result = await recordInstructionCopied({
              workspaceDir,
              jobId,
              actor: typeof body.actor === 'string' ? body.actor : 'studio-ui',
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
          if (action === 'adapt') {
            const channels = Array.isArray(body.channels)
              ? body.channels.map((x) => String(x).trim()).filter(Boolean)
              : undefined;
            const result = await runChannelAdaptProposal({
              workspaceDir,
              jobId,
              ownerId: typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : 'studio-local-worker',
              channels,
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
          if (action === 'submit') {
            const result = await submitExternalProposal({
              workspaceDir,
              jobId,
              channel: typeof body.channel === 'string' && body.channel.trim() ? body.channel.trim() : 'wechat',
              content: typeof body.content === 'string' ? body.content : '',
              actor: typeof body.actor === 'string' && body.actor.trim() ? body.actor.trim() : 'creator-ui',
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
          if (action === 'resume') {
            const result = await resumeByoaJob({
              workspaceDir,
              jobId,
              checkExisting: body.checkExisting !== false,
              ownerId: typeof body.ownerId === 'string' && body.ownerId.trim() ? body.ownerId.trim() : 'studio-resume-worker',
              takeoverReason: typeof body.takeoverReason === 'string' ? body.takeoverReason : undefined,
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
          if (action === 'resolve') {
            const resolution =
              body.resolution === 'confirmed_remote' || body.resolution === 'confirmed_not_sent' || body.resolution === 'aborted'
                ? body.resolution
                : 'confirmed_not_sent';
            const result = await resolveUnknownOutcome({
              workspaceDir,
              jobId,
              resolution,
              note: typeof body.note === 'string' && body.note.trim() ? body.note.trim() : '创作者已在工作台确认结果',
              actor: typeof body.actor === 'string' ? body.actor : 'creator-ui',
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
        }
        const byoaEditionMatch = url.pathname.match(/^\/api\/v3\/byoa\/editions\/([^/]+)\/(diff|accept)$/);
        if (byoaEditionMatch) {
          const editionId = decodeURIComponent(byoaEditionMatch[1]);
          const action = byoaEditionMatch[2];
          if (action === 'diff' && req.method === 'GET') {
            const result = await diffProposalEdition({
              workspaceDir,
              editionId,
              jobId: url.searchParams.get('jobId') || undefined,
              againstRev: url.searchParams.get('againstRev') || undefined,
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
          if (action === 'accept' && req.method === 'POST') {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            const ifMatchRev = typeof body.ifMatchRev === 'string' ? body.ifMatchRev.trim() : '';
            if (!ifMatchRev) {
              sendJson(res, 400, { ok: false, error: '采纳提议必须提供版本校验值 ifMatchRev。' });
              return;
            }
            const result = await acceptProposalEdition({
              workspaceDir,
              editionId,
              ifMatchRev,
              jobId: typeof body.jobId === 'string' && body.jobId.trim() ? body.jobId.trim() : undefined,
              targetAccount: typeof body.targetAccount === 'string' && body.targetAccount.trim() ? body.targetAccount.trim() : undefined,
              actor: typeof body.actor === 'string' && body.actor.trim() ? body.actor.trim() : 'creator-ui',
            });
            sendJson(res, byoaHttpStatus(result), result);
            return;
          }
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/byoa/skills') {
          await serveV3Cached(req, res, workspaceDir, 'byoa-skills', 30_000, () => listWorkspaceSkillsCatalog(workspaceDir), 'v3sk');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/skills/eval') {
          try {
            const packet = await createIsolatedSkillEvalPacket(workspaceDir);
            sendJson(res, 200, packet);
          } catch (err) {
            sendJson(res, 403, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/byoa/channels') {
          await serveV3Cached(req, res, workspaceDir, `byoa-channels:${url.search}`, 15_000, async () => {
            const { ledgerPath } = await resolveV3Context(url.searchParams.get('socialWorksDir') || '');
            return { ok: true, ...(await getUnifiedChannelWorkspace({ workspaceDir, ledgerPath })) };
          }, 'v3ch');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/import-from-e') {
          try {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            const jobId = typeof body.jobId === 'string' ? body.jobId.trim() : '';
            const channel = body.channel === 'xhs' ? 'xhs' : body.channel === 'wechat' ? 'wechat' : null;
            if (!jobId || !channel) {
              sendJson(res, 400, { ok: false, error: '请提供有效的 jobId 与 channel（wechat 或 xhs）。' });
              return;
            }
            const edition = await importChannelEditionFromE({
              workspaceDir,
              jobId,
              channel: channel as ChannelKey,
              byline: typeof body.byline === 'string' ? body.byline : undefined,
              accountId: typeof body.accountId === 'string' ? body.accountId : undefined,
              accountLabel: typeof body.accountLabel === 'string' ? body.accountLabel : undefined,
              voiceMode:
                body.voiceMode === 'product_announcement' || body.voiceMode === 'neutral'
                  ? body.voiceMode
                  : 'personal',
            });
            sendJson(res, 200, { ok: true, edition });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/save') {
          try {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            const editionId = typeof body.editionId === 'string' ? body.editionId.trim() : '';
            if (!editionId) {
              sendJson(res, 400, { ok: false, error: '请指定 editionId。' });
              return;
            }
            const patch = (body.patch && typeof body.patch === 'object' ? body.patch : body) as Record<string, unknown>;
            const edition = await saveChannelEdition({
              workspaceDir,
              editionId,
              patch: patch as Parameters<typeof saveChannelEdition>[0]['patch'],
            });
            sendJson(res, 200, { ok: true, edition });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/accept') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const editionId = typeof body.editionId === 'string' ? body.editionId.trim() : '';
          const ifMatchRev = typeof body.ifMatchRev === 'string' ? body.ifMatchRev.trim() : '';
          const result = await acceptChannelEdition({
            workspaceDir,
            editionId,
            ifMatchRev,
            actor: typeof body.actor === 'string' ? body.actor : 'creator',
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/preview') {
          try {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            const editionId = typeof body.editionId === 'string' ? body.editionId.trim() : '';
            const preview = await previewChannelEdition(workspaceDir, editionId);
            sendJson(res, 200, { ok: true, preview });
          } catch (err) {
            sendJson(res, 404, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/reconcile-source') {
          try {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            const workId = typeof body.workId === 'string' ? body.workId.trim() : '';
            if (!workId) {
              sendJson(res, 400, { ok: false, error: '请指定 workId。' });
              return;
            }
            const result = await reconcileSourceChangesForWork(workspaceDir, workId);
            sendJson(res, 200, { ok: true, ...result });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/schedule') {
          const { ledgerPath } = await resolveV3Context('');
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const result = await scheduleChannelEdition({
            workspaceDir,
            editionId: typeof body.editionId === 'string' ? body.editionId.trim() : '',
            slotId: typeof body.slotId === 'string' ? body.slotId.trim() : undefined,
            scheduledAt: typeof body.scheduledAt === 'string' ? body.scheduledAt : '',
            timezone: typeof body.timezone === 'string' ? body.timezone : 'Asia/Shanghai',
            intentWeek: typeof body.intentWeek === 'string' ? body.intentWeek : undefined,
            ledgerPath,
            note: typeof body.note === 'string' ? body.note : undefined,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/reschedule') {
          const { ledgerPath } = await resolveV3Context('');
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const result = await rescheduleChannelSlot({
            workspaceDir,
            editionId: typeof body.editionId === 'string' ? body.editionId.trim() : '',
            slotId: typeof body.slotId === 'string' ? body.slotId.trim() : '',
            newScheduledAt: typeof body.newScheduledAt === 'string' ? body.newScheduledAt : '',
            timezone: typeof body.timezone === 'string' ? body.timezone : 'Asia/Shanghai',
            confirmed: body.confirmed === true,
            ledgerPath,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/cancel') {
          const { ledgerPath } = await resolveV3Context('');
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const result = await cancelChannelSlot({
            workspaceDir,
            editionId: typeof body.editionId === 'string' ? body.editionId.trim() : '',
            slotId: typeof body.slotId === 'string' ? body.slotId.trim() : '',
            reason: typeof body.reason === 'string' ? body.reason : undefined,
            ledgerPath,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/deliver') {
          const { ledgerPath } = await resolveV3Context('');
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const mode =
            body.mode === 'real_platform'
              ? 'real_platform'
              : body.mode === 'local_sandbox_draft'
                ? 'local_sandbox_draft'
                : 'local_bundle';
          const result = await deliverChannelEdition({
            workspaceDir,
            editionId: typeof body.editionId === 'string' ? body.editionId.trim() : '',
            slotId: typeof body.slotId === 'string' ? body.slotId.trim() : 'slot_manual',
            mode,
            intent: body.intent === 'publish' ? 'publish' : 'draft',
            simulateTimeout: body.simulateTimeout === true,
            ledgerPath,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/reconcile-receipt') {
          const { ledgerPath } = await resolveV3Context('');
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const result = await reconcileChannelReceipt({
            workspaceDir,
            idempotencyKey: typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '',
            resolution: body.resolution === 'mark_rejected' ? 'mark_rejected' : 'mark_draft_saved',
            ledgerPath,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/byoa/channels/source-snapshot') {
          const editionId = (url.searchParams.get('editionId') || '').trim();
          if (!editionId) {
            sendJson(res, 400, { ok: false, error: '缺少 editionId 参数' });
            return;
          }
          try {
            const snapshot = await getEditionSourceSnapshot(workspaceDir, editionId);
            sendJson(res, 200, { ok: true, snapshot });
          } catch (err) {
            sendJson(res, 404, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/channels/classify-block') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const editionId = typeof body.editionId === 'string' ? body.editionId.trim() : '';
          const blockIndex = typeof body.blockIndex === 'number' ? body.blockIndex : Number(body.blockIndex);
          const target = typeof body.target === 'string' ? body.target : 'author_check';
          const allowed = ['reader', 'author_check', 'evidence', 'storyboard', 'caveat', 'remove'];
          if (!editionId || !Number.isInteger(blockIndex) || !allowed.includes(target)) {
            sendJson(res, 400, { ok: false, error: '参数无效：请提供 editionId、blockIndex 和合法 target' });
            return;
          }
          try {
            const edition = await classifyUncertainBlock({
              workspaceDir,
              editionId,
              blockIndex,
              target: target as 'reader' | 'author_check' | 'evidence' | 'storyboard' | 'caveat' | 'remove',
            });
            sendJson(res, 200, { ok: true, edition });
          } catch (err) {
            sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        // ---- BYOA G: Insights snapshots, cohort baselines, learning cards & isolated WorkDeck feedback ----
        if (req.method === 'GET' && url.pathname === '/api/v3/byoa/insights') {
          await serveV3Cached(req, res, workspaceDir, `byoa-insights:${url.search}`, 15_000, async () => {
            const rawWindow = url.searchParams.get('window') || undefined;
            const win = rawWindow && ['all', '24h', '7d', '30d', 'quarterly'].includes(rawWindow)
              ? (rawWindow as SnapshotWindow | 'all')
              : undefined;
            const cohortDays = Number(url.searchParams.get('cohortDays') || '');
            const dashboard = await buildByoaInsightsDashboard({
              workspaceDir,
              filters: {
                platform: url.searchParams.get('platform') || undefined,
                account: url.searchParams.get('account') || undefined,
                source: url.searchParams.get('source') || undefined,
                window: win,
                cohortDays: cohortDays && Number.isFinite(cohortDays) ? cohortDays : undefined,
              },
            });
            return { ok: true, dashboard };
          }, 'v3bi');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/import') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const format = typeof body.format === 'string' ? body.format : 'json';
          const defaultTimezone = typeof body.defaultTimezone === 'string' ? body.defaultTimezone : 'Asia/Shanghai';
          let items: MetricSnapshotInput[] = [];
          if (format === 'csv' && typeof body.csv === 'string') {
            items = parseCsvSnapshots(body.csv);
          } else if (Array.isArray(body.items)) {
            items = body.items as MetricSnapshotInput[];
          } else if (body.item && typeof body.item === 'object') {
            items = [body.item as MetricSnapshotInput];
          }
          const result = await importMetricSnapshots({
            workspaceDir,
            items,
            defaultTimezone,
          });
          sendJson(res, result.ok ? 200 : 400, result);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/learnings') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const conclusion = typeof body.conclusion === 'string' ? body.conclusion.trim() : '';
          const hypothesis = typeof body.hypothesis === 'string' ? body.hypothesis.trim() : '';
          if (!conclusion || !hypothesis) {
            sendJson(res, 400, { ok: false, error: '请填写经验结论与可验证假设' });
            return;
          }
          const card = await createLearningCard({
            workspaceDir,
            conclusion,
            hypothesis,
            scope: typeof body.scope === 'string' ? body.scope : '默认栏目',
            brandId: typeof body.brandId === 'string' ? body.brandId : undefined,
            projectId: typeof body.projectId === 'string' ? body.projectId : undefined,
            sourcePostKey: typeof body.sourcePostKey === 'string' ? body.sourcePostKey : undefined,
            sampleSize: typeof body.sampleSize === 'number' && Number.isFinite(body.sampleSize) ? body.sampleSize : undefined,
            baselineSaveRateDisplay: typeof body.baselineSaveRateDisplay === 'string' ? body.baselineSaveRateDisplay : undefined,
            expiresAt: typeof body.expiresAt === 'string' ? body.expiresAt : undefined,
            nextVariableTest: typeof body.nextVariableTest === 'string' ? body.nextVariableTest : '下轮固定其余条件只改单一变量',
            platform: typeof body.platform === 'string' ? body.platform : undefined,
            sourceWorkId: typeof body.sourceWorkId === 'string' ? body.sourceWorkId : undefined,
            supportingEvidence: Array.isArray(body.supportingEvidence)
              ? (body.supportingEvidence as Array<{ summary: string; postKey?: string; sourceWorkId?: string; sourceBaseRev?: string; window?: SnapshotWindow }>)
              : [],
          });
          sendJson(res, 200, { ok: true, card });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/learnings/confirm') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const cardId = typeof body.cardId === 'string' ? body.cardId.trim() : '';
          const actor = typeof body.actor === 'string' ? body.actor.trim() : 'author';
          const card = await confirmLearningCard({ workspaceDir, cardId, actor });
          if (!card) {
            sendJson(res, 404, { ok: false, error: '未找到经验卡' });
            return;
          }
          sendJson(res, 200, { ok: true, card });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/learnings/revoke') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const cardId = typeof body.cardId === 'string' ? body.cardId.trim() : '';
          const actor = typeof body.actor === 'string' ? body.actor.trim() : 'author';
          const reason = typeof body.reason === 'string' ? body.reason : undefined;
          const card = await revokeLearningCard({ workspaceDir, cardId, actor, reason });
          if (!card) {
            sendJson(res, 404, { ok: false, error: '未找到经验卡' });
            return;
          }
          sendJson(res, 200, { ok: true, card });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/learnings/counter') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const cardId = typeof body.cardId === 'string' ? body.cardId.trim() : '';
          const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
          if (!cardId || !summary) {
            sendJson(res, 400, { ok: false, error: '请填写 cardId 与反例说明' });
            return;
          }
          const card = await addLearningCounterEvidence({
            workspaceDir,
            cardId,
            summary,
            postKey: typeof body.postKey === 'string' ? body.postKey : undefined,
            sourceWorkId: typeof body.sourceWorkId === 'string' ? body.sourceWorkId : undefined,
            archive: Boolean(body.archive),
          });
          if (!card) {
            sendJson(res, 404, { ok: false, error: '未找到经验卡' });
            return;
          }
          sendJson(res, 200, { ok: true, card });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/insights/feedback') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const title = typeof body.title === 'string' ? body.title.trim() : '';
          const hypothesis = typeof body.hypothesis === 'string' ? body.hypothesis.trim() : '';
          if (!title || !hypothesis) {
            sendJson(res, 400, { ok: false, error: '请填写选题标题与假设' });
            return;
          }
          try {
            const result = await submitTopicFeedbackToWorkdeck({
              workspaceDir,
              title,
              hypothesis,
              platform: typeof body.platform === 'string' ? body.platform : undefined,
              sourceWorkId: typeof body.sourceWorkId === 'string' ? body.sourceWorkId : undefined,
              learningCardId: typeof body.learningCardId === 'string' ? body.learningCardId : undefined,
              targetWorkdeckDir: typeof body.targetWorkdeckDir === 'string' ? body.targetWorkdeckDir : undefined,
              actor: typeof body.actor === 'string' ? body.actor : 'gemini',
            });
            sendJson(res, 200, { ok: true, result });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
          }
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/byoa/skills/install') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const skillId = typeof body.skillId === 'string' ? body.skillId.trim() : '';
          if (!skillId) {
            sendJson(res, 400, { ok: false, error: '请指定要装入工作区的技能 ID（skillId）。' });
            return;
          }
          const result = await installWorkspaceSkill({
            workspaceDir,
            skillId,
            includeClaudeDir: body.includeClaudeDir === true,
            overwriteLocalChanges: body.overwriteLocalChanges === true,
          });
          sendJson(res, result.httpStatus, result);
          return;
        }
        // Creator Control Plane Phase 1: Local-only Works Preview, Preflight Gate & BYO-CUA Prompt API
        if (req.method === 'POST' && url.pathname === '/api/v3/works/seed-starter') {
          const targetRoot = path.join(workspaceDir, 'works');
          const seeded = await seedStarterWorkPack(targetRoot);
          sendJson(res, 200, { ok: true, targetRoot, ...seeded });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/works') {
          const bypass = url.searchParams.get('refresh') === '1';
          const freshRatings = url.searchParams.get('freshRatings') === '1';
          await serveV3Cached(req, res, workspaceDir, `works:${url.search}`, 15_000, async () => {
            const queryDir = url.searchParams.get('socialWorksDir') || '';
            const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(queryDir);
            const forbiddenRaw = url.searchParams.get('forbidden') || '';
            const forbiddenTerms = forbiddenRaw.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
            const [scanned, relations, assetStore, ledgerEvents, ratingsMap, authorsMap] = await Promise.all([
              scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources, forbiddenTerms, bypassCache: bypass }),
              listWorkRelations(workspaceDir),
              loadV3Assets(workspaceDir).catch(() => ({ assets: [] as StudioAsset[] })),
              readLedgerEvents(ledgerPath).catch(() => []),
              readAllWorkRatings(workspaceDir).catch(() => new Map()),
              readAllWorkAuthors(workspaceDir).catch(() => new Map<string, string>()),
            ]);
            const identified = await identifyScannedWorks(workspaceDir, scanned.works);
            const relById = new Map(relations.map((rel) => [rel.workId, rel]));
            let enrichedWorks = identified.map((w) => {
              const rel = relById.get(w.workId);
              const rawRating =
                ratingsMap.get(w.workId) ||
                (w.legacySlug && w.legacySlug !== w.workId ? ratingsMap.get(w.legacySlug) : undefined) ||
                null;
              const rating = rawRating ? refreshRatingWithPreflight(rawRating, w.preflight) : undefined;
              const preflight = rating ? applyRatingToPreflight(w.preflight, rating) : w.preflight;
              const lastRevAuthor = rel?.revisions?.length ? rel.revisions[rel.revisions.length - 1]?.author : undefined;
              const author = resolveEffectiveWorkAuthor([
                authorsMap.get(w.workId),
                w.legacySlug ? authorsMap.get(w.legacySlug) : undefined,
                w.author,
                lastRevAuthor,
              ]);
              return {
                ...w,
                ...(rel?.title ? { title: rel.title } : {}),
                ...(author ? { author } : {}),
                preflight,
                ...(rating
                  ? {
                      rating,
                      publishWeight: rating.publishWeight,
                      publishTier: rating.publishTier,
                    }
                  : {}),
                manuscriptState: rel?.manuscriptState || 'draft',
                ...(rel?.projectId ? { projectId: rel.projectId } : {}),
                ...(rel?.brandId ? { brandId: rel.brandId } : {}),
                ...(rel?.productId ? { productId: rel.productId } : {}),
              };
            });
            const authorFilter = (url.searchParams.get('author') || '').trim();
            if (authorFilter && authorFilter !== 'all') {
              enrichedWorks = enrichedWorks.filter((w) => {
                const aNorm = normalizeAuthorName((w as { author?: string }).author);
                if (authorFilter === '__none__') return !aNorm;
                return Boolean(aNorm && aNorm.toLowerCase() === authorFilter.toLowerCase());
              });
            }
            const tierFilter = (url.searchParams.get('tier') || '').trim().toLowerCase();
            if (tierFilter === 'priority' || tierFilter === 'ready' || tierFilter === 'polish') {
              enrichedWorks = enrichedWorks.filter((w) => w.publishTier === tierFilter);
            } else if (tierFilter === 'publishable') {
              enrichedWorks = enrichedWorks.filter((w) => w.publishTier === 'priority' || w.publishTier === 'ready');
            }
            const sortBy = (url.searchParams.get('sort') || '').trim().toLowerCase();
            if (sortBy === 'weight') {
              enrichedWorks = [...enrichedWorks].sort((a, b) => {
                const wa = typeof a.publishWeight === 'number' ? a.publishWeight : -1;
                const wb = typeof b.publishWeight === 'number' ? b.publishWeight : -1;
                if (wb !== wa) return wb - wa;
                return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
              });
            }
            const channelTaskCount = ledgerEvents.filter((e) => e.type === 'schedule' || e.type === 'receipt').length;
            return {
              ok: true,
              socialWorksDir: scanned.socialWorksDir,
              contentDirs: scanned.contentDirs,
              jobsDir: scanned.jobsDir,
              ledgerPath,
              count: enrichedWorks.length,
              counts: { assetCount: assetStore.assets.length, workCount: enrichedWorks.length, channelTaskCount },
              works: enrichedWorks,
              platforms: WORK_PLATFORM_META,
              tierMeta: PUBLISH_TIER_META,
              knownActors: [...DEFAULT_WORKDECK_ACTORS],
            };
          }, 'v3wk', bypass || freshRatings);
          return;
        }
        const workAuthorMatch = url.pathname.match(/^\/api\/v3\/works\/([^/]+)\/author$/);
        if (workAuthorMatch && (req.method === 'GET' || req.method === 'POST' || req.method === 'PATCH')) {
          let rawWorkId = workAuthorMatch[1] || '';
          try {
            rawWorkId = decodeURIComponent(rawWorkId);
          } catch {
            sendJson(res, 400, { ok: false, error: 'Invalid workId encoding' });
            return;
          }
          const queryDir = url.searchParams.get('socialWorksDir') || '';
          const body = req.method === 'GET' ? {} : await readJsonBody(req);
          const { brands, socialWorksDir } = await resolveV3Context(
            typeof body.socialWorksDir === 'string' ? body.socialWorksDir : queryDir || undefined
          );
          if (req.method !== 'GET') {
            if (!body || typeof body !== 'object' || Array.isArray(body) || (!('author' in body) && !('actor' in body))) {
              sendJson(res, 400, { ok: false, error: 'author or actor field is required' });
              return;
            }
            const candidateRaw = 'author' in body ? body.author : body.actor;
            if (candidateRaw !== null && typeof candidateRaw !== 'string') {
              sendJson(res, 400, { ok: false, error: 'author must be a string or null' });
              return;
            }
          }
          const [scanned, studioCtx] = await Promise.all([
            scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources }),
            readStudioViewContext(workspaceDir),
          ]);
          const identifiedWorks = await identifyScannedWorks(workspaceDir, scanned.works);
          const resolvedTarget = resolveWorkTarget(rawWorkId, identifiedWorks, studioCtx);
          const work = resolvedTarget ? resolvedTarget.work : await findWorkByIdOrSlug(identifiedWorks, rawWorkId);
          if (!work) {
            sendJson(res, 404, { ok: false, error: 'Work not found' });
            return;
          }
          if (req.method === 'GET') {
            const overrideAuthor = await readWorkAuthorWithFallback(workspaceDir, work.workId, work.legacySlug);
            const author = resolveEffectiveWorkAuthor([overrideAuthor, work.author]);
            sendJson(res, 200, {
              ok: true,
              workId: work.workId,
              ...(resolvedTarget?.rank ? { rank: resolvedTarget.rank } : {}),
              author: author || null,
              knownActors: [...DEFAULT_WORKDECK_ACTORS],
            });
            return;
          }
          const nextRaw = 'author' in body ? body.author : body.actor;
          const saved = await writeWorkAuthor(workspaceDir, work.workId, nextRaw);
          await removeLegacyWorkAuthor(workspaceDir, work.workId, work.legacySlug);
          invalidateWorksScanCache();
          invalidateV3ReadCache(workspaceDir);
          broadcastSse({
            type: 'workspace-changed',
            message: saved.author ? `已设置作品作者：${saved.author}` : `已清除作品作者：${work.workId}`,
            ts: Date.now(),
          });
          sendJson(res, 200, {
            ok: true,
            workId: work.workId,
            ...(resolvedTarget?.rank ? { rank: resolvedTarget.rank } : {}),
            author: saved.author || null,
            updatedAt: saved.updatedAt,
          });
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/works/media') {
          const workId = url.searchParams.get('workId') || '';
          const fileName = url.searchParams.get('file') || '';
          if (!workId || !fileName) {
            sendJson(res, 400, { ok: false, error: 'workId and file are required' });
            return;
          }
          const queryDir = url.searchParams.get('socialWorksDir') || '';
          const { brands, socialWorksDir } = await resolveV3Context(queryDir);
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources });
          const work = await findWorkByIdOrSlug(scanned.works, workId);
          if (!work) {
            sendJson(res, 404, { ok: false, error: 'Work not found' });
            return;
          }
          const safeFile = await resolveContainedExistingFile(work.dirPath, path.basename(fileName));
          const stat = await fs.stat(safeFile);
          const etag = `"${stat.size}-${Math.trunc(stat.mtimeMs)}"`;
          if (req.headers['if-none-match'] === etag) {
            res.writeHead(304, { ETag: etag, 'Cache-Control': 'private, max-age=60' });
            res.end();
            return;
          }
          res.writeHead(200, {
            'Content-Type': mimeTypeForFile(safeFile),
            'Content-Length': String(stat.size),
            ETag: etag,
            'Cache-Control': 'private, max-age=60',
          });
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          const workMediaStream = fsSync.createReadStream(safeFile);
          workMediaStream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
          res.on('close', () => { if (!workMediaStream.destroyed) workMediaStream.destroy(); });
          workMediaStream.pipe(res);
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/works/preflight') {
          const body = await readJsonBody(req);
          const workId = String(body.workId || '').trim();
          const { brands, socialWorksDir } = await resolveV3Context(typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined);
          const forbiddenTerms = Array.isArray(body.forbiddenTerms)
            ? body.forbiddenTerms.map((t) => String(t).trim()).filter(Boolean)
            : typeof body.forbiddenTerms === 'string'
              ? body.forbiddenTerms.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean)
              : [];
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources, forbiddenTerms });
          const work = await findWorkByIdOrSlug(scanned.works, workId);
          if (!work) {
            sendJson(res, 404, { ok: false, error: 'Work not found' });
            return;
          }
          const platform = typeof body.platform === 'string' && body.platform in WORK_PLATFORM_META
            ? (body.platform as WorkPlatformKey)
            : undefined;
          if (platform && work.channels[platform]) {
            const ch = work.channels[platform]!;
            if (typeof body.title === 'string') ch.title = body.title;
            if (typeof body.body === 'string') ch.body = body.body;
            if (typeof body.summary === 'string') ch.summary = body.summary;
            if (Array.isArray(body.tags)) ch.tags = body.tags.map(String);
          }
          const basePreflight = await runWorkPreflight(work, { forbiddenTerms });
          const existingRating = await readWorkRating(workspaceDir, work.workId);
          const rating = existingRating ? refreshRatingWithPreflight(existingRating, basePreflight) : null;
          const preflight = applyRatingToPreflight(basePreflight, rating);
          sendJson(res, 200, {
            ok: true,
            workId: work.workId,
            preflight,
            ...(rating
              ? { rating, publishWeight: rating.publishWeight, publishTier: rating.publishTier }
              : {}),
          });
          return;
        }
        if (url.pathname === '/api/v3/studio-context' && (req.method === 'GET' || req.method === 'POST')) {
          if (req.method === 'GET') {
            const context = await readStudioViewContext(workspaceDir);
            sendJson(res, 200, { ok: true, context });
            return;
          }
          const body = await readJsonBody(req);
          const context = await writeStudioViewContext(workspaceDir, {
            activeView: typeof body.activeView === 'string' ? body.activeView : 'works',
            focusedWorkId: typeof body.focusedWorkId === 'string' ? body.focusedWorkId : null,
            ...(typeof body.workSort === 'string' ? { workSort: body.workSort } : {}),
            ...(typeof body.workTierFilter === 'string' ? { workTierFilter: body.workTierFilter } : {}),
            ...(typeof body.workSearch === 'string' ? { workSearch: body.workSearch } : {}),
            visibleWorks: Array.isArray(body.visibleWorks) ? body.visibleWorks : [],
          });
          sendJson(res, 200, { ok: true, context });
          return;
        }
        const workRatingMatch = url.pathname.match(/^\/api\/v3\/works\/([^/]+)\/rating$/);
        if (workRatingMatch && (req.method === 'GET' || req.method === 'POST')) {
          let rawWorkId = workRatingMatch[1] || '';
          try {
            rawWorkId = decodeURIComponent(rawWorkId);
          } catch {
            sendJson(res, 400, { ok: false, error: 'Invalid workId encoding' });
            return;
          }
          const queryDir = url.searchParams.get('socialWorksDir') || '';
          const body = req.method === 'POST' ? await readJsonBody(req) : {};
          const { brands, socialWorksDir } = await resolveV3Context(
            typeof body.socialWorksDir === 'string' ? body.socialWorksDir : queryDir || undefined
          );
          const [scanned, studioCtx] = await Promise.all([
            scanCreatorWorks({
              workspaceDir,
              socialWorksDir,
              contentSources: brands.contentSources,
            }),
            readStudioViewContext(workspaceDir),
          ]);
          // Resolve against identified works so a legacy directory slug maps to
          // the canonical UUID instead of matching the raw scanned slug and
          // reading or writing a second rating.json.
          const identifiedForRating = await identifyScannedWorks(workspaceDir, scanned.works);
          const resolvedTarget = resolveWorkTarget(rawWorkId, identifiedForRating, studioCtx);
          const work = resolvedTarget
            ? resolvedTarget.work
            : identifiedForRating.find((w) => w.workId === rawWorkId || w.legacySlug === rawWorkId);
          if (!work) {
            sendJson(res, 404, { ok: false, error: 'Work not found' });
            return;
          }
          await migrateLegacyWorkRating(workspaceDir, work.workId, work.legacySlug);
          if (req.method === 'GET') {
            const existingRating = await readWorkRating(workspaceDir, work.workId);
            const rating = existingRating ? refreshRatingWithPreflight(existingRating, work.preflight) : null;
            const preflight = applyRatingToPreflight(work.preflight, rating);
            sendJson(res, 200, {
              ok: true,
              workId: work.workId,
              ...(resolvedTarget?.rank ? { rank: resolvedTarget.rank } : {}),
              rating,
              publishWeight: rating ? rating.publishWeight : null,
              publishTier: rating ? rating.publishTier : null,
              preflight,
              tierMeta: PUBLISH_TIER_META,
            });
            return;
          }
          if (body.undo === true) {
            try {
              const undone = await undoWorkRating(workspaceDir, work.workId, work.preflight);
              invalidateWorksScanCache();
              const preflight = applyRatingToPreflight(work.preflight, undone.rating);
              sendJson(res, 200, {
                ok: true,
                undone: true,
                workId: work.workId,
                ...(resolvedTarget?.rank ? { rank: resolvedTarget.rank } : {}),
                before: undone.before,
                rating: undone.rating,
                publishWeight: undone.rating ? undone.rating.publishWeight : null,
                publishTier: undone.rating ? undone.rating.publishTier : null,
                preflight,
                tierMeta: PUBLISH_TIER_META,
              });
            } catch (e) {
              sendJson(res, 400, { ok: false, error: e instanceof Error ? e.message : String(e) });
            }
            return;
          }
          const hasStars = typeof body.stars === 'number' && Number.isFinite(body.stars);
          const hasUserScore = typeof body.userScore === 'number' && Number.isFinite(body.userScore);
          const hasScore = typeof body.score === 'number' && Number.isFinite(body.score);
          const hasDelta = typeof body.delta === 'number' && Number.isFinite(body.delta);
          const rawTier = typeof body.tier === 'string' ? body.tier.trim().toLowerCase() : '';
          const hasTier = rawTier === 'priority' || rawTier === 'ready' || rawTier === 'polish';
          const hasAppendNote = typeof body.appendNote === 'string' && body.appendNote.trim().length > 0;
          const rawDims =
            body.dimensions && typeof body.dimensions === 'object'
              ? (body.dimensions as Record<string, unknown>)
              : undefined;
          const hasDims = Boolean(
            rawDims &&
              ['substance', 'visual', 'hook'].some(
                (k) => typeof rawDims[k] === 'number' && Number.isFinite(rawDims[k] as number)
              )
          );
          const hasReadyToPublish = typeof body.readyToPublish === 'boolean';
          const hasRedoRequested = typeof body.redoRequested === 'boolean';
          const hasRedoNote = typeof body.redoNote === 'string';
          if (
            !hasStars &&
            !hasUserScore &&
            !hasScore &&
            !hasDims &&
            !hasDelta &&
            !hasTier &&
            !hasAppendNote &&
            !hasReadyToPublish &&
            !hasRedoRequested &&
            !hasRedoNote
          ) {
            sendJson(res, 400, {
              ok: false,
              error:
                'At least one of stars (1-5), userScore/score (0-100), dimensions, delta, tier, appendNote, readyToPublish, or redoRequested is required',
            });
            return;
          }
          const adjInput: WorkRatingAdjustmentInput = {
            ...(hasStars ? { stars: Number(body.stars) } : {}),
            ...(hasUserScore ? { userScore: Number(body.userScore) } : {}),
            ...(hasScore ? { score: Number(body.score) } : {}),
            ...(hasDelta ? { delta: Number(body.delta) } : {}),
            ...(hasTier ? { tier: rawTier as PublishTier } : {}),
            ...(hasAppendNote ? { appendNote: String(body.appendNote) } : {}),
            ...(hasDims && rawDims
              ? {
                  dimensions: {
                    ...(typeof rawDims.substance === 'number' ? { substance: rawDims.substance } : {}),
                    ...(typeof rawDims.visual === 'number' ? { visual: rawDims.visual } : {}),
                    ...(typeof rawDims.hook === 'number' ? { hook: rawDims.hook } : {}),
                  },
                }
              : {}),
            ...(typeof body.note === 'string' ? { note: body.note } : {}),
            ...(typeof body.readyToPublish === 'boolean' ? { readyToPublish: body.readyToPublish } : {}),
            ...(typeof body.linkedWorkId === 'string' ? { linkedWorkId: body.linkedWorkId } : {}),
            ...(typeof body.redoRequested === 'boolean' ? { redoRequested: body.redoRequested } : {}),
            ...(typeof body.redoNote === 'string' ? { redoNote: body.redoNote } : {}),
          };
          const { before, rating } = await adjustWorkRating(workspaceDir, work.workId, adjInput, work.preflight);
          invalidateWorksScanCache();
          invalidateV3ReadCache(workspaceDir);
          const preflight = applyRatingToPreflight(work.preflight, rating);
          sendJson(res, 200, {
            ok: true,
            workId: work.workId,
            ...(resolvedTarget?.rank ? { rank: resolvedTarget.rank } : {}),
            before,
            rating,
            publishWeight: rating.publishWeight,
            publishTier: rating.publishTier,
            preflight,
            tierMeta: PUBLISH_TIER_META,
          });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/works/cua-prompt') {
          const body = await readJsonBody(req);
          const workId = String(body.workId || '').trim();
          const rawPlatform = String(body.platform || '').trim();
          const inspectUrl = typeof body.inspectUrl === 'string' ? body.inspectUrl.trim() : '';
          const windowLabel =
            body.window === 'T+7d' || body.window === 'T+30d' ? body.window : 'T+24h';
          if (!workId || !rawPlatform) {
            sendJson(res, 400, { ok: false, error: 'Valid workId and platform are required' });
            return;
          }
          const isKnownPlatform = rawPlatform in WORK_PLATFORM_META;
          if (!isKnownPlatform && !inspectUrl) {
            sendJson(res, 400, { ok: false, error: 'Valid workId and platform are required' });
            return;
          }
          const { brands, socialWorksDir } = await resolveV3Context(typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined);
          const forbiddenTerms = Array.isArray(body.forbiddenTerms)
            ? body.forbiddenTerms.map((t) => String(t).trim()).filter(Boolean)
            : [];
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources, forbiddenTerms });
          const work = await findWorkByIdOrSlug(scanned.works, workId);
          if (!work && !inspectUrl) {
            sendJson(res, 404, { ok: false, error: 'Work not found' });
            return;
          }
          const fallbackWork = work || { workId, title: String(body.workTitle || workId) };
          const mode = body.mode === 'direct' ? 'direct' : 'draft-first';
          let prompt: string;
          if (inspectUrl) {
            if (isKnownPlatform) {
              prompt = buildByoCuaInspectPrompt(fallbackWork, rawPlatform as WorkPlatformKey, inspectUrl, windowLabel);
            } else {
              const pLabel = String(body.platformLabel || rawPlatform);
              prompt = [
                `请打开我本机 Chrome 中的已发布链接进行数据巡检（${windowLabel}）：`,
                `- 作品：${fallbackWork.title} (${fallbackWork.workId})`,
                `- 平台：${pLabel} (${rawPlatform})`,
                `- 链接：${inspectUrl}`,
                '',
                '请读取当前的阅读/播放量、点赞、收藏、评论数，并摘录最多 3 条高价值读者评论原话，完成后运行或返回以下命令回填台账：',
                `aimake metrics record ${fallbackWork.workId} --platform ${rawPlatform} --window ${windowLabel} --views <数> --likes <数> --saves <数> --comments <数>`,
              ].join('\n');
            }
          } else {
            const preflightCheck =
              forbiddenTerms.length > 0
                ? await runWorkPreflight(work!, { forbiddenTerms })
                : work!.preflight;
            const blockingErrors = (preflightCheck.issues || []).filter((c) => c.severity === 'error');
            if (blockingErrors.length > 0 || preflightCheck.errorCount > 0 || !preflightCheck.ok) {
              sendJson(res, 422, {
                ok: false,
                blocked: true,
                code: 'PREFLIGHT_HARD_BLOCK',
                error: '该作品存在预检硬阻断错误，无法生成或导出可执行发布指令，请先修正错误项。',
                errors: blockingErrors,
                preflight: preflightCheck,
              });
              return;
            }
            prompt = buildByoCuaPublishPrompt(work!, rawPlatform as WorkPlatformKey, { mode });
          }
          sendJson(res, 200, {
            ok: true,
            workId: fallbackWork.workId,
            platform: rawPlatform,
            mode: inspectUrl ? 'inspect' : mode,
            prompt,
            preflight: work?.preflight,
          });
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/v3/calendar') {
          await serveV3Cached(req, res, workspaceDir, `calendar:${url.search}`, 15_000, async () => {
            const customDir = url.searchParams.get('dir')?.trim();
            const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
            const [scanned, events] = await Promise.all([
              scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources }),
              readLedgerEvents(ledgerPath),
            ]);
            const plan = buildCalendarPlan(ledgerPath, events, await identifyScannedWorks(workspaceDir, scanned.works));
            return {
              ok: true,
              postizConfigured: Boolean(process.env.POSTIZ_API_KEY && process.env.POSTIZ_API_KEY.trim()),
              ...plan,
            };
          }, 'v3cal');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/calendar/schedule') {
          const body = await readJsonBody(req);
          const workId = String(body.workId || '').trim();
          const platform = normalizeExtendedPlatform(String(body.platform || ''));
          const scheduledAt = String(body.scheduledAt || '').trim();
          if (!workId || !platform || !scheduledAt) {
            sendJson(res, 400, { ok: false, error: 'workId, platform, and scheduledAt are required' });
            return;
          }
          const { ledgerPath } = await resolveV3Context(typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined);
          const event = await appendLedgerEvent(ledgerPath, {
            type: 'schedule',
            workId,
            workTitle: typeof body.workTitle === 'string' ? body.workTitle.trim() || undefined : undefined,
            platform,
            status: 'scheduled',
            wave: typeof body.wave === 'string' ? body.wave.trim() || undefined : undefined,
            scheduledAt,
            notes: typeof body.notes === 'string' ? body.notes.trim() || undefined : undefined,
          });
          sendJson(res, 200, { ok: true, ledgerPath, event });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/timeline') {
          await serveV3Cached(req, res, workspaceDir, `timeline:${url.search}`, 15_000, async () => {
            const customDir = url.searchParams.get('dir')?.trim();
            const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
            const [scanned, events] = await Promise.all([
              scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources }),
              readLedgerEvents(ledgerPath),
            ]);
            const timeline = buildPublishedTimeline(events, await identifyScannedWorks(workspaceDir, scanned.works));
            return { ok: true, ledgerPath, ...timeline };
          }, 'v3tl');
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/drafts/pending') {
          const customDir = url.searchParams.get('dir')?.trim();
          const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
          const [scanned, events] = await Promise.all([
            scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources }),
            readLedgerEvents(ledgerPath),
          ]);
          const drafts = listPendingDrafts(events, await identifyScannedWorks(workspaceDir, scanned.works));
          sendJson(res, 200, { ok: true, ledgerPath, count: drafts.length, drafts });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/receipts') {
          const body = await readJsonBody(req);
          const workId = String(body.workId || '').trim();
          const platform = normalizeExtendedPlatform(String(body.platform || ''));
          if (!workId || !platform) {
            sendJson(res, 400, { ok: false, error: 'workId and valid platform are required' });
            return;
          }
          const { ledgerPath } = await resolveV3Context(typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined);
          const validStatuses: ReceiptStatus[] = ['draft', 'scheduled', 'published', 'archived', 'failed'];
          const status = validStatuses.includes(body.status as ReceiptStatus)
            ? (body.status as ReceiptStatus)
            : 'published';
          const link = String(body.postUrl || '').trim();
          const requirePublicUrl = body.requirePublicUrl === true;
          if (link || requirePublicUrl || (status === 'published' && !String(body.postId || '').trim())) {
            const target = URL.canParse(link) ? new URL(link) : null;
            if (!target || !['https:', 'http:'].includes(target.protocol) || target.username || target.password) {
              sendJson(res, 400, { ok: false, error: '请提供不含账号凭据的 HTTP(S) 原文链接。' });
              return;
            }
            if (requirePublicUrl && isAdminOrPendingPostUrl(link)) {
              sendJson(res, 400, { ok: false, error: '请粘贴公开可访问的原文链接，不要填写创作者后台、编辑页或本地沙箱链接。' });
              return;
            }
          }
          const draftId = typeof body.draftId === 'string' ? body.draftId.trim() || undefined : undefined;
          const draftEditUrl = typeof body.draftEditUrl === 'string' ? body.draftEditUrl.trim() || undefined : undefined;
          const draftPreviewUrl = typeof body.draftPreviewUrl === 'string' ? body.draftPreviewUrl.trim() || undefined : undefined;
          for (const extraUrl of [draftEditUrl, draftPreviewUrl]) {
            if (!extraUrl) continue;
            const parsedExtra = URL.canParse(extraUrl) ? new URL(extraUrl) : null;
            if (!parsedExtra || !['https:', 'http:'].includes(parsedExtra.protocol) || parsedExtra.username || parsedExtra.password) {
              sendJson(res, 400, { ok: false, error: '草稿编辑/预览链接必须是无凭据的 HTTP(S) URL。' });
              return;
            }
          }
          const firstReplyCopy = typeof body.firstReplyCopy === 'string' ? body.firstReplyCopy.trim() || undefined : undefined;
          const explicitAssetId = typeof body.assetId === 'string' ? body.assetId.trim() || undefined : undefined;
          const event = await appendLedgerEvent(ledgerPath, {
            type: 'receipt',
            workId,
            workTitle: typeof body.workTitle === 'string' ? body.workTitle.trim() || undefined : undefined,
            assetId: explicitAssetId,
            platform,
            status,
            postUrl: link || undefined,
            postId: typeof body.postId === 'string' ? body.postId.trim() || undefined : undefined,
            draftId,
            draftEditUrl,
            draftPreviewUrl,
            firstReplyCopy,
            preflightPassed: typeof body.preflightPassed === 'boolean' ? body.preflightPassed : undefined,
            account: typeof body.account === 'string' ? body.account.trim() || undefined : undefined,
            wave: typeof body.wave === 'string' ? body.wave.trim() || undefined : undefined,
            publishedAt:
              typeof body.publishedAt === 'string' && body.publishedAt.trim()
                ? body.publishedAt.trim()
                : status === 'published'
                  ? new Date().toISOString()
                  : undefined,
            screenshotPath:
              typeof body.screenshotPath === 'string' && body.screenshotPath.trim()
                ? path.resolve(body.screenshotPath.trim())
                : undefined,
            notes: typeof body.notes === 'string' ? body.notes.trim() || undefined : undefined,
          });
          let syncedAssetId: string | undefined;
          try {
            let targetAssetId = explicitAssetId;
            if (!targetAssetId) {
              const store = await loadV3Assets(workspaceDir);
              const matched = store.assets.find((a) => a.linkedWorkId === workId || a.id === workId);
              if (matched) targetAssetId = matched.id;
            }
            if (targetAssetId) {
              const v3Status: 'drafted' | 'published' | 'failed' | 'archived' =
                status === 'published' || status === 'failed' || status === 'archived'
                  ? status
                  : 'drafted';
              const updated = await recordV3Receipt(workspaceDir, targetAssetId, {
                channel: platform,
                status: v3Status,
                url: link || draftEditUrl || draftPreviewUrl,
                draftId,
                draftEditUrl,
                draftPreviewUrl,
                firstReplyCopy,
                publishedAt: event.publishedAt,
                notes: event.notes,
              });
              if (updated) syncedAssetId = updated.id;
            }
          } catch {
            // non-fatal dual-write
          }
          sendJson(res, 200, { ok: true, ledgerPath, event, syncedAssetId });
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/receipts/screenshot') {
          const rawFile = url.searchParams.get('path')?.trim() || '';
          if (!rawFile) {
            sendJson(res, 400, { ok: false, error: 'path is required' });
            return;
          }
          const { contentDirs } = await resolveV3Context();
          const allowedRoots = Array.from(
            new Set([
              ...contentDirs.map((d) => path.resolve(d)),
              path.resolve(workspaceDir),
            ])
          );
          const resolved = path.resolve(rawFile);
          const isAllowed = allowedRoots.some(
            (r) => resolved === r || resolved.startsWith(r + path.sep)
          );
          if (!isAllowed) {
            sendJson(res, 403, { ok: false, error: 'Screenshot path outside allowed creator workspace' });
            return;
          }
          const safe = await resolveContainedExistingFile(path.dirname(resolved), path.basename(resolved));
          if (!safe) {
            sendJson(res, 404, { ok: false, error: 'Screenshot not found' });
            return;
          }
          const stat = await fs.stat(safe);
          const etag = `"${stat.size}-${Math.trunc(stat.mtimeMs)}"`;
          if (req.headers['if-none-match'] === etag) {
            res.writeHead(304, { ETag: etag, 'Cache-Control': 'private, max-age=60' });
            res.end();
            return;
          }
          res.writeHead(200, {
            'Content-Type': mimeTypeForFile(safe),
            'Content-Length': String(stat.size),
            ETag: etag,
            'Cache-Control': 'private, max-age=60',
          });
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          const shotStream = fsSync.createReadStream(safe);
          shotStream.on('error', () => { if (!res.headersSent) res.writeHead(500); res.end(); });
          res.on('close', () => { if (!shotStream.destroyed) shotStream.destroy(); });
          shotStream.pipe(res);
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/v3/insights') {
          await serveV3Cached(req, res, workspaceDir, `insights:${url.search}`, 15_000, async () => {
            const customDir = url.searchParams.get('dir')?.trim();
            const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
            const [scanned, events] = await Promise.all([
              scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources }),
              readLedgerEvents(ledgerPath),
            ]);
            const report = buildCreatorInsightsReport(events, await identifyScannedWorks(workspaceDir, scanned.works));
            const snapshots = events.filter(e => e.type === 'metrics' && e.window && e.metrics)
              .map(({workId, workTitle, platform, window, account, postId, postUrl, ts, metrics}) =>
                ({workId, workTitle, platform, window, account, postId, postUrl, ts, metrics}));
            return { ok: true, ledgerPath, report, snapshots };
          }, 'v3ins');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/metrics') {
          const body = await readJsonBody(req);
          const workId = String(body.workId || '').trim();
          const platform = normalizeExtendedPlatform(String(body.platform || ''));
          if (!workId || !platform) {
            sendJson(res, 400, { ok: false, error: 'workId and valid platform are required' });
            return;
          }
          const { ledgerPath } = await resolveV3Context(typeof body.socialWorksDir === 'string' ? body.socialWorksDir : undefined);
          const win = body.window === 'T+7d' || body.window === 'T+30d' ? body.window : 'T+24h';
          const metricKeys = ['views', 'likes', 'saves', 'comments', 'shares', 'clicks'] as const;
          const parsedMetrics: Record<string, number> = {};
          for (const key of metricKeys) {
            const raw = body[key];
            if (raw === undefined || raw === null || raw === '') continue;
            if (typeof raw === 'boolean') {
              sendJson(res, 400, { ok: false, error: `指标 ${key} 必须为非负数字` });
              return;
            }
            const n = Number(raw);
            if (!Number.isFinite(n) || n < 0) {
              sendJson(res, 400, { ok: false, error: `指标 ${key} 必须为非负数字，不能为负数` });
              return;
            }
            parsedMetrics[key] = n;
          }
          if (Object.keys(parsedMetrics).length === 0) {
            sendJson(res, 400, { ok: false, error: '请至少填写一项非负指标数值（阅读/赞/藏/评/转发/点击）' });
            return;
          }
          const rawComment = typeof body.comment === 'string' ? body.comment.trim() : '';
          const event = await appendLedgerEvent(ledgerPath, {
            type: 'metrics',
            workId,
            platform,
            window: win,
            metrics: parsedMetrics,
            topComments: rawComment ? [rawComment] : undefined,
            notes: typeof body.notes === 'string' ? body.notes.trim() || undefined : undefined,
          });
          const mappedWindow: SnapshotWindow = win === 'T+7d' ? '7d' : win === 'T+30d' ? '30d' : '24h';
          await importMetricSnapshots({
            workspaceDir,
            items: [
              {
                platform,
                account: typeof body.account === 'string' && body.account.trim() ? body.account.trim() : 'manual-entry',
                externalPostId: typeof body.postId === 'string' && body.postId.trim() ? body.postId.trim() : workId,
                title: typeof body.workTitle === 'string' && body.workTitle.trim() ? body.workTitle.trim() : workId,
                sourceWorkId: workId,
                capturedAt: new Date().toISOString(),
                timezone: 'Asia/Shanghai',
                window: mappedWindow,
                source: 'manual',
                views: parsedMetrics.views ?? null,
                likes: parsedMetrics.likes ?? null,
                saves: parsedMetrics.saves ?? null,
                comments: parsedMetrics.comments ?? null,
                clicks: parsedMetrics.clicks ?? null,
                evidenceSummary: typeof body.notes === 'string' ? body.notes.trim() || undefined : undefined,
              },
            ],
          }).catch(() => {});
          sendJson(res, 200, { ok: true, ledgerPath, event });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/insights/feedback') {
          const body = await readJsonBody(req);
          const text = String(body.body || '').trim();
          if (!text) {
            sendJson(res, 400, { ok: false, error: 'body is required' });
            return;
          }
          const { primaryWorksDir } = await resolveV3Context();
          const result = await pushIdeaToWorkDeck({
            body: text,
            actor: 'aimake',
            fallbackFile: path.join(path.resolve(primaryWorksDir), 'insights-ideas.md'),
          });
          sendJson(res, 200, result);
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/git/status') {
          await serveV3Cached(req, res, workspaceDir, 'git-status', 5_000, async () => {
            const { primaryWorksDir } = await resolveV3Context();
            let status = await getCreatorGitStatus(primaryWorksDir);
            if (!status.isGitRepo) {
              status = await getCreatorGitStatus(workspaceDir);
            }
            return { ok: true, ...status };
          }, 'v3git');
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/git/snapshot') {
          const body = await readJsonBody(req);
          const { primaryWorksDir } = await resolveV3Context();
          const probe = await getCreatorGitStatus(primaryWorksDir);
          const target = probe.isGitRepo ? primaryWorksDir : workspaceDir;
          const result = await createCreatorGitSnapshot(
            target,
            typeof body.message === 'string' ? body.message : undefined
          );
          const nextStatus = await getCreatorGitStatus(target);
          sendJson(res, result.ok ? 200 : 400, { ...result, status: nextStatus });
          return;
        }
      }


      if (req.method === 'GET' && url.pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/v3' || url.pathname === '/v3/')) {
        const payload = getV3StudioPayload();
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('ETag', payload.etag);
        if (req.headers['if-none-match'] === payload.etag) {
          res.writeHead(304);
          res.end();
          return;
        }
        const acceptEnc = String(req.headers['accept-encoding'] || '');
        if (/\bgzip\b/i.test(acceptEnc)) {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Encoding': 'gzip',
            'Vary': 'Accept-Encoding',
            'Content-Length': String(payload.gzip.length),
          });
          res.end(payload.gzip);
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(payload.raw);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/deck/delete') {
        const body = await readJsonBody(req);
        const result = await archiveWorkspaceDeck(workspaceDir, String(body.rel || ''), absDeckPath);
        if (path.resolve(result.nextActiveDeckPath) !== path.resolve(absDeckPath)) {
          absDeckPath = result.nextActiveDeckPath;
          setupWatchers();
          await writeRuntimeDiscoveryFile();
        }
        broadcastSse({ type: 'workspace-changed', message: `已移至废纸篓：${path.basename(result.deletedRel)}`, ts: Date.now() });
        sendJson(res, 200, {
          ok: true,
          deletedRel: result.deletedRel,
          trashRel: result.trashRel,
          activeDeckRel: result.activeDeckRel,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/export/repair') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const rawTarget = String(body.target || 'all');
        const target: 'browser' | 'ffmpeg' | 'all' =
          rawTarget === 'browser' || rawTarget === 'ffmpeg' ? rawTarget : 'all';
        const repair = await repairExportDependencies(target);
        const [browser, ffmpeg] = await Promise.all([
          checkExportBrowser(),
          resolveWorkingFfmpegBinary().catch(() => null),
        ]);
        sendJson(res, 200, {
          ok: repair.ok,
          canAutoRepair: true,
          repair,
          browser,
          ffmpeg: {
            ready: Boolean(ffmpeg),
            binaryPath: ffmpeg,
            installHint: 'brew install ffmpeg',
          },
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/wiki/quick-clip') {
        const body = await readJsonBody(req);
        const content = String(body.content ?? body.text ?? '').trim();
        if (!content) {
          throw new HttpError(400, 'content is required');
        }
        const firstLine = content
          .split('\n')
          .map((l) => l.replace(/^#+\s*/, '').trim())
          .find(Boolean);
        const title =
          String(body.title ?? '').trim() || (firstLine ? firstLine.slice(0, 60) : 'Quick Clip');
        const source = body.source ? String(body.source).trim() : '';
        const tags = Array.isArray(body.tags)
          ? body.tags.map((t) => String(t).trim()).filter(Boolean)
          : ['quick-clip'];

        await initWikiVault(vaultDir);
        const datePrefix = new Date().toISOString().slice(0, 10);
        const fileName = `${datePrefix}-${slugify(title)}.md`;
        const clipPath = await resolveContainedWriteTarget(path.join(vaultDir, 'raw'), fileName);
        const noteBody = source ? `> Source: ${source}\n\n${content}\n` : `${content}\n`;
        await fs.writeFile(clipPath, noteBody, 'utf8');

        const ingested = await ingestSource(vaultDir, clipPath, { title, tags });
        const indexPath = await rebuildWikiIndex(vaultDir);
        sendJson(res, 200, {
          ok: true,
          ...ingested,
          indexPath,
        });
        return;
      }


      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      if (err instanceof HttpError) {
        sendJson(res, err.statusCode, { error: err.message });
        return;
      }
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(options.port ?? 0, '127.0.0.1', () => {
      const addr = server.address();
      actualPort = typeof addr === 'object' && addr ? addr.port : options.port ?? 4310;
      resolve();
    });
  });

  setupWatchers();
  await writeRuntimeDiscoveryFile();

  return {
    url: `http://127.0.0.1:${actualPort}`,
    port: actualPort,
    close: async () => {
      closeWatchers();
      for (const client of sseClients) {
        try {
          client.end();
        } catch {
          // ignore
        }
      }
      sseClients.clear();
      await removeRuntimeDiscoveryFile(workspaceDir);
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
        if (typeof server.closeAllConnections === 'function') {
          server.closeAllConnections();
        }
      });
    },
  };
}
