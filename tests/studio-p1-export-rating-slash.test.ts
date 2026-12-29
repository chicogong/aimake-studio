
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { startStudioServer, type StudioServerHandle } from '../src/studio/studio-server.js';

const STARTER_DECK = `---
title: P1 Export Deck
template: apple-bento-launch
aspect: 16:9
locale: zh-CN
---

# 导出回归
副标题

- 第一条要点
- 第二条要点
`;

const handles: StudioServerHandle[] = [];
const tempDirs: string[] = [];

afterEach(async () => {
  while (handles.length) {
    const h = handles.pop();
    if (h) await h.close();
  }
  while (tempDirs.length) {
    const dir = tempDirs.pop();
    if (dir) await fs.rm(dir, { recursive: true, force: true });
  }
});

async function boot() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-p1-studio-'));
  tempDirs.push(dir);
  const deckPath = path.join(dir, 'demo.deck.md');
  await fs.writeFile(deckPath, STARTER_DECK, 'utf8');
  const handle = await startStudioServer({ deckPath, workspaceDir: dir, port: 0 });
  handles.push(handle);
  return { dir, deckPath, handle, base: `http://127.0.0.1:${handle.port}` };
}

function rawGet(port: number, requestPath: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: requestPath, method: 'GET' }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('Studio P1 regressions: export paths, rating identity, duplicate leading slashes', () => {
  it('GET // and GET /// return the studio page instead of HTTP 500 Invalid URL', async () => {
    const { handle } = await boot();
    for (const requestPath of ['//', '///', '//v3']) {
      const res = await rawGet(handle.port, requestPath);
      expect(res.status, requestPath).toBe(200);
      expect(res.body).not.toContain('Invalid URL');
      expect(res.body).toContain('<html');
    }
    const home = await rawGet(handle.port, '/');
    expect(home.status).toBe(200);
  });

  it('#239: PDF and PPTX export write a real file inside exports/<assetId> and return that file', async () => {
    const { dir, deckPath, base } = await boot();
    const imported = await fetch(`${base}/api/v3/assets/import`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '导出回归稿', filePath: deckPath, kind: 'deck' }),
    });
    expect(imported.status).toBe(200);
    const importedBody = (await imported.json()) as { asset: { id: string } };
    const assetId = importedBody.asset.id;

    for (const format of ['pptx', 'pdf'] as const) {
      const res = await fetch(`${base}/api/v3/assets/${encodeURIComponent(assetId)}/export`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ format }),
      });
      const body = (await res.json()) as { ok: boolean; outputDir: string; files: string[]; error?: string };
      expect(res.status, body.error || format).toBe(200);
      expect(body.ok).toBe(true);
      expect(body.files.length).toBeGreaterThan(0);
      const file = body.files[0]!;
      expect(file.endsWith('.' + format)).toBe(true);
      expect(path.dirname(file)).toBe(body.outputDir);
      const stat = await fs.stat(file);
      expect(stat.isFile()).toBe(true);
      expect(stat.size).toBeGreaterThan(0);
      const sibling = path.join(dir, 'exports', path.basename(body.outputDir) + '.' + format);
      await expect(fs.stat(sibling)).rejects.toThrow();
    }
  }, 120000);

  it('#233: publish-queue sees UUID readyToPublish and slug rating reads/writes stay on the canonical UUID', async () => {
    const { dir, base } = await boot();
    const createdRes = await fetch(`${base}/api/v3/works/create-markdown`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '发布队列回归稿', body: '# 发布队列\\n\\n正文内容' }),
    });
    expect(createdRes.status).toBe(200);
    const created = (await createdRes.json()) as { workId: string; legacySlug: string };
    expect(created.workId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created.legacySlug).toBeTruthy();
    expect(created.legacySlug).not.toBe(created.workId);

    const ready = await fetch(`${base}/api/v3/works/${created.workId}/rating`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stars: 4, readyToPublish: true }),
    });
    expect(ready.status).toBe(200);

    const queueRes = await fetch(`${base}/api/v3/publish-queue?refresh=1`);
    expect(queueRes.status).toBe(200);
    const queue = (await queueRes.json()) as { totalReady: number; works: Array<{ workId: string }> };
    expect(queue.works.some((w) => w.workId === created.workId)).toBe(true);
    expect(queue.totalReady).toBeGreaterThan(0);

    const bySlug = await fetch(`${base}/api/v3/works/${encodeURIComponent(created.legacySlug)}/rating`);
    expect(bySlug.status).toBe(200);
    const slugRating = (await bySlug.json()) as { workId: string; rating: { stars: number } | null };
    expect(slugRating.workId).toBe(created.workId);
    expect(slugRating.rating?.stars).toBe(4);

    const postSlug = await fetch(`${base}/api/v3/works/${encodeURIComponent(created.legacySlug)}/rating`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stars: 3 }),
    });
    expect(postSlug.status).toBe(200);
    const posted = (await postSlug.json()) as { workId: string; rating: { stars: number } };
    expect(posted.workId).toBe(created.workId);
    expect(posted.rating.stars).toBe(3);

    const canonical = JSON.parse(await fs.readFile(path.join(dir, '.aimake', 'works', created.workId, 'rating.json'), 'utf8')) as { stars: number };
    expect(canonical.stars).toBe(3);
    await expect(fs.stat(path.join(dir, '.aimake', 'works', created.legacySlug, 'rating.json'))).rejects.toThrow();
  });

  it('#233: a rating stored only under the legacy slug is visible through the UUID and publish queue', async () => {
    const { dir, base } = await boot();
    const createdRes = await fetch(`${base}/api/v3/works/create-markdown`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '旧评分可见稿', body: '# 旧评分\\n\\n正文内容' }),
    });
    const created = (await createdRes.json()) as { workId: string; legacySlug: string };
    const legacyDir = path.join(dir, '.aimake', 'works', created.legacySlug);
    await fs.mkdir(legacyDir, { recursive: true });
    await fs.writeFile(
      path.join(legacyDir, 'rating.json'),
      JSON.stringify({
        workId: created.legacySlug,
        stars: 5,
        userScore: 100,
        autoPreflightScore: 80,
        publishWeight: 90,
        publishTier: 'priority',
        readyToPublish: true,
        updatedAt: new Date().toISOString(),
      }),
    );

    const uuidRating = await fetch(`${base}/api/v3/works/${created.workId}/rating`);
    const uuidBody = (await uuidRating.json()) as { rating: { stars: number } | null };
    expect(uuidBody.rating?.stars).toBe(5);

    const worksRes = await fetch(`${base}/api/v3/works?freshRatings=1&refresh=1`);
    const worksBody = (await worksRes.json()) as { works: Array<{ workId: string; rating?: { stars?: number } | null }> };
    const listed = worksBody.works.find((w) => w.workId === created.workId);
    expect(listed?.rating?.stars).toBe(5);

    const queueRes = await fetch(`${base}/api/v3/publish-queue?refresh=1`);
    const queue = (await queueRes.json()) as { works: Array<{ workId: string }> };
    expect(queue.works.some((w) => w.workId === created.workId)).toBe(true);
  });
});
