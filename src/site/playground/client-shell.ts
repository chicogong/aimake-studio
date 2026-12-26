import { readHandoffPage, writeHandoffPage } from '../../workspace/draft-handoff.js';
import { embeddedCoverPattern, maxEmbeddedCoverLength } from '../../renderer/embedded-cover.js';
import { readerCitation, readerCitationElement } from '../../renderer/reader-citation.js';
import { composePhotoEssayPage, isPhotoEssay, photoEssayCss } from '../../renderer/photo-essay.js';
import type { FeaturedWork } from '../featured-works.js';
import { shouldSuggestPlainTextSplit, splitPlainTextToDeck } from './plain-text-splitter.js';

export interface PlaygroundBootstrapScriptInput {
  jsonTemplates: string;
  jsonSamples: string;
  jsonWorks: string;
  jsonEvergreenWorks: string;
  jsonEvergreenScenes: string;
  featuredWorks: FeaturedWork[];
}

export function buildPlaygroundShellBootstrapScript(
  input: PlaygroundBootstrapScriptInput
): string {
  const { jsonTemplates, jsonSamples, jsonWorks, jsonEvergreenWorks, jsonEvergreenScenes, featuredWorks } = input;
  return `    // Polyfill esbuild/tsx keepNames helper when site:build runs via tsx
    var __name = typeof __name === 'function' ? __name : function (fn) { return fn; };
    const TEMPLATES_DATA = ${jsonTemplates};
    const TEMPLATE_MAP = new Map(TEMPLATES_DATA.map(t => [t.id, t]));
    const SAMPLES = ${jsonSamples};
    const shouldSuggestPlainTextSplit = ${shouldSuggestPlainTextSplit.toString()};
    const splitPlainTextToDeck = ${splitPlainTextToDeck.toString()};
    const readerCitation = ${readerCitation.toString()};
    const readerCitationElement = ${readerCitationElement.toString()};
    const isPhotoEssay = ${isPhotoEssay.toString()};
    const composePhotoEssayPage = ${composePhotoEssayPage.toString()};
    const PHOTO_ESSAY_CSS = ${JSON.stringify(photoEssayCss)};
    const SAMPLE_NOTES = new Set(${JSON.stringify(featuredWorks.flatMap(work => work.notes ? [work.notes.url] : []))});
    const SAMPLE_PHOTOS = new Set(${JSON.stringify(featuredWorks.flatMap(work => work.photoUrls))});
    const COVER_DATA = new RegExp(${JSON.stringify(embeddedCoverPattern.source)});
    const MAX_COVER_SIZE = ${maxEmbeddedCoverLength};
    const WORKS_LIST = ${jsonWorks}.filter(work => Date.now() < work.expiresAt);
    const EVERGREEN_WORKS = ${jsonEvergreenWorks};
    const EVERGREEN_SCENES = ${jsonEvergreenScenes};
    const EVERGREEN_SCENE_MAP = new Map(EVERGREEN_SCENES.map(s => [s.id, s]));
    const WORKS_KEYS = new Set(WORKS_LIST.map(work => work.sampleKey));
    const EXTRA_EVERGREEN_WORKS = EVERGREEN_WORKS.filter(work => !WORKS_KEYS.has(work.sampleKey));
    const DISPLAY_WORKS = [...WORKS_LIST, ...EXTRA_EVERGREEN_WORKS];
    const DEFAULT_SAMPLE = WORKS_LIST[0]?.sampleKey ?? EVERGREEN_WORKS[0]?.sampleKey ?? 'starter';

    // DOM Elements
    const elFrame = document.getElementById('preview-frame');
    const elInput = document.getElementById('md-input');
    const elTemplate = document.getElementById('template-select');
    const elAspect = document.getElementById('aspect-select');
    const elLocale = document.getElementById('locale-select');
    const elSample = document.getElementById('sample-select');
    const elGutter = document.getElementById('editor-gutter');
    const elCharCount = document.getElementById('char-count');
    const elCursorPos = document.getElementById('cursor-pos-indicator');
    const elToast = document.getElementById('toast');
    const elZoomLevel = document.getElementById('pg-zoom-level');
    const elStageStatusName = document.getElementById('status-deck-name');
    const sourceToggle = document.getElementById('btn-toggle-context-drawer');
    const draftStatus = document.getElementById('draft-storage-status');
    const restoreDraftButton = document.getElementById('btn-restore-draft');
    const draftKey = 'aimake_playground_draft';
    const allowedAspects = ['16:9', '3:4', '9:16', '1:1', '4:5'];

    let currentSlideIdx = 0;
    let imageSelectionVersion = 0;
    let totalSlides = 1;
    let viewMode = 'single';
    let userZoomScale = 'auto';
    let isApplyingFromCard = false;
    let activeSampleKey = DEFAULT_SAMPLE;
    let activeEvergreenScene = EVERGREEN_SCENE_MAP.has(DEFAULT_SAMPLE) ? DEFAULT_SAMPLE : (EVERGREEN_SCENES[0]?.id || 'demo_xhs_cafe');
    let draftContext = '';
    let lastDraftText = '';
    let manuscriptLineEnding = '\\n';
    let recoveryDraft = null;
    let toastTimeout;

    function showToast(msg) {
      if (!elToast) return;
      clearTimeout(toastTimeout);
      elToast.textContent = msg;
      elToast.classList.add('show');
      toastTimeout = setTimeout(() => elToast.classList.remove('show'), 2400);
    }
    window.showToast = showToast;

    function esc(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function formatInline(str) {
      return esc(str)
        .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong style="color:var(--accent);">$1</strong>')
        .replace(/\`([^\`]+)\`/g, '<code style="font-family:var(--mono);background:rgba(127,127,127,0.16);padding:2px 8px;border-radius:5px;">$1</code>');
    }

    // The iframe covers the canvas, so paint its surround with the workspace palette.
    // The exported styles and the colors on the slides still come from the manuscript.
    function syncPreviewSurround() {
      const root = elFrame.contentDocument?.documentElement;
      const color = getComputedStyle(document.documentElement).getPropertyValue('--stage-bg');
      root?.style.setProperty('background-color', color, 'important');
    }
    elFrame.addEventListener('load', syncPreviewSurround);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncPreviewSurround);
    const appearanceSelect = document.getElementById('pg-appearance');
    appearanceSelect.value = document.documentElement.dataset.theme;
    appearanceSelect.addEventListener('change', () => {
      document.documentElement.dataset.theme = appearanceSelect.value;
      syncPreviewSurround();
      try { localStorage.setItem('aimake-playground-appearance', appearanceSelect.value); } catch (_) {}
    });

    function readDraft() {
      try {
        const stored = JSON.parse(localStorage.getItem(draftKey) || 'null');
        if (stored && typeof stored.markdown === 'string') return stored;
        const previous = localStorage.getItem('aimake_playground_md');
        if (previous && !Object.values(SAMPLES).includes(previous)) {
          return { markdown: previous, sample: 'agent', page: 0 };
        }
      } catch (_) {
        draftStatus.textContent = '草稿无法保存在此浏览器，请下载原稿';
      }
      return null;
    }

    function storeDraft(draft) {
      try {
        localStorage.setItem(draftKey, JSON.stringify(draft));
      } catch (_) {
        draftStatus.textContent = '草稿无法保存在此浏览器，请下载原稿';
      }
    }

    function withOriginalLineEndings(markdown) {
      return manuscriptLineEnding === '\\n' ? markdown : markdown.replaceAll('\\n', manuscriptLineEnding);
    }

    function rememberDraft() {
      const markdown = elInput.value;
      if (markdown === lastDraftText) return;
      lastDraftText = markdown;
      storeDraft({ markdown: withOriginalLineEndings(markdown), sample: activeSampleKey, page: currentSlideIdx, context: draftContext });
    }

    function setManuscript(markdown, sample, page) {
      imageSelectionVersion++;
      activeSampleKey = sample === 'imported' || Object.hasOwn(SAMPLES, sample) ? sample : DEFAULT_SAMPLE;
      if (EVERGREEN_SCENE_MAP.has(activeSampleKey)) {
        activeEvergreenScene = activeSampleKey;
      } else {
        const matchedSkeleton = EVERGREEN_SCENES.find(s => s.skeletonKey === activeSampleKey);
        if (matchedSkeleton) activeEvergreenScene = matchedSkeleton.id;
      }
      currentSlideIdx = Number.isInteger(page) ? Math.max(0, page) : 0;
      manuscriptLineEnding = markdown.match(/\\r\\n|\\r|\\n/)?.[0] || '\\n';
      elInput.value = markdown;
      lastDraftText = elInput.value;
      if (typeof resetSplitBanner === 'function') resetSplitBanner();
      if (!Array.from(elSample.options).some(option => option.value === activeSampleKey)) {
        const title = parseClientMarkdown(markdown).fm.title || '导入作品';
        elSample.add(new Option(title, activeSampleKey));
      }
      elSample.value = activeSampleKey;
      renderSidebarWorks();
      compileNow(true);
    }

    function offerDraft(draft) {
      recoveryDraft = draft && draft.markdown !== withOriginalLineEndings(elInput.value) ? draft : null;
      restoreDraftButton.hidden = !recoveryDraft;
    }

    restoreDraftButton.addEventListener('click', () => {
      if (!recoveryDraft) return;
      setManuscript(recoveryDraft.markdown, recoveryDraft.sample, recoveryDraft.page);
      storeDraft({ ...recoveryDraft, context: draftContext });
      offerDraft(null);
      showToast('已恢复上次草稿');
    });

    // Gutter Line Numbers
    function updateGutter() {
      if (!elGutter || !elInput) return;
      const linesCount = elInput.value.split('\\n').length;
      let html = '';
      for (let i = 1; i <= linesCount; i++) {
        html += '<div>' + i + '</div>';
      }
      elGutter.innerHTML = html;
    }

    if (elInput && elGutter) {
      elInput.addEventListener('scroll', () => {
        elGutter.scrollTop = elInput.scrollTop;
      });
      elInput.addEventListener('input', () => {
        updateGutter();
        rememberDraft();
        scheduleCompile();
      });
      elInput.addEventListener('keyup', updateCursorPos);
      elInput.addEventListener('click', updateCursorPos);
    }

    function updateCursorPos() {
      if (!elInput || !elCursorPos) return;
      const text = elInput.value.slice(0, elInput.selectionStart);
      const lines = text.split('\\n');
      const ln = lines.length;
      const col = lines[lines.length - 1].length + 1;
      elCursorPos.textContent = 'Ln ' + ln + ', Col ' + col;
    }

    // Sidebar Toggle
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const sidebarEl = document.getElementById('pg-sidebar');
    const narrowViewport = window.matchMedia('(max-width: 760px)');
    const shellBody = document.getElementById('shell-body');

    function toggleSidebar() {
      if (narrowViewport.matches) {
        sidebarEl.classList.toggle('mobile-open');
      } else {
        sidebarEl.classList.toggle('collapsed');
      }
    }

    btnToggleSidebar.addEventListener('click', toggleSidebar);
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'Backslash') {
        e.preventDefault();
        toggleSidebar();
      }
    });

    // The rail presents the same editorial samples as the public gallery, with evergreen fallback.
    const deckListEl = document.getElementById('pg-deck-list');
    const sampleEntries = [...DISPLAY_WORKS,
      { sampleKey: 'starter', title: '从空白卡片开始', meta: '瑞士网格 · 3:4' }
    ];
    sampleEntries.forEach(work => elSample.add(new Option(work.title, work.sampleKey)));

    function renderSidebarWorks() {
      const renderRow = (work) => {
        const current = work.sampleKey === activeSampleKey;
        const thumbnail = work.thumbnail
          ? '<img class="work-thumbnail" src="' + esc(work.thumbnail) + '" alt="" width="50" height="42" loading="lazy">'
          : '';
        return '<button type="button" class="plain-action sample-row' +
          '" data-sample-key="' + esc(work.sampleKey) + '" aria-current="' + current + '">' + thumbnail +
          '<span class="nav-item-main"><span class="nav-item-title">' + esc(work.title) +
          '</span><span class="nav-item-sub">' + esc(work.meta) + '</span></span></button>';
      };
      const parts = [];
      if (WORKS_LIST.length > 0) {
        parts.push(WORKS_LIST.map(renderRow).join(''));
      }
      if (EXTRA_EVERGREEN_WORKS.length > 0) {
        if (WORKS_LIST.length > 0) parts.push('<div class="nav-subhead">常青示例</div>');
        parts.push(EXTRA_EVERGREEN_WORKS.map(renderRow).join(''));
      }
      parts.push('<div class="nav-subhead">新建</div>');
      parts.push(renderRow({ sampleKey: 'starter', title: '从空白卡片开始', meta: '瑞士网格 · 3:4' }));
      deckListEl.innerHTML = parts.join('');
    }
    deckListEl.addEventListener('click', (event) => {
      const key = event.target.closest('[data-sample-key]')?.dataset.sampleKey;
      if (key) loadSampleKey(key);
    });

    const readTransfer = ${readHandoffPage.toString()};
    const writeTransfer = ${writeHandoffPage.toString()};
    const draftFileInput = document.getElementById('pg-draft-file');
    document.getElementById('btn-open-draft').addEventListener('click', () => draftFileInput.click());
    draftFileInput.addEventListener('change', async () => {
      const file = draftFileInput.files[0];
      draftFileInput.value = '';
      if (!file) return;
      if (!/\\.(?:md|markdown)$/i.test(file.name) || file.size > 8 * 1024 * 1024) {
        showToast('请选择 8 MB 以内的 Markdown 原稿');
        return;
      }
      try {
        const { markdown, index } = readTransfer(await file.text());
        if (!markdown.trim() || markdown.includes(String.fromCharCode(0))) throw new Error();
        const previousDraft = readDraft();
        setManuscript(markdown, 'imported', index);
        storeDraft({ markdown, sample: 'imported', page: currentSlideIdx, context: draftContext });
        offerDraft(previousDraft);
        sidebarEl.classList.remove('mobile-open');
        showToast('已打开原稿');
      } catch (_) {
        showToast('原稿无法读取');
      }
    });

    const stepIntake = document.getElementById('step-intake');
    const stepAuthor = document.getElementById('step-author');
    const stepStage = document.getElementById('step-stage');
    const stepDeliver = document.getElementById('step-deliver');

    function triggerStageResize() {
      requestAnimationFrame(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      });
      setTimeout(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      }, 50);
      setTimeout(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      }, 200);
    }
    window.addEventListener('resize', triggerStageResize);

    function setLoopStep(step) {
      [stepIntake, stepAuthor, stepStage, stepDeliver].forEach(el => {
        if (!el) return;
        el.classList.remove('active');
        if (el.id === 'step-' + step) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      sidebarEl.classList.remove('mobile-open');
      if (step === 'intake') {
        stepIntake && stepIntake.classList.add('active');
        if (narrowViewport.matches) sidebarEl.classList.add('mobile-open');
        else sidebarEl.classList.remove('collapsed');
      } else if (step === 'author') {
        stepAuthor && stepAuthor.classList.add('active');
        shellBody.dataset.pane = 'editor';
        triggerStageResize();
      } else if (step === 'stage') {
        stepStage && stepStage.classList.add('active');
        shellBody.dataset.pane = 'preview';
        triggerStageResize();
      } else if (step === 'deliver') {
        stepDeliver && stepDeliver.classList.add('active');
        openExportDrawer();
      }
    }

    if (stepIntake) stepIntake.addEventListener('click', () => setLoopStep('intake'));
    if (stepAuthor) stepAuthor.addEventListener('click', () => setLoopStep('author'));
    if (stepStage) stepStage.addEventListener('click', () => setLoopStep('stage'));
    if (stepDeliver) stepDeliver.addEventListener('click', () => setLoopStep('deliver'));

    // Dual-Mode Editor Tabs
    const tabSourceBtn = document.getElementById('tab-mode-source');
    const tabCardBtn = document.getElementById('tab-mode-card');
    const sourceEditorWrap = document.getElementById('source-editor-wrap');
    const cardEditorPane = document.getElementById('card-editor-pane');

    function switchEditorTab(mode) {
      if (mode === 'card') {
        tabCardBtn && tabCardBtn.classList.add('active');
        tabCardBtn && tabCardBtn.setAttribute('aria-selected', 'true');
        tabSourceBtn && tabSourceBtn.classList.remove('active');
        tabSourceBtn && tabSourceBtn.setAttribute('aria-selected', 'false');
        cardEditorPane && cardEditorPane.classList.remove('hidden');
        sourceEditorWrap && sourceEditorWrap.classList.add('hidden');
        syncCardFormFromMarkdown();
      } else {
        tabSourceBtn && tabSourceBtn.classList.add('active');
        tabSourceBtn && tabSourceBtn.setAttribute('aria-selected', 'true');
        tabCardBtn && tabCardBtn.classList.remove('active');
        tabCardBtn && tabCardBtn.setAttribute('aria-selected', 'false');
        sourceEditorWrap && sourceEditorWrap.classList.remove('hidden');
        cardEditorPane && cardEditorPane.classList.add('hidden');
        updateGutter();
      }
    }

    if (tabSourceBtn) tabSourceBtn.addEventListener('click', () => switchEditorTab('source'));
    if (tabCardBtn) tabCardBtn.addEventListener('click', () => switchEditorTab('card'));

    // Load Sample Key
    function loadSampleKey(key) {
      if (!Object.hasOwn(SAMPLES, key)) return;
      const draft = readDraft();
      if (draftContext && draft?.context === draftContext) {
        storeDraft({ ...draft, context: '' });
      }
      draftContext = '';
      setManuscript(SAMPLES[key], key, 0);
      offerDraft(draft);
      sidebarEl.classList.remove('mobile-open');
    }
    window.loadSampleKey = loadSampleKey;

    if (elSample) {
      elSample.addEventListener('change', () => {
        loadSampleKey(elSample.value);
      });
    }

    const btnResetSample = document.getElementById('btn-reset-sample');
    if (btnResetSample) {
      btnResetSample.addEventListener('click', () => {
        loadSampleKey(elSample.value || DEFAULT_SAMPLE);
        showToast('已重置当前示范原稿');
      });
    }

    function setFrontmatter(markdown, key, value) {
      const line = key + ': ' + value;
      const field = new RegExp('^' + key + ':[^\\n]*$', 'm');
      const header = markdown.match(/^---\\n([\\s\\S]*?)\\n---(?:\\n|$)/);
      if (!header) return '---\\n' + line + '\\n---\\n\\n' + markdown;
      const fields = field.test(header[1])
        ? header[1].replace(field, () => line) : header[1] + '\\n' + line;
      return '---\\n' + fields + '\\n---\\n' + markdown.slice(header[0].length);
    }`;
}

