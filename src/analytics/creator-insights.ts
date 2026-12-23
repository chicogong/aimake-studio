import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  getPlatformMeta,
  type CreatorLedgerEvent,
  type ExtendedPlatformKey,
  type MetricSnapshot,
} from '../studio/creator-ledger.js';
import type { CreatorWorkPack } from '../studio/works-hub.js';

const execFileAsync = promisify(execFile);

export type PlatformCurveType = 'burst_48h' | 'long_tail_search';
export type PlatformAllocationTier = 'core_60' | 'optimize_format' | 'auto_only' | 'test_sample';

export interface WorkPlatformHeat {
  workId: string;
  workTitle: string;
  platform: ExtendedPlatformKey;
  platformLabel: string;
  curveType: PlatformCurveType;
  views: number;
  likes: number;
  saves: number;
  comments: number;
  shares: number;
  clicks: number;
  highIntentRate: number; // 0..1
  heatScore: number; // 0..100
  publishedAt: string;
  postUrl?: string;
  topComments: string[];
}

export interface PlatformRoiSummary {
  platform: ExtendedPlatformKey;
  platformLabel: string;
  curveType: PlatformCurveType;
  sampleCount: number;
  lowConfidence: boolean;
  totalViews: number;
  avgHeatScore: number;
  avgHighIntentRate: number;
  tier: PlatformAllocationTier;
  tierLabel: string;
  recommendation: string;
}

export interface InvestmentRecommendation {
  id: string;
  category: 'platform_allocation' | 'winner_attribution' | 'evergreen_refresh' | 'comment_to_idea';
  categoryLabel: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  rationale: string;
  action: string;
  workId?: string;
  platform?: ExtendedPlatformKey;
  suggestedIdeaBody: string;
}

export interface CreatorInsightsReport {
  generatedAt: string;
  sampleCount: number;
  lowConfidence: boolean;
  kpis: {
    weightedHeatIndex: number;
    highIntentRatePct: number;
    topRoiPlatform: string;
    topRoiPlatformScore: number;
    pendingDecisionsCount: number;
  };
  platformSummaries: PlatformRoiSummary[];
  workHeats: WorkPlatformHeat[];
  recommendations: InvestmentRecommendation[];
  audienceComments: Array<{
    workId: string;
    workTitle: string;
    platform: ExtendedPlatformKey;
    platformLabel: string;
    comment: string;
    ts: string;
  }>;
  radarSources: Array<{
    id: string;
    name: string;
    mode: 'mcp_readonly' | 'cua_inspect';
    description: string;
  }>;
}

const BURST_PLATFORMS = new Set<ExtendedPlatformKey>(['xhs', 'jike', 'x', 'bluesky']);

export function getPlatformCurveType(platform: ExtendedPlatformKey): PlatformCurveType {
  return BURST_PLATFORMS.has(platform) ? 'burst_48h' : 'long_tail_search';
}

export function computeHeatScore(m: MetricSnapshot): { heatScore: number; highIntentRate: number } {
  const views = Math.max(0, m.views || 0);
  const likes = Math.max(0, m.likes || 0);
  const saves = Math.max(0, m.saves || 0);
  const comments = Math.max(0, m.comments || 0);
  const shares = Math.max(0, m.shares || 0);
  const clicks = Math.max(0, m.clicks || 0);

  const weightedEng = likes * 2 + saves * 4 + comments * 5 + shares * 6 + clicks * 5;
  const reachScore = Math.log10(views + 1) * 18;
  const engScore = Math.min(64, (weightedEng / Math.max(views, 10)) * 90);
  const heatScore = Math.max(0, Math.min(100, Math.round(reachScore + engScore)));
  const highIntentRate = views > 0 ? Math.min(1, (saves + comments + clicks) / views) : 0;

  return { heatScore, highIntentRate };
}

