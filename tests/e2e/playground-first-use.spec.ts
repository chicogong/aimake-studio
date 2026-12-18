import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import JSZip from 'jszip';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page, type Locator } from '@playwright/test';
import { listMarketplaceCatalog } from '../../src/marketplace/index.js';
import { buildStaticSite, INITIAL_VISIBLE_TEMPLATES } from '../../src/site/site-builder.js';
import { journalDownloadPath } from '../../src/site/workspace-download.js';
import { parseDeckMarkdown, serializeDeckMarkdown } from '../../src/renderer/deck-parser.js';
import { exportDeckBundle } from '../../src/renderer/exporter-media.js';
import { compileDeckToHtml } from '../../src/renderer/html-compiler.js';
import { readCoverImage } from '../../src/renderer/cover-image.js';
import { newsExpiresAt, recentNews } from '../../src/samples/catalog.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { JOURNAL_COVER_DECK } from '../../src/workspace/journal-starter.js';
import {
  loadSampleFixtures,
  resolveE2eAsOf,
  resolveE2eSamples,
  selectPlaygroundFixtures,
  type SelectedPlaygroundFixtures,
} from './playground-fixtures.js';

const portraitDraft = [
  '---',
  'title: 试用草稿',
  'template: video-kinetic-reel',
  'aspect: 9:16',
  '---',
  '',
  '# 第一个画面',
  '- 先看第一张卡片',
  '',
  '---',
  '',
  '# 第二个画面',
  '- 接着看第二张卡片',
].join('\n');

const e2eSamples = resolveE2eSamples();
const asOf = resolveE2eAsOf(e2eSamples);

let outDir: string;
let baseUrl: string;
let server: ReturnType<typeof createServer>;
let fixtures: SelectedPlaygroundFixtures;
let totalInstalledTemplates: number;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

