import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { buildStaticSite } from '../../src/site/site-builder.js';

let outDir: string;
let baseUrl: string;
let server: ReturnType<typeof createServer>;

test.beforeAll(async () => {
  outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-live-demo-e2e-'));
  await buildStaticSite(outDir);
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
  };
  server = createServer(async (req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    const file = path.join(outDir, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    try {
      const content = await fs.readFile(file);
      res
        .writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
        .end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  baseUrl = 'http://127.0.0.1:' + address.port;
});

test.afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  if (outDir) await fs.rm(outDir, { recursive: true, force: true });
});

test('live demo strip switches 4 evergreen scenes, styles, aspects, loads skeleton, and exports PNG', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl + '/playground/');

  const demoBar = page.getByTestId('pg-live-demo-bar');
  await expect(demoBar).toBeVisible();

  const frame = page.frameLocator('#preview-frame');

  // Switch across all 4 evergreen scenarios
  const scenes: Array<{ id: string; titleMatch: RegExp; expectedAspect: string }> = [
    { id: 'demo_xhs_cafe', titleMatch: /白日烘焙所/, expectedAspect: '3:4' },
    { id: 'demo_ppt_review', titleMatch: /Q4 增长复盘/, expectedAspect: '16:9' },
    { id: 'demo_edu_notes', titleMatch: /卡片盒笔记法/, expectedAspect: '3:4' },
    { id: 'demo_tech_brief', titleMatch: /端侧视觉编译器/, expectedAspect: '3:4' },
  ];

  for (const scene of scenes) {
    const pill = page.getByTestId(`pg-demo-scene-${scene.id}`);
    await pill.click();
    await expect(pill).toHaveAttribute('aria-pressed', 'true');
    await expect(frame.locator('#slide-0 h1')).toContainText(scene.titleMatch);
    await expect(page.locator('#aspect-select')).toHaveValue(scene.expectedAspect);
  }

  // Switch style templates without losing content
  await page.getByTestId('pg-demo-style-xhs-neon-tech').click();
  await expect(page.locator('#template-select')).toHaveValue('xhs-neon-tech');
  await expect(frame.locator('#slide-0 h1')).toContainText(/端侧视觉编译器/);

  await page.getByTestId('pg-demo-style-xhs-warm-magazine').click();
  await expect(page.locator('#template-select')).toHaveValue('xhs-warm-magazine');
  await expect(frame.locator('#slide-0 h1')).toContainText(/端侧视觉编译器/);

  // Quick aspect toggle
  await page.getByTestId('pg-demo-aspect-16-9').click();
  await expect(page.locator('#aspect-select')).toHaveValue('16:9');
  await page.getByTestId('pg-demo-aspect-3-4').click();
  await expect(page.locator('#aspect-select')).toHaveValue('3:4');

  // Collapse and expand live demo strip
  const toggleBtn = page.getByTestId('pg-toggle-demo-bar');
  await toggleBtn.click();
  await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
  await expect(demoBar).toHaveClass(/collapsed/);
  await toggleBtn.click();
  await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
  await expect(demoBar).not.toHaveClass(/collapsed/);

  // Load matching fill-in-the-blank skeleton directly into Card Form editor
  await page.getByTestId('pg-demo-scene-demo_xhs_cafe').click();
  await page.getByTestId('pg-demo-skeleton').click();
  await expect(page.locator('#shell-body')).toHaveAttribute('data-pane', 'editor');
  await expect(page.locator('#card-editor-pane')).toBeVisible();
  await expect(page.locator('#card-title')).toHaveValue(/店名或新品名/);

  // Export PNG cleanly
  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('pg-export-png').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const pngBytes = await fs.readFile((await download.path())!);
  expect(pngBytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  await page.locator('#btn-close-export').click();
});

test('BYOA dialog builds live prompt recipe from one-sentence topic and copies it', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl + '/playground/');

  await page.getByTestId('pg-demo-scene-demo_ppt_review').click();
  await page.getByTestId('pg-demo-byoa').click();

  const dialog = page.locator('#local-ai-dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('pg-byoa-scene')).toHaveValue('demo_ppt_review');

  const topic = '2026 年独立开发者用本地工具链提升三倍内容产出的复盘报告';
  await page.getByTestId('pg-byoa-topic').fill(topic);

  const preview = page.getByTestId('pg-byoa-preview');
  await expect(preview).toHaveValue(new RegExp(topic));
  await expect(preview).toHaveValue(/ppt-executive-16x9/);
  await expect(preview).toHaveValue(/16:9/);

  await page.getByTestId('pg-copy-byoa-prompt').click();
  await expect(page.locator('#toast')).toContainText(/配方|复制/);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(topic);
  expect(copied).toContain('ppt-executive-16x9');
});

test('pasting unpaginated long text triggers split banner, creates multi-slide deck, and supports undo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl + '/playground/');

  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();

  const source = page.locator('#md-input');
  const banner = page.getByTestId('pg-split-banner');

  // Short text should NOT trigger split banner
  await source.fill('只有两句简短内容。\n不需要拆页。');
  await expect(banner).toBeHidden();

  // Long unpaginated plain text SHOULD trigger split banner
  const longText = [
    '周末五步整理数字知识库指南',
    '让散落的灵感变成可复用的个人卡片资产',
    '',
    '1. 先清空桌面与下载目录，把近两周收集的网页摘录统一归档到待整理目录。',
    '2. 每篇素材只提炼三个核心事实与一条个人判断，删掉冗余的原文复制。',
    '3. 按主题建立双向链接卡片，确保每张卡片都能被未来的写作选题直接调用。',
    '4. 用固定模板导出成高清图文或长文发布，把输入立刻转化为对外交付。',
    '5. 每周日晚花十分钟复盘阅读反馈，迭代下周的主题清单与表达方式。',
  ].join('\n');

  await source.fill(longText);
  await expect(banner).toBeVisible();
  await expect(page.getByTestId('pg-apply-split')).toBeVisible();

  await page.getByTestId('pg-apply-split').click();
  await expect(page.getByTestId('pg-undo-split')).toBeVisible();
  const splitValue = await source.inputValue();
  expect(splitValue).toContain('---');
  await expect(page.locator('#pg-slide-indicator')).toHaveText(/01 \/ 0[3-9]/);

  const frame = page.frameLocator('#preview-frame');
  await expect(frame.locator('#slide-0 h1')).toContainText('周末五步整理数字知识库指南');

  // Undo restores exact original text
  await page.getByTestId('pg-undo-split').click();
  await expect(source).toHaveValue(longText);
  await expect(page.getByTestId('pg-undo-split')).toBeHidden();
});

test('mobile 390x844 viewport renders live demo strip with zero horizontal overflow and evergreen fallback on future dates', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-06-01T12:00:00Z'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/playground/');

  await expect(page.getByTestId('pg-live-demo-bar')).toBeVisible();
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

  // Open mobile sidebar and verify evergreen works populate even when all 30-day news expired
  await page.locator('#btn-toggle-sidebar').click();
  await expect(page.locator('#pg-deck-list [data-sample-key="demo_xhs_cafe"]')).toBeVisible();
  await expect(page.locator('#pg-deck-list [data-sample-key="demo_ppt_review"]')).toBeVisible();
  await expect(page.locator('#pg-deck-list [data-sample-key="demo_edu_notes"]')).toBeVisible();
  await expect(page.locator('#pg-deck-list [data-sample-key="demo_tech_brief"]')).toBeVisible();
});
