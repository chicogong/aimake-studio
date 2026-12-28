import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DEFAULT_WORKDECK_ACTORS,
  normalizeAuthorName,
  readAllWorkAuthors,
  readWorkAuthor,
  writeWorkAuthor,
} from '../src/studio/author-attribution.js';
import {
  importExternalAsset,
  loadV3Assets,
  patchV3Asset,
  scanAndMergePromoStudio,
  scanMediaManifest,
} from '../src/studio/v3-media-hub.js';
import { scanCreatorWorks } from '../src/studio/works-hub.js';
import { createPlainMarkdownWork } from '../src/studio/v3-conversational.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('WorkDeck-style Author Attribution across Assets, Works, API & UI', () => {
  const prevStudioCfgPath = process.env.AIMAKE_STUDIO_CONFIG_PATH;
  let isolatedCfgPath = '';

  beforeAll(async () => {
    isolatedCfgPath = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-author-cfg-')), 'studio-config.json');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = isolatedCfgPath;
  });

  afterAll(async () => {
    if (prevStudioCfgPath === undefined) delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
    else process.env.AIMAKE_STUDIO_CONFIG_PATH = prevStudioCfgPath;
    if (isolatedCfgPath) await fs.rm(path.dirname(isolatedCfgPath), { recursive: true, force: true }).catch(() => {});
  });

  it('normalizes author names and persists/clears per-work overrides safely', async () => {
    expect(DEFAULT_WORKDECK_ACTORS).toContain('gemini');
    expect(DEFAULT_WORKDECK_ACTORS).toContain('codex');
    expect(normalizeAuthorName('   gemini   pro  ')).toBe('gemini pro');
    expect(normalizeAuthorName('   ')).toBeUndefined();

    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-author-store-'));
    try {
      await writeWorkAuthor(wsDir, 'work-alpha', '  gemini ');
      expect(await readWorkAuthor(wsDir, 'work-alpha')).toBe('gemini');
      const all = await readAllWorkAuthors(wsDir);
      expect(all.get('work-alpha')).toBe('gemini');

      await writeWorkAuthor(wsDir, 'work-alpha', '');
      expect(await readWorkAuthor(wsDir, 'work-alpha')).toBeUndefined();
      expect((await readAllWorkAuthors(wsDir)).size).toBe(0);
    } finally {
      await fs.rm(wsDir, { recursive: true, force: true });
    }
  });

  it('tracks author across asset import, patch, manifest scan, and plain-md work packs', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-author-pack-'));
    const wsDir = path.join(tmp, 'ws');
    const worksDir = path.join(wsDir, 'works');
    const mediaDir = path.join(tmp, 'promo-studio');
    try {
      await fs.mkdir(path.join(worksDir, 'from-md'), { recursive: true });
      await fs.writeFile(
        path.join(worksDir, 'from-md', 'POST-PACK.md'),
        ['---', 'title: "MD Author Work"', 'author: claude', '---', '', '# MD Author Work', '', '## 小红书', '', '正文内容'].join('\n'),
        'utf-8'
      );

      await fs.mkdir(path.join(worksDir, 'from-pack-json'), { recursive: true });
      await fs.writeFile(
        path.join(worksDir, 'from-pack-json', 'POST-PACK.md'),
        ['---', 'author: human', '---', '', '# Pack JSON Overrides Author', '', '## X', '', 'Short tweet body'].join('\n'),
        'utf-8'
      );
      await fs.writeFile(
        path.join(worksDir, 'from-pack-json', 'pack.json'),
        JSON.stringify({ title: 'Pack JSON Overrides Author', author: 'codex' }),
        'utf-8'
      );

      const created = await createPlainMarkdownWork(wsDir, {
        title: 'Plain MD with Gemini',
        body: 'Hello world',
        author: 'gemini',
      });
      expect(created.author).toBe('gemini');

      const scanned = await scanCreatorWorks({ workspaceDir: wsDir, bypassCache: true });
      const bySlug = new Map(scanned.works.map((w) => [w.workId, w]));
      expect(bySlug.get('from-md')?.author).toBe('claude');
      expect(bySlug.get('from-pack-json')?.author).toBe('codex');
      expect(bySlug.get(created.legacySlug)?.author).toBe('gemini');

      // Media manifest + import + patch
      await fs.mkdir(path.join(mediaDir, 'v1'), { recursive: true });
      await fs.writeFile(path.join(mediaDir, 'v1', 'promo.mp4'), Buffer.from('MP4'));
      await fs.writeFile(
        path.join(mediaDir, 'media-manifest.json'),
        JSON.stringify({
          schemaVersion: '1.0',
          source: 'promo-studio',
          items: [
            {
              id: 'promo:demo:v1',
              kind: 'video',
              productId: 'workdeck',
              title: 'Demo V1',
              previewPath: 'v1/promo.mp4',
              author: 'agy',
            },
          ],
        }),
        'utf-8'
      );

      const manifestRes = await scanMediaManifest(mediaDir);
      expect(manifestRes.assets[0]?.author).toBe('agy');
      await scanAndMergePromoStudio(wsDir, mediaDir);
      const patched = await patchV3Asset(wsDir, 'promo:demo:v1', { author: 'gemini' });
      expect(patched?.author).toBe('gemini');
      await scanAndMergePromoStudio(wsDir, mediaDir);
      expect((await loadV3Assets(wsDir)).assets.find((a) => a.id === 'promo:demo:v1')?.author).toBe('gemini');

      const ext = await importExternalAsset(wsDir, {
        kind: 'voiceover',
        title: 'Voice Take',
        productId: 'workdeck',
        sourcePlatform: 'local',
        filePath: path.join(wsDir, 'take.wav'),
        author: 'gemini',
      });
      expect(ext.author).toBe('gemini');
      const cleared = await patchV3Asset(wsDir, ext.id, { author: '' });
      expect(cleared?.author).toBeUndefined();
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('serves WorkDeck-style author endpoints, filters, and Studio UI markup end-to-end', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-author-srv-'));
    const deckPath = path.join(tmpDir, 'sample.deck.md');
    await fs.writeFile(deckPath, '---\ntitle: Test\n---\n# Slide 1\nBody\n', 'utf-8');
    await fs.mkdir(path.join(tmpDir, 'exports'), { recursive: true });
    await fs.mkdir(path.join(tmpDir, 'works', 'demo-work'), { recursive: true });
    await fs.writeFile(
      path.join(tmpDir, 'works', 'demo-work', 'POST-PACK.md'),
      '# Demo Work\n\n## 小红书\n\n### 正文\n测试正文内容\n',
      'utf-8'
    );
    const clipPath = path.join(tmpDir, 'clip.mp4');
    await fs.writeFile(clipPath, Buffer.from('MP4'));

    const studio = await startStudioServer({
      deckPath,
      workspaceDir: tmpDir,
      exportBaseDir: path.join(tmpDir, 'exports'),
      registryPath: path.join(tmpDir, 'recent.json'),
    });

    try {
      const headers = { host: `127.0.0.1:${studio.port}`, 'content-type': 'application/json' };

      const bootRes = await fetch(`${studio.url}/api/v3/bootstrap`, { headers: { host: headers.host } });
      expect(bootRes.status).toBe(200);
      const bootJson = (await bootRes.json()) as { knownActors?: string[] };
      expect(bootJson.knownActors).toContain('gemini');

      const impRes = await fetch(`${studio.url}/api/v3/assets/import`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          kind: 'video',
          title: 'Gemini Built Video',
          productId: 'workdeck',
          sourcePlatform: 'promo-studio',
          author: 'gemini',
          filePath: clipPath,
        }),
      });
      expect(impRes.status).toBe(200);
      const impJson = (await impRes.json()) as { asset: { id: string; author?: string } };
      expect(impJson.asset.author).toBe('gemini');

      const filteredAssetsRes = await fetch(`${studio.url}/api/v3/assets?author=gemini`, {
        headers: { host: headers.host },
      });
      const filteredAssetsJson = (await filteredAssetsRes.json()) as { assets: Array<{ id: string }> };
      expect(filteredAssetsJson.assets.map((a) => a.id)).toContain(impJson.asset.id);

      const missAssetsRes = await fetch(`${studio.url}/api/v3/assets?author=codex`, {
        headers: { host: headers.host },
      });
      const missAssetsJson = (await missAssetsRes.json()) as { assets: Array<{ id: string }> };
      expect(missAssetsJson.assets).toHaveLength(0);

      // Update work author by rank (#1) and query filtered works
      const setAuthorRes = await fetch(`${studio.url}/api/v3/works/${encodeURIComponent('#1')}/author`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ author: 'codex' }),
      });
      expect(setAuthorRes.status).toBe(200);
      const setAuthorJson = (await setAuthorRes.json()) as { author?: string; workId: string };
      expect(setAuthorJson.author).toBe('codex');

      const worksCodexRes = await fetch(`${studio.url}/api/v3/works?author=codex&refresh=1`, {
        headers: { host: headers.host },
      });
      const worksCodexJson = (await worksCodexRes.json()) as { works: Array<{ workId: string; author?: string }> };
      expect(worksCodexJson.works).toHaveLength(1);
      expect(worksCodexJson.works[0]?.author).toBe('codex');

      const html = renderV3StudioHtml();
      expect(html).toContain('v3-author-subbar');
      expect(html).toContain('data-lib-author');
      expect(html).toContain('data-work-author');
      expect(html).toContain('card-asset-author');
      expect(html).toContain('card-work-author');
      expect(html).toContain('v3-author-presets');
      expect(html).toContain('/author');
    } finally {
      await studio.close();
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }, 30000);
});
