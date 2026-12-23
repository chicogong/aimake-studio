import {
  computeV3Analytics,
  getV3AssetById,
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
  buildCalendarPlan,
  buildPublishedTimeline,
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
import { buildBrandInjectionCss, V3_FLAGSHIP_TEMPLATES } from './v3-flagship.js';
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
import { deckOutputName, defaultStudioDeckTitle, mediaDownloadName } from '../workspace/deck-output-name.js';
import { WORKSPACE_STARTERS, type WorkspaceStarter } from '../workspace/types.js';
import { defaultWorkspaceVault } from '../wiki/workspace-vault.js';
import { readHandoffPage } from '../workspace/draft-handoff.js';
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
import { knowledgeNoteTemplates } from '../wiki/note-templates.js';
import { listCreativeMemories, readCreativeMemory } from '../wiki/creative-memory.js';
import {
  getMarketResource, insertMarketResource, installMarketResource, listMarketResources,
  MarketResourceError, previewMarketResource, removeMarketResource,
} from '../marketplace/resources.js';
import { isWorkspaceImagePath, listWorkspaceImages, localRasterType, maxWorkspaceImageBytes, placeSlideImage } from './workspace-images.js';
import { portableManuscript, relativePhotoPath } from '../renderer/portable-manuscript.js';
import { embeddedCoverPattern, maxEmbeddedCoverLength } from '../renderer/embedded-cover.js';
import { isEditableKnowledgePage, isReadableSource, noteFrontmatter, renderSourcePreview } from './source-preview.js';
import { CURATED_TECH_SAMPLES, recentNews, type CuratedTechSample } from '../samples/catalog.js';
import type {
  AspectRatio,
  DeckDocument,
  ExportFormat,
  RadarItem,
  SupportedLocale,
  TemplateCategory,
} from '../schema/types.js';
import {
  applyEditablePatch,
  parseDeckMarkdown,
  serializeDeckMarkdown,
} from '../renderer/deck-parser.js';
import { compileDeckToHtml, listTemplates } from '../renderer/html-compiler.js';
import { readDeckSlideImages } from '../renderer/cover-image.js';
import { renderWeChatInlineHtml } from '../renderer/wechat-inliner.js';
import { checkExportBrowser, exportDeckBundle, exportDeckToPngs, repairExportDependencies, resolveWorkingFfmpegBinary } from '../renderer/exporter-media.js';
import {
  compoundOutputToWiki,
  estimateTokens,
  withWikiWriteLock,
  ingestSource,
  initWikiVault,
  lintWiki,
  rebuildWikiIndex,
  slugify,
} from '../wiki/wiki-engine.js';
import {
  compileVaultGraph,
  exportVaultVisuals,
  getVaultGovernanceStatus,
  verifyDeckCitationsAgainstVault,
} from '../wiki/lwc-bridge.js';
import { auditAiSlop, humanizeText } from '../wiki/humanizer.js';
import {
  installMarketplaceItem,
  listInstalledTemplates,
  listMarketplaceCatalog,
  remixDeckWithStyle,
  searchMarketplace,
} from '../marketplace/index.js';
import {
  offlineFixtureSpeechProvider,
  synthesizeDeckSpeech,
} from '../speech/index.js';
import {
  generateDeckFromRadarItem,
  runRecentNews,
} from '../radar/radar-engine.js';
import {
  loadSchedulerState,
  addFeedSubscription,
  startFeedPolling,
  pollSubscription,
  runCatchUpPoll,
} from '../radar/feed-scheduler.js';
import {
  detectOpenCodeStatus,
  runOpenCodeTask,
} from '../desktop/opencode-bridge.js';
import {
  buildCapCutDraft,
  detectLocalDraftDirectories,
} from '../renderer/capcut-draft-builder.js';
import {
  AGENT_HOST_PRIORITY,
  WorkspaceStarterConflict,
  ALL_TASK_RECIPES,
  BEGINNER_TASK_RECIPES,
  COPILOT_TASK_RECIPES,
  buildAgentLaunchInfo,
  configureWorkspaceAgents,
  createWorkspaceDeck,
  detectInstalledAgents,
  detectInstalledTerminals,
  ingestWorkspaceSource,
  initWorkspace,
  inspectWorkspaceHost,
  inspectWorkspaceSkills,
  launchAgentInWorkspace,
  listRecentWorkspaces,
  readWorkspaceState,
  registerRecentWorkspace,
  resolveRecentRegistryPath,
} from '../workspace/index.js';
import type {
  AgentHostId,
  TerminalAppId,
  WorkspaceScenarioPreset,
} from '../workspace/index.js';
import {
  getPublicChatConfig,
  listRevisions,
  processChatMessage,
  applyChatSnapshot,
  rollbackChatSnapshot,
  saveWorkspaceAiConfig,
  type ChatBackendId,
  type ChatHistoryMessage,
  type ChatIntent,
} from './chat-engine.js';
import { buildChatSourcePreview, isTitleOnlyRequest } from './chat-source-preview.js';
import { readMarkdownDraft, writeMarkdownDraft } from './markdown-drafts.js';
import { StudioTerminalBridge, type TerminalPresetId } from './terminal-bridge.js';
import { StudioAcpBridge, isAcpProviderId, type AcpProviderId } from './acp-bridge.js';
import {
  defaultPublishModeForChannel,
  getJobStatus,
  initJob,
  listJobs,
  normalizePublishHandoff,
  parseJobChannels,
  renderJob,
  syncJobAssets,
  type JobChannel,
  type JobStatusReport,
  type PublishHandoff,
} from '../jobs/job-bus.js';
import { logJobMetrics, readJobMetrics } from '../analytics/ledger.js';

export const MAX_JSON_BODY_BYTES = 512 * 1024;
const MAX_MARKDOWN_BODY_BYTES = 8 * 1024 * 1024;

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

const PACKAGE_ROOT = findPackageRoot();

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

interface MediaItem {
  rel: string;
  name: string;
  absPath: string;
  format: 'png' | 'mp4' | 'pdf' | 'pptx' | 'html' | 'wechat.html' | 'srt' | 'wav';
  size: number;
  mtime: string;
  url: string;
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

function sendJson(res: http.ServerResponse, statusCode: number, payload: unknown): void {
  const buf = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(buf.length),
  });
  res.end(buf);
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

async function readWorkspaceRaster(workspace: string, rel: string) {
  if (!isWorkspaceImagePath(rel)) throw new HttpError(404, '找不到工作区图片');
  const file = await resolveContainedExistingFile(workspace, rel);
  if (file !== path.join(await fs.realpath(workspace), rel)) throw new HttpError(404, '请选择工作区内的图片文件');
  if ((await fs.stat(file)).size > maxWorkspaceImageBytes) throw new HttpError(413, '图片超过 10 MB');
  const bytes = await fs.readFile(file);
  const type = localRasterType(bytes);
  if (!type) throw new HttpError(415, '图片内容不是 JPEG 或 PNG');
  return { file, bytes, type };
}

async function storeDeckRaster(deckFile: string, bytes: Buffer): Promise<string> {
  const type = localRasterType(bytes);
  if (!type) throw new HttpError(415, '请选择 JPEG 或 PNG 图片');
  const digest = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 24);
  const rel = `assets/cover-${digest}.${type === 'image/png' ? 'png' : 'jpg'}`;
  const target = await resolveContainedWriteTarget(path.dirname(deckFile), rel);
  const temp = target + '.' + crypto.randomUUID() + '.tmp';
  try {
    await fs.writeFile(temp, bytes, { flag: 'wx' });
    await fs.link(temp, target).catch(async (error) => {
      if (error.code !== 'EEXIST') throw error;
      if (!(await fs.readFile(target)).equals(bytes)) throw new HttpError(409, '目标文件夹中的同名图片已修改');
    });
  } finally {
    await fs.rm(temp, { force: true });
  }
  return './' + rel;
}

function classifyMediaFormat(fileName: string): MediaItem['format'] | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.wechat.html')) return 'wechat.html';
  if (lower.endsWith('.html')) return 'html';
  if (lower.endsWith('.png')) return 'png';
  if (lower.endsWith('.mp4')) return 'mp4';
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.pptx')) return 'pptx';
  if (lower.endsWith('.srt')) return 'srt';
  if (lower.endsWith('.wav')) return 'wav';
  return null;
}