test.beforeAll(async () => {
  const [loadedFixtures, marketplace] = await Promise.all([
    loadSampleFixtures(e2eSamples),
    listMarketplaceCatalog(),
  ]);
  fixtures = selectPlaygroundFixtures(loadedFixtures, asOf);
  totalInstalledTemplates = marketplace.templates.length;

  outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-playground-'));
  await buildStaticSite(outDir, { asOf, samples: e2eSamples });
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
    '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  };
  server = createServer(async (req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    const file = path.join(outDir, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    try {
      const content = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  baseUrl = 'http://127.0.0.1:' + address.port;
});

test.afterAll(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (outDir) await fs.rm(outDir, { recursive: true, force: true });
});

test('localized template search finds the displayed title and recovers from an empty result', async ({ page }) => {
  await page.goto(baseUrl + '/ko/');
  const cards = page.locator('[data-market-card]:visible');
  const search = page.getByTestId('market-search');
  const categoryChip = page.locator('#site-market-filters [data-filter-cat]:not([data-filter-cat="all"])').first();
  await categoryChip.click();
  const title = await cards.first().getByRole('heading').innerText();
  await search.fill(title);
  await expect(cards.first().getByRole('heading')).toHaveText(title);
  await search.fill('no-such-template');
  await expect(page.getByTestId('market-empty')).toBeVisible();
  await search.fill('');
  await page.locator('#site-market-filters [data-filter-cat="all"]').click();
  await expect(page.getByTestId('market-empty')).toBeHidden();
  await expect(cards).toHaveCount(Math.min(INITIAL_VISIBLE_TEMPLATES, totalInstalledTemplates));
});

test('the homepage downloads a portable example workspace with offline editions and their sources', async ({ page }) => {
  await page.goto(baseUrl);
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByTestId('hero-workspace-download').click(),
  ]);
  expect(download.suggestedFilename()).toBe(path.posix.basename(journalDownloadPath));
  const archive = await JSZip.loadAsync(await fs.readFile((await download.path())!));
  const files = Object.keys(archive.files);
  const htmlExports = files.filter(file => file.includes('/exports/') && file.endsWith('.html'));
  const deckFiles = files.filter(file => file.includes('/decks/') && file.endsWith('.deck.md'));
  expect(htmlExports.length).toBeGreaterThanOrEqual(2);
  expect(deckFiles).toHaveLength(htmlExports.length);
  const wikiFiles = files.filter(file => file.includes('/wiki/') && file.endsWith('.md'));
  const wikiContents = await Promise.all(wikiFiles.map(file => archive.file(file)!.async('string')));
  expect(wikiContents.some(content => /\.\.\/sources\/[^)\s]+#L\d+/.test(content))).toBe(true);
  expect(files.filter(file => file.endsWith('.json') || file.includes('.codex/'))).toEqual([]);
  const lastOpenedEntry = files.find(file => file.endsWith('/.aimake/last-opened-deck.txt'));
  expect(lastOpenedEntry).toBeTruthy();
  expect(await archive.file(lastOpenedEntry!)?.async('string')).toBe(JOURNAL_COVER_DECK + '\n');
});

test('homepage opens a shared technology sample with a photo and a portable Markdown export', async ({ page }) => {
  const hero = fixtures.hero!;
  const expectedActiveCount = recentNews(e2eSamples, asOf).length;
  await page.clock.setFixedTime(asOf);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(baseUrl);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const navLinks = page.getByTestId('site-nav-links').locator('a');
  await expect(navLinks).toHaveCount(4);
  expect(await navLinks.evaluateAll(links => links.map(link => link.getAttribute('data-nav-section')))).toEqual([
    'works', 'radar', 'templates', 'cli',
  ]);
  await page.locator('#theme-toggle-btn').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByTestId('hero-headline')).toBeVisible();
  await expect(page.getByTestId('hero-headline')).toHaveText(/\S+/);
  await expect(page.getByTestId('hero-primary-cta')).toHaveAttribute('href', '/playground/');
  await expect(page.locator('.featured-work:visible')).toHaveCount(expectedActiveCount);

  const remix = page.getByTestId('hero-sample-remix');
  await expect(remix).toBeVisible();
  await expect(remix).toHaveAttribute('href', new RegExp(`sample=${escapeRegExp(hero.key)}`));
  const heroImages = hero.sample.secondaryCover
    ? ['.hero-sample-cover', '.hero-sample-checklist']
    : ['.hero-sample-cover'];
  for (const selector of heroImages) {
    await expect.poll(() => page.locator(selector).evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await remix.click();
  const frame = page.frameLocator('#preview-frame');
  await expect(frame.getByRole('heading', { name: hero.slides[0]!.title })).toBeVisible();
  await expect(page.locator('.pg-brand .brand-token')).toBeVisible();
  await expect(page.locator('#template-select')).toHaveValue(hero.template);
  await expect(page.locator('#aspect-select')).toHaveValue(hero.aspect);
  const image = hero.slides[0]?.imagePrompt
    ? frame.getByRole('img', { name: hero.slides[0].imagePrompt })
    : frame.locator('#slide-0 img').first();
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-card').click();
  const editedTitle = '动态测试标题：保持原图不变';
  await page.locator('#card-title').fill(editedTitle);
  await expect(frame.getByRole('heading', { name: editedTitle })).toBeVisible();
  await expect(image).toBeVisible();

  await page.locator('#btn-open-export').click();
  const [markdownDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-drawer-download-md button').click(),
  ]);
  await page.locator('#btn-close-export').click();
  const portable = await fs.readFile((await markdownDownload.path())!, 'utf8');
  const deck = parseDeckMarkdown(portable);
  if (hero.photoUrls[0]) {
    expect(portable).not.toContain(hero.photoUrls[0]);
  }
  expect(await readCoverImage(deck, deck.slides[0])).toMatch(/^data:image\/(?:jpeg|png|webp);base64,/);

  if (fixtures.secondaryActiveNews) {
    const nextSample = fixtures.secondaryActiveNews;
    await page.locator(`[data-sample-key="${nextSample.key}"]`).click();
    const nextImage = nextSample.slides[0]?.imagePrompt
      ? frame.getByRole('img', { name: nextSample.slides[0].imagePrompt })
      : frame.locator('#slide-0 img').first();
    await expect(nextImage).toBeVisible();
    await page.getByTestId('pg-mode-preview').click();
    await page.locator('#pg-next-slide').click();
    await expect(frame.getByRole('heading', { name: nextSample.slides[1]!.title })).toBeVisible();
  } else {
    await page.locator('[data-sample-key="starter"]').click();
    await page.getByTestId('pg-mode-preview').click();
    await expect(frame.locator('#slide-0 h1')).toBeVisible();
  }
});

test('editing one title preserves every other byte of an imported narrated manuscript', async ({ page }) => {
  const original = await fs.readFile('examples/zh-creator-flywheel.deck.md', 'utf8');
  const heading = original.match(/^# .+$/m)![0];
  const updatedHeading = '# 更短的标题';
  const manuscript = original.replace(heading, [
    '<!-- opaque metadata: keep spacing | series: one -->',
    '![原图](./assets/figure-a.jpg)',
    '![另一张原图](./assets/figure-b.jpg)',
    '',
    heading + '   ',
  ].join('\n')).replaceAll('\n', '\r\n');
  await page.goto(baseUrl + '/playground/');
  await page.locator('#pg-draft-file').setInputFiles({ name: 'story.deck.md', mimeType: 'text/markdown', buffer: Buffer.from(manuscript) });
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#card-title').fill(updatedHeading.slice(2));
  await page.reload();
  await expect(page.locator('#md-input')).toHaveValue(manuscript.replace(heading, updatedHeading).replaceAll('\r\n', '\n'));
  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-drawer-download-md button').click()]);
  expect(await fs.readFile((await download.path())!, 'utf8')).toBe(manuscript.replace(heading, updatedHeading));
});

test('card fields patch only the selected source ranges even on identical pages', async ({ page }) => {
  const raw = [
    '<!-- scene: source | eyebrow: FACTS  | cite: ./sources/research.md#L8 -->',
    '# Original  ', '## Intro', '', '* first', '', 'paragraph one', '',
    '![Protected image](./figure.jpg)', '',
    '::: speech', '# Spoken title', '- private speech', ':::', '',
    '<!-- internal instruction from my editor -->', '',
    'paragraph two', '', '- second', '',
    '~~~markdown', '# Fenced example', '---', '~~~',
  ].join('\n');
  const prefix = '---\ntitle: Sample\ntemplate: xhs-warm-magazine\n---\n\n' + raw + '\n\n----\n\n';
  const original = prefix + raw + '\n\n';
  await page.goto(baseUrl + '/playground/');
  await page.locator('#pg-draft-file').setInputFiles({ name: 'repeated.deck.md', mimeType: 'text/markdown', buffer: Buffer.from(original) });
  await page.getByTestId('pg-mode-preview').click();
  await page.locator('#pg-next-slide').click();
  await page.getByTestId('pg-mode-edit').click();
  const md = page.locator('#md-input');
  let expected = raw;
  await page.locator('#card-title').fill('Current only');
  expected = expected.replace('# Original', '# Current only');
  await expect(md).toHaveValue(prefix + expected + '\n\n');
  await page.locator('#card-subtitle').fill('Specific intro');
  expected = expected.replace('## Intro', '## Specific intro');
  await expect(md).toHaveValue(prefix + expected + '\n\n');
  await page.locator('#card-eyebrow').fill('EVIDENCE');
  expected = expected.replace('eyebrow: FACTS', 'eyebrow: EVIDENCE');
  await expect(md).toHaveValue(prefix + expected + '\n\n');
  await page.locator('#card-bullets').fill('amended\nsecond\nadded');
  expected = expected.replace('* first', '* amended').replace('- second', '- second\n- added');
  await expect(md).toHaveValue(prefix + expected + '\n\n');
  const extra = page.locator('#card-extra');
  await extra.fill((await extra.inputValue()).replace('paragraph two', 'amended paragraph'));
  expected = expected.replace('paragraph two', 'amended paragraph');
  await expect(md).toHaveValue(prefix + expected + '\n\n');
});

test('photo essay keeps live text and embeds both photos in the offline web and Studio readers', async ({ page, context }) => {
  const essay = fixtures.photoEssay;
  const insetSlideIndex = essay.slides.findIndex((slide, idx) => idx > 0 && Boolean(slide.imageUrl));
  expect(insetSlideIndex).toBeGreaterThan(0);
  const insetSlide = essay.slides[insetSlideIndex]!;
  const expectedImageCount = essay.slides.filter(slide => Boolean(slide.imageUrl)).length;
  const firstMetric = essay.slides.flatMap(slide => slide.metrics)[0];
  const citedSlide = essay.slides.find(slide => slide.cite?.startsWith('http') && Boolean(slide.citeLabel));
  const bodySlide = essay.slides.find(slide => slide.bodyParagraphs.length > 0);
  const quoteSlide = essay.slides.find(slide => Boolean(slide.quote?.text));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(essay.key));
  for (let i = 0; i < insetSlideIndex; i++) {
    await page.locator('#pg-next-slide').click();
  }
  const frame = page.frameLocator('#preview-frame');
  if (insetSlide.imagePrompt) {
    await expect(frame.locator('.essay-figure figcaption')).toHaveText(insetSlide.imagePrompt);
  }
  const currentImage = frame.locator('.essay-figure img');
  await expect.poll(() => currentImage.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(500);

  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('pg-export-html').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.html$/);
  const webHtml = await fs.readFile((await download.path())!, 'utf8');
  const deck = parseDeckMarkdown(await fs.readFile(essay.deckPath, 'utf8'), essay.deckPath);
  const native = await compileDeckToHtml(deck, { standaloneReader: true });
  const network: string[] = [];
  await context.route(/^https?:/, route => { network.push(route.request().url()); return route.abort(); });
  const pages = [];
  const figureWidthsByReader: number[][] = [];
  for (const html of [webHtml, native.html]) {
    const reader = await context.newPage();
    await reader.setViewportSize({ width: 390, height: 844 });
    await reader.setContent(html);
    await expect(reader).toHaveTitle(essay.title);
    await expect(reader.locator('.photo-essay')).toHaveCount(essay.slides.length);
    await expect(reader.locator('.photo-essay:visible')).toHaveCount(essay.slides.length);
    const cover = reader.locator('.photo-essay').first();
    await expect.poll(async () => Math.round((await cover.boundingBox())!.width)).toBe(366);
    const figures = reader.locator('.photo-essay img');
    await expect(figures).toHaveCount(expectedImageCount);
    const widths: number[] = [];
    for (const figure of await figures.all()) {
      await expect(figure).toHaveAttribute('src', /^data:image\/(?:jpeg|png|webp);base64,/);
      await expect.poll(() => figure.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(500);
      widths.push(await figure.evaluate(el => (el as HTMLImageElement).naturalWidth));
    }
    figureWidthsByReader.push(widths);
    if (firstMetric) {
      await expect(reader.locator('.metric-val').first()).toHaveText(firstMetric.value);
    }
    if (citedSlide) {
      await expect(reader.getByRole('link', { name: citedSlide.citeLabel! })).toHaveAttribute('href', citedSlide.cite!);
    }
    if (bodySlide) {
      const sampleSnippet = bodySlide.bodyParagraphs[0]!.slice(0, 10);
      await expect(reader.getByText(sampleSnippet)).toBeVisible();
    }
    if (quoteSlide?.quote) {
      await expect(reader.locator('blockquote')).toContainText(quoteSlide.quote.text);
    }
    const geometry = await reader.locator('.photo-essay').evaluateAll(slides => slides.map(slide => {
      const zone = slide.querySelector('.content-zone')!;
      const card = slide.getBoundingClientRect();
      const title = slide.querySelector('h1')!.getBoundingClientRect();
      return { clipped: zone.scrollHeight > zone.clientHeight + 2, titleY: Math.round(title.top - card.top) };
    }));
    expect(geometry.every(item => !item.clipped)).toBe(true);
    pages.push(geometry);
    await reader.close();
  }
  expect(figureWidthsByReader[0]).toEqual(figureWidthsByReader[1]);
  for (const [i, item] of pages[0]!.entries()) {
    expect(Math.abs(item.titleY - pages[1]![i]!.titleY)).toBeLessThan(3);
  }
  expect(network).toEqual([]);
});

test('a radar topic opens its shareable work with sources and remixes the complete story', async ({ page, context }) => {
  await page.clock.setFixedTime(asOf);
  await page.setViewportSize({ width: 390, height: 844 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(baseUrl);

  const target = fixtures.radar ?? fixtures.latestNews!;
  const workPath = target.workPath;
  if (fixtures.radar) {
    await expect(page.locator(`#works [data-sample-key="${target.key}"]`)).toHaveAttribute('href', workPath);
    await page.locator(`#radar [data-sample-key="${target.key}"] a[href="${workPath}"]`).click();
  } else {
    await expect(page.locator('#radar .radar-card:visible')).toHaveCount(0);
    await expect(page.locator('#news-empty')).toBeVisible();
    await page.goto(baseUrl + workPath);
  }

  await expect(page).toHaveURL(baseUrl + workPath);
  await expect(page.locator('.aimake-slide')).toHaveCount(target.slides.length);
  await expect.poll(() => page.locator('.work-nav').evaluate(el => el.getBoundingClientRect().width)).toBe(366);
  await expect.poll(() => page.locator('.aimake-slide').first().evaluate(el => el.getBoundingClientRect().width)).toBeCloseTo(366, 0);
  if (target.slides[0]?.imageUrl) {
    await expect.poll(() => page.locator('.aimake-slide').first().locator('img').first().evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.locator('[property="og:url"]')).toHaveAttribute('content', 'https://aimake.cc' + workPath);
  await expect(page.locator('[property="og:image"]')).toHaveAttribute('content', 'https://aimake.cc/brand/' + target.sample.cover);
  const sourceLink = page.getByTestId('work-source-link');
  await expect(sourceLink).toContainText(target.sample.news!.publisher);
  await expect(sourceLink).toHaveAttribute('href', target.sample.news!.sourceUrl);
  await page.getByTestId('work-copy-link').click();
  await expect(page.getByTestId('work-copy-link')).not.toHaveText('');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(baseUrl + workPath);
  await page.getByTestId('work-remix-link').click();
  await expect(page).toHaveURL(new RegExp(`sample=${escapeRegExp(target.key)}`));
  const preview = page.frameLocator('#preview-frame');
  await expect(preview.getByRole('heading', { name: target.slides[0]!.title })).toBeVisible();
  if (target.slides.length > 1) {
    await page.locator('#pg-next-slide').click();
    await expect(preview.getByRole('heading', { name: target.slides[1]!.title })).toBeVisible();
  }
});

test('a multi-photo work reader and its remix keep all photographs in the exported manuscript', async ({ page }) => {
  const work = fixtures.multiPhoto;
  const photos = work.slides
    .map((slide, index) => {
      if (!slide.imageUrl) return null;
      const file = path.posix.basename(slide.imageUrl);
      return {
        slide: index,
        file,
        url: `/samples/${work.sample.folder}/${file}`,
        caption: slide.imagePrompt,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  expect(photos.length).toBeGreaterThanOrEqual(2);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + work.workPath);
  for (const { slide, url } of photos) {
    const picture = page.locator('.aimake-slide').nth(slide).locator('img').first();
    await expect(picture).toHaveAttribute('src', url);
    await expect.poll(() => picture.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(500);
  }
  const insetPhoto = photos.find(entry => entry.slide > 0 && Boolean(entry.caption));
  if (insetPhoto?.caption) {
    await expect(page.locator('.essay-figure figcaption')).toContainText(insetPhoto.caption.slice(0, 8));
  }
  await page.getByTestId('work-remix-link').click();
  await expect(page).toHaveURL(new RegExp(`sample=${escapeRegExp(work.key)}`));
  const preview = page.frameLocator('#preview-frame');
  let currentSlide = 0;
  for (const { slide, url } of photos) {
    while (currentSlide < slide) {
      await page.locator('#pg-next-slide').click();
      currentSlide++;
    }
    const picture = preview.locator(`#slide-${slide} img`).first();
    await expect(picture).toHaveAttribute('src', baseUrl + url);
    await expect.poll(() => picture.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(500);
  }
  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-drawer-download-md button').click(),
  ]);
  const markdown = await fs.readFile((await download.path())!, 'utf8');
  const exported = parseDeckMarkdown(markdown);
  for (const { slide, file } of photos) {
    const original = await fs.readFile(path.join('examples', work.sample.folder, 'assets', file));
    const mime = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    expect(exported.slides[slide]!.imageUrl === `data:${mime};base64,` + original.toString('base64')).toBe(true);
  }
});

async function diagramUpload(page: Page, name: string) {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 400; canvas.height = 100;
    const ctx = canvas.getContext('2d')!;
    ['#ff0000', '#00ff00', '#0000ff', '#ff00ff'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect((i % 2) * 360, Math.floor(i / 2) * 60, 40, 40);
    });
    return canvas.toDataURL('image/png');
  });
  return { name, mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1]!, 'base64') };
}

async function uploadFromCard(page: Page, file: Awaited<ReturnType<typeof diagramUpload>>) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'), page.getByTestId('pg-page-image').click(),
  ]);
  await chooser.setFiles(file);
}

