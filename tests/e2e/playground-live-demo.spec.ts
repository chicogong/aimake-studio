import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { CURATED_TECH_SAMPLES, recentNews } from '../../src/samples/catalog.js';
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
    { id: 'demo_xhs_cafe', titleMatch: /咖啡角/, expectedAspect: '3:4' },
    { id: 'demo_ppt_review', titleMatch: /改版上线 14 天/, expectedAspect: '16:9' },
    { id: 'demo_edu_notes', titleMatch: /满书的荧光/, expectedAspect: '3:4' },
    { id: 'demo_tech_brief', titleMatch: /原稿留在磁盘/, expectedAspect: '3:4' },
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
  await expect(frame.locator('#slide-0 h1')).toContainText(/原稿留在磁盘/);

  await page.getByTestId('pg-demo-style-xhs-warm-magazine').click();
  await expect(page.locator('#template-select')).toHaveValue('xhs-warm-magazine');
  await expect(frame.locator('#slide-0 h1')).toContainText(/原稿留在磁盘/);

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

test('Playground renders chart/grid/timeline/steps without code-box fallback, auto-fits overflow, supports multi-template cover backdrops, and avoids toast footer overlap', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const frame = page.frameLocator('#preview-frame');

  // 1. craft_economy_2026: slide 2 has chart, slide 3 has grid -> zero .code-box fallback
  await page.goto(baseUrl + '/playground/?sample=craft_economy_2026');
  await page.locator('#pg-next-slide').click();
  await expect(frame.locator('#slide-1 .aimake-chart-svg')).toBeVisible();
  await expect(frame.locator('#slide-1 .code-box')).toHaveCount(0);
  await page.locator('#pg-next-slide').click();
  await expect(frame.locator('#slide-2 .aimake-grid-card')).toHaveCount(4);
  await expect(frame.locator('#slide-2 .code-box')).toHaveCount(0);

  // 2. virgil_turntable_2026: slide 2 has timeline -> zero .code-box fallback
  await page.goto(baseUrl + '/playground/?sample=virgil_turntable_2026');
  await page.locator('#pg-next-slide').click();
  await expect(frame.locator('#slide-1 .aimake-timeline-item')).toHaveCount(3);
  await expect(frame.locator('#slide-1 .code-box')).toHaveCount(0);

  // 3. glowing_robot_skin_2026: slide 2 has steps -> zero .code-box fallback
  await page.goto(baseUrl + '/playground/?sample=glowing_robot_skin_2026');
  await page.locator('#pg-next-slide').click();
  await expect(frame.locator('#slide-1 .aimake-step-item')).toHaveCount(3);
  await expect(frame.locator('#slide-1 .code-box')).toHaveCount(0);

  // 4. Multi-template photo-background + trailing paragraph order + quote author + autoFitPgSlides
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  const customDeck = [
    '---',
    'title: 渲染一致性测试',
    'template: xhs-paper-editorial',
    'aspect: 3:4',
    '---',
    '',
    '<!-- scene: cover | layout: cover | image-placement: background -->',
    '# 纸质模板也支持满铺封面',
    '![工作台](/samples/news-craft-economy-2026/craft-workshop.jpg)',
    '',
    '---',
    '',
    '# 表格后段落与引用作者顺序验证',
    '',
    '| 列一 | 列二 |',
    '| --- | --- |',
    '| 首项 | 内容 |',
    '',
    '这是写在表格之后的补充段落。',
    '',
    '> 保持组件顺序符合写作直觉。 — 测试作者',
    '',
    '---',
    '',
    '# 自动缩字防截断压力测试',
    ...Array.from({ length: 12 }, (_, i) => `- **第 ${i + 1} 条长要点**：用来验证超出单页高度时自动缩放而不静默裁断。`),
  ].join('\n');

  await page.locator('#md-input').fill(customDeck);
  await page.getByTestId('pg-mode-preview').click();
  // Wait for the debounced editor to replace the previous sample before navigating.
  await expect(frame.locator('#slide-0')).toContainText('纸质模板也支持满铺封面');
  const previous = page.locator('#pg-prev-slide');
  for (let i = 0; i < 2 && await previous.isEnabled(); i++) await previous.click();
  await expect(previous).toBeDisabled();

  // Multi-template photo-background works on xhs-paper-editorial
  await expect(frame.locator('#slide-0')).toHaveClass(/photo-background/);
  await expect(frame.locator('#slide-0 img.cover-backdrop')).toBeVisible();

  // Trailing paragraph appears AFTER table, and quote-author renders
  await page.locator('#pg-next-slide').click();
  await expect(frame.locator('#slide-1 .quote-author')).toContainText('测试作者');
  const orderOk = await frame.locator('#slide-1 .content-zone').evaluate((zone) => {
    const children = Array.from(zone.children);
    const tableIdx = children.findIndex((el) => el.classList.contains('pg-slide-table-wrap'));
    const trailingIdx = children.findIndex((el) => el.textContent?.includes('这是写在表格之后的补充段落'));
    return tableIdx >= 0 && trailingIdx > tableIdx;
  });
  expect(orderOk).toBe(true);

  // Overflowing slide shrinks --content-scale and stays unclipped
  await page.locator('#pg-next-slide').click();
  const fitState = await frame.locator('#slide-2').evaluate((slide) => {
    const scale = parseFloat(slide.style.getPropertyValue('--content-scale') || '1');
    const zone = slide.querySelector('.content-zone')!;
    return { scale, clipped: zone.scrollHeight > zone.clientHeight + 2 };
  });
  expect(fitState.scale).toBeLessThan(1);
  expect(fitState.clipped).toBe(false);

  // Toast stays near top-right and does not overlap the bottom half of the preview stage
  await page.getByTestId('pg-demo-scene-demo_xhs_cafe').click();
  const toastBox = await page.locator('#toast').boundingBox();
  expect(toastBox).not.toBeNull();
  expect(toastBox!.y).toBeLessThan(160);
});

test('all active homepage news works render in Playground with zero code-box fallback and zero overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const activeNews = recentNews(CURATED_TECH_SAMPLES);
  expect(activeNews.length).toBeGreaterThan(0);

  const frame = page.frameLocator('#preview-frame');
  for (const work of activeNews) {
    await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(work.key));
    await expect(frame.locator('#slide-0 h1')).toBeVisible();

    const slideCount = await frame.locator('.aimake-slide').count();
    expect(slideCount, `${work.key} slide count`).toBeGreaterThan(0);

    for (let idx = 0; idx < slideCount; idx++) {
      if (idx > 0) {
        await page.locator('#pg-next-slide').click();
      }
      const slide = frame.locator(`#slide-${idx}`);
      await expect(slide).toBeVisible();
      await expect(slide.locator('.code-box'), `${work.key}#slide-${idx} must have zero .code-box fallback`).toHaveCount(0);

      await expect
        .poll(
          () =>
            slide.evaluate((el) => {
              const zone = el.querySelector('.content-zone');
              return {
                hOverflow: el.scrollWidth > el.clientWidth + 2,
                vOverflow: zone ? zone.scrollHeight > zone.clientHeight + 2 : false,
              };
            }),
          { message: `${work.key}#slide-${idx} must have zero horizontal or vertical overflow`, timeout: 5000 }
        )
        .toEqual({ hOverflow: false, vOverflow: false });
    }
  }
});
