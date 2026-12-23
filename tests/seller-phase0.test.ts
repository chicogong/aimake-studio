import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildPlgPinnedComment,
  buildCrossSiteUtmContent,
  buildCrossSiteUtmUrl,
  buildUtmParams,
  injectUtmParams,
  parseCrossSiteUtmContent,
  analyticsLedgerPath,
  logJobMetrics,
  normalizeJobMetrics,
  readAnalyticsLedger,
  readJobMetrics,
} from '../src/analytics/index.js';
import {
  defaultPublishModeForChannel,
  initJob,
  isValidJobChannel,
  normalizePublishHandoff,
  parseJobChannels,
  renderJob,
} from '../src/jobs/job-bus.js';
import { receiptId, readChannelReceipt, runChannelOperation } from '../src/publisher/channel-receipt.js';

const execFileAsync = promisify(execFile);
const tempDirs: string[] = [];

async function makeTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-seller-p0-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Seller Closed-Loop Phase 0: Handoff v2, UTM, Metrics v2 & Ledger', () => {
  it('supports expanded JobChannel list and default PublishMode mapping', () => {
    const channels = parseJobChannels('xhs,wechat,x,youtube,reddit,linkedin,zhihu,juejin,web,video');
    expect(channels).toEqual([
      'xhs',
      'wechat',
      'x',
      'youtube',
      'reddit',
      'linkedin',
      'zhihu',
      'juejin',
      'web',
      'video',
    ]);
    expect(isValidJobChannel('x')).toBe(true);
    expect(isValidJobChannel('unknown-platform')).toBe(false);
    expect(defaultPublishModeForChannel('x')).toBe('api_auto');
    expect(defaultPublishModeForChannel('wechat')).toBe('api_draft');
    expect(defaultPublishModeForChannel('xhs')).toBe('cdp_draft');
    expect(defaultPublishModeForChannel('youtube')).toBe('postiz_draft');
    expect(defaultPublishModeForChannel('pdf')).toBe('manual_pack');
  });

  it('builds deterministic UTM parameters and injects them without clobbering existing query or hash', () => {
    const utm = buildUtmParams({
      channel: 'x',
      jobId: '2026-12-17-seller-loop',
      template: 'xhs-warm-magazine',
      campaign: 'aimake-v2-3',
    });
    expect(utm).toEqual({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'aimake-v2-3',
      utm_content: '2026-12-17-seller-loop__xhs-warm-magazine',
    });

    const base = ['https:', '', 'example.com', 'works', 'demo/?ref=nav#top'].join('/');
    const injected = injectUtmParams(base, utm);
    const parsed = new URL(injected);
    expect(parsed.searchParams.get('ref')).toBe('nav');
    expect(parsed.searchParams.get('utm_source')).toBe('x');
    expect(parsed.searchParams.get('utm_medium')).toBe('social');
    expect(parsed.searchParams.get('utm_campaign')).toBe('aimake-v2-3');
    expect(parsed.searchParams.get('utm_content')).toBe('2026-12-17-seller-loop__xhs-warm-magazine');
    expect(parsed.hash).toBe('#top');

    const zhComment = buildPlgPinnedComment({
      targetUrl: injected,
      template: 'xhs-warm-magazine',
      locale: 'zh-CN',
    });
    expect(zhComment).toContain('@Aimake Studio');
    expect(zhComment).toContain('utm_source=x');
  });

  it('upgrades legacy v1 PublishHandoff to v2 and preserves v2 fields on renderJob', async () => {
    const v1 = {
      schemaVersion: 1,
      jobId: '2026-12-15-legacy',
      title: 'Legacy Post',
      updatedAt: '2026-12-15T00:00:00Z',
      items: [
        {
          channel: 'wechat',
          status: 'published',
          title: 'Legacy Post',
          summary: 'Old summary',
          files: ['renders/article.wechat.html'],
          tags: ['ai'],
          publishedAt: '2026-12-15T01:00:00Z',
        },
      ],
    };

    const upgraded = normalizePublishHandoff(v1, {
      jobId: '2026-12-15-legacy',
      template: 'xhs-swiss-grid',
      aspect: '3:4',
    });
    expect(upgraded).not.toBeNull();
    expect(upgraded!.schemaVersion).toBe(2);
    expect(upgraded!.contentId).toBe('2026-12-15-legacy');
    expect(upgraded!.items[0]!.publishMode).toBe('api_draft');
    expect(upgraded!.items[0]!.copy.title).toBe('Legacy Post');
    expect(upgraded!.items[0]!.copy.body).toBe('Old summary');
    expect(upgraded!.items[0]!.status).toBe('published');

    const ws = await makeTempWorkspace();
    const created = await initJob('Seller 闭环契约验证', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      channels: ['xhs', 'x', 'wechat'],
      now: new Date('2026-12-17T08:00:00Z'),
    });

    const rendered = await renderJob(created.jobDir, {
      formats: ['html', 'wechat'],
      campaign: 'v2-3-alpha',
      hookStyle: 'data-contrast',
      videoFiles: ['renders/promo-9x16.mp4'],
    });
    const handoff = JSON.parse(await fs.readFile(rendered.handoffPath, 'utf8'));
    expect(handoff.schemaVersion).toBe(2);
    expect(handoff.contentId).toBe(created.manifest.id);
    expect(handoff.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(handoff.hookStyle).toBe('data-contrast');
    expect(handoff.items).toHaveLength(3);

    const xItem = handoff.items.find((i: { channel: string }) => i.channel === 'x');
    expect(xItem.publishMode).toBe('api_auto');
    expect(xItem.utm.utm_source).toBe('x');
    expect(xItem.utm.utm_campaign).toBe('v2-3-alpha');
    expect(xItem.targetUrl).toContain('utm_source=x');
    expect(xItem.targetUrl).toContain('utm_campaign=v2-3-alpha');
    expect(xItem.copy.pinnedComment).toContain('utm_source=x');
    expect(xItem.videoFiles).toEqual(['renders/promo-9x16.mp4']);
  });

  it('upgrades v1 metrics.json to v2 and upserts .aimake/analytics/ledger.jsonl idempotently', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('数据回流账本验证', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      channels: ['xhs', 'x'],
      now: new Date('2026-12-17T08:00:00Z'),
    });

    // Seed a legacy v1 metrics.json first
    const legacyMetricsPath = path.join(created.jobDir, 'analytics', 'metrics.json');
    await fs.writeFile(
      legacyMetricsPath,
      JSON.stringify({
        schemaVersion: 1,
        jobId: created.manifest.id,
        updatedAt: '2026-12-17T08:30:00Z',
        snapshots: [{ recordedAt: '2026-12-17T08:30:00Z', views: 100, likes: 10, saves: 5 }],
      }),
      'utf8'
    );

    const upgradedRead = await readJobMetrics(created.jobDir);
    expect(upgradedRead?.schemaVersion).toBe(2);
    expect(upgradedRead?.snapshots).toHaveLength(1);
    expect(upgradedRead?.snapshots[0]?.capturedAt).toBe('2026-12-17T08:30:00Z');

    // Log T+24h snapshot for xhs
    const log1 = await logJobMetrics(created.jobDir, {
      channel: 'xhs',
      window: 'T+24h',
      source: 'manual',
      views: 4200,
      likes: 180,
      saves: 310,
      comments: 24,
      conversions: { siteVisits: 95, copyPromptClicks: 18 },
      hookStyle: 'editorial-cover',
      capturedAt: '2026-12-18T08:00:00Z',
    });
    expect(log1.metrics.schemaVersion).toBe(2);
    expect(log1.metrics.snapshots).toHaveLength(2);
    expect(log1.ledgerTotalEntries).toBe(1);
    expect(log1.ledgerReplaced).toBe(false);

    // Re-logging same (jobId, channel, window) updates ledger idempotently
    const log2 = await logJobMetrics(created.jobDir, {
      channel: 'xhs',
      window: 'T+24h',
      source: 'cdp_readonly',
      views: 4800,
      likes: 210,
      saves: 350,
      capturedAt: '2026-12-18T09:00:00Z',
    });
    expect(log2.ledgerTotalEntries).toBe(1);
    expect(log2.ledgerReplaced).toBe(true);

    // Logging a different channel appends a second ledger entry
    await logJobMetrics(created.jobDir, {
      channel: 'x',
      window: 'T+24h',
      source: 'api',
      views: 9100,
      likes: 140,
      saves: 88,
      capturedAt: '2026-12-18T10:00:00Z',
    });

    const allLedger = await readAnalyticsLedger(ws);
    expect(allLedger).toHaveLength(2);
    expect(allLedger[0]!.channel).toBe('x');
    expect(allLedger[1]!.views).toBe(4800);

    const xOnly = await readAnalyticsLedger(ws, { channel: 'x' });
    expect(xOnly).toHaveLength(1);
    expect(xOnly[0]!.views).toBe(9100);

    const rawLedgerFile = await fs.readFile(analyticsLedgerPath(ws), 'utf8');
    expect(rawLedgerFile.trim().split('\n')).toHaveLength(2);

    // Standalone normalizeJobMetrics smoke
    const norm = normalizeJobMetrics(null, { jobId: 'empty', template: 't1', aspect: '16:9' });
    expect(norm.schemaVersion).toBe(2);
    expect(norm.snapshots).toEqual([]);
  });

  it('supports multi-channel published terminal state in ChannelReceipt without breaking wechat-draft', async () => {
    const ws = await makeTempWorkspace();
    const id = receiptId(['x', 'job-1', 'sha-abc']);
    let runs = 0;

    const first = await runChannelOperation(
      ws,
      {
        id,
        channel: 'x',
        environment: 'local-test',
        recipient: '@chicogong',
        title: 'Test Thread',
        source: 'jobs/job-1/publish/handoff.json',
        sourceHash: 'sha-abc',
      },
      async (receipt) => {
        runs++;
        receipt.state = 'published';
        receipt.step = 'post_verified';
        receipt.externalPostId = 'tweet_123456';
        receipt.externalUrl = ['https:', '', 'x.com', 'chicogong', 'status', '123456'].join('/');
      }
    );
    expect(first.state).toBe('published');
    expect(first.externalPostId).toBe('tweet_123456');

    // Second invocation must be an idempotent no-op
    const second = await runChannelOperation(
      ws,
      {
        id,
        channel: 'x',
        environment: 'local-test',
        recipient: '@chicogong',
        title: 'Test Thread',
        source: 'jobs/job-1/publish/handoff.json',
        sourceHash: 'sha-abc',
      },
      async () => {
        runs++;
      }
    );
    expect(runs).toBe(1);
    expect(second.externalPostId).toBe('tweet_123456');

    const stored = await readChannelReceipt(ws, id);
    expect(stored.channel).toBe('x');
    expect(stored.state).toBe('published');
  });

  it('exposes aimake analytics log and aimake analytics ledger CLI commands with --json', async () => {
    const ws = await makeTempWorkspace();
    const cli = path.resolve('src/cli.ts');
    const runCli = async (args: string[]) => {
      const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx/esm', cli, ...args], {
        cwd: process.cwd(),
        env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
      });
      return JSON.parse(stdout);
    };

    const initOut = await runCli(['job', 'init', 'Analytics CLI 实测', '-w', ws, '--channels', 'x,xhs', '--json']);
    expect(initOut.ok).toBe(true);

    const logOut = await runCli([
      'analytics',
      'log',
      initOut.jobDir,
      '--channel',
      'x',
      '--window',
      'T+24h',
      '--source',
      'api',
      '--views',
      '3200',
      '--likes',
      '85',
      '--saves',
      '42',
      '--site-visits',
      '64',
      '--copy-prompt-clicks',
      '12',
      '--hook-style',
      'demo-first',
      '--json',
    ]);
    expect(logOut.ok).toBe(true);
    expect(logOut.entry.views).toBe(3200);
    expect(logOut.entry.conversions.copyPromptClicks).toBe(12);

    const ledgerOut = await runCli(['analytics', 'ledger', '-w', ws, '--channel', 'x', '--json']);
    expect(ledgerOut.ok).toBe(true);
    expect(ledgerOut.count).toBe(1);
    expect(ledgerOut.totals).toEqual({ views: 3200, likes: 85, saves: 42 });
    expect(ledgerOut.entries[0].hookStyle).toBe('demo-first');
  });

  it('builds and parses unified 4-site cross-site utm_content and attribution URLs', () => {
    const cases = [
      { site: 'blog', slot: 'inline-cta', slug: 'builder-seller-loop', variant: 'v1' },
      { site: 'books', slot: 'chapter-footer', slug: 'ch03-agent-loop' },
      { site: 'products', slot: 'hero-card', slug: 'aimake-studio' },
      { site: 'aimake', slot: 'playground-export', slug: 'editorial-card', variant: 'xhs-3x4' },
    ] as const;

    for (const c of cases) {
      const token = buildCrossSiteUtmContent(c);
      const parsed = parseCrossSiteUtmContent(token);
      expect(parsed).toEqual(c);
    }

    const built = buildCrossSiteUtmUrl({
      site: 'blog',
      slot: 'Inline CTA!',
      slug: 'Builder__Seller Loop',
      variant: 'v2',
      targetUrl: ['https:', '', 'example.com', 'studio?lang=zh#install'].join('/'),
    });
    expect(built.params).toEqual({
      utm_source: 'blog',
      utm_medium: 'referral',
      utm_campaign: 'cross-site-organic',
      utm_content: 'blog__inline-cta__builder-seller-loop__v2',
    });
    const u = new URL(built.url);
    expect(u.searchParams.get('lang')).toBe('zh');
    expect(u.searchParams.get('utm_content')).toBe('blog__inline-cta__builder-seller-loop__v2');
    expect(u.hash).toBe('#install');

    // Legacy 2-segment job__template token returns null for cross-site parser
    expect(parseCrossSiteUtmContent('2026-12-17-job__xhs-warm-magazine')).toBeNull();
    expect(parseCrossSiteUtmContent('')).toBeNull();
  });
});
