import fs from 'node:fs/promises';
import path from 'node:path';
import type { DeckDocument, DeckSlide } from '../schema/types.js';
import { embeddedCoverPattern, maxEmbeddedCoverLength } from './embedded-cover.js';

const imageTypes: Readonly<Record<string, string>> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const illustratedCoverTemplates = new Set([
  'apple-bento-launch',
  'xhs-warm-magazine',
]);

const backgroundCoverTemplates = new Set([
  'apple-bento-launch',
  'xhs-warm-magazine',
  'xhs-swiss-grid',
  'xhs-paper-editorial',
  'xhs-neon-tech',
  'linkedin-exec-carousel',
]);

function decodeRelativeImagePath(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

function hasValidImageSignature(bytes: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
}

export function isSafeRelativeImagePath(imageUrl: string | undefined): imageUrl is string {
  if (!imageUrl) return false;
  const trimmed = imageUrl.trim();
  if (!trimmed || trimmed.includes('\0')) return false;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|[\\/]|[a-zA-Z]:[\\/])/i.test(trimmed)) return false;
  const decoded = decodeRelativeImagePath(trimmed);
  if (decoded === null || decoded.includes('\0')) return false;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|[\\/]|[a-zA-Z]:[\\/])/i.test(decoded)) return false;
  for (const candidate of [trimmed, decoded]) {
    const segments = candidate.split(/[\\/]+/);
    if (segments.some((seg) => seg === '..')) return false;
  }
  return true;
}

/** Embeds a raster cover image stored alongside its deck. */
export async function readCoverImage(
  deck: DeckDocument,
  slide: DeckSlide
): Promise<string | undefined> {
  if (slide.imagePlacement === 'inset' || slide.layout !== 'cover') return;
  const tpl = deck.frontmatter.template;
  if (slide.imagePlacement === 'background') {
    if (!backgroundCoverTemplates.has(tpl)) return;
  } else if (!illustratedCoverTemplates.has(tpl)) {
    return;
  }
  return readSlideImage(deck, slide);
}

export async function readSlideImage(deck: DeckDocument, slide: DeckSlide): Promise<string | undefined> {
  if (slide.imageUrl && slide.imageUrl.length <= maxEmbeddedCoverLength && embeddedCoverPattern.test(slide.imageUrl)) {
    return slide.imageUrl;
  }
  if (!deck.sourcePath || !slide.imageUrl) return;
  if (!isSafeRelativeImagePath(slide.imageUrl)) {
    console.warn(`[aimake] Slide ${slide.index + 1}: rejected image path "${slide.imageUrl}" (local images must stay inside the deck directory, e.g. ./assets/...)`);
    return;
  }
  const decodedPath = decodeRelativeImagePath(slide.imageUrl.trim()) ?? slide.imageUrl.trim();
  const type = imageTypes[path.extname(decodedPath).toLowerCase()];
  if (!type) {
    console.warn(`[aimake] Slide ${slide.index + 1}: unsupported local image format "${slide.imageUrl}" (supported: .png, .jpg, .jpeg)`);
    return;
  }

  try {
    const folder = await fs.realpath(path.dirname(deck.sourcePath));
    const file = await fs.realpath(path.resolve(folder, decodedPath));
    const relative = path.relative(folder, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      console.warn(`[aimake] Slide ${slide.index + 1}: image path "${slide.imageUrl}" resolves outside the deck directory`);
      return;
    }
    if (!(await fs.stat(file)).isFile()) return;
    const bytes = await fs.readFile(file);
    if (!hasValidImageSignature(bytes, type)) {
      console.warn(`[aimake] Slide ${slide.index + 1}: invalid ${type} file header at "${slide.imageUrl}"`);
      return undefined;
    }
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    console.warn(`[aimake] Slide ${slide.index + 1}: image not found at "${slide.imageUrl}" relative to ${path.dirname(deck.sourcePath)}`);
    // A deck can still be opened when its optional cover image is missing.
    return undefined;
  }
}

export async function readDeckSlideImages(deck: DeckDocument): Promise<Array<string | undefined>> {
  return Promise.all(deck.slides.map((slide) => readSlideImage(deck, slide)));
}