// Read the displayed pixels, including the browser's object positioning and any ancestor clipping.
async function checkDiagramCorners(page: Page, figure: Locator, evidence: string) {
  await expect(figure).toBeVisible();
  // The imported preview iframe can resize after its image first becomes visible.
  // Require all four markers in the same frame, including after the resize.
  await expect.poll(async () => {
    const screenshot = await figure.screenshot({ path: evidence, animations: 'disabled' });
    return page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
      const found = [false, false, false, false];
      for (let i = 0; i < pixels.length; i += 4) {
        const x = (i / 4) % image.width;
        const y = Math.floor(i / 4 / image.width);
        const corner = (x < image.width / 2 ? 0 : 1) + (y < image.height / 2 ? 0 : 2);
        const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!;
        found[corner] ||= [r > 245 && g < 10 && b < 10, r < 10 && g > 245 && b < 10,
          r < 10 && g < 10 && b > 245, r > 245 && g < 10 && b > 245][corner]!;
      }
      return found;
    }, screenshot.toString('base64'));
  }, { timeout: 5000 }).toEqual([true, true, true, true]);
}

for (const width of [390, 1440]) {
  test('adds and replaces a local diagram on a new second card and reads it offline at ' + width, async ({ browser }, testInfo) => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width === 390 });
    try {
      const page = await context.newPage();
      await page.goto(baseUrl + '/playground/');
      if (width === 390) await page.locator('#btn-toggle-sidebar').click();
      await page.locator('[data-sample-key="starter"]').click();
      await page.getByTestId('pg-mode-edit').click();
      const source = page.locator('#md-input');
      const first = await source.inputValue();
      const diagram = await diagramUpload(page, '科技图解.png');
      await expect(page.getByTestId('pg-page-image')).toBeVisible();
      await page.locator('#btn-card-add-slide').click();
      await page.locator('#card-title').fill('刻度读数');
      const original = await source.inputValue();
      expect(original.startsWith(first + '\n\n---\n\n')).toBe(true);
      await uploadFromCard(page, diagram);
      const data = 'data:image/png;base64,' + diagram.buffer.toString('base64');
      const imageLine = '\n\n![科技图解](' + data + ')';
      const marked = original.replace('# 刻度读数', '<!-- image-placement: inset -->\n\n# 刻度读数');
      await expect(source).toHaveValue(marked + imageLine);
      await uploadFromCard(page, { ...diagram, name: '光谱图.png' });
      await expect(source).toHaveValue(marked + imageLine.replace('科技图解', '光谱图'));
      await page.getByTestId('pg-page-image').scrollIntoViewIfNeeded();
      await page.screenshot({ path: testInfo.outputPath('editor.png') });
      await page.getByTestId('pg-mode-preview').click();
      const image = page.frameLocator('#preview-frame').locator('#slide-1 img');
      await expect(image).toHaveAttribute('src', data);
      await checkDiagramCorners(page, image, testInfo.outputPath('preview.png'));
      await page.locator('#btn-open-export').click();
      const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('pg-export-html').click(),
      ]);
      const html = testInfo.outputPath('diagram.html');
      await download.saveAs(html);
      await context.setOffline(true);
      const offline = await context.newPage();
      await offline.goto(pathToFileURL(html).href);
      await expect(offline.locator('#slide-0 img')).toHaveCount(0);
      await expect(offline.locator('#slide-1 img')).toHaveAttribute('src', data);
      await checkDiagramCorners(offline, offline.locator('#slide-1 img'), testInfo.outputPath('offline.png'));
      await offline.locator('#slide-1').scrollIntoViewIfNeeded();
      await offline.screenshot({ path: testInfo.outputPath('reader.png') });
    } finally { await context.close(); }
  });
}

