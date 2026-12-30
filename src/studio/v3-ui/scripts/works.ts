// Works Hub list, rating sync, device preview & works inspector
export const V3_SCRIPT_WORKS = `let _refreshWorksSeq = 0;
async function refreshWorks() {
  const seq = ++_refreshWorksSeq;
  const q = state.workForbidden ? "?forbidden=" + encodeURIComponent(state.workForbidden) : "";
  const res = await api("/api/v3/works" + q).catch(() => ({ works: [] }));
  if (seq !== _refreshWorksSeq) return;
  state.works = res.works || [];
  state.worksMeta = { socialWorksDir: res.socialWorksDir || "", jobsDir: res.jobsDir || "" };
  if (!state.selectedWorkId && state.works.length > 0) {
    state.selectedWorkId = state.works[0].workId;
    const firstPlats = Object.keys(state.works[0].channels || {});
    if (firstPlats.length > 0) state.workPlatform = firstPlats[0];
  }
}

function workMediaUrl(workId, absPath) {
  const name = String(absPath || "").split(/[\\/]/).pop() || "";
  return "/api/v3/works/media?workId=" + encodeURIComponent(workId) + "&file=" + encodeURIComponent(name);
}

let studioContextSyncTimer = null;
let lastStudioContextSig = "";
function syncStudioViewContext(visibleList) {
  const payload = {
    activeView: state.view || "works",
    focusedWorkId: state.selectedWorkId || null,
    workSort: state.workSort || "updated",
    workTierFilter: state.workTierFilter || "all",
    workSearch: state.workSearch || "",
    visibleWorks: (visibleList || []).map((w, idx) => ({
      rank: idx + 1,
      workId: w.workId,
      title: cleanTitle(w.title),
    })),
  };
  const sig = JSON.stringify(payload);
  if (sig === lastStudioContextSig) return;
  lastStudioContextSig = sig;
  if (studioContextSyncTimer) clearTimeout(studioContextSyncTimer);
  studioContextSyncTimer = setTimeout(() => {
    fetch("/api/v3/studio-context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: sig,
    }).catch(() => {});
  }, 220);
}

let ratingPollInFlight = false;
async function pollExternalWorkRatingUpdates() {
  if (ratingPollInFlight || document.hidden || state.view !== "works" || state.worksSubMode === "editor") return;
  ratingPollInFlight = true;
  try {
    const res = await fetch("/api/v3/works?freshRatings=1", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !Array.isArray(data.works)) return;
    const prevById = {};
    for (const w of state.works || []) prevById[w.workId] = w;
    const changed = [];
    for (const nw of data.works) {
      const pw = prevById[nw.workId];
      if (!pw) continue;
      const prevAt = pw.rating && pw.rating.updatedAt ? pw.rating.updatedAt : "";
      const nextAt = nw.rating && nw.rating.updatedAt ? nw.rating.updatedAt : "";
      const prevW = typeof pw.publishWeight === "number" ? pw.publishWeight : null;
      const nextW = typeof nw.publishWeight === "number" ? nw.publishWeight : null;
      if (prevAt !== nextAt || prevW !== nextW) {
        changed.push({ work: nw, prevWeight: prevW, nextWeight: nextW });
      }
    }
    if (changed.length > 0) {
      state.works = data.works;
      if (!state.pulsedWorkIds) state.pulsedWorkIds = {};
      const expireAt = Date.now() + 1800;
      for (const item of changed) {
        state.pulsedWorkIds[item.work.workId] = expireAt;
      }
      if (state.view === "works" && state.worksSubMode !== "editor") renderWorks();
      const first = changed[0];
      const rankIdx = (state.works || []).findIndex((w) => w.workId === first.work.workId);
      const rankTag = rankIdx >= 0 ? ("#" + (rankIdx + 1) + " ") : "";
      const tLabel = first.work.publishTier === "priority" ? "优先" : first.work.publishTier === "ready" ? "可发" : first.work.publishTier === "polish" ? "打磨" : "未评分";
      const deltaStr = first.nextWeight !== null
        ? ((first.prevWeight !== null ? (first.prevWeight + " → ") : "") + first.nextWeight + "（" + tLabel + "）")
        : "已撤销评分";
      toast("Agent 已更新 " + rankTag + "权重：" + deltaStr);
    }
  } catch {
    // ignore transient poll errors
  } finally {
    ratingPollInFlight = false;
  }
}
if (!window.__aimakeRatingPollStarted) {
  window.__aimakeRatingPollStarted = true;
  setInterval(pollExternalWorkRatingUpdates, 2500);
}

function formatDevicePreviewInline(line) {
  let s = esc(line);
  s = s.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
  s = s.replace(/\\x60([^\\x60]+)\\x60/g, '<code class="v3-preview-code">$1</code>');
  return s;
}
function formatDevicePreviewBody(raw, titleText) {
  const text = String(raw || "").replace(/\\r\\n/g, "\\n").trim();
  if (!text) return '<p class="v3-preview-p">（当前渠道暂无正文）</p>';
  const normTitle = cleanTitle(titleText || "").trim();
  const lines = text.split("\\n");
  const out = [];
  let skipNextTitleLine = false;
  let inTagsSection = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      skipNextTitleLine = false;
      continue;
    }
    if (/^#{1,4}\\s*(标题|title)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = true;
      inTagsSection = false;
      continue;
    }
    if (/^#{1,4}\\s*(正文|内容|body|摘要|summary)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = false;
      inTagsSection = false;
      continue;
    }
    if (/^#{1,4}\\s*(标签|话题|tags?)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = false;
      inTagsSection = true;
      continue;
    }
    if (skipNextTitleLine) {
      skipNextTitleLine = false;
      if (!/^#{1,4}\\s/.test(trimmed)) {
        continue;
      }
    }
    if (inTagsSection && /^#\\S+/.test(trimmed)) {
      continue;
    }
    const hMatch = trimmed.match(/^#{1,4}\\s+(.+)$/);
    if (hMatch) {
      out.push('<div class="v3-preview-h">' + formatDevicePreviewInline(hMatch[1]) + '</div>');
      continue;
    }
    const liMatch = trimmed.match(/^[-*•]\\s+(.+)$/);
    if (liMatch) {
      out.push('<div class="v3-preview-li">• ' + formatDevicePreviewInline(liMatch[1]) + '</div>');
      continue;
    }
    out.push('<p class="v3-preview-p">' + formatDevicePreviewInline(trimmed) + '</p>');
  }
  return out.length ? out.join("") : '<p class="v3-preview-p">' + esc(text) + '</p>';
}

function renderWorks() {
  syncAuthorPresetsDatalist();
  const c = $("#content");
  const prevListEl = c.querySelector(".v3-works-list");
  const prevStageEl = c.querySelector(".v3-stage-scroll");
  const prevListScroll = prevListEl ? prevListEl.scrollTop : 0;
  const prevStageScroll = prevStageEl ? prevStageEl.scrollTop : 0;
  const prevRootScroll = c.scrollTop || 0;
  c.classList.add("flush");
  const q = state.workSearch.trim().toLowerCase();
  const tierFilter = state.workTierFilter || "all";
  const authorFilter = state.workAuthorFilter || "all";
  const workAuthorStats = collectAuthorStats(state.works || []);
  let list = state.works.filter((w) => {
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
  const getWorkPublishedCount = (w) => {
    const chs = Object.values(w.channels || {});
    return chs.filter((ch) => ch && ch.status === "published").length;
  };
  if (state.workSort === "weight") {
    list = [...list].sort((a, b) => {
      const pa = getWorkPublishedCount(a) > 0 ? 1 : 0;
      const pb = getWorkPublishedCount(b) > 0 ? 1 : 0;
      if (pb !== pa) return pb - pa;
      const raReady = (a.rating && a.rating.readyToPublish) ? 1 : 0;
      const rbReady = (b.rating && b.rating.readyToPublish) ? 1 : 0;
      if (rbReady !== raReady) return rbReady - raReady;
      const wa = typeof a.publishWeight === "number" ? a.publishWeight : -1;
      const wb = typeof b.publishWeight === "number" ? b.publishWeight : -1;
      if (wb !== wa) return wb - wa;
      return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    });
  }
  const buildWorkAuthorChipsHtml = (stats, activeAuthor) => {
    const hasCustomActive = activeAuthor !== "all" && activeAuthor !== "__none__" &&
      !stats.list.some((a) => a.name.toLowerCase() === String(activeAuthor).toLowerCase());
    if (stats.list.length === 0 && activeAuthor === "all") return "";
    return '<div class="v3-filter-chips" role="group" aria-label="作者筛选" style="padding:0 2px 8px;margin-bottom:4px;border-bottom:1px solid var(--border);">' +
      '<button type="button" class="v3-author-chip ' + (activeAuthor === "all" ? "active" : "") + '" data-work-author="all">全作者</button>' +
      stats.list.map((a) =>
        '<button type="button" class="v3-author-chip ' + (String(activeAuthor).toLowerCase() === a.name.toLowerCase() ? "active" : "") + '" data-work-author="' + esc(a.name) + '">' + esc(a.name) + ' <span class="v3-count tabular">' + a.count + '</span></button>'
      ).join("") +
      (hasCustomActive ? '<button type="button" class="v3-author-chip active" data-work-author="' + esc(activeAuthor) + '">' + esc(activeAuthor) + ' <span class="v3-count tabular">0</span></button>' : '') +
      ((stats.missingCount > 0 || activeAuthor === "__none__") ? '<button type="button" class="v3-author-chip ' + (activeAuthor === "__none__" ? "active" : "") + '" data-work-author="__none__">未标' + (stats.missingCount > 0 ? ' <span class="v3-count tabular">' + stats.missingCount + '</span>' : ' <span class="v3-count tabular">0</span>') + '</button>' : '') +
    '</div>';
  };
  const workAuthorChipsHtml = buildWorkAuthorChipsHtml(workAuthorStats, authorFilter);
  if (!list.length) {
    const mountedCount = (state.mountedSources || []).reduce((n, s) => n + (s.status !== "detached" ? (s.counts ? s.counts.works : 0) : 0), 0);
    c.classList.remove("flush");
    c.innerHTML = (q || tierFilter !== "all" || authorFilter !== "all")
      ? '<div style="max-width:640px;margin:20px auto;padding:0 16px;">' +
          workAuthorChipsHtml +
          '<div class="v3-empty" style="margin-top:16px;">当前筛选条件下暂无作品包。<button class="v3-btn" id="btn-clear-work-filters" style="margin-left:8px;">清除筛选</button></div>' +
        '</div>'
      : '<div class="v3-empty" style="max-width:520px;margin:48px auto;text-align:left;padding:24px;border:1px solid var(--border);border-radius:12px;background:var(--bg-card);">' +
          '<div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:6px;">' + (mountedCount > 0 ? ('工作区暂无创作稿（资料库已只读挂载 ' + mountedCount + ' 篇原件）') : '工作区暂无创作稿') + '</div>' +
          '<div style="font-size:13px;color:var(--text-2);line-height:1.6;margin-bottom:16px;">' + (mountedCount > 0 ? '已挂载的资料库内容始终保持只读。你可以从资料库打开任意章节或文章，一键点击「基于此稿创作」在工作区生成独立衍生稿，或直接新建纯 Markdown 稿件。' : '可以直接新建纯 Markdown 稿件、接入本地只读目录，或一键生成示例作品包体验完整流程。') + '</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            (mountedCount > 0
              ? '<button class="v3-btn v3-btn-primary" id="btn-go-sources-derive">去资料库选稿创作</button><button class="v3-btn" id="btn-empty-new-md">新建纯 Markdown</button>'
              : '<button class="v3-btn v3-btn-primary" id="btn-empty-new-md">新建纯 Markdown</button><button class="v3-btn" id="btn-go-sources-derive">打开资料库</button>') +
            '<button class="v3-btn" id="btn-bind-sources">接入更多目录</button>' +
            '<button class="v3-btn v3-btn-ghost" id="btn-seed-starter">试用示例</button>' +
          '</div>' +
        '</div>';
    c.querySelectorAll("[data-work-author]").forEach((el) => {
      el.onclick = () => {
        state.workAuthorFilter = el.dataset.workAuthor || "all";
        syncWorkUrl(state.selectedWorkId, "works");
        renderWorks();
      };
    });
    if ($("#btn-clear-work-filters")) {
      $("#btn-clear-work-filters").onclick = () => {
        state.workSearch = "";
        state.workTierFilter = "all";
        state.workAuthorFilter = "all";
        if ($("#works-search-input")) $("#works-search-input").value = "";
        syncWorkUrl(state.selectedWorkId, "works");
        renderWorks();
      };
    }
    if ($("#btn-go-sources-derive")) {
      $("#btn-go-sources-derive").onclick = () => { state.view = "sources"; render(); };
    }
    if ($("#btn-empty-new-md")) {
      $("#btn-empty-new-md").onclick = () => openImportModal("plain-md");
    }
    if ($("#btn-seed-starter")) {
      $("#btn-seed-starter").onclick = async () => {
        try {
          const seeded = await api("/api/v3/works/seed-starter", { method: "POST", body: "{}" });
          state.selectedWorkId = seeded.workId || "";
          await refreshAll();
          toast("已生成示例作品包：" + (seeded.workId || "00-hello-aimake"));
        } catch (e) { toast("生成失败：" + e.message); }
      };
    }
    if ($("#btn-bind-sources")) {
      $("#btn-bind-sources").onclick = () => {
        openBrandModal();
        setTimeout(() => { if ($("#brand-content-sources")) $("#brand-content-sources").focus(); }, 60);
      };
    }
    return;
  }
  if (!q && state.selectedWorkId && !findWorkEntry(state.selectedWorkId)) {
    c.innerHTML = '<div class="v3-empty">作品未连接或名称有冲突。<button class="v3-btn" id="btn-reset-work">返回全部作品</button></div>';
    $("#btn-reset-work").onclick = () => openWork(list[0].workId, "works");
    return;
  }
  const work = list.find((w) => w.workId === state.selectedWorkId) || list[0];
  state.selectedWorkId = work.workId;
  if (state.worksSubMode === "editor") {
    renderWorkUnifiedEditor(work, list);
    return;
  }
  const platKeys = Object.keys(work.channels || {});
  if (platKeys.length && !work.channels[state.workPlatform]) {
    state.workPlatform = platKeys[0];
    state.workImageIndex = 0;
  }
  const ch = work.channels[state.workPlatform] || {
    platform: state.workPlatform,
    label: state.workPlatform,
    title: work.title,
    body: "",
    tags: [],
    assets: work.assets || [],
    method: "byo-cua",
  };
  const rawImgs = (ch.assets && ch.assets.length ? ch.assets : work.assets || []);
  const zhOnlyImgs = state.workPlatform === "xhs"
    ? rawImgs.filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f))
    : [];
  const imgs = (state.workPlatform === "xhs" && zhOnlyImgs.length > 0) ? zhOnlyImgs : rawImgs;
  const imgIdx = imgs.length ? ((state.workImageIndex % imgs.length) + imgs.length) % imgs.length : 0;
  const activeImg = imgs[imgIdx];
  const isWide = ["zhihu", "juejin", "devto", "bilibili", "x"].includes(state.workPlatform);
  const useSplitShowcase = Boolean(activeImg) && !isWide && state.workPlatform !== "wechat";
  const carouselCls = state.workPlatform === "wechat" ? "wechat-cover" : isWide ? "wide-cover" : "";
  const titleLen = (ch.title || "").trim().length;
  const bodyLen = (ch.body || "").trim().length;
  const xhsHasVideo = (Array.isArray(work.videos) && work.videos.length > 0) || imgs.some((f) => /\\.(mp4|mov|webm)$/i.test(f));
  const xhsZhImgs = imgs.filter((f) => /\\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\\.[a-z0-9]+$/i.test(f));
  const xhsImgCount = xhsZhImgs.length;
  const xhsNeedsCarousel = state.workPlatform === "xhs" && !xhsHasVideo && xhsImgCount <= 1;
  let meterHtml = '<span class="v3-pill">' + bodyLen + ' 字</span>';
  if (state.workPlatform === "xhs") {
    const xhsImgPill = xhsHasVideo
      ? '<span class="v3-pill pass">视频</span>'
      : xhsImgCount <= 1
        ? '<span class="v3-pill warn">' + xhsImgCount + ' 图 · 缺内页</span>'
        : '<span class="v3-pill pass">' + xhsImgCount + ' 图</span>';
    meterHtml = '<span class="v3-pill ' + (titleLen > 20 ? "err" : "pass") + '">标题 ' + titleLen + '/20</span> ' +
      '<span class="v3-pill ' + (bodyLen > 1000 ? "err" : "pass") + '">正文 ' + bodyLen + '/1000</span> ' +
      xhsImgPill;
  } else if (state.workPlatform === "wechat") {
    meterHtml = '<span class="v3-pill">2.35:1 头图</span> <span class="v3-pill">摘要 ' + (ch.summary || "").length + '/120</span>';
  } else if (state.workPlatform === "x") {
    meterHtml = '<span class="v3-pill ' + (bodyLen > 280 ? "warn" : "pass") + '">推文 ' + bodyLen + ' 字符</span>';
  }

  const chIssues = (work.preflight?.issues || []).filter((it) => !it.channel || it.channel === state.workPlatform);
  const otherErrs = (work.preflight?.issues || []).filter((it) => it.channel && it.channel !== state.workPlatform && it.severity === "error");
  const qaHtml = (chIssues.length === 0
    ? '<div class="v3-pill pass" style="align-self:flex-start">✓ 当前渠道红线质检全部通过</div>'
    : chIssues.map((it) => '<div class="v3-qa-issue ' + esc(it.severity) + '">' + esc(it.message) + '</div>').join("")) +
    (otherErrs.length > 0
      ? '<div style="margin-top:6px;font-size:11.5px;color:var(--ink-muted);">其他渠道红线阻断（' + otherErrs.length + ' 项）：</div>' +
        otherErrs.map((it) => '<div class="v3-qa-issue error">' + esc(it.message) + '</div>').join("")
      : "");

  const tierLabel = (tier) => tier === "priority" ? "优先" : tier === "ready" ? "可发" : tier === "polish" ? "打磨" : "";
  const tierPillCls = (tier) => tier === "priority" ? "pass" : tier === "ready" ? "pass" : tier === "polish" ? "warn" : "";
  const listControlsHtml =
    '<div class="v3-works-controls">' +
      '<div class="v3-seg-bar" role="group" aria-label="排序方式">' +
        '<button type="button" class="v3-seg-btn ' + (state.workSort === "weight" ? "active" : "") + '" data-work-sort="weight">按权重</button>' +
        '<button type="button" class="v3-seg-btn ' + (state.workSort === "updated" ? "active" : "") + '" data-work-sort="updated">最新</button>' +
      '</div>' +
      '<div class="v3-filter-chips" role="group" aria-label="发布权重筛选">' +
        '<button type="button" class="v3-chip ' + (tierFilter === "all" ? "active" : "") + '" data-work-tier="all">全部</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "recent_new" ? "active" : "") + '" data-work-tier="recent_new" title="最近 48 小时新产出或更新的作品">' + uiIcon("sparkles", 12) + ' 最近新做</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "ai_ready" ? "active" : "") + '" data-work-tier="ai_ready" title="已标记「可发布」的 AI 待发作品">' + uiIcon("send", 12) + ' AI待发</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "publishable" ? "active" : "") + '" data-work-tier="publishable">可发 ≥70</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "priority" ? "active" : "") + '" data-work-tier="priority">优先 ≥85</button>' +
      '</div>' +
    '</div>';
  syncStudioViewContext(list);
  const nowTs = Date.now();
  const listHtml = listControlsHtml + workAuthorChipsHtml + list.map((w, idx) => {
    const pf = w.preflight || { ok: true, errorCount: 0, warnCount: 0 };
    const plats = Object.keys(w.channels || {});
    const platLineText = plats.map((p) => (w.channels && w.channels[p] && w.channels[p].label) ? w.channels[p].label : p).join(" · ");
    const weightBadge = typeof w.publishWeight === "number"
      ? '<span class="v3-pill tabular ' + tierPillCls(w.publishTier) + '">★' + (w.rating?.stars || 0) + ' · ' + w.publishWeight + ' ' + tierLabel(w.publishTier) + '</span>'
      : '';
    const isPulsed = Boolean(state.pulsedWorkIds && state.pulsedWorkIds[w.workId] && state.pulsedWorkIds[w.workId] > nowTs);
    const coverImgs = (w.assets || []).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f));
    const vCnt = Array.isArray(w.videos) ? w.videos.length : 0;
    const fmtTag = vCnt > 0 ? (vCnt + " 视频") : coverImgs.length > 0 ? (coverImgs.length + " 图") : "纯文";
    const linkedCnt = findLinkedAssetsForWork(w).length;
    const thumbHtml = coverImgs[0]
      ? '<div class="v3-work-thumb"><img src="' + workMediaUrl(w.workId, coverImgs[0]) + '" loading="lazy" alt="" /></div>'
      : '<div class="v3-work-thumb">' + (vCnt > 0 ? uiIcon('film', 16) : uiIcon('file', 16)) + '</div>';
    return '<button class="v3-work-item ' + (w.workId === work.workId ? "active" : "") + (isPulsed ? " v3-pulse" : "") + '" data-select-work="' + esc(w.workId) + '" data-work-rank="' + (idx + 1) + '">' +
      thumbHtml +
      '<div class="v3-work-body">' +
        '<div class="v3-work-item-head">' +
          (isRecentNew(w.updatedAt) ? '<span class="v3-badge-new" title="最近 48 小时新产出">新</span>' : '') +
          '<div class="v3-work-item-title">' + esc(cleanTitle(w.title)) + '</div>' +
        '</div>' +
        '<div class="v3-work-meta-quiet">' +
          '<span>' + fmtTag + '</span>' +
          (w.author ? '<span>·</span>' + authorBadgeHtml(w.author, true) : '') +
          (linkedCnt > 0 ? '<span>· ' + uiIcon('link', 11) + ' ' + linkedCnt + '</span>' : '') +
          (w.rating && w.rating.readyToPublish ? '<span class="v3-dot-ok">· ' + uiIcon("send", 11) + ' 可发</span>' : '') +
          (typeof w.publishWeight === "number" ? '<span>· ★' + (w.rating?.stars || 0) + '</span>' : '') +
          (!pf.ok ? '<span class="v3-dot-err">· ' + pf.errorCount + '红线</span>' : '') +
        '</div>' +
        (platLineText ? '<div class="v3-work-plats-line">' + esc(platLineText) + '</div>' : '') +
      '</div>' +
    '</button>';
  }).join("");

  const platTabsHtml = platKeys.map((pk) =>
    '<button class="v3-plat-btn ' + (pk === state.workPlatform ? "active" : "") + '" data-work-plat="' + esc(pk) + '">' + esc(work.channels[pk]?.label || pk) + '</button>'
  ).join("");

  const slideLabel = (i) => i === 0 ? "01 封面" : String(i + 1).padStart(2, "0") + " 内页";
  const showSheet = state.workMediaView === "grid" && imgs.length > 1;
  const filmstripHtml = activeImg && (imgs.length > 1 || xhsNeedsCarousel)
    ? '<div class="v3-carousel-thumbs" aria-label="配图缩略图轨">' +
        imgs.map((im, i) =>
          '<button type="button" class="v3-carousel-thumb ' + (i === imgIdx ? "active" : "") + '" data-work-img-idx="' + i + '" title="' + slideLabel(i) + ' · ' + esc(im) + '">' +
            '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
            '<span class="v3-carousel-thumb-num">' + (i === 0 ? "01 封面" : String(i + 1).padStart(2, "0")) + '</span>' +
          '</button>'
        ).join("") +
        (xhsNeedsCarousel
          ? '<button type="button" class="v3-carousel-thumb-add" id="btn-filmstrip-add-slides" title="当前仅 1 张头图，点击复制小红书 4-6 图补图指令"><span>+ 缺内页</span><small>建议 4-6 图</small></button>'
          : '') +
      '</div>'
    : '';
  const mediaHtml = activeImg
    ? (showSheet
        ? '<div class="v3-carousel-top" style="position:relative;top:0;left:0;right:0;padding:10px 12px 0;background:var(--bg-subtle);">' +
            '<span class="v3-carousel-badge">全套 ' + imgs.length + ' 图平铺审阅</span>' +
            '<div class="v3-carousel-tools">' +
              '<button type="button" class="v3-carousel-tool-btn active" id="btn-work-media-toggle">单图轮播</button>' +
              '<button type="button" class="v3-carousel-tool-btn" id="btn-work-lightbox-open">⤢ 沉浸大图</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-contact-sheet">' +
            imgs.map((im, i) =>
              '<button type="button" class="v3-sheet-card ' + (i === imgIdx ? "active" : "") + '" data-sheet-img-idx="' + i + '" title="点击放大查看 ' + slideLabel(i) + '">' +
                '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                '<span class="v3-sheet-tag">' + slideLabel(i) + '</span>' +
              '</button>'
            ).join("") +
          '</div>'
        : '<div class="v3-carousel ' + carouselCls + '">' +
            '<img id="img-work-stage-active" src="' + workMediaUrl(work.workId, activeImg) + '" alt="" title="点击进入沉浸大图（支持 ← / → 键盘翻页）" />' +
            '<div class="v3-carousel-top">' +
              '<span class="v3-carousel-badge" id="work-slide-badge">' + (imgIdx === 0 ? "封面" : "内页") + ' · ' + (imgIdx + 1) + ' / ' + imgs.length + '</span>' +
              '<div class="v3-carousel-tools">' +
                (imgs.length > 1 ? '<button type="button" class="v3-carousel-tool-btn" id="btn-work-media-toggle" title="并排铺开查看全套构图连贯性">⊞ 全套平铺</button>' : '') +
                '<button type="button" class="v3-carousel-tool-btn" id="btn-work-lightbox-open" title="进入沉浸式大图灯箱（快捷键 Space）">⤢ 沉浸大图</button>' +
              '</div>' +
            '</div>' +
            (imgs.length > 1
              ? '<button type="button" class="v3-carousel-arrow prev" id="btn-work-img-prev" aria-label="上一张" title="上一张 (←)">‹</button>' +
                '<button type="button" class="v3-carousel-arrow next" id="btn-work-img-next" aria-label="下一张" title="下一张 (→)">›</button>' +
                '<div class="v3-carousel-dots">' + imgs.map((_, i) =>
                  '<button type="button" class="v3-carousel-dot ' + (i === imgIdx ? "active" : "") + '" data-work-img-idx="' + i + '" aria-label="第 ' + (i + 1) + ' 张"></button>'
                ).join("") + '</div>'
              : '') +
          '</div>') +
      filmstripHtml
    : '';

  const tagsHtml = ch.tags && ch.tags.length
    ? '<div class="v3-device-tags">' + ch.tags.map((t) => '<span class="v3-tag-blue">' + esc(t) + '</span>').join("") + '</div>'
    : '';

  c.innerHTML =
    '<div class="v3-works-layout">' +
      '<aside class="v3-works-list">' + listHtml + '</aside>' +
      '<section class="v3-works-stage">' +
        '<div class="v3-stage-bar">' +
          '<div class="v3-plat-tabs">' + platTabsHtml + '</div>' +
          '<div class="v3-stage-jumps">' +
            (list.length > 1
              ? '<div class="v3-item-stepper">' +
                  '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-prev-item" title="上一篇作品 (↑ / K / ⌘[)">‹ 上一篇</button>' +
                  '<span class="v3-step-pos">' + (list.findIndex((x) => x.workId === work.workId) + 1) + ' / ' + list.length + '</span>' +
                  '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-next-item" title="下一篇作品 (↓ / J / ⌘])">下一篇 ›</button>' +
                '</div>'
              : '') +
            '<button type="button" class="v3-btn v3-btn-sm v3-work-ready-btn ' + (work.rating && work.rating.readyToPublish ? "active" : "") + '" id="btn-work-ready-toggle" title="告诉 AI：这篇作品已审定，可在合适时机发布">' + (work.rating && work.rating.readyToPublish ? (uiIcon('check-circle', 13) + ' 已标可发布（AI 待发）') : (uiIcon('send', 13) + ' 标为可发布')) + '</button>' +
            '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-cal">去排期 →</button>' +
            '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-pub">去发布台 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="v3-stage-scroll">' +
          '<div class="v3-device-frame ' + (isWide ? "wide" : useSplitShowcase ? "xhs-split" : "") + '">' +
            (useSplitShowcase
              ? '<div class="v3-media-pane">' + mediaHtml + '</div>' +
                '<div class="v3-copy-pane">' +
                  '<div class="v3-device-head">' +
                    '<span>' + esc(ch.label || state.workPlatform) + ' · ' + esc(ch.method === "postiz" ? "API 渠道" : "本地 / 人工交接") + (work.author ? ' · ' + authorBadgeHtml(work.author, true) : '') + '</span>' +
                    '<div>' + meterHtml + '</div>' +
                  '</div>' +
                  '<div class="v3-device-body">' +
                    '<div class="v3-device-title">' + esc(cleanTitle(ch.title || work.title)) + '</div>' +
                    (ch.summary ? '<div class="v3-device-pin"><strong>摘要：</strong>' + esc(ch.summary) + '</div>' : '') +
                    '<div class="v3-device-text">' + formatDevicePreviewBody(ch.body || "", ch.title || work.title) + '</div>' +
                    tagsHtml +
                    (ch.pinnedComment ? '<div class="v3-device-pin"><strong>置顶评论：</strong>' + esc(ch.pinnedComment) + '</div>' : '') +
                  '</div>' +
                '</div>'
              : '<div class="v3-device-head">' +
                  '<span>' + esc(ch.label || state.workPlatform) + ' · ' + esc(ch.method === "postiz" ? "API 渠道" : "本地 / 人工交接") + (work.author ? ' · ' + authorBadgeHtml(work.author, true) : '') + '</span>' +
                  '<div>' + meterHtml + '</div>' +
                '</div>' +
                mediaHtml +
                '<div class="v3-device-body">' +
                  '<div class="v3-device-title">' + esc(cleanTitle(ch.title || work.title)) + '</div>' +
                  (ch.summary ? '<div class="v3-device-pin"><strong>摘要：</strong>' + esc(ch.summary) + '</div>' : '') +
                  '<div class="v3-device-text">' + formatDevicePreviewBody(ch.body || "", ch.title || work.title) + '</div>' +
                  tagsHtml +
                  (ch.pinnedComment ? '<div class="v3-device-pin"><strong>置顶评论：</strong>' + esc(ch.pinnedComment) + '</div>' : '') +
                '</div>') +
          '</div>' +
        '</div>' +
      '</section>' +
      '<aside class="v3-works-qa">' +
        '<div class="v3-qa-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<strong style="font-size:13px;">发布前检查</strong>' +
            '<span class="v3-pill ' + (work.preflight?.ok ? "pass" : "err") + '">' + (work.preflight?.ok ? "PASS" : (work.preflight?.errorCount || 0) + " 阻断") + '</span>' +
          '</div>' +
          qaHtml +
          (xhsNeedsCarousel
            ? '<button type="button" class="v3-btn v3-btn-sm" id="btn-copy-xhs-carousel-prompt" style="align-self:flex-start">复制小红书补图指令</button>'
            : '') +
          '<details class="v3-qa-disclosure" open>' +
            '<summary>自定义隐私红线词复检</summary>' +
            '<div style="display:flex;gap:6px;">' +
              '<input class="v3-input" id="input-work-forbidden" placeholder="例如：真名,前司名" value="' + esc(state.workForbidden) + '" />' +
              '<button class="v3-btn v3-btn-sm" id="btn-recheck-work">复检</button>' +
            '</div>' +
          '</details>' +
        '</div>' +
        (() => {
          const linked = findLinkedAssetsForWork(work);
          return '<div class="v3-qa-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong style="font-size:13px;">关联资产（视频 / 配音）</strong>' +
              '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-lib" style="font-size:11px;">资产库 →</button>' +
            '</div>' +
            (linked.length === 0
              ? '<div style="font-size:12px;color:var(--ink-muted);">暂无关联视频或配音，可在资产库中绑定到此作品。</div>'
              : linked.map((la) =>
                  '<button type="button" class="v3-linked-row" data-jump-linked-asset="' + esc(la.id) + '">' +
                    '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + (la.kind === "video" ? uiIcon("film", 12) + " " : la.kind === "voiceover" ? uiIcon("mic", 12) + " " : uiIcon("image", 12) + " ") + esc(cleanTitle(la.title, 22)) + '</span>' +
                    '<span style="font-size:11px;color:var(--ink-muted);flex-shrink:0;">' + (la.redoRequested ? "待重做" : (isRecentNew(la.updatedAt || la.createdAt) ? "新" : "打开 ›")) + '</span>' +
                  '</button>'
                ).join("")) +
          '</div>';
        })() +
        (() => {
          const curWorkAuthor = normalizeAuthor(work.author);
          const quickPresets = ["gemini", "codex", "claude", "human"];
          return '<div class="v3-qa-card" id="card-work-author">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:13px;">作者归属 · WorkDeck 同款</strong>' +
              (curWorkAuthor ? authorBadgeHtml(curWorkAuthor) : '<span style="font-size:11px;color:var(--ink-muted);">未指定</span>') +
            '</div>' +
            '<div style="display:flex;gap:6px;">' +
              '<input class="v3-input" id="input-work-author" list="v3-author-presets" placeholder="输入或选 Agent / 作者（如 gemini）" value="' + esc(curWorkAuthor) + '" style="font-size:12px;" />' +
              '<button type="button" class="v3-btn v3-btn-sm" id="btn-save-work-author">保存</button>' +
            '</div>' +
            '<div class="v3-author-quick-pills">' +
              quickPresets.map((p) => '<button type="button" class="v3-author-quick-btn ' + (curWorkAuthor.toLowerCase() === p ? "active" : "") + '" data-quick-work-author="' + esc(p) + '">' + esc(p) + '</button>').join("") +
              (curWorkAuthor ? '<button type="button" class="v3-author-quick-btn" data-quick-work-author="">清除</button>' : '') +
            '</div>' +
          '</div>';
        })() +
        (() => {
          const curRating = (state.workRatingDraft && state.workRatingDraft.workId === work.workId)
            ? state.workRatingDraft
            : {
                workId: work.workId,
                stars: work.rating?.stars || 0,
                substance: work.rating?.dimensions?.substance ?? "",
                visual: work.rating?.dimensions?.visual ?? "",
                hook: work.rating?.dimensions?.hook ?? "",
                note: work.rating?.note || "",
              };
          const wScore = typeof work.publishWeight === "number" ? work.publishWeight : null;
          const wTier = work.publishTier || null;
          const tierText = wTier === "priority" ? "优先" : wTier === "ready" ? "可发" : wTier === "polish" ? "打磨" : "未评分";
          const tierCls = wTier === "priority" || wTier === "ready" ? "pass" : wTier === "polish" ? "warn" : "";
          const hasAnyDims = curRating.substance !== "" || curRating.visual !== "" || curRating.hook !== "";
          const tierBtnsHtml = [
            { id: "priority", label: "优先", title: "一键设为优先档（权重基准 90）" },
            { id: "ready", label: "可发", title: "一键设为可发档（权重基准 75）" },
            { id: "polish", label: "打磨", title: "一键设为打磨档（权重基准 58）" },
          ].map((t) =>
            '<button type="button" class="v3-tier-btn tier-' + t.id + (wTier === t.id ? " active" : "") + '" data-rate-tier="' + t.id + '" title="' + t.title + '">' + t.label + '</button>'
          ).join("");
          const starsHtml = [1, 2, 3, 4, 5].map((n) =>
            '<button type="button" class="v3-star-btn ' + (curRating.stars >= n ? "active" : "") + '" data-rate-star="' + n + '" aria-label="打 ' + n + ' 星" title="点击即时保存 ' + n + ' 星">★</button>'
          ).join("");
          const statusMsg = state.ratingSaveStatus && state.ratingSaveStatus.workId === work.workId
            ? state.ratingSaveStatus.text
            : (wScore !== null ? "点击即保存" : "选档位或星级即保存");
          const statusCls = statusMsg.includes("已保存") ? " saved" : "";
          return '<div class="v3-qa-card" id="card-work-rating">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:13px;" title="综合权重 = 你的打分 70% + 自动质检 30%（≥85 优先，≥70 可发，<70 建议打磨）">作品评分与发布权重</strong>' +
              '<span class="v3-pill tabular ' + tierCls + '" id="work-rating-tier-pill">' + (wScore !== null ? ('权重 ' + wScore + ' · ' + tierText) : '未评分') + '</span>' +
            '</div>' +
            '<div class="v3-tier-group" role="group" aria-label="快速分档">' + tierBtnsHtml + '</div>' +
            '<div class="v3-star-row">' +
              '<div class="v3-star-strip" role="group" aria-label="星级打分">' + starsHtml + '</div>' +
              '<span class="v3-rating-status' + statusCls + '" id="work-rating-save-status">' + esc(statusMsg) + '</span>' +
            '</div>' +
            '<input class="v3-input" id="rate-note" placeholder="一句话备注（回车或失焦自动保存）" value="' + esc(curRating.note) + '" style="font-size:12px;" />' +
            '<details class="v3-rating-details"' + (hasAnyDims ? " open" : "") + '>' +
              '<summary>细分维度（干货 / 视觉 / 钩子）</summary>' +
              '<div class="v3-rating-details-body">' +
                '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
                  '<div class="v3-field"><label style="font-size:11px;">内容干货</label><input class="v3-input" id="rate-dim-substance" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.substance)) + '" /></div>' +
                  '<div class="v3-field"><label style="font-size:11px;">视觉质感</label><input class="v3-input" id="rate-dim-visual" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.visual)) + '" /></div>' +
                  '<div class="v3-field"><label style="font-size:11px;">传播钩子</label><input class="v3-input" id="rate-dim-hook" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.hook)) + '" /></div>' +
                '</div>' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
                  '<button type="button" class="v3-btn v3-btn-sm" id="btn-save-work-rating">应用维度分</button>' +
                  (hasAnyDims ? '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-clear-rate-dims" style="font-size:11px;">清空维度</button>' : '') +
                '</div>' +
              '</div>' +
            '</details>' +
          '</div>';
        })() +
        '<div class="v3-qa-card">' +
          '<strong style="font-size:13px;">交给 AI 处理</strong>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">助手将准备草稿，发布前停下等你确认。</div>' +
          (work.preflight && (!work.preflight.ok || (work.preflight.errorCount || 0) > 0)
            ? '<div class="v3-hard-block-banner">已触发硬阻断（' + (work.preflight.errorCount || 1) + ' 项红线错误）：禁止导出或复制可执行发布指令。请先修正红线项后复检。</div>' +
              '<button class="v3-btn v3-btn-disabled" id="btn-copy-cua-prompt" disabled aria-disabled="true">存在 ' + (work.preflight.errorCount || 1) + ' 项红线阻断 · 不可导出发布指令</button>'
            : ((work.preflight && (work.preflight.warnCount || 0) > 0)
                ? '<input class="v3-input" id="input-warn-override" placeholder="可选：记录软警告放行原因" style="font-size:12px;" />'
                : '') +
              '<button class="v3-btn v3-btn-primary" id="btn-copy-cua-prompt">复制草稿制作指令</button>') +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
            '<button class="v3-btn v3-btn-sm" id="btn-copy-work-body">复制原稿正文</button>' +
            '<button class="v3-btn v3-btn-sm" id="btn-open-work-dir">打开目录</button>' +
          '</div>' +
          (state.workForbidden && work.preflight && !work.preflight.ok
            ? '<button class="v3-btn v3-btn-sm" id="btn-copy-redacted-body">按红线词复制脱敏草稿（不改原文件）</button>'
            : '') +
          (state.lastCuaPrompt ? '<pre class="v3-cua-preview">' + esc(state.lastCuaPrompt) + '</pre>' : '') +
        '</div>' +
      '</aside>' +
    '</div>' +
    (state.workLightboxOpen && activeImg
      ? '<div class="v3-lightbox" id="v3-work-lightbox" role="dialog" aria-modal="true" aria-label="沉浸式作品审阅灯箱">' +
          '<div class="v3-lightbox-bar">' +
            '<div class="v3-lightbox-meta">' +
              '<span class="v3-carousel-badge" id="lb-slide-badge">' + (imgIdx === 0 ? "封面" : "内页") + ' · ' + (imgIdx + 1) + ' / ' + imgs.length + '</span>' +
              '<strong>' + esc(cleanTitle(ch.title || work.title)) + '</strong>' +
              '<span class="v3-lightbox-file" id="lb-slide-file">' + esc(activeImg) + '</span>' +
            '</div>' +
            '<div class="v3-lightbox-actions">' +
              (imgs.length > 1 ? '<button type="button" class="v3-lightbox-btn ' + (state.workLightboxGrid ? "active" : "") + '" id="btn-lb-grid">' + (state.workLightboxGrid ? "返回单图" : "⊞ 全套平铺") + '</button>' : '') +
              (!state.workLightboxGrid ? '<button type="button" class="v3-lightbox-btn ' + (state.workLightboxZoom ? "active" : "") + '" id="btn-lb-zoom">' + (state.workLightboxZoom ? "适应屏幕" : "1:1 原图") + '</button>' : '') +
              '<button type="button" class="v3-lightbox-btn" id="btn-lb-close">✕ 关闭 (Esc)</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-lightbox-stage ' + (state.workLightboxZoom && !state.workLightboxGrid ? "zoomed" : "") + '" id="v3-lb-stage">' +
            (state.workLightboxGrid && imgs.length > 1
              ? '<div class="v3-lightbox-grid">' + imgs.map((im, i) =>
                  '<button type="button" class="v3-lightbox-grid-item ' + (i === imgIdx ? "active" : "") + '" data-lb-grid-idx="' + i + '">' +
                    '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                    '<span class="v3-sheet-tag">' + slideLabel(i) + '</span>' +
                  '</button>'
                ).join("") + '</div>'
              : '<img id="img-lb-active" src="' + workMediaUrl(work.workId, activeImg) + '" alt="" title="点击切换 1:1 原图 / 适应屏幕" />' +
                (imgs.length > 1
                  ? '<button type="button" class="v3-carousel-arrow prev" id="btn-lb-prev" aria-label="上一张">‹</button>' +
                    '<button type="button" class="v3-carousel-arrow next" id="btn-lb-next" aria-label="下一张">›</button>'
                  : '')) +
          '</div>' +
          (imgs.length > 1
            ? '<div class="v3-lightbox-rail">' + imgs.map((im, i) =>
                '<button type="button" class="v3-carousel-thumb ' + (i === imgIdx ? "active" : "") + '" data-lb-img-idx="' + i + '">' +
                  '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                  '<span class="v3-carousel-thumb-num">' + (i === 0 ? "01 封面" : String(i + 1).padStart(2, "0")) + '</span>' +
                '</button>'
              ).join("") + '</div>'
            : '') +
        '</div>'
      : '');

  const nextListEl = c.querySelector(".v3-works-list");
  const nextStageEl = c.querySelector(".v3-stage-scroll");
  if (nextListEl && prevListScroll > 0) nextListEl.scrollTop = prevListScroll;
  if (nextStageEl && prevStageScroll > 0) nextStageEl.scrollTop = prevStageScroll;
  if (prevRootScroll > 0) c.scrollTop = prevRootScroll;

  c.querySelectorAll("[data-work-sort]").forEach((el) => {
    el.onclick = () => {
      state.workSort = el.dataset.workSort || "updated";
      renderWorks();
    };
  });
  c.querySelectorAll("[data-work-tier]").forEach((el) => {
    el.onclick = () => {
      state.workTierFilter = el.dataset.workTier || "all";
      renderWorks();
    };
  });
  c.querySelectorAll("[data-work-author]").forEach((el) => {
    el.onclick = () => {
      state.workAuthorFilter = el.dataset.workAuthor || "all";
      syncWorkUrl(state.selectedWorkId, "works");
      renderWorks();
    };
  });
  const saveWorkAuthorVal = async (val) => {
    const clean = normalizeAuthor(val);
    try {
      await api("/api/v3/works/" + encodeURIComponent(work.workId) + "/author", {
        method: "PATCH",
        body: JSON.stringify({ author: clean }),
      });
      await refreshWorks();
      renderWorks();
      toast(clean ? ("已设置作者：" + clean) : "已清除作品作者");
    } catch (e) { toast("保存作者失败：" + e.message); }
  };
  if ($("#btn-save-work-author")) {
    $("#btn-save-work-author").onclick = () => saveWorkAuthorVal($("#input-work-author") ? $("#input-work-author").value : "");
  }
  if ($("#input-work-author")) {
    $("#input-work-author").onkeydown = (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); saveWorkAuthorVal($("#input-work-author").value); }
    };
  }
  c.querySelectorAll("[data-quick-work-author]").forEach((el) => {
    el.onclick = () => saveWorkAuthorVal(el.dataset.quickWorkAuthor || "");
  });
  c.querySelectorAll("[data-select-work]").forEach((el) => {
    el.onclick = () => {
      state.workRatingDraft = null;
      openWork(el.dataset.selectWork, "works");
    };
  });
  const submitWorkRating = async (payload, toastPrefix) => {
    const statusEl = $("#work-rating-save-status");
    if (statusEl) {
      statusEl.textContent = "保存中…";
      statusEl.classList.remove("saved");
    }
    try {
      const res = await api("/api/v3/works/" + encodeURIComponent(work.workId) + "/rating", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.workRatingDraft = null;
      state.ratingSaveStatus = { workId: work.workId, text: "已保存" };
      await refreshWorks();
      renderWorks();
      const tLabel = res.publishTier === "priority" ? "优先" : res.publishTier === "ready" ? "可发" : "打磨";
      toast((toastPrefix || "已保存评分") + "：权重 " + res.publishWeight + "（" + tLabel + "）");
    } catch (e) {
      state.ratingSaveStatus = { workId: work.workId, text: "保存失败" };
      if (statusEl) statusEl.textContent = "保存失败";
      toast("保存评分失败：" + e.message);
    }
  };
  c.querySelectorAll("[data-rate-tier]").forEach((el) => {
    el.onclick = () => {
      const tier = el.dataset.rateTier;
      if (!tier) return;
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : (work.rating?.note || "");
      submitWorkRating({ tier, note: noteVal }, "已切档");
    };
  });
  c.querySelectorAll("[data-rate-star]").forEach((el) => {
    el.onclick = () => {
      const n = Number(el.dataset.rateStar || 0);
      if (!n) return;
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : (work.rating?.note || "");
      submitWorkRating({ stars: n, note: noteVal }, "已打 " + n + " 星");
    };
  });
  if ($("#rate-note")) {
    const saveNoteIfChanged = () => {
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : "";
      const prevNote = (work.rating?.note || "").trim();
      if (noteVal === prevNote) return;
      if (work.rating && (typeof work.rating.userScore === "number" || work.rating.stars)) {
        const payload = {
          ...(typeof work.rating.userScore === "number" ? { userScore: work.rating.userScore } : {}),
          ...(work.rating.stars ? { stars: work.rating.stars } : {}),
          ...(work.rating.dimensions ? { dimensions: work.rating.dimensions } : {}),
          note: noteVal,
        };
        submitWorkRating(payload, "已保存备注");
      } else if (noteVal) {
        state.workRatingDraft = {
          workId: work.workId,
          stars: 0,
          substance: $("#rate-dim-substance") ? $("#rate-dim-substance").value : "",
          visual: $("#rate-dim-visual") ? $("#rate-dim-visual").value : "",
          hook: $("#rate-dim-hook") ? $("#rate-dim-hook").value : "",
          note: noteVal,
        };
        const statusEl = $("#work-rating-save-status");
        if (statusEl) statusEl.textContent = "选档位或星级后保存";
      }
    };
    $("#rate-note").onblur = saveNoteIfChanged;
    $("#rate-note").onkeydown = (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === "Enter") {
        ev.preventDefault();
        $("#rate-note").blur();
      }
    };
  }
  if ($("#btn-clear-rate-dims")) {
    $("#btn-clear-rate-dims").onclick = () => {
      state.workRatingDraft = {
        workId: work.workId,
        stars: (state.workRatingDraft && state.workRatingDraft.workId === work.workId ? state.workRatingDraft.stars : (work.rating?.stars || 0)),
        substance: "",
        visual: "",
        hook: "",
        note: $("#rate-note") ? $("#rate-note").value : "",
      };
      renderWorks();
    };
  }
  if ($("#btn-save-work-rating")) {
    $("#btn-save-work-rating").onclick = async () => {
      const draft = state.workRatingDraft && state.workRatingDraft.workId === work.workId
        ? state.workRatingDraft
        : { stars: work.rating?.stars || 0 };
      const parseNum = (id) => {
        const raw = $(id) ? String($(id).value || "").trim() : "";
        if (!raw) return undefined;
        const v = Number(raw);
        return Number.isFinite(v) ? v : undefined;
      };
      const substance = parseNum("#rate-dim-substance");
      const visual = parseNum("#rate-dim-visual");
      const hook = parseNum("#rate-dim-hook");
      const dimensions = {};
      if (substance !== undefined) dimensions.substance = substance;
      if (visual !== undefined) dimensions.visual = visual;
      if (hook !== undefined) dimensions.hook = hook;
      const hasDims = Object.keys(dimensions).length > 0;
      const stars = draft.stars || 0;
      if (!stars && !hasDims) {
        toast("请先填写至少一项维度分，或直接点击上方档位/星级");
        return;
      }
      const payload = {
        ...(stars ? { stars } : {}),
        ...(hasDims ? { dimensions } : {}),
        note: $("#rate-note") ? $("#rate-note").value.trim() : "",
      };
      await submitWorkRating(payload, "已更新维度分");
    };
  }
  c.querySelectorAll("[data-work-plat]").forEach((el) => {
    el.onclick = () => {
      state.workPlatform = el.dataset.workPlat;
      state.workImageIndex = 0;
      state.lastCuaPrompt = "";
      renderWorks();
    };
  });
  // Preload all slides of the current work so switching is instantaneous with zero flash
  imgs.forEach((im) => {
    const pre = new Image();
    pre.src = workMediaUrl(work.workId, im);
  });
  const syncWorkSlideInPlace = (nextIdx) => {
    if (!imgs.length) return;
    const norm = ((nextIdx % imgs.length) + imgs.length) % imgs.length;
    state.workImageIndex = norm;
    const nextFile = imgs[norm];
    const nextUrl = workMediaUrl(work.workId, nextFile);
    const labelText = (norm === 0 ? "封面" : "内页") + " · " + (norm + 1) + " / " + imgs.length;
    const stageImg = $("#img-work-stage-active");
    if (stageImg && stageImg.getAttribute("src") !== nextUrl) {
      stageImg.setAttribute("src", nextUrl);
    }
    const lbImg = $("#img-lb-active");
    if (lbImg && lbImg.getAttribute("src") !== nextUrl) {
      lbImg.setAttribute("src", nextUrl);
    }
    const badge = $("#work-slide-badge");
    if (badge) badge.textContent = labelText;
    const lbBadge = $("#lb-slide-badge");
    if (lbBadge) lbBadge.textContent = labelText;
    const lbFile = $("#lb-slide-file");
    if (lbFile) lbFile.textContent = nextFile;
    c.querySelectorAll("[data-work-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.workImgIdx || 0) === norm);
    });
    c.querySelectorAll("[data-lb-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.lbImgIdx || 0) === norm);
    });
    c.querySelectorAll("[data-sheet-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.sheetImgIdx || 0) === norm);
    });
  };
  window.__aimakeSyncWorkSlide = syncWorkSlideInPlace;
  if ($("#btn-work-img-prev")) $("#btn-work-img-prev").onclick = () => syncWorkSlideInPlace(state.workImageIndex - 1);
  if ($("#btn-work-img-next")) $("#btn-work-img-next").onclick = () => syncWorkSlideInPlace(state.workImageIndex + 1);
  if ($("#btn-work-media-toggle")) $("#btn-work-media-toggle").onclick = () => {
    state.workMediaView = state.workMediaView === "grid" ? "single" : "grid";
    renderWorks();
  };
  if ($("#btn-work-lightbox-open")) $("#btn-work-lightbox-open").onclick = () => {
    state.workLightboxOpen = true;
    state.workLightboxZoom = false;
    state.workLightboxGrid = false;
    renderWorks();
  };
  if ($("#img-work-stage-active")) $("#img-work-stage-active").onclick = () => {
    state.workLightboxOpen = true;
    state.workLightboxZoom = false;
    state.workLightboxGrid = false;
    renderWorks();
  };
  if ($("#btn-filmstrip-add-slides")) $("#btn-filmstrip-add-slides").onclick = () => {
    const btn = $("#btn-copy-xhs-carousel-prompt");
    if (btn) btn.click();
  };
  c.querySelectorAll("[data-sheet-img-idx]").forEach((el) => {
    el.onclick = () => {
      state.workImageIndex = Number(el.dataset.sheetImgIdx || 0);
      state.workLightboxOpen = true;
      state.workLightboxZoom = false;
      state.workLightboxGrid = false;
      renderWorks();
    };
  });
  c.querySelectorAll("[data-work-img-idx]").forEach((el) => {
    el.onclick = () => { const target = Number(el.dataset.workImgIdx || 0); if (state.workMediaView === "grid") { state.workImageIndex = target; state.workMediaView = "single"; renderWorks(); } else { syncWorkSlideInPlace(target); } };
  });
  if ($("#btn-lb-close")) $("#btn-lb-close").onclick = () => { state.workLightboxOpen = false; state.workLightboxZoom = false; renderWorks(); };
  if ($("#btn-lb-prev")) $("#btn-lb-prev").onclick = () => syncWorkSlideInPlace(state.workImageIndex - 1);
  if ($("#btn-lb-next")) $("#btn-lb-next").onclick = () => syncWorkSlideInPlace(state.workImageIndex + 1);
  if ($("#btn-lb-zoom")) $("#btn-lb-zoom").onclick = () => { state.workLightboxZoom = !state.workLightboxZoom; renderWorks(); };
  if ($("#img-lb-active")) $("#img-lb-active").onclick = () => { state.workLightboxZoom = !state.workLightboxZoom; renderWorks(); };
  if ($("#btn-lb-grid")) $("#btn-lb-grid").onclick = () => { state.workLightboxGrid = !state.workLightboxGrid; state.workLightboxZoom = false; renderWorks(); };
  c.querySelectorAll("[data-lb-img-idx]").forEach((el) => {
    el.onclick = () => { const target = Number(el.dataset.lbImgIdx || 0); if (state.workLightboxGrid) { state.workImageIndex = target; state.workLightboxGrid = false; renderWorks(); } else { syncWorkSlideInPlace(target); } };
  });
  c.querySelectorAll("[data-lb-grid-idx]").forEach((el) => {
    el.onclick = () => { state.workImageIndex = Number(el.dataset.lbGridIdx || 0); state.workLightboxGrid = false; renderWorks(); };
  });
  if ($("#v3-lb-stage")) $("#v3-lb-stage").onclick = (ev) => {
    if (ev.target && ev.target.id === "v3-lb-stage") { state.workLightboxOpen = false; state.workLightboxZoom = false; renderWorks(); }
  };
  $("#btn-recheck-work").onclick = async () => {
    state.workForbidden = $("#input-work-forbidden").value.trim();
    try { localStorage.setItem("aimake_v3_forbidden_terms", state.workForbidden); } catch {}
    await refreshWorks();
    renderWorks();
    toast("已完成隐私与红线复检");
  };
  if ($("#btn-copy-xhs-carousel-prompt")) {
    $("#btn-copy-xhs-carousel-prompt").onclick = async () => {
      const coverName = xhsZhImgs[0] || imgs[0] || "01-cover.png";
      const promptText = [
        "请为小红书作品「" + cleanTitle(ch.title || work.title) + "」补齐 3 张 3:4（1080×1440）内页轮播图，延续现有封面 " + coverName + " 的视觉风格：",
        "- 作品目录：" + (work.dirPath || work.workId),
        "- 建议结构：P2 数据/核心结论卡 → P3 方法/清单卡 → P4 行动/收藏 CTA 卡",
        "- 完成后请将 02-*.png、03-*.png、04-*.png 保存到该作品目录，并在 POST-PACK.md 配图行按顺序列出 4 张图。",
      ].join("\\n");
      await navigator.clipboard?.writeText(promptText).catch(() => {});
      toast("已复制小红书补图指令，可直接发给 Agent 补齐 3–4 张轮播图");
    };
  }
  $("#btn-copy-work-body").onclick = async () => {
    await navigator.clipboard?.writeText(ch.body || "").catch(() => {});
    toast("已复制 " + (ch.label || state.workPlatform) + " 正文");
  };
  $("#btn-open-work-dir").onclick = () => revealPathInFinder(work.dirPath);
  if ($("#btn-work-ready-toggle")) {
    $("#btn-work-ready-toggle").onclick = async () => {
      const nextReady = !(work.rating && work.rating.readyToPublish);
      try {
        const res = await api("/api/v3/works/" + encodeURIComponent(work.workId) + "/rating", {
          method: "POST",
          body: JSON.stringify({ readyToPublish: nextReady }),
        });
        if (res && res.rating) {
          work.rating = res.rating;
          work.publishWeight = res.rating.publishWeight;
          work.publishTier = res.rating.publishTier;
        }
        renderWorks();
        toast(nextReady ? "已标为「可发布」：AI 将在适宜时机优先发布" : "已取消「可发布」标记");
      } catch (e) { toast("保存失败：" + e.message, true); }
    };
  }
  if ($("#btn-work-prev-item")) $("#btn-work-prev-item").onclick = () => stepWorkItem(-1);
  if ($("#btn-work-next-item")) $("#btn-work-next-item").onclick = () => stepWorkItem(1);
  if ($("#btn-work-to-cal")) $("#btn-work-to-cal").onclick = () => openWork(work.workId, "calendar");
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
  if ($("#btn-work-to-pub")) $("#btn-work-to-pub").onclick = () => openWork(work.workId, "publish");
  if ($("#btn-work-to-lib")) $("#btn-work-to-lib").onclick = () => { state.view = "library"; state.productFilter = "all"; syncLibraryUrl(); render(); };
  c.querySelectorAll("[data-jump-linked-asset]").forEach((el) => { el.onclick = () => openAssetInStudio(el.dataset.jumpLinkedAsset); });
  if ($("#btn-copy-redacted-body")) {
    $("#btn-copy-redacted-body").onclick = async () => {
      const terms = state.workForbidden.split(/[,，\\n]/).map((t) => t.trim()).filter(Boolean);
      let text = ch.body || "";
      for (const term of terms) text = text.split(term).join("[已脱敏]");
      await navigator.clipboard?.writeText(text).catch(() => {});
      toast("已复制脱敏草稿（原文件未修改）");
    };
  }
  $("#btn-copy-cua-prompt").onclick = async () => {
    if (work.preflight && (!work.preflight.ok || (work.preflight.errorCount || 0) > 0)) {
      toast("存在红线硬阻断，无法导出或复制可执行发布指令");
      return;
    }
    try {
      const res = await api("/api/v3/works/cua-prompt", {
        method: "POST",
        body: JSON.stringify({
          workId: work.workId,
          platform: state.workPlatform,
          mode: "draft-first",
          forbiddenTerms: state.workForbidden ? state.workForbidden.split(/[,，]/).map((s) => s.trim()).filter(Boolean) : [],
        }),
      });
      state.lastCuaPrompt = res.prompt || "";
      await navigator.clipboard?.writeText(state.lastCuaPrompt).catch(() => {});
      renderWorks();
      toast("已复制 BYO-CUA 指挥指令，可直接发给 Gemini / OpenAI CUA");
    } catch (e) { toast("生成指令失败：" + e.message); }
  };
}


let calTlRefreshSeq = 0;
`;
