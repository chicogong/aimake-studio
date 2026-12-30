import { featuredWorkPagePath, type FeaturedNewsWork } from '../featured-works.js';
import { newsExpiresAt } from '../../samples/catalog.js';
import {
  NEWS_LABELS,
  PROMO_VIDEO_LABELS,
  WORKS_LABELS,
  type LangCopy,
  type SiteLang,
} from '../pages/i18n.js';
import { esc, MACOS_RELEASE_URL, MEDIA_CDN_BASE } from './chrome.js';

const HERO_ONE_SOURCE_COPY: Record<
  SiteLang,
  {
    subtitle: string;
    flowBadge: string;
    sourceLabel: string;
    outputs: { label: string; img: string; alt: string; href: string }[];
    v3Eyebrow: string;
    v3Heading: string;
    v3Sub: string;
    tabs: { id: string; label: string; desc: string }[];
    chapters: { time: number; label: string }[];
  }
> = {
  zh: {
    subtitle: '写一份本地 Markdown，生成小红书图文、可编辑 PPT、公众号与旁白短视频。',
    flowBadge: '一稿多成 · Aimake Studio V3',
    sourceLabel: '1 份 Markdown 原稿 → 4 种成片',
    outputs: [
      { label: '小红书图文', img: '/brand/template-previews/xhs-warm-magazine.webp', alt: '小红书图文成品预览', href: '/playground/?template=xhs-warm-magazine' },
      { label: '可编辑 PPT', img: '/brand/template-previews/ppt-executive-16x9.webp', alt: '可编辑 PPT 成品预览', href: '/playground/?template=ppt-executive-16x9' },
      { label: '公众号长文', img: '/brand/template-previews/wechat-editorial-article.webp', alt: '公众号长文成品预览', href: '/playground/?template=wechat-editorial-article' },
      { label: '旁白短视频', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '旁白短视频成品预览', href: '/playground/?template=video-kinetic-reel' },
    ],
    v3Eyebrow: 'AIMAKE STUDIO V3 · 真实产品界面',
    v3Heading: '本地工作台全流程：从原稿编排到多端发布',
    v3Sub: '支持浅色与深色模式，实时预览 38 套模板，一处编辑同步产出图文、PPT、长文与视频。',
    tabs: [
      { id: 'library', label: '资产库', desc: '统一管理多格式成品与 38 套专业视觉模板' },
      { id: 'works', label: '作品编排', desc: '同一份 Markdown 实时切页预览与导出校验' },
      { id: 'channels', label: '多端渠道', desc: '按平台尺寸自动适配小红书、公众号、X 与 B 站' },
      { id: 'publish', label: '一键发布台', desc: '发前质检清单、排期跟踪与流量复盘台账' },
    ],
    chapters: [
      { time: 0, label: '0:00 一稿多成' },
      { time: 18, label: '0:18 38 套模板' },
      { time: 40, label: '0:40 V3 工作台' },
      { time: 58, label: '0:58 一键发布' },
    ],
  },
  en: {
    subtitle: 'Write one local Markdown file to ship Xiaohongshu carousels, editable PPTX decks, long-form articles, and narrated videos.',
    flowBadge: 'One Source, Every Format · Aimake Studio V3',
    sourceLabel: '1 Markdown Source → 4 Ready Deliverables',
    outputs: [
      { label: 'Social Cards', img: '/brand/template-previews/xhs-warm-magazine.webp', alt: 'Social card output preview', href: '/playground/?template=xhs-warm-magazine' },
      { label: 'Editable PPTX', img: '/brand/template-previews/ppt-executive-16x9.webp', alt: 'Editable presentation preview', href: '/playground/?template=ppt-executive-16x9' },
      { label: 'Editorial Post', img: '/brand/template-previews/wechat-editorial-article.webp', alt: 'Editorial article preview', href: '/playground/?template=wechat-editorial-article' },
      { label: 'Narrated Video', img: '/brand/template-previews/video-kinetic-reel.webp', alt: 'Short video output preview', href: '/playground/?template=video-kinetic-reel' },
    ],
    v3Eyebrow: 'AIMAKE STUDIO V3 · REAL WORKSPACE',
    v3Heading: 'See the local V3 studio from draft to multi-channel publish',
    v3Sub: 'Native light & dark workspace with 38 templates, preflight checks, and local-first multi-format exports.',
    tabs: [
      { id: 'library', label: 'Asset Library', desc: 'Organize multi-format works and 38 curated templates' },
      { id: 'works', label: 'Live Works', desc: 'Preview and export decks, cards, and videos from one source' },
      { id: 'channels', label: 'Channels', desc: 'Auto-fit dimensions across X, LinkedIn, Xiaohongshu, and WeChat' },
      { id: 'publish', label: 'Publish Desk', desc: 'Preflight QA, scheduling queue, and performance ledger' },
    ],
    chapters: [
      { time: 0, label: '0:00 One Source' },
      { time: 18, label: '0:18 38 Templates' },
      { time: 40, label: '0:40 V3 Workspace' },
      { time: 58, label: '0:58 Publish' },
    ],
  },
  ja: {
    subtitle: '1つのローカル Markdown から、SNS カルーセル、編集可能 PPT、長文記事、ナレーション動画を生成。',
    flowBadge: '1 ソース多出力 · Aimake Studio V3',
    sourceLabel: 'Markdown 1 本 → 4 フォーマット出力',
    outputs: [
      { label: 'SNS カード', img: '/brand/template-previews/xhs-warm-magazine.webp', alt: 'SNS カード出力プレビュー', href: '/playground/?template=xhs-warm-magazine' },
      { label: '編集可能 PPT', img: '/brand/template-previews/ppt-executive-16x9.webp', alt: 'PPT 出力プレビュー', href: '/playground/?template=ppt-executive-16x9' },
      { label: '長文記事', img: '/brand/template-previews/wechat-editorial-article.webp', alt: '長文記事出力プレビュー', href: '/playground/?template=wechat-editorial-article' },
      { label: 'ショート動画', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '動画出力プレビュー', href: '/playground/?template=video-kinetic-reel' },
    ],
    v3Eyebrow: 'AIMAKE STUDIO V3 · 実機インターフェース',
    v3Heading: 'ローカル完結の V3 制作ワークフロー',
    v3Sub: 'ライト／ダーク両対応、38 種類のテンプレートから一括でマルチフォーマット生成。',
    tabs: [
      { id: 'library', label: 'ライブラリ', desc: '作品と 38 種の公式テンプレートを一元管理' },
      { id: 'works', label: '作品編集', desc: '1 つの Markdown から複数メディアを即時プレビュー' },
      { id: 'channels', label: '配信チャネル', desc: '各プラットフォーム比率へ自動最適化' },
      { id: 'publish', label: '公開管理', desc: '公開前チェックと配信ログを一括管理' },
    ],
    chapters: [
      { time: 0, label: '0:00 概要' },
      { time: 18, label: '0:18 テンプレート' },
      { time: 40, label: '0:40 V3 画面' },
      { time: 58, label: '0:58 公開フロー' },
    ],
  },
  ko: {
    subtitle: '로컬 Markdown 파일 하나로 SNS 카드, 편집 가능한 PPT, 장문 아티클, 내레이션 쇼츠를 생성합니다.',
    flowBadge: '원소스 멀티포맷 · Aimake Studio V3',
    sourceLabel: 'Markdown 1편 → 4가지 완성 포맷',
    outputs: [
      { label: 'SNS 카드', img: '/brand/template-previews/xhs-warm-magazine.webp', alt: 'SNS 카드 미리보기', href: '/playground/?template=xhs-warm-magazine' },
      { label: '편집용 PPT', img: '/brand/template-previews/ppt-executive-16x9.webp', alt: 'PPT 미리보기', href: '/playground/?template=ppt-executive-16x9' },
      { label: '장문 아티클', img: '/brand/template-previews/wechat-editorial-article.webp', alt: '아티클 미리보기', href: '/playground/?template=wechat-editorial-article' },
      { label: '쇼츠 영상', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '쇼츠 영상 미리보기', href: '/playground/?template=video-kinetic-reel' },
    ],
    v3Eyebrow: 'AIMAKE STUDIO V3 · 실제 워크스페이스',
    v3Heading: '초안 작성부터 멀티채널 배포까지 로컬 V3 스튜디오',
    v3Sub: '라이트/다크 테마와 38개 템플릿으로 한 번에 카드, PPT, 글, 영상을 완성하세요.',
    tabs: [
      { id: 'library', label: '라이브러리', desc: '작품과 38개 템플릿을 한곳에서 관리' },
      { id: 'works', label: '작품 편집', desc: '하나의 Markdown으로 멀티포맷 즉시 미리보기' },
      { id: 'channels', label: '채널 설정', desc: '플랫폼별 최적 비율로 자동 변환' },
      { id: 'publish', label: '배포 보드', desc: '사전 점검과 성과 기록을 한눈에 관리' },
    ],
    chapters: [
      { time: 0, label: '0:00 원소스' },
      { time: 18, label: '0:18 38개 템플릿' },
      { time: 40, label: '0:40 V3 화면' },
      { time: 58, label: '0:58 원클릭 배포' },
    ],
  },
};