test('magazine photos keep their crop while an uploaded figure and its cover placement remain editable', async ({ page }, testInfo) => {
  const essay = fixtures.photoEssay;
  const insetSlideIndex = essay.slides.findIndex((slide, idx) => idx > 0 && Boolean(slide.imageUrl));
  expect(insetSlideIndex).toBeGreaterThan(0);

  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(essay.key));
  await page.getByTestId('pg-mode-edit').click();
  const source = page.locator('#md-input');
  const original = await source.inputValue();
  const frame = page.frameLocator('#preview-frame');
  await expect(frame.locator('#slide-0 .cover-backdrop')).toHaveCSS('object-fit', 'cover');
  await page.getByTestId('pg-cover-background').click();
  await expect(source).toHaveValue(original.replace('image-placement: background', 'image-placement: inset'));
  await expect(frame.locator('#slide-0 .essay-figure img')).toHaveCSS('object-fit', 'contain');
  await page.getByTestId('pg-cover-background').click();
  await expect(source).toHaveValue(original);
  await page.locator('#card-slide-pills button').nth(insetSlideIndex).click();
  await expect(frame.locator(`#slide-${insetSlideIndex} .essay-figure img`)).toHaveCSS('object-fit', 'cover');
  const diagram = await diagramUpload(page, '沿岸观测图.png');
  await uploadFromCard(page, { ...diagram, buffer: Buffer.from('unreadable') });
  await expect(page.locator('#toast')).toContainText(/\S+/);
  await expect(source).toHaveValue(original);
  await uploadFromCard(page, diagram);
  const replacement = frame.getByRole('img', { name: '沿岸观测图' });
  await expect(replacement).toHaveCSS('object-fit', 'contain');
  await expect(frame.locator(`#slide-${insetSlideIndex} figcaption`)).toHaveText('沿岸观测图');
  await checkDiagramCorners(page, replacement, testInfo.outputPath('magazine-inset.png'));
});

