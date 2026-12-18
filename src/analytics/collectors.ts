import fs from 'node:fs/promises';
import path from 'node:path';
import {
  isValidJobChannel,
  listJobs,
  normalizePublishHandoff,
  type JobChannel,
} from '../jobs/job-bus.js';
import { logJobMetrics, type LogJobMetricsResult, type MetricWindow } from './ledger.js';

function defaultXApiOrigin(): string {
  const host = ['api', 'x', 'com'].join('.');
  return ['https:', '', host].join('/');
}

export interface PullMetricsOptions {
  workspaceDir?: string;
  window?: MetricWindow;
  channels?: JobChannel[];
  env?: NodeJS.ProcessEnv;
}

export interface PullJobMetricsItemResult {
  jobId: string;
  jobDir: string;
  channel: JobChannel;
  status: 'pulled' | 'skipped' | 'failed';
  message: string;
  externalPostId?: string;
  logged?: LogJobMetricsResult;
}

export interface PullMetricsSummary {
  ok: boolean;
  window: MetricWindow;
  pulledCount: number;
  skippedCount: number;
  failedCount: number;
  results: PullJobMetricsItemResult[];
}

function inferWorkspaceDir(jobDir: string, explicit?: string): string {
  if (explicit) return path.resolve(explicit);
  const abs = path.resolve(jobDir);
  if (path.basename(path.dirname(abs)) === 'jobs') {
    return path.dirname(path.dirname(abs));
  }
  return path.dirname(abs);
}

export async function pullXMetricsForJob(
  jobDirInput: string,
  opts: PullMetricsOptions = {}
): Promise<PullJobMetricsItemResult> {
  const jobDir = path.resolve(jobDirInput);
  const workspaceDir = inferWorkspaceDir(jobDir, opts.workspaceDir);
  const window: MetricWindow = opts.window || 'T+24h';
  const env = opts.env || process.env;

  const handoffPath = path.join(jobDir, 'publish', 'handoff.json');
  let rawHandoff: unknown;
  try {
    rawHandoff = JSON.parse(await fs.readFile(handoffPath, 'utf8'));
  } catch {
    return {
      jobId: path.basename(jobDir),
      jobDir,
      channel: 'x',
      status: 'skipped',
      message: 'publish/handoff.json not found.',
    };
  }

  const handoff = normalizePublishHandoff(rawHandoff, { jobId: path.basename(jobDir) });
  if (!handoff) {
    return {
      jobId: path.basename(jobDir),
      jobDir,
      channel: 'x',
      status: 'skipped',
      message: 'Invalid publish/handoff.json.',
    };
  }

  const xItem = handoff.items.find((i) => i.channel === 'x');
  if (!xItem || !xItem.externalPostId) {
    return {
      jobId: handoff.jobId,
      jobDir,
      channel: 'x',
      status: 'skipped',
      message: 'No published X externalPostId recorded in publish/handoff.json.',
    };
  }

  const token =
    env.AIMAKE_X_BEARER_TOKEN ||
    env.X_API_BEARER_TOKEN ||
    env.TWITTER_BEARER_TOKEN ||
    '';
  const testOrigin = env.AIMAKE_CHANNEL_TEST_ORIGIN?.trim();
  if (!token && !testOrigin) {
    return {
      jobId: handoff.jobId,
      jobDir,
      channel: 'x',
      status: 'skipped',
      message: 'X API bearer token not configured (set AIMAKE_X_BEARER_TOKEN).',
      externalPostId: xItem.externalPostId,
    };
  }

  const apiOrigin = (testOrigin || defaultXApiOrigin()).replace(/\/+$/, '');
  const url = `${apiOrigin}/2/tweets/${encodeURIComponent(xItem.externalPostId)}?tweet.fields=public_metrics`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: token && !testOrigin ? { authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      return {
        jobId: handoff.jobId,
        jobDir,
        channel: 'x',
        status: 'failed',
        message: `X API metrics pull failed with HTTP ${res.status}.`,
        externalPostId: xItem.externalPostId,
      };
    }
    const body = (await res.json()) as {
      data?: {
        id?: string;
        public_metrics?: {
          impression_count?: number;
          like_count?: number;
          bookmark_count?: number;
          reply_count?: number;
          retweet_count?: number;
          quote_count?: number;
        };
      };
    };
    const pm = body?.data?.public_metrics;
    if (!pm) {
      return {
        jobId: handoff.jobId,
        jobDir,
        channel: 'x',
        status: 'failed',
        message: 'X API response did not include data.public_metrics.',
        externalPostId: xItem.externalPostId,
      };
    }

    const logged = await logJobMetrics(jobDir, {
      workspaceDir,
      channel: 'x',
      window,
      source: 'api',
      views: pm.impression_count ?? 0,
      likes: pm.like_count ?? 0,
      saves: pm.bookmark_count ?? 0,
      comments: pm.reply_count ?? 0,
      shares: (pm.retweet_count ?? 0) + (pm.quote_count ?? 0),
      hookStyle: handoff.hookStyle,
    });

    return {
      jobId: handoff.jobId,
      jobDir,
      channel: 'x',
      status: 'pulled',
      message: `Pulled X public_metrics for ${xItem.externalPostId} (views=${logged.entry.views}, likes=${logged.entry.likes}, saves=${logged.entry.saves}).`,
      externalPostId: xItem.externalPostId,
      logged,
    };
  } catch (err) {
    return {
      jobId: handoff.jobId,
      jobDir,
      channel: 'x',
      status: 'failed',
      message: err instanceof Error ? err.message : String(err),
      externalPostId: xItem.externalPostId,
    };
  }
}

