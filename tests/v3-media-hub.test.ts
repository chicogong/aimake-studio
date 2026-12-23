import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  getV3AssetById,
  importExternalAsset,
  loadV3Assets,
  loadV3Brands,
  normalizeProductId,
  patchV3Asset,
  scanAndMergePromoStudio,
  scanPromoStudio,
} from '../src/studio/v3-media-hub.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('v3-media-hub', () => {
  it('normalizes bilingual and explainer slugs into clean product IDs', () => {
    expect(normalizeProductId('workdeck-en')).toBe('workdeck');
    expect(normalizeProductId('aimake-studio-en')).toBe('aimake-studio');
    expect(normalizeProductId('explainer-prompt-cache-en')).toBe('explainer-series');
  });

  it('scans promo-studio registry & inbox-vo and merges without overwriting manual edits', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-v3-hub-'));
    const promoDir = path.join(tmpRoot, 'promo-studio');
    const wsDir = path.join(tmpRoot, 'ws');
    await fs.mkdir(path.join(promoDir, 'inbox-vo'), { recursive: true });
    await fs.mkdir(path.join(promoDir, 'products', 'workdeck', 'v4'), { recursive: true });
    await fs.writeFile(path.join(promoDir, 'inbox-vo', 'workdeck_promo_vo_v4.wav'), Buffer.from('RIFF'));
    await fs.writeFile(path.join(promoDir, 'inbox-vo', 'workdeck_v2_en_orus.wav'), Buffer.from('RIFF'));
    await fs.writeFile(path.join(promoDir, 'products', 'workdeck', 'v4', 'output.mp4'), Buffer.from('MP4'));
    await fs.writeFile(
      path.join(promoDir, 'promo.registry.tsv'),
      [
        '# comment',
        'workdeck|v4|*workdeck_promo_vo_v4.wav|18.0|WorkDeck V4 (16:9 40s 开源首发)',
        'workdeck-en|v2|*workdeck_v2_en_orus.wav|14.0|WorkDeck V2 EN (9:16 43.0s Vertical)',
      ].join('\n'),
      'utf-8'
    );

    const scanned = await scanPromoStudio(promoDir);
    expect(scanned.assets.filter((a) => a.kind === 'video')).toHaveLength(2);
    expect(scanned.assets.filter((a) => a.kind === 'voiceover')).toHaveLength(2);

    const v4 = scanned.assets.find((a) => a.id === 'promo:workdeck:v4');
    expect(v4?.productId).toBe('workdeck');
    expect(v4?.aspectRatio).toBe('16:9');
    expect(v4?.durationSec).toBe(40);
    expect(v4?.linkedVoiceoverId).toBe('vo:workdeck_promo_vo_v4');

    const v2En = scanned.assets.find((a) => a.id === 'promo:workdeck-en:v2');
    expect(v2En?.productId).toBe('workdeck');
    expect(v2En?.locale).toBe('en');
    expect(v2En?.aspectRatio).toBe('9:16');

    const merged = await scanAndMergePromoStudio(wsDir, promoDir);
    expect(merged.scannedCount).toBe(4);
    const patched = await patchV3Asset(wsDir, 'promo:workdeck:v4', { status: 'published' });
    expect(patched?.status).toBe('published');

    await scanAndMergePromoStudio(wsDir, promoDir);
    const reloaded = await loadV3Assets(wsDir);
    expect(reloaded.assets.find((a) => a.id === 'promo:workdeck:v4')?.status).toBe('published');

    const brands = await loadV3Brands(wsDir);
    expect(brands.products.some((p) => p.id === 'workdeck')).toBe(true);
  });

  it('imports external AI video/voiceover assets and retrieves them by ID', async () => {
    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-v3-import-'));
    const imported = await importExternalAsset(wsDir, {
      kind: 'video',
      title: 'Veo 3 Hero Teaser',
      productId: 'aimake-studio',
      projectId: 'v3-launch',
      sourcePlatform: 'veo',
      locale: 'en',
      aspectRatio: '16:9',
      filePath: path.join(wsDir, 'veo-teaser.mp4'),
    });
    expect(imported.id).toMatch(/^video:veo-3-hero-teaser:/);
    expect(imported.sourcePlatform).toBe('veo');

    const found = await getV3AssetById(wsDir, imported.id);
    expect(found?.title).toBe('Veo 3 Hero Teaser');
    expect(found?.productId).toBe('aimake-studio');
  });

  it('renders the v3.0 Control Room HTML shell with 3 primary views and media endpoints', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Aimake Studio');
    expect(html).toContain('/api/v3/media/stream');
    expect(html).toContain('/api/v3/assets/import');
    expect(html).toContain('/capture-cover');
  });

  it('expands ~/ paths in scanPromoStudio so portable v3-brands.json configs scan assets cleanly', async () => {
    const fakeHome = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-promo-home-'));
    const promoDir = path.join(fakeHome, 'promo-studio');
    const voDir = path.join(promoDir, 'inbox-vo');
    const spy = vi.spyOn(os, 'homedir').mockReturnValue(fakeHome);
    try {
      await fs.mkdir(voDir, { recursive: true });
      await fs.writeFile(path.join(voDir, 'demo_promo_vo_v1.wav'), 'RIFF', 'utf8');
      const res = await scanPromoStudio('~/promo-studio');
      expect(res.assets.length).toBe(1);
      expect(res.assets[0].filePath).toBe(path.join(voDir, 'demo_promo_vo_v1.wav'));
      expect(await scanPromoStudio('   ')).toEqual({ assets: [], discoveredProductIds: [] });
    } finally {
      spy.mockRestore();
      await fs.rm(fakeHome, { recursive: true, force: true });
    }
  });
});
