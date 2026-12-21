import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { readCoverImage, readDeckSlideImages, readSlideImage } from '../src/renderer/cover-image.js';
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

  it('uses the standard layout when a cover photo is unavailable', async () => {
    const deck = parseDeckMarkdown(await fs.readFile(sample, 'utf8'), sample);
    const slide = { ...deck.slides[0]!, imageUrl: './assets/missing.jpg' };

    expect(await readCoverImage(deck, slide)).toBeUndefined();
  });

  it('warns explicitly when rejecting parent-directory image paths (#150)', async () => {
    const deck = parseDeckMarkdown(await fs.readFile(sample, 'utf8'), sample);
    const slide = { ...deck.slides[0]!, imageUrl: '../assets/brand-art-2026/05-scifi-cover-super-individual-3x4.jpg' };
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(await readSlideImage(deck, slide)).toBeUndefined();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('rejected image path'));
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('accepts deprecated frontmatter ratio as aspect fallback and prefers aspect (#150)', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const legacyDeck = parseDeckMarkdown('---\ntitle: Legacy\nratio: 16:9\n---\n# Slide 1\n');
      expect(legacyDeck.frontmatter.aspect).toBe('16:9');
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('deprecated'));

      const modernDeck = parseDeckMarkdown('---\ntitle: Modern\naspect: 4:5\nratio: 16:9\n---\n# Slide 1\n');
      expect(modernDeck.frontmatter.aspect).toBe('4:5');
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('resolves all embedded images and declared aspect ratios across all 2026 example decks (#150)', async () => {
    const examplesDir = path.resolve('examples');
    const entries = (await fs.readdir(examplesDir))
      .filter((name) => name.startsWith('2026-') && name.endsWith('.deck.md'))
      .sort();

    expect(entries.length).toBeGreaterThanOrEqual(9);

    const expectedNonDefaultAspects: Record<string, string> = {
      '2026-12-starship-florida-and-lunar-nuclear.deck.md': '16:9',
      '2026-super-individual-manifesto.deck.md': '16:9',
      '2026-12-humanoid-safety-and-hardware.deck.md': '4:5',
      '2026-12-cave-wall-ancient-dna-museum.deck.md': '4:5',
    };

    let resolvedImageCount = 0;
    for (const file of entries) {
      const fullPath = path.join(examplesDir, file);
      const raw = await fs.readFile(fullPath, 'utf8');
      expect(raw).not.toContain('../assets/brand-art-2026/');
      expect(raw).not.toMatch(/^ratio:/m);

      const deck = parseDeckMarkdown(raw, fullPath);
      if (expectedNonDefaultAspects[file]) {
        expect(deck.frontmatter.aspect).toBe(expectedNonDefaultAspects[file]);
      }

      const images = await readDeckSlideImages(deck);
      const slidesWithImages = deck.slides.filter((s) => Boolean(s.imageUrl));
      for (const s of slidesWithImages) {
        expect(images[s.index]).toMatch(/^data:image\/(?:jpeg|png);base64,/);
        resolvedImageCount += 1;
      }
    }
    expect(resolvedImageCount).toBeGreaterThanOrEqual(12);
  });
});