export async function pullJobMetrics(
  jobDirInput: string,
  opts: PullMetricsOptions = {}
): Promise<PullMetricsSummary> {
  const window: MetricWindow = opts.window || 'T+24h';
  const channels = opts.channels && opts.channels.length > 0 ? opts.channels : (['x'] as JobChannel[]);
  const results: PullJobMetricsItemResult[] = [];

  for (const ch of channels) {
    if (ch === 'x') {
      results.push(await pullXMetricsForJob(jobDirInput, { ...opts, window }));
    } else {
      results.push({
        jobId: path.basename(path.resolve(jobDirInput)),
        jobDir: path.resolve(jobDirInput),
        channel: ch,
        status: 'skipped',
        message: `Channel "${ch}" does not expose a public API puller; use 'aimake analytics import' or 'aimake analytics log'.`,
      });
    }
  }

  const pulledCount = results.filter((r) => r.status === 'pulled').length;
  const skippedCount = results.filter((r) => r.status === 'skipped').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;
  return {
    ok: failedCount === 0,
    window,
    pulledCount,
    skippedCount,
    failedCount,
    results,
  };
}

export async function pullAllWorkspaceMetrics(
  workspaceDirInput: string,
  opts: PullMetricsOptions = {}
): Promise<PullMetricsSummary> {
  const workspaceDir = path.resolve(workspaceDirInput);
  const window: MetricWindow = opts.window || 'T+24h';
  const jobs = await listJobs(workspaceDir);
  const results: PullJobMetricsItemResult[] = [];

  for (const job of jobs) {
    const sub = await pullJobMetrics(job.jobDir, { ...opts, workspaceDir, window });
    results.push(...sub.results);
  }

  const pulledCount = results.filter((r) => r.status === 'pulled').length;
  const skippedCount = results.filter((r) => r.status === 'skipped').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;
  return {
    ok: failedCount === 0,
    window,
    pulledCount,
    skippedCount,
    failedCount,
    results,
  };
}

export interface ImportedMetricRow {
  jobId?: string;
  title?: string;
  channel?: JobChannel;
  window?: MetricWindow;
  views: number;
  likes: number;
  saves: number;
  comments?: number;
  shares?: number;
  clicks?: number;
  completionRate?: number;
  siteVisits?: number;
  copyPromptClicks?: number;
  hookStyle?: string;
  notes?: string;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseMetricNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  const s = String(raw).trim().replace(/,/g, '');
  if (!s) return undefined;
  if (s.endsWith('%')) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? Number((n / 100).toFixed(4)) : undefined;
  }
  if (/^[0-9.]+[万wW]$/.test(s)) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n * 10000) : undefined;
  }
  if (/^[0-9.]+[kK]$/.test(s)) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n * 1000) : undefined;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

