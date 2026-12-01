import fs from 'node:fs/promises';
import path from 'node:path';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { CURATED_TECH_SAMPLES, type NewsTopic, type SampleLocale } from '../samples/catalog.js';

export interface FeaturedWork {
  key: string;
  title: string;
  markdown: string;
  template: string;
  aspect: string;
  pages: number;
  coverUrl: string;
  secondaryCoverUrl?: string;
  coverTitles?: Record<SampleLocale, string>;
  thumbnailUrl: string;
  photoUrls: string[];
  notes?: { url: string; markdown: string };
  format: 'cards' | 'presentation';
  news?: NewsTopic;
  description: Record<SampleLocale, string>;
}

export type FeaturedNewsWork = FeaturedWork & { news: NewsTopic };

export function featuredWorkPagePath(work: Pick<FeaturedWork, 'key'>): string {
  return '/works/' + encodeURIComponent(work.key.replaceAll('_', '-')) + '/';
}

export function featuredWorkUrl(work: FeaturedWork): string {
  const query = new URLSearchParams({
    sample: work.key,
    template: work.template,
    aspect: work.aspect,
  });
  return '/playground/?' + query.toString();
}

export async function buildFeaturedWorks(packageRoot: string, outDir: string): Promise<FeaturedWork[]> {
  const entries = await Promise.all(CURATED_TECH_SAMPLES.map(async (work): Promise<FeaturedWork | null> => {
    const example = path.join(packageRoot, 'examples', work.folder);
    const deckPath = path.join(example, work.deck);
    const photos = [...new Set([...(work.photo ? [work.photo] : []), ...(work.extraPhotos ?? [])])];
    const coverPath = path.join(packageRoot, 'assets', 'brand', work.cover);
    let markdown: string;
    let notesMarkdown: string | undefined;
    try {
      [markdown, notesMarkdown] = await Promise.all([
        fs.readFile(deckPath, 'utf8'),
        work.notes ? fs.readFile(path.join(example, 'sources', work.notes), 'utf8') : undefined,
        ...photos.map(photo => fs.access(path.join(example, 'assets', photo))),
        fs.access(coverPath),
        ...(work.secondaryCover ? [fs.access(path.join(packageRoot, 'assets', 'brand', work.secondaryCover))] : []),
      ]);
    } catch (error) {
      // The npm tarball can build without the repository's sample gallery.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }

    const coverUrl = '/brand/' + work.cover;
    const previewDir = path.join(outDir, 'samples', work.folder);
    if (photos.length) await fs.mkdir(previewDir, { recursive: true });
    const photoUrls = await Promise.all(photos.map(async (photo) => {
      const url = '/samples/' + work.folder + '/' + photo;
      await fs.copyFile(path.join(example, 'assets', photo), path.join(previewDir, photo));
      return url;
    }));
    for (const [i, photo] of photos.entries()) {
      markdown = markdown.replaceAll('](./assets/' + photo + ')', '](' + photoUrls[i] + ')');
    }
    const notes = notesMarkdown ? { url: featuredWorkPagePath(work) + 'sources/', markdown: notesMarkdown } : undefined;
    if (notes && work.notes) {
      markdown = markdown.replaceAll('cite: sources/' + work.notes, 'cite: ' + notes.url);
    }
    const doc = parseDeckMarkdown(markdown, deckPath);
    return {
      key: work.key,
      title: doc.frontmatter.title,
      markdown,
      template: doc.frontmatter.template,
      aspect: doc.frontmatter.aspect,
      pages: doc.slides.length,
      coverUrl,
      coverTitles: work.coverTitles,
      secondaryCoverUrl: work.secondaryCover ? '/brand/' + work.secondaryCover : undefined,
      thumbnailUrl: work.photo ? photoUrls[0]! : coverUrl,
      photoUrls,
      notes,
      format: work.format,
      news: work.news,
      description: work.description,
    };
  }));
  return entries.filter((entry): entry is FeaturedWork => entry !== null);
}
