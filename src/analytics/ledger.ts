import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  parseJobChannels,
  readJobManifest,
  type JobChannel,
} from '../jobs/job-bus.js';

export type MetricWindow = 'T+24h' | 'T+72h' | 'T+7d' | 'T+30d' | 'manual';
export type MetricSource = 'api' | 'cdp_readonly' | 'manual';

export const VALID_METRIC_WINDOWS: readonly MetricWindow[] = [
  'T+24h',
  'T+72h',
  'T+7d',
  'T+30d',
  'manual',
] as const;

export const VALID_METRIC_SOURCES: readonly MetricSource[] = [
  'api',
  'cdp_readonly',
  'manual',
] as const;

export interface MetricConversions {
  siteVisits?: number;
  copyPromptClicks?: number;
  cliInstalls?: number;
  githubStars?: number;
}

export interface ChannelMetricSnapshot {
  capturedAt: string;
  /** Preserved for v1 Calm UI backward compatibility */
  recordedAt?: string;
  channel: JobChannel;
  window: MetricWindow;
  source: MetricSource;
  views: number;
  likes: number;
  saves: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  completionRate?: number;
  conversions?: MetricConversions;
  notes?: string;
}

export interface JobMetricsFileV2 {
  schemaVersion: 2;
  jobId: string;
  contentId: string;
  template: string;
  aspect: string;
  hookStyle?: string;
  updatedAt: string;
  snapshots: ChannelMetricSnapshot[];
}

export interface AnalyticsLedgerEntry {
  schemaVersion: 1;
  key: string;
  jobId: string;
  contentId: string;
  template: string;
  aspect: string;
  hookStyle?: string;
  channel: JobChannel;
  window: MetricWindow;
  source: MetricSource;
  capturedAt: string;
  views: number;
  likes: number;
  saves: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  completionRate?: number;
  conversions?: MetricConversions;
  notes?: string;
}

function toNonNegInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

function toOptionalNonNegInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}

function toOptionalRate(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1) return undefined;
  return Number(n.toFixed(4));
}

export function normalizeMetricWindow(raw?: string): MetricWindow {
  if (raw && (VALID_METRIC_WINDOWS as readonly string[]).includes(raw)) {
    return raw as MetricWindow;
  }
  return 'manual';
}

export function normalizeMetricSource(raw?: string): MetricSource {
  if (raw && (VALID_METRIC_SOURCES as readonly string[]).includes(raw)) {
    return raw as MetricSource;
  }
  return 'manual';
}

export function makeLedgerKey(jobId: string, channel: JobChannel, window: MetricWindow): string {
  return `${jobId}::${channel}::${window}`;
}

export function resolveWorkspaceRootForJob(jobDir: string, explicitWorkspaceDir?: string): string {
  if (explicitWorkspaceDir) return path.resolve(explicitWorkspaceDir);
  const absJob = path.resolve(jobDir);
  const parent = path.dirname(absJob);
  if (path.basename(parent) === 'jobs') {
    return path.dirname(parent);
  }
  return parent;
}

export function analyticsLedgerPath(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'analytics', 'ledger.jsonl');
}

function normalizeConversions(raw: unknown): MetricConversions | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: MetricConversions = {};
  const siteVisits = toOptionalNonNegInt(obj.siteVisits);
  const copyPromptClicks = toOptionalNonNegInt(obj.copyPromptClicks);
  const cliInstalls = toOptionalNonNegInt(obj.cliInstalls);
  const githubStars = toOptionalNonNegInt(obj.githubStars);
  if (siteVisits !== undefined) out.siteVisits = siteVisits;
  if (copyPromptClicks !== undefined) out.copyPromptClicks = copyPromptClicks;
  if (cliInstalls !== undefined) out.cliInstalls = cliInstalls;
  if (githubStars !== undefined) out.githubStars = githubStars;
  return Object.keys(out).length > 0 ? out : undefined;
}

