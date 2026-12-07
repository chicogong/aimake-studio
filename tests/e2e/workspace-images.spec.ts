import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { expect, test } from '@playwright/test';
import { createWorkspaceDeck, initWorkspace } from '../../src/workspace/index.js';
import { populateJournalStarter, JOURNAL_COVER_DECK } from '../../src/workspace/journal-starter.js';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('previews credited local assets and applies a selected photo to the chosen manuscript only', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-image-library-'));
  const registryPath = path.join(root, '.aimake', 'test-recent.json');
  await initWorkspace(root, { registryPath, seedStarterDeck: false });
  await populateJournalStarter(root);
  const sourcePhoto = path.join(root, 'decks/cygnus/assets/launch.jpg');
  const original = await fs.readFile(sourcePhoto);
  const nasaDeck = path.join(root, JOURNAL_COVER_DECK);
  const nasaSource = await fs.readFile(nasaDeck, 'utf8');
  const genieDeck = path.join(root, 'decks/genie/xiaohongshu.deck.md');
  const genieSource = await fs.readFile(genieDeck, 'utf8');
  const draft = await createWorkspaceDeck(root, { title: '自己的轨道观察', markdown:
    '---\ntitle: 自己的轨道观察\ntemplate: xhs-swiss-grid\naspect: "3:4"\n---\n\n# 今夜的轨道\n\n---\n\n# 第二页\n\n请保留这段正文。\n' });
  for (const dir of ['一组', '二组']) {
    const local = path.join(root, 'sources', dir);
    await fs.mkdir(local, { recursive: true });
    const photo = dir === '一组' ? sourcePhoto : path.join(root, 'decks/cygnus/assets/ohalo.jpg');
    await fs.copyFile(photo, path.join(local, '现场.jpg'));
  }
  const studio = await startStudioServer({ workspaceDir: root, deckPath: draft.deckPath, registryPath });
  const images = page.locator('#polish-panel-images');
  const rows = page.locator('#source-list');
  const select = images.locator('#workspace-image-picker');
  try {
    await page.goto(studio.url);
    await expect(rows.locator('[data-workspace-image]')).toHaveCount(5);
    await expect(rows.locator('[data-source-rel="sources/genie-4.md"]')).toContainText('Genie 4 发布公告与模型卡');
    await expect(rows.locator('[data-source-rel$=".jpg"]')).toHaveCount(0);
    await page.locator('#btn-next-slide').click();
    await rows.locator('[data-workspace-image="decks/genie/assets/weather-shift.jpg"]').click();
    await expect(images).toContainText('AI 概念图 · Aimake 样稿作者 · ImageGen');
    await images.getByRole('button', { name: '阅读制作与来源记录' }).click();
    await expect(page.locator('#source-reader-content')).toContainText('制作提示词');

    await rows.locator('[data-workspace-image="decks/cygnus/assets/launch.jpg"]').click();
    await expect(images).toContainText('任务实拍 · NASA');
    await expect(images.getByRole('link', { name: '查看原始图片' })).toHaveAttribute('href', /nasa.gov.*jpg/);
    await expect(select.locator('option')).toHaveCount(5);
    await expect(images.getByRole('img')).toHaveJSProperty('complete', true);
    expect(await images.getByRole('img').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await images.getByRole('button', { name: '用于第 2 页' }).click();
    const frame = page.frameLocator('#preview-frame');
    await expect(frame.locator('.aimake-active-focus img').first()).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
    const changed = await fs.readFile(draft.deckPath, 'utf8');
    expect(changed).toMatch(/# 第二页[\s\S]*请保留这段正文。[\s\S]*!\[天鹅座 XL 发射 · 任务实拍 · NASA\]/);
    expect(changed.split('# 第二页')[0]).not.toContain('![');
    expect(await fs.readFile(path.resolve(path.dirname(draft.deckPath), changed.match(/!\[[^\]]+\]\(([^)]+)\)/)![1]))).toEqual(original);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#btn-toggle-sidebar').click();
    await rows.locator('[data-workspace-image="decks/genie/assets/weather-shift.jpg"]').click();
    await expect(images.getByRole('img')).toBeInViewport();
    await expect(select.locator('option')).toHaveCount(5);
    await images.getByRole('button', { name: '用于封面' }).click();
    await expect(frame.locator('.aimake-active-focus img').first()).toHaveAttribute('alt', /AI 概念图/);
    expect(await fs.readFile(draft.deckPath, 'utf8')).toContain('任务实拍 · NASA');
    expect(await fs.readFile(nasaDeck, 'utf8')).toBe(nasaSource);
    expect(await fs.readFile(genieDeck, 'utf8')).toBe(genieSource);
    expect(await fs.readFile(sourcePhoto)).toEqual(original);

    const clean = await fs.readFile(draft.deckPath, 'utf8');
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+e' : 'Control+e');
    const editor = page.getByRole('textbox', { name: 'Markdown 源码' });
    await editor.fill(clean + '\n另一段尚未确认的修改。');
    await rows.locator('[data-workspace-image="sources/二组/现场.jpg"]').click();
    await expect(images).toContainText('Ohalo III 种植装置');
    await images.getByRole('button', { name: '用于封面' }).click();
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(/Ohalo III 种植装置[\s\S]*另一段尚未确认的修改/);
    expect(await fs.readFile(draft.deckPath, 'utf8')).toBe(clean);
    const stale = new URLSearchParams({ workspace: root, deck: JOURNAL_COVER_DECK, asset: 'decks/cygnus/assets/launch.jpg' });
    expect((await page.request.post(studio.url + '/api/deck/cover-image?' + stale, { data: { slide: 0, markdown: nasaSource } })).status()).toBe(409);

  } finally { await studio.close(); await fs.rm(root, { recursive: true, force: true }); }
});

