import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { replaceWithSystemNarration } from '../src/media/video-narration.js';
import { videoTool } from '../src/media/runtime.js';
import { systemVoiceAvailability } from '../src/speech/system-voice.js';

const run = promisify(execFile);

it('reports missing, overlapping and out-of-range narration cues before touching the video', async () => {
  const video = 'unused.mp4';
  const cue = { sourceStartMs: 900, sourceEndMs: 1800, text: 'First cue.' };
  await expect(replaceWithSystemNarration(video, [], 2000)).rejects.toThrow('添加字幕');
  await expect(replaceWithSystemNarration(video, [cue, { ...cue }], 2000)).rejects.toThrow('第 2 条旁白与上一条重叠');
  await expect(replaceWithSystemNarration(video, [cue], 1000)).rejects.toThrow('第 1 条');
});

it.runIf(process.platform === 'darwin')('replaces the original tone with timed bilingual speech while copying picture and subtitles', async (ctx) => {
  const voices = await Promise.all([systemVoiceAvailability('en'), systemVoiceAvailability('zh-CN')]);
  if (voices.some(voice => !voice.ready)) return ctx.skip();
  const temp = await mkdtemp(path.join(os.tmpdir(), 'aimake-video-voice-'));
  try {
    const ffmpeg = await videoTool('ffmpeg');
    const ffprobe = await videoTool('ffprobe');
    const source = path.join(temp, 'project.mp4');
    const srt = path.join(temp, 'source.srt');
    await writeFile(srt, '1\n00:00:00,500 --> 00:00:01,900\nHello world.\n\n2\n00:00:04,500 --> 00:00:06,200\n舞台亮了。\n');
    await run(ffmpeg, ['-nostdin', '-v', 'error', '-f', 'lavfi', '-i', 'color=blue:s=64x64:r=25:d=7',
      '-f', 'lavfi', '-i', 'sine=f=440:d=7', '-i', srt, '-map', '0:v', '-map', '1:a', '-map', '2:s',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-c:s', 'mov_text', source]);
    const streamHash = async (stream: string) =>
      (await run(ffmpeg, ['-v', 'error', '-i', source, '-map', stream, '-c', 'copy', '-f', 'hash', 'pipe:1'])).stdout;
    const videoBefore = await streamHash('0:v:0');
    const subtitlesBefore = await streamHash('0:s:0');
    const audioBefore = await streamHash('0:a:0');
    const before = await readFile(source);
    await expect(replaceWithSystemNarration(source, [
      { sourceStartMs: 0, sourceEndMs: 40, text: 'This whole sentence cannot possibly fit inside a single video frame.' },
    ], 7000)).rejects.toThrow('第 1 条旁白超出字幕时段');
    expect((await readFile(source)).equals(before)).toBe(true);
    expect((await readdir(temp)).filter(name => name.startsWith('.video-voice-'))).toEqual([]);
    const cancel = new AbortController();
    await expect(replaceWithSystemNarration(source, [
      { sourceStartMs: 500, sourceEndMs: 1900, text: 'Hello world.' },
      { sourceStartMs: 4500, sourceEndMs: 6200, text: '舞台亮了。' },
    ], 7000, undefined, cancel.signal, (_step, completed) => {
      if (completed === 1) cancel.abort();
    })).rejects.toMatchObject({ name: 'AbortError' });
    expect((await readFile(source)).equals(before)).toBe(true);
    expect((await readdir(temp)).filter(name => name.startsWith('.video-voice-'))).toEqual([]);
    await replaceWithSystemNarration(source, [
      { sourceStartMs: 500, sourceEndMs: 1900, text: 'Hello world.' },
      { sourceStartMs: 4500, sourceEndMs: 6200, text: '舞台亮了。' },
    ], 7000);
    expect(await streamHash('0:v:0')).toEqual(videoBefore);
    expect(await streamHash('0:s:0')).toEqual(subtitlesBefore);
    expect(await streamHash('0:a:0')).not.toEqual(audioBefore);
    const metadata = JSON.parse((await run(ffprobe, [
      '-v', 'error', '-show_streams', '-of', 'json', source,
    ])).stdout);
    const audio = metadata.streams.find((stream: { codec_type: string }) => stream.codec_type === 'audio');
    expect(audio.codec_name).toBe('aac');
    expect(Number(audio.duration)).toBeCloseTo(7, 1);
    const { stdout: pcm } = await run(ffmpeg, [
      '-v', 'error', '-i', source, '-map', '0:a:0', '-ac', '1', '-ar', '24000', '-f', 's16le', 'pipe:1',
    ], { encoding: 'buffer' });
    const peak = (fromMs: number, toMs: number) => {
      let maximum = 0;
      for (let i = fromMs * 48; i + 1 < toMs * 48; i += 2) maximum = Math.max(maximum, Math.abs(pcm.readInt16LE(i)));
      return maximum;
    };
    expect(peak(0, 350)).toBeLessThan(15);
    expect(peak(500, 1900)).toBeGreaterThan(500);
    expect(peak(2100, 4250)).toBeLessThan(15);
    expect(peak(4500, 6200)).toBeGreaterThan(500);
    expect(peak(6400, 6900)).toBeLessThan(15);
    expect((await readdir(temp)).filter(name => name.startsWith('.video-voice-'))).toEqual([]);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}, 45000);