test('a mobile diagram imported into local Studio keeps its corners and original aspect in native outputs', async ({ page }, testInfo) => {
  const essay = fixtures.photoEssay;
  const insetSlideIndex = essay.slides.findIndex((slide, idx) => idx > 0 && Boolean(slide.imageUrl));
  expect(insetSlideIndex).toBeGreaterThan(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(essay.key));
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#card-slide-pills button').nth(insetSlideIndex).click();
  const file = await diagramUpload(page, '近岸频谱.png');
  await uploadFromCard(page, file);
  await expect(page.locator('#md-input')).toHaveValue(/!\[近岸频谱\]\(data:image\/png/);
  await page.locator('#btn-local-ai').click();
  const [draft] = await Promise.all([
    page.waitForEvent('download'), page.locator('#btn-download-for-ai').click(),
  ]);
  const filename = testInfo.outputPath('mobile.deck.md');
  await draft.saveAs(filename);
  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-inset-'));
  const deckPath = path.join(workspaceDir, 'existing.deck.md');
  await fs.writeFile(deckPath, '# Existing workspace');
  const studio = await startStudioServer({ workspaceDir, deckPath, registryPath: path.join(workspaceDir, 'recent.json') });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(studio.url);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('aimake:deeplink', {
      detail: { url: 'aimake://pane/import-draft' },
    })));
    await page.locator('#modal-import-deck #import-deck-file').setInputFiles(filename);
    await expect(page.locator(`[data-jump-slide="${insetSlideIndex}"]`)).toHaveAttribute('aria-current', 'page');
    const nativeFigure = page.frameLocator('#preview-frame').getByRole('img', { name: '近岸频谱' });
    await checkDiagramCorners(page, nativeFigure, testInfo.outputPath('studio.png'));
    const { activeDeckRel } = await page.request.get(studio.url + '/api/state').then(response => response.json());
    const activePath = path.join(workspaceDir, activeDeckRel);
    const doc = parseDeckMarkdown(await fs.readFile(activePath, 'utf8'), activePath);
    const expectedPlacements = essay.slides.map((slide, idx) => (idx === insetSlideIndex ? 'inset' : slide.imagePlacement));
    expect(parseDeckMarkdown(serializeDeckMarkdown(doc)).slides.map(slide => slide.imagePlacement)).toEqual(expectedPlacements);

    const [html] = await exportDeckBundle(doc, 'html', testInfo.outputPath('local.html'));
    const reader = await page.context().newPage();
    await reader.goto(pathToFileURL(html!).href);
    await checkDiagramCorners(reader, reader.getByRole('img', { name: '近岸频谱' }), testInfo.outputPath('local-html.png'));
    await reader.close();
    const [pdf] = await exportDeckBundle(doc, 'pdf', testInfo.outputPath('local.pdf'));
    expect((await fs.readFile(pdf!)).subarray(0, 5).toString('ascii')).toBe('%PDF-');

    const [pptx] = await exportDeckBundle(doc, 'pptx', testInfo.outputPath('local.pptx'));
    const archive = await JSZip.loadAsync(await fs.readFile(pptx!));
    const pptSlideNum = insetSlideIndex + 1;
    const xml = await archive.file(`ppt/slides/slide${pptSlideNum}.xml`)!.async('string');
    const relation = await archive.file(`ppt/slides/_rels/slide${pptSlideNum}.xml.rels`)!.async('string');
    const geometry = await page.evaluate(({ xml, relation }) => {
      const parse = (text: string) => new DOMParser().parseFromString(text, 'application/xml');
      const pic = parse(xml).getElementsByTagName('p:pic')[0]!;
      const size = pic.getElementsByTagName('a:ext')[0]!;
      const id = pic.getElementsByTagName('a:blip')[0]!.getAttribute('r:embed');
      const rel = [...parse(relation).getElementsByTagName('Relationship')].find(el => el.getAttribute('Id') === id)!;
      return { ratio: Number(size.getAttribute('cx')) / Number(size.getAttribute('cy')), crop: pic.getElementsByTagName('a:srcRect').length,
        asset: rel.getAttribute('Target')! };
    }, { xml, relation });
    expect(geometry.ratio).toBeCloseTo(4, 4);
    expect(geometry.crop).toBe(0);
    expect(await archive.file(path.posix.join('ppt/slides', geometry.asset))!.async('nodebuffer')).toEqual(file.buffer);
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('the same card attachment remains available and fitted through every installed Playground template', async ({ page }) => {
  await page.goto(baseUrl + '/playground/?sample=starter');
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#btn-card-add-slide').click();
  await uploadFromCard(page, await diagramUpload(page, '光谱.png'));
  await expect(page.frameLocator('#preview-frame').getByRole('img', { name: '光谱' })).toBeVisible();
  const select = page.locator('#template-select');
  const templates = await select.locator('option').evaluateAll(options => options.map(el => (el as HTMLOptionElement).value));
  expect(templates.length).toBe(totalInstalledTemplates);
  for (const id of templates) {
    await select.selectOption(id);
    await expect(page.locator('#char-count')).toContainText(id);
    await expect(page.getByTestId('pg-page-image')).toBeVisible();
    const image = page.frameLocator('#preview-frame').getByRole('img', { name: '光谱' });
    await expect(image).toBeVisible();
    await expect(image).toHaveCSS('object-fit', 'contain');
  }
});

test('discarding a late image after changing pages or reopening an identical manuscript preserves its exact source', async ({ page }) => {
  await page.goto(baseUrl + '/playground/');
  const raw = '# A\n\n::: speech\nNarration with ![science](./diagram.png)\n:::\n\n~~~markdown\n![science](./diagram.png)\n~~~\n\n' +
    '  ![science](./diagram.png)   \n\n<!-- cite: https://example.org | custom: Yes -->\n\n> unchanged';
  const original = '---\ntitle: Science\ntemplate: xhs-swiss-grid\ncustom: private\n---\n\n' + raw + '\n\n----\n\n' + raw + '\n';
  const manuscript = { name: 'science.deck.md', mimeType: 'text/markdown', buffer: Buffer.from(original) };
  const importer = page.locator('#pg-draft-file');
  await importer.setInputFiles(manuscript);
  await page.getByTestId('pg-mode-edit').click();
  const pills = page.locator('#card-slide-pills button');
  await pills.nth(1).click();
  const image = await diagramUpload(page, '轨道.png');
  await page.evaluate(() => {
    const decode = window.createImageBitmap.bind(window);
    window.createImageBitmap = (async (file: Blob) => {
      const bitmap = await decode(file);
      await new Promise<void>(resolve => {
        document.body.dataset.pendingTestImage = 'yes';
        window.addEventListener('resume-test-image', () => {
          delete document.body.dataset.pendingTestImage;
          resolve();
        }, { once: true });
      });
      return bitmap;
    }) as typeof window.createImageBitmap;
  });
  for (const change of ['page', 'manuscript']) {
    await uploadFromCard(page, image);
    await expect(page.locator('body')).toHaveAttribute('data-pending-test-image', 'yes');
    if (change === 'page') { await pills.nth(0).click(); await pills.nth(1).click(); }
    else { await importer.setInputFiles(manuscript); await pills.nth(1).click(); }
    await page.evaluate(() => new Promise<void>(resolve => {
      const observer = new MutationObserver(() => { observer.disconnect(); resolve(); });
      observer.observe(document.getElementById('toast')!, { childList: true, subtree: true });
      window.dispatchEvent(new Event('resume-test-image'));
    }));
    await expect(page.locator('#toast')).toContainText(/\S+/);
    await expect(page.locator('#md-input')).toHaveValue(original);
  }
  await page.reload();
  await importer.setInputFiles(manuscript);
  await page.getByTestId('pg-mode-edit').click();
  await pills.nth(1).click();
  await uploadFromCard(page, image);
  const index = original.lastIndexOf('![science](./diagram.png)');
  const markdown = '![轨道](data:image/png;base64,' + image.buffer.toString('base64') + ')';
  await expect(page.locator('#md-input')).toHaveValue(original.slice(0, index) + markdown + original.slice(index + '![science](./diagram.png)'.length).replace('custom: Yes -->', 'custom: Yes | image-placement: inset -->'));
});

test('expires news in an existing site build while keeping explicit sample links usable', async ({ page }) => {
  const latest = fixtures.latestNews!;
  const expiryTimestamp = Math.max(asOf.getTime(), newsExpiresAt(latest.sample.news!));
  await page.clock.setFixedTime(new Date(expiryTimestamp));
  await page.goto(baseUrl);
  await expect(page.locator('.featured-work:visible')).toHaveCount(0);
  await expect(page.locator('#works.hero-sample')).toBeVisible();
  await expect(page.locator('#news-empty')).toBeVisible();
  await expect(page.locator('.hero-sample-cover')).toBeVisible();

  const directSample = fixtures.archived ?? latest;
  await page.goto(baseUrl + '/playground/');
  await expect(page.locator(`[data-sample-key="${latest.key}"]`)).toHaveCount(0);
  await expect(page.locator(`[data-sample-key="${directSample.key}"]`)).toHaveCount(0);
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(directSample.key));
  await expect(page.frameLocator('#preview-frame').getByRole('heading', { name: directSample.slides[0]!.title })).toBeVisible();
});

