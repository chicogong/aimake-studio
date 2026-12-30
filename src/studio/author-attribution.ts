import fs from 'node:fs/promises';
import path from 'node:path';
import { safeRatingDirSegment } from './work-rating.js';

export const DEFAULT_WORKDECK_ACTORS = [
  'gemini',
  'codex',
  'claude',
  'cursor',
  'agy',
  'grok-bot',
  'chatgpt',
  'human',
  'aimake',
] as const;

export interface WorkAuthorRecord {
  workId: string;
  author: string;
  updatedAt: string;
}

export function normalizeAuthorName(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, 64);
}

export function getWorkAuthorPath(workspaceDir: string, workId: string): string {
  const seg = safeRatingDirSegment(workId);
  return path.join(path.resolve(workspaceDir), '.aimake', 'works', seg, 'author.json');
}

export async function readWorkAuthor(workspaceDir: string, workId: string): Promise<string | undefined> {
  try {
    const raw = await fs.readFile(getWorkAuthorPath(workspaceDir, workId), 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkAuthorRecord>;
    return normalizeAuthorName(parsed.author);
  } catch {
    return undefined;
  }
}

export async function readAllWorkAuthors(workspaceDir: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const worksMetaDir = path.join(path.resolve(workspaceDir), '.aimake', 'works');
  const entries = await fs.readdir(worksMetaDir, { withFileTypes: true }).catch(() => []);
  await Promise.all(
    entries
      .filter((e) => e.isDirectory())
      .map(async (entry) => {
        const authorPath = path.join(worksMetaDir, entry.name, 'author.json');
        try {
          const raw = await fs.readFile(authorPath, 'utf-8');
          const parsed = JSON.parse(raw) as Partial<WorkAuthorRecord>;
          const author = normalizeAuthorName(parsed.author);
          if (!author) return;
          const wid = typeof parsed.workId === 'string' && parsed.workId.trim() ? parsed.workId.trim() : entry.name;
          map.set(wid, author);
          map.set(entry.name, author);
        } catch {
          // ignore missing or malformed author.json
        }
      })
  );
  return map;
}

export async function writeWorkAuthor(
  workspaceDir: string,
  workId: string,
  authorRaw?: unknown
): Promise<{ workId: string; author?: string; updatedAt: string }> {
  const targetPath = getWorkAuthorPath(workspaceDir, workId);
  const author = normalizeAuthorName(authorRaw);
  const updatedAt = new Date().toISOString();
  if (!author) {
    await fs.unlink(targetPath).catch(() => {});
    return { workId, author: undefined, updatedAt };
  }
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const payload: WorkAuthorRecord = { workId, author, updatedAt };
  const tmpPath = `${targetPath}.tmp.${process.pid}.${Math.random().toString(36).slice(2, 8)}`;
  await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  await fs.rename(tmpPath, targetPath);
  return payload;
}

export function resolveEffectiveWorkAuthor(candidates: Array<unknown>): string | undefined {
  for (const c of candidates) {
    const norm = normalizeAuthorName(c);
    if (norm) return norm;
  }
  return undefined;
}

export async function readWorkAuthorWithFallback(
  workspaceDir: string,
  workId: string,
  legacySlug?: string
): Promise<string | undefined> {
  const direct = await readWorkAuthor(workspaceDir, workId);
  if (direct) return direct;
  if (legacySlug && legacySlug !== workId) {
    return readWorkAuthor(workspaceDir, legacySlug);
  }
  return undefined;
}

export async function removeLegacyWorkAuthor(
  workspaceDir: string,
  canonicalWorkId: string,
  legacySlug?: string
): Promise<void> {
  if (!legacySlug || legacySlug === canonicalWorkId) return;
  const legacyPath = getWorkAuthorPath(workspaceDir, legacySlug);
  const canonicalPath = getWorkAuthorPath(workspaceDir, canonicalWorkId);
  if (legacyPath === canonicalPath) return;
  await fs.unlink(legacyPath).catch(() => {});
}
