import { describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseDeckMarkdown, serializeDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import { adaptContentForPlatforms, publishContent } from '../src/publisher/index.js';
import { getTemplateById } from '../src/templates/index.js';

describe('Wave 2: Template cleanliness & publish kit fixes', () => {
  it('xhs-warm-magazine gates top masthead bar behind watermark !== false', async () => {
    const html = await fs.readFile('templates/xhs-warm-magazine/template.html', 'utf8');
    expect(html).toContain('.aimake-slide[data-watermark="false"]::before');
    expect(html).toContain('el.dataset.watermark = showWatermark');
    const tpl = getTemplateById('xhs-warm-magazine');
    expect(tpl?.manifest.description.zh).toContain('watermark');
  });

  it('xhs-bold-headline removes hardcoded 2026 cliché badge and supports opt-in badge field', async () => {
    const html = await fs.readFile('templates/xhs-bold-headline/template.html', 'utf8');
    expect(html).not.toContain('⚡ 2026 必看干货');
    expect(html).toContain('.aimake-slide[data-badge]:not([data-badge=""])::after');
    expect(html).toContain('content: attr(data-badge);');
    expect(html).toContain('el.dataset.badge = badgeText;');

    const md = [
      '---',
      'title: Badge Test',
      'template: xhs-bold-headline',
      'badge: 实测干货',
      '---',
      '',
      '<!-- scene: s1 | layout: bullets | badge: 首屏专属 -->',
      '# 封面标题',
      '- 要点一',
    ].join('\n');
    const parsed = parseDeckMarkdown(md);
    expect(parsed.frontmatter.badge).toBe('实测干货');
    expect(parsed.slides[0].badge).toBe('首屏专属');
    const serialized = serializeDeckMarkdown(parsed);
    expect(serialized).toContain('badge: 实测干货');
    expect(serialized).toContain('badge: 首屏专属');
  });

  it('video-cinema-talk sample includes ::: speech on every slide and reads live FPS for HUD', async () => {
    const sample = await fs.readFile('templates/video-cinema-talk/sample.deck.md', 'utf8');
    const deck = parseDeckMarkdown(sample);
    expect(deck.slides.length).toBeGreaterThanOrEqual(3);
    for (const slide of deck.slides) {
      expect(slide.speech && slide.speech.trim().length > 0).toBe(true);
    }

    const html = await fs.readFile('templates/video-cinema-talk/template.html', 'utf8');
    expect(html).not.toContain("content: 'REC ●  24FPS · CINEMA STAGE';");
    expect(html).toContain('content: attr(data-cinema-hud);');
    expect(html).toContain("el.dataset.cinemaHud = 'REC ●  ' + effectiveFps + 'FPS · CINEMA STAGE';");

    const tpl = getTemplateById('video-cinema-talk');
    expect(tpl?.manifest.description.zh).toContain('::: speech');
  });

  it('aggregates all slides with titles, deduplicates repeated lines, and preserves ending in xiaohongshu.txt', () => {
    const multiSlideDeck = [
      '---',
      'title: 多页小红书完整聚合测试',
      'template: xhs-warm-magazine',
      'locale: zh-CN',
      'aspect: 3:4',
      'tags: [工作流, 效率]',
      '---',
      '',
      '# 多页小红书完整聚合测试',
      '## 封面副标题',
      '- 第一页要点 A',
      '',
      '---',
      '',
      '# 第二页核心拆解',
      '## 封面副标题',
      '- 第二页要点 B',
      '- 第二页要点 C',
      '',
      '---',
      '',
      '# 第三页避坑清单',
      '- 第三页要点 D',
      '- 第三页要点 E',
      '',
      '---',
      '',
      '# 第四页实测数据',
      '```metric',
      '- 耗时下降: 70%',
      '```',
      '',
      '---',
      '',
      '# 结尾总结与行动建议',
      '> 把重复劳动交给脚本，把判断力留给自己。 — 作者',
    ].join('\n');

    const adapted = adaptContentForPlatforms(multiSlideDeck, 'demo.deck.md');
    const xhs = adapted.xiaohongshu.content;

    expect(xhs).toContain('多页小红书完整聚合测试');
    expect(xhs).toContain('▸ 第二页核心拆解');
    expect(xhs).toContain('▸ 第三页避坑清单');
    expect(xhs).toContain('▸ 第四页实测数据');
    expect(xhs).toContain('▸ 结尾总结与行动建议');
    expect(xhs).toContain('把重复劳动交给脚本，把判断力留给自己。');
    expect(xhs).toContain('#工作流 #效率');
    // Repeated subtitle should only appear once
    expect(xhs.split('封面副标题').length - 1).toBe(1);
  });

  it('publishContent skips wiki/published.md when noJournal is true or --out is outside cwd', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-nojournal-root-'));
    const externalOut = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-nojournal-ext-'));
    const srcFile = path.join(rootDir, 'note.md');
    await fs.writeFile(srcFile, '# External Test\nBody line.', 'utf8');

    try {
      // Case 1: explicit workspaceDir + noJournal: true -> no wiki/published.md
      await publishContent(srcFile, {
        workspaceDir: rootDir,
        outDir: path.join(rootDir, 'out-1'),
        targets: ['xiaohongshu'],
        noJournal: true,
      });
      await expect(fs.access(path.join(rootDir, 'wiki', 'published.md'))).rejects.toThrow();

      // Case 2: no workspaceDir + external --out outside cwd -> no wiki/published.md in cwd
      const prevCwd = process.cwd();
      process.chdir(rootDir);
      try {
        await publishContent(srcFile, {
          outDir: path.join(externalOut, 'kit'),
          targets: ['xiaohongshu'],
        });
      } finally {
        process.chdir(prevCwd);
      }
      await expect(fs.access(path.join(rootDir, 'wiki', 'published.md'))).rejects.toThrow();
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
      await fs.rm(externalOut, { recursive: true, force: true });
    }
  });

  it('compileDeckToHtml overrides effective manifest.aspect so 16:9 decks with 3:4 templates do not trigger portrait speech captions', async () => {
    const md16x9 = [
      '---',
      'title: 16:9 横屏发布稿',
      'template: xhs-swiss-grid',
      'aspect: 16:9',
      '---',
      '',
      '<!-- scene: cover | layout: cover -->',
      '# 横屏封面不应该出现口播条',
      '',
      '::: speech',
      '这段口播只用于语音合成，不应出现在 16:9 封面上。',
      ':::',
    ].join('\n');

    const compiled16x9 = await compileDeckToHtml(parseDeckMarkdown(md16x9));
    expect(compiled16x9.manifest.aspect).toBe('16:9');
    expect(compiled16x9.manifest.width).toBe(1920);
    expect(compiled16x9.manifest.height).toBe(1080);
    expect(compiled16x9.html).toContain('"aspect":"16:9"');

    // Control: native 3:4 deck keeps manifest.aspect === '3:4'
    const compiled3x4 = await compileDeckToHtml(parseDeckMarkdown(md16x9.replace('aspect: 16:9', 'aspect: 3:4')));
    expect(compiled3x4.manifest.aspect).toBe('3:4');
    expect(compiled3x4.manifest.width).toBe(1080);
    expect(compiled3x4.manifest.height).toBe(1440);
  });
});
