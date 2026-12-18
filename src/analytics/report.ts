import path from 'node:path';
import type { JobChannel } from '../jobs/job-bus.js';
import {
  analyticsLedgerPath,
  readAnalyticsLedger,
  type AnalyticsLedgerEntry,
} from './ledger.js';

export type ReportGroupDimension = 'channel' | 'template' | 'aspect' | 'hook';

export interface AnalyticsBucketStats {
  key: string;
  channel?: JobChannel;
  template?: string;
  aspect?: string;
  hookStyle?: string;
  count: number;
  totalViews: number;
  totalLikes: number;
  totalSaves: number;
  totalComments: number;
  totalSiteVisits: number;
  totalCopyPromptClicks: number;
  avgSaveRate: number;
  avgEngagementScore: number;
  avgConversionScore: number;
  compositeScore: number;
  sampleJobIds: string[];
}

export interface AnalyticsHighSignal {
  type: 'winner' | 'underperformer' | 'conversion_breakout';
  severity: 'high' | 'medium';
  key: string;
  summary: string;
  suggestedAction: string;
  evidence: {
    count: number;
    totalViews: number;
    avgSaveRate: number;
    avgEngagementScore: number;
    avgConversionScore: number;
    sampleJobIds: string[];
  };
}

export interface AnalyticsReport {
  ok: true;
  workspaceDir: string;
  ledgerPath: string;
  generatedAt: string;
  since?: string;
  channelFilter?: JobChannel;
  groupBy: ReportGroupDimension[];
  entryCount: number;
  totals: {
    views: number;
    likes: number;
    saves: number;
    comments: number;
    siteVisits: number;
    copyPromptClicks: number;
  };
  topCombinations: AnalyticsBucketStats[];
  bottomCombinations: AnalyticsBucketStats[];
  buckets: AnalyticsBucketStats[];
  recommendations: string[];
  highSignals: AnalyticsHighSignal[];
}

export function resolveSinceIso(since?: string, now = new Date()): string | undefined {
  if (!since || !since.trim()) return undefined;
  const s = since.trim();
  const relMatch = /^(\d+)([dDhH])$/.exec(s);
  if (relMatch) {
    const qty = Number(relMatch[1]);
    const unit = relMatch[2]!.toLowerCase();
    const ms = unit === 'd' ? qty * 86_400_000 : qty * 3_600_000;
    return new Date(now.getTime() - ms).toISOString();
  }
  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? undefined : new Date(parsed).toISOString();
}

export function computeEngagementScore(entry: AnalyticsLedgerEntry): number {
  if (!entry.views || entry.views <= 0) return 0;
  const saveRate = entry.saves / entry.views;
  const commentRate = (entry.comments ?? 0) / entry.views;
  const likeRate = entry.likes / entry.views;
  return Number(((saveRate * 0.5 + commentRate * 0.3 + likeRate * 0.2) * 100).toFixed(4));
}

export function computeConversionScore(entry: AnalyticsLedgerEntry): number {
  const visits = entry.conversions?.siteVisits ?? 0;
  const copyClicks = entry.conversions?.copyPromptClicks ?? 0;
  const copyRate = entry.views > 0 ? (copyClicks / entry.views) * 100 : 0;
  const visitBonus = Math.min(2, visits / 50);
  return Number((copyRate * 2 + visitBonus).toFixed(4));
}

function round4(n: number): number {
  return Number(n.toFixed(4));
}

export interface GenerateAnalyticsReportOptions {
  since?: string;
  channel?: JobChannel;
  groupBy?: ReportGroupDimension[];
  now?: Date;
}

