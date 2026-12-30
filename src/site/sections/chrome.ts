import { languages, UI_COPY, type LangCopy, type SiteLang } from '../pages/i18n.js';

export const MACOS_RELEASE_URL = 'https://github.com/chicogong/aimake-studio/releases/latest';
export const MEDIA_CDN_BASE = 'https://media.aimake.cc';

export const GSC_VERIFICATION = {
  google: 'uJ83um8k9_iom9DdkHRY_hTQwZE2QDjupfhvXQTyHGE',
  yandex: 'd12a2b1924f54936',
  baidu: 'codeva-dNFmwA2bNN',
  bing: 'B543FF67D291AA27F8D470ADEA45F876',
} as const;

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function stripDecorEmoji(text: string): string {
  return text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
}

export function verificationMetaTags(): string {
  return [
    `<meta name="google-site-verification" content="${GSC_VERIFICATION.google}" />`,
    `<meta name="yandex-verification" content="${GSC_VERIFICATION.yandex}" />`,
    `<meta name="baidu-site-verification" content="${GSC_VERIFICATION.baidu}" />`,
    `<meta name="msvalidate.01" content="${GSC_VERIFICATION.bing}" />`,
    `<meta name="color-scheme" content="dark light" />`,
    `<meta name="theme-color" content="#0b1113" media="(prefers-color-scheme: dark)" />`,
    `<meta name="theme-color" content="#f5f5ef" media="(prefers-color-scheme: light)" />`,
    `<link rel="icon" href="/brand/icons/favicon.ico" sizes="any" />`,
    `<link rel="icon" href="/brand/icons/maskable-icon.svg" type="image/svg+xml" />`,
    `<link rel="icon" href="/brand/icons/icon-192.png" sizes="192x192" type="image/png" />`,
    `<link rel="icon" href="/brand/icon-192.png" sizes="192x192" type="image/png" />`,
    `<link rel="apple-touch-icon" sizes="180x180" href="/brand/icons/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/brand/icons/site.webmanifest" />`,
    `<meta property="og:image" content="https://aimake.cc/brand/social/og-cover-1200x630.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@chicogong" />`,
    `<meta name="twitter:creator" content="@chicogong" />`,
    `<meta name="twitter:image" content="https://aimake.cc/brand/social/og-cover-1200x630.png" />`,
  ].join('\n  ');
}

export function themeHeadScript(): string {
  return `<script>
(function() {
  try {
    var saved = localStorage.getItem('aimake-theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch(e) {}
})();
function toggleAimakeTheme() {
  var root = document.documentElement;
  var cur = root.getAttribute('data-theme') || 'dark';
  var next = cur === 'dark' ? 'light' : 'dark';
  root.classList.add('theme-switching');
  root.setAttribute('data-theme', next);
  root.style.colorScheme = next;
  void root.offsetHeight;
  requestAnimationFrame(function () { root.classList.remove('theme-switching'); });
  try { localStorage.setItem('aimake-theme', next); } catch(e) {}
}
</script>`;
}

export function renderBrandTokenSvg(size = 28, withTile = true): string {
  const radius = Math.round(size * 0.23);
  return `<svg class="brand-token" width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Aimake Studio Logo" style="vertical-align:middle;display:inline-block;flex-shrink:0;">
    ${withTile ? `<rect width="28" height="28" rx="${radius}" fill="#18181b" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>` : ''}
    <path d="M7 7.5L14.5 5.5C16.3 5 16 6.8 15.6 8.5L12.8 21.5C12.5 22.8 11.5 22.8 10.3 22.8H7C5.8 22.8 5.8 21.5 5.8 20.3V8.8C5.8 7.8 6.1 7.5 7 7.5Z" fill="#0071e3"/>
    <rect x="16.5" y="6.5" width="8" height="8" rx="2" fill="#10b981"/>
    <path d="M15.8 16H18.7C19.7 16 19.5 17.2 19.2 18.4L18.4 22.5C18.2 23.3 17.1 23.3 16 23.3H14.7C13.8 23.3 14 22.4 14.3 21.4L15.2 17.2C15.4 16 15.8 16 15.8 16Z" fill="#38bdf8"/>
    <path d="M24.8 16.5V21.5C24.8 23 23.2 23 20.5 23H19.5C19.3 22.4 19.4 21.8 19.8 18C20.3 17 22 16.5 24.8 16.5Z" fill="#eceae4"/>
  </svg>`;
}

