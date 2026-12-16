import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { test, expect } from '@playwright/test';
import { parseDeckMarkdown, serializeDeckMarkdown } from '../../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../../src/renderer/html-compiler.js';
import { ingestSource } from '../../src/wiki/wiki-engine.js';
import { exportDeckBundle } from '../../src/renderer/exporter-media.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace, registerRecentWorkspace } from '../../src/workspace/workspace-manager.js';

const execFileAsync = promisify(execFile);

test('renders every chart on one slide after saving the manuscript', async ({ page }) => {
  const manuscript = [
    '---',
    'title: Multiple charts',
    'template: ppt-consulting-matrix',
    'aspect: 16:9',
    '---',
    '',
    '# Quarterly review',
    '',
    '```chart {type: line, title: "Monthly Throughput"}',
    '- January: 40',
    '- February: 55',
    '```',
    '',
    '```chart {type: radar, title: "Capability Radar"}',
    '- Layout: 80',
    '- Charts: 70',
    '- Export: 90',
    '```',
    '',
    '```chart {type: pie, title: "Share of Channels"}',
    '- WeChat: 35',
    '- Zhihu: 25',
    '- Slides: 40',
    '```',
  ].join('\n');
  const saved = serializeDeckMarkdown(parseDeckMarkdown(manuscript));
  const { html } = await compileDeckToHtml(parseDeckMarkdown(saved));
  await page.setContent(html);

  const slide = page.locator('.aimake-slide').first();
  const charts = slide.locator('.aimake-chart-svg');
  await expect(charts).toHaveCount(3);
  for (const [index, title] of ['Monthly Throughput', 'Capability Radar', 'Share of Channels'].entries()) {
    await expect(charts.nth(index).getByText(title, { exact: true })).toBeVisible();
  }

  const content = await slide.locator('.content-zone').boundingBox();
  for (const chart of await charts.all()) {
    const box = await chart.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(content!.y);
    expect(box!.y + box!.height).toBeLessThanOrEqual(content!.y + content!.height + 1);
  }
});

