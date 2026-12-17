import fs from 'node:fs/promises';
import path from 'node:path';
import { parseDeckMarkdown } from '../../src/renderer/deck-parser.js';
import type { DeckDocument, DeckSlide } from '../../src/schema/types.js';
import {
  CURATED_TECH_SAMPLES,
  recentNews,
  type CuratedTechSample,
} from '../../src/samples/catalog.js';
import { featuredWorkPagePath } from '../../src/site/featured-works.js';

export interface SampleNoteRef {
  slideIndex: number;
  fragment: string;
  startLine: number;
  endLine: number;
  startInBounds: boolean;
  endInBounds: boolean;
  nextLine?: string;
  label: string;
  href: string;
  firstHeading?: string;
}

export interface LoadedSampleFixture {
  sample: CuratedTechSample;
  key: string;
  deckPath: string;
  workPath: string;
  notesUrl?: string;
  deck: DeckDocument;
  title: string;
  template: string;
  aspect: string;
  slides: DeckSlide[];
  photoFiles: string[];
  photoUrls: string[];
  citationCount: number;
  noteRefs: SampleNoteRef[];
}

export interface SelectedPlaygroundFixtures {
  all: LoadedSampleFixture[];
  activeNews: LoadedSampleFixture[];
  latestNews?: LoadedSampleFixture;
  hero?: LoadedSampleFixture;
  secondaryActiveNews?: LoadedSampleFixture;
  radar?: LoadedSampleFixture;
  photoEssay: LoadedSampleFixture;
  multiPhoto: LoadedSampleFixture;
  cited: LoadedSampleFixture;
  coverPhoto: LoadedSampleFixture;
  replacementPhotoPath: string;
  archived?: LoadedSampleFixture;
}

function shiftIsoDate(isoDate: string, days: number): string {
  const shifted = new Date(Date.parse(isoDate + 'T00:00:00Z') + days * 24 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Allows running the E2E suite against a synthetic rotated catalog
 * (`AIMAKE_E2E_SAMPLE_MODE=synthetic-rotated`) to prove zero coupling to sample keys or dates.
 */
export function resolveE2eSamples(
  baseSamples: readonly CuratedTechSample[] = CURATED_TECH_SAMPLES,
  mode = process.env.AIMAKE_E2E_SAMPLE_MODE,
): readonly CuratedTechSample[] {
  if (mode !== 'synthetic-rotated') return baseSamples;
  return baseSamples.map((sample, index) => ({
    ...sample,
    key: `rotated_sample_${String(index + 1).padStart(2, '0')}_${sample.format}`,
    ...(sample.news
      ? {
          news: {
            ...sample.news,
            publishedAt: shiftIsoDate(sample.news.publishedAt, 180),
          },
        }
      : {}),
  }));
}

/**
 * Derives a deterministic `asOf` date from the latest published news item in `samples`
 * unless explicitly overridden via `AIMAKE_E2E_AS_OF` (e.g. to simulate future expiry).
 */
export function resolveE2eAsOf(
  samples: readonly CuratedTechSample[] = CURATED_TECH_SAMPLES,
  override = process.env.AIMAKE_E2E_AS_OF,
): Date {
  if (override?.trim()) {
    const parsed = new Date(override.trim());
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid AIMAKE_E2E_AS_OF value: ${override}`);
    }
    return parsed;
  }
  const latestPublished = samples
    .map(sample => sample.news?.publishedAt)
    .filter((date): date is string => Boolean(date))
    .sort((a, b) => b.localeCompare(a))[0];
  return latestPublished ? new Date(`${latestPublished}T12:00:00Z`) : new Date();
}

export function extractSampleNoteRefs(
  slides: readonly DeckSlide[],
  sample: Pick<CuratedTechSample, 'key' | 'notes'>,
  notesMarkdown?: string,
): SampleNoteRef[] {
  if (!sample.notes || !notesMarkdown) return [];
  const notesUrl = featuredWorkPagePath(sample) + 'sources/';
  const citePrefix = `sources/${sample.notes}`;
  const noteLines = notesMarkdown.trimEnd().split(/\r?\n/);
  const refs: SampleNoteRef[] = [];

  for (const [slideIndex, slide] of slides.entries()) {
    if (!slide.cite) continue;
    const [target, fragment = ''] = slide.cite.split('#');
    if (target !== citePrefix && target !== notesUrl) continue;
    const rangeMatch = /^L(\d+)-L(\d+)$/.exec(fragment);
    if (!rangeMatch) continue;
    const startLine = Number(rangeMatch[1]);
    const endLine = Number(rangeMatch[2]);
    const headingLine = noteLines
      .slice(startLine - 1, endLine)
      .map(line => /^(#{1,6})\s+(.+)$/.exec(line)?.[2]?.trim())
      .find((heading): heading is string => Boolean(heading));
    refs.push({
      slideIndex,
      fragment,
      startLine,
      endLine,
      startInBounds: startLine >= 1 && startLine <= noteLines.length,
      endInBounds: endLine >= startLine && endLine <= noteLines.length,
      nextLine: endLine < noteLines.length ? `L${endLine + 1}` : undefined,
      label: `编辑核验稿 · ${fragment.replace('-L', '–')}`,
      href: `${notesUrl}#${fragment}`,
      firstHeading: headingLine,
    });
  }

  return refs;
}

