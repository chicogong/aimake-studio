import { mkdtemp, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SupportedLocale } from '../schema/types.js';
import { splitTtsText } from '../speech/providers.js';
import { SystemSpeechProvider } from '../speech/system-voice.js';
import { createPcmWavHeader, parsePcmWav } from '../speech/wav.js';
import { runMediaTool, videoTool, type VideoTaskControl } from './runtime.js';
import type { VideoCaption } from './video-timeline.js';

const sampleRate = 24000;
const bytesPerMs = sampleRate * 2 / 1000;
const maxTempo = 2;

function captionLocale(text: string): SupportedLocale {
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja';
  if (/\p{Script=Hangul}/u.test(text)) return 'ko';
  if (/\p{Script=Han}/u.test(text)) return 'zh-CN';
  if (/[¿¡ñáíóú]/i.test(text)) return 'es';
  return 'en';
}

// System voices append silence to each utterance. Keep a small margin around
// the actual waveform so fitting a caption does not accelerate its silent tail.
function trimPadding(pcm: Buffer): Buffer {
  let start = 0;
  let end = pcm.length;
  while (start < end && Math.abs(pcm.readInt16LE(start)) <= 2) start += 2;
  while (end > start && Math.abs(pcm.readInt16LE(end - 2)) <= 2) end -= 2;
  if (start === end) return pcm.subarray(0, 0);
  const margin = 15 * bytesPerMs;
  return pcm.subarray(Math.max(0, start - margin), Math.min(pcm.length, end + margin));
}

async function fitCaption(
  cue: VideoCaption,
  index: number,
  provider: SystemSpeechProvider,
  ffmpeg: string,
  temp: string,
  signal?: AbortSignal
): Promise<Buffer> {
  const slotBytes = (cue.sourceEndMs - cue.sourceStartMs) * bytesPerMs;
  const tooLong = () => new Error('第 ' + (index + 1) + ' 条旁白超出字幕时段。请延长时段或缩短这句文字。');
  const parts: Buffer[] = [];
  let bytes = 0;
  for (const text of splitTtsText(cue.text)) {
    const result = await provider.synthesize({
      text, sessionId: 'cue-' + index + '-' + parts.length, voiceType: 0,
      primaryLanguage: provider.provenance.locale.startsWith('zh') ? 1 : 2,
      codec: 'wav', sampleRate, enableSubtitles: false,
    }, signal);
    const wav = parsePcmWav(result.audio);
    if (wav.sampleRate !== sampleRate || wav.channels !== 1 || wav.bitsPerSample !== 16) {
      throw new Error('系统声音返回了不兼容的采样格式。');
    }
    const samples = trimPadding(wav.pcmData);
    parts.push(samples);
    bytes += samples.length;
    if (bytes > slotBytes * maxTempo) throw tooLong();
  }
  if (!bytes) throw new Error('第 ' + (index + 1) + ' 条字幕没有可朗读的内容。');
  const pcm = Buffer.concat(parts, bytes);
  if (bytes <= slotBytes) return pcm;

  // Pitch-preserving tempo adjustment. The small final silence allows the
  // time stretcher to flush its overlap window without cutting off the voice.
  const input = path.join(temp, 'cue.pcm');
  const output = path.join(temp, 'fit.pcm');
  await writeFile(input, Buffer.concat([pcm, Buffer.alloc(60 * bytesPerMs)]));
  let tempo = Math.min(maxTempo, (bytes / slotBytes) * 1.025);
  for (;;) {
    await runMediaTool(ffmpeg, [
      '-nostdin', '-y', '-v', 'error', '-f', 's16le', '-ar', String(sampleRate), '-ac', '1',
      '-i', input, '-af', 'atempo=' + tempo, '-f', 's16le', output,
    ], { timeout: 60000, signal });
    const fitted = trimPadding(await readFile(output));
    if (fitted.length && fitted.length <= slotBytes) return fitted;
    if (!fitted.length || tempo >= maxTempo) throw tooLong();
    tempo = Math.min(maxTempo, tempo * Math.max(1.05, fitted.length / slotBytes));
  }
}

