import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { runMediaTool, videoTool } from '../src/media/runtime.js';
import { writeVideoCaptions } from '../src/media/video-timeline.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { initWorkspace } from '../src/workspace/index.js';

it('cancels an actual encoder, replays completed requests, and keeps original media intact', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'aimake-video-job-api-'));
  const workspace = path.join(root, 'workspace');
  const registryPath = path.join(root, 'registry.json');
  await initWorkspace(workspace, { starter: 'blank', registryPath, registerRecent: false });
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
  let closed = false;
  const post = (endpoint: string, body: Record<string, unknown>, signal?: AbortSignal) => fetch(studio.url + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
  });
  const state = (id: string) => fetch(studio.url + '/api/video/jobs?' + new URLSearchParams({ workspace, id }));
  try {
    const footage = path.join(root, 'footage.mp4');
    await runMediaTool(await videoTool('ffmpeg'), ['-nostdin', '-v', 'error', '-f', 'lavfi', '-i',
      'color=blue:s=96x64:r=25:d=45', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', footage], { timeout: 20000 });
    const source = await readFile(footage);
    const uploaded = await fetch(studio.url + '/api/video/upload?' + new URLSearchParams({ workspace, filename: 'cut.mp4' }), {
      method: 'POST', body: source,
    });
    expect(uploaded.status).toBe(201);
    const { sourceRel } = await uploaded.json() as { sourceRel: string };
    const id = randomUUID();
    const cues = Array.from({ length: 20 }, (_, i) => ({ sourceStartMs: i * 2200, sourceEndMs: i * 2200 + 380, text: 'cue ' + i }));
    const body = { workspaceDir: workspace, sourceRel, jobId: id, subtitles: writeVideoCaptions(cues), subtitleExt: 'srt' };
    const first = post('/api/video/rough-cut', body);
    const duplicate = post('/api/video/rough-cut', body);
    await expect.poll(async () => {
      const result = await state(id);
      if (!result.ok) return false;
      const snap = await result.json() as { step: string; completed: number; total: number };
      return snap.step === '剪辑片段' && snap.completed >= 1 && snap.total === 20;
    }, { interval: 25, timeout: 15000 }).toBe(true);
    expect((await post('/api/video/jobs/cancel', { workspaceDir: root, id })).status).toBe(409);
    expect((await post('/api/video/jobs/cancel', { workspaceDir: workspace, id })).ok).toBe(true);
    expect((await Promise.all([first, duplicate])).map(response => response.status)).toEqual([409, 409]);
    expect(await (await state(id)).json()).toMatchObject({ status: 'cancelled' });
    const exports = path.join(workspace, 'exports/video-cuts');
    expect(await readdir(exports)).toEqual([]);
    expect((await readFile(path.join(workspace, sourceRel))).equals(source)).toBe(true);

    const valid = { ...body, jobId: randomUUID(), subtitles: writeVideoCaptions(cues.slice(0, 2)) };
    const result = await post('/api/video/rough-cut', valid);
    expect(result.status).toBe(200);
    const cut = await result.json() as { project: string };
    expect(await (await state(valid.jobId)).json()).toMatchObject({ status: 'completed', result: cut });
    expect(await (await post('/api/video/rough-cut', valid)).json()).toEqual(cut);
    expect((await post('/api/video/rough-cut', { ...valid, subtitles: writeVideoCaptions(cues.slice(0, 1)) })).status).toBe(409);
    expect(await readdir(exports)).toEqual([cut.project]);

    const edit = await (await fetch(studio.url + '/api/video/edit-project?' +
      new URLSearchParams({ workspace, project: cut.project }))).json() as { revision: string; clips: unknown[]; captions: unknown[] };
    const changes = { workspaceDir: workspace, project: cut.project, revision: edit.revision,
      clips: edit.clips, captions: edit.captions, audioMode: 'muted', jobId: randomUUID() };
    const versions = await Promise.all([post('/api/video/edit-project', changes), post('/api/video/edit-project', changes)]);
    expect(versions.map(version => version.status)).toEqual([201, 201]);
    const saved = await versions[0].json();
    expect(await versions[1].json()).toEqual(saved);
    expect(await (await state(changes.jobId)).json()).toMatchObject({ status: 'completed', result: saved });
    expect(await readdir(exports)).toHaveLength(2);

    // Navigating away aborts the HTTP connection. The workspace job must
    // still finish and remain discoverable when the browser reconnects.
    const leaving = new AbortController();
    const resumed = { ...body, jobId: randomUUID(), subtitles: writeVideoCaptions(cues.slice(0, 8)) };
    const disconnected = post('/api/video/rough-cut', resumed, leaving.signal).catch(() => null);
    await expect.poll(async () => {
      const response = await state(resumed.jobId);
      return response.ok && (await response.json() as { status: string }).status === 'running';
    }, { interval: 15, timeout: 5000 }).toBe(true);
    leaving.abort();
    await disconnected;
    await expect.poll(async () => (await (await state(resumed.jobId)).json() as { status: string }).status,
      { interval: 40, timeout: 12000 }).toBe('completed');
    expect(await readdir(exports)).toHaveLength(3);

    const stopping = { ...body, jobId: randomUUID() };
    const lastResponse = post('/api/video/rough-cut', stopping).catch(() => null);
    await expect.poll(async () => {
      const response = await state(stopping.jobId);
      return response.ok && (await response.json() as { step: string }).step === '剪辑片段';
    }, { interval: 15, timeout: 5000 }).toBe(true);
    await studio.close();
    closed = true;
    const last = await lastResponse;
    if (last) expect(last.status).toBe(409);
    expect(await readdir(exports)).toHaveLength(3);
    expect((await readFile(path.join(workspace, sourceRel))).equals(source)).toBe(true);
  } finally {
    if (!closed) await studio.close();
    await rm(root, { recursive: true, force: true });
  }
}, 45000);
