import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import { listMarketplaceCatalog } from '../marketplace/index.js';
import { buildWebPlaygroundHtml, extractTemplatePaletteFromCss } from './playground-builder.js';
import { buildFeaturedWorks, featuredWorkPagePath, type FeaturedNewsWork } from './featured-works.js';
import { writeJournalDownload } from './workspace-download.js';
import { writeFeaturedWorkPage } from './work-page.js';
import { CURATED_TECH_SAMPLES, recentNews, type CuratedTechSample } from '../samples/catalog.js';
import { languages, type SiteLang } from './pages/i18n.js';
import { renderLandingHtml } from './pages/landing.js';
import { createSampleDeckForTemplate, renderTemplateDetailHtml } from './pages/template-detail.js';
import { buildLlmsTxt, buildRadarPayload, buildSitemapXml, buildVercelConfig } from './pages/feeds.js';
import { renderBrandTokenSvg, stripDecorEmoji } from './sections/chrome.js';
import { INITIAL_VISIBLE_TEMPLATES } from './sections/templates-gallery.js';

export { INITIAL_VISIBLE_TEMPLATES, renderBrandTokenSvg, stripDecorEmoji };

export const paletteCache = new Map<string, { bg: string; surface: string; ink: string; accent: string }>();

export function getTemplatePalette(tplId: string): { bg: string; surface: string; ink: string; accent: string } {
  const cached = paletteCache.get(tplId);
  if (cached) return cached;
  let css = '';
  try {
    const html = fsSync.readFileSync(path.join(PACKAGE_ROOT, 'templates', tplId, 'template.html'), 'utf8');
    const m = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    if (m) css = m[1];
  } catch {
    css = '';
  }
  const pal = extractTemplatePaletteFromCss(css);
  paletteCache.set(tplId, pal);
  return pal;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findPackageRoot(): string {
  let cur = __dirname;
  for (let i = 0; i < 5; i++) {
    if (fsSync.existsSync(path.join(cur, 'templates')) && fsSync.existsSync(path.join(cur, 'package.json'))) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, 'templates')) && fsSync.existsSync(path.join(cwd, 'package.json'))) {
    return cwd;
  }
  return path.resolve(__dirname, '..', '..');
}

const PACKAGE_ROOT = findPackageRoot();