/** The input cues already refer to the output timeline. Only a fully muxed
 * replacement is published; the original video and its subtitle track survive errors. */
export async function replaceWithSystemNarration(
  videoPath: string,
  outputCues: readonly VideoCaption[],
  durationMs: number,
  languageOrSignal?: SupportedLocale | AbortSignal,
  signal?: AbortSignal,
  onProgress?: VideoTaskControl['onProgress'],
  voiceCache?: VideoTaskControl['voiceCache']
): Promise<void> {
  const locale = typeof languageOrSignal === 'string' ? languageOrSignal : undefined;
  if (typeof languageOrSignal === 'object') signal = languageOrSignal;
  signal?.throwIfAborted();
  if (!Number.isSafeInteger(durationMs) || durationMs <= 0 || durationMs > 30 * 60 * 1000) {
    throw new Error('旁白需要 30 分钟以内的有效成片时间轴。');
  }
  if (!outputCues.length) throw new Error('请先给保留的片段添加字幕，再生成系统旁白。');
  let lastEnd = 0;
  for (const [index, cue] of outputCues.entries()) {
    if (!Number.isSafeInteger(cue.sourceStartMs) || !Number.isSafeInteger(cue.sourceEndMs)
      || cue.sourceStartMs < 0 || cue.sourceEndMs <= cue.sourceStartMs || cue.sourceEndMs > durationMs
      || !cue.text.trim()) throw new Error('请检查第 ' + (index + 1) + ' 条旁白的文字与成片时间。');
    if (cue.sourceStartMs < lastEnd) throw new Error('第 ' + (index + 1) + ' 条旁白与上一条重叠，请先调整字幕时间。');
    lastEnd = cue.sourceEndMs;
  }

  const ffmpeg = await videoTool('ffmpeg');
  const temp = await mkdtemp(path.join(path.dirname(videoPath), '.video-voice-'));
  try {
    const track = path.join(temp, 'narration.wav');
    const handle = await open(track, 'wx', 0o600);
    try {
      const dataBytes = durationMs * bytesPerMs;
      const header = createPcmWavHeader(dataBytes, sampleRate);
      await handle.writeFile(header);
      await handle.truncate(header.length + dataBytes);
      const providers = new Map<SupportedLocale, SystemSpeechProvider>();
      onProgress?.('合成旁白', 0, outputCues.length);
      for (const [index, cue] of outputCues.entries()) {
        signal?.throwIfAborted();
        const language = locale ?? captionLocale(cue.text);
        let provider = providers.get(language);
        if (!provider) {
          provider = await SystemSpeechProvider.forLocale(language, signal, voiceCache);
          providers.set(language, provider);
        }
        const pcm = await fitCaption(cue, index, provider, ffmpeg, temp, signal);
        const offset = header.length + cue.sourceStartMs * bytesPerMs;
        let written = 0;
        while (written < pcm.length) {
          const { bytesWritten } = await handle.write(pcm, written, pcm.length - written, offset + written);
          if (!bytesWritten) throw new Error('旁白音轨写入中断。');
          written += bytesWritten;
        }
        onProgress?.('合成旁白', index + 1, outputCues.length);
      }
    } finally {
      await handle.close();
    }

    onProgress?.('封装旁白音轨');
    signal?.throwIfAborted();
    const replacement = path.join(temp, 'narrated.mp4');
    await runMediaTool(ffmpeg, [
      '-nostdin', '-v', 'error', '-i', videoPath, '-i', track,
      '-map', '0:v:0', '-map', '1:a:0', '-map', '0:s?', '-c:v', 'copy', '-c:s', 'copy',
      '-c:a', 'aac', '-ar', '48000', '-b:a', '96k', '-movflags', '+faststart', replacement,
    ], { timeout: 300000, signal });
    signal?.throwIfAborted();
    await rename(replacement, videoPath);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
