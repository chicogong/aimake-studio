import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { parseScheduledDateTime } from '../publisher/channel-editions.js';
import { readAnalyticsLedger } from './ledger.js';

const execFileAsync = promisify(execFile);

export type SnapshotWindow = '24h' | '7d' | '30d' | 'quarterly';
export type MetricStatus = 'ok' | 'missing' | 'unavailable';
export type TrafficType = 'organic' | 'paid';
export type ImportSourceKind = 'manual' | 'csv' | 'json' | 'official_readonly' | 'human_assisted';

export interface MetricSnapshotInput {
  platform: string;
  account: string;
  externalPostId: string;
  title?: string;
  sourceWorkId?: string;
  sourceBaseRev?: string;
  liveUrl?: string;
  language?: string;
  format?: string;
  campaign?: string;
  template?: string;
  hookType?: string;
  trafficType?: TrafficType;
  publishedAt?: string;
  capturedAt: string;
  timezone?: string;
  window: SnapshotWindow;
  metricDefinitionVersion?: string;
  seriesBreak?: boolean;
  backfill?: boolean;
  source?: ImportSourceKind;
  evidenceSummary?: string;
  authExpired?: boolean;
  simulated?: boolean;
  isBotOrSelfTest?: boolean;
  // UTM tracking
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  // Metrics: null means missing/unavailable, 0 is real zero
  views?: number | null;
  impressions?: number | null;
  saves?: number | null;
  likes?: number | null;
  comments?: number | null;
  clicks?: number | null;
  follows?: number | null;
  completions?: number | null;
  conversions?: number | null;
  workHours?: number | null;
  cost?: number | null;
  revenue?: number | null;
  metricStatuses?: Partial<Record<'views' | 'impressions' | 'saves' | 'likes' | 'comments' | 'clicks' | 'follows' | 'completions' | 'conversions', MetricStatus>>;
}

export interface StoredMetricSnapshot {
  snapshotId: string;
  dedupeKey: string;
  revisionOf?: string;
  revision: number;
  platform: string;
  account: string;
  externalPostId: string;
  title: string;
  sourceWorkId?: string;
  sourceBaseRev?: string;
  liveUrl?: string;
  language: string;
  format: string;
  campaign?: string;
  template?: string;
  hookType?: string;
  trafficType: TrafficType;
  publishedAtUtc?: string;
  capturedAtUtc: string;
  originalTimezone: string;
  displayLocalTime: string;
  samplingSkewMinutes?: number;
  window: SnapshotWindow;
  metricDefinitionVersion: string;
  seriesBreak: boolean;
  backfill: boolean;
  source: ImportSourceKind;
  evidenceSummary?: string;
  authExpired: boolean;
  simulated: false;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
  };
  views: number | null;
  impressions: number | null;
  saves: number | null;
  likes: number | null;
  comments: number | null;
  clicks: number | null;
  follows: number | null;
  completions: number | null;
  conversions: number | null;
  workHours: number | null;
  cost: number | null;
  revenue: number | null;
  metricStatuses: Record<string, MetricStatus>;
  importedAtUtc: string;
  previousValues?: Record<string, number | null>;
}

export interface PlatformMetricDictEntry {
  platform: string;
  saveRateDenominator: 'views' | 'none';
  ctrDenominator: 'impressions' | 'none';
  combinedActionsLabel: '事件数';
  noCrossPlatformProxy: true;
  note: string;
}

export interface DerivedWindowMetrics {
  window: SnapshotWindow;
  snapshot: StoredMetricSnapshot;
  saveRate: number | null;
  saveRateDisplay: string;
  ctr: number | null;
  ctrDisplay: string;
  eventCount: number | null;
  eventCountLabel: '事件数';
  viewsDeltaFromPrev: number | null;
  savesDeltaFromPrev: number | null;
  seriesBreakFromPrev?: boolean;
  deltaBlockedReason?: string;
  roiStatus: 'not_available' | 'computed';
  roiDisplay: string;
  effectiveActionsPerHour: number | null;
  missingFields: string[];
  unavailableFields: string[];
  zeroFields: string[];
}

export interface CohortBaselineComparison {
  cohortKey: string;
  platform: string;
  account: string;
  language: string;
  format: string;
  trafficType: TrafficType;
  window: SnapshotWindow;
  sampleSize: number;
  medianSaveRate: number | null;
  medianSaveRateDisplay: string;
  postSaveRate: number | null;
  postSaveRateDisplay: string;
  diffPercentagePoints: number | null;
  diffDisplay: string;
  canRecommendAllocation: boolean;
  verdict: string;
}

export interface PostInsightSeries {
  postKey: string;
  platform: string;
  account: string;
  externalPostId: string;
  title: string;
  sourceWorkId?: string;
  sourceBaseRev?: string;
  liveUrl?: string;
  language: string;
  format: string;
  trafficType: TrafficType;
  windows: Partial<Record<SnapshotWindow, DerivedWindowMetrics>>;
  orderedPoints: DerivedWindowMetrics[];
  seriesBreaks: SnapshotWindow[];
  backfillWindows: SnapshotWindow[];
  baselines: Partial<Record<SnapshotWindow, CohortBaselineComparison>>;
}

export interface LearningEvidenceRef {
  id: string;
  summary: string;
  postKey?: string;
  sourceWorkId?: string;
  sourceBaseRev?: string;
  window?: SnapshotWindow;
  addedAtUtc: string;
}

export type LearningCardStatus = 'proposed' | 'confirmed' | 'downgraded' | 'revoked' | 'archived';

