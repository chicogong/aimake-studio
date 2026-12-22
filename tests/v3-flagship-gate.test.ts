import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml, loadTemplateBundle } from '../src/renderer/html-compiler.js';
import {
  buildV3PublishBundle,
  generateBrandedDeckFromPrompt,
  generateMultiPlatformCopies,
  planFromPrompt,
} from '../src/studio/v3-conversational.js';
import {
  buildBrandInjectionCss,
  V3_BASE_TYPOGRAPHY_CSS,
  V3_FLAGSHIP_TEMPLATES,
} from '../src/studio/v3-flagship.js';
import { buildDefaultProductBrand, computeV3Analytics, loadV3Assets, loadV3Brands, recordV3Receipt } from '../src/studio/v3-media-hub.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

// Branded campaigns need explicit fixture products; clean workspaces have none.
async function campaignBrands(workspace: string) {
  const store = await loadV3Brands(workspace);
  return {
    ...store,
    products: [
      { ...buildDefaultProductBrand('workdeck'), name: 'WorkDeck' },
      buildDefaultProductBrand('aimake-studio'),
      { ...buildDefaultProductBrand('personal-intro'), name: 'Personal IP' },
    ],
  };
}

const tmpDirs: string[] = [];

async function makeTmpDir() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-v3-m3-'));
  tmpDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tmpDirs.splice(0).map((d) => fs.rm(d, { recursive: true, force: true })));
});

