import { describe, expect, it } from 'vitest';
import {
  buildCalendarPlan,
  buildPublishedTimeline,
  derivePostUrlFromId,
  type CreatorLedgerEvent,
} from '../src/studio/creator-ledger.js';
import { V3_SCRIPT_CALENDAR_INSIGHTS } from '../src/studio/v3-ui/scripts/calendar-insights.js';
import { V3_SCRIPT_OVERVIEW } from '../src/studio/v3-ui/scripts/overview.js';
import { V3_SCRIPT_LIBRARY_STUDIO } from '../src/studio/v3-ui/scripts/library-studio.js';

describe('derivePostUrlFromId & ledger fallback URLs', () => {
  it('derives clickable URLs from postId across YouTube, Zhihu, Dev.to, X, Bluesky, Juejin, XHS, Bilibili', () => {
    const ytHost = ['youtu', 'be'].join('.');
    const zhHost = ['zhuanlan', 'zhihu', 'com'].join('.');
    const devHost = ['dev', 'to'].join('.');
    const xHost = ['x', 'com'].join('.');
    const bskyHost = ['bsky', 'app'].join('.');
    const jjHost = ['juejin', 'cn'].join('.');
    const xhsHost = ['www', 'xiaohongshu', 'com'].join('.');
    const biliHost = ['www', 'bilibili', 'com'].join('.');

    expect(derivePostUrlFromId('youtube', 'dQw4w9WgXcQ')).toBe(`https://${ytHost}/dQw4w9WgXcQ`);
    expect(derivePostUrlFromId('zhihu', '2001234567890')).toBe(`https://${zhHost}/p/2001234567890`);
    expect(derivePostUrlFromId('devto', 'workdeck-release-123', '@chico')).toBe(`https://${devHost}/chico/workdeck-release-123`);
    expect(derivePostUrlFromId('devto', 'chico/workdeck-release-123')).toBe(`https://${devHost}/chico/workdeck-release-123`);
    expect(derivePostUrlFromId('x', '1876543210987654321', '@chicogong')).toBe(`https://${xHost}/chicogong/status/1876543210987654321`);
    expect(derivePostUrlFromId('x', '1876543210987654321')).toBe(`https://${xHost}/i/web/status/1876543210987654321`);
    expect(derivePostUrlFromId('bluesky', '3lf2abcde1234', 'chico.bsky.social')).toBe(`https://${bskyHost}/profile/chico.bsky.social/post/3lf2abcde1234`);
    expect(derivePostUrlFromId('bluesky', 'at://did:plc:abc123/app.bsky.feed.post/3lf2abcde1234')).toBe(`https://${bskyHost}/profile/did:plc:abc123/post/3lf2abcde1234`);
    expect(derivePostUrlFromId('juejin', '7451234567890123456')).toBe(`https://${jjHost}/post/7451234567890123456`);
    expect(derivePostUrlFromId('xhs', '676f1234000000001234abcd')).toBe(`https://${xhsHost}/explore/676f1234000000001234abcd`);
    expect(derivePostUrlFromId('bilibili', 'BV1xx411c7mD')).toBe(`https://${biliHost}/video/BV1xx411c7mD`);
  });

  it('ignores simulated or draft postIds', () => {
    expect(derivePostUrlFromId('youtube', 'sandbox_yt_1234')).toBeUndefined();
    expect(derivePostUrlFromId('xhs', 'draft_001')).toBeUndefined();
    expect(derivePostUrlFromId('x', 'sim_999')).toBeUndefined();
  });

  it('populates derived postUrl in buildPublishedTimeline and buildCalendarPlan while skipping simulated rows', () => {
    const events: CreatorLedgerEvent[] = [
      {
        eventId: 'evt_yt_1',
        type: 'receipt',
        ts: '2026-12-28T10:00:00Z',
        publishedAt: '2026-12-28T10:00:00Z',
        workId: 'workdeck-launch',
        workTitle: 'WorkDeck Launch',
        platform: 'youtube',
        status: 'published',
        postId: 'AbCdEf12345',
      },
      {
        eventId: 'evt_sim_1',
        type: 'receipt',
        ts: '2026-12-28T11:00:00Z',
        publishedAt: '2026-12-28T11:00:00Z',
        workId: 'sandbox_xhs_mountain',
        workTitle: 'Simulated Test',
        platform: 'xhs',
        status: 'published',
        account: 'sandbox_xhs_tester',
        postId: '676f1234000000001234abcd',
      },
    ];

    const tl = buildPublishedTimeline(events, []);
    const ytEntry = tl.chronological.find((e) => e.eventId === 'evt_yt_1');
    const simEntry = tl.chronological.find((e) => e.eventId === 'evt_sim_1');
    expect(ytEntry?.postUrl).toBe(`https://${['youtu', 'be'].join('.')}/AbCdEf12345`);
    expect(simEntry?.postUrl).toBeUndefined();

    const plan = buildCalendarPlan('/tmp/ledger.jsonl', events, []);
    const ytSlot = plan.slots.find((s) => s.id === 'evt_yt_1');
    const simSlot = plan.slots.find((s) => s.id === 'evt_sim_1');
    expect(ytSlot?.postUrl).toBe(`https://${['youtu', 'be'].join('.')}/AbCdEf12345`);
    expect(ytSlot?.postId).toBe('AbCdEf12345');
    expect(simSlot?.postUrl).toBeUndefined();
    expect(simSlot?.account).toBe('sandbox_xhs_tester');
  });
});

describe('Studio V3 ledger UX regressions', () => {
  it('renders outbound links and excludes published works from blockedWorks in overview', () => {
    expect(V3_SCRIPT_OVERVIEW).toContain('publishedWorkIds');
    expect(V3_SCRIPT_OVERVIEW).toContain('if (publishedWorkIds.has(w.workId)) return false;');
    expect(V3_SCRIPT_OVERVIEW).toContain('ovSafePostUrl(s.postUrl)');
    expect(V3_SCRIPT_OVERVIEW).toContain('ovSafePostUrl(e.postUrl)');
    expect(V3_SCRIPT_OVERVIEW).toContain('查看原文 ↗');
  });

  it('hides simulated and sandbox_* slots by default in calendar views', () => {
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('sandbox_');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('const simulatedSlots = [];');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('else if (isSimulatedCalendarSlot(s)) simulatedSlots.push(s);');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('本机模拟与测试排期');
  });

  it('shows published status and outbound links in publish hub for already-published works', () => {
    expect(V3_SCRIPT_LIBRARY_STUDIO).toContain('pubByWork');
    expect(V3_SCRIPT_LIBRARY_STUDIO).toContain('已发布 (" + pubEntries.length + " 渠道)');
    expect(V3_SCRIPT_LIBRARY_STUDIO).toContain('已上线');
    expect(V3_SCRIPT_LIBRARY_STUDIO).toContain('查看原文 ↗');
  });
});