export function buildCreatorInsightsReport(
  events: CreatorLedgerEvent[],
  works: CreatorWorkPack[] = [],
  now: Date = new Date()
): CreatorInsightsReport {
  const workTitleMap = new Map<string, string>();
  for (const w of works) workTitleMap.set(w.workId, w.title);

  // Merge receipts + latest metrics + collected comments by (workId, platform)
  const recordMap = new Map<
    string,
    {
      workId: string;
      workTitle: string;
      platform: ExtendedPlatformKey;
      publishedAt: string;
      postUrl?: string;
      metrics: MetricSnapshot;
      topComments: string[];
    }
  >();

  const audienceComments: CreatorInsightsReport['audienceComments'] = [];

  for (const ev of events) {
    if (ev.type !== 'receipt' && ev.type !== 'metrics') continue;
    const key = `${ev.workId}::${ev.platform}`;
    const prev = recordMap.get(key);
    const workTitle = ev.workTitle || prev?.workTitle || workTitleMap.get(ev.workId) || ev.workId;
    const mergedMetrics: MetricSnapshot = {
      ...(prev?.metrics || {}),
      ...(ev.metrics || {}),
    };
    const nextComments = [...(prev?.topComments || [])];
    if (Array.isArray(ev.topComments)) {
      for (const c of ev.topComments) {
        const trimmed = c.trim();
        if (trimmed && !nextComments.includes(trimmed)) {
          nextComments.push(trimmed);
          audienceComments.push({
            workId: ev.workId,
            workTitle,
            platform: ev.platform,
            platformLabel: getPlatformMeta(ev.platform).label,
            comment: trimmed,
            ts: ev.ts,
          });
        }
      }
    }
    recordMap.set(key, {
      workId: ev.workId,
      workTitle,
      platform: ev.platform,
      publishedAt: ev.publishedAt || prev?.publishedAt || ev.ts,
      postUrl: ev.postUrl || prev?.postUrl,
      metrics: mergedMetrics,
      topComments: nextComments,
    });
  }

  const workHeats: WorkPlatformHeat[] = [];
  for (const item of recordMap.values()) {
    const meta = getPlatformMeta(item.platform);
    const { heatScore, highIntentRate } = computeHeatScore(item.metrics);
    workHeats.push({
      workId: item.workId,
      workTitle: item.workTitle,
      platform: item.platform,
      platformLabel: meta.label,
      curveType: getPlatformCurveType(item.platform),
      views: item.metrics.views || 0,
      likes: item.metrics.likes || 0,
      saves: item.metrics.saves || 0,
      comments: item.metrics.comments || 0,
      shares: item.metrics.shares || 0,
      clicks: item.metrics.clicks || 0,
      highIntentRate,
      heatScore,
      publishedAt: item.publishedAt,
      postUrl: item.postUrl,
      topComments: item.topComments,
    });
  }
  workHeats.sort((a, b) => b.heatScore - a.heatScore || b.views - a.views);

  // Aggregate by platform
  const byPlatform = new Map<ExtendedPlatformKey, WorkPlatformHeat[]>();
  for (const wh of workHeats) {
    const arr = byPlatform.get(wh.platform) || [];
    arr.push(wh);
    byPlatform.set(wh.platform, arr);
  }

  const platformSummaries: PlatformRoiSummary[] = [];
  for (const [platform, list] of byPlatform.entries()) {
    const meta = getPlatformMeta(platform);
    const sampleCount = list.length;
    const totalViews = list.reduce((acc, x) => acc + x.views, 0);
    const avgHeatScore = Math.round(list.reduce((acc, x) => acc + x.heatScore, 0) / sampleCount);
    const avgHighIntentRate = list.reduce((acc, x) => acc + x.highIntentRate, 0) / sampleCount;
    const lowConfidence = sampleCount < 5;

    let tier: PlatformAllocationTier = 'test_sample';
    let tierLabel = '样本不足 · 继续测试';
    let recommendation = '样本量 < 5，建议先按统一节奏再测 2–3 篇再做重仓判断。';

    if (avgHeatScore >= 40 || avgHighIntentRate >= 0.08 || totalViews >= 80) {
      tier = 'core_60';
      tierLabel = 'Core 60% · 重点加码';
      recommendation =
        meta.key === 'xhs'
          ? '高互动率视觉池，保持 3:4 信息图轮播 + 5 蓝标，优先精打磨封面钩子。'
          : meta.key === 'zhihu'
          ? '中文长尾曝光主力，优先发深度长文/高赞问答并承接博客导流。'
          : '表现领先渠道，纳入 Core 60% 精力池重点打磨标题与评论区互动。';
    } else if (totalViews === 0 && list.every((x) => x.likes + x.comments + x.saves === 0)) {
      tier = 'optimize_format';
      tierLabel = '调优形态 / 降本自动发';
      recommendation =
        meta.key === 'bilibili'
          ? '纯图文动态在 B 站无公域推荐，改为视频投稿（16:9 / 9:16 实操演示）。'
          : meta.key === 'x'
          ? '纯文字+主帖外链易降权，改为配架构图/动图并把外链放到自回复第 1 楼（走 Postiz 自动排期）。'
          : '零互动渠道暂不投入手工精修，切 Postiz / 自动草稿低成本同步即可。';
    } else if (meta.channelType === 'postiz_api') {
      tier = 'auto_only';
      tierLabel = 'Auto-Only · 自动分发';
      recommendation = '海外渠道交给 Postiz API 自动排期，节省人工时间聚焦 Core 渠道。';
    }

    platformSummaries.push({
      platform,
      platformLabel: meta.label,
      curveType: getPlatformCurveType(platform),
      sampleCount,
      lowConfidence,
      totalViews,
      avgHeatScore,
      avgHighIntentRate,
      tier,
      tierLabel,
      recommendation,
    });
  }
  platformSummaries.sort((a, b) => b.avgHeatScore - a.avgHeatScore || b.totalViews - a.totalViews);

  // Build 4-category recommendations
  const recommendations: InvestmentRecommendation[] = [];

  // 1. Platform allocation
  const corePlatforms = platformSummaries.filter((p) => p.tier === 'core_60');
  const optimizePlatforms = platformSummaries.filter((p) => p.tier === 'optimize_format');
  if (corePlatforms.length > 0) {
    recommendations.push({
      id: 'rec_alloc_core',
      category: 'platform_allocation',
      categoryLabel: '平台精力配比',
      priority: 'high',
      title: `集中 60% 精力在 ${corePlatforms.map((p) => p.platformLabel).join(' / ')}`,
      rationale: `当前最高热度平台平均 Heat Score ${corePlatforms[0].avgHeatScore}（${corePlatforms[0].lowConfidence ? '样本量 < 5 · Low Confidence' : '样本充足'}）。`,
      action: corePlatforms[0].recommendation,
      platform: corePlatforms[0].platform,
      suggestedIdeaBody: `【平台精力配比】下周把 60% 创作精力集中在 ${corePlatforms.map((p) => p.platformLabel).join('、')}，复刻高互动卡片/长文结构。`,
    });
  }
  if (optimizePlatforms.length > 0) {
    recommendations.push({
      id: 'rec_alloc_opt',
      category: 'platform_allocation',
      categoryLabel: '平台精力配比',
      priority: 'medium',
      title: `改造低互动渠道形态：${optimizePlatforms.map((p) => p.platformLabel).join(' / ')}`,
      rationale: `${optimizePlatforms.length} 个渠道当前零互动，继续沿用旧形态 ROI 极低。`,
      action: optimizePlatforms[0].recommendation,
      platform: optimizePlatforms[0].platform,
      suggestedIdeaBody: `【渠道形态改造】针对 ${optimizePlatforms.map((p) => p.platformLabel).join('、')} 停止纯文字/静态动态，切换视频投稿或 Postiz 自动分发 + 首楼放链。`,
    });
  }

  // 2. Winner attribution
  const winner = workHeats[0];
  if (winner && winner.heatScore > 0) {
    recommendations.push({
      id: `rec_win_${winner.workId}_${winner.platform}`,
      category: 'winner_attribution',
      categoryLabel: '赢家归因',
      priority: 'high',
      title: `复用当前赢家模板：《${winner.workTitle.slice(0, 26)}》(${winner.platformLabel})`,
      rationale: `Heat Score ${winner.heatScore}/100，曝光 ${winner.views} · 赞 ${winner.likes} · 藏 ${winner.saves} · 评 ${winner.comments}。`,
      action: '提取该期标题钩子与视觉版式，直接套用到下一期 W2/W3 选题。',
      workId: winner.workId,
      platform: winner.platform,
      suggestedIdeaBody: `【赢家复刻】拆解《${winner.workTitle}》在 ${winner.platformLabel}（Heat ${winner.heatScore}）的标题钩子与配图节奏，做同系列续篇。`,
    });
  }

  // 3. 30-day evergreen refresh trigger
  const nowMs = now.getTime();
  for (const wh of workHeats) {
    const pubMs = Date.parse(wh.publishedAt);
    const ageDays = Number.isFinite(pubMs) ? Math.floor((nowMs - pubMs) / 86_400_000) : 0;
    if (wh.curveType === 'long_tail_search' && (ageDays >= 30 || wh.views >= 50)) {
      recommendations.push({
        id: `rec_evergreen_${wh.workId}_${wh.platform}`,
        category: 'evergreen_refresh',
        categoryLabel: '30 天长尾返场',
        priority: ageDays >= 30 ? 'high' : 'low',
        title:
          ageDays >= 30
            ? `已满 ${ageDays} 天，可触发长尾返场：《${wh.workTitle.slice(0, 22)}》`
            : `长尾潜力观察：《${wh.workTitle.slice(0, 22)}》(${wh.platformLabel})`,
        rationale: `${wh.platformLabel} 属于长尾搜索型曲线，当前已累计 ${wh.views} 阅读 / ${wh.saves} 收藏。`,
        action: ageDays >= 30 ? '补充最新实测数据，改写为图文精华/短视频二次分发。' : '满 30 天时自动提醒二次改写与返场。',
        workId: wh.workId,
        platform: wh.platform,
        suggestedIdeaBody: `【长尾返场】基于《${wh.workTitle}》在 ${wh.platformLabel} 的长尾搜索表现，补充最新实测数据做一次 30 天返场更新。`,
      });
      break;
    }
  }

  // 4. Audience comments -> WorkDeck ideas
  for (let i = 0; i < Math.min(3, audienceComments.length); i++) {
    const c = audienceComments[i];
    recommendations.push({
      id: `rec_comment_${i}`,
      category: 'comment_to_idea',
      categoryLabel: '评论回流选题',
      priority: 'high',
      title: `读者高价值反馈（${c.platformLabel}）：「${c.comment.slice(0, 32)}${c.comment.length > 32 ? '…' : ''}」`,
      rationale: `来自作品 ${c.workId} 的真实评论原话，可直接转为下一期精准痛点选题。`,
      action: '点击「回流 WorkDeck 选题」写入 Inbox，进入下周创作排期。',
      workId: c.workId,
      platform: c.platform,
      suggestedIdeaBody: `【读者评论选题】来源 ${c.platformLabel}（${c.workId}）：「${c.comment}」—— 围绕该真实疑问展开一篇实测/对比内容。`,
    });
  }

  const totalSamples = workHeats.length;
  const weightedHeatIndex =
    totalSamples > 0 ? Math.round(workHeats.reduce((a, b) => a + b.heatScore, 0) / totalSamples) : 0;
  const totalViewsAll = workHeats.reduce((a, b) => a + b.views, 0);
  const totalHighIntentAll = workHeats.reduce((a, b) => a + b.saves + b.comments + b.clicks, 0);
  const highIntentRatePct =
    totalViewsAll > 0 ? Number(((totalHighIntentAll / totalViewsAll) * 100).toFixed(1)) : 0;
  const topPlat = platformSummaries[0];

  return {
    generatedAt: now.toISOString(),
    sampleCount: totalSamples,
    lowConfidence: totalSamples < 5,
    kpis: {
      weightedHeatIndex,
      highIntentRatePct,
      topRoiPlatform: topPlat ? topPlat.platformLabel : '暂无数据',
      topRoiPlatformScore: topPlat ? topPlat.avgHeatScore : 0,
      pendingDecisionsCount: recommendations.length,
    },
    platformSummaries,
    workHeats,
    recommendations,
    audienceComments,
    radarSources: [
      {
        id: 'linkdigest-mcp',
        name: 'linkdigest-mcp（30 天热议痛点雷达）',
        mode: 'mcp_readonly',
        description: '只读抓取近 30 天社区高讨论链接与摘要，供 trending-curator 提炼真实痛点选题。',
      },
      {
        id: 'xiaohongshu-mcp-readonly',
        name: 'everyinfra/xiaohongshu-mcp（可选只读观察）',
        mode: 'mcp_readonly',
        description: '仅用于只读检索公开热帖与评论趋势，严格不参与发布写入（发布坚持 BYO-CUA 单会话锁）。',
      },
      {
        id: 'byo-cua-inspect',
        name: 'BYO-CUA T+24h/7d/30d 巡检指令',
        mode: 'cua_inspect',
        description: '运行 aimake cua prompt --inspect 生成巡检 Prompt，把最新互动与高赞评论写回 ledger.jsonl。',
      },
    ],
  };
}