export async function loadSampleFixtures(
  samples: readonly CuratedTechSample[] = CURATED_TECH_SAMPLES,
  rootDir = process.cwd(),
): Promise<LoadedSampleFixture[]> {
  const loaded = await Promise.all(
    samples.map(async (sample): Promise<LoadedSampleFixture | null> => {
      const exampleDir = path.join(rootDir, 'examples', sample.folder);
      const deckPath = path.join(exampleDir, sample.deck);
      let markdown: string;
      let notesMarkdown: string | undefined;
      try {
        [markdown, notesMarkdown] = await Promise.all([
          fs.readFile(deckPath, 'utf8'),
          sample.notes ? fs.readFile(path.join(exampleDir, 'sources', sample.notes), 'utf8') : undefined,
        ]);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
      }

      const deck = parseDeckMarkdown(markdown, deckPath);
      const photoFiles = [...new Set([...(sample.photo ? [sample.photo] : []), ...(sample.extraPhotos ?? [])])];
      const photoUrls = photoFiles.map(photo => `/samples/${sample.folder}/${photo}`);
      const workPath = featuredWorkPagePath(sample);
      const notesUrl = sample.notes ? `${workPath}sources/` : undefined;
      return {
        sample,
        key: sample.key,
        deckPath,
        workPath,
        notesUrl,
        deck,
        title: deck.frontmatter.title,
        template: deck.frontmatter.template,
        aspect: deck.frontmatter.aspect,
        slides: deck.slides,
        photoFiles,
        photoUrls,
        citationCount: deck.slides.filter(slide => Boolean(slide.cite)).length,
        noteRefs: extractSampleNoteRefs(deck.slides, sample, notesMarkdown),
      };
    }),
  );
  return loaded.filter((item): item is LoadedSampleFixture => item !== null);
}

