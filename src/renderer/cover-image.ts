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
  'linkedin-exec-carousel',
]);

export function isSafeRelativeImagePath(imageUrl: string | undefined): imageUrl is string {
  if (!imageUrl) return false;
  const trimmed = imageUrl.trim();
  if (!trimmed || trimmed.includes('\0')) return false;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|[\\/]|[a-zA-Z]:[\\/])/i.test(trimmed)) return false;
  const segments = trimmed.split(/[\\/]+/);
  if (segments.some((seg) => seg === '..')) return false;
  return true;
}

/** Embeds a raster cover image stored alongside its deck. */
export async function readCoverImage(
  deck: DeckDocument,
  slide: DeckSlide
): Promise<string | undefined> {
  if (slide.imagePlacement === 'inset' || slide.layout !== 'cover' || !illustratedCoverTemplates.has(deck.frontmatter.template)) return;
  return readSlideImage(deck, slide);
}

export async function readSlideImage(deck: DeckDocument, slide: DeckSlide): Promise<string | undefined> {
  if (slide.imageUrl && slide.imageUrl.length <= maxEmbeddedCoverLength && embeddedCoverPattern.test(slide.imageUrl)) {
    return slide.imageUrl;
  }
  if (!deck.sourcePath || !isSafeRelativeImagePath(slide.imageUrl)) return;
  const type = imageTypes[path.extname(slide.imageUrl).toLowerCase()];
  if (!type) {
    console.warn(`[aimake] Slide ${slide.index + 1}: unsupported local image format "${slide.imageUrl}" (supported: .png, .jpg, .jpeg)`);
    return;
  }

  try {
    const folder = await fs.realpath(path.dirname(deck.sourcePath));
    const file = await fs.realpath(path.resolve(folder, slide.imageUrl));
    const relative = path.relative(folder, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return;
    if (!(await fs.stat(file)).isFile()) return;
    const bytes = await fs.readFile(file);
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