export async function pushIdeaToWorkDeck(opts: {
  body: string;
  actor?: string;
  workdeckDir?: string;
  fallbackFile?: string;
}): Promise<{ ok: boolean; via: 'workdeck_cli' | 'local_markdown'; detail: string }> {
  const actor = opts.actor || 'aimake';
  const workdeckBin = process.env.WORKDECK_BIN || '/opt/homebrew/bin/workdeck';
  const workdeckDir =
    opts.workdeckDir ||
    process.env.WORKDECK_HOME ||
    path.join(process.env.HOME || '', 'Github', '.workdeck');

  try {
    const { stdout } = await execFileAsync(
      workdeckBin,
      ['--dir', workdeckDir, 'idea', 'add', '--body', opts.body, '--reporter', actor],
      { timeout: 8000 }
    );
    return { ok: true, via: 'workdeck_cli', detail: stdout.trim().slice(0, 400) };
  } catch {
    const fallback = path.resolve(opts.fallbackFile || path.join(process.cwd(), 'insights-ideas.md'));
    await fs.mkdir(path.dirname(fallback), { recursive: true });
    await fs.appendFile(fallback, `- [${new Date().toISOString().slice(0, 10)}] (${actor}) ${opts.body}\n`, 'utf8');
    return { ok: true, via: 'local_markdown', detail: fallback };
  }
}
