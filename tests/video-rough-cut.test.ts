import { execFile, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { prepareVideoRoughCut, readVideoEditProject, renderVideoEditList } from '../src/media/rough-cut.js';
import { proposeVideoRanges, readVideoCaptions, rebaseVideoCaptions } from '../src/media/video-timeline.js';

const run = promisify(execFile);
const caption = (start: number, end: number, text: string) => ({
  sourceStartMs: start,
  sourceEndMs: end,
  text,
});

describe('editable dialogue cuts', () => {
  it('retains source timecodes, a short breath and split captions after reordering', () => {
    const original =
      'WEBVTT\n\nchapter-1\n00:01.000 --> 00:01.500 position:30%\n<i>First</i>\n\n2\n00:01.800 --> 00:02.000\nStill first\n\n00:05.000 --> 00:05.800\nSecond';
    const cues = readVideoCaptions(original, 5800);
    expect(cues[0]).toEqual(caption(1000, 1500, 'First'));
    const ranges = proposeVideoRanges(cues, 5800);
    expect(ranges).toEqual([
      { sourceStartMs: 840, sourceEndMs: 2200 },
      { sourceStartMs: 4840, sourceEndMs: 5800 },
    ]);
    expect(rebaseVideoCaptions(cues, [ranges[1], { sourceStartMs: 1100, sourceEndMs: 1400 }])).toEqual([
      caption(160, 960, 'Second'),
      caption(960, 1260, 'First'),
    ]);
  });

  it.skipIf(
    spawnSync('ffprobe', ['-version']).status !== 0 || spawnSync('ffmpeg', ['-version']).status !== 0
  )(
    'imports a captioned movie without ASR, rerenders user-edited clips, and leaves originals intact',
    async () => {
      const root = await mkdtemp(path.join(os.tmpdir(), 'aimake-edit-list-'));
      try {
        const original = path.join(root, 'footage.mp4');
        const embedded = path.join(root, 'words.srt');
        const alternative = path.join(root, 'override.vtt');
        const outputDir = path.join(root, 'projects');
        await writeFile(
          embedded,
          '1\n00:00:00,400 --> 00:00:00,900\nBlue\n\n2\n00:00:03,400 --> 00:00:03,900\nRed\n'
        );
        await writeFile(alternative, 'WEBVTT\n\n00:00.400 --> 00:00.800\nAlternate title\n');
        await run('ffmpeg', [
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'color=blue:size=32x32:rate=25:duration=2',
          '-f',
          'lavfi',
          '-i',
          'color=red:size=32x32:rate=25:duration=2',
          '-i',
          embedded,
          '-filter_complex',
          '[0:v][1:v]concat=n=2:v=1:a=0[v]',
          '-map',
          '[v]',
          '-map',
          '2:s',
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-c:s',
          'mov_text',
          original,
        ]);
        const [auto, sidecar] = await Promise.all([
          prepareVideoRoughCut(original, { outputDir }),
          prepareVideoRoughCut(original, { outputDir, subtitles: alternative }),
        ]);
        expect(auto.transcriptSource).toBe('embedded');
        expect(auto.clipCount).toBe(2);
        expect(sidecar.transcriptSource).toBe('sidecar');
        expect(await readFile(sidecar.transcriptPath, 'utf8')).toContain('Alternate title');
        expect(auto.projectDir).not.toBe(sidecar.projectDir);
        const originalBytes = await readFile(original);
        expect(await readFile(auto.sourcePath)).toEqual(originalBytes);
        const before = await readFile(auto.cutPath);
        const list = JSON.parse(await readFile(auto.editListPath, 'utf8'));
        list.clips.reverse();
        await writeFile(auto.editListPath, JSON.stringify(list));
        const rerender = await renderVideoEditList(auto.editListPath, outputDir);
        const reopened = await readVideoEditProject(path.dirname(rerender.cutPath));
        expect(reopened.clips).toEqual(list.clips);
        expect(reopened.transcriptSource).toBe('embedded');
        expect((await readFile(rerender.subtitlesPath, 'utf8')).indexOf('Red')).toBeLessThan(
          (await readFile(rerender.subtitlesPath, 'utf8')).indexOf('Blue')
        );
        const { stdout: pixel } = await run(
          'ffmpeg',
          [
            '-v',
            'error',
            '-i',
            rerender.cutPath,
            '-vf',
            'scale=1:1',
            '-frames:v',
            '1',
            '-pix_fmt',
            'rgb24',
            '-f',
            'rawvideo',
            'pipe:1',
          ],
          { encoding: 'buffer' }
        );
        expect(pixel[0]).toBeGreaterThan(pixel[2] + 140);
        expect(await readFile(auto.cutPath)).toEqual(before);
        expect(await readFile(original)).toEqual(originalBytes);
        list.clips[0].sourceEndMs = 90000;
        await writeFile(auto.editListPath, JSON.stringify(list));
        await expect(renderVideoEditList(auto.editListPath, outputDir)).rejects.toThrow('原片范围');
        await expect(prepareVideoRoughCut('http://127.0.0.1/private', { outputDir })).rejects.toThrow(
          '公开网络'
        );
        expect((await readdir(outputDir)).some((name) => name.startsWith('.'))).toBe(false);
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    },
    30000
  );
});
