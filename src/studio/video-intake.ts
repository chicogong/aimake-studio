import type { IncomingMessage } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

export const MAX_VIDEO_UPLOAD = 300 * 1024 * 1024;
const videoName = /^[^/\\\x00-\x1f]{1,170}\.(?:mp4|mov|m4v|webm|mkv|avi)$/i;

export function isIntakeVideoName(name: string): boolean {
  return videoName.test(name) && !name.startsWith('.');
}

/** Keep the original under a unique directory. Partial requests leave no input behind. */
export async function storeVideoUpload(request: IncomingMessage, parent: string, filename: string): Promise<string> {
  const folder = await fs.mkdtemp(path.join(parent, 'upload-'));
  const target = path.join(folder, filename);
  try {
    const pending = path.join(folder, '.uploading');
    const output = await fs.open(pending, 'wx', 0o600);
    try {
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > MAX_VIDEO_UPLOAD) throw new RangeError('视频文件超过 300 MiB');
        await output.writeFile(chunk);
      }
      if (size === 0) throw new Error('请选择有内容的视频文件');
    } finally {
      await output.close();
    }
    await fs.rename(pending, target);
    return target;
  } catch (error) {
    await fs.rm(folder, { recursive: true, force: true });
    throw error;
  }
}

/** Rough-cut projects keep their original bytes under a stable, extensionless name. */
export async function sourceVideoContentType(file: string): Promise<string> {
  const handle = await fs.open(file, 'r');
  try {
    const header = Buffer.alloc(4096);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const data = header.subarray(0, bytesRead);
    if (data.toString('ascii', 4, 8) === 'ftyp') {
      return data.toString('ascii', 8, 12) === 'qt  ' ? 'video/quicktime' : 'video/mp4';
    }
    if (data.length >= 4 && data.readUInt32BE(0) === 0x1a45dfa3) {
      return data.includes(Buffer.from('webm')) ? 'video/webm' : 'video/x-matroska';
    }
    if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'AVI ') return 'video/x-msvideo';
    return 'application/octet-stream';
  } finally {
    await handle.close();
  }
}

export async function listImportedVideos(workspace: string) {
  const base = path.join(await fs.realpath(workspace), 'raw', 'video');
  const sources: { rel: string; name: string; modifiedAt: string; bytes: number }[] = [];
  if (await fs.realpath(base).catch(() => null) !== base) return sources;
  async function scan(dir: string) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const file = path.join(dir, entry.name);
      if (dir === base && entry.isDirectory() && entry.name.startsWith('upload-')) {
        await scan(file);
      } else if (entry.isFile() && isIntakeVideoName(entry.name)) {
        const stat = await fs.lstat(file).catch(() => undefined);
        if (stat?.isFile()) sources.push({ name: entry.name, rel: 'raw/video/' + path.relative(base, file).split(path.sep).join('/'),
          modifiedAt: stat.mtime.toISOString(), bytes: stat.size });
      }
    }
  }
  await scan(base);
  return sources.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt) || a.rel.localeCompare(b.rel));
}

/** Expose the saved SRT as a browser track, including projects made before WebVTT previews. */
export function videoCaptionTrack(file: string) {
  return Readable.from((async function* () {
    yield 'WEBVTT\n\n';
    const input = await fs.open(file, 'r');
    try {
      let lineInCue = 0;
      for await (const line of input.readLines()) {
        const text = lineInCue < 2
          ? line.replace(/^((?:\d+:)?\d{2}:\d{2})[.,](\d{3})\s+-->\s+((?:\d+:)?\d{2}:\d{2})[.,](\d{3})/, '$1.$2 --> $3.$4')
          : line;
        yield text + '\n';
        lineInCue = line.trim() ? lineInCue + 1 : 0;
      }
    } finally {
      await input.close();
    }
  })());
}
