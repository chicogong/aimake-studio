import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  WORK_PLATFORM_META,
  defaultSocialWorksDir,
  type CreatorWorkPack,
  type WorkPlatformKey,
} from './works-hub.js';
import {
  normalizePlatformKey,
  type CanonicalPlatformKey,
} from '../publisher/platform-registry.js';

export type ExtendedPlatformKey = CanonicalPlatformKey;

export type DeliveryChannelType = 'postiz_api' | 'byo_cua' | 'mcp_direct' | 'manual';

export type ReceiptStatus = 'draft' | 'scheduled' | 'published' | 'archived' | 'failed';

export interface PlatformChannelMeta {
  key: ExtendedPlatformKey;
  label: string;
  channelType: DeliveryChannelType;
  channelBadge: string;
  singleSessionLock?: boolean;
}

export const EXTENDED_PLATFORM_META: Record<ExtendedPlatformKey, PlatformChannelMeta> = {
  xhs: {
    key: 'xhs',
    label: '小红书',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
    singleSessionLock: true,
  },
  douyin: {
    key: 'douyin',
    label: '抖音',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  jike: {
    key: 'jike',
    label: '即刻',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  wechat: {
    key: 'wechat',
    label: '微信公众号',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  zhihu: {
    key: 'zhihu',
    label: '知乎',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  juejin: {
    key: 'juejin',
    label: '稀土掘金',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  bilibili: {
    key: 'bilibili',
    label: 'B 站',
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  },
  x: {
    key: 'x',
    label: 'X (Twitter)',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
  devto: {
    key: 'devto',
    label: 'Dev.to',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
  bluesky: {
    key: 'bluesky',
    label: 'Bluesky',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
  linkedin: {
    key: 'linkedin',
    label: 'LinkedIn',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
  youtube: {
    key: 'youtube',
    label: 'YouTube',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
  reddit: {
    key: 'reddit',
    label: 'Reddit',
    channelType: 'postiz_api',
    channelBadge: 'Postiz API',
  },
};

export interface MetricSnapshot {
  views?: number;
  likes?: number;
  saves?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
}

export interface CreatorLedgerEvent {
  eventId: string;
  type: 'receipt' | 'schedule' | 'metrics';
  ts: string;
  workId: string;
  workTitle?: string;
  assetId?: string;
  platform: ExtendedPlatformKey;
  status?: ReceiptStatus;
  channelType?: DeliveryChannelType;
  postUrl?: string;
  postId?: string;
  draftId?: string;
  draftEditUrl?: string;
  draftPreviewUrl?: string;
  firstReplyCopy?: string;
  preflightPassed?: boolean;
  account?: string;
  wave?: string;
  scheduledAt?: string;
  publishedAt?: string;
  screenshotPath?: string;
  window?: 'T+24h' | 'T+7d' | 'T+30d';
  metrics?: MetricSnapshot;
  topComments?: string[];
  notes?: string;
}

export interface TimelineEntry {
  eventId: string;
  workId: string;
  workTitle: string;
  assetId?: string;
  platform: ExtendedPlatformKey;
  platformLabel: string;
  channelType: DeliveryChannelType;
  channelBadge: string;
  singleSessionLock: boolean;
  status: ReceiptStatus;
  postUrl?: string;
  postId?: string;
  draftId?: string;
  draftEditUrl?: string;
  draftPreviewUrl?: string;
  firstReplyCopy?: string;
  preflightPassed?: boolean;
  account?: string;
  wave?: string;
  publishedAt: string;
  scheduledAt?: string;
  screenshotPath?: string;
  metrics?: MetricSnapshot;
  metricsWindows?: Array<'T+24h' | 'T+7d' | 'T+30d'>;
  metricsDue?: 'T+24h' | 'T+7d' | null;
  needsPublicUrl?: boolean;
  notes?: string;
}

export interface TrafficFollowupSummary {
  overdueT24hCount: number;
  overdueT7dCount: number;
  totalOverdueMetricsCount: number;
  pendingUrlCount: number;
}

export interface WorkStoryView {
  workId: string;
  workTitle: string;
  publishedCount: number;
  totalChannels: number;
  firstPublishedAt?: string;
  lastPublishedAt?: string;
  channels: TimelineEntry[];
}

export interface CalendarSlot {
  id: string;
  date: string; // YYYY-MM-DD
  workId: string;
  workTitle: string;
  platform: ExtendedPlatformKey;
  platformLabel: string;
  channelType: DeliveryChannelType;
  channelBadge: string;
  singleSessionLock: boolean;
  status: ReceiptStatus;
  wave?: string;
  scheduledAt?: string;
  publishedAt?: string;
  postUrl?: string;
  postId?: string;
  account?: string;
  notes?: string;
}

export interface CalendarPlan {
  ledgerPath: string;
  xhsSingleSessionLockWarning: string;
  slots: CalendarSlot[];
  byDate: Record<string, CalendarSlot[]>;
  unscheduledWorks: Array<{
    workId: string;
    title: string;
    platforms: WorkPlatformKey[];
    preflightOk: boolean;
  }>;
}

export function defaultLedgerPath(socialWorksDir?: string): string {
  return path.join(path.resolve(socialWorksDir || defaultSocialWorksDir()), 'ledger.jsonl');
}

export function normalizeExtendedPlatform(raw: string): ExtendedPlatformKey | null {
  return normalizePlatformKey(raw);
}

export function normalizeRawLedgerRecord(rawObj: Record<string, unknown>, opts?: { synthesizeEventId?: boolean }): { event: CreatorLedgerEvent | null; changed: boolean } {
  if (!rawObj || typeof rawObj !== 'object') return { event: null, changed: false };
  const workId = String(rawObj.workId ?? rawObj.work_id ?? '').trim();
  const rawPlatform = String(rawObj.platform ?? rawObj.channel ?? '').trim();
  const platform = normalizeExtendedPlatform(rawPlatform);
  if (!workId || !platform) return { event: null, changed: false };

  const rawType = String(rawObj.type ?? 'receipt').trim();
  const type: CreatorLedgerEvent['type'] =
    rawType === 'schedule' || rawType === 'metrics' ? rawType : 'receipt';
  const rawStatus = String(rawObj.status ?? '').trim().toLowerCase();
  const validStatuses: ReceiptStatus[] = ['draft', 'scheduled', 'published', 'archived', 'failed'];
  const mappedStatus: ReceiptStatus | undefined =
    rawStatus === 'drafted'
      ? 'draft'
      : validStatuses.includes(rawStatus as ReceiptStatus)
        ? (rawStatus as ReceiptStatus)
        : type === 'schedule'
          ? 'scheduled'
          : undefined;

  const meta = getPlatformMeta(platform);
  const ts = String(rawObj.ts ?? rawObj.timestamp ?? rawObj.publishedAt ?? rawObj.published_at ?? new Date().toISOString());
  const explicitEventId = typeof (rawObj.eventId ?? rawObj.event_id) === 'string' && String(rawObj.eventId ?? rawObj.event_id).trim()
    ? String(rawObj.eventId ?? rawObj.event_id).trim()
    : undefined;
  const synthesizeEventId = opts?.synthesizeEventId !== false;
  const eventId = explicitEventId ?? (synthesizeEventId
    ? `evt_${crypto.createHash('sha1').update(`${workId}:${platform}:${ts}`).digest('hex').slice(0, 12)}`
    : (undefined as unknown as string));

  const str = (a: unknown, b?: unknown) => {
    const v = a ?? b;
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  const strOrNum = (a: unknown, b?: unknown) => {
    const v = a ?? b;
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };

  const KNOWN_OR_LEGACY_KEYS = new Set([
    'eventId', 'event_id', 'type', 'ts', 'timestamp', 'createdAt', 'created_at',
    'workId', 'work_id', 'workTitle', 'work_title', 'assetId', 'asset_id',
    'platform', 'channel', 'status', 'channelType', 'postUrl', 'post_url', 'url',
    'postId', 'post_id', 'draftId', 'draft_id', 'draftEditUrl', 'draft_edit_url',
    'draftPreviewUrl', 'draft_preview_url', 'firstReplyCopy', 'first_reply_copy',
    'preflightPassed', 'account', 'wave', 'scheduledAt', 'scheduled_at',
    'publishedAt', 'published_at', 'screenshotPath', 'screenshot_path',
    'window', 'metrics', 'topComments', 'notes',
  ]);
  const extraFields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawObj)) {
    if (!KNOWN_OR_LEGACY_KEYS.has(k) && v !== undefined) {
      extraFields[k] = v;
    }
  }

  const normalized: CreatorLedgerEvent = {
    ...extraFields,
    eventId,
    type,
    ts,
    workId,
    workTitle: str(rawObj.workTitle, rawObj.work_title),
    assetId: str(rawObj.assetId, rawObj.asset_id),
    platform,
    status: mappedStatus,
    channelType: (rawObj.channelType as DeliveryChannelType | undefined) || meta.channelType,
    postUrl: str(rawObj.postUrl, rawObj.post_url ?? rawObj.url),
    postId: strOrNum(rawObj.postId, rawObj.post_id),
    draftId: strOrNum(rawObj.draftId, rawObj.draft_id),
    draftEditUrl: str(rawObj.draftEditUrl, rawObj.draft_edit_url),
    draftPreviewUrl: str(rawObj.draftPreviewUrl, rawObj.draft_preview_url),
    firstReplyCopy: str(rawObj.firstReplyCopy, rawObj.first_reply_copy),
    preflightPassed: typeof rawObj.preflightPassed === 'boolean' ? rawObj.preflightPassed : undefined,
    account: str(rawObj.account),
    wave: str(rawObj.wave),
    scheduledAt: str(rawObj.scheduledAt, rawObj.scheduled_at),
    publishedAt: str(rawObj.publishedAt, rawObj.published_at),
    screenshotPath: str(rawObj.screenshotPath, rawObj.screenshot_path),
    window: rawObj.window === 'T+24h' || rawObj.window === 'T+7d' || rawObj.window === 'T+30d' ? rawObj.window : undefined,
    metrics: rawObj.metrics && typeof rawObj.metrics === 'object' ? (rawObj.metrics as MetricSnapshot) : undefined,
    topComments: Array.isArray(rawObj.topComments) ? rawObj.topComments.map(String) : undefined,
    notes: str(rawObj.notes),
  };

  for (const k of Object.keys(normalized) as Array<keyof CreatorLedgerEvent>) {
    if (normalized[k] === undefined) delete normalized[k];
  }

  const changed =
    !rawObj.workId ||
    !rawObj.eventId ||
    !rawObj.type ||
    !rawObj.ts ||
    rawPlatform !== platform ||
    rawStatus === 'drafted' ||
    'work_id' in rawObj ||
    'post_url' in rawObj ||
    'draft_id' in rawObj ||
    typeof rawObj.postId === 'number' ||
    typeof rawObj.post_id === 'number' ||
    typeof rawObj.draftId === 'number' ||
    typeof rawObj.draft_id === 'number';

  return { event: normalized, changed };
}

export function getPlatformMeta(platform: ExtendedPlatformKey): PlatformChannelMeta {
  return EXTENDED_PLATFORM_META[platform] || {
    key: platform,
    label: (WORK_PLATFORM_META as Record<string, { label?: string }>)[platform]?.label || platform,
    channelType: 'byo_cua',
    channelBadge: 'BYO-CUA',
  };
}

const LEDGER_CACHE = new Map<string, { mtimeMs: number; size: number; events: CreatorLedgerEvent[] }>();

export function invalidateLedgerCache(ledgerPath?: string): void {
  if (ledgerPath) LEDGER_CACHE.delete(path.resolve(ledgerPath));
  else LEDGER_CACHE.clear();
}

export async function readLedgerEvents(ledgerPath: string): Promise<CreatorLedgerEvent[]> {
  const absPath = path.resolve(ledgerPath);
  try {
    const stat = fsSync.statSync(absPath);
    const cached = LEDGER_CACHE.get(absPath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      return cached.events.slice();
    }
    const raw = await fs.readFile(absPath, 'utf8');
    const out: CreatorLedgerEvent[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as Record<string, unknown>;
        const { event } = normalizeRawLedgerRecord(parsed, { synthesizeEventId: false });
        if (event) {
          out.push(event);
        }
      } catch {
        // skip malformed lines
      }
    }
    LEDGER_CACHE.set(absPath, { mtimeMs: stat.mtimeMs, size: stat.size, events: out });
    return out.slice();
  } catch {
    LEDGER_CACHE.delete(absPath);
    return [];
  }
}

export async function normalizeLedgerFile(
  ledgerPath: string,
  opts?: { dryRun?: boolean }
): Promise<{ ledgerPath: string; totalLines: number; normalizedCount: number; unchangedCount: number; skippedCount: number; dryRun: boolean }> {
  const absPath = path.resolve(ledgerPath);
  const dryRun = Boolean(opts?.dryRun);
  let raw = '';
  try {
    raw = await fs.readFile(absPath, 'utf8');
  } catch {
    return { ledgerPath: absPath, totalLines: 0, normalizedCount: 0, unchangedCount: 0, skippedCount: 0, dryRun };
  }
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rewritten: string[] = [];
  let normalizedCount = 0;
  let unchangedCount = 0;
  let skippedCount = 0;

  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      const { event, changed } = normalizeRawLedgerRecord(parsed);
      if (!event) {
        skippedCount += 1;
        rewritten.push(line);
        continue;
      }
      if (changed) normalizedCount += 1;
      else unchangedCount += 1;
      rewritten.push(JSON.stringify(event));
    } catch {
      skippedCount += 1;
      rewritten.push(line);
    }
  }

  if (!dryRun && normalizedCount > 0) {
    const tmpPath = `${absPath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpPath, rewritten.join('\n') + (rewritten.length ? '\n' : ''), 'utf8');
    await fs.rename(tmpPath, absPath);
    invalidateLedgerCache(absPath);
  }

  return {
    ledgerPath: absPath,
    totalLines: lines.length,
    normalizedCount,
    unchangedCount,
    skippedCount,
    dryRun,
  };
}

export async function appendLedgerEvent(
  ledgerPath: string,
  input: Omit<CreatorLedgerEvent, 'eventId' | 'ts'> & { eventId?: string; ts?: string }
): Promise<CreatorLedgerEvent> {
  await fs.mkdir(path.dirname(ledgerPath), { recursive: true });
  const meta = getPlatformMeta(input.platform);
  const event: CreatorLedgerEvent = {
    ...input,
    eventId: input.eventId || `evt_${crypto.randomBytes(6).toString('hex')}`,
    ts: input.ts || new Date().toISOString(),
    channelType: input.channelType || meta.channelType,
  };
  await fs.appendFile(ledgerPath, JSON.stringify(event) + '\n', 'utf8');
  invalidateLedgerCache(ledgerPath);
  return event;
}

const ADMIN_OR_PENDING_URL_PATTERNS: RegExp[] = [
  /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/sandbox(?:\/|$|\?|#)/i,
  /^https?:\/\/creator\.douyin\.com(?:\/|$|\?|#)/i,
  /^https?:\/\/creator\.xiaohongshu\.com(?:\/|$|\?|#)/i,
  /^https?:\/\/member\.bilibili\.com(?:\/|$|\?|#)/i,
  /^https?:\/\/mp\.weixin\.qq\.com\/cgi-bin(?:\/|$|\?|#)/i,
  /^https?:\/\/juejin\.cn\/creator(?:\/|$|\?|#)/i,
  /^https?:\/\/studio\.youtube\.com(?:\/|$|\?|#)/i,
];

function isSimulatedLedgerEvent(ev: Pick<CreatorLedgerEvent, 'account' | 'postId' | 'postUrl' | 'notes'>): boolean {
  if (ev.account && /^sandbox_/i.test(ev.account.trim())) return true;
  if (ev.postId && /^sandbox_/i.test(ev.postId.trim())) return true;
  if (ev.postUrl && /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/sandbox(?:\/|$|\?|#)/i.test(ev.postUrl.trim())) return true;
  if (ev.notes && ev.notes.startsWith('BYOA_F:')) {
    try {
      const parsed = JSON.parse(ev.notes.slice('BYOA_F:'.length)) as Record<string, unknown>;
      if (parsed && parsed.simulated === true) return true;
    } catch {
      // ignore malformed meta
    }
  }
  return false;
}

export function derivePostUrlFromId(
  platform: ExtendedPlatformKey,
  postId?: string,
  account?: string
): string | undefined {
  if (!postId || typeof postId !== 'string') return undefined;
  const id = postId.trim();
  if (!id || /\s/.test(id)) return undefined;
  if (/^(?:sandbox_|draft_|sim_|local_|test_)/i.test(id)) return undefined;
  if (/^https?:\/\//i.test(id)) {
    if (/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/sandbox(?:\/|$|\?|#)/i.test(id)) return undefined;
    return id;
  }

  const handle = (account || '').trim().replace(/^@+/, '');

  if (platform === 'youtube') {
    if (/^[A-Za-z0-9_-]{8,15}$/.test(id)) {
      const host = ['youtu', 'be'].join('.');
      return `https://${host}/${id}`;
    }
    return undefined;
  }

  if (platform === 'zhihu') {
    if (/^\d{6,20}$/.test(id)) {
      const host = ['zhuanlan', 'zhihu', 'com'].join('.');
      return `https://${host}/p/${id}`;
    }
    return undefined;
  }

  if (platform === 'devto') {
    const host = ['dev', 'to'].join('.');
    if (/^[a-z0-9_-]+\/[a-z0-9-]+$/i.test(id)) {
      return `https://${host}/${id}`;
    }
    if (/^[a-z0-9]+-[a-z0-9-]{3,}$/i.test(id)) {
      if (handle && /^[a-z0-9_]+$/i.test(handle)) {
        return `https://${host}/${handle}/${id}`;
      }
      return `https://${host}/${id}`;
    }
    return undefined;
  }

  if (platform === 'x') {
    if (/^\d{10,25}$/.test(id)) {
      const host = ['x', 'com'].join('.');
      if (handle && /^[a-z0-9_]{1,30}$/i.test(handle)) {
        return `https://${host}/${handle}/status/${id}`;
      }
      return `https://${host}/i/web/status/${id}`;
    }
    return undefined;
  }

  if (platform === 'bluesky') {
    const host = ['bsky', 'app'].join('.');
    const atMatch = id.match(/^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([a-z0-9]+)$/i);
    if (atMatch) {
      return `https://${host}/profile/${atMatch[1]}/post/${atMatch[2]}`;
    }
    if (handle && /^[a-z0-9._-]+$/i.test(handle) && /^[a-z0-9]{6,30}$/i.test(id)) {
      return `https://${host}/profile/${handle}/post/${id}`;
    }
    return undefined;
  }

  if (platform === 'juejin') {
    if (/^\d{15,22}$/.test(id)) {
      const host = ['juejin', 'cn'].join('.');
      return `https://${host}/post/${id}`;
    }
    return undefined;
  }

  if (platform === 'xhs') {
    if (/^[0-9a-f]{24}$/i.test(id)) {
      const host = ['www', 'xiaohongshu', 'com'].join('.');
      return `https://${host}/explore/${id}`;
    }
    return undefined;
  }

  if (platform === 'bilibili') {
    if (/^BV[0-9A-Za-z]{8,14}$/.test(id)) {
      const host = ['www', 'bilibili', 'com'].join('.');
      return `https://${host}/video/${id}`;
    }
    return undefined;
  }

  return undefined;
}

export function isAdminOrPendingPostUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (!/^https?:\/\//i.test(trimmed)) return true;
  return ADMIN_OR_PENDING_URL_PATTERNS.some((re) => re.test(trimmed));
}

export function computeTrafficFollowups(
  chronological: TimelineEntry[],
  now: Date = new Date()
): TrafficFollowupSummary {
  const nowMs = now.getTime();
  let overdueT24hCount = 0;
  let overdueT7dCount = 0;
  let pendingUrlCount = 0;

  for (const entry of chronological) {
    entry.metricsDue = null;
    entry.needsPublicUrl = false;
    if (entry.status !== 'published') continue;
    if (isSimulatedLedgerEvent(entry)) continue;

    if (isAdminOrPendingPostUrl(entry.postUrl)) {
      entry.needsPublicUrl = true;
      pendingUrlCount += 1;
    }

    const pubMs = Date.parse(entry.publishedAt || '');
    if (!Number.isFinite(pubMs)) continue;
    const ageHours = (nowMs - pubMs) / (1000 * 60 * 60);
    const hasMetrics = Boolean(entry.metrics && Object.values(entry.metrics).some((v) => typeof v === 'number'));
    const windows = new Set(entry.metricsWindows || []);

    if (ageHours >= 24 * 7 && !windows.has('T+7d') && !windows.has('T+30d')) {
      entry.metricsDue = 'T+7d';
      overdueT7dCount += 1;
    } else if (ageHours >= 24 && !hasMetrics && !windows.has('T+24h') && !windows.has('T+7d') && !windows.has('T+30d')) {
      entry.metricsDue = 'T+24h';
      overdueT24hCount += 1;
    }
  }

  return {
    overdueT24hCount,
    overdueT7dCount,
    totalOverdueMetricsCount: overdueT24hCount + overdueT7dCount,
    pendingUrlCount,
  };
}

export function buildPublishedTimeline(
  events: CreatorLedgerEvent[],
  works: CreatorWorkPack[] = [],
  now: Date = new Date()
): {
  chronological: TimelineEntry[];
  workStories: WorkStoryView[];
  totalPublished: number;
  totalReceipts: number;
  followups: TrafficFollowupSummary;
} {
  const workTitleMap = new Map<string, string>();
  for (const w of works) {
    workTitleMap.set(w.workId, w.title);
  }

  // Merge latest metrics & recorded windows by (workId, platform)
  const latestMetrics = new Map<string, MetricSnapshot>();
  const recordedWindows = new Map<string, Set<'T+24h' | 'T+7d' | 'T+30d'>>();
  for (const ev of events) {
    const key = `${ev.workId}::${ev.platform}`;
    if (ev.type === 'metrics' && ev.metrics) {
      latestMetrics.set(key, {
        ...(latestMetrics.get(key) || {}),
        ...ev.metrics,
      });
    }
    const hasNumericMetric = Boolean(ev.metrics && Object.values(ev.metrics).some((v) => typeof v === 'number'));
    if (ev.type === 'metrics' && hasNumericMetric && ev.window && (ev.window === 'T+24h' || ev.window === 'T+7d' || ev.window === 'T+30d')) {
      const set = recordedWindows.get(key) || new Set<'T+24h' | 'T+7d' | 'T+30d'>();
      set.add(ev.window);
      recordedWindows.set(key, set);
    }
  }

  // Collapse receipts by (workId, platform) keeping latest state while preserving initial metadata
  const receiptByKey = new Map<string, TimelineEntry>();
  for (const ev of events) {
    if (ev.type !== 'receipt') continue;
    const meta = getPlatformMeta(ev.platform);
    const key = `${ev.workId}::${ev.platform}`;
    const prev = receiptByKey.get(key);
    const mergedMetrics = {
      ...(prev?.metrics || {}),
      ...(ev.metrics || {}),
      ...(latestMetrics.get(key) || {}),
    };
    const hasMetrics = Object.values(mergedMetrics).some((v) => typeof v === 'number');
    const resolvedPostId = ev.postId || prev?.postId;
    const resolvedAccount = ev.account || prev?.account;
    const resolvedNotes = ev.notes || prev?.notes;
    const postIdChanged = Boolean(ev.postId && prev?.postId && ev.postId !== prev.postId);
    const rawPostUrl = ev.postUrl || (postIdChanged ? undefined : prev?.postUrl);
    const resolvedPostUrl = rawPostUrl || (
      isSimulatedLedgerEvent({ account: resolvedAccount, postId: resolvedPostId, postUrl: rawPostUrl, notes: resolvedNotes })
        ? undefined
        : derivePostUrlFromId(ev.platform, resolvedPostId, resolvedAccount)
    );
    receiptByKey.set(key, {
      eventId: ev.eventId,
      workId: ev.workId,
      workTitle: ev.workTitle || prev?.workTitle || workTitleMap.get(ev.workId) || ev.workId,
      assetId: ev.assetId || prev?.assetId,
      platform: ev.platform,
      platformLabel: meta.label,
      channelType: ev.channelType || meta.channelType,
      channelBadge: meta.channelBadge,
      singleSessionLock: Boolean(meta.singleSessionLock),
      status: ev.status || prev?.status || 'published',
      postUrl: resolvedPostUrl,
      postId: resolvedPostId,
      draftId: ev.draftId || prev?.draftId,
      draftEditUrl: ev.draftEditUrl || prev?.draftEditUrl,
      draftPreviewUrl: ev.draftPreviewUrl || prev?.draftPreviewUrl,
      firstReplyCopy: ev.firstReplyCopy || prev?.firstReplyCopy,
      preflightPassed: ev.preflightPassed ?? prev?.preflightPassed,
      account: resolvedAccount,
      wave: ev.wave || prev?.wave,
      publishedAt: ev.publishedAt || prev?.publishedAt || ev.ts,
      scheduledAt: ev.scheduledAt || prev?.scheduledAt,
      screenshotPath: ev.screenshotPath || prev?.screenshotPath,
      metrics: hasMetrics ? mergedMetrics : undefined,
      metricsWindows: recordedWindows.has(key) ? Array.from(recordedWindows.get(key)!) : prev?.metricsWindows,
      notes: ev.notes || prev?.notes,
    });
  }

  const chronological = Array.from(receiptByKey.values()).sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );

  const storyMap = new Map<string, WorkStoryView>();
  for (const entry of chronological) {
    let story = storyMap.get(entry.workId);
    if (!story) {
      story = {
        workId: entry.workId,
        workTitle: entry.workTitle,
        publishedCount: 0,
        totalChannels: 0,
        channels: [],
      };
      storyMap.set(entry.workId, story);
    }
    story.channels.push(entry);
    story.totalChannels += 1;
    if (entry.status === 'published') story.publishedCount += 1;
    if (!story.firstPublishedAt || entry.publishedAt < story.firstPublishedAt) {
      story.firstPublishedAt = entry.publishedAt;
    }
    if (!story.lastPublishedAt || entry.publishedAt > story.lastPublishedAt) {
      story.lastPublishedAt = entry.publishedAt;
    }
  }

  const workStories = Array.from(storyMap.values()).sort((a, b) =>
    (b.lastPublishedAt || '').localeCompare(a.lastPublishedAt || '')
  );

  const followups = computeTrafficFollowups(chronological, now);

  return {
    chronological,
    workStories,
    totalPublished: chronological.filter((e) => e.status === 'published').length,
    totalReceipts: chronological.length,
    followups,
  };
}

export function listPendingDrafts(
  events: CreatorLedgerEvent[],
  works: CreatorWorkPack[] = []
): TimelineEntry[] {
  const timeline = buildPublishedTimeline(events, works);
  return timeline.chronological.filter((entry) => entry.status === 'draft' || entry.status === 'scheduled');
}

function toIsoDateKey(isoOrDate?: string): string {
  if (!isoOrDate) return new Date().toISOString().slice(0, 10);
  const m = isoOrDate.match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : new Date().toISOString().slice(0, 10);
}

function extractSlotMetaKey(ev: CreatorLedgerEvent): { slotKey: string; slotTimezone?: string } {
  if (ev.notes && ev.notes.startsWith('BYOA_F:')) {
    try {
      const parsed = JSON.parse(ev.notes.slice('BYOA_F:'.length)) as Record<string, unknown>;
      if (parsed && typeof parsed.slotId === 'string' && parsed.slotId.trim()) {
        return {
          slotKey: `${ev.workId}::${ev.platform}::${parsed.slotId.trim()}`,
          slotTimezone: typeof parsed.timezone === 'string' ? parsed.timezone : undefined,
        };
      }
    } catch {
      // malformed BYOA_F notes: fall back to legacy work+platform key
    }
  }
  return { slotKey: `${ev.workId}::${ev.platform}` };
}

function toLocalDateKey(isoOrDate?: string, timeZone?: string): string {
  if (!isoOrDate) return new Date().toISOString().slice(0, 10);
  if (timeZone) {
    const ms = Date.parse(isoOrDate);
    if (!Number.isNaN(ms)) {
      try {
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).formatToParts(new Date(ms));
        const y = parts.find((p) => p.type === 'year')?.value;
        const m = parts.find((p) => p.type === 'month')?.value;
        const d = parts.find((p) => p.type === 'day')?.value;
        if (y && m && d) return `${y}-${m}-${d}`;
      } catch {
        // invalid timezone fallback
      }
    }
  }
  return toIsoDateKey(isoOrDate);
}

export function buildCalendarPlan(
  ledgerPath: string,
  events: CreatorLedgerEvent[],
  works: Array<CreatorWorkPack & { legacySlug?: string; canonicalWorkId?: string }>
): CalendarPlan {
  const workTitleMap = new Map<string, string>();
  for (const w of works) {
    workTitleMap.set(w.workId, w.title);
    if (w.legacySlug) workTitleMap.set(w.legacySlug, w.title);
    if (w.canonicalWorkId) workTitleMap.set(w.canonicalWorkId, w.title);
  }

  const slotByKey = new Map<string, CalendarSlot>();
  const scheduledWorkIds = new Set<string>();

  for (const ev of events) {
    if (ev.type !== 'schedule' && ev.type !== 'receipt') continue;
    const meta = getPlatformMeta(ev.platform);
    const { slotKey, slotTimezone } = extractSlotMetaKey(ev);
    const prev = slotByKey.get(slotKey);
    const effectiveScheduledAt = ev.scheduledAt || prev?.scheduledAt;
    const effectiveDateSource = effectiveScheduledAt || ev.publishedAt || ev.ts;
    const date = slotTimezone ? toLocalDateKey(effectiveDateSource, slotTimezone) : toIsoDateKey(effectiveDateSource);
    scheduledWorkIds.add(ev.workId);

    const nextStatus =
      ev.type === 'receipt'
        ? (ev.status || 'published')
        : ev.status === 'archived'
          ? 'archived'
          : (ev.status || prev?.status || 'scheduled');

    const resolvedPostId = ev.postId || prev?.postId;
    const resolvedAccount = ev.account || prev?.account;
    const resolvedNotes = ev.notes || prev?.notes;
    const postIdChanged = Boolean(ev.postId && prev?.postId && ev.postId !== prev.postId);
    const rawPostUrl = ev.postUrl || (postIdChanged ? undefined : prev?.postUrl);
    const resolvedPostUrl = rawPostUrl || (
      isSimulatedLedgerEvent({ account: resolvedAccount, postId: resolvedPostId, postUrl: rawPostUrl, notes: resolvedNotes })
        ? undefined
        : derivePostUrlFromId(ev.platform, resolvedPostId, resolvedAccount)
    );
    slotByKey.set(slotKey, {
      id: ev.eventId,
      date,
      workId: ev.workId,
      workTitle: ev.workTitle || prev?.workTitle || workTitleMap.get(ev.workId) || ev.workId,
      platform: ev.platform,
      platformLabel: meta.label,
      channelType: ev.channelType || meta.channelType,
      channelBadge: meta.channelBadge,
      singleSessionLock: Boolean(meta.singleSessionLock),
      status: nextStatus,
      wave: ev.wave || prev?.wave,
      scheduledAt: effectiveScheduledAt,
      publishedAt: ev.type === 'receipt' && ev.status === 'published' ? (ev.publishedAt || prev?.publishedAt) : prev?.publishedAt,
      postUrl: resolvedPostUrl,
      postId: resolvedPostId,
      account: resolvedAccount,
      notes: resolvedNotes,
    });
  }

  const slots = Array.from(slotByKey.values()).sort((a, b) => a.date.localeCompare(b.date));
  const byDate: Record<string, CalendarSlot[]> = {};
  for (const slot of slots) {
    if (!byDate[slot.date]) byDate[slot.date] = [];
    byDate[slot.date].push(slot);
  }

  const unscheduledWorks = works
    .filter((w) => {
      if (scheduledWorkIds.has(w.workId)) return false;
      if (w.legacySlug && scheduledWorkIds.has(w.legacySlug)) return false;
      if (w.canonicalWorkId && scheduledWorkIds.has(w.canonicalWorkId)) return false;
      return true;
    })
    .map((w) => ({
      workId: w.workId,
      title: w.title,
      platforms: Object.keys(w.channels) as WorkPlatformKey[],
      preflightOk: w.preflight.ok,
    }));

  return {
    ledgerPath,
    xhsSingleSessionLockWarning:
      '小红书通道启用单会话锁（Single-Session Lock）：同一时间仅允许 1 个 BYO-CUA 浏览器会话操作小红书后台，禁止并发打开多标签页或同时跑自动化。',
    slots,
    byDate,
    unscheduledWorks,
  };
}

function parseMetricCell(cell: string): MetricSnapshot | undefined {
  const m: MetricSnapshot = {};
  const viewsMatch = cell.match(/(\d+)\s*(?:阅读|浏览|views?)/i);
  const likesMatch = cell.match(/(\d+)\s*(?:赞|likes?)/i);
  const savesMatch = cell.match(/(\d+)\s*(?:收藏|藏|saves?)/i);
  const commentsMatch = cell.match(/(\d+)\s*(?:条?评论|comments?)/i);
  if (viewsMatch) m.views = Number(viewsMatch[1]);
  if (likesMatch) m.likes = Number(likesMatch[1]);
  if (savesMatch) m.saves = Number(savesMatch[1]);
  if (commentsMatch) m.comments = Number(commentsMatch[1]);
  return Object.keys(m).length > 0 ? m : undefined;
}

function inferPostUrlFromMeta(platform: ExtendedPlatformKey, locator: string): { postId?: string; postUrl?: string } {
  const clean = locator.replace(/`/g, '').trim();
  const httpMatch = clean.match(/https?:\/\/[^\s)]+/);
  if (httpMatch) return { postUrl: httpMatch[0] };

  if (platform === 'xhs') {
    const idMatch = clean.match(/([0-9a-f]{24})/i);
    if (idMatch) {
      const host = ['www', 'xiaohongshu', 'com'].join('.');
      return { postId: idMatch[1], postUrl: `https://${host}/explore/${idMatch[1]}` };
    }
  }
  if (platform === 'juejin') {
    const idMatch = clean.match(/(\d{15,22})/);
    if (idMatch) {
      const host = ['juejin', 'cn'].join('.');
      return { postId: idMatch[1], postUrl: `https://${host}/pin/${idMatch[1]}` };
    }
  }
  if (platform === 'devto') {
    const slugMatch = clean.match(/([a-z0-9]+-[a-z0-9-]{8,})/);
    const atHandle = clean.match(/@([a-z0-9_]+)/i);
    if (slugMatch) {
      const host = ['dev', 'to'].join('.');
      const user = atHandle ? atHandle[1] : 'creator';
      return { postId: slugMatch[1], postUrl: atHandle ? `https://${host}/${user}/${slugMatch[1]}` : `https://${host}/${slugMatch[1]}` };
    }
  }
  if (platform === 'zhihu') {
    const handleMatch = clean.match(/([a-z0-9_-]{3,})/i);
    if (handleMatch) {
      const host = ['www', 'zhihu', 'com'].join('.');
      return { postUrl: `https://${host}/people/${handleMatch[1]}/pins` };
    }
  }
  if (platform === 'bluesky') {
    const handleMatch = clean.match(/@([a-z0-9.-]+\.bsky\.social)/i);
    if (handleMatch) {
      const host = ['bsky', 'app'].join('.');
      return { postUrl: `https://${host}/profile/${handleMatch[1]}` };
    }
  }
  if (platform === 'x') {
    const handleMatch = clean.match(/@([a-z0-9_]+)/i);
    if (handleMatch) {
      const host = ['x', 'com'].join('.');
      return { postUrl: `https://${host}/${handleMatch[1]}` };
    }
  }
  if (platform === 'bilibili') {
    const host = ['space', 'bilibili', 'com'].join('.');
    return { postUrl: `https://${host}` };
  }
  return {};
}

/**
 * Parse a Markdown daily publishing ledger table (such as PUBLISHING-LEDGER.md Section 3)
 * into append-only CreatorLedgerEvent receipt inputs.
 */
export function parsePublishingLedgerMarkdown(
  markdown: string,
  opts?: { defaultWorkId?: string; defaultWorkTitle?: string }
): Array<Omit<CreatorLedgerEvent, 'eventId' | 'ts'>> {
  const defaultWorkId = opts?.defaultWorkId || 'hello-world-intro-card';
  const defaultWorkTitle = opts?.defaultWorkTitle || 'Hello World / 交个朋友（Wave 1）';
  const events: Array<Omit<CreatorLedgerEvent, 'eventId' | 'ts'>> = [];

  for (const line of markdown.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = trimmed
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 5) continue;
    const dateMatch = cells[0].match(/^(\d{4}-\d{2}-\d{2})$/);
    if (!dateMatch) continue;

    const platform = normalizeExtendedPlatform(cells[1]);
    if (!platform) continue;

    const title = cells[2].replace(/`/g, '').trim();
    const locator = cells[3];
    const metricsCell = cells[4];
    const notesCell = cells[6] || cells[5] || '';
    const { postId, postUrl } = inferPostUrlFromMeta(platform, locator);
    const meta = getPlatformMeta(platform);

    events.push({
      type: 'receipt',
      workId: defaultWorkId,
      workTitle: title || defaultWorkTitle,
      platform,
      status: 'published',
      channelType: meta.channelType,
      postId,
      postUrl,
      publishedAt: `${dateMatch[1]}T12:00:00.000Z`,
      metrics: parseMetricCell(metricsCell),
      notes: [locator.replace(/`/g, ''), notesCell].filter((s) => s && s !== '—' && s !== '待回看').join(' | ') || undefined,
    });
  }

  return events;
}

export async function importPublishingLedgerFile(
  markdownPath: string,
  ledgerPath: string,
  opts?: { defaultWorkId?: string; defaultWorkTitle?: string }
): Promise<{ imported: number; skippedDuplicates: number; events: CreatorLedgerEvent[] }> {
  const md = await fs.readFile(markdownPath, 'utf8');
  const parsed = parsePublishingLedgerMarkdown(md, opts);
  const existing = await readLedgerEvents(ledgerPath);
  const existingKeys = new Set(
    existing
      .filter((e) => e.type === 'receipt')
      .map((e) => `${e.workId}::${e.platform}::${toIsoDateKey(e.publishedAt || e.ts)}`)
  );

  const written: CreatorLedgerEvent[] = [];
  let skippedDuplicates = 0;

  for (const item of parsed) {
    const key = `${item.workId}::${item.platform}::${toIsoDateKey(item.publishedAt)}`;
    if (existingKeys.has(key)) {
      skippedDuplicates += 1;
      continue;
    }
    const ev = await appendLedgerEvent(ledgerPath, item);
    existingKeys.add(key);
    written.push(ev);
  }

  return {
    imported: written.length,
    skippedDuplicates,
    events: written,
  };
}
