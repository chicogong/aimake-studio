import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';
import { waitForAssetsAndFonts } from '../../src/renderer/exporter-media.js';

test('uses installed pack members, opens the actual WeChat file and downloads named Chinese slides', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-market-delivery-'));
  const exports = path.join(root, 'exports');
  const deck = path.join(root, '蓝色 星图.deck.md');
  await fs.writeFile(deck, '---\ntitle: 轨道图册\ntemplate: xhs-swiss-grid\naspect: "3:4"\n---\n\n# 轨道图册\n\n星空中的两颗星。\n');
  const studio = await startStudioServer({ deckPath: deck, workspaceDir: root, exportBaseDir: exports, registryPath: path.join(root, 'recent.json') });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  let releaseMedia!: () => void;
  const delayedMedia = new Promise<void>(resolve => { releaseMedia = resolve; });
  try {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto(studio.url);
    await page.locator('#btn-open-cmdk').click();
    await page.locator('#cmdk-input').fill('no-matching-template-or-command');
    await expect(page.locator('#cmdk-list').getByRole('status')).toContainText('没有匹配的命令');
    await page.keyboard.press('Escape');
    await page.locator('#btn-open-gallery').click();
    await page.locator('#gallery-search').fill('不存在的星河配色');
    await expect(page.locator('#gallery-template-grid')).toContainText('没有符合条件的模板');
    await page.locator('[data-gallery-tab="packs"]').click();
    const install = page.locator('[data-install-pack="pack-solopreneur-cn@1.0.0"]');
    await install.click();
    await expect(install).toBeDisabled();
    await expect(install).toHaveText('已安装');
    const pack = page.locator('.pack-card').filter({ has: install });
    await pack.locator('summary').click();
    const member = pack.locator('[data-template-id="xhs-warm-magazine"]');
    await member.click();
    await expect.poll(() => fs.readFile(deck, 'utf8')).toContain('template: xhs-warm-magazine');
    expect(await fs.readFile(deck, 'utf8')).toContain('星空中的两颗星。');

    await page.evaluate(() => window.dispatchEvent(new CustomEvent('aimake:deeplink', { detail: { url: 'aimake://export/wechat' } })));
    const preview = page.locator('#export-preview-stage');
    const article = preview.getByRole('link', { name: '打开文件' });
    await expect(article).toBeVisible();
    await expect(page.locator('#toast')).toContainText('剪贴板未写入');
    const output = await page.request.get(new URL((await article.getAttribute('href'))!, studio.url).href);
    expect(await output.text()).toContain('星空中的两颗星。');

    await expect(preview.locator('.delivery-note')).toHaveText('公众号 HTML');
    await page.locator('#btn-export-html').click();
    await expect(preview.locator('.delivery-note')).toHaveText('HTML');
    await expect(page.locator('#export-list [data-media-format="html"]')).toContainText('蓝色 星图.html');
    await expect(page.locator('#export-list [data-media-format="wechat.html"]')).toContainText('蓝色 星图.wechat.html');

    // The receipt is usable even when refreshing the library stalls after the PNG is on disk.
    await page.route('**/api/media', async route => { await delayedMedia; await route.continue(); });
    const returned = page.waitForResponse(r => r.url().endsWith('/api/export') && r.request().method() === 'POST');
    await page.locator('#btn-export-png').click();
    const receipt = await (await returned).json();
    expect(receipt.status).toBe('exported');
    expect((await fs.stat(receipt.artifacts[0])).size).toBeGreaterThan(0);
    const download = preview.getByRole('link', { name: '下载文件' });
    await expect(download).toBeVisible();
    releaseMedia();
    const downloadUrl = new URL((await download.getAttribute('href'))!, studio.url);
    expect((await page.request.head(downloadUrl.href)).headers()['content-disposition']).toMatch(/^attachment;/);
    expect((await page.request.head(studio.url + receipt.fileUrl)).headers()['content-disposition']).toMatch(/^inline;/);
    const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
    expect(file.suggestedFilename()).toBe('蓝色 星图-slide-01.png');
    const pngFile = await file.path();
    expect((await fs.readFile(pngFile!)).readUInt32BE(0)).toBe(0x89504e47);
    const secondAlbum = path.join(exports, '红色星图-slides');
    await fs.mkdir(secondAlbum);
    await fs.copyFile(pngFile!, path.join(secondAlbum, 'slide-01.png'));
    const secondUrl = studio.url + '/api/media/file?' + new URLSearchParams({ rel: '红色星图-slides/slide-01.png' });
    const partial = await page.request.get(secondUrl, { headers: { Range: 'bytes=0-7' } });
    expect(partial.status()).toBe(206);
    expect(partial.headers()['content-disposition']).toContain("filename*=UTF-8''" + encodeURIComponent('红色星图-slide-01.png'));
    expect((await page.request.head(secondUrl)).headers()['content-disposition']).toBe(partial.headers()['content-disposition']);
    await expect(page.getByRole('link', { name: '在 X 撰写' })).toHaveAttribute('href', 'https://x.com/intent/tweet?' + new URLSearchParams({ text: '轨道图册' }));
    expect(errors).toEqual([]);
  } finally {
    releaseMedia();
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('exporting both journal editions preserves both albums and distinguishes their download names', async ({ request }) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-two-editions-'));
  const root = path.join(dir, '科技图刊');
  const journal = await initWorkspace(root, { starter: 'tech-journal', registryPath: path.join(dir, 'recent.json') });
  const studio = await startStudioServer({ workspaceDir: root, deckPath: path.join(root, journal.config.activeDeckRel!) });
  try {
    const copies: Array<{ file: string; content: Buffer; downloadName: string }> = [];
    for (const edition of ['cygnus', 'genie']) {
      const rel = 'decks/' + edition + '/xiaohongshu.deck.md';
      const selection = await request.post(studio.url + '/api/workspace/deck/select', { data: { rel } });
      expect(selection.ok()).toBeTruthy();
      const exported = await request.post(studio.url + '/api/export', { data: { format: 'png', workspaceDir: root, deckRel: rel } });
      expect(exported.ok()).toBeTruthy();
      const receipt = await exported.json();
      expect(receipt.artifacts).toHaveLength(4);
      const bytes = await request.get(studio.url + receipt.fileUrl);
      const wrongScope = new URL(receipt.fileUrl, studio.url);
      wrongScope.searchParams.set('workspace', 'another-project');
      expect((await request.get(wrongScope.href)).status()).toBe(409);
      const disposition = bytes.headers()['content-disposition'];
      const downloadName = decodeURIComponent(disposition.split("filename*=UTF-8''")[1]);
      expect(downloadName).toBe(edition + '-xiaohongshu-slide-01.png');
      copies.push({ file: receipt.artifacts[0], content: await bytes.body(), downloadName });
    }
    expect(copies[0].file).not.toBe(copies[1].file);
    expect(copies[0].content.equals(copies[1].content)).toBe(false);
    expect((await fs.readFile(copies[0].file)).equals(copies[0].content)).toBe(true);
    const wrong = await request.post(studio.url + '/api/export', {
      data: { format: 'png', workspaceDir: root, deckRel: 'decks/cygnus/xiaohongshu.deck.md' },
    });
    expect(wrong.status()).toBe(409);
  } finally {
    await studio.close();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('the render wait completes with decoded content when a headless display stops delivering frames', async ({ page }) => {
  await page.setContent('<main style="width:140px;height:48px">轨道图册</main>');
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await waitForAssetsAndFonts(page, 'main', 100);
  const area = await page.locator('main').boundingBox();
  expect(area?.width).toBe(140);
});