export async function generateAnalyticsReport(
  workspaceDirInput: string,
  opts: GenerateAnalyticsReportOptions = {}
): Promise<AnalyticsReport> {
  const workspaceDir = path.resolve(workspaceDirInput);
  const now = opts.now || new Date();
  const sinceIso = resolveSinceIso(opts.since, now);
  const groupBy: ReportGroupDimension[] =
    opts.groupBy && opts.groupBy.length > 0 ? opts.groupBy : ['channel', 'template', 'hook'];

  const entries = await readAnalyticsLedger(workspaceDir, {
    channel: opts.channel,
    since: sinceIso,
  });

  const totals = entries.reduce(
    (acc, e) => {
      acc.views += e.views;
      acc.likes += e.likes;
      acc.saves += e.saves;
      acc.comments += e.comments ?? 0;
      acc.siteVisits += e.conversions?.siteVisits ?? 0;
      acc.copyPromptClicks += e.conversions?.copyPromptClicks ?? 0;
      return acc;
    },
    { views: 0, likes: 0, saves: 0, comments: 0, siteVisits: 0, copyPromptClicks: 0 }
  );

  const map = new Map<string, AnalyticsLedgerEntry[]>();
  for (const e of entries) {
    const parts = groupBy.map((dim) => {
      if (dim === 'channel') return `channel=${e.channel}`;
      if (dim === 'template') return `template=${e.template || 'unknown'}`;
      if (dim === 'aspect') return `aspect=${e.aspect || 'unknown'}`;
      return `hook=${e.hookStyle || 'unspecified'}`;
    });
    const key = parts.join(' | ');
    const list = map.get(key) || [];
    list.push(e);
    map.set(key, list);
  }

  const buckets: AnalyticsBucketStats[] = [];
  for (const [key, list] of map.entries()) {
    const first = list[0]!;
    const totalViews = list.reduce((s, e) => s + e.views, 0);
    const totalLikes = list.reduce((s, e) => s + e.likes, 0);
    const totalSaves = list.reduce((s, e) => s + e.saves, 0);
    const totalComments = list.reduce((s, e) => s + (e.comments ?? 0), 0);
    const totalSiteVisits = list.reduce((s, e) => s + (e.conversions?.siteVisits ?? 0), 0);
    const totalCopyPromptClicks = list.reduce((s, e) => s + (e.conversions?.copyPromptClicks ?? 0), 0);

    const avgSaveRate = totalViews > 0 ? round4(totalSaves / totalViews) : 0;
    const avgEngagementScore = round4(
      list.reduce((s, e) => s + computeEngagementScore(e), 0) / list.length
    );
    const avgConversionScore = round4(
      list.reduce((s, e) => s + computeConversionScore(e), 0) / list.length
    );
    const compositeScore = round4(avgEngagementScore * 0.65 + avgConversionScore * 0.35);

    buckets.push({
      key,
      channel: groupBy.includes('channel') ? first.channel : undefined,
      template: groupBy.includes('template') ? first.template : undefined,
      aspect: groupBy.includes('aspect') ? first.aspect : undefined,
      hookStyle: groupBy.includes('hook') ? first.hookStyle || 'unspecified' : undefined,
      count: list.length,
      totalViews,
      totalLikes,
      totalSaves,
      totalComments,
      totalSiteVisits,
      totalCopyPromptClicks,
      avgSaveRate,
      avgEngagementScore,
      avgConversionScore,
      compositeScore,
      sampleJobIds: Array.from(new Set(list.map((e) => e.jobId))).slice(0, 5),
    });
  }

  buckets.sort((a, b) => b.compositeScore - a.compositeScore || b.totalViews - a.totalViews);

  const topCombinations = buckets.slice(0, 3);
  const bottomCombinations =
    buckets.length > 1 ? [...buckets].reverse().slice(0, Math.min(3, buckets.length - 1)) : [];

  const recommendations: string[] = [];
  const highSignals: AnalyticsHighSignal[] = [];

  if (topCombinations.length > 0) {
    const best = topCombinations[0]!;
    recommendations.push(
      `Prioritize [${best.key}] (composite=${best.compositeScore}, saveRate=${(best.avgSaveRate * 100).toFixed(1)}%, views=${best.totalViews}).`
    );
    if (best.totalViews >= 1000 || best.avgEngagementScore >= 2.0) {
      highSignals.push({
        type: 'winner',
        severity: 'high',
        key: best.key,
        summary: `High-performing combo [${best.key}] reached ${best.totalViews} views with ${(best.avgSaveRate * 100).toFixed(1)}% save rate.`,
        suggestedAction: `Double down on template/hook [${best.key}] for next week's release & feature it on the playground showcase.`,
        evidence: {
          count: best.count,
          totalViews: best.totalViews,
          avgSaveRate: best.avgSaveRate,
          avgEngagementScore: best.avgEngagementScore,
          avgConversionScore: best.avgConversionScore,
          sampleJobIds: best.sampleJobIds,
        },
      });
    }
  }

  if (bottomCombinations.length > 0 && topCombinations.length > 0) {
    const worst = bottomCombinations[0]!;
    const best = topCombinations[0]!;
    if (worst.key !== best.key && worst.compositeScore < best.compositeScore * 0.6) {
      recommendations.push(
        `Avoid or rework [${worst.key}] (composite=${worst.compositeScore} vs top ${best.compositeScore}).`
      );
      highSignals.push({
        type: 'underperformer',
        severity: 'medium',
        key: worst.key,
        summary: `Underperforming combo [${worst.key}] scored ${worst.compositeScore} (saveRate ${(worst.avgSaveRate * 100).toFixed(1)}%) vs top ${best.compositeScore}.`,
        suggestedAction: `Audit cover visual hierarchy and hook structure for [${worst.key}] before reusing it.`,
        evidence: {
          count: worst.count,
          totalViews: worst.totalViews,
          avgSaveRate: worst.avgSaveRate,
          avgEngagementScore: worst.avgEngagementScore,
          avgConversionScore: worst.avgConversionScore,
          sampleJobIds: worst.sampleJobIds,
        },
      });
    }
  }

  const breakout = buckets.find((b) => b.totalCopyPromptClicks >= 10 || b.avgConversionScore >= 1.5);
  if (breakout) {
    recommendations.push(
      `Conversion breakout on [${breakout.key}]: ${breakout.totalSiteVisits} site visits & ${breakout.totalCopyPromptClicks} copy-prompt clicks.`
    );
    highSignals.push({
      type: 'conversion_breakout',
      severity: 'high',
      key: breakout.key,
      summary: `PLG conversion breakout on [${breakout.key}] (${breakout.totalSiteVisits} site visits, ${breakout.totalCopyPromptClicks} copy-prompt clicks).`,
      suggestedAction: `Promote [${breakout.key}] workflow into default template presets and create a Builder follow-up task in WorkDeck.`,
      evidence: {
        count: breakout.count,
        totalViews: breakout.totalViews,
        avgSaveRate: breakout.avgSaveRate,
        avgEngagementScore: breakout.avgEngagementScore,
        avgConversionScore: breakout.avgConversionScore,
        sampleJobIds: breakout.sampleJobIds,
      },
    });
  }

  return {
    ok: true,
    workspaceDir,
    ledgerPath: analyticsLedgerPath(workspaceDir),
    generatedAt: now.toISOString(),
    since: opts.since,
    channelFilter: opts.channel,
    groupBy,
    entryCount: entries.length,
    totals,
    topCombinations,
    bottomCombinations,
    buckets,
    recommendations,
    highSignals,
  };
}
