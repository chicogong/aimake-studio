import fs from 'node:fs/promises';
import path from 'node:path';
import { ensureChildDirectory } from '../speech/foundation.js';

export const defaultStudioDeckTitle = '新创作分镜';
const placeholderStem = /^新创作分镜(?:-(?:[2-9]|[1-9]\d+))?$/;

function explicitNameRecord(workspace: string, stem: string) {
  return path.join(workspace, '.aimake', 'deck-names', stem + '.explicit');
}

// Earlier drafts only recorded their filename. Explicit choices on newer drafts take precedence.
export async function rememberDeckName(workspace: string, stem: string, automatic: boolean): Promise<void> {
  if (!placeholderStem.test(stem)) return;
  await ensureChildDirectory(await fs.realpath(workspace), '.aimake', 'deck-names');
  const file = explicitNameRecord(workspace, stem);
  if (automatic) await fs.rm(file, { force: true });
  else await fs.writeFile(file, '', { flag: 'a' });
}

export async function deckOutputName(workspace: string, deckPath: string, title: string) {
  const stem = path.basename(deckPath).replace(/(?:\.deck)?\.md$/i, '') || 'deck';
  const original = { stem, folder: '' };
  if (!placeholderStem.test(stem) || !title.trim() || title.trim() === defaultStudioDeckTitle || title.trim() === stem) return original;
  const decks = await fs.realpath(path.join(workspace, 'decks')).catch(() => undefined);
  if (!decks || await fs.realpath(path.dirname(deckPath)) !== decks) return original;
  try {
    await fs.access(explicitNameRecord(workspace, stem));
    return original;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  // Scope each placeholder draft independently so two authors can use the same public title.
  const clean = title.normalize('NFC').replace(/[\x00-\x1f\x7f<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim();
  let name = Array.from(clean).slice(0, 56).join('').replace(/^[. ]+|[. ]+$/g, '');
  if (!name) return original;
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) name = '_' + name;
  return { stem: name, folder: stem };
}

export async function mediaDownloadName(workspace: string, relativePath: string): Promise<string> {
  const base = path.posix.basename(relativePath);
  const album = path.posix.dirname(relativePath);
  if (!/^slide-\d+\.png$/i.test(base) || !album.endsWith('-slides')) return base;

  const parts = album.slice(0, -'-slides'.length).split('/');
  if (parts.length === 2 && placeholderStem.test(parts[0])) {
    // Automatic drafts keep a private folder on disk. A real nested manuscript keeps its edition name.
    const edition = path.join(workspace, 'decks', parts[0]);
    const stems = [parts[1], parts[1].replace(/-capcut$/, '')];
    const entries = await fs.readdir(edition).catch((error: NodeJS.ErrnoException): string[] | undefined =>
      error.code === 'ENOENT' || error.code === 'ENOTDIR' ? [] : undefined
    );
    if (entries && !stems.some(stem => entries.includes(stem + '.deck.md') || entries.includes(stem + '.md'))) {
      return parts[1] + '-' + base;
    }
  }
  return [...parts, base].join('-');
}
