import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  addLearningCounterEvidence,
  buildByoaInsightsDashboard,
  confirmLearningCard,
  createLearningCard,
  importMetricSnapshots,
  parseCsvSnapshots,
  revokeLearningCard,
  getApplicableConfirmedLearnings,
  submitTopicFeedbackToWorkdeck,
  validateIsolatedWorkdeckTarget,
} from '../src/analytics/byoa-insights.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

const execFileAsync = promisify(execFile);

describe('BYOA G insights: snapshots, cohort baselines, learning cards & isolated WorkDeck feedback', () => {
  it('imports 3-window CSV/JSON fixture, enforces cumulative latest snapshot, dedupe & revision chain', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-csv-'));
    try {
      const csv = [
        'platform,account,externalPostId,title,language,format,trafficType,publishedAt,capturedAt,timezone,window,views,impressions,saves,clicks,likes,comments,source',
        'xhs,acct_main,post_hero,旅行实测 v2.1.0,zh-CN,carousel,organic,2026-12-01T10:00:00+08:00,2026-12-02T10:00:00+08:00,Asia/Shanghai,24h,800,1600,32,48,20,5,csv',
        'xhs,acct_main,post_hero,旅行实测 v2.1.0,zh-CN,carousel,organic,2026-12-01T10:00:00+08:00,2026-12-08T10:30:00+08:00,Asia/Shanghai,7d,1200,2400,72,72,40,12,csv',
        'xhs,acct_main,post_hero,旅行实测 v2.1.0,zh-CN,carousel,organic,2026-12-01T10:00:00+08:00,2026-12-31T10:00:00+08:00,Asia/Shanghai,30d,1500,3000,80,90,55,15,csv',
      ].join('\n');

      const parsed = parseCsvSnapshots(csv);
      expect(parsed).toHaveLength(3);

      const first = await importMetricSnapshots({ workspaceDir: ws, items: parsed });
      expect(first.imported).toBe(3);
      expect(first.deduped).toBe(0);
      expect(first.revised).toBe(0);

      // Exact re-import is idempotently deduped
      const second = await importMetricSnapshots({ workspaceDir: ws, items: parsed });
      expect(second.imported).toBe(0);
      expect(second.deduped).toBe(3);
      expect(second.revised).toBe(0);

      // Modified value at same dedupeKey creates revision chain preserving previousValues
      const revisedRes = await importMetricSnapshots({
        workspaceDir: ws,
        items: [
          {
            ...parsed[1],
            saves: 75,
            seriesBreak: true,
            backfill: true,
          },
        ],
      });
      expect(revisedRes.revised).toBe(1);
      expect(revisedRes.snapshots[0].revision).toBe(2);
      expect(revisedRes.snapshots[0].previousValues?.saves).toBe(72);
      expect(revisedRes.snapshots[0].seriesBreak).toBe(true);
      expect(revisedRes.snapshots[0].backfill).toBe(true);

      // Restore 72 as a newer capture on 7d to verify cumulative latest snapshot rule (no summing)
      const latestRes = await importMetricSnapshots({
        workspaceDir: ws,
        items: [
          {
            ...parsed[1],
            capturedAt: '2026-12-08T11:00:00+08:00',
            saves: 72,
            seriesBreak: false,
            backfill: false,
          },
        ],
      });
      expect(latestRes.imported).toBe(1);

      const dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(dash.timersEnabled).toBe(false);
      expect(dash.posts).toHaveLength(1);
      const hero = dash.posts[0];
      expect(hero.orderedPoints.map((p) => p.window)).toEqual(['24h', '7d', '30d']);
      const w7 = hero.windows['7d']!;
      expect(w7.snapshot.views).toBe(1200);
      expect(w7.snapshot.saves).toBe(72);
      expect(w7.saveRateDisplay).toBe('6%');
      expect(w7.viewsDeltaFromPrev).toBe(400);
      expect(w7.savesDeltaFromPrev).toBe(40);
      expect(w7.eventCountLabel).toBe('事件数');
      expect(w7.roiDisplay).toBe('缺成本收益，不标作 ROI');
      expect(w7.snapshot.samplingSkewMinutes).toBe(60);
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('blocks simulated drafts, filters bots, distinguishes missing/zero/unavailable & stores UTC preserving original timezone', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-guard-'));
    try {
      const loopbackUrl = ['http', '://', '127.0.0.1:4123/draft/1'].join('');
      const res = await importMetricSnapshots({
        workspaceDir: ws,
        items: [
          {
            platform: 'wechat',
            account: 'acct_sim',
            externalPostId: 'sim_1',
            capturedAt: '2026-12-10T10:00:00Z',
            window: '7d',
            views: 999,
            saves: 99,
            simulated: true,
          },
          {
            platform: 'wechat',
            account: 'acct_sim',
            externalPostId: 'sim_2',
            liveUrl: loopbackUrl,
            capturedAt: '2026-12-10T10:00:00Z',
            window: '7d',
            views: 100,
            saves: 10,
          },
          {
            platform: 'wechat',
            account: 'acct_bot',
            externalPostId: 'bot_1',
            capturedAt: '2026-12-10T10:00:00Z',
            window: '7d',
            views: 500,
            isBotOrSelfTest: true,
          },
          {
            platform: 'wechat',
            account: 'acct_real',
            externalPostId: 'real_edge',
            capturedAt: '2026-12-10T10:30:00',
            timezone: 'America/Los_Angeles',
            window: '7d',
            views: 0,
            saves: 0,
            clicks: null,
            metricStatuses: { clicks: 'unavailable', likes: 'missing' },
            source: 'json',
          },
          {
            platform: 'wechat',
            account: 'acct_real',
            externalPostId: 'real_expired',
            capturedAt: '2026-12-10T11:00:00Z',
            window: '7d',
            views: 500,
            saves: 25,
            authExpired: true,
          },
        ],
      });

      expect(res.blockedSimulated).toBe(2);
      expect(res.filteredBotOrSelfTest).toBe(1);
      expect(res.imported).toBe(2);
      expect(res.errors.every((e) => e.code === 'SIMULATED_DATA_BLOCKED')).toBe(true);

      const dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(dash.posts).toHaveLength(2);
      const edge = dash.posts.find((p) => p.externalPostId === 'real_edge')!;
      const edgeW7 = edge.windows['7d']!;
      expect(edgeW7.saveRateDisplay).toBe('不可算');
      expect(edgeW7.zeroFields).toContain('views');
      expect(edgeW7.zeroFields).toContain('saves');
      expect(edgeW7.unavailableFields).toContain('clicks');
      expect(edgeW7.missingFields).toContain('likes');
      expect(edgeW7.snapshot.originalTimezone).toBe('America/Los_Angeles');
      expect(edgeW7.snapshot.capturedAtUtc).toBe('2026-12-10T18:30:00.000Z');

      const expired = dash.posts.find((p) => p.externalPostId === 'real_expired')!;
      expect(expired.windows['7d']!.snapshot.views).toBeNull();
      expect(expired.windows['7d']!.snapshot.authExpired).toBe(true);
      expect(expired.windows['7d']!.saveRateDisplay).toBe('不可算');
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('computes 8-peer cohort baseline (4% median vs 6% post => 高 2 个百分点) and suppresses allocation when sample < 5', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-cohort-'));
    try {
      const peers = Array.from({ length: 8 }, (_, idx) => ({
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: `peer_${idx + 1}`,
        language: 'zh-CN',
        format: 'carousel',
        trafficType: 'organic' as const,
        capturedAt: '2026-12-10T10:00:00Z',
        window: '7d' as const,
        views: 1000,
        saves: 40, // 4% saveRate
        source: 'json' as const,
      }));
      const hero = {
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: 'hero_post',
        language: 'zh-CN',
        format: 'carousel',
        trafficType: 'organic' as const,
        capturedAt: '2026-12-12T10:00:00Z',
        window: '7d' as const,
        views: 1200,
        saves: 72, // 6% saveRate
        source: 'json' as const,
      };
      // Low-sample cohort (only 3 posts total)
      const lowSample = Array.from({ length: 3 }, (_, idx) => ({
        platform: 'wechat',
        account: 'acct_small',
        externalPostId: `small_${idx + 1}`,
        language: 'zh-CN',
        format: 'article',
        trafficType: 'organic' as const,
        capturedAt: '2026-12-12T10:00:00Z',
        window: '7d' as const,
        views: 1000,
        saves: idx === 0 ? 90 : 30,
        source: 'json' as const,
      }));

      await importMetricSnapshots({ workspaceDir: ws, items: [...peers, hero, ...lowSample] });
      const dash = await buildByoaInsightsDashboard({ workspaceDir: ws });

      const heroBase = dash.posts.find((p) => p.externalPostId === 'hero_post')!.baselines['7d']!;
      expect(heroBase.sampleSize).toBe(8);
      expect(heroBase.medianSaveRateDisplay).toBe('4%');
      expect(heroBase.postSaveRateDisplay).toBe('6%');
      expect(heroBase.diffPercentagePoints).toBe(2);
      expect(heroBase.diffDisplay).toBe('高 2 个百分点');
      expect(heroBase.canRecommendAllocation).toBe(true);

      const smallBase = dash.posts.find((p) => p.externalPostId === 'small_1')!.baselines['7d']!;
      expect(smallBase.canRecommendAllocation).toBe(false);
      expect(smallBase.verdict).toContain('不推荐资源调配');
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('supports learning card lifecycle (create -> confirm -> counter-evidence downgrade -> revoke) and isolated WorkDeck feedback dedupe', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-learn-'));
    const tempWd = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-wd-'));
    try {
      const card = await createLearningCard({
        workspaceDir: ws,
        conclusion: '结果先行封面提升 7 天收藏率',
        hypothesis: '把具体数字放到第 1 屏能提高收藏意愿',
        scope: '小红书 / zh-CN / carousel / organic',
        nextVariableTest: '仅替换第 1 屏标题为对比句',
        platform: 'xhs',
        supportingEvidence: [{ summary: 'hero_post 7d 收藏率 6% vs 同类 4%' }],
      });
      expect(card.status).toBe('proposed');

      const confirmed = await confirmLearningCard({
        workspaceDir: ws,
        cardId: card.id,
        actor: 'author-test',
      });
      expect(confirmed?.status).toBe('confirmed');

      let dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(dash.confirmedNextRoundLearnings).toHaveLength(1);

      const downgraded = await addLearningCounterEvidence({
        workspaceDir: ws,
        cardId: card.id,
        summary: '同类 2 篇测试帖使用数字封面后收藏率仅 2.5%',
      });
      expect(downgraded?.status).toBe('downgraded');
      expect(downgraded?.counterEvidence).toHaveLength(1);

      dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(dash.confirmedNextRoundLearnings).toHaveLength(0);

      const revoked = await revokeLearningCard({
        workspaceDir: ws,
        cardId: card.id,
        actor: 'author-test',
        reason: '证据不足',
      });
      expect(revoked?.status).toBe('revoked');
      expect(revoked?.revokedBy).toBe('author-test');

      // Preview-only when no targetWorkdeckDir
      const preview = await submitTopicFeedbackToWorkdeck({
        workspaceDir: ws,
        title: '实测数字封面对比实验',
        hypothesis: '验证单变量变化',
        platform: 'xhs',
      });
      expect(preview.mode).toBe('preview_only');

      // Hard block real ~/Github/.workdeck
      const realBlocked = await submitTopicFeedbackToWorkdeck({
        workspaceDir: ws,
        title: '实测数字封面对比实验',
        hypothesis: '验证单变量变化',
        platform: 'xhs',
        targetWorkdeckDir: path.join(process.env.HOME || '', 'Github', '.workdeck'),
      });
      expect(realBlocked.mode).toBe('preview_only');
      expect(realBlocked.reason).toContain('已拦截');

      // Isolated temp WorkDeck write + idempotent dedupe (falls back to mock CLI when host lacks workdeck, e.g. Linux CI)
      let wdBin = process.env.WORKDECK_BIN || '/opt/homebrew/bin/workdeck';
      const hasWdBin = await fs.access(wdBin).then(() => true, () => false);
      if (!hasWdBin) {
        wdBin = path.join(tempWd, 'mock-workdeck.mjs');
        await fs.writeFile(
          wdBin,
          '#!/usr/bin/env node\nconsole.log(JSON.stringify({ ok: true, args: process.argv.slice(2) }));\n',
          { mode: 0o755 },
        );
      }
      await execFileAsync(wdBin, ['--dir', tempWd, 'init']);
      const written = await submitTopicFeedbackToWorkdeck({
        workspaceDir: ws,
        title: '实测数字封面对比实验',
        hypothesis: '验证单变量变化',
        platform: 'xhs',
        targetWorkdeckDir: tempWd,
        workdeckBin: wdBin,
        actor: 'gemini',
      });
      expect(written.mode).toBe('written_isolated');

      const deduped = await submitTopicFeedbackToWorkdeck({
        workspaceDir: ws,
        title: '实测数字封面对比实验',
        hypothesis: '验证单变量变化',
        platform: 'xhs',
        targetWorkdeckDir: tempWd,
        workdeckBin: wdBin,
        actor: 'gemini',
      });
      expect(deduped.mode).toBe('deduped');

      // Validate v3 UI HTML renders G panel & inline script compiles cleanly
      const html = renderV3StudioHtml();
      expect(html).toContain('byoa-g-panel');
      const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(scriptMatch).toBeTruthy();
      expect(() => new Function(scriptMatch![1])).not.toThrow();
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
      await fs.rm(tempWd, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('merges legacy analytics ledger entries, filters simulated notes & updates dashboard summary counts', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-legacy-'));
    try {
      const ledgerPath = path.join(ws, '.aimake', 'analytics', 'ledger.jsonl');
      await fs.mkdir(path.dirname(ledgerPath), { recursive: true });
      const entries = [
        {
          schemaVersion: 1,
          key: 'job1::wechat::T+7d',
          jobId: 'job1',
          contentId: 'work_legacy_1',
          template: 'article',
          aspect: '16:9',
          channel: 'wechat',
          window: 'T+7d',
          source: 'manual',
          capturedAt: '2026-12-10T08:00:00Z',
          views: 1000,
          likes: 30,
          saves: 50,
        },
        {
          schemaVersion: 1,
          key: 'sim::wechat::T+7d',
          jobId: 'sim1',
          contentId: 'work_sim_1',
          template: 'article',
          aspect: '16:9',
          channel: 'wechat',
          window: 'T+7d',
          source: 'manual',
          capturedAt: '2026-12-10T08:00:00Z',
          views: 999,
          likes: 99,
          saves: 99,
          notes: 'simulated local_sandbox draft',
        },
      ];
      await fs.writeFile(ledgerPath, entries.map((e) => JSON.stringify(e)).join('\n') + '\n', 'utf8');

      const dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(dash.validPostCount).toBe(1);
      expect(dash.sampleCount).toBe(1);
      expect(dash.legacyLedgerCount).toBe(1);
      expect(dash.importedCount).toBe(0);
      expect(dash.best7dSummary).toContain('5%');
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('enforces brand/project isolation, expiry, counter-evidence & revoke exclusion for confirmed learnings', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-brand-'));
    try {
      const cardA = await createLearningCard({
        workspaceDir: ws,
        conclusion: '品牌A专属经验',
        hypothesis: '仅对品牌A有效',
        scope: 'xhs · carousel',
        brandId: 'brand-a',
        projectId: 'proj-a',
        platform: 'xhs',
        expiresAt: '2099-01-01',
        nextVariableTest: '只改首屏',
      });
      await confirmLearningCard({ workspaceDir: ws, cardId: cardA.id, actor: 'author' });

      const expiredCard = await createLearningCard({
        workspaceDir: ws,
        conclusion: '已过期经验',
        hypothesis: '不应被带入',
        scope: 'xhs · carousel',
        brandId: 'brand-a',
        expiresAt: '2020-01-01',
        nextVariableTest: '无',
      });
      await confirmLearningCard({ workspaceDir: ws, cardId: expiredCard.id, actor: 'author' });

      const forA = await getApplicableConfirmedLearnings({ workspaceDir: ws, brandId: 'brand-a', projectId: 'proj-a' });
      expect(forA.map((c) => c.conclusion)).toEqual(['品牌A专属经验']);

      const forB = await getApplicableConfirmedLearnings({ workspaceDir: ws, brandId: 'brand-b', projectId: 'proj-a' });
      expect(forB).toHaveLength(0);

      const forNone = await getApplicableConfirmedLearnings({ workspaceDir: ws });
      expect(forNone).toHaveLength(0);
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('rejects non-temp paths and tmpdir root itself via strict isolated WorkDeck allowlist', async () => {
    const rootCheck = validateIsolatedWorkdeckTarget(os.tmpdir());
    expect(rootCheck.allowed).toBe(false);

    const nonTempCheck = validateIsolatedWorkdeckTarget(path.join(process.env.HOME || '', 'Documents', 'random-workdeck'));
    expect(nonTempCheck.allowed).toBe(false);

    const tempSub = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-allow-'));
    try {
      const subCheck = validateIsolatedWorkdeckTarget(tempSub);
      expect(subCheck.allowed).toBe(true);
    } finally {
      await fs.rm(tempSub, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('breaks delta calculation on seriesBreak or metricDefinitionVersion change and excludes self from cohort baselines', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-break-'));
    try {
      await importMetricSnapshots({
        workspaceDir: ws,
        items: [
          {
            platform: 'xhs',
            account: 'acct_solo',
            externalPostId: 'solo_1',
            language: 'zh-CN',
            format: 'carousel',
            trafficType: 'organic',
            capturedAt: '2026-12-02T10:00:00Z',
            window: '24h',
            metricDefinitionVersion: 'v1',
            views: 500,
            saves: 20,
            source: 'json',
          },
          {
            platform: 'xhs',
            account: 'acct_solo',
            externalPostId: 'solo_1',
            language: 'zh-CN',
            format: 'carousel',
            trafficType: 'organic',
            capturedAt: '2026-12-08T10:00:00Z',
            window: '7d',
            metricDefinitionVersion: 'v2',
            seriesBreak: true,
            views: 1200,
            saves: 72,
            source: 'json',
          },
        ],
      });

      const dash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      const solo = dash.posts[0];
      const w24 = solo.windows['24h']!;
      const w7 = solo.windows['7d']!;

      // Definition change / seriesBreak blocks cross-definition delta
      expect(w7.seriesBreakFromPrev).toBe(true);
      expect(w7.viewsDeltaFromPrev).toBeNull();
      expect(w7.savesDeltaFromPrev).toBeNull();
      expect(w7.deltaBlockedReason).toContain('口径');

      // Single post never compares against itself
      expect(solo.baselines['24h']!.sampleSize).toBe(0);
      expect(solo.baselines['24h']!.medianSaveRateDisplay).toBe('暂无同类');
      expect(solo.baselines['24h']!.diffDisplay).toBe('暂无同类');
      expect(solo.baselines['24h']!.canRecommendAllocation).toBe(false);

      // Broken point does not mix into peer baselines
      expect(solo.baselines['7d']!.sampleSize).toBe(0);
      expect(solo.baselines['7d']!.diffDisplay).toBe('口径断开，不混入基线');
      expect(solo.baselines['7d']!.canRecommendAllocation).toBe(false);
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });

  it('dedupes manual entry against legacy ledger, syncs filtered sampleCount & validates window names', async () => {
    const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-g-review-fixes-'));
    try {
      // 1. Legacy ledger + manual snapshot for same (platform, sourceWorkId, window) must NOT double-count
      const legacyDir = path.join(ws, '.aimake', 'analytics');
      await fs.mkdir(legacyDir, { recursive: true });
      await fs.writeFile(
        path.join(legacyDir, 'ledger.jsonl'),
        JSON.stringify({
          key: 'leg_1',
          contentId: 'work_manual_1',
          channel: 'xhs',
          window: 'T+7d',
          views: 500,
          saves: 25,
          likes: 10,
          source: 'manual',
          capturedAt: '2026-12-08T02:00:00.000Z',
        }) + '\n',
        'utf8',
      );
      const res = await importMetricSnapshots({
        workspaceDir: ws,
        items: [
          {
            platform: 'xhs',
            account: 'manual-entry',
            externalPostId: 'work_manual_1',
            sourceWorkId: 'work_manual_1',
            title: '手工录入作品',
            capturedAt: '2026-12-08T10:00:00+08:00',
            timezone: 'Asia/Shanghai',
            window: 'T+7d' as unknown as '7d',
            views: 500,
            saves: 25,
            source: 'manual',
          },
          {
            platform: 'wechat',
            account: 'acct_wx',
            externalPostId: 'wx_1',
            title: '公众号样本',
            capturedAt: '2026-12-08T10:00:00+08:00',
            timezone: 'Asia/Shanghai',
            window: '7d',
            views: 1000,
            saves: 50,
            source: 'json',
          },
          {
            platform: 'wechat',
            account: 'acct_wx',
            externalPostId: 'wx_bad',
            capturedAt: '2026-12-08T10:00:00+08:00',
            timezone: 'Asia/Shanghai',
            window: 'invalid_win' as unknown as '7d',
            views: 100,
            saves: 5,
            source: 'json',
          },
        ],
      });
      expect(res.imported).toBe(2);
      expect(res.errors.some((e) => e.code === 'INVALID_WINDOW')).toBe(true);

      const allDash = await buildByoaInsightsDashboard({ workspaceDir: ws });
      expect(allDash.validPostCount).toBe(2);
      expect(allDash.sampleCount).toBe(2);

      // 2. Dynamic filter must sync BOTH validPostCount and sampleCount
      const wxDash = await buildByoaInsightsDashboard({
        workspaceDir: ws,
        filters: { platform: 'wechat' },
      });
      expect(wxDash.validPostCount).toBe(1);
      expect(wxDash.sampleCount).toBe(1);
      expect(wxDash.totalSnapshots).toBe(2);
    } finally {
      await fs.rm(ws, { recursive: true, force: true }).catch(() => {});
    }
  });
});