test('hands the same photo draft to local AI and reopens it in Playground', async ({ page }) => {
  const sample = fixtures.coverPhoto;
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(sample.key));
  const preview = page.frameLocator('#preview-frame');
  await expect(preview.locator('.cover-backdrop')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(preview.locator('.cover-backdrop')).toHaveCSS('animation-name', 'none');

  await page.locator('#cover-background-file').setInputFiles(fixtures.replacementPhotoPath);
  const coverImage = preview.locator('img.cover-backdrop').first();
  await expect(coverImage).toHaveAttribute('src', /^data:image\/(?:jpeg|png);base64,/);
  await page.locator('#pg-next-slide').click();
  await page.locator('#btn-local-ai').click();
  const handoff = page.locator('#local-ai-dialog');
  await expect(handoff.getByTestId('pg-local-ai-desktop-link')).toHaveAttribute('href', 'aimake://pane/import-draft');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    handoff.locator('#btn-download-for-ai').click(),
  ]);
  const portable = await fs.readFile((await download.path())!);

  const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ai-handoff-'));
  const deckPath = path.join(workspaceDir, 'existing.deck.md');
  const existing = '---\ntitle: Existing work\n---\n\n# Keep me\n';
  await fs.writeFile(deckPath, existing);
  const studio = await startStudioServer({ workspaceDir, deckPath });
  try {
    await page.goto(studio.url);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('aimake:deeplink', {
      detail: { url: 'aimake://pane/import-draft' },
    })));
    const importer = page.locator('#modal-import-deck');
    await expect(importer).toBeVisible();
    await importer.locator('#import-deck-file').setInputFiles({
      name: `${sample.key}.deck.md`, mimeType: 'text/markdown', buffer: portable,
    });
    await expect(page.locator('#chat-input')).toBeFocused();
    await expect(page.locator('[data-jump-slide="1"]')).toHaveAttribute('aria-current', 'page');
    await page.locator('[data-jump-slide="0"]').click();
    await expect(preview.locator('img.cover-backdrop').first()).toHaveAttribute('src', /^data:image\/(?:jpeg|png);base64,/);
    const { activeDeckRel } = await page.request.get(studio.url + '/api/state').then(res => res.json());
    expect(portable.toString('utf8')).toContain('# aimake:resume-page 2');
    expect(await fs.readFile(path.join(workspaceDir, activeDeckRel), 'utf8')).toBe(portable.toString('utf8').replace('# aimake:resume-page 2\n', ''));
    expect(await fs.readFile(deckPath, 'utf8')).toBe(existing);

    await page.goto(baseUrl + '/playground/');
    await page.locator('#pg-draft-file').setInputFiles({
      name: `${sample.key}.deck.md`, mimeType: 'text/markdown', buffer: portable,
    });
    await expect(page.locator('#pg-slide-indicator')).toHaveText(/02/);
    await page.locator('#pg-prev-slide').click();
    await expect(preview.locator('img.cover-backdrop').first()).toHaveAttribute('src', /^data:image\/(?:jpeg|png);base64,/);
  } finally {
    await studio.close();
    await fs.rm(workspaceDir, { recursive: true, force: true });
  }
});

test('sources appear as a quiet action only when the manuscript has citations', async ({ page }) => {
  const cited = fixtures.cited;
  const firstRef = cited.noteRefs[0]!;
  const secondRef = cited.noteRefs[1]!;

  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(cited.key));
  const sources = page.locator('#btn-toggle-context-drawer');
  await expect(sources).toBeVisible();
  await expect(sources).toContainText(`(${cited.noteRefs.length})`);
  await expect(sources).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await sources.click();
  const drawer = page.locator('#context-drawer');
  await expect(drawer.locator('#source-list li')).toHaveCount(cited.noteRefs.length);
  const firstNote = drawer.locator('#source-list a').first();
  await expect(firstNote).toHaveAttribute('href', baseUrl + firstRef.href);
  const [notes] = await Promise.all([page.waitForEvent('popup'), firstNote.click()]);
  await expect(notes.locator(':target')).toHaveAttribute('id', firstRef.fragment);
  if (firstRef.firstHeading) {
    await expect(notes.getByRole('heading', { name: firstRef.firstHeading })).toBeInViewport();
  }
  await expect(notes.locator('#L' + firstRef.endLine)).toHaveCSS('background-color', 'rgb(217, 233, 217)');
  if (firstRef.nextLine) {
    await expect(notes.locator('#' + firstRef.nextLine)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await expect(notes.locator(`a[href="${cited.sample.news!.sourceUrl}"]`).first()).toBeVisible();
  await notes.getByTestId('work-notes-back-link').click();
  await expect(notes).toHaveURL(baseUrl + cited.workPath);
  await notes.locator(`#aimake-deck-root a[href="${secondRef.href}"]`).click();
  await expect(notes.locator(':target')).toHaveAttribute('id', secondRef.fragment);
  await notes.close();
  await page.keyboard.press('Escape');
  await expect(sources).toHaveAttribute('aria-expanded', 'false');
  await expect(sources).toBeFocused();

  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  await page.locator('#md-input').fill(portraitDraft);
  await expect(page.locator('#btn-toggle-context-drawer')).toBeHidden();
  await page.locator('#md-input').fill(portraitDraft.replace(
    '# 第一个画面',
    '<!-- scene: cover | cite: https://example.org/note -->\n# 第一个画面'
  ));
  await expect(sources).toContainText('(1)');
  await sources.click();
  await expect(drawer.locator('#source-list a')).toHaveAttribute('href', 'https://example.org/note');
});

test('WeChat copy reports rich text, plain Markdown and blocked clipboard accurately', async ({ page, context }) => {
  const sample = fixtures.coverPhoto;
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(sample.key));
  await page.locator('#pg-next-slide').click();
  const triggerCopyWechat = async () => {
    await page.locator('#btn-open-export').click();
    await page.locator('#btn-drawer-copy-wechat').click();
  };
  const toast = page.locator('#toast');
  await triggerCopyWechat();
  await expect(toast).toContainText(/微信|富文本/);
  const result = await page.evaluate(async () => {
    const item = (await navigator.clipboard.read())[0]!;
    const html = await (await item.getType('text/html')).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return [...doc.querySelectorAll<HTMLElement>('.aimake-slide')].map(slide => ({
      title: slide.querySelector('h1')?.textContent, hidden: slide.style.display === 'none',
    }));
  });
  expect(result).toHaveLength(sample.slides.length);
  expect(result.some(slide => slide.hidden)).toBe(false);
  expect(result[2]!.title).toContain(sample.slides[2]!.title);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: navigator.clipboard.writeText.bind(navigator.clipboard) },
    });
  });
  await triggerCopyWechat();
  await expect(toast).toContainText(/Markdown/);
  await page.evaluate(() => { Reflect.deleteProperty(navigator, 'clipboard'); });
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.locator('#md-input').inputValue());

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      write: () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')),
    } });
  });
  await triggerCopyWechat();
  await expect(toast).toContainText(/权限|失败/);
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await triggerCopyWechat();
  await expect(toast).toContainText(/剪贴板/);
});

test('linked presentation wins over an old draft and offers recovery', async ({ page }) => {
  await page.goto(baseUrl + '/playground/');
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  const markdown = page.locator('#md-input');
  await markdown.fill(portraitDraft);
  await expect(page.locator('#aspect-select')).toHaveValue('9:16');
  await page.reload();
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  await expect(markdown).toHaveValue(portraitDraft);

  await page.goto(baseUrl + '/playground/?sample=karpathy_wiki&template=xhs-swiss-grid&aspect=3%3A4&mode=play');
  await expect(page.locator('#editor-pane')).toBeHidden();
  await expect(page.locator('#template-select')).toHaveValue('xhs-swiss-grid');
  await expect(page.locator('#aspect-select')).toHaveValue('3:4');
  await expect(page.frameLocator('#preview-frame').getByRole('heading', { level: 1 }).first()).toContainText('LLM Wiki');
  await page.getByTestId('pg-restore-draft').click();
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  await expect(markdown).toHaveValue(portraitDraft);
  await expect(page.locator('#aspect-select')).toHaveValue('9:16');
});

