import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { detectAvailableCliBackends } from '../../src/studio/chat-engine.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('in-flight replies and context stay with the originating workspace and conversation', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'aimake-chat-context-'));
  const registryPath = path.join(root, 'recent.json');
  const first = path.join(root, 'first'), second = path.join(root, 'second');
  const a = await initWorkspace(first, { name: '地图工作区', registryPath });
  await initWorkspace(second, { name: '采访工作区', registryPath });
  const studio = await startStudioServer({ workspaceDir: first, deckPath: a.decks[0].absolutePath, registryPath });
  const requests: Array<{ message: string; scope?: string; history: Array<{ content: string }> }> = [];
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/chat', async route => {
    const body = route.request().postDataJSON();
    requests.push(body);
    if (requests.length === 1) await gate;
    await route.fulfill({ json: { ok: true, engineUsed: '本地测试引擎', message: '收到：' + body.message, suggestedActions: [] } });
  });
  const openChat = async (creative: boolean, goal: string) => {
    await page.locator('#btn-open-ai').click();
    await page.getByLabel('本地 AI 工具').selectOption('codex');
    await page.getByLabel('创作任务').selectOption(creative ? 'free-creation' : '');
    await page.locator('#ai-custom-goal').fill(goal);
    await page.getByRole('button', { name: '在工坊内对话' }).click();
    await expect(page.locator('#chat-input')).toHaveValue(goal);
  };
  try {
    await page.goto(studio.url);
    await openChat(true, '甲的自由想法');
    await page.locator('#btn-chat-send').click();
    await expect.poll(() => requests.length).toBe(1);
    await page.getByRole('button', { name: '打开更多工作区' }).click();
    const secondRow = page.locator('#recent-workspace-list [data-switch-workspace]').filter({ hasText: '采访工作区' });
    await secondRow.click();
    await expect(page.locator('#toast')).toContainText('操作仍在进行');
    await expect(page.locator('#workspace-tabs-list [aria-selected=true]')).toHaveText('地图工作区');
    release();
    await expect(page.locator('.chat-text-stream')).toHaveText('收到：甲的自由想法');
    await secondRow.click();
    await expect(page.locator('#workspace-tabs-list [aria-selected=true]')).toHaveText('采访工作区');
    await openChat(true, '乙的工作区想法');
    await expect(page.locator('#chat-messages-list')).not.toContainText('甲的自由想法');
    await page.locator('#chat-input').press('Enter');
    await expect(page.locator('.chat-text-stream')).toHaveText('收到：乙的工作区想法');
    expect(requests[1].history).toEqual([]);
    await page.getByRole('button', { name: '打开更多工作区' }).click();
    await page.locator('#opened-workspace-list [data-switch-workspace]').filter({ hasText: '地图工作区' }).click();
    await expect(page.locator('#workspace-tabs-list [aria-selected=true]')).toHaveText('地图工作区');
    await openChat(false, '甲的原稿改稿');
    await expect(page.locator('#chat-messages-list')).not.toContainText('甲的自由想法');
    await page.locator('#btn-chat-send').click();
    await expect(page.locator('.chat-text-stream')).toHaveText('收到：甲的原稿改稿');
    await expect(page.getByRole('button', { name: '用回复起稿', exact: true })).toHaveCount(0);
    expect(requests[2].history).toEqual([]);
    expect(requests[2].scope).toBeUndefined();
    await openChat(true, '继续甲的自由想法');
    await expect(page.locator('.chat-text-stream')).toHaveText('收到：甲的自由想法');
    await page.locator('#chat-input').press('Enter');
    await expect(page.locator('.chat-text-stream').last()).toHaveText('收到：继续甲的自由想法');
    expect(requests[3].history.map(turn => turn.content)).toEqual(['甲的自由想法', '收到：甲的自由想法']);
  } finally {
    release();
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('free creation carries the brief to the selected in-studio CLI without a manuscript', async ({ page }, testInfo) => {
  test.skip(process.platform === 'win32', 'The isolated CLI fixture uses a POSIX executable');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-chat-handoff-'));
  const bin = path.join(root, 'bin');
  const workspace = path.join(root, 'workspace');
  const captured = path.join(root, 'arguments.json');
  const registryPath = path.join(root, 'recent.json');
  const originalPath = process.env.PATH;
  await fs.mkdir(bin);
  await fs.writeFile(path.join(bin, 'codex'), '#!/usr/bin/env node\n' +
    'require("node:fs").writeFileSync(' + JSON.stringify(captured) + ', JSON.stringify(process.argv.slice(2)));\n' +
    'console.log("可以从三个街区各录一段环境声，然后让听众自己选择路线。");\n', { mode: 0o755 });
  process.env.PATH = bin + path.delimiter + originalPath;
  let studio: Awaited<ReturnType<typeof startStudioServer>> | undefined;
  try {
    await detectAvailableCliBackends(true);
    await initWorkspace(workspace, { starter: 'blank', registryPath });
    studio = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(studio.url);
    await page.getByRole('button', { name: '自由创作', exact: true }).click();
    const idea = '怎么把城市的声音做成一张可以走进去的地图？';
    await page.getByLabel('创作想法').fill(idea);
    await page.getByLabel('本地 AI 工具').selectOption('cursor');
    await page.getByRole('button', { name: '在工坊内对话' }).click();
    await expect(page.locator('#ai-handoff-status')).toContainText('外部会话');
    await expect(page.getByLabel('创作想法')).toHaveValue(idea);
    await page.getByLabel('本地 AI 工具').selectOption('codex');
    await page.getByRole('button', { name: '在工坊内对话' }).click();
    const input = page.locator('#chat-input');
    const send = page.locator('#btn-chat-send');
    const engine = page.locator('#chat-mode-selector');
    await expect(input).toHaveValue(idea);
    await expect(engine).toHaveValue('cli:codex');
    await expect(page.locator('#chat-quick-pills')).toBeHidden();
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const posts: Array<{ backend: string; scope: string; message: string }> = [];
    await page.route('**/api/chat', async route => {
      posts.push(route.request().postDataJSON());
      await gate;
      await route.continue();
    });
    await input.press('Enter');
    await expect(send).toBeDisabled();
    await send.dispatchEvent('click');
    await input.dispatchEvent('keydown', { key: 'Enter' });
    release();
    await expect(page.locator('.chat-text-stream')).toContainText('三个街区');
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ backend: 'cli:codex', scope: 'creative', message: idea });
    expect(JSON.parse(await fs.readFile(captured, 'utf8')).at(-1)).toContain(idea);
    await expect(input).toHaveValue('');
    await expect(send).toBeEnabled();
    await testInfo.attach('free-conversation', { contentType: 'image/png', body: await page.screenshot() });

    await page.unroute('**/api/chat');
    await page.route('**/api/chat', route => route.fulfill({ status: 503, json: { error: '试验引擎暂不可用' } }));
    await input.fill('先从河边开始');
    await send.click();
    await expect(page.locator('.chat-fail-card')).toContainText('试验引擎暂不可用');
    await expect(input).toHaveValue('先从河边开始');
    await page.unroute('**/api/chat');
    await engine.selectOption('offline');
    await send.click();
    await expect(page.locator('[data-open-chat-settings]')).toBeVisible();
    await expect(page.locator('.chat-msg.ai').last().getByRole('button', { name: '用回复起稿' })).toHaveCount(0);
    await expect(input).toHaveValue('先从河边开始');
    expect(await fs.readdir(path.join(workspace, 'decks'))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    if (studio) await studio.close();
    if (originalPath === undefined) delete process.env.PATH;
    else process.env.PATH = originalPath;
    await detectAvailableCliBackends(true);
    await fs.rm(root, { recursive: true, force: true });
  }
});
