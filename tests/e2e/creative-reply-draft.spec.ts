import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('creative replies can be edited and exported without replacing other sources or manuscripts', async ({ page }) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-reply-'));
  const workspace = path.join(tmp, 'workspace'), registryPath = path.join(tmp, 'recent.json');
  await initWorkspace(workspace, { starter: 'blank', registryPath });
  const server = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
  const getState = async () => (await page.request.get(server.url + '/api/state')).json();
  const one = '桥下的自行车铃比人先到。', two = '夜班车门合上，灯光留在桥头。';
  const openReply = async (tag: string) => {
    await page.locator('#btn-open-ai').click();
    await page.getByLabel('本地 AI 工具').selectOption('codex');
    await page.getByLabel('创作任务').selectOption('free-creation');
    await page.locator('#ai-custom-goal').fill(tag);
    await page.getByRole('button', { name: '在工坊内对话' }).click();
    await page.locator('#chat-input').press('Enter');
    await page.locator('.chat-text-stream').filter({ hasText: tag === '桥下' ? one : two }).waitFor();
  };
  const exportHtml = async (expected: string) => {
    await page.locator('#btn-open-export').click();
    const request = page.waitForResponse(r => r.url().endsWith('/api/export') && r.request().method() === 'POST');
    await page.locator('#btn-export-html').click();
    const files = await (await request).json();
    expect(files.ok).toBe(true);
    expect(await fs.readFile(files.artifacts[0], 'utf8')).toContain(expected);
    await page.keyboard.press('Escape');
  };
  try {
    await page.route('**/api/chat', async route => {
      const body = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true, scope: body.scope, engineUsed: '本地内容替身', message: body.message === '桥下' ? one : two, suggestedActions: [] } });
    });
    await page.setViewportSize({ width: 1200, height: 840 });
    await page.goto(server.url);
    await openReply('桥下');
    const use = page.getByRole('button', { name: '用回复起稿', exact: true });
    await use.click();
    await expect(page.getByLabel('素材正文')).toBeFocused();
    await expect(page.getByLabel('素材正文')).toHaveValue(one);
    expect((await getState()).workspace.decks).toHaveLength(0);
    await page.getByLabel('素材标题').fill('第一份原稿');
    await page.getByLabel('素材正文').fill('我听见第一声车铃。');
    await page.locator('#btn-intake-to-deck').click();
    await expect(page.locator('#status-deck-name')).toContainText('第一份原稿');
    const first = path.join(workspace, (await getState()).activeDeckRel);
    const original = await fs.readFile(first, 'utf8');
    expect(original).toContain('我听见第一声车铃。');
    await exportHtml('我听见第一声车铃。');

    // A different material draft is still being edited when the next reply arrives.
    await page.locator('[data-loop-step="intake"]').click();
    await page.locator('[data-polish-tab="intake"]').click();
    await page.getByLabel('素材标题').fill('还没提交的采访');
    await page.getByLabel('来源链接（可选）').fill('https://example.org/interview');
    await page.getByLabel('素材正文').fill('作者原始采访笔记。');
    await page.keyboard.press('Escape');
    await openReply('夜班');
    await use.last().click();
    const editor = page.getByRole('form', { name: '校改这段回复' });
    await expect(editor.getByLabel('原稿正文')).toHaveValue(two);
    expect((await getState()).workspace.decks).toHaveLength(1);
    await editor.getByLabel('作品标题').fill('第二份原稿');
    await editor.getByLabel('原稿正文').fill('车门关闭后，司机把车灯调暗。');
    await editor.getByRole('button', { name: '生成作品草稿' }).click();
    await expect(page.locator('#status-deck-name')).toContainText('第二份原稿');
    expect(await fs.readFile(first, 'utf8')).toBe(original);
    const second = await getState();
    expect(second.workspace.decks).toHaveLength(2);
    expect(await fs.readFile(path.join(workspace, second.activeDeckRel), 'utf8')).toContain('车门关闭后，司机把车灯调暗。');
    await exportHtml('车门关闭后，司机把车灯调暗。');
    await page.locator('[data-loop-step="intake"]').click();
    await page.locator('[data-polish-tab="intake"]').click();
    await expect(page.getByLabel('素材标题')).toHaveValue('还没提交的采访');
    await expect(page.getByLabel('来源链接（可选）')).toHaveValue('https://example.org/interview');
    await expect(page.getByLabel('素材正文')).toHaveValue('作者原始采访笔记。');
  } finally {
    await server.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