export function renderHeroSection(
  lang: SiteLang,
  copy: LangCopy,
  _featuredWorks: FeaturedNewsWork[],
  _heroWork?: FeaturedNewsWork
): string {
  const heroCopy = HERO_ONE_SOURCE_COPY[lang];
  return `  <!-- HERO -->
  <header class="hero hero-v3">
    <div class="container hero-split hero-split-v3">
      <div class="hero-copy-col">
        <div class="hero-version-pill">${esc(heroCopy.flowBadge)}</div>
        <h1 class="hero-headline" data-testid="hero-headline">
          <span>${esc(copy.heroTitleMain)}</span>
          <span class="hero-headline-accent">${esc(copy.heroTitleAccent)}</span>
        </h1>
        <p class="lead">${esc(heroCopy.subtitle)}</p>
        <div class="hero-cta-group">
          <a class="btn-primary" data-testid="hero-primary-cta" href="/playground/">
            ${esc(copy.primaryCta)} <span aria-hidden="true">→</span>
          </a>
          <a class="btn-secondary" href="${MACOS_RELEASE_URL}">${esc(copy.downloadCta)}</a>
        </div>
      </div>
      <div class="hero-v3-stage" data-testid="hero-sample">
        <div class="hero-v3-frame">
          <img
            class="hero-v3-img theme-img-light"
            src="/brand/v3-ui/v3-library-light.webp"
            width="1920"
            height="1200"
            fetchpriority="high"
            alt="Aimake Studio V3"
          />
          <img
            class="hero-v3-img theme-img-dark"
            src="/brand/v3-ui/v3-library-dark.webp"
            width="1920"
            height="1200"
            fetchpriority="high"
            alt="Aimake Studio V3 Dark"
          />
        </div>
        <div class="hero-outputs-bar">
          <div class="hero-outputs-label">${esc(heroCopy.sourceLabel)}</div>
          <div class="hero-outputs-strip">
            ${heroCopy.outputs
              .map(
                (item) => `
            <a class="hero-output-chip" href="${esc(item.href)}">
              <img src="${esc(item.img)}" alt="${esc(item.alt)}" loading="eager" decoding="async" />
              <span>${esc(item.label)}</span>
            </a>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  </header>`;
}

export function renderPromoVideoSection(lang: SiteLang): string {
  const promoVideoLabels = PROMO_VIDEO_LABELS[lang];
  const heroCopy = HERO_ONE_SOURCE_COPY[lang];
  const firstTab = heroCopy.tabs[0];
  return `  <!-- V3 STUDIO SHOWCASE & PRODUCT DEMO VIDEO -->
  <section id="v3-studio" class="section-block section-compact">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">${esc(heroCopy.v3Eyebrow)}</div>
        <h2>${esc(heroCopy.v3Heading)}</h2>
        <p>${esc(heroCopy.v3Sub)}</p>
      </div>
      <div class="v3-showcase-tabs" role="tablist" aria-label="Aimake Studio V3 Views">
        ${heroCopy.tabs
          .map(
            (tab, idx) => `
        <button
          type="button"
          class="v3-tab-btn${idx === 0 ? ' active' : ''}"
          role="tab"
          aria-selected="${idx === 0 ? 'true' : 'false'}"
          data-v3-view="${esc(tab.id)}"
          data-v3-desc="${esc(tab.desc)}"
        >${esc(tab.label)}</button>`
          )
          .join('')}
      </div>
      <div class="v3-showcase-stage">
        <img
          id="v3-stage-light"
          class="v3-stage-img theme-img-light"
          src="/brand/v3-ui/v3-library-light.webp"
          width="1920"
          height="1200"
          loading="lazy"
          decoding="async"
          alt="Aimake Studio V3 workspace"
        />
        <img
          id="v3-stage-dark"
          class="v3-stage-img theme-img-dark"
          src="/brand/v3-ui/v3-library-dark.webp"
          width="1920"
          height="1200"
          loading="lazy"
          decoding="async"
          alt="Aimake Studio V3 workspace dark"
        />
        <p class="v3-stage-caption" id="v3-stage-caption">${esc(firstTab.desc)}</p>
      </div>

      <div id="promo-video" class="promo-video-compact">
        <div class="promo-video-bar">
          <div>
            <span class="eyebrow">${esc(promoVideoLabels.eyebrow)}</span>
            <h3>${esc(promoVideoLabels.heading)}</h3>
          </div>
          <div class="promo-chapters">
            ${heroCopy.chapters
              .map(
                (ch) => `<button type="button" class="promo-chapter-btn" data-seek="${ch.time}">${esc(ch.label)}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="promo-video-shell">
          <video
            id="aimake-promo-video"
            controls
            playsinline
            preload="none"
            crossorigin="anonymous"
            data-defer-poster="/brand/v3-ui/v3-works-light.webp"
            src="${MEDIA_CDN_BASE}/videos/aimake-studio/v8-flagship/promo.mp4?v=20261227"
            aria-label="${esc(promoVideoLabels.aria)}"
          >
            <track kind="subtitles" src="${MEDIA_CDN_BASE}/videos/aimake-studio/v8-flagship/subtitles.vtt?v=20261227" srclang="zh" label="中文字幕" />
          </video>
        </div>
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
  // Deduplicate and keep up to 4 diverse flagship works to avoid page bloat
  const selectedWorks = featuredWorks.slice(0, 4);
  const featuredWorksHtml = selectedWorks.map((work) => `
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
  <section id="works" class="section-block section-compact">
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
