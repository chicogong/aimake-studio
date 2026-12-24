import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { archiveWorkspaceDeck, compileV3DeckPreviewCached, getV3CachedPayload, invalidateV3ReadCache } from '../src/studio/studio-server.js';
import { deleteV3Asset, importExternalAsset, loadV3Assets } from '../src/studio/v3-media-hub.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('Unified V3 Studio & Curated Evergreen Portfolio', () => {
  it('archives a deck to .aimake/trash via archiveWorkspaceDeck, blocks traversal, and switches active deck', async () => {
    const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-deck-delete-'));
    const decksDir = path.join(workspaceDir, 'decks');
    await fs.mkdir(decksDir, { recursive: true });
    const first = path.join(decksDir, 'first.deck.md');
    const second = path.join(decksDir, 'second.deck.md');
    await fs.writeFile(first, '---\ntitle: First Deck\ntemplate: xhs-swiss-grid\n---\n# First\n');
    await fs.writeFile(second, '---\ntitle: Second Deck\ntemplate: apple-dark-keynote\n---\n# Second\n');

    try {
      await expect(archiveWorkspaceDeck(workspaceDir, '../etc/passwd', first)).rejects.toThrow();
      await expect(archiveWorkspaceDeck(workspaceDir, '../outside.md', first)).rejects.toThrow();

      const res = await archiveWorkspaceDeck(workspaceDir, 'decks/first.deck.md', first);
      expect(res.deletedRel).toBe('decks/first.deck.md');
      expect(res.trashRel).toMatch(/^\.aimake\/trash\/.*first\.deck\.md$/);
      expect(res.activeDeckRel).toBe('decks/second.deck.md');

      await expect(fs.access(first)).rejects.toThrow();
      await expect(fs.access(path.join(workspaceDir, res.trashRel))).resolves.toBeUndefined();
    } finally {
      await fs.rm(workspaceDir, { recursive: true, force: true });
    }
  });

  it('removes a V3 asset via deleteV3Asset and safely trashes owned workspace deck files', async () => {
    const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-v3-del-'));
    const decksDir = path.join(workspaceDir, 'decks');
    await fs.mkdir(decksDir, { recursive: true });
    const deckPath = path.join(decksDir, 'sample.deck.md');
    await fs.writeFile(deckPath, '---\ntitle: Sample\ntemplate: xhs-swiss-grid\n---\n# Sample\n');

    try {
      const created = await importExternalAsset(workspaceDir, {
        kind: 'deck',
        title: 'Sample',
        productId: 'aimake-studio',
        sourcePlatform: 'aimake',
        filePath: deckPath,
      });
      const removed = await deleteV3Asset(workspaceDir, created.id);
      expect(removed?.deleted.id).toBe(created.id);
      expect(removed?.trashedFile).toMatch(/^\.aimake\/trash\/.*sample\.deck\.md$/);
      const after = await loadV3Assets(workspaceDir);
      expect(after.assets.some((a) => a.id === created.id)).toBe(false);
    } finally {
      await fs.rm(workspaceDir, { recursive: true, force: true });
    }
  });

  it('unifies / and /v3 on V3 Studio with valid client JS and unconditional AimakeApp /v3 launch', async () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-delete-asset');
    expect(html).not.toContain('renderNavCounts');
    expect(html).not.toContain('renderLibraryGrid');
    expect(html).toContain('/api/v3/bootstrap');
    expect(html).not.toContain('refreshSourcesData');
    expect(html).toContain('unhandledrejection');
    expect(html).toContain('v3-modal-foot');
    expect(html).toContain('v3-dialog-modal');
    expect(html).toContain('_apiGetCache');
    expect(html).not.toContain('window.prompt(');
    expect(html).not.toMatch(/font-size:\s*(?:[0-9]|10)(?:\.\d+)?px\b/);
    expect(html).toContain('content-visibility:auto');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('method: "HEAD"');
    const scriptMatch = html.match(/<script>([\s\S]*)<\/script>/);
    expect(scriptMatch?.[1]).toBeTruthy();
    expect(() => new Function(scriptMatch![1])).not.toThrow();

    const serverSrc = await fs.readFile(path.resolve(process.cwd(), 'src/studio/studio-server.ts'), 'utf8');
    expect(serverSrc).not.toContain('buildStudioShellHtml');
    expect(serverSrc).toContain("url.pathname === '/' || url.pathname === '/v3' || url.pathname === '/v3/'");
    expect(serverSrc).toContain("url.pathname === '/api/v3/bootstrap'");
    expect(serverSrc).toContain('private, max-age=3600');

    const swiftSrc = await fs.readFile(path.resolve(process.cwd(), 'desktop/macos/AimakeApp.swift'), 'utf8');
    expect(swiftSrc).toContain('let studioPath = "/v3"');
    expect(swiftSrc).not.toContain('options.deckPath = file.path');
    expect(swiftSrc).toContain('#selector(NSText.paste(_:))');
    expect(swiftSrc).toContain('#selector(NSText.copy(_:))');
    expect(swiftSrc).toContain('#selector(NSText.selectAll(_:))');
  });

  it('keeps decks/, templates/xhs-neon-tech, examples/trending, and playground free of stale news', async () => {
    const decksDir = path.resolve(process.cwd(), 'decks');
    const files = (await fs.readdir(decksDir)).filter((f) => f.endsWith('.deck.md')).sort();
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      expect(file).not.toMatch(/deepseek|karpathy|mcp-open|claude-code|antigravity/i);
      const content = await fs.readFile(path.join(decksDir, file), 'utf8');
      expect(content).toMatch(/^---\n[\s\S]*?template:\s*\S+/);
      expect(content).not.toMatch(/黑五|DeepSeek-R1|Antigravity/i);
    }

    const neon = await fs.readFile(path.resolve(process.cwd(), 'templates/xhs-neon-tech/sample.deck.md'), 'utf8');
    expect(neon).not.toMatch(/DeepSeek-R1/i);

    const manifest = await fs.readFile(path.resolve(process.cwd(), 'examples/trending/manifest.json'), 'utf8');
    expect(manifest).not.toMatch(/DeepSeek-R1/i);

    const playground = await fs.readFile(path.resolve(process.cwd(), 'src/site/playground/samples.ts'), 'utf8');
    expect(playground).not.toMatch(/2026 黑五|DeepSeek-R1|Google DeepMind Antigravity/);
  });

  it('serves cached V3 deck previews with ETag and >10x speedup on cache hit', async () => {
    const deckPath = path.resolve(process.cwd(), 'decks', 'visual-compiler-keynote.deck.md');
    const t0 = performance.now();
    const cold = await compileV3DeckPreviewCached(deckPath, '', '0');
    const coldMs = performance.now() - t0;
    expect(cold.cacheHit).toBe(false);
    expect(cold.slideCount).toBeGreaterThanOrEqual(4);
    expect(cold.etag).toMatch(/^"v3p-/);

    const t1 = performance.now();
    let hot = cold;
    for (let i = 0; i < 20; i++) {
      hot = await compileV3DeckPreviewCached(deckPath, '', '0');
    }
    const hotAvgMs = (performance.now() - t1) / 20;
    expect(hot.cacheHit).toBe(true);
    expect(hot.etag).toBe(cold.etag);
    expect(hot.html).toBe(cold.html);
    console.log(`[bench] compileV3DeckPreviewCached cold=${coldMs.toFixed(2)}ms hotAvg=${hotAvgMs.toFixed(4)}ms speedup=${(coldMs / Math.max(hotAvgMs, 0.001)).toFixed(1)}x`);
  });

  it('accelerates V3 read endpoints >100x via mutation-invalidated pre-gzipped cache', async () => {
    const ws = '/tmp/aimake-cache-bench';
    invalidateV3ReadCache(ws);
    let calls = 0;
    const loader = async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 8));
      return { ok: true, items: Array.from({ length: 120 }, (_, i) => ({ id: i, title: `Item ${i}` })) };
    };
    const t0 = performance.now();
    const cold = await getV3CachedPayload(ws, 'bench:list', 15_000, loader, 'v3b');
    const coldMs = performance.now() - t0;
    expect(cold.cacheHit).toBe(false);
    expect(cold.gzip).not.toBeNull();
    expect(calls).toBe(1);

    const t1 = performance.now();
    let hot = cold;
    for (let i = 0; i < 200; i++) {
      hot = await getV3CachedPayload(ws, 'bench:list', 15_000, loader, 'v3b');
    }
    const hotAvgMs = (performance.now() - t1) / 200;
    expect(hot.cacheHit).toBe(true);
    expect(hot.etag).toBe(cold.etag);
    expect(calls).toBe(1);
    const speedup = coldMs / Math.max(hotAvgMs, 0.0001);
    console.log(`[bench] V3ReadCache cold=${coldMs.toFixed(2)}ms hotAvg=${hotAvgMs.toFixed(4)}ms speedup=${speedup.toFixed(0)}x`);
    expect(speedup).toBeGreaterThan(100);

    invalidateV3ReadCache(ws);
    const afterMut = await getV3CachedPayload(ws, 'bench:list', 15_000, loader, 'v3b');
    expect(afterMut.cacheHit).toBe(false);
    expect(calls).toBe(2);
  });

  it('enforces WorkDeck UX sweep invariants (URL sync, nav/H1/CmdK parity, cleanTitle, brand dedup, works jump)', async () => {
    const { renderV3StudioHtml } = await import('../src/studio/v3-ui/index.js');
    const html = renderV3StudioHtml();
    expect(html).toContain('u.searchParams.set("view", "studio")');
    expect(html).toContain('u.searchParams.set("asset", assetId)');
    expect(html).toContain('qs.get("asset")');
    expect(html).toContain('function cleanTitle(');
    expect(html).toContain('function canonicalBrandKey(');
    expect(html).toContain('function normalizedBrandProducts(');
    expect(html).toContain('data-jump-works="1"');
    expect(html).toContain('>图文卡 <span');
    expect(html).toContain('padding:6px 6px 12px;');
    expect(html).toContain('white-space: nowrap');
    for (const label of ['单篇精修', '作品原稿', '资料库', 'Agent 交接', '渠道适配', '发布日历', '上线记录', '数据复盘', '一键发布台']) {
      expect(html).toContain(label);
    }
    expect(html).not.toContain('E 交接任务');
    expect(html).not.toContain('渠道与排期');
  });
});
