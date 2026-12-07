import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { SupportedLocale } from '../schema/types.js';
import { runMediaTool } from '../media/runtime.js';
import { AimakeError, sha256Hex } from './foundation.js';
import type { SpeechProvider, SpeechRequest, SpeechResult } from './providers.js';
import { parsePcmWav } from './wav.js';

const say = '/usr/bin/say';
const languageVoices: Record<SupportedLocale, [string, string]> = {
  'zh-CN': ['zh_CN', 'Tingting'],
  'zh-TW': ['zh_TW', 'Meijia'],
  en: ['en_US', 'Samantha'],
  es: ['es_ES', 'Mónica'],
  ja: ['ja_JP', 'Kyoko'],
  ko: ['ko_KR', 'Yuna'],
};

export function selectSystemVoice(list: string, locale: SupportedLocale): string | undefined {
  const [region, preferred] = languageVoices[locale];
  const voices = list.split(/\r?\n/).flatMap(line => {
    const match = /^(.+?)\s+([a-z]{2,3}_[A-Z]{2})\s+#/.exec(line);
    return match ? [{ name: match[1].trim(), region: match[2] }] : [];
  });
  const exact = voices.filter(voice => voice.region === region);
  return (exact.find(voice => voice.name === preferred || voice.name.startsWith(preferred + ' ('))
    ?? exact[0]
    ?? (locale.startsWith('zh') ? undefined : voices.find(voice => voice.region.startsWith(region.slice(0, 3)))))?.name;
}

type Availability = { ready: true; voice: string } | { ready: false; hint: string };

export async function systemVoiceAvailability(locale: SupportedLocale, signal?: AbortSignal): Promise<Availability> {
  if (process.platform !== 'darwin') return { ready: false, hint: '系统配音目前支持 macOS。' };
  try {
    const { stdout } = await runMediaTool(say, ['-v', '?'], { timeout: 8000, signal });
    const voice = selectSystemVoice(stdout, locale);
    return voice ? { ready: true, voice } : { ready: false, hint: '请在 macOS 系统设置的辅助功能中添加 ' + locale + ' 朗读声音。' };
  } catch {
    signal?.throwIfAborted();
    return { ready: false, hint: '系统语音服务暂时不可用，请检查 macOS 的朗读声音。' };
  }
}

/** Keep recently rendered audio in this Studio workspace session. */
export class SystemVoiceCache {
  private readonly entries = new Map<string, Buffer>();
  private bytes = 0;

  constructor(private readonly maxBytes = 16 * 1024 * 1024) {}

  get(key: string): Buffer | undefined {
    const audio = this.entries.get(key);
    if (!audio) return undefined;
    this.entries.delete(key);
    this.entries.set(key, audio);
    return Buffer.from(audio);
  }

  store(key: string, audio: Buffer): void {
    if (audio.length > this.maxBytes || this.entries.has(key)) return;
    while (this.bytes + audio.length > this.maxBytes) {
      const oldest = this.entries.entries().next().value;
      if (!oldest) break;
      this.entries.delete(oldest[0]);
      this.bytes -= oldest[1].length;
    }
    this.entries.set(key, Buffer.from(audio));
    this.bytes += audio.length;
  }
}

export class SystemSpeechProvider implements SpeechProvider {
  readonly providerId: string;
  readonly provenance;
  readonly chunks = { synthesized: 0, reused: 0 };

  private constructor(readonly voice: string, locale: SupportedLocale, private readonly cache?: SystemVoiceCache) {
    this.providerId = 'macos-say-' + sha256Hex(voice).slice(0, 12);
    this.provenance = { kind: 'system-voice' as const, generator: 'macos-say' as const, voice, locale };
  }

  static async forLocale(locale: SupportedLocale, signal?: AbortSignal, cache?: SystemVoiceCache): Promise<SystemSpeechProvider> {
    const availability = await systemVoiceAvailability(locale, signal);
    if (!availability.ready) throw new AimakeError('SYSTEM_VOICE_UNAVAILABLE', availability.hint);
    return new SystemSpeechProvider(availability.voice, locale, cache);
  }

  async synthesize(request: SpeechRequest, signal?: AbortSignal): Promise<SpeechResult> {
    signal?.throwIfAborted();
    if (request.codec !== 'wav') throw new AimakeError('SPEECH_CODEC_UNSUPPORTED', '系统配音支持 WAV 格式。');
    const key = this.cache && sha256Hex(JSON.stringify([this.voice, this.provenance.locale, request.sampleRate, request.text]));
    const cached = key && this.cache?.get(key);
    if (cached) {
      this.chunks.reused++;
      return { audio: cached, sessionId: request.sessionId, requestId: 'say-' + sha256Hex(cached), subtitles: [] };
    }
    const directory = await mkdtemp(join(tmpdir(), 'aimake-voice-'));
    const input = join(directory, 'narration.txt');
    const output = join(directory, 'narration.wav');
    try {
      // Plain narration may contain bracketed editorial notes. Keep them out of the system
      // synthesizer's embedded [[command]] language (including rate, pause and voice changes).
      const text = request.text.replaceAll('[[', '［［').replaceAll(']]', '］］');
      await writeFile(input, text, { mode: 0o600 });
      try {
        await runMediaTool(say, ['-v', this.voice, '--file-format=WAVE', '--data-format=LEI16@' + request.sampleRate,
          '-o', output, '-f', input], { timeout: 60_000, signal });
      } catch {
        signal?.throwIfAborted();
        throw new AimakeError('SYSTEM_VOICE_FAILED', '系统声音合成失败，请在 macOS 设置中试听并检查所选声音。');
      }
      const audio = await readFile(output);
      const wav = parsePcmWav(audio);
      if (!wav.durationMs || !wav.pcmData.some(byte => byte !== 0)) {
        throw new AimakeError('SYSTEM_VOICE_EMPTY', '系统声音返回了空白音轨。');
      }
      signal?.throwIfAborted();
      if (key) this.cache?.store(key, audio);
      this.chunks.synthesized++;
      return { audio, sessionId: request.sessionId, requestId: 'say-' + sha256Hex(audio), subtitles: [] };
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}
