import type { DeckDocument, DeckSlide } from '../schema/types.js';
import { getDeckSlideSourceRanges } from './deck-parser.js';
import { readSlideImage } from './cover-image.js';

export function relativePhotoPath(url: string) {
  const rel = url.replace(/^\.\//, '');
  if (!/\.(?:png|jpe?g)$/i.test(rel) || /[:\\?#]/.test(rel) || rel.split('/').some(part => !part || part === '..' || part === '.')) return undefined;
  return rel;
}

/** Preserve comments, code and authored formatting. Only replace each slide's actual image destination. */
export async function portableManuscript(
  deck: DeckDocument, markdown: string,
  resolvePhoto: (slide: DeckSlide) => Promise<string | undefined> = slide => readSlideImage(deck, slide),
): Promise<string> {
  const ranges = getDeckSlideSourceRanges(markdown);
  let result = markdown;
  for (let i = ranges.length - 1; i >= 0; i--) {
    const slide = deck.slides[i];
    if (!slide?.imageUrl || !relativePhotoPath(slide.imageUrl)) continue;
    const image = await resolvePhoto(slide);
    if (!image) continue;
    const { start, end } = ranges[i];
    // Consume fenced/inline code and HTML comments verbatim, including example Markdown image syntax.
    const source = markdown.slice(start, end);
    const markup = /<!--[\s\S]*?-->|^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*\r?$|(`+)[^\n]*?\2|(!\[[^\]\n]*\]\(\s*)([^)\n]+?)(\s*\))/gm;
    const updated = source.replace(markup, (literal, _fence, _inline, before, target, after) =>
      target === slide.imageUrl ? before + image + after : literal
    );
    result = result.slice(0, start) + updated + result.slice(end);
  }
  return result;
}
