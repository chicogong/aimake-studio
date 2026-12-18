import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  generateAnalyticsReport,
  importCreatorMetrics,
  ingestFeedbackToWorkDeck,
  logJobMetrics,
  parseCreatorMetricsTable,
  pullAllWorkspaceMetrics,
  pullXMetricsForJob,
  readAnalyticsLedger,
} from '../src/analytics/index.js';
import { initJob, renderJob } from '../src/jobs/job-bus.js';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';

const execFileAsync = promisify(execFile);
const tempDirs: string[] = [];

async function makeTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-seller-p2-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Seller Closed-Loop Phase 2: Collectors, Attribution Report, MCP & WorkDeck Feedback', () => {
  it('pulls X API public_metrics into metrics.json v2 and ledger.jsonl', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('X 数据回流实测', {
      workspaceDir: ws,
      template: 'xhs-swiss-grid',
      channels: ['x'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    const rendered = await renderJob(created.jobDir, {
      formats: ['html'],
      hookStyle: 'demo-first',
    });

    // Simulate a published X externalPostId in handoff.json
    const handoff = JSON.parse(await fs.readFile(rendered.handoffPath, 'utf8'));
    handoff.items[0].status = 'published';
    handoff.items[0].externalPostId = 'tw_998877';
    await fs.writeFile(rendered.handoffPath, JSON.stringify(handoff, null, 2), 'utf8');

    const mockOrigin = ['http:', '', 'mock-x-metrics.local'].join('/');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      expect(String(input)).toContain('/2/tweets/tw_998877?tweet.fields=public_metrics');
      return new Response(
        JSON.stringify({
          data: {
            id: 'tw_998877',
            public_metrics: {
              impression_count: 14500,
              like_count: 260,
              bookmark_count: 190,
              reply_count: 34,
              retweet_count: 42,
              quote_count: 8,
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    });

    const pullRes = await pullXMetricsForJob(created.jobDir, {
      workspaceDir: ws,
      window: 'T+24h',
      env: { ...process.env, AIMAKE_CHANNEL_TEST_ORIGIN: mockOrigin, AIMAKE_X_BEARER_TOKEN: 'tok' },
    });
    expect(pullRes.status).toBe('pulled');
    expect(pullRes.logged?.entry.views).toBe(14500);
    expect(pullRes.logged?.entry.saves).toBe(190);
    expect(pullRes.logged?.entry.shares).toBe(50);

    const allPull = await pullAllWorkspaceMetrics(ws, {
      window: 'T+7d',
      channels: ['x'],
      env: { ...process.env, AIMAKE_CHANNEL_TEST_ORIGIN: mockOrigin, AIMAKE_X_BEARER_TOKEN: 'tok' },
    });
    expect(allPull.ok).toBe(true);
    expect(allPull.pulledCount).toBe(1);

    const ledger = await readAnalyticsLedger(ws);
    expect(ledger).toHaveLength(2); // T+24h + T+7d
  });

  it('imports Xiaohongshu & WeChat Chinese/English CSV metrics and matches jobs automatically', async () => {
    const ws = await makeTempWorkspace();
    const job1 = await initJob('极简杂志封面排版实测', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      channels: ['xhs'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    const job2 = await initJob('公众号长文深度复盘', {
      workspaceDir: ws,
      template: 'wechat-editorial',
      channels: ['wechat'],
      now: new Date('2026-12-17T09:00:00Z'),
    });

    const csv = [
      '标题,渠道,曝光量,点赞,收藏,评论,官网访问,复制指令点击,钩子',
      '极简杂志封面排版实测,xhs,1.2万,420,890,56,145,28,editorial-cover',
      '公众号长文深度复盘,wechat,3.5k,110,95,18,60,9,data-contrast',
      '未匹配外部帖子,xhs,500,10,5,1,0,0,plain',
    ].join('\n');

    const parsed = parseCreatorMetricsTable(csv);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]!.views).toBe(12000);
    expect(parsed[1]!.views).toBe(3500);

    const imported = await importCreatorMetrics({
      workspaceDir: ws,
      rawText: csv,
      defaultChannel: 'xhs',
      defaultWindow: 'T+24h',
    });
    expect(imported.ok).toBe(true);
    expect(imported.importedCount).toBe(2);
    expect(imported.unmatchedCount).toBe(1);
    expect(imported.imported.map((r) => r.jobId).sort()).toEqual(
      [job1.manifest.id, job2.manifest.id].sort()
    );
  });

  it('generates attribution report (Top/Bottom + highSignals), exposes MCP tools, and feeds high-signal items to WorkDeck', async () => {
    const ws = await makeTempWorkspace();
    const winnerJob = await initJob('高转化杂志封面', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      channels: ['xhs'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    const weakJob = await initJob('纯文字低效列表', {
      workspaceDir: ws,
      template: 'minimal-text',
      channels: ['xhs'],
      now: new Date('2026-12-17T08:30:00Z'),
    });

    await logJobMetrics(winnerJob.jobDir, {
      workspaceDir: ws,
      channel: 'xhs',
      window: 'T+24h',
      views: 12000,
      likes: 450,
      saves: 960,
      comments: 62,
      conversions: { siteVisits: 180, copyPromptClicks: 35 },
      hookStyle: 'editorial-cover',
      capturedAt: '2026-12-17T10:00:00Z',
    });
    await logJobMetrics(weakJob.jobDir, {
      workspaceDir: ws,
      channel: 'xhs',
      window: 'T+24h',
      views: 2000,
      likes: 20,
      saves: 15,
      comments: 2,
      conversions: { siteVisits: 5, copyPromptClicks: 0 },
      hookStyle: 'plain-list',
      capturedAt: '2026-12-17T10:05:00Z',
    });

    const report = await generateAnalyticsReport(ws, {
      since: '30d',
      now: new Date('2026-12-17T12:00:00Z'),
    });
    expect(report.entryCount).toBe(2);
    expect(report.topCombinations[0]!.template).toBe('xhs-warm-magazine');
    expect(report.bottomCombinations[0]!.template).toBe('minimal-text');
    expect(report.recommendations.length).toBeGreaterThanOrEqual(2);
    expect(report.highSignals.some((s) => s.type === 'winner')).toBe(true);
    expect(report.highSignals.some((s) => s.type === 'underperformer')).toBe(true);
    expect(report.highSignals.some((s) => s.type === 'conversion_breakout')).toBe(true);

    // WorkDeck reverse feedback dry-run & applied with mocked CLI runner
    const dryFeedback = await ingestFeedbackToWorkDeck(report, {
      workdeckDir: '/tmp/fake-workdeck',
      dryRun: true,
    });
    expect(dryFeedback.ok).toBe(true);
    expect(dryFeedback.dryRun).toBe(true);
    expect(dryFeedback.itemCount).toBeGreaterThanOrEqual(2);

    const invoked: Array<{ bin: string; args: string[] }> = [];
    const appliedFeedback = await ingestFeedbackToWorkDeck(report, {
      workdeckDir: '/tmp/fake-workdeck',
      workdeckBin: '/opt/homebrew/bin/workdeck',
      dryRun: false,
      execRunner: async (bin, args) => {
        invoked.push({ bin, args });
        return { stdout: '{"ok":true}', stderr: '' };
      },
    });
    expect(appliedFeedback.ok).toBe(true);
    expect(appliedFeedback.items.every((i) => i.status === 'ingested')).toBe(true);
    expect(invoked.length).toBe(appliedFeedback.itemCount);
    const idea = invoked.find(({ args }) => args[2] === 'inbox')!;
    expect(idea.args.slice(3, 5)).toEqual(['add', '--title']);
    expect(idea.args[5]).toMatch(/^\[P2\]\[aimake-studio\]/);
    const notice = invoked.find(({ args }) => args[2] === 'notice')!;
    expect(notice.args.slice(3, 5)).toEqual(['report', '--key']);
    expect(notice.args).toContain('--title');
    expect(invoked[0]!.args).toContain('--dir');
    expect(invoked[0]!.args).toContain('/tmp/fake-workdeck');

    // MCP tools/list & aimake_analytics_report
    const listResp = (await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' })) as {
      result: { tools: Array<{ name: string }> };
    };
    const names = listResp.result.tools.map((t) => t.name);
    expect(names).toContain('aimake_analytics_pull');
    expect(names).toContain('aimake_analytics_report');

    const repResp = (await handleMcpRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'aimake_analytics_report',
        arguments: { workspaceDir: ws, since: '30d', channel: 'xhs' },
      },
    })) as { result: { content: Array<{ text: string }> } };
    const repJson = JSON.parse(repResp.result.content[0]!.text);
    expect(repJson.ok).toBe(true);
    expect(repJson.topCombinations[0].template).toBe('xhs-warm-magazine');
  });

  it('exposes CLI aimake analytics import, report, and feedback --json end-to-end', async () => {
    const ws = await makeTempWorkspace();
    const cli = path.resolve('src/cli.ts');
    const runCli = async (args: string[]) => {
      const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx/esm', cli, ...args], {
        cwd: process.cwd(),
        env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
      });
      return JSON.parse(stdout);
    };

    const initOut = await runCli([
      'job',
      'init',
      'Phase 2 CLI 闭环测试',
      '-w',
      ws,
      '--channels',
      'xhs',
      '--json',
    ]);
    expect(initOut.ok).toBe(true);

    const csvPath = path.join(ws, 'xhs-export.csv');
    await fs.writeFile(
      csvPath,
      '标题,曝光,点赞,收藏,评论,官网访问,复制指令点击,钩子\nPhase 2 CLI 闭环测试,8600,320,640,44,120,24,editorial-cover\n',
      'utf8'
    );

    const importOut = await runCli([
      'analytics',
      'import',
      csvPath,
      '-w',
      ws,
      '--channel',
      'xhs',
      '--json',
    ]);
    expect(importOut.ok).toBe(true);
    expect(importOut.importedCount).toBe(1);

    const reportOut = await runCli([
      'analytics',
      'report',
      '-w',
      ws,
      '--since',
      '30d',
      '--json',
    ]);
    expect(reportOut.ok).toBe(true);
    expect(reportOut.entryCount).toBe(1);
    expect(reportOut.highSignals.length).toBeGreaterThanOrEqual(1);

    const feedbackOut = await runCli([
      'analytics',
      'feedback',
      '-w',
      ws,
      '--workdeck-dir',
      path.join(ws, '.workdeck'),
      '--json',
    ]);
    expect(feedbackOut.ok).toBe(true);
    expect(feedbackOut.dryRun).toBe(true);
    expect(feedbackOut.itemCount).toBeGreaterThanOrEqual(1);
  });
});