test('a workspace without pictures explains where local images belong', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-empty-images-'));
  const registryPath = path.join(root, '.aimake', 'test-recent.json');
  const ws = await initWorkspace(root, { registryPath });
  const studio = await startStudioServer({ workspaceDir: root, deckPath: ws.decks[0].absolutePath, registryPath });
  try {
    await page.goto(studio.url);
    await page.locator('[data-loop-step="intake"].nav-group-link').click();
    await page.locator('[data-polish-tab="images"]').click();
    await expect(page.locator('#workspace-images-empty')).toContainText('assets 或 sources');
    await expect(page.locator('#workspace-image-detail')).toBeHidden();
    await expect(page.locator('#workspace-image-picker')).toBeDisabled();
  } finally { await studio.close(); await fs.rm(root, { recursive: true, force: true }); }
});

test('indexes photos referenced beside a manuscript, credits the owner, and reuses a nested WebP on another deck', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-manuscript-photos-'));
  const registryPath = path.join(root, 'recent.json');
  await initWorkspace(root, { starter: 'blank', registryPath });
  const first = path.join(root, 'decks', '听歌');
  const second = path.join(root, 'decks', '夜行');
  await fs.mkdir(first);
  await fs.mkdir(path.join(second, '配图'), { recursive: true });
  const target = path.join(first, '音乐.deck.md');
  const source = path.join(second, '星空.deck.md');
  const original = '# 音乐\n\n![同目录配图](./磁带.jpg)\n';
  const donor = '---\ntitle: 星空\n---\n\n# 星空\n\n![星空封面](./配图/星空.webp)\n';
  await fs.writeFile(target, original);
  await fs.writeFile(source, donor);
  await fs.copyFile(path.resolve('examples/open-bench/assets/workbench.jpg'), path.join(first, '磁带.jpg'));
  const photo = await fs.readFile(path.resolve('assets/brand/showcase/cygnus-xl.webp'));
  await fs.writeFile(path.join(second, '配图', '星空.webp'), photo);
  await fs.writeFile(path.join(second, '配图', '未引用.webp'), photo);
  const studio = await startStudioServer({ workspaceDir: root, deckPath: target, registryPath });
  try {
    await page.goto(studio.url);
    const images = page.locator('#source-list [data-workspace-image]');
    await expect(images).toHaveCount(2);
    await images.filter({ hasText: '星空' }).click();
    const panel = page.locator('#polish-panel-images');
    await expect(panel).toContainText('引用原稿：星空');
    await expect.poll(() => panel.getByRole('img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await panel.getByRole('button', { name: '用于封面' }).click();
    await expect.poll(() => fs.readFile(target, 'utf8')).toMatch(/\.\/assets\/cover-[a-f0-9]{24}\.webp/);
    expect(await fs.readFile(source, 'utf8')).toBe(donor);
    const unlisted = new URLSearchParams({ workspace: root, rel: 'decks/夜行/配图/未引用.webp', owner: 'decks/夜行/星空.deck.md' });
    expect((await page.request.get(studio.url + '/api/workspace/image?' + unlisted)).status()).toBe(404);

    const result = await page.request.post(studio.url + '/api/export', { data: {
      workspaceDir: root, deckRel: 'decks/听歌/音乐.deck.md', format: 'html',
    } });
    expect(result.ok()).toBe(true);
    const exported = await result.json();
    expect(await fs.readFile(exported.artifacts[0], 'utf8')).toContain('data:image/webp;base64,' + photo.toString('base64'));
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
