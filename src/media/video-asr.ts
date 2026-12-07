import { setImmediate as yieldToEvents } from 'node:timers/promises';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createPcmWavHeader, parsePcmWav } from '../speech/wav.js';
import { readVideoCaptions, type VideoCaption, type VideoRange } from './video-timeline.js';

import { locateWhisperModel, reportVideoProgress, runMediaTool, videoTool, type VideoTaskControl } from './runtime.js';

const hz = 16000;

async function activeAudioRegions(pcm: Buffer, signal?: AbortSignal): Promise<VideoRange[]> {
  // A 20 ms energy gate separates conspicuous pauses before recognition. Reject
  // stationary signals such as a calibration tone or continuous white noise.
  const frameSamples = hz / 50;
  const regions: VideoRange[] = [];
  let first = -1,
    last = -1,
    count = 0,
    sum = 0,
    squares = 0;
  function flush() {
    if (count >= 6) {
      const mean = sum / count;
      const relativeVariation = Math.sqrt(Math.max(0, squares / count - mean * mean)) / mean;
      if (relativeVariation > 0.08) {
        regions.push({
          sourceStartMs: Math.max(0, first * 20 - 100),
          sourceEndMs: Math.min(Math.floor((pcm.length / 2 / hz) * 1000), (last + 1) * 20 + 160),
        });
      }
    }
    first = -1;
    last = -1;
    count = 0;
    sum = 0;
    squares = 0;
  }
  for (
    let offset = 0, frame = 0;
    offset + frameSamples * 2 <= pcm.length;
    offset += frameSamples * 2, frame++
  ) {
    if (frame % 500 === 0 && signal) {
      await yieldToEvents(undefined, { signal });
    }
    let energy = 0;
    for (let n = 0; n < frameSamples; n++) energy += pcm.readInt16LE(offset + n * 2) ** 2;
    const rms = Math.sqrt(energy / frameSamples);
    if (rms > 150) {
      if (first < 0) first = frame;
      last = frame;
      count++;
      sum += rms;
      squares += rms * rms;
    } else if (last >= 0 && frame - last >= 50) flush();
  }
  flush();
  return regions;
}

export async function transcribeVideo(
  ffmpeg: string,
  source: string,
  tempDir: string,
  model: string | undefined,
  language: string,
  control: VideoTaskControl = {}
): Promise<VideoCaption[]> {
  const { signal } = control;
  reportVideoProgress(control, '提取原声音频');
  const modelPath = await locateWhisperModel(model);
  if (!/^(?:auto|[a-z]{2,3})$/i.test(language))
    throw new Error('请选择 auto 或有效语言代码，例如 zh 或 en。');
  const wav = path.join(tempDir, 'source.wav');
  await runMediaTool(
    ffmpeg,
    [
      '-nostdin',
      '-v',
      'error',
      '-protocol_whitelist',
      'file',
      '-i',
      source,
      '-map',
      '0:a:0',
      '-af',
      'aresample=16000:async=1:first_pts=0',
      '-ar',
      String(hz),
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      wav,
    ],
    { timeout: 180_000, signal }
  );
  const { pcmData } = parsePcmWav(await readFile(wav, { signal }));
  const regions = await activeAudioRegions(pcmData, signal);
  if (!regions.length) return [];
  if (regions.length > 600) throw new Error('检测到过多语音片段，请先按章节拆分视频。');
  const files: string[] = [];
  for (const [i, range] of regions.entries()) {
    const clip = pcmData.subarray(range.sourceStartMs * 32, range.sourceEndMs * 32);
    const name = path.join(tempDir, 'speech-' + i + '.wav');
    await writeFile(name, Buffer.concat([createPcmWavHeader(clip.length, hz), clip]), { signal });
    files.push(name);
  }
  reportVideoProgress(control, '识别人声');
  try {
    await runMediaTool(
      await videoTool('whisper-cli'),
      ['-ng', '-m', modelPath, '-l', language, '-sns', '-np', '-osrt', ...files],
      { timeout: 900_000, maxBuffer: 8 * 1024 * 1024, signal }
    );
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      throw new Error('请先安装 whisper.cpp 并使 whisper-cli 在 PATH 中可见，或选用外挂字幕。');
    throw e;
  }
  const result: VideoCaption[] = [];
  for (const [i, file] of files.entries()) {
    const { sourceStartMs, sourceEndMs } = regions[i];
    const cues = readVideoCaptions(await readFile(file + '.srt', { encoding: 'utf8', signal }), sourceEndMs - sourceStartMs);
    for (const c of cues) {
      if (/^\s*(?:\[[^\]]*\]|\([^)]*\)|[♪♫\s]*)\s*$/.test(c.text)) continue;
      result.push({
        sourceStartMs: sourceStartMs + c.sourceStartMs,
        sourceEndMs: sourceStartMs + c.sourceEndMs,
        text: c.text,
      });
    }
  }
  return result;
}
