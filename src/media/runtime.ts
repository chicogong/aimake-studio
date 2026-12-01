import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { resolveWorkingFfmpegBinary } from '../renderer/exporter-media.js';

export const runMediaTool = promisify(execFile);

export async function videoTool(name: 'ffmpeg' | 'ffprobe' | 'whisper-cli'): Promise<string> {
  if (name === 'ffmpeg') {
    try {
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
      throw new Error('指定的 whisper.cpp 模型无效，请选择已下载的完整模型文件。');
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
