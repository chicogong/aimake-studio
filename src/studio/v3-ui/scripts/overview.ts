// Studio Overview Dashboard (accessible from top-right button, brand header, ⌘K, or ⌘0)
export const V3_SCRIPT_OVERVIEW = `function openOverview(toggle) {
  if (!confirmDiscardUnsavedDraft()) return;
  if (toggle && state.view === "overview") {
    state.view = state.prevView && state.prevView !== "overview" ? state.prevView : "library";
    if (state.view === "library") syncLibraryUrl(); else syncWorkUrl(state.selectedWorkId, state.view);
    render();
    return;
  }
  if (state.view && state.view !== "overview") state.prevView = state.view;
  state.view = "overview";
  syncWorkUrl(state.selectedWorkId, "overview");
  render();
}

function renderOverview() {
  const c = $("#content");
  c.classList.remove("flush");

  const _now = new Date();
  const todayStr = _now.getFullYear() + "-" + String(_now.getMonth() + 1).padStart(2, "0") + "-" + String(_now.getDate()).padStart(2, "0");

  const assets = typeof getUnifiedLibraryItems === "function" ? getUnifiedLibraryItems() : (state.assets || []);
  const works = state.works || [];
  const totalAssets = assets.length;
  const videoCount = assets.filter((a) => a.kind === "video").length;
  const deckCount = assets.filter((a) => a.kind === "deck").length;
  const audioCount = assets.filter((a) => a.kind === "voiceover" || a.kind === "audio").length;
  const reviewCount = assets.filter((a) => a.status === "review").length;
  const readyCount = assets.filter((a) => a.readyToPublish).length;
  const starredCount = assets.filter((a) => a.favorite || Number(a.rating || 0) >= 4).length;

  const blockedWorks = works.filter((w) => {
    const pf = w.preflight || { ok: true, errorCount: 0 };
    return !pf.ok || Number(pf.errorCount || 0) > 0;
  });
  const qaPassWorksCount = works.length - blockedWorks.length;

  const calSlots = (state.calendarPlan && Array.isArray(state.calendarPlan.slots)) ? state.calendarPlan.slots : [];
  const chSlots = Array.isArray(state.channelCalendarSlots) ? state.channelCalendarSlots : [];
  const allSlots = calSlots.length > 0 ? calSlots : chSlots;
  const todaySlots = allSlots.filter((s) => String(s.date || s.scheduledDate || "").slice(0, 10) === todayStr && s.status !== "archived");

  const tlEvents = (state.timelineData && Array.isArray(state.timelineData.events)) ? state.timelineData.events : [];
  const totalPublished = (state.timelineData && typeof state.timelineData.totalPublished === "number")
    ? state.timelineData.totalPublished
    : tlEvents.length;

  const NOISE_KEYS = new Set(["llm", "blog", "open"]);
  const prodCounts = {};
  for (const a of assets) prodCounts[a.productId] = (prodCounts[a.productId] || 0) + 1;
  const topProds = (typeof normalizedBrandProducts === "function" ? normalizedBrandProducts() : [])
    .map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color || "#6f6e6a",
      count: (p.aliasIds || [p.id]).reduce((sum, id) => sum + (prodCounts[id] || 0), 0),
    }))
    .filter((r) => r.count > 0 && !NOISE_KEYS.has(typeof canonicalBrandKey === "function" ? canonicalBrandKey(r.name) : String(r.name || "").toLowerCase()))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxProdCount = Math.max(1, topProds[0]?.count || 1);

  const g = state.gitStatus || {};
  const gitSummary = g.isGitRepo
    ? (g.clean ? "工作区已干净（0 项未存）" : (String(g.changedCount || 0) + " 项未存档变更"))
    : "当前工作区未启用本地 Git 存档";

  const platLabel = (raw) => {
    const k = String(raw || "").trim().toLowerCase();
    if (k === "douyin") return "抖音";
    if (k === "xhs" || k === "xiaohongshu") return "小红书";
    if (k === "wechat" || k === "weixin") return "微信公众号";
    if (k === "shipinhao" || k === "wechat_channels" || k === "channels") return "视频号";
    if (k === "zhihu") return "知乎";
    if (k === "bilibili") return "B 站";
    if (k === "jike") return "即刻";
    if (k === "juejin") return "稀土掘金";
    if (k === "x" || k === "twitter") return "X";
    if (k === "youtube") return "YouTube";
    if (k === "linkedin") return "LinkedIn";
    if (k === "github") return "GitHub";
    if (k === "producthunt") return "Product Hunt";
    if (k === "hackernews" || k === "hn") return "Hacker News";
    return String(raw || "未知平台");
  };
  const statusLabel = (raw) => {
    const k = String(raw || "").trim().toLowerCase();
    if (k === "published") return "已发布";
    if (k === "draft") return "草稿";
    if (k === "scheduled") return "已排期";
    if (k === "review" || k === "pending") return "待审";
    if (k === "ready") return "可发布";
    if (k === "archived") return "已归档";
    if (k === "failed") return "发布失败";
    return String(raw || "");
  };

  c.innerHTML =
    '<div class="v3-ov-root" id="v3-overview-root">' +
      '<div class="v3-ov-kpi-grid">' +
        '<button type="button" class="v3-ov-kpi" data-ov-go="library-all">' +
          '<div class="v3-ov-kpi-label">资产总览</div>' +
          '<div class="v3-ov-kpi-val tabular">' + totalAssets + '</div>' +
          '<div class="v3-ov-kpi-sub">视频 ' + videoCount + ' · 图文 ' + deckCount + ' · 配音 ' + audioCount + '</div>' +
        '</button>' +
        '<button type="button" class="v3-ov-kpi" data-ov-go="library-new">' +
          '<div class="v3-ov-kpi-label">待审与可发布</div>' +
          '<div class="v3-ov-kpi-val tabular">' + reviewCount + '<span class="v3-ov-kpi-unit">待审</span></div>' +
          '<div class="v3-ov-kpi-sub">可发布 ' + readyCount + ' · 精选 ' + starredCount + '</div>' +
        '</button>' +
        '<button type="button" class="v3-ov-kpi" data-ov-go="works">' +
          '<div class="v3-ov-kpi-label">作品原稿与质检</div>' +
          '<div class="v3-ov-kpi-val tabular">' + works.length + '<span class="v3-ov-kpi-unit">包</span></div>' +
          '<div class="v3-ov-kpi-sub">' + (blockedWorks.length > 0 ? '<span class="v3-ov-err">' + blockedWorks.length + ' 项红线阻断</span> · ' : '') + qaPassWorksCount + ' 项通过</div>' +
        '</button>' +
        '<button type="button" class="v3-ov-kpi" data-ov-go="calendar">' +
          '<div class="v3-ov-kpi-label">今日排期与已上线</div>' +
          '<div class="v3-ov-kpi-val tabular">' + todaySlots.length + '<span class="v3-ov-kpi-unit">今日</span></div>' +
          '<div class="v3-ov-kpi-sub">累计上线回执 ' + totalPublished + ' 条</div>' +
        '</button>' +
      '</div>' +

      '<div class="v3-ov-grid">' +
        '<div class="v3-ov-col">' +
          '<div class="v3-ov-card">' +
            '<div class="v3-ov-card-head">' +
              '<h3>今日排期（' + esc(todayStr) + '）</h3>' +
              '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-go="calendar">打开月视图 →</button>' +
            '</div>' +
            (todaySlots.length > 0
              ? '<div class="v3-ov-list">' + todaySlots.slice(0, 6).map((s) =>
                  '<div class="v3-ov-row">' +
                    '<div class="v3-ov-row-main">' +
                      '<div class="v3-ov-row-title">' + esc(cleanTitle(s.workTitle || s.title || s.workId || "未命名排期")) + '</div>' +
                      '<div class="v3-ov-row-meta">' + esc(platLabel(s.platformLabel || s.platform)) + ' · ' + esc(statusLabel(s.status || "scheduled")) + '</div>' +
                    '</div>' +
                    (s.workId ? '<button type="button" class="v3-btn v3-btn-sm" data-ov-work="' + esc(s.workId) + '">查看</button>' : '') +
                  '</div>'
                ).join("") + '</div>'
              : '<div class="v3-ov-empty">今日暂无排期，可前往发布日历或一键发布台安排发稿。</div>') +
          '</div>' +

          '<div class="v3-ov-card">' +
            '<div class="v3-ov-card-head">' +
              '<h3>红线阻断待处理（' + blockedWorks.length + '）</h3>' +
              '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-go="works">全部作品 →</button>' +
            '</div>' +
            (blockedWorks.length > 0
              ? '<div class="v3-ov-list">' + blockedWorks.slice(0, 6).map((w) => {
                  const errCnt = Number(w.preflight?.errorCount || 1);
                  return '<div class="v3-ov-row">' +
                    '<div class="v3-ov-row-main">' +
                      '<div class="v3-ov-row-title">' + esc(cleanTitle(w.title || w.workId)) + '</div>' +
                      '<div class="v3-ov-row-meta"><span class="v3-ov-err">' + errCnt + ' 项红线阻断</span> · ' + Object.keys(w.channels || {}).length + ' 渠道</div>' +
                    '</div>' +
                    '<button type="button" class="v3-btn v3-btn-sm" data-ov-work="' + esc(w.workId) + '">去修复</button>' +
                  '</div>';
                }).join("") + '</div>'
              : '<div class="v3-ov-empty v3-ov-ok">全部作品包红线质检均已通过。</div>') +
          '</div>' +
        '</div>' +

        '<div class="v3-ov-col">' +
          '<div class="v3-ov-card">' +
            '<div class="v3-ov-card-head">' +
              '<h3>项目素材分布（Top 6）</h3>' +
              '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-go="library-all">全部项目 →</button>' +
            '</div>' +
            (topProds.length > 0
              ? '<div class="v3-ov-bars">' + topProds.map((p) =>
                  '<button type="button" class="v3-ov-bar-row" data-ov-prod="' + esc(p.id) + '">' +
                    '<div class="v3-ov-bar-top"><span>' + esc(p.name) + '</span><strong class="tabular">' + p.count + '</strong></div>' +
                    '<div class="v3-ov-bar-track"><div class="v3-ov-bar-fill" style="width:' + Math.max(6, Math.round((p.count / maxProdCount) * 100)) + '%;"></div></div>' +
                  '</button>'
                ).join("") + '</div>'
              : '<div class="v3-ov-empty">暂无项目素材统计。</div>') +
          '</div>' +

          '<div class="v3-ov-card">' +
            '<div class="v3-ov-card-head">' +
              '<h3>工作区状态与最近上线</h3>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-go="timeline">上线记录</button>' +
                '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-go="insights">数据复盘</button>' +
              '</div>' +
            '</div>' +
            '<div class="v3-ov-git-strip">' +
              '<span>' + esc(gitSummary) + '</span>' +
              (g.isGitRepo && !g.clean ? '<button type="button" class="v3-btn v3-btn-sm" id="btn-ov-git-snap">立即存档</button>' : '') +
            '</div>' +
            (tlEvents.length > 0
              ? '<div class="v3-ov-list">' + tlEvents.slice(0, 5).map((e) =>
                  '<div class="v3-ov-row">' +
                    '<div class="v3-ov-row-main">' +
                      '<div class="v3-ov-row-title">' + esc(cleanTitle(e.workTitle || e.title || e.workId || "上线记录")) + '</div>' +
                      '<div class="v3-ov-row-meta">' + esc(String(e.publishedAt || e.date || "").slice(0, 10)) + ' · ' + esc(platLabel(e.platformLabel || e.platform)) + ' · ' + esc(statusLabel(e.status || "published")) + '</div>' +
                    '</div>' +
                    (e.workId ? '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-ov-work="' + esc(e.workId) + '">作品</button>' : '') +
                  '</div>'
                ).join("") + '</div>'
              : '<div class="v3-ov-empty">尚无上线回执记录。</div>') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  const resetLibFilters = () => {
    state.productFilter = "all";
    state.kindFilter = "all";
    state.statusFilter = "all";
    state.localeFilter = "all";
    state.search = "";
    state.newOnly = false;
    state.readyOnly = false;
    state.favOnly = false;
    state.commentOnly = false;
    state.silentOnly = false;
    state.redoOnly = false;
    const searchEl = $("#search");
    if (searchEl) searchEl.value = "";
  };
  c.querySelectorAll("[data-ov-go]").forEach((el) => {
    el.onclick = () => {
      const target = el.getAttribute("data-ov-go");
      if (target === "library-all") { resetLibFilters(); state.view = "library"; syncLibraryUrl(); render(); }
      else if (target === "library-new") { resetLibFilters(); state.view = "library"; state.statusFilter = "review"; syncLibraryUrl(); render(); }
      else if (target === "works") { state.view = "works"; syncWorkUrl(state.selectedWorkId, "works"); render(); }
      else if (target === "calendar") { state.view = "calendar"; state.calendarMode = "month"; syncWorkUrl(state.selectedWorkId, "calendar"); render(); }
      else if (target === "timeline") { state.view = "timeline"; syncWorkUrl(state.selectedWorkId, "timeline"); render(); }
      else if (target === "insights") { state.view = "insights"; syncWorkUrl(state.selectedWorkId, "insights"); render(); }
    };
  });
  c.querySelectorAll("[data-ov-work]").forEach((el) => {
    el.onclick = () => {
      const wid = el.getAttribute("data-ov-work");
      if (!wid) return;
      state.view = "works";
      state.selectedWorkId = wid;
      state.worksSubMode = "pack";
      syncWorkUrl(wid, "works");
      render();
    };
  });
  c.querySelectorAll("[data-ov-prod]").forEach((el) => {
    el.onclick = () => {
      const pid = el.getAttribute("data-ov-prod");
      if (!pid) return;
      resetLibFilters();
      state.view = "library";
      state.productFilter = pid;
      syncLibraryUrl();
      render();
    };
  });
  const snapBtn = $("#btn-ov-git-snap");
  if (snapBtn) {
    snapBtn.onclick = () => {
      const railSnap = document.querySelector("#v3-git-bar button");
      if (railSnap) railSnap.click();
    };
  }
}
`;
