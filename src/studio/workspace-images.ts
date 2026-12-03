import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDeckSlideSourceRanges } from '../renderer/deck-parser.js';
import { relativePhotoPath } from '../renderer/portable-manuscript.js';

export const maxWorkspaceImageBytes = 10 * 1024 * 1024;

// Match the distributed, credited editions by content. A similarly named personal photo has its own provenance.
const journalPhotos = [
  {
    bytes: 135763, hash: '107347a981fd882a0856e4708a47146d34d767c78ad3dafda0c4603a402b7453',
    title: '天鹅座 XL 发射', kind: '任务实拍', credit: 'NASA', note: 'sources/crs-25.md',
    sourceUrl: 'https://www.nasa.gov/wp-content/uploads/2026/11/blog-cygnusxl-ng25-112926.jpg',
  }, {
    bytes: 214520, hash: '39c4e38780b74ef006254f89f8333666541658451eb987a137156a899aaac13e',
    title: 'Ohalo III 种植装置', kind: '实验实拍', credit: 'NASA · JSC2026E415098', note: 'sources/crs-25.md',
    sourceUrl: 'https://images-assets.nasa.gov/image/jsc2026e415098/jsc2026e415098~large.jpg',
  }, {
    bytes: 216727, hash: 'fa1ff5b6615ffec65bde980de99a93fe536a1b273e4c31fb2f309d4838e1eebf',
    title: '雨后的海岸观测站', kind: 'AI 概念图', credit: 'Aimake 样稿作者 · ImageGen', note: 'sources/genie-4.md',
    sourceUrl: '',
  },
];

export function isVisiblePhotoPath(rel: string): boolean {
  return relativePhotoPath(rel) === rel && !rel.split('/').some(part => part.startsWith('.'));
}

export function isWorkspaceImagePath(rel: string): boolean {
  const parts = rel.split('/');
  return isVisiblePhotoPath(rel) &&
    (parts[0] === 'assets' || parts[0] === 'sources' || (parts[0] === 'decks' && parts.includes('assets')));
}

interface ImageOwner { rel: string; title: string }

export async function listWorkspaceImages(workspaceDir: string, decks: (ImageOwner & { photoPaths?: string[] })[]) {
  const root = await fs.realpath(workspaceDir);
  const pending = ['assets', 'sources'];
  const owners = new Map<string, ImageOwner[]>();
  const files = new Set<string>();
  for (const deck of decks) {
    const deckDir = path.posix.dirname(deck.rel);
    pending.push(path.posix.join(deckDir, 'assets'));
    for (const photo of deck.photoPaths ?? []) {
      const rel = path.posix.join(deckDir, photo);
      if (!isVisiblePhotoPath(rel)) continue;
      const referencedBy = owners.get(rel) ?? [];
      referencedBy.push({ rel: deck.rel, title: deck.title });
      owners.set(rel, referencedBy);
      files.add(rel);
    }
  }

  const seen = new Set<string>();
  while (pending.length) {
    const dir = pending.pop()!;
    if (seen.has(dir)) continue;
    seen.add(dir);
    const folder = path.resolve(root, dir);
    if (!folder.startsWith(root + path.sep) || await fs.realpath(folder).catch(() => '') !== folder) continue;
    const entries = await fs.readdir(folder, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const rel = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) pending.push(rel);
      else if (entry.isFile() && isWorkspaceImagePath(rel)) files.add(rel);
    }
  }

  const images = [];
  const notes = await fs.readdir(path.join(root, 'sources')).catch(() => [] as string[]);
  for (const rel of files) {
    const file = path.join(root, rel);
    if (await fs.realpath(file).catch(() => '') !== file) continue;
    const stat = await fs.stat(file).catch(() => null);
    if (!stat?.isFile() || stat.size > maxWorkspaceImageBytes) continue;
    const candidates = journalPhotos.filter(photo => photo.bytes === stat.size);
    const bytes = candidates.length ? await fs.readFile(file).catch(() => null) : null;
    const hash = bytes && crypto.createHash('sha256').update(bytes).digest('hex');
    const photo = candidates.find(item => item.hash === hash);
    const noteRel = photo && notes.includes(path.posix.basename(photo.note)) ? photo.note : undefined;
    images.push({
      rel, title: photo?.title || path.posix.parse(rel).name, kind: photo?.kind || '本地图片',
      credit: photo?.credit || '', sourceUrl: photo?.sourceUrl || '', noteRel, referencedBy: owners.get(rel) ?? [],
    });
  }
  // Keep the author-facing originals when a journal photo was copied beside another deck for rendering.
  const isPlacedCopy = (rel: string) => /(?:^|\/)cover-[0-9a-f]{24}\.(?:jpg|png|webp)$/i.test(rel);
  const originals = new Set(images.filter(image => image.credit && !isPlacedCopy(image.rel)).map(image => image.title));
  return images.filter(image => !(image.credit && isPlacedCopy(image.rel) && originals.has(image.title)))
    .sort((a, b) => a.rel.localeCompare(b.rel));
}

/** Change only the chosen slide's Markdown image, leaving frontmatter, citations and code samples intact. */
export function placeSlideImage(markdown: string, slideIndex: number, alt: string, relativePath: string) {
  const range = getDeckSlideSourceRanges(markdown)[slideIndex];
  if (!range) return;
  const source = markdown.slice(range.start, range.end);
  const safeAlt = alt.replace(/[\[\]\r\n]/g, ' ');
  const ref = `![${safeAlt}](${relativePath})`;
  const tokens = /<!--[\s\S]*?-->|^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*\r?$|(`+)[^\n]*?\2|!\[[^\]\n]*\]\([^\n)]*\)/gm;
  const matches = Array.from(source.matchAll(tokens)).filter(match => match[0].startsWith('!['));
  const last = matches.at(-1);
  if (last) return { start: range.start + last.index!, end: range.start + last.index! + last[0].length, text: ref };
  const newline = markdown.includes('\r\n') ? '\r\n' : '\n';
  return { start: range.end, end: range.end, text: newline + newline + ref };
}