export function selectPlaygroundFixtures(
  fixtures: readonly LoadedSampleFixture[],
  asOf: Date,
  rootDir = process.cwd(),
): SelectedPlaygroundFixtures {
  const asOfDate = asOf.toISOString().slice(0, 10);
  const byKey = new Map(fixtures.map(fixture => [fixture.key, fixture]));
  const activeNews = recentNews(
    fixtures.map(fixture => fixture.sample),
    asOf,
  )
    .map(sample => byKey.get(sample.key))
    .filter((fixture): fixture is LoadedSampleFixture => Boolean(fixture));

  const publishedNews = fixtures
    .filter(fixture => Boolean(fixture.sample.news) && fixture.sample.news!.publishedAt <= asOfDate)
    .sort((a, b) => b.sample.news!.publishedAt.localeCompare(a.sample.news!.publishedAt));

  const latestNews = activeNews[0] ?? publishedNews[0];

  // Mirrors site-builder.ts heroWork selection logic.
  const hero =
    fixtures.find(
      fixture =>
        fixture.key === 'pantone_2027_aqua' &&
        Boolean(fixture.sample.secondaryCover) &&
        Boolean(fixture.sample.news) &&
        fixture.sample.news!.publishedAt <= asOfDate,
    ) ??
    activeNews.find(fixture => Boolean(fixture.sample.secondaryCover)) ??
    publishedNews.find(fixture => Boolean(fixture.sample.secondaryCover)) ??
    activeNews[0] ??
    publishedNews[0];

  const secondaryActiveNews =
    activeNews.find(fixture => fixture.key !== hero?.key && fixture.photoFiles.length > 0 && fixture.slides.length >= 2) ??
    activeNews.find(fixture => fixture.key !== hero?.key && fixture.slides.length >= 2) ??
    activeNews[0];

  const radar =
    activeNews.find(fixture => fixture.photoFiles.length > 0 && fixture.slides.length >= 2 && fixture.key !== hero?.key) ??
    activeNews.find(fixture => fixture.photoFiles.length > 0 && fixture.slides.length >= 2) ??
    activeNews[0];

  const photoEssay =
    fixtures.find(
      fixture =>
        fixture.deck.frontmatter.edition === 'photo-essay' &&
        fixture.slides[0]?.imagePlacement === 'background' &&
        fixture.slides.slice(1).some(slide => Boolean(slide.imageUrl)) &&
        fixture.slides.some(slide => (slide.metrics?.length ?? 0) > 0) &&
        fixture.slides.some(slide => Boolean(slide.quote)),
    ) ??
    fixtures.find(
      fixture =>
        fixture.deck.frontmatter.edition === 'photo-essay' &&
        fixture.slides.filter(slide => Boolean(slide.imageUrl)).length >= 2,
    );
  if (!photoEssay) throw new Error('Expected at least one photo-essay sample with 2+ slide images');

  const multiPhoto =
    publishedNews.find(fixture => fixture.photoFiles.length >= 2) ??
    fixtures.find(fixture => Boolean(fixture.sample.news) && fixture.photoFiles.length >= 2);
  if (!multiPhoto) throw new Error('Expected at least one published news sample with 2+ photographs');

  const hasValidNoteRefs = (fixture: LoadedSampleFixture) =>
    fixture.noteRefs.length >= 2 &&
    fixture.noteRefs.length === fixture.citationCount &&
    fixture.noteRefs[0]!.startInBounds &&
    fixture.noteRefs[0]!.endInBounds &&
    fixture.noteRefs[1]!.startInBounds;
  const cited =
    activeNews.find(hasValidNoteRefs) ??
    publishedNews.find(hasValidNoteRefs);
  if (!cited) throw new Error('Expected at least one published news sample with 2+ valid fact-check line citations');

  const coverPhoto =
    fixtures.find(
      fixture =>
        fixture.photoFiles.length > 0 &&
        fixture.slides[0]?.imagePlacement === 'background' &&
        fixture.slides.length >= 3 &&
        fixture.slides.some((slide, index) => index > 0 && (slide.bullets?.length ?? 0) > 0),
    ) ?? fixtures.find(fixture => fixture.photoFiles.length > 0 && fixture.slides.length >= 3);
  if (!coverPhoto) throw new Error('Expected at least one sample with a cover photo and 3+ slides');

  const altPhotoSample =
    fixtures.find(fixture => fixture.key !== coverPhoto.key && Boolean(fixture.sample.photo)) ?? coverPhoto;
  const replacementPhotoPath = path.join(
    rootDir,
    'examples',
    altPhotoSample.sample.folder,
    'assets',
    altPhotoSample.sample.photo!,
  );

  const archived = fixtures.find(fixture => !fixture.sample.news) ?? fixtures.find(fixture => !activeNews.includes(fixture));

  return {
    all: fixtures,
    activeNews,
    latestNews,
    hero,
    secondaryActiveNews,
    radar,
    photoEssay,
    multiPhoto,
    cited,
    coverPhoto,
    replacementPhotoPath,
    archived,
  };
}