export interface LearningCard {
  id: string;
  conclusion: string;
  hypothesis: string;
  scope: string;
  brandId?: string;
  projectId?: string;
  sourcePostKey?: string;
  sampleSize?: number;
  baselineSaveRateDisplay?: string;
  expiresAt?: string;
  nextVariableTest: string;
  platform?: string;
  sourceWorkId?: string;
  supportingEvidence: LearningEvidenceRef[];
  counterEvidence: LearningEvidenceRef[];
  status: LearningCardStatus;
  acceptedBy?: string;
  acceptedAtUtc?: string;
  revokedBy?: string;
  revokedAtUtc?: string;
  downgradeReason?: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface TopicFeedbackPreview {
  fingerprint: string;
  title: string;
  body: string;
  platform?: string;
  sourceWorkId?: string;
  learningCardId?: string;
  mode: 'preview_only' | 'written_isolated' | 'deduped';
  targetWorkdeckDir?: string;
  reason: string;
  cliDetail?: string;
}

export interface ByoaInsightsDashboard {
  generatedAtUtc: string;
  timersEnabled: false;
  timerNotice: string;
  simulationBlockedCount: number;
  botOrSelfTestFilteredCount: number;
  filtersApplied: {
    platform?: string;
    account?: string;
    source?: string;
    window?: SnapshotWindow | 'all';
    cohortDays?: number;
  };
  totalSnapshots: number;
  validPostCount: number;
  sampleCount: number;
  legacyLedgerCount: number;
  importedCount: number;
  best7dSummary: string;
  revisionCount: number;
  posts: PostInsightSeries[];
  baselines: CohortBaselineComparison[];
  metricDictionary: Record<string, PlatformMetricDictEntry>;
  learnings: LearningCard[];
  confirmedNextRoundLearnings: LearningCard[];
  feedbackLog: Array<{ fingerprint: string; title: string; targetWorkdeckDir: string; sentAtUtc: string }>;
  emptyNotice: string | null;
}

const WINDOW_HOURS: Record<SnapshotWindow, number> = {
  '24h': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
  quarterly: 24 * 90,
};

const WINDOW_ORDER: SnapshotWindow[] = ['24h', '7d', '30d', 'quarterly'];

const METRIC_KEYS = [
  'views',
  'impressions',
  'saves',
  'likes',
  'comments',
  'clicks',
  'follows',
  'completions',
  'conversions',
] as const;

export const PLATFORM_METRIC_DICTIONARY: Record<string, PlatformMetricDictEntry> = {
  wechat: {
    platform: 'wechat',
    saveRateDenominator: 'views',
    ctrDenominator: 'impressions',
    combinedActionsLabel: '事件数',
    noCrossPlatformProxy: true,
    note: '公众号：收藏率 = 收藏 / 阅读；点击率 = 点击 / 展示；分母为 0 或缺测显示不可算。',
  },
  xhs: {
    platform: 'xhs',
    saveRateDenominator: 'views',
    ctrDenominator: 'impressions',
    combinedActionsLabel: '事件数',
    noCrossPlatformProxy: true,
    note: '小红书：收藏率 = 收藏 / 观看或阅读；仅提供展示数时不可代理计算收藏率。',
  },
  x: {
    platform: 'x',
    saveRateDenominator: 'views',
    ctrDenominator: 'impressions',
    combinedActionsLabel: '事件数',
    noCrossPlatformProxy: true,
    note: 'X：收藏率 = 收藏 / 阅读；无阅读数时不可用展示数替代。',
  },
  default: {
    platform: 'default',
    saveRateDenominator: 'views',
    ctrDenominator: 'impressions',
    combinedActionsLabel: '事件数',
    noCrossPlatformProxy: true,
    note: '默认口径：收藏率 = 收藏 / 阅读；点击率 = 点击 / 展示；互动合计仅称「事件数」。',
  },
};

function insightsDir(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'insights');
}

function snapshotsPath(workspaceDir: string): string {
  return path.join(insightsDir(workspaceDir), 'snapshots.jsonl');
}

function learningsPath(workspaceDir: string): string {
  return path.join(insightsDir(workspaceDir), 'learnings.jsonl');
}

function feedbackLogPath(workspaceDir: string): string {
  return path.join(insightsDir(workspaceDir), 'feedback-log.jsonl');
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

const JSONL_CACHE = new Map<string, { sig: string; rows: unknown[] }>();
const DASHBOARD_CACHE = new Map<string, { sig: string; dashboard: ByoaInsightsDashboard }>();

async function fileStatSig(filePath: string): Promise<string> {
  try {
    const st = await fs.stat(filePath);
    return `${st.mtimeMs}:${st.size}`;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return 'ENOENT';
    throw err;
  }
}

async function readJsonl<T>(filePath: string): Promise<T[]> {
  const sig = await fileStatSig(filePath);
  if (sig === 'ENOENT') {
    JSONL_CACHE.delete(filePath);
    return [];
  }
  const cached = JSONL_CACHE.get(filePath);
  if (cached && cached.sig === sig) {
    return cached.rows as T[];
  }
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const rows: T[] = [];
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (trimmed) rows.push(JSON.parse(trimmed) as T);
    }
    if (JSONL_CACHE.size >= 64) JSONL_CACHE.clear();
    JSONL_CACHE.set(filePath, { sig, rows });
    return rows;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return [];
    throw err;
  }
}

async function appendJsonlBatch(filePath: string, items: unknown[]): Promise<void> {
  if (items.length === 0) return;
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const payload = items.map((item) => JSON.stringify(item)).join('\n') + '\n';
  await fs.appendFile(filePath, payload, 'utf8');
  JSONL_CACHE.delete(filePath);
  DASHBOARD_CACHE.clear();
}

async function appendJsonl(filePath: string, item: unknown): Promise<void> {
  await appendJsonlBatch(filePath, [item]);
}

function normalizeSnapshotWindow(raw: unknown): SnapshotWindow | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  if (v === '24h' || v === 'T+24h' || v === 't+24h') return '24h';
  if (v === '7d' || v === 'T+7d' || v === 't+7d') return '7d';
  if (v === '30d' || v === 'T+30d' || v === 't+30d') return '30d';
  if (v === 'quarterly') return 'quarterly';
  return null;
}

function computeSaveRateFast(snap: StoredMetricSnapshot): number | null {
  const dict = PLATFORM_METRIC_DICTIONARY[snap.platform] || PLATFORM_METRIC_DICTIONARY.default;
  if (dict.saveRateDenominator !== 'views') return null;
  return snap.views !== null && snap.views > 0 && snap.saves !== null ? snap.saves / snap.views : null;
}

function medianOfSorted(sorted: number[]): number | null {
  const n = sorted.length;
  if (n === 0) return null;
  const mid = n >> 1;
  return (n & 1) === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function leaveOneOutMedian(sorted: number[], excludedRate: number): number | null {
  const n = sorted.length;
  const k = n - 1;
  if (k <= 0) return null;
  // Binary search for excludedRate in sorted array
  let lo = 0;
  let hi = n - 1;
  let pos = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const v = sorted[mid];
    if (v === excludedRate) {
      pos = mid;
      break;
    }
    if (v < excludedRate) lo = mid + 1;
    else hi = mid - 1;
  }
  if (pos === -1) return medianOfSorted(sorted);
  const at = (j: number) => sorted[j < pos ? j : j + 1];
  const mid = k >> 1;
  return (k & 1) === 1 ? at(mid) : (at(mid - 1) + at(mid)) / 2;
}

function isSimulatedOrLocalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local');
  } catch {
    return false;
  }
}

function sanitizeHttpUrl(url?: string): string | undefined {
  if (!url || !url.trim()) return undefined;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    if (isSimulatedOrLocalUrl(trimmed)) return undefined;
    return trimmed;
  } catch {
    return undefined;
  }
}

function normalizeNumberOrNull(v: unknown): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function formatPct(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return '不可算';
  const pct = ratio * 100;
  return Number.isInteger(Number(pct.toFixed(1))) ? `${pct.toFixed(0)}%` : `${pct.toFixed(1)}%`;
}

function metricFingerprint(s: StoredMetricSnapshot): string {
  return sha256(
    JSON.stringify({
      views: s.views,
      impressions: s.impressions,
      saves: s.saves,
      likes: s.likes,
      comments: s.comments,
      clicks: s.clicks,
      follows: s.follows,
      completions: s.completions,
      conversions: s.conversions,
      metricStatuses: s.metricStatuses,
      metricDefinitionVersion: s.metricDefinitionVersion,
      seriesBreak: s.seriesBreak,
      backfill: s.backfill,
    }),
  );
}

