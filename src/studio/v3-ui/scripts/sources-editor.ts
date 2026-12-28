// Mounted sources, source wizard, KB/handbooks & unified Markdown editor
export const V3_SCRIPT_SOURCES_EDITOR = `async function refreshMountedSources() {
  const res = await api("/api/v3/sources").catch(() => ({ sources: [] }));
  state.mountedSources = Array.isArray(res.sources) ? res.sources : [];
  if (state.sourceFilterId !== "all" && !state.mountedSources.some((s) => s.sourceId === state.sourceFilterId)) {
    state.sourceFilterId = "all";
  }
  await loadSourceItems();
}

async function loadSourceItems() {
  const qs = new URLSearchParams();
  qs.set("kind", state.sourceKindFilter || "all");
  if (state.sourceKindFilter === "media") qs.set("mediaRole", state.sourceMediaRoleFilter || "all");
  if (state.sourceAvailFilter && state.sourceAvailFilter !== "all") qs.set("availability", state.sourceAvailFilter);
  if (state.sourceSearch) qs.set("q", state.sourceSearch);
  qs.set("page", String(state.sourcePage || 1));
  qs.set("pageSize", "25");
  const sid = encodeURIComponent(state.sourceFilterId || "all");
  const res = await api("/api/v3/sources/" + sid + "/items?" + qs.toString()).catch(() => ({
    mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: []
  }));
  state.sourceItemsResp = res;
  if (
    state.view === "sources" &&
    res.mode !== "media" &&
    !state.selectedSourceWorkId &&
    Array.isArray(res.items) &&
    res.items.length > 0 &&
    res.items[0].workId
  ) {
    void openSourceItemContent(res.items[0].workId, null);
  }
}

async function openSourceItemContent(workId, chapterPath) {
  state.selectedSourceWorkId = workId;
  state.selectedChapterPath = chapterPath || null;
  const qs = chapterPath ? "?chapter=" + encodeURIComponent(chapterPath) : "";
  try {
    state.sourceReaderData = await api("/api/v3/sources/items/" + encodeURIComponent(workId) + "/content" + qs);
  } catch (err) {
    state.sourceReaderData = { error: err.message || "无法读取内容" };
  }
  if (state.view === "sources") renderSources();
}

function parseSubpathRulesText(text) {
  const lines = String(text || "").split(String.fromCharCode(10)).map((l) => l.replace(String.fromCharCode(13), "").trim()).filter(Boolean);
  const rules = [];
  for (const line of lines) {
    const parts = line.split("=");
    if (parts.length >= 2) {
      rules.push({ subpath: parts[0].trim(), projectId: parts.slice(1).join("=").trim() });
    }
  }
  return rules;
}

function openSourceWizard() {
  state.sourceWizard = {
    step: 1,
    dirPath: "",
    label: "",
    accessTier: "index_only",
    projectId: "",
    brandId: "",
    subpathText: "",
    preview: null,
    error: "",
  };
  $("#source-wizard-modal").classList.add("open");
  renderSourceWizard();
}

function renderSourceWizard() {
  const w = state.sourceWizard;
  const body = $("#source-wizard-body");
  if (!body) return;
  const stepsHtml =
    '<div class="v3-wizard-steps">' +
      '<div class="v3-wizard-step ' + (w.step === 1 ? "active" : "") + '">1. 选择目录/仓</div>' +
      '<div class="v3-wizard-step ' + (w.step === 2 ? "active" : "") + '">2. 只读预览</div>' +
      '<div class="v3-wizard-step ' + (w.step === 3 ? "active" : "") + '">3. 归属与权限</div>' +
      '<div class="v3-wizard-step ' + (w.step === 4 ? "active" : "") + '">4. 确认挂载</div>' +
    '</div>';

  let inner = "";
  if (w.error) {
    inner += '<div class="v3-source-badge warn" style="margin-bottom:10px;">' + esc(w.error) + '</div>';
  }

  if (w.step === 1) {
    inner +=
      '<div class="v3-field"><label>本地文件夹或已克隆 Git 仓路径（不会写入原目录，不执行 clone/pull）</label>' +
      '<input id="wiz-dir-path" class="v3-input" placeholder="/path/to/local/content-dir" value="' + esc(w.dirPath) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>显示名称（可选）</label>' +
      '<input id="wiz-label" class="v3-input" placeholder="例如：技术书稿 / 博客仓库" value="' + esc(w.label) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>授权分级（默认仅本地索引）</label>' +
      '<select id="wiz-access-tier" class="v3-select">' +
        '<option value="index_only" ' + (w.accessTier === "index_only" ? "selected" : "") + '>仅索引（默认）</option>' +
        '<option value="local_agent" ' + (w.accessTier === "local_agent" ? "selected" : "") + '>可交给本地助手</option>' +
        '<option value="external_service" ' + (w.accessTier === "external_service" ? "selected" : "") + '>可交给指定外部服务</option>' +
        '<option value="public_quote" ' + (w.accessTier === "public_quote" ? "selected" : "") + '>可公开引用</option>' +
      '</select></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" data-close-modal="source-wizard-modal">取消</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-preview">下一步：只读预览</button>' +
      '</div>';
  } else if (w.step === 2 && w.preview) {
    const p = w.preview;
    const c = p.counts;
    inner +=
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
        '<span class="v3-source-badge">逻辑 ID: ' + esc(p.sourceId) + '</span>' +
        '<span class="v3-source-badge">作品: ' + c.worksTotal + '（书 ' + c.books + ' / MDX ' + c.articles + ' / 作品包 ' + c.workPacks + '）</span>' +
        '<span class="v3-source-badge">媒体池（不计作品）: ' + c.mediaTotal + '（原件 ' + c.mediaByRole.raw + ' / 字幕 ' + c.mediaByRole.subtitle + ' / 预览 ' + c.mediaByRole.preview + ' / 成片 ' + c.mediaByRole.final + '）</span>' +
        '<span class="v3-source-badge">LFS 指针: ' + c.lfsPointers + '</span>' +
        '<span class="v3-source-badge">已忽略: ' + c.ignoredCount + '</span>' +
        (c.rejectedSymlinks > 0 ? '<span class="v3-source-badge warn">拦截越界软链接: ' + c.rejectedSymlinks + '</span>' : '') +
        (p.gitMeta && p.gitMeta.isGitRepo ? '<span class="v3-source-badge">Git: ' + esc(p.gitMeta.branch || "HEAD") + (p.gitMeta.dirty ? " · 脏工作区" : " · 干净") + '</span>' : '<span class="v3-source-badge">非 Git 目录</span>') +
      '</div>' +
      (p.conflicts && p.conflicts.length > 0
        ? '<div style="margin-bottom:10px;font-size:12px;color:var(--warn-ink);"><strong>发现冲突 / 提示 (' + p.conflicts.length + ')：</strong><br/>' + p.conflicts.slice(0, 5).map((cf) => esc(cf.detail)).join("<br/>") + '</div>'
        : '') +
      '<div style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;padding:8px;font-size:12px;">' +
        (p.works.length === 0 ? '<div>未发现可索引作品（仅媒体或空目录）</div>' : p.works.slice(0, 12).map((item) =>
          '<div style="padding:4px 0;border-bottom:1px solid var(--border);"><strong>' + esc(item.title) + '</strong> · ' + esc(item.kind) + ' · <code>' + esc(item.relativePath) + '</code></div>'
        ).join("")) +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-1">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-to-3">下一步：分配项目与子路径</button>' +
      '</div>';
  } else if (w.step === 3) {
    inner +=
      '<div class="v3-field"><label>默认归属项目 ID（可选）</label>' +
      '<input id="wiz-project-id" class="v3-input" placeholder="例如：book-agent-systems" value="' + esc(w.projectId) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>默认品牌 ID（可选，不填则保持中性）</label>' +
      '<input id="wiz-brand-id" class="v3-input" placeholder="留空即中性，不串色" value="' + esc(w.brandId) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>混合单仓子路径路由（可选，每行一条：子路径=项目ID，按最长前缀匹配）</label>' +
      '<textarea id="wiz-subpath-text" class="v3-textarea" rows="3" placeholder="books=my-book&#10;content/docs=my-blog">' + esc(w.subpathText) + '</textarea></div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-2">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-to-4">下一步：确认只读挂载</button>' +
      '</div>';
  } else if (w.step === 4) {
    inner +=
      '<div style="font-size:13px;line-height:1.6;">' +
        '<p>确认将目录以<strong>只读索引</strong>方式挂载到当前工作区：</p>' +
        '<ul>' +
          '<li>逻辑来源 ID：<code>' + esc(w.preview ? w.preview.sourceId : "") + '</code>（绝对路径仅保存在本机设备映射）</li>' +
          '<li>授权分级：<strong title="' + esc(w.accessTier) + '">' + esc(byoaTierLabel(w.accessTier)) + '</strong></li>' +
          '<li>绝不写入原目录、不注入技能、不执行 MDX 代码</li>' +
        '</ul>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-3">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-confirm-mount">确认只读挂载并检查内容</button>' +
      '</div>';
  }

  body.innerHTML = stepsHtml + inner;

  const btnPrev = $("#btn-wiz-preview");
  if (btnPrev) btnPrev.onclick = async () => {
    w.dirPath = ($("#wiz-dir-path")?.value || "").trim();
    w.label = ($("#wiz-label")?.value || "").trim();
    w.accessTier = $("#wiz-access-tier")?.value || "index_only";
    w.error = "";
    if (!w.dirPath) { w.error = "请填写本地目录路径"; renderSourceWizard(); return; }
    try {
      w.preview = await api("/api/v3/sources/preview", {
        method: "POST",
        body: JSON.stringify({ dirPath: w.dirPath, label: w.label, accessTier: w.accessTier }),
      });
      w.step = 2;
    } catch (err) {
      w.error = err.message || "只读预览失败";
    }
    renderSourceWizard();
  };
  const b1 = $("#btn-wiz-back-1");
  if (b1) b1.onclick = () => { w.step = 1; renderSourceWizard(); };
  const t3 = $("#btn-wiz-to-3");
  if (t3) t3.onclick = () => { w.step = 3; renderSourceWizard(); };
  const b2 = $("#btn-wiz-back-2");
  if (b2) b2.onclick = () => { w.step = 2; renderSourceWizard(); };
  const t4 = $("#btn-wiz-to-4");
  if (t4) t4.onclick = () => {
    w.projectId = ($("#wiz-project-id")?.value || "").trim();
    w.brandId = ($("#wiz-brand-id")?.value || "").trim();
    w.subpathText = $("#wiz-subpath-text")?.value || "";
    w.step = 4;
    renderSourceWizard();
  };
  const b3 = $("#btn-wiz-back-3");
  if (b3) b3.onclick = () => { w.step = 3; renderSourceWizard(); };
  const btnMount = $("#btn-wiz-confirm-mount");
  if (btnMount) btnMount.onclick = async () => {
    try {
      const res = await api("/api/v3/sources/mount", {
        method: "POST",
        body: JSON.stringify({
          dirPath: w.dirPath,
          label: w.label || undefined,
          accessTier: w.accessTier,
          projectId: w.projectId || undefined,
          brandId: w.brandId || undefined,
          subpathRules: parseSubpathRulesText(w.subpathText),
        }),
      });
      $("#source-wizard-modal").classList.remove("open");
      state.view = "sources";
      state.sourceFilterId = res.source ? res.source.sourceId : "all";
      state.sourcePage = 1;
      await refreshMountedSources();
      if (res.source && res.source.works && res.source.works.length > 0) {
        await openSourceItemContent(res.source.works[0].workId);
      }
      render();
      toast("已只读挂载内容源：" + (res.source ? res.source.label : ""));
    } catch (err) {
      w.error = err.message || "挂载失败";
      renderSourceWizard();
    }
  };
}

function renderSources() {
  const c = $("#content");
  c.className = "v3-content flush";
  const srcs = state.mountedSources || [];
  const resp = state.sourceItemsResp || { mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: [] };
  const reader = state.sourceReaderData;

  const chipsHtml =
    '<div class="v3-source-chip ' + (state.sourceFilterId === "all" ? "active" : "") + '" data-src-select="all">' +
      '<strong>全部活跃来源</strong>' +
    '</div>' +
    srcs.map((s) =>
      '<div class="v3-source-chip ' + (state.sourceFilterId === s.sourceId ? "active" : "") + ' ' + (s.status === "offline" ? "offline" : "") + '" data-src-select="' + esc(s.sourceId) + '">' +
        '<span><strong>' + esc(s.label) + '</strong> (' + s.counts.worksTotal + ' 作品 / ' + s.counts.mediaTotal + ' 媒体)</span>' +
        '<span class="v3-source-badge" title="' + esc(s.accessTier) + '">' + esc(byoaTierLabel(s.accessTier)) + '</span>' +
        (s.status === "offline" ? '<span class="v3-source-badge warn">离线快照 ' + esc((s.snapshotAt || "").slice(0, 16)) + '</span>' : '') +
        (s.status === "detached" ? '<span class="v3-source-badge warn">已断开</span>' : '') +
        (s.status !== "detached" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-rescan="' + esc(s.sourceId) + '">重扫</button>' : '') +
        (s.status !== "detached" && s.accessTier !== "index_only" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-revoke="' + esc(s.sourceId) + '">撤权</button>' : '') +
        (s.status !== "detached" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-detach="' + esc(s.sourceId) + '">断开</button>' : '') +
      '</div>'
    ).join("");

  const listHtml = resp.items.length === 0
    ? '<div style="padding:24px;text-align:center;opacity:0.7;font-size:13px;">' +
        (srcs.length === 0 ? '尚未挂载外部只读内容源。点击右上角「+ 接入目录 / Git 仓」开始四步只读接入。' : '当前筛选条件下无匹配条目。') +
      '</div>'
    : resp.mode === "media"
      ? resp.items.map((m) =>
          '<div class="v3-source-item">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(m.name) + '</strong><span class="v3-source-badge">' + esc(m.role) + '</span></div>' +
            '<div style="font-size:11.5px;opacity:0.75;"><code>' + esc(m.relativePath) + '</code></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (m.lfsPointer ? '<span class="v3-source-badge warn">LFS 指针 · ' + esc(String(m.lfsSize || m.sizeBytes)) + ' B</span>' : '<span class="v3-source-badge">' + esc(String(m.sizeBytes)) + ' B</span>') +
              '<span class="v3-source-badge">' + esc(m.availability) + '</span>' +
            '</div>' +
          '</div>'
        ).join("")
      : resp.items.map((item) =>
          '<button class="v3-source-item ' + (state.selectedSourceWorkId === item.workId ? "active" : "") + '" data-open-source-work="' + esc(item.workId) + '">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">' +
              '<strong>' + esc(item.title) + '</strong>' +
              '<span class="v3-source-badge">' + esc(({ article: "文章", book: "书稿", "work-pack": "作品包", "source-doc": "参考文档", "code-evidence": "代码证据" }[item.kind] || item.kind)) + (item.chapterCount ? ' · ' + item.chapterCount + '章' : '') + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;opacity:0.75;"><code>' + esc(item.relativePath) + '</code></div>' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
              (item.localePair && item.localePair.locale !== "default" ? '<span class="v3-source-badge">' + esc(item.localePair.locale) + (item.localePair.pairedRelativePath ? ' · 待确认配对' : '') + '</span>' : '') +
              (item.externalModified ? '<span class="v3-source-badge warn">外部已改</span>' : '') +
              (item.availability !== "active" ? '<span class="v3-source-badge warn">' + esc(item.availability) + '</span>' : '') +
            '</div>' +
          '</button>'
        ).join("");

  let readerHtml = '<div style="padding:32px;text-align:center;opacity:0.7;font-size:13px;">点击左侧任意书稿、MDX 或作品包，在此直接只读预览目录与原稿正文（不执行 MDX，不修改原文件）。</div>';
  if (reader && reader.error) {
    readerHtml = '<div style="padding:24px;color:var(--warn-ink);">' + esc(reader.error) + '</div>';
  } else if (reader && reader.work) {
    const rw = reader.work;
    const chapters = Array.isArray(rw.chapters) ? rw.chapters : [];
    const hasTree = chapters.length > 0;
    const treeHtml = hasTree
      ? '<div class="v3-chapter-tree">' +
          chapters.map((ch) => {
            if (ch.section === "part") {
              return '<div class="v3-chapter-part">' + esc(ch.title) + '</div>';
            }
            const active = reader.activeChapterPath === ch.relativePath && (!state.selectedChapterPath || state.selectedChapterPath === ch.relativePath);
            return '<button class="v3-chapter-btn ' + (active ? "active" : "") + '" data-open-chapter="' + esc(ch.relativePath) + '">' +
              (ch.section === "front" ? '[前言] ' : '') + esc(ch.title) + (ch.missing ? ' (缺文件)' : '') +
            '</button>';
          }).join("") +
        '</div>'
      : '';
    readerHtml =
      '<div class="v3-sources-reader-head">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<h3 style="margin:0;font-size:15px;">' + esc(rw.title) + '</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
            '<button class="v3-btn v3-btn-primary" id="btn-derive-from-source" data-source-work-id="' + esc(rw.workId) + '">基于此稿创作</button>' +
            '<span class="v3-source-badge" title="' + esc(reader.accessTier) + '">只读 · ' + esc(byoaTierLabel(reader.accessTier)) + '</span>' +
            (reader.format === "mdx-static" ? '<span class="v3-source-badge">静态预览 · 未执行 MDX</span>' : '') +
            (reader.offlineSnapshot ? '<span class="v3-source-badge warn">离线快照 ' + esc((reader.snapshotAt || "").slice(0, 16)) + '</span>' : '') +
            (rw.externalModified ? '<span class="v3-source-badge warn">源文件已在外部修改</span>' : '') +
          '</div>' +
        '</div>' +
        '<div style="font-size:12px;opacity:0.85;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
          '<span>原文件：<code>' + esc(reader.activeChapterPath) + '</code></span>' +
          (rw.siteRoute ? '<span>原站路由：<code>' + esc(rw.siteRoute) + '</code></span>' : '') +
          (rw.licenseMeta && rw.licenseMeta.licenseFile ? '<span>许可：<code>' + esc(rw.licenseMeta.licenseFile) + '</code></span>' : '') +
          (rw.customComponents && rw.customComponents.length > 0 ? '<span>自定义组件：<code>' + esc(rw.customComponents.join(", ")) + '</code></span>' : '') +
          '<details class="v3-tech-details" style="margin-top:0;"><summary>技术详情 ▾</summary><code>' + esc(rw.sourceId + ":" + reader.activeChapterPath) + '</code></details>' +
        '</div>' +
      '</div>' +
      '<div class="v3-sources-reader-grid ' + (hasTree ? "" : "single-col") + '">' +
        treeHtml +
        '<pre class="v3-static-preview" id="source-static-preview">' + esc(reader.content || "") + '</pre>' +
      '</div>';
  }

  c.innerHTML =
    '<div class="v3-sources-wrap">' +
      '<div class="v3-sources-strip">' + chipsHtml + '</div>' +
      '<div class="v3-sources-toolbar">' +
        '<select id="src-kind-filter" class="v3-select">' +
          '<option value="all" ' + (state.sourceKindFilter === "all" ? "selected" : "") + '>全部作品（不含媒体）</option>' +
          '<option value="book" ' + (state.sourceKindFilter === "book" ? "selected" : "") + '>书稿（单文件 / manifest）</option>' +
          '<option value="article" ' + (state.sourceKindFilter === "article" ? "selected" : "") + '>MDX / 文章</option>' +
          '<option value="work-pack" ' + (state.sourceKindFilter === "work-pack" ? "selected" : "") + '>POST-PACK 作品包</option>' +
          '<option value="source-doc" ' + (state.sourceKindFilter === "source-doc" ? "selected" : "") + '>参考源文档</option>' +
          '<option value="code-evidence" ' + (state.sourceKindFilter === "code-evidence" ? "selected" : "") + '>代码库证据</option>' +
          '<option value="media" ' + (state.sourceKindFilter === "media" ? "selected" : "") + '>媒体池（原件/字幕/预览/成片）</option>' +
        '</select>' +
        (state.sourceKindFilter === "media"
          ? '<select id="src-media-role" class="v3-select">' +
              '<option value="all" ' + (state.sourceMediaRoleFilter === "all" ? "selected" : "") + '>全部媒体角色</option>' +
              '<option value="raw" ' + (state.sourceMediaRoleFilter === "raw" ? "selected" : "") + '>原件 (raw)</option>' +
              '<option value="subtitle" ' + (state.sourceMediaRoleFilter === "subtitle" ? "selected" : "") + '>字幕 (subtitle)</option>' +
              '<option value="preview" ' + (state.sourceMediaRoleFilter === "preview" ? "selected" : "") + '>预览 (preview)</option>' +
              '<option value="final" ' + (state.sourceMediaRoleFilter === "final" ? "selected" : "") + '>成片 (final)</option>' +
            '</select>'
          : '') +
        '<select id="src-avail-filter" class="v3-select">' +
          '<option value="all" ' + (state.sourceAvailFilter === "all" ? "selected" : "") + '>全部状态</option>' +
          '<option value="active" ' + (state.sourceAvailFilter === "active" ? "selected" : "") + '>正常可读</option>' +
          '<option value="modified" ' + (state.sourceAvailFilter === "modified" ? "selected" : "") + '>外部已修改</option>' +
          '<option value="missing" ' + (state.sourceAvailFilter === "missing" ? "selected" : "") + '>缺源</option>' +
          '<option value="offline" ' + (state.sourceAvailFilter === "offline" ? "selected" : "") + '>离线快照</option>' +
        '</select>' +
        '<input id="src-search-input" class="v3-search" placeholder="筛选标题、相对路径或路由..." value="' + esc(state.sourceSearch) + '" />' +
      '</div>' +
      '<div class="v3-sources-split">' +
        '<div class="v3-sources-list-pane">' +
          '<div class="v3-sources-list-body">' + listHtml + '</div>' +
          '<div class="v3-sources-pager">' +
            '<span class="tabular">共 ' + resp.total + ' 项 · 第 ' + resp.page + ' / ' + resp.totalPages + ' 页</span>' +
            '<div style="display:flex;gap:6px;">' +
              '<button class="v3-btn" id="btn-src-prev" ' + (resp.page <= 1 ? "disabled" : "") + '>上一页</button>' +
              '<button class="v3-btn" id="btn-src-next" ' + (resp.page >= resp.totalPages ? "disabled" : "") + '>下一页</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v3-sources-reader">' + readerHtml + '</div>' +
      '</div>' +
    '</div>';

  c.querySelectorAll("[data-src-select]").forEach((el) => {
    el.onclick = async (e) => {
      if (e.target.closest("button")) return;
      state.sourceFilterId = el.dataset.srcSelect;
      state.sourcePage = 1;
      await loadSourceItems();
      renderSources();
    };
  });
  c.querySelectorAll("[data-src-rescan]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api("/api/v3/sources/" + encodeURIComponent(btn.dataset.srcRescan) + "/rescan", { method: "POST", body: "{}" });
        await refreshMountedSources();
        render();
        toast("已增量重扫该来源");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  c.querySelectorAll("[data-src-revoke]").forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const sid = btn.dataset.srcRevoke;
      if (!sid) return;
      const r = await fetch("/api/v3/kb/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: sid, newAccessTier: "index_only", reason: "creator_ui_revoke" }),
      }).then((x) => x.json()).catch(() => ({ ok: false }));
      if (r && r.ok) {
        toast("已撤权降级为 index_only，并立即失效旧任务包（epoch=" + String(r.grantEpoch || "") + "）");
        await refreshMountedSources();
        renderSources();
      } else {
        toast("撤权失败：" + String((r && r.error) || "未知错误"));
      }
    };
  });
  c.querySelectorAll("[data-src-detach]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api("/api/v3/sources/" + encodeURIComponent(btn.dataset.srcDetach), { method: "DELETE" });
        await refreshMountedSources();
        render();
        toast("已断开只读挂载（原目录文件已完整保留）");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  $("#src-kind-filter").onchange = async (e) => {
    state.sourceKindFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  const mr = $("#src-media-role");
  if (mr) mr.onchange = async (e) => {
    state.sourceMediaRoleFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#src-avail-filter").onchange = async (e) => {
    state.sourceAvailFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#src-search-input").oninput = async (e) => {
    state.sourceSearch = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#btn-src-prev").onclick = async () => {
    if (state.sourcePage > 1) { state.sourcePage--; await loadSourceItems(); renderSources(); }
  };
  $("#btn-src-next").onclick = async () => {
    if (state.sourcePage < resp.totalPages) { state.sourcePage++; await loadSourceItems(); renderSources(); }
  };
  c.querySelectorAll("[data-open-source-work]").forEach((btn) => {
    btn.onclick = () => openSourceItemContent(btn.dataset.openSourceWork);
  });
  const btnDerive = $("#btn-derive-from-source");
  if (btnDerive) {
    btnDerive.onclick = async () => {
      const srcWorkId = btnDerive.dataset.sourceWorkId;
      if (!srcWorkId) return;
      try {
        toast("正在工作区创建独立衍生稿（原目录只读）...");
        const derived = await api("/api/v3/works/derive-from-source", {
          method: "POST",
          body: JSON.stringify({
            sourceWorkId: srcWorkId,
            chapterPath: state.selectedChapterPath || undefined,
          }),
        });
        await refreshWorks();
        state.selectedWorkId = derived.slug || derived.workId;
        state.byoaHandoffWorkId = state.selectedWorkId;
        state.worksSubMode = "editor";
        state.workEditorState = derived.editorState || null;
        state.workEditorDraft = derived.editorState ? derived.editorState.content : "";
        state.workEditorConflict = null;
        state.view = "works";
        render();
        toast("已创建独立衍生稿，原件保持只读");
      } catch (err) {
        toast("创建衍生稿失败：" + (err.message || "未知错误"));
      }
    };
  }
  c.querySelectorAll("[data-open-chapter]").forEach((btn) => {
    btn.onclick = () => openSourceItemContent(state.selectedSourceWorkId, btn.dataset.openChapter);
  });
}


async function loadWorkEditor(workId) {
  try {
    const res = await api("/api/v3/works/" + encodeURIComponent(workId) + "/editor");
    state.workEditorState = res.editor;
    state.workEditorDraft = res.editor ? res.editor.content : "";
    state.workEditorConflict = null;
    if (res.editor && res.editor.paragraphs && res.editor.paragraphs.length > 0 && !state.workEditorSelectedPara) {
      state.workEditorSelectedPara = res.editor.paragraphs[0].paragraphId;
    }
  } catch (err) {
    state.workEditorState = { error: err.message || "无法加载原稿编辑器" };
  }
}

function renderEditorLine(raw) {
  // Show destinations without loading resources or running embedded markup.
  return esc(raw).replace(/!?\\[([^\\]]+)\\]\\(([^)]+)\\)/g, (all, label, target) =>
    '<span style="text-decoration:underline;text-underline-offset:3px;">' + label + '</span> <small style="opacity:.7;overflow-wrap:anywhere;">' + target + '</small>'
  ).replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
}

function renderSafeChannelPreview(content) {
  const nl = String.fromCharCode(10);
  const fenceTicks = String.fromCharCode(96, 96, 96);
  const lines = String(content || "").split(nl);
  const out = [];
  let inCode = false;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const t = raw.trim();
    if (t.startsWith(fenceTicks) || t.startsWith("~~~")) {
      inCode = !inCode;
      out.push('<div style="font-family:monospace;font-size:12px;opacity:0.75;">' + esc(raw) + '</div>');
      continue;
    }
    if (inCode) {
      out.push('<pre style="margin:2px 0;font-size:12px;overflow-x:auto;">' + esc(raw) + '</pre>');
      continue;
    }
    if (t.length > 2 && t[0] === "<" && t[1] >= "A" && t[1] <= "Z") {
      let endIdx = 2;
      while (endIdx < t.length && t[endIdx] !== " " && t[endIdx] !== "/" && t[endIdx] !== ">") endIdx++;
      const tag = t.slice(1, endIdx);
      out.push('<div class="v3-mdx-placeholder"><strong>MDX 静态占位 · &lt;' + esc(tag) + '&gt;</strong>（未执行代码）<pre style="margin:4px 0 0;font-size:11px;white-space:pre-wrap;">' + esc(raw) + '</pre></div>');
      continue;
    }
    const tickRe = new RegExp(String.fromCharCode(96) + "([^" + String.fromCharCode(96) + "]+)" + String.fromCharCode(96), "g");
    const boldRe = /\\*\\*([^*]+)\\*\\*/g;
    const fmtInline = (s) => renderEditorLine(s)
      .replace(tickRe, "<code>$1</code>")
      .replace(boldRe, "<strong>$1</strong>");
    if (t.startsWith("# ")) out.push('<h2 style="margin:10px 0 6px;font-size:18px;">' + fmtInline(cleanTitle(t.slice(2))) + '</h2>');
    else if (t.startsWith("## ")) out.push('<h3 style="margin:12px 0 6px;font-size:15px;">' + fmtInline(cleanTitle(t.slice(3))) + '</h3>');
    else if (t.startsWith("### ")) out.push('<h4 style="margin:10px 0 4px;font-size:14px;">' + fmtInline(cleanTitle(t.slice(4))) + '</h4>');
    else if (t === "---" || t === "***" || t === "___") out.push('<hr />');
    else if (t.startsWith("> ")) out.push('<blockquote>' + fmtInline(t.slice(2).replace(/^[-*]\\s+/, "• ")) + '</blockquote>');
    else if (t.startsWith("- ") || t.startsWith("* ")) out.push('<div class="v3-preview-li">' + fmtInline(t.slice(2)) + '</div>');
    else if (t === "") out.push('<div style="height:6px;"></div>');
    else out.push('<p style="margin:4px 0;">' + fmtInline(raw) + '</p>');
  }
  return out.join("");
}

function renderEditorKbPanel() {
  const activeSrcs = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const ed = state.workEditorState || {};
  const projectSet = new Set();
  const brandSet = new Set();
  if (ed.projectId) projectSet.add(ed.projectId);
  if (state.kbProjectId) projectSet.add(state.kbProjectId);
  if (ed.brandId) brandSet.add(ed.brandId);
  if (state.kbBrandId) brandSet.add(state.kbBrandId);
  activeSrcs.forEach((s) => {
    if (s.projectId) projectSet.add(s.projectId);
    if (s.brandId) brandSet.add(s.brandId);
  });
  const projectOpts = Array.from(projectSet);
  const brandOpts = Array.from(brandSet);
  const res = state.kbResult;
  const hitsHtml = !res
    ? '<div style="font-size:12.5px;color:var(--ink-muted);margin-top:8px;line-height:1.6;">仅在已授权的本地资料范围内检索，支持按权限范围、品牌与版本追溯。</div>'
    : (res.missingEvidence
        ? '<div style="margin-top:8px;padding:8px;border:1px solid var(--warn,#d97706);border-radius:8px;font-size:12px;"><strong>缺证据提示：</strong>' + esc((res.evidenceGaps || []).join("；") || "当前授权范围内未找到可引用的证据。") + '</div>'
        : '') +
      ((res.contradictions && res.contradictions.length > 0)
        ? '<div style="margin-top:6px;padding:8px;border:1px solid var(--danger,#dc2626);border-radius:8px;font-size:12px;"><strong>检测到 ' + res.contradictions.length + ' 处来源表述冲突，请核对版本。</strong></div>'
        : '') +
      (res.hits || []).map((h) =>
        '<div style="margin-top:10px;padding:12px;border:1px solid var(--border);border-radius:8px;font-size:13px;background:var(--surface);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong>' + esc((h.chunk && h.chunk.title) || h.sourceRef.relativePath) + '</strong><span class="v3-source-badge">' + esc(byoaTierLabel(h.chunk && h.chunk.accessTier)) + '</span></div>' +
          '<div style="font-size:12px;color:var(--ink-muted);margin:4px 0 6px;">' + esc(h.sourceRef.relativePath) + (h.sourceRef.lineStart ? ' · 第 ' + h.sourceRef.lineStart + ' 行' : '') + '</div>' +
          '<div style="white-space:pre-wrap;line-height:1.6;color:var(--ink-secondary);">' + esc(((h.chunk && h.chunk.text) || "").slice(0, 220)) + '</div>' +
          '<div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">命中理由：' + esc((h.hitReasons || []).join(" · ")) + '</div>' +
          '<details class="v3-tech-details"><summary>技术详情 ▾</summary><code>' + esc(h.sourceRef.sourceId + ":" + h.sourceRef.relativePath) + (h.sourceRef.lineStart ? ' · L' + h.sourceRef.lineStart : '') + ' · ' + esc((h.chunk && h.chunk.accessTier) || "") + '</code></details>' +
        '</div>'
      ).join("");
  return '<div style="display:flex;flex-direction:column;gap:8px;min-width:0;">' +
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;min-width:0;">' +
      '<input id="ed-kb-query" class="v3-input" style="width:100%;min-width:0;box-sizing:border-box;" placeholder="检索授权资料与产品证据..." value="' + esc(state.kbQuery) + '" />' +
      '<select id="ed-kb-tier" class="v3-select" aria-label="授权层级" style="width:auto;max-width:136px;box-sizing:border-box;">' +
        '<option value="index_only" ' + (state.kbRequiredTier === "index_only" ? "selected" : "") + '>仅检索</option>' +
        '<option value="local_agent" ' + (state.kbRequiredTier === "local_agent" ? "selected" : "") + '>本机助手可用</option>' +
        '<option value="external_service" ' + (state.kbRequiredTier === "external_service" ? "selected" : "") + '>可交外部服务</option>' +
        '<option value="public_quote" ' + (state.kbRequiredTier === "public_quote" ? "selected" : "") + '>可公开引用</option>' +
      '</select>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;min-width:0;">' +
      '<select id="ed-kb-project" class="v3-select" aria-label="项目范围" style="width:100%;min-width:0;box-sizing:border-box;">' +
        '<option value="" ' + (!state.kbProjectId ? "selected" : "") + '>全部项目（不限）</option>' +
        projectOpts.map((p) => '<option value="' + esc(p) + '" ' + (state.kbProjectId === p ? "selected" : "") + '>项目：' + esc(p) + '</option>').join("") +
      '</select>' +
      '<select id="ed-kb-brand" class="v3-select" aria-label="品牌范围" style="width:100%;min-width:0;box-sizing:border-box;">' +
        '<option value="" ' + (!state.kbBrandId ? "selected" : "") + '>全部品牌（不限）</option>' +
        brandOpts.map((b) => '<option value="' + esc(b) + '" ' + (state.kbBrandId === b ? "selected" : "") + '>品牌：' + esc(b) + '</option>').join("") +
      '</select>' +
    '</div>' +
    '<div style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' +
      '<button class="v3-btn" id="btn-ed-kb-rebuild" style="padding:4px 10px;font-size:12px;">重建索引</button>' +
      '<button class="v3-btn" id="btn-ed-kb-search" style="padding:4px 12px;font-size:12px;">检索证据</button>' +
    '</div>' +
    hitsHtml +
  '</div>';
}

function renderEditorHandbooksPanel() {
  const hb = state.handbooksExport;
  if (!hb) {
    return '<div style="font-size:12px;opacity:0.75;">正在加载四本手册（品牌、产品、编辑、排期）...</div>';
  }
  const rules = (hb.handbooks && hb.handbooks.editorial && hb.handbooks.editorial.rules) || [];
  const rulesHtml = rules.length === 0
    ? '<div style="font-size:12px;opacity:0.7;">暂无编辑规则。改稿建议需明确采纳后才会生效。</div>'
    : rules.map((r) =>
        '<div style="padding:8px;border:1px solid var(--border);border-radius:8px;font-size:12px;margin-top:6px;">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(r.title) + '</strong><span class="v3-source-badge">' + esc(r.status + " · v" + r.version) + '</span></div>' +
          '<div style="margin:4px 0;opacity:0.85;">' + esc(r.instruction) + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (r.status !== "adopted" ? '<button class="v3-btn v3-btn-primary" style="padding:2px 8px;font-size:11px;" data-rule-action="adopt" data-rule-id="' + esc(r.ruleId) + '">采纳</button>' : '') +
            (r.status === "adopted" ? '<button class="v3-btn" style="padding:2px 8px;font-size:11px;" data-rule-action="revoke" data-rule-id="' + esc(r.ruleId) + '">撤销</button>' : '') +
            ((r.previousVersions && r.previousVersions.length > 0) ? '<button class="v3-btn" style="padding:2px 8px;font-size:11px;" data-rule-action="rollback" data-rule-id="' + esc(r.ruleId) + '">回滚</button>' : '') +
          '</div>' +
        '</div>'
      ).join("");
  return '<div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
      '<strong>版本化四本手册</strong>' +
      '<button class="v3-btn" id="btn-ed-hb-export" style="padding:3px 8px;font-size:11px;">导出 JSON</button>' +
    '</div>' +
    '<pre style="margin:0;padding:8px;background:var(--surface-2,rgba(0,0,0,0.04));border-radius:8px;white-space:pre-wrap;font-size:11.5px;">' + esc(hb.markdownSummary || "") + '</pre>' +
    '<div style="font-weight:700;margin-top:4px;">编辑规则采纳与回滚</div>' +
    rulesHtml +
  '</div>';
}

function renderWorkUnifiedEditor(work, list) {
  const c = $("#content");
  c.className = "v3-content flush";
  const ed = state.workEditorState;
  if (!ed || (ed.slug !== work.workId && ed.workId !== work.workId && !ed.error)) {
    c.innerHTML = '<div class="v3-empty">正在加载无损原稿编辑器...</div>';
    loadWorkEditor(work.workId).then(() => { if (state.view === "works" && state.worksSubMode === "editor") renderWorkUnifiedEditor(work, list); });
    return;
  }
  if (ed.error) {
    c.innerHTML = '<div class="v3-empty">' + esc(ed.error) + '<div style="margin-top:10px;"><button class="v3-btn" id="btn-ed-back-pack">返回渠道宣发视图</button></div></div>';
    $("#btn-ed-back-pack").onclick = () => { state.worksSubMode = "pack"; render(); };
    return;
  }

  if (state.kbScopeWorkId !== ed.workId) {
    state.kbScopeWorkId = ed.workId;
    state.kbBrandId = ed.brandId || work.brandId || "";
    state.kbProjectId = ed.projectId || work.projectId || "";
    state.kbResult = null;
  }
  const pendingSugs = (ed.suggestions || []).filter((s) => s.status === "pending");
  const conflict = state.workEditorConflict;

  const outlineHtml = (ed.outline || []).length
    ? ed.outline.map((o) =>
        '<button class="v3-outline-item ' + (state.workEditorSelectedPara === o.paragraphId ? "active" : "") + '" data-jump-para="' + esc(o.paragraphId) + '" style="padding-left:' + (8 + (o.level - 1) * 10) + 'px;">' +
          '<span>' + esc(cleanTitle(o.title)) + '</span><span style="opacity:0.6;">L' + o.startLine + '</span>' +
        '</button>'
      ).join("")
    : (ed.paragraphs || []).slice(0, 20).map((p, idx) =>
        '<button class="v3-outline-item ' + (state.workEditorSelectedPara === p.paragraphId ? "active" : "") + '" data-jump-para="' + esc(p.paragraphId) + '">' +
          '<span>段落 ' + (idx + 1) + ' (' + esc(p.kind) + ')</span><span style="opacity:0.6;">L' + p.startLine + '</span>' +
        '</button>'
      ).join("");

  const footnotesHtml = (ed.footnotes || []).length
    ? '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;"><div style="font-size:11px;font-weight:700;opacity:0.75;margin-bottom:4px;">脚注定位 (' + ed.footnotes.length + ')</div>' +
        ed.footnotes.map((f) => '<button class="v3-outline-item" data-jump-para="' + esc(f.paragraphId) + '"><span>' + esc(f.label) + ' ' + esc(f.text.slice(0, 22)) + '</span><span>L' + f.startLine + '</span></button>').join("") +
      '</div>'
    : '';

  const mediaHtml =
    '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">' +
      '<div style="font-size:11px;font-weight:700;opacity:0.75;margin-bottom:6px;">关联影音与素材 (' + (ed.linkedMedia || []).length + ')</div>' +
      ((ed.linkedMedia || []).map((m) =>
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;padding:4px 0;">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + esc(m.relativePath) + '">[' + esc(m.role) + '] ' + esc(m.label || m.relativePath) + (m.missing ? " (缺文件)" : "") + '</span>' +
          '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-unlink-media="' + esc(m.id) + '">解绑</button>' +
        '</div>'
      ).join("") || '<div style="font-size:12px;opacity:0.65;">尚未关联媒体指针</div>') +
      '<div style="display:flex;gap:4px;margin-top:6px;min-width:0;">' +
        '<input id="ed-media-path" class="v3-input" style="flex:1;min-width:0;font-size:12px;padding:4px 6px;" placeholder="如 media/cover.png" />' +
        '<button class="v3-btn" id="btn-ed-link-media" style="flex:0 0 auto;font-size:12px;padding:4px 8px;">关联</button>' +
      '</div>' +
    '</div>';

  const conflictHtml = conflict
    ? '<div class="v3-conflict-banner" id="ed-conflict-banner">' +
        '<div style="font-weight:700;margin-bottom:4px;">外部修改冲突（HTTP 409）</div>' +
        '<div>' + esc(conflict.message) + '</div>' +
        '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ed-reload-disk">载入本地最新</button>' +
          '<button class="v3-btn v3-btn-primary" id="btn-ed-force-save">保留当前并覆盖</button>' +
        '</div>' +
      '</div>'
    : '';

  const sugsHtml = pendingSugs.length
    ? pendingSugs.map((s) =>
        '<div class="v3-suggestion-card" data-sug-id="' + esc(s.id) + '">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">' +
            '<strong>段落建议 · ' + esc(s.reason) + '</strong>' +
            '<span style="opacity:0.65;">' + esc(s.paragraphId) + '</span>' +
          '</div>' +
          '<div class="v3-diff-del">- ' + esc(s.before) + '</div>' +
          '<div class="v3-diff-add">+ ' + esc(s.after) + '</div>' +
          '<div style="display:flex;gap:6px;margin-top:6px;">' +
            '<button class="v3-btn v3-btn-primary" data-apply-sug="' + esc(s.id) + '">接受此段</button>' +
            '<button class="v3-btn" data-reject-sug="' + esc(s.id) + '">退回</button>' +
          '</div>' +
        '</div>'
      ).join("")
    : '<div style="font-size:12px;opacity:0.7;margin-top:8px;">当前暂无待审段落建议。选中大纲段落后可在下方发起按段修改建议。</div>';

  c.innerHTML =
    '<div style="display:flex;flex-direction:column;height:100%;min-height:0;">' +
      '<div class="v3-editor-mobile-tabs">' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "editor" ? "v3-btn-primary" : "") + '" data-ed-mob="editor">原稿</button>' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "preview" ? "v3-btn-primary" : "") + '" data-ed-mob="preview">预览</button>' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "qa" ? "v3-btn-primary" : "") + '" data-ed-mob="qa">质检</button>' +
        '<button class="v3-btn" id="btn-ed-mob-outline">大纲</button>' +
      '</div>' +
      '<div class="v3-editor-shell ' + (state.workEditorOutlineOpen ? "outline-open" : "") + '" data-mobile-tab="' + esc(state.workEditorMobileTab) + '">' +
        '<aside class="v3-editor-pane v3-editor-outline-pane ' + (state.workEditorOutlineOpen ? "drawer-open" : "") + '" aria-label="章节与段落大纲">' +
          '<div class="v3-editor-pane-head">' +
            '<strong style="font-size:13px;">章节与段落</strong>' +
            '<button class="v3-btn v3-btn-ghost" id="btn-close-outline-drawer" style="padding:2px 6px;font-size:11px;">收起</button>' +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            outlineHtml + footnotesHtml + mediaHtml +
          '</div>' +
        '</aside>' +
        '<section class="v3-editor-pane v3-editor-main-pane">' +
          '<div class="v3-editor-pane-head" style="flex-wrap:nowrap;">' +
            '<div style="display:flex;gap:6px;align-items:center;min-width:0;flex:1;overflow:hidden;">' +
              '<button class="v3-btn v3-btn-ghost" id="btn-ed-back-works" style="flex-shrink:0;padding:4px 8px;font-size:12px;">← 作品列表</button>' +
              '<button class="v3-btn" id="btn-toggle-outline-drawer" aria-expanded="' + String(Boolean(state.workEditorOutlineOpen)) + '" style="flex-shrink:0;padding:4px 8px;font-size:12px;">大纲</button>' +
              ((list && list.length > 1)
                ? '<select id="ed-work-switcher" class="v3-select" aria-label="切换作品" style="max-width:170px;min-width:0;font-size:12px;padding:3px 6px;">' +
                    list.map((w) => '<option value="' + esc(w.workId) + '" ' + (w.workId === work.workId ? "selected" : "") + '>' + esc(w.title || w.workId) + '</option>').join("") +
                  '</select>'
                : '<strong style="font-size:14px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + esc(ed.title) + '">' + esc(ed.title) + '</strong>') +
              (ed.derivedFrom ? '<span class="v3-pill" style="flex-shrink:0;" title="衍生自只读原件：' + esc(ed.derivedFrom.chapterPath || ed.derivedFrom.relativePath) + '">只读原件派生</span>' : '<span class="v3-pill" style="flex-shrink:0;">工作区原稿</span>') +
              '<span class="v3-source-badge warn" id="ed-dirty-badge" style="flex-shrink:0;display:' + (state.workEditorDraft !== ed.content ? "inline-flex" : "none") + ';">未保存修改</span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-shrink:0;">' +
              '<button class="v3-btn v3-btn-sm" id="btn-ed-undo" ' + (ed.undoDepth <= 0 ? "disabled" : "") + '>撤销 (' + ed.undoDepth + ')</button>' +
              '<button class="v3-btn v3-btn-sm ' + (state.workEditorDraft !== ed.content ? "v3-btn-primary" : "v3-btn-ghost") + '" id="btn-ed-save" ' + (state.workEditorDraft !== ed.content ? "" : "disabled") + '>' + (state.workEditorDraft !== ed.content ? "保存原稿" : "已保存") + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            conflictHtml +
            '<textarea id="editor-raw-textarea" class="v3-editor-textarea" aria-label="Markdown 原稿编辑区">' + esc(state.workEditorDraft) + '</textarea>' +
            '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">' +
              '<div style="font-size:12px;font-weight:700;">按段审稿建议（' + pendingSugs.length + ' 条待处理）</div>' +
              sugsHtml +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="v3-editor-pane v3-editor-preview-pane">' +
          '<div class="v3-editor-pane-head">' +
            '<div class="v3-ins-tab-group">' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "preview" ? "active" : "") + '" id="btn-ed-rtab-preview">渠道预览</button>' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "kb" ? "active" : "") + '" id="btn-ed-rtab-kb">证据检索</button>' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "handbooks" ? "active" : "") + '" id="btn-ed-rtab-handbooks">四本手册</button>' +
            '</div>' +
            (state.workEditorRightTab === "preview"
              ? '<div class="v3-mode-seg v3-mode-seg-sm">' +
                  '<button class="v3-mode-seg-btn ' + (state.workEditorPreviewWidth === "mobile" ? "active" : "") + '" id="btn-ed-w-mobile">手机</button>' +
                  '<button class="v3-mode-seg-btn ' + (state.workEditorPreviewWidth === "wide" ? "active" : "") + '" id="btn-ed-w-wide">宽栏</button>' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            (state.workEditorRightTab === "preview"
              ? '<div class="v3-preview-frame ' + (state.workEditorPreviewWidth === "mobile" ? "mobile-width" : "") + '">' +
                  renderSafeChannelPreview(state.workEditorDraft) +
                '</div>'
              : state.workEditorRightTab === "kb"
                ? renderEditorKbPanel()
                : renderEditorHandbooksPanel()) +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';

  const ta = $("#editor-raw-textarea");
  if (ta) {
    ta.oninput = (e) => {
      state.workEditorDraft = e.target.value;
      const isDirtyNow = state.workEditorDraft !== ed.content;
      const dirtyBadge = $("#ed-dirty-badge");
      if (dirtyBadge) dirtyBadge.style.display = isDirtyNow ? "inline-flex" : "none";
      const saveBtn = $("#btn-ed-save");
      if (saveBtn) {
        saveBtn.disabled = !isDirtyNow;
        saveBtn.textContent = isDirtyNow ? "保存原稿" : "已保存";
        saveBtn.classList.toggle("v3-btn-primary", isDirtyNow);
        saveBtn.classList.toggle("v3-btn-ghost", !isDirtyNow);
      }
      const pf = c.querySelector(".v3-preview-frame");
      if (pf) pf.innerHTML = renderSafeChannelPreview(state.workEditorDraft);
    };
    ta.onkeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        if ($("#btn-ed-save")) $("#btn-ed-save").click();
      }
    };
  }
  if ($("#btn-ed-back-works")) {
    $("#btn-ed-back-works").onclick = () => {
      if (!confirmDiscardUnsavedDraft()) return;
      state.worksSubMode = "pack";
      render();
    };
  }
  if ($("#ed-work-switcher")) {
    $("#ed-work-switcher").onchange = async (e) => {
      const nextId = e.target.value;
      if (!nextId || nextId === work.workId) return;
      if (!confirmDiscardUnsavedDraft()) {
        e.target.value = work.workId;
        return;
      }
      state.selectedWorkId = nextId;
      state.workEditorState = null;
      await loadWorkEditor(nextId);
      render();
    };
  }
  const openDrawer = (opener) => {
    state.lastFocusId = (opener && opener.id) || "btn-toggle-outline-drawer";
    state.workEditorOutlineOpen = true;
    renderWorkUnifiedEditor(work, list);
    const closeBtn = $("#btn-close-outline-drawer");
    if (closeBtn) { try { closeBtn.focus(); } catch {} }
  };
  const closeDrawer = () => {
    state.workEditorOutlineOpen = false;
    renderWorkUnifiedEditor(work, list);
    const restoreEl = document.getElementById(state.lastFocusId || "btn-toggle-outline-drawer");
    if (restoreEl && typeof restoreEl.focus === "function") {
      try { restoreEl.focus(); } catch {}
    }
  };
  if ($("#btn-toggle-outline-drawer")) $("#btn-toggle-outline-drawer").onclick = (e) => state.workEditorOutlineOpen ? closeDrawer() : openDrawer(e.currentTarget);
  if ($("#btn-ed-mob-outline")) $("#btn-ed-mob-outline").onclick = (e) => state.workEditorOutlineOpen ? closeDrawer() : openDrawer(e.currentTarget);
  if ($("#btn-close-outline-drawer")) $("#btn-close-outline-drawer").onclick = () => closeDrawer();

  c.querySelectorAll("[data-ed-mob]").forEach((btn) => {
    btn.onclick = () => { state.workEditorMobileTab = btn.dataset.edMob; renderWorkUnifiedEditor(work, list); };
  });
  if ($("#btn-ed-w-mobile")) $("#btn-ed-w-mobile").onclick = () => { state.workEditorPreviewWidth = "mobile"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-w-wide")) $("#btn-ed-w-wide").onclick = () => { state.workEditorPreviewWidth = "wide"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-preview")) $("#btn-ed-rtab-preview").onclick = () => { state.workEditorRightTab = "preview"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-kb")) $("#btn-ed-rtab-kb").onclick = () => { state.workEditorRightTab = "kb"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-handbooks")) $("#btn-ed-rtab-handbooks").onclick = async () => {
    state.workEditorRightTab = "handbooks";
    state.handbooksExport = await fetch("/api/v3/handbooks/export").then((x) => x.json()).catch(() => null);
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-kb-rebuild")) $("#btn-ed-kb-rebuild").onclick = async () => {
    await fetch("/api/v3/kb/rebuild", { method: "POST" }).catch(() => null);
    toast("知识库派生索引已重建（未修改任何外部原件）");
  };
  if ($("#ed-kb-project")) $("#ed-kb-project").onchange = (e) => {
    state.kbProjectId = e.target.value || "";
    state.kbResult = null;
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#ed-kb-brand")) $("#ed-kb-brand").onchange = (e) => {
    state.kbBrandId = e.target.value || "";
    state.kbResult = null;
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-kb-search")) $("#btn-ed-kb-search").onclick = async () => {
    state.kbQuery = ($("#ed-kb-query") && $("#ed-kb-query").value) || "";
    state.kbRequiredTier = ($("#ed-kb-tier") && $("#ed-kb-tier").value) || "local_agent";
    state.kbBrandId = ($("#ed-kb-brand") && $("#ed-kb-brand").value) || "";
    state.kbProjectId = ($("#ed-kb-project") && $("#ed-kb-project").value) || "";
    state.kbResult = await fetch("/api/v3/kb/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: state.kbQuery,
        requiredTier: state.kbRequiredTier,
        brandId: state.kbBrandId || undefined,
        projectId: state.kbProjectId || undefined,
      }),
    }).then((x) => x.json()).catch(() => null);
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-hb-export")) $("#btn-ed-hb-export").onclick = () => {
    if (!state.handbooksExport) return;
    const blob = new Blob([JSON.stringify(state.handbooksExport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aimake-handbooks-export.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  c.querySelectorAll("[data-rule-action]").forEach((btn) => {
    btn.onclick = async () => {
      const act = btn.dataset.ruleAction;
      const rid = btn.dataset.ruleId;
      if (!act || !rid) return;
      await fetch("/api/v3/handbooks/editorial/rules/" + encodeURIComponent(rid) + "/" + act, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmedBy: "creator" }),
      }).catch(() => null);
      state.handbooksExport = await fetch("/api/v3/handbooks/export").then((x) => x.json()).catch(() => null);
      renderWorkUnifiedEditor(work, list);
    };
  });

  c.querySelectorAll("[data-jump-para]").forEach((btn) => {
    btn.onclick = () => {
      state.workEditorSelectedPara = btn.dataset.jumpPara;
      const p = (ed.paragraphs || []).find((x) => x.paragraphId === btn.dataset.jumpPara);
      if (p && ta) {
        ta.focus();
        ta.setSelectionRange(p.startOffset, p.endOffset);
      }
      if (state.workEditorOutlineOpen) closeDrawer();
    };
  });

  const doSave = async (forceOverwrite) => {
    const res = await fetch("/api/v3/works/" + encodeURIComponent(ed.workId) + "/save", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: state.workEditorDraft,
        expectedBaseHash: (forceOverwrite && state.workEditorConflict?.diskHash) || ed.diskHash,
        forceOverwrite: Boolean(forceOverwrite),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.conflict) {
      state.workEditorConflict = data.conflict;
      renderWorkUnifiedEditor(work, list);
      toast("检测到外部修改冲突，已阻止覆盖");
      return;
    }
    if (!res.ok) {
      toast("保存失败：" + (data.error || res.status));
      return;
    }
    state.workEditorState = data.editor;
    state.workEditorDraft = data.editor.content;
    state.workEditorConflict = null;
    renderWorkUnifiedEditor(work, list);
    toast("已无损保存原稿");
  };
  if ($("#btn-ed-save")) $("#btn-ed-save").onclick = () => doSave(false);
  if ($("#btn-ed-force-save")) $("#btn-ed-force-save").onclick = () => doSave(true);
  if ($("#btn-ed-reload-disk")) $("#btn-ed-reload-disk").onclick = async () => { await loadWorkEditor(ed.workId); renderWorkUnifiedEditor(work, list); toast("已载入本地最新原稿"); };
  if ($("#btn-ed-undo")) $("#btn-ed-undo").onclick = async () => {
    if (state.workEditorDraft !== ed.content) return toast("请先保存当前修改，再撤销已保存的版本");
    let u;
    try {
      u = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/undo", { method: "POST", body: JSON.stringify({ expectedBaseHash: ed.diskHash }) });
    } catch (err) {
      toast(err.message || "撤销失败，请先核对原稿");
      return;
    }
    state.workEditorState = u.state;
    state.workEditorDraft = u.state.content;
    state.workEditorConflict = null;
    renderWorkUnifiedEditor(work, list);
    toast(u.undone ? "已撤销上一次修改" : "没有可撤销的记录");
  };

  c.querySelectorAll("[data-apply-sug]").forEach((btn) => {
    btn.onclick = async () => {
      if (state.workEditorDraft !== ed.content) return toast("请先保存当前修改，再接受建议");
      const sugId = btn.dataset.applySug;
      const res = await fetch("/api/v3/works/" + encodeURIComponent(ed.workId) + "/suggestions/" + encodeURIComponent(sugId) + "/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedBaseHash: ed.diskHash }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.conflict) {
        state.workEditorConflict = data.conflict;
        renderWorkUnifiedEditor(work, list);
        toast("原稿已变更，建议无法直接套用");
        return;
      }
      state.workEditorState = data.editor;
      state.workEditorDraft = data.editor.content;
      renderWorkUnifiedEditor(work, list);
      toast("已按段接受建议");
    };
  });
  c.querySelectorAll("[data-reject-sug]").forEach((btn) => {
    btn.onclick = async () => {
      const sugId = btn.dataset.rejectSug;
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/suggestions/" + encodeURIComponent(sugId) + "/reject", { method: "POST", body: "{}" });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已退回该段建议");
    };
  });
  if ($("#btn-ed-link-media")) {
    $("#btn-ed-link-media").onclick = async () => {
      const p = ($("#ed-media-path") ? $("#ed-media-path").value : "").trim();
      if (!p) return;
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/media/link", {
        method: "POST",
        body: JSON.stringify({ relativePath: p, role: "preview" }),
      });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已关联媒体指针");
    };
  }
  c.querySelectorAll("[data-unlink-media]").forEach((btn) => {
    btn.onclick = async () => {
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/media/" + encodeURIComponent(btn.dataset.unlinkMedia), { method: "DELETE" });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已解绑媒体指针");
    };
  });
}
`;