export interface NormalizeMetricsFallback {
  jobId: string;
  contentId?: string;
  template?: string;
  aspect?: string;
  hookStyle?: string;
  defaultChannel?: JobChannel;
}

export function normalizeJobMetrics(
  raw: unknown,
  fallback: NormalizeMetricsFallback
): JobMetricsFileV2 {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};

  const jobId = typeof obj.jobId === 'string' && obj.jobId.trim() ? obj.jobId.trim() : fallback.jobId;
  const contentId =
    typeof obj.contentId === 'string' && obj.contentId.trim()
      ? obj.contentId.trim()
      : fallback.contentId || jobId;
  const template =
    typeof obj.template === 'string' && obj.template.trim()
      ? obj.template.trim()
      : fallback.template || 'unknown';
  const aspect =
    typeof obj.aspect === 'string' && obj.aspect.trim()
      ? obj.aspect.trim()
      : fallback.aspect || '3:4';
  const hookStyle =
    typeof obj.hookStyle === 'string' && obj.hookStyle.trim()
      ? obj.hookStyle.trim()
      : fallback.hookStyle;
  const defaultChannel = fallback.defaultChannel || 'xhs';

  const rawSnaps = Array.isArray(obj.snapshots) ? obj.snapshots : [];
  const snapshots: ChannelMetricSnapshot[] = [];

  for (const item of rawSnaps) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const s = item as Record<string, unknown>;
    const capturedAt =
      (typeof s.capturedAt === 'string' && s.capturedAt.trim()) ||
      (typeof s.recordedAt === 'string' && s.recordedAt.trim()) ||
      new Date().toISOString();
    const parsedChannel =
      typeof s.channel === 'string' ? parseJobChannels(s.channel)[0] : defaultChannel;
    const channel: JobChannel = parsedChannel || defaultChannel;
    const window = normalizeMetricWindow(typeof s.window === 'string' ? s.window : undefined);
    const source = normalizeMetricSource(typeof s.source === 'string' ? s.source : undefined);
    const comments = toOptionalNonNegInt(s.comments);
    const shares = toOptionalNonNegInt(s.shares);
    const clicks = toOptionalNonNegInt(s.clicks);
    const completionRate = toOptionalRate(s.completionRate);
    const conversions = normalizeConversions(s.conversions);
    const notes = typeof s.notes === 'string' && s.notes.trim() ? s.notes.trim() : undefined;

    snapshots.push({
      capturedAt,
      recordedAt: capturedAt,
      channel,
      window,
      source,
      views: toNonNegInt(s.views),
      likes: toNonNegInt(s.likes),
      saves: toNonNegInt(s.saves),
      ...(comments !== undefined ? { comments } : {}),
      ...(shares !== undefined ? { shares } : {}),
      ...(clicks !== undefined ? { clicks } : {}),
      ...(completionRate !== undefined ? { completionRate } : {}),
      ...(conversions ? { conversions } : {}),
      ...(notes ? { notes } : {}),
    });
  }

  return {
    schemaVersion: 2,
    jobId,
    contentId,
    template,
    aspect,
    ...(hookStyle ? { hookStyle } : {}),
    updatedAt:
      (typeof obj.updatedAt === 'string' && obj.updatedAt.trim()) ||
      snapshots.at(-1)?.capturedAt ||
      new Date().toISOString(),
    snapshots,
  };
}

export async function readJobMetrics(jobDir: string): Promise<JobMetricsFileV2 | null> {
  const absJob = path.resolve(jobDir);
  const metricsPath = path.join(absJob, 'analytics', 'metrics.json');
  let raw: string;
  try {
    raw = await fs.readFile(metricsPath, 'utf8');
  } catch {
    return null;
  }
  const manifest = await readJobManifest(absJob).catch(() => null);
  return normalizeJobMetrics(JSON.parse(raw), {
    jobId: manifest?.id || path.basename(absJob),
    template: manifest?.template,
    aspect: manifest?.aspect,
    defaultChannel: manifest?.channels?.[0] || 'xhs',
  });
}

