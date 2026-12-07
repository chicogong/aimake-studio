import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { SystemVoiceCache } from '../speech/system-voice.js';

export interface VideoTaskControl {
  signal?: AbortSignal;
  voiceCache?: SystemVoiceCache;
  onProgress?: (step: string, completed?: number, total?: number) => void;
}

export function reportVideoProgress(control: VideoTaskControl, step: string, completed?: number, total?: number): void {
  control.signal?.throwIfAborted();
  control.onProgress?.(step, completed, total);
  control.signal?.throwIfAborted();
}

const execute = promisify(execFile);

export async function runMediaTool(
  binary: string,
  args: string[],
  options: { timeout: number; maxBuffer?: number; signal?: AbortSignal }
) {
  const { signal } = options;
  signal?.throwIfAborted();
  const task = execute(binary, args, { ...options, encoding: 'utf8' });
  const closed = new Promise<void>(resolve => task.child.once('close', () => resolve()));
  try {
    return await task;
  } catch (error) {
    if (signal?.aborted) {
      // Wait for the encoder to release its output before deleting the staging directory.
      const kill = setTimeout(() => task.child.kill('SIGKILL'), 1000);
      kill.unref();
      try {
        await closed;
      } finally {
        clearTimeout(kill);
      }
      signal.throwIfAborted();
    }
    throw error;
  }
}

export async function videoTool(name: 'ffmpeg' | 'ffprobe' | 'whisper-cli'): Promise<string> {
  if (name === 'ffmpeg') {
    try {
      const { resolveWorkingFfmpegBinary } = await import('../renderer/exporter-media.js');
      return await resolveWorkingFfmpegBinary();
    } catch (error) {
      if (process.platform !== 'darwin') throw error;
    }
  }
  if (process.platform === 'darwin') {
    const dirs = new Set([
      ...(process.env.PATH ?? '').split(path.delimiter).filter(Boolean),
      '/opt/homebrew/bin',
      '/usr/local/bin',
    ]);
    for (const dir of dirs) {
      const binary = path.join(dir, name);
      if (
        await access(binary, constants.X_OK).then(
          () => true,
          () => false
        )
      )
        return binary;
    }
  }
  return name;
}

export async function locateWhisperModel(
  explicit: string | undefined,
  directory = path.join(os.homedir(), '.aimake', 'models', 'whisper')
): Promise<string> {
  const configured = explicit ?? process.env.AIMAKE_WHISPER_MODEL;
  if (configured !== undefined) {
    const info = await stat(configured).catch(() => undefined);
    if (!info?.isFile() || info.size < 1024 * 1024)
      throw new Error('指定的 whisper.cpp 模型无效。可给这段原片补充 SRT/VTT 字幕继续粗剪，或选择已下载的完整模型文件。');
    return path.resolve(configured);
  }
  for (const size of ['small', 'base', 'tiny']) {
    for (const quantization of ['', '-q8_0', '-q5_1']) {
      const candidate = path.join(directory, 'ggml-' + size + quantization + '.bin');
      const info = await stat(candidate).catch(() => undefined);
      if (info?.isFile() && info.size >= 1024 * 1024) return candidate;
    }
  }
  throw new Error(
    '该素材没有可读字幕。可选外挂 SRT/VTT，或将多语言 whisper.cpp 权重放入 ~/.aimake/models/whisper/，也可用 --model 或 AIMAKE_WHISPER_MODEL 指定。'
  );
}