export async function buildStaticSite(
  outDir: string,
  { asOf = new Date(), samples = CURATED_TECH_SAMPLES }: { asOf?: Date; samples?: readonly CuratedTechSample[] } = {},
): Promise<{
  pagesWritten: number;
  sitemapUrlCount: number;
}> {
  const catalog = await listMarketplaceCatalog();
  const templates = catalog.templates;
  const packs = catalog.packs;
  const langs = Object.keys(languages) as SiteLang[];
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(path.join(outDir, 'brand'), { recursive: true });

  // Copy comprehensive official brand assets from assets/brand
  const brandSrc = path.resolve(PACKAGE_ROOT, 'assets/brand');
  try {
    await fs.cp(brandSrc, path.join(outDir, 'brand'), { recursive: true });
    // Also copy icons/icon-192.png to brand/icon-192.png for backwards compatibility
    await fs.copyFile(
      path.join(brandSrc, 'icons/icon-192.png'),
      path.join(outDir, 'brand/icon-192.png')
    );
    await fs.copyFile(
      path.join(brandSrc, 'icons/favicon.ico'),
      path.join(outDir, 'favicon.ico')
    );
  } catch {
    // Fallback minimal valid 1x1 PNG if built outside full workspace
    const minimalPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    await fs.writeFile(path.join(outDir, 'brand', 'icon-192.png'), minimalPng);
  }

  const [featuredWorks] = await Promise.all([buildFeaturedWorks(PACKAGE_ROOT, outDir, samples), writeJournalDownload(outDir)]);
  const currentWorks = recentNews(featuredWorks, asOf);
  const asOfDate = asOf.toISOString().slice(0, 10);
  // The showcase is a dated example. Only the radar and the recent-work shelf expire.
  const heroWork =
    featuredWorks.find((work): work is FeaturedNewsWork => work.key === 'pantone_2027_aqua'
      && Boolean(work.secondaryCoverUrl) && !!work.news && work.news.publishedAt <= asOfDate)
    ?? currentWorks.find((work): work is FeaturedNewsWork => Boolean(work.secondaryCoverUrl))
    ?? featuredWorks.find((work): work is FeaturedNewsWork => Boolean(work.secondaryCoverUrl) && !!work.news && work.news.publishedAt <= asOfDate)
    ?? currentWorks[0]
    ?? featuredWorks.find((work): work is FeaturedNewsWork => !!work.news && work.news.publishedAt <= asOfDate);

  const urls: string[] = [
    'https://aimake.cc/',
    'https://aimake.cc/playground/',
  ];
  let pagesWritten = 0;

  // A shared work remains readable after its topic leaves the rolling news list.
  for (const work of featuredWorks) {
    if (!work.news || work.news.publishedAt > asOf.toISOString().slice(0, 10)) continue;
    await writeFeaturedWorkPage(outDir, { ...work, news: work.news });
    urls.push('https://aimake.cc' + featuredWorkPagePath(work));
    pagesWritten++;
    if (work.notes) {
      urls.push('https://aimake.cc' + work.notes.url);
      pagesWritten++;
    }
  }

  // Generate interactive Web Studio & Playground
  const playgroundHtml = await buildWebPlaygroundHtml(templates, PACKAGE_ROOT, {
    brandMark: renderBrandTokenSvg(23, false),
    featuredWorks,
    asOf,
  });
  const playgroundDir = path.join(outDir, 'playground');
  await fs.mkdir(playgroundDir, { recursive: true });
  await fs.writeFile(path.join(playgroundDir, 'index.html'), playgroundHtml, 'utf8');
  pagesWritten++;

  // Copy template preview thumbnails for Playground 36-template drawer
  for (const tpl of templates) {
    const srcPreview = path.join(PACKAGE_ROOT, 'templates', tpl.id, 'preview.png');
    if (fsSync.existsSync(srcPreview)) {
      const destSiteDir = path.join(outDir, 'templates', tpl.id);
      await fs.mkdir(destSiteDir, { recursive: true });
      await fs.copyFile(srcPreview, path.join(destSiteDir, 'preview.png'));
      const destPgDir = path.join(playgroundDir, 'templates', tpl.id);
      await fs.mkdir(destPgDir, { recursive: true });
      await fs.copyFile(srcPreview, path.join(destPgDir, 'preview.png'));
    }
  }

  // Legacy /studio/ alias: keep a lightweight canonical redirect to /playground/ instead of duplicating the full bundle
  const studioDir = path.join(outDir, 'studio');
  await fs.mkdir(studioDir, { recursive: true });
  const studioRedirectHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="robots" content="noindex,follow" />
  <link rel="canonical" href="https://aimake.cc/playground/" />
  <meta http-equiv="refresh" content="0;url=/playground/" />
  <title>Redirecting to Aimake Playground…</title>
  <script>window.location.replace('/playground/' + window.location.search + window.location.hash);</script>
</head>
<body>
  <p>Aimake Web Studio has moved to <a href="/playground/">/playground/</a>.</p>
</body>
</html>
`;
  await fs.writeFile(path.join(studioDir, 'index.html'), studioRedirectHtml, 'utf8');
  pagesWritten++;

  const templatesCtx = { packageRoot: PACKAGE_ROOT, getTemplatePalette };

  for (const lang of langs) {
    const langDir = path.join(outDir, lang);
    await fs.mkdir(path.join(langDir, 'templates'), { recursive: true });

    const indexHtml = renderLandingHtml(lang, templates, packs, `https://aimake.cc/${lang}/`, currentWorks, templatesCtx, heroWork);
    await fs.writeFile(path.join(langDir, 'index.html'), indexHtml, 'utf8');
    urls.push(`https://aimake.cc/${lang}/`);
    pagesWritten++;

    if (lang === 'zh') {
      const rootHtml = renderLandingHtml('zh', templates, packs, 'https://aimake.cc/zh/', currentWorks, templatesCtx, heroWork);
      await fs.writeFile(path.join(outDir, 'index.html'), rootHtml, 'utf8');
      pagesWritten++;
    }

    for (const tpl of templates) {
      const tplSlugDir = path.join(langDir, 'templates', tpl.id);
      await fs.mkdir(tplSlugDir, { recursive: true });

      const sampleDeck = createSampleDeckForTemplate(tpl, lang);
      const { html: previewDoc } = await compileDeckToHtml(sampleDeck, { editable: false });
      await fs.writeFile(path.join(tplSlugDir, 'preview.html'), previewDoc, 'utf8');

      const seoPage = renderTemplateDetailHtml(lang, tpl);
      await fs.writeFile(path.join(tplSlugDir, 'index.html'), seoPage, 'utf8');
      urls.push(`https://aimake.cc/${lang}/templates/${tpl.id}/`);
      pagesWritten += 2;
    }
  }

  // Generate public static remote radar API (https://aimake.cc/api/radar.json)
  const apiDir = path.join(outDir, 'api');
  await fs.mkdir(apiDir, { recursive: true });
  const radarApiDir = path.join(apiDir, 'radar');
  await fs.mkdir(radarApiDir, { recursive: true });

  const radarPayload = buildRadarPayload(currentWorks, asOf);
  const radarJson = JSON.stringify(radarPayload, null, 2);
  await fs.writeFile(path.join(apiDir, 'radar.json'), radarJson, 'utf8');
  await fs.writeFile(path.join(radarApiDir, 'index.json'), radarJson, 'utf8');
  const revision = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  await fs.writeFile(
    path.join(apiDir, 'health.json'),
    JSON.stringify({ status: 'ok', service: 'aimake-radar-api', timestamp: Date.now(), revision: /^[0-9a-f]{40}$/i.test(revision || '') ? revision : undefined }, null, 2),
    'utf8'
  );

  await fs.writeFile(path.join(outDir, 'sitemap.xml'), buildSitemapXml(urls, asOf.toISOString().slice(0, 10)), 'utf8');
  await fs.writeFile(path.join(outDir, 'CNAME'), 'aimake.cc\n', 'utf8');
  await fs.writeFile(
    path.join(outDir, 'robots.txt'),
    [
      'User-agent: *',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: ChatGPT-User',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      'Sitemap: https://aimake.cc/sitemap.xml',
      '',
    ].join('\n'),
    'utf8'
  );
  await fs.writeFile(path.join(outDir, 'llms.txt'), buildLlmsTxt(templates.length, packs.length), 'utf8');
  await fs.writeFile(
    path.join(outDir, '8d470adea45f876b543ff67d291aa27f.txt'),
    '8d470adea45f876b543ff67d291aa27f',
    'utf8'
  );
  await fs.writeFile(
    path.join(outDir, 'vercel.json'),
    JSON.stringify(buildVercelConfig(), null, 2),
    'utf8'
  );

  return { pagesWritten, sitemapUrlCount: urls.length };
}
