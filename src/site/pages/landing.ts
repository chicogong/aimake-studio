import type { MarketplaceTemplateEntry, TemplatePack } from '../../marketplace/index.js';
import type { FeaturedNewsWork } from '../featured-works.js';
import {
  commandCopyControls,
  esc,
  renderTopNav,
  themeHeadScript,
  verificationMetaTags,
} from '../sections/chrome.js';
import {
  renderFeaturedWorksSection,
  renderHeroSection,
  renderPromoVideoSection,
} from '../sections/showcase.js';
import { renderAiAndCliSection } from '../sections/ai-recipes.js';
import {
  renderTemplatesSection,
  type TemplatesSectionContext,
} from '../sections/templates-gallery.js';
import { renderMakerAndCompanionSection, renderSiteFooter } from '../sections/ecosystem.js';
import { languages, UI_COPY, type SiteLang } from './i18n.js';
import { sharedSiteCss } from './styles.js';

export function renderLandingHtml(
  lang: SiteLang,
  templates: MarketplaceTemplateEntry[],
  packs: TemplatePack[],
  canonicalUrl: string,
  featuredWorks: FeaturedNewsWork[],
  ctx: TemplatesSectionContext,
  heroWork?: FeaturedNewsWork
): string {
  const copy = UI_COPY[lang];
  const langs = Object.keys(languages) as SiteLang[];

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(copy.siteTitle)}</title>
  <meta name="description" content="${esc(copy.seoDescription)}" />
  ${verificationMetaTags()}
  ${themeHeadScript()}
  <link rel="canonical" href="${canonicalUrl}" />
  <link rel="alternate" hreflang="x-default" href="https://aimake.cc/" />
  ${langs.map((l) => `<link rel="alternate" hreflang="${UI_COPY[l].htmlLang}" href="https://aimake.cc/${l}/" />`).join('\n  ')}
  <meta property="og:title" content="${esc(copy.siteTitle)}" />
  <meta property="og:description" content="${esc(copy.seoDescription)}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:site_name" content="Aimake" />
  <meta property="og:type" content="website" />
  <meta name="twitter:title" content="${esc(copy.siteTitle)}" />
  <meta name="twitter:description" content="${esc(copy.seoDescription)}" />
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://aimake.cc/' + '#organization',
        name: 'Aimake',
        url: 'https://aimake.cc/',
        logo: 'https://aimake.cc/' + 'brand/icons/icon-192.png',
        founder: { '@id': 'https://chico.aimake.cc/#person' },
        sameAs: ['https://github.com/chicogong/aimake-studio'],
      },
      {
        '@type': 'SoftwareApplication',
        name: 'Aimake Studio',
        url: 'https://aimake.cc/',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'macOS, Web',
        softwareVersion: '2.4.0',
        license: 'https://opensource.org/licenses/MIT',
        isBasedOn: { '@id': 'https://aimake.cc/#source' },
        description: copy.seoDescription,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@id': 'https://chico.aimake.cc/#person' },
        publisher: { '@id': 'https://aimake.cc/' + '#organization' },
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': 'https://aimake.cc/#source',
        name: 'Aimake Studio',
        codeRepository: 'https://github.com/chicogong/aimake-studio',
        license: 'https://opensource.org/licenses/MIT',
        programmingLanguage: 'TypeScript',
        author: { '@id': 'https://chico.aimake.cc/#person' },
      },
      {
        '@type': 'Person',
        '@id': 'https://chico.aimake.cc/#person',
        name: 'Chico Gong',
        alternateName: ['chicogong', 'Haoran Gong', '宫浩然'],
        jobTitle: 'Realtime Voice & AI Systems Engineer',
        url: 'https://chico.aimake.cc/',
        sameAs: [
          'https://github.com/chicogong',
          'https://blog.aimake.cc/',
          'https://products.aimake.cc/',
          'https://books.aimake.cc/',
          'https://realtime-ai.chat/',
          'https://aidone.cc/',
        ],
      },
      {
        '@type': 'WebSite',
        name: 'Aimake Studio',
        url: canonicalUrl,
        inLanguage: copy.htmlLang,
        description: copy.seoDescription,
        publisher: { '@id': 'https://aimake.cc/' + '#organization' },
      },
    ],
  }).replace(/</g, '\\u003c')}</script>
  <style>${sharedSiteCss()}</style>
</head>
<body class="is-loading">
  ${renderTopNav(lang)}

${renderHeroSection(lang, copy, featuredWorks, heroWork)}

${renderPromoVideoSection(lang)}

${renderFeaturedWorksSection(lang, featuredWorks, heroWork)}

${renderTemplatesSection(lang, copy, templates, packs, ctx)}

${renderAiAndCliSection(lang, copy)}

${renderMakerAndCompanionSection(copy)}

