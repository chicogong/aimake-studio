import type { DeckDocument, TemplateManifest } from '../../schema/types.js';
import type { MarketplaceTemplateEntry } from '../../marketplace/index.js';
import {
  commandCopyControls,
  esc,
  renderTopNav,
  themeHeadScript,
  verificationMetaTags,
} from '../sections/chrome.js';
import { languages, UI_COPY, type SiteLang } from './i18n.js';
import { sharedSiteCss, templateDetailPageCss } from './styles.js';

export function createSampleDeckForTemplate(tpl: TemplateManifest, lang: SiteLang): DeckDocument {
  const locale = UI_COPY[lang].deckLocale;
  const titles: Record<SiteLang, [string, string]> = {
    zh: ['为什么把 LLM Wiki 留在本机更利于长期复用', '一套原稿同时导出五种常用格式'],
    en: ['Why Local-First LLM Wikis Compound Over Time', 'One Parametric Deck, Five Native Deliverables'],
    ja: ['ローカル LLM Wiki が個人の発信力を複利で伸ばす理由', '1つの原稿から図解・スライド・動画を同時出力'],
    ko: ['로컬 퍼스트 LLM 위키가 크리에이터의 무기가 되는 이유', '하나의 원고로 카드뉴스·PPTX·영상 동시 완성'],
  };

  const bulletsByLang: Record<SiteLang, string[]> = {
    zh: [
      '自动摄入网页、飞书周报与 Office 文档，索引严控 <= 3,000 tokens',
      '四语种排版清洗器 + 个人常用句式风格配置',
      '直接导出 3x 高清套图、公众号纯内联 HTML、矢量 PDF、可编辑 PPTX 与 60fps MP4',
    ],
    en: [
      'Ingest URLs, Office docs, and live feeds into raw/ & wiki/',
      'Apply 4-locale Humanizer & personal Style DNA fingerprint',
      'Export Retina PNG, inline HTML, vector PDF, editable PPTX & 60fps MP4',
    ],
    ja: [
      'URL・Office文書をローカルMarkdown知識庫へ自動構造化',
      '厳格な日本語禁則処理と個人文体DNAで不自然なAI表現を排除',
      '高解像度PNG・記事HTML・PDF・編集可能PPTX・60fps動画を一括生成',
    ],
    ko: [
      '웹 문서와 오피스 파일을 로컬 마크다운 위키로 자동 구조화',
      '4개 국어 상투어 정돈 및 Pretendard 어절 단위 줄바꿈 완벽 적용',
      '고해상도 PNG·인라인 HTML·벡터 PDF·편집형 PPTX·60fps 영상 동시 출력',
    ],
  };

  return {
    frontmatter: {
      title: titles[lang][0],
      template: tpl.id,
      locale,
      aspect: tpl.aspect,
      author: tpl.contributor.name,
      handle: tpl.contributor.handle || '@aimake',
      watermark: true,
      fps: 30,
      secondsPerSlide: 3,
      tags: tpl.tags,
    },
    slides: [
      {
        index: 0,
        id: 'sample-cover',
        layout: 'metrics',
        eyebrow: tpl.category.toUpperCase(),
        title: titles[lang][0],
        subtitle: tpl.description[lang],
        bullets: [],
        bodyParagraphs: [],
        metrics: [
          { label: 'Token 压缩', value: '95%', delta: 'index.md <= 3000t' },
          { label: '端侧隐私', value: '100%', delta: '0 KB 云端上传' },
          { label: '编译延迟', value: '< 80ms', delta: '多端原生直出' },
        ],
        cite: 'wiki/index.md#L1',
      },
      {
        index: 1,
        id: 'sample-points',
        layout: 'bullets',
        eyebrow: 'DELIVERABLES',
        title: titles[lang][1],
        bullets: bulletsByLang[lang],
        bodyParagraphs: [],
        metrics: [],
        cite: 'wiki/architecture.md#L18',
      },
      {
        index: 2,
        id: 'sample-quote',
        layout: 'quote',
        eyebrow: 'STYLE DNA & TYPOGRAPHY',
        title:
          lang === 'zh'
            ? '在内容过载的当下，清晰的排版与真实判断更稀缺'
            : lang === 'ja'
            ? 'AIの定型句があふれる時代に、真のタイポグラフィと美意識こそが最強の差別化'
            : lang === 'ko'
            ? 'AI 상투어가 넘쳐나는 시대, 진짜 타이포그래피와 고유 문체가 유일한 차별점'
            : 'In the age of AI noise, authentic taste and deterministic typography are the moat',
        quote: {
          text:
            lang === 'zh'
              ? '“写一份纯文本 Markdown 原稿，同步直出小红书 3:4 社交图文、微信公众号 100% 内联富文本、微软原生双击可编辑 PPTX 与 60fps 动态视频。”'
              : lang === 'ja'
              ? '「1つのMarkdown原稿から、X図解・インライン記事・編集可能PPTX・フレーム同期動画を同時出力。」'
              : lang === 'ko'
              ? '「하나의 마크다운 원고로 카드뉴스, 뉴스레터 HTML, 편집형 PPTX, 60fps 영상을 완벽 컴파일.」'
              : '"Author one plain-Markdown storyboard and output 3x Retina social cards, inline newsletter HTML, editable PPTX and 60fps MP4."',
          author: '@aimake-creator',
        },
        bullets: [],
        bodyParagraphs: [],
        metrics: [],
        cite: 'wiki/manifesto.md#L42',
      },
    ],
  };
}

