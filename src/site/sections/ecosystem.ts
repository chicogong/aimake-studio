import { languages, UI_COPY, type LangCopy, type SiteLang } from '../pages/i18n.js';
import { esc, MACOS_RELEASE_URL, renderBrandTokenSvg } from './chrome.js';

export function renderEcosystemSection(copy: LangCopy): string {
  return `  <!-- AIMAKE PRODUCT FAMILY -->
  <section id="ecosystem" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">AIMAKE ECOSYSTEM</div>
        <h2>${esc(copy.familyHeading)}</h2>
        <p>${esc(copy.familySub)}</p>
      </div>
      <div class="family-grid">
        ${copy.ecosystemCards
          .map(
            (card) => `
        <div class="family-card">
          <div>
            <span class="family-badge">${esc(card.badge)}</span>
            <h3 style="margin:12px 0 8px;font-size:18px;">${esc(card.title)}</h3>
            <p style="margin:0;color:var(--muted);font-size:13.5px;line-height:1.6;">${esc(card.desc)}</p>
          </div>
          <a class="btn-secondary" style="width:fit-content;height:36px;" href="${esc(card.href)}"${card.isExternal ? ' target="_blank" rel="noopener"' : ''}>${esc(card.cta)}</a>
        </div>`
          )
          .join('\n')}
      </div>
    </div>
  </section>`;
}

export function renderMakerAndCompanionSection(copy: LangCopy): string {
  const m = copy.makerSection;
  return `  <!-- SISTER PRODUCT & MAKER -->
  <section id="maker" class="section-block maker-section" data-testid="maker-companion-section">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">${esc(m.eyebrow)}</div>
        <h2>${esc(m.heading)}</h2>
      </div>
      <div class="maker-grid">
        <article class="maker-card maker-card-companion" data-testid="maker-workdeck-card">
          <div class="maker-card-body">
            <span class="family-badge">${esc(m.workdeckBadge)}</span>
            <h3>${esc(m.workdeckTitle)}</h3>
            <p>${esc(m.workdeckDesc)}</p>
            <div class="maker-tags">
              ${m.workdeckTags.map((tag) => `<span class="maker-tag">${esc(tag)}</span>`).join('')}
            </div>
          </div>
          <a class="btn-secondary" style="width:fit-content;height:36px;" href="${esc(m.workdeckHref)}" target="_blank" rel="noopener">${esc(m.workdeckCta)} <span aria-hidden="true">↗</span></a>
        </article>

        <article class="maker-card maker-card-author" data-testid="maker-author-card">
          <div class="maker-card-body">
            <span class="family-badge">${esc(m.authorBadge)}</span>
            <div class="maker-author-head">
              <img class="maker-avatar" src="/brand/chico-avatar.png" alt="Chico Gong" width="52" height="52" loading="lazy" decoding="async" />
              <div class="maker-author-meta">
                <h3>${esc(m.authorName)}</h3>
                <div class="maker-author-role">${esc(m.authorRole)}</div>
              </div>
            </div>
            <p>${esc(m.authorBio)}</p>
          </div>
          <nav class="maker-links" aria-label="${esc(m.authorName)}">
            ${m.authorLinks
              .map(
                (link) =>
                  `<a href="${esc(link.href)}" target="_blank" rel="noopener">${esc(link.label)} <span aria-hidden="true">↗</span></a>`
              )
              .join('')}
          </nav>
        </article>
      </div>
    </div>
  </section>`;
}

export function renderSiteFooter(lang: SiteLang, copy: LangCopy): string {
  const langs = Object.keys(languages) as SiteLang[];
  return `  <!-- FOOTER -->
  <footer>
    <div class="container">
      <div class="footer-cols">
        <div class="footer-col">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
            ${renderBrandTokenSvg(24)}
            <strong style="font-size:15px;color:var(--ink);">Aimake Studio</strong>
          </div>
          <p style="font-size:13px;line-height:1.6;color:var(--muted);margin:0 0 16px;">
            ${esc(copy.heroSub[0])}
          </p>
        </div>

        <div class="footer-col">
          <h4>${esc(copy.navPlayground)}</h4>
          <ul>
            <li><a href="/playground/">${esc(copy.primaryCta)}</a></li>
            <li><a href="#works">${esc(copy.navWorks)}</a></li>
            <li><a href="#templates">${esc(copy.navTemplates)}</a></li>
            <li><a href="${MACOS_RELEASE_URL}">${esc(copy.downloadCta)}</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>${esc(copy.resources)}</h4>
          <ul>
            <li><a href="/api/radar.json">${esc(copy.navRadar)}</a></li>
            <li><a href="#cli">${esc(copy.navCli)}</a></li>
            <li><a href="#maker">${esc(copy.makerSection.heading)}</a></li>
            <li><a href="https://github.com/chicogong/aimake-studio">GitHub</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>${esc(copy.footerEcosystemHeading)}</h4>
          <ul>
            <li><a href="${esc(copy.makerSection.workdeckHref)}" target="_blank" rel="noopener">WorkDeck</a></li>
            ${copy.makerSection.authorLinks
              .map(
                (link) =>
                  `<li><a href="${esc(link.href)}" target="_blank" rel="noopener">${esc(link.label)}</a></li>`
              )
              .join('\n            ')}
          </ul>
        </div>
        <div class="footer-col">
          <h4>${esc(copy.language)}</h4>
          <ul>${langs.map(code => `<li><a href="/${code}/" lang="${UI_COPY[code].htmlLang}"${code === lang ? ' aria-current="page"' : ''}>${languages[code]}</a></li>`).join('')}</ul>
        </div>
      </div>
      <div class="footer-bottom-bar">
        <div>© 2027 Aimake Studio · Made by <a href="https://chico.aimake.cc/" target="_blank" rel="noopener">Chico Gong</a></div>
      </div>
    </div>
  </footer>`;
}