function mediaContentDisposition(displayName: string, disposition: 'attachment' | 'inline'): string {
  const name = displayName.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069/\\]/g, '_');
  const fallback = name.replace(/[^\w. -]/g, '_');
  const encoded = encodeURIComponent(name).replace(/['()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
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
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  return 'application/octet-stream';
}

async function listMediaFilesRecursive(exportBase: string): Promise<MediaItem[]> {
  let realRoot: string;
  try {
    realRoot = await fs.realpath(exportBase);
  } catch {
    return [];
  }

  const items: MediaItem[] = [];

  async function walk(dirPath: string): Promise<void> {
    let entries: fsSync.Dirent[];
    try {
      entries = await fs.readdir(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      let realEntry: string;
      try {
        realEntry = await fs.realpath(full);
      } catch {
        continue;
      }
      if (realEntry !== realRoot && !realEntry.startsWith(realRoot + path.sep)) {
        continue;
      }

      let stat: fsSync.Stats;
      try {
        stat = await fs.stat(realEntry);
      } catch {
        continue;
      }

      if (stat.isDirectory()) {
        await walk(realEntry);
      } else if (stat.isFile()) {
        const format = classifyMediaFormat(entry.name);
        if (!format) continue;
        const rel = path.relative(realRoot, realEntry).split(path.sep).join('/');
        items.push({
          rel,
          name: entry.name,
          absPath: realEntry,
          format,
          size: stat.size,
          mtime: stat.mtime.toISOString(),
          url: `/api/media/file?rel=${encodeURIComponent(rel)}`,
        });
      }
    }
  }

  await walk(realRoot);
  items.sort((a, b) => b.mtime.localeCompare(a.mtime) || a.rel.localeCompare(b.rel));
  return items;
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

function collectDeckProse(deck: DeckDocument): string {
  const parts: string[] = [deck.frontmatter.title];
  for (const slide of deck.slides) {
    parts.push(slide.title);
    if (slide.subtitle) parts.push(slide.subtitle);
    if (slide.eyebrow) parts.push(slide.eyebrow);
    if (slide.bullets.length > 0) parts.push(...slide.bullets);
    if (slide.bodyParagraphs.length > 0) parts.push(...slide.bodyParagraphs);
    if (slide.quote?.text) parts.push(slide.quote.text);
    if (slide.speech) parts.push(slide.speech);
    if (slide.comparison) {
      parts.push(
        slide.comparison.leftTitle,
        ...slide.comparison.leftItems,
        slide.comparison.rightTitle,
        ...slide.comparison.rightItems
      );
    }
  }
  return parts.join('\n');
}

function humanizeDeckDocument(deck: DeckDocument, locale: SupportedLocale): DeckDocument {
  const cleaned: DeckDocument = structuredClone(deck);
  cleaned.frontmatter.title = humanizeText(cleaned.frontmatter.title, locale);
  cleaned.slides = cleaned.slides.map((slide) => ({
    ...slide,
    title: humanizeText(slide.title, locale),
    subtitle: slide.subtitle ? humanizeText(slide.subtitle, locale) : undefined,
    eyebrow: slide.eyebrow ? humanizeText(slide.eyebrow, locale) : undefined,
    bullets: slide.bullets.map((b) => humanizeText(b, locale)),
    bodyParagraphs: slide.bodyParagraphs.map((p) => humanizeText(p, locale)),
    quote: slide.quote
      ? {
          ...slide.quote,
          text: humanizeText(slide.quote.text, locale),
        }
      : undefined,
    speech: slide.speech ? humanizeText(slide.speech, locale) : undefined,
    comparison: slide.comparison
      ? {
          leftTitle: humanizeText(slide.comparison.leftTitle, locale),
          leftItems: slide.comparison.leftItems.map((it) => humanizeText(it, locale)),
          rightTitle: humanizeText(slide.comparison.rightTitle, locale),
          rightItems: slide.comparison.rightItems.map((it) => humanizeText(it, locale)),
        }
      : undefined,
  }));
  return cleaned;
}

function resolveTemplatesRoot(): string {
  const direct = path.join(PACKAGE_ROOT, 'templates');
  if (fsSync.existsSync(direct)) return direct;
  const fallback = path.resolve(process.cwd(), 'templates');
  return fallback;
}


async function resolveSampleFiles(sample: CuratedTechSample) {
  const example = path.join(PACKAGE_ROOT, 'examples', sample.folder);
  const deckPath = await resolveContainedExistingFile(example, sample.deck);
  const markdown = await fs.readFile(deckPath, 'utf8');
  return { example, deckPath, markdown, deck: parseDeckMarkdown(markdown, deckPath) };
}

async function createSampleWorkingCopy(
  workspaceDir: string,
  sample: CuratedTechSample,
  files: Awaited<ReturnType<typeof resolveSampleFiles>>
): Promise<string> {
  const name = sample.key.replaceAll('_', '-');
  const decksDir = path.dirname(await resolveContainedWriteTarget(workspaceDir, 'decks/.sample'));
  const stagingDir = await fs.mkdtemp(path.join(decksDir, '.' + name + '-'));
  const destDir = path.join(decksDir, path.basename(stagingDir).slice(1));
  let sourceDir: string | undefined;
  try {
    let markdown = files.markdown;
    const photos = [sample.photo, ...(sample.extraPhotos ?? [])].filter((photo): photo is string => Boolean(photo));
    if (photos.length) await fs.mkdir(path.join(stagingDir, 'assets'));
    for (const photo of photos) {
      const image = await resolveContainedExistingFile(files.example, path.join('assets', photo));
      await fs.copyFile(image, path.join(stagingDir, 'assets', photo));
    }
    if (sample.notes) {
      const note = await resolveContainedExistingFile(files.example, path.join('sources', sample.notes));
      const sources = path.dirname(await resolveContainedWriteTarget(workspaceDir, 'sources/.sample'));
      sourceDir = await fs.mkdtemp(path.join(sources, name + '-'));
      const destination = path.join(sourceDir, sample.notes);
      await fs.copyFile(note, destination);
      const sourceRel = toRelPosix(await fs.realpath(workspaceDir), destination);
      markdown = markdown.replaceAll('cite: sources/' + sample.notes, 'cite: ' + sourceRel);
    }
    await fs.writeFile(path.join(stagingDir, sample.deck), markdown, { encoding: 'utf8', flag: 'wx' });
    await fs.rename(stagingDir, destDir);
    return path.join(destDir, sample.deck);
  } catch (error) {
    await fs.rm(stagingDir, { recursive: true, force: true });
    if (sourceDir) await fs.rm(sourceDir, { recursive: true, force: true });
    throw error;
  }
}

function resolveCliPath(): string {
  const distCli = path.join(PACKAGE_ROOT, 'dist', 'cli.js');
  if (fsSync.existsSync(distCli)) return distCli;
  return path.resolve(process.cwd(), 'dist', 'cli.js');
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
  const sample = CURATED_TECH_SAMPLES.find(item => item.key === 'safe_ai_edit') ?? recentNews(CURATED_TECH_SAMPLES)[0];
  if (sample) {
    const files = await resolveSampleFiles(sample).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT' && !(error instanceof HttpError && error.statusCode === 404)) throw error;
      return undefined;
    });
    if (files) return createSampleWorkingCopy(workspace, sample, files);
  }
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

async function buildNormalizedWorkspacePayload(
  workspaceDir: string,
  activeDeckPath: string
): Promise<Record<string, unknown>> {
  const summary = await readWorkspaceState(workspaceDir);

  // Include activeDeckPath in decks list even if it sits at workspace root (e.g. single-file mode)
  const decks = summary.decks.map((d) => ({
    rel: d.relativePath,
    name: d.name,
    title: d.title || d.name,
    template: d.template,
    slideCount: d.slideCount,
    updatedAt: d.updatedAt,
  }));
  const activeRel = toRelPosix(workspaceDir, activeDeckPath);
  if (activeRel && !decks.some((d) => d.rel === activeRel) && fsSync.existsSync(activeDeckPath)) {
    try {
      const raw = await fs.readFile(activeDeckPath, 'utf8');
      const parsed = parseDeckMarkdown(raw, activeDeckPath);
      decks.unshift({
        rel: activeRel,
        name: path.basename(activeDeckPath),
        title: parsed.frontmatter.title || path.basename(activeDeckPath),
        template: parsed.frontmatter.template,
        slideCount: parsed.slides.length,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // ignore parse fallback
    }
  }

  return {
    workspaceDir: summary.workspaceDir,
    config: summary.config,
    brandKit: summary.brandKit,
    pipeline: {
      currentStage: summary.pipeline.currentStage,
      sourceCount: summary.sources.length,
      wikiCount: summary.wikiPages.length,
      briefCount: summary.briefs.length,
      deckCount: decks.length,
      exportCount: summary.exports.length,
      stages: summary.pipeline,
    },
    decks,
    images: await listWorkspaceImages(workspaceDir, decks.map(deck => deck.rel)),
    sources: summary.sources.map((s) => ({
      title: s.title,
      rel: s.relativePath,
      name: s.name,
      size: s.size,
      updatedAt: s.updatedAt,
    })),
    wikiPages: summary.wikiPages.map((entry) => ({
      rel: entry.relativePath,
      name: entry.name,
    })),
    briefs: summary.briefs.map((b) => ({
      rel: b.relativePath,
      name: b.name,
      updatedAt: b.updatedAt,
    })),
  };
}

let workspaceWrites = Promise.resolve();

function withWorkspaceWrite<T>(write: () => Promise<T>): Promise<T> {
  const pending = workspaceWrites.then(write);
  workspaceWrites = pending.then(() => undefined, () => undefined);
  return pending;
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
  const openedWorkspaces = new Set([workspaceDir]);
  let feedPolling: ReturnType<typeof startFeedPolling> | undefined;
  const exportsByDeck = new Map<string, { hash: string; artifacts: string[] }>();
  const chatProposals = new Map<string, {
    workspace: string;
    deckRel: string;
    realPath: string;
    before: string;
    after: string;
    summary: string;
    slideIndex: number;
  }>();
  function requireOpenedWorkspace(value: unknown): string {
    if (value === undefined) return workspaceDir;
    if (typeof value !== 'string' || !openedWorkspaces.has(path.resolve(value))) {
      throw new HttpError(409, '工作区已变化，请重新打开草稿所属的工作区。');
    }
    return path.resolve(value);
  }

  let exportBase = resolveSafeExportBase(workspaceDir, options.exportBaseDir);
  try {
    fsSync.mkdirSync(exportBase, { recursive: true });
  } catch (_) {}
  const explicitExportBase = Boolean(options.exportBaseDir);
  const explicitVaultDir = options.vaultDir ? path.resolve(options.vaultDir) : undefined;
  const registryPath = resolveRecentRegistryPath(options.registryPath);

  let actualPort = options.port ?? 0;

  // =========================================================================
  // LIVE FILE WATCHER + SSE BROADCAST ENGINE (<100ms Stage Hot Reload)
  // =========================================================================
  const sseClients = new Set<http.ServerResponse>();
  const terminalBridge = new StudioTerminalBridge();
  const acpBridge = new StudioAcpBridge(resolveCliPath);
  const acpSseClients = new Set<http.ServerResponse>();
  const unsubscribeAcp = acpBridge.subscribe((ev) => {
    const wire = `data: ${JSON.stringify(ev)}\n\n`;
    for (const client of acpSseClients) {
      try {
        if (!client.writableEnded && !client.destroyed) {
          client.write(wire, (err) => {
            if (err) acpSseClients.delete(client);
          });
        } else {
          acpSseClients.delete(client);
        }
      } catch {
        acpSseClients.delete(client);
      }
    }
  });
  let watchers: fsSync.FSWatcher[] = [];
  let watchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  const watchedChanges = new Set<string>();
  let lastSelfWriteHash = '';

  function sha256Text(text: string): string {
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  }

  async function writeDeckFileInternally(content: string): Promise<void> {
    const target = absDeckPath;
    await withWorkspaceWrite(async () => {
      if (target === absDeckPath) lastSelfWriteHash = sha256Text(content);
      await fs.writeFile(target, content, 'utf8');
    });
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

  async function recordOpenedWorkspace(dir: string): Promise<void> {
    const config = await fs.readFile(path.join(dir, '.aimake', 'workspace.json'), 'utf8').then(JSON.parse).catch(() => null);
    await registerRecentWorkspace(dir, config?.name || path.basename(dir), registryPath, config?.scenario).catch(() => {});
  }

  async function switchActiveWorkspace(
    nextWorkspaceDir: string,
    nextDeckPath?: string
  ): Promise<void> {
    const prevDir = workspaceDir;
    const resolvedWs = path.resolve(nextWorkspaceDir);
    let nextAbsDeckPath = nextDeckPath ? path.resolve(nextDeckPath) : undefined;
    nextAbsDeckPath ??= await openStudioWorkspace(resolvedWs);
    if (prevDir !== resolvedWs) await removeRuntimeDiscoveryFile(prevDir);
    workspaceDir = resolvedWs;
    openedWorkspaces.add(resolvedWs);
    absDeckPath = nextAbsDeckPath;
    if (!explicitExportBase || isInsideAppBundle(exportBase)) {
      exportBase = resolveSafeExportBase(workspaceDir);
      try {
        fsSync.mkdirSync(exportBase, { recursive: true });
      } catch (_) {}
    }
    if (prevDir !== resolvedWs) {
      await feedPolling?.stop();
      feedPolling = startFeedPolling(resolvedWs);
      await terminalBridge.stop();
      await acpBridge.stop();
    }
    if (prevDir !== resolvedWs) await recordOpenedWorkspace(prevDir);
    await recordOpenedWorkspace(resolvedWs);
    setupWatchers();
    await writeRuntimeDiscoveryFile();
    broadcastSse({
      type: 'deck-changed',
      rel: toRelPosix(workspaceDir, absDeckPath),
      message: '已切换工作区',
      ts: Date.now(),
    });
  }

  let exportBrowserProbe: ReturnType<typeof checkExportBrowser> | undefined;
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

      const url = new URL(req.url || '/', `http://127.0.0.1:${actualPort}`);

      if (absDeckPath === workspaceDir && (
        /^\/api\/(?:slides|stage)\//.test(url.pathname) ||
        ['/api/edit', '/api/markdown', '/api/remix', '/api/export', '/api/chat', '/api/deck/cover-image'].includes(url.pathname)
      )) throw new HttpError(409, '先在此工作区创建或打开一份作品');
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

      // =======================================================================
      // TEMPLATE PREVIEW COVER THUMBNAILS (Cacheable static PNG assets with SVG fallback)
      // =======================================================================
      if (req.method === 'GET' && url.pathname.startsWith('/api/templates/thumb/')) {
        const rawName = decodeURIComponent(url.pathname.slice('/api/templates/thumb/'.length));
        const match = /^([a-z0-9-]+)\.(png|svg)$/i.exec(rawName);
        if (!match) {
          throw new HttpError(400, 'Invalid template thumbnail id');
        }
        const tplId = match[1];
        try {
          const tplRoot = resolveTemplatesRoot();
          const thumbPath = await resolveContainedExistingFile(tplRoot, `${tplId}/preview.png`);
          const stat = await fs.stat(thumbPath);
          res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': String(stat.size),
            'Cache-Control': 'public, max-age=3600',
          });
          fsSync.createReadStream(thumbPath).pipe(res);
          return;
        } catch {
          const label = tplId.replace(/[-_]+/g, ' ').toUpperCase();
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480" fill="none">
            <rect width="640" height="480" fill="#131722"/>
            <rect x="20" y="20" width="600" height="440" rx="16" fill="#1A1F2E" stroke="#2B3347" stroke-width="2"/>
            <circle cx="320" cy="200" r="44" fill="#6951FF" fill-opacity="0.18" stroke="#6951FF" stroke-width="2"/>
            <polygon points="310,185 338,200 310,215" fill="#6951FF"/>
            <text x="320" y="285" fill="#F8FAFC" font-size="19" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-weight="600" text-anchor="middle">${label}</text>
            <text x="320" y="315" fill="#94A3B8" font-size="13" font-family="-apple-system,BlinkMacSystemFont,sans-serif" text-anchor="middle">Aimake Parametric Design System</text>
          </svg>`;
          res.writeHead(200, {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          });
          res.end(svg);
          return;
        }
      }

      // Curated examples use the same source Markdown as the public maker.
      if (req.method === 'GET' && ['/api/samples', '/api/trending'].includes(url.pathname)) {
        const items = await Promise.all(recentNews(CURATED_TECH_SAMPLES).map(async (sample) => {
          try {
            const { deck } = await resolveSampleFiles(sample);
            return {
              id: sample.key,
              title: deck.frontmatter.title,
              aspect: deck.frontmatter.aspect,
              pages: deck.slides.length,
              summary: sample.description.zh,
              publishedAt: sample.news.publishedAt,
              previewUrl: '/api/samples/cover/' + sample.key,
            };
          } catch (error) {
            if (error instanceof HttpError && error.statusCode === 404) return null;
            throw error;
          }
        }));
        sendJson(res, 200, { ok: true, items: items.filter((item) => item !== null) });
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/api/samples/cover/')) {
        const key = url.pathname.slice('/api/samples/cover/'.length);
        const sample = CURATED_TECH_SAMPLES.find((item) => item.key === key);
        if (!sample) throw new HttpError(404, '未知的科技范例');
        const cover = await resolveContainedExistingFile(path.join(PACKAGE_ROOT, 'assets', 'brand'), sample.cover);
        const bytes = await fs.readFile(cover);
        res.writeHead(200, {
          'Content-Type': 'image/webp',
          'Content-Length': String(bytes.length),
          'Cache-Control': 'private, max-age=3600',
        });
        res.end(bytes);
        return;
      }

      if (req.method === 'POST' && ['/api/samples/import', '/api/trending/import'].includes(url.pathname)) {
        const targetWorkspace = workspaceDir;
        const targetDeck = absDeckPath;
        const body = await readJsonBody(req);
        const sample = CURATED_TECH_SAMPLES.find((item) => item.key === body.id);
        if (!sample) throw new HttpError(404, '未知的科技范例');
        if (body.mode !== undefined && body.mode !== 'import' && body.mode !== 'remix') {
          throw new HttpError(400, '未知的范例使用方式');
        }
        const files = await resolveSampleFiles(sample);
        await withWorkspaceWrite(async () => {
          if (workspaceDir !== targetWorkspace || absDeckPath !== targetDeck ||
              (body.workspaceDir !== undefined && body.workspaceDir !== targetWorkspace) ||
              (body.deckRel !== undefined && body.deckRel !== toRelPosix(targetWorkspace, targetDeck))) {
            throw new HttpError(409, '工作区或作品已切换，请重新选择范例');
          }

          if (body.mode === 'remix') {
            const realDeck = await resolveContainedExistingFile(targetWorkspace, toRelPosix(targetWorkspace, targetDeck));
            const result = await remixDeckWithStyle({
              sourceDeckPath: files.deckPath,
              targetDeckPath: realDeck,
              outDeckPath: realDeck,
              humanize: Boolean(body.humanize),
            });
            if (workspaceDir === targetWorkspace && absDeckPath === targetDeck) syncLastWriteHashFromDisk();
            sendJson(res, 200, { ok: true, ...result, importMode: 'remix' });
            return;
          }

          const destPath = await createSampleWorkingCopy(targetWorkspace, sample, files);
          const relative = toRelPosix(await fs.realpath(targetWorkspace), destPath);
          if (workspaceDir === targetWorkspace && absDeckPath === targetDeck) {
            absDeckPath = path.join(targetWorkspace, relative);
            setupWatchers();
            await writeRuntimeDiscoveryFile();
          }
          sendJson(res, 200, { ok: true, mode: 'import', rel: relative, title: files.deck.frontmatter.title });
        });
        return;
      }

      // =======================================================================
      // MULTI-AGENT JOB BUS & OPS ROOM API (jobs/<id>/)
      // =======================================================================
      // =======================================================================
      // V3 Multi-Product Brand Kit & Video/Voiceover Media Hub APIs
      // =======================================================================
      if (url.pathname.startsWith('/api/v3/')) {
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
        if (req.method === 'GET' && url.pathname === '/api/v3/workspace') {
          const layout = await ensureV3WorkspaceLayout(workspaceDir);
          sendJson(res, 200, { ok: true, ...layout });
          return;
        }
        if (req.method === 'GET' && url.pathname === '/api/v3/brands') {
          const brands = await loadV3Brands(workspaceDir);
          sendJson(res, 200, { ok: true, ...brands });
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
          const store = await loadV3Assets(workspaceDir);
          const productId = url.searchParams.get('productId') || '';
          const kind = url.searchParams.get('kind') || '';
          const locale = url.searchParams.get('locale') || '';
          const sourcePlatform = url.searchParams.get('sourcePlatform') || '';
          const status = url.searchParams.get('status') || '';
          const filtered = store.assets.filter((item) => {
            if (productId && productId !== 'all' && item.productId !== productId) return false;
            if (kind && kind !== 'all' && item.kind !== kind) return false;
            if (locale && locale !== 'all' && item.locale !== locale) return false;
            if (sourcePlatform && sourcePlatform !== 'all' && item.sourcePlatform !== sourcePlatform) return false;
            if (status && status !== 'all' && item.status !== status) return false;
            return true;
          });
          sendJson(res, 200, {
            ok: true,
            count: filtered.length,
            total: store.assets.length,
            lastPromoScanAt: store.lastPromoScanAt,
            assets: filtered,
          });
          return;
        }
        if (req.method === 'POST' && url.pathname === '/api/v3/assets/scan-promo') {
          const body = await readJsonBody(req).catch((): Record<string, unknown> => ({}));
          const promoDir = typeof body.promoDir === 'string' && body.promoDir.trim() ? body.promoDir.trim() : undefined;
          const result = await scanAndMergePromoStudio(workspaceDir, promoDir);
          sendJson(res, 200, {
            ok: true,
            scannedCount: result.scannedCount,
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
          });
          sendJson(res, 200, { ok: true, asset });
          return;
        }
        if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/v3/media/stream') {
          const assetId = url.searchParams.get('assetId') || '';
          const part = url.searchParams.get('part') || 'file';
          const asset = assetId ? await getV3AssetById(workspaceDir, assetId) : null;
          if (!asset) {
            sendJson(res, 404, { ok: false, error: 'Asset not found' });
            return;
          }
          let targetPath = part === 'cover' ? asset.coverPath : asset.filePath;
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
            });
            if (req.method === 'HEAD') {
              res.end();
              return;
            }
            const stream = fsSync.createReadStream(targetPath, { start, end });
            stream.on('error', () => {
              if (!res.headersSent) res.writeHead(500);
              res.end();
            });
            stream.pipe(res);
            return;
          }
          res.writeHead(200, {
            'Content-Type': mimeType,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(fileSize),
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
          sendJson(res, 200, { ok: true, templates: V3_FLAGSHIP_TEMPLATES });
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
        if (req.method === 'GET' && url.pathname === '/api/v3/decks/preview') {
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
          const store = await loadV3Assets(workspaceDir);
          sendJson(res, 200, { ok: true, analytics: computeV3Analytics(store.assets) });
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

          const artifacts = await exportDeckBundle(doc, format, outDir);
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
            sendJson(res, 200, { ok: true, bundleDir: bundle.bundleDir, files: bundle.files, asset: updated });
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
        if (req.method === 'PATCH' && url.pathname.startsWith('/api/v3/assets/')) {
          const assetId = decodeURIComponent(url.pathname.slice('/api/v3/assets/'.length));
          const body = await readJsonBody(req);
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
          const created = await createPlainMarkdownWork(workspaceDir, {
            title: derivedTitle || '未命名文章',
            body: content,
            kind: body.kind === 'work-pack' ? 'work-pack' : 'article',
            locale: body.locale === 'en' ? 'en' : 'zh-CN',
            sourceFilePath: sourceFilePath || undefined,
          });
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
            sendJson(res, 200, { ok: true, ...derived });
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
          const listed = await listMountedSources(workspaceDir);
          sendJson(res, 200, listed);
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
          const result = await listByoaJobs(workspaceDir);
          sendJson(res, byoaHttpStatus(result), result);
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
          const catalog = await listWorkspaceSkillsCatalog(workspaceDir);
          sendJson(res, 200, catalog);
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
          const { ledgerPath } = await resolveV3Context(url.searchParams.get('socialWorksDir') || '');
          const data = await getUnifiedChannelWorkspace({ workspaceDir, ledgerPath });
          sendJson(res, 200, { ok: true, ...data });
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
          const platform = url.searchParams.get('platform') || undefined;
          const account = url.searchParams.get('account') || undefined;
          const source = url.searchParams.get('source') || undefined;
          const rawWindow = url.searchParams.get('window') || undefined;
          const win = rawWindow && ['all', '24h', '7d', '30d', 'quarterly'].includes(rawWindow)
            ? (rawWindow as SnapshotWindow | 'all')
            : undefined;
          const cohortDaysRaw = url.searchParams.get('cohortDays');
          const cohortDays = cohortDaysRaw ? Number(cohortDaysRaw) : undefined;
          const dashboard = await buildByoaInsightsDashboard({
            workspaceDir,
            filters: {
              platform,
              account,
              source,
              window: win,
              cohortDays: cohortDays && Number.isFinite(cohortDays) ? cohortDays : undefined,
            },
          });
          sendJson(res, 200, { ok: true, dashboard });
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
          const queryDir = url.searchParams.get('socialWorksDir') || '';
          const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(queryDir);
          const forbiddenRaw = url.searchParams.get('forbidden') || '';
          const forbiddenTerms = forbiddenRaw
            .split(/[,，\n]/)
            .map((s) => s.trim())
            .filter(Boolean);
          const scanned = await scanCreatorWorks({
            workspaceDir,
            socialWorksDir,
            contentSources: brands.contentSources,
            forbiddenTerms,
            bypassCache: url.searchParams.get('refresh') === '1',
          });
          const identified = await identifyScannedWorks(workspaceDir, scanned.works);
          const relations = await listWorkRelations(workspaceDir);
          const relById = new Map(relations.map((rel) => [rel.workId, rel]));
          const enrichedWorks = identified.map((w) => {
            const rel = relById.get(w.workId);
            return {
              ...w,
              ...(rel?.title ? { title: rel.title } : {}),
              manuscriptState: rel?.manuscriptState || 'draft',
              ...(rel?.projectId ? { projectId: rel.projectId } : {}),
              ...(rel?.brandId ? { brandId: rel.brandId } : {}),
              ...(rel?.productId ? { productId: rel.productId } : {}),
            };
          });
          const assetStore = await loadV3Assets(workspaceDir).catch(() => ({ assets: [] as StudioAsset[] }));
          const ledgerEvents = await readLedgerEvents(ledgerPath).catch(() => []);
          const channelTaskCount = ledgerEvents.filter((e) => e.type === 'schedule' || e.type === 'receipt').length;
          sendJson(res, 200, {
            ok: true,
            socialWorksDir: scanned.socialWorksDir,
            contentDirs: scanned.contentDirs,
            jobsDir: scanned.jobsDir,
            ledgerPath,
            count: enrichedWorks.length,
            counts: {
              assetCount: assetStore.assets.length,
              workCount: enrichedWorks.length,
              channelTaskCount,
            },
            works: enrichedWorks,
            platforms: WORK_PLATFORM_META,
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
          fsSync.createReadStream(safeFile).pipe(res);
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
          const preflight = await runWorkPreflight(work, { forbiddenTerms });
          sendJson(res, 200, { ok: true, workId: work.workId, preflight });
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
          const customDir = url.searchParams.get('dir')?.trim();
          const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources });
          const events = await readLedgerEvents(ledgerPath);
          const plan = buildCalendarPlan(ledgerPath, events, await identifyScannedWorks(workspaceDir, scanned.works));
          sendJson(res, 200, {
            ok: true,
            postizConfigured: Boolean(process.env.POSTIZ_API_KEY && process.env.POSTIZ_API_KEY.trim()),
            ...plan,
          });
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
          const customDir = url.searchParams.get('dir')?.trim();
          const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources });
          const events = await readLedgerEvents(ledgerPath);
          const timeline = buildPublishedTimeline(events, await identifyScannedWorks(workspaceDir, scanned.works));
          sendJson(res, 200, { ok: true, ledgerPath, ...timeline });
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
          if (link || (status === 'published' && !String(body.postId || '').trim())) {
            const target = URL.canParse(link) ? new URL(link) : null;
            if (!target || !['https:', 'http:'].includes(target.protocol) || target.username || target.password) {
              sendJson(res, 400, { ok: false, error: '请提供不含账号凭据的 HTTP(S) 原文链接。' });
              return;
            }
          }
          const event = await appendLedgerEvent(ledgerPath, {
            type: 'receipt',
            workId,
            workTitle: typeof body.workTitle === 'string' ? body.workTitle.trim() || undefined : undefined,
            platform,
            status,
            postUrl: typeof body.postUrl === 'string' ? body.postUrl.trim() || undefined : undefined,
            postId: typeof body.postId === 'string' ? body.postId.trim() || undefined : undefined,
            account: typeof body.account === 'string' ? body.account.trim() || undefined : undefined,
            publishedAt:
              typeof body.publishedAt === 'string' && body.publishedAt.trim()
                ? body.publishedAt.trim()
                : new Date().toISOString(),
            screenshotPath:
              typeof body.screenshotPath === 'string' && body.screenshotPath.trim()
                ? path.resolve(body.screenshotPath.trim())
                : undefined,
            notes: typeof body.notes === 'string' ? body.notes.trim() || undefined : undefined,
          });
          sendJson(res, 200, { ok: true, ledgerPath, event });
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
          fsSync.createReadStream(safe).pipe(res);
          return;
        }

        if (req.method === 'GET' && url.pathname === '/api/v3/insights') {
          const customDir = url.searchParams.get('dir')?.trim();
          const { brands, socialWorksDir, ledgerPath } = await resolveV3Context(customDir);
          const scanned = await scanCreatorWorks({ workspaceDir, socialWorksDir, contentSources: brands.contentSources });
          const events = await readLedgerEvents(ledgerPath);
          const report = buildCreatorInsightsReport(events, await identifyScannedWorks(workspaceDir, scanned.works));
          const snapshots = events.filter(e => e.type === 'metrics' && e.window && e.metrics)
            .map(({workId, workTitle, platform, window, account, postId, postUrl, ts, metrics}) =>
              ({workId, workTitle, platform, window, account, postId, postUrl, ts, metrics}));
          sendJson(res, 200, { ok: true, ledgerPath, report, snapshots });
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
          const num = (v: unknown) => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
          const rawComment = typeof body.comment === 'string' ? body.comment.trim() : '';
          const event = await appendLedgerEvent(ledgerPath, {
            type: 'metrics',
            workId,
            platform,
            window: win,
            metrics: {
              views: num(body.views),
              likes: num(body.likes),
              saves: num(body.saves),
              comments: num(body.comments),
              shares: num(body.shares),
              clicks: num(body.clicks),
            },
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
                views: num(body.views) ?? null,
                likes: num(body.likes) ?? null,
                saves: num(body.saves) ?? null,
                comments: num(body.comments) ?? null,
                clicks: num(body.clicks) ?? null,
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
          const { primaryWorksDir } = await resolveV3Context();
          let status = await getCreatorGitStatus(primaryWorksDir);
          if (!status.isGitRepo) {
            status = await getCreatorGitStatus(workspaceDir);
          }
          sendJson(res, 200, { ok: true, ...status });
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

      if (url.pathname === '/api/jobs' || url.pathname.startsWith('/api/jobs/')) {
        const jobsRoot = path.join(workspaceDir, 'jobs');

        const resolveSafeJobDir = async (rawJobId: unknown): Promise<string> => {
          const jobId = String(rawJobId || '').trim();
          if (!jobId || /[\\/]/.test(jobId) || jobId === '.' || jobId === '..') {
            throw new HttpError(400, '无效的任务 ID');
          }
          const jobJsonPath = await resolveContainedExistingFile(jobsRoot, path.posix.join(jobId, 'job.json'));
          return path.dirname(jobJsonPath);
        };

        const enrichJobReport = async (report: JobStatusReport) => {
          const handoff = await fs
            .readFile(path.join(report.jobDir, 'publish', 'handoff.json'), 'utf8')
            .then((raw) =>
              normalizePublishHandoff(JSON.parse(raw), {
                jobId: report.manifest.id,
                title: report.manifest.title,
                template: report.manifest.template,
                aspect: report.manifest.aspect,
              })
            )
            .catch(() => null);
          const metrics = await readJobMetrics(report.jobDir).catch(() => null);
          return { ...report, handoff, metrics };
        };

        if (req.method === 'GET' && url.pathname === '/api/jobs') {
          const reports = await listJobs(workspaceDir);
          const jobs = await Promise.all(reports.map(enrichJobReport));
          sendJson(res, 200, { ok: true, jobs });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/jobs') {
          const body = await readJsonBody(req);
          const idea = String(body.idea || '').trim();
          if (!idea) throw new HttpError(400, '请先输入任务想法或主题');
          const template = body.template ? String(body.template).trim() : undefined;
          const aspect = body.aspect ? (String(body.aspect).trim() as AspectRatio) : undefined;
          const channelsInput = Array.isArray(body.channels)
            ? (body.channels.map((ch) => String(ch)) as JobChannel[])
            : typeof body.channels === 'string'
              ? body.channels
              : undefined;
          const jobsRootExisted = fsSync.existsSync(jobsRoot);
          const created = await initJob(idea, {
            workspaceDir,
            template,
            aspect,
            channels: parseJobChannels(channelsInput),
          });
          const draftPath = path.join(created.jobDir, 'draft.deck.md');
          if (body.openInStage) {
            absDeckPath = draftPath;
            setupWatchers();
            await writeRuntimeDiscoveryFile();
          } else if (!jobsRootExisted) {
            setupWatchers();
          }
          broadcastSse({
            type: 'workspace-changed',
            message: `已创建任务包 jobs/${created.manifest.id}`,
            ts: Date.now(),
          });
          sendJson(res, 200, {
            ok: true,
            jobDir: created.jobDir,
            manifest: created.manifest,
            deckRel: toRelPosix(workspaceDir, draftPath),
          });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/jobs/open') {
          const body = await readJsonBody(req);
          const jobDir = await resolveSafeJobDir(body.jobId);
          const draftPath = await resolveContainedExistingFile(jobDir, 'draft.deck.md');
          absDeckPath = draftPath;
          setupWatchers();
          await writeRuntimeDiscoveryFile();
          const rel = toRelPosix(workspaceDir, absDeckPath);
          broadcastSse({
            type: 'deck-changed',
            rel,
            message: `已在舞台打开任务：${path.basename(jobDir)}`,
            ts: Date.now(),
          });
          sendJson(res, 200, { ok: true, rel });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/jobs/sync') {
          const body = await readJsonBody(req);
          const jobDir = await resolveSafeJobDir(body.jobId);
          const synced = await syncJobAssets(jobDir);
          const draftPath = path.join(jobDir, 'draft.deck.md');
          if (synced.deckUpdated && path.resolve(absDeckPath) === path.resolve(draftPath)) {
            syncLastWriteHashFromDisk();
            broadcastSse({
              type: 'deck-changed',
              rel: toRelPosix(workspaceDir, absDeckPath),
              message: '已将新配图写入任务文稿',
              ts: Date.now(),
            });
          } else {
            broadcastSse({
              type: 'workspace-changed',
              message: `任务配图同步完成：${synced.readyCount} 张就绪`,
              ts: Date.now(),
            });
          }
          sendJson(res, 200, { ok: true, ...synced });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/jobs/render') {
          const body = await readJsonBody(req);
          const jobDir = await resolveSafeJobDir(body.jobId);
          const allowedFormats = new Set<ExportFormat>(['html', 'wechat', 'pptx', 'pdf', 'png']);
          const requestedFormats = Array.isArray(body.formats)
            ? body.formats
                .map((f) => String(f).trim().toLowerCase() as ExportFormat)
                .filter((f) => allowedFormats.has(f))
            : [];
          const rendered = await renderJob(jobDir, {
            formats: requestedFormats.length ? requestedFormats : ['html', 'wechat'],
          });
          broadcastSse({
            type: 'workspace-changed',
            message: `任务 ${path.basename(jobDir)} 渲染完成，已生成交付包`,
            ts: Date.now(),
          });
          sendJson(res, 200, { ok: true, ...rendered });
          return;
        }

        if (req.method === 'POST' && url.pathname === '/api/jobs/ops') {
          const body = await readJsonBody(req);
          const jobDir = await resolveSafeJobDir(body.jobId);
          const jobId = path.basename(jobDir);

          if (body.channel && (body.status === 'published' || body.status === 'pending')) {
            const channel = String(body.channel).trim().toLowerCase() as JobChannel;
            const handoffPath = await resolveContainedWriteTarget(jobDir, 'publish/handoff.json');
            const existing = await fs
              .readFile(handoffPath, 'utf8')
              .then((raw) => normalizePublishHandoff(JSON.parse(raw), { jobId }))
              .catch(() => null);
            const nowIso = new Date().toISOString();
            const handoff: PublishHandoff = existing ?? {
              schemaVersion: 2,
              jobId,
              contentId: jobId,
              sourceSha256: '',
              title: jobId,
              template: 'unknown',
              aspect: '3:4',
              updatedAt: nowIso,
              items: [],
            };
            const match = handoff.items.find((it) => it.channel === channel);
            const publishedUrl = body.publishedUrl ? String(body.publishedUrl).trim() : undefined;
            if (match) {
              match.status = body.status;
              if (body.status === 'published') {
                match.publishedAt = nowIso;
                if (publishedUrl) match.publishedUrl = publishedUrl;
              }
            } else {
              handoff.items.push({
                channel,
                publishMode: defaultPublishModeForChannel(channel),
                status: body.status,
                title: handoff.title,
                summary: '',
                copy: { title: handoff.title, body: '', tags: [] },
                files: [],
                tags: [],
                ...(body.status === 'published' ? { publishedAt: nowIso } : {}),
                ...(publishedUrl ? { publishedUrl } : {}),
              });
            }
            handoff.updatedAt = nowIso;
            await fs.writeFile(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`, 'utf8');
          }

          if (body.metrics && typeof body.metrics === 'object' && !Array.isArray(body.metrics)) {
            const m = body.metrics as Record<string, unknown>;
            await resolveContainedWriteTarget(jobDir, 'analytics/metrics.json');
            const channel =
              typeof body.channel === 'string' && body.channel.trim()
                ? parseJobChannels(body.channel)[0]
                : undefined;
            await logJobMetrics(jobDir, {
              channel,
              window: 'manual',
              source: 'manual',
              views: Number(m.views),
              likes: Number(m.likes),
              saves: Number(m.saves),
              workspaceDir,
            });
          }

          const status = await getJobStatus(jobDir);
          const enriched = await enrichJobReport(status);
          broadcastSse({
            type: 'workspace-changed',
            message: `已更新任务 ${jobId} 的运营状态`,
            ts: Date.now(),
          });
          sendJson(res, 200, { ok: true, job: enriched });
          return;
        }
      }

      // =======================================================================
      // AIMAKE RADAR API: REAL-TIME TRENDS & 1-CLICK DECK CREATION
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/radar') {
        const category = url.searchParams.get('category') || 'all';
        const language = url.searchParams.get('lang') || 'zh-CN';
        const limit = Math.floor(Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 12)));
        const week = getCurrentWeekString();
        const items = await runRecentNews(category, language, limit);
        sendJson(res, 200, { ok: true, week, count: items.length, items, checkedAt: new Date().toISOString() });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/radar/feeds') {
        const state = await loadSchedulerState(workspaceDir);
        sendJson(res, 200, {
          ok: true,
          subscriptions: state.subscriptions,
          items: state.items,
          lastCatchUpAt: state.lastCatchUpAt,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/radar/feeds/refresh') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const subId = body.subId ? String(body.subId).trim() : undefined;
        if (subId) {
          const result = await pollSubscription(workspaceDir, subId);
          sendJson(res, 200, { ok: true, result });
        } else {
          const results = await runCatchUpPoll(workspaceDir);
          sendJson(res, 200, { ok: true, results });
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/radar/feeds/subscribe') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const name = String(body.name || '').trim();
        const feedUrl = String(body.url || '').trim();
        const type = (body.type === 'hackernews' ? 'hackernews' : 'rss') as 'hackernews' | 'rss';
        const intervalMinutes = Math.max(5, Number(body.intervalMinutes) || 30);
        const id = body.id ? String(body.id).trim() : `feed-${Date.now().toString(36)}`;

        const feedWorkspace = workspaceDir;
        await addFeedSubscription(feedWorkspace, {
          id,
          type,
          name: name || (type === 'hackernews' ? 'Hacker News' : 'Custom RSS Feed'),
          url: feedUrl || undefined,
          intervalMinutes,
          itemCount: 0,
        });
        if (feedWorkspace === workspaceDir) feedPolling?.refresh();
        sendJson(res, 200, { ok: true, id, name });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/radar/make') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const itemId = String(body.id || '').trim();
        const customTemplate = body.template ? String(body.template).trim() : undefined;
        const customAspect = body.aspectRatio ? String(body.aspectRatio).trim() : undefined;

        let targetItem = body.item as RadarItem | undefined;
        if (!targetItem && itemId) {
          const feedState = await loadSchedulerState(workspaceDir);
          targetItem = feedState.items.find((it) => it.id === itemId);
        }
        if (!targetItem) {
          const items = await runRecentNews('all', 'zh-CN', 50).catch(() => []);
          targetItem = itemId ? items.find((it) => it.id === itemId) : items[0];
        }

        if (!targetItem) throw new HttpError(404, '找不到该条素材，请刷新雷达后重试');
        const { deckMarkdown, template, aspectRatio, title } = generateDeckFromRadarItem(targetItem, {
          template: customTemplate,
          aspectRatio: customAspect as '3:4' | '16:9' | undefined,
        });

        const slug = slugify(title).slice(0, 36) || `radar-${Date.now().toString(36).slice(-4)}`;
        const decksDir = path.join(workspaceDir, 'decks');
        await fs.mkdir(decksDir, { recursive: true });

        let deckFilename = `${slug}.deck.md`;
        let targetPath = path.join(decksDir, deckFilename);
        if (fsSync.existsSync(targetPath)) {
          deckFilename = `${slug}-${Date.now().toString(36).slice(-4)}.deck.md`;
          targetPath = path.join(decksDir, deckFilename);
        }
        const writePath = await resolveContainedWriteTarget(decksDir, deckFilename);
        await fs.writeFile(writePath, deckMarkdown, 'utf8');

        absDeckPath = writePath;
        setupWatchers();
        await writeRuntimeDiscoveryFile();

        broadcastSse({
          type: 'stage-focus',
          rel: toRelPosix(workspaceDir, absDeckPath),
          slideIndex: 0,
          message: `已基于「${title.slice(0, 18)}」一键生成作品`,
          ts: Date.now(),
        });

        sendJson(res, 200, {
          ok: true,
          rel: toRelPosix(workspaceDir, absDeckPath),
          title,
          template,
          aspectRatio,
        });
        return;
      }

      // =======================================================================
      // STAGE SLIDE OPERATIONS (+ 加页 / 复制页 / 删除页)
      // =======================================================================
      if (req.method === 'POST' && url.pathname === '/api/slides/add') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const afterIndex =
          typeof body.afterIndex === 'number' && Number.isFinite(body.afterIndex)
            ? Math.max(0, Math.min(deck.slides.length - 1, body.afterIndex))
            : deck.slides.length - 1;
        const insertAt = deck.slides.length === 0 ? 0 : afterIndex + 1;
        const newSlide = {
          index: insertAt,
          id: `slide-${Date.now().toString(36)}`,
          layout: 'bullets' as const,
          eyebrow: 'NEW SECTION',
          title: String(body.title || `第 ${deck.slides.length + 1} 页核心观点`),
          subtitle: '点击画布上的任意文字即可直接编辑修改',
          bullets: [
            '第一条核心要点或补充说明',
            '第二条真实数据或案例支撑',
            '第三条给读者的清晰收获',
          ],
          bodyParagraphs: [],
          metrics: [],
        };
        deck.slides.splice(insertAt, 0, newSlide);
        deck.slides.forEach((s, i) => {
          s.index = i;
        });
        await writeDeckFileInternally(serializeDeckMarkdown(deck));
        sendJson(res, 200, { ok: true, slideIndex: insertAt, slideCount: deck.slides.length });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/slides/duplicate') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const idx = Math.max(0, Math.min(deck.slides.length - 1, Number(body.slideIndex || 0)));
        if (deck.slides.length === 0) throw new HttpError(400, 'No slide to duplicate');
        const clone = structuredClone(deck.slides[idx]);
        clone.id = `slide-${Date.now().toString(36)}`;
        deck.slides.splice(idx + 1, 0, clone);
        await writeDeckFileInternally(serializeDeckMarkdown(deck));
        sendJson(res, 200, { ok: true, slideIndex: idx + 1, slideCount: deck.slides.length });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/slides/delete') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        if (deck.slides.length <= 1) {
          throw new HttpError(400, '至少需要保留 1 页内容');
        }
        const idx = Math.max(0, Math.min(deck.slides.length - 1, Number(body.slideIndex || 0)));
        deck.slides.splice(idx, 1);
        await writeDeckFileInternally(serializeDeckMarkdown(deck));
        sendJson(res, 200, {
          ok: true,
          slideIndex: Math.max(0, idx - 1),
          slideCount: deck.slides.length,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/slides/director-focus') {
        const body = await readJsonBody(req);
        const x = Number(body.x);
        const y = Number(body.y);
        const zoom = body.zoom === undefined ? 1.35 : Number(body.zoom);
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) {
          throw new HttpError(400, '导演焦点坐标 x/y 必须在 0 到 1 之间');
        }
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const slideIndex = Math.max(0, Math.floor(Number(body.slideIndex || 0)));
        const updatedMarkdown = upsertSlideDirectorFocus(rawMarkdown, slideIndex, x, y, zoom);
        await writeDeckFileInternally(updatedMarkdown);
        const directive = `<!-- director: focus=[${x.toFixed(2)},${y.toFixed(2)}] zoom=${Math.max(1, Math.min(3, zoom || 1.35)).toFixed(2)} -->`;
        broadcastSse({
          type: 'stage-focus',
          slideIndex,
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          zoom: Number(Math.max(1, Math.min(3, zoom || 1.35)).toFixed(2)),
          directive,
          source: 'director-picker',
          ts: Date.now(),
        });
        sendJson(res, 200, {
          ok: true,
          slideIndex,
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          zoom: Number(Math.max(1, Math.min(3, zoom || 1.35)).toFixed(2)),
          directive,
        });
        return;
      }

      // =======================================================================
      // CONVERSATIONAL CREATION & STAGE CONTROLS ("1+1" Real AI + Disk Rollback)
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/chat/config') {
        const cfg = await getPublicChatConfig(workspaceDir);
        sendJson(res, 200, { ok: true, ...cfg });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/chat/config') {
        const body = await readJsonBody(req);
        await saveWorkspaceAiConfig(workspaceDir, {
          preferredBackend: body.preferredBackend
            ? (String(body.preferredBackend) as ChatBackendId)
            : undefined,
          baseUrl: body.baseUrl !== undefined ? String(body.baseUrl) : undefined,
          apiKey: body.apiKey !== undefined ? String(body.apiKey) : undefined,
          model: body.model !== undefined ? String(body.model) : undefined,
          clearApiKey: Boolean(body.clearApiKey),
        });
        const cfg = await getPublicChatConfig(workspaceDir);
        sendJson(res, 200, { ok: true, ...cfg });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/chat/revisions') {
        const revisions = await listRevisions(workspaceDir, await fs.realpath(absDeckPath));
        sendJson(res, 200, { ok: true, revisions });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/chat') {
        const workspace = workspaceDir;
        const deckRel = toRelPosix(workspace, absDeckPath);
        const body = await readJsonBody(req);
        if ((body.workspaceDir !== undefined && body.workspaceDir !== workspace) ||
            (body.deckRel !== undefined && body.deckRel !== deckRel)) {
          throw new HttpError(409, '当前作品已切换，请重新选择改稿页。');
        }
        const realPath = await resolveContainedExistingFile(workspace, deckRel);
        const rawMarkdown = await fs.readFile(realPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, realPath);
        const rawBackend = body.backend ?? body.mode ?? 'auto';
        const backend: ChatBackendId =
          rawBackend === 'local'
            ? 'offline'
            : rawBackend === 'agent'
              ? 'auto'
              : (String(rawBackend) as ChatBackendId);

        const history: ChatHistoryMessage[] | undefined = Array.isArray(body.history)
          ? body.history
              .slice(-6)
              .filter(
                (h): h is ChatHistoryMessage =>
                  Boolean(h) &&
                  (h.role === 'user' || h.role === 'assistant') &&
                  typeof h.content === 'string'
              )
          : undefined;

        const reference = typeof body.memoryRecord === 'string' && body.memoryRecord
          ? await readCreativeMemory(vaultDir, body.memoryRecord) : undefined;
        const chatReq = {
          message: String(body.message || '').trim(),
          intent: (body.intent || undefined) as ChatIntent | undefined,
          activeSlideIndex: Number(body.activeSlideIndex || 0),
          deck,
          backend,
          history,
          targetLocale: body.targetLocale as SupportedLocale | undefined,
          workspaceDir: workspace,
          isolateCli: true,
          reference,
        };

        const result = await processChatMessage(chatReq);
        const slideIndex = result.affectedSlideIndex ?? chatReq.activeSlideIndex;
        const preview = result.updatedDeck
          ? buildChatSourcePreview(rawMarkdown, deck, result.updatedDeck, slideIndex, isTitleOnlyRequest(chatReq.message))
          : null;
        let proposalId: string | undefined;
        if (preview && preview.markdown !== rawMarkdown) {
          proposalId = crypto.randomUUID();
          chatProposals.set(proposalId, {
            workspace,
            deckRel,
            realPath,
            before: rawMarkdown,
            after: preview.markdown,
            summary: result.changeSummary || '应用 AI 改稿',
            slideIndex,
          });
          if (chatProposals.size > 32) {
            const oldest = chatProposals.keys().next();
            if (!oldest.done) chatProposals.delete(oldest.value);
          }
        }

        sendJson(res, 200, {
          ok: true,
          message: proposalId ? '已生成改稿提案，请查看差异后应用。' : preview ? '提案与当前源码一致。' : result.message,
          engineUsed: result.engineUsed,
          memoryRecord: reference?.record,
          changeSummary: proposalId ? result.changeSummary : undefined,
          diffLines: preview?.diffLines,
          beforeSlideMd: preview?.beforeMarkdown,
          afterSlideMd: preview?.afterMarkdown,
          proposalId,
          deckRel,
          workspaceDir: workspace,
          suggestedActions: result.suggestedActions,
          affectedSlideIndex: result.affectedSlideIndex,
          needsAiSetup: result.needsAiSetup,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/chat/discard') {
        const body = await readJsonBody(req);
        if (typeof body.proposalId === 'string') chatProposals.delete(body.proposalId);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/chat/apply') {
        const body = await readJsonBody(req);
        const proposalId = typeof body.proposalId === 'string' ? body.proposalId : '';
        await withWorkspaceWrite(async () => {
          const proposal = chatProposals.get(proposalId);
          if (!proposal) throw new HttpError(409, '提案已使用或已失效，请重新生成。');
          if (proposal.workspace !== workspaceDir || proposal.deckRel !== toRelPosix(workspaceDir, absDeckPath)) {
            throw new HttpError(409, '请返回生成提案的作品后再应用。');
          }
          const realPath = await resolveContainedExistingFile(proposal.workspace, proposal.deckRel);
          if (realPath !== proposal.realPath) throw new HttpError(409, '目标作品已移动，请重新生成提案。');
          const applied = await applyChatSnapshot(realPath, proposal.after, proposal.summary, proposal.workspace, proposal.before);
          if (!applied.success) throw new HttpError(409, applied.message);

          chatProposals.delete(proposalId);
          if (proposal.workspace === workspaceDir && proposal.deckRel === toRelPosix(workspaceDir, absDeckPath)) {
            syncLastWriteHashFromDisk();
            broadcastSse({
              type: 'chat_apply',
              message: proposal.summary,
              revisionId: applied.revisionId,
              slideIndex: proposal.slideIndex,
            });
          }
          sendJson(res, 200, { ok: true, revisionId: applied.revisionId, affectedSlideIndex: proposal.slideIndex });
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/chat/rollback') {
        const workspace = workspaceDir;
        const deckRel = toRelPosix(workspace, absDeckPath);
        const body = await readJsonBody(req);
        const targetRevisionId = typeof body.revisionId === 'string' ? body.revisionId : undefined;
        await withWorkspaceWrite(async () => {
          if (workspace !== workspaceDir || deckRel !== toRelPosix(workspaceDir, absDeckPath) ||
              (body.workspaceDir !== undefined && body.workspaceDir !== workspace) ||
              (body.deckRel !== undefined && body.deckRel !== deckRel)) {
            throw new HttpError(409, '请返回应用改稿的作品后再还原。');
          }
          const target = await resolveContainedExistingFile(workspace, deckRel);
          const rollbackRes = await rollbackChatSnapshot(target, targetRevisionId, workspace);
          if (rollbackRes.success) {
            syncLastWriteHashFromDisk();
            broadcastSse({
              type: 'chat_rollback',
              message: rollbackRes.message,
            });
          }
          sendJson(res, rollbackRes.success ? 200 : 409, rollbackRes);
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/stage/aspect') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const aspect = String(body.aspect || '16:9') as AspectRatio;
        deck.frontmatter.aspect = aspect;
        await writeDeckFileInternally(serializeDeckMarkdown(deck));
        broadcastSse({
          type: 'aspect_update',
          aspect,
        });
        sendJson(res, 200, { ok: true, aspect });
        return;
      }

      // =======================================================================
      // WORKSPACE 2.0 ENDPOINTS (Multi-Workspace, Preset Skills, 5-Agent Launch)
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/workspace/files') {
        sendJson(res, 200, { workspace: await buildNormalizedWorkspacePayload(workspaceDir, absDeckPath) });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/workspace') {
        const [workspace, recentEntries, skillsReport, detectedAgents, detectedTerminals] =
          await Promise.all([
            buildNormalizedWorkspacePayload(workspaceDir, absDeckPath),
            listRecentWorkspaces(registryPath).catch(() => []),
            inspectWorkspaceSkills(workspaceDir).catch(() => null),
            detectInstalledAgents().catch(() => []),
            detectInstalledTerminals().catch(() => []),
          ]);

        sendJson(res, 200, {
          ok: true,
          workspace,
          recentWorkspaces: recentEntries.map((r) => ({
            dir: r.path,
            name: r.name,
            scenario: r.scenario,
            lastOpenedAt: r.lastOpenedAt,
          })),
          skills: skillsReport
            ? {
                presetVersion: skillsReport.presetVersion,
                totalPresetSkills: skillsReport.totalPresetSkills,
                allSynced: skillsReport.allSynced,
                hasSymlinks: !skillsReport.zeroSymlinks,
                skills: skillsReport.skills,
              }
            : null,
          mcpServer: { command: 'node', args: [resolveCliPath(), 'mcp'] },
          agents: await Promise.all(detectedAgents.map(async (a) => ({
            id: a.id,
            label: a.displayName,
            installed: a.installed,
            launchMode: a.launchMode,
            beginnerHintZh: a.beginnerHintZh,
            discoveryNote: a.beginnerHintZh,
            launchAvailable: process.platform === 'darwin' && Boolean(a.launchMode === 'gui-app' ? a.appPath : a.binaryPath),
            workspaceConfig: await inspectWorkspaceHost(workspaceDir, a.id, resolveCliPath()),
          }))),
          terminals: detectedTerminals.map((t) => ({
            id: t.id,
            name: t.name,
            displayName: t.displayName,
            installed: t.installed,
            descriptionZh: t.descriptionZh,
          })),
          recipes: BEGINNER_TASK_RECIPES,
          allRecipes: ALL_TASK_RECIPES,
          copilotRecipes: COPILOT_TASK_RECIPES,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/create') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim() || '新建创作工作区';
        const scenarioRaw = String(body.scenario || 'creator-growth');
        const validScenarios: WorkspaceScenarioPreset[] = [
          'creator-growth',
          'executive-ppt',
          'product-launch',
          'educator-course',
        ];
        const scenario: WorkspaceScenarioPreset = validScenarios.includes(
          scenarioRaw as WorkspaceScenarioPreset
        )
          ? (scenarioRaw as WorkspaceScenarioPreset)
          : 'creator-growth';
        const starterRaw = body.starter;
        if (starterRaw !== undefined && (typeof starterRaw !== 'string' || !WORKSPACE_STARTERS.includes(starterRaw as WorkspaceStarter))) {
          throw new HttpError(400, '未知工作区内容类型');
        }
        const starter = starterRaw as WorkspaceStarter | undefined;
        const baseDir = body.workspaceDir
          ? resolveWorkspaceInput(String(body.workspaceDir).trim())
          : path.join(path.dirname(workspaceDir), slugify(name) || 'Aimake');
        if (isForbiddenSystemPath(baseDir)) throw new HttpError(403, '请选择用于创作的文件夹');
        let targetDir = baseDir;
        for (let copy = 1; ; copy++) {
          if ((!starter || body.workspaceDir) && fsSync.existsSync(path.join(targetDir, '.aimake', 'workspace.json'))) {
            throw new HttpError(409, '此目录已有工作区，请选择其他目录或使用「打开文件夹」');
          }
          try {
            const initialized = await initWorkspace(targetDir, {
              name, scenario, starter, locale: body.locale ? (String(body.locale) as SupportedLocale) : 'zh-CN',
              cliPath: resolveCliPath(), registryPath, registerRecent: Boolean(registryPath),
            });
            await switchActiveWorkspace(targetDir);
            sendJson(res, 200, {
              ok: true, workspaceDir: targetDir, activeDeckRel: toRelPosix(targetDir, absDeckPath),
              skillCount: initialized.skillsStatus.totalPresetSkills,
            });
            break;
          } catch (error) {
            if (!(error instanceof WorkspaceStarterConflict)) throw error;
            if (body.workspaceDir || starter === 'blank' || copy >= 100) throw new HttpError(409, error.message);
            targetDir = baseDir + '-' + (copy + 1);
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/author') {
        const workspace = workspaceDir;
        const body = await readJsonBody(req);
        const author = typeof body.author === 'string' ? body.author.trim() : '';
        const handle = typeof body.handle === 'string' ? body.handle.trim() : '';
        const avatar = typeof body.avatar === 'string' ? body.avatar : '';
        if (!author || !handle || [author, handle].some(value => value.length > 80 || /[\r\n\t]/.test(value))) {
          throw new HttpError(400, '署名和作者标识请各填写 1–80 个字符。');
        }
        if (avatar && (avatar.length > 65536 || !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(avatar))) {
          throw new HttpError(400, '请选择本地的头像图片。');
        }
        const fallback = (await readWorkspaceState(workspace)).brandKit;
        const file = await resolveContainedWriteTarget(workspace, '.aimake/brand-kit.json');
        if (workspace !== workspaceDir || body.workspaceDir !== workspace) throw new HttpError(409, '工作区已切换，请重新打开作者资料。');
        // Keep the compare and replace together so concurrent requests cannot silently overwrite a newer author.
        const kit = fsSync.existsSync(file) ? JSON.parse(fsSync.readFileSync(file, 'utf8')) : fallback;
        const previous = body.previous && typeof body.previous === 'object' ? body.previous as Record<string, unknown> : undefined;
        if (!previous || kit.author !== previous.author || kit.handle !== previous.handle || (kit.avatar || '') !== previous.avatar) {
          throw new HttpError(409, '作者资料已更新，请重新打开后保存。');
        }
        kit.author = author;
        kit.handle = handle;
        if (avatar) kit.avatar = avatar;
        else delete kit.avatar;
        const temporary = file + '.' + crypto.randomUUID() + '.tmp';
        try {
          fsSync.writeFileSync(temporary, JSON.stringify(kit, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
          fsSync.renameSync(temporary, file);
        } finally {
          fsSync.rmSync(temporary, { force: true });
        }
        sendJson(res, 200, { ok: true, brandKit: kit });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/switch') {
        const body = await readJsonBody(req);
        const targetDir = String(body.workspaceDir || '').trim();
        if (!targetDir) {
          throw new HttpError(400, 'workspaceDir is required');
        }
        const resolved = resolveWorkspaceInput(targetDir);
        if (isForbiddenSystemPath(resolved)) {
          throw new HttpError(403, 'Switching to root or system directories is forbidden');
        }
        const entry = await fs.stat(resolved).catch(() => undefined);
        if (!entry) throw new HttpError(404, '找不到这个文件夹，请检查路径或使用「新建工作区」');
        if (!entry.isDirectory()) throw new HttpError(400, '请选择文件夹');
        const configFile = path.join(resolved, '.aimake', 'workspace.json');
        const hasConfig = fsSync.existsSync(configFile);
        if (!hasConfig && body.initIfMissing !== false) {
          await initWorkspace(resolved, {
            name: path.basename(resolved),
            cliPath: resolveCliPath(),
            registerRecent: false,
            seedStarterDeck: false,
          });
        }
        const requestedDeck = typeof body.activeDeckRel === 'string' ? body.activeDeckRel : '';
        const validDeck = requestedDeck.endsWith('.deck.md')
          ? await resolveContainedExistingFile(resolved, requestedDeck).catch(() => undefined)
          : undefined;
        const rememberedDeck = validDeck ? path.resolve(resolved, requestedDeck) : undefined;
        await switchActiveWorkspace(resolved, rememberedDeck);
        sendJson(res, 200, {
          ok: true,
          workspaceDir: resolved,
          activeDeckRel: toRelPosix(resolved, absDeckPath),
        });
        return;
      }

      if (req.method === 'POST' && ['/api/workspace/deck/create', '/api/workspace/deck/import'].includes(url.pathname)) {
        const importing = url.pathname.endsWith('/import');
        const targetWorkspace = workspaceDir;
        const body = await readJsonBody(req, importing ? MAX_MARKDOWN_BODY_BYTES : MAX_JSON_BODY_BYTES);
        if (workspaceDir !== targetWorkspace || (importing && body.workspaceDir !== targetWorkspace)) {
          throw new HttpError(409, '工作区已切换，请重新选择原稿');
        }
        let title = String(body.title || '').trim();
        let markdown: string | undefined;
        let slideIndex = 0;
        if (importing) {
          if (typeof body.markdown !== 'string' || !body.markdown.trim() || body.markdown.includes('\0')) {
            throw new HttpError(400, '请选择有效的 Markdown 原稿');
          }
          const transfer = readHandoffPage(body.markdown);
          markdown = transfer.markdown;
          const parsed = parseDeckMarkdown(markdown);
          slideIndex = Math.min(transfer.index, Math.max(0, parsed.slides.length - 1));
          const photos = new Set(parsed.slides.flatMap(slide => {
            const rel = slide.imageUrl && relativePhotoPath(slide.imageUrl);
            return rel ? [rel] : [];
          }));
          if (photos.size) {
            if (!body.photos || typeof body.photos !== 'object' || Array.isArray(body.photos)) {
              sendJson(res, 200, { ok: true, neededPhotos: [...photos] });
              return;
            }
            const supplied = body.photos as Record<string, unknown>;
            const images = new Map<string, string>();
            for (const rel of photos) {
              const data = supplied[rel];
              if (typeof data !== 'string' || data.length > maxEmbeddedCoverLength || !embeddedCoverPattern.test(data)) {
                throw new HttpError(400, '配图无效或过大，请检查 ' + rel);
              }
              images.set(rel, data);
            }
            markdown = await portableManuscript(parsed, markdown, async slide => images.get(relativePhotoPath(slide.imageUrl!)!));
          }
          title = parsed.frontmatter.title || parsed.slides[0]?.title || '导入作品';
        }
        if (!title) throw new HttpError(400, 'title is required');
        const created = await withWorkspaceWrite(() => {
          if (workspaceDir !== targetWorkspace) throw new HttpError(409, '工作区已切换，请重新选择原稿');
          return createWorkspaceDeck(targetWorkspace, {
            title,
            automaticTitle: !importing && body.automaticTitle === true && title === defaultStudioDeckTitle,
            markdown,
            template: body.template ? String(body.template) : undefined,
            locale: body.locale ? (String(body.locale) as SupportedLocale) : undefined,
          });
        });
        if (workspaceDir !== targetWorkspace) {
          sendJson(res, 200, { ok: true, title, rel: created.relativePath, active: false });
          return;
        }
        absDeckPath = created.deckPath;
        if (!explicitExportBase || isInsideAppBundle(exportBase)) {
          exportBase = resolveSafeExportBase(workspaceDir);
          try {
            fsSync.mkdirSync(exportBase, { recursive: true });
          } catch (_) {}
        }
        setupWatchers();
        await writeRuntimeDiscoveryFile();
        sendJson(res, 200, {
          ok: true,
          title,
          rel: created.relativePath,
          deckPath: created.deckPath,
          ...(importing ? { slideIndex } : {}),
          active: true,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/deck/select') {
        const body = await readJsonBody(req);
        const rel = String(body.rel || '').trim();
        if (!rel) throw new HttpError(400, 'rel is required');
        const target = await resolveContainedExistingFile(workspaceDir, rel);
        absDeckPath = target;
        setupWatchers();
        await writeRuntimeDiscoveryFile();
        sendJson(res, 200, { ok: true, rel: toRelPosix(workspaceDir, absDeckPath) });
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

      if (req.method === 'POST' && url.pathname === '/api/workspace/source/ingest') {
        const body = await readJsonBody(req);
        const content = String(body.content || '').trim();
        if (!content) throw new HttpError(400, 'content is required');
        const title = String(body.title || '').trim() || '工作区素材';
        const sourceUrl = body.sourceUrl ? String(body.sourceUrl).trim() : undefined;
        const result = await ingestWorkspaceSource(workspaceDir, {
          title,
          content,
          sourceUrl,
        });
        broadcastSse({ type: 'workspace-changed', message: `已收入素材：${title}`, ts: Date.now() });
        sendJson(res, 200, { ...result, ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/agents/configure') {
        const body = await readJsonBody(req);
        const host = body.host ? String(body.host) as AgentHostId : undefined;
        if (host && (!AGENT_HOST_PRIORITY.includes(host) || host === 'claude-desktop')) {
          throw new HttpError(400, '该工具需要在宿主设置中手动添加 MCP');
        }
        const configured = await configureWorkspaceAgents(workspaceDir, {
          hosts: body.skillsOnly ? [] : host ? [host] : undefined,
          cliPath: resolveCliPath(),
          includeClaude: body.skillsOnly
            ? fsSync.existsSync(path.join(workspaceDir, '.claude', 'skills'))
            : host ? undefined : body.includeClaude !== false,
          force: Boolean(body.force),
        });
        sendJson(res, 200, {
          ok: true,
          writtenConfigs: configured.writtenConfigs,
          skillNames: configured.materializedSkills.skillNames,
          preservedCustomFiles: [...configured.materializedSkills.preservedCustomFiles, ...configured.preservedConfigs],
          opencodePluginPath: configured.opencodePluginPath,
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/agents/launch') {
        const body = await readJsonBody(req);
        const host = String(body.host || 'opencode') as AgentHostId;
        const validHosts: AgentHostId[] = [
          'opencode',
          'workbuddy',
          'codex',
          'agy',
          'claude',
          'claude-desktop',
          'cursor',
        ];
        if (!validHosts.includes(host)) {
          throw new HttpError(400, `Unsupported agent host: ${host}`);
        }
        const terminalRaw = body.terminal ? String(body.terminal) : undefined;
        const validTerminals: TerminalAppId[] = [
          'ghostty',
          'warp',
          'iterm',
          'cmux',
          'wezterm',
          'kitty',
          'terminal',
        ];
        const terminal =
          terminalRaw && validTerminals.includes(terminalRaw as TerminalAppId)
            ? (terminalRaw as TerminalAppId)
            : undefined;
        const recipeId = body.recipeId ? String(body.recipeId).trim() : undefined;
        const goal = body.goal ? String(body.goal).trim() : undefined;

        const activeDeckRel = body.scope === 'workspace' ? undefined : toRelPosix(workspaceDir, absDeckPath);
        if (body.dryRun) {
          const info = buildAgentLaunchInfo(workspaceDir, host, {
            activeDeckRel,
            terminal,
            recipeId,
            goal,
          });
          sendJson(res, 200, {
            ok: true,
            launched: false,
            launchMode: info.launchMode,
            terminalUsed: info.terminal,
            copiedPrompt: false,
            label: info.hostName,
            command: info.command,
            readyToRunCommand: info.readyToRunCommand,
            richPromptContext: info.richPromptContext,
            starterPrompt: info.starterPromptZh,
            info,
          });
          return;
        }
        const registered = await configureWorkspaceAgents(workspaceDir, {
          cliPath: resolveCliPath(), hosts: host === 'claude-desktop' ? [] : [host],
        });
        const launched = await launchAgentInWorkspace(workspaceDir, host, {
          activeDeckRel,
          terminal,
          recipeId,
          goal,
        });
        sendJson(res, 200, {
          ok: true,
          launched: launched.launched,
          workspaceConfig: await inspectWorkspaceHost(workspaceDir, host, resolveCliPath()),
          launchMode: launched.launchMode,
          terminalUsed: launched.terminalUsed,
          copiedPrompt: launched.copiedPrompt,
          label: launched.info.hostName,
          command: launched.info.command,
          readyToRunCommand: launched.info.readyToRunCommand,
          richPromptContext: launched.info.richPromptContext,
          starterPrompt: launched.info.starterPromptZh,
          message: registered.preservedConfigs.length
            ? launched.message + '。保留了已有配置：' + registered.preservedConfigs.join('、')
            : launched.message,
          info: launched.info,
        });
        return;
      }

      // =======================================================================
      // CORE / BACKWARD-COMPATIBLE ROUTES
      // =======================================================================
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

      if (req.method === 'GET' && url.pathname === '/api/state') {
        const stateWorkspace = workspaceDir;
        const stateDeck = absDeckPath;
        const activeDeckRel = toRelPosix(stateWorkspace, stateDeck);
        if (!activeDeckRel) {
          sendJson(res, 200, {
            rawMarkdown: '', rawMarkdownHash: sha256Text(''), editorDraft: null, deck: null, activeManifest: null,
            templates: await listTemplates(), workspaceDir: stateWorkspace, activeDeckRel: '', vaultDir, exportBaseDir: exportBase,
            workspace: await buildNormalizedWorkspacePayload(stateWorkspace, stateDeck),
          });
          return;
        }
        const rawMarkdown = await fs.readFile(stateDeck, 'utf8');
        const rawMarkdownHash = crypto.createHash('sha256').update(rawMarkdown).digest('hex');
        const deck = parseDeckMarkdown(rawMarkdown, stateDeck);
        const templates = await listTemplates();
        const { manifest } = await compileDeckToHtml(deck, { editable: true });
        const workspace = await buildNormalizedWorkspacePayload(stateWorkspace, stateDeck).catch(
          () => undefined
        );
        const editorDraft = await resolveContainedExistingFile(stateWorkspace, activeDeckRel)
          .then(async (target) => readMarkdownDraft(stateWorkspace, toRelPosix(await fs.realpath(stateWorkspace), target)))
          .catch(() => null);
        sendJson(res, 200, {
          rawMarkdown,
          rawMarkdownHash,
          editorDraft,
          deck,
          templates,
          activeManifest: manifest,
          workspaceDir: stateWorkspace,
          vaultDir,
          exportBaseDir: exportBase,
          activeDeckRel,
          workspace,
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/preview') {
        if (absDeckPath === workspaceDir) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<!doctype html><html lang="zh-CN"><title>空白工作区</title></html>');
          return;
        }
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const { html, manifest } = await compileDeckToHtml(deck, { editable: true });
        const calmStageStyle = `<style>
          html, body { background: transparent !important; margin: 0 !important; padding: 0 !important; width: 100%; height: 100%; }
          body { display: flex !important; flex-direction: row !important; align-items: safe center !important; justify-content: safe center !important; overflow: auto !important; }
          #aimake-deck-root.isolate-active-slide {
            display: block !important; flex: none; width: ${manifest.width}px; height: ${manifest.height}px;
            margin: 0 !important; padding: 0 !important;
          }
          #aimake-deck-root.isolate-active-slide .aimake-slide:not(.aimake-active-focus) { display: none !important; }
          #aimake-deck-root.isolate-active-slide .aimake-active-focus { margin: 0 !important; }
        </style>`;
        const patchedHtml = html.includes('</head>')
          ? html.replace('</head>', `${calmStageStyle}</head>`)
          : `${calmStageStyle}${html}`;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(patchedHtml);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/wechat') {
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const slideImages = await readDeckSlideImages(deck);
        const html = renderWeChatInlineHtml(deck, slideImages);
        sendJson(res, 200, { html });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/edit') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const updated = applyEditablePatch(
          deck,
          Number(body.slideIndex || 0),
          String(body.field || ''),
          String(body.value || '')
        );
        await writeDeckFileInternally(serializeDeckMarkdown(updated));
        sendJson(res, 200, { ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/meta') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        if (body.template) deck.frontmatter.template = String(body.template);
        if (body.locale) deck.frontmatter.locale = String(body.locale) as SupportedLocale;
        if (body.aspect && ['16:9', '3:4', '9:16', '1:1', '4:5'].includes(String(body.aspect))) {
          deck.frontmatter.aspect = String(body.aspect) as AspectRatio;
        }
        await writeDeckFileInternally(serializeDeckMarkdown(deck));
        sendJson(res, 200, { ok: true });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/workspace/image') {
        const rel = url.searchParams.get('rel') || '';
        if (url.searchParams.get('workspace') !== workspaceDir) throw new HttpError(409, '工作区已切换');
        const { bytes, type } = await readWorkspaceRaster(workspaceDir, rel);
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff' });
        res.end(bytes);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/deck/cover-image') {
        const activeWorkspace = workspaceDir;
        const activeDeck = absDeckPath;
        const requestedDeck = url.searchParams.get('deck');
        if (url.searchParams.get('workspace') !== activeWorkspace || requestedDeck !== toRelPosix(activeWorkspace, activeDeck)) {
          throw new HttpError(409, '作品已切换，请重新选择图片');
        }
        const realDeck = await resolveContainedExistingFile(activeWorkspace, requestedDeck);
        const source = url.searchParams.get('asset');
        if (source !== null) {
          const { file, bytes: image } = await readWorkspaceRaster(activeWorkspace, source);
          const body = await readJsonBody(req, MAX_MARKDOWN_BODY_BYTES);
          const raw = body.markdown;
          if (typeof raw !== 'string' || typeof body.slide !== 'number' || !Number.isInteger(body.slide)) throw new HttpError(400, '请选择稿件中的一页');
          if (activeWorkspace !== workspaceDir || activeDeck !== absDeckPath) throw new HttpError(409, '作品已切换，请重新选择图片');
          const existing = path.relative(path.dirname(realDeck), file).split(path.sep).join('/');
          const relativePath = relativePhotoPath(existing) && !/[()]/.test(existing) ? './' + existing : await storeDeckRaster(realDeck, image);
          const edit = placeSlideImage(raw, body.slide, String(body.alt || path.basename(source)), relativePath);
          if (!edit) throw new HttpError(409, '稿件页数已变，请重新选择');
          sendJson(res, 200, { relativePath, edit });
        } else {
          const bytes = await readBody(req, maxWorkspaceImageBytes, 'Image');
          if (activeWorkspace !== workspaceDir || activeDeck !== absDeckPath) throw new HttpError(409, '作品已切换，请重新选择图片');
          sendJson(res, 200, { relativePath: await storeDeckRaster(realDeck, bytes) });
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/markdown/draft') {
        const body = await readJsonBody(req, MAX_MARKDOWN_BODY_BYTES);
        const targetWs = requireOpenedWorkspace(body.workspaceDir);
        const deckRel = typeof body.deckRel === 'string' ? body.deckRel : '';
        await withWorkspaceWrite(async () => {
          const target = await resolveContainedExistingFile(targetWs, deckRel);
          const canonicalRel = toRelPosix(await fs.realpath(targetWs), target);
          const version = typeof body.version === 'string' ? body.version : null;
          const draft = typeof body.value === 'string' && typeof body.baseHash === 'string'
            ? { value: body.value, baseHash: body.baseHash }
            : null;
          if (!draft && body.value !== null) throw new HttpError(400, '无效的 Markdown 草稿。');
          const result = await writeMarkdownDraft(targetWs, canonicalRel, version, draft);
          if (result.conflict) {
            throw new HttpError(409, '另一个窗口已更新草稿。当前编辑内容仍保留在本窗口。');
          }
          sendJson(res, 200, { ok: true, version: result.version });
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/markdown') {
        const activeWorkspace = workspaceDir;
        const activeDeckRel = toRelPosix(activeWorkspace, absDeckPath);
        const body = await readJsonBody(req, MAX_MARKDOWN_BODY_BYTES);
        const targetWs = requireOpenedWorkspace(body.workspaceDir ?? activeWorkspace);
        const deckRel = typeof body.deckRel === 'string' ? body.deckRel : activeDeckRel;
        await withWorkspaceWrite(async () => {
          const target = await resolveContainedExistingFile(targetWs, deckRel);
          const currentContent = await fs.readFile(target, 'utf8');
          const currentHash = sha256Text(currentContent);
          if (typeof body.baseHash === 'string' && currentHash !== body.baseHash &&
              (body.force !== true || body.conflictHash !== currentHash)) {
            sendJson(res, 409, {
              ok: false,
              conflict: true,
              message: '目标文件已在外部被修改，请核对或强制覆盖',
              targetPath: target,
              currentHash,
            });
            return;
          }

          const rawMarkdown = String(body.rawMarkdown ?? '');
          await fs.writeFile(target, rawMarkdown, 'utf8');
          const rawMarkdownHash = sha256Text(rawMarkdown);
          if (typeof body.draftVersion === 'string') {
            const canonicalRel = toRelPosix(await fs.realpath(targetWs), target);
            const savedDraft = await readMarkdownDraft(targetWs, canonicalRel).catch(() => null);
            if (savedDraft?.version === body.draftVersion && savedDraft.value === rawMarkdown.replace(/\r\n?/g, '\n')) {
              await writeMarkdownDraft(targetWs, canonicalRel, savedDraft.version, null).catch(() => null);
            }
          }
          sendJson(res, 200, { ok: true, deckPath: target, workspaceDir: targetWs, rawMarkdownHash });
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/export/capcut-status') {
        const localPaths = detectLocalDraftDirectories();
        const hasJianying = Boolean(localPaths.jianying && fsSync.existsSync(localPaths.jianying));
        const hasCapcut = Boolean(localPaths.capcut && fsSync.existsSync(localPaths.capcut));
        const installed = hasJianying || hasCapcut;
        const appType = hasJianying ? 'jianying' : hasCapcut ? 'capcut' : 'none';
        const appName = hasJianying ? '剪映专业版' : hasCapcut ? 'CapCut Desktop' : '未检测到剪映/CapCut';
        sendJson(res, 200, {
          ok: true,
          installed,
          appType,
          appName,
          draftRoot: localPaths.preferred || null,
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/export/doctor') {
        const localPaths = detectLocalDraftDirectories();
        const hasJianying = Boolean(localPaths.jianying && fsSync.existsSync(localPaths.jianying));
        const hasCapcut = Boolean(localPaths.capcut && fsSync.existsSync(localPaths.capcut));

        const [browser, ffmpeg] = await Promise.all([
          exportBrowserProbe ??= checkExportBrowser().finally(() => { exportBrowserProbe = undefined; }),
          resolveWorkingFfmpegBinary().catch(() => null),
        ]);

        sendJson(res, 200, {
          ok: true,
          wechat: { ready: true, zeroDependency: true },
          pptx: { ready: true, zeroDependency: true },
          browser: {
            ...browser,
          },
          ffmpeg: {
            ready: Boolean(ffmpeg),
            binaryPath: ffmpeg,
            installHint: 'brew install ffmpeg',
          },
          canAutoRepair: Boolean((!browser.ready && browser.hasPlaywright) || !ffmpeg),
          capcut: {
            ready: hasJianying || hasCapcut,
            appName: hasJianying ? '剪映专业版' : hasCapcut ? 'CapCut Desktop' : '未检测到',
          },
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/export/repair') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const rawTarget = String(body.target || 'all');
        const target: 'browser' | 'ffmpeg' | 'all' =
          rawTarget === 'browser' || rawTarget === 'ffmpeg' ? rawTarget : 'all';
        const repair = await repairExportDependencies(target);
        exportBrowserProbe = undefined;
        const [browser, ffmpeg] = await Promise.all([
          checkExportBrowser(),
          resolveWorkingFfmpegBinary().catch(() => null),
        ]);
        sendJson(res, 200, {
          ok: repair.ok,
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

      if (req.method === 'POST' && url.pathname === '/api/export') {
        const sourceDeck = absDeckPath;
        const sourceWorkspace = workspaceDir;
        const base = resolveSafeExportBase(sourceWorkspace, exportBase);
        const body = await readJsonBody(req);
        if (absDeckPath !== sourceDeck || workspaceDir !== sourceWorkspace ||
            (body.workspaceDir !== undefined && body.workspaceDir !== sourceWorkspace) ||
            (body.deckRel !== undefined && body.deckRel !== toRelPosix(sourceWorkspace, sourceDeck))) {
          throw new HttpError(409, '当前作品已更改，请从需要导出的作品重新开始');
        }
        const format = String(body.format || 'png') as
          | 'png'
          | 'pdf'
          | 'pptx'
          | 'mp4'
          | 'wechat'
          | 'html'
          | 'capcut';
        const rawMarkdown = await fs.readFile(sourceDeck, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, sourceDeck);
        const { stem: deckSlug, folder: draftFolder } = await deckOutputName(sourceWorkspace, sourceDeck, deck.frontmatter.title);
        const manuscriptHash = sha256Text(rawMarkdown);
        function exportedFileUrl(file: string) {
          const query = new URLSearchParams({ rel: toRelPosix(base, file), workspace: sha256Text(sourceWorkspace) });
          return '/api/media/file?' + query.toString();
        }
        function rememberExport(artifacts: string[]) {
          const previous = exportsByDeck.get(sourceDeck);
          const sameRevision = previous?.hash === manuscriptHash ? previous.artifacts : [];
          exportsByDeck.set(sourceDeck, { hash: manuscriptHash, artifacts: [...new Set([...sameRevision, ...artifacts])] });
        }
        const fps = typeof body.fps === 'number' && Number.isFinite(body.fps) ? body.fps : undefined;
        const secondsPerSlide =
          typeof body.secondsPerSlide === 'number' && Number.isFinite(body.secondsPerSlide)
            ? body.secondsPerSlide
            : undefined;

        const folder = toRelPosix(path.join(sourceWorkspace, 'decks'), path.dirname(sourceDeck));
        const relativeDir = folder && !folder.startsWith('..') && !path.isAbsolute(folder) ? folder : '';
        const outputDir = path.dirname(await resolveContainedWriteTarget(base, path.join(relativeDir, draftFolder, '.export')));

        if (format === 'capcut') {
          const prefix = path.dirname(sourceDeck) === sourceWorkspace ? '' : deckSlug + '-';
          const capcutOutDir = path.join(outputDir, prefix + 'capcut-draft');
          const pngOutDir = path.join(outputDir, prefix + 'capcut-slides');
          const slideImages = await exportDeckToPngs(deck, pngOutDir, { suppressSpeechCaption: true });
          const installLocal = Boolean(body.installLocal);
          let audioTrackPath: string | undefined;
          let subtitlesSrtPath: string | undefined;
          let slideDurationsMs: number[] | undefined;
          if (body.narrate === 'offline-fixture') {
            const speechRunDir = path.join(outputDir, 'speech', `${deckSlug}-${Date.now()}`);
            const speechRes = await synthesizeDeckSpeech(deck, speechRunDir, {
              provider: offlineFixtureSpeechProvider(),
            });
            const fallbackMs = Math.round((secondsPerSlide ?? deck.frontmatter.secondsPerSlide ?? 3) * 1000);
            slideDurationsMs = deck.slides.map((sl) => speechRes.slideDurationsMs[sl.id] ?? fallbackMs);
            audioTrackPath = speechRes.audioPath;
            subtitlesSrtPath = speechRes.srtPath;
          }
          const bgmTrackPath = typeof body.bgmPath === 'string' && body.bgmPath.trim()
            ? path.resolve(body.bgmPath.trim())
            : undefined;
          const bgmVolume = typeof body.bgmVolume === 'number' && Number.isFinite(body.bgmVolume)
            ? body.bgmVolume
            : undefined;
          const result = await buildCapCutDraft(deck, {
            outputDir: capcutOutDir,
            installLocal,
            fps,
            slideImages,
            audioTrackPath,
            subtitlesSrtPath,
            slideDurationsMs,
            bgmTrackPath,
            bgmVolume,
          });
          const localPaths = detectLocalDraftDirectories();
          const appName = localPaths.jianying ? '剪映专业版' : localPaths.capcut ? 'CapCut Desktop' : '剪映 / CapCut';
          const artifacts = [result.contentPath, result.metaPath, result.coverPath, ...(subtitlesSrtPath ? [subtitlesSrtPath] : [])];
          rememberExport(artifacts);
          if (result.localDraftPath) {
            artifacts.push(result.localDraftPath);
          }
          sendJson(res, 200, {
            ok: true,
            format: 'capcut',
            draftDir: result.draftDir,
            installedLocal: result.installedLocal,
            localDraftPath: result.localDraftPath,
            appName,
            durationMs: result.durationMs,
            artifacts,
          });
          return;
        }

        if (format === 'mp4' && body.narrate === 'offline-fixture') {
          const speechRunDir = path.join(outputDir, 'speech', `${deckSlug}-${Date.now()}`);
          const speechRes = await synthesizeDeckSpeech(deck, speechRunDir, {
            provider: offlineFixtureSpeechProvider(),
          });
          const fallbackMs = Math.round(
            (secondsPerSlide ?? deck.frontmatter.secondsPerSlide ?? 2) * 1000
          );
          const slideDurationsMs = deck.slides.map(
            (slide) => speechRes.slideDurationsMs[slide.id] ?? fallbackMs
          );
          const target = path.join(outputDir, `${deckSlug}-narrated.mp4`);
          const artifacts = await exportDeckBundle(deck, 'mp4', target, {
            fps,
            secondsPerSlide,
            audioTrackPath: speechRes.audioPath,
            subtitlesSrtPath: speechRes.srtPath,
            slideDurationsMs,
          });
          rememberExport([...artifacts, speechRes.audioPath, speechRes.srtPath]);
          sendJson(res, 200, {
            ok: true,
            narrated: true,
            fileUrl: exportedFileUrl(artifacts[0]),
            artifacts: [...artifacts, speechRes.audioPath, speechRes.srtPath],
            mp4Path: artifacts[0],
            audioPath: speechRes.audioPath,
            srtPath: speechRes.srtPath,
            slideDurationsMs,
            totalDurationMs: speechRes.totalDurationMs,
          });
          return;
        }

        const target =
          format === 'png'
            ? path.join(outputDir, `${deckSlug}-slides`)
            : path.join(outputDir, `${deckSlug}.${format === 'wechat' ? 'wechat.html' : format}`);
        const artifacts = await exportDeckBundle(deck, format, target, {
          fps,
          secondsPerSlide,
        });
        rememberExport(artifacts);
        sendJson(res, 200, {
          ok: true, status: 'exported',
          artifacts,
          exportBaseDir: base,
          target,
          fileUrl: artifacts[0] ? exportedFileUrl(artifacts[0]) : undefined,
        });
        return;
      }

      // =======================================================================
      // KNOWLEDGE WIKI & LWC GOVERNANCE
      // =======================================================================
      if (req.method === 'PUT' && url.pathname === '/api/workspace/wiki/note') {
        const workspace = workspaceDir;
        const body = await readJsonBody(req);
        const rel = typeof body.rel === 'string' ? body.rel : '';
        if (!isEditableKnowledgePage(rel)) throw new HttpError(400, '请选择一份工作区知识笔记。');
        if (typeof body.markdown !== 'string' || !body.markdown.trim() || body.markdown.length > 65000) {
          throw new HttpError(400, '正文需填写 1–65000 个字符。');
        }
        const file = await resolveContainedExistingFile(workspace, rel);
        if (workspace !== workspaceDir || body.workspaceDir !== workspace) throw new HttpError(409, '工作区已切换。');
        if (!isEditableKnowledgePage(toRelPosix(workspace, file))) throw new HttpError(400, '原始材料保留为只读。');
        const current = fsSync.readFileSync(file, 'utf8');
        if (sha256Text(current) !== body.baseHash) throw new HttpError(409, '另一位编辑者已更新笔记。请复制你的修改，重新读取后再合并。');
        const temp = file + '.' + crypto.randomUUID() + '.tmp';
        try {
          fsSync.writeFileSync(temp, noteFrontmatter(current) + body.markdown.trimEnd() + '\n', { flag: 'wx', mode: fsSync.statSync(file).mode });
          fsSync.renameSync(temp, file);
        } finally {
          fsSync.rmSync(temp, { force: true });
        }
        sendJson(res, 200, { ok: true, rel });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workspace/wiki/note') {
        const workspace = workspaceDir;
        const body = await readJsonBody(req);
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const markdown = typeof body.markdown === 'string' ? body.markdown.trim() : '';
        if (!knowledgeNoteTemplates.some(template => template.id === body.template)) throw new HttpError(400, '请选择一种笔记模板。');
        if (!title || title.length > 100 || /[\r\n\t]/.test(title) || !/[\p{L}\p{N}]/u.test(title)) {
          throw new HttpError(400, '请输入 1–100 个字符的笔记标题。');
        }
        if (!markdown || markdown.length > 65000) throw new HttpError(400, '正文需填写 1–65000 个字符。');
        const slug = slugify(title);
        if (['index', 'archive-index', 'log', 'published'].includes(slug)) throw new HttpError(409, '这个名称由知识库使用，请换一个标题。');
        const nested = fsSync.existsSync(path.join(workspace, 'wiki/wiki/index.md')) && !fsSync.existsSync(path.join(workspace, 'wiki/index.md'));
        const directory = nested ? 'wiki/wiki' : 'wiki';
        const rel = directory + '/' + slug + '.md';
        const [file, index, archive] = await Promise.all([rel, directory + '/index.md', directory + '/archive-index.md'].map(target => resolveContainedWriteTarget(workspace, target)));
        if (workspace !== workspaceDir || body.workspaceDir !== workspace) throw new HttpError(409, '工作区已切换，请在当前工作区重新创建。');
        await withWikiWriteLock(path.dirname(path.dirname(file)), async () => {
          const page = ['---', 'title: ' + JSON.stringify(title), 'type: concept', 'template: ' + body.template, 'status: draft', '---', '', '# ' + title, '', markdown, ''].join('\n');
          try {
            fsSync.writeFileSync(file, page, { flag: 'wx' });
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new HttpError(409, '已有同名笔记，请修改标题。');
            throw error;
          }
          try {
            const label = title.replace(/[[\]|]/g, ' ');
            const link = '\n- [[' + slug + '|' + label + ']]\n';
            const existing = fsSync.existsSync(index) ? fsSync.readFileSync(index, 'utf8') : '';
            fsSync.appendFileSync(estimateTokens(existing + link) <= 3000 ? index : archive, link);
          } catch (error) {
            fsSync.unlinkSync(file);
            throw error;
          }
        });
        sendJson(res, 201, { ok: true, rel });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/workspace/source/preview') {
        const rel = url.searchParams.get('rel') || '';
        const normalized = path.posix.normalize(rel);
        if (!isReadableSource(normalized)) throw new HttpError(400, '请选择工作区内的笔记或原始资料。');
        const filePath = await resolveContainedExistingFile(workspaceDir, normalized);
        if ((await fs.stat(filePath)).size > 2 * 1024 * 1024) {
          throw new HttpError(413, '文件超过 2 MB，无法在这里预览');
        }
        const raw = await fs.readFile(filePath, 'utf8');
        const line = Number(url.searchParams.get('line'));
        const excerpt = Number.isSafeInteger(line) && line > 0 ? raw.split(/\r?\n/)[line - 1] : undefined;
        const editable = isEditableKnowledgePage(normalized) && isEditableKnowledgePage(toRelPosix(workspaceDir, filePath)) && raw.length <= 65000;
        const editing = editable && url.searchParams.has('edit');
        sendJson(res, 200, { ok: true, rel: normalized, excerpt, editable,
          markdown: editing ? raw.slice(noteFrontmatter(raw).length) : undefined,
          baseHash: editing ? sha256Text(raw) : undefined,
          html: editing ? undefined : renderSourcePreview(raw, /\.md$/i.test(normalized), normalized),
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/wiki/overview') {
        await initWikiVault(vaultDir);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);

        const [compiled, lint, governance, citations] = await Promise.all([
          compileVaultGraph(vaultDir),
          lintWiki(vaultDir),
          getVaultGovernanceStatus(vaultDir),
          verifyDeckCitationsAgainstVault(deck, vaultDir),
        ]);

        sendJson(res, 200, {
          ok: true,
          vaultDir,
          layout: compiled.layout,
          lint,
          governance: {
            layout: governance.layout,
            draftCounts: governance.draftCounts,
            proposalCounts: governance.proposalCounts,
            agentDraftFiles: governance.agentDraftFiles,
            issues: governance.issues,
          },
          graph: {
            stats: compiled.graph.stats,
            nodeCount: compiled.graph.nodes.length,
            edgeCount: compiled.graph.edges.length,
            sourceCount: compiled.sourceNodes.length,
            knowledgeCount: compiled.knowledgeNodes.length,
            nodes: compiled.graph.nodes.slice(0, 50).map((n) => ({
              id: n.id,
              path: n.path,
              title: n.title,
              kind: n.kind,
            })),
          },
          citations,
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

      if (req.method === 'POST' && url.pathname === '/api/wiki/visuals') {
        const body = await readJsonBody(req);
        await initWikiVault(vaultDir);
        const focusQuery = body.focusQuery ? String(body.focusQuery).trim() : undefined;
        const visuals = await exportVaultVisuals(vaultDir, {
          outDir: vaultDir,
          focusQuery: focusQuery || undefined,
        });
        sendJson(res, 200, {
          ok: true,
          canvasPath: visuals.canvasPath,
          excalidrawPath: visuals.excalidrawPath,
          mermaidPath: visuals.mermaidPath,
          overviewBasePath: visuals.overviewBasePath,
          canvasLayout: visuals.canvasLayout,
          excalidrawLayout: visuals.excalidrawLayout,
          mermaidPreview: visuals.mermaid.slice(0, 2000),
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/wiki/humanize') {
        const body = await readJsonBody(req);
        const rawMarkdown = await fs.readFile(absDeckPath, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, absDeckPath);
        const locale = (
          body.locale ? String(body.locale) : deck.frontmatter.locale
        ) as SupportedLocale;

        const beforeAudit = auditAiSlop(collectDeckProse(deck), locale);
        const cleanedDeck = humanizeDeckDocument(deck, locale);
        const afterAudit = auditAiSlop(collectDeckProse(cleanedDeck), locale);
        const cleanedMarkdown = serializeDeckMarkdown(cleanedDeck);
        const applied = Boolean(body.apply);

        if (applied) {
          await writeDeckFileInternally(cleanedMarkdown);
        }

        sendJson(res, 200, {
          ok: true,
          applied,
          locale,
          beforeAudit,
          afterAudit,
          cleanedMarkdown,
          deck: cleanedDeck,
        });
        return;
      }

      // =======================================================================
      // TEMPLATE MARKETPLACE & ONE-CLICK REMIX (一键做同款)
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/market') {
        const q = url.searchParams.get('q') || undefined;
        const locale = (url.searchParams.get('locale') || undefined) as SupportedLocale | undefined;
        const category = (url.searchParams.get('category') || undefined) as
          | TemplateCategory
          | undefined;
        const aspect = (url.searchParams.get('aspect') || undefined) as AspectRatio | undefined;
        const packId = url.searchParams.get('packId') || undefined;

        const hasFilters = Boolean(q || locale || category || aspect || packId);
        const [catalogOrSearch, installed, resources] = await Promise.all([
          hasFilters
            ? searchMarketplace({ q, locale, category, aspect, packId })
            : listMarketplaceCatalog().then((cat) => ({
                templates: cat.templates,
                packs: cat.packs,
                totalTemplates: cat.templateCount,
                totalPacks: cat.packCount,
              })),
          listInstalledTemplates(workspaceDir),
          listMarketResources(workspaceDir, q),
        ]);

        sendJson(res, 200, {
          ok: true,
          templates: catalogOrSearch.templates,
          packs: catalogOrSearch.packs,
          totalTemplates: catalogOrSearch.totalTemplates,
          totalPacks: catalogOrSearch.totalPacks,
          installed,
          installedIds: installed.map((item) => item.id),
          resources,
        });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/market/resources/preview') {
        const item = getMarketResource(url.searchParams.get('id') || '');
        const preview = await previewMarketResource(PACKAGE_ROOT, item);
        res.writeHead(200, { 'Content-Type': preview.type, 'X-Content-Type-Options': 'nosniff' });
        res.end(preview.bytes);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/market/resources') {
        const body = await readJsonBody(req, MAX_MARKDOWN_BODY_BYTES);
        const item = getMarketResource(String(body.id || ''));
        await withWorkspaceWrite(async () => {
          if (body.workspaceDir !== workspaceDir) throw new HttpError(409, '工作区已切换，请重新选择资源');
          const workspace = workspaceDir;
          if (body.action === 'apply') {
            if (!body.deckRel || body.deckRel !== toRelPosix(workspace, absDeckPath)) throw new HttpError(409, '作品已切换，请重新选择资源');
            if (typeof body.markdown !== 'string' || typeof body.slide !== 'number' || !Number.isInteger(body.slide)) throw new HttpError(400, '请选择要插入的位置');
            const deck = await resolveContainedExistingFile(workspace, body.deckRel);
            const edit = await insertMarketResource(workspace, item, body.markdown, body.slide, bytes => storeDeckRaster(deck, bytes));
            sendJson(res, 200, { ok: true, edit });
            return;
          }
          if (body.action === 'install') await installMarketResource(PACKAGE_ROOT, workspace, item);
          else if (body.action === 'remove') await removeMarketResource(workspace, item);
          else throw new HttpError(400, '未知的资源操作');
          sendJson(res, 200, { ok: true, resources: await listMarketResources(workspace) });
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/market/install') {
        const body = await readJsonBody(req);
        const itemId = String(body.itemId ?? body.spec ?? '').trim();
        if (!itemId) {
          throw new HttpError(400, 'itemId is required');
        }
        const result = await installMarketplaceItem(itemId, workspaceDir);
        sendJson(res, 200, { ...result, ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/remix') {
        const body = await readJsonBody(req);
        const sourceTemplateId = body.sourceTemplateId
          ? String(body.sourceTemplateId).trim()
          : undefined;
        let sourceDeckPath: string | undefined;
        if (body.sourceDeckPath) {
          sourceDeckPath = await resolveContainedExistingFile(
            workspaceDir,
            String(body.sourceDeckPath)
          );
        }
        if (!sourceTemplateId && !sourceDeckPath) {
          throw new HttpError(400, 'sourceTemplateId or sourceDeckPath is required');
        }

        const result = await remixDeckWithStyle({
          sourceTemplateId,
          sourceDeckPath,
          targetDeckPath: absDeckPath,
          outDeckPath: absDeckPath,
          locale: body.locale ? (String(body.locale) as SupportedLocale) : undefined,
          humanize: Boolean(body.humanize),
        });
        syncLastWriteHashFromDisk();

        sendJson(res, 200, { ...result, ok: true });
        return;
      }

      // =======================================================================
      // MEDIA REVIEW & HTTP 206 RANGE STREAMING
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/media') {
        const items = await listMediaFilesRecursive(exportBase);
        sendJson(res, 200, {
          ok: true,
          exportBaseDir: exportBase,
          items,
        });
        return;
      }

      if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/media/file') {
        const workspace = workspaceDir;
        const scope = url.searchParams.get('workspace');
        if (scope && scope !== sha256Text(workspace)) throw new HttpError(409, '请打开导出这份成品的工作区');
        const base = exportBase;
        const rel = url.searchParams.get('rel') || '';
        const realFilePath = await resolveContainedExistingFile(base, rel);
        const stat = await fs.stat(realFilePath);
        const fileSize = stat.size;
        const mimeType = mimeTypeForFile(realFilePath);
        const downloadName = await mediaDownloadName(workspace, toRelPosix(base, realFilePath));
        const disposition = url.searchParams.get('download') === '1' ? 'attachment' : 'inline';
        res.setHeader('Content-Disposition', mediaContentDisposition(downloadName, disposition));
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
          });
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          const stream = fsSync.createReadStream(realFilePath, { start, end });
          stream.on('error', () => {
            if (!res.headersSent) res.writeHead(500);
            res.end();
          });
          stream.pipe(res);
          return;
        }

        res.writeHead(200, {
          'Content-Type': mimeType,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(fileSize),
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fsSync.createReadStream(realFilePath);
        stream.on('error', () => {
          if (!res.headersSent) res.writeHead(500);
          res.end();
        });
        stream.pipe(res);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/creative-memories') {
        sendJson(res, 200, { items: await listCreativeMemories(vaultDir) });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/media/compound') {
        const body = await readJsonBody(req);
        const sourceDeck = absDeckPath;
        if ((body.workspaceDir !== undefined && body.workspaceDir !== workspaceDir) ||
            (body.deckRel !== undefined && body.deckRel !== toRelPosix(workspaceDir, sourceDeck))) {
          throw new HttpError(409, '作品已切换，请重新选择要存入的作品。');
        }
        const rawMarkdown = await fs.readFile(sourceDeck, 'utf8');
        const deck = parseDeckMarkdown(rawMarkdown, sourceDeck);
        const last = exportsByDeck.get(sourceDeck);
        const artifacts = last?.hash === sha256Text(rawMarkdown) ? last.artifacts : [];
        const note = typeof body.editorNote === 'string' ? body.editorNote.trim() : '';
        if (note.length > 1000) throw new HttpError(400, '编辑手记最多可写 1000 个字符。');
        const outputPath = await compoundOutputToWiki(vaultDir, deck, artifacts, note);
        sendJson(res, 200, { ok: true, outputPath, record: toRelPosix(vaultDir, outputPath), artifactCount: artifacts.length });
        return;
      }

      // =======================================================================
      // AI STATUS & OPTIONAL DIRECT RUNNER (Backward Compatible)
      // =======================================================================
      if (req.method === 'GET' && url.pathname === '/api/ai/status') {
        const status = await detectOpenCodeStatus({
          sandboxHomeDir: path.join(workspaceDir, '.sandbox-hosts'),
        });
        sendJson(res, 200, { ok: true, ...status });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/ai/run') {
        const body = await readJsonBody(req);
        const prompt = String(body.prompt ?? '').trim();
        if (!prompt) {
          throw new HttpError(400, 'prompt is required');
        }
        const currentDeckRaw = await fs.readFile(absDeckPath, 'utf8');
        const driverRaw = body.driver ? String(body.driver) : undefined;
        const driver =
          driverRaw === 'deterministic' || driverRaw === 'opencode' ? driverRaw : undefined;
        const model = body.model ? String(body.model).trim() : undefined;
        const locale = body.locale ? (String(body.locale) as SupportedLocale) : undefined;

        let wikiContext: string | undefined;
        if (body.wikiContext !== undefined) {
          wikiContext = String(body.wikiContext);
        } else if (body.includeWikiContext !== false) {
          try {
            const indexFile = await resolveContainedExistingFile(vaultDir, 'wiki/index.md');
            wikiContext = await fs.readFile(indexFile, 'utf8');
          } catch {
            wikiContext = undefined;
          }
        }

        const result = await runOpenCodeTask({
          prompt,
          cwd: workspaceDir,
          driver,
          model,
          locale,
          currentDeckRaw,
          wikiContext,
        });
        sendJson(res, 200, result);
        return;
      }

      // =======================================================================
      // IN-PAGE WORKBENCH: EMBEDDED TERMINAL (ttyd / exec) & DIRECT ACP CLIENT
      // =======================================================================
      if (req.method === 'POST' && url.pathname.startsWith('/api/workbench/')) {
        const origin = req.headers.origin;
        if (origin) {
          let allowed = false;
          try {
            const parsed = new URL(origin);
            allowed =
              parsed.hostname === '127.0.0.1' ||
              parsed.hostname === 'localhost' ||
              parsed.hostname === '::1' ||
              parsed.hostname === '[::1]';
          } catch {
            allowed = false;
          }
          if (!allowed) {
            sendJson(res, 403, { ok: false, error: 'Cross-origin workbench requests are blocked' });
            return;
          }
        }
      }

      if (req.method === 'GET' && url.pathname === '/api/workbench/status') {
        sendJson(res, 200, {
          ok: true,
          workspaceDir,
          activeDeckRel: toRelPosix(workspaceDir, absDeckPath),
          terminal: terminalBridge.getStatus(),
          acp: acpBridge.getStatus(),
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/terminal/start') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const rawPreset = String(body.preset || 'shell');
        const preset: TerminalPresetId =
          rawPreset === 'opencode' || rawPreset === 'codex' ? rawPreset : 'shell';
        const theme = body.theme === 'light' ? 'light' : 'dark';
        const terminal = await terminalBridge.start(workspaceDir, preset, { theme });
        sendJson(res, 200, { ok: true, terminal });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/terminal/stop') {
        await terminalBridge.stop();
        sendJson(res, 200, { ok: true, terminal: terminalBridge.getStatus() });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/terminal/exec') {
        const body = await readJsonBody(req);
        const command = String(body.command || '').trim();
        if (!command) throw new HttpError(400, 'command is required');
        const timeoutMs =
          typeof body.timeoutMs === 'number' && Number.isFinite(body.timeoutMs)
            ? body.timeoutMs
            : undefined;
        const result = await terminalBridge.execCommand(workspaceDir, command, timeoutMs);
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/acp/connect') {
        const body = (await readJsonBody(req).catch(() => ({}))) as Record<string, unknown>;
        const provider: AcpProviderId = isAcpProviderId(body.provider) ? body.provider : 'aimake';
        const acp = await acpBridge.connect(workspaceDir, provider);
        sendJson(res, 200, { ok: true, acp });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/workbench/acp/stream') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write(
          `data: ${JSON.stringify({ type: 'bridge-status', status: acpBridge.getStatus(), ts: Date.now() })}\n\n`
        );
        for (const ev of acpBridge.getHistory()) {
          res.write(`data: ${JSON.stringify(ev)}\n\n`);
        }
        acpSseClients.add(res);
        const cleanup = () => {
          acpSseClients.delete(res);
        };
        res.on('close', cleanup);
        res.on('finish', cleanup);
        res.on('error', cleanup);
        req.on('close', cleanup);
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/acp/prompt') {
        const body = await readJsonBody(req);
        const promptText = String(body.prompt || '').trim();
        if (!promptText) throw new HttpError(400, 'prompt is required');
        const provider: AcpProviderId = isAcpProviderId(body.provider) ? body.provider : 'aimake';
        const currentStatus = acpBridge.getStatus();
        if (!currentStatus.connected || currentStatus.provider !== provider || currentStatus.workspaceDir !== workspaceDir) {
          await acpBridge.connect(workspaceDir, provider);
        }
        const activeDeckRel = absDeckPath === workspaceDir ? undefined : toRelPosix(workspaceDir, absDeckPath);
        const result = await acpBridge.prompt(promptText, {
          template: body.template ? String(body.template) : undefined,
          locale: body.locale ? String(body.locale) : undefined,
          activeDeckRel,
          activeSlideIndex:
            typeof body.activeSlideIndex === 'number' && Number.isFinite(body.activeSlideIndex)
              ? body.activeSlideIndex
              : undefined,
        });
        let applied = false;
        if (body.autoApply && result.deckMarkdown && absDeckPath !== workspaceDir) {
          await writeDeckFileInternally(result.deckMarkdown);
          applied = true;
          broadcastSse({
            type: 'deck-changed',
            rel: toRelPosix(workspaceDir, absDeckPath),
            message: 'ACP 代理已实时更新作品',
            ts: Date.now(),
          });
        }
        sendJson(res, 200, { ...result, applied, acp: acpBridge.getStatus() });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/acp/apply') {
        if (absDeckPath === workspaceDir) {
          throw new HttpError(409, '先在此工作区创建或打开一份作品');
        }
        const body = await readJsonBody(req, MAX_MARKDOWN_BODY_BYTES);
        const deckMarkdown = String(body.deckMarkdown || '').trim();
        if (!deckMarkdown) throw new HttpError(400, 'deckMarkdown is required');
        await writeDeckFileInternally(deckMarkdown);
        broadcastSse({
          type: 'deck-changed',
          rel: toRelPosix(workspaceDir, absDeckPath),
          message: '已应用 ACP 生成的分镜作品',
          ts: Date.now(),
        });
        sendJson(res, 200, { ok: true, rel: toRelPosix(workspaceDir, absDeckPath) });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/acp/cancel') {
        const cancelled = await acpBridge.cancel();
        sendJson(res, 200, { ok: true, cancelled });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/workbench/acp/stop') {
        await acpBridge.stop();
        sendJson(res, 200, { ok: true, acp: acpBridge.getStatus() });
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      if (err instanceof HttpError || err instanceof MarketResourceError) {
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

  feedPolling = startFeedPolling(workspaceDir);

  return {
    url: `http://127.0.0.1:${actualPort}`,
    port: actualPort,
    close: async () => {
      await feedPolling?.stop();
      unsubscribeAcp();
      await terminalBridge.stop();
      await acpBridge.stop();
      for (const client of acpSseClients) {
        try {
          client.end();
        } catch {
          // ignore
        }
      }
      acpSseClients.clear();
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
