// Core state, Finder bridge, theme, API cache, dialogs, rail & layout resizers
export const V3_SCRIPT_CORE = `window.__aimakePrepareToQuit = async () => ({ ready: true });
function revealPathInFinder(targetPath) {
  if (!targetPath) return;
  if (typeof window.__aimakeInvokeNative === "function") {
    window.__aimakeInvokeNative("revealInFinder", { path: targetPath })
      .then(() => toast("已在 Finder 中打开目录"))
      .catch(() => {
        navigator.clipboard?.writeText(targetPath).catch(() => {});
        toast("已复制目录路径：" + targetPath);
      });
    return;
  }
  navigator.clipboard?.writeText(targetPath).catch(() => {});
  toast("已复制目录路径：" + targetPath);
}
window.addEventListener("aimake:deeplink", (ev) => {
  const url = String(ev?.detail?.url || "");
  if (!url.startsWith("aimake://")) return;
  let cleaned = url.slice(9);
  while (cleaned.startsWith("/")) cleaned = cleaned.slice(1);
  const routePart = (cleaned.split("?")[0] || "");
  const segs = routePart.split("/").filter(Boolean);
  const head = (segs[0] || "").toLowerCase();
  const rest = decodeURIComponent(segs.slice(1).join("/"));
  if (head === "works") {
    state.view = "works";
    if (rest === "new") {
      state.workTierFilter = "recent_new";
    } else if (rest === "ready") {
      state.workTierFilter = "ai_ready";
    } else if (rest) {
      state.selectedWorkId = rest;
      state.workTierFilter = "all";
    }
    syncWorkUrl(state.selectedWorkId, "works");
    render();
    return;
  }
  if (head === "studio" && rest) {
    openAssetInStudio(rest);
    return;
  }
  if (head === "library") {
    state.view = "library";
    state.productFilter = "all";
    state.newOnly = rest === "new";
    state.readyOnly = rest === "ready";
    syncLibraryUrl();
    render();
    return;
  }
  if (url === "aimake://pane/settings") {
    const btn = $("#btn-open-brands");
    if (btn) btn.click();
    return;
  }
  if (url === "aimake://action/toggle-immersive") {
    toggleImmersiveMode();
    return;
  }
  if (url === "aimake://action/prev-item") {
    stepActiveItem(-1);
    return;
  }
  if (url === "aimake://action/next-item") {
    stepActiveItem(1);
    return;
  }
  if (url === "aimake://action/reset-layout") {
    resetAllLayoutWidths();
    toast("已恢复默认侧栏宽度");
    return;
  }
  if (url === "aimake://action/quick-clip") {
    const btn = $("#btn-open-import");
    if (btn) btn.click();
    return;
  }
  if (url === "aimake://step/intake" || url === "aimake://pane/wiki") {
    state.view = "sources";
    render();
    return;
  }
  if (url === "aimake://step/author" || url === "aimake://pane/canvas") {
    state.view = "works";
    state.worksSubMode = "editor";
    render();
    return;
  }
  if (url === "aimake://step/stage" || url === "aimake://pane/media") {
    state.view = "library";
    render();
    return;
  }
  if (url === "aimake://step/deliver") {
    state.view = "publish";
    render();
    return;
  }
  if (url === "aimake://pane/ai" || url === "aimake://pane/radar") {
    state.view = "handoff";
    render();
    return;
  }
  if (url.startsWith("aimake://export/")) {
    state.view = "publish";
    render();
    toast("已切至一键发布台，可直接导出发布包");
  }
});
function readCopyVal(asset, ch) {
  const pc = asset.publishCopies || {};
  const legacy = asset.copy || asset.socialCopy || {};
  const key = ch === "xiaohongshu" ? "xhs" : ch;
  const entry = pc[key] ?? pc[ch] ?? legacy[key] ?? legacy[ch] ?? "";
  if (typeof entry === "string") return entry;
  if (entry && typeof entry.body === "string") return entry.body;
  return "";
}
function buildCopyPatch(asset, ch, text) {
  const key = ch === "xiaohongshu" ? "xhs" : ch;
  const prev = asset.publishCopies ? JSON.parse(JSON.stringify(asset.publishCopies)) : {};
  const existing = prev[key] && typeof prev[key] === "object" ? prev[key] : { title: asset.title || "", tags: [] };
  prev[key] = { ...existing, body: text };
  return prev;
}

const state = {
  view: "library",
  byoaJobs: [],
  byoaSkillsCatalog: null,
  byoaSelectedAction: "brand-rewrite",
  byoaSelectedJobId: "",
  byoaDiffData: null,
  byoaHandoffMode: "offline_file",
  byoaHandoffWorkId: "",
  byoaHandoffProjectId: "",
  byoaHandoffBrandId: "",
  byoaManualScopeOverride: false,
  byoaLastSyncedWorkId: "",
  byoaHandoffChannels: "wechat,xhs",
  channelEditions: [],
  channelCapabilities: [],
  channelAvailableEJobs: [],
  channelCalendarSlots: [],
  channelTimeline: [],
  channelSelectedEditionId: "",
  channelMobileTab: "edit",
  channelEditorSection: "body",
  channelPreviewData: null,
  channelFilter: "all",
  byoaLastBrief: null,
  byoaLastEvalPacket: null,
  byoaBusy: false,
  mountedSources: [],
  sourceFilterId: "all",
  sourceKindFilter: "all",
  sourceMediaRoleFilter: "all",
  sourceAvailFilter: "all",
  sourceSearch: "",
  sourcePage: 1,
  sourceItemsResp: { mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: [] },
  selectedSourceWorkId: null,
  selectedChapterPath: null,
  sourceReaderData: null,
  sourceWizard: { step: 1, dirPath: "", label: "", accessTier: "index_only", projectId: "", brandId: "", subpathText: "", preview: null, error: "" },
  workspace: null,
  productFilter: "all",
  kindFilter: "all",
  silentOnly: false,
  commentOnly: false,
  kitCategory: "all",
  kitItems: [],
  kitCounts: null,
  kitLoaded: false,
  kitPlayingId: null,
  statusFilter: "all",
  localeFilter: "all",
  authorFilter: "all",
  favOnly: false,
  readyOnly: false,
  newOnly: false,
  redoOnly: false,
  immersive: false,
  railCollapsed: false,
  search: "",
  brands: { umbrella: { author: "Creator", handle: "@creator", website: "" }, products: [], contentSources: [], ledgerPath: "" },
  assets: [],
  works: [],
  worksMeta: { socialWorksDir: "", jobsDir: "" },
  gitStatus: { isGitRepo: false, branch: "", changedCount: 0, clean: true },
  calendarPlan: null,
  timelineData: null,
  insightsReport: null,
  byoaInsights: null,
  byoaInsightsFilters: { platform: "all", source: "all", window: "all" },
  byoaInsightsSelectedPostKey: "",
  byoaInsightsSearchQuery: "",
  byoaInsightsPageLimit: 30,
  byoaInsightsFeedbackPreview: null,
  byoaInsightsLearningFormOpen: false,
  byoaInsightsCounterCardId: "",
  calendarMode: "week",
  timelineMode: "feed",
  timelineFilter: "all",
  selectedWorkId: null,
  workPlatform: "xhs",
  workImageIndex: 0,
  workMediaView: "single",
  workLightboxOpen: false,
  workLightboxZoom: false,
  workLightboxGrid: false,
  workSearch: "",
  workSort: "weight",
  workTierFilter: "all",
  workAuthorFilter: "all",
  workRatingDraft: null,
  knownActors: ["gemini", "codex", "claude", "cursor", "agy", "grok-bot", "chatgpt", "human", "aimake"],
  workForbidden: (() => { try { return localStorage.getItem("aimake_v3_forbidden_terms") || ""; } catch { return ""; } })(),
  lastCuaPrompt: "",
  templates: [],
  analytics: null,
  selectedAssetId: null,
  slideIndex: 0,
  slideCount: 1,
  inspectorTab: "copy",
  copyChannel: "xhs",
  showRightPanel: true,
  themePref: "system",
  worksSubMode: "pack",
  workEditorState: null,
  workEditorDraft: "",
  workEditorConflict: null,
  workEditorSelectedPara: "",
  workEditorMobileTab: "editor",
  workEditorOutlineOpen: false,
  workEditorPreviewWidth: "mobile",
  workEditorRightTab: "preview",
  kbQuery: "",
  kbRequiredTier: "local_agent",
  kbBrandId: "",
  kbProjectId: "",
  kbScopeWorkId: "",
  kbResult: null,
  handbooksExport: null,
  lastFocusEl: null,
};

const $ = (sel) => document.querySelector(sel);

function uiIcon(name, size = 14) {
  const s = Number(size) || 14;
  const p = {
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    "heart-filled": '<path fill="currentColor" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    redo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M17 3v18"/><path d="M3 12h18"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    "volume-x": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  };
  return '<span class="v3-ico" aria-hidden="true"><svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (p[name] || '') + '</svg></span>';
}

function safeExternalUrl(raw) {
  const u = String(raw || "").trim();
  return /^https?:\\/\\//i.test(u) ? u : "";
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

function isEffectiveDarkTheme() {
  if (state.themePref === "dark") return true;
  if (state.themePref === "light") return false;
  return Boolean(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
}
function isWorkEditorDirty() {
  return Boolean(
    state.view === "works" &&
    state.worksSubMode === "editor" &&
    state.workEditorState &&
    !state.workEditorState.error &&
    state.workEditorDraft !== state.workEditorState.content
  );
}
function confirmDiscardUnsavedDraft() {
  if (!isWorkEditorDirty()) return true;
  if (typeof window !== "undefined" && typeof window.confirm === "function") {
    return window.confirm("当前原稿有未保存的修改，确定离开并放弃未保存改动吗？");
  }
  return true;
}
function applyTheme(pref) {
  state.themePref = pref || "system";
  if (state.themePref === "light" || state.themePref === "dark") {
    document.documentElement.setAttribute("data-theme", state.themePref);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try { localStorage.setItem("aimake_v3_theme_pref", state.themePref); } catch {}
  document.querySelectorAll("[data-theme-pref]").forEach((b) => {
    b.classList.toggle("active", b.dataset.themePref === state.themePref);
  });
  const themeBtn = $("#btn-theme-toggle") || (typeof cachedThemeToggleBtn !== "undefined" ? cachedThemeToggleBtn : null);
  if (themeBtn) {
    const darkNow = isEffectiveDarkTheme();
    themeBtn.setAttribute("aria-pressed", String(darkNow));
    themeBtn.setAttribute("title", darkNow ? "切换到浅色主题" : "切换到深色主题");
    themeBtn.innerHTML = darkNow
      ? '<svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
      : '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
  if (typeof window.__aimakeInvokeNative === "function") {
    window.__aimakeInvokeNative("setAppearance", { mode: state.themePref }).catch(() => {});
  }
}
try {
  const saved = localStorage.getItem("aimake_v3_theme_pref");
  applyTheme((saved === "light" || saved === "dark" || saved === "system") ? saved : "system");
} catch { applyTheme("system"); }

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2400);
}

window.addEventListener("unhandledrejection", (ev) => {
  const reason = ev && ev.reason;
  const msg = (reason && reason.message) ? reason.message : String(reason || "请求失败");
  toast("操作失败：" + msg);
});

const _apiGetCache = new Map();
const _apiInFlight = new Map();
function invalidateClientApiCache() { _apiGetCache.clear(); }

async function api(path, opts = {}) {
  const method = String((opts && opts.method) || "GET").toUpperCase();
  const isGet = method === "GET" && !path.includes("refresh=1");
  if (!isGet) invalidateClientApiCache();
  if (isGet) {
    const hit = _apiGetCache.get(path);
    if (hit && hit.exp > Date.now()) return hit.data;
    const inflight = _apiInFlight.get(path);
    if (inflight) return inflight;
  }
  const reqP = (async () => {
    const res = await fetch(path, {
      headers: { "content-type": "application/json" },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
    if (isGet) _apiGetCache.set(path, { data, exp: Date.now() + 8000 });
    return data;
  })();
  if (isGet) {
    _apiInFlight.set(path, reqP);
    reqP.finally(() => _apiInFlight.delete(path));
  } else {
    reqP.finally(() => invalidateClientApiCache());
  }
  return reqP;
}

function v3Dialog(opts = {}) {
  return new Promise((resolve) => {
    const modal = $("#v3-dialog-modal");
    const titleEl = $("#v3-dialog-title");
    const msgEl = $("#v3-dialog-msg");
    const wrap = $("#v3-dialog-input-wrap");
    const inp = $("#v3-dialog-input");
    const okBtn = $("#v3-dialog-ok");
    const cancelBtn = $("#v3-dialog-cancel");
    const xBtn = $("#v3-dialog-x");
    titleEl.textContent = opts.title || "确认操作";
    msgEl.textContent = opts.message || "";
    msgEl.style.display = opts.message ? "" : "none";
    okBtn.textContent = opts.okText || "确定";
    cancelBtn.textContent = opts.cancelText || "取消";
    okBtn.className = opts.danger ? "v3-btn v3-btn-danger" : "v3-btn v3-btn-primary";
    if (opts.input) {
      wrap.style.display = "";
      inp.type = opts.inputType || "text";
      inp.placeholder = opts.placeholder || "";
      inp.value = opts.defaultValue || "";
    } else {
      wrap.style.display = "none";
      inp.value = "";
    }
    const done = (val) => {
      modal.classList.remove("open");
      document.removeEventListener("keydown", onKey);
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      xBtn.onclick = null;
      modal.onclick = null;
      resolve(val);
    };
    const submit = () => done(opts.input ? inp.value : true);
    const cancel = () => done(opts.input ? null : false);
    const onKey = (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); cancel(); }
      else if (ev.key === "Enter" && !ev.isComposing && ev.keyCode !== 229 && (!opts.input || document.activeElement === inp)) { ev.preventDefault(); submit(); }
    };
    okBtn.onclick = submit;
    cancelBtn.onclick = cancel;
    xBtn.onclick = cancel;
    modal.onclick = (ev) => { if (ev.target === modal) cancel(); };
    document.addEventListener("keydown", onKey);
    modal.classList.add("open");
    setTimeout(() => { if (opts.input) { inp.focus(); inp.select && inp.select(); } else okBtn.focus(); }, 20);
  });
}

document.addEventListener("keydown", (ev) => {
  const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : "";
  const typing = tag === "input" || tag === "textarea" || (ev.target && ev.target.isContentEditable);
  if (typing && ev.key === "Escape") {
    try { ev.target.blur(); } catch {}
    return;
  }
  if (!typing && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
    if (ev.key === "Escape" && state.immersive) {
      const hasOpenOverlay = Boolean(document.querySelector(".v3-modal-backdrop.open") || state.workEditorOutlineOpen);
      if (!hasOpenOverlay) {
        ev.preventDefault();
        toggleImmersiveMode();
        return;
      }
    }
    if (ev.key === "f" || ev.key === "F") {
      if (state.view === "works" || state.view === "studio" || state.view === "library") {
        ev.preventDefault();
        toggleImmersiveMode();
        return;
      }
    }
    if (state.view === "studio") {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowUp" || ev.key === "k" || ev.key === "[") {
        ev.preventDefault(); stepStudioAsset(-1); return;
      }
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown" || ev.key === "j" || ev.key === "]") {
        ev.preventDefault(); stepStudioAsset(1); return;
      }
      if (/^[0-5]$/.test(ev.key)) {
        ev.preventDefault();
        if (typeof window.__aimakeStudioQuickRate === "function") window.__aimakeStudioQuickRate(Number(ev.key));
        return;
      }
      if (ev.key === "l" || ev.key === "L") {
        ev.preventDefault();
        if (typeof window.__aimakeStudioToggleFav === "function") window.__aimakeStudioToggleFav();
        return;
      }
      if (ev.key === "p" || ev.key === "P") {
        ev.preventDefault();
        if (typeof window.__aimakeStudioToggleReady === "function") window.__aimakeStudioToggleReady();
        return;
      }
      if (ev.key === "c" || ev.key === "C") {
        ev.preventDefault();
        if (!state.showRightPanel) { state.showRightPanel = true; renderStudio(); }
        setTimeout(() => { const ci = $("#review-comment-input"); if (ci) { ci.focus(); ci.scrollIntoView({ block: "nearest" }); } }, 20);
        return;
      }
      if (ev.key === "r" || ev.key === "R") {
        ev.preventDefault();
        const rb = $("#btn-rev-redo") || $("#btn-dock-redo");
        if (rb) rb.click();
        return;
      }
      if (ev.key === " ") {
        const v = document.querySelector(".v3-stage-video");
        if (v) { ev.preventDefault(); if (v.paused) v.play().catch(() => {}); else v.pause(); return; }
      }
    }
    if (state.view === "works" && !state.workLightboxOpen) {
      if (ev.key === "ArrowUp" || ev.key === "k" || ev.key === "[") {
        ev.preventDefault(); stepWorkItem(-1); return;
      }
      if (ev.key === "ArrowDown" || ev.key === "j" || ev.key === "]") {
        ev.preventDefault(); stepWorkItem(1); return;
      }
    }
  }
  if (state.view === "works" && !typing) {
    if (ev.key === "Escape" && state.workLightboxOpen) {
      ev.preventDefault();
      state.workLightboxOpen = false;
      state.workLightboxZoom = false;
      renderWorks();
      return;
    }
    if (ev.key === "ArrowLeft") {
      const hasArrows = Boolean($("#btn-work-img-prev") || $("#btn-lb-prev"));
      if (hasArrows) { ev.preventDefault(); if (typeof window.__aimakeSyncWorkSlide === "function") { window.__aimakeSyncWorkSlide(state.workImageIndex - 1); } else { state.workImageIndex -= 1; renderWorks(); } return; }
    }
    if (ev.key === "ArrowRight") {
      const hasArrows = Boolean($("#btn-work-img-next") || $("#btn-lb-next"));
      if (hasArrows) { ev.preventDefault(); if (typeof window.__aimakeSyncWorkSlide === "function") { window.__aimakeSyncWorkSlide(state.workImageIndex + 1); } else { state.workImageIndex += 1; renderWorks(); } return; }
    }
    if (ev.key === " " && !state.workLightboxOpen && $("#btn-work-lightbox-open")) {
      ev.preventDefault();
      state.workLightboxOpen = true;
      state.workLightboxZoom = false;
      state.workLightboxGrid = false;
      renderWorks();
      return;
    }
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    document.querySelectorAll(".v3-modal-backdrop.open").forEach((m) => {
      if (m.id !== "v3-dialog-modal") m.classList.remove("open");
    });
  }
});

function getProduct(id) {
  const found = state.brands.products.find((p) => p.id === id);
  if (!found) return { id, name: id || "未分类", color: "#6f6e6a", tagline: "" };
  return { ...found, color: found.primaryColor || found.color || "#6f6e6a" };
}

function fmtDur(sec) {
  if (!sec || !Number.isFinite(sec)) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function isRecentNew(iso) {
  if (!iso) return false;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return false;
  return (Date.now() - t) <= 48 * 3600 * 1000;
}
function normalizeAuthor(raw) {
  return String(raw || "").replace(/\\s+/g, " ").trim();
}
function authorToneClass(author) {
  const s = normalizeAuthor(author).toLowerCase();
  if (!s) return "";
  if (s.includes("gemini")) return "tone-gemini";
  if (s.includes("codex") || s.includes("openai")) return "tone-codex";
  if (s.includes("claude")) return "tone-claude";
  if (s.includes("cursor")) return "tone-cursor";
  if (s === "agy" || s.includes("antigravity")) return "tone-agy";
  if (s.includes("grok")) return "tone-grok";
  if (s === "human" || s.includes("chico")) return "tone-human";
  return "";
}
function authorBadgeHtml(author, compact = false) {
  const clean = normalizeAuthor(author);
  if (!clean) return "";
  const tone = authorToneClass(clean);
  return '<span class="v3-author-badge ' + tone + (compact ? ' is-compact' : '') + '" title="作者 / 创建者：' + esc(clean) + '"><span class="v3-author-dot"></span>' + esc(clean) + '</span>';
}
function collectAuthorStats(items) {
  const counts = new Map();
  let missingCount = 0;
  for (const it of items || []) {
    const a = normalizeAuthor(it && it.author);
    if (!a) {
      missingCount += 1;
      continue;
    }
    const key = a.toLowerCase();
    const prev = counts.get(key);
    if (prev) prev.count += 1;
    else counts.set(key, { name: a, count: 1 });
  }
  const list = Array.from(counts.values()).sort((x, y) => y.count - x.count || x.name.localeCompare(y.name));
  return { list, missingCount };
}
function syncAuthorPresetsDatalist() {
  const dl = $("#v3-author-presets");
  if (!dl) return;
  const seen = new Map();
  const addVal = (v) => {
    const c = normalizeAuthor(v);
    if (c && !seen.has(c.toLowerCase())) seen.set(c.toLowerCase(), c);
  };
  (state.knownActors || []).forEach(addVal);
  (state.assets || []).forEach((a) => addVal(a.author));
  (state.works || []).forEach((w) => addVal(w.author));
  dl.innerHTML = Array.from(seen.values()).map((v) => '<option value="' + esc(v) + '"></option>').join("");
}
function kindLabel(k) {
  return k === "video" ? "视频" : k === "voiceover" ? "配音" : k === "deck" ? "图文" : k;
}

function statusLabel(s) {
  return s === "published" ? "已发布" : s === "review" ? "待审" : s === "archived" ? "归档" : "草稿";
}

function cleanTitle(raw, maxLen) {
  const s = String(raw || "").replace(/\`/g, "").replace(/\\s+/g, " ").trim();
  if (!maxLen || s.length <= maxLen) return s;
  return s.slice(0, Math.max(1, maxLen - 1)).trimEnd() + "…";
}

function canonicalBrandKey(nameOrId) {
  return String(nameOrId || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

function normalizedBrandProducts() {
  const raw = (state.brands && Array.isArray(state.brands.products)) ? state.brands.products : [];
  const byKey = new Map();
  for (const p of raw) {
    const key = canonicalBrandKey(p.name || p.id) || String(p.id || "");
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        id: p.id,
        name: p.name || p.id,
        color: p.primaryColor || p.color || "#6f6e6a",
        aliasIds: [p.id],
      });
    } else {
      if (!existing.aliasIds.includes(p.id)) existing.aliasIds.push(p.id);
      if (existing.color === "#6f6e6a" && (p.primaryColor || p.color)) {
        existing.color = p.primaryColor || p.color;
      }
    }
  }
  return Array.from(byKey.values());
}

function brandAliasSet(prodId) {
  if (!prodId || prodId === "all") return null;
  const hit = normalizedBrandProducts().find((g) => g.id === prodId || g.aliasIds.includes(prodId));
  return new Set(hit ? hit.aliasIds : [prodId]);
}

function inferLinkedWork(asset) {
  if (!asset || !Array.isArray(state.works) || !state.works.length) return null;
  if (asset.linkedWorkId) {
    const exact = state.works.find((w) => w.workId === asset.linkedWorkId);
    if (exact) return exact;
  }
  const hay = (String(asset.id || "") + " " + String(asset.title || "") + " " + String(asset.productId || "")).toLowerCase();
  const norm = hay.replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ");
  let best = null, bestScore = 0;
  for (const w of state.works) {
    const wid = String(w.workId || "").toLowerCase();
    const wtitle = String(w.title || "").toLowerCase();
    let score = 0;
    const tokens = wid.split(/[-_]+/).filter((t) => t.length >= 3 && !["promo","video","deck","card","pack","v1","v2","v3","v4","v5","zh","en"].includes(t));
    for (const tk of tokens) {
      if (norm.includes(tk)) score += tk.length >= 6 ? 3 : 2;
    }
    const pid = String(asset.productId || "").toLowerCase();
    if (pid && pid !== "general" && (wid.includes(pid) || wtitle.includes(pid))) score += 4;
    if (score > bestScore) { bestScore = score; best = w; }
  }
  return bestScore >= 3 ? best : null;
}
function findLinkedAssetsForWork(work) {
  if (!work || !Array.isArray(state.assets)) return [];
  const wid = String(work.workId || "").toLowerCase();
  const tokens = wid.split(/[-_]+/).filter((t) => t.length >= 4 && !["local","promo","tools","social","works","video"].includes(t));
  return getUnifiedLibraryItems().filter((a) => {
    if (a.linkedWorkId === work.workId) return true;
    const hay = (String(a.id || "") + " " + String(a.title || "") + " " + String(a.productId || "")).toLowerCase();
    if (a.productId && wid.includes(String(a.productId).toLowerCase()) && String(a.productId).length >= 4) return true;
    return tokens.some((tk) => hay.includes(tk));
  }).slice(0, 8);
}
let _unifiedItemsCache = { assets: null, works: null, products: null, sig: "", items: [] };
function getUnifiedLibraryItems() {
  const base = Array.isArray(state.assets) ? state.assets : [];
  const works = Array.isArray(state.works) ? state.works : [];
  const brandProds = (state.brands && Array.isArray(state.brands.products)) ? state.brands.products : null;
  let worksSig = String(base.length) + ":" + String(works.length);
  for (let i = 0; i < works.length; i++) {
    const w = works[i];
    worksSig += "|" + (w.workId || "") + ":" + (w.updatedAt || "") + ":" + (w.publishTier || "") + ":" + (w.rating?.stars || 0) + ":" + (w.rating?.readyToPublish ? 1 : 0);
  }
  if (
    _unifiedItemsCache.assets === base &&
    _unifiedItemsCache.works === works &&
    _unifiedItemsCache.products === brandProds &&
    _unifiedItemsCache.sig === worksSig
  ) {
    return _unifiedItemsCache.items;
  }
  const normalizedBrands = normalizedBrandProducts().map((p) => ({ id: p.id, low: String(p.id || "").toLowerCase() }));
  const workItems = works.map((w) => {
    const imgs = (w.assets || []).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f));
    const coverImg = imgs[0] || (w.assets && w.assets[0]) || "";
    const widLow = String(w.workId || "").toLowerCase();
    let inferredProd = "general";
    for (let i = 0; i < normalizedBrands.length; i++) {
      const p = normalizedBrands[i];
      if (p.low && widLow.includes(p.low)) { inferredProd = p.id; break; }
    }
    const pubCount = Object.values(w.channels || {}).filter((ch) => ch && ch.status === "published").length;
    return {
      id: "work:" + w.workId,
      __fromWork: true,
      workId: w.workId,
      kind: "deck",
      productId: inferredProd,
      projectId: inferredProd,
      title: cleanTitle(w.title),
      author: w.author || "",
      aspectRatio: imgs.length > 0 ? ("3:4 · " + imgs.length + "图") : "纯文本",
      slideCount: imgs.length,
      coverUrl: coverImg ? workMediaUrl(w.workId, coverImg) : "",
      status: pubCount > 0 ? "published" : "review",
      locale: "zh-CN",
      favorite: Boolean(w.publishTier === "priority"),
      readyToPublish: Boolean(w.rating && w.rating.readyToPublish),
      rating: Number(w.rating?.stars || 0),
      updatedAt: w.updatedAt || "",
      createdAt: w.updatedAt || "",
      tags: Object.keys(w.channels || {}),
      publishCopies: { xhs: w.channels?.xhs?.body || "", x: w.channels?.x?.body || "" },
    };
  });
  const items = [...workItems, ...base];
  _unifiedItemsCache = { assets: base, works, products: brandProds, sig: worksSig, items };
  return items;
}
function filteredAssets() {
  const q = state.search.trim().toLowerCase();
  const aliasSet = brandAliasSet(state.productFilter);
  return getUnifiedLibraryItems().filter((a) => {
    if (aliasSet && !aliasSet.has(a.productId)) return false;
    if (state.kindFilter !== "all" && a.kind !== state.kindFilter) return false;
    if (state.statusFilter !== "all" && a.status !== state.statusFilter) return false;
    if (state.localeFilter !== "all" && a.locale !== state.localeFilter) return false;
    if (state.authorFilter && state.authorFilter !== "all") {
      const aNorm = normalizeAuthor(a.author);
      if (state.authorFilter === "__none__") {
        if (aNorm) return false;
      } else if (!aNorm || aNorm.toLowerCase() !== String(state.authorFilter).toLowerCase()) {
        return false;
      }
    }
    if (state.favOnly && !a.favorite && !(Number(a.rating || 0) >= 4)) return false;
    if (state.readyOnly && !a.readyToPublish) return false;
    if (state.newOnly && !isRecentNew(a.updatedAt || a.createdAt)) return false;
    if (state.redoOnly && !a.redoRequested) return false;
    if (state.silentOnly && !(a.kind === "video" && a.hasAudio === false)) return false;
    if (state.commentOnly && !((a.comments || []).some((cm) => !cm.resolved))) return false;
    if (q) {
      const hay = (a.title + " " + a.productId + " " + a.projectId + " " + (a.author || "") + " " + (a.tags || []).join(" ")).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    const statusOrd = { published: 0, review: 1, draft: 2, archived: 3 };
    const so = (statusOrd[a.status] ?? 2) - (statusOrd[b.status] ?? 2);
    if (so !== 0) return so;
    const raPub = a.readyToPublish ? 1 : 0;
    const rbPub = b.readyToPublish ? 1 : 0;
    if (rbPub !== raPub) return rbPub - raPub;
    const fa = a.favorite ? 1 : 0;
    const fb = b.favorite ? 1 : 0;
    if (fb !== fa) return fb - fa;
    const ra = Number(a.rating || 0);
    const rb = Number(b.rating || 0);
    if (rb !== ra) return rb - ra;
    const ord = { deck: 0, video: 1, voiceover: 2 };
    const ko = (ord[a.kind] ?? 3) - (ord[b.kind] ?? 3);
    if (ko !== 0) return ko;
    return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
  });
}

function findWorkEntry(idOrSlug) {
  if (!idOrSlug) return null;
  return (
    state.works.find((w) => w.workId === idOrSlug || w.canonicalWorkId === idOrSlug || w.legacySlug === idOrSlug) ||
    null
  );
}
function syncWorkUrl(workId, viewName) {
  try {
    const u = new URL(window.location.href);
    if (viewName) u.searchParams.set("view", viewName);
    if (workId) u.searchParams.set("work", workId);
    else u.searchParams.delete("work");
    u.searchParams.delete("kind");
    u.searchParams.delete("product");
    u.searchParams.delete("status");
    const resolvedView = viewName || u.searchParams.get("view");
    if (resolvedView === "works" && state.workAuthorFilter && state.workAuthorFilter !== "all") {
      u.searchParams.set("author", state.workAuthorFilter);
    } else {
      u.searchParams.delete("author");
    }
    u.searchParams.delete("asset");
    if (resolvedView === "studio" && state.selectedAssetId) u.searchParams.set("asset", state.selectedAssetId);
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}
function syncLibraryUrl() {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("view", "library");
    u.searchParams.delete("work");
    u.searchParams.delete("asset");
    if (state.productFilter && state.productFilter !== "all") u.searchParams.set("product", state.productFilter);
    else u.searchParams.delete("product");
    if (state.kindFilter && state.kindFilter !== "all") u.searchParams.set("kind", state.kindFilter);
    else u.searchParams.delete("kind");
    if (state.statusFilter && state.statusFilter !== "all") u.searchParams.set("status", state.statusFilter);
    else u.searchParams.delete("status");
    if (state.authorFilter && state.authorFilter !== "all") u.searchParams.set("author", state.authorFilter);
    else u.searchParams.delete("author");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}
function openWork(idOrSlug, targetView = "works") {
  const matched = findWorkEntry(idOrSlug);
  if (!matched && idOrSlug) return toast("作品未连接或名称有冲突，请检查来源后重新选择");
  const resolvedId = matched ? matched.workId : idOrSlug;
  if (resolvedId) {
    state.selectedWorkId = resolvedId;
    state.workImageIndex = 0;
    state.lastCuaPrompt = "";
    try { localStorage.setItem("aimake_v3_last_work_id", resolvedId); } catch {}
  }
  state.view = targetView;
  document.body.classList.remove("v3-rail-open");
  syncWorkUrl(resolvedId, targetView);
  render();
}
function getLastWorkId() {
  try { return localStorage.getItem("aimake_v3_last_work_id") || ""; } catch { return ""; }
}

function setNavCount(selector, count, tooltipFn) {
  const el = $(selector);
  if (!el) return;
  const n = Math.max(0, Number(count) || 0);
  el.textContent = String(n);
  const isZero = n <= 0;
  el.classList.toggle("is-zero", isZero);
  el.setAttribute("aria-hidden", isZero ? "true" : "false");
  const tip = !isZero && typeof tooltipFn === "function" ? tooltipFn(n) : "";
  if (tip) el.setAttribute("title", tip);
  else el.removeAttribute("title");
}

function renderRail() {
  const unifiedItems = getUnifiedLibraryItems();
  setNavCount("#nav-count-all", unifiedItems.length, (n) => "共 " + n + " 项素材资产");
  setNavCount("#nav-count-works", state.works.length, (n) => "共 " + n + " 篇作品原稿");
  const chScheduled = (state.channelCalendarSlots || []).filter((x) => x.status === "scheduled").length;
  const baseScheduled = (state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter((x) => x.status === "scheduled").length : 0);
  setNavCount("#nav-count-calendar", Math.max(baseScheduled, chScheduled), (n) => n + " 条待发布排期");
  const timelineCount = (state.timelineData && state.timelineData.totalPublished ? state.timelineData.totalPublished : 0);
  setNavCount("#nav-count-timeline", timelineCount, (n) => "已记录 " + n + " 条上线回执");
  const gIns = state.byoaInsights;
  const gCnt = gIns && typeof gIns.validPostCount === "number" ? gIns.validPostCount : (gIns && Array.isArray(gIns.posts) ? gIns.posts.length : null);
  const insightsCount = gCnt !== null ? gCnt : (state.insightsReport && state.insightsReport.kpis && !state.insightsReport.lowConfidence ? state.insightsReport.kpis.pendingDecisionsCount : 0);
  setNavCount("#nav-count-insights", insightsCount, (n) => n + " 条有效复盘样本");
  const activeSourcesCount = (state.mountedSources || []).filter((s) => s.status !== "detached").length;
  setNavCount("#nav-count-sources", activeSourcesCount, (n) => "已挂载 " + n + " 份参考资料");
  const allJobs = state.byoaJobs || [];
  const activeJobs = allJobs.filter((j) => j.state !== "completed" && j.state !== "aborted").length;
  setNavCount("#nav-count-handoff", allJobs.length, (n) => activeJobs > 0 ? (n + " 条 Agent 交接任务（进行中 " + activeJobs + "）") : ("共 " + n + " 条 Agent 交接任务"));
  setNavCount("#nav-count-channels", (state.channelEditions || []).length, (n) => "已生成 " + n + " 份渠道适配版");
  const pubEl = $("#nav-count-pub");
  if (pubEl) {
    pubEl.textContent = "";
    pubEl.classList.add("is-zero");
    pubEl.setAttribute("aria-hidden", "true");
    pubEl.removeAttribute("title");
  }
  const cur = state.assets.find((a) => a.id === state.selectedAssetId);
  const studioTagEl = $("#nav-studio-tag");
  if (studioTagEl) {
    const tagText = cur ? kindLabel(cur.kind) : "";
    studioTagEl.textContent = tagText;
    studioTagEl.classList.toggle("is-zero", !tagText);
    studioTagEl.setAttribute("aria-hidden", tagText ? "false" : "true");
    if (tagText) studioTagEl.setAttribute("title", "当前精修：" + tagText);
    else studioTagEl.removeAttribute("title");
  }

  document.querySelectorAll(".v3-nav-btn[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === state.view);
  });

  const counts = {};
  for (const a of unifiedItems) counts[a.productId] = (counts[a.productId] || 0) + 1;
  const NOISE_BRAND_KEYS = new Set(["llm", "blog", "open"]);
  const rows = [
    { id: "all", name: "全部项目", color: "#6f6e6a", count: unifiedItems.length },
    ...normalizedBrandProducts()
      .map((p) => ({ id: p.id, name: p.name, color: p.color, count: p.aliasIds.reduce((sum, id) => sum + (counts[id] || 0), 0) }))
      .filter((r) => r.id === state.productFilter || !NOISE_BRAND_KEYS.has(canonicalBrandKey(r.name))),
  ];
  const MAX_VISIBLE_PRODS = 12;
  const visibleRows = (state.expandAllProducts || rows.length <= MAX_VISIBLE_PRODS)
    ? rows
    : rows.filter((r, i) => i < MAX_VISIBLE_PRODS || r.id === state.productFilter);
  const hiddenProdCount = Math.max(0, rows.length - visibleRows.length);
  $("#product-list").innerHTML = visibleRows.map((r) => \`
    <button class="v3-prod-item \${state.productFilter === r.id ? "active" : ""}" data-prod="\${esc(r.id)}">
      <span class="v3-dot" style="background:\${esc(r.color)}"></span>
      <span class="v3-prod-name">\${esc(r.name)}</span>
      <span class="v3-count tabular\${r.count <= 0 ? " is-zero" : ""}"\${r.count <= 0 ? ' aria-hidden="true"' : ' title="共 ' + r.count + ' 项素材"'}>\${r.count}</span>
    </button>
  \`).join("") + (rows.length > MAX_VISIBLE_PRODS
    ? \`<button type="button" class="v3-prod-item" id="btn-toggle-more-prods" style="color:var(--ink-muted);font-size:12px;">\${state.expandAllProducts ? "收起项目目录" : ("展开更多 " + hiddenProdCount + " 个项目…")}</button>\`
    : "");
  const moreProdBtn = $("#btn-toggle-more-prods");
  if (moreProdBtn) moreProdBtn.onclick = () => { state.expandAllProducts = !state.expandAllProducts; renderRail(); };
  document.querySelectorAll("[data-prod]").forEach((el) => {
    el.onclick = () => {
      const nextProd = el.dataset.prod;
      if (state.productFilter === nextProd && state.view === "library") return;
      state.productFilter = nextProd;
      if (state.view === "library") {
        document.querySelectorAll("[data-prod]").forEach((b) => b.classList.toggle("active", b.dataset.prod === nextProd));
        const prodName = nextProd === "all" ? "全部项目" : getProduct(nextProd).name;
        const titleEl = $("#topbar .v3-page-title");
        const countEl = $("#topbar .v3-meta-inline");
        if (titleEl) titleEl.textContent = prodName;
        if (countEl) countEl.textContent = filteredAssets().length + " 项";
        const aliasSet = brandAliasSet(nextProd);
        const scoped = aliasSet ? getUnifiedLibraryItems().filter((a) => aliasSet.has(a.productId)) : getUnifiedLibraryItems();
        const kindCounts = {
          all: scoped.length,
          video: scoped.filter((a) => a.kind === "video").length,
          deck: scoped.filter((a) => a.kind === "deck").length,
          voiceover: scoped.filter((a) => a.kind === "voiceover").length,
        };
        if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-clear-prod-scope")) $("#btn-clear-prod-scope").onclick = () => { state.productFilter = "all"; syncLibraryUrl(); render(); };
  if ($("#btn-lib-new-only")) $("#btn-lib-new-only").onclick = () => { state.newOnly = !state.newOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-comment-only")) $("#btn-lib-comment-only").onclick = () => { state.commentOnly = !state.commentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-silent-only")) $("#btn-lib-silent-only").onclick = () => { state.silentOnly = !state.silentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-redo-only")) $("#btn-lib-redo-only").onclick = () => { state.redoOnly = !state.redoOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-ready-only")) $("#btn-lib-ready-only").onclick = () => { state.readyOnly = !state.readyOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  document.querySelectorAll("[data-kind]").forEach((b) => {
          const sp = b.querySelector(".v3-count");
          if (sp && b.dataset.kind in kindCounts) sp.textContent = String(kindCounts[b.dataset.kind]);
        });
        syncLibraryUrl();
        renderLibrary();
        return;
      }
      if (state.view === "studio" || state.view === "overview") state.view = "library";
      if (state.view === "library") syncLibraryUrl();
      render();
    };
  });
}

function applySavedLayoutWidths() {
  try {
    const r = document.documentElement;
    const saved = JSON.parse(localStorage.getItem("aimake_v3_layout_widths") || "{}");
    if (saved.rail) r.style.setProperty("--rail-w", saved.rail + "px");
    if (saved.worksList) r.style.setProperty("--works-list-w", saved.worksList + "px");
    if (saved.worksQa) r.style.setProperty("--works-qa-w", saved.worksQa + "px");
    if (saved.inspector) r.style.setProperty("--inspector-w", saved.inspector + "px");
  } catch {}
}
function saveLayoutWidth(key, val) {
  try {
    const saved = JSON.parse(localStorage.getItem("aimake_v3_layout_widths") || "{}");
    saved[key] = Math.round(val);
    localStorage.setItem("aimake_v3_layout_widths", JSON.stringify(saved));
  } catch {}
}
function toggleImmersiveMode() {
  state.immersive = !state.immersive;
  const app = document.querySelector(".v3-app");
  if (app) app.classList.toggle("immersive", state.immersive);
  const btn = document.getElementById("btn-toggle-immersive");
  if (btn) {
    btn.classList.toggle("active", state.immersive);
    btn.innerHTML = state.immersive ? (uiIcon("panel", 13) + " 恢复侧栏") : (uiIcon("maximize", 13) + " 沉浸模式");
  }
  const panelBtn = document.getElementById("btn-toggle-panel");
  if (panelBtn) {
    panelBtn.textContent = (!state.immersive && state.showRightPanel) ? "收起发稿栏" : "展开发稿栏";
  }
}
function bindOneResizer(panelSel, side, cssVar, saveKey, minW, maxW, defaultW) {
  const el = document.querySelector(panelSel);
  if (!el || el.querySelector(".v3-resizer")) return;
  const h = document.createElement("div");
  h.className = "v3-resizer " + side;
  h.title = "左右拖拽调整宽度（双击恢复默认）";
  el.appendChild(h);
  h.ondblclick = () => {
    document.documentElement.style.setProperty(cssVar, defaultW + "px");
    saveLayoutWidth(saveKey, defaultW);
  };
  h.onmousedown = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = el.getBoundingClientRect().width;
    h.classList.add("dragging");
    document.body.classList.add("v3-is-resizing");
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const raw = side === "right" ? (startW + dx) : (startW - dx);
      const nextW = raw < 95 ? 0 : Math.max(minW, Math.min(maxW, raw));
      document.documentElement.style.setProperty(cssVar, nextW + "px");
      saveLayoutWidth(saveKey, nextW);
    };
    const onUp = () => {
      h.classList.remove("dragging");
      document.body.classList.remove("v3-is-resizing");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };
}
function attachPanelResizers() {
  bindOneResizer(".v3-rail", "right", "--rail-w", "rail", 168, 360, 224);
  bindOneResizer(".v3-works-list", "right", "--works-list-w", "worksList", 180, 420, 248);
  bindOneResizer(".v3-works-qa", "left", "--works-qa-w", "worksQa", 220, 480, 308);
  bindOneResizer(".v3-inspector", "left", "--inspector-w", "inspector", 240, 520, 348);
}
function ensureImmersiveTopbarBtn() {
  const left = document.querySelector("#topbar .v3-topbar-left");
  if (!left || document.getElementById("btn-toggle-immersive")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.id = "btn-toggle-immersive";
  b.className = "v3-btn v3-btn-ghost v3-btn-sm v3-btn-immersive" + (state.immersive ? " active" : "");
  b.title = "一键收起/恢复左右两侧栏，沉浸看作品（也可直接拖拽左右边框调宽）";
  b.innerHTML = state.immersive ? (uiIcon("panel", 13) + " 恢复侧栏") : (uiIcon("maximize", 13) + " 沉浸模式");
  b.onclick = toggleImmersiveMode;
  left.appendChild(b);
}
applySavedLayoutWidths();
function resetAllLayoutWidths() {
  const r = document.documentElement;
  r.style.setProperty("--rail-w", "224px");
  r.style.setProperty("--works-list-w", "248px");
  r.style.setProperty("--works-qa-w", "308px");
  r.style.setProperty("--inspector-w", "348px");
  try { localStorage.removeItem("aimake_v3_layout_widths"); } catch {}
}
function getCurrentVisibleWorks() {
  const q = (state.workSearch || "").trim().toLowerCase();
  const tierFilter = state.workTierFilter || "all";
  const authorFilter = state.workAuthorFilter || "all";
  let list = (state.works || []).filter((w) => {
    if (tierFilter === "recent_new" && !isRecentNew(w.updatedAt)) return false;
    if (tierFilter === "ai_ready" && !(w.rating && w.rating.readyToPublish)) return false;
    if (tierFilter === "priority" && w.publishTier !== "priority") return false;
    if (tierFilter === "publishable" && w.publishTier !== "priority" && w.publishTier !== "ready") return false;
    if (authorFilter !== "all") {
      const wa = normalizeAuthor(w.author);
      if (authorFilter === "__none__") {
        if (wa) return false;
      } else if (!wa || wa.toLowerCase() !== String(authorFilter).toLowerCase()) {
        return false;
      }
    }
    if (!q) return true;
    const hay = (w.workId + " " + w.title + " " + (w.author || "") + " " + Object.keys(w.channels || {}).join(" ")).toLowerCase();
    return hay.includes(q);
  });
  if (state.workSort === "weight") {
    const pubCnt = (w) => Object.values(w.channels || {}).filter((ch) => ch && ch.status === "published").length;
    list = [...list].sort((a, b) => {
      const pa = pubCnt(a) > 0 ? 1 : 0, pb = pubCnt(b) > 0 ? 1 : 0;
      if (pb !== pa) return pb - pa;
      const ra = (a.rating && a.rating.readyToPublish) ? 1 : 0, rb = (b.rating && b.rating.readyToPublish) ? 1 : 0;
      if (rb !== ra) return rb - ra;
      const wa = typeof a.publishWeight === "number" ? a.publishWeight : -1;
      const wb = typeof b.publishWeight === "number" ? b.publishWeight : -1;
      if (wb !== wa) return wb - wa;
      return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    });
  }
  return list;
}
function stepStudioAsset(delta) {
  const list = filteredAssets().filter((a) => !a.__fromWork);
  if (!list.length) return;
  const idx = list.findIndex((a) => a.id === state.selectedAssetId);
  const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
  const next = list[nextIdx];
  if (next && next.id !== state.selectedAssetId) {
    openAssetInStudio(next.id);
    toast((nextIdx + 1) + " / " + list.length + " · " + cleanTitle(next.title, 28));
  }
}
function stepWorkItem(delta) {
  const list = getCurrentVisibleWorks();
  if (!list.length) return;
  const idx = list.findIndex((w) => w.workId === state.selectedWorkId);
  const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
  const next = list[nextIdx];
  if (next && next.workId !== state.selectedWorkId) {
    state.workRatingDraft = null;
    openWork(next.workId, "works");
    toast((nextIdx + 1) + " / " + list.length + " · " + cleanTitle(next.title, 28));
  }
}
function stepActiveItem(delta) {
  if (state.view === "studio") return stepStudioAsset(delta);
  if (state.view === "works") return stepWorkItem(delta);
}`;
