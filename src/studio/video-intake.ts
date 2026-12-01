import type { IncomingMessage } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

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
    const output = await fs.open(target, 'wx', 0o600);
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
    return target;
  } catch (error) {
    await fs.rm(folder, { recursive: true, force: true });
    throw error;
  }
}