test('narrow Playground restores the same remix after reload and exports the selected page at native aspect', async ({ page }) => {
  const sample = fixtures.coverPhoto;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + `/playground/?sample=${encodeURIComponent(sample.key)}&template=xhs-warm-magazine&aspect=3%3A4`);
  const frame = page.frameLocator('#preview-frame');
  const slide = frame.locator('#slide-0');
  await expect(slide).toBeVisible();
  await expect(page.locator('#editor-pane')).toBeHidden();
  const box = await slide.boundingBox();
  expect(box!.width).toBeGreaterThan(280);
  expect(box!.width / box!.height).toBeCloseTo(3 / 4, 2);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(391);

  await page.getByTestId('pg-mode-edit').click();
  await expect(page.locator('#editor-pane')).toBeVisible();
  await expect(page.locator('#stage-pane')).toBeHidden();
  const title = page.locator('#card-title');
  await title.fill('Model');
  await title.pressSequentially(' size');
  await page.getByTestId('pg-mode-preview').click();
  await expect(frame.getByRole('heading', { name: 'Model size' })).toBeVisible();
  await page.reload();
  await expect(frame.getByRole('heading', { name: 'Model size' })).toBeVisible();
  await page.locator('#pg-next-slide').click();
  await page.locator('#pg-next-slide').click();
  await page.locator('#pg-view-mode').click();
  await page.locator('#btn-open-export').click();
  const drawerPng = page.getByTestId('pg-export-png');
  const [download] = await Promise.all([page.waitForEvent('download'), drawerPng.click()]);
  const filename = download.suggestedFilename();
  expect(filename).toMatch(/^第03页-.+\.png$/);
  const content = await fs.readFile((await download.path())!);
  expect(content.subarray(1, 4).toString()).toBe('PNG');
  expect(content.readUInt32BE(16)).toBe(2160);
  expect(content.readUInt32BE(20)).toBe(2880);
  expect(content.length).toBeGreaterThan(6_000);
  const pngLink = page.getByTestId('pg-png-download-link');
  await expect(pngLink).toBeVisible();
  await expect(pngLink).toHaveAttribute('download', filename);
  await expect(drawerPng).toBeEnabled();

  await page.goto(baseUrl + '/playground/?sample=karpathy_wiki&template=xhs-swiss-grid');
  await expect(frame.getByRole('heading', { level: 1 }).first()).toContainText('LLM Wiki');
  await expect(page.getByTestId('pg-restore-draft')).toBeVisible();
});

test('PNG toolbar renders the built-in photo and paper templates retain readable dark palettes', async ({ page }) => {
  const sample = fixtures.coverPhoto;
  const bulletSlideIndex = sample.slides.findIndex((slide, idx) => idx > 0 && slide.bullets.length > 0);
  expect(bulletSlideIndex).toBeGreaterThan(0);

  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(sample.key));
  let frame = page.frameLocator('#preview-frame');
  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('pg-export-png').click()]);
  await page.locator('#btn-close-export').click();
  const content = await fs.readFile((await download.path())!);
  const colors = await page.evaluate(async data => {
    const image = new Image();
    image.src = data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0, 64, 64);
    const samples = ctx.getImageData(16, 20, 32, 32).data;
    return new Set(Array.from({ length: samples.length / 4 }, (_, i) =>
      samples.slice(i * 4, i * 4 + 3).join(',')
    )).size;
  }, 'data:image/png;base64,' + content.toString('base64'));
  expect(colors).toBeGreaterThan(100);

  const markdown = page.locator('#md-input');
  const manuscript = await markdown.inputValue();
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  await markdown.fill(manuscript.replace(/^---\n/, '---\ntheme: dark\n'));
  await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (let i = 0; i < bulletSlideIndex; i++) {
    await page.locator('#pg-next-slide').click();
  }
  for (const template of ['xhs-morandi-cream', 'xhs-apple-notes']) {
    await page.locator('#template-select').selectOption(template);
    frame = page.frameLocator('#preview-frame');
    const item = frame.locator(`#slide-${bulletSlideIndex} .bullet-list li`).first();
    await expect(item).toBeVisible();
    await expect(item).toHaveCSS('color', 'rgb(241, 245, 249)');
    await expect(item).toHaveCSS('background-color', 'rgb(26, 30, 41)');
  }
});

test('blocked browser storage keeps an editable manuscript and explicit download', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage blocked'); };
    Storage.prototype.setItem = () => { throw new Error('Storage blocked'); };
  });
  await page.goto(baseUrl + '/playground/');
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  await page.locator('#md-input').fill(portraitDraft);
  await expect(page.locator('#draft-storage-status')).toContainText(/下载|原稿/);
  await page.locator('#btn-open-export').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-drawer-download-md button').click(),
  ]);
  expect(await fs.readFile((await download.path())!, 'utf8')).toBe(portraitDraft);
});

test('appearance, preview controls and template choices work across keyboard and pointer', async ({ page }) => {
  const sample = fixtures.coverPhoto;
  const totalSlides = sample.slides.length;
  await page.goto(baseUrl + '/playground/?sample=' + encodeURIComponent(sample.key));
  const source = page.locator('#md-input');
  const original = await source.inputValue();
  const footer = page.getByRole('contentinfo');
  const appearance = footer.locator('#pg-appearance');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    const preferences = await appearance.boundingBox();
    const toolbar = await footer.locator('.pg-stage-dock').boundingBox();
    expect(preferences!.x).toBeLessThanOrEqual(16);
    expect(preferences!.x + preferences!.width + 4).toBeLessThanOrEqual(toolbar!.x);
    expect(toolbar!.x + toolbar!.width).toBeLessThanOrEqual(width);
    expect(preferences!.y).toBeGreaterThan(toolbar!.y - preferences!.height);
  }
  await appearance.selectOption('paper');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper');
  const pageTheme = await page.frameLocator('#preview-frame').locator('html').getAttribute('data-theme');
  await appearance.selectOption('dark');
  await expect(page.frameLocator('#preview-frame').locator('html')).toHaveAttribute('data-theme', pageTheme!);
  await page.reload();
  await expect(appearance).toHaveValue('dark');
  await expect(page.locator('#pg-prev-slide')).toBeDisabled();
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#btn-card-add-slide').click();
  await expect(page.locator('#pg-slide-indicator')).toHaveText(`02 / ${pad2(totalSlides + 1)}`);
  await expect(source).toHaveValue(/# 新卡片/);
  await page.locator('#btn-card-dup-slide').click();
  await expect(page.locator('#pg-slide-indicator')).toHaveText(`03 / ${pad2(totalSlides + 2)}`);
  await page.locator('#btn-card-del-slide').click();
  await page.locator('#pg-prev-slide').click();
  await page.locator('#btn-card-del-slide').click();
  await page.getByTestId('pg-mode-preview').click();
  await expect(source).toHaveValue(original);
  const templates = page.getByTestId('pg-open-templates');
  await templates.click();
  const dialog = page.locator('#template-drawer');
  await expect(dialog.locator('#btn-close-template-drawer')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.locator('.drawer-card').last()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(templates).toBeFocused();
  await templates.press('Enter');
  await dialog.locator('[data-drawer-apply="xhs-swiss-grid"]').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#template-select')).toHaveValue('xhs-swiss-grid');
  await page.locator('#pg-next-slide').focus();
  await page.keyboard.press('PageDown');
  await expect(page.locator('#pg-slide-indicator')).toHaveText(`03 / ${pad2(totalSlides)}`);
  await page.keyboard.press('f');
  await expect(page.locator('body')).toHaveClass(/fullscreen-mode/);
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).not.toHaveClass(/fullscreen-mode/);
});

