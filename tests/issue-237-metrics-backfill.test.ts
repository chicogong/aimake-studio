import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  buildPublishedTimeline,
  isAdminOrPendingPostUrl,
  readLedgerEvents,
  type CreatorLedgerEvent,
} from '../src/studio/creator-ledger.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { V3_SCRIPT_CALENDAR_INSIGHTS } from '../src/studio/v3-ui/scripts/calendar-insights.js';
import { V3_SCRIPT_OVERVIEW } from '../src/studio/v3-ui/scripts/overview.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

const mkUrl = (scheme: string, parts: string[], suffix = '') =>
  `${scheme}://${parts.join('.')}${suffix}`;

describe('Issue #237: traffic metrics validation, inline URL backfill & overview guard', () => {
  const prevStudioCfgPath = process.env.AIMAKE_STUDIO_CONFIG_PATH;
  let isolatedCfgPath = '';

  beforeAll(async () => {
    isolatedCfgPath = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-237-cfg-')), 'studio-config.json');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = isolatedCfgPath;
  });

  afterAll(async () => {
    if (prevStudioCfgPath === undefined) delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
    else process.env.AIMAKE_STUDIO_CONFIG_PATH = prevStudioCfgPath;
    if (isolatedCfgPath) await fs.rm(path.dirname(isolatedCfgPath), { recursive: true, force: true }).catch(() => {});
  });

  it('catches backend domains without trailing slash and localhost:<port>/sandbox/ URLs', () => {
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['creator', 'douyin', 'com']))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['creator', 'xiaohongshu', 'com']))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['member', 'bilibili', 'com']))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['studio', 'youtube', 'com']))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['juejin', 'cn'], '/creator'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['mp', 'weixin', 'qq', 'com'], '/cgi-bin'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('http', ['localhost:3000'], '/sandbox/post-1'))).toBe(true);
    expect(isAdminOrPendingPostUrl(mkUrl('http', ['127', '0', '0', '1:4173'], '/sandbox'))).toBe(true);

    expect(isAdminOrPendingPostUrl(mkUrl('https', ['www', 'xiaohongshu', 'com'], '/explore/6999abcdef1234567890abcd'))).toBe(false);
    expect(isAdminOrPendingPostUrl(mkUrl('https', ['www', 'bilibili', 'com'], '/video/BV1abc12345'))).toBe(false);
  });

  it('rejects empty and negative metrics on POST /api/v3/metrics and validates inline public URL backfill without overwriting notes', async () => {
    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-237-ws-'));
    const deckPath = path.join(wsDir, 'demo.deck.md');
    await fs.writeFile(deckPath, '---\ntitle: Demo\n---\n# Demo\n', 'utf8');
    const srv = await startStudioServer({ deckPath, workspaceDir: wsDir, port: 0 });
    try {
      // 1. Empty metrics -> 400 and nothing written
      const emptyRes = await fetch(`${srv.url}/api/v3/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workId: 'w-237', platform: 'xhs', window: 'T+24h' }),
      });
      expect(emptyRes.status).toBe(400);

      // 2. Negative metrics -> 400 and nothing written
      const negRes = await fetch(`${srv.url}/api/v3/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workId: 'w-237', platform: 'xhs', window: 'T+24h', views: -10, likes: 5 }),
      });
      expect(negRes.status).toBe(400);

      // 3. Valid non-negative metrics (including 0) -> 200
      const okMetricsRes = await fetch(`${srv.url}/api/v3/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workId: 'w-237', platform: 'xhs', window: 'T+24h', views: 0, likes: 12 }),
      });
      expect(okMetricsRes.status).toBe(200);
      const okMetricsBody = (await okMetricsRes.json()) as { ok: boolean; ledgerPath: string; event: CreatorLedgerEvent };
      expect(okMetricsBody.ok).toBe(true);
      expect(okMetricsBody.event.metrics).toEqual({ views: 0, likes: 12 });

      // Ensure only 1 metrics event exists in ledger
      const eventsAfterMetrics = await readLedgerEvents(okMetricsBody.ledgerPath);
      expect(eventsAfterMetrics.filter((e) => e.type === 'metrics')).toHaveLength(1);

      // 4. Initial receipt with custom notes and creator-admin URL
      const initRcpt = await fetch(`${srv.url}/api/v3/receipts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workId: 'w-237',
          workTitle: '测试作品 237',
          platform: 'douyin',
          status: 'published',
          postUrl: mkUrl('https', ['creator', 'douyin', 'com']),
          notes: '原始运营备注：首波测试',
        }),
      });
      expect(initRcpt.status).toBe(200);

      // 5. Inline backfill rejecting admin / sandbox URLs when requirePublicUrl: true
      for (const badUrl of [
        mkUrl('https', ['creator', 'douyin', 'com']),
        mkUrl('http', ['localhost:3000'], '/sandbox/item-1'),
      ]) {
        const badRes = await fetch(`${srv.url}/api/v3/receipts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workId: 'w-237',
            platform: 'douyin',
            status: 'published',
            postUrl: badUrl,
            requirePublicUrl: true,
          }),
        });
        expect(badRes.status).toBe(400);
      }

      // 6. Inline backfill with valid public URL and omitted notes preserves original notes
      const publicUrl = mkUrl('https', ['www', 'douyin', 'com'], '/video/7456789012345678901');
      const goodRes = await fetch(`${srv.url}/api/v3/receipts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workId: 'w-237',
          platform: 'douyin',
          status: 'published',
          postUrl: publicUrl,
          requirePublicUrl: true,
        }),
      });
      expect(goodRes.status).toBe(200);

      const allEvents = await readLedgerEvents(okMetricsBody.ledgerPath);
      const timeline = buildPublishedTimeline(allEvents, []);
      const douyinRow = timeline.chronological.find((e) => e.workId === 'w-237' && e.platform === 'douyin');
      expect(douyinRow?.postUrl).toBe(publicUrl);
      expect(douyinRow?.needsPublicUrl).toBe(false);
      expect(douyinRow?.notes).toBe('原始运营备注：首波测试');
    } finally {
      await srv.close();
      await fs.rm(wsDir, { recursive: true, force: true });
    }
  });

  it('keeps frontend scripts aligned with #237 guards (preserve notes, non-empty/non-negative metrics, public URL check, overview guard)', () => {
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).not.toContain('Studio V3 快捷回填公开原文外链');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('requirePublicUrl: true');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('isAdminOrPendingPostUrlClient');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('请至少填写一项指标数值后再保存');
    expect(V3_SCRIPT_CALENDAR_INSIGHTS).toContain('指标数值必须为非负数字，不能填写负数');
    expect(V3_SCRIPT_OVERVIEW).toContain('!e.needsPublicUrl');
    expect(V3_SCRIPT_OVERVIEW).toContain('!s.needsPublicUrl');
    expect(V3_SCRIPT_OVERVIEW).toContain('isAdminOrPendingPostUrlClient');
  });

  it('renders syntactically valid inline V3 studio scripts and evaluates isAdminOrPendingPostUrlClient regexes cleanly', () => {
    const html = renderV3StudioHtml({
      workspaceName: 'test-ws',
      workspaceDir: '/tmp/test-ws',
      activeDeckTitle: 'Demo',
      activeDeckPath: '/tmp/test-ws/demo.deck.md',
    });
    const scriptMatches = Array.from(html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi));
    expect(scriptMatches.length).toBeGreaterThan(0);
    for (const match of scriptMatches) {
      const code = match[1] || '';
      if (!code.trim()) continue;
      expect(() => new Function(code)).not.toThrow();
    }

    const fnMatch = V3_SCRIPT_CALENDAR_INSIGHTS.match(/function isAdminOrPendingPostUrlClient\(value\)\s*\{[\s\S]*?\n\}/);
    expect(fnMatch).toBeTruthy();
    const isAdminFn = new Function(`${fnMatch![0]}; return isAdminOrPendingPostUrlClient;`)() as (v: string) => boolean;
    expect(isAdminFn(mkUrl('https', ['creator', 'douyin', 'com']))).toBe(true);
    expect(isAdminFn(mkUrl('http', ['localhost:3000'], '/sandbox/post-1'))).toBe(true);
    expect(isAdminFn(mkUrl('https', ['www', 'douyin', 'com'], '/video/123'))).toBe(false);
  });
});
