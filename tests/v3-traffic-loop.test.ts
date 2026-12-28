import { describe, it, expect } from 'vitest';
import {
  buildPublishedTimeline,
  isAdminOrPendingPostUrl,
  type CreatorLedgerEvent,
} from '../src/studio/creator-ledger.js';
import { V3_SCRIPT_OVERVIEW } from '../src/studio/v3-ui/scripts/overview.js';
import { V3_SCRIPT_CALENDAR_INSIGHTS } from '../src/studio/v3-ui/scripts/calendar-insights.js';
import { V3_SCRIPT_CORE } from '../src/studio/v3-ui/scripts/core.js';

const mkUrl = (scheme: string, parts: string[], path: string) =>
  `${scheme}://${parts.join('.')}${path}`;

describe('Studio V3 traffic metrics & pending-URL followups', () => {
  it('identifies missing, sandbox, and creator-admin URLs as pending public URLs', () => {
    expect(isAdminOrPendingPostUrl(undefined)).toBe(true);
    expect(isAdminOrPendingPostUrl('')).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['creator', 'douyin', 'com'], '/creator-micro/content/manage'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['creator', 'xiaohongshu', 'com'], '/publish/publish'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['juejin', 'cn'], '/creator/content/article/essays'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['mp', 'weixin', 'qq', 'com'], '/cgi-bin/appmsg'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('http', ['localhost'], '/sandbox/post/123'))).toBe(true);

    expect(isAdminOrPendingPostUrl(mkUrl('https', ['youtu', 'be'], '/abc12345678'))).toBe(false);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['zhuanlan', 'zhihu', 'com'], '/p/199999999'))).toBe(false);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['dev', 'to'], '/chicogong/my-article'))).toBe(false);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['www', 'xiaohongshu', 'com'], '/explore/6999abcdef'))).toBe(false);
  });

  it('computes T+24h, T+7d overdue metrics and pending URLs accurately while skipping sandbox/scheduled rows', () => {
    const now = new Date('2026-12-30T12:00:00.000Z');
    const events: CreatorLedgerEvent[] = [
      {
        eventId: 'e1',
        ts: '2026-12-30T06:00:00.000Z',
        type: 'receipt',
        workId: 'w-fresh',
        workTitle: 'Fresh Post',
        platform: 'devto',
        channelType: 'manual',
        status: 'published',
        publishedAt: '2026-12-30T06:00:00.000Z',
        postUrl: mkUrl('https', ['dev', 'to'], '/chicogong/fresh'),
      },
      {
        eventId: 'e2',
        ts: '2026-12-28T11:00:00.000Z',
        type: 'receipt',
        workId: 'w-48h',
        workTitle: '48h Post',
        platform: 'douyin',
        channelType: 'byo_cua',
        status: 'published',
        publishedAt: '2026-12-28T11:00:00.000Z',
        postUrl: mkUrl('https', ['creator', 'douyin', 'com'], '/creator-micro/content/manage'),
      },
      {
        eventId: 'e3',
        ts: '2026-12-21T10:00:00.000Z',
        type: 'receipt',
        workId: 'w-9d',
        workTitle: '9d Post',
        platform: 'zhihu',
        channelType: 'byo_cua',
        status: 'published',
        publishedAt: '2026-12-21T10:00:00.000Z',
        postUrl: mkUrl('https', ['zhuanlan', 'zhihu', 'com'], '/p/12345678'),
      },
      {
        eventId: 'e3m',
        ts: '2026-12-22T10:00:00.000Z',
        type: 'metrics',
        workId: 'w-9d',
        platform: 'zhihu',
        channelType: 'byo_cua',
        window: 'T+24h',
        metrics: { views: 92, saves: 1 },
      },
      {
        eventId: 'e4',
        ts: '2026-12-21T10:00:00.000Z',
        type: 'receipt',
        workId: 'w-9d-done',
        workTitle: '9d Satisfied',
        platform: 'bilibili',
        channelType: 'byo_cua',
        status: 'published',
        publishedAt: '2026-12-21T10:00:00.000Z',
        postUrl: mkUrl('https', ['www', 'bilibili', 'com'], '/video/BV1abc123'),
      },
      {
        eventId: 'e4m',
        ts: '2026-12-28T12:00:00.000Z',
        type: 'metrics',
        workId: 'w-9d-done',
        platform: 'bilibili',
        channelType: 'byo_cua',
        window: 'T+7d',
        metrics: { views: 500, likes: 30 },
      },
      {
        eventId: 'e5',
        ts: '2026-12-20T10:00:00.000Z',
        type: 'receipt',
        workId: 'w-sim',
        workTitle: 'Sandbox Sim',
        platform: 'xhs',
        channelType: 'byo_cua',
        status: 'published',
        account: 'sandbox_test',
        publishedAt: '2026-12-20T10:00:00.000Z',
      },
      {
        eventId: 'e6',
        ts: '2026-12-28T12:00:00.000Z',
        type: 'receipt',
        workId: 'w-sched',
        workTitle: 'Future Scheduled',
        platform: 'xhs',
        channelType: 'byo_cua',
        status: 'scheduled',
        scheduledAt: '2027-01-02T12:00:00.000Z',
      },
    ];

    const tl = buildPublishedTimeline(events, [], now);
    expect(tl.followups.overdueT24hCount).toBe(1);
    expect(tl.followups.overdueT7dCount).toBe(1);
    expect(tl.followups.totalOverdueMetricsCount).toBe(2);
    expect(tl.followups.pendingUrlCount).toBe(1);

    const byWork = new Map(tl.chronological.map((e) => [e.workId, e]));
    expect(byWork.get('w-fresh')?.metricsDue).toBeNull();
    expect(byWork.get('w-fresh')?.needsPublicUrl).toBe(false);
    expect(byWork.get('w-48h')?.metricsDue).toBe('T+24h');
    expect(byWork.get('w-48h')?.needsPublicUrl).toBe(true);
    expect(byWork.get('w-9d')?.metricsDue).toBe('T+7d');
    expect(byWork.get('w-9d-done')?.metricsDue).toBeNull();
    expect(byWork.get('w-sim')?.metricsDue).toBeNull();
    expect(byWork.get('w-sim')?.needsPublicUrl).toBe(false);
    expect(byWork.get('w-sched')?.metricsDue).toBeNull();
  });

  it('clears pendingUrl once a later receipt backfills a public URL', () => {
    const now = new Date('2026-12-29T12:00:00.000Z');
    const publicUrl = mkUrl('https', ['www', 'douyin', 'com'], '/video/7456789012345');
    const events: CreatorLedgerEvent[] = [
      {
        eventId: 'e1',
        ts: '2026-12-28T11:40:00.000Z',
        type: 'receipt',
        workId: 'w-dy',
        workTitle: 'Douyin Post',
        platform: 'douyin',
        channelType: 'byo_cua',
        status: 'published',
        publishedAt: '2026-12-28T11:40:00.000Z',
        postUrl: mkUrl('https', ['creator', 'douyin', 'com'], '/creator-micro/content/manage'),
      },
      {
        eventId: 'e2',
        ts: '2026-12-29T08:00:00.000Z',
        type: 'receipt',
        workId: 'w-dy',
        workTitle: 'Douyin Post',
        platform: 'douyin',
        channelType: 'byo_cua',
        status: 'published',
        publishedAt: '2026-12-28T11:40:00.000Z',
        postUrl: publicUrl,
      },
    ];
    const tl = buildPublishedTimeline(events, [], now);
    expect(tl.followups.pendingUrlCount).toBe(0);
    expect(tl.chronological[0]?.needsPublicUrl).toBe(false);
    expect(tl.chronological[0]?.postUrl).toBe(publicUrl);
  });

  it('exposes traffic followup badges, filters, and inline entry controls in V3 UI scripts', () => {
    expect(V3_SCRIPT_CORE).toContain('timelineFilter: "all"');
    expect(V3_SCRIPT_OVERVIEW).toContain('data-ov-traffic-followup');
    expect(V3_SCRIPT_OVERVIEW).toContain('data-ov-tl-filter');
    expect(V3_SCRIPT_OVERVIEW).toContain('publishedEvents'); // #236 已把同一份只列已发布的列表命名为 publishedEvents
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-tl-followup-filters');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-toggle-inline-metrics');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-toggle-inline-url');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-save-inline-metrics');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-save-inline-url');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('data-insights-followup-banner');
    expect(() => new Function(V3_SCRIPT_OVERVIEW)).not.toThrow();
    expect(() => new Function(V3_SCRIPT_CALENDAR_INSIGHTS)).not.toThrow();
  });

  it('does not treat an empty metrics snapshot as a recorded followup window', () => {
    const now = new Date('2026-12-30T12:00:00.000Z');
    const receipt: CreatorLedgerEvent = {
      eventId: 'r1',
      ts: '2026-12-28T11:00:00.000Z',
      type: 'receipt',
      workId: 'w-empty',
      workTitle: 'Empty Metrics',
      platform: 'zhihu',
      channelType: 'manual',
      status: 'published',
      publishedAt: '2026-12-28T11:00:00.000Z',
      postUrl: mkUrl('https', ['zhuanlan', 'zhihu', 'com'], '/p/1'),
    };
    const empty: CreatorLedgerEvent = {
      eventId: 'm1',
      ts: '2026-12-29T11:00:00.000Z',
      type: 'metrics',
      workId: 'w-empty',
      platform: 'zhihu',
      window: 'T+7d',
      metrics: {},
    };
    const before = buildPublishedTimeline([receipt, empty], [], now);
    expect(before.chronological.find((e) => e.workId === 'w-empty')?.metricsDue).toBe('T+24h');

    const filled: CreatorLedgerEvent = { ...empty, eventId: 'm2', window: 'T+24h', metrics: { views: 12 } };
    const after = buildPublishedTimeline([receipt, filled], [], now);
    expect(after.chronological.find((e) => e.workId === 'w-empty')?.metricsDue).toBeNull();
  });

  it('binds timeline filter and inline backfill handlers inside renderTimeline', () => {
    const src = V3_SCRIPT_CALENDAR_INSIGHTS;
    const timelineStart = src.indexOf('function renderTimeline()');
    const calendarStart = src.indexOf('function renderCalendar()');
    expect(timelineStart).toBeGreaterThan(calendarStart);
    for (const sel of ['[data-tl-filter]', '[data-toggle-inline-metrics]', '[data-toggle-inline-url]', '[data-save-inline-metrics]', '[data-save-inline-url]']) {
      const bind = src.indexOf('querySelectorAll("' + sel + '")');
      expect(bind, sel).toBeGreaterThan(timelineStart);
    }
  });
});
