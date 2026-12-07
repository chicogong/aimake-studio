import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { openStudioWorkspace, startStudioServer } from '../../src/studio/studio-server.js';
import { CURATED_TECH_SAMPLES, recentNews } from '../../src/samples/catalog.js';

test('Studio opens the shared technology samples with local sources, artwork, and editable copies', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-curated-samples-'));
  const deckPath = path.join(workspaceDir, 'original.deck.md');
  const original = '---\ntitle: My own work\n---\n\n# Keep this work\n';
  await fs.writeFile(deckPath, original);
  const studio = await startStudioServer({ deckPath, workspaceDir });
  try {
    await page.goto(studio.url);
    await expect(page.frameLocator('#preview-frame').getByRole('heading', { name: 'Keep this work' })).toBeVisible();

    await page.locator('#btn-open-samples').click();
    const gallery = page.locator('#gallery-samples-grid');
    const currentNews = recentNews(CURATED_TECH_SAMPLES);
    await expect(gallery.getByRole('article')).toHaveCount(currentNews.length);
    for (const [index, item] of currentNews.entries()) {
      await expect(gallery.getByRole('article').nth(index)).toContainText(item.news.publishedAt.slice(5).replace('-', '.'));
    }
    await expect.poll(() => gallery.locator('img').evaluateAll((images) =>
      images.every((image) => image instanceof HTMLImageElement && image.naturalWidth > 0)
    )).toBe(true);

    if (currentNews.some(item => item.key === 'bonsai_27b')) {
      await gallery.getByRole('article').filter({ hasText: '27B 只占 5.9 GB？' })
        .getByRole('button', { name: '打开样稿', exact: true }).click();
    } else {
      const archived = await page.request.post(studio.url + '/api/samples/import', { data: { id: 'bonsai_27b', mode: 'import' } });
      expect(archived.ok()).toBe(true);
      await page.reload();
    }
    const preview = page.frameLocator('#preview-frame');
    await expect(preview.getByRole('heading', { name: '27B 只占 5.9 GB？', exact: true })).toBeVisible();
    await expect(preview.locator('img.cover-backdrop').first()).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
    expect(await fs.readFile(deckPath, 'utf8')).toBe(original);

    const state = await page.request.get(studio.url + '/api/state').then((res) => res.json());
    const samplePath = path.join(workspaceDir, state.activeDeckRel);
    const companion = await fs.readFile(path.join(path.dirname(samplePath), 'assets', 'compression.jpg'));
    expect(companion).toEqual(await fs.readFile('examples/news-bonsai-27b/assets/compression.jpg'));
    const noteRel = /cite: (sources\/bonsai-27b-[^/]+\/fact-check\.md)#L5-L8/.exec(state.rawMarkdown)?.[1];
    expect(noteRel).toBeTruthy();
    expect(await fs.readFile(path.join(workspaceDir, noteRel!), 'utf8')).toBe(
      await fs.readFile('examples/news-bonsai-27b/sources/fact-check.md', 'utf8'),
    );

    await page.locator('#source-list').getByRole('button', { name: /fact-check/ }).click();
    await expect(page.locator('#source-reader-content')).toContainText('Bonsai 2.5 27B · 事实卡');
    await page.getByRole('button', { name: '编辑', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Markdown 源码' })).toBeFocused();
    await expect(page.getByRole('textbox', { name: 'Markdown 源码' })).toHaveValue(/# 27B/);

    const result = await page.request.post(studio.url + '/api/export', { data: { format: 'png' } });
    expect(result.ok()).toBe(true);
    const { artifacts } = await result.json();
    expect(artifacts).toHaveLength(4);
    const exported = await fs.readFile(artifacts[0]);
    expect(exported.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(exported.readUInt32BE(16) * 4).toBe(exported.readUInt32BE(20) * 3);
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('imports a manuscript and its two local photos, then reopens the same work from its workspace', async ({ page }) => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-project-open-'));
  const example = path.resolve('examples/news-cygnus-xl');
  const deckFile = path.join(example, 'xiaohongshu.deck.md');
  const previous = path.join(workspace, 'decks', 'series', 'previous.deck.md');
  await fs.mkdir(path.dirname(previous), { recursive: true });
  await fs.writeFile(previous, '# 之前的作品');
  const initial = await openStudioWorkspace(workspace);
  expect(initial).toBe(previous);
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath: initial });
  let releaseState!: () => void;
  const initialStateGate = new Promise<void>(resolve => { releaseState = resolve; });
  await page.route('**/api/state', async route => {
    await initialStateGate;
    await route.continue();
  });
  try {
    await page.goto(studio.url);
    await page.locator('#btn-import-deck').click();
    await page.locator('#import-deck-file').setInputFiles(deckFile);
    releaseState();
    await expect(page.locator('#import-deck-status')).toContainText('2 张本地配图');
    expect(await fs.readdir(path.join(workspace, 'decks'))).toEqual(['series']);
    await page.locator('#import-deck-folder').setInputFiles(example);
    await expect(page.locator('#modal-import-deck')).not.toHaveClass(/open/);
    const state = await page.request.get(studio.url + '/api/state').then(r => r.json());
    const newDeck = path.join(workspace, state.activeDeckRel);
    const draft = await fs.readFile(newDeck, 'utf8');
    for (const file of ['launch.jpg', 'ohalo.jpg']) {
      const bytes = await fs.readFile(path.join(example, 'assets', file));
      expect(draft.includes('data:image/jpeg;base64,' + bytes.toString('base64'))).toBe(true);
    }
    await page.request.post(studio.url + '/api/workspace/deck/select', { data: { rel: 'decks/series/previous.deck.md' } });
    expect(await openStudioWorkspace(workspace)).toBe(previous);
  } finally {
    releaseState();
    await studio.close();
    await fs.rm(workspace, { recursive: true, force: true });
  }
});

test('importing two issues preserves each cited note and opens the imported line', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-import-notes-'));
  const workspace = path.join(root, 'workspace');
  const kit = path.join(root, 'issue');
  await fs.mkdir(path.join(kit, 'sources'), { recursive: true });
  await fs.mkdir(path.join(workspace, 'sources'), { recursive: true });
  const originalNote = path.join(workspace, 'sources', '实测.md');
  await fs.writeFile(originalNote, '# 历史记录\n无关数据');
  const markdown = ['---', 'title: 重做实测', '---', '<!-- scene: notes | cite: ./sources/实测.md#L2 | cite-label: 实测记录 -->',
    '# 查一行', '原稿中的路径是 sources/实测.md。'].join('\n');
  const deck = path.join(kit, 'issue.deck.md');
  await fs.writeFile(deck, markdown);
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath: await openStudioWorkspace(workspace), registryPath: path.join(root, 'recent.json') });
  try {
    await page.goto(studio.url);
    const imported = [];
    for (const line of ['第一次实测', '第二次实测']) {
      const note = '\uFEFF# 记录\r\n' + line + '\r\n';
      await fs.writeFile(path.join(kit, 'sources', '实测.md'), note);
      await page.locator('#btn-import-deck').click();
      await page.locator('#import-deck-file').setInputFiles(deck);
      await expect(page.locator('#import-deck-status')).toContainText('1 份本地出处');
      await page.locator('#import-deck-folder').setInputFiles(kit);
      await expect(page.locator('#modal-import-deck')).not.toHaveClass(/open/);
      const state = await page.request.get(studio.url + '/api/state').then(r => r.json());
      const rel = /cite: (sources\/import-[^/]+\/实测\.md)#L2/.exec(state.rawMarkdown)?.[1];
      expect(rel).toBeTruthy();
      expect(state.rawMarkdown).toBe(markdown.replace('./sources/实测.md', rel!));
      const saved = path.join(workspace, rel!);
      expect(await fs.readFile(saved, 'utf8')).toBe(note);
      imported.push({ saved, note });
      await page.locator('#btn-toggle-context-drawer').click();
      await page.locator('#drawer-wiki-list').getByRole('button', { name: '查看原文' }).click();
      await expect(page.locator('#source-citation-excerpt')).toHaveText('原文第 2 行 · ' + line);
      await page.reload();
    }
    expect(imported[0].saved).not.toBe(imported[1].saved);
    expect(await fs.readFile(imported[0].saved, 'utf8')).toBe(imported[0].note);
    expect(await fs.readFile(originalNote, 'utf8')).toBe('# 历史记录\n无关数据');
    await fs.unlink(path.join(kit, 'sources', '实测.md'));
    await page.locator('#btn-import-deck').click();
    await page.locator('#import-deck-file').setInputFiles(deck);
    await expect(page.locator('#import-deck-status')).toContainText('1 份本地出处');
    await page.locator('#import-deck-folder').setInputFiles(kit);
    await expect(page.locator('#import-deck-status')).toContainText('缺少 sources/实测.md');
    await page.getByRole('button', { name: '跳过缺少的出处' }).click();
    await expect(page.locator('#modal-import-deck')).not.toHaveClass(/open/);
    const skipped = await page.request.get(studio.url + '/api/state').then(r => r.json());
    expect(skipped.rawMarkdown).toBe(markdown);
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