function makeDedupeKey(input: {
  platform: string;
  account: string;
  externalPostId: string;
  capturedAtUtc: string;
  window: SnapshotWindow;
  metricDefinitionVersion: string;
  source: ImportSourceKind;
}): string {
  return sha256(
    [
      input.platform.trim().toLowerCase(),
      input.account.trim(),
      input.externalPostId.trim(),
      input.capturedAtUtc,
      input.window,
      input.metricDefinitionVersion,
      input.source,
    ].join('|'),
  ).slice(0, 24);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseCsvSnapshots(csvText: string): MetricSnapshotInput[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]);
  const rows: MetricSnapshotInput[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? '';
    });
    const toNum = (k: string): number | null | undefined => {
      if (!(k in rec) || rec[k] === '') return undefined;
      if (rec[k].toLowerCase() === 'missing' || rec[k].toLowerCase() === 'unavailable') return null;
      return normalizeNumberOrNull(rec[k]);
    };
    const metricStatuses: MetricSnapshotInput['metricStatuses'] = {};
    for (const mk of METRIC_KEYS) {
      const rawVal = (rec[mk] || '').toLowerCase();
      if (rawVal === 'missing') metricStatuses[mk] = 'missing';
      else if (rawVal === 'unavailable') metricStatuses[mk] = 'unavailable';
    }
    rows.push({
      platform: rec.platform || 'wechat',
      account: rec.account || 'default',
      externalPostId: rec.externalPostId || rec.postId || `row_${i}`,
      title: rec.title || undefined,
      sourceWorkId: rec.sourceWorkId || undefined,
      sourceBaseRev: rec.sourceBaseRev || undefined,
      liveUrl: rec.liveUrl || undefined,
      language: rec.language || 'zh-CN',
      format: rec.format || 'article',
      campaign: rec.campaign || undefined,
      template: rec.template || undefined,
      hookType: rec.hookType || undefined,
      trafficType: rec.trafficType === 'paid' ? 'paid' : 'organic',
      publishedAt: rec.publishedAt || undefined,
      capturedAt: rec.capturedAt || '',
      timezone: rec.timezone || 'Asia/Shanghai',
      window: (['24h', '7d', '30d', 'quarterly'].includes(rec.window) ? rec.window : '7d') as SnapshotWindow,
      metricDefinitionVersion: rec.metricDefinitionVersion || 'v1',
      seriesBreak: rec.seriesBreak === 'true' || rec.seriesBreak === '1',
      backfill: rec.backfill === 'true' || rec.backfill === '1',
      source: 'csv',
      evidenceSummary: rec.evidenceSummary || undefined,
      authExpired: rec.authExpired === 'true' || rec.authExpired === '1',
      simulated: rec.simulated === 'true' || rec.simulated === '1',
      isBotOrSelfTest: rec.isBotOrSelfTest === 'true' || rec.isBotOrSelfTest === '1',
      utmSource: rec.utmSource || undefined,
      utmMedium: rec.utmMedium || undefined,
      utmCampaign: rec.utmCampaign || undefined,
      utmContent: rec.utmContent || undefined,
      views: toNum('views'),
      impressions: toNum('impressions'),
      saves: toNum('saves'),
      likes: toNum('likes'),
      comments: toNum('comments'),
      clicks: toNum('clicks'),
      follows: toNum('follows'),
      completions: toNum('completions'),
      conversions: toNum('conversions'),
      workHours: toNum('workHours'),
      cost: toNum('cost'),
      revenue: toNum('revenue'),
      metricStatuses,
    });
  }
  return rows;
}

export interface ImportSnapshotsResult {
  ok: boolean;
  imported: number;
  deduped: number;
  revised: number;
  blockedSimulated: number;
  filteredBotOrSelfTest: number;
  errors: Array<{ index: number; code: string; message: string }>;
  snapshots: StoredMetricSnapshot[];
}