function normalizeHeaderKey(header: string): string {
  const h = header.trim().toLowerCase().replace(/\s+/g, '');
  if (['jobid', 'job_id', 'contentid', '作品id', '任务id'].includes(h)) return 'jobId';
  if (['title', '标题', '笔记标题', '文章标题', '内容标题'].includes(h)) return 'title';
  if (['channel', '渠道', '平台'].includes(h)) return 'channel';
  if (['window', '窗口', '时间窗口'].includes(h)) return 'window';
  if (['views', 'impressions', '曝光', '曝光量', '阅读', '阅读量', '播放', '播放量', '观看'].includes(h)) return 'views';
  if (['likes', '点赞', '点赞数', '赞'].includes(h)) return 'likes';
  if (['saves', 'bookmarks', 'collects', '收藏', '收藏数', '在看'].includes(h)) return 'saves';
  if (['comments', 'replies', '评论', '评论数', '留言'].includes(h)) return 'comments';
  if (['shares', 'retweets', 'reposts', '分享', '分享数', '转发'].includes(h)) return 'shares';
  if (['clicks', '点击', '点击量'].includes(h)) return 'clicks';
  if (['completionrate', 'completion_rate', '完播率'].includes(h)) return 'completionRate';
  if (['sitevisits', 'site_visits', '官网访问', 'utm访问'].includes(h)) return 'siteVisits';
  if (['copypromptclicks', 'copy_prompt_clicks', '复制指令点击', '同款点击'].includes(h)) return 'copyPromptClicks';
  if (['hookstyle', 'hook_style', '钩子', '钩子类型'].includes(h)) return 'hookStyle';
  if (['notes', 'note', '备注'].includes(h)) return 'notes';
  return h;
}

/**
 * Parses CSV, TSV, or JSON metrics exported from Xiaohongshu / WeChat Creator Studio.
 */
export function parseCreatorMetricsTable(rawText: string): ImportedMetricRow[] {
  const trimmed = rawText.trim().replace(/^\uFEFF/, '');
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr.map((rec: Record<string, unknown>) => {
      const normalized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rec)) {
        normalized[normalizeHeaderKey(k)] = v;
      }
      const chRaw = typeof normalized.channel === 'string' ? normalized.channel.trim().toLowerCase() : undefined;
      return {
        jobId: typeof normalized.jobId === 'string' ? normalized.jobId.trim() : undefined,
        title: typeof normalized.title === 'string' ? normalized.title.trim() : undefined,
        channel: chRaw && isValidJobChannel(chRaw) ? chRaw : undefined,
        window: typeof normalized.window === 'string' ? (normalized.window as MetricWindow) : undefined,
        views: parseMetricNumber(normalized.views) ?? 0,
        likes: parseMetricNumber(normalized.likes) ?? 0,
        saves: parseMetricNumber(normalized.saves) ?? 0,
        comments: parseMetricNumber(normalized.comments),
        shares: parseMetricNumber(normalized.shares),
        clicks: parseMetricNumber(normalized.clicks),
        completionRate: parseMetricNumber(normalized.completionRate),
        siteVisits: parseMetricNumber(normalized.siteVisits),
        copyPromptClicks: parseMetricNumber(normalized.copyPromptClicks),
        hookStyle: typeof normalized.hookStyle === 'string' ? normalized.hookStyle.trim() : undefined,
        notes: typeof normalized.notes === 'string' ? normalized.notes.trim() : undefined,
      };
    });
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headerLine = lines[0]!;
  const delimiter = headerLine.includes('\t') ? '\t' : ',';
  const headers = splitCsvLine(headerLine, delimiter).map(normalizeHeaderKey);

  const rows: ImportedMetricRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]!, delimiter);
    const rec: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      rec[headers[c]!] = cols[c] ?? '';
    }
    const chRaw = rec.channel?.trim().toLowerCase();
    rows.push({
      jobId: rec.jobId || undefined,
      title: rec.title || undefined,
      channel: chRaw && isValidJobChannel(chRaw) ? chRaw : undefined,
      window: rec.window ? (rec.window as MetricWindow) : undefined,
      views: parseMetricNumber(rec.views) ?? 0,
      likes: parseMetricNumber(rec.likes) ?? 0,
      saves: parseMetricNumber(rec.saves) ?? 0,
      comments: parseMetricNumber(rec.comments),
      shares: parseMetricNumber(rec.shares),
      clicks: parseMetricNumber(rec.clicks),
      completionRate: parseMetricNumber(rec.completionRate),
      siteVisits: parseMetricNumber(rec.siteVisits),
      copyPromptClicks: parseMetricNumber(rec.copyPromptClicks),
      hookStyle: rec.hookStyle || undefined,
      notes: rec.notes || undefined,
    });
  }
  return rows;
}