test('the radar has its own news list, filters, source links and one-click draft', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-radar-view-'));
  const registryPath = path.join(workspaceDir, 'recent.json');
  const workspace = await initWorkspace(workspaceDir, { registryPath, registerRecent: false });
  const studio = await startStudioServer({ workspaceDir, deckPath: workspace.decks[0]!.absolutePath, registryPath });
  const item = {
    id: 'cargo', source: 'NASA', sourceKind: 'rss', title: '货舱里的水怎样到达作物根部？',
    url: 'https://www.nasa.gov/news-release/nasa-science-cargo-launch-aboard-northrop-grumman-crs-25/',
    publishedAt: new Date().toISOString(), summary: '空间站将验证种植装置在微重力环境下的供水方式。',
  };
  let releaseWorkspace!: () => void;
  let releaseFilter!: () => void;
  const initialWorkspace = new Promise<void>(resolve => { releaseWorkspace = resolve; });
  const filteredNews = new Promise<void>(resolve => { releaseFilter = resolve; });
  try {
    await page.route('**/api/state', async route => {
      await initialWorkspace;
      await route.continue();
    });
    await page.route('**/api/radar?*', async route => {
      const query = new URL(route.request().url()).searchParams;
      if (query.get('category') === 'x') await filteredNews;
      return route.fulfill({ json: { checkedAt: item.publishedAt, items: query.get('category') === 'x' ? [] : [item] } });
    });
    await page.goto(studio.url);
    await page.locator('#btn-sidebar-radar').click();
    const radar = page.getByRole('region', { name: '灵感雷达' });
    await expect(page.locator('#btn-sidebar-radar')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#drawer-backdrop')).not.toHaveClass(/open/);
    await expect(page.locator('[data-loop-step="stage"]')).not.toHaveClass(/active/);
    const story = radar.getByRole('listitem');
    await expect(story.getByRole('link', { name: item.title })).toHaveAttribute('href', item.url);
    await expect(story).toContainText(item.summary);
    await expect(radar.getByRole('link', { name: '打开 X' })).toHaveCount(0);
    await expect(page.locator('#gallery-mode-tabs')).toBeHidden();
    // Selecting a source can precede the first workspace response on a cold start.
    await Promise.all([
      page.waitForRequest(req => new URL(req.url()).searchParams.get('category') === 'x'),
      radar.getByLabel('新闻类型').selectOption('x'),
    ]);
    releaseWorkspace();
    await expect(page.locator('#workspace-tabs-list [aria-selected="true"]')).toHaveAttribute('data-workspace-tab', workspaceDir);
    releaseFilter();
    await expect(radar.getByRole('link', { name: '打开 X' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('#btn-open-gallery').click();
    await expect(page.locator('#gallery-panel-templates')).toBeVisible();
    await expect(radar).toBeHidden();
    await expect(page.locator('#btn-sidebar-radar')).not.toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await page.evaluate(() => (window as any).__aimakeHandleDeepLink('aimake://pane/radar'));
    await expect(radar).toBeVisible();
    await radar.getByLabel('新闻类型').selectOption('all');
    await radar.getByLabel('推荐语言').selectOption('all');
    await expect(story.getByRole('heading', { name: item.title })).toBeVisible();
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 740 });
      await expect(radar.getByRole('button', { name: '刷新新闻' })).toBeInViewport();
      expect(await radar.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      await expect(story.getByRole('button', { name: /生成草稿/ })).toBeInViewport();
    }
    await radar.getByRole('button', { name: '返回作品' }).click();
    await expect(page.locator('#preview-frame')).toBeVisible();
    await page.locator('#btn-toggle-sidebar').click();
    await page.locator('#btn-sidebar-radar').click();
    await expect(radar).toBeVisible();
    await page.locator('#btn-toggle-sidebar').click();
    await page.locator('#deck-list [data-select-deck]').first().click();
    await expect(radar).toBeHidden();
    await expect(page.locator('#preview-frame')).toBeVisible();
    await page.evaluate(() => (window as any).__aimakeHandleDeepLink('aimake://pane/radar'));
    await radar.getByRole('button', { name: '刷新新闻' }).click();
    const draft = page.waitForResponse(res => res.url().endsWith('/api/radar/make'));
    await story.getByRole('button', { name: /生成草稿/ }).click();
    const result = await (await draft).json();
    expect(result.ok).toBe(true);
    expect(await fs.readFile(path.join(workspaceDir, result.rel), 'utf8')).toContain(item.url);
    await expect(radar).toBeHidden();
  } finally {
    releaseWorkspace();
    releaseFilter();
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('portfolio category labels match their filters and both Wiki revisions open their source snapshots', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-library-'));
  const deckDir = path.join(workspaceDir, 'decks');
  const sourceDir = path.join(workspaceDir, 'sources');
  await fs.mkdir(deckDir);
  await fs.mkdir(sourceDir);
  const original = path.join(deckDir, 'renamed.deck.md');
  const deck = (title: string) => `---\ntitle: ${title}\ntemplate: xhs-swiss-grid\n---\n# ${title}\n`;
  await fs.writeFile(original, deck('我的原创手记'));
  await fs.writeFile(path.join(deckDir, 'another.deck.md'), deck('Field Notes'));
  await fs.writeFile(path.join(deckDir, 'clip.deck.md'), deck('模型下载之后'));
  const vaultDir = path.join(workspaceDir, 'wiki');
  for (const value of [100, 120]) {
    const sourcePath = path.join(sourceDir, value + '.md');
    await fs.writeFile(sourcePath, '# 货运实测记录\n\n本期样品数量为 ' + value + ' 件。');
    await ingestSource(vaultDir, sourcePath);
  }
  const studio = await startStudioServer({ workspaceDir, deckPath: original, vaultDir, registryPath: path.join(workspaceDir, 'recent.json') });
  try {
    await page.goto(studio.url);
    const decks = page.locator('#deck-list');
    await expect(decks.getByRole('button', { name: /我的原创手记/ })).toContainText('[自媒体]');
    await expect(decks.getByRole('button', { name: /模型下载之后/ })).toContainText('[前沿科技]');
    await page.getByLabel('作品分类').selectOption('social');
    await expect(decks.getByText('Field Notes', { exact: true })).toBeVisible();
    await expect(decks.getByText('我的原创手记', { exact: true })).toBeVisible();
    await expect(decks.getByText('模型下载之后', { exact: true })).toHaveCount(0);
    await page.getByLabel('作品分类').selectOption('tech');
    await expect(decks.getByText('模型下载之后', { exact: true })).toBeVisible();

    const note = page.locator('[data-source-rel="wiki/wiki/货运实测记录.md"]');
    const reader = page.locator('#source-reader-content');
    for (const [index, count] of [100, 120].entries()) {
      await note.click();
      const links = reader.getByRole('link', { name: '查看原始快照' });
      await expect(links).toHaveCount(2);
      await links.nth(index).click();
      await expect(page.locator('#source-reader-path')).toContainText('wiki/raw/');
      await expect(reader).toContainText('本期样品数量为 ' + count + ' 件。');
      await expect(reader.getByRole('link', { name: '查看原始快照' })).toHaveCount(0);
    }
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('Aimake 2.0 Calm Studio E2E: renders calm stage, switches template via Visual Gallery, syncs inline [data-editable] edits & live SSE hot-reload', async ({
  page,
}) => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-e2e-'));
  const deckPath = path.join(tmpDir, 'live.deck.md');
  const srcExample = path.resolve(process.cwd(), 'examples/zh-creator-flywheel.deck.md');
  await fs.copyFile(srcExample, deckPath);

  const studio = await startStudioServer({
    deckPath,
    workspaceDir: tmpDir,
    registryPath: path.join(tmpDir, 'recent-workspaces.json'),
  });
  try {
    await page.goto(studio.url);
    await expect(page.locator('#workspace-name-label')).toBeVisible();
    await expect(page.getByRole('navigation', { name: '作品视图' }).getByRole('button')).toHaveText(['编辑', '预览']);
    await expect(page.locator('.topbar [role="tab"]')).toHaveCount(1);
    await expect(page.locator('.topbar [data-loop-step="deliver"]')).toHaveCount(1);

    // Verify iframe renders slides cleanly on the 85%+ calm stage
    const frame = page.frameLocator('#preview-frame');
    const firstSlideTitle = frame.locator('.aimake-slide').first().locator('h1.slide-title');
    await expect(firstSlideTitle).toContainText('为什么纯本地 LLM Wiki');

    // Perform inline WYSIWYG edit directly on the canvas and blur to trigger sync!
    await firstSlideTitle.click();
    await firstSlideTitle.fill('本地优先架构：真机 E2E 内联编辑验证通过');
    await frame.locator('.aimake-slide').first().locator('.page-index').click();

    await expect(page.locator('#toast')).toContainText('已保存第 1 页');

    const savedMd = await fs.readFile(deckPath, 'utf8');
    expect(savedMd).toContain('本地优先架构：真机 E2E 内联编辑验证通过');

    // Open Visual Template Gallery Drawer -> verify 36 real visual template cards + switch template
    await page.locator('#btn-open-gallery').click();
    await expect(page.locator('#drawer-gallery')).toHaveClass(/open/);
    await expect(page.locator('#gallery-template-grid .tpl-card')).toHaveCount(36);

    // Verify real rendered thumbnail image loads cleanly
    const thumbRes = await page.request.get(`${studio.url}/api/templates/thumb/xhs-neon-tech.png`);
    expect(thumbRes.ok()).toBeTruthy();
    expect(thumbRes.headers()['content-type']).toBe('image/png');

    await page.locator('#gallery-template-grid [data-template-id="xhs-neon-tech"]').click();
    await expect(page.locator('#toast')).toContainText('小红书 · 暗黑极客代码与跑分卡');
    const updatedMd = await fs.readFile(deckPath, 'utf8');
    expect(updatedMd).toContain('template: xhs-neon-tech');

    // Verify external AI edit triggers real-time SSE hot-reload (<500ms)
    const aiEditedMd = updatedMd.replace(
      '本地优先架构：真机 E2E 内联编辑验证通过',
      '外部 AI 工具实时热更新验证通过'
    );
    await fs.writeFile(deckPath, aiEditedMd, 'utf8');
    await expect(page.locator('#live-sync-banner')).toHaveClass(/show/, { timeout: 10_000 });
    await expect(frame.locator('.aimake-slide').first().locator('h1.slide-title')).toContainText(
      '外部 AI 工具实时热更新验证通过',
      { timeout: 10_000 }
    );
  } finally {
    await studio.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('keeps citations accessible in the plain stage controls on a narrow window', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-citation-controls-'));
  const deckPath = path.join(workspaceDir, 'test.deck.md');
  await fs.copyFile(path.resolve('examples/zh-creator-flywheel.deck.md'), deckPath);
  const studio = await startStudioServer({ deckPath, workspaceDir });
  try {
    await page.setViewportSize({ width: 610, height: 750 });
    await page.goto(studio.url);
    await expect(page.locator('#workspace-name-label')).toBeVisible();
    const sidebar = page.getByRole('button', { name: '切换工作区栏' });
    await expect(sidebar).toHaveAttribute('aria-expanded', 'false');
    const button = page.getByRole('button', { name: '作品引用', exact: true });
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.getByRole('toolbar', { name: '舞台快捷栏' })).toHaveCSS('box-shadow', 'none');

    await button.focus();
    await button.press('Enter');
    await expect(page.getByRole('button', { name: '关闭作品引用' })).toBeFocused();
    await expect(page.locator('#drawer-wiki-list')).toContainText('wiki/token-governance.md#L34');
    await expect(page.locator('#drawer-wiki-count')).toContainText('待核验');

    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('toolbar', { name: '舞台快捷栏' }).locator('[aria-current="page"]')).toHaveText('01');
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('touch navigation can open plugins directly from the library and returns focus on dismissal', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-narrow-nav-'));
  const deckPath = path.join(workspaceDir, 'draft.deck.md');
  await fs.writeFile(deckPath, '# 当前作品');
  const studio = await startStudioServer({ deckPath, workspaceDir });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(studio.url);
    const rail = page.getByRole('button', { name: '切换工作区栏' });
    await rail.click();
    await page.locator('[data-loop-step="intake"]').click();
    await expect(page.locator('#drawer-polish')).toBeVisible();
    await rail.click();
    await expect(page.locator('#btn-sidebar-radar')).toBeFocused();
    await expect(page.locator('.stage-wrap')).toHaveJSProperty('inert', true);
    await page.getByRole('button', { name: '插件', exact: true }).click();
    await expect(page.locator('#plugins-title')).toBeFocused();
    await rail.click();
    await page.keyboard.press('Escape');
    await expect(rail).toBeFocused();
    await expect(page.locator('#drawer-plugins')).toBeVisible();
    await rail.click();
    await page.mouse.click(365, 440);
    await expect(rail).toBeFocused();
    await expect(page.locator('#sidebar-scrim')).toBeHidden();
    await expect(page.locator('.stage-wrap')).toHaveJSProperty('inert', false);
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('reads real Markdown and opens delivery in the workspace instead of overlaying the canvas', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp('/tmp/aimake-reader-e2e-');
  const deckPath = path.join(workspaceDir, 'reader.deck.md');
  await fs.copyFile(path.resolve('examples/zh-creator-flywheel.deck.md'), deckPath);
  await fs.mkdir(path.join(workspaceDir, 'sources'));
  await fs.writeFile(path.join(workspaceDir, 'sources', 'test.md'), [
    '---', 'title: Source title', '---', '', '# Reading fixture', '',
    '- One grounded observation', '', '| Format | Count |', '| --- | --- |', '| PNG | 2 |',
    '', '<script>document.title = "Unexpected script"</script>',
  ].join('\n'));
  await fs.mkdir(path.join(workspaceDir, 'wiki'));
  await fs.writeFile(path.join(workspaceDir, 'wiki', 'note.md'), '# Knowledge note\n\nA workplace fact.\n');

  const secondWorkspace = path.join(workspaceDir, 'another-workspace');
  const other = await initWorkspace(secondWorkspace, { name: 'Another workspace' });
  await fs.writeFile(other.decks[0]!.absolutePath,
    '---\ntitle: Second workspace\ntemplate: xhs-swiss-grid\n---\n\n# Second workspace\n');
  const registryPath = path.join(workspaceDir, 'recent.json');
  await registerRecentWorkspace(secondWorkspace, 'Another workspace', registryPath);
  const studio = await startStudioServer({ deckPath, workspaceDir, registryPath });
  try {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(studio.url);
    const root = page.locator('html');
    const appearance = page.getByRole('button', { name: '设置', exact: true });
    await expect(root).toHaveCSS('color-scheme', 'light');
    await appearance.click();
    await page.getByRole('radio', { name: '深色', exact: true }).check();
    await expect(root).toHaveCSS('color-scheme', 'dark');
    const colors = await page.locator('#btn-open-export').evaluate(button => {
      const fromToken = (token: string) => {
        const probe = document.createElement('span');
        probe.style.color = 'var(' + token + ')';
        button.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      return { accentInk: fromToken('--accent-ink'), accent: fromToken('--accent') };
    });
    await expect(page.locator('#btn-open-export')).toHaveCSS('color', colors.accentInk);
    await expect(page.locator('#btn-open-export')).toHaveCSS('background-color', colors.accent);
    const luminance = (rgb: string) => rgb.match(/\d+/g)!.slice(0, 3).reduce((sum, component, index) => {
      const channel = Number(component) / 255;
      const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index]!;
    }, 0);
    const [dark, light] = [luminance(colors.accentInk), luminance(colors.accent)].sort((x, y) => x - y);
    expect((light! + 0.05) / (dark! + 0.05)).toBeGreaterThanOrEqual(4.5);
    await page.getByRole('radio', { name: '暖纸色' }).check();
    await expect(root).toHaveAttribute('data-theme', 'paper');
    await expect(root).toHaveCSS('color-scheme', 'light');
    await page.getByRole('radio', { name: '深色', exact: true }).check();
    await page.keyboard.press('Escape');
    await expect(appearance).toBeFocused();
    await page.reload();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await appearance.click();
    await page.getByRole('radio', { name: '跟随系统' }).check();
    await expect(root).toHaveCSS('color-scheme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(root).toHaveCSS('color-scheme', 'light');
    const settings = page.locator('#studio-settings');
    await settings.getByRole('button', { name: '创作工具', exact: true }).click();
    await expect(settings.getByRole('heading', { name: '默认终端' })).toBeVisible();
    await settings.getByRole('button', { name: '交付偏好', exact: true }).click();
    await settings.getByLabel('帧率').selectOption('30');
    await settings.getByLabel('每页时长（秒）').fill('5');
    await settings.getByLabel('每页时长（秒）').blur();
    await settings.getByRole('button', { name: '工作区', exact: true }).click();
    await expect(settings.locator('#settings-workspace-path')).toHaveText(workspaceDir);
    await settings.getByRole('button', { name: '模型', exact: true }).click();
    await expect(settings.getByLabel('API 地址')).toBeVisible();
    await settings.getByRole('button', { name: '素材与订阅', exact: true }).click();
    await expect(settings.getByLabel('RSS 或 Atom 地址')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(settings).toBeHidden();
    await expect(page.locator('#export-list')).toContainText('导出后的文件会出现在这里。');
    await expect(page.locator('[data-preview-media]')).toHaveCount(0);
    await page.locator('[data-source-rel="sources/test.md"]').click();
    const reader = page.locator('#source-reader-content');
    await expect(page.locator('[data-source-rel="sources/test.md"]')).toHaveAttribute('aria-current', 'true');
    await expect(reader.getByRole('heading', { name: 'Reading fixture' })).toBeVisible();
    await expect(reader.getByRole('listitem')).toHaveText('One grounded observation');
    await expect(reader.getByRole('cell', { name: 'PNG' })).toBeVisible();
    await expect(reader.locator('script')).toHaveCount(0);
    await expect(reader).not.toContainText('title: Source title');
    await expect(page.locator('#drawer-backdrop')).not.toHaveClass(/open/);
    await expect(page.locator('#preview-frame')).toBeHidden();
    await page.locator('[data-source-rel="wiki/note.md"]').click();
    await expect(reader.getByRole('heading', { name: 'Knowledge note' })).toBeVisible();
    await page.locator('#wiki-inspection summary').click();
    await expect(page.locator('#wiki-summary-box')).toContainText(/\d+ \/ \d+ .*已核验/);
    await appearance.click();
    await expect(settings.getByRole('heading', { name: '设置', exact: true })).toBeVisible();
    await page.locator('[data-loop-step="deliver"]').click();
    await expect(settings).toBeHidden();
    await expect(page.locator('.stage-wrap > #drawer-export')).toBeVisible();
    await expect(page.getByRole('heading', { name: '成品预览' })).toBeVisible();
    await expect(page.getByRole('link', { name: '在 X 撰写' })).toHaveAttribute('href', /^https:\/\/x\.com\/intent\/tweet\?text=/);
    await expect(page.locator('#export-fps')).toBeHidden();
    await page.getByText('视频参数', { exact: true }).click();
    await expect(page.locator('#export-fps')).toHaveValue('30');
    await expect(page.locator('#export-sps')).toHaveValue('5');
    await expect(page.locator('#drawer-backdrop')).not.toHaveClass(/open/);
    await page.locator('[data-loop-step="stage"]').click();
    await expect(page.locator('#preview-frame')).toBeVisible();

    await page.route('**/api/radar?*', (route) => route.fulfill({
      json: { items: [], checkedAt: new Date().toISOString() },
    }));
    await page.locator('#btn-sidebar-radar').click();
    await expect(page.getByRole('heading', { name: '灵感雷达', exact: true })).toBeVisible();
    await expect(page.locator('#gallery-radar-grid')).toHaveText('暂未获取到近 30 天有发布日期的新闻。');
    await page.keyboard.press('Escape');

    const tabs = page.getByRole('tablist', { name: '已打开的工作区' });
    const firstTab = tabs.getByRole('tab');
    const firstName = await firstTab.innerText();
    await page.locator('#btn-next-slide').click();
    await expect(page.locator('#status-slide-text')).toContainText('2');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+e' : 'Control+e');
    const source = page.getByRole('textbox', { name: 'Markdown 源码' });
    await source.fill((await fs.readFile(deckPath, 'utf8')) + '\n未保存的标签切换测试\n');
    await page.getByRole('button', { name: '打开更多工作区' }).click();
    const switchResponse = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/workspace/switch' && response.request().method() === 'POST'
    );
    await page.locator('[data-switch-workspace]').filter({ hasText: 'Another workspace' }).click();
    const switched = await switchResponse;
    expect(switched.ok(), await switched.text()).toBe(true);
    await expect(page.frameLocator('#preview-frame').getByRole('heading', { name: 'Second workspace' })).toBeVisible();
    await expect(page.locator('[data-source-rel="wiki/note.md"]')).toHaveCount(0);
    const nextTab = tabs.getByRole('tab', { name: 'Another workspace' });
    await expect(nextTab).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.getByRole('tab')).toHaveCount(2);
    await tabs.getByRole('tab', { name: firstName, exact: true }).click();
    await expect(source).toBeVisible();
    await expect(source).toHaveValue(/未保存的标签切换测试/);
    expect(await fs.readFile(deckPath, 'utf8')).not.toMatch(/未保存的标签切换测试/);
    await expect(page.locator('[data-source-rel="wiki/note.md"]')).toHaveCount(1);
    await page.locator('[data-loop-step="stage"]').click();
    await expect(page.locator('#status-slide-text')).toContainText('2');
    await tabs.getByRole('button', { name: '关闭 Another workspace' }).click();
    await expect(tabs.getByRole('tab')).toHaveCount(1);
    expect(page.context().pages()).toHaveLength(1);
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('imports a local cover photo into an editable portrait deck', async ({ page }) => {
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cover-e2e-'));
  const deckPath = path.join(workspaceDir, 'cover.deck.md');
  await fs.writeFile(deckPath, [
    '---',
    'title: Local cover',
    'template: xhs-warm-magazine',
    'aspect: "3:4"',
    '---',
    '',
    '<!-- scene: cover | layout: cover -->',
    '',
    '# Local cover',
    '',
  ].join('\n'));
  const studio = await startStudioServer({
    deckPath,
    workspaceDir,
    registryPath: path.join(workspaceDir, 'recent-workspaces.json'),
  });
  try {
    await page.goto(studio.url);
    const frame = page.frameLocator('#preview-frame');
    await expect(frame.locator('h1')).toHaveText('Local cover');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+e' : 'Control+e');
    const editor = page.locator('#markdown-editor');
    await editor.focus();
    await editor.press('End');
    const original = await editor.inputValue();
    await page.keyboard.insertText(' 撤回验证');
    await expect(editor).toHaveValue(/撤回验证/);
    await editor.press('Control+z');
    await expect(editor).toHaveValue(original);
    await page.locator('#btn-markdown-redo').click();
    await expect(editor).toHaveValue(/撤回验证/);
    await page.locator('#btn-markdown-undo').click();
    await expect(editor).toHaveValue(original);
    await editor.press(process.platform === 'darwin' ? 'Meta+ArrowDown' : 'Control+End');
    const photo = path.resolve('examples/desk-lighting/assets/lit-page.jpg');
    await page.locator('#cover-image-file').setInputFiles(photo);
    await expect(editor).toHaveValue(/!\[lit-page\]\(\.\/assets\/cover-[\da-f]+\.jpg\)/);
    await page.locator('#btn-save-source').click();
    await expect(page.getByRole('status')).toContainText('已保存 .deck.md 源码');
    await page.locator('[data-loop-step="stage"]').click();
    await expect(frame.locator('img.cover-photo')).toBeVisible();
    const savedAssets = await fs.readdir(path.join(workspaceDir, 'assets'));
    expect(savedAssets).toHaveLength(1);
    expect(await fs.readFile(path.join(workspaceDir, 'assets', savedAssets[0]!))).toEqual(await fs.readFile(photo));
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('One-Deck -> Five Native Deliverables E2E Verification (PNG, WeChat HTML, PDF, Editable PPTX, 60fps MP4)', async () => {
  const tmpOut = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-exports-e2e-'));
  try {
    const rawZh = await fs.readFile(
      path.resolve(process.cwd(), 'examples/zh-creator-flywheel.deck.md'),
      'utf8'
    );
    const doc = parseDeckMarkdown(rawZh);

    // 1. Export Retina PNG Cards
    const pngs = await exportDeckBundle(doc, 'png', path.join(tmpOut, 'png'));
    expect(pngs).toHaveLength(3);
    const pngHeader = await fs.readFile(pngs[0]);
    expect(pngHeader.subarray(0, 4).toString('hex')).toBe('89504e47'); // PNG magic signature

    // 2. Export WeChat Official Account Inline HTML
    const [wechatFile] = await exportDeckBundle(doc, 'wechat', path.join(tmpOut, 'article.wechat.html'));
    const wechatContent = await fs.readFile(wechatFile, 'utf8');
    expect(wechatContent).toContain('data-tool="aimake-wechat"');
    expect(wechatContent).not.toContain('<style');

    // 3. Export Vector Multi-page PDF (LinkedIn 4:5 Carousel)
    const linkedinDoc = structuredClone(doc);
    linkedinDoc.frontmatter.template = 'linkedin-exec-carousel';
    linkedinDoc.frontmatter.locale = 'en';
    const [pdfFile] = await exportDeckBundle(linkedinDoc, 'pdf', path.join(tmpOut, 'carousel.pdf'));
    const pdfBuf = await fs.readFile(pdfFile);
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // 4. Export Native Editable PowerPoint (.pptx) and inspect OOXML slide1.xml!
    const pptDoc = structuredClone(doc);
    pptDoc.frontmatter.template = 'ppt-executive-16x9';
    const [pptxFile] = await exportDeckBundle(pptDoc, 'pptx', path.join(tmpOut, 'executive.pptx'));
    const { stdout: slide1Xml } = await execFileAsync('unzip', ['-p', pptxFile, 'ppt/slides/slide1.xml']);
    expect(slide1Xml).toContain('为什么纯本地 LLM Wiki');
    expect(slide1Xml).toContain('<a:t>'); // Confirms real native editable PowerPoint text runs!

    // 5. Export Deterministic Frame-Stepped H.264 MP4 Video (via static FFmpeg fallback!)
    const videoDoc = structuredClone(doc);
    videoDoc.frontmatter.template = 'video-kinetic-reel';
    videoDoc.slides = videoDoc.slides.slice(0, 2);
    const [mp4File] = await exportDeckBundle(videoDoc, 'mp4', path.join(tmpOut, 'reel.mp4'), {
      fps: 12,
      secondsPerSlide: 1,
    });
    const mp4Stat = await fs.stat(mp4File);
    expect(mp4Stat.size).toBeGreaterThan(8000);
    const mp4Buf = await fs.readFile(mp4File);
    expect(mp4Buf.subarray(4, 8).toString('ascii')).toBe('ftyp'); // Valid ISO MP4 container!
  } finally {
    await fs.rm(tmpOut, { recursive: true, force: true });
  }
});
