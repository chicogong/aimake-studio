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
    trustLine: string;
    outputs: { label: string; ratio: string; img: string; alt: string; href: string }[];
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
    trustLine: '100% 本地优先 · 38 套专业视觉模板 · 支持中英日韩四语',
    outputs: [
      { label: '可编辑 PPT', ratio: '16:9', img: '/brand/template-previews/ppt-linear-dark.webp', alt: '可编辑 PPT 成品预览', href: '/playground/?template=ppt-linear-dark' },
      { label: '小红书图文', ratio: '3:4', img: '/brand/template-previews/xhs-bold-headline.webp', alt: '小红书图文成品预览', href: '/playground/?template=xhs-bold-headline' },
      { label: '公众号长文', ratio: '长文', img: '/brand/template-previews/wechat-deep-report.webp', alt: '公众号长文成品预览', href: '/playground/?template=wechat-deep-report' },
      { label: '旁白短视频', ratio: '9:16', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '旁白短视频成品预览', href: '/playground/?template=video-kinetic-reel' },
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
    trustLine: '100% Local-first · 38 Curated Templates · ZH / EN / JA / KO',
    outputs: [
      { label: 'Editable PPTX', ratio: '16:9', img: '/brand/template-previews/ppt-linear-dark.webp', alt: 'Editable presentation preview', href: '/playground/?template=ppt-linear-dark' },
      { label: 'Social Cards', ratio: '3:4', img: '/brand/template-previews/xhs-bold-headline.webp', alt: 'Social card output preview', href: '/playground/?template=xhs-bold-headline' },
      { label: 'Editorial Post', ratio: 'Article', img: '/brand/template-previews/wechat-deep-report.webp', alt: 'Editorial article preview', href: '/playground/?template=wechat-deep-report' },
      { label: 'Narrated Video', ratio: '9:16', img: '/brand/template-previews/video-kinetic-reel.webp', alt: 'Short video output preview', href: '/playground/?template=video-kinetic-reel' },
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
    trustLine: '完全ローカル実行 · 38 種のデザインテンプレート · 4 言語対応',
    outputs: [
      { label: '編集可能 PPT', ratio: '16:9', img: '/brand/template-previews/ppt-linear-dark.webp', alt: 'PPT 出力プレビュー', href: '/playground/?template=ppt-linear-dark' },
      { label: 'SNS カード', ratio: '3:4', img: '/brand/template-previews/xhs-bold-headline.webp', alt: 'SNS カード出力プレビュー', href: '/playground/?template=xhs-bold-headline' },
      { label: '長文記事', ratio: '記事', img: '/brand/template-previews/wechat-deep-report.webp', alt: '長文記事出力プレビュー', href: '/playground/?template=wechat-deep-report' },
      { label: 'ショート動画', ratio: '9:16', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '動画出力プレビュー', href: '/playground/?template=video-kinetic-reel' },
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
    trustLine: '100% 로컬 우선 · 38개 전문 템플릿 · 4개 언어 지원',
    outputs: [
      { label: '편집용 PPT', ratio: '16:9', img: '/brand/template-previews/ppt-linear-dark.webp', alt: 'PPT 미리보기', href: '/playground/?template=ppt-linear-dark' },
      { label: 'SNS 카드', ratio: '3:4', img: '/brand/template-previews/xhs-bold-headline.webp', alt: 'SNS 카드 미리보기', href: '/playground/?template=xhs-bold-headline' },
      { label: '장문 아티클', ratio: '아티클', img: '/brand/template-previews/wechat-deep-report.webp', alt: '아티클 미리보기', href: '/playground/?template=wechat-deep-report' },
      { label: '쇼츠 영상', ratio: '9:16', img: '/brand/template-previews/video-kinetic-reel.webp', alt: '쇼츠 영상 미리보기', href: '/playground/?template=video-kinetic-reel' },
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

const HERO_MD_PREVIEW: Record<
  SiteLang,
  {
    btnOpen: string;
    btnClose: string;
    tryCta: string;
    code: string;
  }
> = {
  zh: {
    btnOpen: '查看原稿',
    btnClose: '返回成片',
    tryCta: '用这份原稿在线试玩 →',
    code: `---
title: 尽管想象，自由创作
outputs: [pptx, xiaohongshu, wechat, video]
theme: linear-dark
---

# 写一份本地 Markdown，全端成片

- **01 结构化编排**：同一份文档自动拆分卡片、幻灯片与分镜脚本
- **02 38 套视觉模板**：覆盖小红书、PPT、公众号与竖屏短视频
- **03 100% 本地优先**：原稿与成片全留本地，零云端锁定`,
  },
  en: {
    btnOpen: 'View source',
    btnClose: 'Back to outputs',
    tryCta: 'Open in Playground →',
    code: `---
title: Imagine Freely. Create Without Limits.
outputs: [pptx, social-cards, article, video]
theme: linear-dark
---

# One local Markdown file, four ready formats

- **01 Single Source**: Auto-compiles decks, cards, posts, and scripts
- **02 38 Curated Templates**: Built for X, LinkedIn, PPTX, and Reels
- **03 100% Local-First**: Plain files on disk with zero cloud lock-in`,
  },
  ja: {
    btnOpen: '原稿を見る',
    btnClose: '完成品へ戻る',
    tryCta: 'オンラインで試す →',
    code: `---
title: 1つの Markdown から全チャネルへ
outputs: [pptx, social-cards, article, video]
theme: linear-dark
---

# ローカル原稿 1 本で 4 フォーマット生成

- **01 構造化コンパイル**：スライド・SNS・長文・動画台本を自動生成
- **02 38 種の公式テンプレート**：多言語・高精細レイアウト対応
- **03 100% ローカル優先**：データはすべて手元のフォルダに保存`,
  },
  ko: {
    btnOpen: '원본 보기',
    btnClose: '결과물 보기',
    tryCta: '플레이그라운드에서 체험 →',
    code: `---
title: 하나의 Markdown으로 모든 포맷 완성
outputs: [pptx, social-cards, article, video]
theme: linear-dark
---

# 로컬 초안 하나로 4가지 완성 콘텐츠

- **01 원소스 컴파일**: PPT, SNS 카드, 아티클, 쇼츠 대본 자동 생성
- **02 38개 디자인 템플릿**: 멀티채널 비율 및 다국어 최적화
- **03 100% 로컬 우선**: 모든 파일과 자산을 내 기기에 안전하게 보관`,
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
        <p class="hero-trust-line">${esc(heroCopy.trustLine)}</p>
      </div>
      <div class="hero-mosaic-stage" data-testid="hero-sample">
        <div class="hero-mosaic-bar">
          <button
            type="button"
            class="hero-md-pill hero-md-toggle-btn"
            id="hero-md-toggle"
            aria-pressed="false"
            data-label-open="${esc(HERO_MD_PREVIEW[lang].btnOpen)}"
            data-label-close="${esc(HERO_MD_PREVIEW[lang].btnClose)}"
          >
            <span class="hero-md-dot" aria-hidden="true"></span>
            <span>launch-story.md</span>
            <span class="hero-md-toggle-tag" id="hero-md-toggle-tag">${esc(HERO_MD_PREVIEW[lang].btnOpen)}</span>
          </button>
          <span class="hero-mosaic-flow">${esc(heroCopy.sourceLabel)}</span>
        </div>
        <div class="hero-mosaic-grid" id="hero-mosaic-grid">
          ${heroCopy.outputs
            .map(
              (item, idx) => `
          <a class="hero-mosaic-card${idx === 0 ? ' is-wide' : ''}" href="${esc(item.href)}">
            <div class="hero-mosaic-media">
              <img src="${esc(item.img)}" alt="${esc(item.alt)}" fetchpriority="${idx === 0 ? 'high' : 'auto'}" loading="eager" decoding="async" />
            </div>
            <div class="hero-mosaic-meta">
              <span class="hero-mosaic-title">${esc(item.label)}</span>
              <span class="hero-mosaic-ratio">${esc(item.ratio)}</span>
            </div>
          </a>`
            )
            .join('')}
        </div>
        <div class="hero-md-preview" id="hero-md-preview" hidden>
          <pre class="hero-md-code"><code>${esc(HERO_MD_PREVIEW[lang].code)}</code></pre>
          <div class="hero-md-foot">
            <span class="hero-md-stats">14 lines · UTF-8 · Local Markdown</span>
            <a class="hero-md-try-link" href="/playground/">${esc(HERO_MD_PREVIEW[lang].tryCta)}</a>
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

      <div id="promo-video" class="promo-video-compact promo-cinema-stage">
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
            data-defer-poster="/brand/v3-ui/v3-works-dark.webp"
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
  featuredWorks: FeaturedNewsWork[],
  heroWork?: FeaturedNewsWork
): string {
  if (!featuredWorks.length) return '';
  const worksLabels = WORKS_LABELS[lang];
  // Deduplicate and keep up to 4 flagship works while ensuring heroWork remains visible
  const prioritized =
    heroWork && featuredWorks.some((work) => work.key === heroWork.key)
      ? [heroWork, ...featuredWorks.filter((work) => work.key !== heroWork.key)]
      : featuredWorks;
  const selectedWorks = prioritized.slice(0, 4);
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