export async function importMetricSnapshots(options: {
  workspaceDir: string;
  items: MetricSnapshotInput[];
  defaultTimezone?: string;
}): Promise<ImportSnapshotsResult> {
  const absWs = path.resolve(options.workspaceDir);
  const filePath = snapshotsPath(absWs);
  const existing = await readJsonl<StoredMetricSnapshot>(filePath);
  const latestByDedupeKey = new Map<string, StoredMetricSnapshot>();
  for (const s of existing) {
    const prev = latestByDedupeKey.get(s.dedupeKey);
    if (!prev || s.revision >= prev.revision) latestByDedupeKey.set(s.dedupeKey, s);
  }

  let imported = 0;
  let deduped = 0;
  let revised = 0;
  let blockedSimulated = 0;
  let filteredBotOrSelfTest = 0;
  const errors: Array<{ index: number; code: string; message: string }> = [];
  const written: StoredMetricSnapshot[] = [];
  const batchImportedAtUtc = new Date().toISOString();
  const parsedTimeCache = new Map<string, ReturnType<typeof parseScheduledDateTime>>();
  const parseTimeMemo = (raw: string, tz: string) => {
    const k = `${tz}|${raw}`;
    let res = parsedTimeCache.get(k);
    if (!res) {
      res = parseScheduledDateTime(raw, tz);
      parsedTimeCache.set(k, res);
    }
    return res;
  };

  for (let i = 0; i < options.items.length; i += 1) {
    const item = options.items[i];
    if (
      item.simulated === true ||
      (item.source as string) === 'local_sandbox' ||
      isSimulatedOrLocalUrl(item.liveUrl)
    ) {
      blockedSimulated += 1;
      errors.push({
        index: i,
        code: 'SIMULATED_DATA_BLOCKED',
        message: '模拟草稿或本机地址禁止进入上线指标与分析库。',
      });
      continue;
    }
    if (item.isBotOrSelfTest) {
      filteredBotOrSelfTest += 1;
      continue;
    }

    const platform = (item.platform || '').trim().toLowerCase();
    const account = (item.account || '').trim();
    const externalPostId = (item.externalPostId || '').trim();
    if (!platform || !account || !externalPostId) {
      errors.push({
        index: i,
        code: 'MISSING_IDENTITY',
        message: '缺少平台、账号或外部帖 ID。',
      });
      continue;
    }

    const normalizedWindow = normalizeSnapshotWindow(item.window);
    if (!normalizedWindow) {
      errors.push({
        index: i,
        code: 'INVALID_WINDOW',
        message: `无效的采样窗口「${String(item.window)}」，仅支持 24h / 7d / 30d / quarterly。`,
      });
      continue;
    }

    const tz = (item.timezone || options.defaultTimezone || 'Asia/Shanghai').trim();
    const parsedCap = parseTimeMemo(item.capturedAt, tz);
    if (!parsedCap.ok) {
      errors.push({ index: i, code: parsedCap.code, message: `采样时间无效：${parsedCap.message}` });
      continue;
    }
    let publishedAtUtc: string | undefined;
    let samplingSkewMinutes: number | undefined;
    if (item.publishedAt && item.publishedAt.trim()) {
      const parsedPub = parseTimeMemo(item.publishedAt, tz);
      if (parsedPub.ok) {
        publishedAtUtc = parsedPub.utcIso;
        const expectedMs = Date.parse(publishedAtUtc) + WINDOW_HOURS[normalizedWindow] * 3_600_000;
        samplingSkewMinutes = Math.round((Date.parse(parsedCap.utcIso) - expectedMs) / 60_000);
      }
    }

    const metricStatuses: Record<string, MetricStatus> = {};
    const values: Record<string, number | null> = {};
    for (const mk of METRIC_KEYS) {
      const explicitStatus = item.metricStatuses?.[mk];
      if (item.authExpired) {
        values[mk] = null;
        metricStatuses[mk] = 'missing';
      } else if (explicitStatus === 'unavailable') {
        values[mk] = null;
        metricStatuses[mk] = 'unavailable';
      } else if (explicitStatus === 'missing') {
        values[mk] = null;
        metricStatuses[mk] = 'missing';
      } else {
        const num = normalizeNumberOrNull(item[mk]);
        values[mk] = num;
        metricStatuses[mk] = num === null ? 'missing' : 'ok';
      }
    }

    const metricDefinitionVersion = (item.metricDefinitionVersion || 'v1').trim();
    const source: ImportSourceKind = item.source || 'manual';
    const dedupeKey = makeDedupeKey({
      platform,
      account,
      externalPostId,
      capturedAtUtc: parsedCap.utcIso,
      window: normalizedWindow,
      metricDefinitionVersion,
      source,
    });

    const candidate: StoredMetricSnapshot = {
      snapshotId: `snap_${crypto.randomUUID().slice(0, 10)}`,
      dedupeKey,
      revision: 1,
      platform,
      account,
      externalPostId,
      title: (item.title || externalPostId).trim(),
      sourceWorkId: item.sourceWorkId?.trim() || undefined,
      sourceBaseRev: item.sourceBaseRev?.trim() || undefined,
      liveUrl: sanitizeHttpUrl(item.liveUrl),
      language: (item.language || 'zh-CN').trim(),
      format: (item.format || 'article').trim(),
      campaign: item.campaign?.trim() || undefined,
      template: item.template?.trim() || undefined,
      hookType: item.hookType?.trim() || undefined,
      trafficType: item.trafficType === 'paid' ? 'paid' : 'organic',
      publishedAtUtc,
      capturedAtUtc: parsedCap.utcIso,
      originalTimezone: tz,
      displayLocalTime: parsedCap.local.display,
      samplingSkewMinutes,
      window: normalizedWindow,
      metricDefinitionVersion,
      seriesBreak: Boolean(item.seriesBreak),
      backfill: Boolean(item.backfill),
      source,
      evidenceSummary: item.evidenceSummary?.trim() || undefined,
      authExpired: Boolean(item.authExpired),
      simulated: false,
      utm:
        item.utmSource || item.utmMedium || item.utmCampaign || item.utmContent
          ? {
              source: item.utmSource?.trim() || undefined,
              medium: item.utmMedium?.trim() || undefined,
              campaign: item.utmCampaign?.trim() || undefined,
              content: item.utmContent?.trim() || undefined,
            }
          : undefined,
      views: values.views,
      impressions: values.impressions,
      saves: values.saves,
      likes: values.likes,
      comments: values.comments,
      clicks: values.clicks,
      follows: values.follows,
      completions: values.completions,
      conversions: values.conversions,
      workHours: normalizeNumberOrNull(item.workHours),
      cost: normalizeNumberOrNull(item.cost),
      revenue: normalizeNumberOrNull(item.revenue),
      metricStatuses,
      importedAtUtc: batchImportedAtUtc,
    };

    const prev = latestByDedupeKey.get(dedupeKey);
    if (prev) {
      if (metricFingerprint(prev) === metricFingerprint(candidate)) {
        deduped += 1;
        continue;
      }
      candidate.revision = prev.revision + 1;
      candidate.revisionOf = prev.snapshotId;
      candidate.previousValues = {
        views: prev.views,
        impressions: prev.impressions,
        saves: prev.saves,
        likes: prev.likes,
        comments: prev.comments,
        clicks: prev.clicks,
        follows: prev.follows,
        completions: prev.completions,
        conversions: prev.conversions,
      };
      revised += 1;
    } else {
      imported += 1;
    }

    latestByDedupeKey.set(dedupeKey, candidate);
    written.push(candidate);
  }

  if (written.length > 0) {
    await appendJsonlBatch(filePath, written);
  }

  return {
    ok: errors.length === 0 || written.length > 0 || deduped > 0,
    imported,
    deduped,
    revised,
    blockedSimulated,
    filteredBotOrSelfTest,
    errors,
    snapshots: written,
  };
}

function deriveWindowMetrics(
  snap: StoredMetricSnapshot,
  prevSnap: StoredMetricSnapshot | null,
): DerivedWindowMetrics {
  const dict = PLATFORM_METRIC_DICTIONARY[snap.platform] || PLATFORM_METRIC_DICTIONARY.default;
  const saveDenom = dict.saveRateDenominator === 'views' ? snap.views : null;
  const saveRate =
    saveDenom !== null && saveDenom > 0 && snap.saves !== null ? snap.saves / saveDenom : null;

  const ctrDenom = dict.ctrDenominator === 'impressions' ? snap.impressions : null;
  const ctr =
    ctrDenom !== null && ctrDenom > 0 && snap.clicks !== null ? snap.clicks / ctrDenom : null;

  const actionParts = [snap.saves, snap.comments, snap.clicks, snap.likes].filter(
    (v): v is number => v !== null,
  );
  const eventCount = actionParts.length > 0 ? actionParts.reduce((a, b) => a + b, 0) : null;

  const viewsDeltaFromPrev =
    prevSnap && prevSnap.views !== null && snap.views !== null ? snap.views - prevSnap.views : null;
  const savesDeltaFromPrev =
    prevSnap && prevSnap.saves !== null && snap.saves !== null ? snap.saves - prevSnap.saves : null;

  const hasCostRevenue =
    snap.cost !== null && snap.cost > 0 && snap.revenue !== null;
  const roiStatus: 'not_available' | 'computed' = hasCostRevenue ? 'computed' : 'not_available';
  const roiDisplay = hasCostRevenue
    ? `${(((snap.revenue! - snap.cost!) / snap.cost!) * 100).toFixed(1)}%`
    : '缺成本收益，不标作 ROI';

  const effectiveActionsPerHour =
    snap.workHours !== null && snap.workHours > 0 && eventCount !== null
      ? Number((eventCount / snap.workHours).toFixed(2))
      : null;

  const missingFields: string[] = [];
  const unavailableFields: string[] = [];
  const zeroFields: string[] = [];
  for (const mk of METRIC_KEYS) {
    const st = snap.metricStatuses[mk];
    const val = snap[mk];
    if (st === 'unavailable') unavailableFields.push(mk);
    else if (st === 'missing' || val === null) missingFields.push(mk);
    else if (val === 0) zeroFields.push(mk);
  }

  return {
    window: snap.window,
    snapshot: snap,
    saveRate,
    saveRateDisplay: formatPct(saveRate),
    ctr,
    ctrDisplay: formatPct(ctr),
    eventCount,
    eventCountLabel: '事件数',
    viewsDeltaFromPrev,
    savesDeltaFromPrev,
    roiStatus,
    roiDisplay,
    effectiveActionsPerHour,
    missingFields,
    unavailableFields,
    zeroFields,
  };
}

