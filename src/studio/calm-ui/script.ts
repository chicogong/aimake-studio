import { INTAKE_DRAFT_SCRIPT } from './intake-draft.js';
import { VIDEO_JOBS_SCRIPT } from './video-jobs.js';
import { EXPORT_SOURCE_SCRIPT } from './export-source.js';
import { VIDEO_CAPTION_CONTROL, VIDEO_CAPTIONS_SCRIPT } from './video-captions.js';
import { VIDEO_EDITOR_SCRIPT } from './video-editor.js';
import { VIDEO_INTAKE_SCRIPT } from './video-intake.js';
import { MARKET_RESOURCES_SCRIPT } from './market-resources.js';
import { WORKSPACE_IMAGES_SCRIPT } from './workspace-images.js';
import { KNOWLEDGE_READER_SCRIPT } from './knowledge.js';
import { lucideIcon } from './icons.js';

export const CALM_STUDIO_SCRIPT = `
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (str) =>
    String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const locText = (val, preferred) => {
    if (typeof val === 'string') return val;
    if (!val || typeof val !== 'object') return '';
    return val[preferred || 'zh'] || val.zh || val['zh-CN'] || val.en || Object.values(val)[0] || '';
  };
  const markdownEditor = $('markdown-editor');
  let devServerInstance;
  const defaultChatMessages = $('chat-messages-list').innerHTML;
  const chatBackendSelections = new Map();
  const chatSessions = new Map();
  let activeChatSession;
  let creativeChat = false;
  const tabs = new Map();
  const markdownDrafts = new Map();
  const markdownDraftStatus = $('markdown-draft-status');
  let workspaceEpoch = 0;
  let workspaceTransition = null;
  let pendingWrites = 0;
  let settingsTab = 'general';
  let settingsReturnFocus;
  let modelFormDirty = false;
  let preferencesChanged = false;
  let studioPreferences = {};
  try {
    studioPreferences = JSON.parse(localStorage.getItem('aimake-preferences') || '{}') || {};
  } catch (_) {}
  const emptyExportPreview = $('export-preview-stage').innerHTML;
  const LOCALE_LABELS = { 'zh-CN': '中文', en: 'EN', ja: '日本語', ko: '한국어' };

  const state = {
    deck: null,
    rawMarkdown: '',
    templates: [],
    activeManifest: null,
    workspaceDir: '',
    activeDeckRel: '',
    workspace: null,
    recentWorkspaces: [],
    skills: null,
    agents: [],
    terminals: [],
    recipes: [],
    samples: [],
    radar: [],
    radarCategory: 'all',
    market: { templates: [], packs: [], installedIds: [] },
    media: [],
    previewSourceRel: '',
    galleryTab: 'templates',
    galleryCategory: '',
    galleryQuery: '',
    selectedScenario: 'creator-growth',
    selectedNewDeckTpl: 'xhs-bold-headline',
    selectedRecipeId: '',
    selectedHost: studioPreferences.aiHost || '',
    mcpServer: null,
    aiTaskScope: undefined,
    creativeDraft: null,
    intakeDraft: null,
    selectedTerminal: studioPreferences.terminal || localStorage.getItem('aimake-terminal') || '',
    appearance: localStorage.getItem('aimake-theme') || window.__AIMAKE_DESKTOP__?.appearance || 'light',
    activeSlideIndex: 0,
    zoomMode: 'fit',
    chatConfig: null,
    sse: null,
    pickFolderTarget: 'new-ws-dir',
  };

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
  }

  let syncBannerTimer = null;
  function showLiveSyncBanner(msg) {
    const banner = $('live-sync-banner');
    const text = $('live-sync-text');
    if (text) text.textContent = msg || '作品已同步';
    if (banner) banner.classList.add('show');
    clearTimeout(syncBannerTimer);
    syncBannerTimer = setTimeout(() => {
      if (text) text.textContent = '';
      if (banner) banner.classList.remove('show');
    }, 3400);
  }

  async function apiJson(url, opts) {
    const writesWorkspace = Boolean(opts?.method && opts.method !== 'GET');
    if (writesWorkspace) {
      if (workspaceTransition && url !== '/api/workspace/switch' && url !== '/api/workspace/create') {
        throw new Error('正在切换工作区，请稍后重试');
      }
      pendingWrites++;
    }
    try {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...opts,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const error = new Error(data.error || data.message || '请求失败 (' + res.status + ')');
        error.currentHash = data.currentHash;
        throw error;
      }
      return data;
    } finally {
      if (writesWorkspace) pendingWrites--;
    }
  }

  function draftStorageKey(workspace, deck) {
    return 'aimake-markdown-draft:' + JSON.stringify([workspace, deck]);
  }

  function mirrorMarkdownDraft(record) {
    try {
      const mirrored = record.scope === 'intake' ? record.value !== record.diskValue : record.value !== null;
      if (!mirrored) sessionStorage.removeItem(record.key);
      else sessionStorage.setItem(record.key, JSON.stringify({
        value: record.value,
        version: record.version,
        baseHash: record.baseHash,
      }));
    } catch (_) {}
  }

  function restoreLocalDraft(saved, deckRel, baseHash, scope, project) {
    const key = scope === 'video' ? 'aimake-video-draft:' + JSON.stringify([state.workspaceDir, project, baseHash])
      : scope === 'intake' ? 'aimake-intake-draft:' + state.workspaceDir
      : scope === 'creative' ? 'aimake-creative-draft:' + state.workspaceDir : draftStorageKey(state.workspaceDir, deckRel);
    const stored = markdownDrafts.get(key);
    if (stored) {
      if ((scope === 'video' || scope === 'intake') && !stored.pending && stored.value === stored.diskValue && (saved?.version ?? null) !== stored.version) {
        stored.version = saved?.version ?? null;
        stored.value = stored.diskValue = saved?.value ?? null;
        stored.baseHash = saved?.baseHash || baseHash;
        mirrorMarkdownDraft(stored);
      }
      return stored;
    }

    let sessionDraft;
    try { sessionDraft = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (_) {}
    const candidate = sessionDraft || saved;
    const record = {
      key,
      workspaceDir: state.workspaceDir,
      deckRel, scope, project,
      version: saved?.value === candidate?.value ? saved?.version ?? null : candidate?.version ?? null,
      value: candidate?.value ?? null,
      baseHash: candidate?.baseHash || baseHash,
      diskValue: saved?.value ?? null,
    };
    markdownDrafts.set(key, record);
    return record;
  }

  function flushMarkdownDraft(record, keepalive = false) {
    clearTimeout(record.timer);
    if (record.pending) return record.pending.then(() => flushMarkdownDraft(record, keepalive));
    if (record.value === record.diskValue) return Promise.resolve();
    const value = record.value;
    const body = JSON.stringify({
      workspaceDir: record.workspaceDir,
      deckRel: record.deckRel, scope: record.scope, project: record.project,
      version: record.version,
      baseHash: record.baseHash,
      value,
    });

    record.pending = fetch('/api/markdown/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: keepalive && new Blob([body]).size < 60_000,
    }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) {
        if (state.intakeDraft === record) $('intake-draft-status').textContent = result.error || '素材草稿保留在当前窗口';
        if (record.scope === 'video') notifyVideoDraft(record, result.message || result.error || '草稿保留在此窗口');
        if (state.editorDraft === record) markdownDraftStatus.textContent = result.message || result.error || '草稿保留在此浏览会话';
        if (state.creativeDraft === record && state.aiTaskScope === 'creative') $('ai-handoff-status').textContent = result.message || result.error || '创作想法保留在此窗口';
        return;
      }
      record.version = result.version;
      record.diskValue = value;
      if (state.intakeDraft === record && value === record.value) $('intake-draft-status').textContent = value === null ? '' : '素材草稿已保存在此工作区';
      if (record.scope === 'video' && value === record.value) notifyVideoDraft(record, value === null ? '' : '草稿已保存在工作区。预览显示已保存的版本。');
      mirrorMarkdownDraft(record);
      if (state.editorDraft === record && value === record.value) {
        markdownDraftStatus.textContent = value === null ? '' : '草稿已保存在此工作区';
      }
    }).catch(() => {
      if (state.intakeDraft === record) $('intake-draft-status').textContent = '素材草稿暂存于当前窗口';
      if (record.scope === 'video') notifyVideoDraft(record, '草稿暂存于此窗口。');
      if (state.editorDraft === record) markdownDraftStatus.textContent = '草稿保留在此浏览会话';
      if (state.creativeDraft === record && state.aiTaskScope === 'creative') $('ai-handoff-status').textContent = '创作想法保留在此窗口';
    }).finally(() => { record.pending = null; });
    return record.pending;
  }

  function rememberMarkdownEdit() {
    const record = state.editorDraft;
    if (!record) return;
    record.value = markdownEditor.value === state.editorInitialContent ? null : markdownEditor.value;
    record.baseHash = state.editorBaseHash;
    mirrorMarkdownDraft(record);
    markdownDraftStatus.textContent = record.value === null ? '' : '正在保存草稿…';
    clearTimeout(record.timer);
    record.timer = setTimeout(() => flushMarkdownDraft(record), 200);
  }

  // AppKit waits for persisted drafts before replying to a quit or Sparkle restart request.
  window.__aimakePrepareToQuit = async () => {
    const records = Array.from(markdownDrafts.values());
    await Promise.all(records.map(record => flushMarkdownDraft(record)));
    if (workspaceTransition || pendingWrites) return { reason: '工作区仍在写入，请稍后重试。' };
    if (modelFormDirty) return { reason: '请先保存正在编辑的模型设置。' };
    if ([...markdownDrafts.values()].some(record => record.value !== record.diskValue)) {
      return { reason: '草稿尚未写入本地工作区。' };
    }
    return { ready: true, workspace: state.workspaceDir, deck: state.activeDeckRel };
  };

  markdownEditor.addEventListener('input', rememberMarkdownEdit);
  window.addEventListener('pagehide', () => {
    for (const record of markdownDrafts.values()) flushMarkdownDraft(record, true);
  });

  function workspacePathParts(dir) {
    return dir.split(/[\\\\/]+/);
  }

  function workspaceTabLabel(tab) {
    const peers = [...tabs.values()].filter((other) => other !== tab && other.name === tab.name);
    if (!peers.length) return tab.name;
    const parts = workspacePathParts(tab.dir);
    let depth = 1;
    while (depth < parts.length && peers.some((other) =>
      workspacePathParts(other.dir).slice(-depth).join('/') === parts.slice(-depth).join('/')
    )) depth++;
    const suffix = parts.slice(-depth);
    if (suffix.length > 1 && suffix.at(-1) === tab.name) suffix.pop();
    return tab.name + ' · ' + suffix.join('/');
  }

  function workspaceCloseButton(tab) {
    return '<button class="workspace-tab-close" aria-label="关闭 ' + esc(workspaceTabLabel(tab)) +
      '" data-close-workspace-tab="' + esc(tab.dir) + '">×</button>';
  }

  function renderWorkspaceMenu() {
    const query = $('workspace-filter').value.trim().toLocaleLowerCase();
    const focused = document.activeElement?.dataset.switchWorkspace;
    const groups = {
      opened: [...tabs.values()],
      recent: state.recentWorkspaces.filter((item) => !tabs.has(item.dir)),
    };
    let matches = 0;
    for (const [group, entries] of Object.entries(groups)) {
      const results = entries.filter((item) => (item.name + ' ' + item.dir).toLocaleLowerCase().includes(query));
      matches += results.length;
      $(group + '-workspace-group').hidden = !results.length;
      const list = $(group + '-workspace-list');
      list.innerHTML = results.map((item) => {
        const active = item.dir === state.workspaceDir;
        const path = esc(item.dir);
        const close = group === 'opened' && tabs.size > 1 ? workspaceCloseButton(item) : '';
        return '<div class="workspace-menu-row"><button class="nav-item" data-switch-workspace="' + path + '" title="' + path + '"' +
          (active ? ' aria-current="true"' : '') + '><span class="nav-item-main">' +
          '<span class="nav-item-title">' + esc(item.name) + '</span><span class="nav-item-sub">' +
          '<bdi dir="ltr">' + path + '</bdi></span></span>' + (active ? '<span class="workspace-current">当前</span>' : '') + '</button>' + close + '</div>';
      }).join('');
    }
    $('workspace-no-match').hidden = matches > 0;
    if (focused) [...$('popover-workspace').querySelectorAll('[data-switch-workspace]')].find((item) =>
      item.dataset.switchWorkspace === focused)?.focus({ preventScroll: true });
  }

  function renderWorkspaceTabs() {
    const list = $('workspace-tabs-list');
    const focused = document.activeElement?.getAttribute('data-workspace-tab') || '';
    list.innerHTML = [...tabs.values()].map((tab) => {
      const active = tab.dir === state.workspaceDir;
      const label = esc(workspaceTabLabel(tab));
      const path = esc(tab.dir);
      return '<div class="workspace-tab-item' + (active ? ' active' : '') + '" role="presentation">' +
        '<button class="workspace-tab-button" role="tab" aria-selected="' + active + '" tabindex="' + (active ? 0 : -1) +
        '" data-workspace-tab="' + path + '" title="' + path + '">' +
          (active ? '<span id="workspace-name-label">' + label + '</span>' : label) + '</button>' +
        (tabs.size > 1 ? workspaceCloseButton(tab) : '') +
        '</div>';
    }).join('');
    const current = list.querySelector('.workspace-tab-item.active');
    if (current) {
      const itemRect = current.getBoundingClientRect();
      const listRect = list.getBoundingClientRect();
      if (itemRect.right > listRect.right) list.scrollLeft += itemRect.right - listRect.right;
      if (itemRect.left < listRect.left) list.scrollLeft -= listRect.left - itemRect.left;
    }
    if ($('popover-workspace').classList.contains('open')) renderWorkspaceMenu();
    if (focused) [...list.querySelectorAll('[role="tab"]')].find((tab) => tab.dataset.workspaceTab === focused)?.focus();
  }

  function registerWorkspaceTab() {
    if (!state.workspaceDir) return;
    const name = state.workspace?.config?.name || workspacePathParts(state.workspaceDir).at(-1);
    const tab = tabs.get(state.workspaceDir) || { dir: state.workspaceDir, slide: 0 };
    tab.name = name;
    tabs.set(tab.dir, tab);
    renderWorkspaceTabs();
    $('settings-workspace-name').textContent = name;
    $('settings-workspace-path').textContent = state.workspaceDir;
    $('settings-export-path').textContent = state.exportBaseDir || '正在读取输出目录…';
  }

  function rememberWorkspaceTab() {
    const tab = tabs.get(state.workspaceDir);
    if (!tab) return;
    tab.deck = state.activeDeckRel;
    tab.slide = state.activeSlideIndex;
    tab.zoom = state.zoomMode;
    tab.source = state.previewSourceRel;
    tab.step = document.querySelector('.loop-step.active')?.dataset.loopStep || 'stage';
    tab.view = document.querySelector('.stage-wrap > .workspace-view.open')?.id;
    tab.videoProject = tab.view === 'drawer-video-editor' ? videoEditor?.project : undefined;
    tab.polish = document.querySelector('[data-polish-tab].active')?.dataset.polishTab;
    tab.chat = !$('chat-panel').classList.contains('collapsed');
    tab.creativeChat = creativeChat;
    tab.draft = markdownEditor.value !== state.editorInitialContent ?
      { value: markdownEditor.value, baseline: state.editorInitialContent, hash: state.editorBaseHash } : null;
  }

  async function changeWorkspace(endpoint, payload, resume, closingDir) {
    if (workspaceTransition || pendingWrites || state.isSendingChat || $('btn-save-source').disabled || $('btn-submit-intake').disabled) {
      showToast('操作仍在进行，完成后再切换工作区');
      return false;
    }
    if (endpoint === '/api/workspace/switch' && payload.workspaceDir === state.workspaceDir) {
      closeAllPopovers();
      closeAllModals();
      return true;
    }
    if (modelFormDirty && !confirm('模型设置尚未保存。继续切换并放弃这次修改？')) return false;
    rememberWorkspaceTab();
    const previousDir = state.workspaceDir;
    let finishTransition;
    workspaceTransition = new Promise((resolve) => { finishTransition = resolve; });
    workspaceEpoch++;
    try {
      if (state.editorDraft) await flushMarkdownDraft(state.editorDraft);
      if (state.creativeDraft) await flushMarkdownDraft(state.creativeDraft);
      if (state.intakeDraft) await flushMarkdownDraft(state.intakeDraft);
      if (videoEditor?.draft) await flushMarkdownDraft(videoEditor.draft);
      await apiJson(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      closeAllPopovers();
      closeAllModals();
      closeAllDrawers();
      setActiveLoopStep('stage');
      toggleChatPanel(false);
      if (closingDir) tabs.delete(closingDir);
      state.activeSlideIndex = resume?.slide || 0;
      state.zoomMode = resume?.zoom || 'fit';
      syncPreferences(true);
      $('btn-dock-zoom').textContent = state.zoomMode === 'fit' ? '自适应' : '100%';
      await refreshState(true);
      if (previousDir !== state.workspaceDir) {
        creativeChat = Boolean(resume?.creativeChat);
        syncChatScope();
        $('ai-custom-goal').value = '';
        clearAiHandoff();
        state.aiTaskScope = undefined;
        state.selectedRecipeId = '';
        $('polish-panel-example').reset();
        $('settings-feed-form').reset();
      }
      await refreshWorkspaceAndEcosystem();
      if (resume?.view === 'drawer-radar') openRadar();
      else if (resume?.view === 'drawer-plugins') openPlugins();
      else if (resume?.view === 'drawer-export') openDrawer('drawer-export', 'deliver');
      else if (resume?.view === 'drawer-video-editor' && resume.videoProject) await openVideoEditor(resume.videoProject);
      else if (resume?.view === 'drawer-polish') {
        openPolishTab(resume.polish || 'wiki');
        openDrawer('drawer-polish', resume.step || 'intake');
        if (resume.source && resume.polish === 'wiki') showSourcePreview(resume.source);
      } else if (resume?.chat) {
        setActiveLoopStep(resume.step || 'author');
        toggleChatPanel(true);
      }
      if (!$('studio-settings').hidden && settingsTab === 'sources') refreshFeedSettings();
      return true;
    } catch (err) {
      showToast('打开工作区失败：' + err.message);
      return false;
    } finally {
      workspaceTransition = null;
      finishTransition();
    }
  }

  async function selectWorkspaceTab(dir, closingDir) {
    while (workspaceTransition) await workspaceTransition;
    const tab = tabs.get(dir);
    return changeWorkspace('/api/workspace/switch', { workspaceDir: dir, activeDeckRel: tab?.deck }, tab, closingDir);
  }

  async function closeWorkspaceTab(dir) {
    if (tabs.size <= 1 || !tabs.has(dir)) return;
    const tab = tabs.get(dir);
    const dirty = dir === state.workspaceDir ? markdownEditor.value !== state.editorInitialContent : Boolean(tab.draft);
    if (dirty && !confirm('这个工作区有未保存的 Markdown。关闭标签后仍可恢复草稿，继续关闭？')) return;
    if (dir === state.workspaceDir) {
      const dirs = [...tabs.keys()];
      const index = dirs.indexOf(dir);
      await selectWorkspaceTab(dirs[index + 1] || dirs[index - 1], dir);
    } else {
      tabs.delete(dir);
      renderWorkspaceTabs();
    }
    if ($('popover-workspace').classList.contains('open')) $('workspace-filter').focus();
    else $('workspace-tabs-list').querySelector('[aria-selected="true"]')?.focus();
  }

  $('workspace-tabs-list').addEventListener('click', async (event) => {
    const close = event.target.closest('[data-close-workspace-tab]');
    if (close) return closeWorkspaceTab(close.dataset.closeWorkspaceTab);
    const tab = event.target.closest('[data-workspace-tab]');
    if (tab?.dataset.workspaceTab === state.workspaceDir) {
      togglePopover('popover-workspace', event.detail === 0);
      return;
    }
    if (tab && await selectWorkspaceTab(tab.dataset.workspaceTab)) {
      $('workspace-tabs-list').querySelector('[aria-selected="true"]')?.focus();
    }
  });
  $('workspace-tabs-list').addEventListener('keydown', async (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    if (event.key === 'Delete') {
      event.preventDefault();
      tab.parentElement.querySelector('[data-close-workspace-tab]')?.click();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const dirs = [...tabs.keys()];
    const index = dirs.indexOf(state.workspaceDir);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? dirs.length - 1 :
      (index + (event.key === 'ArrowLeft' ? -1 : 1) + dirs.length) % dirs.length;
    event.preventDefault();
    await selectWorkspaceTab(dirs[next]);
    $('workspace-tabs-list').querySelector('[aria-selected="true"]')?.focus();
  });

  let appearanceChanged = false;

  function applyAppearance(mode, persist = true) {
    const appearance = ['light', 'paper', 'dark', 'system'].includes(mode) ? mode : 'light';
    state.appearance = appearance;
    document.documentElement.dataset.theme = appearance;
    document.querySelectorAll('input[name="studio-appearance"]').forEach((input) => {
      input.checked = input.value === appearance;
    });
    if (!persist) return;
    appearanceChanged = true;
    localStorage.setItem('aimake-theme', appearance);
    if (typeof window.__aimakeInvokeNative === 'function') {
      window.__aimakeInvokeNative('setAppearance', { mode: appearance });
    }
  }

  function initAppearance() {
    applyAppearance(state.appearance, false);
    if (typeof window.__aimakeInvokeNative !== 'function') return;
    window.__aimakeInvokeNative('getNativeState').then((native) => {
      if (native?.ok && !appearanceChanged) applyAppearance(native.appearance, false);
      if (native?.studioPreferences && !preferencesChanged) {
        studioPreferences = { ...studioPreferences, ...native.studioPreferences };
        state.selectedTerminal = studioPreferences.terminal || state.selectedTerminal;
        state.selectedHost = studioPreferences.aiHost || state.selectedHost;
        syncPreferences(true);
        renderAgentsPopover();
      }
    }).catch(() => {});
  }

  function closeAllPopovers() {
    document.querySelectorAll('.popover.open').forEach((el) => el.classList.remove('open'));
    $('btn-workspace-switcher').setAttribute('aria-expanded', 'false');
    $('btn-open-ai').setAttribute('aria-expanded', 'false');
  }

  let drawerTrigger;
  function closeAllDrawers(restoreFocus = true) {
    const trigger = drawerTrigger;
    drawerTrigger = undefined;
    if ($('drawer-video-editor').classList.contains('open')) $('video-editor-preview').pause();
    const pluginsWereOpen = $('drawer-plugins').classList.contains('open');
    $('btn-open-skills').removeAttribute('aria-current');
    const contextWasOpen = $('context-drawer').classList.contains('open');
    const radarWasOpen = $('drawer-radar').classList.contains('open');
    const stage = document.querySelector('.stage-wrap');
    const hadWorkspaceView = stage && stage.classList.contains('has-workspace-view');
    document.querySelectorAll('.drawer.open').forEach((el) => el.classList.remove('open'));
    if (stage) stage.classList.remove('has-workspace-view');
    $('drawer-backdrop').classList.remove('open');
    document.body.classList.remove('has-wide-drawer');
    if (hadWorkspaceView) setActiveLoopStep('stage');
    if (pluginsWereOpen) {
      renderSidebar();
      if (restoreFocus !== false) {
        const trigger = $('btn-open-skills');
        (trigger.closest('[inert]') ? $('btn-toggle-sidebar') : trigger).focus();
      }
    }
    if (radarWasOpen) {
      $('btn-sidebar-radar').classList.remove('active');
      $('btn-sidebar-radar').removeAttribute('aria-current');
      renderSidebar();
      if (restoreFocus !== false && radarTrigger?.isConnected) {
        const focusTarget = radarTrigger.closest('[inert]') ? $('btn-toggle-sidebar') : radarTrigger;
        focusTarget.focus();
      }
    }
    if (contextWasOpen) {
      const trigger = $('btn-toggle-context-drawer');
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus !== false) trigger.focus();
    } else if (!pluginsWereOpen && !radarWasOpen && restoreFocus !== false && trigger?.isConnected) {
      const returnTo = trigger.closest('[inert]') ? $('btn-toggle-sidebar') : trigger;
      if (returnTo.getClientRects().length && !returnTo.disabled) returnTo.focus();
    }
  }

  function openDrawer(drawerId, loopStep, trigger = document.activeElement, initialFocus) {
    const target = $(drawerId);
    if (!target) return;
    const returnTo = trigger?.closest('.drawer.open') ? drawerTrigger : trigger;
    closeAllPopovers();
    closeAllDrawers(false);
    drawerTrigger = returnTo;
    target.classList.add('open');
    if (target.classList.contains('workspace-view')) {
      document.querySelector('.stage-wrap').classList.add('has-workspace-view');
      toggleChatPanel(false);
    } else {
      document.body.classList.toggle('has-wide-drawer', target.classList.contains('wide'));
      $('drawer-backdrop').classList.add('open');
    }
    if (loopStep) setActiveLoopStep(loopStep);
    if (drawerId === 'context-drawer') {
      $('btn-toggle-context-drawer').setAttribute('aria-expanded', 'true');
      $('btn-close-context-drawer').focus();
    }
    if (drawerId === 'drawer-export') checkCapCutStatus();
    if (initialFocus) initialFocus.focus();
    else if (!target.contains(document.activeElement)) target.querySelector('[data-close-drawer]')?.focus();
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((el) => el.classList.remove('open'));
  }

  function openModal(modalId) {
    closeAllPopovers();
    closeAllModals();
    const el = $(modalId);
    if (el) el.classList.add('open');
  }

  function togglePopover(popId, keyboard = false) {
    const target = $(popId);
    if (!target) return;
    const wasOpen = target.classList.contains('open');
    closeAllPopovers();
    if (!wasOpen) {
      target.classList.add('open');
      if (popId === 'popover-workspace') {
        $('btn-workspace-switcher').setAttribute('aria-expanded', 'true');
        $('workspace-filter').value = '';
        renderWorkspaceMenu();
        (keyboard ? $('workspace-filter') : target).focus();
      }
    }

  }

  function setActiveLoopStep(step) {
    document.querySelectorAll('.loop-step').forEach((button) => {
      const active = button.dataset.loopStep === step;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  let slideSelectionVersion = 0;

  function reloadPreviewFrame() {
    const frame = $('preview-frame');
    if (!frame) return;
    frame.onload = () => {
      focusSlideInFrame(state.activeSlideIndex, false);
      frame.contentWindow?.postMessage({ type: 'aimake:zoom', mode: state.zoomMode }, window.location.origin);
    };
    frame.src = '/api/preview?t=' + Date.now();
  }

  function focusSlideInFrame(slideIndex, newSelection = true) {
    if (newSelection) slideSelectionVersion++;
    const slides = (state.deck && state.deck.slides) || [];
    if (slides.length > 0) {
      slideIndex = Math.max(0, Math.min(slides.length - 1, slideIndex));
    }
    state.activeSlideIndex = slideIndex;
    renderSlidePills();

    const activePill = document.querySelector('.slide-pill[aria-current="page"]');
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    const badge = $('chat-active-slide-badge');
    if (badge) {
      badge.textContent = '当前页 ' + String(slideIndex + 1).padStart(2, '0') + '/' + String(Math.max(1, slides.length)).padStart(2, '0');
    }

    const aspectLabel = $('active-aspect-label');
    if (aspectLabel && state.deck && state.deck.frontmatter) {
      aspectLabel.textContent = state.deck.frontmatter.aspect || '16:9';
    }

    const headline = state.deck?.frontmatter?.title || slides[0]?.title || '';
    const composeText = Array.from(headline).slice(0, 130).join('');
    $('btn-compose-x').href = 'https://x.com/intent/tweet?' + new URLSearchParams({ text: composeText });

    const statusDeck = $('status-deck-name');
    if (statusDeck) {
      statusDeck.textContent = (state.deck && state.deck.frontmatter && state.deck.frontmatter.title) || state.activeDeckRel || '演示画布';
    }
    const statusAspect = $('status-aspect-val');
    if (statusAspect && state.deck && state.deck.frontmatter) {
      statusAspect.textContent = state.deck.frontmatter.aspect || '16:9';
    }
    const statusSlide = $('status-slide-text');
    if (statusSlide) {
      statusSlide.textContent = '第 ' + (slideIndex + 1) + ' / ' + Math.max(1, slides.length) + ' 页';
    }

    const applyFocusToDoc = () => {
      const frame = $('preview-frame');
      if (!frame || !frame.contentWindow) return false;
      try {
        const doc = frame.contentDocument;
        if (!doc) return false;
        let slideNodes = doc.querySelectorAll('.aimake-slide');
        if (!slideNodes || slideNodes.length === 0) {
          if (frame.contentWindow && typeof frame.contentWindow.renderDeck === 'function' && frame.contentWindow.__AIMAKE_PAYLOAD__) {
            frame.contentWindow.renderDeck(frame.contentWindow.__AIMAKE_PAYLOAD__.deck, frame.contentWindow.__AIMAKE_PAYLOAD__.options);
            slideNodes = doc.querySelectorAll('.aimake-slide');
          }
        }
        if (!slideNodes || slideNodes.length === 0) return false;

        const root = doc.getElementById('aimake-deck-root');
        if (root) {
          root.classList.add('isolate-active-slide');
        }
        slideNodes.forEach((node, idx) => {
          if (idx === slideIndex) {
            node.classList.add('aimake-active-focus');
          } else {
            node.classList.remove('aimake-active-focus');
          }
        });
        if (doc.documentElement) doc.documentElement.scrollTop = 0;
        if (doc.body) doc.body.scrollTop = 0;
        return true;
      } catch (_) {
        return false;
      }
    };

    if (!applyFocusToDoc()) {
      setTimeout(applyFocusToDoc, 50);
      setTimeout(applyFocusToDoc, 150);
      setTimeout(applyFocusToDoc, 350);
    }
  }

  function renderSlidePills() {
    const host = $('slide-pills');
    if (!host) return;
    const slides = (state.deck && state.deck.slides) || [];
    if (state.activeSlideIndex >= slides.length) {
      state.activeSlideIndex = Math.max(0, slides.length - 1);
    }
    const html = slides
      .map((s, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const current = idx === state.activeSlideIndex ? ' aria-current="page"' : '';
        return '<button class="btn btn-ghost btn-xs slide-pill" data-jump-slide="' + idx + '"' + current +
          ' title="' + esc(s.title || ('第 ' + (idx + 1) + ' 页')) + '">' + num + '</button>';
      })
      .join('');
    host.innerHTML = html || '<span style="font-size:11px;color:var(--ink-muted);padding:0 6px;">01</span>';
  }

  function portfolioCategory(deck) {
    const text = [deck.title, deck.rel, deck.name].filter(Boolean).join(' ').toLowerCase();
    if (/deepseek|mcp|genie|bonsai|cygnus|前沿科技|空间站|太空|模型/.test(text)) return 'tech';
    if (/claude|terminal|protocol|executive|工作汇报/.test(text)) return 'work';
    if (/creators|local-first|flywheel|生活复盘/.test(text)) return 'life';
    return 'social';
  }

  const wikiOrganizationGoal = '请在当前工作区调用 aimake-wiki-synth，先读 wiki/index.md 和已有主题页，再核对 sources/ 与 raw/ 的原始材料。针对最有证据的问题写一篇可供下次创作引用的知识笔记。以证据开篇，写清适用范围、来源之间的差异和待核实的问题，给关键结论附上可打开的相对路径和原文坐标。保留旧版本与人工批注，合并重复主题，更新索引，并用 aimake_wiki_lint 检查链接。请交回新增或更新的笔记路径与证据，保持当前作品原稿不变。';
  function renderAuthorMark(element, name, photo) {
    const label = name?.trim() || '作';
    if (photo?.startsWith('data:image/png;base64,')) {
      if (element.firstElementChild?.getAttribute('src') === photo) return;
      const image = document.createElement('img');
      image.alt = '';
      image.src = photo;
      element.replaceChildren(image);
    } else {
      element.textContent = Array.from(label)[0].toLocaleUpperCase();
    }
  }

  let profileDraft;
  function prepareAuthorForm() {
    const kit = state.workspace?.brandKit;
    if (!kit) return;
    profileDraft = {
      workspace: state.workspaceDir, avatar: kit.avatar || '',
      previous: { author: kit.author, handle: kit.handle, avatar: kit.avatar || '' },
    };
    $('author-result').textContent = '';
    $('author-name').value = kit.author;
    $('author-handle').value = kit.handle;
    updateProfilePreview();
  }
  function updateProfilePreview() {
    renderAuthorMark($('author-preview'), $('author-name').value, profileDraft?.avatar);
    $('btn-clear-avatar').hidden = !profileDraft?.avatar;
  }

  function renderSidebar() {
    const ws = state.workspace;
    renderAuthorMark($('studio-avatar'), ws?.brandKit?.author, ws?.brandKit?.avatar);
    $('studio-author-name').textContent = ws?.brandKit?.author || '作者资料';
    if (ws?.brandKit?.author) $('btn-author-profile').title = ws.brandKit.author + ' · 作者资料';
    const decks = (ws && ws.decks) || [];
    const sources = (ws && ws.sources) || [];
    const exportsList = state.media || [];

    const dc = $('decks-count');
    if (dc) dc.textContent = decks.length ? '(' + decks.length + ')' : '';
    const sc = $('sources-count');
    if (sc) sc.textContent = sources.length ? '(' + sources.length + ')' : '';
    const ec = $('exports-count');
    if (ec) ec.textContent = exportsList.length ? '(' + exportsList.length + ')' : '';

    const deckListEl = $('deck-list');
    if (deckListEl) {
      const activeCategory = state.selectedCategory || 'all';
      const categoryLabels = new Map(Array.from($('portfolio-category').options, option => [option.value, option.text]));
      const filteredDecks = decks.map(deck => ({ deck, category: portfolioCategory(deck) }))
        .filter(item => activeCategory === 'all' || item.category === activeCategory);

      if (filteredDecks.length === 0) {
        deckListEl.innerHTML = '<div class="nav-empty">' + (decks.length ? '该分类下暂无作品，可在上方切换分类' : '用「新建作品」或「导入原稿」开始。') + '</div>';
      } else {
        deckListEl.innerHTML = filteredDecks
          .map(({ deck: d, category }) => {
            const isActive = d.rel === state.activeDeckRel && !document.querySelector('.stage-wrap > .workspace-view.open');
            const tplObj = (state.templates || []).find((t) => t.id === d.template);
            const tplShort = tplObj ? locText(tplObj.name).split('·').slice(-1)[0].trim() : (d.template || '作品');
            return (
              '<button class="nav-item' + (isActive ? ' active' : '') + '" data-select-deck="' + esc(d.rel) + '">' +
              '<span class="nav-item-main">' +
              '<span class="nav-item-title">' + esc(d.title || d.name) + '</span>' +
              '<span class="nav-item-sub"><span style="font-weight:600;color:var(--ink);opacity:0.85;">[' + esc(categoryLabels.get(category)) + ']</span> ' + esc(tplShort + (d.slideCount ? ' · ' + d.slideCount + ' 页' : '')) + '</span>' +
              '</span></button>'
            );
          })
          .join('');
      }
    }

    const sourceListEl = $('source-list');
    if (sourceListEl) {
      const wikiPages = state.workspace && state.workspace.wikiPages || [];
      const items = [
        ...sources.filter(entry => !/\\.(?:png|jpe?g|webp)$/i.test(entry.rel)).map((entry) => ({ ...entry, label: '素材' })),
        ...wikiPages.map((entry) => ({ ...entry, label: '知识笔记' })),
      ];
      const images = ws?.images || [];
      if (sc) sc.textContent = '(' + (items.length + images.length) + ')';
      sourceListEl.innerHTML = items.map((entry) =>
        '<button class="nav-item" data-source-rel="' + esc(entry.rel) + '" aria-current="' + (state.previewSourceRel === entry.rel) + '">' +
        '<span class="nav-item-main"><span class="nav-item-header-row">' +
        '<span class="nav-item-title">' + esc(entry.title || entry.name.replace(/\\.md$/i, '')) + '</span>' +
        '<span class="nav-item-badge">' + entry.label + '</span></span>' +
        '<span class="nav-item-sub">' + esc(entry.rel) + '</span></span></button>'
      ).join('') + imageSidebarRows(images) || '<div class="nav-empty">暂无资料。用「采集」添加一份资料。</div>';
    }

    const exportListEl = $('export-list');
    if (exportListEl) {
      if (ec) ec.textContent = '(' + exportsList.length + ')';
      exportListEl.innerHTML = exportsList.map((file) => {
        const format = exportFormatLabel(file.format);
        const folder = file.rel.split('/').slice(0, -1).join('/');
        const label = folder && /^index[.]html?$/i.test(file.name) ? folder : file.name;
        const meta = (folder ? file.rel + ' · ' : '') + Math.max(1, Math.round(file.size / 1024)) + ' KB';
        return '<button class="nav-item" title="' + esc(file.rel) + '" data-preview-media="' + esc(file.rel) + '" data-media-format="' + esc(file.format) + '" data-media-title="' + esc(label) + '" data-media-meta="' + esc(meta) + '">' +
          '<span class="nav-item-main"><span class="nav-item-header-row"><span class="nav-item-title">' + esc(label) + '</span><span class="nav-item-badge">' + esc(format) + '</span></span>' +
          '<span class="nav-item-sub">' + esc(meta) + '</span></span></button>';
      }).join('') || '<div class="nav-empty">导出后的文件会出现在这里。</div>';
    }




  }

  function renderDockMeta() {
    const activeTplId = state.deck && state.deck.frontmatter && state.deck.frontmatter.template;
    const tplObj = (state.templates || []).find((t) => t.id === activeTplId);
    const styleLabel = $('active-style-label');
    if (styleLabel) {
      const tplName = tplObj ? locText(tplObj.name) : '';
      const parts = tplName ? tplName.split('·').map((s) => s.trim()).filter(Boolean) : [];
      styleLabel.textContent = parts.length > 1 ? parts[parts.length - 1] : (parts[0] || activeTplId || '选择风格');
    }
    const locale = (state.deck && state.deck.frontmatter && state.deck.frontmatter.locale) || 'zh-CN';
    const localeLabel = $('active-locale-label');
    if (localeLabel) localeLabel.textContent = LOCALE_LABELS[locale] || locale;

    const aspect = (state.deck && state.deck.frontmatter && state.deck.frontmatter.aspect) || '16:9';
    const aspectLabel = $('active-aspect-label');
    if (aspectLabel) aspectLabel.textContent = aspect;

    renderSlidePills();

    const slides = (state.deck && state.deck.slides) || [];
    const idx = Math.min(state.activeSlideIndex, Math.max(0, slides.length - 1));
    const badge = $('chat-active-slide-badge');
    if (badge) {
      badge.textContent =
        '当前页 ' +
        String(idx + 1).padStart(2, '0') +
        '/' +
        String(Math.max(1, slides.length)).padStart(2, '0');
    }

    const statusDeck = $('status-deck-name');
    if (statusDeck) {
      statusDeck.textContent = (state.deck && state.deck.frontmatter && state.deck.frontmatter.title) || state.activeDeckRel || '演示画布';
    }
    const statusAspect = $('status-aspect-val');
    if (statusAspect) {
      statusAspect.textContent = aspect;
    }
    const statusSlide = $('status-slide-text');
    if (statusSlide) {
      statusSlide.textContent = '第 ' + (idx + 1) + ' / ' + Math.max(1, slides.length) + ' 页';
    }
  }

  function renderAgentsPopover() {
    const hosts = state.agents || [];
    const selected = hosts.find(host => host.id === state.selectedHost) ||
      hosts.find(host => host.launchAvailable) || hosts.find(host => host.installed) || hosts[0];
    state.selectedHost = selected?.id || '';
    $('ai-host').innerHTML = hosts.map(host => '<option value="' + esc(host.id) + '">' +
      esc(host.label) + (host.installed ? '' : ' · 未检测到') + '</option>').join('');
    $('ai-host').value = state.selectedHost;
    $('ai-recipe').innerHTML = '<option value="free-creation">自由创作</option><option value="">自定义任务</option><option value="workspace-wiki">整理知识库</option>' + (state.recipes || []).map(recipe =>
      '<option value="' + esc(recipe.id) + '">' + esc(recipe.titleZh) + '</option>').join('');
    const creative = state.aiTaskScope === 'creative';
    $('ai-recipe').value = creative ? 'free-creation' : state.aiTaskScope === 'workspace' ? 'workspace-wiki' : state.selectedRecipeId;
    $('ai-launch-heading').textContent = creative ? '自由创作' : 'AI 协作';
    $('ai-goal-label').textContent = creative ? '创作想法' : '任务说明';
    $('ai-custom-goal').placeholder = creative ? '你想让读者看到、听到，或亲手体验什么？' : '告诉 AI 你想完成什么';
    const register = selected?.workspaceConfig?.status === 'missing';
    const launch = $('btn-launch-agent');
    launch.disabled = !selected?.launchAvailable;
    launch.textContent = register && selected?.launchAvailable ? '接入并打开' : '打开工具';
    launch.title = selected?.launchAvailable ? '在当前工作区打开所选工具' : '可复制任务，交给已打开的 AI 工具';
    $('btn-copy-ready-cmd').hidden = !selected || selected.launchMode === 'gui-app';
    $('btn-copy-ready-cmd').textContent = register ? '接入并复制命令' : '复制终端命令';
    $('btn-copy-ai-prompt').disabled = !selected;

    // 2. Terminal Selector Strip (Auto-detected Ghostty / Warp / iTerm2 / cmux / WezTerm / Kitty / Terminal)
    const termStrip = $('terminal-picker-strip');
    if (termStrip) {
      const terms = state.terminals || [];
      if (!state.selectedTerminal || !terms.some((t) => t.id === state.selectedTerminal)) {
        const firstInstalled = terms.find((t) => t.installed) || terms[0];
        if (firstInstalled) state.selectedTerminal = firstInstalled.id;
      }
      termStrip.innerHTML = terms
        .map((t) => {
          const active = state.selectedTerminal === t.id ? ' active' : '';
          const dot = t.installed ? '<span class="term-dot"></span>' : '';
          return (
            '<button type="button" class="term-pill' + active + '" data-pick-terminal="' + esc(t.id) + '" title="' + esc(t.descriptionZh) + '">' +
            dot + esc(t.displayName) +
            '</button>'
          );
        })
        .join('');
    }

  }

  function switchGalleryTab(tabName) {
    const galleryTitles = { templates: '风格与模板', samples: '科技样稿', packs: '行业套件', resources: '素材与组件' };
    state.galleryTab = tabName;
    $('gallery-title').textContent = galleryTitles[tabName];
    document.querySelectorAll('#gallery-mode-tabs .seg-tab').forEach((b) => {
      const active = b.getAttribute('data-gallery-tab') === tabName;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (tabName === 'resources') renderMarketResources();
    ['templates', 'samples', 'packs', 'resources'].forEach((t) => {
      const panel = $('gallery-panel-' + t);
      if (panel) panel.style.display = t === tabName ? 'block' : 'none';
    });
  }

  let radarTrigger;
  function openRadar() {
    radarTrigger = document.activeElement;
    closeSettings(false);
    openDrawer('drawer-radar', 'radar');
    $('btn-sidebar-radar').classList.add('active');
    $('btn-sidebar-radar').setAttribute('aria-current', 'page');
    renderSidebar();
    $('radar-title').focus({ preventScroll: true });
    fetchAndRenderRadar(state.radarCategory);
  }

  const radarDate = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' });
  const radarClock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' });
  function radarSummary(item) {
    let summary = (item.summary || '').trim();
    if (item.source === 'IT之家') summary = summary.replace(/^IT之家\\s*\\d+\\s*月\\s*\\d+\\s*日消息[，,]\\s*/, '');
    if (summary.includes('APOD Archive Submissions Index Search Calendar')) {
      summary = summary.split(/Explanation:\\s*/i)[1] || '';
    }
    return summary && summary !== item.title ? summary : '';
  }

  function renderRadarStory(item) {
    const date = new Date(item.publishedAt);
    const summary = radarSummary(item);
    const discussion = item.discussionUrl && item.discussionUrl !== item.url
      ? '<a class="radar-discussion" href="' + esc(item.discussionUrl) + '" target="_blank" rel="noopener noreferrer">看讨论</a>'
      : '';
    return '<article class="radar-story" role="listitem"><div class="radar-story-text">' +
      '<div class="radar-byline"><span>' + esc(item.source) + '</span>' +
      '<time datetime="' + esc(item.publishedAt) + '" title="' + esc(date.toLocaleString('zh-CN')) + '">' +
      esc(radarDate.format(date)) + '</time>' + discussion + '</div>' +
      '<h3><a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer" title="阅读原文">' +
      esc(item.title) + '</a></h3>' +
      (summary ? '<p>' + esc(summary) + '</p>' : '') +
      '</div><button type="button" class="radar-draft" data-radar-make="' + esc(item.id) +
      '" aria-label="生成草稿：' + esc(item.title) + '">生成草稿</button></article>';
  }

  let radarRequest = 0;
  let radarFilter = '';
  async function fetchAndRenderRadar(category) {
    state.radarCategory = category || 'all';
    const request = ++radarRequest;
    const feed = $('gallery-radar-grid');
    const status = $('radar-status');
    const count = $('radar-total-badge');
    const refresh = $('btn-refresh-radar');
    const query = new URLSearchParams({ category: state.radarCategory, lang: $('radar-language').value, limit: '16' }).toString();
    const keepPrevious = radarFilter === query && state.radar.length > 0;
    radarFilter = query;
    if (!keepPrevious) {
      state.radar = [];
      count.textContent = '';
      feed.innerHTML = '<p class="radar-empty">正在读取新闻…</p>';
    }
    feed.setAttribute('aria-busy', 'true');
    refresh.disabled = true;
    status.textContent = '更新中';
    try {
      const res = await apiJson('/api/radar?' + query);
      if (request !== radarRequest) return;
      const items = res.items || [];
      state.radar = items;
      count.textContent = ' · ' + items.length + ' 条';
      status.textContent = radarClock.format(new Date(res.checkedAt)) + ' 更新';
      if (items.length) {
        feed.innerHTML = items.map(renderRadarStory).join('');
      } else if (state.radarCategory === 'x') {
        feed.innerHTML = '<p class="radar-empty">暂无已连接的 X 来源。<a href="https://x.com/" target="_blank" rel="noopener noreferrer">打开 X</a> 后可复制原帖链接到素材库。</p>';
      } else {
        feed.innerHTML = '<p class="radar-empty">暂未获取到近 30 天有发布日期的新闻。</p>';
      }
    } catch (err) {
      if (request !== radarRequest) return;
      status.textContent = '更新失败';
      if (!keepPrevious) feed.innerHTML = '<p class="radar-empty">' + esc(err.message) + '</p>';
    } finally {
      if (request === radarRequest) {
        feed.setAttribute('aria-busy', 'false');
        refresh.disabled = false;
      }
    }
  }

  $('btn-refresh-radar').addEventListener('click', () => fetchAndRenderRadar(state.radarCategory));
  $('radar-language').addEventListener('change', (event) => {
    setStudioPreference('radarLanguage', event.target.value);
    syncPreferences();
    fetchAndRenderRadar(state.radarCategory);
  });
  setInterval(() => {
    if (!document.hidden && $('drawer-radar').classList.contains('open')) {
      fetchAndRenderRadar(state.radarCategory);
    }
  }, 5 * 60 * 1000);

  function renderGallery() {
    if (state.galleryTab === 'resources') renderMarketResources();
    const templatesAll = state.market.templates || state.templates || [];
    const packs = state.market.packs || [];
    const samples = state.samples;

    const tb = $('gallery-total-badge');
    if (tb) tb.textContent = String(templatesAll.length);
    const pb = $('packs-total-badge');
    if (pb) pb.textContent = String(packs.length);

    // 1. All Visual Templates Grid
    const grid = $('gallery-template-grid');
    if (grid) {
      const q = state.galleryQuery.trim().toLowerCase();
      const cat = state.galleryCategory;
      const activeTplId = state.deck && state.deck.frontmatter && state.deck.frontmatter.template;

      const filtered = templatesAll.filter((t) => {
        if (cat && t.category !== cat) return false;
        if (!q) return true;
        const hay = [t.id, locText(t.name, 'zh'), locText(t.name, 'en'), locText(t.description, 'zh'), t.category, t.styleFamily, ...(t.tags || [])]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });

      grid.innerHTML = filtered
        .map((t) => {
          const isActive = t.id === activeTplId;
          const tName = locText(t.name, 'zh');
          const tDesc = locText(t.description, 'zh');
          return (
            '<article class="tpl-card' + (isActive ? ' active' : '') + '" data-card-template-id="' + esc(t.id) + '">' +
            '<div class="tpl-thumb-wrap' + (t.aspect === '16:9' ? ' is-wide' : '') + '">' +
            '<img src="/api/templates/thumb/' + encodeURIComponent(t.id) + '.png" alt="' + esc(tName) + '" loading="lazy" />' +
            '<span class="tpl-aspect-tag">' + esc(t.aspect) + '</span>' +
            '</div>' +
            '<div class="tpl-card-body">' +
            '<div class="tpl-card-name">' + esc(tName) + '</div>' +
            '<div class="tpl-card-desc">' + esc(tDesc) + '</div>' +
            '<div class="tpl-card-actions">' +
            (isActive
              ? '<span class="tpl-status-badge active">✓ 当前使用中</span>'
              : '<button type="button" class="btn btn-xs btn-primary tpl-btn-apply" data-template-id="' + esc(t.id) + '" data-remix-template="' + esc(t.id) + '">应用此风格</button>') +
            '</div></div></article>'
          );
        })
        .join('') || '<p class="nav-empty" role="status">没有符合条件的模板。换个关键词或分类试试。</p>';
    }

    const sampleGrid = $('gallery-samples-grid');
    if (sampleGrid) {
      sampleGrid.innerHTML = samples.length
        ? samples.map((sample) => (
            '<article class="sample-gallery-item">' +
            '<div class="tpl-thumb-wrap"><img src="' + esc(sample.previewUrl) + '" alt="" loading="lazy" /></div>' +
            '<div class="tpl-card-body">' +
            '<h4 class="tpl-card-name">' + esc(sample.title) + '</h4>' +
            '<span class="context-detail">' + esc(sample.publishedAt.slice(5).replace('-', '.')) + ' · ' + esc(sample.aspect) + ' · ' + esc(sample.pages) + ' 页</span>' +
            '<p class="tpl-card-desc">' + esc(sample.summary) + '</p>' +
            '<div class="tpl-card-actions">' +
            '<button type="button" class="btn btn-xs" data-sample-id="' + esc(sample.id) + '" data-sample-mode="import">打开样稿</button>' +
            (state.deck ? '<button type="button" class="btn btn-ghost btn-xs" data-sample-id="' + esc(sample.id) + '" data-sample-mode="remix">套用风格</button>' : '') +
            '</div></div></article>'
          )).join('')
        : '<div class="nav-empty">近 30 天暂无已核验的新闻样稿。</div>';
    }

    // 3. Industry Packs Grid
    const packStrip = $('gallery-pack-strip');
    if (packStrip) {
      const installed = new Set(state.market.installedIds);
      const templateById = new Map(templatesAll.map(item => [item.id, item]));
      packStrip.innerHTML = packs.map(pack => {
        const members = pack.templateIds.filter(id => templateById.has(id));
        const installedCount = members.filter(id => installed.has(id)).length;
        const remaining = members.length - installedCount;
        const memberButtons = members.map(id =>
          '<button class="btn btn-ghost btn-sm" data-template-id="' + esc(id) + '">' +
          esc(locText(templateById.get(id).name, 'zh')) + '</button>'
        ).join('');
        return '<article class="pack-card"><div class="pack-card-title">' + esc(locText(pack.name, 'zh')) + '</div>' +
          '<div class="pack-card-desc">' + esc(locText(pack.description, 'zh')) + '</div>' +
          '<div class="pack-actions"><details><summary>选用 ' + members.length + ' 套模板</summary>' +
          '<div class="pack-members">' + memberButtons + '</div></details>' +
          '<button class="btn btn-xs" data-install-pack="' + esc(pack.spec) + '"' + (remaining ? '' : ' disabled') + '>' +
          (remaining ? (installedCount ? '补装 ' + remaining + ' 套' : '安装到工作区') : '已安装') + '</button></div></article>';
      }).join('');
    }
  }

  const pluginSkillNames = {
    'aimake-workspace-pilot': '工作区导航', 'aimake-intake': '采集素材',
    'aimake-wiki-synth': '整理知识库', 'aimake-brief-architect': '创作简报',
    'aimake-deck-composer': '编排作品', 'aimake-humanizer': '文字精修',
    'aimake-deliver-narrator': '交付与旁白',
  };
  const hostConfigStatus = {
    configured: '已有工作区配置', missing: '待接入', custom: '自定义配置',
    invalid: '配置无法读取', disabled: '已在工具中停用', manual: '需在工具内添加 MCP',
  };

  function renderPlugins() {
    const skills = state.skills?.skills || [];
    const status = { synced: '已同步', customized: '已自定义', outdated: '可更新', missing: '待同步' };
    $('skills-inspector-list').innerHTML = skills.map(skill =>
      '<details class="plugin-details"><summary><strong>' + esc(pluginSkillNames[skill.name] || skill.name) +
      '</strong><small>' + esc(status[skill.status] || skill.status) + '</small></summary><p>' +
      esc(skill.description) + '</p><code>.agents/skills/' + esc(skill.name) + '/SKILL.md</code></details>'
    ).join('') || '<p class="plugin-description">暂未读取到工作区技能。</p>';
    $('plugin-host-list').innerHTML = (state.agents || []).map(host => {
      const config = host.workspaceConfig || {};
      const install = host.installed ? '已检测到工具' : '未检测到工具';
      const label = hostConfigStatus[config.status] || '状态未知';
      return '<div class="plugin-host"><div><strong>' + esc(host.label) + '</strong><small>' +
        esc(install + ' · ' + label) + '</small>' +
        (config.file ? '<code>' + esc(config.file) + '</code>' : '') + '</div>' +
        (config.status === 'missing' ? '<button class="btn btn-sm" data-register-host="' + esc(host.id) + '">接入</button>' : '') + '</div>';
    }).join('');
    $('plugin-mcp-config').textContent = state.mcpServer ? JSON.stringify({ mcpServers: { aimake: state.mcpServer } }, null, 2) : '';
  }

  function openPlugins() {
    closeSettings(false);
    openDrawer('drawer-plugins', 'plugins');
    $('btn-open-skills').setAttribute('aria-current', 'page');
    $('plugin-feedback').textContent = '';
    renderPlugins();
    renderSidebar();
    $('plugins-title').focus({ preventScroll: true });
  }

  async function refreshState(reloadFrame) {
    const epoch = workspaceEpoch;
    const data = await apiJson('/api/state');
    if (epoch !== workspaceEpoch) return;
    state.deck = data.deck;
    const empty = !data.deck;
    $('workspace-empty').hidden = !empty;
    document.body.classList.toggle('empty-workspace', empty);
    document.querySelectorAll('.topbar [data-loop-step], [data-polish-tab="source"], [data-polish-tab="humanize"]').forEach(button => {
      button.disabled = empty;
      if (button.matches('[data-polish-tab]')) button.title = empty ? '先选择或新建一份作品' : '';
    });
    state.rawMarkdown = data.rawMarkdown;
    state.rawMarkdownHash = data.rawMarkdownHash;
    state.templates = data.templates || [];
    state.activeManifest = data.activeManifest;
    if (state.workspaceDir !== (data.workspaceDir || '')) {
      creativeChat = false;
      resetSourcePreview();
      resetVideoIntake();
      $('chat-memory').replaceChildren(new Option('仅使用当前稿', ''));
      $('chat-memory-label').hidden = true;
      $('export-preview-stage').innerHTML = emptyExportPreview;
      editPreviewSource = undefined;
      state.workspace = undefined;
      state.skills = null;
      state.media = [];
      state.exportBaseDir = '';
      if (state.workspaceDir || workspaceEpoch > 0) {
        state.radar = [];
        radarRequest++;
      }
      modelFormDirty = false;
      state.chatConfig = null;
      ['cfg-ai-baseurl', 'cfg-ai-model', 'cfg-ai-apikey'].forEach((id) => { $(id).value = ''; });
      $('cfg-ai-apikey').placeholder = 'API Key';
      $('cfg-ai-status').textContent = '正在读取当前工作区的模型…';
      document.querySelectorAll('.chat-preset-pill.active').forEach((pill) => pill.classList.remove('active'));
    }
    if (state.workspaceDir !== data.workspaceDir || state.activeDeckRel !== data.activeDeckRel) $('creative-memory-note').value = '';
    const changedWorkspace = state.workspaceDir !== (data.workspaceDir || '');
    state.workspaceDir = data.workspaceDir || '';
    if (changedWorkspace) restoreIntakeForm(data.intakeDraft);
    if (changedWorkspace && state.workspaceDir) void restoreIntakeVideoJob(state.workspaceDir);
    if (state.activeDeckRel !== (data.activeDeckRel || '')) creativeChat = false;
    state.activeDeckRel = data.activeDeckRel || '';
    syncChatScope();
    state.creativeDraft = restoreLocalDraft(data.creativeDraft, '', '', 'creative');
    const sameEditorTarget = state.editorWorkspaceDir === state.workspaceDir && state.editorDeckRel === state.activeDeckRel;
    if (!sameEditorTarget || markdownEditor.value === state.editorInitialContent) {
      if (!sameEditorTarget && state.editorDraft) flushMarkdownDraft(state.editorDraft);
      state.editorWorkspaceDir = state.workspaceDir;
      state.editorDeckRel = state.activeDeckRel;
      const draft = restoreLocalDraft(data.editorDraft, state.activeDeckRel, data.rawMarkdownHash);
      state.editorDraft = draft;
      state.editorInitialContent = (data.rawMarkdown || '').replace(/\\r\\n?/g, '\\n');
      state.editorLineEnding = data.rawMarkdown?.includes('\\r\\n') ? '\\r\\n' : '\\n';
      state.editorBaseHash = draft.value !== null ? draft.baseHash : data.rawMarkdownHash;
      const value = draft.value ?? state.editorInitialContent;
      if (markdownEditor.value !== value) markdownEditor.value = value;
      markdownDraftStatus.textContent = draft.value === null ? '' :
        draft.baseHash === data.rawMarkdownHash ? '已恢复 Markdown 草稿' : '已恢复草稿，原稿另有改动，保存前请核对';
    }
    if (data.workspace) state.workspace = data.workspace;
    registerWorkspaceTab();
    renderDockMeta();
    renderSidebar();
    if (reloadFrame !== false) reloadPreviewFrame();
  }

  async function refreshWorkspaceAndEcosystem() {
    const epoch = workspaceEpoch;
    const [wsRes, marketRes, mediaRes, sampleRes, memories] = await Promise.all([
      apiJson('/api/workspace').catch(() => null),
      apiJson('/api/market').catch(() => null),
      apiJson('/api/media').catch(() => null),
      apiJson('/api/samples').catch(() => null),
      apiJson('/api/creative-memories').catch(() => null),
    ]);
    if (epoch !== workspaceEpoch) return;
    if (wsRes) {
      state.workspace = wsRes.workspace || state.workspace;
      state.recentWorkspaces = wsRes.recentWorkspaces || [];
      state.skills = wsRes.skills || null;
      state.agents = wsRes.agents || [];
      state.mcpServer = wsRes.mcpServer || null;
      state.terminals = wsRes.terminals || [];
      state.recipes = wsRes.recipes || [];
    }
    if (marketRes) {
      state.market = {
        templates: marketRes.templates || [],
        packs: marketRes.packs || [],
        installedIds: marketRes.installedIds || [],
        resources: marketRes.resources || [],
      };
    } else {
      state.market.resources = [];
      state.market.resourceLoadFailed = true;
    }
    if (mediaRes) {
      state.media = mediaRes.items || [];
      state.exportBaseDir = mediaRes.exportBaseDir || '';
    }
    if (memories) {
      const select = $('chat-memory');
      const selected = select.value;
      const choices = memories.items.map(item => {
        const label = [item.title, item.date, item.editorNotePreview].filter(Boolean).join(' · ');
        return new Option(label, item.record);
      });
      select.replaceChildren(new Option('仅使用当前稿', ''), ...choices);
      if (memories.items.some(item => item.record === selected)) select.value = selected;
      $('chat-memory-label').hidden = memories.items.length === 0;
    }
    if (sampleRes) state.samples = sampleRes.items || [];
    registerWorkspaceTab();
    renderSidebar();
    renderAgentsPopover();
    renderGallery();
    renderPlugins();
    await loadChatConfig();
  }

  ${KNOWLEDGE_READER_SCRIPT}

  async function refreshWikiOverview() {
    const box = $('wiki-summary-box');
    if (!box) return;
    try {
      const data = await apiJson('/api/wiki/overview');
      const counts = data.citations?.counts || {};
      const verified = counts.verified || 0;
      const total = verified + (counts.stale || 0) + (counts.unresolved || 0);
      box.innerHTML =
        '<div>知识节点：<strong>' + (data.graph ? data.graph.nodeCount : 0) + '</strong> 条（来源 ' +
        (data.graph ? data.graph.sourceCount : 0) + ' · 知识卡 ' + (data.graph ? data.graph.knowledgeCount : 0) + '）</div>' +
        '<div>当前作品引用：<strong>' + verified + ' / ' + total + '</strong> 页已核验</div>';
    } catch (err) {
      box.textContent = '读取知识库失败：' + err.message;
    }
  }

  async function refreshWorkspaceFiles() {
    const epoch = workspaceEpoch;
    const result = await apiJson('/api/workspace/files');
    if (!workspaceTransition && epoch === workspaceEpoch && result.workspace?.workspaceDir === state.workspaceDir) {
      state.workspace = result.workspace;
      renderSidebar();
    }
  }

  function connectLiveEvents() {
    if (state.sse) {
      try { state.sse.close(); } catch (_) {}
    }
    const es = new EventSource('/api/events');
    state.sse = es;
    es.onmessage = async (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'connected') {
          const serverChanged = devServerInstance && devServerInstance !== msg.instance;
          devServerInstance = msg.instance;
          if (serverChanged) {
            const otherDraft = [...tabs.values()].some((tab) => tab.dir !== state.workspaceDir && tab.draft);
            if (markdownEditor.value !== state.editorInitialContent || otherDraft || editingNote || !$('new-wiki-note').hidden) {
              showToast('本地服务已重启。请保留编辑内容，刷新后重新打开工作区。');
            } else {
              location.reload();
            }
            return;
          }
          if (!workspaceTransition) await refreshWorkspaceFiles();
          return;
        }
        if (workspaceTransition) return;
        if (['deck-changed', 'stage-focus', 'chat_apply', 'chat_rollback'].includes(msg.type)) {
          const selectionAtStart = slideSelectionVersion;
          const workspaceAtStart = workspaceEpoch;
          await refreshState(true);
          if (typeof msg.slideIndex === 'number' && selectionAtStart === slideSelectionVersion && workspaceAtStart === workspaceEpoch) {
            focusSlideInFrame(msg.slideIndex);
          }
          await refreshWorkspaceAndEcosystem();
          showLiveSyncBanner(msg.message || '检测到工作区作品已更新，舞台已实时同步');
        } else if (msg.type === 'video-version' && msg.workspace === state.workspaceDir) {
          const epoch = workspaceEpoch;
          const media = await apiJson('/api/media');
          if (epoch === workspaceEpoch && msg.workspace === state.workspaceDir) {
            state.media = media.items || [];
            renderSidebar();
          }
        } else if (msg.type === 'workspace-changed') {
          await refreshWorkspaceAndEcosystem();
          if (!editingNote && state.previewSourceRel && msg.files?.includes(state.previewSourceRel)) {
            await showSourcePreview(state.previewSourceRel, previewLine);
          }
        }
      } catch (_) {}
    };
  }

  // Preview iframe message bridge (WYSIWYG edits + keyboard navigation)
  window.addEventListener('message', async (ev) => {
    const msg = ev.data;
    if (!msg) return;

    if (msg.type === 'aimake:nav') {
      if (msg.action === 'prev') {
        focusSlideInFrame(state.activeSlideIndex - 1);
      } else if (msg.action === 'next') {
        focusSlideInFrame(state.activeSlideIndex + 1);
      } else if (msg.action === 'escape') {
        closeAllModals();
        closeAllDrawers();
        closeAllPopovers();
        const stageWrap = document.querySelector('.stage-wrap');
        if (stageWrap && stageWrap.classList.contains('fullscreen-mode')) {
          stageWrap.classList.remove('fullscreen-mode');
        }
      } else if (msg.action === 'fullscreen') {
        toggleFullscreenStage();
      }
      return;
    }

    if (msg.type !== 'aimake:edit') return;
    try {
      await apiJson('/api/edit', {
        method: 'POST',
        body: JSON.stringify({
          slideIndex: msg.slideIndex,
          field: msg.field,
          value: msg.value,
        }),
      });
      await refreshState(false);
      showToast('已保存第 ' + (Number(msg.slideIndex || 0) + 1) + ' 页的文字微调');
    } catch (err) {
      showToast('保存失败：' + err.message);
    }
  });

  // Command Palette (⌘K)
  function getCommands() {
    return [
      { label: '打开灵感雷达', kbd: 'RADAR', run: openRadar },
      { label: '浏览 36 套视觉风格画廊 · 一键做同款', kbd: 'G', run: () => { switchGalleryTab('templates'); openDrawer('drawer-gallery', 'stage'); } },
      { label: '打开科技样稿', kbd: '', run: openSampleGallery },
      { label: '协同创作（选择终端或图形工具）', kbd: 'A', run: () => openAiLauncher() },
      { label: '新建创作作品', kbd: '⌘N', run: () => { openModal('modal-new-deck'); setTimeout(() => $('new-deck-title').focus(), 20); } },
      { label: '多模态导出（公众号 / 高清图 / PDF / PPTX / 口播 MP4）', kbd: 'E', run: () => openDrawer('drawer-export', 'deliver') },
      { label: '一键去 AI 味精修（四语种 Humanizer）', kbd: 'H', run: () => { openPolishTab('humanize'); openDrawer('drawer-polish', 'stage'); } },
      { label: '采集素材到工作区知识库（① 素材入库）', kbd: 'I', run: () => { openPolishTab('intake'); openDrawer('drawer-polish', 'intake'); } },
      { label: '编辑 Markdown 源码 (.deck.md)', kbd: '⌘E', run: openSourceEditor },
      { label: '插件 · 创作技能与 AI 工具接入', kbd: 'S', run: openPlugins },
      { label: '新建端到端创作工作区', kbd: 'W', run: () => openModal('modal-new-workspace') },
      { label: '外观：跟随系统', kbd: '系统', run: () => { applyAppearance('system'); showToast('外观已设为跟随系统'); } },
      { label: '外观：浅色', kbd: '浅色', run: () => { applyAppearance('light'); showToast('已切换为浅色模式'); } },
      { label: '外观：深色', kbd: '深色', run: () => { applyAppearance('dark'); showToast('已切换为深色模式'); } },
      { label: '收起 / 展开左侧工作区栏', kbd: '⌘\\\\', run: () => toggleSidebar() },
    ];
  }

  function renderCmdk(query) {
    const list = $('cmdk-list');
    if (!list) return;
    const q = (query || '').trim().toLowerCase();
    const cmds = getCommands().filter((c) => !q || c.label.toLowerCase().includes(q));
    list.innerHTML = cmds
      .map((c, idx) => (
        '<button class="cmdk-item' + (idx === 0 ? ' focused' : '') + '" data-cmd-idx="' + idx + '">' +
        '<span>' + esc(c.label) + '</span>' +
        '<span class="cmdk-kbd">' + esc(c.kbd) + '</span>' +
        '</button>'
      ))
      .join('') || '<p class="nav-empty" role="status">没有匹配的命令。换个关键词试试。</p>';
    list._cmds = cmds;
  }

  function openCmdk() {
    openModal('modal-cmdk');
    const input = $('cmdk-input');
    if (input) {
      input.value = '';
      renderCmdk('');
      setTimeout(() => input.focus(), 20);
    }
  }

  ${EXPORT_SOURCE_SCRIPT}

  function openSourceEditor() {
    if ($('drawer-export').classList.contains('open') && editPreviewSource) {
      void editPreviewSource();
      return;
    }
    openActiveManuscript();
  }

  function openActiveManuscript() {
    if (!state.workspaceDir || workspaceTransition) return;
    if (!state.deck) { $('btn-new-deck').click(); return; }
    openPolishTab('source');
    openDrawer('drawer-polish', 'author', document.activeElement, markdownEditor);
  }

  function openPolishTab(tab) {
    document.querySelectorAll('[data-polish-tab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-polish-tab') === tab);
    });
    ['humanize', 'intake', 'source', 'wiki', 'images', 'example'].forEach((name) => {
      const panel = $('polish-panel-' + name);
      if (panel) panel.style.display = name === tab ? 'block' : 'none';
    });
    if (tab === 'images') renderWorkspaceImage();
    const titles = { example: '两条示例来源', images: '图片素材', humanize: '文字精修', intake: '添加素材', source: '源码编辑器', wiki: '资料库' };
    $('polish-drawer-title').textContent = titles[tab];
    if (tab === 'wiki' && !state.previewSourceRel && state.workspace?.wikiPages?.length) {
      showSourcePreview('wiki/index.md');
    }
  }

  function exportFormatLabel(format) {
    if (format === 'edit-list') return '剪辑表';
    return format === 'wechat' || format === 'wechat.html' ? '公众号 HTML' : format.toUpperCase();
  }

  function previewExportItem(rel, format, title, meta, fileUrl, sidecars) {
    const stage = $('export-preview-stage');
    const previous = stage.querySelector('video');
    if (previous && managedVideoCaptions.has(previous)) {
      previous.pause();
      clearVideoCaptions(previous);
    }
    const url = esc(fileUrl || state.media.find(item => item.rel === rel)?.url || '/api/media/file?rel=' + encodeURIComponent(rel));
    const fileName = title || rel.split('/').pop();
    const sibling = rel.slice(0, rel.lastIndexOf('/') + 1) + 'edit-list.json';
    const editList = format === 'mp4' && state.media.find(item => item.rel === sibling && item.format === 'edit-list');
    let media = '';
    if (format === 'mp4') {
      media = '<video controls preload="metadata" src="' + url + '"></video>';
    } else if (format === 'wav') {
      media = '<audio controls preload="metadata" style="width:100%" src="' + url + '"></audio>';
    } else if (format === 'png') {
      media = '<img src="' + url + '" alt="' + esc(fileName) + '" />';
    }
    const project = mediaProjectId(rel);
    const inline = ['html', 'wechat', 'wechat.html', 'pdf'].includes(format);
    const actionUrl = inline ? url : url + '&amp;download=1';
    stage.innerHTML = '<div class="export-preview-card">' +
      '<strong>' + esc(fileName) + '</strong>' +
      '<span class="delivery-note">' + esc(exportFormatLabel(format) + (meta ? ' · ' + meta : '')) + '</span>' +
      media + (project && format === 'mp4' ? '${VIDEO_CAPTION_CONTROL}' : '') +
      '<a href="' + actionUrl + '" target="_blank" rel="noopener" class="btn btn-sm">' +
      (inline ? '打开文件' : format === 'wav' ? '下载配音 WAV' : '下载文件') + '</a>' +
      (format === 'mp4' && sidecars?.audioUrl ? '<a class="btn btn-sm" download href="' + esc(sidecars.audioUrl) + '&amp;download=1">下载配音 WAV</a>' : '') +
      (project ? '<button type="button" class="btn btn-sm btn-primary" data-edit-video>编辑字幕与片段</button>' : '') +
      (editList ? '<a class="btn btn-sm" download href="' + esc(editList.url) + '&amp;download=1">可编辑剪辑表</a>' : '') +
      (sidecars?.srtUrl ? '<a class="btn btn-sm" download href="' + esc(sidecars.srtUrl) + '&amp;download=1">下载字幕 SRT</a>' : '') + '</div>';
    const cutPlayer = stage.querySelector('video');
    if (project && cutPlayer) setVideoCaptions(cutPlayer, cutPlayer.src, 'cut');
    stage.querySelector('[data-edit-video]')?.addEventListener('click', event => openVideoEditor(project, event.currentTarget));
    if (project) editPreviewSource = () => openVideoEditor(project, stage.querySelector('[data-edit-video]'));
    else mountExportSource(stage, rel);
    stage.querySelector('img, video, audio')?.addEventListener('error', (event) => {
      const message = document.createElement('p');
      message.className = 'delivery-note';
      message.textContent = '预览加载失败。';
      event.currentTarget.replaceWith(message);
    }, { once: true });
  }

  function triggerButtonFeedback(btn, tempHtml, duration = 2200) {
    if (!btn) return;
    const restoreHtml = btn.dataset.origHtml || btn.innerHTML;
    btn.innerHTML = tempHtml;
    btn.classList.add('btn-success-anim');
    btn.classList.remove('btn-loading-anim');
    btn.disabled = true;
    setTimeout(() => {
      btn.innerHTML = restoreHtml;
      btn.classList.remove('btn-success-anim');
      btn.classList.remove('btn-loading-anim');
      btn.disabled = false;
      delete btn.dataset.origHtml;
    }, duration);
  }

  async function copyWeChatRichText(button) {
    if (button.disabled) return;
    const original = button.innerHTML;
    const epoch = workspaceEpoch;
    const deck = state.activeDeckRel;
    button.dataset.origHtml = original;
    button.disabled = true;
    button.textContent = '正在排版…';
    let copied = false;
    try {
      if (navigator.clipboard?.write && window.ClipboardItem) {
        const html = apiJson('/api/wechat').then(result => result.html);
        // Construct the item while the click still grants clipboard access in WebKit.
        const item = new ClipboardItem({
          'text/html': html.then(text => new Blob([text], { type: 'text/html' })),
          'text/plain': html.then(text => new Blob([
            new DOMParser().parseFromString(text, 'text/html').body.textContent,
          ], { type: 'text/plain' })),
        });
        await navigator.clipboard.write([item]);
        copied = true;
      }
    } catch (_) {
      // A denied clipboard still permits a local HTML handoff.
    }
    try {
      if (epoch !== workspaceEpoch || deck !== state.activeDeckRel) return;
      const file = await runExport('wechat');
      if (copied) {
        triggerButtonFeedback(button, '${lucideIcon('check', 'ic ic-sm')} 已复制富文本');
        showToast(file ? '公众号富文本已复制，HTML 已保存在工作区。' : '公众号富文本已复制，本地文件导出失败。');
      } else if (file) {
        showToast('剪贴板未写入。请打开公众号 HTML 文件，从页面复制正文。');
      }
    } finally {
      if (!button.classList.contains('btn-success-anim')) {
        button.innerHTML = original;
        button.disabled = false;
        delete button.dataset.origHtml;
      }
    }
  }

  let exportRequest = 0;
  async function runExport(format, narrate) {
    const request = ++exportRequest;
    const epoch = workspaceEpoch;
    try { await initialWorkspaceState; }
    catch (error) { showToast('无法读取作品：' + error.message); return; }
    if (epoch !== workspaceEpoch || !state.activeDeckRel) return;
    const project = state.workspaceDir;
    const manuscript = state.activeDeckRel;
    const current = () => epoch === workspaceEpoch && project === state.workspaceDir && manuscript === state.activeDeckRel;

    let activeBtn = null;
    if (format === 'mp4' && narrate) {
      activeBtn = $('btn-export-mp4-narrated');
    } else {
      const btnMap = {
        html: $('btn-export-html'),
        png: $('btn-export-png'),
        pdf: $('btn-export-pdf'),
        pptx: $('btn-export-pptx'),
        mp4: $('btn-export-mp4'),
        wav: $('btn-export-wav'),
      };
      activeBtn = btnMap[format];
    }
    const origHtml = activeBtn ? (activeBtn.dataset.origHtml || activeBtn.innerHTML) : null;
    if (activeBtn) {
      activeBtn.dataset.origHtml = origHtml;
      activeBtn.innerHTML = '${lucideIcon('loader', 'ic ic-sm spin')} 正在生成…';
      activeBtn.classList.add('btn-loading-anim');
      activeBtn.disabled = true;
    }
    showToast('正在生成 ' + format.toUpperCase() + ' 成品…');
    try {
      const fps = Number(($('export-fps') && $('export-fps').value) || 24);
      const secondsPerSlide = Number(($('export-sps') && $('export-sps').value) || 2);
      const res = await apiJson('/api/export', {
        method: 'POST',
        body: JSON.stringify({ format, fps, secondsPerSlide, narrate, workspaceDir: project, deckRel: manuscript }),
      });
      const relative = res.fileUrl && new URL(res.fileUrl, location.origin).searchParams.get('rel');
      if (!relative) throw new Error('没有收到成品文件地址，请检查导出目录');
      if (current() && request === exportRequest) previewExportItem(relative, format, null, null, res.fileUrl, res);
      if (current()) {
        apiJson('/api/media').then(media => {
          if (!current() || request !== exportRequest) return;
          state.media = media.items || [];
          state.exportBaseDir = media.exportBaseDir || state.exportBaseDir;
          renderSidebar();
        }).catch(() => {});
      }
      if (activeBtn) {
        activeBtn.classList.remove('btn-loading-anim');
        triggerButtonFeedback(activeBtn, '${lucideIcon('check', 'ic ic-sm')} 导出成功 ✓');
      }
      if (current() && request === exportRequest) showToast('导出完成：已归档至工作区 exports/（' + res.artifacts.length + ' 个文件）');
      return res;
    } catch (err) {
      if (activeBtn) {
        activeBtn.classList.remove('btn-loading-anim');
        if (origHtml) activeBtn.innerHTML = origHtml;
        activeBtn.disabled = false;
        delete activeBtn.dataset.origHtml;
      }
      if (current() && request === exportRequest) showToast('导出失败：' + err.message);
    }
  }

  async function checkCapCutStatus() {
    const badge = $('capcut-install-badge');
    const doctorBadge = $('export-doctor-badge');
    const source = state.activeDeckRel;
    const epoch = workspaceEpoch;
    try {
      const res = await apiJson('/api/export/doctor');
      if (epoch !== workspaceEpoch || state.activeDeckRel !== source) return;
      if (res && res.ok) {
        const voice = res.systemVoice;
        $('system-voice-status').textContent = voice?.ready ? '本机声音 · ' + voice.voice : voice?.hint || '系统声音不可用。';
        for (const id of ['btn-export-wav', 'btn-export-mp4-narrated']) {
          const button = $(id);
          if (!button.dataset.origHtml) button.disabled = !voice?.ready || (id === 'btn-export-mp4-narrated' && !(res.browser.ready && res.ffmpeg.ready));
        }
        if (badge) {
          if (res.capcut && res.capcut.ready) {
            badge.textContent = '已就绪 · ' + res.capcut.appName;
          } else {
            badge.textContent = '支持导出工程目录';
          }
        }
        if (doctorBadge) {
          const allReady = res.browser.ready && res.ffmpeg.ready;
          if (allReady) {
            doctorBadge.textContent = '导出环境就绪';
          } else {
            doctorBadge.textContent = res.browser.ready ? '图片和文档可导出' : '部分格式需配置组件';
          }
        }
        return;
      }
    } catch (_) {
      if (epoch !== workspaceEpoch || state.activeDeckRel !== source) return;
      $('system-voice-status').textContent = '暂时无法检查系统声音，请重新打开交付面板。';
      if (doctorBadge) doctorBadge.textContent = '暂时无法检查导出环境';
    }

    if (!badge) return;
    try {
      const res = await apiJson('/api/export/capcut-status');
      if (res && res.installed) {
        badge.textContent = '已就绪 · ' + res.appName;
      } else {
        badge.textContent = '支持导出工程目录';
      }
    } catch (_) {
      badge.textContent = '支持导出工程目录';
    }
  }

  async function runCapCutExport(installLocal) {
    const btn = installLocal ? $('btn-export-capcut-inject') : $('btn-export-capcut-folder');
    const origHtml = btn ? btn.innerHTML : null;
    if (btn) {
      btn.innerHTML = '${lucideIcon('loader', 'ic ic-sm spin')} 正在构建工程…';
      btn.classList.add('btn-loading-anim');
    }
    showToast(installLocal ? '正在构建并注入剪映 / CapCut 草稿箱…' : '正在构建剪映工程目录…');
    try {
      const res = await apiJson('/api/export', {
        method: 'POST',
        body: JSON.stringify({ format: 'capcut', installLocal }),
      });
      await refreshWorkspaceAndEcosystem();
      if (btn) {
        btn.classList.remove('btn-loading-anim');
        triggerButtonFeedback(btn, '${lucideIcon('check', 'ic ic-sm')} ' + (res.installedLocal ? '已注入剪映草稿 ✓' : '工程已就绪 ✓'));
      }
      if (res.installedLocal) {
        showToast('✅ 剪映工程已注入！打开剪映即可在首屏草稿列表中看到，点击即可二次微调。');
      } else {
        showToast('草稿工程构建完成：已保存至 exports/capcut-draft/（' + ((res.artifacts && res.artifacts.length) || 3) + ' 个文件）');
      }
    } catch (err) {
      if (btn) {
        btn.classList.remove('btn-loading-anim');
        if (origHtml) btn.innerHTML = origHtml;
      }
      showToast('剪映工程导出失败：' + err.message);
    }
  }

  // Topbar & Sidebar Triggers
  $('btn-toggle-sidebar').addEventListener('click', () => {
    toggleSidebar();
  });
  $('btn-workspace-switcher').addEventListener('click', (event) => {
    event.stopPropagation();
    togglePopover('popover-workspace', event.detail === 0);
  });
  let aiLauncherTrigger;
  async function openAiLauncher({goal, recipeId, scope} = {}) {
    const trigger = document.activeElement;
    if (workspaceTransition) await workspaceTransition;
    if (!state.workspaceDir) await initialWorkspaceState;
    aiLauncherTrigger = trigger;
    closeSettings(false);
    closeAllPopovers();
    clearAiHandoff();
    state.selectedRecipeId = recipeId || '';
    state.aiTaskScope = scope || (goal && !recipeId ? 'workspace' : undefined);
    if (!goal && !recipeId && !state.activeDeckRel) state.aiTaskScope = 'creative';
    $('ai-custom-goal').value = state.aiTaskScope === 'creative' ? state.creativeDraft?.value || '' : goal || '';
    renderAgentsPopover();
    togglePopover('popover-ai');
    $('btn-open-ai').setAttribute('aria-expanded', 'true');
    (state.aiTaskScope === 'creative' ? $('ai-custom-goal') : $('ai-host')).focus();
  }
  $('btn-open-ai').addEventListener('click', (event) => {
    event.stopPropagation();
    if ($('popover-ai').classList.contains('open')) closeAllPopovers();
    else openAiLauncher();
  });
  const btnPopChat = $('btn-popover-open-chat');
  if (btnPopChat) {
    btnPopChat.addEventListener('click', () => {
      const host = state.selectedHost;
      if (!['agy', 'claude', 'codebuddy', 'codex', 'opencode'].includes(host)) {
        $('ai-handoff-status').textContent = '这个工具使用外部会话。可以复制任务后在工具中继续，或选择支持工坊内对话的 CLI。';
        $('btn-copy-ai-prompt').focus();
        return;
      }
      if (state.isSendingChat) {
        $('ai-handoff-status').textContent = '工坊内的对话正在处理上一条消息。';
        return;
      }
      const backend = 'cli:' + host;
      chatBackendSelections.set(state.workspaceDir, backend);
      const selector = $('chat-mode-selector');
      if (![...selector.options].some(option => option.value === backend)) {
        selector.add(new Option('本机 ' + host, backend));
      }
      selector.value = backend;
      const goal = $('ai-custom-goal').value;
      creativeChat = state.aiTaskScope === 'creative' || state.aiTaskScope === 'workspace';
      syncChatScope();
      if (goal.trim()) $('chat-input').value = goal;
      closeAllPopovers();
      toggleChatPanel(true);
    });
  }
  $('btn-open-gallery').addEventListener('click', () => {
    closeSettings(false);
    switchGalleryTab('templates');
    openDrawer('drawer-gallery', 'stage');
  });
  $('btn-dock-style').addEventListener('click', () => {
    switchGalleryTab('templates');
    openDrawer('drawer-gallery', 'stage');
  });
  const btnSidebarRadar = $('btn-sidebar-radar');
  if (btnSidebarRadar) {
    btnSidebarRadar.addEventListener('click', openRadar);
  }
  function openSampleGallery() {
    switchGalleryTab('samples');
    openDrawer('drawer-gallery', 'stage');
  }
  $('btn-open-samples').addEventListener('click', openSampleGallery);
  $('btn-dock-locale').addEventListener('click', (e) => {
    e.stopPropagation();
    togglePopover('popover-locale');
  });
  $('btn-author-profile').addEventListener('click', () => openSettings('profile'));
  $('author-name').addEventListener('input', updateProfilePreview);
  $('btn-author-image').addEventListener('click', () => $('author-photo-file').click());
  $('btn-clear-avatar').addEventListener('click', () => {
    if (profileDraft) profileDraft.avatar = '';
    updateProfilePreview();
  });
  $('author-photo-file').addEventListener('change', async (event) => {
    const draft = profileDraft;
    const file = event.target.files[0];
    event.target.value = '';
    if (!draft || !file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      $('author-result').textContent = '请选择 10 MB 以内的 PNG、JPEG 或 WebP 图片。'; return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (draft !== profileDraft) return;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const edge = Math.min(img.width, img.height);
      canvas.getContext('2d').drawImage(img, (img.width-edge)/2, (img.height-edge)/2, edge, edge, 0, 0, 96, 96);
      draft.avatar = canvas.toDataURL('image/png');
      updateProfilePreview();
      $('author-result').textContent = '';
    } catch {
      $('author-result').textContent = '图片无法读取，请重新选择。';
    } finally { URL.revokeObjectURL(url); }
  });
  $('author-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const draft = profileDraft;
    if (!draft) return;
    const submit = $('btn-save-author');
    submit.disabled = true;
    try {
      const result = await apiJson('/api/workspace/author', { method: 'POST', body: JSON.stringify({
        workspaceDir: draft.workspace, previous: draft.previous, author: $('author-name').value,
        handle: $('author-handle').value, avatar: draft.avatar,
      }) });
      if (draft.workspace !== state.workspaceDir) return;
      state.workspace.brandKit = result.brandKit;
      renderSidebar();
      if (draft === profileDraft) {
        prepareAuthorForm();
        $('author-result').textContent = '作者资料已保存到此工作区。';
      }
    } catch (err) {
      if (draft === profileDraft) $('author-result').textContent = err.message;
    } finally { submit.disabled = false; }
  });

  $('btn-open-settings').addEventListener('click', () => {
    if ($('studio-settings').hidden) openSettings();
    else closeSettings();
  });
  $('btn-close-settings').addEventListener('click', () => closeSettings());
  $('btn-launcher-settings').addEventListener('click', () => openSettings('tools'));
  $('btn-settings-skills').addEventListener('click', () => $('btn-open-skills').click());
  $('settings-general').addEventListener('change', (event) => {
    if (event.target.name === 'studio-appearance') applyAppearance(event.target.value);
  });
  document.querySelector('.settings-nav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-settings-tab]');
    if (button) openSettings(button.dataset.settingsTab);
  });

  $('btn-open-polish').addEventListener('click', () => {
    openPolishTab('humanize');
    openDrawer('drawer-polish', 'stage');
  });
  $('btn-open-cmdk').addEventListener('click', openCmdk);
  $('btn-open-skills').addEventListener('click', openPlugins);
  $('drawer-plugins').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-plugin-view]');
    if (!tab) return;
    const view = tab.dataset.pluginView;
    document.querySelectorAll('[data-plugin-view]').forEach(button => {
      button.classList.toggle('active', button === tab);
      button.setAttribute('aria-pressed', String(button === tab));
    });
    $('plugins-skills-panel').hidden = view !== 'skills';
    $('plugins-hosts-panel').hidden = view !== 'hosts';
    $('plugin-feedback').textContent = '';
  });

  $('portfolio-category').addEventListener('change', (event) => {
    state.selectedCategory = event.target.value;
    renderSidebar();
  });

  function toggleContextView() {
    if ($('context-drawer').classList.contains('open')) {
      closeAllDrawers();
    } else {
      openDrawer('context-drawer', 'intake');
      refreshContextDrawer();
    }
  }

  $('btn-toggle-context-drawer').addEventListener('click', toggleContextView);
  $('btn-close-context-drawer').addEventListener('click', closeAllDrawers);

  $('drawer-wiki-list').addEventListener('click', (event) => {
    const link = event.target.closest('[data-citation-rel]');
    if (!link) return;
    openPolishTab('wiki');
    openDrawer('drawer-polish', 'intake');
    sourceTrail.length = 0;
    showSourcePreview(link.dataset.citationRel, Number(link.dataset.citationLine) || 0);
  });

  async function refreshContextDrawer() {
    const epoch = workspaceEpoch;
    const activeDeck = state.activeDeckRel;
    const wikiCount = $('drawer-wiki-count');
    const wikiList = $('drawer-wiki-list');
    const sourcesList = $('drawer-sources-list');

    try {
      const data = await apiJson('/api/wiki/overview');
      if (epoch !== workspaceEpoch || activeDeck !== state.activeDeckRel) return;
      const citations = data.citations;
      if (wikiCount) {
        if (!citations || (!citations.counts.verified && !citations.counts.unresolved && !citations.counts.stale)) {
          wikiCount.textContent = '暂无引用';
        } else {
          const parts = [];
          if (citations.counts.verified > 0) parts.push(citations.counts.verified + ' 条已核验');
          if (citations.counts.unresolved > 0) parts.push(citations.counts.unresolved + ' 条待核验');
          if (citations.counts.stale > 0) parts.push(citations.counts.stale + ' 条已失效');
          wikiCount.textContent = parts.join(' · ') || '0 条引用';
        }
      }

      if (wikiList) {
        if (!citations || !citations.slides || citations.slides.length === 0 || citations.slides.every(s => s.status === 'uncited')) {
          wikiList.innerHTML =
            '<p class="context-detail">在页的 Markdown 中添加 <code>cite:</code> 即可标注出处。</p>';
        } else {
          wikiList.innerHTML = citations.slides
            .filter(s => s.status !== 'uncited')
            .map(s => {
              const status = s.status === 'verified' ? '已核验' : s.status === 'stale' ? '已失效' : '待核验';
              const sourceDetail = s.matchedNodeTitle || s.reason || '';
              let action = '';
              if (s.reader?.rel) {
                action = '<button type="button" class="btn btn-xs" data-citation-rel="' + esc(s.reader.rel) +
                  '" data-citation-line="' + (s.reader.line || 0) + '">查看原文</button>';
              } else if (s.reader?.href) {
                action = '<a class="btn btn-xs" href="' + esc(s.reader.href) +
                  '" target="_blank" rel="noopener noreferrer">打开来源网页</a>';
              }
              return (
                '<div class="context-card">' +
                '<div class="context-card-heading">' +
                '<span class="context-card-title">第 ' + (s.slideIndex + 1) + ' 页 · ' + esc(s.slideTitle || '未命名') + '</span>' +
                '<span class="context-detail">' + status + '</span>' +
                '</div>' +
                '<span class="context-card-desc">' + esc(s.cite || '') + '</span>' +
                (sourceDetail ? '<span class="context-detail">' + esc(sourceDetail) + '</span>' : '') + action +
                '</div>'
              );
            })
            .join('');
        }
      }

      if (sourcesList && state.radar && state.radar.length > 0) {
        sourcesList.innerHTML = state.radar.slice(0, 4).map(r => {
          return (
            '<div class="context-card">' +
            '<span class="context-card-title">' + esc(r.title) + '</span>' +
            '<span class="context-card-desc">' + esc(r.summary || r.desc || '') + '</span>' +
            '<span class="context-card-meta"><span>' + esc(r.source || '前沿情报') + '</span><span>·</span><span>' + esc(r.time || '最新') + '</span></span>' +
            '</div>'
          );
        }).join('');
      } else if (sourcesList) {
        sourcesList.innerHTML = '<p class="context-detail">暂无近期消息。</p>';
      }
    } catch (_) {
      if (wikiCount) wikiCount.textContent = '暂时无法读取引用';
    }
  }

  $('drawer-backdrop').addEventListener('click', closeAllDrawers);
  document.querySelectorAll('[data-close-drawer]').forEach((b) => b.addEventListener('click', closeAllDrawers));
  document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeAllModals));
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  document.querySelectorAll('.popover').forEach((pop) => {
    pop.addEventListener('click', (e) => e.stopPropagation());
  });

  document.addEventListener('click', (e) => {
    if (
      !e.target.closest('.popover') &&
      !e.target.closest('.topbar-left') &&
      !e.target.closest('#btn-open-ai, [data-open-ai]') &&
      !e.target.closest('#btn-dock-locale') &&
      !e.target.closest('#btn-dock-aspect')
    ) {
      closeAllPopovers();
    }
  });

  // Closed-Loop Stepper
  document.querySelectorAll('.loop-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = btn.getAttribute('data-loop-step');
      closeSettings(false);
      if (step === 'intake') {
        openPolishTab('wiki');
        openDrawer('drawer-polish', 'intake');
      } else if (step === 'author') {
        openSourceEditor();
      } else if (step === 'stage') {
        closeAllDrawers();
        closeAllPopovers();
        setActiveLoopStep('stage');
      } else if (step === 'deliver') {
        openDrawer('drawer-export', 'deliver');
      }
    });
  });

  // Tactile Stage Slide Operations (+ 加页 / 复制 / 删除)
  $('slide-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-slide]');
    if (!btn) return;
    focusSlideInFrame(Number(btn.getAttribute('data-jump-slide')));
  });

  $('btn-add-slide').addEventListener('click', async () => {
    try {
      const res = await apiJson('/api/slides/add', {
        method: 'POST',
        body: JSON.stringify({ afterIndex: state.activeSlideIndex }),
      });
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      setTimeout(() => focusSlideInFrame(res.slideIndex), 250);
      showToast('已新增第 ' + (res.slideIndex + 1) + ' 页，点击文字即可直接改写');
    } catch (err) {
      showToast('新增页面失败：' + err.message);
    }
  });

  $('btn-dup-slide').addEventListener('click', async () => {
    try {
      const res = await apiJson('/api/slides/duplicate', {
        method: 'POST',
        body: JSON.stringify({ slideIndex: state.activeSlideIndex }),
      });
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      setTimeout(() => focusSlideInFrame(res.slideIndex), 250);
      showToast('已复制当前页为第 ' + (res.slideIndex + 1) + ' 页');
    } catch (err) {
      showToast('复制失败：' + err.message);
    }
  });

  $('btn-del-slide').addEventListener('click', async () => {
    try {
      const res = await apiJson('/api/slides/delete', {
        method: 'POST',
        body: JSON.stringify({ slideIndex: state.activeSlideIndex }),
      });
      state.activeSlideIndex = res.slideIndex;
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      showToast('已删除该页（剩余 ' + res.slideCount + ' 页）');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Prev / Next slide navigation in dock
  const btnPrev = $('btn-prev-slide');
  if (btnPrev) btnPrev.addEventListener('click', () => focusSlideInFrame(state.activeSlideIndex - 1));
  const btnNext = $('btn-next-slide');
  if (btnNext) btnNext.addEventListener('click', () => focusSlideInFrame(state.activeSlideIndex + 1));

  // Aspect Ratio Popover
  const btnAspect = $('btn-dock-aspect');
  if (btnAspect) {
    btnAspect.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePopover('popover-aspect');
    });
  }

  const popoverAspect = $('popover-aspect');
  if (popoverAspect) {
    popoverAspect.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-pick-aspect]');
      if (!btn) return;
      const aspect = btn.getAttribute('data-pick-aspect');
      try {
        await apiJson('/api/stage/aspect', {
          method: 'POST',
          body: JSON.stringify({ aspect }),
        });
        const aspectLabel = $('active-aspect-label');
        if (aspectLabel) aspectLabel.textContent = aspect;
        closeAllPopovers();
        await refreshState(true);
        showToast('画布画幅已切换为 ' + aspect);
      } catch (err) {
        showToast('切换画幅比例失败: ' + err.message);
      }
    });
  }

  // Zoom mode toggle (fit <-> 100%)
  const btnDockZoom = $('btn-dock-zoom');
  if (btnDockZoom) {
    btnDockZoom.addEventListener('click', () => {
      state.zoomMode = state.zoomMode === 'fit' ? '1' : 'fit';
      btnDockZoom.textContent = state.zoomMode === 'fit' ? '自适应' : '100%';
      const frame = $('preview-frame');
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ type: 'aimake:zoom', mode: state.zoomMode }, '*');
      }
    });
  }

  // Fullscreen presentation
  const btnFullscreen = $('btn-dock-fullscreen');
  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', toggleFullscreenStage);
  }
  function toggleFullscreenStage() {
    const stageWrap = document.querySelector('.stage-wrap');
    if (!stageWrap) return;
    stageWrap.classList.toggle('fullscreen-mode');
    const isFull = stageWrap.classList.contains('fullscreen-mode');
    showToast(isFull ? '进入全屏演示模式（按 F 或 ESC 退出）' : '已退出全屏');
  }

  // =======================================================================
  // IN-STUDIO AI CHAT CO-PILOT ("1+1" Real AI API / CLI + Disk Rollback)
  // =======================================================================
  function syncChatScope() {
    const creative = creativeChat || !state.activeDeckRel;
    const key = JSON.stringify([state.workspaceDir, creative ? null : state.activeDeckRel]);
    if (activeChatSession?.key !== key) {
      const list = $('chat-messages-list');
      const input = $('chat-input');
      if (activeChatSession) {
        activeChatSession.nodes = [...list.childNodes];
        activeChatSession.draft = input.value;
      }
      activeChatSession = chatSessions.get(key) || { key, history: [], draft: '' };
      chatSessions.set(key, activeChatSession);
      if (activeChatSession.nodes) list.replaceChildren(...activeChatSession.nodes);
      else list.innerHTML = defaultChatMessages;
      input.value = activeChatSession.draft;
    }
    $('chat-panel').classList.toggle('creative-chat', creative);
    $('chat-title-text').textContent = creative ? '创作对话' : '分镜助手';
    $('chat-input').placeholder = creative ? '写下你的创作想法…' : '输入创作指令…';
  }

  function toggleChatPanel(forceOpen) {
    const panel = $('chat-panel');
    if (!panel) return;
    if (typeof forceOpen === 'boolean') {
      panel.classList.toggle('collapsed', !forceOpen);
    } else {
      panel.classList.toggle('collapsed');
    }
    const isCollapsed = panel.classList.contains('collapsed');
    const btnToggle = $('btn-toggle-chat');
    if (btnToggle) btnToggle.setAttribute('aria-pressed', String(!isCollapsed));
    if (!isCollapsed) {
      const chatInput = $('chat-input');
      if (chatInput) setTimeout(() => chatInput.focus(), 150);
    }
  }

  function syncPreferences(resetDelivery = false) {
    const lang = studioPreferences.radarLanguage === 'all' ? 'all' : 'zh-CN';
    const fps = ['24', '30', '60'].includes(studioPreferences.videoFps) ? studioPreferences.videoFps : '24';
    const seconds = Math.min(15, Math.max(1, Number(studioPreferences.videoSeconds) || 2));
    $('settings-radar-language').value = lang;
    $('radar-language').value = lang;
    $('settings-video-fps').value = fps;
    $('settings-video-seconds').value = seconds;
    if (resetDelivery) {
      $('export-fps').value = fps;
      $('export-sps').value = seconds;
    }
  }

  function setStudioPreference(key, value) {
    studioPreferences[key] = String(value);
    preferencesChanged = true;
    localStorage.setItem('aimake-preferences', JSON.stringify(studioPreferences));
    if (typeof window.__aimakeInvokeNative === 'function') {
      window.__aimakeInvokeNative('setStudioPreference', { key, value: studioPreferences[key] });
    }
  }

  function openSettings(section) {
    const page = $('studio-settings');
    const wasClosed = page.hidden;
    if (wasClosed) settingsReturnFocus = document.activeElement;
    settingsTab = section || settingsTab;
    closeAllModals();
    closeAllPopovers();
    page.hidden = false;
    $('btn-open-settings').setAttribute('aria-expanded', 'true');
    $('shell-body').classList.add('settings-open');
    document.querySelectorAll('[data-settings-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.settingsPanel !== settingsTab;
    });
    document.querySelectorAll('[data-settings-tab]').forEach((button) => {
      if (button.dataset.settingsTab === settingsTab) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    if (settingsTab === 'profile') prepareAuthorForm();
    if (settingsTab === 'sources') refreshFeedSettings();
    if (wasClosed) document.querySelector('[data-settings-tab][aria-current="true"]')?.focus();
  }

  function closeSettings(restoreFocus = true) {
    if ($('studio-settings').hidden) return;
    $('studio-settings').hidden = true;
    $('btn-open-settings').setAttribute('aria-expanded', 'false');
    $('shell-body').classList.remove('settings-open');
    if (!restoreFocus) return;
    if (settingsReturnFocus?.isConnected) settingsReturnFocus.focus();
    else $('btn-open-settings').focus();
  }

  function openChatSettings(forceOpen = true) {
    if (forceOpen) openSettings('models');
    else closeSettings();
  }

  async function refreshFeedSettings() {
    const epoch = workspaceEpoch;
    const list = $('settings-feed-list');
    list.textContent = '正在读取订阅…';
    try {
      const { subscriptions } = await apiJson('/api/radar/feeds');
      if (epoch !== workspaceEpoch) return;
      list.innerHTML = (subscriptions || []).map((feed) =>
        '<div class="settings-feed-row"><div><strong>' + esc(feed.name) + '</strong><p class="settings-description">' +
        esc(feed.intervalMinutes) + ' 分钟 · ' + (feed.lastError ? esc(feed.lastError) :
          feed.lastSuccessAt ? '上次更新 ' + esc(new Date(feed.lastSuccessAt).toLocaleString()) : '等待首次更新') +
        '</p></div><button class="btn btn-sm" type="button" data-refresh-subscription="' + esc(feed.id) + '">刷新</button></div>'
      ).join('') || '暂无订阅';
    } catch (error) {
      if (epoch === workspaceEpoch) list.textContent = '读取订阅失败：' + error.message;
    }
  }

  $('settings-feed-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const url = $('settings-feed-url').value.trim();
    if (!/^https?:\\/\\//i.test(url)) {
      showToast('请输入 HTTP 或 HTTPS 订阅地址');
      return;
    }
    try {
      await apiJson('/api/radar/feeds/subscribe', { method: 'POST', body: JSON.stringify({
        name: $('settings-feed-name').value.trim(),
        url,
        intervalMinutes: Number($('settings-feed-interval').value),
      }) });
      form.reset();
      await refreshFeedSettings();
      showToast('已添加工作区订阅');
    } catch (error) {
      showToast('添加订阅失败：' + error.message);
    }
  });

  $('settings-feed-list').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-refresh-subscription]');
    if (!button) return;
    button.disabled = true;
    try {
      const { result } = await apiJson('/api/radar/feeds/refresh', { method: 'POST', body: JSON.stringify({
        subId: button.dataset.refreshSubscription,
      }) });
      await refreshFeedSettings();
      showToast(result?.success ? '订阅已刷新' : (result?.error || '订阅刷新失败'));
    } catch (error) {
      showToast('订阅刷新失败：' + error.message);
    } finally {
      button.disabled = false;
    }
  });

  $('settings-radar-language').addEventListener('change', (event) => {
    setStudioPreference('radarLanguage', event.target.value);
    syncPreferences();
  });
  $('settings-video-fps').addEventListener('change', (event) => {
    setStudioPreference('videoFps', event.target.value);
    syncPreferences(true);
  });
  $('settings-video-seconds').addEventListener('change', (event) => {
    setStudioPreference('videoSeconds', Math.min(15, Math.max(1, Math.round(Number(event.target.value) || 2))));
    syncPreferences(true);
  });
  $('chat-settings-box').addEventListener('input', () => { modelFormDirty = true; });

  async function loadChatConfig() {
    const epoch = workspaceEpoch;
    try {
      const cfg = await apiJson('/api/chat/config');
      if (epoch !== workspaceEpoch) return;
      state.chatConfig = cfg;

      const select = $('chat-mode-selector');
      if (select) {
        const opts = [];
        opts.push(
          '<option value="auto">自动（' + esc(cfg.activeSummary || '未配置') + '）</option>'
        );
        if (cfg.api && cfg.api.model) {
          opts.push(
            '<option value="api">直连 API · ' + esc(cfg.api.model) + '</option>'
          );
        }
        (cfg.detectedClis || []).forEach((cli) => {
          opts.push(
            '<option value="cli:' + esc(cli.id) + '">本机 ' + esc(cli.label) + '</option>'
          );
        });
        opts.push('<option value="offline">离线快捷工具（去AI味 / 骨架）</option>');
        select.innerHTML = opts.join('');

        const desired = chatBackendSelections.get(state.workspaceDir) || cfg.preferredBackend || 'auto';
        if (desired.startsWith('cli:') && ![...select.options].some(option => option.value === desired)) {
          select.add(new Option('本机 ' + desired.slice(4) + ' · 未检测到', desired));
        }
        const hasOption = Array.from(select.options).some((o) => o.value === desired);
        select.value = hasOption ? desired : 'auto';
      }

      if (cfg.api && !modelFormDirty) {
        if ($('cfg-ai-baseurl')) $('cfg-ai-baseurl').value = cfg.api.baseUrl || '';
        if ($('cfg-ai-model')) $('cfg-ai-model').value = cfg.api.model || '';
        const keyInput = $('cfg-ai-apikey');
        if (keyInput) {
          keyInput.value = '';
          keyInput.placeholder = cfg.api.hasApiKey
            ? '已保存 (' + cfg.api.apiKeyMasked + ')，留空保持不变'
            : 'API Key（sk-...，本地 Ollama 可留空）';
        }
      }
      const statusEl = $('cfg-ai-status');
      if (statusEl) {
        statusEl.textContent = cfg.activeSummary || '未配置';
        statusEl.style.color =
          (cfg.api && cfg.api.hasApiKey) || (cfg.detectedClis && cfg.detectedClis.length > 0)
            ? 'var(--live)'
            : 'var(--ink-muted)';
      }
    } catch (_) {
      if (epoch === workspaceEpoch) $('cfg-ai-status').textContent = '模型设置读取失败';
    }
  }

  const btnToggleChat = $('btn-toggle-chat');
  if (btnToggleChat) btnToggleChat.addEventListener('click', () => toggleChatPanel());
  const btnCloseChat = $('btn-close-chat');
  if (btnCloseChat) btnCloseChat.addEventListener('click', () => toggleChatPanel(false));
  const btnChatSettings = $('btn-chat-settings');
  if (btnChatSettings) btnChatSettings.addEventListener('click', () => openChatSettings());

  const presetRow = $('chat-preset-row');
  if (presetRow) {
    presetRow.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-ai-preset]');
      if (!pill || !state.chatConfig || !state.chatConfig.presets) return;
      const pid = pill.getAttribute('data-ai-preset');
      const preset = state.chatConfig.presets.find((p) => p.id === pid);
      if (!preset) return;
      modelFormDirty = true;
      if ($('cfg-ai-baseurl')) $('cfg-ai-baseurl').value = preset.baseUrl;
      if ($('cfg-ai-model')) $('cfg-ai-model').value = preset.defaultModel;
      document.querySelectorAll('.chat-preset-pill').forEach((el) => {
        el.classList.toggle('active', el === pill);
      });
      if (preset.requiresKey && $('cfg-ai-apikey')) {
        $('cfg-ai-apikey').focus();
      }
    });
  }

  const btnSaveAiCfg = $('btn-save-ai-cfg');
  if (btnSaveAiCfg) {
    btnSaveAiCfg.addEventListener('click', async () => {
      const baseUrl = ($('cfg-ai-baseurl') && $('cfg-ai-baseurl').value.trim()) || '';
      const model = ($('cfg-ai-model') && $('cfg-ai-model').value.trim()) || '';
      const apiKey = ($('cfg-ai-apikey') && $('cfg-ai-apikey').value.trim()) || '';
      try {
        await apiJson('/api/chat/config', {
          method: 'POST',
          body: JSON.stringify({
            baseUrl,
            model,
            apiKey: apiKey || undefined,
            preferredBackend: baseUrl && model ? 'api' : 'auto',
          }),
        });
        modelFormDirty = false;
        chatBackendSelections.delete(state.workspaceDir);
        await loadChatConfig();
        if (settingsReturnFocus?.id === 'btn-chat-settings') closeSettings();
        showToast('模型配置已加密保存至当前工作区');
      } catch (err) {
        showToast('保存配置失败：' + err.message);
      }
    });
  }

  const btnClearAiCfg = $('btn-clear-ai-cfg');
  if (btnClearAiCfg) {
    btnClearAiCfg.addEventListener('click', async () => {
      try {
        await apiJson('/api/chat/config', {
          method: 'POST',
          body: JSON.stringify({ clearApiKey: true, preferredBackend: 'auto' }),
        });
        modelFormDirty = false;
        chatBackendSelections.delete(state.workspaceDir);
        await loadChatConfig();
        showToast('已清除保存的 API Key');
      } catch (err) {
        showToast('清除失败：' + err.message);
      }
    });
  }

  const btnClearChat = $('btn-chat-clear');
  if (btnClearChat) {
    btnClearChat.addEventListener('click', () => {
      if (activeChatSession) activeChatSession.history.length = 0;
      const list = $('chat-messages-list');
      if (list) {
        list.innerHTML =
          '<div class="chat-msg ai"><strong>已清空历史对话。</strong><p style="margin:4px 0 0;color:var(--ink-secondary);">输入新指令或点击快捷按钮继续创作。</p></div>';
      }
    });
  }

  // Quick Action Chips in Chat
  const quickPills = $('chat-quick-pills');
  if (quickPills) {
    quickPills.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-chat-intent]');
      if (!chip) return;
      const intent = chip.getAttribute('data-chat-intent');
      const label = chip.textContent.trim();
      sendChatMessage(label, intent);
    });
  }

  // Chat Send
  const btnSendChat = $('btn-chat-send');
  const chatInput = $('chat-input');
  $('chat-mode-selector').addEventListener('change', event => {
    chatBackendSelections.set(state.workspaceDir, event.currentTarget.value);
  });
  if (btnSendChat && chatInput) {
    btnSendChat.addEventListener('click', () => {
      const text = chatInput.value.trim();
      if (!text) return;
      sendChatMessage(text);
    });
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;
        sendChatMessage(text);
      }
    });
  }

  async function sendChatMessage(message, explicitIntent) {
    const list = $('chat-messages-list');
    if (!list || state.isSendingChat || !state.workspaceDir) return;
    const session = activeChatSession;
    const workspaceConversation = creativeChat || !state.activeDeckRel;
    const submittedText = chatInput && chatInput.value.trim() === message ? chatInput.value : null;
    state.isSendingChat = true;
    if (btnSendChat) btnSendChat.disabled = true;
    if (chatInput) chatInput.disabled = true;

    toggleChatPanel(true);
    const taskStartTime = Date.now();

    const userDiv = document.createElement('div');
    userDiv.className = 'chat-msg user';
    userDiv.textContent = message;
    list.appendChild(userDiv);

    const aiDiv = document.createElement('div');
    aiDiv.className = 'chat-msg ai';
    aiDiv.innerHTML =
      '<div class="chat-progressive-phases">' +
      '<span class="live-dot pulse"></span>' +
      '<span class="phase-text">' + (workspaceConversation ? '正在准备创作对话…' : '正在读取当前页与作品大纲…') + '</span>' +
      '</div>';
    list.appendChild(aiDiv);
    list.scrollTop = list.scrollHeight;

    const phaseTimer = setTimeout(() => {
      const p = aiDiv.querySelector('.phase-text');
      if (p) p.textContent = workspaceConversation ? '正在等待所选引擎回复…' : '正在调度创作引擎生成结构化内容…';
    }, 450);
    const phaseTimer2 = setTimeout(() => {
      const p = aiDiv.querySelector('.phase-text');
      if (p && !workspaceConversation) p.textContent = '正在编译分镜语法并精修排版…';
    }, 1100);

    const modeSelector = $('chat-mode-selector');
    const backend = (modeSelector && modeSelector.value) || 'auto';

    try {
      const res = await apiJson('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message,
          scope: workspaceConversation ? 'creative' : undefined,
          intent: explicitIntent,
          activeSlideIndex: state.activeSlideIndex,
          workspaceDir: state.workspaceDir,
          deckRel: state.activeDeckRel,
          backend,
          memoryRecord: workspaceConversation ? undefined : $('chat-memory').value || undefined,
          history: session.history.slice(-6),
        }),
      });
      clearTimeout(phaseTimer);
      clearTimeout(phaseTimer2);

      if (!res.needsAiSetup) {
        if (submittedText !== null) {
          if (session === activeChatSession && chatInput.value === submittedText) chatInput.value = '';
          else if (session.draft === submittedText) session.draft = '';
        }
        session.history.push({ role: 'user', content: message }, { role: 'assistant', content: res.changeSummary || res.message });
        if (session.history.length > 16) session.history.splice(0, session.history.length - 12);
      }

      // Progressive typing reveal of response text for natural responsive feel
      let baseHtml = '';
      if (res.engineUsed) {
        baseHtml += '<div class="chat-engine-tag">' + esc(res.engineUsed) + '</div>';
      }
      aiDiv.innerHTML = baseHtml + '<div class="chat-text-stream"><span class="typing-cursor"></span></div>';
      list.scrollTop = list.scrollHeight;

      const fullText = res.message || '';
      const textContainer = aiDiv.querySelector('.chat-text-stream');

      if (window.__E2E__ || navigator.webdriver) {
        if (textContainer) {
          textContainer.innerHTML = esc(fullText).replace(/\\n/g, '<br/>');
        }
      } else {
        await new Promise((resolve) => {
          let charIdx = 0;
          const step = Math.max(1, Math.floor(fullText.length / 28));
          const interval = setInterval(() => {
            charIdx += step;
            if (charIdx >= fullText.length) {
              clearInterval(interval);
              if (textContainer) {
                textContainer.innerHTML = esc(fullText).replace(/\\n/g, '<br/>');
              }
              resolve();
            } else {
              if (textContainer) {
                textContainer.innerHTML = esc(fullText.slice(0, charIdx)).replace(/\\n/g, '<br/>') + '<span class="typing-cursor"></span>';
              }
              list.scrollTop = list.scrollHeight;
            }
          }, 18);
        });
      }

      let aiExtraHtml = '';

      if (res.needsAiSetup) {
        aiExtraHtml +=
          '<div style="margin-top:8px;"><button type="button" class="btn btn-xs btn-primary" data-open-chat-settings="1">配置模型 Key / 选择 CLI</button></div>';
      }

      if (res.proposalId) {
        const diffRows = Array.isArray(res.diffLines) && res.diffLines.length > 0
          ? '<div class="chat-diff-lines">' +
            res.diffLines
              .map((line) => {
                const cls = line.startsWith('+')
                  ? 'chat-diff-line-add'
                  : line.startsWith('-')
                    ? 'chat-diff-line-del'
                    : '';
                return '<div class="' + cls + '">' + esc(line) + '</div>';
              })
              .join('') +
            '</div>'
          : '<div class="chat-diff-lines"><span style="color:var(--ink-muted);">~ 页面排版已调整</span></div>';

        const beforeText = res.beforeSlideMd || '(原焦点页无内容)';
        const afterText = res.afterSlideMd || '(AI 生成内容)';

        const sideBySideHtml =
          '<div class="chat-diff-side-by-side">' +
          '<div class="chat-diff-side-col before"><div class="chat-diff-col-head before">改动前 (Before)</div>' +
          esc(beforeText) +
          '</div>' +
          '<div class="chat-diff-side-col after"><div class="chat-diff-col-head after">改动后 (After)</div>' +
          esc(afterText) +
          '</div>' +
          '</div>';

        aiExtraHtml +=
          '<div class="chat-diff-card" data-diff-box="1" data-deck-rel="' + esc(res.deckRel) +
          '" data-workspace-dir="' + esc(res.workspaceDir) + '">' +
          '<div class="chat-diff-head">' +
          '<div class="chat-diff-title-wrap">' +
          '<span class="chat-diff-badge">AI 改稿对比</span>' +
          '<span class="chat-diff-text">' + esc(res.changeSummary) + '</span>' +
          '</div>' +
          '<div class="chat-diff-view-toggle">' +
          '<button type="button" class="chat-diff-tab active" data-diff-tab="inline">内联</button>' +
          '<button type="button" class="chat-diff-tab" data-diff-tab="side">并排</button>' +
          '</div>' +
          '</div>' +
          '<div class="chat-diff-body">' +
          '<div class="chat-diff-view-inline">' + diffRows + '</div>' +
          '<div class="chat-diff-view-side" style="display:none;">' + sideBySideHtml + '</div>' +
          '</div>' +
          '<div class="chat-diff-foot">' +
          '<div class="chat-diff-actions">' +
          '<button type="button" class="chat-apply-btn" data-apply-id="' + esc(res.proposalId) + '">应用改稿</button>' +
          '<button type="button" class="chat-revert-btn" data-discard-id="' + esc(res.proposalId) + '">放弃提案</button>' +
          '<button type="button" class="chat-revert-btn chat-rollback-btn" hidden>还原</button>' +
          '</div>' +
          '<span class="chat-status-pill" data-diff-status="1">待确认</span>' +
          '</div>' +
          '</div>';
      }

      if (res.suggestedActions && res.suggestedActions.length > 0) {
        aiExtraHtml +=
          '<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;">' +
          res.suggestedActions
            .map(
              (act) =>
                '<button class="chat-action-chip" style="font-size:10.5px;padding:2px 7px;" data-suggest-action="' +
                esc(act) +
                '">' +
                esc(act) +
                '</button>'
            )
            .join('') +
          '</div>';
      }

      const extraDiv = document.createElement('div');
      extraDiv.innerHTML = aiExtraHtml;
      aiDiv.appendChild(extraDiv);
      if (workspaceConversation && !res.needsAiSetup && !res.proposalId && fullText.trim()) {
        addCreativeReplyDraftAction(extraDiv, fullText, session);
      }
      list.scrollTop = list.scrollHeight;

      if (res.proposalId) showToast('改稿提案已生成');
    } catch (err) {
      clearTimeout(phaseTimer);
      clearTimeout(phaseTimer2);
      const elapsedSec = ((Date.now() - taskStartTime) / 1000).toFixed(1);
      aiDiv.innerHTML =
        '<div class="chat-fail-card" style="padding:10px 12px;background:rgba(220,38,38,0.06);border:1px solid rgba(220,38,38,0.2);border-radius:8px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<strong style="color:var(--hot);font-size:12px;">❌ 执行失败：' + esc(err.message) + '</strong>' +
        '<span style="font-size:11px;color:var(--ink-muted);font-family:Menlo,monospace;">耗时 ' + elapsedSec + 's</span>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
        '<button type="button" class="btn-chat-retry status-pill-tiny" style="cursor:pointer;padding:3px 8px;border:1px solid var(--border);border-radius:4px;background:var(--surface);font-size:11px;font-weight:600;" data-retry-msg="' + esc(message) + '" data-retry-intent="' + esc(explicitIntent || '') + '">↺ 原地重试</button>' +
        '<button type="button" class="btn-chat-restore status-pill-tiny" style="cursor:pointer;padding:3px 8px;border:1px solid var(--border);border-radius:4px;background:var(--surface);font-size:11px;font-weight:600;" data-restore-msg="' + esc(message) + '">✎ 编辑指令</button>' +
        '<button type="button" class="btn-chat-settings-trigger status-pill-tiny" style="cursor:pointer;padding:3px 8px;border:1px solid var(--border);border-radius:4px;background:var(--surface);font-size:11px;font-weight:600;">⚙️ 换引擎</button>' +
        '</div>' +
        '</div>';
      list.scrollTop = list.scrollHeight;
    } finally {
      state.isSendingChat = false;
      if (btnSendChat) btnSendChat.disabled = false;
      if (chatInput) {
        chatInput.disabled = false;
        if (session === activeChatSession) chatInput.focus();
      }
    }
  }

  // Rollback, Apply, Diff Toggle, Setup Trigger & Suggested Actions Listeners
  document.addEventListener('click', async (e) => {
    const retryBtn = e.target.closest('.btn-chat-retry');
    if (retryBtn) {
      const msg = retryBtn.getAttribute('data-retry-msg');
      const intent = retryBtn.getAttribute('data-retry-intent') || undefined;
      if (msg) sendChatMessage(msg, intent);
      return;
    }

    const restoreBtn = e.target.closest('.btn-chat-restore');
    if (restoreBtn) {
      const msg = restoreBtn.getAttribute('data-restore-msg');
      if (msg && chatInput) {
        chatInput.value = msg;
        chatInput.focus();
      }
      return;
    }

    const triggerSettingsBtn = e.target.closest('.btn-chat-settings-trigger');
    if (triggerSettingsBtn) {
      openChatSettings(true);
      return;
    }

    const diffTab = e.target.closest('[data-diff-tab]');
    if (diffTab) {
      const card = diffTab.closest('[data-diff-box]');
      if (card) {
        const mode = diffTab.getAttribute('data-diff-tab');
        card.querySelectorAll('.chat-diff-tab').forEach((t) => t.classList.toggle('active', t === diffTab));
        const inlineView = card.querySelector('.chat-diff-view-inline');
        const sideView = card.querySelector('.chat-diff-view-side');
        if (inlineView) inlineView.style.display = mode === 'inline' ? 'block' : 'none';
        if (sideView) sideView.style.display = mode === 'side' ? 'block' : 'none';
      }
      return;
    }

    const proposalBtn = e.target.closest('[data-apply-id], [data-discard-id]');
    if (proposalBtn) {
      const card = proposalBtn.closest('[data-diff-box]');
      const status = card.querySelector('[data-diff-status]');
      const apply = card.querySelector('[data-apply-id]');
      const discard = card.querySelector('[data-discard-id]');
      const isApplying = proposalBtn === apply;
      if (isApplying && markdownEditor.value !== state.editorInitialContent) {
        showToast('请先保存当前 Markdown 草稿，再应用提案。');
        return;
      }

      apply.disabled = true;
      discard.disabled = true;
      try {
        const result = await apiJson('/api/chat/' + (isApplying ? 'apply' : 'discard'), {
          method: 'POST',
          body: JSON.stringify({ proposalId: proposalBtn.dataset.applyId || proposalBtn.dataset.discardId }),
        });
        apply.hidden = true;
        discard.hidden = true;
        status.textContent = isApplying ? '已应用' : '已放弃';
        status.className = 'chat-status-pill ' + (isApplying ? 'applied' : 'reverted');
        if (isApplying) {
          const rollback = card.querySelector('.chat-rollback-btn');
          rollback.hidden = false;
          rollback.dataset.rollbackId = result.revisionId;
          await refreshState(true);
          if (typeof result.affectedSlideIndex === 'number') focusSlideInFrame(result.affectedSlideIndex);
          showToast('已应用改稿并更新舞台');
        } else {
          showToast('已放弃改稿提案');
        }
      } catch (err) {
        showToast('改稿操作失败：' + err.message);
      } finally {
        apply.disabled = false;
        discard.disabled = false;
      }
      return;
    }

    const setupBtn = e.target.closest('[data-open-chat-settings]');
    if (setupBtn) {
      toggleChatPanel(true);
      openChatSettings(true);
      if ($('cfg-ai-apikey')) setTimeout(() => $('cfg-ai-apikey').focus(), 80);
      return;
    }

    const suggestBtn = e.target.closest('[data-suggest-action]');
    if (suggestBtn) {
      const actionText = suggestBtn.getAttribute('data-suggest-action');
      sendChatMessage(actionText);
      return;
    }

    const rollbackBtn = e.target.closest('[data-rollback-id]');
    if (!rollbackBtn) return;
    const card = rollbackBtn.closest('[data-diff-box]');
    const statusPill = card && card.querySelector('[data-diff-status]');
    const revId = rollbackBtn.getAttribute('data-rollback-id');
    rollbackBtn.disabled = true;
    try {
      const res = await apiJson('/api/chat/rollback', {
        method: 'POST',
        body: JSON.stringify({ revisionId: revId, workspaceDir: card.dataset.workspaceDir, deckRel: card.dataset.deckRel }),
      });
      rollbackBtn.disabled = true;
      rollbackBtn.textContent = '已还原';
      rollbackBtn.style.opacity = '0.5';
      if (statusPill) {
        statusPill.textContent = '已还原上一版';
        statusPill.className = 'chat-status-pill reverted';
      }
      await refreshState(true);
      showToast(res.message || '已成功还原修改');
    } catch (err) {
      rollbackBtn.disabled = false;
      showToast('撤销回滚失败：' + err.message);
    }
  });

  // Unified Global Keyboard Shortcuts (Single Listener - Zero Duplicates)
  window.addEventListener('keydown', (e) => {
    const target = e.target;
    const isInput =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.tagName === 'OPTION' ||
        target.isContentEditable ||
        target.getAttribute('role') === 'combobox' ||
        target.getAttribute('role') === 'listbox');
    const mod = e.metaKey || e.ctrlKey;

    if (sidebarScrim && !sidebarScrim.hidden && e.key === 'Escape') {
      e.preventDefault();
      setSidebarCollapsed(true);
      sidebarButton.focus();
      return;
    }
    if (sidebarScrim && !sidebarScrim.hidden && mod && e.code !== 'Backslash') setSidebarCollapsed(true);
    if (mod && e.key === ',') {
      e.preventDefault();
      openSettings();
      return;
    }
    if (!$('studio-settings').hidden && e.key === 'Escape') {
      if (!document.querySelector('.modal-backdrop.open')) {
        closeSettings();
        return;
      }
    }
    if (!$('studio-settings').hidden && e.key !== 'Escape') return;
    if (mod && e.key.toLowerCase() === 'j') {
      e.preventDefault();
      toggleChatPanel();
      return;
    }
    if (mod && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      openSourceEditor();
      return;
    }
    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCmdk();
      return;
    }
    if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      toggleContextView();
      return;
    }
    if (mod && (e.key === '\\\\' || e.code === 'Backslash')) {
      e.preventDefault();
      toggleSidebar();
      return;
    }
    if (e.key === 'Escape') {
      if ($('popover-ai').classList.contains('open')) {
        closeAllPopovers();
        if (aiLauncherTrigger?.isConnected) aiLauncherTrigger.focus();
        return;
      }
      closeAllModals();
      closeAllDrawers();
      closeAllPopovers();
      const stageWrap = document.querySelector('.stage-wrap');
      if (stageWrap && stageWrap.classList.contains('fullscreen-mode')) {
        stageWrap.classList.remove('fullscreen-mode');
      }
      return;
    }

    const isControl =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'BUTTON' ||
        target.tagName === 'SELECT' ||
        target.tagName === 'OPTION' ||
        target.isContentEditable ||
        target.getAttribute('role') === 'button' ||
        target.getAttribute('role') === 'combobox');

    if (!isInput) {
      if (document.querySelector('.stage-wrap.has-workspace-view')) return;
      if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'ArrowUp') {
        e.preventDefault();
        focusSlideInFrame(state.activeSlideIndex - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'ArrowDown') {
        e.preventDefault();
        focusSlideInFrame(state.activeSlideIndex + 1);
      } else if (e.key === ' ' && !isControl) {
        e.preventDefault();
        focusSlideInFrame(state.activeSlideIndex + 1);
      } else if (e.key.toLowerCase() === 'f' && !isControl) {
        e.preventDefault();
        toggleFullscreenStage();
      }
    }
  });

  // Custom Locale Popover
  $('popover-locale').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-pick-locale]');
    if (!btn) return;
    const loc = btn.getAttribute('data-pick-locale');
    closeAllPopovers();
    try {
      await apiJson('/api/meta', {
        method: 'POST',
        body: JSON.stringify({ locale: loc }),
      });
      await refreshState(true);
      showToast('作品语言已切换为 ' + (LOCALE_LABELS[loc] || loc));
    } catch (err) {
      showToast('切换语言失败：' + err.message);
    }
  });

  let importSession;
  function openDeckImport() {
    if ($('modal-import-deck').classList.contains('open')) return;
    const session = { epoch: workspaceEpoch };
    importSession = session;
    pendingDeckImport = null;
    chooseFolder.hidden = skipSources.hidden = true;
    deckImportButton.disabled = true;
    deckImportStatus.textContent = '正在读取工作区…';
    openModal('modal-import-deck');
    session.ready = (async () => {
      try {
        await initialWorkspaceState;
        while (workspaceTransition) await workspaceTransition;
        if (importSession !== session || workspaceEpoch !== session.epoch || !$('modal-import-deck').classList.contains('open')) return;
        if (!state.workspaceDir) throw new Error('请选择工作区');
        deckImportStatus.textContent = '';
        deckImportButton.disabled = false;
        deckImportButton.focus();
        return state.workspaceDir;
      } catch (error) {
        if (importSession === session) deckImportStatus.textContent = '无法读取工作区：' + error.message;
      }
    })();
  }

  $('btn-import-deck').addEventListener('click', openDeckImport);
  const deckImportInput = $('import-deck-file');
  const deckImportButton = $('btn-choose-import-deck');
  const deckImportStatus = $('import-deck-status');
  const importFolder = $('import-deck-folder');
  const chooseFolder = $('btn-import-deck-folder');
  const skipSources = $('btn-import-without-sources');
  let pendingDeckImport = null;

  async function importManuscript(workspaceDir, markdown, photos, sourceFiles) {
    deckImportButton.disabled = chooseFolder.disabled = skipSources.disabled = true;
    deckImportStatus.textContent = '正在导入原稿…';
    try {
      if (state.editorDraft) await flushMarkdownDraft(state.editorDraft);
      const result = await apiJson('/api/workspace/deck/import', {
        method: 'POST', body: JSON.stringify({ workspaceDir, markdown, photos, collectSources: true, sourceFiles }),
      });
      if (result.neededPhotos || result.neededSources) {
        const paths = result.neededPhotos || [];
        const sources = result.neededSources || [];
        pendingDeckImport = { workspaceDir, markdown, paths, sources, photos: undefined, sourceFiles: {} };
        chooseFolder.hidden = false;
        skipSources.hidden = paths.length > 0 || !sources.length;
        const items = [];
        if (paths.length) items.push(paths.length + ' 张本地配图');
        if (sources.length) items.push(sources.length + ' 份本地出处');
        deckImportStatus.textContent = '原稿引用了 ' + items.join('、') + '。请选择原稿所在文件夹，一起导入。';
        chooseFolder.focus();
        return;
      }
      pendingDeckImport = null;
      if (!result.active || state.workspaceDir !== workspaceDir) {
        deckImportStatus.textContent = '原稿已保存到导入时的工作区。';
        return;
      }
      if (document.querySelector('.workspace-view.open')) closeAllDrawers(false);
      closeAllModals();
      state.activeSlideIndex = result.slideIndex || 0;
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      setActiveLoopStep('author');
      focusSlideInFrame(result.slideIndex || 0);
      toggleChatPanel(true);
      $('chat-input').focus();
      showToast('已导入原稿 · 第 ' + (state.activeSlideIndex + 1) + ' 页');
    } catch (error) {
      deckImportStatus.textContent = error.message;
    } finally {
      deckImportButton.disabled = chooseFolder.disabled = skipSources.disabled = false;
    }
  }

  deckImportButton.addEventListener('click', () => deckImportInput.click());
  deckImportInput.addEventListener('change', async () => {
    const file = deckImportInput.files[0];
    const session = importSession;
    deckImportInput.value = '';
    if (!file || !session) return;
    const project = await session.ready;
    if (!project || session !== importSession || session.epoch !== workspaceEpoch ||
        !$('modal-import-deck').classList.contains('open') || deckImportButton.disabled) return;
    pendingDeckImport = null;
    chooseFolder.hidden = skipSources.hidden = true;
    if (!/\\.(?:md|markdown)$/i.test(file.name) || file.size > 8 * 1024 * 1024) {
      deckImportStatus.textContent = '请选择 8 MB 以内的 Markdown 原稿。';
      return;
    }
    try {
      const markdown = await file.text();
      if (session === importSession && session.epoch === workspaceEpoch &&
          $('modal-import-deck').classList.contains('open')) await importManuscript(project, markdown);
    } catch (error) { deckImportStatus.textContent = error.message; }
  });
  chooseFolder.addEventListener('click', () => importFolder.click());
  skipSources.addEventListener('click', async () => {
    const pending = pendingDeckImport;
    if (pending && (!pending.paths.length || pending.photos)) {
      await importManuscript(pending.workspaceDir, pending.markdown, pending.photos, pending.sourceFiles);
    }
  });
  importFolder.addEventListener('change', async () => {
    const pending = pendingDeckImport;
    const files = Array.from(importFolder.files);
    importFolder.value = '';
    if (!pending || !files.length) return;
    skipSources.hidden = true;
    pending.photos = undefined;
    pending.sourceFiles = {};
    try {
      const indexed = new Map(files.map(file => [file.webkitRelativePath.split('/').slice(1).join('/'), file]));
      const photos = Object.create(null);
      let bytes = new Blob([pending.markdown]).size;
      for (const name of pending.paths) {
        const file = indexed.get(name);
        if (!file) throw new Error('所选文件夹中找不到 ' + name + '，请选择包含原稿的那一级文件夹。');
        bytes += Math.ceil(file.size / 3) * 4;
        if (file.size > 1499980 || bytes > 8 * 1024 * 1024 - 4096) throw new Error('请将每张配图压缩至 1.5 MB 以内，并将整份原稿控制在 8 MB 内。');
        photos[name] = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error('配图读取失败：' + name));
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(file);
        });
      }
      const sourceFiles = Object.create(null);
      const missing = [];
      for (const name of pending.sources) {
        const file = indexed.get(name);
        if (!file) { missing.push(name); continue; }
        bytes += file.size;
        if (file.size > 2 * 1024 * 1024 || bytes > 8 * 1024 * 1024) throw new Error('每份出处限 2 MB，原稿和附件合计限 8 MB。');
        sourceFiles[name] = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
      }
      if (pending !== pendingDeckImport) return;
      if (missing.length) {
        pending.photos = photos;
        pending.sourceFiles = sourceFiles;
        skipSources.hidden = false;
        deckImportStatus.textContent = '所选文件夹缺少 ' + missing.join('、') + '。可重选文件夹，或先导入已有内容。';
        return;
      }
      await importManuscript(pending.workspaceDir, pending.markdown, photos, sourceFiles);
    } catch (error) { deckImportStatus.textContent = error.message; }
  });

  // Custom New Deck Modal (Zero window.prompt!)
  $('btn-new-deck').addEventListener('click', () => {
    $('new-deck-title').value = '';
    openModal('modal-new-deck');
    setTimeout(() => $('new-deck-title').focus(), 20);
  });

  $('new-deck-style-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-new-tpl]');
    if (!btn) return;
    state.selectedNewDeckTpl = btn.getAttribute('data-new-tpl');
    document.querySelectorAll('#new-deck-style-grid .preset-option').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  const createDeckButton = $('btn-confirm-new-deck');
  $('new-deck-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (createDeckButton.disabled) return;
    const readyLabel = createDeckButton.textContent;
    createDeckButton.disabled = true;
    createDeckButton.textContent = '正在创建…';
    const chosenTitle = ($('new-deck-title').value || '').trim();
    const title = chosenTitle || '新创作分镜';
    try {
      await apiJson('/api/workspace/deck/create', {
        method: 'POST',
        body: JSON.stringify({ title, automaticTitle: !chosenTitle, template: state.selectedNewDeckTpl }),
      });
      if (document.querySelector('#drawer-radar.open, #drawer-plugins.open')) closeAllDrawers(false);
      closeAllModals();
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      showToast('已新建作品「' + title + '」');
    } catch (err) {
      showToast('新建作品失败：' + err.message);
    } finally {
      createDeckButton.disabled = false;
      createDeckButton.textContent = readyLabel;
    }
  });

  $('btn-add-source').addEventListener('click', () => {
    openPolishTab('intake');
    openDrawer('drawer-polish', 'intake');
  });

  $('btn-refresh-exports').addEventListener('click', async () => {
    await refreshWorkspaceAndEcosystem();
    showToast('已刷新成品列表');
  });

  async function selectLibraryDeck(rel) {
    const workspace = state.workspaceDir, epoch = workspaceEpoch;
    try {
      await apiJson('/api/workspace/deck/select', {
        method: 'POST',
        body: JSON.stringify({ rel, workspaceDir: workspace }),
      });
      if (workspace !== state.workspaceDir || epoch !== workspaceEpoch) return false;
      if (document.querySelector('#drawer-radar.open, #drawer-plugins.open')) closeAllDrawers(false);
      state.activeSlideIndex = 0;
      await refreshState(true);
      if (workspace !== state.workspaceDir || state.activeDeckRel !== rel) return false;
      showToast('已切换作品');
      return true;
    } catch (err) {
      showToast('切换作品失败：' + err.message);
      return false;
    }
  }
  $('deck-list').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-select-deck]');
    if (btn) selectLibraryDeck(btn.dataset.selectDeck);
  });

  ${WORKSPACE_IMAGES_SCRIPT}
  ${MARKET_RESOURCES_SCRIPT}

  $('source-list').addEventListener('click', (e) => {
    const picture = e.target.closest('[data-workspace-image]');
    if (picture) {
      selectedImageRel = picture.dataset.workspaceImage;
      openPolishTab('images');
      openDrawer('drawer-polish', 'intake');
      return;
    }
    const item = e.target.closest('[data-source-rel]');
    if (!item) return;
    openPolishTab('wiki');
    openDrawer('drawer-polish', 'intake');
    sourceTrail.length = 0;
    showSourcePreview(item.getAttribute('data-source-rel'));
  });

  $('source-reader-content').addEventListener('click', (event) => {
    const deck = event.target.closest('a[data-linked-deck]');
    if (deck) {
      event.preventDefault();
      selectLibraryDeck(deck.dataset.linkedDeck);
      return;
    }
    const delivery = event.target.closest('a[data-linked-export]');
    if (delivery) {
      event.preventDefault();
      const rel = delivery.dataset.linkedExport.slice('exports/'.length);
      const media = state.media.find(item => item.rel === rel);
      if (!media) { showToast('当前交付目录里找不到这份成品。'); return; }
      openDrawer('drawer-export', 'deliver');
      previewExportItem(media.rel, media.format, media.name, '');
      return;
    }
    const source = event.target.closest('a[data-snapshot-rel]');
    if (!source) return;
    event.preventDefault();
    sourceTrail.push({ rel: state.previewSourceRel, line: previewLine });
    showSourcePreview(source.dataset.snapshotRel, Number(source.dataset.sourceLine) || 0);
  });

  $('wiki-inspection').addEventListener('toggle', (event) => {
    if (event.currentTarget.open) refreshWikiOverview();
  });

  $('export-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preview-media]');
    if (!btn) return;
    openDrawer('drawer-export', 'deliver');
    const rel = btn.getAttribute('data-preview-media');
    const format = btn.getAttribute('data-media-format');
    const title = btn.getAttribute('data-media-title');
    const meta = btn.getAttribute('data-media-meta');
    previewExportItem(rel, format, title, meta);
  });

  // Workspace Switcher & Custom Modals (Zero window.prompt!)
  const workspaceMenu = $('popover-workspace');
  $('workspace-filter').addEventListener('input', renderWorkspaceMenu);
  workspaceMenu.addEventListener('click', async (event) => {
    const close = event.target.closest('[data-close-workspace-tab]');
    if (close) return closeWorkspaceTab(close.dataset.closeWorkspaceTab);
    const button = event.target.closest('[data-switch-workspace]');
    if (button && await selectWorkspaceTab(button.dataset.switchWorkspace)) {
      $('workspace-tabs-list').querySelector('[aria-selected="true"]')?.focus();
    }
  });
  workspaceMenu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeAllPopovers();
      $('btn-workspace-switcher').focus();
      return;
    }
    const rows = [...workspaceMenu.querySelectorAll('[data-switch-workspace]')];
    const index = rows.indexOf(event.target);
    const inSearch = event.target === $('workspace-filter');
    const atTop = event.target === workspaceMenu || inSearch;
    if (inSearch && event.key === 'Enter' && rows.length) {
      event.preventDefault();
      rows[0].click();
    } else if (rows.length && (atTop || index >= 0)) {
      const next = event.key === 'ArrowDown' ? (index + 1) % rows.length :
        event.key === 'ArrowUp' ? (index <= 0 ? rows.length - 1 : index - 1) :
        !inSearch && event.key === 'Home' ? 0 : !inSearch && event.key === 'End' ? rows.length - 1 : -1;
      if (rows[next]) {
        event.preventDefault();
        rows[next].focus();
      }
    }
  });

  function openWorkspaceDialog(kind) {
    const create = kind === 'new';
    const field = $(create ? 'new-ws-name' : 'open-ws-dir');
    field.value = '';
    if (create) $('new-ws-dir').value = '';
    const nativePicker = typeof window.__aimakeInvokeNative === 'function' || window.webkit?.messageHandlers?.aimakeNative;
    $(create ? 'btn-pick-new-ws-dir' : 'btn-pick-open-ws-dir').hidden = !nativePicker;
    openModal('modal-' + kind + '-workspace');
    field.focus();
  }
  $('btn-create-workspace-modal').addEventListener('click', () => openWorkspaceDialog('new'));
  $('btn-open-folder-workspace').addEventListener('click', () => openWorkspaceDialog('open'));
  for (const id of ['modal-new-workspace', 'modal-open-workspace']) {
    $(id).addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      closeAllModals();
      $('btn-workspace-switcher').focus();
    });
    $(id).addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal]')) $('btn-workspace-switcher').focus();
    });
  }
  for (const id of ['new-ws-name', 'new-ws-dir', 'open-ws-dir']) {
    $(id).addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      $(id === 'open-ws-dir' ? 'btn-confirm-open-workspace' : 'btn-confirm-new-workspace').click();
    });
  }

  $('scenario-preset-grid').addEventListener('change', (event) => {
    state.selectedScenario = event.target.value;
  });

  function triggerNativeFolderPicker(targetInputId) {
    state.pickFolderTarget = targetInputId;
    try {
      if (typeof window.__aimakeInvokeNative === 'function') {
        window.__aimakeInvokeNative('pickFolder', { target: targetInputId }).then((res) => {
          if (res && res.path) {
            const target = $(targetInputId);
            if (target) target.value = res.path;
            if (typeof window.__aimakePickedFolder === 'function') {
              window.__aimakePickedFolder(res.path);
            }
          }
        });
        return;
      }
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.aimakeNative) {
        window.webkit.messageHandlers.aimakeNative.postMessage({
          action: 'pickFolder',
          target: targetInputId,
          payload: { target: targetInputId },
        });
        return;
      }
    } catch (_) {}
    showToast('请在输入框填写本地目录路径，或在原生 Aimake.app 中点击弹出系统目录选择框');
  }

  $('btn-pick-new-ws-dir').addEventListener('click', () => triggerNativeFolderPicker('new-ws-dir'));
  $('btn-pick-open-ws-dir').addEventListener('click', () => triggerNativeFolderPicker('open-ws-dir'));

  window.__aimakePickedFolder = (folderPath) => {
    const target = $(state.pickFolderTarget || 'new-ws-dir');
    if (target && folderPath) target.value = folderPath;
  };

  async function createNewWorkspace(starter) {
    const name = $('new-ws-name').value.trim() || (starter === 'tech-journal' ? '科技图刊' : '');
    const workspaceDir = ($('new-ws-dir').value || '').trim();
    if (!name) {
      showToast('请输入工作区名称');
      return;
    }
    await changeWorkspace('/api/workspace/create', {
      name,
      workspaceDir: workspaceDir || undefined,
      scenario: state.selectedScenario, starter,
    });
  }
  $('btn-create-journal').addEventListener('click', () => createNewWorkspace('tech-journal'));
  $('btn-confirm-new-workspace').addEventListener('click', () => createNewWorkspace('blank'));
  $('btn-empty-create').addEventListener('click', () => openAiLauncher({scope: 'creative'}));
  $('btn-empty-intake').addEventListener('click', (event) => {
    openPolishTab('intake');
    openDrawer('drawer-polish', 'intake', event.currentTarget, $('intake-content'));
  });
  $('btn-empty-samples').addEventListener('click', (event) => {
    openPolishTab('example');
    openDrawer('drawer-polish', 'intake', event.currentTarget, $('example-draft-title'));
  });

  $('btn-confirm-open-workspace').addEventListener('click', () => {
    const dir = $('open-ws-dir').value.trim();
    if (!dir) {
      showToast('请输入或选择本地文件夹路径');
      return;
    }
    selectWorkspaceTab(dir);
  });

  let aiHandoffVersion = 0;
  function clearAiHandoff() {
    aiHandoffVersion++;
    $('ai-handoff-field').hidden = true;
    $('ai-handoff-text').value = '';
    $('ai-handoff-status').textContent = '';
  }

  $('ai-host').addEventListener('change', () => {
    state.selectedHost = $('ai-host').value;
    setStudioPreference('aiHost', state.selectedHost);
    clearAiHandoff();
    renderAgentsPopover();
  });
  $('ai-recipe').addEventListener('change', () => {
    const choice = $('ai-recipe').value;
    const previousScope = state.aiTaskScope;
    state.aiTaskScope = choice === 'free-creation' ? 'creative' : choice === 'workspace-wiki' ? 'workspace' : undefined;
    state.selectedRecipeId = state.aiTaskScope ? '' : choice;
    if (state.aiTaskScope === 'creative') $('ai-custom-goal').value = state.creativeDraft?.value || '';
    else if (state.aiTaskScope === 'workspace') $('ai-custom-goal').value = wikiOrganizationGoal;
    else if (previousScope) $('ai-custom-goal').value = '';
    clearAiHandoff();
    renderAgentsPopover();
  });
  $('ai-custom-goal').addEventListener('input', () => {
    clearAiHandoff();
    if (state.aiTaskScope !== 'creative' || !state.creativeDraft) return;
    const record = state.creativeDraft;
    record.value = $('ai-custom-goal').value || null;
    mirrorMarkdownDraft(record);
    clearTimeout(record.timer);
    record.timer = setTimeout(() => flushMarkdownDraft(record), 200);
  });

  $('terminal-picker-strip').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-terminal]');
    if (!btn) return;
    state.selectedTerminal = btn.getAttribute('data-pick-terminal');
    setStudioPreference('terminal', state.selectedTerminal);
    renderAgentsPopover();
    showToast('已将默认终端设为 ' + btn.textContent.trim());
  });

  async function configurePlugin(options) {
    const data = await apiJson('/api/workspace/agents/configure', {
      method: 'POST', body: JSON.stringify(options),
    });
    await refreshWorkspaceAndEcosystem();
    return data;
  }

  $('plugin-host-list').addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-register-host]');
    if (!btn) return;
    btn.disabled = true;
    try {
      const host = btn.dataset.registerHost;
      await configurePlugin({ host });
      const config = state.agents.find(agent => agent.id === host)?.workspaceConfig;
      $('plugin-feedback').textContent = config?.status === 'configured'
        ? '工作区配置已写入。重新打开工具中的会话以加载 MCP。'
        : '配置状态：' + (hostConfigStatus[config?.status] || '未确认');
    } catch (err) {
      $('plugin-feedback').textContent = err.message;
    } finally { btn.disabled = false; }
  });

  $('btn-resync-skills').addEventListener('click', async (event) => {
    const btn = event.currentTarget;
    btn.disabled = true;
    try {
      const result = await configurePlugin({ skillsOnly: true });
      const preserved = (result.preservedCustomFiles || []).length;
      $('plugin-feedback').textContent = '已检查 ' + result.skillNames.length + ' 项技能' +
        (preserved ? '，保留 ' + preserved + ' 个自定义文件。' : '，同步完成。');
    } catch (err) {
      $('plugin-feedback').textContent = err.message;
    } finally { btn.disabled = false; }
  });

  async function handleAiHandoff(action, button) {
    const host = state.agents.find(agent => agent.id === state.selectedHost);
    if (!host) return;
    const epoch = workspaceEpoch;
    if (state.aiTaskScope === 'creative' && !$('ai-custom-goal').value.trim()) {
      $('ai-handoff-status').textContent = '先写下你的创作想法。';
      $('ai-custom-goal').focus();
      return;
    }
    const payload = {
      host: host.id, terminal: state.selectedTerminal || undefined,
      recipeId: state.selectedRecipeId || undefined, goal: $('ai-custom-goal').value.trim() || undefined,
      scope: state.aiTaskScope, workspaceDir: state.workspaceDir, dryRun: action !== 'launch',
    };
    clearAiHandoff();
    const version = aiHandoffVersion;
    button.disabled = true;
    try {
      if (action === 'command' && host.workspaceConfig?.status === 'missing') {
        await configurePlugin({ host: host.id });
        const status = state.agents.find(agent => agent.id === host.id)?.workspaceConfig?.status;
        if (status !== 'configured') throw new Error('请到插件页核对工作区的 MCP 配置。');
      }
      const result = await apiJson('/api/workspace/agents/launch', { method: 'POST', body: JSON.stringify(payload) });
      if (epoch !== workspaceEpoch || version !== aiHandoffVersion || !$('popover-ai').classList.contains('open')) return;
      if (result.workspaceConfig) host.workspaceConfig = result.workspaceConfig;
      if (action === 'launch' && result.launched && result.copiedPrompt) {
        $('ai-handoff-status').textContent = result.message;
        return;
      }
      const command = action === 'command';
      const value = command ? result.readyToRunCommand : result.starterPrompt;
      if (!value?.trim()) throw new Error('工具未返回' + (command ? '运行命令' : '创作任务'));
      $('ai-handoff-label').textContent = command ? '终端命令' : '发送给 AI 的任务';
      $('ai-handoff-text').value = value;
      $('ai-handoff-field').hidden = false;
      if (action === 'launch') {
        $('ai-handoff-status').textContent = (result.message || '请手动打开工具') + '。可选取上方任务发送。';
        return;
      }
      try {
        await navigator.clipboard.writeText(value);
        const needsSetup = ['missing', 'disabled', 'invalid', 'manual'].includes(host.workspaceConfig?.status);
        $('ai-handoff-status').textContent = command ? '命令已复制。在终端粘贴并运行。'
          : needsSetup ? '任务已复制。要使用 Aimake 工具，请先在插件页检查接入，再到 AI 会话中发送。'
          : '任务已复制。在所选工具的工作区会话中发送。';
      } catch (_) {
        $('ai-handoff-text').focus();
        $('ai-handoff-text').select();
        $('ai-handoff-status').textContent = '无法访问剪贴板。请手动复制上方已选中的文字。';
      }
    } catch (err) {
      $('ai-handoff-status').textContent = err.message;
    } finally {
      button.disabled = false;
      renderAgentsPopover();
    }
  }
  $('btn-launch-agent').addEventListener('click', event => handleAiHandoff('launch', event.currentTarget));
  $('btn-copy-ready-cmd').addEventListener('click', event => handleAiHandoff('command', event.currentTarget));
  $('btn-copy-ai-prompt').addEventListener('click', event => handleAiHandoff('prompt', event.currentTarget));

  // Visual Gallery 2.1 Events (3 Tabs: Templates / 2026 Trending / Packs)
  $('gallery-mode-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gallery-tab]');
    if (!btn) return;
    switchGalleryTab(btn.getAttribute('data-gallery-tab'));
  });

  $('gallery-search').addEventListener('input', (e) => {
    state.galleryQuery = e.target.value;
    renderGallery();
  });

  $('gallery-category-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.galleryCategory = btn.getAttribute('data-cat') || '';
    document.querySelectorAll('#gallery-category-chips .filter-chip').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderGallery();
  });

  $('gallery-pack-strip').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-install-pack]');
    if (!btn) return;
    const itemId = btn.getAttribute('data-install-pack');
    btn.disabled = true;
    try {
      const res = await apiJson('/api/market/install', {
        method: 'POST',
        body: JSON.stringify({ itemId }),
      });
      showToast('已安装到当前工作区（' + res.installedRecords.length + ' 套模板）');
      await refreshWorkspaceAndEcosystem();
    } catch (err) {
      btn.disabled = false;
      showToast('安装失败：' + err.message);
    }
  });

  $('gallery-samples-grid').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-sample-id]');
    if (!button) return;
    const { sampleId, sampleMode } = button.dataset;
    button.disabled = true;
    try {
      const res = await apiJson('/api/samples/import', {
        method: 'POST',
        body: JSON.stringify({
          id: sampleId,
          mode: sampleMode,
          workspaceDir: state.workspaceDir,
          deckRel: state.activeDeckRel,
        }),
      });
      const openedCopy = sampleMode === 'import';
      if (openedCopy) state.activeSlideIndex = 0;
      await refreshState(true);
      if (openedCopy) await refreshWorkspaceAndEcosystem();
      closeAllDrawers();
      showToast(openedCopy ? '已将「' + res.title + '」复制到工作区' : '已套用样稿风格');
    } catch (error) {
      showToast('无法' + (sampleMode === 'import' ? '打开样稿：' : '套用风格：') + error.message);
    } finally {
      button.disabled = false;
    }
  });

  const radarGrid = $('gallery-radar-grid');
  if (radarGrid) {
    radarGrid.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-radar-make]');
      if (!btn) return;
      const id = btn.getAttribute('data-radar-make');
      const item = state.radar.find((entry) => entry.id === id);
      if (!item) return;
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = '生成中…';
      try {
        const res = await apiJson('/api/radar/make', {
          method: 'POST',
          body: JSON.stringify({ id, item }),
        });
        state.activeSlideIndex = 0;
        await refreshState(true);
        await refreshWorkspaceAndEcosystem();
        closeAllDrawers();
        showToast('草稿已存入作品集：' + (res.title || item.title));
      } catch (err) {
        showToast('一键生成失败：' + (err.message || '网络异常'));
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });
  }

  $('radar-category-chips').addEventListener('change', (event) => fetchAndRenderRadar(event.target.value));
  $('drawer-btn-refresh-radar').addEventListener('click', openRadar);

  $('drawer-gallery').addEventListener('click', async (e) => {
    const cardOrBtn = e.target.closest('[data-template-id]') || e.target.closest('[data-remix-template]') || e.target.closest('[data-card-template-id]');
    if (cardOrBtn) {
      const tplId = cardOrBtn.getAttribute('data-template-id') || cardOrBtn.getAttribute('data-remix-template') || cardOrBtn.getAttribute('data-card-template-id');
      try {
        await apiJson('/api/meta', {
          method: 'POST',
          body: JSON.stringify({ template: tplId }),
        });
        await refreshState(true);
        if ($('drawer-gallery').classList.contains('open')) {
          closeAllDrawers();
          showToast('已切换至「' + tplId + '」视觉风格');
        }
      } catch (err) {
        showToast('切换风格失败：' + err.message);
      }
      return;
    }
  });

  // WeChat Quick Copy & Export Drawer
  const btnQuickWechat = $('btn-quick-copy-wechat');
  if (btnQuickWechat) {
    btnQuickWechat.addEventListener('click', () => copyWeChatRichText(btnQuickWechat));
  }

  $('btn-export-wechat').addEventListener('click', (event) => copyWeChatRichText(event.currentTarget));
  $('btn-export-html').addEventListener('click', () => runExport('html'));
  $('btn-export-png').addEventListener('click', () => runExport('png'));
  $('btn-export-pdf').addEventListener('click', () => runExport('pdf'));
  $('btn-export-pptx').addEventListener('click', () => runExport('pptx'));
  $('btn-export-mp4').addEventListener('click', () => runExport('mp4'));
  $('btn-export-mp4-narrated').addEventListener('click', () => runExport('mp4', 'system'));
  $('btn-export-wav').addEventListener('click', () => runExport('wav', 'system'));
  const btnCapCutInject = $('btn-export-capcut-inject');
  if (btnCapCutInject) {
    btnCapCutInject.addEventListener('click', () => runCapCutExport(true));
  }
  const btnCapCutFolder = $('btn-export-capcut-folder');
  if (btnCapCutFolder) {
    btnCapCutFolder.addEventListener('click', () => runCapCutExport(false));
  }
  $('btn-compound-wiki').addEventListener('click', async () => {
    try {
      await apiJson('/api/media/compound', { method: 'POST', body: JSON.stringify({
        editorNote: $('creative-memory-note').value, workspaceDir: state.workspaceDir, deckRel: state.activeDeckRel,
      }) });
      await refreshWorkspaceAndEcosystem();
      showToast('已保存本期记录，可在分镜助手里选择参考。');
    } catch (err) {
      showToast('归档失败：' + err.message);
    }
  });

  // Polish / Intake / Source / Wiki Drawer
  document.querySelectorAll('[data-polish-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openPolishTab(btn.getAttribute('data-polish-tab')));
  });

  $('btn-humanize-audit').addEventListener('click', async () => {
    try {
      const res = await apiJson('/api/wiki/humanize', { method: 'POST', body: JSON.stringify({ apply: false }) });
      const b = res.beforeAudit || {};
      const a = res.afterAudit || {};
      $('humanize-result').innerHTML =
        '<div>当前 AI 腔命中：<strong>' + (b.hits ? b.hits.length : 0) + '</strong> 处 → 精修后：<strong>' + (a.hits ? a.hits.length : 0) + '</strong> 处</div>';
    } catch (err) {
      showToast('体检失败：' + err.message);
    }
  });

  $('btn-humanize-apply').addEventListener('click', async () => {
    try {
      await apiJson('/api/wiki/humanize', { method: 'POST', body: JSON.stringify({ apply: true }) });
      await refreshState(true);
      $('humanize-result').textContent = '已完成四语种去 AI 味精修并写回当前作品。';
      showToast('去 AI 味精修已应用');
    } catch (err) {
      showToast('精修失败：' + err.message);
    }
  });

  ${VIDEO_JOBS_SCRIPT}

  ${VIDEO_CAPTIONS_SCRIPT}

  ${VIDEO_EDITOR_SCRIPT}

  ${VIDEO_INTAKE_SCRIPT}

  ${INTAKE_DRAFT_SCRIPT}

  function editMarkdownHistory(action) {
    markdownEditor.focus();
    document.execCommand(action);
  }
  $('btn-markdown-undo').addEventListener('click', () => editMarkdownHistory('undo'));
  $('btn-markdown-redo').addEventListener('click', () => editMarkdownHistory('redo'));
  markdownEditor.addEventListener('keydown', (event) => {
    if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    editMarkdownHistory(key === 'y' || event.shiftKey ? 'redo' : 'undo');
  });

  const coverInput = $('cover-image-file');
  const coverButton = $('btn-import-cover');
  if (coverButton && coverInput) {
    coverButton.addEventListener('click', () => coverInput.click());
    coverInput.addEventListener('change', async () => {
      const file = coverInput.files[0];
      coverInput.value = '';
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        showToast('请选择 10 MB 以内的 JPEG、PNG 或 WebP');
        return;
      }

      const editor = $('markdown-editor');
      const deck = state.editorDeckRel;
      const workspace = state.editorWorkspaceDir;
      const source = editor.value;
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const query = new URLSearchParams({ deck, workspace });
      coverButton.disabled = true;
      try {
        const saved = await apiJson('/api/deck/cover-image?' + query, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (editor.value !== source || state.editorDeckRel !== deck || state.editorWorkspaceDir !== workspace) {
          showToast('已复制图片，可在作品同目录 assets/ 中找到');
          return;
        }
        const alt = file.name.replace(/\\.[^.]+$/, '').replace(/[\\[\\]\\r\\n]/g, ' ');
        editor.focus();
        editor.setSelectionRange(start, end);
        const reference = '\\n![' + alt + '](' + saved.relativePath + ')\\n';
        if (!document.execCommand('insertText', false, reference)) {
          editor.setRangeText(reference, start, end, 'end');
          rememberMarkdownEdit();
        }
        showToast('图片已加入源码，保存后查看封面');
      } catch (err) {
        showToast('插入封面图失败：' + err.message);
      } finally {
        coverButton.disabled = false;
      }
    });
  }

  function addCreativeReplyDraftAction(container, reply, session) {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'btn btn-sm chat-draft-action';
    action.textContent = '用回复起稿';
    container.appendChild(action);
    action.addEventListener('click', () => {
      if (workspaceTransition || session !== activeChatSession) return;
      const material = $('intake-content');
      if (!material.value && !$('intake-title').value && !$('intake-source-url').value) {
        material.value = reply;
        rememberIntakeForm();
        openPolishTab('intake');
        openDrawer('drawer-polish', 'intake', action, material);
        return;
      }
      const form = document.createElement('form');
      form.className = 'chat-reply-draft';
      form.setAttribute('aria-label', '校改这段回复');
      form.innerHTML = '<p>素材表单还有未提交内容，可在这里校改这段回复。</p>' +
        '<label>作品标题<input class="search-input" name="title" placeholder="可选"></label>' +
        '<label>原稿正文<textarea name="content" class="textarea-clean" rows="5" required></textarea></label>' +
        '<button class="btn btn-sm btn-primary" type="submit">生成作品草稿</button>';
      const content = form.elements.namedItem('content');
      content.value = reply;
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (workspaceTransition || session !== activeChatSession || !content.value.trim()) return;
        createIntakeDraft(form.querySelector('button'), form.elements.namedItem('title').value.trim(), [
          { content: content.value.trim(), heading: '创作正文', label: 'AI 回复' }
        ]);
      });
      action.replaceWith(form);
      content.focus();
    });
  }

  function draftCitation(source) {
    if (!source.url) return '';
    let link;
    try { link = new URL(source.url); } catch { throw new Error('请填写有效的网页链接'); }
    if (!['http:', 'https:'].includes(link.protocol)) throw new Error('来源链接需要以 http 或 https 开头');
    return ' | cite-label: ' + source.label + ' | cite: ' + link.href.replace(/\\|/g, '%7C');
  }

  async function createIntakeDraft(button, title, sources) {
    if (button.disabled) return;
    const workspace = state.workspaceDir;
    const epoch = workspaceEpoch;
    const idleLabel = button.textContent;
    button.disabled = true;
    button.textContent = '正在生成草稿…';
    try {
      const citations = sources.map(draftCitation);
      const first = sources[0];
      const draftTitle = (title || first.content.split(/\\r?\\n/)[0].slice(0, 48) || new URL(first.url).hostname).replace(/\\s+/g, ' ');
      const template = state.deck?.frontmatter?.template || 'xhs-warm-magazine';
      const aspect = state.deck?.frontmatter?.aspect || '3:4';
      const coverCite = sources.length === 1 ? citations[0] : '';
      const markdown = ['---', 'title: ' + JSON.stringify(draftTitle), 'template: ' + JSON.stringify(template),
        'aspect: ' + JSON.stringify(aspect), 'locale: zh-CN', '---', '',
        '<!-- scene: cover | layout: cover' + coverCite + ' -->', '# ' + draftTitle];
      sources.forEach((source, index) => {
        if (source.content) markdown.push('', '---', '',
          '<!-- scene: material-' + (index + 1) + ' | layout: bullets' + citations[index] + ' -->',
          '# ' + source.heading, '', source.content);
      });
      if (state.editorDraft) await flushMarkdownDraft(state.editorDraft);
      const result = await apiJson('/api/workspace/deck/import', {
        method: 'POST', body: JSON.stringify({ workspaceDir: workspace, markdown: markdown.join('\\n') }),
      });
      if (workspaceEpoch !== epoch || workspace !== state.workspaceDir) return;
      if (result.neededPhotos) throw new Error('这份素材含本地配图，请用「导入原稿」选择原稿和配图文件夹。');
      if (!result.active) return;
      state.activeSlideIndex = 0;
      await refreshState(true);
      await refreshWorkspaceAndEcosystem();
      if (workspaceEpoch !== epoch) return;
      closeAllDrawers(false);
      setActiveLoopStep('stage');
      showToast('已根据素材生成草稿：' + result.title);
    } catch (err) {
      showToast('生成草稿失败：' + err.message);
    } finally {
      button.disabled = false;
      button.textContent = idleLabel;
    }
  }

  $('btn-intake-to-deck').addEventListener('click', (event) => {
    const title = $('intake-title').value.trim();
    const url = $('intake-source-url').value.trim();
    const content = $('intake-content').value.trim();
    if (!title && !content && !url) { showToast('请先输入素材标题或正文内容'); return; }
    createIntakeDraft(event.currentTarget, title, [{url, content, heading: '素材摘录', label: '原始来源'}]);
  });
  $('polish-panel-example').addEventListener('submit', (event) => {
    event.preventDefault();
    const sources = Array.from(event.currentTarget.querySelectorAll('[data-example-source]'), item => {
      const link = item.querySelector('a');
      return {heading: item.querySelector('h4').textContent, content: item.querySelector('p').textContent,
        url: link.href, label: link.textContent};
    });
    createIntakeDraft($('btn-example-draft'), $('example-draft-title').value.trim(), sources);
  });

  const saveSourceButton = $('btn-save-source');
  saveSourceButton.addEventListener('click', () => saveEditorSource(true));
  async function applySourceEdit(record, edit, dirty, index, message) {
    markdownEditor.setRangeText(edit.text, edit.start, edit.end, 'end');
    rememberMarkdownEdit();
    if (dirty || !await saveEditorSource(false)) {
      if (record !== state.editorDraft) return;
      openSourceEditor();
      showToast('内容已加入编辑草稿，核对后保存即可预览。');
      return;
    }
    if (record.workspaceDir !== state.workspaceDir || record.deckRel !== state.activeDeckRel) return;
    closeAllDrawers(false);
    setActiveLoopStep('stage');
    focusSlideInFrame(index);
    showToast(message);
  }

  async function saveEditorSource(allowOverwrite) {
    if (saveSourceButton.disabled || !state.editorDraft) return;
    const record = state.editorDraft;
    const editorText = markdownEditor.value;
    const draft = {
      rawMarkdown: editorText.replace(/\\n/g, state.editorLineEnding || '\\n'),
      deckRel: state.editorDeckRel,
      workspaceDir: state.editorWorkspaceDir,
      baseHash: state.editorBaseHash,
    };
    const save = (conflictHash) => apiJson('/api/markdown', {
      method: 'POST',
      body: JSON.stringify({
        ...draft,
        draftVersion: record.version,
        force: Boolean(conflictHash),
        conflictHash,
      }),
    });
    saveSourceButton.disabled = true;
    try {
      await flushMarkdownDraft(record);
      let written;
      try {
        written = await save();
      } catch (err) {
        if (!err.currentHash || !allowOverwrite) throw err;
        if (!confirm('目标文件已被外部修改，是否强制保存覆盖？')) return;
        written = await save(err.currentHash);
      }
      if (state.editorDraft === record) {
        if (record.diskValue === editorText) {
          record.version = null;
          record.diskValue = null;
        }
        state.editorInitialContent = editorText;
        state.editorBaseHash = written.rawMarkdownHash;
        rememberMarkdownEdit();
      }
      await refreshState(true);
      showToast('已保存 .deck.md 源码');
      return true;
    } catch (err) {
      showToast('保存源码失败：' + err.message);
    } finally {
      saveSourceButton.disabled = false;
    }
  }

  $('btn-wiki-refresh').addEventListener('click', refreshWikiOverview);
  $('btn-wiki-visuals').addEventListener('click', async () => {
    try {
      await apiJson('/api/wiki/visuals', { method: 'POST', body: JSON.stringify({}) });
      showToast('已导出工作区知识导图（Canvas / Excalidraw / Mermaid）');
    } catch (err) {
      showToast('导出知识导图失败：' + err.message);
    }
  });

  // Drag & Drop Local File Intake
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      dragDepth += 1;
      $('drop-overlay').classList.add('active');
    }
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) $('drop-overlay').classList.remove('active');
  });
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    $('drop-overlay').classList.remove('active');
    const files = e.dataTransfer && e.dataTransfer.files;
    if (!files || files.length === 0) return;
    let ingested = 0;
    for (const file of Array.from(files)) {
      if (file.size > 400 * 1024) continue;
      try {
        const text = await file.text();
        if (!text.trim()) continue;
        await apiJson('/api/workspace/source/ingest', {
          method: 'POST',
          body: JSON.stringify({ title: file.name.replace(/\\.[^.]+$/, ''), content: text }),
        });
        ingested += 1;
      } catch (_) {}
    }
    if (ingested > 0) {
      await refreshWorkspaceAndEcosystem();
      showToast('已导入并存入 ' + ingested + ' 份素材至工作区知识库');
    } else {
      showToast('请拖入文本或 Markdown 素材文件（单文件 <= 400KB）');
    }
  });

  // Command Palette Click Handler
  $('cmdk-input').addEventListener('input', (e) => renderCmdk(e.target.value));
  $('cmdk-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cmd-idx]');
    if (!btn) return;
    const cmds = $('cmdk-list')._cmds || [];
    const cmd = cmds[Number(btn.getAttribute('data-cmd-idx'))];
    closeAllModals();
    if (cmd) cmd.run();
  });

  // Deep link handler exposed for native macOS AimakeApp.swift
  window.__aimakeHandleDeepLink = (rawUrl) => {
    if (!rawUrl) return;
    if (rawUrl === 'aimake://pane/import-draft') {
      openDeckImport();
      return;
    }
    if (rawUrl === 'aimake://pane/settings') {
      openSettings();
      return;
    }
    if (rawUrl === 'aimake://pane/radar') {
      openRadar();
    } else if (rawUrl.indexOf('remix') >= 0 || rawUrl.indexOf('market') >= 0) {
      const linkedTemplate = new URL(rawUrl, 'aimake://studio').searchParams.get('template');
      if (linkedTemplate) {
        state.galleryQuery = linkedTemplate;
        $('gallery-search').value = linkedTemplate;
        $('gallery-category-chips').querySelector('[data-cat=""]').click();
      }
      switchGalleryTab('templates');
      openDrawer('drawer-gallery', 'stage');
    } else if (
      rawUrl.indexOf('intake') >= 0 ||
      rawUrl.indexOf('clip') >= 0 ||
      rawUrl.indexOf('step/intake') >= 0
    ) {
      openPolishTab('intake');
      openDrawer('drawer-polish', 'intake');
    } else if (
      rawUrl.indexOf('author') >= 0 ||
      rawUrl.indexOf('step/author') >= 0 ||
      rawUrl.indexOf('pane/ai') >= 0
    ) {
      closeAllDrawers();
      setActiveLoopStep('author');
      toggleChatPanel(true);
    } else if (
      rawUrl.indexOf('stage') >= 0 ||
      rawUrl.indexOf('step/stage') >= 0 ||
      rawUrl.indexOf('pane/canvas') >= 0
    ) {
      closeAllDrawers();
      closeAllPopovers();
      setActiveLoopStep('stage');
    } else if (
      rawUrl.indexOf('deliver') >= 0 ||
      rawUrl.indexOf('step/deliver') >= 0 ||
      rawUrl.indexOf('export') >= 0 ||
      rawUrl.indexOf('pane/media') >= 0
    ) {
      openDrawer('drawer-export', 'deliver');
      if (rawUrl.indexOf('capcut') >= 0) {
        const btn = $('btn-export-capcut-inject') || $('btn-export-capcut-folder');
        if (btn) btn.click();
      } else if (rawUrl.indexOf('png') >= 0) {
        runExport('png');
      } else if (rawUrl.indexOf('pptx') >= 0) {
        runExport('pptx');
      } else if (rawUrl.indexOf('pdf') >= 0) {
        runExport('pdf');
      } else if (rawUrl.indexOf('wechat') >= 0) {
        $('btn-export-wechat').click();
      } else if (rawUrl.indexOf('mp4') >= 0) {
        runExport('mp4');
      }
    } else if (rawUrl.indexOf('wiki') >= 0) {
      openPolishTab('wiki');
      openDrawer('drawer-polish', 'intake');
    }
  };

  window.addEventListener('aimake:deeplink', (ev) => {
    if (ev && ev.detail && ev.detail.url && typeof window.__aimakeHandleDeepLink === 'function') {
      window.__aimakeHandleDeepLink(ev.detail.url);
    }
  });

  const compactLayout = matchMedia('(max-width: 960px)');
  const sidebar = $('workspace-sidebar');
  const sidebarScrim = $('sidebar-scrim');
  const sidebarButton = $('btn-toggle-sidebar');

  function setSidebarCollapsed(collapsed) {
    const overlay = compactLayout.matches && !collapsed;
    $('shell-body').classList.toggle('sidebar-collapsed', collapsed);
    sidebar.inert = collapsed;
    sidebarScrim.hidden = !overlay;
    document.querySelector('.stage-wrap').inert = overlay;
    $('chat-panel').inert = overlay;
    sidebarButton.setAttribute('aria-expanded', String(!collapsed));
  }

  function toggleSidebar() {
    const opening = $('shell-body').classList.contains('sidebar-collapsed');
    setSidebarCollapsed(!opening);
    if (opening && compactLayout.matches) sidebar.querySelector('button:not(:disabled)')?.focus();
  }

  setSidebarCollapsed(compactLayout.matches);
  compactLayout.addEventListener('change', (event) => setSidebarCollapsed(event.matches));
  sidebarScrim.addEventListener('click', () => {
    setSidebarCollapsed(true);
    sidebarButton.focus();
  });
  sidebar.addEventListener('click', event => {
    if (!compactLayout.matches || !event.target.closest('button')) return;
    setSidebarCollapsed(true);
    if (!$('studio-settings').hidden) closeSettings();
    sidebarButton.focus();
  }, true);
  document.addEventListener('click', event => {
    if (!sidebarScrim.hidden && !sidebar.contains(event.target) && !sidebarButton.contains(event.target)) {
      setSidebarCollapsed(true);
    }
  }, true);

  // Boot
  syncPreferences(true);
  initAppearance();
  const initialWorkspaceState = refreshState(true);
  Promise.all([
    initialWorkspaceState.then(() => refreshWorkspaceAndEcosystem()),
  ])
    .then(() => {
      connectLiveEvents();
      if (location.hash === '#radar') openRadar();
    })
    .catch((err) => showToast('初始化失败：' + err.message));
})();
`;