export function renderTemplateDetailHtml(lang: SiteLang, tpl: MarketplaceTemplateEntry): string {
  const copy = UI_COPY[lang];
  const langs = Object.keys(languages) as SiteLang[];
  const detailCliCmd = `aimake remix ${tpl.id} --deck my.deck.md`;

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}</title>
  <meta name="description" content="${esc(tpl.description[lang])}" />
  ${verificationMetaTags()}
  ${themeHeadScript()}
  <link rel="canonical" href="https://aimake.cc/${lang}/templates/${tpl.id}/" />
  ${langs.map((l) => `<link rel="alternate" hreflang="${UI_COPY[l].htmlLang}" href="https://aimake.cc/${l}/templates/${tpl.id}/" />`).join('\n  ')}
  <meta property="og:title" content="${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}" />
  <meta property="og:description" content="${esc(tpl.description[lang])}" />
  <meta property="og:url" content="https://aimake.cc/${lang}/templates/${tpl.id}/" />
  <meta property="og:site_name" content="Aimake" />
  <meta property="og:type" content="website" />
  <meta name="twitter:title" content="${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}" />
  <meta name="twitter:description" content="${esc(tpl.description[lang])}" />
  <style>${sharedSiteCss()}${templateDetailPageCss()}
  </style>
</head>
<body>
  ${renderTopNav(lang, `templates/${tpl.id}/`)}
  <main class="container detail-layout">
    <div class="preview-box">
      <iframe src="./preview.html" title="${esc(tpl.name[lang])}" style="background-color:#07090e;" allowtransparency="true"></iframe>
    </div>
    <aside class="info-panel">
      <div class="eyebrow">#${esc(tpl.id)} · ${esc(tpl.aspect)}</div>
      <h1 style="font-size:23px;margin:10px 0 12px;font-weight:700;line-height:1.3;">${esc(tpl.name[lang])}</h1>
      <p style="color:var(--muted);font-size:14px;line-height:1.65;margin:0;">${esc(tpl.description[lang])}</p>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">${esc(copy.specLabel)}</div>
        <div style="font-family:var(--mono);font-size:13px;font-weight:600;color:var(--code-ink);">${tpl.width} × ${tpl.height}px (${esc(tpl.aspect)})</div>
      </div>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">${esc(copy.deliverablesLabel)}</div>
        <div class="detail-formats">
          ${tpl.supportedFormats.map((f) => `<span class="fmt-tag">${esc(f.toUpperCase())}</span>`).join('')}
        </div>
      </div>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);font-size:13px;">
        <span style="color:var(--muted);">${esc(copy.designerLabel)}:</span>
        <strong> ${esc(tpl.contributor.name)}</strong>
        <span style="color:var(--muted);font-family:var(--mono);font-size:11px;"> · v${esc(tpl.version)}</span>
      </div>
      <div style="margin-top:20px;display:flex;flex-direction:column;gap:9px;">
        <a class="btn-primary" style="width:100%;justify-content:center;" href="/playground/?template=${esc(tpl.id)}">${esc(copy.detailCtaPlayground)}</a>
        <a class="btn-secondary" style="width:100%;justify-content:center;" href="aimake://remix?template=${esc(tpl.id)}">${esc(copy.detailCtaDesktop)}</a>
        <button type="button" class="detail-cli-row" id="detail-cli-copy" data-copy="${esc(detailCliCmd)}" title="${esc(copy.cliCopyButton)}">
          <span class="detail-cli-code" data-command-text>${esc(detailCliCmd)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;opacity:0.7;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <a class="btn-secondary" style="width:100%;justify-content:center;" href="/${lang}/#templates">← ${esc(copy.navTemplates)}</a>
      </div>
    </aside>
  </main>
  ${commandCopyControls(copy)}

</body>
</html>`;
}
