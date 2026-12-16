import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { isSafeRelativeImagePath, readDeckSlideImages, readSlideImage } from '../src/renderer/cover-image.js';
import { renderWeChatInlineHtml } from '../src/renderer/wechat-inliner.js';
import { exportDeckBundle } from '../src/renderer/exporter-media.js';
import { adaptContentForPlatforms } from '../src/publisher/markdown-adapter.js';
import { publishContent } from '../src/publisher/publisher-engine.js';
import { remixDeckWithStyle } from '../src/marketplace/registry.js';

// Minimal valid 1x1 PNG bytes
const ONE_PX_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Wave 3A: relative images, WeChat images + speech, and XHS comparison copy', () => {
  it('accepts safe relative image paths with or without ./ and rejects unsafe paths', () => {
    expect(isSafeRelativeImagePath('sample-figure.png')).toBe(true);
    expect(isSafeRelativeImagePath('./sample-figure.png')).toBe(true);
    expect(isSafeRelativeImagePath('assets/diagram.jpg')).toBe(true);
    expect(isSafeRelativeImagePath('../secret.png')).toBe(false);
    expect(isSafeRelativeImagePath('/etc/passwd.png')).toBe(false);
    expect(isSafeRelativeImagePath('https://example.com/a.png')).toBe(false);
    expect(isSafeRelativeImagePath('data:image/png;base64,abc')).toBe(false);
  });

  it('reads bare relative slide images and warns when an image file is missing', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3-img-'));
    try {
      await fs.writeFile(path.join(tmpDir, 'sample-figure.png'), ONE_PX_PNG);
      const deckPath = path.join(tmpDir, 'demo.deck.md');
      const md = [
        '---',
        'title: Image Path Test',
        'template: xhs-warm-magazine',
        'aspect: 3:4',
        '---',
        '',
        '# Slide 1',
        '',
        '![选题笔记](sample-figure.png)',
        '',
        '---',
        '',
        '# Slide 2',
        '',
        '![缺失图](missing-figure.png)',
      ].join('\n');
      await fs.writeFile(deckPath, md, 'utf8');
      const deck = parseDeckMarkdown(md, deckPath);

      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const img1 = await readSlideImage(deck, deck.slides[0]);
        const img2 = await readSlideImage(deck, deck.slides[1]);
        expect(img1).toMatch(/^data:image\/png;base64,/);
        expect(img2).toBeUndefined();
        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('missing-figure.png'));
      } finally {
        warnSpy.mockRestore();
      }
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('embeds local relative images and renders ::: speech in WeChat HTML exports and publish kits', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3-wechat-'));
    try {
      await fs.writeFile(path.join(tmpDir, 'sample-figure.png'), ONE_PX_PNG);
      const deckPath = path.join(tmpDir, 'demo.deck.md');
      const md = [
        '---',
        'title: WeChat Fidelity Test',
        'template: xhs-warm-magazine',
        'aspect: 3:4',
        'watermark: false',
        '---',
        '',
        '# 封面页',
        '',
        '![选题笔记](sample-figure.png)',
        '',
        '---',
        '',
        '<!-- layout: comparison -->',
        '# 对比页',
        '',
        '```compare',
        '旧做法 :: 收藏吃灰 | 重复排版',
        '新做法 :: 卡片压缩 | 一稿多端',
        '```',
        '',
        '---',
        '',
        '<!-- layout: quote -->',
        '# 结尾页',
        '',
        '::: speech',
        '如果你也卡在素材太多却写不出来，今晚就从挑一篇旧笔记开始。',
        ':::',
      ].join('\n');
      await fs.writeFile(deckPath, md, 'utf8');
      const deck = parseDeckMarkdown(md, deckPath);

      // 1. Direct renderWeChatInlineHtml + readDeckSlideImages
      const images = await readDeckSlideImages(deck);
      const html = renderWeChatInlineHtml(deck, images);
      expect(html).toContain('<img src="data:image/png;base64,');
      expect(html).toContain('选题笔记');
      expect(html).toContain('如果你也卡在素材太多却写不出来，今晚就从挑一篇旧笔记开始。');

      // 2. exportDeckBundle('wechat') embeds local image and speech
      const wechatOut = path.join(tmpDir, 'exported.wechat.html');
      await exportDeckBundle(deck, 'wechat', wechatOut);
      const exportedHtml = await fs.readFile(wechatOut, 'utf8');
      expect(exportedHtml).toContain('<img src="data:image/png;base64,');
      expect(exportedHtml).toContain('如果你也卡在素材太多却写不出来');

      // 3. Xiaohongshu copy includes comparison items
      const adapted = adaptContentForPlatforms(md, deckPath, { targets: ['wechat', 'xiaohongshu'] }, deck, images);
      expect(adapted.xiaohongshu.content).toContain('旧做法：收藏吃灰；重复排版');
      expect(adapted.xiaohongshu.content).toContain('新做法：卡片压缩；一稿多端');

      // 4. publishContent snapshots bare relative image into source/ and embeds into wechat.html
      const pubDir = path.join(tmpDir, 'pub-out');
      await publishContent(deckPath, { targets: ['wechat'], outDir: pubDir, noJournal: true });
      const pubWechat = await fs.readFile(path.join(pubDir, 'wechat.html'), 'utf8');
      expect(pubWechat).toContain('<img src="data:image/png;base64,');
      expect(pubWechat).toContain('如果你也卡在素材太多却写不出来');
      const snapStat = await fs.stat(path.join(pubDir, 'source', 'sample-figure.png'));
      expect(snapStat.isFile()).toBe(true);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('inlines bare relative slide images when remixDeckWithStyle writes to another directory', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3-remix-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      const outDir = path.join(tmpDir, 'out');
      await fs.mkdir(srcDir, { recursive: true });
      await fs.writeFile(path.join(srcDir, 'sample-figure.png'), ONE_PX_PNG);
      const deckPath = path.join(srcDir, 'demo.deck.md');
      const md = [
        '---',
        'title: Remix Bare Image Test',
        'template: xhs-warm-magazine',
        'aspect: 3:4',
        '---',
        '',
        '# Slide 1',
        '',
        '![选题笔记](sample-figure.png)',
      ].join('\n');
      await fs.writeFile(deckPath, md, 'utf8');

      const outDeckPath = path.join(outDir, 'remixed.deck.md');
      const result = await remixDeckWithStyle({
        sourceTemplateId: 'xhs-swiss-grid',
        targetDeckPath: deckPath,
        outDeckPath,
      });

      expect(result.deck.slides[0]?.imageUrl).toMatch(/^data:image\/png;base64,/);
      const written = await fs.readFile(outDeckPath, 'utf8');
      expect(written).toContain('data:image/png;base64,');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