export async function listLearningCards(workspaceDir: string): Promise<LearningCard[]> {
  const events = await readJsonl<LearningCard>(learningsPath(workspaceDir));
  const byId = new Map<string, LearningCard>();
  for (const ev of events) byId.set(ev.id, ev);
  return [...byId.values()].sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc));
}

export function isLearningCardExpired(card: LearningCard, nowMs = Date.now()): boolean {
  if (!card.expiresAt || !card.expiresAt.trim()) return false;
  const parsed = Date.parse(card.expiresAt);
  if (!Number.isFinite(parsed)) return false;
  return parsed < nowMs;
}

export async function getApplicableConfirmedLearnings(options: {
  workspaceDir: string;
  brandId?: string;
  projectId?: string;
  platform?: string;
  nowIso?: string;
}): Promise<LearningCard[]> {
  const cards = await listLearningCards(options.workspaceDir);
  const nowMs = options.nowIso ? Date.parse(options.nowIso) : Date.now();
  const targetBrand = options.brandId?.trim();
  const targetProject = options.projectId?.trim();
  const targetPlatform = options.platform?.trim().toLowerCase();
  return cards.filter((card) => {
    if (card.status !== 'confirmed') return false;
    if (card.counterEvidence.length > 0) return false;
    if (isLearningCardExpired(card, nowMs)) return false;
    if (card.brandId && card.brandId.trim()) {
      if (!targetBrand || card.brandId.trim() !== targetBrand) return false;
    }
    if (card.projectId && card.projectId.trim()) {
      if (!targetProject || card.projectId.trim() !== targetProject) return false;
    }
    if (targetPlatform && card.platform && card.platform.trim()) {
      if (card.platform.trim().toLowerCase() !== targetPlatform) return false;
    }
    return true;
  });
}

export async function createLearningCard(options: {
  workspaceDir: string;
  id?: string;
  conclusion: string;
  hypothesis: string;
  scope: string;
  brandId?: string;
  projectId?: string;
  sourcePostKey?: string;
  sampleSize?: number;
  baselineSaveRateDisplay?: string;
  expiresAt?: string;
  nextVariableTest: string;
  platform?: string;
  sourceWorkId?: string;
  supportingEvidence?: Array<Omit<LearningEvidenceRef, 'id' | 'addedAtUtc'>>;
}): Promise<LearningCard> {
  const now = new Date().toISOString();
  const card: LearningCard = {
    id: options.id || `learn_${crypto.randomUUID().slice(0, 10)}`,
    conclusion: options.conclusion.trim(),
    hypothesis: options.hypothesis.trim(),
    scope: options.scope.trim(),
    brandId: options.brandId?.trim() || undefined,
    projectId: options.projectId?.trim() || undefined,
    sourcePostKey: options.sourcePostKey?.trim() || undefined,
    sampleSize: typeof options.sampleSize === 'number' && Number.isFinite(options.sampleSize) ? options.sampleSize : undefined,
    baselineSaveRateDisplay: options.baselineSaveRateDisplay?.trim() || undefined,
    expiresAt: options.expiresAt?.trim() || undefined,
    nextVariableTest: options.nextVariableTest.trim(),
    platform: options.platform?.trim().toLowerCase() || undefined,
    sourceWorkId: options.sourceWorkId?.trim() || undefined,
    supportingEvidence: (options.supportingEvidence || []).map((ev) => ({
      ...ev,
      id: `ev_${crypto.randomUUID().slice(0, 8)}`,
      addedAtUtc: now,
    })),
    counterEvidence: [],
    status: 'proposed',
    createdAtUtc: now,
    updatedAtUtc: now,
  };
  await appendJsonl(learningsPath(options.workspaceDir), card);
  return card;
}

export async function confirmLearningCard(options: {
  workspaceDir: string;
  cardId: string;
  actor: string;
}): Promise<LearningCard | null> {
  const cards = await listLearningCards(options.workspaceDir);
  const existing = cards.find((c) => c.id === options.cardId);
  if (!existing) return null;
  const now = new Date().toISOString();
  const updated: LearningCard = {
    ...existing,
    status: 'confirmed',
    acceptedBy: options.actor.trim() || 'author',
    acceptedAtUtc: now,
    updatedAtUtc: now,
  };
  await appendJsonl(learningsPath(options.workspaceDir), updated);
  return updated;
}

export async function revokeLearningCard(options: {
  workspaceDir: string;
  cardId: string;
  actor: string;
  reason?: string;
}): Promise<LearningCard | null> {
  const cards = await listLearningCards(options.workspaceDir);
  const existing = cards.find((c) => c.id === options.cardId);
  if (!existing) return null;
  const now = new Date().toISOString();
  const updated: LearningCard = {
    ...existing,
    status: 'revoked',
    revokedBy: options.actor.trim() || 'author',
    revokedAtUtc: now,
    downgradeReason: options.reason?.trim() || '作者撤销',
    updatedAtUtc: now,
  };
  await appendJsonl(learningsPath(options.workspaceDir), updated);
  return updated;
}

export async function addLearningCounterEvidence(options: {
  workspaceDir: string;
  cardId: string;
  summary: string;
  postKey?: string;
  sourceWorkId?: string;
  archive?: boolean;
}): Promise<LearningCard | null> {
  const cards = await listLearningCards(options.workspaceDir);
  const existing = cards.find((c) => c.id === options.cardId);
  if (!existing) return null;
  const now = new Date().toISOString();
  const counter: LearningEvidenceRef = {
    id: `ce_${crypto.randomUUID().slice(0, 8)}`,
    summary: options.summary.trim(),
    postKey: options.postKey,
    sourceWorkId: options.sourceWorkId,
    addedAtUtc: now,
  };
  const updated: LearningCard = {
    ...existing,
    counterEvidence: [...existing.counterEvidence, counter],
    status: options.archive ? 'archived' : 'downgraded',
    downgradeReason: `新增反例：${options.summary.trim()}`,
    updatedAtUtc: now,
  };
  await appendJsonl(learningsPath(options.workspaceDir), updated);
  return updated;
}

