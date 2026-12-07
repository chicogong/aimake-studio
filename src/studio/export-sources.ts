import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ensureChildDirectory } from '../speech/foundation.js';

function recordName(workspace: string, artifact: string): string {
  const relative = path.relative(workspace, artifact).split(path.sep).join('/');
  return createHash('sha256').update(relative).digest('hex') + '.json';
}

async function contentHash(file: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

export async function readExportSource(workspace: string, artifact: string): Promise<string | null> {
  const root = await fs.realpath(workspace);
  const file = path.join(root, '.aimake', 'export-sources', recordName(root, artifact));
  try {
    if (await fs.realpath(file) !== file || !(await fs.lstat(file)).isFile()) return null;
    const record = JSON.parse(await fs.readFile(file, 'utf8'));
    if (typeof record?.deckRel !== 'string' || !record.deckRel.endsWith('.deck.md')) return null;
    const info = await fs.stat(artifact);
    if (record.size !== info.size) return null;
    if (record.mtimeMs === info.mtimeMs && record.ctimeMs === info.ctimeMs) return record.deckRel;
    if (record.hash !== await contentHash(artifact)) return null;
    return record.deckRel;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function writeExportSource(workspace: string, artifact: string, deckRel: string): Promise<void> {
  const root = await fs.realpath(workspace);
  const directory = await ensureChildDirectory(root, '.aimake', 'export-sources');
  const file = path.join(directory, recordName(root, artifact));
  const { size, mtimeMs, ctimeMs } = await fs.stat(artifact);
  const record = { deckRel, size, mtimeMs, ctimeMs, hash: await contentHash(artifact) };
  const pending = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(pending, JSON.stringify(record), { flag: 'wx', mode: 0o600 });
    await fs.rename(pending, file);
  } finally {
    await fs.rm(pending, { force: true });
  }
}