async function atomicWriteFile(filePath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, content, 'utf8');
  try {
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
}

export async function upsertAnalyticsLedgerEntry(
  workspaceDir: string,
  entry: AnalyticsLedgerEntry
): Promise<{ ledgerPath: string; totalEntries: number; replaced: boolean }> {
  const ledgerFile = analyticsLedgerPath(workspaceDir);
  let existingLines: AnalyticsLedgerEntry[] = [];
  try {
    const raw = await fs.readFile(ledgerFile, 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as AnalyticsLedgerEntry;
        if (parsed && typeof parsed.key === 'string') {
          existingLines.push(parsed);
        }
      } catch {
        // skip malformed lines safely
      }
    }
  } catch {
    existingLines = [];
  }

  let replaced = false;
  const next: AnalyticsLedgerEntry[] = [];
  for (const item of existingLines) {
    if (item.key === entry.key) {
      if (!replaced) {
        next.push(entry);
        replaced = true;
      }
    } else {
      next.push(item);
    }
  }
  if (!replaced) {
    next.push(entry);
  }

  const serialized = next.map((row) => JSON.stringify(row)).join('\n') + '\n';
  await atomicWriteFile(ledgerFile, serialized);
  return {
    ledgerPath: ledgerFile,
    totalEntries: next.length,
    replaced,
  };
}

export interface LogJobMetricsInput {
  channel?: JobChannel;
  window?: MetricWindow;
  source?: MetricSource;
  views?: number;
  likes?: number;
  saves?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  completionRate?: number;
  conversions?: MetricConversions;
  hookStyle?: string;
  notes?: string;
  capturedAt?: string;
  workspaceDir?: string;
}

export interface LogJobMetricsResult {
  metricsPath: string;
  ledgerPath: string;
  metrics: JobMetricsFileV2;
  snapshot: ChannelMetricSnapshot;
  entry: AnalyticsLedgerEntry;
  ledgerTotalEntries: number;
  ledgerReplaced: boolean;
}

