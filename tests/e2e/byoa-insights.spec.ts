import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('BYOA G insights UI: unified counts, dual-channel compact list, single chart, inline learning lifecycle, feedback preview, reload & 4-width mobile cards', async ({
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
    const createRes = await page.request.post(`${server.url}/api/v3/works/create-markdown`, {
      data: { title: '旅行实测来源稿', body: 'Intro paragraph\n\n## Detail\nBody text' },
    });
    expect(createRes.ok()).toBeTruthy();
    const { workId: sourceWorkId } = await createRes.json();

    await page.goto(`${server.url}/v3?view=insights`, { waitUntil: 'networkidle' });
    await expect(page.locator('#byoa-g-panel')).toBeVisible();
    await expect(page.locator('#byoa-g-panel')).toContainText('定时任务：已关闭');
    await expect(page.locator('#byoa-g-panel')).toContainText('模拟草稿已隔离');
    await expect(page.locator('#byoa-g-panel')).toContainText('尚未导入任何非模拟流量快照');
    await expect(page.locator('#nav-count-insights')).toHaveText('0');

    // Expand import details before interacting with format/payload
    await page.locator('#g-import-details summary').click();
    await expect(page.locator('#g-import-format')).toBeVisible();
    await expect(page.locator('#g-import-payload')).toBeVisible();

    const fixture = [
      {
        platform: 'xhs',
        account: 'acct_main',
        externalPostId: 'hero_xhs',
        sourceWorkId,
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
        externalPostId: 'hero_xhs',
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
        externalPostId: 'hero_xhs',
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
      {
        platform: 'wechat',
        account: 'acct_wx',
        externalPostId: 'hero_wx',
        title: '公众号复盘样本',
        language: 'zh-CN',
        format: 'article',
        trafficType: 'organic',
        publishedAt: '2026-12-01T10:00:00+08:00',
        capturedAt: '2026-12-08T10:00:00+08:00',
        timezone: 'Asia/Shanghai',
        window: '7d',
        views: 2000,
        saves: 100,
        source: 'json',
      },
    ];

    await page.locator('#g-import-format').selectOption('json');
    await page.locator('#g-import-payload').fill(JSON.stringify(fixture, null, 2));
    await page.locator('#btn-g-import').click();

    // Header & rail counts immediately update (no reload)
    await expect(page.locator('#nav-count-insights')).toHaveText('2');
    await expect(page.locator('#g-topbar-summary')).toContainText('2 篇有效帖');
    await expect(page.locator('#g-topbar-summary')).toContainText('4 个样本');

    // Compact list shows both posts; only ONE detail SVG chart is rendered
    await expect(page.locator('#g-post-list .g-post-item')).toHaveCount(2);
    await expect(page.locator('#g-selected-detail svg')).toHaveCount(1);

    // Switch between wechat and xhs
    await page.locator('#g-post-list .g-post-item', { hasText: '旅行实测 v2.1.0' }).click();
    await expect(page.locator('#g-selected-detail')).toContainText('6%');
    await expect(page.locator('#g-selected-detail')).toContainText('+400');

    await page.locator('#g-post-list .g-post-item', { hasText: '公众号复盘样本' }).click();
    await expect(page.locator('#g-selected-detail')).toContainText('5%');

    // Inline editable learning card form (no window.prompt)
    await page.locator('#btn-g-new-learning').click();
    await expect(page.locator('#g-learning-form')).toBeVisible();
    await page.locator('#g-learn-conclusion').fill('结果先行封面提升 7 天收藏率');
    await page.locator('#g-learn-hypothesis').fill('第 1 屏放具体数字更能触发收藏');
    await page.locator('#g-learn-scope').fill('小红书 / zh-CN / carousel');
    await page.locator('#g-learn-brand').fill('brand-a');
    await page.locator('#g-learn-next-test').fill('仅改标题句式做对照');
    await page.locator('#btn-g-save-learning').click();
    await expect(page.locator('#byoa-g-panel')).toContainText('结果先行封面提升 7 天收藏率');

    // Confirm -> visible in confirmed next-round section
    await page.locator('[data-g-confirm]').first().click();
    await expect(page.locator('#g-confirmed-next-round')).toContainText('结果先行封面提升 7 天收藏率');

    // Feedback preview (preview_only, never writes real WorkDeck)
    await page.locator('[data-g-feedback]').first().click();
    await expect(page.locator('#g-feedback-preview')).toContainText('preview_only');
    await expect(page.locator('#g-feedback-preview')).toContainText('仅预览');

    // Inline counter-evidence -> downgraded & removed from confirmed next-round
    await page.locator('[data-g-counter]').first().click();
    await page.locator('[data-g-counter-input]').first().fill('同类两篇反例收藏率偏低');
    await page.locator('[data-g-counter-submit]').first().click();
    await expect(page.locator('#byoa-g-panel')).toContainText('已降级');
    await expect(page.locator('#g-confirmed-next-round')).toHaveCount(0);

    // Revoke
    await page.locator('[data-g-revoke]').first().click();
    await expect(page.locator('#byoa-g-panel')).toContainText('已撤销');

    // Reload persistence check
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#nav-count-insights')).toHaveText('2');
    await expect(page.locator('#byoa-g-panel')).toContainText('已撤销');
    await expect(page.locator('#byoa-g-panel')).toContainText('结果先行封面提升 7 天收藏率');

    for (const width of [1440, 1024, 680, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      );
      expect(overflow, `horizontal overflow at width ${width}`).toBe(false);
    }

    // No contradictory legacy 0/100 KPI card visible when imported snapshots exist
    await expect(page.locator('#content')).not.toContainText('0 / 100');
    await expect(page.locator('#met-account')).toBeVisible();
    await expect(page.locator('#met-post-id')).toBeVisible();

    // Dynamic filter updates rail & topbar counts
    await page.locator('#g-filter-platform').selectOption('wechat');
    await expect(page.locator('#nav-count-insights')).toHaveText('1');
    await expect(page.locator('#g-topbar-summary')).toContainText('1 篇有效帖');
    await page.locator('#g-filter-platform').selectOption('all');
    await expect(page.locator('#nav-count-insights')).toHaveText('2');

    // At 390px mobile cards are shown and desktop table is hidden
    await expect(page.locator('#g-selected-detail .g-mobile-cards')).toBeVisible();
    await expect(page.locator('#g-selected-detail .g-desktop-table')).toBeHidden();

    // Independent [data-g-open-work] button opens source work cleanly
    await page.locator('#g-post-list .g-post-item', { hasText: '旅行实测 v2.1.0' }).click();
    await page.locator('[data-g-open-work]').click();
    await expect(page).toHaveURL(new RegExp(sourceWorkId));
  } finally {
    await server.close();
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
});