export async function buildByoaInsightsDashboard(options: {
  workspaceDir: string;
  filters?: {
    platform?: string;
    account?: string;
    source?: string;
    window?: SnapshotWindow | 'all';
    cohortDays?: number;
  };
}): Promise<ByoaInsightsDashboard> {
  const absWs = path.resolve(options.workspaceDir);
  const f = options.filters || {};
  const snapFile = snapshotsPath(absWs);
  const learnFile = learningsPath(absWs);
  const fbFile = feedbackLogPath(absWs);
  const legacyFile = path.join(absWs, '.aimake', 'analytics', 'ledger.jsonl');
  const [snapSig, learnSig, fbSig, legacySig] = await Promise.all([
    fileStatSig(snapFile),
    fileStatSig(learnFile),
    fileStatSig(fbFile),
    fileStatSig(legacyFile),
  ]);
  const filterKey = `${f.platform || 'all'}|${f.account || 'all'}|${f.source || 'all'}|${f.window || 'all'}|${f.cohortDays ?? 90}`;
  const cacheKey = `${absWs}::${filterKey}`;
  const combinedSig = `${snapSig}|${learnSig}|${fbSig}|${legacySig}`;
  const cachedDash = DASHBOARD_CACHE.get(cacheKey);
  if (cachedDash && cachedDash.sig === combinedSig) {
    return cachedDash.dashboard;
  }

  const [allRaw, learnings, feedbackLog] = await Promise.all([
    readJsonl<StoredMetricSnapshot>(snapFile),
    listLearningCards(absWs),
    readJsonl<{
      fingerprint: string;
      title: string;
      targetWorkdeckDir: string;
      sentAtUtc: string;
    }>(fbFile),
  ]);

  // Dedupe revisions: keep latest revision per dedupeKey, count revisions
  const latestByDedupeKey = new Map<string, StoredMetricSnapshot>();
  let revisionCount = 0;
  for (const s of allRaw) {
    if (s.revision > 1) revisionCount += 1;
    const prev = latestByDedupeKey.get(s.dedupeKey);
    if (!prev || s.revision >= prev.revision) latestByDedupeKey.set(s.dedupeKey, s);
  }

  const simulationBlockedCount = allRaw.filter((s) => s.simulated).length;
  const importedLatest = [...latestByDedupeKey.values()].filter((s) => !s.simulated);
  const importedWorkWindowKeys = new Set<string>();
  for (const s of importedLatest) {
    if (s.sourceWorkId) {
      importedWorkWindowKeys.add(`${s.platform}::${s.sourceWorkId}::${s.window}`);
    }
  }

  // Merge legacy .aimake/analytics/ledger.jsonl entries (non-simulated only)
  let legacyRaw: Awaited<ReturnType<typeof readAnalyticsLedger>> = [];
  try {
    legacyRaw = await readAnalyticsLedger(absWs);
  } catch {
    legacyRaw = [];
  }
  const legacyMapped: StoredMetricSnapshot[] = [];
  for (const entry of legacyRaw) {
    if (entry.notes && /simulated|local_sandbox/i.test(entry.notes)) continue;
    const mappedWindow: SnapshotWindow | null =
      entry.window === 'T+24h'
        ? '24h'
        : entry.window === 'T+7d'
          ? '7d'
          : entry.window === 'T+30d'
            ? '30d'
            : null;
    if (!mappedWindow) continue;
    const platform = String(entry.channel || 'wechat').toLowerCase();
    // Skip legacy ledger row if an imported/manual snapshot already covers the same (platform, sourceWorkId, window)
    if (entry.contentId && importedWorkWindowKeys.has(`${platform}::${entry.contentId}::${mappedWindow}`)) {
      continue;
    }
    const account = 'legacy-ledger';
    const externalPostId = entry.jobId || entry.contentId || entry.key;
    const capturedAtUtc = entry.capturedAt && Number.isFinite(Date.parse(entry.capturedAt))
      ? new Date(entry.capturedAt).toISOString()
      : new Date().toISOString();
    legacyMapped.push({
      snapshotId: `legacy_${entry.key}`,
      dedupeKey: `legacy_${entry.key}`,
      revision: 1,
      platform,
      account,
      externalPostId,
      title: entry.contentId || entry.jobId || entry.key,
      sourceWorkId: entry.contentId || undefined,
      language: 'zh-CN',
      format: entry.template || 'article',
      template: entry.template,
      hookType: entry.hookStyle,
      trafficType: 'organic',
      capturedAtUtc,
      originalTimezone: 'Asia/Shanghai',
      displayLocalTime: capturedAtUtc,
      window: mappedWindow,
      metricDefinitionVersion: 'legacy-ledger-v1',
      seriesBreak: false,
      backfill: false,
      source: entry.source === 'manual' ? 'manual' : 'official_readonly',
      authExpired: false,
      simulated: false,
      views: Number.isFinite(entry.views) ? entry.views : null,
      impressions: null,
      saves: Number.isFinite(entry.saves) ? entry.saves : null,
      likes: Number.isFinite(entry.likes) ? entry.likes : null,
      comments: typeof entry.comments === 'number' ? entry.comments : null,
      clicks: typeof entry.clicks === 'number' ? entry.clicks : null,
      follows: null,
      completions: typeof entry.completionRate === 'number' ? entry.completionRate : null,
      conversions: null,
      workHours: null,
      cost: null,
      revenue: null,
      metricStatuses: {
        views: Number.isFinite(entry.views) ? 'ok' : 'missing',
        impressions: 'missing',
        saves: Number.isFinite(entry.saves) ? 'ok' : 'missing',
        likes: Number.isFinite(entry.likes) ? 'ok' : 'missing',
        comments: typeof entry.comments === 'number' ? 'ok' : 'missing',
        clicks: typeof entry.clicks === 'number' ? 'ok' : 'missing',
        follows: 'missing',
        completions: typeof entry.completionRate === 'number' ? 'ok' : 'missing',
        conversions: 'missing',
      },
      importedAtUtc: capturedAtUtc,
    });
  }

  // Cumulative rule: per (postKey, window), imported snapshots always take precedence over legacy ledger
  const bestByPostWindow = new Map<string, StoredMetricSnapshot>();
  for (const s of legacyMapped) {
    const postKey = `${s.platform}::${s.account}::${s.externalPostId}`;
    const pwKey = `${postKey}::${s.window}`;
    const cur = bestByPostWindow.get(pwKey);
    if (!cur || s.capturedAtUtc >= cur.capturedAtUtc) {
      bestByPostWindow.set(pwKey, s);
    }
  }
  for (const s of importedLatest) {
    const postKey = `${s.platform}::${s.account}::${s.externalPostId}`;
    const pwKey = `${postKey}::${s.window}`;
    const cur = bestByPostWindow.get(pwKey);
    if (
      !cur ||
      cur.metricDefinitionVersion === 'legacy-ledger-v1' ||
      s.capturedAtUtc > cur.capturedAtUtc ||
      (s.capturedAtUtc === cur.capturedAtUtc && s.importedAtUtc >= cur.importedAtUtc)
    ) {
      bestByPostWindow.set(pwKey, s);
    }
  }
  const postMap = new Map<string, PostInsightSeries>();

  for (const snap of bestByPostWindow.values()) {
    if (f.platform && f.platform !== 'all' && snap.platform !== f.platform.toLowerCase()) continue;
    if (f.account && f.account !== 'all' && snap.account !== f.account) continue;
    if (f.source && f.source !== 'all' && snap.source !== f.source) continue;
    if (f.window && f.window !== 'all' && snap.window !== f.window) continue;

    const postKey = `${snap.platform}::${snap.account}::${snap.externalPostId}`;
    let series = postMap.get(postKey);
    if (!series) {
      series = {
        postKey,
        platform: snap.platform,
        account: snap.account,
        externalPostId: snap.externalPostId,
        title: snap.title,
        sourceWorkId: snap.sourceWorkId,
        sourceBaseRev: snap.sourceBaseRev,
        liveUrl: snap.liveUrl,
        language: snap.language,
        format: snap.format,
        trafficType: snap.trafficType,
        windows: {},
        orderedPoints: [],
        seriesBreaks: [],
        backfillWindows: [],
        baselines: {},
      };
      postMap.set(postKey, series);
    }
    if (snap.seriesBreak && !series.seriesBreaks.includes(snap.window)) {
      series.seriesBreaks.push(snap.window);
    }
    if (snap.backfill && !series.backfillWindows.includes(snap.window)) {
      series.backfillWindows.push(snap.window);
    }
    if (!series.sourceWorkId && snap.sourceWorkId) series.sourceWorkId = snap.sourceWorkId;
    if (!series.sourceBaseRev && snap.sourceBaseRev) series.sourceBaseRev = snap.sourceBaseRev;
    if (!series.liveUrl && snap.liveUrl) series.liveUrl = snap.liveUrl;
    series.windows[snap.window] = deriveWindowMetrics(snap, null);
  }

  // Compute orderedPoints & deltas relative to previous window; break on seriesBreak or definition version change
  for (const series of postMap.values()) {
    let prevSnap: StoredMetricSnapshot | null = null;
    const pts: DerivedWindowMetrics[] = [];
    for (const w of WINDOW_ORDER) {
      const wm = series.windows[w];
      if (!wm) continue;
      const defChanged = Boolean(
        prevSnap && prevSnap.metricDefinitionVersion !== wm.snapshot.metricDefinitionVersion,
      );
      const isBreak = Boolean(wm.snapshot.seriesBreak || defChanged);
      const derived = deriveWindowMetrics(wm.snapshot, isBreak ? null : prevSnap);
      if (prevSnap && isBreak) {
        derived.seriesBreakFromPrev = true;
        derived.deltaBlockedReason = wm.snapshot.seriesBreak
          ? '口径已断开，不算跨口径增量'
          : `口径版本变更（${prevSnap.metricDefinitionVersion} → ${wm.snapshot.metricDefinitionVersion}），不算跨口径增量`;
      } else if (wm.snapshot.seriesBreak) {
        derived.seriesBreakFromPrev = true;
      }
      series.windows[w] = derived;
      pts.push(derived);
      prevSnap = wm.snapshot;
    }
    series.orderedPoints = pts;
  }

  // Cohort baselines across ALL latest snapshots within cohortDays (default 90d)
  // Pre-sort each cohort ONCE (O(M log M)) and compute exact leave-one-out median in O(log M)
  const cohortDays = f.cohortDays ?? 90;
  let maxRefMs = 0;
  const capturedMsCache = new Map<StoredMetricSnapshot, number>();
  for (const snap of bestByPostWindow.values()) {
    const ms = Date.parse(snap.capturedAtUtc) || 0;
    capturedMsCache.set(snap, ms);
    if (ms > maxRefMs) maxRefMs = ms;
  }
  const cutoffMs = maxRefMs > 0 ? maxRefMs - cohortDays * 86_400_000 : 0;

  const cohortGroups = new Map<string, { rates: number[]; memberRates: Map<string, number> }>();
  for (const snap of bestByPostWindow.values()) {
    if ((capturedMsCache.get(snap) || 0) < cutoffMs) continue;
    if (snap.seriesBreak) continue;
    const sr = computeSaveRateFast(snap);
    if (sr === null) continue;
    const cohortKey = `${snap.platform}|${snap.account}|${snap.language}|${snap.format}|${snap.trafficType}|${snap.window}|${snap.metricDefinitionVersion}`;
    let group = cohortGroups.get(cohortKey);
    if (!group) {
      group = { rates: [], memberRates: new Map<string, number>() };
      cohortGroups.set(cohortKey, group);
    }
    const pk = `${snap.platform}::${snap.account}::${snap.externalPostId}`;
    group.rates.push(sr);
    group.memberRates.set(pk, sr);
  }
  for (const group of cohortGroups.values()) {
    group.rates.sort((a, b) => a - b);
  }

  const baselines: CohortBaselineComparison[] = [];
  for (const series of postMap.values()) {
    for (const w of WINDOW_ORDER) {
      const wm = series.windows[w];
      if (!wm) continue;
      const cohortKey = `${series.platform}|${series.account}|${series.language}|${series.format}|${series.trafficType}|${w}|${wm.snapshot.metricDefinitionVersion}`;
      const group = cohortGroups.get(cohortKey);
      // Always exclude self from peer cohort baseline
      let sampleSize = 0;
      let medianRate: number | null = null;
      if (group) {
        const selfRate = group.memberRates.get(series.postKey);
        if (selfRate !== undefined) {
          sampleSize = group.rates.length - 1;
          medianRate = leaveOneOutMedian(group.rates, selfRate);
        } else {
          sampleSize = group.rates.length;
          medianRate = medianOfSorted(group.rates);
        }
      }
      const canRecommend = sampleSize >= 5 && wm.saveRate !== null && medianRate !== null && !wm.snapshot.seriesBreak;
      const diffPctPoints =
        sampleSize > 0 && wm.saveRate !== null && medianRate !== null && !wm.snapshot.seriesBreak
          ? Number(((wm.saveRate - medianRate) * 100).toFixed(1))
          : null;

      let diffDisplay = '不可算';
      if (wm.snapshot.seriesBreak) diffDisplay = '口径断开，不混入基线';
      else if (sampleSize === 0) diffDisplay = '暂无同类';
      else if (wm.saveRate === null) diffDisplay = '当前帖缺阅读分母，不可算';
      else if (diffPctPoints !== null) {
        const abs = Math.abs(diffPctPoints);
        const fmt = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
        diffDisplay =
          diffPctPoints > 0
            ? `高 ${fmt} 个百分点`
            : diffPctPoints < 0
              ? `低 ${fmt} 个百分点`
              : '与基线持平';
      }

      const verdict = wm.snapshot.seriesBreak
        ? '口径已断开，不与旧口径基线混算'
        : sampleSize === 0
          ? '暂无同类样本（不含本帖），仅描述当前帖表现'
          : !canRecommend
            ? sampleSize < 5
              ? `同类样本仅 ${sampleSize} 篇（< 5，不含本帖），仅作描述，不推荐资源调配或宣布赢家`
              : '指标缺测或不可算，仅作描述'
            : diffPctPoints !== null && diffPctPoints > 0
              ? `同类样本 ${sampleSize} 篇中位数 ${formatPct(medianRate)}，当前高 ${Math.abs(diffPctPoints)} 个百分点，可设计单变量验证`
              : `同类样本 ${sampleSize} 篇中位数 ${formatPct(medianRate)}，保持观察`;

      const comp: CohortBaselineComparison = {
        cohortKey,
        platform: series.platform,
        account: series.account,
        language: series.language,
        format: series.format,
        trafficType: series.trafficType,
        window: w,
        sampleSize,
        medianSaveRate: medianRate,
        medianSaveRateDisplay: sampleSize === 0 ? '暂无同类' : formatPct(medianRate),
        postSaveRate: wm.saveRate,
        postSaveRateDisplay: formatPct(wm.saveRate),
        diffPercentagePoints: diffPctPoints,
        diffDisplay,
        canRecommendAllocation: canRecommend,
        verdict,
      };
      series.baselines[w] = comp;
      baselines.push(comp);
    }
  }

  const posts = [...postMap.values()].sort((a, b) => a.postKey.localeCompare(b.postKey));
  const confirmedNextRoundLearnings = learnings.filter(
    (c) => c.status === 'confirmed' && c.counterEvidence.length === 0 && !isLearningCardExpired(c),
  );
  const sevenDayRates = posts
    .map((p) => p.windows['7d']?.saveRate)
    .filter((r): r is number => r !== null && r !== undefined && Number.isFinite(r));
  const sevenDayMedian = computeMedian(sevenDayRates);
  const best7dSummary = sevenDayRates.length > 0
    ? `7天中位收藏率 ${formatPct(sevenDayMedian)}（${sevenDayRates.length} 篇）`
    : '暂无 7 天完整样本';

  const filteredSampleCount = posts.reduce((sum, p) => sum + p.orderedPoints.length, 0);
  const dashboard: ByoaInsightsDashboard = {
    generatedAtUtc: new Date().toISOString(),
    timersEnabled: false,
    timerNotice: '默认不开启任何后台定时抓取或提醒任务',
    simulationBlockedCount,
    botOrSelfTestFilteredCount: 0,
    filtersApplied: f,
    totalSnapshots: bestByPostWindow.size,
    validPostCount: posts.length,
    sampleCount: filteredSampleCount,
    legacyLedgerCount: legacyMapped.length,
    importedCount: importedLatest.length,
    best7dSummary,
    revisionCount,
    posts,
    baselines,
    metricDictionary: PLATFORM_METRIC_DICTIONARY,
    learnings,
    confirmedNextRoundLearnings,
    feedbackLog,
    emptyNotice: posts.length === 0 ? '尚未导入任何非模拟流量快照。请通过手动粘贴或 CSV/JSON 导入真实数据。' : null,
  };
  if (DASHBOARD_CACHE.size >= 32) DASHBOARD_CACHE.clear();
  DASHBOARD_CACHE.set(cacheKey, { sig: combinedSig, dashboard });
  return dashboard;
}

