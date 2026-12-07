import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { exportDeckBundle } from '../src/renderer/exporter-media.js';
import { portableManuscript } from '../src/renderer/portable-manuscript.js';
import { describe, expect, it } from 'vitest';
import { readCoverImage } from '../src/renderer/cover-image.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';

const sample = path.resolve('examples/open-bench/open-bench.deck.md');

describe('Bento photo cover', () => {
  it('embeds the example photo in offline HTML', async () => {
    const deck = parseDeckMarkdown(await fs.readFile(sample, 'utf8'), sample);
    const { html } = await compileDeckToHtml(deck);

    expect(html).toContain('"coverImages":{"0":"data:image/jpeg;base64,');
    expect(html).toContain('className = \'cover-photo\'');
  });

  it('embeds local and portable WebP images, and identifies a missing photo before overwriting an export', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-webp-reader-'));
    try {
      const photo = await fs.readFile(path.resolve('assets/brand/showcase/cygnus-xl.webp'));
      await fs.writeFile(path.join(tmp, '封面.webp'), photo);
      const source = ['---', 'title: 两份素材', 'template: apple-bento-launch', '---',
        '# 封面', '![夜空](./封面.webp)', '---', '# 对照', '![原照](封面.webp)'].join('\n');
      const deck = parseDeckMarkdown(source, path.join(tmp, '两图.deck.md'));
      const out = path.join(tmp, '读者版.html');
      await exportDeckBundle(deck, 'html', out);
      const html = await fs.readFile(out, 'utf8');
      const data = 'data:image/webp;base64,' + photo.toString('base64');
      expect(html).toContain('"coverImages":{"0":"' + data + '"}');
      expect(html).toContain('"figureImages":{"1":"' + data + '"}');

      const portable = parseDeckMarkdown(await portableManuscript(deck, source));
      expect((await compileDeckToHtml(portable)).html).toContain('"figureImages":{"1":"' + data + '"}');
      deck.slides[1]!.imageUrl = './缺少原照.webp';
      await expect(exportDeckBundle(deck, 'html', out)).rejects.toThrow(/第 2 页.*缺少原照.webp/);
      expect(await fs.readFile(out, 'utf8')).toBe(html);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('uses the standard layout when a cover photo is unavailable', async () => {
    const deck = parseDeckMarkdown(await fs.readFile(sample, 'utf8'), sample);
    const slide = { ...deck.slides[0]!, imageUrl: './assets/missing.jpg' };

    expect(await readCoverImage(deck, slide)).toBeUndefined();
  });
});
