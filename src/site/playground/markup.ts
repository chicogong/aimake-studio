import type { MarketplaceTemplateEntry } from '../../marketplace/index.js';
import { lucideIcon } from '../../studio/calm-ui/icons.js';
import { getPlaygroundCopy, type PlaygroundLocale } from './i18n.js';

export interface PlaygroundMarkupOptions {
  brandMark?: string;
  locale?: PlaygroundLocale;
}

export function buildPlaygroundMarkup(
  templates: MarketplaceTemplateEntry[],
  options: PlaygroundMarkupOptions = {}
): string {
  const copy = getPlaygroundCopy(options.locale);

  return `  <!-- 1. Top Chrome (46px Frosted Translucent Studio Header) -->
  <header class="pg-topbar">
    <div class="topbar-left">
      <button class="icon-btn" id="btn-toggle-sidebar" title="${copy.toggleSidebarTitle}" aria-label="${copy.toggleSidebarAria}" aria-controls="pg-sidebar">
        ${lucideIcon('panelLeft', 'ic ic-lg')}
      </button>

      <a href="/" class="pg-brand" aria-label="${copy.brandAria}">
        ${options.brandMark ?? ''}
        <strong>${copy.brandName}</strong>
      </a>

      <span class="playground-note" style="padding:2px 7px;border-radius:5px;background:var(--surface-subtle);border:1px solid var(--border);">${copy.badgeText}</span>
      <button type="button" class="plain-action" id="btn-restore-draft" data-testid="pg-restore-draft" hidden>${copy.restoreDraft}</button>
    </div>

    <!-- Center: Minimal 2-Mode Switcher (Preview First) -->
    <nav class="loop-stepper" aria-label="${copy.viewSwitchAria}">
      <button class="loop-step active" id="step-stage" data-testid="pg-mode-preview" title="${copy.modePreviewTitle}">${copy.modePreviewLabel}</button>
      <button class="loop-step" id="step-author" data-testid="pg-mode-edit" title="${copy.modeEditTitle}">${copy.modeEditLabel}</button>
    </nav>

    <!-- Right: 4 Crisp Controls -->
    <div class="topbar-right">
      <button class="plain-action" id="btn-open-templates" data-testid="pg-open-templates" aria-label="${copy.openTemplatesAria}">
        ${lucideIcon('layoutGrid')}
        <span class="btn-text">${copy.openTemplatesLabel}</span>
      </button>

      <select class="topbar-aspect-select" id="aspect-select" aria-label="${copy.aspectAria}">
${copy.aspectOptions
  .map(
    (opt) =>
      `        <option value="${opt.value}"${opt.selected ? ' selected' : ''}>${opt.label}</option>`
  )
  .join('\n')}
      </select>

      <button type="button" class="plain-action" id="btn-local-ai" aria-haspopup="dialog" title="${copy.localAiTitle}">
        ${lucideIcon('wand')}
        <span class="btn-text">${copy.localAiLabel}</span>
      </button>

      <button class="plain-action" id="btn-open-export" title="${copy.openExportTitle}">
        ${lucideIcon('upload')}
        <span>${copy.openExportLabel}</span>
      </button>

      <select class="pg-select-compat" id="sample-select" title="${copy.sampleSelectTitle}"></select>
      <select class="pg-select-compat" id="template-select" title="${copy.templateSelectTitle}">
        ${templates
          .map(
            (t) =>
              `<option value="${t.id}">${t.name.zh || t.id} · ${t.aspect}</option>`
          )
          .join('')}
      </select>
    </div>
  </header>

  <!-- 2. Main Studio Shell Body -->
  <main class="shell-body" id="shell-body" data-pane="preview">
    <!-- Left Collapsible Workspace Rail -->
    <aside class="sidebar" id="pg-sidebar" aria-label="${copy.sidebarAria}">
      <div class="sidebar-scroll">
        <div class="nav-group">
          <div class="nav-group-head">${copy.recentNewsHeading}
            <button type="button" class="plain-action" id="btn-open-draft">${copy.openDraftButton}</button>
          </div>
          <div class="nav-list" id="pg-deck-list"></div>
          <input type="file" id="pg-draft-file" accept=".md,.markdown" hidden>
        </div>
      </div>
    </aside>

    <!-- Collapsible Side Editor (Opened on Demand) -->
    <section class="editor-pane" id="editor-pane">
      <div class="editor-tabs-bar">
        <div class="editor-segmented" role="tablist" aria-label="${copy.editorModeAria}">
          <button class="plain-action editor-tab-btn active" id="tab-mode-card" role="tab" aria-selected="true">${copy.tabCardLabel}</button>
          <button class="plain-action editor-tab-btn" id="tab-mode-source" role="tab" aria-selected="false">${copy.tabSourceLabel}</button>
        </div>
        <button type="button" class="plain-action chip-btn" id="btn-humanize" title="${copy.humanizeTitle}">${lucideIcon('wand')} ${copy.humanizeLabel}</button>
      </div>

      <div id="card-editor-pane" aria-label="${copy.cardEditorAria}">
        <div class="card-pills-row">
          <div class="card-slide-pills" id="card-slide-pills"></div>
          <div style="display:inline-flex;gap:4px;flex-shrink:0;">
            <button class="plain-action chip-btn" id="btn-card-add-slide" type="button" title="${copy.addSlideTitle}">${copy.addSlideLabel}</button>
            <button class="plain-action chip-btn" id="btn-card-dup-slide" type="button" title="${copy.dupSlideTitle}">${copy.dupSlideLabel}</button>
            <button class="plain-action chip-btn" id="btn-card-del-slide" type="button" title="${copy.delSlideTitle}">${copy.delSlideLabel}</button>
          </div>
        </div>
        <div class="card-field">
          <label for="card-eyebrow">${copy.fieldEyebrowLabel}</label>
          <input class="card-input" id="card-eyebrow" type="text" placeholder="${copy.fieldEyebrowPlaceholder}" />
        </div>
        <div class="card-field">
          <label for="card-title">${copy.fieldTitleLabel}</label>
          <input class="card-input" id="card-title" type="text" placeholder="${copy.fieldTitlePlaceholder}" />
        </div>
        <div class="card-field">
          <label for="card-subtitle">${copy.fieldSubtitleLabel}</label>
          <input class="card-input" id="card-subtitle" type="text" placeholder="${copy.fieldSubtitlePlaceholder}" />
        </div>
        <div class="card-field">
          <label for="card-bullets">${copy.fieldBulletsLabel}</label>
          <textarea class="card-textarea" id="card-bullets" rows="4" placeholder="${copy.fieldBulletsPlaceholder}"></textarea>
        </div>
        <div class="card-image-actions" role="group" aria-label="${copy.pageImageGroupAria}">
          <button type="button" class="plain-action" id="btn-page-image" data-testid="pg-page-image">${lucideIcon('image')} <span>${copy.pageImageAddLabel}</span></button>
          <button type="button" class="plain-action" id="btn-cover-background" data-testid="pg-cover-background" hidden>${copy.coverBackgroundLabel}</button>
          <input type="file" id="cover-background-file" accept="image/jpeg,image/png" hidden>
        </div>
        <div class="card-field">
          <label for="card-extra">${copy.fieldExtraLabel}</label>
          <textarea class="card-textarea" id="card-extra" rows="6" placeholder="${copy.fieldExtraPlaceholder}"></textarea>
        </div>
      </div>

      <!-- 2. Source Code Editor (Hidden by Default, for Advanced Users Only) -->
      <div id="source-editor-wrap" class="hidden">
        <div class="editor-head">
          <div class="editor-head-left">
            <span class="editor-head-title">${lucideIcon('code')} ${copy.sourceHeadLabel}</span>
            <span class="editor-line-indicator" id="cursor-pos-indicator">Ln 1, Col 1</span>
          </div>
          <div class="snippet-chips">
            <button class="plain-action chip-btn" data-insert="metric">${copy.snippetMetric}</button>
            <button class="plain-action chip-btn" data-insert="mermaid">${copy.snippetMermaid}</button>
            <button class="plain-action chip-btn" data-insert="compare">${copy.snippetCompare}</button>
            <button class="plain-action chip-btn" data-insert="code">${copy.snippetCode}</button>
            <button class="plain-action chip-btn" data-insert="quote">${copy.snippetQuote}</button>
            <button class="plain-action chip-btn" data-insert="slide">${copy.snippetSlide}</button>
            <button class="plain-action chip-btn" id="btn-source-humanize" title="${copy.sourceHumanizeTitle}">${lucideIcon('wand')} ${copy.humanizeLabel}</button>
          </div>
        </div>
        <div class="editor-code-container">
          <div class="editor-gutter" id="editor-gutter" aria-hidden="true"></div>
          <div class="editor-textarea-wrapper">
            <textarea id="md-input" wrap="off" spellcheck="false" placeholder="${copy.sourcePlaceholder}"></textarea>
          </div>
        </div>
      </div>

      <div class="pg-split-banner" id="pg-split-banner" data-testid="pg-split-banner" role="region" aria-live="polite" hidden>
        <span class="pg-split-banner-text" id="pg-split-banner-text">${copy.splitBannerPrompt}</span>
        <div class="pg-split-banner-actions">
          <button type="button" class="btn btn-primary pg-split-btn" id="btn-apply-split" data-testid="pg-apply-split">${copy.splitBannerApply}</button>
          <button type="button" class="btn pg-split-btn" id="btn-undo-split" data-testid="pg-undo-split" hidden>${copy.splitBannerUndo}</button>
          <button type="button" class="icon-btn pg-split-close" id="btn-dismiss-split" data-testid="pg-dismiss-split" aria-label="${copy.closeLabel}">${lucideIcon('x')}</button>
        </div>
      </div>

      <div class="editor-footer">
        <span id="char-count">${copy.charCountInit}</span>
        <span id="draft-storage-status">${copy.draftSavedLocal}</span>
      </div>
    </section>

    <!-- Live Preview Stage (Primary Gallery Canvas) -->
    <section class="stage-pane" id="stage-pane">
      <div class="stage-status-bar" id="stage-status-bar" aria-label="${copy.stageInfoAria}">
        <span class="status-label" id="status-deck-name">${copy.deckLoading}</span>
        <div class="stage-tools">
          <select class="plain-action status-tactile-select" id="locale-select" aria-label="${copy.localeAria}">
            <option value="zh-CN" selected>中文</option>
            <option value="en-US">English</option>
            <option value="ja-JP">日本語</option>
            <option value="ko-KR">한국어</option>
          </select>
          <button type="button" class="plain-action" id="btn-toggle-context-drawer"
            aria-controls="context-drawer" aria-expanded="false" hidden>${copy.sourcesToggleLabel}</button>
        </div>
      </div>

      <div class="pg-live-demo-bar" id="pg-live-demo-bar" data-testid="pg-live-demo-bar" role="region" aria-label="${copy.demoBarAria}">
        <div class="demo-bar-track" id="pg-demo-bar-track">
          <div class="demo-bar-group demo-bar-scenes">
            <span class="demo-bar-badge">${copy.demoBarLabel}</span>
            <button type="button" class="demo-pill" data-demo-scene="demo_xhs_cafe" data-testid="pg-demo-scene-demo_xhs_cafe">${copy.demoSceneCafe}</button>
            <button type="button" class="demo-pill" data-demo-scene="demo_ppt_review" data-testid="pg-demo-scene-demo_ppt_review">${copy.demoScenePpt}</button>
            <button type="button" class="demo-pill" data-demo-scene="demo_edu_notes" data-testid="pg-demo-scene-demo_edu_notes">${copy.demoSceneEdu}</button>
            <button type="button" class="demo-pill" data-demo-scene="demo_tech_brief" data-testid="pg-demo-scene-demo_tech_brief">${copy.demoSceneTech}</button>
            <button type="button" class="demo-pill demo-pill-subtle" id="btn-demo-skeleton" data-testid="pg-demo-skeleton">${copy.demoSkeletonBtn}</button>
          </div>
          <span class="demo-bar-divider" aria-hidden="true"></span>
          <div class="demo-bar-group demo-bar-styles">
            <button type="button" class="demo-chip" data-demo-style="xhs-swiss-grid" data-testid="pg-demo-style-xhs-swiss-grid">${copy.demoStyleSwiss}</button>
            <button type="button" class="demo-chip" data-demo-style="xhs-warm-magazine" data-testid="pg-demo-style-xhs-warm-magazine">${copy.demoStyleWarm}</button>
            <button type="button" class="demo-chip" data-demo-style="xhs-neon-tech" data-testid="pg-demo-style-xhs-neon-tech">${copy.demoStyleNeon}</button>
            <span class="demo-bar-divider" aria-hidden="true"></span>
            <button type="button" class="demo-chip demo-chip-mono" data-demo-aspect="3:4" data-testid="pg-demo-aspect-3-4">3:4</button>
            <button type="button" class="demo-chip demo-chip-mono" data-demo-aspect="16:9" data-testid="pg-demo-aspect-16-9">16:9</button>
          </div>
          <div class="demo-bar-group demo-bar-cta-group">
            <button type="button" class="demo-pill demo-pill-accent" id="btn-demo-byoa" data-testid="pg-demo-byoa">${lucideIcon('wand')}<span>${copy.demoByoaBtn}</span></button>
          </div>
        </div>
        <button type="button" class="icon-btn demo-bar-toggle" id="btn-toggle-demo-bar" data-testid="pg-toggle-demo-bar" aria-expanded="true" aria-label="${copy.demoBarCollapseAria}" data-label-collapse="${copy.demoBarCollapseAria}" data-label-expand="${copy.demoBarExpandAria}" title="${copy.demoBarCollapseAria}">
          <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
        </button>
      </div>

      <div class="stage-viewport">
        <iframe id="preview-frame" title="${copy.previewIframeTitle}"></iframe>
      </div>

    </section>
  </main>
  <footer class="pg-workbar" aria-label="${copy.workbarAria}">
      <div class="workbar-left">
        <label class="icon-btn pg-appearance" title="${copy.appearanceTitle}">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>
          <select id="pg-appearance" aria-label="${copy.appearanceTitle}">
${copy.appearanceOptions
  .map((opt) => `            <option value="${opt.value}">${opt.label}</option>`)
  .join('\n')}
          </select>
        </label>
        <span class="workbar-hint">${copy.workbarHint}</span>
      </div>
      <div class="pg-stage-dock" role="toolbar" aria-label="${copy.dockToolbarAria}">
        <button class="plain-action pg-dock-icon-btn" id="pg-prev-slide" title="${copy.prevSlideTitle}">
          ${lucideIcon('chevronLeft')}
        </button>

        <span class="pg-slide-indicator" id="pg-slide-indicator">01 / 03</span>

        <button class="plain-action pg-dock-icon-btn" id="pg-next-slide" title="${copy.nextSlideTitle}">
          ${lucideIcon('chevronRight')}
        </button>

        <span class="pg-dock-divider" aria-hidden="true"></span>

        <!-- Zoom Controls -->
        <div class="pg-zoom-actions">
          <button class="plain-action pg-dock-icon-btn" id="pg-zoom-out" title="${copy.zoomOutTitle}" aria-label="${copy.zoomOutTitle}"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
          <button class="plain-action" id="pg-zoom-level" title="${copy.zoomResetTitle}" aria-label="${copy.zoomResetAria}">${copy.zoomAutoLabel}</button>
          <button class="plain-action pg-dock-icon-btn" id="pg-zoom-in" title="${copy.zoomInTitle}" aria-label="${copy.zoomInTitle}">${lucideIcon('plus')}</button>
        </div>

        <span class="pg-dock-divider" aria-hidden="true"></span>

        <!-- View Mode Switcher -->
        <button class="plain-action" id="pg-view-mode" aria-label="${copy.viewModeAria}" aria-pressed="false" title="${copy.viewModeTitle}">
          ${lucideIcon('layoutGrid')}
          <span class="pg-dock-label">${copy.viewModeSingleLabel}</span>
        </button>

        <button class="plain-action pg-dock-icon-btn" id="btn-dock-fullscreen" title="${copy.fullscreenTitle}">
          ${lucideIcon('maximize')}
        </button>
      </div>
      <div class="workbar-right"></div>
  </footer>

  <dialog class="pg-dialog" id="local-ai-dialog" aria-labelledby="local-ai-title">
    <form method="dialog">
      <h2 id="local-ai-title">${copy.localAiDialogTitle}</h2>
      <button type="submit" class="icon-btn" aria-label="${copy.closeLabel}">${lucideIcon('x')}</button>
    </form>
    <div class="byoa-recipe-box">
      <div class="byoa-recipe-title">${copy.byoaSectionTitle}</div>
      <div class="byoa-row">
        <div class="byoa-field">
          <label for="byoa-topic-input">${copy.byoaTopicLabel}</label>
          <input class="byoa-input" id="byoa-topic-input" data-testid="pg-byoa-topic" type="text" placeholder="${copy.byoaTopicPlaceholder}" />
        </div>
        <div class="byoa-field">
          <label for="byoa-scene-select">${copy.byoaSceneLabel}</label>
          <select class="byoa-select" id="byoa-scene-select" data-testid="pg-byoa-scene">
            <option value="demo_xhs_cafe">${copy.demoSceneCafe} · 3:4</option>
            <option value="demo_ppt_review">${copy.demoScenePpt} · 16:9</option>
            <option value="demo_edu_notes">${copy.demoSceneEdu} · 3:4</option>
            <option value="demo_tech_brief">${copy.demoSceneTech} · 3:4</option>
          </select>
        </div>
      </div>
      <div class="byoa-field">
        <label for="byoa-prompt-preview">${copy.byoaPreviewLabel}</label>
        <textarea class="byoa-preview" id="byoa-prompt-preview" data-testid="pg-byoa-preview" readonly rows="6"></textarea>
      </div>
      <div class="byoa-recipe-actions">
        <button type="button" class="btn btn-primary" id="btn-copy-byoa-prompt" data-testid="pg-copy-byoa-prompt" data-label-default="${copy.byoaCopyBtn}" data-label-copied="${copy.byoaCopiedBtn}">${lucideIcon('copy')} <span>${copy.byoaCopyBtn}</span></button>
      </div>
    </div>
    <hr class="pg-dialog-divider" />
    <p>${copy.localAiDialogLead}</p>
    <div class="pg-dialog-actions">
      <button type="button" class="btn btn-primary" id="btn-download-for-ai">${copy.downloadForAiButton}</button>
      <a class="plain-action" data-testid="pg-local-ai-desktop-link" href="aimake://pane/import-draft">${copy.desktopImportLink}</a>
    </div>
    <p>${copy.localAiDialogCliPrefix}<code>npx aimake-studio</code>${copy.localAiDialogCliSuffix}</p>
  </dialog>

  <!-- Drawers & Modals -->
  <div class="drawer-backdrop" id="drawer-backdrop"></div>

  <!-- 36-Template Visual Drawer -->
  <aside class="side-drawer" id="template-drawer" role="dialog" aria-modal="true" inert aria-label="${copy.templateDrawerAria}">
    <div class="drawer-header">
      <div class="drawer-title-group">
        ${lucideIcon('layoutGrid')}
        <span class="drawer-title">${copy.templateDrawerTitle}</span>
      </div>
      <button class="icon-btn" id="btn-close-template-drawer" title="${copy.closeLabel}">${lucideIcon('x')}</button>
    </div>
    <div class="drawer-body">
      <div class="drawer-search-box">
        <span class="drawer-search-icon"><svg class="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span>
        <input class="drawer-search-input" id="drawer-search" placeholder="${copy.templateSearchPlaceholder}" />
      </div>
      <div class="category-pills" id="drawer-cat-pills" style="margin-bottom:8px;">
${copy.templateCategories
  .map(
    (cat, idx) =>
      `        <button class="cat-pill${idx === 0 ? ' active' : ''}" data-drawer-cat="${cat.key}">${cat.label}</button>`
  )
  .join('\n')}
      </div>
      <div class="template-grid" id="drawer-grid"></div>
    </div>
  </aside>

  <!-- Export Drawer -->
  <aside class="side-drawer" id="export-drawer" role="dialog" aria-modal="true" inert aria-label="${copy.exportDrawerAria}">
    <div class="drawer-header">
      <div class="drawer-title-group">
        ${lucideIcon('upload')}
        <span class="drawer-title">${copy.exportDrawerTitle}</span>
      </div>
      <button class="icon-btn" id="btn-close-export" title="${copy.closeLabel}">${lucideIcon('x')}</button>
    </div>
    <div class="drawer-body">
      <div class="export-option-card" id="btn-drawer-copy-wechat">
        <div class="export-option-left">
          ${lucideIcon('copy', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportWechatTitle}</div>
            <div class="export-option-desc">${copy.exportWechatDesc}</div>
          </div>
        </div>
        <button class="btn btn-primary">${copy.exportWechatBtn}</button>
      </div>

      <div class="export-option-card" id="btn-drawer-export-png">
        <div class="export-option-left">
          ${lucideIcon('image', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportPngTitle}</div>
            <div class="export-option-desc">${copy.exportPngDesc}</div>
            <a id="png-download-link" data-testid="pg-png-download-link" hidden>${copy.exportPngLink}</a>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-png" aria-label="${copy.exportPngBtnAria}">${copy.exportPngBtn}</button>
      </div>

      <div class="export-option-card" id="btn-drawer-png-zip">
        <div class="export-option-left">
          ${lucideIcon('download', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportZipTitle}</div>
            <div class="export-option-desc" id="png-zip-status" aria-live="polite" aria-atomic="true">${copy.exportZipDesc}</div>
            <a id="png-zip-link" data-testid="pg-png-zip-link" hidden>${copy.exportZipLink}</a>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-zip" aria-label="${copy.exportZipBtnAria}">${copy.exportZipBtn}</button>
      </div>

      <div class="export-option-card" id="btn-drawer-html">
        <div class="export-option-left">
          ${lucideIcon('code', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportHtmlTitle}</div>
            <div class="export-option-desc">${copy.exportHtmlDesc}</div>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-html" aria-label="${copy.exportHtmlBtnAria}">${copy.exportHtmlBtn}</button>
      </div>

      <div class="export-option-card" id="btn-drawer-print-pdf">
        <div class="export-option-left">
          ${lucideIcon('printer', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportPdfTitle}</div>
            <div class="export-option-desc">${copy.exportPdfDesc}</div>
          </div>
        </div>
        <button class="btn">${copy.exportPdfBtn}</button>
      </div>

      <div class="export-option-card" id="btn-drawer-download-md">
        <div class="export-option-left">
          ${lucideIcon('download', 'ic ic-lg')}
          <div>
            <div class="export-option-title">${copy.exportMdTitle}</div>
            <div class="export-option-desc">${copy.exportMdDesc}</div>
          </div>
        </div>
        <button class="btn">${copy.exportMdBtn}</button>
      </div>
    </div>
  </aside>

  <aside class="side-drawer" id="context-drawer" role="dialog" aria-modal="true" aria-labelledby="sources-title" inert>
    <div class="drawer-header">
      <h2 class="drawer-title" id="sources-title">${copy.sourcesDrawerTitle}</h2>
      <button type="button" class="icon-btn" id="btn-close-context-drawer" aria-label="${copy.closeSourcesAria}">${lucideIcon('x')}</button>
    </div>
    <ol class="drawer-body source-list" id="source-list"></ol>
  </aside>

  <!-- Toast Element -->
  <div id="toast" role="status" aria-live="polite"></div>`;
}
