import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CURATED_TECH_SAMPLES, recentNews } from '../src/samples/catalog.js';
import { buildStaticSite } from '../src/site/site-builder.js';
import {
  loadSampleFixtures,
  resolveE2eAsOf,
  resolveE2eSamples,
  selectPlaygroundFixtures,
} from './e2e/playground-fixtures.js';

describe('playground E2E dynamic fixture derivation', () => {
  it('resolves active news, hero, citations, and media samples for current catalog', async () => {
    const asOf = resolveE2eAsOf(CURATED_TECH_SAMPLES, '');
    const loaded = await loadSampleFixtures(CURATED_TECH_SAMPLES);
    const selected = selectPlaygroundFixtures(loaded, asOf);

    expect(selected.activeNews.length).toBe(recentNews(CURATED_TECH_SAMPLES, asOf).length);
    expect(selected.activeNews.length).toBeGreaterThan(0);
    expect(selected.hero).toBeDefined();
    expect(selected.radar).toBeDefined();
    expect(selected.cited.noteRefs.length).toBeGreaterThanOrEqual(2);
    expect(selected.photoEssay.slides.filter(s => Boolean(s.imageUrl)).length).toBeGreaterThanOrEqual(2);
    expect(selected.multiPhoto.photoFiles.length).toBeGreaterThanOrEqual(2);
    expect(selected.coverPhoto.slides.length).toBeGreaterThanOrEqual(3);
  });

  it('remains resilient under partial expiry and full far-future expiry dates', async () => {
    const loaded = await loadSampleFixtures(CURATED_TECH_SAMPLES);

    // Partial expiry: older Dec-01 / Nov-29 items expired while mid-Dec items remain active.
    const partialFuture = resolveE2eAsOf(CURATED_TECH_SAMPLES, '2027-01-05T12:00:00Z');
    const partialSelected = selectPlaygroundFixtures(loaded, partialFuture);
    expect(partialSelected.activeNews.length).toBeGreaterThan(0);
    expect(partialSelected.activeNews.length).toBeLessThan(recentNews(CURATED_TECH_SAMPLES, resolveE2eAsOf(CURATED_TECH_SAMPLES, '')).length);
    expect(partialSelected.hero).toBeDefined();
    expect(partialSelected.radar).toBeDefined();
    expect(partialSelected.cited.noteRefs.length).toBeGreaterThanOrEqual(2);

    // Full expiry: all 2026 news items expired in mid-2027.
    const farFuture = resolveE2eAsOf(CURATED_TECH_SAMPLES, '2027-06-01T12:00:00Z');
    const farSelected = selectPlaygroundFixtures(loaded, farFuture);
    expect(farSelected.activeNews).toHaveLength(0);
    expect(farSelected.latestNews).toBeDefined();
    expect(farSelected.hero).toBeDefined();
    expect(farSelected.cited.noteRefs.length).toBeGreaterThanOrEqual(2);
  });

  it('works cleanly when CURATED_TECH_SAMPLES is completely replaced with renamed keys and future dates', async () => {
    const rotated = resolveE2eSamples(CURATED_TECH_SAMPLES, 'synthetic-rotated');
    expect(rotated.some(item => item.key === 'pantone_2027_aqua' || item.key === 'titlis_tower_2026')).toBe(false);

    const asOf = resolveE2eAsOf(rotated, '');
    expect(asOf.getUTCFullYear()).toBeGreaterThanOrEqual(2027);

    const loaded = await loadSampleFixtures(rotated);
    const selected = selectPlaygroundFixtures(loaded, asOf);
    expect(selected.hero?.key).toMatch(/^rotated_sample_/);
    expect(selected.radar?.key).toMatch(/^rotated_sample_/);
    expect(selected.cited.key).toMatch(/^rotated_sample_/);
    expect(selected.cited.noteRefs.length).toBeGreaterThanOrEqual(2);

    const tmpOut = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-rotated-site-'));
    try {
      await buildStaticSite(tmpOut, { asOf, samples: rotated });
      const indexHtml = await fs.readFile(path.join(tmpOut, 'index.html'), 'utf8');
      expect(indexHtml).toContain(`data-sample-key="${selected.hero!.key}"`);
      expect(indexHtml).not.toContain('pantone_2027_aqua');
      expect(indexHtml).not.toContain('titlis_tower_2026');
    } finally {
      await fs.rm(tmpOut, { recursive: true, force: true });
    }
  });
});
