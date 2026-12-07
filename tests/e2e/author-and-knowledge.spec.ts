import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { initWorkspace } from '../../src/workspace/workspace-manager.js';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('author identity is reachable at the bottom, persists locally, and Wiki opens an AI task with workspace scope', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-author-'));
  const ws = await initWorkspace(root, { name: '科技图刊', registerRecent: false });
  const deck = path.join(root, ws.config.activeDeckRel!);
  const studio = await startStudioServer({ deckPath: deck, workspaceDir: root, registryPath: path.join(root, 'recent.json') });
  try {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(studio.url);
    await expect(page.locator('#workspace-name-label')).toBeVisible();
    const identity = page.getByRole('navigation', { name: '个人与偏好' });
    const avatar = identity.getByRole('button', { name: '作者资料' });
    const bounds = await avatar.boundingBox();
    expect(bounds!.y).toBeGreaterThan(790);
    expect(bounds!.x).toBeLessThan(12);
    const settings = identity.getByRole('button', { name: '设置', exact: true });
    expect((await settings.boundingBox())!.x).toBeGreaterThan(bounds!.x + bounds!.width - 1);
    await avatar.click();
    await page.getByLabel('署名', { exact: true }).fill('林川');
    await page.getByLabel('作者标识').fill('@orbital');
    const photo = path.resolve('examples/news-cygnus-xl/cover.jpg');
    const sampleFiles = await fs.readdir(path.dirname(photo), {recursive: true});
    const jpeg = sampleFiles.find(file => /\.jpe?g$/i.test(file))!;
    await page.locator('#author-photo-file').setInputFiles(path.join(path.dirname(photo), jpeg));
    await expect(page.locator('#author-preview img')).toBeVisible();
    await page.getByRole('button', {name: '保存资料'}).click();
    await expect(page.getByRole('status').filter({hasText:'作者资料已保存'})).toBeVisible();
    await expect(avatar.locator('img')).toBeVisible();
    const brand = JSON.parse(await fs.readFile(path.join(root, '.aimake/brand-kit.json'), 'utf8'));
    expect(brand).toMatchObject({author:'林川', handle:'@orbital', brandName: ws.brandKit.brandName});
    await page.reload();
    await expect(avatar.locator('img')).toBeVisible();
    await avatar.click();
    await page.getByRole('button', {name:'移除照片'}).click();
    await page.getByRole('button', {name:'保存资料'}).click();
    await expect(avatar.locator('#studio-avatar')).toHaveText('林');
    await page.getByRole('button', { name: '返回工作台' }).click();
    await page.getByRole('button', {name:'切换工作区栏'}).click();
    await page.locator('[data-loop-step="intake"]').click();
    await page.getByRole('button',{name:'用 AI 整理知识库'}).click();
    await expect(page.locator('#ai-custom-goal')).toHaveValue(/aimake-wiki-synth/);
    await expect(page.locator('#ai-recipe option:checked')).toHaveText('整理知识库');
    await expect(page.locator('#popover-ai')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('#studio-author-name')).toBeVisible();
    await expect(page.locator('#studio-author-name')).toHaveText('林川');
    await expect(page.locator('#workspace-sidebar')).toHaveCSS('width', '248px');
    const sidebarBox = await page.locator('#workspace-sidebar').boundingBox();
    const identityBox = await identity.boundingBox();
    expect(identityBox!.x).toBe(0);
    expect(identityBox!.width).toBe(sidebarBox!.width);
    expect(identityBox!.y).toBeGreaterThanOrEqual(sidebarBox!.y + sidebarBox!.height - 1);
  } finally {
    await studio.close();
    await fs.rm(root, { recursive:true, force:true });
  }
});

test('a Wiki update from an external editor appears in Studio and its source citation opens the exact line', async ({page}) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wiki-reading-'));
  const ws = await initWorkspace(root, {name: '知识编辑', registerRecent: false});
  const studio = await startStudioServer({workspaceDir: root, deckPath:path.join(root, ws.config.activeDeckRel!)});
  try {
    await fs.mkdir(path.join(root, 'raw'), {recursive:true});
    await fs.writeFile(path.join(root,'raw','通报.md'), '# 发射通报\n\n载荷约 11,000 磅。\n');
    await page.goto(studio.url);
    await expect(page.locator('#workspace-name-label')).toBeVisible();
    await fs.writeFile(path.join(root, 'wiki','任务阶段.md'), '# 补给任务\n\n捕获仍是计划。[核对重量](../raw/%E9%80%9A%E6%8A%A5.md#L3)\n');
    await page.locator('[data-source-rel="wiki/任务阶段.md"]').click();
    await page.getByRole('link',{name:'核对重量'}).click();
    await expect(page.locator('#source-citation-excerpt')).toHaveText('原文第 3 行 · 载荷约 11,000 磅。');
    await page.getByRole('button',{name:'返回上一份资料'}).click();
    await expect(page.locator('#source-reader-content')).toContainText('捕获仍是计划');
    await expect(page.locator('#source-citation-excerpt')).toBeHidden();
  } finally {
    await studio.close();
    await fs.rm(root, {recursive:true,force:true});
  }
});

