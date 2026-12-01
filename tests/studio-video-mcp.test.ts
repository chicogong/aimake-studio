import { afterEach, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { resolveWorkingFfmpegBinary } from '../src/renderer/exporter-media.js';
import { initWorkspace } from '../src/workspace/index.js';

const run = promisify(execFile);
let root: string;
let studio: Awaited<ReturnType<typeof startStudioServer>>;

afterEach(async () => {
  await studio?.close();
  if (root) await fs.rm(root, { recursive: true, force: true });
});

async function post(route: string, data: Record<string, unknown>) {
  return fetch(studio.url + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
}

async function mcp(name: string, args: Record<string, unknown>) {
  const reply = await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
  const result = reply?.result as { isError?: boolean; content: { text: string }[] };
  if (result.isError) throw new Error(result.content[0].text);
  return JSON.parse(result.content[0].text);
}

it('lets a local AI host return a separate editable video while retaining a human draft', async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-mcp-video-'));
  const workspaceDir = path.join(root, 'workspace');
  const registryPath = path.join(root, 'recent.json');
  await initWorkspace(workspaceDir, { starter: 'blank', registryPath, registerRecent: false });
  studio = await startStudioServer({ workspaceDir, deckPath: workspaceDir, registryPath });
  const sourceRel = 'raw/video/test.mp4';
  const input = path.join(workspaceDir, sourceRel);
  await fs.mkdir(path.dirname(input), { recursive: true });
  await run(await resolveWorkingFfmpegBinary(), [
    '-v', 'error', '-f', 'lavfi', '-i', 'color=size=64x48:rate=25:duration=2.8',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', input,
  ]);
  const caption = '1\n00:00:00,200 --> 00:00:00,500\nOne\n\n2\n00:00:02,000 --> 00:00:02,500\nTwo\n';
  const initial = await post('/api/video/rough-cut', { workspaceDir, sourceRel, subtitleExt: 'srt', subtitles: caption });
  expect(initial.status).toBe(200);
  const { project } = await initial.json();
  const ref = { workspaceDir, project };
  const listed = await handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const tools = (listed?.result as { tools: { name: string; annotations?: { readOnlyHint: boolean } }[] }).tools;
  expect(tools.find(tool => tool.name === 'aimake_video_project')?.annotations?.readOnlyHint).toBe(true);
  expect(tools.find(tool => tool.name === 'aimake_video_save_version')?.annotations?.readOnlyHint).toBe(false);
  const before = await mcp('aimake_video_project', ref);
  expect(before.clips).toHaveLength(2);
  expect(before.workspaceFiles.transcript).toBe('exports/video-cuts/' + project + '/transcript.srt');
  const draft = { workspaceDir, project, scope: 'video', version: null, baseHash: before.revision, value: 'unsaved human edit' };
  expect((await post('/api/markdown/draft', draft)).status).toBe(200);
  expect((await post('/api/markdown/draft', draft)).status).toBe(409);
  expect(await mcp('aimake_video_project', ref)).not.toHaveProperty('draft');

  const edits = { ...ref, revision: before.revision, captions: before.captions, clips: [...before.clips].reverse(), audioMode: 'muted' };
  const created = await mcp('aimake_video_save_version', edits);
  expect(created.project).not.toBe(project);
  const after = await mcp('aimake_video_project', { workspaceDir, project: created.project });
  expect(after.clips).toEqual(edits.clips);
  expect(after.audioMode).toBe('muted');
  const opened = await fetch(studio.url + '/api/video/edit-project?' + new URLSearchParams({ workspace: workspaceDir, project }));
  const original = await opened.json();
  expect(original.sourceType).toBe('video/mp4');
  const seek = await fetch(new URL(original.sourceVideo, studio.url), { headers: { Range: 'bytes=0-15' } });
  expect(seek.status).toBe(206);
  expect(seek.headers.get('content-type')).toBe('video/mp4');
  expect((await seek.arrayBuffer()).byteLength).toBe(16);
  expect(original.clips).toEqual(before.clips);
  expect(original.draft.value).toBe(draft.value);
  expect((await post('/api/video/edit-project', { ...edits, revision: '0'.repeat(64) })).status).toBe(409);
  expect((await post('/api/video/edit-project', { ...edits, workspaceDir: root })).status).toBe(409);
  expect((await fs.readdir(path.join(workspaceDir, 'exports/video-cuts'))).sort()).toEqual([project, created.project].sort());
}, 30000);