function resolveExistingRealPath(targetPath: string): string {
  const abs = path.resolve(targetPath);
  if (fsSync.existsSync(abs)) {
    return fsSync.realpathSync(abs);
  }
  const parent = path.dirname(abs);
  if (parent === abs) return abs;
  return path.join(resolveExistingRealPath(parent), path.basename(abs));
}

function isStrictlyInside(child: string, parent: string): boolean {
  const rel = path.relative(parent, child);
  return Boolean(rel && !rel.startsWith('..') && !path.isAbsolute(rel));
}

export function validateIsolatedWorkdeckTarget(targetDir: string): {
  allowed: boolean;
  resolvedDir: string;
  reason: string;
} {
  const resolvedDir = resolveExistingRealPath(targetDir);
  const homeReal = resolveExistingRealPath(path.join(process.env.HOME || os.homedir(), 'Github', '.workdeck'));
  if (resolvedDir === homeReal || isStrictlyInside(resolvedDir, homeReal)) {
    return {
      allowed: false,
      resolvedDir,
      reason: '已拦截对真实 ~/Github/.workdeck 的写入；请使用隔离临时 WorkDeck 目录。',
    };
  }
  const allowedRoots = new Set<string>([
    resolveExistingRealPath(os.tmpdir()),
    resolveExistingRealPath('/tmp'),
    resolveExistingRealPath('/private/tmp'),
  ]);
  const customRoot = process.env.AIMAKE_ISOLATED_WORKDECK_ROOT?.trim();
  if (customRoot) {
    allowedRoots.add(resolveExistingRealPath(customRoot));
  }
  for (const root of allowedRoots) {
    if (isStrictlyInside(resolvedDir, root)) {
      return {
        allowed: true,
        resolvedDir,
        reason: '已校验为隔离临时目录。',
      };
    }
  }
  return {
    allowed: false,
    resolvedDir,
    reason: '仅允许写入系统临时目录（os.tmpdir() / /tmp）或授权 AIMAKE_ISOLATED_WORKDECK_ROOT 下的独立子目录，已回退为预览。',
  };
}

