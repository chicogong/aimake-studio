import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';

test('Aimake Web Playground: Single-Row Header, Clean Metric Rendering & Pagination', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.setViewportSize({ width: 1280, height: 800 });
  const playgroundFile = path.resolve(process.cwd(), 'dist-site/playground/index.html');
  try {
    await fs.access(playgroundFile);
  } catch {
    const { execSync } = await import('node:child_process');
    execSync('pnpm site:build', { stdio: 'inherit' });
  }
  await page.goto(`file://${playgroundFile}?sample=agent`);

  // 1. Verify Topbar buttons never wrap into two lines (single-row height check)
  await expect(page.locator('.pg-brand strong')).toContainText('Aimake 爱创工坊');
  for (const btnId of [
    '#step-stage',
    '#step-author',
    '#btn-open-templates',
    '#aspect-select',
    '#btn-local-ai',
    '#btn-open-export',
  ]) {
    const box = await page.locator(btnId).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThanOrEqual(40);
  }
  await expect(page.locator('#shell-body')).toHaveAttribute('data-pane', 'preview');

  // 2. Verify inside iframe that metric block renders WITHOUT duplicating metric lines in bullets
  const frame = page.frameLocator('#preview-frame');
  await expect(frame.locator('.aimake-metrics-grid').first()).toBeVisible();
  const bulletCount = await frame.locator('#slide-0 .aimake-bullets li').count();
  expect(bulletCount).toBe(0);

  // Verify 16:9 slide is wider than tall (aspect fix)
  const slideBox = await frame.locator('#slide-0').boundingBox();
  expect(slideBox).not.toBeNull();
  expect(slideBox!.width).toBeGreaterThan(slideBox!.height);

  // 3. Verify Pagination Dock & Inline Canvas Double-Click Editing
  await expect(page.locator('#pg-slide-indicator')).toContainText('01 / 03');
  const firstTitle = frame.locator('#slide-0 .slide-title');
  await firstTitle.dblclick();
  await firstTitle.evaluate((el) => {
    el.textContent = '画布双击直改标题';
    el.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
  });
  await expect(frame.locator('#slide-0 .slide-title')).toContainText('画布双击直改标题');

  await page.locator('#pg-next-slide').click();
  await expect(page.locator('#pg-slide-indicator')).toContainText('02 / 03');

  // 3.5 Open Edit Mode & Verify Dual-Mode Card Editor syncs bidirectionally with stage & Markdown
  await page.locator('#step-author').click();
  await page.locator('#tab-mode-card').click();
  await expect(page.locator('#card-editor-pane')).toBeVisible();
  await page.locator('#card-title').fill('卡片直编无代码标题');
  await expect(frame.locator('#slide-1 .aimake-title')).toContainText('卡片直编无代码标题');
  await page.locator('#tab-mode-source').click();
  expect(await page.locator('#md-input').inputValue()).toContain('# 卡片直编无代码标题');

  // 4. Test Snippet Inserters (+mermaid & +metric), Humanizer, Template Switch, and WeChat Copy (via Export drawer)
  const textarea = page.locator('#md-input');
  await page.locator('[data-insert="mermaid"]').click();
  expect(await textarea.inputValue()).toContain('```mermaid');
  await expect(frame.locator('#slide-1 svg.aimake-mermaid-svg')).toBeVisible();

  await page.locator('[data-insert="metric"]').click();
  expect(await textarea.inputValue()).toContain('```metric');

  await textarea.fill('---\ntitle: 测试\n---\n\n# 毫无疑问这是颠覆性创新的底层逻辑\n');
  await page.locator('#btn-humanize').click();
  const humanizedVal = await textarea.inputValue();
  expect(humanizedVal).not.toContain('毫无疑问');
  expect(humanizedVal).toContain('关键突破');

  await page.locator('#template-select').selectOption('xhs-bold-headline');
  expect(await textarea.inputValue()).toContain('xhs-bold-headline');

  await page.locator('#btn-open-export').click();
  await page.locator('#btn-drawer-copy-wechat').click();
  await expect(page.locator('#toast')).toContainText('已复制微信公众号');
});
