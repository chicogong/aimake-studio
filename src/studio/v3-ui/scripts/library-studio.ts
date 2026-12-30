// Topbar, media library, kit audio, Studio previewer, Publish & modals
export const V3_SCRIPT_LIBRARY_STUDIO = `function filteredKitItems() {
  const q = (state.search || "").trim().toLowerCase();
  return (state.kitItems || []).filter((it) => {
    if (state.kitCategory !== "all" && it.category !== state.kitCategory) return false;
    if (q && !(String(it.title || "") + " " + String(it.subtitle || "") + " " + (it.tags || []).join(" ")).toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderTopbar() {
  const tb = $("#topbar");
  if (state.view === "overview") {
    const _d = new Date();
    const todayLabel = _d.getFullYear() + "-" + String(_d.getMonth() + 1).padStart(2, "0") + "-" + String(_d.getDate()).padStart(2, "0");
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<button type="button" class="v3-btn v3-btn-ghost" id="btn-ov-back">← 返回</button>' +
        '<h1 class="v3-page-title">工作室大盘</h1>' +
        '<span class="v3-meta-inline tabular">' + esc(todayLabel) + ' · 全局总览</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button type="button" class="v3-btn" id="btn-ov-refresh">刷新数据</button>' +
        '<button type="button" class="v3-btn" id="btn-ov-publish">一键发布台</button>' +
      '</div>';
    if ($("#btn-ov-back")) $("#btn-ov-back").onclick = () => openOverview(true);
    if ($("#btn-ov-refresh")) $("#btn-ov-refresh").onclick = () => runWithButtonLock($("#btn-ov-refresh"), async () => { await refreshAll({ force: true, awaitSecondary: true }); toast("大盘数据已刷新"); });
    if ($("#btn-ov-publish")) $("#btn-ov-publish").onclick = () => { state.view = "publish"; syncWorkUrl(state.selectedWorkId, "publish"); render(); };
  } else if (state.view === "library") {
    const isKit = state.kindFilter === "kit";
    const prod = isKit ? "制作素材库" : (state.productFilter === "all" ? "全部项目" : getProduct(state.productFilter).name);
    const listLen = isKit ? (state.kitLoaded ? filteredKitItems().length : (state.kitCounts?.all ?? 0)) : filteredAssets().length;
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <h1 class="v3-page-title">\${esc(prod)}</h1>
        <span class="v3-meta-inline tabular">\${listLen} 项</span>
      </div>
      <div class="v3-topbar-right">
        <div class="v3-search-wrap">
          <input class="v3-search" id="search-input" placeholder="搜索项目或标题..." value="\${esc(state.search)}" />
          <button type="button" class="v3-search-clear" id="btn-search-clear" title="清空搜索" style="\${state.search ? "" : "display:none;"}">×</button>
        </div>
        <button class="v3-btn" id="btn-sync-promo" title="从 promo-studio 与本地项目拉取最新视频、配音与知识">
          <svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
          <span>同步最新素材</span>
        </button>
        <button class="v3-btn v3-btn-primary" id="btn-open-import">+ 导入 / 新建</button>
      </div>
    \`;
    let _searchTimer = null;
    const searchClearBtn = $("#btn-search-clear");
    $("#search-input").oninput = (e) => {
      state.search = e.target.value;
      if (searchClearBtn) searchClearBtn.style.display = state.search ? "" : "none";
      state.libVisibleLimit = 120;
      clearTimeout(_searchTimer);
      _searchTimer = setTimeout(() => {
        const countEl = $("#topbar .v3-meta-inline");
        if (countEl) countEl.textContent = (state.kindFilter === "kit" ? filteredKitItems().length : filteredAssets().length) + " 项";
        renderLibraryBody();
      }, 60);
    };
    if (searchClearBtn) searchClearBtn.onclick = () => {
      state.search = "";
      state.libVisibleLimit = 120;
      const inp = $("#search-input");
      if (inp) { inp.value = ""; inp.focus(); }
      searchClearBtn.style.display = "none";
      const countEl = $("#topbar .v3-meta-inline");
      if (countEl) countEl.textContent = (state.kindFilter === "kit" ? filteredKitItems().length : filteredAssets().length) + " 项";
      renderLibraryBody();
    };
    $("#btn-sync-promo").onclick = async () => {
      toast("正在同步媒体源与最新素材...");
      try {
        const res = await api("/api/v3/assets/scan-promo", { method: "POST" });
        await refreshAll();
        if (res.configured === false) {
          toast("尚未配置媒体源目录，请在设置中填写媒体目录或 media-manifest.json 所在路径");
          openBrandModal();
          setTimeout(() => $("#brand-media-dir")?.focus(), 40);
          return;
        }
        toast("已同步 " + res.scannedCount + " 条素材（新增 " + (res.addedCount ?? 0) + "）");
      } catch (e) { toast("同步失败：" + e.message); }
    };
    $("#btn-open-import").onclick = () => openImportModal();
  } else if (state.view === "studio") {
    const asset = state.assets.find((a) => a.id === state.selectedAssetId);
    const prod = asset ? getProduct(asset.productId) : null;
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <button class="v3-btn v3-btn-ghost" id="btn-back-lib">← 资产库</button>
        \${prod ? \`<span class="v3-dot" style="background:\${esc(prod.color)}"></span>\` : ""}
        <h1 class="v3-page-title">\${esc(asset ? asset.title : "单篇精修")}</h1>
        \${asset ? \`<span class="v3-meta-inline">\${esc(prod.name)} · \${esc(asset.aspectRatio || kindLabel(asset.kind))}</span>\${authorBadgeHtml(asset.author)}\` : ""}
      </div>
      <div class="v3-topbar-right">
        \${asset ? \`<button class="v3-btn v3-btn-ghost" id="btn-toggle-panel">\${(!state.immersive && state.showRightPanel) ? "收起发稿栏" : "展开发稿栏"}</button>\` : ""}
        <button class="v3-btn" id="btn-go-publish">一键发布台</button>
      </div>
    \`;
    $("#btn-back-lib").onclick = () => { state.view = "library"; syncLibraryUrl(); render(); };
    const togglePanelBtn = $("#btn-toggle-panel");
    if (togglePanelBtn) togglePanelBtn.onclick = () => {
      if (state.immersive) {
        toggleImmersiveMode();
        state.showRightPanel = true;
      } else {
        state.showRightPanel = !state.showRightPanel;
      }
      render();
    };
    $("#btn-go-publish").onclick = () => { state.view = "publish"; syncWorkUrl(state.selectedWorkId, "publish"); render(); };
  } else if (state.view === "works") {
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">作品原稿</h1>' +
        '<span class="v3-meta-inline tabular" title="仅限本机 127.0.0.1 本地预览">' + state.works.length + ' 个作品包 · 本地工作区</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<div class="v3-mode-seg" role="tablist" aria-label="视图模式">' +
          '<button class="v3-mode-seg-btn ' + (state.worksSubMode === "editor" ? "active" : "") + '" id="btn-works-mode-editor">原稿编辑</button>' +
          '<button class="v3-mode-seg-btn ' + (state.worksSubMode !== "editor" ? "active" : "") + '" id="btn-works-mode-pack">渠道宣发</button>' +
        '</div>' +
        '<input class="v3-search" id="works-search-input" placeholder="搜索作品或平台..." value="' + esc(state.workSearch) + '" />' +
        '<button class="v3-btn" id="btn-rescan-works">重新扫描</button>' +
      '</div>';
    $("#works-search-input").oninput = (e) => { state.workSearch = e.target.value; renderWorks(); };
    if ($("#btn-works-mode-editor")) {
      $("#btn-works-mode-editor").onclick = async () => {
        state.worksSubMode = "editor";
        if (state.selectedWorkId) await loadWorkEditor(state.selectedWorkId);
        render();
      };
    }
    if ($("#btn-works-mode-pack")) {
      $("#btn-works-mode-pack").onclick = () => {
        if (!confirmDiscardUnsavedDraft()) return;
        state.worksSubMode = "pack";
        render();
      };
    }
    $("#btn-rescan-works").onclick = async () => {
      if (!confirmDiscardUnsavedDraft()) return;
      toast("正在扫描 social-works 与 jobs 目录...");
      await refreshWorks();
      render();
      toast("已扫描 " + state.works.length + " 个作品包");
    };
  } else if (state.view === "channels") {
    const edCount = (state.channelEditions || []).length;
    const activeSlotCount = (state.channelCalendarSlots || []).filter((s) => s.status !== "archived").length;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">渠道适配</h1>' +
        '<span class="v3-meta-inline tabular">本机模拟 · ' + edCount + ' 份渠道稿 · ' + activeSlotCount + ' 条排期</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-refresh-channels">刷新渠道</button>' +
      '</div>';
    if ($("#btn-refresh-channels")) {
      $("#btn-refresh-channels").onclick = async () => {
        await refreshByoaChannels();
        render();
        toast("已刷新渠道稿件、排期与回执");
      };
    }
  } else if (state.view === "handoff") {
    const activeCount = (state.byoaJobs || []).filter((j) => j.state !== "completed" && j.state !== "aborted").length;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">Agent 交接</h1>' +
        '<span class="v3-meta-inline tabular">' + (state.byoaJobs || []).length + ' 项任务（进行中 ' + activeCount + '）· 仅工作区按需安装</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-refresh-byoa">刷新状态</button>' +
      '</div>';
    if ($("#btn-refresh-byoa")) {
      $("#btn-refresh-byoa").onclick = async () => {
        await refreshByoaHandoff();
        render();
        toast("已刷新交接任务与工作区技能目录");
      };
    }
  } else if (state.view === "sources") {
    const activeSrcs = (state.mountedSources || []).filter((s) => s.status !== "detached");
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">资料库</h1>' +
        '<span class="v3-meta-inline tabular">' + activeSrcs.length + ' 个已挂载来源 · 源目录零写入</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-export-source-registry">导出注册表</button>' +
        '<button class="v3-btn" id="btn-rescan-all-sources">全部重扫</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-open-source-wizard">+ 接入目录 / Git 仓</button>' +
      '</div>';
    $("#btn-open-source-wizard").onclick = () => openSourceWizard();
    $("#btn-rescan-all-sources").onclick = async () => {
      toast("正在只读重扫已挂载内容源...");
      await api("/api/v3/sources/all/rescan", { method: "POST", body: "{}" });
      await refreshMountedSources();
      render();
      toast("已完成增量只读重扫");
    };
    $("#btn-export-source-registry").onclick = async () => {
      const reg = await api("/api/v3/sources/registry/export");
      const jsonText = JSON.stringify(reg, null, 2);
      navigator.clipboard?.writeText(jsonText).catch(() => {});
      toast("已导出可移植注册表（" + reg.worksCount + " 条映射，零绝对路径）");
    };
  } else if (state.view === "calendar") {
    const slotCount = state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter(x=>x.status==="scheduled").length : 0;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">发布日历</h1>' +
        '<span class="v3-meta-inline tabular">' + slotCount + ' 条待发计划 · 已发布内容见时间线</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<div class="v3-mode-seg" role="tablist" aria-label="日历视图切换">' +
          '<button type="button" class="v3-mode-seg-btn' + (state.calendarMode === "week" ? " active" : "") + '" id="btn-cal-week">波次/周视图</button>' +
          '<button type="button" class="v3-mode-seg-btn' + (state.calendarMode === "month" ? " active" : "") + '" id="btn-cal-month">月视图</button>' +
        '</div>' +
        '<button class="v3-btn" id="btn-cal-refresh">刷新</button>' +
      '</div>';
    $("#btn-cal-week").onclick = () => { state.calendarMode = "week"; render(); };
    $("#btn-cal-month").onclick = () => { state.calendarMode = "month"; render(); };
    $("#btn-cal-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("排期已刷新"); };
  } else if (state.view === "timeline") {
    const pubCount = state.timelineData ? state.timelineData.totalPublished : 0;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">上线记录</h1>' +
        '<span class="v3-meta-inline tabular">' + pubCount + ' 条已上线 · 点击平台徽标直达原文</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<div class="v3-mode-seg" role="tablist" aria-label="时间线视图切换">' +
          '<button type="button" class="v3-mode-seg-btn' + (state.timelineMode === "feed" ? " active" : "") + '" id="btn-tl-feed">全局时间流</button>' +
          '<button type="button" class="v3-mode-seg-btn' + (state.timelineMode === "story" ? " active" : "") + '" id="btn-tl-story">单作品生命周期</button>' +
        '</div>' +
        '<button class="v3-btn" id="btn-tl-refresh">刷新</button>' +
      '</div>';
    $("#btn-tl-feed").onclick = () => { state.timelineMode = "feed"; render(); };
    $("#btn-tl-story").onclick = () => { state.timelineMode = "story"; render(); };
    $("#btn-tl-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("时间线已刷新"); };
  } else if (state.view === "insights") {
    const r = state.insightsReport;
    const g = state.byoaInsights;
    const postCnt = g && typeof g.validPostCount === "number" ? g.validPostCount : (g && Array.isArray(g.posts) ? g.posts.length : 0);
    const sampCnt = g && typeof g.sampleCount === "number" ? g.sampleCount : (r ? r.sampleCount : 0);
    const metaText = g
      ? (postCnt + ' 篇有效帖 · ' + sampCnt + ' 个样本 · ' + (g.best7dSummary || '暂无 7 天完整样本'))
      : (r ? (r.sampleCount + ' 个样本' + (r.lowConfidence ? ' · 样本不足，暂不比较' : '')) : '加载中');
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">数据复盘</h1>' +
        '<span class="v3-meta-inline tabular" id="g-topbar-summary">' + esc(metaText) + '</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-ins-refresh">刷新分析</button>' +
      '</div>';
    $("#btn-ins-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("热度分析已刷新"); };
  } else {
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <h1 class="v3-page-title">一键发布台</h1>
        <span class="v3-meta-inline">多平台一键复制文案、导出发布包与记录回执</span>
      </div>
      <div class="v3-topbar-right">
        <button class="v3-btn" id="btn-pub-sync">同步最新</button>
        <button class="v3-btn v3-btn-ghost" id="btn-pub-back">← 返回资产库</button>
      </div>
    \`;
    $("#btn-pub-sync").onclick = async () => {
      toast("正在同步最新素材...");
      try {
        const res = await api("/api/v3/assets/scan-promo", { method: "POST" });
        await refreshAll();
        toast("已同步 " + res.scannedCount + " 条素材");
      } catch (e) { toast("同步失败：" + e.message); }
    };
    $("#btn-pub-back").onclick = () => { state.view = "library"; syncLibraryUrl(); render(); };
  }
  if ((state.view === "library" && state.kindFilter !== "kit") || state.view === "studio" || state.view === "works") {
    ensureImmersiveTopbarBtn();
  }
  const tbThemeBtn = $("#btn-theme-toggle");
  if (tbThemeBtn && !tbThemeBtn.onclick) {
    tbThemeBtn.onclick = () => {
      applyTheme(isEffectiveDarkTheme() ? "light" : "dark");
      renderTopbar();
    };
  }
  const tbRightOv = $("#topbar .v3-topbar-right");
  if (state.view !== "overview" && tbRightOv && !tbRightOv.querySelector("#btn-open-overview")) {
    const ovBtn = document.createElement("button");
    ovBtn.type = "button";
    ovBtn.id = "btn-open-overview";
    ovBtn.className = "v3-btn" + (state.view === "overview" ? " v3-btn-ov-active" : "");
    ovBtn.title = state.view === "overview" ? "当前位于工作室大盘，点击返回上一视图 (⌘⇧O)" : "打开工作室大盘 (⌘⇧O)";
    if (state.view === "overview") ovBtn.setAttribute("aria-current", "page");
    ovBtn.innerHTML = '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="4" rx="1.5"/><rect x="14" y="10" width="7" height="11" rx="1.5"/><rect x="3" y="13" width="7" height="8" rx="1.5"/></svg><span>大盘</span>';
    ovBtn.onclick = () => openOverview(true);
    tbRightOv.appendChild(ovBtn);
  }
  injectResponsiveTopbarControls();
}

function isPortraitAspect(ratio) {
  return ["9:16", "3:4", "4:5", "2:3"].includes(String(ratio || "").trim());
}

function renderCardThumb(a, prod) {
  if (a.kind === "video") {
    const coverSrc = "/api/v3/media/stream?assetId=" + encodeURIComponent(a.id) + "&part=cover";
    const portrait = isPortraitAspect(a.aspectRatio);
    const imgHtml = portrait
      ? \`<img class="v3-thumb-bg" src="\${coverSrc}" loading="lazy" decoding="async" alt="" aria-hidden="true" onerror="this.hidden=true" />
         <img class="v3-thumb-fg" src="\${coverSrc}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />\`
      : \`<img src="\${coverSrc}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />\`;
    return \`
      \${imgHtml}
      <div class="v3-play-hover" style="z-index:2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
      </div>
      \${(a.variants && (a.variants["4k"] || a.variants["2k"])) ? \`<span class="v3-thumb-dur" style="z-index:2;left:8px;right:auto;background:rgba(15,23,42,.82);letter-spacing:.04em;">\${a.variants["4k"] ? "4K" : "2K"}</span>\` : ""}
      \${a.durationSec ? \`<span class="v3-thumb-dur" style="z-index:2">\${fmtDur(a.durationSec)}</span>\` : ""}
    \`;
  }
  if (a.kind === "voiceover") {
    const bars = [12, 24, 16, 30, 20, 34, 18, 28, 14, 26, 22, 12];
    return \`
      <div class="v3-wave">\${bars.map((h) => \`<span style="height:\${h}px"></span>\`).join("")}</div>
      \${a.durationSec ? \`<span class="v3-thumb-dur">\${fmtDur(a.durationSec)}</span>\` : ""}
    \`;
  }
  if (a.__fromWork && a.coverUrl) {
    return \`
      <img class="v3-thumb-bg" src="\${esc(a.coverUrl)}" loading="lazy" decoding="async" alt="" aria-hidden="true" onerror="this.hidden=true" />
      <img class="v3-thumb-fg" src="\${esc(a.coverUrl)}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />
      <span class="v3-thumb-kind">\${uiIcon("image", 12)} 图文 \${a.slideCount || 1}张</span>
    \`;
  }
  return \`
    <div class="v3-deck-mini">
      <div class="v3-deck-mini-accent" style="background:\${esc(prod.color)}"></div>
      <div class="v3-deck-mini-kicker">
        <span>\${esc(prod.name.toUpperCase())} · DECK</span>
        <span>01 / 04</span>
      </div>
      <div class="v3-deck-mini-title">\${esc(a.title)}</div>
      <div class="v3-deck-mini-grid">
        <div class="v3-deck-mini-cell">
          <strong style="color:\${esc(prod.color)}">\${esc(prod.name)}</strong>
          <span>Brand Kit</span>
        </div>
        <div class="v3-deck-mini-cell">
          <strong>4 渠道</strong>
          <span>X · XHS · 公众号</span>
        </div>
      </div>
    </div>
    <span class="v3-thumb-dur">\${esc(a.aspectRatio || "3:4")}</span>
  \`;
}

let _kitAudioPlayer = null;
function stopKitAudio() {
  if (_kitAudioPlayer) { try { _kitAudioPlayer.pause(); } catch {} _kitAudioPlayer = null; }
  state.kitPlayingId = null;
}
function toggleKitAudio(kitId) {
  if (state.kitPlayingId === kitId && _kitAudioPlayer) {
    stopKitAudio();
    renderKitBody();
    return;
  }
  stopKitAudio();
  const src = "/api/v3/kit/stream?kitId=" + encodeURIComponent(kitId);
  const au = new Audio(src);
  _kitAudioPlayer = au;
  state.kitPlayingId = kitId;
  au.onended = () => { state.kitPlayingId = null; _kitAudioPlayer = null; if (state.view === "library" && state.kindFilter === "kit") renderKitBody(); };
  au.onerror = () => { state.kitPlayingId = null; _kitAudioPlayer = null; toast("音频加载失败", true); if (state.view === "library" && state.kindFilter === "kit") renderKitBody(); };
  au.play().catch(() => { toast("请点击播放以试听", false); });
  renderKitBody();
}
async function ensureKitLoaded(force) {
  if (state.kitLoaded && !force) return;
  try {
    const res = await api("/api/v3/kit" + (force ? "?refresh=1" : ""));
    if (res && res.ok) {
      state.kitItems = res.items || [];
      state.kitCounts = res.counts || {};
      state.kitLoaded = true;
    }
  } catch (e) {
    toast("加载制作素材库失败：" + (e && e.message ? e.message : e), true);
  }
}
function fmtKitBytes(n) {
  if (!n) return "";
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}
function renderKitBody() {
  const host = $("#lib-grid-host");
  if (!host) return;
  if (!state.kitLoaded) {
    host.innerHTML = '<div style="padding:36px;text-align:center;color:var(--ink-3);font-size:13px;">正在扫描 BGM、TTS 音色与品牌素材...</div>';
    ensureKitLoaded(false).then(() => { renderLibrary(); renderTopbar(); });
    return;
  }
  const counts = state.kitCounts || {};
  const cats = [
    ["all", "全部素材", counts.all != null ? counts.all : state.kitItems.length],
    ["bgm", "背景音 BGM", counts.bgm || 0],
    ["voice", "TTS 音色", counts.voice || 0],
    ["intro_outro", "片头片尾", counts.intro_outro || 0],
    ["motion_sfx", "动效与音效", counts.motion_sfx || 0],
    ["brand_visual", "品牌视觉", counts.brand_visual || 0],
  ];
  const filtered = filteredKitItems();
  const iconFor = (it) => {
    if (it.mimeKind === "image") return '<img decoding="async" loading="lazy" src="/api/v3/kit/stream?kitId=' + encodeURIComponent(it.id) + '" alt="">';
    if (it.category === "bgm") return uiIcon("music", 18);
    if (it.category === "voice") return uiIcon("mic", 18);
    if (it.category === "intro_outro") return uiIcon("film", 18);
    if (it.category === "motion_sfx") return uiIcon("sparkles", 18);
    return uiIcon("palette", 18);
  };
  const pillsHtml = cats.map(([k, label, cnt]) =>
    '<button type="button" class="v3-kit-pill ' + (state.kitCategory === k ? "active" : "") + '" data-kit-cat="' + k + '">' + label + ' (' + cnt + ')</button>'
  ).join("");
  const cardsHtml = filtered.length === 0
    ? '<div style="padding:48px 16px;text-align:center;color:var(--ink-3);font-size:13px;">该分类暂无素材。将文件放入工作区 <code>.aimake/kit/' + esc(state.kitCategory === "all" ? "intro_outro" : state.kitCategory) + '/</code> 后点击「刷新素材」即可自动收录。</div>'
    : '<div class="v3-kit-grid">' + filtered.map((it) => {
        const isPlaying = state.kitPlayingId === it.id;
        const tagsHtml = (it.tags || []).slice(0, 4).map((t) => '<span class="v3-kit-tag">' + esc(t) + '</span>').join("");
        const actionBtn = it.mimeKind === "audio"
          ? '<button type="button" class="v3-kit-play ' + (isPlaying ? "active" : "") + '" data-kit-play="' + esc(it.id) + '">' + (isPlaying ? "⏸ 暂停试听" : "▶ 立即试听") + '</button>'
          : '<a class="v3-kit-play" href="/api/v3/kit/stream?kitId=' + encodeURIComponent(it.id) + '" target="_blank" rel="noreferrer">' + uiIcon("eye", 13) + ' 预览原件</a>';
        return '<div class="v3-kit-card ' + (isPlaying ? "playing" : "") + '">' +
          '<div class="v3-kit-head"><div class="v3-kit-icon">' + iconFor(it) + '</div>' +
          '<div class="v3-kit-meta"><div class="v3-kit-title" title="' + esc(it.title) + '">' + esc(it.title) + '</div>' +
          '<div class="v3-kit-sub" title="' + esc(it.subtitle) + '">' + esc(it.subtitle) + ' · ' + fmtKitBytes(it.sizeBytes) + '</div></div></div>' +
          '<div class="v3-kit-tags">' + tagsHtml + '</div>' +
          '<div class="v3-kit-actions">' + actionBtn +
          '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-kit-copy="' + esc(it.id) + '" title="复制给 AI 直接复用该素材">复制 AI 引用</button></div></div>';
      }).join("") + '</div>';
  host.innerHTML = '<div class="v3-kit-subbar"><div class="v3-kit-pills">' + pillsHtml + '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--ink-3);">' +
    '<span>自定义素材可放入 <code>.aimake/kit/</code></span>' +
    '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-kit-refresh">刷新素材</button></div></div>' + cardsHtml;
  host.querySelectorAll("[data-kit-cat]").forEach((b) => {
    b.onclick = () => { state.kitCategory = b.dataset.kitCat; renderKitBody(); renderTopbar(); };
  });
  if ($("#btn-kit-refresh")) {
    $("#btn-kit-refresh").onclick = async () => { await ensureKitLoaded(true); renderLibrary(); renderTopbar(); toast("已刷新制作素材库"); };
  }
  host.querySelectorAll("[data-kit-play]").forEach((b) => {
    b.onclick = () => toggleKitAudio(b.dataset.kitPlay);
  });
  host.querySelectorAll("[data-kit-copy]").forEach((b) => {
    b.onclick = async () => {
      const it = state.kitItems.find((x) => x.id === b.dataset.kitCopy);
      if (!it) return;
      const snippet = "请复用制作素材库 [" + it.title + "]（分类: " + it.category + "，路径: " + it.filePath + (it.recommendedGainDb ? ("，推荐音量: " + it.recommendedGainDb + " dB") : "") + "）";
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(snippet);
        } else {
          const ta = document.createElement("textarea");
          ta.value = snippet;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand("copy");
          document.body.removeChild(ta);
          if (!ok) throw new Error("execCommand copy failed");
        }
        toast("已复制素材引用指令");
      } catch {
        toast("复制失败，请手动复制", true);
      }
    };
  });
}

function renderLibraryBody() {
  const host = $("#lib-grid-host");
  if (!host) return;
  if (state.kindFilter === "kit") {
    renderKitBody();
    return;
  }
  const list = filteredAssets();
  if (!list.length) {
    host.innerHTML = '<div class="v3-empty">当前筛选条件下暂无素材。点右上角「同步最新素材」或「+ 导入 / 新建」。</div>';
    return;
  }
  const limit = state.libVisibleLimit || 120;
  const visibleList = list.slice(0, limit);
  const remainCount = Math.max(0, list.length - visibleList.length);
  host.innerHTML = '<div class="v3-grid">' + visibleList.map((a) => {
    const prod = getProduct(a.productId);
    const _cp = a.copy || a.socialCopy || {}; const hasCopy = Boolean(_cp.xiaohongshu || _cp.x);
    return \`
      <article class="v3-card" data-open-asset="\${esc(a.id)}">
        <div class="v3-thumb \${(a.kind === "video" && isPortraitAspect(a.aspectRatio)) || (a.__fromWork && a.coverUrl) ? "is-portrait" : ""}">\${renderCardThumb(a, prod)}\${isRecentNew(a.updatedAt || a.createdAt) ? '<span class="v3-thumb-new">新</span>' : ""}\${a.redoRequested ? '<span class="v3-thumb-redo" title="' + esc(a.redoNote || "已标记待重做") + '">' + uiIcon("redo", 11) + ' 待重做</span>' : ""}\${a.kind === "video" ? '<span class="v3-thumb-kind">' + uiIcon("film", 11) + ' 视频</span>' : a.kind === "voiceover" ? '<span class="v3-thumb-kind">' + uiIcon("mic", 11) + ' 配音</span>' : ""}\${a.kind === "video" && a.hasAudio === false ? '<span class="v3-thumb-silent" title="' + esc(a.audioNote || "静音视频 · 需配音") + '">' + uiIcon("volume-x", 11) + ' 静音 · 需配音</span>' : ""}\${(() => { const oc = (a.comments || []).filter((cm) => !cm.resolved).length; return oc > 0 ? '<span class="v3-thumb-comments" title="有 ' + oc + ' 条审查评论待 AI 优化">' + uiIcon("comment", 11) + ' ' + oc + '待改</span>' : ''; })()}\${Number(a.rating || 0) > 0 ? \`<span class="v3-thumb-stars">★\${Number(a.rating)}</span>\` : ""}\${!a.__fromWork ? \`<button type="button" class="v3-thumb-fav \${a.favorite ? "active" : ""}" data-fav-asset="\${esc(a.id)}" title="\${a.favorite ? "取消精选收藏" : "点赞收藏，优先排在前面"}">\${a.favorite ? uiIcon("heart-filled", 13) : uiIcon("heart", 13)}</button>\` : ""}</div>
        <div class="v3-card-meta">
          <div class="v3-card-title" title="\${esc(a.title)}">\${esc(a.title)}</div>
          <div class="v3-card-sub">
            <span class="v3-dot" style="background:\${esc(prod.color)}"></span>
            <span class="v3-card-sub-proj" title="\${esc(prod.name)}">\${esc(prod.name)}</span>
            \${a.aspectRatio ? \`<span class="v3-card-sub-fixed">· \${esc(a.aspectRatio)}</span>\` : ""}
            <span class="v3-card-sub-fixed">·</span>
            <span class="v3-status-dot \${esc(a.status)}"></span>
            <span class="v3-card-sub-fixed">\${statusLabel(a.status)}</span>
          </div>
          <div class="v3-card-foot">
            \${a.author ? authorBadgeHtml(a.author, true) : ""}
            \${(() => {
              if (a.__fromWork) return a.readyToPublish ? '<span class="v3-card-ready-pill">' + uiIcon("send", 11) + ' 可发</span>' : '';
              const lw = (a.kind === "voiceover" || a.kind === "video") ? inferLinkedWork(a) : null;
              return lw ? '<span class="v3-card-sub-link" title="关联作品：' + esc(cleanTitle(lw.title)) + '">' + uiIcon("link", 11) + ' ' + esc(cleanTitle(lw.title, 18)) + '</span>' : (hasCopy ? '<span class="v3-card-sub-shrink">文案就绪</span>' : '');
            })()}
            \${!a.__fromWork ? \`<button type="button" class="v3-btn v3-btn-ghost v3-card-del" data-delete-asset="\${esc(a.id)}" data-delete-title="\${esc(a.title)}" title="移除资产">移除</button>\` : ''}
          </div>
        </div>
      </article>
    \`;
  }).join("") + '</div>' + (remainCount > 0 ? '<div class="v3-load-more-bar"><button type="button" class="v3-btn" id="btn-lib-load-more">加载更多素材（剩余 ' + remainCount + ' 项）</button></div>' : "");
  const loadMoreBtn = $("#btn-lib-load-more");
  if (loadMoreBtn) loadMoreBtn.onclick = () => { state.libVisibleLimit = (state.libVisibleLimit || 120) + 120; renderLibraryBody(); };
  host.querySelectorAll("[data-delete-asset]").forEach((btn) => {
    btn.onclick = async (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.deleteAsset;
      const title = btn.dataset.deleteTitle || id;
      if (!(await v3Dialog({ title: "移除资产", message: "确定从资产库移除「" + title + "」？\\n本地作品原稿会安全移入 .aimake/trash，不会永久丢失。", okText: "确认移除", danger: true }))) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(id), { method: "DELETE" });
        state.assets = state.assets.filter((x) => x.id !== id);
        if (state.selectedAssetId === id) state.selectedAssetId = null;
        renderRail();
        renderTopbar();
        renderLibrary();
        toast("已移除：" + title);
      } catch (e) {
        toast("移除失败：" + e.message, true);
      }
    };
  });
  host.querySelectorAll("[data-fav-asset]").forEach((btn) => {
    btn.onclick = async (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.favAsset;
      const item = state.assets.find((x) => x.id === id);
      if (!item) return;
      const nextFav = !item.favorite;
      item.favorite = nextFav;
      btn.classList.toggle("active", nextFav);
      btn.innerHTML = nextFav ? uiIcon("heart-filled", 13) : uiIcon("heart", 13);
      try {
        await api("/api/v3/assets/" + encodeURIComponent(id), {
          method: "PATCH",
          body: JSON.stringify({ favorite: nextFav }),
        });
        toast(nextFav ? "已收藏为精选素材，发稿时优先前置" : "已取消精选收藏");
      } catch (e) {
        item.favorite = !nextFav;
        btn.classList.toggle("active", !nextFav);
        btn.innerHTML = !nextFav ? uiIcon("heart-filled", 13) : uiIcon("heart", 13);
        toast("收藏保存失败：" + e.message, true);
      }
    };
  });
  host.querySelectorAll("[data-open-asset]").forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.openAsset || "";
      if (id.startsWith("work:")) {
        openWork(id.slice(5), "works");
      } else {
        openAssetInStudio(id);
      }
    };
  });
}

function renderLibrary() {
  syncAuthorPresetsDatalist();
  const c = $("#content");
  c.classList.remove("flush");
  const _allUnified = getUnifiedLibraryItems();
  const _aliasSet = brandAliasSet(state.productFilter);
  const allScope = _aliasSet ? _allUnified.filter((a) => _aliasSet.has(a.productId)) : _allUnified;
  const authorScoped = allScope.filter((a) => state.kindFilter === "all" || state.kindFilter === "kit" || a.kind === state.kindFilter);
  const authorStats = collectAuthorStats(authorScoped);
  const curAuthorFilter = state.authorFilter || "all";
  const cntV = allScope.filter((a) => a.kind === "video").length;
  const cntD = allScope.filter((a) => a.kind === "deck").length;
  const cntA = allScope.filter((a) => a.kind === "voiceover").length;
  const kindScope = (state.kindFilter && state.kindFilter !== "all" && state.kindFilter !== "kit")
    ? allScope.filter((a) => a.kind === state.kindFilter)
    : allScope;
  const cntFav = kindScope.filter((a) => a.favorite || Number(a.rating || 0) >= 4).length;
  const cntReady = kindScope.filter((a) => a.readyToPublish).length;
  const cntNew = kindScope.filter((a) => isRecentNew(a.updatedAt || a.createdAt)).length;
  const cntRedo = kindScope.filter((a) => a.redoRequested).length;
  const cntSilent = kindScope.filter((a) => a.kind === "video" && a.hasAudio === false).length;
  const cntComments = kindScope.filter((a) => (a.comments || []).some((cm) => !cm.resolved)).length;
  const activeProdObj = state.productFilter !== "all" ? normalizedBrandProducts().find((p) => p.id === state.productFilter) : null;
  c.innerHTML = \`
    <div class="v3-filter-bar">
      <div class="v3-tabs-inline">
        <button class="v3-tab-link \${state.kindFilter === "all" ? "active" : ""}" data-kind="all">全部 <span class="v3-count tabular">\${allScope.length}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "video" ? "active" : ""}" data-kind="video">视频 <span class="v3-count tabular">\${cntV}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "deck" ? "active" : ""}" data-kind="deck">图文卡 <span class="v3-count tabular">\${cntD}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "voiceover" ? "active" : ""}" data-kind="voiceover">配音 <span class="v3-count tabular">\${cntA}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "kit" ? "active" : ""}" data-kind="kit" title="通用背景音 BGM、TTS 音色库、片头片尾、动效与品牌视觉">制作素材库 <span class="v3-count tabular">\${state.kitLoaded ? state.kitItems.length : "Kit"}</span></button>
        \${state.works.length > 0 ? \`<button class="v3-tab-link" data-jump-works="1" title="前往作品原稿查看全部图文作品包">作品原稿 <span class="v3-count tabular">\${state.works.length}</span> →</button>\` : ""}
      </div>
      <div class="v3-filter-right" style="\${state.kindFilter === "kit" ? "display:none;" : ""}">
        \${activeProdObj ? '<span class="v3-scope-banner">当前项目：' + esc(activeProdObj.name) + ' <button type="button" id="btn-clear-prod-scope">看全部资产 ×</button></span>' : ""}
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.newOnly ? "active" : ""}" style="\${state.newOnly ? "color:var(--err-ink);font-weight:600;" : ""}" id="btn-lib-new-only" title="仅看最近 48 小时新产出/更新的素材">\${uiIcon("sparkles", 13)} 新 \${cntNew > 0 ? cntNew : ""}</button>
        \${(cntComments > 0 || state.commentOnly) ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.commentOnly ? "active" : ""}" style="\${state.commentOnly ? "color:var(--accent);font-weight:600;" : ""}" id="btn-lib-comment-only" title="仅看有待 AI 优化评论的素材">\${uiIcon("comment", 13)} 待改 \${cntComments}</button>\` : ""}
        \${(cntSilent > 0 || state.silentOnly) ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.silentOnly ? "active" : ""}" style="\${state.silentOnly ? "color:var(--warn-ink);font-weight:600;" : ""}" id="btn-lib-silent-only" title="仅看检测到无声音/静音需要配音的视频">\${uiIcon("volume-x", 13)} 缺配音 \${cntSilent}</button>\` : ""}
        \${(cntRedo > 0 || state.redoOnly) ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.redoOnly ? "active" : ""}" style="\${state.redoOnly ? "color:var(--warn-ink);font-weight:600;" : ""}" id="btn-lib-redo-only" title="仅看已标记待重做的视频/素材">\${uiIcon("redo", 13)} 待重做 \${cntRedo}</button>\` : ""}
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.readyOnly ? "active" : ""}" style="\${state.readyOnly ? "color:var(--pass-ink);font-weight:600;" : ""}" id="btn-lib-ready-only" title="仅看已标记「可发布」的素材（AI 可择机发布）">\${uiIcon("send", 13)} 可发布 \${cntReady > 0 ? cntReady : ""}</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.favOnly ? "active" : ""}" style="\${state.favOnly ? "color:var(--err-ink);font-weight:600;" : ""}" id="btn-lib-fav-only" title="仅看已点赞收藏或 4★ 以上高分素材">\${uiIcon("heart-filled", 13)} 精选 \${cntFav > 0 ? cntFav : ""}</button>
        <span style="opacity:.25;margin:0 2px;">|</span>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "all" ? "active" : ""}" style="\${state.statusFilter === "all" ? "color:var(--ink)" : ""}" data-status="all">全状态</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "review" ? "active" : ""}" style="\${state.statusFilter === "review" ? "color:var(--ink)" : ""}" data-status="review">待审</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "draft" ? "active" : ""}" style="\${state.statusFilter === "draft" ? "color:var(--ink)" : ""}" data-status="draft">草稿</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "published" ? "active" : ""}" style="\${state.statusFilter === "published" ? "color:var(--ink)" : ""}" data-status="published">已发布</button>
        <span style="opacity:.25;margin:0 2px;">|</span>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.localeFilter === "all" ? "active" : ""}" style="\${state.localeFilter === "all" ? "color:var(--ink)" : ""}" data-loc="all">全语种</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.localeFilter === "zh-CN" ? "active" : ""}" style="\${state.localeFilter === "zh-CN" ? "color:var(--ink)" : ""}" data-loc="zh-CN">中文</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.localeFilter === "en" ? "active" : ""}" style="\${state.localeFilter === "en" ? "color:var(--ink)" : ""}" data-loc="en">EN</button>
      </div>
    </div>

    <div class="v3-author-subbar" style="\${(state.kindFilter === "kit" || (authorStats.list.length === 0 && curAuthorFilter === "all")) ? "display:none;" : ""}" role="group" aria-label="按作者筛选">
      <span class="v3-author-subbar-label">作者：</span>
      <button type="button" class="v3-author-chip \${curAuthorFilter === "all" ? "active" : ""}" data-lib-author="all">全部作者 <span class="v3-count tabular">\${authorScoped.length}</span></button>
      \${authorStats.list.map((a) => \`<button type="button" class="v3-author-chip \${curAuthorFilter.toLowerCase() === a.name.toLowerCase() ? "active" : ""}" data-lib-author="\${esc(a.name)}">\${esc(a.name)} <span class="v3-count tabular">\${a.count}</span></button>\`).join("")}
      \${(curAuthorFilter !== "all" && curAuthorFilter !== "__none__" && !authorStats.list.some((a) => a.name.toLowerCase() === curAuthorFilter.toLowerCase())) ? \`<button type="button" class="v3-author-chip active" data-lib-author="\${esc(curAuthorFilter)}">\${esc(curAuthorFilter)} <span class="v3-count tabular">0</span></button>\` : ""}
      \${(authorStats.missingCount > 0 || curAuthorFilter === "__none__") ? \`<button type="button" class="v3-author-chip \${curAuthorFilter === "__none__" ? "active" : ""}" data-lib-author="__none__">未标作者 <span class="v3-count tabular">\${authorStats.missingCount}</span></button>\` : ""}
    </div>

    <div id="lib-grid-host"></div>
  \`;
  if ($("#btn-clear-prod-scope")) $("#btn-clear-prod-scope").onclick = () => { state.productFilter = "all"; syncLibraryUrl(); render(); };
  if ($("#btn-lib-new-only")) $("#btn-lib-new-only").onclick = () => { state.newOnly = !state.newOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-comment-only")) $("#btn-lib-comment-only").onclick = () => { state.commentOnly = !state.commentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-silent-only")) $("#btn-lib-silent-only").onclick = () => { state.silentOnly = !state.silentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-redo-only")) $("#btn-lib-redo-only").onclick = () => { state.redoOnly = !state.redoOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-ready-only")) $("#btn-lib-ready-only").onclick = () => { state.readyOnly = !state.readyOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  document.querySelectorAll("[data-kind]").forEach((b) => {
    b.onclick = () => { if (b.dataset.kind !== "kit") stopKitAudio(); state.kindFilter = b.dataset.kind; state.libVisibleLimit = 120; syncLibraryUrl(); renderLibrary(); renderTopbar(); };
  });
  document.querySelectorAll("[data-status]").forEach((b) => {
    b.onclick = () => { state.statusFilter = b.dataset.status; syncLibraryUrl(); renderLibrary(); renderTopbar(); };
  });
  document.querySelectorAll("[data-jump-works]").forEach((b) => {
    b.onclick = () => { state.view = "works"; syncWorkUrl(state.selectedWorkId, "works"); render(); };
  });
  document.querySelectorAll("[data-loc]").forEach((b) => {
    b.onclick = () => { state.localeFilter = b.dataset.loc; renderLibrary(); renderTopbar(); };
  });
  document.querySelectorAll("[data-lib-author]").forEach((b) => {
    b.onclick = () => { state.authorFilter = b.dataset.libAuthor || "all"; syncLibraryUrl(); renderLibrary(); renderTopbar(); };
  });
  renderLibraryBody();
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
}

async function openAssetInStudio(assetId) {
  state.selectedAssetId = assetId;
  state.slideIndex = 0;
  state.view = "studio";
  state.inspectorTab = "review";
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("view", "studio");
    if (assetId) u.searchParams.set("asset", assetId);
    u.searchParams.delete("work");
    u.searchParams.delete("kind");
    u.searchParams.delete("product");
    u.searchParams.delete("status");
    u.searchParams.delete("author");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
  render();
  const asset = state.assets.find((a) => a.id === assetId);
  if (asset && asset.kind === "deck") await refreshSlideCount(asset.id);
}

async function refreshSlideCount(assetId) {
  try {
    const res = await fetch("/api/v3/decks/preview?assetId=" + encodeURIComponent(assetId) + "&slide=" + state.slideIndex, { method: "HEAD" });
    const cnt = Number(res.headers.get("x-aimake-slide-count") || "1");
    state.slideCount = Number.isFinite(cnt) && cnt > 0 ? cnt : 1;
    const badge = $("#slide-counter");
    if (badge) badge.textContent = String(state.slideIndex + 1).padStart(2, "0") + " / " + String(state.slideCount).padStart(2, "0");
  } catch {}
}

function fitDeckFrame(aspect) {
  const vp = $("#deck-viewport");
  const box = $("#deck-scale-box");
  const ifr = $("#deck-iframe");
  if (!vp || !box || !ifr) return;
  const dims = aspect === "16:9" ? { w: 1920, h: 1080 } : aspect === "9:16" ? { w: 1080, h: 1920 } : aspect === "1:1" ? { w: 1080, h: 1080 } : { w: 1080, h: 1440 };
  const availW = Math.max(260, vp.clientWidth - 20);
  const availH = Math.max(220, vp.clientHeight - 20);
  const scale = Math.min(availW / dims.w, availH / dims.h, 0.56);
  box.style.width = Math.round(dims.w * scale) + "px";
  box.style.height = Math.round(dims.h * scale) + "px";
  ifr.style.width = dims.w + "px";
  ifr.style.height = dims.h + "px";
  ifr.style.transform = "scale(" + scale.toFixed(4) + ")";
}

function renderStudio() {
  const c = $("#content");
  c.classList.add("flush");
  const asset = state.assets.find((a) => a.id === state.selectedAssetId);
  if (!asset) {
    c.classList.remove("flush");
    c.innerHTML = '<div class="v3-empty"><div>从左侧项目目录或资产库点选任意视频、图文或配音，即可预览并一键复制发稿。</div><div style="margin-top:12px;"><button type="button" class="v3-btn v3-btn-primary" id="btn-empty-go-lib">去资产库选择素材</button></div></div>';
    const goLibBtn = $("#btn-empty-go-lib");
    if (goLibBtn) goLibBtn.onclick = () => { state.view = "library"; syncLibraryUrl(); render(); };
    return;
  }
  const prod = getProduct(asset.productId);
  let stageHtml = "";
  let dockHtml = "";

  if (asset.kind === "video") {
    const src = "/api/v3/media/stream?assetId=" + encodeURIComponent(asset.id);
    const cover = src + "&part=cover";
    stageHtml = \`<div class="v3-video-frame" id="v3-video-frame"><video class="v3-stage-video" controls autoplay preload="auto" playsinline tabindex="-1" poster="\${cover}" src="\${src}"></video></div>\`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <span class="v3-dock-counter">\${esc(asset.aspectRatio || "16:9")} · \${fmtDur(asset.durationSec) || "Video"}\${(asset.variants && (asset.variants["4k"] || asset.variants["2k"])) ? (" · " + (asset.variants["4k"] ? "4K 母版" : "2K 母版")) : ""}</span>
        <div class="v3-dock-sep"></div>
        <button type="button" class="v3-dock-ready \${asset.readyToPublish ? "active" : ""}" id="btn-dock-ready" title="告诉 AI：这条视频已审完，可在合适时机自动发布">\${asset.readyToPublish ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布")}</button>
        <button type="button" class="v3-dock-fav \${asset.favorite ? "active" : ""}" id="btn-dock-fav" title="点赞收藏这条视频，资产库与发稿自动前置">\${asset.favorite ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏")}</button>
        <div class="v3-dock-stars" role="group" aria-label="快捷评分">\${[1,2,3,4,5].map((n) => '<button type="button" class="v3-dock-star ' + (Number(asset.rating || 0) >= n ? 'active' : '') + '" data-dock-star="' + n + '" title="打 ' + n + ' 星">★</button>').join("")}</div>
        <div class="v3-dock-sep"></div>
        <button class="v3-dock-btn" id="btn-capture-cover">截封面</button>
        <button type="button" class="v3-dock-btn" id="btn-stage-fullscreen" title="全屏播放视频">\${uiIcon("maximize", 13)} 全屏</button>
        <button type="button" class="v3-dock-redo \${asset.redoRequested ? "active" : ""}" id="btn-dock-redo" title="标记这条视频需要重做并复制重做指令">\${asset.redoRequested ? (uiIcon("redo", 13) + " 已标重做") : (uiIcon("redo", 13) + " 打回重做")}</button>
        <button type="button" class="v3-dock-del" id="btn-dock-del" title="删除此视频（移入 .aimake/trash）并自动切到下一条">\${uiIcon("trash", 13)} 删除</button>
      </div>
    \`;
  } else if (asset.kind === "voiceover") {
    const src = "/api/v3/media/stream?assetId=" + encodeURIComponent(asset.id);
    const linkedW = inferLinkedWork(asset);
    stageHtml = \`
      <div class="v3-audio-stage">
        <div style="font-weight:600;font-size:15px;text-align:center;">\${esc(asset.title)}</div>
        <div style="font-size:12px;color:var(--ink-muted)">\${esc(prod.name)} · \${fmtDur(asset.durationSec) || "WAV"} · \${esc(asset.locale)}</div>
        <audio controls style="width:100%" src="\${src}"></audio>
        \${linkedW
          ? \`<button type="button" class="v3-btn v3-btn-sm" id="btn-vo-jump-work" data-vo-work="\${esc(linkedW.workId)}">\${uiIcon("link", 13)} 关联作品：\${esc(cleanTitle(linkedW.title, 26))} →</button>\`
          : '<span style="font-size:12px;color:var(--ink-muted);">尚未关联作品（可在右侧「信息与微调」中手动绑定）</span>'}
      </div>
    \`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <button type="button" class="v3-dock-redo \${asset.redoRequested ? "active" : ""}" id="btn-dock-redo">\${asset.redoRequested ? (uiIcon("redo", 13) + " 已标重做") : (uiIcon("redo", 13) + " 重做配音")}</button>
        <button type="button" class="v3-dock-del" id="btn-dock-del">\${uiIcon("trash", 13)} 删除</button>
      </div>
    \`;
  } else {
    const previewUrl = "/api/v3/decks/preview?assetId=" + encodeURIComponent(asset.id) + "&slide=" + state.slideIndex;
    stageHtml = \`
      <div class="v3-deck-viewport" id="deck-viewport">
        <div class="v3-deck-scale-box" id="deck-scale-box">
          <iframe class="v3-deck-iframe" id="deck-iframe" src="\${esc(previewUrl)}"></iframe>
        </div>
      </div>
    \`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <button class="v3-dock-btn" id="btn-prev-slide" title="上一页">←</button>
        <span class="v3-dock-counter tabular" id="slide-counter">\${String(state.slideIndex + 1).padStart(2, "0")} / \${String(state.slideCount).padStart(2, "0")}</span>
        <button class="v3-dock-btn" id="btn-next-slide" title="下一页">→</button>
        <div class="v3-dock-sep"></div>
        <button class="v3-dock-btn" data-export-fmt="html">HTML</button>
        <button class="v3-dock-btn" data-export-fmt="png">PNG</button>
        <button class="v3-dock-btn" data-export-fmt="pptx">PPTX</button>
        <div class="v3-dock-sep"></div>
        <a class="v3-dock-btn" href="\${esc(previewUrl)}" target="_blank" title="新窗口全屏">全屏</a>
        <div class="v3-dock-sep"></div>
        <button type="button" class="v3-dock-redo \${asset.redoRequested ? "active" : ""}" id="btn-dock-redo" title="标记这条图文需要重做并复制重做指令">\${asset.redoRequested ? (uiIcon("redo", 13) + " 已标重做") : (uiIcon("redo", 13) + " 打回重做")}</button>
        <button type="button" class="v3-dock-del" id="btn-dock-del" title="删除此图文（移入 .aimake/trash）并自动切到下一条">\${uiIcon("trash", 13)} 删除</button>
      </div>
    \`;
  }

  const chMeta = {
    x: { label: "X / Twitter", val: readCopyVal(asset, "x") },
    xhs: { label: "小红书", val: readCopyVal(asset, "xhs") },
    wechat: { label: "微信公众号", val: readCopyVal(asset, "wechat") },
    youtube: { label: "YouTube / B站", val: readCopyVal(asset, "youtube") },
  };
  const curCh = chMeta[state.copyChannel] || chMeta.xhs;

  const allComments = Array.isArray(asset.comments) ? asset.comments : [];
  const openComments = allComments.filter((cm) => !cm.resolved);
  const resolvedComments = allComments.filter((cm) => cm.resolved);
  const hasAnyCopy = Boolean(chMeta.x.val || chMeta.xhs.val || chMeta.wechat.val || chMeta.youtube.val);

  const renderCommentItem = (cm) => \`
    <div class="v3-comment-item \${cm.resolved ? "resolved" : ""}" data-comment-id="\${esc(cm.id)}">
      <button type="button" class="v3-comment-check \${cm.resolved ? "checked" : ""}" data-toggle-comment="\${esc(cm.id)}" title="\${cm.resolved ? "取消勾选（重新打开）" : "打勾标记为已优化"}">\${cm.resolved ? "✓" : ""}</button>
      <div class="v3-comment-body">
        <div class="v3-comment-text">\${esc(cm.text)}</div>
        <div class="v3-comment-meta">\${cm.resolved ? ("✓ 已优化" + (cm.resolutionNote ? " · " + esc(cm.resolutionNote) : "")) : "待 AI 处理"} · \${esc((cm.createdAt || "").slice(5, 16).replace("T", " "))}</div>
      </div>
      <button type="button" class="v3-comment-del" data-del-comment="\${esc(cm.id)}" title="删除评论">×</button>
    </div>
  \`;

  const inspectorBody = \`
    \${asset.kind === "video" && asset.hasAudio === false ? \`
      <div class="v3-review-banner silent">
        \${uiIcon("volume-x", 15)}
        <div><strong>静音 · 需配音</strong><div style="opacity:.88;margin-top:2px;">\${esc(asset.audioNote || "检测到无音轨或静音，建议补配音后再高分或发布。")}</div></div>
      </div>
    \` : ""}
    \${asset.redoRequested ? \`
      <div class="v3-review-banner redo">
        \${uiIcon("redo", 15)}
        <div style="flex:1;"><strong>已打回重做</strong>\${asset.redoNote ? \`<div style="margin-top:2px;">\${esc(asset.redoNote)}</div>\` : ""}</div>
        <button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-clear-redo" style="height:22px;padding:0 6px;font-size:11px;">已完成</button>
      </div>
    \` : ""}

    <div class="v3-review-card">
      <div class="v3-review-row">
        <span style="font-size:12px;font-weight:600;color:var(--ink);">评分 <span style="font-weight:400;color:var(--ink-muted);">(1-5)</span></span>
        <div class="v3-review-stars" role="group" aria-label="快捷评分">
          \${[1,2,3,4,5].map((n) => \`<button type="button" class="v3-review-star \${Number(asset.rating || 0) >= n ? "active" : ""}" data-rev-star="\${n}" title="打 \${n} 星（再点取消）">★</button>\`).join("")}
        </div>
      </div>
      <div class="v3-review-actions">
        <button type="button" class="v3-btn \${asset.favorite ? "active-fav" : ""}" id="btn-rev-fav" title="快捷键 L">\${asset.favorite ? (uiIcon("heart-filled", 14) + " 已收藏") : (uiIcon("heart", 14) + " 收藏 (L)")}</button>
        <button type="button" class="v3-btn \${asset.readyToPublish ? "active-ready" : ""}" id="btn-rev-ready" title="快捷键 P">\${asset.readyToPublish ? (uiIcon("check-circle", 14) + " 已标可发布") : (uiIcon("send", 14) + " 标为可发布 (P)")}</button>
        <button type="button" class="v3-btn \${asset.redoRequested ? "active-redo" : ""}" id="btn-rev-redo" title="快捷键 R">\${asset.redoRequested ? (uiIcon("redo", 14) + " 已标重做") : (uiIcon("redo", 14) + " 打回重做 (R)")}</button>
        <button type="button" class="v3-btn" id="btn-rev-del" style="color:#b91c1c;" title="移入回收站并切下一条">\${uiIcon("trash", 13)} 删除</button>
      </div>
    </div>

    <div class="v3-review-card" id="card-asset-author">
      <div class="v3-review-row">
        <span style="font-size:12px;font-weight:600;color:var(--ink);">作者归属 <span style="font-weight:400;color:var(--ink-muted);">(WorkDeck 同款)</span></span>
        \${asset.author ? authorBadgeHtml(asset.author) : '<span style="font-size:11px;color:var(--ink-muted);">未指定</span>'}
      </div>
      <div style="display:flex;gap:6px;">
        <input class="v3-input" id="ins-author-quick" list="v3-author-presets" value="\${esc(asset.author || "")}" placeholder="输入或选 Agent / 作者（如 gemini / codex / human）" style="font-size:12px;" />
        <button type="button" class="v3-btn v3-btn-sm" id="btn-save-asset-author">保存</button>
      </div>
      <div class="v3-author-quick-pills">
        \${["gemini", "codex", "claude", "human"].map((p) => \`<button type="button" class="v3-author-quick-btn \${normalizeAuthor(asset.author).toLowerCase() === p ? "active" : ""}" data-quick-asset-author="\${esc(p)}">\${esc(p)}</button>\`).join("")}
        \${asset.author ? '<button type="button" class="v3-author-quick-btn" data-quick-asset-author="">清除</button>' : ""}
      </div>
    </div>

    <div class="v3-comment-section">
      <div class="v3-review-row">
        <span style="font-size:12.5px;font-weight:600;">审查评论 & AI 优化 \${openComments.length > 0 ? \`<span style="color:var(--accent);">(\${openComments.length} 待改)</span>\` : ""}</span>
        \${openComments.length > 0 ? '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-copy-comments-ai" style="height:24px;padding:0 8px;font-size:11px;">复制待改给 AI</button>' : ""}
      </div>
      <textarea class="v3-comment-input" id="review-comment-input" placeholder="按 C 聚焦，写下修改意见（如：开头节奏太慢 / 需要加配音），⌘+Enter 提交给 AI..."></textarea>
      <div style="display:flex;justify-content:flex-end;gap:6px;">
        <button type="button" class="v3-btn v3-btn-sm" id="btn-add-comment" disabled>提交评论</button>
      </div>
      \${openComments.length > 0 ? \`<div class="v3-comment-list">\${openComments.map(renderCommentItem).join("")}</div>\` : '<div style="font-size:11.5px;color:var(--ink-muted);padding:2px 0;">暂无待改评论；有问题直接写一条，AI 优化后会打勾 ✓。</div>'}
      \${resolvedComments.length > 0 ? \`
        <details class="v3-details-box" style="margin-top:4px;margin-bottom:0;">
          <summary><span>已优化历史 (\${resolvedComments.length})</span><span>▾</span></summary>
          <div class="v3-comment-list">\${resolvedComments.map(renderCommentItem).join("")}</div>
        </details>
      \` : ""}
    </div>

    <details class="v3-details-box" \${state.studioCopyOpen ? "open" : ""} id="det-studio-copy">
      <summary><span>配套文案（AI 准备 · 只读复制）</span><span>\${hasAnyCopy ? "已就绪 ▾" : "点 AI 补全 ▾"}</span></summary>
      <div class="v3-seg" style="margin-bottom:6px;">
        <button class="v3-seg-btn \${state.copyChannel === "xhs" ? "active" : ""}" data-copy-ch="xhs">\${chMeta.xhs.val ? '<span class="v3-seg-dot"></span>' : ''}小红书</button>
        <button class="v3-seg-btn \${state.copyChannel === "x" ? "active" : ""}" data-copy-ch="x">\${chMeta.x.val ? '<span class="v3-seg-dot"></span>' : ''}X</button>
        <button class="v3-seg-btn \${state.copyChannel === "wechat" ? "active" : ""}" data-copy-ch="wechat">\${chMeta.wechat.val ? '<span class="v3-seg-dot"></span>' : ''}公众号</button>
        <button class="v3-seg-btn \${state.copyChannel === "youtube" ? "active" : ""}" data-copy-ch="youtube">\${chMeta.youtube.val ? '<span class="v3-seg-dot"></span>' : ''}YouTube</button>
      </div>
      \${curCh.val
        ? \`<div class="v3-copy-readonly">\${esc(curCh.val)}</div>
           <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
             <button type="button" class="v3-btn v3-btn-sm" id="btn-copy-current">复制 \${curCh.label}</button>
             <button type="button" class="v3-btn v3-btn-sm" id="btn-gen-copy">让 AI 重新生成</button>
           </div>\`
        : \`<div style="font-size:12px;color:var(--ink-muted);padding:6px 2px;">该渠道文案由 AI 负责补全，无需手动填写。</div>
           <button type="button" class="v3-btn v3-btn-sm" id="btn-gen-copy" style="width:100%;">\${uiIcon("sparkles", 14)} 让 AI 自动补全四端文案</button>\`}
    </details>

    <details class="v3-details-box" \${state.studioInfoOpen ? "open" : ""} id="det-studio-info">
      <summary data-inspector-tab="info"><span>高级属性与关联</span><span>▾</span></summary>
      \${asset.kind === "deck" ? \`
        <div class="v3-field">
          <label>切换版式</label>
          <select class="v3-select" id="sel-deck-template">
            \${state.templates.map((t) => \`<option value="\${esc(t.id)}" \${asset.templateId === t.id ? "selected" : ""}>\${esc(t.nameZh || t.nameEn || t.id)}</option>\`).join("")}
          </select>
        </div>
        <div class="v3-field">
          <label>画幅比例</label>
          <select class="v3-select" id="sel-deck-aspect">
            \${["3:4","16:9","9:16","1:1"].map((r) => \`<option value="\${r}" \${(asset.aspectRatio || "3:4") === r ? "selected" : ""}>\${r}</option>\`).join("")}
          </select>
        </div>
      \` : ""}
      <div class="v3-field">
        <label>标题</label>
        <input class="v3-input" id="ins-title" value="\${esc(asset.title)}" />
      </div>
      <div class="v3-field">
        <label>作者 / 创建者</label>
        <input class="v3-input" id="ins-author" list="v3-author-presets" value="\${esc(asset.author || "")}" placeholder="如 gemini / codex / human" />
      </div>
      <div class="v3-field">
        <label>归属项目</label>
        <select class="v3-select" id="ins-product">
          \${state.brands.products.map((p) => \`<option value="\${esc(p.id)}" \${asset.productId === p.id ? "selected" : ""}>\${esc(p.name)}</option>\`).join("")}
        </select>
      </div>
      <div class="v3-field">
        <label>发布状态</label>
        <select class="v3-select" id="ins-status">
          \${[["draft","草稿"],["review","待审"],["published","已发布"],["archived","归档"]].map(([k,v]) => \`<option value="\${k}" \${asset.status === k ? "selected" : ""}>\${v}</option>\`).join("")}
        </select>
      </div>
      <div class="v3-field">
        <label>关联作品</label>
        <select class="v3-select" id="ins-linked-work">
          <option value="">自动匹配（未手动指定）</option>
          \${(state.works || []).map((w) => \`<option value="\${esc(w.workId)}" \${asset.linkedWorkId === w.workId ? "selected" : ""}>\${esc(cleanTitle(w.title, 30))}</option>\`).join("")}
        </select>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="v3-btn v3-btn-sm" id="btn-save-meta">保存属性</button>
      </div>
    </details>
  \`;

  const rightPanelHtml = state.showRightPanel ? \`
    <aside class="v3-inspector">
      <div class="v3-ins-tabs">
        <div class="v3-ins-tab-group" style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:13px;font-weight:600;color:var(--ink);">审查审批</span>
          <span style="font-size:11px;color:var(--ink-muted);">\${statusLabel(asset.status)}</span>
        </div>
        <span class="v3-status-dot \${esc(asset.status)}" title="\${statusLabel(asset.status)}"></span>
      </div>
      <div class="v3-ins-body">\${inspectorBody}</div>
      <div class="v3-ins-footer">
        <button class="v3-btn" id="btn-export-bundle">导出发布包</button>
        <button class="v3-btn v3-btn-primary" id="btn-mark-shipped">\${asset.status === "published" ? "已发布 · 更新" : "标记已发布"}</button>
      </div>
    </aside>
  \` : "";

  c.innerHTML = \`
    <div class="v3-studio-split \${state.showRightPanel ? "" : "panel-hidden"}">
      <div class="v3-stage-pane">
        \${(() => {
          const fl = filteredAssets().filter((x) => !x.__fromWork);
          const fidx = fl.findIndex((x) => x.id === asset.id);
          if (fl.length <= 1) return "";
          return '<button type="button" class="v3-stage-nav-arrow prev" id="btn-studio-prev-asset" title="上一个素材 / 视频 (← / ↑ / K)">‹</button>' +
            '<button type="button" class="v3-stage-nav-arrow next" id="btn-studio-next-asset" title="下一个素材 / 视频 (→ / ↓ / J)">›</button>' +
            '<span class="v3-carousel-badge" style="position:absolute;top:14px;left:16px;z-index:20;">' + (fidx + 1) + ' / ' + fl.length + ' · ←/→ 切换</span>';
        })()}
        \${stageHtml}
        \${dockHtml}
        <div class="v3-kbd-bar">←/→ 切视频 · 1-5 打分 · L 收藏 · C 评论 · P 可发布 · R 重做 · Space 播放 · F 沉浸</div>
      </div>
      \${rightPanelHtml}
    </div>
  \`;

  if (asset.kind === "deck") {
    requestAnimationFrame(() => fitDeckFrame(asset.aspectRatio || "3:4"));
    window.onresize = () => fitDeckFrame(asset.aspectRatio || "3:4");
    $("#btn-prev-slide").onclick = () => {
      state.slideIndex = (state.slideIndex - 1 + state.slideCount) % state.slideCount;
      renderStudio();
    };
    $("#btn-next-slide").onclick = () => {
      state.slideIndex = (state.slideIndex + 1) % state.slideCount;
      renderStudio();
    };
    document.querySelectorAll("[data-export-fmt]").forEach((btn) => {
      btn.onclick = async () => {
        const fmt = btn.dataset.exportFmt;
        toast("正在导出 " + fmt.toUpperCase() + "...");
        try {
          const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/export", {
            method: "POST",
            body: JSON.stringify({ format: fmt }),
          });
          toast("已导出 " + fmt.toUpperCase() + " 到 exports/");
          if (res.outputDir) revealPathInFinder(res.outputDir);
        } catch (e) { toast("导出失败：" + e.message); }
      };
    });
  }

  if ($("#btn-dock-ready")) {
    $("#btn-dock-ready").onclick = async () => {
      const nextReady = !asset.readyToPublish;
      asset.readyToPublish = nextReady;
      const btn = $("#btn-dock-ready");
      if (btn) {
        btn.classList.toggle("active", nextReady);
        btn.innerHTML = nextReady ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布");
      }
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ readyToPublish: nextReady }),
        });
        toast(nextReady ? "已标为「可发布」：AI 可在合适时机自动发布" : "已取消「可发布」标记");
      } catch (e) { toast("状态保存失败：" + e.message, true); }
    };
  }
  if ($("#btn-studio-prev-asset")) $("#btn-studio-prev-asset").onclick = () => stepStudioAsset(-1);
  if ($("#btn-studio-next-asset")) $("#btn-studio-next-asset").onclick = () => stepStudioAsset(1);
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
  if ($("#btn-vo-jump-work")) {
    $("#btn-vo-jump-work").onclick = () => openWork($("#btn-vo-jump-work").dataset.voWork, "works");
  }
  const triggerStudioAssetRedo = async () => {
    const note = await v3Dialog({
      title: "标记重做（" + cleanTitle(asset.title, 20) + "）",
      message: "填一句需要调整的地方（例如：去黑边 / 节奏加快 / 换配音），确认后会标为「待重做」并复制重做指令。",
      input: true,
      defaultValue: asset.redoNote || "",
      placeholder: "例如：换轻快节奏、重新录配音、画面去黑边...",
      okText: "确认标为重做",
    });
    if (note === null) return;
    asset.redoRequested = true;
    asset.redoNote = String(note || "").trim();
    asset.status = "draft";
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ redoRequested: true, redoNote: asset.redoNote, status: "draft", readyToPublish: false }),
      });
      const cmd = "请重做素材「" + asset.title + "」（id: " + asset.id + "，路径: " + (asset.filePath || asset.mediaPath || "") + "）。修改要求：" + (asset.redoNote || "提升画质与节奏，确保无黑边");
      await navigator.clipboard?.writeText(cmd).catch(() => {});
      renderStudio();
      toast("已标记「待重做」并复制重做指令");
    } catch (e) { toast("保存失败：" + e.message, true); }
  };
  const triggerStudioAssetDelete = async () => {
    if (!(await v3Dialog({
      title: "删除素材",
      message: "确定删除「" + asset.title + "」？文件会安全移入 .aimake/trash，并自动切到下一条。",
      okText: "确认删除",
      danger: true,
    }))) return;
    try {
      const fl = filteredAssets().filter((x) => !x.__fromWork);
      const curIdx = fl.findIndex((x) => x.id === asset.id);
      const nextCandidate = fl[curIdx + 1] || fl[curIdx - 1] || null;
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), { method: "DELETE" });
      state.assets = state.assets.filter((x) => x.id !== asset.id);
      renderRail();
      if (nextCandidate) {
        openAssetInStudio(nextCandidate.id);
      } else {
        state.selectedAssetId = null;
        state.view = "library";
        syncLibraryUrl();
        render();
      }
      toast("已删除：" + cleanTitle(asset.title, 22));
    } catch (e) { toast("删除失败：" + e.message, true); }
  };
  if ($("#btn-dock-redo")) $("#btn-dock-redo").onclick = triggerStudioAssetRedo;
  if ($("#btn-dock-del")) $("#btn-dock-del").onclick = triggerStudioAssetDelete;
  if ($("#btn-dock-fav")) {
    $("#btn-dock-fav").onclick = async () => {
      const nextFav = !asset.favorite;
      asset.favorite = nextFav;
      const btn = $("#btn-dock-fav");
      if (btn) {
        btn.classList.toggle("active", nextFav);
        btn.innerHTML = nextFav ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏");
      }
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ favorite: nextFav }),
        });
        toast(nextFav ? "已点赞收藏，资产库优先置顶" : "已取消收藏");
      } catch (e) { toast("收藏保存失败：" + e.message, true); }
    };
  }
  document.querySelectorAll("[data-dock-star]").forEach((sb) => {
    sb.onclick = async () => {
      const n = Number(sb.dataset.dockStar || 0);
      asset.rating = n;
      document.querySelectorAll("[data-dock-star]").forEach((x) => {
        x.classList.toggle("active", Number(x.dataset.dockStar || 0) <= n);
      });
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ rating: n }),
        });
        toast("已评分 ★" + n + "，高分素材自动前置");
      } catch (e) { toast("评分保存失败：" + e.message, true); }
    };
  });
  if (asset.kind === "video") {
    $("#btn-capture-cover").onclick = async () => {
      const v = document.querySelector(".v3-stage-video");
      if (!v || !v.videoWidth) return toast("请先播放或加载视频帧");
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/capture-cover", {
          method: "POST",
          body: JSON.stringify({ timeSec: v.currentTime }),
        });
        await refreshAll();
        toast("已保存当前帧作为封面");
      } catch (e) { toast("截帧失败：" + e.message); }
    };
  }

  const detStudioInfo = $("#det-studio-info");
  if (detStudioInfo) detStudioInfo.ontoggle = () => { state.studioInfoOpen = detStudioInfo.open; };
  document.querySelectorAll("[data-inspector-tab]").forEach((btn) => {
    if (btn.tagName === "SUMMARY") return;
    btn.onclick = () => { state.inspectorTab = btn.dataset.inspectorTab; renderStudio(); };
  });

  const runExportBundle = async () => {
    toast("正在打包四端发布包...");
    try {
      const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/publish-bundle", { method: "POST", body: JSON.stringify({ forbiddenTerms: (state.workForbidden || "").split(/[,，]/) }) });
      await refreshAll();
      toast("已导出到：" + (res.bundleDir || "publish-bundles/"));
      if (res.bundleDir) revealPathInFinder(res.bundleDir);
    } catch (e) { toast("导出失败：" + e.message); }
  };
  if ($("#btn-dock-bundle")) $("#btn-dock-bundle").onclick = runExportBundle;
  if ($("#btn-export-bundle")) $("#btn-export-bundle").onclick = runExportBundle;

  if (state.showRightPanel) {
    $("#btn-mark-shipped").onclick = async () => {
      const url = await v3Dialog({ title: "标记已发布", message: "可选：贴上已发布作品链接，留空将直接记录为已发布。", input: true, placeholder: "https://...", okText: "确认记录" });
      if (url === null) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/receipt", {
          method: "POST",
          body: JSON.stringify({ assetId: asset.id, channel: state.copyChannel, url }),
        });
        await refreshAll();
        toast("已记录发布回执");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  }

  // Keep arrow keys switching videos even after clicking video controls
  const stageVideo = document.querySelector(".v3-stage-video");
  if (stageVideo) {
    const syncVideoAspect = () => {
      if (stageVideo.videoWidth && stageVideo.videoHeight) {
        const ratio = stageVideo.videoWidth + " / " + stageVideo.videoHeight;
        stageVideo.style.aspectRatio = ratio;
        const fr = document.getElementById("v3-video-frame");
        if (fr) fr.style.aspectRatio = ratio;
      }
    };
    stageVideo.addEventListener("loadedmetadata", syncVideoAspect);
    if (stageVideo.readyState >= 1) syncVideoAspect();
    const fsBtn = document.getElementById("btn-stage-fullscreen");
    if (fsBtn) {
      fsBtn.onclick = () => {
        if (stageVideo.requestFullscreen) stageVideo.requestFullscreen().catch(() => {});
        else if (stageVideo.webkitEnterFullscreen) stageVideo.webkitEnterFullscreen();
      };
    }
    stageVideo.addEventListener("focus", () => { try { stageVideo.blur(); } catch {} });
    try {
      const pp = stageVideo.play();
      if (pp && typeof pp.catch === "function") {
        pp.catch(() => {
          stageVideo.muted = true;
          stageVideo.play().catch(() => {});
        });
      }
    } catch {}
    try {
      const fl = filteredAssets().filter((x) => !x.__fromWork && x.kind === "video");
      const curI = fl.findIndex((x) => x.id === asset.id);
      const nextV = curI >= 0 ? fl[(curI + 1) % fl.length] : null;
      if (nextV && nextV.id !== asset.id) {
        let pf = document.getElementById("v3-next-video-prefetch");
        if (!pf) { pf = document.createElement("link"); pf.id = "v3-next-video-prefetch"; pf.rel = "prefetch"; document.head.appendChild(pf); }
        pf.href = "/api/v3/media/stream?assetId=" + encodeURIComponent(nextV.id);
      }
    } catch {}
  }

  const syncRatingUi = (n) => {
    document.querySelectorAll("[data-dock-star]").forEach((x) => x.classList.toggle("active", Number(x.dataset.dockStar || 0) <= n));
    document.querySelectorAll("[data-rev-star]").forEach((x) => x.classList.toggle("active", Number(x.dataset.revStar || 0) <= n));
  };
  const applyQuickRate = async (n) => {
    const nextRating = Number(asset.rating || 0) === n ? 0 : n;
    asset.rating = nextRating;
    syncRatingUi(nextRating);
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ rating: nextRating }),
      });
      toast(nextRating > 0 ? ("已评分 ★" + nextRating) : "已清除评分");
    } catch (e) { toast("评分保存失败：" + e.message, true); }
  };
  const applyToggleFav = async () => {
    const nextFav = !asset.favorite;
    asset.favorite = nextFav;
    const b1 = $("#btn-dock-fav");
    if (b1) { b1.classList.toggle("active", nextFav); b1.innerHTML = nextFav ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏"); }
    const b2 = $("#btn-rev-fav");
    if (b2) { b2.classList.toggle("active-fav", nextFav); b2.innerHTML = nextFav ? (uiIcon("heart-filled", 14) + " 已收藏") : (uiIcon("heart", 14) + " 收藏 (L)"); }
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ favorite: nextFav }),
      });
      toast(nextFav ? "已收藏，资产库自动置顶" : "已取消收藏");
    } catch (e) { toast("收藏保存失败：" + e.message, true); }
  };
  const applyToggleReady = async () => {
    const nextReady = !asset.readyToPublish;
    asset.readyToPublish = nextReady;
    const b1 = $("#btn-dock-ready");
    if (b1) { b1.classList.toggle("active", nextReady); b1.innerHTML = nextReady ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布"); }
    const b2 = $("#btn-rev-ready");
    if (b2) { b2.classList.toggle("active-ready", nextReady); b2.innerHTML = nextReady ? (uiIcon("check-circle", 14) + " 已标可发布") : (uiIcon("send", 14) + " 标为可发布 (P)"); }
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ readyToPublish: nextReady }),
      });
      toast(nextReady ? "已标为「可发布」" : "已取消「可发布」");
    } catch (e) { toast("状态保存失败：" + e.message, true); }
  };
  window.__aimakeStudioQuickRate = applyQuickRate;
  window.__aimakeStudioToggleFav = applyToggleFav;
  window.__aimakeStudioToggleReady = applyToggleReady;

  if ($("#btn-dock-fav")) $("#btn-dock-fav").onclick = applyToggleFav;
  if ($("#btn-dock-ready")) $("#btn-dock-ready").onclick = applyToggleReady;
  document.querySelectorAll("[data-dock-star]").forEach((sb) => {
    sb.onclick = () => applyQuickRate(Number(sb.dataset.dockStar || 0));
  });

  if (state.showRightPanel) {
    document.querySelectorAll("[data-rev-star]").forEach((sb) => {
      sb.onclick = () => applyQuickRate(Number(sb.dataset.revStar || 0));
    });
    if ($("#btn-rev-fav")) $("#btn-rev-fav").onclick = applyToggleFav;
    if ($("#btn-rev-ready")) $("#btn-rev-ready").onclick = applyToggleReady;
    if ($("#btn-rev-redo")) $("#btn-rev-redo").onclick = triggerStudioAssetRedo;
    if ($("#btn-rev-del")) $("#btn-rev-del").onclick = triggerStudioAssetDelete;
    if ($("#btn-clear-redo")) {
      $("#btn-clear-redo").onclick = async () => {
        asset.redoRequested = false;
        asset.redoNote = "";
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ redoRequested: false, redoNote: "" }),
        }).catch(() => {});
        renderStudio();
        toast("已清除「待重做」标记");
      };
    }

    const saveComments = async (nextList, msg) => {
      asset.comments = nextList;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ comments: nextList }),
        });
        renderStudio();
        if (msg) toast(msg);
      } catch (e) { toast("评论保存失败：" + e.message, true); }
    };
    const submitComment = async () => {
      const inp = $("#review-comment-input");
      if (!inp) return;
      const text = inp.value.trim();
      if (!text) return toast("先写一句修改意见再提交");
      const next = [...(Array.isArray(asset.comments) ? asset.comments : []), {
        id: "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text,
        createdAt: new Date().toISOString(),
        resolved: false,
      }];
      await saveComments(next, "已添加审查评论，AI 可直接读取优化");
    };
    if ($("#btn-add-comment")) $("#btn-add-comment").onclick = submitComment;
    if ($("#review-comment-input")) {
      const _syncCmtBtn = () => {
        const b = $("#btn-add-comment");
        const has = Boolean($("#review-comment-input")?.value.trim());
        if (b) { b.disabled = !has; b.classList.toggle("v3-btn-primary", has); }
      };
      $("#review-comment-input").addEventListener("input", _syncCmtBtn);
      $("#review-comment-input").addEventListener("keydown", (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
          ev.preventDefault();
          submitComment();
        }
      });
    }
    document.querySelectorAll("[data-toggle-comment]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.toggleComment;
        const next = (asset.comments || []).map((cm) => cm.id === cid ? {
          ...cm,
          resolved: !cm.resolved,
          resolvedAt: !cm.resolved ? new Date().toISOString() : undefined,
        } : cm);
        saveComments(next, "已更新评论状态");
      };
    });
    document.querySelectorAll("[data-del-comment]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.delComment;
        const next = (asset.comments || []).filter((cm) => cm.id !== cid);
        saveComments(next, "已删除评论");
      };
    });
    if ($("#btn-copy-comments-ai")) {
      $("#btn-copy-comments-ai").onclick = async () => {
        const opens = (asset.comments || []).filter((cm) => !cm.resolved);
        const lines = [
          "请根据以下审查评论优化素材并完成后在 Aimake Studio 中勾选 ✓：",
          "- 素材：" + asset.title + " (id: " + asset.id + ")",
          "- 路径：" + (asset.filePath || ""),
          ...opens.map((cm, i) => (i + 1) + ". " + cm.text),
        ];
        await navigator.clipboard?.writeText(lines.join("\\n")).catch(() => {});
        toast("已复制 " + opens.length + " 条待改评论给 AI");
      };
    }

    const detCopy = $("#det-studio-copy");
    if (detCopy) detCopy.ontoggle = () => { state.studioCopyOpen = detCopy.open; };
    document.querySelectorAll("[data-copy-ch]").forEach((btn) => {
      btn.onclick = () => {
        state.copyChannel = btn.dataset.copyCh;
        state.studioCopyOpen = true;
        renderStudio();
      };
    });
    if ($("#btn-copy-current")) {
      $("#btn-copy-current").onclick = async () => {
        const text = curCh.val || "";
        if (!text) return toast("当前渠道暂无文案，可点「让 AI 自动补全」");
        await navigator.clipboard?.writeText(text).catch(() => {});
        toast("已复制 " + curCh.label + " 文案");
      };
    }
    if ($("#btn-gen-copy")) {
      $("#btn-gen-copy").onclick = async () => {
        toast("正在让 AI 补全四端文案...");
        try {
          const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/generate-copy", { method: "POST", body: JSON.stringify({}) });
          if (res && res.publishCopies) asset.publishCopies = res.publishCopies;
          state.studioCopyOpen = true;
          renderStudio();
          toast("AI 已补全 X / 小红书 / 公众号 / YouTube 文案");
        } catch (e) { toast("生成失败：" + e.message); }
      };
    }

    const selTpl = $("#sel-deck-template");
    const selAsp = $("#sel-deck-aspect");
    const onDeckStyleChange = async () => {
      if (!selTpl || !selAsp) return;
      toast("正在重新渲染版式...");
      await api("/api/v3/decks/update", {
        method: "POST",
        body: JSON.stringify({ assetId: asset.id, templateId: selTpl.value, aspectRatio: selAsp.value }),
      });
      await refreshAll();
      await refreshSlideCount(asset.id);
      toast("已切换为 " + selTpl.options[selTpl.selectedIndex].text + " (" + selAsp.value + ")");
    };
    if (selTpl) selTpl.onchange = onDeckStyleChange;
    if (selAsp) selAsp.onchange = onDeckStyleChange;

    const saveQuickAssetAuthor = async (val) => {
      const clean = normalizeAuthor(val);
      try {
        const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ author: clean }),
        });
        asset.author = res.asset ? res.asset.author : clean;
        renderTopbar();
        renderStudio();
        toast(clean ? ("已标记作者：" + clean) : "已清除资产作者");
      } catch (e) { toast("保存作者失败：" + e.message); }
    };
    if ($("#btn-save-asset-author")) {
      $("#btn-save-asset-author").onclick = () => saveQuickAssetAuthor($("#ins-author-quick") ? $("#ins-author-quick").value : "");
    }
    if ($("#ins-author-quick")) {
      $("#ins-author-quick").onkeydown = (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); saveQuickAssetAuthor($("#ins-author-quick").value); }
      };
    }
    document.querySelectorAll("[data-quick-asset-author]").forEach((btn) => {
      btn.onclick = () => saveQuickAssetAuthor(btn.dataset.quickAssetAuthor || "");
    });

    if ($("#btn-save-meta")) {
      $("#btn-save-meta").onclick = async () => {
        try {
          await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
            method: "PATCH",
            body: JSON.stringify({
              title: $("#ins-title").value.trim(),
              author: $("#ins-author") ? $("#ins-author").value.trim() : undefined,
              productId: $("#ins-product").value,
              status: $("#ins-status").value,
              linkedWorkId: $("#ins-linked-work") ? $("#ins-linked-work").value : "",
            }),
          });
          await refreshAll();
          toast("属性已保存");
        } catch (e) {
          toast("操作失败：" + (e && e.message ? e.message : e));
        }
      };
    }
  }
}

function renderPublish() {
  const c = $("#content");
  c.classList.remove("flush");
  const list = filteredAssets().filter((a) => a.kind !== "voiceover");
  const an = state.analytics || {};
  const totalCount = typeof getUnifiedLibraryItems === "function" ? getUnifiedLibraryItems().length : (an.totalAssets ?? state.assets.length);
  const videoCount = an.byKind?.video ?? an.videos ?? state.assets.filter((a) => a.kind === "video").length;
  const deckCount = an.byKind?.deck ?? an.decks ?? state.assets.filter((a) => a.kind === "deck").length;
  const copyReadyCount = an.copyReadyCount ?? state.assets.filter((a) => Boolean(readCopyVal(a, "xhs") || readCopyVal(a, "x"))).length;
  const isSimPub = (item) => typeof isSimulatedCalendarSlot === "function" && isSimulatedCalendarSlot(item);
  const pubByWork = new Map();
  const tlPubEvents = (state.timelineData && Array.isArray(state.timelineData.chronological))
    ? state.timelineData.chronological.filter((e) => e && e.status === "published" && !isSimPub(e))
    : [];
  for (const ev of tlPubEvents) {
    if (!ev.workId) continue;
    const arr = pubByWork.get(ev.workId) || [];
    arr.push(ev);
    pubByWork.set(ev.workId, arr);
  }
  const pubCount = tlPubEvents.length > 0 ? tlPubEvents.length : (state.timelineData?.totalPublished || 0);
  const schedCount = (state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter((x) => x.status === "scheduled" && !isSimPub(x)).length : 0);
  const worksPubHtml = state.works.length > 0 ? \`
    <div style="margin-bottom:16px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:8px;">作品包（\${state.works.length} · 点击查看或排期）</div>
      <div class="v3-pub-list">
        \${state.works.map((w) => {
          const pf = w.preflight || { ok: true, errorCount: 0, warnCount: 0 };
          const plats = Object.keys(w.channels || {});
          const isFocus = state.selectedWorkId === w.workId;
          const pubEntries = pubByWork.get(w.workId) || [];
          const isPublished = pubEntries.length > 0;
          const firstPubUrl = pubEntries
            .map((e) => (e.postUrl && typeof safePost === "function" && safePost(e.postUrl) && typeof safeExternalUrl === "function") ? safeExternalUrl(e.postUrl) : "")
            .find(Boolean) || "";
          const pillCls = isPublished ? "pass" : (pf.ok ? "pass" : "err");
          const pillText = isPublished
            ? ("已发布 (" + pubEntries.length + " 渠道)")
            : (pf.ok ? "QA PASS" : (pf.errorCount || 1) + " 项红线阻断");
          const stateLabel = isPublished ? "已上线" : (w.manuscriptState === "draft" ? "草稿" : w.manuscriptState);
          return \`
            <div class="v3-pub-row v3-pub-work" style="\${isFocus ? "border-color:var(--border-strong);" : ""}">
              <div class="v3-pub-info" data-jump-work="\${esc(w.workId)}" style="cursor:pointer;">
                <div class="v3-pub-title">\${esc(cleanTitle(w.title))}</div>
                <div class="v3-pub-sub">
                  <span class="v3-pill \${pillCls}">\${esc(pillText)}</span>
                  <span>\${esc(stateLabel)}</span>
                  <span>· \${plats.length} 渠道</span>
                  \${w.author ? authorBadgeHtml(w.author, true) : ""}
                </div>
              </div>
              <div class="v3-pub-actions">
                \${firstPubUrl ? '<a class="v3-tl-link" href="' + esc(firstPubUrl) + '" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>' : ''}
                <button class="v3-btn v3-btn-sm" data-jump-work="\${esc(w.workId)}">查看作品</button>
                <button class="v3-btn v3-btn-ghost v3-btn-sm" data-jump-cal="\${esc(w.workId)}">去排期</button>
              </div>
            </div>
          \`;
        }).join("")}
      </div>
    </div>
  \` : "";
  c.innerHTML = \`
    <div class="v3-summary-strip">
      <div class="v3-stat-inline"><strong class="tabular">\${state.works.length}</strong><span>作品包</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${totalCount}</strong><span>素材资产</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${schedCount}</strong><span>渠道排期</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${copyReadyCount}</strong><span>素材文案就绪</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${pubCount}</strong><span>上线回执</span></div>
    </div>
    \${worksPubHtml}
    \${list.length > 0 ? '<div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:8px;">媒体素材（' + list.length + '）</div>' : ''}
    <div class="v3-pub-list">
      \${list.slice(0, 40).map((a) => {
        const prod = getProduct(a.productId);
        const cp = {
          x: readCopyVal(a, "x"),
          xhs: readCopyVal(a, "xhs"),
          wechat: readCopyVal(a, "wechat"),
          youtube: readCopyVal(a, "youtube"),
        };
        const hasAny = Boolean(cp.x || cp.xhs || cp.wechat || cp.youtube);
        const thumb = a.kind === "video"
          ? \`<img loading="lazy" decoding="async" src="/api/v3/media/stream?assetId=\${encodeURIComponent(a.id)}&part=cover" alt="" onerror="this.hidden=true" />\`
          : \`<svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>\`;
        return \`
          <div class="v3-pub-row">
            <div class="v3-pub-thumb" data-open-asset="\${esc(a.id)}">\${thumb}</div>
            <div class="v3-pub-info" data-open-asset="\${esc(a.id)}">
              <div class="v3-pub-title">\${esc(a.title)}</div>
              <div class="v3-pub-sub">
                <span class="v3-dot" style="background:\${esc(prod.color)}"></span>
                <span>\${esc(prod.name)}</span>
                <span>·</span>
                <span class="v3-status-dot \${esc(a.status)}"></span>
                <span>\${statusLabel(a.status)}</span>
                \${a.author ? authorBadgeHtml(a.author, true) : ""}
              </div>
            </div>
            <div class="v3-ch-dots">
              <span class="v3-ch-dot-item \${cp.x ? "ready" : ""}"><span class="v3-ch-dot \${cp.x ? "ready" : ""}"></span>X</span>
              <span class="v3-ch-dot-item \${cp.xhs ? "ready" : ""}"><span class="v3-ch-dot \${cp.xhs ? "ready" : ""}"></span>小红书</span>
              <span class="v3-ch-dot-item \${cp.wechat ? "ready" : ""}"><span class="v3-ch-dot \${cp.wechat ? "ready" : ""}"></span>公众号</span>
              <span class="v3-ch-dot-item \${cp.youtube ? "ready" : ""}"><span class="v3-ch-dot \${cp.youtube ? "ready" : ""}"></span>YT</span>
            </div>
            <div class="v3-pub-actions">
              \${hasAny
                ? \`<button class="v3-btn v3-btn-sm" data-copy-xhs="\${esc(a.id)}">复制小红书</button>\`
                : \`<button class="v3-btn v3-btn-primary v3-btn-sm" data-quick-copy="\${esc(a.id)}">生成文案</button>\`}
              <button class="v3-btn v3-btn-ghost v3-btn-sm" data-quick-bundle="\${esc(a.id)}">发布包</button>
              <button class="v3-btn v3-btn-ghost v3-btn-sm" data-mark-pub="\${esc(a.id)}">\${a.status === "published" ? "已发布" : "标记发布"}</button>
            </div>
          </div>
        \`;
      }).join("")}
    </div>
  \`;
  c.querySelectorAll("[data-open-asset]").forEach((el) => {
    el.onclick = () => openAssetInStudio(el.dataset.openAsset);
  });
  c.querySelectorAll("[data-jump-work]").forEach((el) => {
    el.onclick = () => openWork(el.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-jump-cal]").forEach((el) => {
    el.onclick = () => openWork(el.dataset.jumpCal, "calendar");
  });
  c.querySelectorAll("[data-quick-copy]").forEach((btn) => {
    btn.onclick = async () => {
      toast("正在生成四端文案...");
      try {
        await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.quickCopy) + "/generate-copy", { method: "POST", body: JSON.stringify({}) });
        await refreshAll();
        toast("文案已生成");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  c.querySelectorAll("[data-copy-xhs]").forEach((btn) => {
    btn.onclick = async () => {
      const a = state.assets.find((x) => x.id === btn.dataset.copyXhs);
      const txt = a ? (readCopyVal(a, "xhs") || readCopyVal(a, "x")) : "";
      if (!txt) return toast("暂无文案，请先点生成文案");
      await navigator.clipboard?.writeText(txt).catch(() => {});
      toast("已复制小红书文案");
    };
  });
  c.querySelectorAll("[data-quick-bundle]").forEach((btn) => {
    btn.onclick = async () => {
      toast("正在打包四端发布包...");
      try {
        const res = await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.quickBundle) + "/publish-bundle", { method: "POST", body: JSON.stringify({ forbiddenTerms: (state.workForbidden || "").split(/[,，]/) }) });
        await refreshAll();
        toast("已导出到 publish-bundles/");
        if (res.bundleDir) revealPathInFinder(res.bundleDir);
      } catch (e) { toast("导出失败：" + e.message); }
    };
  });
  c.querySelectorAll("[data-mark-pub]").forEach((btn) => {
    btn.onclick = async () => {
      const url = await v3Dialog({ title: "标记已发布", message: "可选：贴上已发布作品链接，留空将直接记录为已发布。", input: true, placeholder: "https://...", okText: "确认记录" });
      if (url === null) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.markPub) + "/receipt", {
          method: "POST",
          body: JSON.stringify({ channel: "xhs", url }),
        });
        await refreshAll();
        toast("已记录发布回执");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
}

function openImportModal(defaultTab = "plain-md") {
  syncAuthorPresetsDatalist();
  const prods = state.brands.products.length > 0
    ? state.brands.products
    : [{ id: "neutral", name: "默认中性品牌" }];
  $("#imp-product").innerHTML = prods.map((p) => \`<option value="\${esc(p.id)}">\${esc(p.name)}</option>\`).join("");
  document.querySelectorAll("[data-import-tab]").forEach((x) => x.classList.toggle("active", x.dataset.importTab === defaultTab));
  if ($("#import-pane-plain-md")) $("#import-pane-plain-md").style.display = defaultTab === "plain-md" ? "flex" : "none";
  if ($("#import-pane-external")) $("#import-pane-external").style.display = defaultTab === "external" ? "flex" : "none";
  if ($("#import-pane-ai-deck")) $("#import-pane-ai-deck").style.display = defaultTab === "ai-deck" ? "flex" : "none";
  $("#import-modal").classList.add("open");
}

function openBrandModal() {
  const umb = state.brands.creator || state.brands.umbrella || {};
  $("#brand-author").value = umb.name || umb.author || "";
  $("#brand-handle").value = umb.handle || "";
  $("#brand-website").value = umb.site || umb.website || "";
  const sources = Array.isArray(state.brands.contentSources) && state.brands.contentSources.length
    ? state.brands.contentSources
    : (state.brands.socialWorksDir ? [state.brands.socialWorksDir] : []);
  if ($("#brand-content-sources")) $("#brand-content-sources").value = sources.join("\\n");
  if ($("#brand-media-dir")) $("#brand-media-dir").value = state.brands.promoStudioDir || (state.workspace && state.workspace.promoStudioDir) || "";
  if ($("#brand-ledger-path")) $("#brand-ledger-path").value = state.brands.ledgerPath || "";
  applyTheme(state.themePref);
  const _dedupBrands = normalizedBrandProducts();
  $("#brand-products-preview").innerHTML = _dedupBrands.length
    ? _dedupBrands.map((p) => \`
      <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;border:1px solid var(--border);font-size:11.5px;color:var(--ink-secondary)">
        <span class="v3-dot" style="background:\${esc(p.color)}"></span>\${esc(p.name)}
      </span>
    \`).join("")
    : '<span style="font-size:11.5px;color:var(--text-3);">未配置（可选，多产品矩阵时在 .aimake/brands.json 中添加）</span>';
  if (state.workspace && $("#workspace-dirs-box")) {
    const dirs = state.workspace.directories || [];
    $("#workspace-dirs-box").innerHTML =
      '<div style="color:var(--text);font-weight:600;margin-bottom:4px;">根目录：' + esc(state.workspace.workspaceDir) + '</div>' +
      dirs.map((d) => '<div>• ' + esc(d.label) + '</div>').join('') +
      '<div style="margin-top:4px;color:var(--text-3);">视频源：' + esc(state.workspace.promoStudioDir || '未配置') + '</div>' +
      (state.gitStatus && state.gitStatus.isGitRepo
        ? '<div style="margin-top:4px;color:var(--text-3);">本地存档仓：' + esc((state.gitStatus.repoName || 'git') + ' (' + (state.gitStatus.branch || 'main') + ') · ' + (state.gitStatus.clean ? '已存档' : state.gitStatus.changedCount + ' 项未存')) + '</div>'
        : '');
    if ($("#btn-open-workspace-dir")) {
      $("#btn-open-workspace-dir").onclick = () => revealPathInFinder(state.workspace.workspaceDir);
    }
  }
  $("#brand-modal").classList.add("open");
}
`;
