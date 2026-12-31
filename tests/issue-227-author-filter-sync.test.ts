import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  getWorkAuthorPath,
  readWorkAuthor,
  writeWorkAuthor,
} from '../src/studio/author-attribution.js';
import { createPlainMarkdownWork } from '../src/studio/v3-conversational.js';
import { importExternalAsset } from '../src/studio/v3-media-hub.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { V3_SCRIPT_BOOTSTRAP } from '../src/studio/v3-ui/scripts/bootstrap.js';
import { V3_SCRIPT_CORE } from '../src/studio/v3-ui/scripts/core.js';
import { V3_SCRIPT_LIBRARY_STUDIO } from '../src/studio/v3-ui/scripts/library-studio.js';
import { V3_SCRIPT_WORKS } from '../src/studio/v3-ui/scripts/works.js';

describe('Issue #227: canonical workId author I/O, strict 400 validation & UI filter/deep-link sync', () => {
  const prevStudioCfgPath = process.env.AIMAKE_STUDIO_CONFIG_PATH;
  let isolatedCfgPath = '';

  beforeAll(async () => {
    isolatedCfgPath = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-227-cfg-')), 'studio-config.json');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = isolatedCfgPath;
  });

  afterAll(async () => {
    if (prevStudioCfgPath === undefined) delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
    else process.env.AIMAKE_STUDIO_CONFIG_PATH = prevStudioCfgPath;
    if (isolatedCfgPath) await fs.rm(path.dirname(isolatedCfgPath), { recursive: true, force: true }).catch(() => {});
  });

  it('unifies create-markdown work author read/write on canonical workId and cleans legacy slug overrides', async () => {
    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-227-ws-'));
    const deckPath = path.join(wsDir, 'demo.deck.md');
    await fs.writeFile(deckPath, '---\ntitle: Demo\n---\n# Demo\n', 'utf8');
    const srv = await startStudioServer({ deckPath, workspaceDir: wsDir, port: 0 });
    try {
      const createRes = await fetch(`${srv.url}/api/v3/works/create-markdown`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Canonical Author Test',
          body: 'Hello canonical author',
          author: 'gemini',
        }),
      });
      expect(createRes.status).toBe(200);
      const created = (await createRes.json()) as { ok: boolean; workId: string; legacySlug: string };
      expect(created.workId).toBeTruthy();
      expect(created.legacySlug).toBeTruthy();
      expect(created.workId).not.toBe(created.legacySlug);

      // GET by canonical workId and by legacySlug both resolve canonical workId + author
      const getById = await fetch(`${srv.url}/api/v3/works/${encodeURIComponent(created.workId)}/author`);
      expect(getById.status).toBe(200);
      expect(await getById.json()).toMatchObject({ ok: true, workId: created.workId, author: 'gemini' });

      const getBySlug = await fetch(`${srv.url}/api/v3/works/${encodeURIComponent(created.legacySlug)}/author`);
      expect(getBySlug.status).toBe(200);
      expect(await getBySlug.json()).toMatchObject({ ok: true, workId: created.workId, author: 'gemini' });

      // Simulate a stale legacySlug author.json, then PATCH via legacySlug -> writes canonical & removes legacy
      await writeWorkAuthor(wsDir, created.legacySlug, 'stale-legacy');
      const patchRes = await fetch(`${srv.url}/api/v3/works/${encodeURIComponent(created.legacySlug)}/author`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: 'codex' }),
      });
      expect(patchRes.status).toBe(200);
      expect(await patchRes.json()).toMatchObject({ ok: true, workId: created.workId, author: 'codex' });

      // Canonical author.json updated, legacy slug author.json removed
      expect(await readWorkAuthor(wsDir, created.workId)).toBe('codex');
      await expect(fs.access(getWorkAuthorPath(wsDir, created.legacySlug))).rejects.toThrow();

      // GET /api/v3/works reflects updated author immediately
      const worksRes = await fetch(`${srv.url}/api/v3/works`);
      expect(worksRes.status).toBe(200);
      const worksBody = (await worksRes.json()) as { works: Array<{ workId: string; author?: string }> };
      expect(worksBody.works.find((w) => w.workId === created.workId)?.author).toBe('codex');

      // Legacy-only override fallback when canonical author.json is absent
      await fs.unlink(getWorkAuthorPath(wsDir, created.workId)).catch(() => {});
      await writeWorkAuthor(wsDir, created.legacySlug, 'claude');
      const getFallback = await fetch(`${srv.url}/api/v3/works/${encodeURIComponent(created.workId)}/author`);
      expect(getFallback.status).toBe(200);
      expect(await getFallback.json()).toMatchObject({ ok: true, workId: created.workId, author: 'claude' });
    } finally {
      await srv.close();
      await fs.rm(wsDir, { recursive: true, force: true });
    }
  });

  it('returns 400 for empty or non-string author payloads on works/author and assets PATCH without clearing existing overrides', async () => {
    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-227-val-'));
    const deckPath = path.join(wsDir, 'demo.deck.md');
    await fs.writeFile(deckPath, '---\ntitle: Demo\n---\n# Demo\n', 'utf8');
    const srv = await startStudioServer({ deckPath, workspaceDir: wsDir, port: 0 });
    try {
      const createRes = await fetch(`${srv.url}/api/v3/works/create-markdown`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Validation Work', body: 'Body', author: 'gemini' }),
      });
      const created = (await createRes.json()) as { workId: string };

      for (const badBody of [{}, { author: 123 }, { author: {} }, { author: true }, { actor: ['x'] }]) {
        const res = await fetch(`${srv.url}/api/v3/works/${encodeURIComponent(created.workId)}/author`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(badBody),
        });
        expect(res.status).toBe(400);
      }
      // Original override intact
      expect(await readWorkAuthor(wsDir, created.workId)).toBe('gemini');

      // Asset PATCH validation
      const mp4Path = path.join(wsDir, 'sample.mp4');
      await fs.writeFile(mp4Path, Buffer.from('MP4'));
      const asset = await importExternalAsset(wsDir, {
        kind: 'video',
        title: 'Demo Video',
        productId: 'aimake',
        sourcePlatform: 'local',
        filePath: mp4Path,
        author: 'codex',
      });

      for (const badBody of [{}, { author: 42 }, { author: { name: 'x' } }, { author: false }]) {
        const res = await fetch(`${srv.url}/api/v3/assets/${encodeURIComponent(asset.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(badBody),
        });
        expect(res.status).toBe(400);
      }

      // Verify asset author was NOT cleared
      const assetsRes = await fetch(`${srv.url}/api/v3/assets`);
      const assetsBody = (await assetsRes.json()) as { assets: Array<{ id: string; author?: string }> };
      expect(assetsBody.assets.find((a) => a.id === asset.id)?.author).toBe('codex');

      // Explicit null or empty string clears author with 200
      const clearAssetRes = await fetch(`${srv.url}/api/v3/assets/${encodeURIComponent(asset.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: null }),
      });
      expect(clearAssetRes.status).toBe(200);
      const clearedAsset = (await clearAssetRes.json()) as { asset: { author?: string } };
      expect(clearedAsset.asset.author).toBeUndefined();
    } finally {
      await srv.close();
      await fs.rm(wsDir, { recursive: true, force: true });
    }
  });

  it('keeps frontend works empty-filter chips, library kind-tab author chip preservation, and works deep-link sync', () => {
    expect(V3_SCRIPT_WORKS).toContain('q || tierFilter !== "all" || authorFilter !== "all"');
    expect(V3_SCRIPT_WORKS).toContain('buildWorkAuthorChipsHtml');
    expect(V3_SCRIPT_WORKS).toContain('btn-clear-work-filters');
    expect(V3_SCRIPT_LIBRARY_STUDIO).toContain('!authorStats.list.some((a) => a.name.toLowerCase() === curAuthorFilter.toLowerCase())');
    expect(V3_SCRIPT_BOOTSTRAP).toContain('state.workAuthorFilter = qAuthor');
    expect(V3_SCRIPT_CORE).toContain('resolvedView === "works" && state.workAuthorFilter && state.workAuthorFilter !== "all"');
  });

  it('aligns CLI cua author with canonical UUID write, legacy slug cleanup, direct UUID lookup, and --clear', async () => {
    const execFileAsync = promisify(execFile);
    const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-227-cli-'));
    const cliBin = path.resolve(process.cwd(), 'dist/cli.js');
    const runCli = async (args: string[]) => {
      const env = { ...process.env };
      delete env.VITEST;
      delete env.VITEST_WORKER_ID;
      const { stdout } = await execFileAsync(process.execPath, [cliBin, ...args], { env });
      return JSON.parse(stdout);
    };
    try {
      const created = await createPlainMarkdownWork(wsDir, {
        title: 'CLI Author Canonical Test',
        body: '# CLI Author Canonical Test\n\nBody text.',
        kind: 'article',
        locale: 'zh-CN',
      });
      expect(created.workId).toBeTruthy();
      expect(created.legacySlug).toBeTruthy();
      expect(created.workId).not.toBe(created.legacySlug);

      // Seed a stale legacy slug author.json, then assign via slug -> writes canonical UUID & removes legacy
      await writeWorkAuthor(wsDir, created.legacySlug, 'stale-legacy');
      const bySlug = await runCli(['cua', 'author', created.legacySlug, 'gemini', '-w', wsDir, '--json']);
      expect(bySlug).toMatchObject({ ok: true, workId: created.workId, author: 'gemini' });
      expect(await readWorkAuthor(wsDir, created.workId)).toBe('gemini');
      await expect(fs.access(getWorkAuthorPath(wsDir, created.legacySlug))).rejects.toThrow();

      // Assign directly by canonical UUID
      const byUuid = await runCli(['cua', 'author', created.workId, 'codex', '-w', wsDir, '--json']);
      expect(byUuid).toMatchObject({ ok: true, workId: created.workId, author: 'codex' });
      expect(await readWorkAuthor(wsDir, created.workId)).toBe('codex');

      // --clear via slug removes canonical UUID override (and any legacy slug residue)
      await writeWorkAuthor(wsDir, created.legacySlug, 'stale-again');
      const clearedBySlug = await runCli(['cua', 'author', created.legacySlug, '--clear', '-w', wsDir, '--json']);
      expect(clearedBySlug).toMatchObject({ ok: true, workId: created.workId, author: null });
      await expect(fs.access(getWorkAuthorPath(wsDir, created.workId))).rejects.toThrow();
      await expect(fs.access(getWorkAuthorPath(wsDir, created.legacySlug))).rejects.toThrow();

      // Re-assign and --clear directly via canonical UUID
      await runCli(['cua', 'author', created.workId, 'claude', '-w', wsDir, '--json']);
      expect(await readWorkAuthor(wsDir, created.workId)).toBe('claude');
      const clearedByUuid = await runCli(['cua', 'author', created.workId, '--clear', '-w', wsDir, '--json']);
      expect(clearedByUuid).toMatchObject({ ok: true, workId: created.workId, author: null });
      await expect(fs.access(getWorkAuthorPath(wsDir, created.workId))).rejects.toThrow();
    } finally {
      await fs.rm(wsDir, { recursive: true, force: true });
    }
  }, 20000);
});
