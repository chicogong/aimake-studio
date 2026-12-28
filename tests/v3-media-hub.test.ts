import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  getV3AssetById,
  importExternalAsset,
  loadV3Assets,
  saveV3Assets,
  loadV3Brands,
  normalizeProductId,
  patchV3Asset,
  resolvePlatformMediaRouting,
  saveV3Brands,
  scanAndMergePromoStudio,
  scanMediaManifest,
  scanPromoStudio,
  selectAssetVariantForPlatform,
} from '../src/studio/v3-media-hub.js';
import { buildV3PublishBundle } from '../src/studio/v3-conversational.js';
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

  it('mounts generic media-manifest.json with variants, auto-discovers from contentSources, and flags unconfigured cold-start', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-manifest-v1-'));
    const wsDir = path.join(tmpRoot, 'ws');
    const mediaDir = path.join(tmpRoot, 'media-hub');
    const renderDir = path.join(mediaDir, 'products', 'workdeck', 'renders', 'v6-v14-cv3');
    await fs.mkdir(renderDir, { recursive: true });
    await fs.writeFile(path.join(renderDir, 'promo-web.mp4'), Buffer.from('1080P'));
    await fs.writeFile(path.join(renderDir, 'promo-4k.mp4'), Buffer.from('4K'));
    await fs.writeFile(path.join(renderDir, 'poster.jpg'), Buffer.from('JPG'));
    await fs.writeFile(path.join(renderDir, 'workdeck-v6-v14-cv3.srt'), '1\n00:00:00,000 --> 00:00:02,000\nHello\n', 'utf8');

    const manifest = {
      schemaVersion: '1.0',
      source: 'promo-studio',
      generatedAt: '2026-12-24T07:35:00Z',
      items: [
        {
          id: 'promo:workdeck:v6-v14-cv3',
          kind: 'video',
          productId: 'workdeck',
          version: 'v6-v14-cv3',
          title: 'WorkDeck V6 暖白旗舰版 (16:9 64.0s)',
          locale: 'zh-CN',
          aspectRatio: '16:9',
          durationSec: 64.0,
          previewPath: 'products/workdeck/renders/v6-v14-cv3/promo-web.mp4',
          coverPath: 'products/workdeck/renders/v6-v14-cv3/poster.jpg',
          variants: {
            '1080p': 'products/workdeck/renders/v6-v14-cv3/promo-web.mp4',
            '4k': 'products/workdeck/renders/v6-v14-cv3/promo-4k.mp4',
            srt: 'products/workdeck/renders/v6-v14-cv3/workdeck-v6-v14-cv3.srt',
          },
          notes: '4K 旗舰母版',
        },
      ],
    };
    await fs.writeFile(path.join(mediaDir, 'media-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

    try {
      // Cold-start with nothing configured returns configured: false (no silent 0-item trap)
      const cold = await scanAndMergePromoStudio(wsDir);
      expect(cold.configured).toBe(false);
      expect(cold.scannedCount).toBe(0);

      // Direct manifest scan resolves relative paths cleanly
      const direct = await scanMediaManifest(mediaDir);
      expect(direct.manifestPath).toBe(path.join(mediaDir, 'media-manifest.json'));
      expect(direct.assets).toHaveLength(1);
      expect(direct.assets[0].status).toBe('review');
      expect(direct.assets[0].filePath).toBe(path.join(renderDir, 'promo-web.mp4'));
      expect(direct.assets[0].variants?.['4k']).toBe(path.join(renderDir, 'promo-4k.mp4'));
      expect(direct.assets[0].variants?.srt).toBe(path.join(renderDir, 'workdeck-v6-v14-cv3.srt'));

      // Auto-discover via contentSources without setting promoStudioDir explicitly
      const brands = await loadV3Brands(wsDir);
      brands.contentSources = [mediaDir];
      await saveV3Brands(wsDir, brands);
      const merged = await scanAndMergePromoStudio(wsDir);
      expect(merged.configured).toBe(true);
      expect(merged.scannedCount).toBe(1);
      expect(merged.addedCount).toBe(1);
      expect(merged.assets.assets[0].variants?.['4k']).toBe(path.join(renderDir, 'promo-4k.mp4'));
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('routes 4K/2K variants to YouTube/Bilibili and 1080p to X/XHS/WeChat/Douyin in publish bundles', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-routing-'));
    const wsDir = path.join(tmpRoot, 'ws');
    try {
      const asset = {
        id: 'promo:workdeck:v6-v14-cv3',
        kind: 'video' as const,
        title: 'WorkDeck V6 暖白旗舰版',
        productId: 'workdeck',
        projectId: 'v6-v14-cv3',
        sourcePlatform: 'promo-studio' as const,
        locale: 'zh-CN' as const,
        aspectRatio: '16:9' as const,
        filePath: '/tmp/promo-web.mp4',
        variants: {
          '1080p': '/tmp/promo-web.mp4',
          '4k': '/tmp/promo-4k.mp4',
          srt: '/tmp/workdeck.srt',
        },
        status: 'review' as const,
        publishCopies: {},
        receipts: [],
        updatedAt: new Date().toISOString(),
      };

      expect(selectAssetVariantForPlatform(asset, 'youtube').variantKey).toBe('4k');
      expect(selectAssetVariantForPlatform(asset, 'bilibili').variantKey).toBe('4k');
      expect(selectAssetVariantForPlatform(asset, 'x').variantKey).toBe('1080p');
      expect(selectAssetVariantForPlatform(asset, 'xhs').variantKey).toBe('1080p');
      expect(selectAssetVariantForPlatform(asset, 'wechat').variantKey).toBe('1080p');
      expect(selectAssetVariantForPlatform(asset, 'douyin').variantKey).toBe('1080p');

      // Fallback from 4k -> 2k for YouTube/Bilibili
      const asset2k = { ...asset, variants: { '1080p': '/tmp/promo-web.mp4', '2k': '/tmp/promo-2k.mp4' } };
      expect(selectAssetVariantForPlatform(asset2k, 'youtube').variantKey).toBe('2k');
      expect(selectAssetVariantForPlatform(asset2k, 'x').variantKey).toBe('1080p');

      const routing = resolvePlatformMediaRouting(asset);
      expect(routing.youtube.filePath).toBe('/tmp/promo-4k.mp4');
      expect(routing.x.filePath).toBe('/tmp/promo-web.mp4');

      const brands = await loadV3Brands(wsDir);
      brands.products.push({
        id: 'workdeck',
        name: 'WorkDeck',
        tagline: 'Local-first AI Builder Hub',
        tokens: { primary: '#111827', accent: '#2563EB', surface: '#FAFAF9', fontZh: 'Noto Sans SC', fontEn: 'Inter', fontMono: 'JetBrains Mono' },
        watermarkText: 'WorkDeck',
        projects: [],
        linkedDirs: {},
      });
      const bundle = await buildV3PublishBundle(wsDir, asset, brands);
      expect(bundle.platformRouting.youtube.variantKey).toBe('4k');
      expect(bundle.platformRouting.xhs.variantKey).toBe('1080p');

      const manifestJson = JSON.parse(await fs.readFile(path.join(bundle.bundleDir, 'manifest.json'), 'utf8'));
      expect(manifestJson.variants['4k']).toBe('/tmp/promo-4k.mp4');
      expect(manifestJson.platformRouting.bilibili.variantKey).toBe('4k');
      const readme = await fs.readFile(path.join(bundle.bundleDir, 'README.md'), 'utf8');
      expect(readme).toContain('分平台高清选档路由');
      expect(readme).toContain('/tmp/promo-4k.mp4');
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });

  it('exposes library URL filter params (product/kind/status) and media source dir config in V3 UI shell', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('id="brand-media-dir"');
    expect(html).toContain('function syncLibraryUrl()');
    expect(html).toContain('data-status="review"');
    expect(html).toContain('qs.get("product")');
    expect(html).toContain('qs.get("kind")');
    expect(html).toContain('qs.get("status")');
  });

  it('keeps concurrent atomic saves from colliding on the same temporary filename', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-v3-atomic-'));
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    try {
      const brands = await loadV3Brands(tmpRoot);
      await Promise.all(
        Array.from({ length: 30 }, (_, i) =>
          saveV3Brands(tmpRoot, { ...brands, contentSources: [`source-${i}`] })
        )
      );
      const savedBrands = await loadV3Brands(tmpRoot);
      expect(savedBrands.contentSources).toHaveLength(1);

      await Promise.all(
        Array.from({ length: 30 }, (_, i) =>
          saveV3Assets(tmpRoot, {
            assets: [
              {
                id: `asset-${i}`,
                title: `Asset ${i}`,
                kind: 'video',
                productId: 'aimake-studio',
                sourcePlatform: 'aimake',
                locale: 'zh-CN',
                status: 'review',
                publishCopies: {},
                receipts: [],
                filePath: path.join(tmpRoot, `asset-${i}.png`),
                createdAt: new Date(0).toISOString(),
                updatedAt: new Date(0).toISOString(),
              },
            ],
          })
        )
      );
      const savedAssets = await loadV3Assets(tmpRoot);
      expect(savedAssets.assets).toHaveLength(1);

      const leftovers = (await fs.readdir(path.join(tmpRoot, '.aimake'))).filter((name) => name.endsWith('.tmp'));
      expect(leftovers).toEqual([]);
    } finally {
      nowSpy.mockRestore();
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});