export function renderTopNav(lang: SiteLang, activeSuffix = ''): string {
  const copy = UI_COPY[lang];
  const currentLangLabel: Record<SiteLang, string> = {
    zh: '中文',
    en: 'EN',
    ja: '日本語',
    ko: '한국어',
  };
  const langs = Object.keys(languages) as SiteLang[];
  const navLabels: Record<SiteLang, [string, string][]> = {
    zh: [['v3-studio', 'V3 工作台'], ['works', copy.navWorks], ['templates', copy.navTemplates], ['cli', '快速开始']],
    en: [['v3-studio', 'V3 Studio'], ['works', copy.navWorks], ['templates', copy.navTemplates], ['cli', 'Quick Start']],
    ja: [['v3-studio', 'V3 スタジオ'], ['works', copy.navWorks], ['templates', copy.navTemplates], ['cli', 'はじめる']],
    ko: [['v3-studio', 'V3 스튜디오'], ['works', copy.navWorks], ['templates', copy.navTemplates], ['cli', '시작하기']],
  };
  const sectionLinks = navLabels[lang]
    .map(([section, label]) => `<a href="/${lang}/#${section}" data-nav-section="${section}">${esc(label)}</a>`)
    .join('');
  return `
  <nav class="topbar">
    <div class="container nav-inner">
      <div class="nav-brand-group">
        <a class="logo" href="/${lang}/">
          ${renderBrandTokenSvg(28)}
          <span>Aimake Studio</span>
        </a>
      </div>
      <div class="nav-links" data-testid="site-nav-links">${sectionLinks}</div>
      <div class="nav-actions">
        <a href="/playground/" class="nav-cta-btn">
          <span>${esc(copy.navPlayground)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </a>
        <div class="lang-dropdown">
          <button type="button" class="lang-trigger" id="lang-trigger-btn" aria-haspopup="true" aria-expanded="false" aria-label="${esc(copy.language)}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"></path>
            </svg>
            <span>${currentLangLabel[lang]}</span>
            <svg class="lang-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6"></path>
            </svg>
          </button>
          <div class="lang-menu" role="menu">
            ${langs
              .map(
                (l) => `
              <a href="/${l}/${activeSuffix}" class="lang-menu-item ${l === lang ? 'active' : ''}" role="menuitem">
                <span>${languages[l]}</span>
                ${l === lang ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>` : ''}
              </a>`
              )
              .join('')}
          </div>
        </div>
        <button type="button" id="theme-toggle-btn" class="theme-toggle-btn" onclick="toggleAimakeTheme()" aria-label="Toggle color theme" title="切换浅色 / 深色模式">
          <svg class="icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
          </svg>
          <svg class="icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
          </svg>
        </button>
      </div>
    </div>
    <div class="mobile-nav-strip">
      <div class="container mobile-nav-scroll">
        <a href="/playground/" class="mobile-nav-pill-highlight">${esc(copy.navPlayground)}</a>
        ${sectionLinks}
      </div>
    </div>
  </nav>
  <script>
    (function() {
      var trigger = document.getElementById('lang-trigger-btn');
      if (!trigger) return;
      var dropdown = trigger.closest('.lang-dropdown');
      if (!dropdown) return;
      trigger.addEventListener('click', function(e) {
        e.stopPropagation();
        var isOpen = dropdown.classList.toggle('open');
        trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      document.addEventListener('click', function(e) {
        if (!dropdown.contains(e.target)) {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
    })();
  </script>`;
}

export function commandCopyControls(copy: LangCopy): string {
  return `<div id="site-toast" role="status" aria-live="polite"></div>
  <script>
    (function () {
      var toast = document.getElementById('site-toast');
      var timer;
      async function copyCommand(text) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (_) {
          var field = document.createElement('textarea');
          field.value = text;
          field.style.position = 'fixed';
          field.style.opacity = '0';
          document.body.appendChild(field);
          field.select();
          try { return document.execCommand('copy'); }
          catch (_) { return false; }
          finally { field.remove(); }
        }
      }
      document.addEventListener('click', async function (event) {
        var button = event.target.closest('button[data-copy]');
        if (!button) return;
        var copied = await copyCommand(button.dataset.copy);
        button.focus({ preventScroll: true });
        if (copied && button.hasAttribute('data-copied-label')) {
          var labelEl = button.querySelector('.copy-label');
          var defaultLabel = button.getAttribute('data-default-label') || (labelEl ? labelEl.textContent : '');
          button.setAttribute('data-copied', 'true');
          if (labelEl) labelEl.textContent = button.getAttribute('data-copied-label');
          clearTimeout(button._copyMorphTimer);
          button._copyMorphTimer = setTimeout(function () {
            button.removeAttribute('data-copied');
            if (labelEl) labelEl.textContent = defaultLabel;
          }, 1800);
        }
        if (!copied) {
          var code = (button.dataset.copyTarget && document.getElementById(button.dataset.copyTarget)) || button.querySelector('[data-command-text]') || document.getElementById('terminal-active-cmd');
          var selection = window.getSelection();
          if (selection && code) {
            var range = document.createRange();
            range.selectNodeContents(code);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
        toast.textContent = copied ? (button.dataset.copyNotice || ${JSON.stringify(copy.cliCopyNotice)}) : ${JSON.stringify(copy.cliCopyFallback)};
        toast.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(function () { toast.classList.remove('show'); }, 4000);
      });
    })();
  </script>`;
}
