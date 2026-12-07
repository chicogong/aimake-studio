import fs from 'node:fs/promises';
import path from 'node:path';
import type { DeckDocument, DeckSlide } from '../schema/types.js';
import { embeddedCoverPattern, maxEmbeddedCoverLength } from './embedded-cover.js';

const imageTypes: Readonly<Record<string, string>> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function localRasterType(bytes: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | undefined {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))) return 'image/webp';
}

const illustratedCoverTemplates = new Set([
  'apple-bento-launch',
  'xhs-warm-magazine',
  'linkedin-exec-carousel',
]);

export function usesCoverImage(deck: DeckDocument, slide: DeckSlide): boolean {
  return slide.imagePlacement !== 'inset' && slide.layout === 'cover' && illustratedCoverTemplates.has(deck.frontmatter.template);
}

export function relativePhotoPath(url: string) {
  if (url.startsWith('data:')) return undefined;
  const rel = url.replace(/^\.\//, '');
  if (!imageTypes[path.posix.extname(rel).toLowerCase()] || /[:\\?#]/.test(rel) || rel.split('/').some(part => !part || part === '..' || part === '.')) return undefined;
  return rel;
}

export function referencedPhotos(deck: DeckDocument): string[] {
  return [...new Set(deck.slides.flatMap(slide => (slide.imageUrl && relativePhotoPath(slide.imageUrl)) || []))];
}

/** Embeds a raster cover image stored alongside its deck. */
export async function readCoverImage(
  deck: DeckDocument,
  slide: DeckSlide
): Promise<string | undefined> {
  if (!usesCoverImage(deck, slide)) return;
  return readSlideImage(deck, slide);
}

export async function readSlideImage(deck: DeckDocument, slide: DeckSlide): Promise<string | undefined> {
  if (slide.imageUrl && slide.imageUrl.length <= maxEmbeddedCoverLength && embeddedCoverPattern.test(slide.imageUrl)) {
    return slide.imageUrl;
  }
  const url = slide.imageUrl;
  const rel = url?.startsWith('./') ? url : url && relativePhotoPath(url);
  if (!deck.sourcePath || !rel) return;
  const type = imageTypes[path.extname(rel).toLowerCase()];
  if (!type) return;

  try {
    const folder = await fs.realpath(path.dirname(deck.sourcePath));
    const file = await fs.realpath(path.resolve(folder, rel));
    const relative = path.relative(folder, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return;
    if (!(await fs.stat(file)).isFile()) return;
    const bytes = await fs.readFile(file);
    if (localRasterType(bytes) !== type) return;
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    // A deck can still be opened when its optional cover image is missing.
    return undefined;
  }
}