export function buildPlaygroundShellFooterScript(): string {
  return `    // Fullscreen Toggle
    function toggleFullscreen() {
      const active = document.body.classList.toggle('fullscreen-mode');
      if (active) setLoopStep('stage');
      ['btn-fullscreen','btn-dock-fullscreen'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('aria-pressed', String(active));
      });
    }
    function stageShortcut(event) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog, .side-drawer')) return;
      if (document.querySelector('dialog[open], .side-drawer.show')) return;
      if (event.key === 'Escape' && document.body.classList.contains('fullscreen-mode')) toggleFullscreen();
      else if (event.key === 'f' || event.key === 'F') toggleFullscreen();
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') goToSlide(currentSlideIdx - 1);
      else if (event.key === 'ArrowRight' || event.key === 'PageDown') goToSlide(currentSlideIdx + 1);
      else return;
      event.preventDefault();
    }
    function attachInlineCanvasEdit() {
      const fDoc = elFrame.contentDocument;
      if (!fDoc || fDoc.body.dataset.inlineEditBound) return;
      fDoc.body.dataset.inlineEditBound = '1';
      fDoc.addEventListener('dblclick', (ev) => {
        const target = ev.target.closest?.('.slide-title, .slide-subtitle');
        if (!target) return;
        const slideEl = target.closest('.aimake-slide');
        const sIdx = Number(slideEl?.dataset.slideIdx);
        if (!Number.isInteger(sIdx)) return;
        currentSlideIdx = sIdx;
        const field = target.classList.contains('slide-title') ? 'title' : 'subtitle';
        const before = target.textContent || '';
        target.contentEditable = 'true';
        target.style.outline = '2px solid #215eab';
        target.style.outlineOffset = '6px';
        target.style.borderRadius = '6px';
        target.focus();
        const commit = () => {
          target.contentEditable = 'false';
          target.style.outline = '';
          target.style.outlineOffset = '';
          const next = (target.textContent || '').replace(/[\\r\\n]+/g, ' ').trim();
          if (next && next !== before.trim()) {
            const manuscript = elInput.value;
            const slide = parseClientMarkdown(manuscript).slides[sIdx];
            if (slide) {
              const edits = patchCardField(slide, field, next);
              if (edits.length) {
                applySlideEdits(manuscript, slide, edits);
                compileNow();
                showToast('已更新画布文字');
              }
            }
          }
        };
        const onKey = (ke) => {
          if (ke.key === 'Enter' && !ke.shiftKey) {
            ke.preventDefault();
            target.blur();
          } else if (ke.key === 'Escape') {
            target.textContent = before;
            target.blur();
          }
        };
        target.addEventListener('keydown', onKey);
        target.addEventListener('blur', () => {
          target.removeEventListener('keydown', onKey);
          commit();
        }, { once: true });
      });
    }
    document.addEventListener('keydown', stageShortcut);
    elFrame.addEventListener('load', () => {
      elFrame.contentDocument?.addEventListener('keydown', stageShortcut);
      attachInlineCanvasEdit();
    });
    const btnFullscreen = document.getElementById('btn-fullscreen');
    if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);
    const btnDockFullscreen = document.getElementById('btn-dock-fullscreen');
    if (btnDockFullscreen) btnDockFullscreen.addEventListener('click', toggleFullscreen);

    // Zoom Actions
    const btnZoomOut = document.getElementById('pg-zoom-out');
    const btnZoomIn = document.getElementById('pg-zoom-in');
    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => {
        userZoomScale = typeof userZoomScale === 'number' ? Math.max(0.2, userZoomScale - 0.1) : 0.6;
        elZoomLevel.textContent = Math.round(userZoomScale * 100) + '%';
        applyZoom();
      });
    }
    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => {
        userZoomScale = typeof userZoomScale === 'number' ? Math.min(1.8, userZoomScale + 0.1) : 0.9;
        elZoomLevel.textContent = Math.round(userZoomScale * 100) + '%';
        applyZoom();
      });
    }
    if (elZoomLevel) {
      elZoomLevel.addEventListener('click', () => {
        userZoomScale = 'auto';
        elZoomLevel.textContent = '自适应';
        applyZoom();
        showToast('已重置为自适应大小');
      });
    }
    function applyZoom() {
      try {
        if (elFrame.contentWindow) {
          elFrame.contentWindow.postMessage({ type: 'aimake:pg-zoom', zoom: userZoomScale }, '*');
        }
      } catch (_) {}
    }

    // View Mode Toggle (Single vs Grid)
    const btnViewMode = document.getElementById('pg-view-mode');
    if (btnViewMode) {
      btnViewMode.addEventListener('click', () => {
        viewMode = viewMode === 'single' ? 'grid' : 'single';
        btnViewMode.setAttribute('aria-pressed', String(viewMode !== 'single'));
        const label = btnViewMode.querySelector('.pg-dock-label');
        if (label) label.textContent = viewMode === 'single' ? '单页视图' : '全部平铺';
        compileNow();
      });
    }

    // Drawer Management
    const backdrop = document.getElementById('drawer-backdrop');
    const templateDrawer = document.getElementById('template-drawer');
    const exportDrawer = document.getElementById('export-drawer');
    const contextDrawer = document.getElementById('context-drawer');

    const drawerBackground = [document.querySelector('.pg-topbar'), shellBody, document.querySelector('.pg-workbar')];
    let activeDrawer;
    let drawerTrigger;

    function closeAllDrawers() {
      if (!activeDrawer) return;
      activeDrawer.classList.remove('show');
      activeDrawer.inert = true;
      activeDrawer = null;
      backdrop.classList.remove('show');
      drawerBackground.forEach(el => { el.inert = false; });
      sourceToggle.setAttribute('aria-expanded', 'false');
      drawerTrigger?.focus({ preventScroll: true });
      drawerTrigger = null;
    }

    function openDrawer(drawer) {
      closeAllDrawers();
      drawerTrigger = document.activeElement;
      activeDrawer = drawer;
      drawer.inert = false;
      drawer.classList.add('show');
      backdrop.classList.add('show');
      drawerBackground.forEach(el => { el.inert = true; });
      drawer.querySelector('button').focus({ preventScroll: true });
    }

    backdrop.addEventListener('click', closeAllDrawers);
    function openTemplateDrawer() {
      renderTemplateDrawer();
      openDrawer(templateDrawer);
    }
    function openExportDrawer() { openDrawer(exportDrawer); }
    function createSourceLink(citation, label) {
      if (SAMPLE_NOTES.has(citation.split('#')[0])) {
        const url = new URL(citation, location.href);
        const range = url.hash.slice(1).replace('-L', '–');
        return readerCitationElement({ href: url.href, text: label || '编辑核验稿' + (range ? ' · ' + range : '') });
      }
      return readerCitationElement(readerCitation(citation, label));
    }

    function openSourcesDrawer() {
      const items = parseClientMarkdown(elInput.value).slides.flatMap((slide, index) => {
        if (!slide.cite) return [];
        const item = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = '第 ' + (index + 1) + ' 页 · ' + slide.title;
        item.append(title, createSourceLink(slide.cite, slide.citeLabel));
        return [item];
      });
      if (!items.length) return;
      document.getElementById('source-list').replaceChildren(...items);
      openDrawer(contextDrawer);
      sourceToggle.setAttribute('aria-expanded', 'true');
    }

    const btnOpenTemplates = document.getElementById('btn-open-templates');
    if (btnOpenTemplates) btnOpenTemplates.addEventListener('click', openTemplateDrawer);
    const btnCloseTemplate = document.getElementById('btn-close-template-drawer');
    if (btnCloseTemplate) btnCloseTemplate.addEventListener('click', closeAllDrawers);

    const btnOpenExport = document.getElementById('btn-open-export');
    if (btnOpenExport) btnOpenExport.addEventListener('click', openExportDrawer);
    const btnCloseExport = document.getElementById('btn-close-export');
    if (btnCloseExport) btnCloseExport.addEventListener('click', closeAllDrawers);

    sourceToggle.addEventListener('click', openSourcesDrawer);
    document.getElementById('btn-close-context-drawer').addEventListener('click', closeAllDrawers);
    document.addEventListener('keydown', event => {
      if (!activeDrawer) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAllDrawers();
      } else if (event.key === 'Tab') {
        const targets = Array.from(activeDrawer.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled)'))
          .filter(el => el.getClientRects().length);
        const edge = event.shiftKey ? targets[0] : targets.at(-1);
        if (document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? targets.at(-1) : targets[0]).focus();
        }
      }
    });

    // Render Template Drawer
    let drawerCategory = 'all';
    function renderTemplateDrawer() {
      const grid = document.getElementById('drawer-grid');
      if (!grid) return;
      const searchInput = document.getElementById('drawer-search');
      const searchVal = (searchInput?.value || '').toLowerCase().trim();

      const filtered = TEMPLATES_DATA.filter(t => {
        if (drawerCategory !== 'all' && t.aspect !== drawerCategory) return false;
        if (!searchVal) return true;
        return ((t.name.zh || '') + ' ' + (t.name.en || '') + ' ' + t.id).toLowerCase().includes(searchVal);
      });

      grid.innerHTML = filtered.map(t => {
        const isCur = t.id === elTemplate.value;
        const zh = t.name.zh || t.id;
        const pal = t.palette || { bg: '#17171c', surface: '#22222a', ink: '#fff', accent: '#18181b' };
        return '<button type="button" class="drawer-card' + (isCur ? ' active' : '') + '" data-drawer-apply="' + esc(t.id) + '">' +
          '<div class="drawer-thumb-box" style="background:' + esc(pal.bg) + ';">' +
            '<img class="drawer-thumb-img" src="../templates/' + esc(t.id) + '/preview.png" loading="lazy" alt="" />' +
          '</div>' +
          '<div class="drawer-card-top">' +
            '<span class="drawer-card-title">' + esc(zh) + '</span>' +
            '<span class="drawer-card-aspect">' + esc(t.aspect) + '</span>' +
          '</div>' +
        '</button>';
      }).join('');
    }

    document.getElementById('drawer-grid').addEventListener('click', event => {
      const option = event.target.closest('[data-drawer-apply]');
      if (option) applyTemplateFromDrawer(option.dataset.drawerApply);
    });
    const drawerSearch = document.getElementById('drawer-search');
    let drawerSearchTimer = 0;
    if (drawerSearch) drawerSearch.addEventListener('input', () => {
      clearTimeout(drawerSearchTimer);
      drawerSearchTimer = setTimeout(renderTemplateDrawer, 80);
    });

    const drawerCatPills = document.querySelectorAll('#drawer-cat-pills .cat-pill');
    drawerCatPills.forEach(pill => {
      pill.addEventListener('click', () => {
        drawerCatPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        drawerCategory = pill.getAttribute('data-drawer-cat') || 'all';
        renderTemplateDrawer();
      });
    });

    function applyTemplateFromDrawer(tplId) {
      if (!TEMPLATE_MAP.has(tplId)) return;
      elInput.value = setFrontmatter(elInput.value, 'template', tplId);
      closeAllDrawers();
      compileNow();
      showToast('已切换设计模板: ' + tplId);
    }
    window.applyTemplateFromDrawer = applyTemplateFromDrawer;

    // Live Demo Strip (4 Evergreen Scenes + Skeleton + Quick Style/Aspect + BYOA)
    const liveDemoBar = document.getElementById('pg-live-demo-bar');
    const demoSceneBtns = Array.from(document.querySelectorAll('[data-demo-scene]'));
    const demoStyleBtns = Array.from(document.querySelectorAll('[data-demo-style]'));
    const demoAspectBtns = Array.from(document.querySelectorAll('[data-demo-aspect]'));
    const btnDemoSkeleton = document.getElementById('btn-demo-skeleton');
    const btnDemoByoa = document.getElementById('btn-demo-byoa');
    const btnToggleDemoBar = document.getElementById('btn-toggle-demo-bar');

    function syncDemoBarState(tplId, aspect) {
      demoSceneBtns.forEach(btn => {
        const sceneId = btn.getAttribute('data-demo-scene');
        const sceneMeta = EVERGREEN_SCENE_MAP.get(sceneId);
        const isActive = activeSampleKey === sceneId || (sceneMeta && activeSampleKey === sceneMeta.skeletonKey);
        btn.classList.toggle('active', Boolean(isActive));
        btn.setAttribute('aria-pressed', String(Boolean(isActive)));
      });
      demoStyleBtns.forEach(btn => {
        const isActive = btn.getAttribute('data-demo-style') === tplId;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
      demoAspectBtns.forEach(btn => {
        const isActive = btn.getAttribute('data-demo-aspect') === aspect;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
    }

    demoSceneBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const sceneId = btn.getAttribute('data-demo-scene');
        if (!sceneId || !Object.hasOwn(SAMPLES, sceneId)) return;
        activeEvergreenScene = sceneId;
        loadSampleKey(sceneId);
        showToast('已切换活演示场景: ' + (btn.textContent || sceneId));
      });
    });

    demoStyleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tplId = btn.getAttribute('data-demo-style');
        if (!tplId || !TEMPLATE_MAP.has(tplId)) return;
        elInput.value = setFrontmatter(elInput.value, 'template', tplId);
        compileNow();
        showToast('已切换风格模板: ' + (btn.textContent || tplId));
      });
    });

    demoAspectBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const nextAspect = btn.getAttribute('data-demo-aspect');
        if (!nextAspect || !allowedAspects.includes(nextAspect)) return;
        elInput.value = setFrontmatter(elInput.value, 'aspect', nextAspect);
        compileNow();
        showToast('已切换画幅比例: ' + nextAspect);
      });
    });

    if (btnDemoSkeleton) {
      btnDemoSkeleton.addEventListener('click', () => {
        const sceneMeta = EVERGREEN_SCENE_MAP.get(activeEvergreenScene) || EVERGREEN_SCENES[0];
        const skeletonKey = sceneMeta?.skeletonKey || 'skeleton_xhs_cafe';
        if (Object.hasOwn(SAMPLES, skeletonKey)) {
          loadSampleKey(skeletonKey);
        }
        setLoopStep('author');
        switchEditorTab('card');
        showToast('已载入填空骨架，可直接逐页修改卡片文字');
      });
    }

    if (btnDemoByoa) {
      btnDemoByoa.addEventListener('click', () => {
        if (typeof openByoaDialog === 'function') {
          openByoaDialog(activeEvergreenScene);
        } else {
          document.getElementById('local-ai-dialog')?.showModal();
        }
      });
    }

    if (btnToggleDemoBar && liveDemoBar) {
      btnToggleDemoBar.addEventListener('click', () => {
        const collapsed = liveDemoBar.classList.toggle('collapsed');
        const expanded = !collapsed;
        btnToggleDemoBar.setAttribute('aria-expanded', String(expanded));
        const nextLabel = expanded
          ? (btnToggleDemoBar.dataset.labelCollapse || '收起活演示条')
          : (btnToggleDemoBar.dataset.labelExpand || '展开活演示条');
        btnToggleDemoBar.setAttribute('aria-label', nextLabel);
        btnToggleDemoBar.title = nextLabel;
        triggerStageResize();
      });
    }

    // Plain-Text Split Light Banner (Non-Intrusive, Local Deterministic Rules + Undo)
    const splitBanner = document.getElementById('pg-split-banner');
    const splitBannerText = document.getElementById('pg-split-banner-text');
    const btnApplySplit = document.getElementById('btn-apply-split');
    const btnUndoSplit = document.getElementById('btn-undo-split');
    const btnDismissSplit = document.getElementById('btn-dismiss-split');
    const defaultSplitPromptText = splitBannerText?.textContent || '检测到长文本，要按段落一键拆成多页卡片吗？';

    let splitUndoMarkdown = null;
    let splitUndoSlideIdx = 0;
    let splitPendingText = null;
    let splitDismissedSignature = '';

    function splitSignature(text) {
      const str = String(text || '').trim();
      return str.slice(0, 120) + ':' + str.length;
    }

    function resetSplitBanner() {
      splitUndoMarkdown = null;
      splitUndoSlideIdx = 0;
      splitPendingText = null;
      splitDismissedSignature = '';
      if (splitBanner) splitBanner.hidden = true;
      if (btnApplySplit) btnApplySplit.hidden = false;
      if (btnUndoSplit) btnUndoSplit.hidden = true;
      if (splitBannerText) splitBannerText.textContent = defaultSplitPromptText;
    }

    function evaluateSplitSuggestion(rawText, fromCardPaste) {
      if (!splitBanner) return;
      const text = String(rawText || '');
      if (shouldSuggestPlainTextSplit(text)) {
        const sig = splitSignature(text);
        if (sig === splitDismissedSignature) return;
        splitPendingText = fromCardPaste ? text : null;
        splitUndoMarkdown = null;
        if (splitBannerText) splitBannerText.textContent = defaultSplitPromptText;
        if (btnApplySplit) btnApplySplit.hidden = false;
        if (btnUndoSplit) btnUndoSplit.hidden = true;
        splitBanner.hidden = false;
      } else if (!fromCardPaste && splitUndoMarkdown === null) {
        splitPendingText = null;
        splitBanner.hidden = true;
      }
    }

    if (elInput) {
      elInput.addEventListener('input', () => {
        if (splitUndoMarkdown !== null) {
          splitUndoMarkdown = null;
          if (btnUndoSplit) btnUndoSplit.hidden = true;
        }
        evaluateSplitSuggestion(elInput.value, false);
      });
      elInput.addEventListener('paste', () => {
        setTimeout(() => evaluateSplitSuggestion(elInput.value, false), 0);
      });
    }

    [document.getElementById('card-bullets'), document.getElementById('card-extra')].forEach(fieldEl => {
      if (!fieldEl) return;
      fieldEl.addEventListener('paste', (event) => {
        const pasted = event.clipboardData?.getData('text/plain') || '';
        if (shouldSuggestPlainTextSplit(pasted)) {
          splitDismissedSignature = '';
          evaluateSplitSuggestion(pasted, true);
        }
      });
    });

    if (btnApplySplit) {
      btnApplySplit.addEventListener('click', () => {
        const rawSource = splitPendingText !== null ? splitPendingText : elInput.value;
        if (!String(rawSource || '').trim()) return;
        splitUndoMarkdown = elInput.value;
        splitUndoSlideIdx = currentSlideIdx;
        const tplId = elTemplate?.value || 'xhs-swiss-grid';
        const tplMeta = TEMPLATE_MAP.get(tplId);
        const curAspect = elAspect?.value === 'auto' ? (tplMeta?.aspect || '3:4') : (elAspect?.value || '3:4');
        const curLocale = elLocale?.value || 'zh-CN';
        const result = splitPlainTextToDeck(rawSource, {
          template: tplId,
          aspect: curAspect,
          locale: curLocale,
        });
        splitPendingText = null;
        elInput.value = result.markdown;
        currentSlideIdx = 0;
        compileNow(true);
        if (splitBannerText) {
          splitBannerText.textContent = '已按段落拆成 ' + result.slideCount + ' 页卡片';
        }
        if (btnApplySplit) btnApplySplit.hidden = true;
        if (btnUndoSplit) btnUndoSplit.hidden = false;
        if (splitBanner) splitBanner.hidden = false;
        showToast('已一键拆成 ' + result.slideCount + ' 页卡片');
      });
    }

    if (btnUndoSplit) {
      btnUndoSplit.addEventListener('click', () => {
        if (splitUndoMarkdown === null) return;
        const previous = splitUndoMarkdown;
        const previousIdx = splitUndoSlideIdx;
        splitUndoMarkdown = null;
        splitPendingText = null;
        elInput.value = previous;
        currentSlideIdx = previousIdx;
        compileNow();
        if (btnUndoSplit) btnUndoSplit.hidden = true;
        if (btnApplySplit) btnApplySplit.hidden = false;
        if (splitBannerText) splitBannerText.textContent = defaultSplitPromptText;
        if (splitBanner) splitBanner.hidden = !shouldSuggestPlainTextSplit(previous);
        showToast('已撤回拆分，恢复原文本');
      });
    }

    if (btnDismissSplit) {
      btnDismissSplit.addEventListener('click', () => {
        splitDismissedSignature = splitSignature(splitPendingText !== null ? splitPendingText : elInput.value);
        splitUndoMarkdown = null;
        splitPendingText = null;
        if (splitBanner) splitBanner.hidden = true;
      });
    }

    const params = new URLSearchParams(window.location.search);
    const sample = params.get('sample');
    const template = params.get('template');
    const linkedAspect = params.get('aspect');
    const linkedTitle = (params.get('title') || '').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 180);
    const linkedPreview = params.get('mode') === 'play';
    const savedDraft = readDraft();

    if (sample || template || linkedAspect || linkedTitle || linkedPreview) {
      const key = Object.hasOwn(SAMPLES, sample) ? sample : DEFAULT_SAMPLE;
      draftContext = JSON.stringify([key, template, linkedAspect, linkedTitle]);
      const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
      if (isReload && savedDraft?.context === draftContext) {
        setManuscript(savedDraft.markdown, savedDraft.sample, savedDraft.page);
        showToast('已恢复此链接的草稿');
      } else {
        let markdown = SAMPLES[key];
        if (TEMPLATE_MAP.has(template)) {
          markdown = setFrontmatter(markdown, 'template', template);
          const templateAspect = TEMPLATE_MAP.get(template).aspect;
          if (allowedAspects.includes(templateAspect)) {
            markdown = setFrontmatter(markdown, 'aspect', templateAspect);
          }
        }
        if (allowedAspects.includes(linkedAspect)) {
          markdown = setFrontmatter(markdown, 'aspect', linkedAspect);
        }
        if (linkedTitle && (!sample || sample === key)) {
          markdown = setFrontmatter(markdown, 'title', JSON.stringify(linkedTitle));
        }
        setManuscript(markdown, key, 0);
        offerDraft(savedDraft);
        if (sample && sample !== key) showToast('找不到链接中的样稿，已打开入门样稿');
      }
    } else if (savedDraft) {
      setManuscript(savedDraft.markdown, savedDraft.sample, savedDraft.page);
      showToast('已恢复此浏览器中的草稿');
    } else {
      setManuscript(SAMPLES[DEFAULT_SAMPLE], DEFAULT_SAMPLE, 0);
    }
    setLoopStep('stage');`;
}