test('a creator can use all three note templates and index their own evidence without overwriting an existing note', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-note-templates-'));
  const ws = await initWorkspace(root, { name: '港口报道', registerRecent: false });
  const index = path.join(root, 'wiki/index.md');
  await fs.appendFile(index, '\n编辑留言：保留所有原始来源。\n');
  const studio = await startStudioServer({ workspaceDir: root, deckPath: path.join(root, ws.config.activeDeckRel!) });
  try {
    await page.goto(studio.url);
    await page.locator('[data-loop-step="intake"]').click();
    await page.getByRole('button', { name: '从模板建笔记' }).click();
    const template = page.getByLabel('笔记模板');
    const body = page.getByLabel('笔记正文');
    await expect(body).toHaveValue(/原始证据/);
    const evidence = '## 原始证据\n\n港口报告第 4 页记录了抵港时间。';
    await body.fill(evidence);
    await template.selectOption({ label: '主题综述' });
    await expect(body).toHaveValue(/分歧与适用范围/);
    await template.selectOption({ label: '持续跟踪' });
    await expect(body).toHaveValue(/下一次核查/);
    await template.selectOption({ label: '来源核验' });
    await expect(body).toHaveValue(evidence);
    await page.getByLabel('笔记标题').fill('抵港时间核验');
    await page.getByRole('button', { name: '创建笔记' }).click();
    await expect(page.locator('#source-reader-content')).toContainText('记录了抵港时间');
    const note = path.join(root, 'wiki/抵港时间核验.md');
    const original = await fs.readFile(note, 'utf8');
    expect(original).toContain('status: draft');
    expect(await fs.readFile(index, 'utf8')).toContain('编辑留言：保留所有原始来源。');
    expect(await fs.readFile(index, 'utf8')).toContain('[[抵港时间核验|抵港时间核验]]');
    await page.getByRole('button', { name: '从模板建笔记' }).click();
    await page.getByLabel('笔记标题').fill('抵港时间核验');
    await page.getByRole('button', { name: '创建笔记' }).click();
    await expect(page.locator('#wiki-note-status')).toContainText('已有同名笔记');
    expect(await fs.readFile(note, 'utf8')).toBe(original);
    await page.getByRole('button', { name: '收起', exact: true }).click();
    await page.getByRole('button', { name: '编辑笔记', exact: true }).click();
    const edit = page.getByLabel('编辑 Markdown 正文');
    await expect(edit).not.toHaveValue(/template: source-check/);
    await edit.fill('# 抵港时间核验\n\n第二版的港口报告已经核实。');
    await page.getByRole('button', { name: '保存笔记' }).click();
    await expect(page.locator('#source-reader-content')).toContainText('第二版的港口报告已经核实。');
    expect(await fs.readFile(note, 'utf8')).toContain('template: source-check');
    await page.getByRole('button', { name: '编辑笔记', exact: true }).click();
    await edit.fill('我的校对草稿');
    await fs.appendFile(note, '\n外部核对人保留的证词。\n');
    await page.getByRole('button', { name: '保存笔记' }).click();
    await expect(page.locator('#edit-note-status')).toContainText('另一位编辑者');
    await expect(edit).toHaveValue('我的校对草稿');
    expect(await fs.readFile(note, 'utf8')).toContain('外部核对人保留的证词。');
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('a work citation opens its own source line or the public page', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-citation-drawer-'));
  await initWorkspace(root, { starter: 'blank', registerRecent: false });
  const folder = path.join(root, 'decks', 'issue');
  await fs.mkdir(path.join(folder, 'sources'), { recursive: true });
  await fs.writeFile(path.join(folder, 'sources', 'notes.md'), '# 现场笔记\n货船抵达。\n第三行。\n');
  const deck = path.join(folder, 'story.deck.md');
  await fs.writeFile(deck, [
    '---', 'title: 本期记录', '---', '<!-- scene: field | cite: decks/issue/sources/notes.md#L2-L3 -->', '# 现场',
    '---', '<!-- scene: web | cite: https://example.org/journal -->', '# 期刊',
    '---', '<!-- scene: missing | cite: sources/missing.md#L3 -->', '# 缺失资料',
  ].join('\n'));
  const studio = await startStudioServer({ workspaceDir: root, deckPath: deck, registryPath: path.join(root, 'recent.json') });
  try {
    await page.goto(studio.url);
    await page.locator('#btn-toggle-context-drawer').click();
    const cards = page.locator('#drawer-wiki-list .context-card');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(1).getByRole('link', { name: '打开来源网页' })).toHaveAttribute('href', 'https://example.org/journal');
    await expect(cards.nth(2).locator('button, a')).toHaveCount(0);
    await cards.first().getByRole('button', { name: '查看原文' }).click();
    await expect(page.locator('#source-reader-path')).toHaveText('decks/issue/sources/notes.md');
    await expect(page.locator('#source-citation-excerpt')).toHaveText('原文第 2 行 · 货船抵达。');
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
