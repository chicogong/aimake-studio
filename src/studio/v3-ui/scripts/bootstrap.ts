// Main render loop, refreshAll, local Git snapshot bar & DOM event bootstrap
export const V3_SCRIPT_BOOTSTRAP = `function stopActiveStageMedia() {
  try {
    document.querySelectorAll("#content video, #content audio").forEach((m) => {
      try { m.pause(); } catch {}
    });
  } catch {}
  if (state.view !== "library" || state.kindFilter !== "kit") stopKitAudio();
}
const V3_SECONDARY_VIEWS = new Set(["timeline", "insights", "sources", "handoff"]);
const V3_VALID_VIEWS = new Set(["overview", "library", "studio", "works", "sources", "handoff", "channels", "calendar", "timeline", "insights", "publish"]);
async function runWithButtonLock(btn, fn) {
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  try { return await fn(); } finally { btn.disabled = false; }
}
function syncNavDisclosure() {
  const det = document.getElementById("v3-nav-more");
  if (!det) return;
  if (V3_SECONDARY_VIEWS.has(state.view)) {
    det.open = true;
  } else if (!det.dataset.userToggled) {
    try { det.open = localStorage.getItem("aimake_v3_nav_more_open") === "1"; } catch {}
  }
  if (!det.dataset.bound) {
    det.dataset.bound = "1";
    det.addEventListener("toggle", () => {
      det.dataset.userToggled = "1";
      try { localStorage.setItem("aimake_v3_nav_more_open", det.open ? "1" : "0"); } catch {}
    });
  }
}

function render() {
  syncNavDisclosure();
  stopActiveStageMedia();
  const appEl = document.querySelector(".v3-app");
  if (appEl) appEl.classList.toggle("rail-collapsed", Boolean(state.railCollapsed));
  renderRail();
  renderTopbar();
  const tbLeft = document.querySelector("#topbar .v3-topbar-left");
  if (tbLeft && !tbLeft.querySelector("#btn-toggle-rail")) {
    const rb = document.createElement("button");
    rb.type = "button";
    rb.id = "btn-toggle-rail";
    rb.className = "v3-icon-btn";
    rb.title = state.railCollapsed ? "展开左侧栏" : "收起左侧栏，放大画布空间";
    rb.innerHTML = '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg>';
    rb.onclick = () => {
      state.railCollapsed = !state.railCollapsed;
      const app = document.querySelector(".v3-app");
      if (app) app.classList.toggle("rail-collapsed", state.railCollapsed);
      rb.title = state.railCollapsed ? "展开左侧栏" : "收起左侧栏，放大画布空间";
    };
    tbLeft.insertBefore(rb, tbLeft.firstChild);
  }
  injectResponsiveTopbarControls();
  const brandHdr = document.querySelector(".v3-brand-header");
  if (brandHdr && !brandHdr.dataset.ovBound) {
    brandHdr.dataset.ovBound = "1";
    brandHdr.title = "打开工作室大盘 (⌘⇧O)";
    brandHdr.addEventListener("click", () => openOverview(true));
  }
  document.querySelectorAll("#content video, #content audio").forEach((m) => { try { m.pause(); } catch {} });
  if ((state.view !== "library" || state.kindFilter !== "kit") && typeof stopKitAudio === "function") stopKitAudio();
  if (state.view === "overview") renderOverview();
  else if (state.view === "library") renderLibrary();
  else if (state.view === "studio") renderStudio();
  else if (state.view === "works") renderWorks();
  else if (state.view === "sources") renderSources();
  else if (state.view === "handoff") renderHandoff();
  else if (state.view === "channels") renderChannels();
  else if (state.view === "calendar") renderCalendar();
  else if (state.view === "timeline") renderTimeline();
  else if (state.view === "insights") renderInsights();
  else renderPublish();
}

async function refreshAll(opts = {}) {
  const force = Boolean(opts && opts.force);
  const awaitSecondary = Boolean(opts && opts.awaitSecondary);
  if (force) invalidateClientApiCache();
  // Phase 1: Single-roundtrip /api/v3/bootstrap (gzip + ETag/304) for instant first paint.
  const boot = await api(force ? "/api/v3/bootstrap?refresh=1" : "/api/v3/bootstrap");
  const brandsRes = boot.brands || {};
  state.brands = {
    creator: brandsRes.creator || brandsRes.umbrella || {},
    umbrella: brandsRes.creator || brandsRes.umbrella || {},
    products: brandsRes.products || [],
    contentSources: Array.isArray(brandsRes.contentSources) ? brandsRes.contentSources : [],
    socialWorksDir: brandsRes.socialWorksDir || "",
    ledgerPath: brandsRes.ledgerPath || "",
    promoStudioDir: brandsRes.promoStudioDir || "",
  };
  state.assets = Array.isArray(boot.assets) ? boot.assets : [];
  state.templates = Array.isArray(boot.templates) ? boot.templates : [];
  state.analytics = boot.analytics || null;
  state.workspace = boot.workspace && boot.workspace.ok ? boot.workspace : null;
  if (Array.isArray(boot.knownActors) && boot.knownActors.length) {
    state.knownActors = boot.knownActors;
  }
  syncAuthorPresetsDatalist();
  // Phase 2: Hydrate secondary tabs and git status non-blockingly in background after first paint.
  const phase2Promise = Promise.allSettled([
    refreshWorks(),
    refreshCalendarAndTimeline(),
    refreshMountedSources(),
    refreshByoaHandoff(),
    refreshByoaChannels(false),
  ]).then(() => {
    renderRail();
    if (V3_VALID_VIEWS.has(state.view) && state.view !== "studio") {
      render();
    }
  });
  const gitPromise = api(force ? "/api/v3/git/status?refresh=1" : "/api/v3/git/status")
    .then((gs) => { state.gitStatus = gs; renderGitBar(); if (state.view === "overview") renderOverview(); })
    .catch(() => { state.gitStatus = { isGitRepo: false, branch: "", changedCount: 0, clean: true }; renderGitBar(); if (state.view === "overview") renderOverview(); });
  if (awaitSecondary) {
    await Promise.allSettled([phase2Promise, gitPromise]);
  }
  if (!state.initialViewPicked) {
    state.initialViewPicked = true;
    try {
      const qs = new URLSearchParams(window.location.search);
      const qView = qs.get("view");
      const qWork = qs.get("work") || (window.location.hash.startsWith("#work=") ? decodeURIComponent(window.location.hash.slice(6)) : "");
      const qAsset = qs.get("asset") || "";
      const qProduct = (qs.get("product") || "").trim();
      const qKind = (qs.get("kind") || "").trim();
      const qStatus = (qs.get("status") || "").trim();
      const qAuthor = (qs.get("author") || "").trim();
      if (qProduct) {
        state.productFilter = qProduct;
      }
      if (qKind && ["all", "video", "deck", "voiceover"].includes(qKind)) {
        state.kindFilter = qKind;
      }
      if (qStatus && ["all", "draft", "review", "published"].includes(qStatus)) {
        state.statusFilter = qStatus;
      }
      if (qAuthor) {
        if (qView === "works" || (!qView && qWork)) {
          state.workAuthorFilter = qAuthor;
        } else {
          state.authorFilter = qAuthor;
        }
      }
      if (qWork) {
        const found = findWorkEntry(qWork);
        state.selectedWorkId = found ? found.workId : qWork;
      }
      if (qAsset) {
        state.selectedAssetId = qAsset;
      }
      if (qView && V3_VALID_VIEWS.has(qView)) {
        state.view = qView;
      } else if (qAsset) {
        state.view = "studio";
      } else if (qWork) {
        state.view = "works";
      } else if (qProduct || qKind || qStatus) {
        state.view = "library";
      } else if (state.view === "library" && state.assets.length === 0 && state.works.length > 0) {
        state.view = "works";
      }
    } catch {
      if (state.view === "library" && state.assets.length === 0 && state.works.length > 0) {
        state.view = "works";
      }
    }
  }
  render();
}

function renderGitBar() {
  const bar = $("#v3-git-bar");
  if (!bar) return;
  const g = state.gitStatus || {};
  if (!g.isGitRepo) {
    bar.style.display = "none";
    return;
  }
  bar.style.display = "block";
  const repoLabel = g.repoName || (g.repoRoot ? String(g.repoRoot).split("/").filter(Boolean).pop() : "作品仓");
  const branchName = g.branch || "main";
  const statusText = g.clean
    ? '<span style="color:#16a34a;">已存档</span>'
    : '<span style="color:var(--warn-ink);">' + g.changedCount + ' 项未存</span>';
  const titleTip = esc(
    "本地版本存档：" + repoLabel + " (" + branchName + ")" +
    (g.repoRoot ? " · " + g.repoRoot : "") +
    (g.clean ? " · 当前已全部存档" : " · " + g.changedCount + " 项未存档，仅本地 commit 不推送")
  );
  bar.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;" title="' + titleTip + '">' +
      '<div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;">' +
        '<strong style="color:var(--text);">' + esc(repoLabel) + '</strong> · ' + statusText +
      '</div>' +
      (!g.clean
        ? '<button class="v3-btn" id="btn-git-snapshot" title="预览改动并保存本地版本快照（不推送远端）" style="height:22px;padding:0 7px;font-size:11px;flex-shrink:0;">存档</button>'
        : '') +
    '</div>';
  const btnGitSnap = $("#btn-git-snapshot");
  if (btnGitSnap) {
    btnGitSnap.onclick = () => runWithButtonLock(btnGitSnap, async () => {
      const files = Array.isArray(g.changedFiles) ? g.changedFiles : [];
      const previewLines = files.slice(0, 8).map((f) => "• " + f);
      if (g.changedCount > previewLines.length) {
        previewLines.push("… 以及另外 " + (g.changedCount - previewLines.length) + " 项改动");
      }
      const msg =
        "目标目录：" + repoLabel + " (" + branchName + ")" +
        (g.repoRoot ? "\\n路径：" + g.repoRoot : "") +
        "\\n待存档改动（共 " + g.changedCount + " 项）：\\n" +
        (previewLines.length ? previewLines.join("\\n") : "• 未列出具体文件") +
        "\\n\\n说明：此操作仅在本地创建 Git 存档点，不会推送到远端。";
      const ok = await v3Dialog({
        title: "确认本地版本存档",
        message: msg,
        okText: "确认本地存档",
        cancelText: "取消",
      });
      if (!ok) return;
      try {
        const res = await api("/api/v3/git/snapshot", { method: "POST", body: "{}" });
        if (res.status) state.gitStatus = res.status;
        renderGitBar();
        if (state.view === "overview") renderOverview();
        toast(res.nothingToCommit ? "工作区已干净，无需存档" : "已保存本地存档：" + (res.commitSha || "OK") + "（未推送远端）");
      } catch (e) { toast("存档失败：" + e.message); }
    });
  }
}

window.addEventListener("beforeunload", (e) => {
  if (isWorkEditorDirty()) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.workEditorOutlineOpen) {
    state.workEditorOutlineOpen = false;
    if (state.view === "works" && state.worksSubMode === "editor") {
      render();
      const restoreEl = document.getElementById(state.lastFocusId || "btn-toggle-outline-drawer");
      if (restoreEl && typeof restoreEl.focus === "function") {
        try { restoreEl.focus(); } catch {}
      }
    }
  }
});
const v3TabFreshAt = { handoff: 0, channels: 0, calTl: 0 };
const V3_TAB_SWR_MS = 3000;
document.querySelectorAll(".v3-nav-btn[data-view]").forEach((btn) => {
  btn.onclick = () => {
    if (btn.dataset.view !== state.view && !confirmDiscardUnsavedDraft()) return;
    const nowMs = Date.now();
    state.view = btn.dataset.view;
    if (state.view === "library") { state.productFilter = "all"; }
    document.body.classList.remove("v3-rail-open");
    if (state.view === "library") syncLibraryUrl(); else syncWorkUrl(state.selectedWorkId, state.view);
    render();
    if (state.view === "sources") {
      if (
        state.sourceItemsResp &&
        state.sourceItemsResp.mode !== "media" &&
        !state.selectedSourceWorkId &&
        Array.isArray(state.sourceItemsResp.items) &&
        state.sourceItemsResp.items.length > 0 &&
        state.sourceItemsResp.items[0].workId
      ) {
        void openSourceItemContent(state.sourceItemsResp.items[0].workId, null);
      } else if (!state.sourceItemsResp) {
        void loadSourceItems().then(() => { if (state.view === "sources") renderSources(); }).catch(() => {});
      }
    } else if (state.view === "handoff") {
      if (nowMs - v3TabFreshAt.handoff > V3_TAB_SWR_MS) {
        v3TabFreshAt.handoff = nowMs;
        refreshByoaHandoff().then(() => { if (state.view === "handoff") render(); }).catch(() => {});
      }
    } else if (state.view === "channels") {
      if (nowMs - v3TabFreshAt.channels > V3_TAB_SWR_MS) {
        v3TabFreshAt.channels = nowMs;
        refreshByoaChannels(true).then(() => { if (state.view === "channels") render(); }).catch(() => {});
      }
    } else if (state.view === "calendar" || state.view === "timeline" || state.view === "insights") {
      if (nowMs - v3TabFreshAt.calTl > V3_TAB_SWR_MS) {
        v3TabFreshAt.calTl = nowMs;
        refreshCalendarAndTimeline().then(() => {
          if (state.view === "calendar" || state.view === "timeline" || state.view === "insights") {
            renderRail();
            renderTopbar();
            if (state.view === "calendar") renderCalendar();
            else if (state.view === "timeline") renderTimeline();
            else renderInsights();
          }
        }).catch(() => {});
      }
    }
  };
});
if ($("#rail-backdrop")) {
  $("#rail-backdrop").onclick = () => document.body.classList.remove("v3-rail-open");
}
$("#btn-open-brands").onclick = openBrandModal;
document.querySelectorAll("[data-close-modal]").forEach((b) => {
  b.onclick = () => $("#" + b.dataset.closeModal).classList.remove("open");
});
document.querySelectorAll("[data-theme-pref]").forEach((b) => {
  b.onclick = () => { applyTheme(b.dataset.themePref); toast("已切换外观：" + b.textContent); };
});
document.querySelectorAll("[data-import-tab]").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll("[data-import-tab]").forEach((x) => x.classList.toggle("active", x === b));
    if ($("#import-pane-plain-md")) $("#import-pane-plain-md").style.display = b.dataset.importTab === "plain-md" ? "flex" : "none";
    $("#import-pane-external").style.display = b.dataset.importTab === "external" ? "flex" : "none";
    $("#import-pane-ai-deck").style.display = b.dataset.importTab === "ai-deck" ? "flex" : "none";
  };
});
const btnCreateMd = $("#btn-create-markdown");
if (btnCreateMd) {
  btnCreateMd.onclick = () => runWithButtonLock(btnCreateMd, async () => {
    const title = ($("#md-title")?.value || "").trim();
    const body = $("#md-body")?.value || "";
    const sourceFilePath = ($("#md-source-path")?.value || "").trim();
    const author = ($("#md-author")?.value || "").trim();
    if (!title && !sourceFilePath) return toast("请输入作品标题或选择本地 Markdown 文件");
    try {
      const res = await api("/api/v3/works/create-markdown", {
        method: "POST",
        body: JSON.stringify({ title, body, sourceFilePath: sourceFilePath || undefined, author: author || undefined }),
      });
      $("#import-modal").classList.remove("open");
      if ($("#md-title")) $("#md-title").value = "";
      if ($("#md-body")) $("#md-body").value = "";
      if ($("#md-source-path")) $("#md-source-path").value = "";
      if ($("#md-author")) $("#md-author").value = "";
      await refreshAll();
      openWork(res.workId || res.legacySlug, "works");
      toast("已创建作品：" + res.title);
    } catch (e) { toast("创建失败：" + e.message); }
  });
}
const btnSubmitImp = $("#btn-submit-import");
btnSubmitImp.onclick = () => runWithButtonLock(btnSubmitImp, async () => {
  const title = $("#imp-title").value.trim();
  const filePath = $("#imp-path").value.trim();
  const author = ($("#imp-author")?.value || "").trim();
  if (!title || !filePath) return toast("请填写标题和本地文件路径");
  try {
    const res = await api("/api/v3/assets/import", {
      method: "POST",
      body: JSON.stringify({
        kind: $("#imp-kind").value,
        title,
        productId: $("#imp-product").value,
        sourcePlatform: $("#imp-source").value,
        author: author || undefined,
        filePath,
      }),
    });
    $("#import-modal").classList.remove("open");
    if ($("#imp-author")) $("#imp-author").value = "";
    await refreshAll();
    openAssetInStudio(res.asset.id);
    toast("素材已导入");
  } catch (e) { toast("导入失败：" + e.message); }
});
const btnCreateDeck = $("#btn-create-deck");
btnCreateDeck.onclick = () => runWithButtonLock(btnCreateDeck, async () => {
  const prompt = $("#modal-deck-prompt").value.trim();
  if (!prompt) return toast("请输入一句宣发主题");
  toast("正在按品牌套件生成图文...");
  try {
    const planned = await api("/api/v3/plan", { method: "POST", body: JSON.stringify({ prompt, selectedProductId: state.productFilter && state.productFilter !== "all" ? state.productFilter : undefined }) });
    const created = await api("/api/v3/create", { method: "POST", body: JSON.stringify({ plan: planned.plan }) });
    $("#import-modal").classList.remove("open");
    await refreshAll();
    openAssetInStudio(created.asset.id);
    toast("已生成：" + created.asset.title);
  } catch (e) { toast("生成失败：" + e.message); }
});
if ($("#btn-pick-content-dir")) {
  $("#btn-pick-content-dir").onclick = async () => {
    if (typeof window.__aimakeInvokeNative === "function") {
      try {
        const res = await window.__aimakeInvokeNative("pickFolder", {
          title: "选择本地作品目录",
          prompt: "绑定目录",
        });
        if (res && !res.cancelled && res.path) {
          const box = $("#brand-content-sources");
          const lines = (box.value || "").split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
          if (!lines.includes(res.path)) lines.push(res.path);
          box.value = lines.join("\\n");
          toast("已添加目录：" + res.path);
        }
      } catch (e) { toast("打开目录选择器失败：" + e.message); }
    } else {
      toast("浏览器模式请直接在下方文本框粘贴本地目录路径（桌面端支持一键弹窗选择）");
      if ($("#brand-content-sources")) $("#brand-content-sources").focus();
    }
  };
}
$("#btn-save-brand").onclick = async () => {
  const btnSaveBrand = $("#btn-save-brand");
  if (btnSaveBrand.disabled) return;
  btnSaveBrand.disabled = true;
  try {
    await api("/api/v3/brands", {
      method: "POST",
      body: JSON.stringify({
        creator: {
          ...(state.brands.creator || state.brands.umbrella || {}),
          name: $("#brand-author").value.trim(),
          handle: $("#brand-handle").value.trim(),
          site: $("#brand-website").value.trim(),
        },
        products: state.brands.products,
        contentSources: ($("#brand-content-sources")?.value || "").split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean),
        promoStudioDir: ($("#brand-media-dir")?.value || "").trim(),
        ledgerPath: ($("#brand-ledger-path")?.value || "").trim(),
      }),
    });
    $("#brand-modal").classList.remove("open");
    await refreshAll();
    toast("设置已保存");
  } catch (e) { toast("保存失败：" + e.message); }
  finally { btnSaveBrand.disabled = false; }
};

const closeShotBtn = $("#btn-close-shot");
if (closeShotBtn) closeShotBtn.onclick = () => $("#shot-modal").classList.remove("open");
const shotModal = $("#shot-modal");
if (shotModal) shotModal.onclick = (e) => { if (e.target === shotModal) shotModal.classList.remove("open"); };

refreshAll();

// Quiet Monochrome ⌘K Command Palette
(function initCmdPalette() {
  const modal = document.getElementById("v3-cmd-modal");
  const input = document.getElementById("v3-cmd-input");
  const listEl = document.getElementById("v3-cmd-list");
  const trigger = document.getElementById("btn-open-cmd");
  if (!modal || !input || !listEl) return;

  function getItems(q) {
    const query = (q || "").trim().toLowerCase();
    const views = [
      { label: "工作室大盘（总览）", sub: "总览", run: () => openOverview(false, true) },
      { label: "作品原稿", sub: "创作", run: () => { state.view = "works"; render(); } },
      { label: "资产库", sub: "创作", run: () => { state.view = "library"; render(); } },
      { label: "单篇精修", sub: "创作", run: () => { state.view = "studio"; render(); } },
      { label: "资料库", sub: "素材与协作", run: () => { state.view = "sources"; render(); } },
      { label: "Agent 交接", sub: "素材与协作", run: () => { state.view = "handoff"; render(); } },
      { label: "渠道适配", sub: "排期与复盘", run: () => { state.view = "channels"; render(); } },
      { label: "发布日历", sub: "排期与复盘", run: () => { state.view = "calendar"; render(); } },
      { label: "上线记录", sub: "排期与复盘", run: () => { state.view = "timeline"; render(); } },
      { label: "数据复盘", sub: "排期与复盘", run: () => { state.view = "insights"; render(); } },
      { label: "一键发布台", sub: "排期与复盘", run: () => { state.view = "publish"; render(); } },
      { label: "切换深浅色主题", sub: "外观", run: () => { applyTheme(isEffectiveDarkTheme() ? "light" : "dark"); renderTopbar(); } },
      { label: "品牌与设置", sub: "设置", run: () => { const b = document.getElementById("btn-open-brands"); if (b) b.click(); } }
    ];
    const works = (state.works || []).slice(0, 12).map((w) => ({
      label: cleanTitle(w.title || w.workId),
      sub: "作品",
      run: () => { state.view = "works"; state.selectedWorkId = w.workId; state.worksSubMode = "editor"; loadWorkEditor(w.workId).then(() => render()); }
    }));
    const all = [...works, ...views];
    return query ? all.filter((it) => (it.label + " " + it.sub).toLowerCase().includes(query)) : all;
  }

  let activeIdx = 0;
  let currentItems = [];

  function renderCmdList() {
    currentItems = getItems(input.value);
    if (activeIdx >= currentItems.length) activeIdx = 0;
    listEl.innerHTML = currentItems.length
      ? currentItems.map((it, i) => '<button type="button" class="v3-cmd-item' + (i === activeIdx ? ' active' : '') + '" data-cmd-idx="' + i + '"><span>' + esc(it.label) + '</span><small>' + esc(it.sub) + '</small></button>').join("")
      : '<div style="padding:14px;font-size:12.5px;color:var(--ink-muted);text-align:center;">没有匹配项</div>';
    listEl.querySelectorAll(".v3-cmd-item").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute("data-cmd-idx"));
        if (!confirmDiscardUnsavedDraft()) return;
        closeCmd();
        if (currentItems[idx]) currentItems[idx].run();
      };
    });
  }

  function openCmd() {
    modal.classList.add("open");
    input.value = "";
    activeIdx = 0;
    renderCmdList();
    setTimeout(() => input.focus(), 10);
  }
  function closeCmd() { modal.classList.remove("open"); }

  if (trigger) trigger.onclick = openCmd;
  modal.onclick = (e) => { if (e.target === modal) closeCmd(); };
  input.oninput = () => { activeIdx = 0; renderCmdList(); };
  const scrollCmdActive = () => {
    const act = listEl.querySelector(".v3-cmd-item.active");
    if (act && typeof act.scrollIntoView === "function") act.scrollIntoView({ block: "nearest" });
  };
  input.onkeydown = (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, currentItems.length); renderCmdList(); scrollCmdActive(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, currentItems.length)) % Math.max(1, currentItems.length); renderCmdList(); scrollCmdActive(); }
    else if (e.key === "Enter" && currentItems[activeIdx]) { e.preventDefault(); if (!confirmDiscardUnsavedDraft()) return; const fn = currentItems[activeIdx].run; closeCmd(); fn(); }
    else if (e.key === "Escape") { e.preventDefault(); closeCmd(); }
  };
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === "o") {
      if (e.isComposing || e.keyCode === 229) return;
      const t = e.target;
      const tag = (t && t.tagName) ? t.tagName.toLowerCase() : "";
      const typing = tag === "input" || tag === "textarea" || tag === "select" || Boolean(t && t.isContentEditable);
      const hasModal = Boolean(modal.classList.contains("open") || document.querySelector(".v3-modal-backdrop.open"));
      if (typing || hasModal) return;
      e.preventDefault();
      openOverview(true);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      modal.classList.contains("open") ? closeCmd() : openCmd();
    } else if (e.key === "Escape") {
      if (modal.classList.contains("open")) {
        closeCmd();
      } else {
        document.querySelectorAll(".v3-modal-backdrop.open").forEach((m) => {
          if (m.id !== "v3-dialog-modal") m.classList.remove("open");
        });
      }
    }
  });
})();
`;
