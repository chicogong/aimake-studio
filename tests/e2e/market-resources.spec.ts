import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { parseDeckMarkdown } from '../../src/renderer/deck-parser.js';

test('third-party photography and an editable diagram survive uninstall, reload and offline HTML delivery', async ({ page, browser }, testInfo) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-open-resources-'));
  const deck = path.join(dir, 'decks', '科技观察.deck.md');
  const initial = '---\ntitle: 科技观察\ntemplate: xhs-swiss-grid\naspect: "3:4"\n---\n\n# 本期观察\n\n<!-- editor: keep this comment -->\n\n::: speech\n保留旁白。\n:::\n\n---\n\n# 编辑手记\n\n保留原始段落。\n';
  await fs.mkdir(path.dirname(deck));
  await fs.writeFile(deck, initial);
  const studio = await startStudioServer({ workspaceDir: dir, deckPath: deck, registryPath: path.join(dir, 'recent.json') });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route('**/api/market', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto(studio.url);
    const open = async () => {
      await page.locator('#btn-open-gallery').click();
      await page.getByRole('button', { name: '素材与组件', exact: true }).click();
    };
    const photos = page.locator('[data-resource-id="nasa-ohalo"]');
    const diagram = page.locator('[data-resource-id="mermaid-request-flow"]');
    await open();
    await expect(page.getByRole('button', { name: '素材与组件', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const retry = page.getByRole('button', { name: '重新读取' });
    await expect(retry).toBeVisible();
    await page.unroute('**/api/market');
    await retry.click();
    await expect(diagram).toBeVisible();
    await page.getByRole('searchbox', { name: '搜索素材、组件或作者' }).fill('Mermaid');
    await expect(photos).toHaveCount(0);
    await expect(diagram).toHaveCount(1);
    await page.locator('#market-resource-search').fill('');
    for (const row of [photos, diagram]) {
      await row.locator('summary').click();
      await expect(row.getByRole('link', { name: '原始出处' })).toHaveAttribute('href', /^https:\/\//);
      await expect(row.getByRole('link', { name: '许可原文' })).toHaveAttribute('href', /^https:\/\//);
      expect(await row.locator('img').evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(100);
      await row.getByRole('button', { name: '安装到工作区' }).click();
      await expect(row.getByRole('button', { name: '卸载' })).toBeEnabled();
    }
    await page.screenshot({ path: testInfo.outputPath('desktop-market.png') });
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const phone = await mobileContext.newPage();
      await phone.goto(studio.url);
      await phone.locator('#btn-toggle-sidebar').tap();
      await phone.locator('#btn-open-gallery').tap();
      await phone.getByRole('button', { name: '素材与组件', exact: true }).tap();
      await expect(phone.getByRole('button', { name: '插入摄影页' })).toBeVisible();
      for (const width of [320, 390]) {
        await phone.setViewportSize({ width, height: 844 });
        expect(await phone.locator('#drawer-gallery .drawer-body').evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBeTruthy();
        const tab = await phone.getByRole('button', { name: '素材与组件', exact: true }).boundingBox();
        expect(tab!.height).toBeGreaterThanOrEqual(44);
      }
      await phone.screenshot({ path: testInfo.outputPath('mobile-market.png') });
      await phone.locator('[data-resource-id="nasa-ohalo"] summary').tap();
      await expect(phone.locator('[data-resource-id="nasa-ohalo"] a').first()).toBeVisible();
    } finally {
      await mobileContext.close();
    }
    await photos.getByRole('button', { name: '插入摄影页' }).click();
    const frame = page.frameLocator('#preview-frame');
    const photo = frame.locator('.aimake-slide').nth(1).locator('img').last();
    // Saving can replace the preview document between locating and decoding the image.
    // Re-resolve it in the current frame and verify all properties on the same element.
    await expect(async () => {
      const image = await photo.evaluate(img => ({
        alt: img.alt, complete: img.complete, width: img.naturalWidth,
      }));
      expect(image.alt).toMatch(/NASA/);
      expect(image.complete).toBe(true);
      expect(image.width).toBeGreaterThan(100);
    }).toPass({ timeout: 5000 });
    await page.screenshot({ path: testInfo.outputPath('inserted-photo.png') });
    await open();
    await diagram.getByRole('button', { name: '插入流程图' }).click();
    const appliedDiagram = frame.locator('.aimake-slide').nth(2).locator('svg[data-diagram-engine]');
    await expect(appliedDiagram).toContainText('本地缓存');
    await page.locator('[data-loop-step="author"]').first().click();
    await page.locator('[data-polish-tab="source"]').click();
    const editable = page.locator('#markdown-editor');
    const beforeEdit = await editable.inputValue();
    await editable.fill(beforeEdit.replace('Cache[本地缓存]', 'Cache[离线缓存]'));
    await page.locator('#btn-save-source').click();
    await expect(appliedDiagram).toContainText('离线缓存');
    await page.keyboard.press('Escape');
    const markdown = await fs.readFile(deck, 'utf8');
    expect(markdown).toContain('::: speech\n保留旁白。\n:::');
    expect(markdown).toContain('<!-- editor: keep this comment -->');
    expect(markdown).toContain('Copyright (c) 2014 - 2022 Knut Sveidqvist');
    expect(parseDeckMarkdown(markdown).slides.map(s => s.title)).toEqual(['本期观察', '太空菜园的实验舱', '一次请求，从浏览器到哪里？', '编辑手记']);

    await open();
    for (const row of [photos, diagram]) {
      await row.getByRole('button', { name: '卸载' }).click();
      await expect(row.getByRole('button', { name: '安装到工作区' })).toBeEnabled();
    }
    expect(await fs.readdir(path.join(dir, '.aimake', 'installed-resources'))).toEqual([]);
    await page.reload();
    await expect(appliedDiagram).toContainText('离线缓存');
    await expect(photo).toHaveAttribute('src', /^data:image\/jpeg/);
    expect(await fs.readFile(deck, 'utf8')).toBe(markdown);
    const exported = await page.request.post(studio.url + '/api/export', { data: { format: 'html', workspaceDir: dir, deckRel: 'decks/科技观察.deck.md' } });
    expect(exported.ok()).toBeTruthy();
    const receipt = await exported.json();
    const delivery = await page.context().newPage();
    const local = await page.request.get(studio.url + receipt.fileUrl);
    await delivery.route(/^https?:/, route => route.abort());
    const html = await local.text();
    expect(html).toContain('Copyright (c) 2014 - 2022 Knut Sveidqvist');
    await delivery.setContent(html);
    await expect(delivery.locator('.aimake-slide').nth(2).locator('svg[data-diagram-engine]')).toContainText('服务网关');
    await expect.poll(() => delivery.locator('.aimake-slide').nth(1).locator('img').last().evaluate(img => img.complete && img.naturalWidth > 100)).toBeTruthy();
    await delivery.locator('.aimake-slide').nth(2).screenshot({ path: testInfo.outputPath('exported-diagram.png') });
    await delivery.close();
  } finally {
    await page.close();
    await studio.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('install is workspace-scoped and insertion into an unsaved draft requires explicit save', async ({ page, request }) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-resources-draft-'));
  const deck = path.join(dir, 'draft.deck.md');
  const raw = '# 原始标题\n\n正文原样保留。\n';
  await fs.writeFile(deck, raw);
  const studio = await startStudioServer({ workspaceDir: dir, deckPath: deck, registryPath: path.join(dir, 'recent.json') });
  try {
    const endpoint = studio.url + '/api/market/resources';
    const args = { id: 'mermaid-request-flow', workspaceDir: dir, action: 'install' };
    expect((await request.post(endpoint, { data: { ...args, workspaceDir: dir + '-old' } })).status()).toBe(409);
    expect((await request.post(endpoint, { data: { ...args, id: 'unknown' } })).status()).toBe(404);
    expect((await request.post(endpoint, { data: args })).ok()).toBeTruthy();
    expect((await request.post(endpoint, { data: { ...args, action: 'apply', deckRel: 'old.deck.md', slide: 0, markdown: raw } })).status()).toBe(409);
    let releaseState!: () => void;
    const initialState = new Promise<void>(resolve => { releaseState = resolve; });
    await page.route('**/api/state', async route => { await initialState; await route.continue(); }, { times: 1 });
    await page.goto(studio.url);
    try {
      await expect(page.locator('.topbar [data-loop-step="author"]')).toBeDisabled();
      await page.keyboard.press('Meta+e');
      await expect(page.locator('#modal-new-deck')).toBeHidden();
    } finally { releaseState(); }
    const editor = page.locator('#markdown-editor');
    await page.locator('[data-loop-step="author"]').first().click();
    await page.locator('[data-polish-tab="source"]').click();
    await editor.fill(raw + '\n未保存的现场手记。\n');
    await page.keyboard.press('Escape');
    await page.locator('#btn-open-gallery').click();
    await page.getByRole('button', { name: '素材与组件', exact: true }).click();
    await page.getByRole('button', { name: '插入流程图' }).click();
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(/未保存的现场手记。[\s\S]+UI\[浏览器\]/);
    expect(await fs.readFile(deck, 'utf8')).toBe(raw);
    await page.locator('#btn-save-source').click();
    await expect.poll(() => fs.readFile(deck, 'utf8')).toContain('UI[浏览器]');
  } finally {
    await page.close();
    await studio.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});