export interface ImportCreatorMetricsOptions {
  workspaceDir: string;
  rawText?: string;
  filePath?: string;
  defaultChannel: JobChannel;
  defaultWindow?: MetricWindow;
  explicitJobDir?: string;
}

export interface ImportCreatorMetricsResult {
  ok: boolean;
  importedCount: number;
  unmatchedCount: number;
  imported: Array<{
    jobId: string;
    channel: JobChannel;
    window: MetricWindow;
    views: number;
    likes: number;
    saves: number;
  }>;
  unmatched: ImportedMetricRow[];
}

export async function importCreatorMetrics(
  opts: ImportCreatorMetricsOptions
): Promise<ImportCreatorMetricsResult> {
  const workspaceDir = path.resolve(opts.workspaceDir);
  const rawText =
    opts.rawText !== undefined
      ? opts.rawText
      : opts.filePath
        ? await fs.readFile(path.resolve(opts.filePath), 'utf8')
        : '';

  const rows = parseCreatorMetricsTable(rawText);
  const jobs = await listJobs(workspaceDir);

  const imported: ImportCreatorMetricsResult['imported'] = [];
  const unmatched: ImportedMetricRow[] = [];

  for (const row of rows) {
    let targetJobDir = opts.explicitJobDir ? path.resolve(opts.explicitJobDir) : undefined;
    if (!targetJobDir) {
      const byId = row.jobId ? jobs.find((j) => j.manifest.id === row.jobId) : undefined;
      const byTitle =
        !byId && row.title
          ? jobs.find(
              (j) =>
                j.manifest.title.trim().toLowerCase() === row.title!.trim().toLowerCase() ||
                j.manifest.title.includes(row.title!.trim()) ||
                row.title!.trim().includes(j.manifest.title.trim())
            )
          : undefined;
      targetJobDir = (byId || byTitle)?.jobDir;
    }

    if (!targetJobDir) {
      unmatched.push(row);
      continue;
    }

    const ch = row.channel || opts.defaultChannel;
    const win = row.window || opts.defaultWindow || 'T+24h';
    const logged = await logJobMetrics(targetJobDir, {
      workspaceDir,
      channel: ch,
      window: win,
      source: 'manual',
      views: row.views,
      likes: row.likes,
      saves: row.saves,
      comments: row.comments,
      shares: row.shares,
      clicks: row.clicks,
      completionRate: row.completionRate,
      conversions:
        row.siteVisits !== undefined || row.copyPromptClicks !== undefined
          ? {
              siteVisits: row.siteVisits,
              copyPromptClicks: row.copyPromptClicks,
            }
          : undefined,
      hookStyle: row.hookStyle,
      notes: row.notes,
    });

    imported.push({
      jobId: logged.entry.jobId,
      channel: logged.entry.channel,
      window: logged.entry.window,
      views: logged.entry.views,
      likes: logged.entry.likes,
      saves: logged.entry.saves,
    });
  }

  return {
    ok: imported.length > 0 || rows.length === 0,
    importedCount: imported.length,
    unmatchedCount: unmatched.length,
    imported,
    unmatched,
  };
}
