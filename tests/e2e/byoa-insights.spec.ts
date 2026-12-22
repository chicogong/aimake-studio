import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('BYOA G insights UI: imported-data curve, cohort baseline, learning lifecycle, feedback preview & 4-width responsive layout', async ({
  page,
}) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-e2e-g-'));
  const ws = path.join(root, 'ws');
  await fs.mkdir(ws, { recursive: true });
  const deckPath = path.join(ws, 'starter.deck.md');
  await fs.writeFile(deckPath, '---\ntitle: "Starter"\n---\n\n# Starter\n', 'utf8');

  const server = await startStudioServer({
    deckPath,
    workspaceDir: ws,
  });

  try {
    await page.goto(`${server.url}/v3?view=insights`, { waitUntil: 'networkidle' });
    await expect(page.locator('#byoa-g-panel')).toBeVisible();
    await expect(page.locator('#byoa-g-panel')).toContainText('定时任务：已关闭');
    await expect(page.locator('#byoa-g-panel')).toContainText('模拟草稿已隔离');
    await expect(page.locator('#byoa-g-panel')).toContainText('尚未导入任何非模拟流量快照');

    // Import 3-window fixture via JSON textarea
    const fixture = [
      {
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: 'hero_post',
        title: '旅行实测 v2.1.0',
        language: 'zh-CN',
        format: 'carousel',
        trafficType: 'organic',
        publishedAt: '2026-12-01T10:00:00+08:00',
        capturedAt: '2026-12-02T10:00:00+08:00',
        timezone: 'Asia/Shanghai',
        window: '24h',
        views: 800,
        impressions: 1600,
        saves: 32,
        clicks: 48,
        source: 'json',
      },
      {
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: 'hero_post',
        title: '旅行实测 v2.1.0',
        language: 'zh-CN',
        format: 'carousel',
        trafficType: 'organic',
        publishedAt: '2026-12-01T10:00:00+08:00',
        capturedAt: '2026-12-08T10:00:00+08:00',
        timezone: 'Asia/Shanghai',
        window: '7d',
        views: 1200,
        impressions: 2400,
        saves: 72,
        clicks: 72,
        source: 'json',
      },
      {
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: 'hero_post',
        title: '旅行实测 v2.1.0',
        language: 'zh-CN',
        format: 'carousel',
        trafficType: 'organic',
        publishedAt: '2026-12-01T10:00:00+08:00',
        capturedAt: '2026-12-31T10:00:00+08:00',
        timezone: 'Asia/Shanghai',
        window: '30d',
        views: 1500,
        impressions: 3000,
        saves: 80,
        clicks: 90,
        source: 'json',
      },
    ];

    await page.locator('#g-import-format').selectOption('json');
    await page.locator('#g-import-raw').fill(JSON.stringify(fixture, null, 2));
    await page.locator('#btn-g-import').click();

    await expect(page.locator('#byoa-g-panel svg')).toBeVisible();
    await expect(page.locator('#byoa-g-panel')).toContainText('6%');
    await expect(page.locator('#byoa-g-panel')).toContainText('+400');

    // Create, confirm, add counter-evidence, and preview feedback (no real WorkDeck write)
    await page.locator('#g-learn-conclusion').fill('结果先行封面提升 7 天收藏率');
    await page.locator('#g-learn-hypothesis').fill('第 1 屏放具体数字更能触发收藏');
    await page.locator('#g-learn-scope').fill('小红书 / zh-CN / carousel');
    await page.locator('#g-learn-next').fill('仅改标题句式做对照');
    await page.locator('#btn-g-learn-create').click();
    await expect(page.locator('#byoa-g-panel')).toContainText('结果先行封面提升 7 天收藏率');

    await page.locator('[data-g-confirm]').first().click();
    await expect(page.locator('#byoa-g-panel')).toContainText('已确认');

    await page.locator('#g-fb-title').fill('封面数字对照实验');
    await page.locator('#g-fb-hypothesis').fill('仅替换第 1 屏数字标题');
    await page.locator('#btn-g-fb-preview').click();
    await expect(page.locator('#byoa-g-panel')).toContainText('仅预览');

    for (const width of [1440, 1024, 680, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      );
      expect(overflow, `horizontal overflow at width ${width}`).toBe(false);
    }
  } finally {
    await server.close();
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
});
