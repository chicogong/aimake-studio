import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('manage workspace skills and a selected host, then hand off a task with clipboard access denied', async ({ page }) => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-plugins-ui-'));
  const workspace = path.join(tmp, 'creative room');
  const registryPath = path.join(tmp, 'recent.json');
  await initWorkspace(workspace, { cleanRoot: true, registryPath });
  const deckPath = path.join(workspace, 'decks', 'demo.deck.md');
  await fs.copyFile(path.resolve('examples/zh-creator-flywheel.deck.md'), deckPath);
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath, registryPath });
  try {
    const projectConfig = path.join(workspace, 'opencode.json');
    const codexConfig = path.join(workspace, '.codex', 'config.toml');
    const origin = studio.url;
    await fs.rm(projectConfig, { force: true });
    await fs.mkdir(path.dirname(codexConfig), { recursive: true });
    const invalidConfig = '[mcp_servers.aimake';
    await fs.writeFile(codexConfig, invalidConfig);
    const getConfig = async () => (await (await page.request.get(origin + '/api/workspace')).json()).agents;
    const preview = await page.request.post(origin + '/api/workspace/agents/launch', {
      data: { host: 'opencode', dryRun: true, scope: 'workspace', goal: '整理 Wiki 并保留原始出处' },
    });
    expect(preview.ok()).toBeTruthy();
    const data = await preview.json();
    expect(data.launched).toBe(false);
    expect(data.starterPrompt).toContain('整理 Wiki');
    expect(data.starterPrompt).not.toContain('decks/demo.deck.md');
    await expect(fs.stat(projectConfig)).rejects.toMatchObject({ code: 'ENOENT' });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async () => { throw new DOMException('denied', 'NotAllowedError'); } },
      });
    });
    await page.goto(origin);
    await page.getByRole('button', { name: '切换工作区栏' }).click();
    await page.getByRole('button', { name: '插件', exact: true }).click();
    const panel = page.getByRole('region', { name: '插件', exact: true });
    await expect(panel).toBeVisible();
    await expect(panel.locator('#skills-inspector-list details')).toHaveCount(7);
    await panel.getByRole('button', { name: '同步技能' }).click();
    await expect(panel.getByRole('status')).toContainText('已检查 7 项技能');
    await expect(fs.stat(projectConfig)).rejects.toMatchObject({ code: 'ENOENT' });
    await panel.getByRole('button', { name: 'AI 工具接入' }).click();
    await expect(panel.locator('.plugin-host').filter({ hasText: 'Codex' })).toContainText('配置无法读取');
    const openCode = panel.locator('.plugin-host').filter({ hasText: 'OpenCode' });
    await openCode.getByRole('button', { name: '接入', exact: true }).click();
    await expect(openCode).toContainText('已有工作区配置');
    expect((await getConfig()).find((agent: { id: string }) => agent.id === 'opencode').workspaceConfig.status).toBe('configured');
    expect(await fs.readFile(codexConfig, 'utf8')).toBe(invalidConfig);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.locator('#btn-open-ai').click();
    await page.getByLabel('本地 AI 工具').selectOption('opencode');
    await page.getByLabel('任务说明').fill('只改第二张标题，保留链接');
    await page.getByRole('button', { name: '复制终端命令' }).click();
    await expect(page.locator('#ai-handoff-status')).toContainText('请手动复制');
    await expect(page.locator('#ai-handoff-text')).toHaveValue(/opencode run[^]*只改第二张标题/);
    await page.getByLabel('本地 AI 工具').selectOption('cursor');
    await expect(page.locator('#ai-handoff-field')).toBeHidden();
    await expect(page.locator('#btn-copy-ready-cmd')).toBeHidden();
    await page.getByRole('button', { name: '复制任务', exact: true }).click();
    await expect(page.locator('#ai-handoff-text')).toHaveValue(/只改第二张标题/);
  } finally {
    await studio.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