export async function submitTopicFeedbackToWorkdeck(options: {
  workspaceDir: string;
  title: string;
  hypothesis: string;
  platform?: string;
  sourceWorkId?: string;
  learningCardId?: string;
  targetWorkdeckDir?: string;
  workdeckBin?: string;
  actor?: string;
}): Promise<TopicFeedbackPreview> {
  const fingerprint = sha256(
    [
      options.title.trim().toLowerCase(),
      (options.platform || '').trim().toLowerCase(),
      options.hypothesis.trim().toLowerCase(),
      (options.sourceWorkId || '').trim(),
    ].join('|'),
  ).slice(0, 20);

  const body = `[BYOA-G 选题回流] ${options.title.trim()}\n假设：${options.hypothesis.trim()}\n指纹：${fingerprint}${options.platform ? `\n平台：${options.platform}` : ''}${options.sourceWorkId ? `\n来源作品：${options.sourceWorkId}` : ''}`;

  if (!options.targetWorkdeckDir || !options.targetWorkdeckDir.trim()) {
    return {
      fingerprint,
      title: options.title.trim(),
      body,
      platform: options.platform,
      sourceWorkId: options.sourceWorkId,
      learningCardId: options.learningCardId,
      mode: 'preview_only',
      reason: '未指定隔离临时 WorkDeck 目录，仅预览不写入任何真实选题库。',
    };
  }

  const check = validateIsolatedWorkdeckTarget(options.targetWorkdeckDir);
  if (!check.allowed) {
    return {
      fingerprint,
      title: options.title.trim(),
      body,
      platform: options.platform,
      sourceWorkId: options.sourceWorkId,
      learningCardId: options.learningCardId,
      mode: 'preview_only',
      targetWorkdeckDir: check.resolvedDir,
      reason: check.reason,
    };
  }
  const targetDir = check.resolvedDir;

  const logFile = feedbackLogPath(options.workspaceDir);
  const existing = await readJsonl<{
    fingerprint: string;
    title: string;
    targetWorkdeckDir: string;
    sentAtUtc: string;
  }>(logFile);
  if (existing.some((e) => e.fingerprint === fingerprint && e.targetWorkdeckDir === targetDir)) {
    return {
      fingerprint,
      title: options.title.trim(),
      body,
      platform: options.platform,
      sourceWorkId: options.sourceWorkId,
      learningCardId: options.learningCardId,
      mode: 'deduped',
      targetWorkdeckDir: targetDir,
      reason: '该选题指纹已写入目标隔离 WorkDeck，已幂等去重跳过。',
    };
  }

  const bin = options.workdeckBin || process.env.WORKDECK_BIN || '/opt/homebrew/bin/workdeck';
  const actor = options.actor || 'gemini';
  const { stdout } = await execFileAsync(bin, [
    '--dir',
    targetDir,
    'idea',
    'add',
    '--body',
    body,
    '--reporter',
    actor,
  ]);
  await appendJsonl(logFile, {
    fingerprint,
    title: options.title.trim(),
    targetWorkdeckDir: targetDir,
    sentAtUtc: new Date().toISOString(),
  });
  return {
    fingerprint,
    title: options.title.trim(),
    body,
    platform: options.platform,
    sourceWorkId: options.sourceWorkId,
    learningCardId: options.learningCardId,
    mode: 'written_isolated',
    targetWorkdeckDir: targetDir,
    reason: '已通过 WorkDeck CLI 写入隔离临时目录。',
    cliDetail: stdout.trim().slice(0, 400),
  };
}
