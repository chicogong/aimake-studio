import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('restores collected material by workspace across reload, restart and failed ingestion', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'aimake-intake-draft-'));
  const first = path.join(root, 'first');
  const second = path.join(root, 'second');
  const registryPath = path.join(root, 'recent.json');
  await initWorkspace(first, { name: '电影笔记', starter: 'blank', registryPath });
  await initWorkspace(second, { name: '采访笔记', starter: 'blank', registryPath });
  const options = { workspaceDir: first, deckPath: first, registryPath };
  let server = await startStudioServer(options);
  const open = () => page.locator('#btn-empty-intake').click();
  const title = page.getByLabel('素材标题');
  const url = page.getByLabel('来源链接（可选）');
  const text = page.getByLabel('素材正文');
  const status = page.locator('#intake-draft-status');
  const verify = async () => {
    await expect(title).toHaveValue('候场的镜头');
    await expect(url).toHaveValue('https://example.org/film');
    await expect(text).toHaveValue('  第一行\n第二行留空格  ');
  };

  try {
    await page.goto(server.url);
    await open();
    await title.fill('候场的镜头');
    await url.fill('https://example.org/film');
    await text.fill('  第一行\n第二行留空格  ');
    await page.reload();
    await open();
    await verify();
    await page.getByRole('button', { name: '打开更多工作区' }).click();
    await page.locator('#recent-workspace-list [data-switch-workspace]').filter({ hasText: '采访笔记' }).click();
    await open();
    await expect(text).toHaveValue('');
    await title.fill('第二工作区独有标题');
    await page.getByRole('tab', { name: '电影笔记' }).click();
    await expect(title).toBeVisible();
    await verify();
    await server.close();
    server = await startStudioServer(options);
    await page.goto(server.url);
    await open();
    await verify();
    await expect(status).toHaveText('已恢复素材草稿');

    await page.route('**/api/workspace/source/ingest', route => route.fulfill({ status: 503, json: { error: '稍后重试' } }), { times: 1 });
    await page.getByRole('button', { name: '保存素材' }).click();
    await expect(page.locator('#toast')).toContainText('稍后重试');
    await verify();
    await page.getByRole('button', { name: '保存素材' }).click();
    await expect(page.locator('#toast')).toContainText('素材已存入');
    await expect(text).toHaveValue('');
    await page.reload();
    await open();
    await expect(title).toHaveValue('');
    await expect(url).toHaveValue('');
    await expect(text).toHaveValue('');
    const files = await fs.readdir(path.join(first, 'sources'));
    expect(files).toHaveLength(1);
    expect(await fs.readFile(path.join(first, 'sources', files[0]!), 'utf8')).toContain('第二行留空格');
  } finally {
    await server.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('saving a conflicting note keeps the more recent shared draft', async ({ page, context }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-intake-conflict-'));
  const registryPath = path.join(root, 'registry.json');
  await initWorkspace(root, { starter: 'blank', registryPath, registerRecent: false });
  const server = await startStudioServer({ workspaceDir: root, deckPath: root, registryPath });
  const second = await context.newPage();
  try {
    await page.goto(server.url);
    await page.locator('#btn-empty-intake').click();
    await page.getByLabel('素材正文').fill('两窗的起点');
    await expect(page.locator('#intake-draft-status')).toContainText('已保存在此工作区');
    await second.goto(server.url);
    await second.locator('#btn-empty-intake').click();
    await expect(second.getByLabel('素材正文')).toHaveValue('两窗的起点');
    await page.getByLabel('素材正文').fill('第一窗保留的新草稿');
    await expect(page.locator('#intake-draft-status')).toContainText('已保存在此工作区');
    await second.getByLabel('素材正文').fill('第二窗要入库的访谈');
    await expect(second.locator('#intake-draft-status')).toContainText('另一个窗口已更新');
    await second.getByRole('button', { name: '保存素材' }).click();
    await expect(second.locator('#toast')).toContainText('素材已存入');
    await expect(second.getByLabel('素材正文')).toHaveValue('第一窗保留的新草稿');
    const [source] = await fs.readdir(path.join(root, 'sources'));
    expect(await fs.readFile(path.join(root, 'sources', source!), 'utf8')).toContain('第二窗要入库的访谈');
    await second.reload();
    await second.locator('#btn-empty-intake').click();
    await expect(second.getByLabel('素材正文')).toHaveValue('第一窗保留的新草稿');
  } finally {
    await second.close();
    await server.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
