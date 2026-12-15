import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface MarkdownDraft {
  version: string;
  baseHash: string;
  value: string;
}

async function draftFile(workspaceDir: string, deckRel: string, create: boolean): Promise<string> {
  let dir = workspaceDir;
  for (const segment of ['.aimake', 'markdown-drafts']) {
    dir = path.join(dir, segment);
    if (create) await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    if (!(await fs.lstat(dir)).isDirectory()) throw new Error('草稿目录必须位于当前工作区。');
  }
  const key = createHash('sha256').update(deckRel).digest('hex');
  return path.join(dir, key + '.json');
}

export async function readMarkdownDraft(workspaceDir: string, deckRel: string): Promise<MarkdownDraft | null> {
  try {
    const file = await draftFile(workspaceDir, deckRel, false);
    if (!(await fs.lstat(file)).isFile()) return null;
    const stored = JSON.parse(await fs.readFile(file, 'utf8'));
    return stored && typeof stored.version === 'string' && typeof stored.baseHash === 'string' &&
      typeof stored.value === 'string' ? stored : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function writeMarkdownDraft(
  workspaceDir: string,
  deckRel: string,
  expectedVersion: string | null,
  draft: Omit<MarkdownDraft, 'version'> | null
): Promise<{ conflict: boolean; version: string | null }> {
  const previous = await readMarkdownDraft(workspaceDir, deckRel);
  if ((previous?.version ?? null) !== expectedVersion) return { conflict: true, version: null };
  if (!draft) {
    if (previous) await fs.rm(await draftFile(workspaceDir, deckRel, false), { force: true });
    return { conflict: false, version: null };
  }

  const file = await draftFile(workspaceDir, deckRel, true);
  const version = randomUUID();
  const pending = file + '.' + version + '.tmp';
  try {
    await fs.writeFile(pending, JSON.stringify({ ...draft, version }), {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
    await fs.rename(pending, file);
  } finally {
    await fs.rm(pending, { force: true });
  }
  return { conflict: false, version };
}
