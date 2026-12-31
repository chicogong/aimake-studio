import fsSync from 'node:fs';
import path from 'node:path';
import {
  marketplaceTemplateSearchText,
  type MarketplaceTemplateEntry,
  type TemplatePack,
} from '../../marketplace/index.js';
import type { TemplatePalette } from '../playground/palette.js';
import { allScenariosLabel, categoryNames, getTemplateScenario, scenarioNames, type LangCopy, type SiteLang, type TemplateScenario } from '../pages/i18n.js';
import { esc } from './chrome.js';

export const INITIAL_VISIBLE_TEMPLATES = 6;

export interface TemplatesSectionContext {
  packageRoot: string;
  getTemplatePalette: (tplId: string) => TemplatePalette;
}

export function renderTemplatesSection(
  lang: SiteLang,
  copy: LangCopy,
  templates: MarketplaceTemplateEntry[],
  packs: TemplatePack[],
  ctx: TemplatesSectionContext
): string {
  const packsHtml = packs
    .map((p) => {
      const installCmd = `aimake market install ${p.id}@${p.version}`;
      return `
      <div class="pillar-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div class="pillar-code">${esc(p.id)} · v${esc(p.version)} · ${p.templateIds.length} templates</div>
          <h3>${esc(p.name[lang])}</h3>
          <p>${esc(p.description[lang])}</p>
        </div>
        <button type="button" class="pack-cmd-box" data-copy="${esc(installCmd)}" title="${esc(copy.cliCopyButton)}">
          <span data-command-text>${esc(installCmd)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;opacity:0.65;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
      </div>`;
    })
    .join('\n');

  const tplCategoryCounts: Record<string, number> = {};
  const tplScenarioCounts: Record<TemplateScenario, number> = {
    education: 0,
    lifestyle: 0,
    brand: 0,
    business: 0,
    news: 0,
  };
  for (const t of templates) {
    tplCategoryCounts[t.category] = (tplCategoryCounts[t.category] || 0) + 1;
    tplScenarioCounts[getTemplateScenario(t)] += 1;
  }

  const filterOptions = Object.entries(categoryNames)
    .filter(([id]) => tplCategoryCounts[id])
    .map(([id, names]) => ({ id, label: names[lang], count: tplCategoryCounts[id] }));
  const filterButtons = [{ id: 'all', label: copy.allTemplates, count: templates.length }, ...filterOptions]
    .map(({ id, label, count }) => `<button type="button" class="filter-chip" data-filter-cat="${esc(id)}" aria-pressed="${id === 'all'}">${esc(label)} (${count})</button>`)
    .join('');

  const scenarioOptions = (Object.entries(scenarioNames) as [TemplateScenario, Record<SiteLang, string>][])
    .filter(([id]) => tplScenarioCounts[id] > 0)
    .map(([id, names]) => ({ id, label: names[lang], count: tplScenarioCounts[id] }));
  const scenarioButtons = [{ id: 'all', label: allScenariosLabel[lang], count: templates.length }, ...scenarioOptions]
    .map(({ id, label, count }) => `<button type="button" class="filter-chip" data-filter-scenario="${esc(id)}" aria-pressed="${id === 'all'}">${esc(label)} (${count})</button>`)
    .join('');

  const cardsHtml = templates
    .map((tpl, idx) => {
      const pal = ctx.getTemplatePalette(tpl.id);
      const isExtra = idx >= INITIAL_VISIBLE_TEMPLATES;
      const hasSiteWebp = fsSync.existsSync(path.join(ctx.packageRoot, 'assets', 'brand', 'template-previews', `${tpl.id}.webp`));
      const hasPreviewImg = hasSiteWebp || fsSync.existsSync(path.join(ctx.packageRoot, 'templates', tpl.id, 'preview.png'));
      const previewSrc = hasSiteWebp ? `/brand/template-previews/${esc(tpl.id)}.webp` : `/templates/${esc(tpl.id)}/preview.png`;
      const visualHeaderHtml = hasPreviewImg
        ? `<div class="tpl-thumb-box">
            <a href="/playground/?template=${esc(tpl.id)}" class="tpl-thumb-link" aria-label="${esc(tpl.name[lang])} · ${esc(copy.tplCtaRemix)}">
              <img src="${previewSrc}" alt="${esc(tpl.name[lang])} visual preview" class="tpl-thumb-img" loading="lazy" decoding="async" />
            </a>
            <div class="tpl-hover-actions">
              <a class="tpl-hover-cta" href="/playground/?template=${esc(tpl.id)}">${esc(copy.tplCtaRemix)} ↗</a>
              <a class="tpl-hover-icon" href="aimake://remix?template=${esc(tpl.id)}" title="${esc(copy.tplCtaDesktop)}" aria-label="${esc(copy.tplCtaDesktop)}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg></a>
            </div>
          </div>`
        : `<a href="/playground/?template=${esc(tpl.id)}" class="tpl-swatch" style="background:${esc(pal.bg)};color:${esc(pal.ink)};" aria-label="${esc(tpl.name[lang])} · ${esc(copy.tplCtaRemix)}">
            <span class="tpl-swatch-bar" style="background:${esc(pal.accent)};"></span>
            <div class="tpl-swatch-lines">
              <div class="tpl-swatch-h" style="background:${esc(pal.ink)};"></div>
              <div class="tpl-swatch-s" style="background:${esc(pal.ink)};"></div>
            </div>
            <div class="tpl-swatch-cards">
              <div class="tpl-swatch-card" style="background:${esc(pal.surface)};"></div>
              <div class="tpl-swatch-card" style="background:${esc(pal.surface)};"></div>
              <div class="tpl-swatch-card" style="background:${esc(pal.accent)};opacity:0.35;"></div>
            </div>
          </a>`;

      const scenario = getTemplateScenario(tpl);
      return `
      <div class="tpl-card${isExtra ? ' is-collapsed-extra' : ''}" data-market-card="true"${isExtra ? ' data-extra-tpl="true"' : ''} data-cat="${esc(tpl.category)}" data-scenario="${esc(scenario)}" data-aspect="${esc(tpl.aspect)}" data-loc="${esc(tpl.defaultLocale)}" data-search="${esc(marketplaceTemplateSearchText(tpl) + ' ' + categoryNames[tpl.category][lang].toLowerCase() + ' ' + scenarioNames[scenario][lang].toLowerCase())}">
        ${visualHeaderHtml}
        <div class="tpl-caption-head">
          <h3><a href="/${lang}/templates/${tpl.id}/">${esc(tpl.name[lang])}</a></h3>
          <span class="tpl-aspect-text">${esc(tpl.aspect)}</span>
        </div>
        <p>${esc(tpl.description[lang])}</p>
      </div>`;
    })
    .join('\n');

  return `  <!-- TEMPLATE MARKETPLACE & ONE-CLICK REMIX -->
  <section id="templates" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(copy.galleryHeading)}</h2>
        <p>${esc(copy.gallerySub)}</p>
      </div>

      <div class="market-controls">
        <input id="site-market-search" data-testid="market-search" type="search" placeholder="${esc(copy.searchTemplates)}" aria-label="${esc(copy.searchTemplates)}" aria-controls="site-market-grid" />
        <div id="site-market-filters">${filterButtons}</div>
        <div id="site-market-scenario-filters" data-testid="market-scenario-filters" style="display:flex;flex-wrap:wrap;gap:8px;width:100%;">${scenarioButtons}</div>
      </div>
      <p id="site-market-empty" data-testid="market-empty" role="status" hidden>${esc(copy.noTemplates)}</p>
      <div class="grid" id="site-market-grid">${cardsHtml}</div>
      ${
        templates.length > INITIAL_VISIBLE_TEMPLATES
          ? `<div class="section-expand-wrap" id="templates-expand-wrap">
        <button type="button" class="btn-expand-more" id="btn-expand-templates" aria-expanded="false" aria-controls="site-market-grid" data-txt-open="${esc(copy.tplExpandAll.replace('{total}', String(templates.length)).replace('{rem}', String(templates.length - INITIAL_VISIBLE_TEMPLATES)))}" data-txt-close="${esc(copy.tplCollapse.replace('{count}', String(INITIAL_VISIBLE_TEMPLATES)))}">
          <span>${esc(copy.tplExpandAll.replace('{total}', String(templates.length)).replace('{rem}', String(templates.length - INITIAL_VISIBLE_TEMPLATES)))}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>`
          : ''
      }

      <details class="packs-disclosure">
        <summary class="packs-disclosure-summary">
          <span>${lang === 'zh' ? `${packs.length} 套行业场景主题包（含校验清单）` : lang === 'ja' ? `業界別テーマパック ${packs.length} 種（検証済み）` : lang === 'ko' ? `업종별 테마 팩 ${packs.length}종 (검증 완료)` : `${packs.length} Industry Theme Packs (SHA-256 Verified)`}</span>
          <span class="dev-details-hint">${lang === 'zh' ? '展开查看 ▾' : lang === 'ja' ? '開く ▾' : lang === 'ko' ? '펼치기 ▾' : 'Expand ▾'}</span>
        </summary>
        <div class="pillars-grid" style="margin-top:16px;">${packsHtml}</div>
      </details>
    </div>
  </section>`;
}
