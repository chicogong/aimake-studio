import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { initWorkspace, createWorkspaceDeck } from '../../src/workspace/workspace-manager.js';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('edits the source of the selected export and asks for a source for imported or replaced work', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-export-source-'));
  const registryPath = path.join(workspaceDir, 'recent.json');
  await initWorkspace(workspaceDir, { starter: 'blank', registryPath, registerRecent: false });
  const a = await createWorkspaceDeck(workspaceDir, { title: '黑车', slug: 'chess' });
  const b = await createWorkspaceDeck(workspaceDir, { title: '配速', slug: 'pace' });
  const imported = path.join(workspaceDir, 'exports', 'track.html');
  await fs.writeFile(imported, '<h1>配速</h1>');
  const studioOptions = { workspaceDir, registryPath, deckPath: a.deckPath };
  let studio = await startStudioServer(studioOptions);
  const editor = page.getByRole('textbox', { name: 'Markdown 源码' });
  const openExport = async (rel: string) => {
    await page.locator('[data-preview-media]').filter({ hasText: rel }).first().click();
  };
  const selectSource = page.getByRole('combobox', { name: '成品对应的原稿' });
  try {
    const sourceRel = path.relative(workspaceDir, b.deckPath).split(path.sep).join('/');
    await page.goto(studio.url);
    await openExport('track.html');
    await page.getByRole('button', { name: '编辑', exact: true }).click();
    await expect(selectSource).toBeFocused();
    await expect(selectSource).toHaveValue('');
    await selectSource.selectOption(sourceRel);
    await page.getByRole('button', { name: '关联并编辑' }).click();
    await expect(editor).toHaveValue(/title: 配速/);

    // Normal Studio exports remember their actual manuscript without a manual association.
    const exported = await page.request.post(studio.url + '/api/export', {
      data: { format: 'html', workspaceDir, deckRel: sourceRel },
    });
    expect(exported.ok()).toBeTruthy();
    const regularFile = path.basename((await exported.json()).artifacts[0]);
    await studio.close();
    studio = await startStudioServer(studioOptions);
    await page.goto(studio.url);
    await openExport(regularFile);
    await expect(page.getByText('关联原稿 · 配速')).toBeVisible();
    await page.getByRole('button', { name: '编辑', exact: true }).click();
    await expect(editor).toHaveValue(/title: 配速/);
    await openExport('track.html');
    await page.getByRole('button', { name: '编辑原稿' }).click();
    await expect(editor).toHaveValue(/title: 配速/);

    await fs.writeFile(imported, '<h1>其他内容</h1>');
    await openExport('track.html');
    await expect(selectSource).toBeVisible();
    await expect(selectSource).toHaveValue('');
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('names folder-based HTML entry points in the compact delivery list', async ({ page }) => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-export-labels-'));
  const registryPath = path.join(workspace, '.aimake', 'recent.json');
  await initWorkspace(workspace, { starter: 'blank', registryPath, registerRecent: false });
  for (const folder of ['听歌手记', '观星', '现场实验/观星']) {
    const target = path.join(workspace, 'exports', folder);
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, 'index.html'), '<h1>读者页</h1>');
  }
  const server = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(server.url);
    await page.getByRole('button', { name: '切换工作区栏' }).click();
    const rows = page.locator('#export-list [data-preview-media]');
    await expect(rows).toHaveCount(3);
    for (const folder of ['听歌手记', '观星', '现场实验/观星']) {
      const rel = folder + '/index.html';
      const row = rows.and(page.getByTitle(rel, { exact: true }));
      await expect(row.locator('.nav-item-title')).toHaveText(folder);
      await expect(row).toHaveAccessibleName(new RegExp(rel));
    }
    await rows.and(page.getByTitle('现场实验/观星/index.html', { exact: true })).click();
    await expect(page.locator('#export-preview-stage')).toContainText('现场实验/观星');
    await expect(page.getByRole('link', { name: '打开文件' })).toBeVisible();
  } finally {
    await server.close();
    await fs.rm(workspace, { recursive: true, force: true });
  }
});