describe('Aimake v3.0 M3 — 8 Flagship Templates, Conversational Creation & Brand Injection Gate', () => {
  it('verifies all 8 flagship templates load and compile cleanly with brand CSS + base typography', async () => {
    expect(V3_FLAGSHIP_TEMPLATES.length).toBe(8);
    const workspace = await makeTmpDir();
    const brands = await campaignBrands(workspace);
    const brand = brands.products.find((p) => p.id === 'workdeck') || brands.products[0];
    const brandCss = buildBrandInjectionCss(brand, brands.creator);

    for (const tpl of V3_FLAGSHIP_TEMPLATES) {
      const bundle = await loadTemplateBundle(tpl.id);
      expect(bundle.manifest.id).toBe(tpl.id);
      expect(bundle.htmlSource).toContain('renderDeck');

      const sampleMd = [
        '---',
        `title: "${brand.name} · ${tpl.nameZh} 验收测试"`,
        `template: ${tpl.id}`,
        `aspect: ${tpl.defaultAspect}`,
        'locale: zh-CN',
        `accentColor: "${brand.tokens.accent}"`,
        '---',
        '',
        '# 一句话讲清多 Agent 研发中枢如何把工程资产沉淀下来',
        '',
        '> 四个核心指标同时展示时，自动 2×2 网格排版且数值与增幅分层不碰撞。',
        '',
        '- metric: 57 | 成品宣传视频 | +100% 自动纳管',
        '- metric: 36 | 旁白配音资产 | 零拷贝挂载',
        '- metric: 8 | 旗舰编辑模板 | 全自动视觉门禁',
        '- metric: 4 | 多端宣发渠道 | 一键同步文案',
        '',
        '---',
        '',
        '## 核心架构与品牌色注入验证',
        '',
        '- **双层品牌体系**：个人 Creator Profile 与 N 个产品 Brand Kit 自动叠加。',
        '- **零学习成本**：对话即创建，确认后直接进入制作台实时切换模板与画幅。',
        '- **四端文案联动**：X / 小红书 / 公众号 / YouTube 一键生成与复制。',
      ].join('\n');

      const doc = parseDeckMarkdown(sampleMd, `${tpl.id}.deck.md`);
      const compiled = await compileDeckToHtml(doc, { brandCss });

      expect(compiled.html).toContain('aimake-locale-typography');
      expect(compiled.html).toContain('line-break: strict');
      expect(compiled.html).toContain('--brand-accent:');
      expect(compiled.html).toContain(brand.tokens.accent);
      expect(compiled.html).toContain('data-brand-injected');
      expect(compiled.html).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    }

    expect(V3_BASE_TYPOGRAPHY_CSS).toContain('tabular-nums');
  });

  it('infers product, template, aspect, locale, and pageCount accurately via planFromPrompt', async () => {
    const workspace = await makeTmpDir();
    const brands = await campaignBrands(workspace);

    const p1 = planFromPrompt('给 WorkDeck 画一张 16:9 系统架构白板图 5 页', brands);
    expect(p1.productId).toBe('workdeck');
    expect(p1.templateId).toBe('ppt-tech-architecture');
    expect(p1.aspectRatio).toBe('16:9');
    expect(p1.pageCount).toBe(5);
    expect(p1.locale).toBe('zh-CN');

    const p2 = planFromPrompt('Create an English LinkedIn carousel for Aimake Studio', brands);
    expect(p2.productId).toBe('aimake-studio');
    expect(p2.templateId).toBe('linkedin-exec-carousel');
    expect(p2.locale).toBe('en');

    const p3 = planFromPrompt('给 Personal IP 做一个 9:16 竖屏视频封面', brands);
    expect(p3.productId).toBe('personal-intro');
    expect(p3.templateId).toBe('video-brand-cover');
    expect(p3.aspectRatio).toBe('9:16');
    expect(p3.pageCount).toBe(1);
  });

  it('creates a real branded .deck.md, registers it in v3-assets.json, and generates 4-channel copy', async () => {
    const workspace = await makeTmpDir();
    const brands = await campaignBrands(workspace);
    const plan = planFromPrompt('给 WorkDeck 做一套 4 页小红书杂志卡', brands);
    const created = await generateBrandedDeckFromPrompt(workspace, plan, brands);

    expect(created.kind).toBe('deck');
    expect(created.productId).toBe('workdeck');
    expect(created.aspectRatio).toBe('3:4');
    expect(created.publishCopies?.x?.body).toContain('WorkDeck');
    expect(created.publishCopies?.xhs?.body).toContain('WorkDeck');
    expect(created.publishCopies?.wechat?.body).toContain('WorkDeck');
    expect(created.publishCopies?.youtube?.body).toContain('WorkDeck');

    const md = await fs.readFile(created.filePath, 'utf8');
    const doc = parseDeckMarkdown(md, created.filePath);
    expect(doc.frontmatter.template).toBe('xhs-swiss-grid');
    expect(doc.slides.length).toBeGreaterThanOrEqual(3);

    const stored = await loadV3Assets(workspace);
    expect(stored.assets.some((a) => a.id === created.id)).toBe(true);

    const brand = brands.products.find((p) => p.id === 'workdeck')!;
    const copies = generateMultiPlatformCopies(created, brand, brands.creator);
    expect(copies.x?.body.length).toBeGreaterThan(20);
    expect(copies.xhs?.body.length).toBeGreaterThan(40);
  });

  it('renders v3 Control Room HTML with M3 Smart Confirm, Deck Mode, and 4-channel copy controls', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('/api/v3/templates');
    expect(html).toContain('/api/v3/plan');
    expect(html).toContain('/api/v3/create');
    expect(html).toContain('/api/v3/decks/preview');
    expect(html).toContain('/api/v3/decks/update');
    expect(html).toContain('btn-create-deck');
    expect(html).toContain('sel-deck-template');
    expect(html).toContain('btn-gen-copy');
  });

  it('builds 4-channel publish bundle, records channel receipt, and computes portfolio analytics (M4)', async () => {
    const workspace = await makeTmpDir();
    const brands = await campaignBrands(workspace);
    const plan = planFromPrompt('给 WorkDeck 做一套 4 页小红书杂志卡', brands);
    const created = await generateBrandedDeckFromPrompt(workspace, plan, brands);

    const bundle = await buildV3PublishBundle(workspace, created, brands);
    expect(bundle.files.length).toBe(6);
    const readme = await fs.readFile(path.join(bundle.bundleDir, 'README.md'), 'utf8');
    expect(readme).toContain('WorkDeck');

    const receipted = await recordV3Receipt(workspace, created.id, {
      channel: 'xhs',
      status: 'published',
      url: 'xhs-note-demo-001',
    });
    expect(receipted?.status).toBe('published');
    expect(receipted?.receipts.length).toBe(1);

    const stored = await loadV3Assets(workspace);
    const analytics = computeV3Analytics(stored.assets);
    expect(analytics.totalAssets).toBe(1);
    expect(analytics.decks).toBe(1);
    expect(analytics.published).toBe(1);
    expect(analytics.copyReady).toBe(1);
  });
});
