import { featuredWorkPagePath, featuredWorkUrl, type FeaturedNewsWork } from '../featured-works.js';
import { journalDownloadPath } from '../workspace-download.js';
import { newsExpiresAt } from '../../samples/catalog.js';
import {
  NEWS_LABELS,
  PROMO_VIDEO_LABELS,
  SAMPLE_DOWNLOAD_LABELS,
  WORKS_LABELS,
  type LangCopy,
  type SiteLang,
} from '../pages/i18n.js';
import { esc, MACOS_RELEASE_URL, MEDIA_CDN_BASE } from './chrome.js';

export function renderHeroSection(
  lang: SiteLang,
  copy: LangCopy,
  featuredWorks: FeaturedNewsWork[],
  heroWork?: FeaturedNewsWork
): string {
  const sampleDownload = SAMPLE_DOWNLOAD_LABELS[lang];
  return `  <!-- HERO -->
  <header class="hero">
    <div class="container hero-split">
      <div>
        <h1 class="hero-headline" data-testid="hero-headline">
          <span>${esc(copy.heroTitleMain)}</span>
          <span class="hero-headline-accent">${esc(copy.heroTitleAccent)}</span>
        </h1>
        <p class="lead">${copy.heroSub.map(line => `<span>${esc(line)}</span>`).join(' ')}</p>
        <div class="hero-cta-group">
          <a class="btn-primary" data-testid="hero-primary-cta" href="/playground/">
            ${esc(copy.primaryCta)} <span aria-hidden="true">→</span>
          </a>
          <a class="btn-secondary" href="${MACOS_RELEASE_URL}">${esc(copy.downloadCta)}</a>
        </div>
        <a class="hero-workspace-link" data-testid="hero-workspace-download" href="${journalDownloadPath}" download>${esc(sampleDownload)}</a>
      </div>
      ${heroWork ? `
      <figure class="hero-sample" data-testid="hero-sample" data-sample-key="${esc(heroWork.key)}"${featuredWorks.length ? '' : ' id="works"'}>
        <a class="hero-sample-art" href="${esc(featuredWorkPagePath(heroWork))}" aria-label="${esc(heroWork.title)}">
          <img class="hero-sample-cover" src="${esc(heroWork.coverUrl)}" width="768" height="1024" fetchpriority="high" alt="${esc(copy.heroSample.coverAlt)}">
          ${heroWork.secondaryCoverUrl ? `<img class="hero-sample-checklist" src="${esc(heroWork.secondaryCoverUrl)}" width="690" height="920" alt="${esc(copy.heroSample.checklistAlt)}">` : ''}
        </a>
        <figcaption>
          <span class="hero-sample-details"><strong>${esc(copy.heroSample.title)}</strong> ${esc(copy.heroSample.details)} · <time datetime="${esc(heroWork.news.publishedAt)}">${esc(heroWork.news.publishedAt)}</time></span>
          <a class="hero-sample-link" data-testid="hero-sample-remix" href="${esc(featuredWorkUrl(heroWork))}">${esc(copy.heroSample.action)} <span aria-hidden="true">↗</span></a>
        </figcaption>
      </figure>` : ''}
    </div>
  </header>`;
}

export function renderPromoVideoSection(lang: SiteLang): string {
  const promoVideoLabels = PROMO_VIDEO_LABELS[lang];
  return `  <!-- PRODUCT PROMO VIDEO -->
  <section id="promo-video" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">${esc(promoVideoLabels.eyebrow)}</div>
        <h2>${esc(promoVideoLabels.heading)}</h2>
        <p>${esc(promoVideoLabels.sub)}</p>
      </div>
      <div class="promo-video-shell">
        <video
          controls
          playsinline
          preload="none"
          crossorigin="anonymous"
          data-defer-poster="/brand/media/aimake-studio-promo-poster.jpg"
          src="${MEDIA_CDN_BASE}/videos/aimake-studio/v8-flagship/promo.mp4?v=20261227"
          aria-label="${esc(promoVideoLabels.aria)}"
        >
          <track kind="subtitles" src="${MEDIA_CDN_BASE}/videos/aimake-studio/v8-flagship/subtitles.vtt?v=20261227" srclang="zh" label="中文字幕" />
        </video>
      </div>
    </div>
  </section>`;
}

export function renderFeaturedWorksSection(
  lang: SiteLang,
  featuredWorks: FeaturedNewsWork[]
): string {
  if (!featuredWorks.length) return '';
  const worksLabels = WORKS_LABELS[lang];
  const featuredWorksHtml = featuredWorks.map((work) => `
    <a class="featured-work${work.aspect === '16:9' ? ' is-landscape' : ''}" data-testid="featured-work-card" data-sample-key="${esc(work.key)}" data-news-expires="${newsExpiresAt(work.news)}" href="${esc(featuredWorkPagePath(work))}">
      <div class="featured-work-media">
        <img data-defer-src="${esc(work.coverUrl)}" alt="" decoding="async"><noscript><img src="${esc(work.coverUrl)}" alt="" loading="lazy" decoding="async"></noscript>
      </div>
      <div class="featured-work-body">
        <div class="featured-work-meta"><time datetime="${work.news.publishedAt}">${work.news.publishedAt.slice(5).replace('-', '.')}</time> · ${esc(worksLabels[work.format])} · ${esc(work.aspect)}</div>
        <h3>${esc(work.title)}</h3>
        <p>${esc(work.description[lang])}</p>
      </div>
    </a>`).join('\n');

  return `
  <section id="works" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(worksLabels.heading)}</h2>
      </div>
      <div class="works-grid">
        ${featuredWorksHtml}
      </div>
    </div>
  </section>`;
}

export function renderRadarSection(
  lang: SiteLang,
  featuredWorks: FeaturedNewsWork[]
): string {
  const newsLabels = NEWS_LABELS[lang];
  const radarCardsHtml = featuredWorks.map(work => `
    <article class="radar-card" data-testid="radar-card" data-sample-key="${esc(work.key)}" data-news-expires="${newsExpiresAt(work.news)}">
      <div>
        <div class="radar-card-head">
          <time datetime="${work.news.publishedAt}">${work.news.publishedAt.slice(5).replace('-', '.')}</time>
          <span>${esc(work.news.publisher)}</span>
        </div>
        <h3 class="radar-title"><a href="${esc(featuredWorkPagePath(work))}">${esc(work.title)}</a></h3>
        <p class="radar-summary">${esc(work.description[lang])}</p>
      </div>
      <div class="radar-foot">
        <a href="${esc(work.news.sourceUrl)}">${esc(newsLabels.source)} ↗</a>
        <a href="${esc(work.news.discussionUrl)}">${esc(newsLabels.discussion)} ↗</a>
      </div>
    </article>`).join('\n');

  return `  <section id="radar" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(newsLabels.heading)}</h2>
        <a href="/api/radar.json">${esc(newsLabels.json)} ↗</a>
      </div>
      <div class="radar-grid" id="landing-radar-grid">
        ${radarCardsHtml}
      </div>
      <p id="news-empty"${featuredWorks.length ? ' hidden' : ''}>${esc(newsLabels.empty)}</p>
    </div>
  </section>`;
}