${renderSiteFooter(lang, copy)}

  <!-- TOAST -->
  ${commandCopyControls(copy)}

  <script>
    (function () {
      requestAnimationFrame(function () {
        document.body.classList.remove('is-loading');
      });

      // Load the promo poster and featured-work covers only when they approach
      // the viewport. Native loading=lazy still fetched these before window load.
      (function () {
        var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-defer-src], [data-defer-poster]'));
        function reveal(el) {
          var src = el.getAttribute('data-defer-src');
          if (src) {
            el.setAttribute('src', src);
            el.removeAttribute('data-defer-src');
          }
          var poster = el.getAttribute('data-defer-poster');
          if (poster) {
            el.setAttribute('poster', poster);
            el.removeAttribute('data-defer-poster');
          }
        }
        if (!('IntersectionObserver' in window)) {
          nodes.forEach(reveal);
          return;
        }
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            reveal(entry.target);
            io.unobserve(entry.target);
          });
        }, { rootMargin: '240px 0px' });
        nodes.forEach(function (el) { io.observe(el); });
      })();

      // V3 Studio showcase tabs & promo video chapter jump
      (function () {
        var tabBtns = document.querySelectorAll('.v3-tab-btn[data-v3-view]');
        var lightImg = document.getElementById('v3-stage-light');
        var darkImg = document.getElementById('v3-stage-dark');
        var captionEl = document.getElementById('v3-stage-caption');
        tabBtns.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var view = btn.getAttribute('data-v3-view');
            if (!view) return;
            tabBtns.forEach(function (b) {
              var active = b === btn;
              b.classList.toggle('active', active);
              b.setAttribute('aria-selected', String(active));
            });
            if (lightImg) lightImg.setAttribute('src', '/brand/v3-ui/v3-' + view + '-light.webp');
            if (darkImg) darkImg.setAttribute('src', '/brand/v3-ui/v3-' + view + '-dark.webp');
            if (captionEl) captionEl.textContent = btn.getAttribute('data-v3-desc') || '';
          });
        });

        var videoEl = document.getElementById('aimake-promo-video');
        document.querySelectorAll('.promo-chapter-btn[data-seek]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (!videoEl) return;
            var sec = Number(btn.getAttribute('data-seek') || '0');
            try {
              videoEl.currentTime = sec;
              videoEl.play().catch(function () {});
            } catch (e) {}
          });
        });
      })();

      // Toast notification helper
      // AI Prompt launcher interactive tabs
      var aiPromptScenarios = ${JSON.stringify(copy.aiPromptScenarios)};
      var aiPromptTabBtns = document.querySelectorAll('.ai-prompt-tab-btn[data-prompt-id]');
      var aiPromptTextEl = document.getElementById('ai-prompt-active-text');
      var aiPromptBestEl = document.getElementById('ai-prompt-active-best');
      var aiPromptStepsEl = document.getElementById('ai-prompt-active-steps');
      var btnCopyAiPrompt = document.getElementById('btn-copy-ai-prompt');

      aiPromptTabBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          aiPromptTabBtns.forEach(function (b) {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
          });
          var pId = btn.getAttribute('data-prompt-id');
          var activeP = aiPromptScenarios.find(function (s) { return s.id === pId; }) || aiPromptScenarios[0];
          if (aiPromptTextEl) {
            var escapedP = String(activeP.prompt).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            aiPromptTextEl.innerHTML = escapedP.replace(/(\\[[^\\]]+\\])/g, '<mark class="ai-prompt-slot">$1</mark>');
          }
          if (aiPromptBestEl) aiPromptBestEl.textContent = activeP.bestFor;
          if (aiPromptStepsEl) aiPromptStepsEl.textContent = activeP.autoSteps;
          if (btnCopyAiPrompt) btnCopyAiPrompt.setAttribute('data-copy', activeP.prompt);
        });
      });

      // Terminal scenarios interactive tabs
      var scenarios = ${JSON.stringify(copy.terminalScenarios)};
      var scenarioTabBtns = document.querySelectorAll('.terminal-tab-btn[data-scenario-id]');
      var termCmdEl = document.getElementById('terminal-active-cmd');
      var termOutputEl = document.getElementById('terminal-active-output');
      var termDescEl = document.getElementById('terminal-active-desc');
      var btnCopyTerminal = document.getElementById('btn-copy-terminal');

      scenarioTabBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          scenarioTabBtns.forEach(function (b) {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
          });
          var scId = btn.getAttribute('data-scenario-id');
          var activeSc = scenarios.find(function (s) { return s.id === scId; }) || scenarios[0];
          if (termCmdEl) termCmdEl.textContent = activeSc.cmd;
          if (termOutputEl) termOutputEl.textContent = activeSc.output;
          if (termDescEl) termDescEl.textContent = activeSc.desc;
          if (btnCopyTerminal) btnCopyTerminal.setAttribute('data-copy', activeSc.cmd);
        });
      });

      // Template Marketplace search, category + scenario filter & expand/collapse
      var searchEl = document.getElementById('site-market-search');
      var filterBtns = document.querySelectorAll('#site-market-filters [data-filter-cat]');
      var scenarioBtns = document.querySelectorAll('#site-market-scenario-filters [data-filter-scenario]');
      var cards = document.querySelectorAll('[data-market-card]');
      var btnExpandTpl = document.getElementById('btn-expand-templates');
      var tplExpandWrap = document.getElementById('templates-expand-wrap');
      var emptyResult = document.getElementById('site-market-empty');
      var activeCat = 'all';
      var activeScenario = 'all';
      var tplExpanded = false;

      function applyMarketFilter() {
        var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
        var tokens = q.split(/\\s+/).filter(Boolean);
        var isFiltering = activeCat !== 'all' || activeScenario !== 'all' || tokens.length > 0;
        var matchingCards = 0;
        cards.forEach(function (card) {
          var cat = card.getAttribute('data-cat') || '';
          var scenario = card.getAttribute('data-scenario') || '';
          var hay = card.getAttribute('data-search') || '';
          var okCat = activeCat === 'all' || cat === activeCat;
          var okScenario = activeScenario === 'all' || scenario === activeScenario;
          var okQ = tokens.every(function (term) { return hay.includes(term); });
          var isExtra = card.getAttribute('data-extra-tpl') === 'true';
          if (okCat && okScenario && okQ) {
            matchingCards++;
            card.style.display = 'flex';
            if (isExtra) {
              if (isFiltering || tplExpanded) {
                card.classList.remove('is-collapsed-extra');
              } else {
                card.classList.add('is-collapsed-extra');
              }
            }
          } else {
            card.style.display = 'none';
          }
        });
        if (emptyResult) emptyResult.hidden = matchingCards > 0;
        if (tplExpandWrap) {
          tplExpandWrap.style.display = isFiltering ? 'none' : 'flex';
        }
      }

      if (searchEl) searchEl.addEventListener('input', applyMarketFilter);
      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterBtns.forEach(function (option) { option.setAttribute('aria-pressed', String(option === btn)); });
          activeCat = btn.getAttribute('data-filter-cat') || 'all';
          applyMarketFilter();
        });
      });
      scenarioBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          scenarioBtns.forEach(function (option) { option.setAttribute('aria-pressed', String(option === btn)); });
          activeScenario = btn.getAttribute('data-filter-scenario') || 'all';
          applyMarketFilter();
        });
      });
      if (btnExpandTpl) {
        btnExpandTpl.addEventListener('click', function () {
          tplExpanded = !tplExpanded;
          btnExpandTpl.setAttribute('aria-expanded', String(tplExpanded));
          var labelSpan = btnExpandTpl.querySelector('span');
          var iconSvg = btnExpandTpl.querySelector('svg');
          if (labelSpan) labelSpan.textContent = btnExpandTpl.getAttribute(tplExpanded ? 'data-txt-close' : 'data-txt-open');
          if (iconSvg) iconSvg.style.transform = tplExpanded ? 'rotate(180deg)' : '';
          applyMarketFilter();
        });
      }

      var mdToggleBtn = document.getElementById('hero-md-toggle');
      var mdGrid = document.getElementById('hero-mosaic-grid');
      var mdPreview = document.getElementById('hero-md-preview');
      var mdTag = document.getElementById('hero-md-toggle-tag');
      if (mdToggleBtn && mdGrid && mdPreview) {
        mdToggleBtn.addEventListener('click', function () {
          var showingMd = !mdPreview.hidden;
          mdPreview.hidden = showingMd;
          mdGrid.hidden = !showingMd;
          mdToggleBtn.setAttribute('aria-pressed', String(!showingMd));
          mdToggleBtn.classList.toggle('is-active', !showingMd);
          if (mdTag) {
            mdTag.textContent = mdToggleBtn.getAttribute(!showingMd ? 'data-label-close' : 'data-label-open') || '';
          }
        });
      }

      var now = Date.now();
      document.querySelectorAll('[data-news-expires]').forEach(function(item) {
        item.hidden = Number(item.dataset.newsExpires) <= now;
      });
      var newsEmpty = document.getElementById('news-empty');
      if (newsEmpty) newsEmpty.hidden = Boolean(document.querySelector('#radar .radar-card:not([hidden])'));
      var works = document.querySelector('section#works');
      if (works && !works.querySelector('.featured-work:not([hidden])')) {
        works.hidden = true;
        var showcase = document.querySelector('.hero-sample');
        if (showcase) {
          works.removeAttribute('id');
          showcase.id = 'works';
        }
      }
    })();
  </script>
</body>
</html>`;
}
