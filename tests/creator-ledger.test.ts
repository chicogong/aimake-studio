import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  appendLedgerEvent,
  buildCalendarPlan,
  buildPublishedTimeline,
  importPublishingLedgerFile,
  parsePublishingLedgerMarkdown,
  readLedgerEvents,
} from '../src/studio/creator-ledger.js';
import { buildPostizCliPlan, isPostizSupportedPlatform } from '../src/publisher/adapters/postiz-adapter.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('creator-ledger & postiz-adapter (Creator Control Plane Phase 2)', () => {
  let tmpRoot: string;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ledger-p2-'));
  });

  afterEach(async () => {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('appends receipts and schedules to ledger.jsonl and builds Calendar + dual-view Timeline', async () => {
    const ledgerPath = path.join(tmpRoot, 'ledger.jsonl');
    await appendLedgerEvent(ledgerPath, {
      type: 'schedule',
      workId: 'w2-ai-ledger',
      workTitle: 'AI 真实账本',
      platform: 'xhs',
      scheduledAt: '2026-12-23',
      wave: 'W2',
    });
    await appendLedgerEvent(ledgerPath, {
      type: 'receipt',
      workId: 'w2-ai-ledger',
      workTitle: 'AI 真实账本',
      platform: 'x',
      status: 'published',
      postUrl: 'post-url-demo-x',
      publishedAt: '2026-12-23T09:00:00.000Z',
      screenshotPath: path.join(tmpRoot, 'proof-x.png'),
      metrics: { views: 420, likes: 18 },
    });
    await appendLedgerEvent(ledgerPath, {
      type: 'metrics',
      workId: 'w2-ai-ledger',
      platform: 'x',
      window: 'T+24h',
      metrics: { views: 980, likes: 45, comments: 7 },
    });

    const events = await readLedgerEvents(ledgerPath);
    expect(events).toHaveLength(3);

    const cal = buildCalendarPlan(ledgerPath, events, []);
    expect(cal.slots).toHaveLength(2);
    const xhsSlot = cal.slots.find((s) => s.platform === 'xhs')!;
    expect(xhsSlot.singleSessionLock).toBe(true);
    expect(xhsSlot.channelBadge).toBe('BYO-CUA');
    const xSlot = cal.slots.find((s) => s.platform === 'x')!;
    expect(xSlot.channelBadge).toBe('Postiz API');
    expect(xSlot.postUrl).toBe('post-url-demo-x');

    const tl = buildPublishedTimeline(events, []);
    expect(tl.totalPublished).toBe(1);
    expect(tl.chronological[0].metrics?.views).toBe(980);
    expect(tl.chronological[0].screenshotPath).toContain('proof-x.png');
    expect(tl.workStories).toHaveLength(1);
    expect(tl.workStories[0].workId).toBe('w2-ai-ledger');
  });

  it('imports PUBLISHING-LEDGER.md daily rows idempotently without duplicates', async () => {
    const md = [
      '| 发布日期 | 平台 | 内容标题 / 主题 | 帖子定位 / ID / Slug | 首日数据 | 7 日回看 | 30 日复盘 |',
      '| :---: | :--- | :--- | :--- | :--- | :--- | :--- |',
      '| 2026-12-21 | 知乎 | 测试知乎帖 | 知乎 `demo_user` 想法 | 92 阅读 / 1 收藏 | 待回看 | — |',
      '| 2026-12-21 | 小红书 | 测试小红书帖 | 笔记 ID `6b292079000000000f031580` | 10 浏览 / 3 赞 / 1 藏 | 待回看 | 通过 |',
      '| 2026-12-21 | X (Twitter) | Demo English Post | 主号 `@demo_user` 首帖 | 0 互动 | 待回看 | 首楼放链 |',
    ].join('\n');

    const parsed = parsePublishingLedgerMarkdown(md, { defaultWorkId: 'wave-1-demo' });
    expect(parsed).toHaveLength(3);
    expect(parsed[0].metrics?.views).toBe(92);
    expect(parsed[1].postId).toBe('6b292079000000000f031580');

    const mdPath = path.join(tmpRoot, 'PUBLISHING-LEDGER.md');
    const ledgerPath = path.join(tmpRoot, 'ledger.jsonl');
    await fs.writeFile(mdPath, md, 'utf8');

    const first = await importPublishingLedgerFile(mdPath, ledgerPath, { defaultWorkId: 'wave-1-demo' });
    expect(first.imported).toBe(3);
    expect(first.skippedDuplicates).toBe(0);

    const second = await importPublishingLedgerFile(mdPath, ledgerPath, { defaultWorkId: 'wave-1-demo' });
    expect(second.imported).toBe(0);
    expect(second.skippedDuplicates).toBe(3);
  });

  it('builds Postiz CLI draft and schedule plans for overseas platforms', () => {
    expect(isPostizSupportedPlatform('x')).toBe(true);
    expect(isPostizSupportedPlatform('devto')).toBe(true);
    expect(isPostizSupportedPlatform('xhs')).toBe(false);

    const plan = buildPostizCliPlan({
      platform: 'x',
      content: 'Shipping Aimake Studio Creator Control Plane Phase 2',
      mediaFiles: ['/tmp/cover.png'],
      mode: 'schedule',
      scheduledAt: '2026-12-24T10:00:00Z',
      env: {},
    });
    expect(plan.command).toBe('postiz');
    expect(plan.mode).toBe('schedule');
    expect(plan.args).toContain('posts:create');
    expect(plan.args).toContain('2026-12-24T10:00:00Z');
    expect(plan.envConfigured).toBe(false);
  });

  it('renders /v3 Studio HTML with Calendar & Timeline tabs and valid JS syntax', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="calendar"');
    expect(html).toContain('data-view="timeline"');
    expect(html).toContain('id="shot-modal"');
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    expect(() => new Function(match![1])).not.toThrow();
  });
});
