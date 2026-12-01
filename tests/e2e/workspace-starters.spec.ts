import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { openStudioWorkspace, startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('a new journal is a self-contained archive, and a blank workspace starts with zero works', async ({ page, browser }) => {
  const tmp = await fs.mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'aimake-workspace-starters-'));
  const workspace = path.join(tmp, 'start');
  const registryPath = path.join(tmp, 'recent.json');
  const original = await initWorkspace(workspace, { registryPath });
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath: original.decks[0].absolutePath, registryPath });
  const offline = await browser.newContext({ offline: true });
  try {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(studio.url);
    async function newWorkspace() {
      await page.locator('#btn-workspace-switcher').click();
      await page.locator('#btn-create-workspace-modal').click();
    }
    await newWorkspace();
    const created = page.waitForResponse(response => response.url().endsWith('/api/workspace/create'));
    await page.getByRole('button', { name: '使用此示例' }).click();
    expect(await (await created).json()).toMatchObject({ ok: true, activeDeckRel: 'decks/cygnus/xiaohongshu.deck.md' });
    await expect(page.locator('#status-deck-name')).toContainText('空间站的货单');
    const getState = async () => (await page.request.get(studio.url + '/api/state')).json();
    const journal = await getState();
    expect(journal.workspace.decks).toHaveLength(2);
    expect(journal.workspace.sources).toHaveLength(2);
    expect(journal.workspace.wikiPages).toHaveLength(2);
    const archive = journal.workspaceDir;
    const doc = path.join(archive, 'wiki', '补给飞船发射与捕获.md');
    const text = await fs.readFile(doc, 'utf8');
    for (const link of text.matchAll(/\]\((\.\.\/[^)#]+)#L(\d+)\)/g)) {
      const file = path.resolve(path.dirname(doc), link[1]);
      const line = (await fs.readFile(file, 'utf8')).split('\n')[Number(link[2]) - 1];
      expect(line?.trim()).toBeTruthy();
    }
    expect(text).toContain('10:47');
    await page.locator('[data-source-rel="wiki/补给飞船发射与捕获.md"]').click();
    await page.getByRole('link', { name: '发射记录', exact: true }).click();
    await expect(page.locator('#source-citation-excerpt')).toContainText('原文第 7 行 · 2026 年 11 月 29 日上午 10:47');
    await page.getByRole('button', { name: '返回上一份资料' }).click();
    await page.getByRole('link', { name: '计划记录', exact: true }).click();
    await expect(page.locator('#source-citation-excerpt')).toContainText('原文第 11 行 · NASA 当时预计');
    const reader = await offline.newPage();
    for (const [name, photoCount] of [['空间站的货单', 2], ['让雨停下来', 1]] as const) {
      await reader.goto(pathToFileURL(path.join(archive, 'exports', name + '.html')).href);
      await expect(reader.locator('.aimake-slide')).toHaveCount(4);
      const draft = await reader.getByRole('link', { name: '下载可编辑稿' }).getAttribute('href');
      const markdown = Buffer.from(draft!.split(',')[1], 'base64').toString('utf8');
      expect(markdown).toContain(name);
      expect(new Set(markdown.match(/data:image\/jpeg;base64,[a-zA-Z0-9+/=]+/g)).size).toBe(photoCount);
    }

    const duplicate = await page.request.post(studio.url + '/api/workspace/create', { data: { name: '科技图刊', starter: 'tech-journal' } });
    expect(duplicate.ok()).toBeTruthy();
    expect((await duplicate.json()).workspaceDir).not.toBe(archive);
    const existing = await page.request.post(studio.url + '/api/workspace/create', { data: { name: '覆盖', starter: 'blank', workspaceDir: archive } });
    expect(existing.status()).toBe(409);
    expect(await fs.readFile(doc, 'utf8')).toBe(text);

    const blank = path.join(tmp, 'empty');
    await page.reload();
    await newWorkspace();
    await page.locator('#new-ws-name').fill('空白创作');
    await page.locator('#new-ws-dir').fill(blank);
    await page.getByRole('button', { name: '创建空白工作区' }).click();
    await expect(page.getByRole('heading', { name: '从哪里开始？' })).toBeVisible();
    expect((await getState()).workspace.decks).toHaveLength(0);
    expect((await getState()).deck).toBeNull();
    expect(await openStudioWorkspace(blank)).toBe(blank);
    expect(await fs.readdir(path.join(blank, 'decks'))).toEqual([]);
    const fromIdea = page.getByRole('button', { name: '添加文字、链接或视频' });
    await fromIdea.focus();
    await fromIdea.press('Enter');
    await expect(page.getByLabel('素材正文')).toBeFocused();
    await page.getByLabel('素材正文').fill('自己的素材，保留到稍后');
    await page.keyboard.press('Escape');
    await expect(fromIdea).toBeFocused();
    const fromSources = page.getByRole('button', { name: '用两条示例来源试做' });
    await fromSources.press('Enter');
    await expect(page.locator('#example-draft-title')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(fromSources).toBeFocused();
    await fromIdea.press('Enter');
    await expect(page.getByLabel('素材正文')).toHaveValue('自己的素材，保留到稍后');
    await page.keyboard.press('Escape');
    await page.locator('#btn-open-samples').click();
    await expect(page.getByRole('button', { name: '打开样稿' }).first()).toBeVisible();
    expect((await getState()).workspace.decks).toHaveLength(0);
    await page.keyboard.press('Escape');
    await page.locator('#btn-new-deck').click();
    await page.getByRole('button', { name: '取消', exact: true }).filter({ visible: true }).click();
    expect((await getState()).workspace.decks).toHaveLength(0);
    await page.locator('#btn-new-deck').click();
    await page.locator('#new-deck-title').fill('自己的第一期');
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    let createRequests = 0;
    await page.route('**/api/workspace/deck/create', async route => {
      createRequests++;
      await pending;
      await route.continue();
    });
    try {
      await page.locator('#new-deck-title').press('Enter');
      await expect(page.locator('#btn-confirm-new-deck')).toBeDisabled();
      await page.locator('#new-deck-title').press('Enter');
    } finally {
      release();
    }
    await expect(page.locator('#status-deck-name')).toContainText('自己的第一期');
    await expect(page.locator('#workspace-empty')).toBeHidden();
    expect(createRequests).toBe(1);
    expect((await getState()).workspace.decks).toHaveLength(1);
    await newWorkspace();
    await page.locator('#new-ws-name').fill('本地素材');
    await page.locator('#new-ws-dir').fill(path.join(tmp, 'notes'));
    await page.getByRole('button', { name: '创建空白工作区' }).click();
    await page.getByRole('button', { name: '添加文字、链接或视频' }).click();
    await expect(page.getByLabel('素材正文')).toBeFocused();
    await page.getByLabel('素材正文').fill('细看一束光\n三棱镜把入射光分为不同波长。');
    await page.getByRole('button', { name: '生成作品草稿' }).click();
    await expect(page.locator('#status-deck-name')).toContainText('细看一束光');
    await expect(page.locator('#drawer-polish')).not.toHaveClass(/open/);
    const personal = await getState();
    expect(personal.workspace.decks).toHaveLength(1);
    expect(personal.rawMarkdown).toContain('三棱镜把入射光分为不同波长。');
    expect(personal.rawMarkdown).not.toContain('cite:');
    await page.locator('#btn-add-source').click();
    await page.getByLabel('素材正文').fill('');
    await page.getByLabel('来源链接').fill('https://example.org/original');
    await page.getByRole('button', { name: '生成作品草稿' }).click();
    await expect(page.locator('#status-deck-name')).toContainText('example.org');
    expect((await getState()).rawMarkdown).toContain('cite: https://example.org/original');
    await newWorkspace();
    await page.locator('#new-ws-name').fill('样稿试做');
    await page.locator('#new-ws-dir').fill(path.join(tmp, 'samples'));
    await page.getByRole('button', { name: '创建空白工作区' }).click();
    await page.locator('#btn-open-samples').click();
    await expect(page.getByRole('button', { name: '套用风格' })).toHaveCount(0);
    await page.getByRole('button', { name: '打开样稿' }).first().click();
    await expect(page.locator('#workspace-empty')).toBeHidden();
    expect((await getState()).workspace.decks).toHaveLength(1);
    await newWorkspace();
    await page.locator('#new-ws-name').fill('双来源');
    await page.locator('#new-ws-dir').fill(path.join(tmp, 'source-pair'));
    await page.getByRole('button', { name: '创建空白工作区' }).click();
    await fromSources.click();
    const urls = await page.locator('#polish-panel-example article a').evaluateAll(links => links.map(a => (a as HTMLAnchorElement).href));
    expect(urls).toHaveLength(2);
    expect((await getState()).workspace.decks).toHaveLength(0);
    await page.locator('#example-draft-title').fill('我的双来源稿');
    await page.getByRole('button', { name: '用这两条来源生成草稿' }).click();
    await expect(page.locator('#status-deck-name')).toHaveText(/我的双来源稿/);
    const both = await getState();
    expect(both.workspace.decks).toHaveLength(1);
    expect(both.deck.slides.slice(1).map((slide: { cite: string }) => slide.cite)).toEqual(urls);
    expect(errors).toEqual([]);
  } finally {
    await offline.close();
    await studio.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