test('homepage commands run from a blank directory and denied clipboard access selects the exact command', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('denied'); } } });
    document.execCommand = () => false;
  });
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-site-cli-'));
  const commandLine = path.resolve('dist/cli.js');
  const run = promisify(execFile);
  try {
    const commands: string[] = [];
    for (const lang of ['zh', 'en', 'ja', 'ko']) {
      await page.goto(baseUrl + '/' + lang + '/#cli');
      for (const [index, tab] of (await page.locator('[data-scenario-id]').all()).entries()) {
        await tab.click();
        const command = await page.locator('#terminal-active-cmd').innerText();
        expect(command).toMatch(/^aimake /);
        if (lang === 'zh') {
          commands.push(command);
          await run(process.execPath, [commandLine, ...command.split(' ').slice(1)], { cwd: directory });
        } else {
          expect(command).toBe(commands[index]);
        }
      }
    }
    const journal = path.join(directory, 'journal');
    const coverDeckPath = path.join(journal, JOURNAL_COVER_DECK);
    const coverDeck = parseDeckMarkdown(await fs.readFile(coverDeckPath, 'utf8'), coverDeckPath);
    const rendered = await fs.readFile(path.join(journal, 'exports/cygnus.html'), 'utf8');
    expect(rendered).toContain(coverDeck.frontmatter.title);
    expect(rendered).toContain('data:image/jpeg;base64,');
    const receipt = JSON.parse(await fs.readFile(path.join(journal, 'exports/issue-01/receipt.json'), 'utf8'));
    expect(receipt.results.every((target: { status: string }) => target.status === 'packaged')).toBe(true);
    for (const file of ['.codex/config.toml', '.mcp.json', 'opencode.json']) {
      expect((await fs.stat(path.join(journal, file))).size).toBeGreaterThan(0);
    }
    await page.goto(baseUrl + '/zh/#cli');
    await page.locator('#btn-copy-terminal').click();
    await expect(page.getByRole('status')).toHaveText(/\S+/);
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(commands[0]);
    await page.goto(baseUrl + '/zh/templates/xhs-swiss-grid/');
    await page.locator('#detail-cli-copy').click();
    await expect(page.getByRole('status')).toHaveText(/\S+/);
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(await page.locator('.detail-cli-code').innerText());
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('mobile PNG ZIP keeps the selected page and retries an interrupted export without partial downloads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/playground/');
  await page.getByTestId('pg-mode-edit').click();
  await page.locator('#tab-mode-source').click();
  const source = page.locator('#md-input');
  await source.fill(portraitDraft);
  await page.getByTestId('pg-mode-preview').click();
  await page.locator('#btn-open-export').click();
  const drawer = page.locator('#export-drawer');
  const [firstPng] = await Promise.all([
    page.waitForEvent('download'), drawer.getByTestId('pg-export-png').click(),
  ]);
  const firstPage = await fs.readFile((await firstPng.path())!);
  await drawer.locator('#btn-close-export').click();
  await page.locator('#pg-next-slide').click();
  await page.locator('#btn-open-export').click();
  const zipButton = drawer.getByTestId('pg-export-zip');
  const zipStatus = drawer.locator('#png-zip-status');
  let downloads = 0;
  page.on('download', () => { downloads++; });
  expect(await page.evaluate(() => 'JSZip' in window)).toBe(false);
  const [download] = await Promise.all([
    page.waitForEvent('download'), zipButton.evaluate(button => { button.click(); button.click(); }),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  const archive = await JSZip.loadAsync(await fs.readFile((await download.path())!), { checkCRC32: true });
  const names = Object.keys(archive.files);
  expect(names).toHaveLength(2);
  expect(names[0]).toMatch(/^第01页-.+\.png$/);
  expect(names[1]).toMatch(/^第02页-.+\.png$/);
  const images = await Promise.all(names.map(name => archive.file(name)!.async('nodebuffer')));
  const [reference, first, second] = await page.evaluate(async files => {
    return Promise.all(files.map(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 90;
      canvas.height = 160;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    }));
  }, [firstPage, ...images].map(png => png.toString('base64')));
  // Chrome may round an antialiased edge by one channel level between renders.
  expect(first.every((value, i) => Math.abs(value - reference[i]) <= 2)).toBe(true);
  expect(first.some((value, i) => Math.abs(value - second[i]) > 20)).toBe(true);
  for (const png of images) {
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([2160, 3840]);
  }
  await expect(zipStatus).toContainText(/2/);
  await expect(page.locator('#pg-slide-indicator')).toHaveText('02 / 02');
  await expect(source).toHaveValue(portraitDraft);
  expect(downloads).toBe(1);

  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    let count = 0;
    HTMLCanvasElement.prototype.toBlob = function(callback, ...args) {
      if (++count === 2) {
        HTMLCanvasElement.prototype.toBlob = encode;
        callback(null);
      } else {
        encode.call(this, callback, ...args);
      }
    };
  });
  await zipButton.click();
  await expect(zipStatus).toContainText(/2.*失败|失败/);
  await expect(drawer.getByTestId('pg-png-zip-link')).toBeHidden();
  expect(downloads).toBe(1);
  await expect(zipButton).toBeEnabled();
  await Promise.all([page.waitForEvent('download'), zipButton.click()]);
  await expect(zipStatus).toContainText(/2/);
  await expect(source).toHaveValue(portraitDraft);
});

test('private workspace citations show the label in the Playground and its offline reader', async ({ page, context }) => {
  const draft = '---\ntitle: 像素实验\ntemplate: xhs-warm-magazine\n---\n\n<!-- scene: sample | cite: ../wiki/私有数据.md#L5 | cite-label: 本地实验记录 -->\n# 样本对照';
  await page.goto(baseUrl + '/playground/');
  await page.locator('#pg-draft-file').setInputFiles({
    name: 'pixel.deck.md', mimeType: 'text/markdown', buffer: Buffer.from(draft),
  });
  await page.getByTestId('pg-mode-preview').click();
  await expect(page.frameLocator('#preview-frame').locator('.footer-bar > span').first()).toHaveText('本地实验记录');
  await page.locator('#btn-toggle-context-drawer').click();
  await expect(page.locator('#source-list')).toContainText('本地实验记录');
  await expect(page.locator('#source-list a')).toHaveCount(0);
  await page.locator('#btn-close-context-drawer').click();
  await page.locator('#btn-open-export').click();
  const [file] = await Promise.all([
    page.waitForEvent('download'), page.getByTestId('pg-export-html').click(),
  ]);
  const html = await fs.readFile((await file.path())!, 'utf8');
  expect(html).not.toContain('私有数据.md');
  const reader = await context.newPage();
  await reader.setContent(html);
  await expect(reader.locator('.footer-bar > span').first()).toHaveText('本地实验记录');
  await expect(reader.locator('.footer-bar a')).toHaveCount(0);
});
