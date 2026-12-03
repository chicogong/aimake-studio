import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, symlink, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import { runMediaTool } from '../src/media/runtime.js';
import { describe, expect, it } from 'vitest';
import { prepareVideoRoughCut, readVideoEditProject, saveVideoEditVersion } from '../src/media/rough-cut.js';
import { verifyVideoEditChanges, type VideoEditChanges } from '../src/media/video-edit-project.js';

const run = promisify(execFile);
const clip = (sourceStartMs: number, sourceEndMs: number) => ({ sourceStartMs, sourceEndMs });
const cue = (sourceStartMs: number, sourceEndMs: number, text: string) => ({ sourceStartMs, sourceEndMs, text });

async function digests(folder: string) {
  const hashes: Record<string, string> = {};
  for (const name of await readdir(folder)) {
    hashes[name] = createHash('sha256').update(await readFile(path.join(folder, name))).digest('hex');
  }
  return hashes;
}

function streams(file: string) {
  return run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', file]);
}

describe('versioned video editing', () => {
  it('validates source timecodes, caption text and audio settings', () => {
    const original: VideoEditChanges = {
      revision: 'a'.repeat(64), clips: [clip(300, 800), clip(0, 100)],
      captions: [cue(10, 130, 'Line A\nLine B')], audioMode: 'muted',
    };
    expect(() => verifyVideoEditChanges(original, 1000)).not.toThrow();
    for (const invalid of [
      { clips: [clip(1, 0)] }, { clips: [clip(300, 330)] }, { clips: [] },
      { captions: [cue(400, 500, 'A'), cue(200, 300, 'B')] },
      { captions: [cue(0, 1200, 'A')] }, { captions: [cue(0, 100, '')] },
      { captions: [cue(0, 100, 'A\n\nB')] }, { captions: [cue(0, 100, 'A\x00')] },
      { audioMode: 'tone' },
    ]) {
      expect(() => verifyVideoEditChanges({ ...original, ...invalid } as VideoEditChanges, 1000)).toThrow();
    }
  });

  it.skipIf(spawnSync('ffprobe', ['-version']).status !== 0 || spawnSync('ffmpeg', ['-version']).status !== 0)(
    'publishes re-openable parallel variants, corrects literal captions, and preserves the base on conflicts',
    async () => {
      const root = await mkdtemp(path.join(os.tmpdir(), 'aimake-video-versions-'));
      try {
        const movie = path.join(root, '蓝红两幕.mp4');
        const subtitles = path.join(root, 'input.srt');
        const outputDir = path.join(root, 'projects');
        await run('ffmpeg', [
          '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=64x48:r=25:d=4',
          '-f', 'lavfi', '-i', 'sine=frequency=310:duration=4', '-c:v', 'libx264', '-c:a', 'aac',
          '-pix_fmt', 'yuv420p', movie,
        ]);
        await writeFile(subtitles, '1\n00:00:00,250 --> 00:00:01,100\nFirst\n\n2\n00:00:02,660 --> 00:00:03,320\nSecond\n');
        const first = await prepareVideoRoughCut(movie, { outputDir, subtitles });
        // Old project manifests predate human-readable source names and track choices.
        const legacy = JSON.parse(await readFile(first.editListPath, 'utf8'));
        delete legacy.sourceName;
        await writeFile(first.editListPath, JSON.stringify(legacy));
        const base = await readVideoEditProject(first.projectDir);
        expect(base.audioMode).toBe('original');
        expect(base.sourceName).toBe('视频');
        const before = await digests(first.projectDir);
        const changes: VideoEditChanges = {
          revision: base.revision,
          clips: [clip(2400, 3500), clip(0, 1400)],
          captions: [cue(250, 1100, 'First &amp; <literal>'), cue(2660, 3320, '第二幕')],
          audioMode: 'muted',
        };
        const [silent, original] = await Promise.all([
          saveVideoEditVersion(first.projectDir, changes, outputDir),
          saveVideoEditVersion(first.projectDir, { ...changes, audioMode: 'original' }, outputDir),
        ]);
        expect(silent.projectDir).not.toBe(original.projectDir);
        const revised = await readVideoEditProject(silent.projectDir);
        expect(revised.revision).not.toBe(base.revision);
        expect(revised.audioMode).toBe('muted');
        expect(revised.clips).toEqual(changes.clips);
        expect(revised.captions).toEqual(changes.captions);
        expect(silent.cutDurationMs).toBe(2500);
        const srt = await readFile(silent.subtitlesPath, 'utf8');
        expect(srt).toContain('00:00:00,260 --> 00:00:00,920\n第二幕');
        expect(srt).toContain('00:00:01,350 --> 00:00:02,200\nFirst');
        expect((await streams(silent.cutPath)).stdout).not.toContain('audio');
        expect((await streams(original.cutPath)).stdout).toContain('audio');
        expect((await stat(silent.sourcePath)).ino).not.toBe((await stat(first.sourcePath)).ino);

        const reopened = await saveVideoEditVersion(silent.projectDir, {
          ...revised, clips: [clip(0, 1400)], audioMode: 'original',
        }, outputDir);
        expect((await streams(reopened.cutPath)).stdout).toContain('audio');
        expect(await digests(first.projectDir)).toEqual(before);
        expect((await digests(silent.projectDir))['source.media']).toBe(before['source.media']);

        const versions = await readdir(outputDir);
        const cancelEdit = new AbortController();
        const steps: string[] = [];
        await expect(saveVideoEditVersion(first.projectDir, changes, outputDir, {
          signal: cancelEdit.signal,
          onProgress(step, completed, total) {
            steps.push(step);
            if (step === '剪辑片段' && completed === 1 && total === 2) cancelEdit.abort();
          },
        })).rejects.toMatchObject({ name: 'AbortError' });
        expect(steps).toContain('复制原片并核对版本');
        expect((await readdir(outputDir)).sort()).toEqual([...versions].sort());

        const cancelImport = new AbortController();
        await expect(prepareVideoRoughCut(movie, {
          outputDir, subtitles, signal: cancelImport.signal,
          onProgress(step) { if (step === '读取字幕') cancelImport.abort(); },
        })).rejects.toMatchObject({ name: 'AbortError' });
        expect((await readdir(outputDir)).sort()).toEqual([...versions].sort());
        expect(await digests(first.projectDir)).toEqual(before);
        await writeFile(first.transcriptPath, (await readFile(first.transcriptPath, 'utf8')).replace('First', 'Edited outside'));
        await expect(saveVideoEditVersion(first.projectDir, changes, outputDir)).rejects.toMatchObject({ code: 'VIDEO_EDIT_CONFLICT' });
        await writeFile(first.editListPath, '{');
        await expect(saveVideoEditVersion(first.projectDir, changes, outputDir)).rejects.toMatchObject({ code: 'VIDEO_EDIT_CONFLICT' });
        expect((await readdir(outputDir)).sort()).toEqual(versions.sort());
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    30_000
  );

  it.skipIf(process.platform === 'win32')('finishes cancellation after an unresponsive media process has exited', async () => {
    const temp = await mkdtemp(path.join(os.tmpdir(), 'aimake-video-child-'));
    const marker = path.join(temp, 'started');
    const stop = new AbortController();
    let operation: Promise<unknown> | undefined;
    try {
      operation = runMediaTool(process.execPath, ['-e', [
        "process.on('SIGTERM', () => {});",
        "require('node:fs').writeFileSync(process.argv[1], String(process.pid));",
        'setInterval(() => {}, 1000);',
      ].join('\n'), marker], { timeout: 10_000, signal: stop.signal });
      const expected = expect(operation).rejects.toMatchObject({ name: 'AbortError' });
      let pid = 0;
      for (let i = 0; i < 100 && !pid; i++) {
        await sleep(15);
        pid = Number(await readFile(marker, 'utf8').catch(() => '0'));
      }
      expect(pid).toBeGreaterThan(0);
      stop.abort();
      await expected;
      expect(() => process.kill(pid, 0)).toThrow();
    } finally {
      stop.abort();
      await operation?.catch(() => undefined);
      await rm(temp, { recursive: true, force: true });
    }
  });

  it('refuses symlink projects and symlinked inputs', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'aimake-video-edit-paths-'));
    try {
      const dir = path.join(root, 'video-old');
      await mkdir(dir);
      const files: Record<string, string> = {
        'edit-list.json': JSON.stringify({ version: 1, sourceDurationMs: 100, transcriptSource: 'sidecar', clips: [clip(0, 100)] }),
        'transcript.srt': '1\n00:00:00,000 --> 00:00:00,100\nSample\n',
        'source.media': 'Just testing the snapshot reader',
      };
      for (const [name, value] of Object.entries(files)) await writeFile(path.join(dir, name), value);
      const shortcut = path.join(root, 'project-alias');
      await symlink(dir, shortcut);
      await expect(readVideoEditProject(shortcut)).rejects.toThrow('工程目录');
      for (const [name, value] of Object.entries(files)) {
        const outside = path.join(root, 'outside-' + name);
        const inside = path.join(dir, name);
        await writeFile(outside, value);
        await unlink(inside);
        await symlink(outside, inside);
        await expect(readVideoEditProject(dir)).rejects.toThrow('普通文件');
        await unlink(inside);
        await writeFile(inside, value);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