export async function logJobMetrics(
  jobDir: string,
  input: LogJobMetricsInput
): Promise<LogJobMetricsResult> {
  const absJob = path.resolve(jobDir);
  const manifest = await readJobManifest(absJob);
  const metricsPath = path.join(absJob, 'analytics', 'metrics.json');

  let existingRaw: unknown = null;
  try {
    existingRaw = JSON.parse(await fs.readFile(metricsPath, 'utf8'));
  } catch {
    existingRaw = null;
  }

  const normalized = normalizeJobMetrics(existingRaw, {
    jobId: manifest.id,
    contentId: manifest.id,
    template: manifest.template,
    aspect: manifest.aspect,
    hookStyle: input.hookStyle,
    defaultChannel: manifest.channels[0] || 'xhs',
  });

  if (input.hookStyle && input.hookStyle.trim()) {
    normalized.hookStyle = input.hookStyle.trim();
  }

  const channel: JobChannel = input.channel || manifest.channels[0] || 'xhs';
  const window = normalizeMetricWindow(input.window);
  const source = normalizeMetricSource(input.source);
  const capturedAt = input.capturedAt || new Date().toISOString();
  const conversions = normalizeConversions(input.conversions);
  const comments = toOptionalNonNegInt(input.comments);
  const shares = toOptionalNonNegInt(input.shares);
  const clicks = toOptionalNonNegInt(input.clicks);
  const completionRate = toOptionalRate(input.completionRate);
  const notes = input.notes?.trim() ? input.notes.trim() : undefined;

  const snapshot: ChannelMetricSnapshot = {
    capturedAt,
    recordedAt: capturedAt,
    channel,
    window,
    source,
    views: toNonNegInt(input.views),
    likes: toNonNegInt(input.likes),
    saves: toNonNegInt(input.saves),
    ...(comments !== undefined ? { comments } : {}),
    ...(shares !== undefined ? { shares } : {}),
    ...(clicks !== undefined ? { clicks } : {}),
    ...(completionRate !== undefined ? { completionRate } : {}),
    ...(conversions ? { conversions } : {}),
    ...(notes ? { notes } : {}),
  };

  normalized.snapshots.push(snapshot);
  normalized.updatedAt = capturedAt;

  await atomicWriteFile(metricsPath, `${JSON.stringify(normalized, null, 2)}\n`);

  const entry: AnalyticsLedgerEntry = {
    schemaVersion: 1,
    key: makeLedgerKey(normalized.jobId, channel, window),
    jobId: normalized.jobId,
    contentId: normalized.contentId,
    template: normalized.template,
    aspect: normalized.aspect,
    ...(normalized.hookStyle ? { hookStyle: normalized.hookStyle } : {}),
    channel,
    window,
    source,
    capturedAt,
    views: snapshot.views,
    likes: snapshot.likes,
    saves: snapshot.saves,
    ...(comments !== undefined ? { comments } : {}),
    ...(shares !== undefined ? { shares } : {}),
    ...(clicks !== undefined ? { clicks } : {}),
    ...(completionRate !== undefined ? { completionRate } : {}),
    ...(conversions ? { conversions } : {}),
    ...(notes ? { notes } : {}),
  };

  const wsRoot = resolveWorkspaceRootForJob(absJob, input.workspaceDir);
  const ledgerRes = await upsertAnalyticsLedgerEntry(wsRoot, entry);

  return {
    metricsPath,
    ledgerPath: ledgerRes.ledgerPath,
    metrics: normalized,
    snapshot,
    entry,
    ledgerTotalEntries: ledgerRes.totalEntries,
    ledgerReplaced: ledgerRes.replaced,
  };
}

export interface ReadLedgerFilters {
  channel?: JobChannel;
  jobId?: string;
  template?: string;
  since?: string;
  limit?: number;
  now?: Date;
}

function parseSinceTimestamp(since: string, now: Date): number | null {
  const trimmed = since.trim();
  const relMatch = /^(\d+)([dhm])$/i.exec(trimmed);
  if (relMatch) {
    const amount = Number(relMatch[1]);
    const unit = relMatch[2].toLowerCase();
    const mult = unit === 'd' ? 86_400_000 : unit === 'h' ? 3_600_000 : 60_000;
    return now.getTime() - amount * mult;
  }
  const ts = Date.parse(trimmed);
  return Number.isFinite(ts) ? ts : null;
}

export async function readAnalyticsLedger(
  workspaceDir: string,
  filters: ReadLedgerFilters = {}
): Promise<AnalyticsLedgerEntry[]> {
  const ledgerFile = analyticsLedgerPath(workspaceDir);
  let raw: string;
  try {
    raw = await fs.readFile(ledgerFile, 'utf8');
  } catch {
    return [];
  }

  const now = filters.now ?? new Date();
  const sinceTs = filters.since ? parseSinceTimestamp(filters.since, now) : null;
  const entries: AnalyticsLedgerEntry[] = [];

  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as AnalyticsLedgerEntry;
      if (!parsed || typeof parsed.jobId !== 'string') continue;
      if (filters.channel && parsed.channel !== filters.channel) continue;
      if (filters.jobId && parsed.jobId !== filters.jobId) continue;
      if (filters.template && parsed.template !== filters.template) continue;
      if (sinceTs !== null) {
        const entryTs = Date.parse(parsed.capturedAt);
        if (!Number.isFinite(entryTs) || entryTs < sinceTs) continue;
      }
      entries.push(parsed);
    } catch {
      // ignore malformed line
    }
  }

  entries.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
  if (filters.limit && filters.limit > 0) {
    return entries.slice(0, filters.limit);
  }
  return entries;
}
