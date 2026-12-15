import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/workspace-manager.js';

test('switches distinct same-name folders, retains drafts, and manages tabs on a narrow screen', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'aimake-workspace-nav-'));
  const registryPath = path.join(root, 'recent.json');
  const first = path.join(root, 'a', 'story');
  const second = path.join(root, 'b', 'story');
  const third = path.join(root, 'new');
  const workspace = await initWorkspace(first, { name: '轨道研究', registryPath });
  await initWorkspace(second, { name: '轨道研究', registryPath });
  const deckPath = workspace.decks[0]!.absolutePath;
  const studio = await startStudioServer({ workspaceDir: first, deckPath, registryPath });
  const trigger = page.getByRole('button', { name: '打开更多工作区' });
  const menu = page.getByRole('dialog', { name: '切换工作区' });
  const filter = menu.getByRole('searchbox');
  const tabList = page.getByRole('tablist', { name: '已打开的工作区' });
  try {
    await page.setViewportSize({ width: 1024, height: 740 });
    await page.goto(studio.url);
    await expect(tabList.getByRole('tab')).toHaveText('轨道研究');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+e' : 'Control+e');
    const editor = page.getByRole('textbox', { name: 'Markdown 源码' });
    const original = await fs.readFile(deckPath, 'utf8');
    await editor.fill(original + '\n只属于 A 的草稿');
    await trigger.focus();
    await trigger.press('Enter');
    await expect(filter).toBeFocused();
    await expect(menu.locator('#opened-workspace-list [data-switch-workspace]')).toHaveCount(1);
    await expect(menu.locator('#recent-workspace-list [data-switch-workspace]')).toHaveCount(1);
    await filter.fill('b/story');
    await filter.press('ArrowDown');
    await expect(menu.getByRole('button', { name: /b\/story/ })).toBeFocused();
    // Navigation is already available while the second workspace's sidebar loads.
    let releaseSidebar!: () => void;
    const sidebarResponse = new Promise<void>((resolve) => { releaseSidebar = resolve; });
    await page.route('**/api/workspace', async route => {
      await sidebarResponse;
      await route.continue();
    }, { times: 1 });
    await page.keyboard.press('Enter');
    const secondTab = tabList.getByRole('tab', { name: '轨道研究 · b/story', exact: true });
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await secondTab.press('Home');
    releaseSidebar();
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(/只属于 A 的草稿/);
    expect(await fs.readFile(deckPath, 'utf8')).toBe(original);
    await trigger.click();
    await expect(menu.locator('#recent-workspace-group')).toBeHidden();
    await filter.fill('无匹配');
    await expect(menu.getByText('没有匹配的工作区')).toBeVisible();
    await filter.press('Escape');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await menu.getByRole('button', { name: '打开文件夹…' }).click();
    const dir = page.locator('#open-ws-dir');
    await expect(dir).toBeFocused();
    await expect(dir).toHaveValue('');
    await expect(page.locator('#btn-pick-open-ws-dir')).toBeHidden();
    await dir.fill(third);
    await dir.press('Enter');
    await expect(page.locator('#toast')).toContainText('找不到这个文件夹');
    await expect(fs.stat(third)).rejects.toThrow();
    await page.locator('#modal-open-workspace').getByRole('button', { name: '取消' }).click();

    await trigger.click();
    await menu.getByRole('button', { name: '新建工作区' }).click();
    await page.locator('#new-ws-name').fill('观察日志');
    await page.locator('#new-ws-dir').fill(first);
    await page.locator('#new-ws-dir').press('Enter');
    await expect(page.locator('#toast')).toContainText('此目录已有工作区');
    await page.locator('#new-ws-dir').fill(third);
    await page.locator('#new-ws-dir').press('Enter');
    await expect(tabList.getByRole('tab', { name: '观察日志' })).toHaveAttribute('aria-selected', 'true');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(tabList.getByRole('tab')).toHaveCount(1);
    await trigger.click();
    await expect(menu.locator('#opened-workspace-list [data-switch-workspace]')).toHaveCount(3);
    await menu.getByRole('button', { name: '关闭 轨道研究 · b/story' }).click();
    await expect(menu.locator('#recent-workspace-list [data-switch-workspace]')).toContainText('轨道研究');
    await menu.getByRole('button', { name: '打开文件夹…' }).click();
    await dir.fill(second);
    await dir.press('Enter');
    await expect(tabList.getByRole('tab')).toHaveText('轨道研究 · b/story');
    expect(page.context().pages()).toHaveLength(1);
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('fits the NASA portrait and photograph inside the dark stage across desktop and mobile widths', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-stage-fit-'));
  await fs.cp(path.resolve('examples/news-cygnus-xl'), root, { recursive: true });
  const studio = await startStudioServer({
    workspaceDir: root,
    deckPath: path.join(root, 'xiaohongshu.deck.md'),
    registryPath: path.join(root, 'recent.json'),
  });
  const frame = page.frameLocator('#preview-frame');
  const active = frame.locator('.aimake-active-focus');
  try {
    await page.addInitScript(() => localStorage.setItem('aimake-theme', 'dark'));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(studio.url);
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await expect(active.locator('img').first()).toBeVisible();
      await expect.poll(() => active.evaluate((slide) => {
        const box = slide.getBoundingClientRect();
        const frame = slide.ownerDocument.defaultView!;
        const photo = slide.querySelector('img')!.getBoundingClientRect();
        return Math.abs(box.width / box.height - 0.75) < 0.002 &&
          Math.abs(photo.width - box.width) < 1 && Math.abs(photo.height - box.height) < 1 &&
          box.x >= 0 && box.y >= 0 && box.right <= frame.innerWidth && box.bottom <= frame.innerHeight;
      })).toBe(true);
    }
    expect(await page.locator('#preview-frame').evaluate((el) => {
      const child = (el as HTMLIFrameElement).contentDocument!;
      return getComputedStyle(el).colorScheme === child.defaultView!.getComputedStyle(child.documentElement).colorScheme;
    })).toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#btn-dock-zoom').click();
    await expect.poll(() => active.evaluate(slide => Math.round(slide.getBoundingClientRect().height))).toBe(1440);
    await page.locator('#btn-dock-zoom').click();
    await expect.poll(() => active.evaluate(slide => slide.getBoundingClientRect().height)).toBeLessThan(900);
    await page.locator('#btn-next-slide').click();
    await expect.poll(() => active.evaluate(slide => {
      const b = slide.getBoundingClientRect();
      return b.width / b.height;
    })).toBeCloseTo(0.75, 2);
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
