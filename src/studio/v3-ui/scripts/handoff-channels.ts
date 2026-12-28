// BYOA Handoff preflight & multi-channel adaptation workbench
export const V3_SCRIPT_HANDOFF_CHANNELS = `async function byoaFetch(url, opts) {
  const res = await fetch(url, {
    headers: { "content-type": "application/json" },
    ...(opts || {}),
  });
  const data = await res.json().catch(() => ({}));
  const errMsg = (data && data.error && typeof data.error === "object" ? data.error.message : data && data.error) || (data && data.message) || ("HTTP " + res.status);
  return { ok: res.ok, status: res.status, data, errMsg };
}

function byoaTierLabel(tier) {
  if (tier === "index_only") return "仅检索";
  if (tier === "local_agent") return "本机助手可用";
  if (tier === "external_service") return "可交外部服务";
  if (tier === "public_quote") return "可公开引用";
  return tier || "未指定";
}

function byoaChannelLabel(ch) {
  const k = String(ch || "").toLowerCase();
  if (k === "wechat" || k === "wechat_mp") return "微信公众号";
  if (k === "xhs" || k === "xiaohongshu") return "小红书";
  if (k === "x" || k === "twitter") return "X";
  if (k === "zhihu") return "知乎";
  if (k === "jike") return "即刻";
  if (k === "douyin" || k === "dy") return "抖音";
  if (k === "bilibili" || k === "bili") return "B 站";
  if (k === "juejin") return "稀土掘金";
  if (k === "youtube" || k === "yt") return "YouTube";
  if (k === "devto") return "Dev.to";
  if (k === "bluesky" || k === "bsky") return "Bluesky";
  if (k === "linkedin") return "LinkedIn";
  return ch || "未知渠道";
}

function byoaAuditFlagLabel(val, trueLabel, falseLabel) {
  if (val === true) return trueLabel;
  if (val === false) return falseLabel;
  return "未核实（未全仓审计）";
}

function getSelectedByoaChannels() {
  return String(state.byoaHandoffChannels || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function resolveWorkScopeDefaults(activeWork) {
  if (!activeWork) return { projectId: "", brandId: "" };
  const mounted = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const matchedSrc = activeWork.sourceId ? mounted.find((s) => s.sourceId === activeWork.sourceId) : null;
  const projectId = activeWork.projectId || activeWork.productId || (matchedSrc && matchedSrc.projectId) || "";
  const brandId = activeWork.brandId || (matchedSrc && matchedSrc.brandId) || "";
  return { projectId, brandId };
}

function syncByoaSelectionFromWorks() {
  const works = state.works || [];
  if (works.length === 0) {
    state.byoaHandoffWorkId = "";
    state.byoaLastSyncedWorkId = "";
    if (!state.byoaManualScopeOverride) {
      state.byoaHandoffProjectId = "";
      state.byoaHandoffBrandId = "";
    }
    return;
  }
  const existsByoa = state.byoaHandoffWorkId && works.some((w) => w.workId === state.byoaHandoffWorkId);
  if (!existsByoa) {
    const existsSel = state.selectedWorkId && works.some((w) => w.workId === state.selectedWorkId);
    state.byoaHandoffWorkId = existsSel ? state.selectedWorkId : (works[0].workId || "");
  }
  const activeWork = works.find((w) => w.workId === state.byoaHandoffWorkId);
  const workChanged = state.byoaLastSyncedWorkId !== state.byoaHandoffWorkId;
  if (workChanged) {
    state.byoaLastSyncedWorkId = state.byoaHandoffWorkId;
    state.byoaManualScopeOverride = false;
    const defaults = resolveWorkScopeDefaults(activeWork);
    state.byoaHandoffProjectId = defaults.projectId;
    state.byoaHandoffBrandId = defaults.brandId;
  } else if (!state.byoaManualScopeOverride && activeWork) {
    const defaults = resolveWorkScopeDefaults(activeWork);
    state.byoaHandoffProjectId = defaults.projectId;
    state.byoaHandoffBrandId = defaults.brandId;
  }
}

async function refreshByoaHandoff() {
  const [jobsRes, skillsRes] = await Promise.all([
    byoaFetch("/api/v3/byoa/jobs").catch(() => ({ ok: false, data: { data: [] } })),
    byoaFetch("/api/v3/byoa/skills").catch(() => ({ ok: false, data: null })),
  ]);
  state.byoaJobs = jobsRes.ok && Array.isArray(jobsRes.data && jobsRes.data.data) ? jobsRes.data.data : [];
  state.byoaSkillsCatalog = skillsRes.ok && skillsRes.data && skillsRes.data.ok ? skillsRes.data : null;
  syncByoaSelectionFromWorks();
}

function byoaStatusClass(st) {
  if (st === "completed") return "is-done";
  if (st === "proposed") return "is-review";
  if (st === "disconnected" || st === "awaiting_human" || st === "unknown_outcome" || st === "failed") return "is-warn";
  return "";
}

function renderHandoff() {
  const c = $("#content");
  if (!c) return;
  syncByoaSelectionFromWorks();

  const catalog = state.byoaSkillsCatalog || { actions: [], skills: [], externalCandidates: [] };
  const actions = catalog.actions || [];
  const authoredSkills = catalog.skills || [];
  const externalCandidates = catalog.externalCandidates || [];
  const works = state.works || [];
  const jobs = state.byoaJobs || [];
  const mounted = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const selectedChannels = getSelectedByoaChannels();

  const projectSet = new Set();
  const brandSet = new Set();
  for (const w of works) {
    if (w.projectId) projectSet.add(w.projectId);
    if (w.brandId) brandSet.add(w.brandId);
  }
  for (const s of mounted) {
    if (s.projectId) projectSet.add(s.projectId);
    if (s.brandId) brandSet.add(s.brandId);
  }
  for (const p of (state.brands && state.brands.products) || []) {
    if (p.id) brandSet.add(p.id);
  }
  if (state.byoaHandoffProjectId) projectSet.add(state.byoaHandoffProjectId);
  if (state.byoaHandoffBrandId) brandSet.add(state.byoaHandoffBrandId);

  const projectOptionsHtml =
    '<option value="" ' + (!state.byoaHandoffProjectId ? "selected" : "") + '>自动跟随当前作品</option>' +
    Array.from(projectSet).map((pid) =>
      '<option value="' + esc(pid) + '" ' + (state.byoaHandoffProjectId === pid ? "selected" : "") + '>' + esc(pid) + '</option>'
    ).join("");

  const brandOptionsHtml =
    '<option value="" ' + (!state.byoaHandoffBrandId ? "selected" : "") + '>自动跟随当前作品</option>' +
    Array.from(brandSet).map((bid) => {
      const prod = ((state.brands && state.brands.products) || []).find((p) => p.id === bid);
      return '<option value="' + esc(bid) + '" ' + (state.byoaHandoffBrandId === bid ? "selected" : "") + '>' + esc(prod ? prod.name : bid) + '</option>';
    }).join("");

  const channelDefs = [
    { id: "wechat", label: "微信公众号" },
    { id: "xhs", label: "小红书" },
    { id: "x", label: "X" },
    { id: "zhihu", label: "知乎" },
  ];
  const channelsHtml = channelDefs.map((ch) =>
    '<label class="v3-handoff-check-pill">' +
      '<input type="checkbox" data-byoa-channel="' + esc(ch.id) + '" ' + (selectedChannels.includes(ch.id) ? "checked" : "") + ' />' +
      '<span>' + esc(ch.label) + '</span>' +
    '</label>'
  ).join("");

  const actionChipsHtml = actions.map((a) =>
    '<button class="v3-handoff-action-chip ' + (state.byoaSelectedAction === a.actionId ? "active" : "") + '" data-byoa-action="' + esc(a.actionId) + '" title="' + esc(a.description || "") + '">' +
      '<span>' + esc(a.label) + '</span>' +
    '</button>'
  ).join("");

  const workOptionsHtml = works.length === 0
    ? '<option value="">暂无作品（请先在资料库派生或创建作品）</option>'
    : works.map((w) =>
        '<option value="' + esc(w.workId) + '" ' + (state.byoaHandoffWorkId === w.workId ? "selected" : "") + '>' +
          esc(w.title || w.workId) +
        '</option>'
      ).join("");

  const brief = state.byoaLastBrief;
  const briefHtml = brief
    ? '<div class="v3-handoff-audit-row">' +
        '<div><strong>证据简报已生成：</strong>可用事实 ' + (brief.usableFacts ? brief.usableFacts.length : 0) + ' 条，内部背景 ' + (brief.internalBackground ? brief.internalBackground.length : 0) + ' 条，缺少授权 ' + (brief.missingAuthorization ? brief.missingAuthorization.length : 0) + ' 项。</div>' +
        (brief.blockingConflicts && brief.blockingConflicts.length > 0
          ? '<div style="color:var(--warn);margin-top:4px;">阻断提示：' + esc(brief.blockingConflicts.join("；")) + '</div>'
          : '<div style="color:var(--live);margin-top:4px;">当前授权范围校验通过，可进入交接与待审改编。</div>') +
        (brief.missingAuthorization && brief.missingAuthorization.length > 0
          ? '<div style="margin-top:4px;">未纳入来源：' + brief.missingAuthorization.map((m) => esc(m.label + "（当前：" + byoaTierLabel(m.actualTier) + "，需要：" + byoaTierLabel(m.requiredTier) + "）")).join("、") + '</div>'
          : '') +
      '</div>'
    : '';

  const jobsHtml = jobs.length === 0
    ? '<div class="v3-handoff-audit-row">当前工作区还没有交接任务。你可以确认作品后，点击左侧「创建交接任务」发起离线交接或交给 Gemini。</div>'
    : jobs.map((job) => {
        const isSel = state.byoaSelectedJobId === job.jobId;
        const outputsHtml = (job.outputs || []).map((out) =>
          '<div class="v3-handoff-btn-row" style="align-items:center;margin-top:4px;">' +
            '<span class="v3-meta-inline">待审稿：' + esc(byoaChannelLabel(out.channel)) + '（' + (out.status === "accepted" ? "已采纳" : "待审阅") + '）</span>' +
            '<button class="v3-btn" data-byoa-diff="' + esc(out.editionId) + '" data-byoa-job="' + esc(job.jobId) + '">查看差异</button>' +
            (out.status !== "accepted"
              ? '<button class="v3-btn v3-btn-primary" data-byoa-accept="' + esc(out.editionId) + '" data-byoa-job="' + esc(job.jobId) + '" data-byoa-rev="' + esc(job.baseRev || "") + '">按版本采纳</button>'
              : '') +
          '</div>'
        ).join("");
        const modeLabel = job.handoffMode === "external_gemini" ? "交给 Gemini（需可交外部服务授权）" : "离线文件交接（本机）";
        return '<div class="v3-handoff-job-item ' + (isSel ? "selected" : "") + '">' +
          '<div class="v3-handoff-job-top">' +
            '<strong>' + esc(job.title || job.jobId) + '</strong>' +
            '<span class="v3-handoff-status-pill ' + byoaStatusClass(job.state) + '">' + esc(job.stateLabel || job.state) + '</span>' +
          '</div>' +
          '<div class="v3-handoff-card-sub">' +
            esc(modeLabel) +
            (job.legacyCompatible ? ' · 兼容旧版任务' : '') +
            (!job.grantValid ? ' · 授权已失效' : '') +
          '</div>' +
          (!job.grantValid && job.grantIssues && job.grantIssues.length > 0
            ? '<div style="font-size:12px;color:var(--warn);">授权提示：' + esc(job.grantIssues.join("；")) + '</div>'
            : '') +
          '<div class="v3-handoff-btn-row">' +
            '<button class="v3-btn" data-byoa-copy="' + esc(job.jobId) + '">复制交接指令</button>' +
            (job.grantValid && job.state !== "completed" && job.state !== "unknown_outcome"
              ? '<button class="v3-btn" data-byoa-adapt="' + esc(job.jobId) + '">生成待审稿</button>'
              : '') +
            (job.state === "disconnected" || job.state === "awaiting_human" || job.state === "pending_pickup"
              ? '<button class="v3-btn" data-byoa-resume="' + esc(job.jobId) + '">继续恢复</button>'
              : '') +
            (job.state === "unknown_outcome"
              ? '<button class="v3-btn" data-byoa-resolve="confirmed_not_sent" data-byoa-job="' + esc(job.jobId) + '">确认未发出并重做</button>' +
                '<button class="v3-btn" data-byoa-resolve="confirmed_remote" data-byoa-job="' + esc(job.jobId) + '">确认已生效</button>'
              : '') +
          '</div>' +
          outputsHtml +
          '<details class="v3-handoff-details">' +
            '<summary>技术详情与恢复命令</summary>' +
            '<pre class="v3-handoff-tech-pre">' +
              esc(
                "jobId: " + job.jobId +
                (job.workId ? "\\nworkId: " + job.workId : "") +
                (job.baseRev ? "\\nbaseRev: " + job.baseRev : "") +
                (job.projectId ? "\\nprojectId: " + job.projectId : "") +
                (job.brandId ? "\\nbrandId: " + job.brandId : "") +
                (job.requiredTier ? "\\nrequiredTier: " + job.requiredTier : "") +
                "\\njobDir: " + (job.jobDir || "") +
                "\\n恢复命令: " + (job.recoveryCommand || "")
              ) +
            '</pre>' +
          '</details>' +
        '</div>';
      }).join("");

  const diff = state.byoaDiffData;
  const diffHtml = diff
    ? '<div class="v3-handoff-diff-box">' +
        '<div class="v3-handoff-card-head">' +
          '<h3 class="v3-handoff-card-title">待审稿差异预览（' + esc(byoaChannelLabel(diff.channel)) + '）</h3>' +
          '<button class="v3-btn v3-btn-ghost" id="btn-close-byoa-diff">关闭</button>' +
        '</div>' +
        '<div class="v3-handoff-card-sub">' +
          '新增 ' + diff.addedLines + ' 行 · 删除 ' + diff.removedLines + ' 行 · ' +
          (diff.baseRevMatch ? '版本一致' : '版本已变化（存在冲突）') + ' · ' +
          (diff.grantValid ? '授权有效' : '授权已撤销') +
        '</div>' +
        (diff.blockReasons && diff.blockReasons.length > 0
          ? '<div style="font-size:12px;color:var(--warn);">采纳拦截：' + esc(diff.blockReasons.join("；")) + '</div>'
          : '') +
        '<pre class="v3-handoff-tech-pre">' +
          (diff.previewLines || []).slice(0, 60).map((ln) => esc((ln.kind === "add" ? "+ " : ln.kind === "remove" ? "- " : "  ") + ln.text)).join("\\n") +
        '</pre>' +
      '</div>'
    : '';

  const skillsHtml = authoredSkills.map((s) =>
    '<div class="v3-handoff-skill-card">' +
      '<div class="v3-handoff-job-top">' +
        '<strong>' + esc(s.title) + '</strong>' +
        '<span class="v3-handoff-status-pill ' + (s.installed ? (s.locallyModified ? "is-warn" : "is-done") : "") + '">' +
          (s.installed ? (s.locallyModified ? "已装入（本地已改动）" : "已装入工作区") : "未安装") +
        '</span>' +
      '</div>' +
      '<div class="v3-handoff-card-sub">' + esc(s.summary) + '</div>' +
      '<div class="v3-handoff-btn-row">' +
        (!s.installed
          ? '<button class="v3-btn" data-byoa-install="' + esc(s.id) + '">装入当前工作区</button>'
          : (s.locallyModified
              ? '<button class="v3-btn" data-byoa-install-force="' + esc(s.id) + '">覆盖本地改动并同步</button>'
              : '<button class="v3-btn" data-byoa-install="' + esc(s.id) + '">重新校验安装</button>')) +
      '</div>' +
      '<details class="v3-handoff-details">' +
        '<summary>技能路径与校验信息</summary>' +
        '<pre class="v3-handoff-tech-pre">' +
          esc(
            "skillId: " + s.id +
            "\\nversion: " + s.version +
            "\\nlicense: " + s.license +
            "\\npermissions: " + (s.permissions || []).join(", ") +
            (s.installedTargets && s.installedTargets.length > 0 ? "\\ninstalledTargets: " + s.installedTargets.join(", ") : "\\n目标目录: <workspace>/.agents/skills/" + s.id) +
            (s.installedSha256 ? "\\nsha256: " + s.installedSha256 : "")
          ) +
        '</pre>' +
      '</details>' +
    '</div>'
  ).join("");

  const evalPkt = state.byoaLastEvalPacket;
  const evalHtml = evalPkt
    ? '<div class="v3-handoff-audit-row">' +
        '<strong>已生成同题隔离评测样例：</strong>' + esc(evalPkt.evalDir) + '（状态：未做外部模型盲测，未执行任何外部脚本）' +
      '</div>'
    : '';

  const externalAuditHtml = externalCandidates.map((c) => {
    const st = c.staticAudit || {};
    return '<div class="v3-handoff-audit-row">' +
      '<div><strong>' + esc(c.name) + '</strong> · 许可：' + esc(c.license) + '</div>' +
      '<div>静态审查范围：仅具体技能级 · 脚本：' + esc(byoaAuditFlagLabel(st.containsScripts, "已见脚本（默认禁用）", "未见脚本")) + ' · 联网：' + esc(byoaAuditFlagLabel(st.requiresNetwork, "需联网", "无需联网")) + '</div>' +
      '<div>对照评测：<strong>未做外部模型盲测（不伪造外网跑分）</strong> · ' + esc((c.comparisonRubric && c.comparisonRubric.honestNote) || "") + '</div>' +
    '</div>';
  }).join("");

  c.innerHTML =
    '<div class="v3-handoff-wrap">' +
      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">常用创作动作</h2>' +
          '<span class="v3-meta-inline">点选动作即可带入对应能力，所有产出先进入待审提议区</span>' +
        '</div>' +
        '<div class="v3-handoff-actions-bar">' + actionChipsHtml + '</div>' +
      '</div>' +

      '<div class="v3-handoff-grid">' +
        '<div class="v3-handoff-card">' +
          '<div class="v3-handoff-card-head">' +
            '<h2 class="v3-handoff-card-title">发起交接与证据简报</h2>' +
          '</div>' +
          '<p class="v3-handoff-card-sub">离线文件交接可用「本机助手可用」来源；交给外部 Gemini 必须具备「可交外部服务」或「可公开引用」授权，「仅检索」来源始终排除。</p>' +
          '<div class="v3-handoff-form-row">' +
            '<div class="v3-field">' +
              '<label>选择作品</label>' +
              '<select class="v3-select" id="byoa-work-select">' + workOptionsHtml + '</select>' +
            '</div>' +
            '<div class="v3-field">' +
              '<label>交接方式</label>' +
              '<select class="v3-select" id="byoa-mode-select">' +
                '<option value="offline_file" ' + (state.byoaHandoffMode === "offline_file" ? "selected" : "") + '>离线文件交接（本机）</option>' +
                '<option value="external_gemini" ' + (state.byoaHandoffMode === "external_gemini" ? "selected" : "") + '>交给 Gemini（需可交外部服务授权）</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="v3-handoff-form-row">' +
            '<div class="v3-field">' +
              '<label>项目范围</label>' +
              '<select class="v3-select" id="byoa-project-select">' + projectOptionsHtml + '</select>' +
            '</div>' +
            '<div class="v3-field">' +
              '<label>品牌范围</label>' +
              '<select class="v3-select" id="byoa-brand-select">' + brandOptionsHtml + '</select>' +
            '</div>' +
          '</div>' +
          '<div class="v3-field">' +
            '<label>目标渠道</label>' +
            '<div class="v3-handoff-check-row">' + channelsHtml + '</div>' +
          '</div>' +
          '<div class="v3-handoff-btn-row">' +
            '<button class="v3-btn" id="btn-byoa-build-brief">生成证据简报</button>' +
            '<button class="v3-btn v3-btn-primary" id="btn-byoa-create-handoff">创建交接任务</button>' +
          '</div>' +
          briefHtml +
          diffHtml +
        '</div>' +

        '<div class="v3-handoff-card">' +
          '<div class="v3-handoff-card-head">' +
            '<h2 class="v3-handoff-card-title">交接任务与断点恢复</h2>' +
            '<span class="v3-meta-inline tabular">' + jobs.length + ' 项</span>' +
          '</div>' +
          '<p class="v3-handoff-card-sub">复制交接指令不会伪造“执行中”状态，任务仍保持“待领取”直到实际领取；重启后可跳过已完成步骤并保留部分结果。</p>' +
          '<div class="v3-handoff-job-list">' + jobsHtml + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">工作区按需技能（仅装入当前工作区）</h2>' +
          '<span class="v3-meta-inline">锁定于工作区技能锁文件 · 绝不写入用户主目录</span>' +
        '</div>' +
        '<div class="v3-handoff-skills-grid">' + skillsHtml + '</div>' +
      '</div>' +

      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">外部候选许可核查与能力边界</h2>' +
          '<button class="v3-btn" id="btn-byoa-gen-eval">生成同题隔离评测样例</button>' +
        '</div>' +
        '<div class="v3-handoff-audit-list">' +
          evalHtml +
          externalAuditHtml +
          '<div class="v3-handoff-audit-row">' +
            '<strong>当前阶段能力边界（如实说明）：</strong>本阶段（BYOA E）未包含自动外发渠道发布、真实平台账号登录及自动化数据抓取（属后续阶段 F/G）；未安装或运行任何外部候选脚本，也未做外部模型盲测。' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.querySelectorAll("[data-byoa-action]").forEach((btn) => {
    btn.onclick = () => {
      state.byoaSelectedAction = btn.dataset.byoaAction;
      renderHandoff();
    };
  });

  const readCurrentScope = () => ({
    workId: ($("#byoa-work-select") ? $("#byoa-work-select").value : "") || state.byoaHandoffWorkId || state.selectedWorkId || (works[0] ? works[0].workId : ""),
    projectId: ($("#byoa-project-select") ? $("#byoa-project-select").value : state.byoaHandoffProjectId) || undefined,
    brandId: ($("#byoa-brand-select") ? $("#byoa-brand-select").value : state.byoaHandoffBrandId) || undefined,
  });

  if ($("#byoa-work-select")) {
    $("#byoa-work-select").onchange = (e) => {
      state.byoaHandoffWorkId = e.target.value;
      state.byoaLastSyncedWorkId = state.byoaHandoffWorkId;
      state.byoaManualScopeOverride = false;
      const w = works.find((x) => x.workId === state.byoaHandoffWorkId);
      const defaults = resolveWorkScopeDefaults(w);
      state.byoaHandoffProjectId = defaults.projectId;
      state.byoaHandoffBrandId = defaults.brandId;
      renderHandoff();
    };
  }
  if ($("#byoa-mode-select")) {
    $("#byoa-mode-select").onchange = (e) => { state.byoaHandoffMode = e.target.value; };
  }
  if ($("#byoa-project-select")) {
    $("#byoa-project-select").onchange = (e) => {
      state.byoaHandoffProjectId = e.target.value;
      state.byoaManualScopeOverride = true;
    };
  }
  if ($("#byoa-brand-select")) {
    $("#byoa-brand-select").onchange = (e) => {
      state.byoaHandoffBrandId = e.target.value;
      state.byoaManualScopeOverride = true;
    };
  }
  document.querySelectorAll("[data-byoa-channel]").forEach((chk) => {
    chk.onchange = () => {
      const checked = Array.from(document.querySelectorAll("[data-byoa-channel]"))
        .filter((el) => el.checked)
        .map((el) => el.dataset.byoaChannel);
      state.byoaHandoffChannels = checked.join(",");
    };
  });

  if ($("#btn-byoa-build-brief")) {
    $("#btn-byoa-build-brief").onclick = async () => {
      const sc = readCurrentScope();
      if (!sc.workId) { toast("请先选择作品"); return; }
      state.byoaHandoffWorkId = sc.workId;
      const res = await byoaFetch("/api/v3/byoa/brief", {
        method: "POST",
        body: JSON.stringify({
          workId: sc.workId,
          handoffMode: state.byoaHandoffMode,
          projectId: sc.projectId,
          brandId: sc.brandId,
        }),
      });
      if (!res.ok) { toast("生成简报被拦截：" + res.errMsg); return; }
      state.byoaLastBrief = res.data && res.data.data ? res.data.data : null;
      toast("证据简报已生成");
      renderHandoff();
    };
  }

  if ($("#btn-byoa-create-handoff")) {
    $("#btn-byoa-create-handoff").onclick = async () => {
      const sc = readCurrentScope();
      if (!sc.workId) { toast("请先选择作品"); return; }
      const chs = getSelectedByoaChannels();
      if (chs.length === 0) { toast("请至少勾选一个目标渠道"); return; }
      state.byoaHandoffWorkId = sc.workId;
      const act = actions.find((a) => a.actionId === state.byoaSelectedAction);
      const res = await byoaFetch("/api/v3/byoa/handoff", {
        method: "POST",
        body: JSON.stringify({
          workId: sc.workId,
          handoffMode: state.byoaHandoffMode,
          skillId: act ? act.skillId : undefined,
          channels: chs,
          projectId: sc.projectId,
          brandId: sc.brandId,
        }),
      });
      if (!res.ok) { toast("创建交接失败：" + res.errMsg); return; }
      state.byoaSelectedJobId = res.data && res.data.data ? res.data.data.jobId : "";
      await refreshByoaHandoff();
      toast("已创建交接任务（当前状态：待领取）");
      render();
    };
  }

  if ($("#btn-byoa-gen-eval")) {
    $("#btn-byoa-gen-eval").onclick = async () => {
      const res = await byoaFetch("/api/v3/byoa/skills/eval", { method: "POST", body: JSON.stringify({}) });
      if (!res.ok) { toast("生成评测样例失败：" + res.errMsg); return; }
      state.byoaLastEvalPacket = res.data;
      toast("已生成同题隔离评测样例（未做外部模型盲测）");
      renderHandoff();
    };
  }

  if ($("#btn-close-byoa-diff")) {
    $("#btn-close-byoa-diff").onclick = () => {
      state.byoaDiffData = null;
      renderHandoff();
    };
  }

  document.querySelectorAll("[data-byoa-copy]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaCopy;
      const job = jobs.find((j) => j.jobId === jobId);
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/copy", {
        method: "POST",
        body: JSON.stringify({ actor: "studio-ui" }),
      });
      if (!res.ok) { toast("记录复制失败：" + res.errMsg); return; }
      const cmd = (job && job.recoveryCommand) || ("aimake job inspect " + jobId);
      navigator.clipboard?.writeText(cmd).catch(() => {});
      await refreshByoaHandoff();
      toast("已复制交接指令（任务仍保持待领取）");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-adapt]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaAdapt;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/adapt", {
        method: "POST",
        body: JSON.stringify({ ownerId: "studio-local-worker" }),
      });
      if (!res.ok) { toast("生成待审稿失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已生成渠道待审稿，请查看差异后采纳");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-resume]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaResume;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/resume", {
        method: "POST",
        body: JSON.stringify({ checkExisting: true, ownerId: "studio-resume-worker" }),
      });
      if (!res.ok) { toast("恢复任务失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已按断点恢复任务");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-resolve]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaJob;
      const resolution = btn.dataset.byoaResolve;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/resolve", {
        method: "POST",
        body: JSON.stringify({ resolution, note: "创作者在交接台确认处理方式" }),
      });
      if (!res.ok) { toast("处理未知结果失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已更新任务核对结果");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-diff]").forEach((btn) => {
    btn.onclick = async () => {
      const editionId = btn.dataset.byoaDiff;
      const jobId = btn.dataset.byoaJob;
      const res = await byoaFetch("/api/v3/byoa/editions/" + encodeURIComponent(editionId) + "/diff?jobId=" + encodeURIComponent(jobId));
      if (!res.ok) { toast("读取差异失败：" + res.errMsg); return; }
      state.byoaDiffData = res.data && res.data.data ? res.data.data : null;
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-accept]").forEach((btn) => {
    btn.onclick = async () => {
      const editionId = btn.dataset.byoaAccept;
      const jobId = btn.dataset.byoaJob;
      const ifMatchRev = btn.dataset.byoaRev;
      const res = await byoaFetch("/api/v3/byoa/editions/" + encodeURIComponent(editionId) + "/accept", {
        method: "POST",
        body: JSON.stringify({ jobId, ifMatchRev }),
      });
      if (!res.ok) { toast("采纳被拦截：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已通过版本校验并采纳到工作区");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-install]").forEach((btn) => {
    btn.onclick = async () => {
      const skillId = btn.dataset.byoaInstall;
      const res = await byoaFetch("/api/v3/byoa/skills/install", {
        method: "POST",
        body: JSON.stringify({ skillId }),
      });
      if (!res.ok) { toast("安装提示：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已装入当前工作区：" + skillId);
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-install-force]").forEach((btn) => {
    btn.onclick = async () => {
      const skillId = btn.dataset.byoaInstallForce;
      if (!(await v3Dialog({ title: "覆盖本地技能改动", message: "检测到该技能在工作区内有本地改动，确认覆盖并重新锁定吗？", okText: "覆盖同步", danger: true }))) return;
      const res = await byoaFetch("/api/v3/byoa/skills/install", {
        method: "POST",
        body: JSON.stringify({ skillId, overwriteLocalChanges: true }),
      });
      if (!res.ok) { toast("同步失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已覆盖同步并更新技能锁文件");
      renderHandoff();
    };
  });
}


let byoaChRefreshSeq = 0;

async function refreshByoaChannels(syncCalendar = true) {
  const seq = ++byoaChRefreshSeq;
  try {
    const [res] = await Promise.all([
      api("/api/v3/byoa/channels"),
      syncCalendar !== false ? refreshCalendarAndTimeline() : Promise.resolve(),
    ]);
    if (seq !== byoaChRefreshSeq) return;
    if (res && res.ok) {
      state.channelEditions = Array.isArray(res.editions) ? res.editions : [];
      state.channelCapabilities = Array.isArray(res.capabilities) ? res.capabilities : [];
      state.channelAvailableEJobs = Array.isArray(res.availableEJobs) ? res.availableEJobs : [];
      state.channelCalendarSlots = Array.isArray(res.calendarSlots) ? res.calendarSlots : [];
      state.channelTimeline = Array.isArray(res.timeline) ? res.timeline : [];
      state.channelSandboxReceipts = Array.isArray(res.sandboxReceipts) ? res.sandboxReceipts : [];
      if (!state.channelFormDrafts) state.channelFormDrafts = {};
      if (!state.channelSelectedEditionId && state.channelEditions.length > 0) {
        state.channelSelectedEditionId = state.channelEditions[0].editionId;
      }
      renderRail();
      if (state.channelSelectedEditionId) {
        const prev = await api("/api/v3/byoa/channels/preview", {
          method: "POST",
          body: JSON.stringify({ editionId: state.channelSelectedEditionId }),
        }).catch(() => null);
        if (seq !== byoaChRefreshSeq) return;
        state.channelPreviewData = prev && prev.ok ? prev.preview : null;
      } else {
        state.channelPreviewData = null;
      }
      renderRail();
      renderTopbar();
    }
  } catch (e) {
    if (seq !== byoaChRefreshSeq) return;
    toast("刷新渠道状态失败：" + (e.message || e));
  }
}

function chReviewLabel(st) {
  if (st === "accepted") return "已采纳（可交付）";
  if (st === "needs_recheck") return "原稿有变更 · 待复核";
  return "待审（仅预览/比对）";
}

function chReviewPillClass(st) {
  if (st === "accepted") return "ok";
  if (st === "needs_recheck") return "warn";
  return "warn";
}

function chSlotStatusLabel(st) {
  if (st === "scheduled") return "已排期（模拟）";
  if (st === "draft") return "模拟草稿已保存";
  if (st === "failed") return "结果未知（禁重发）";
  if (st === "archived") return "已撤销";
  if (st === "published") return "已发布";
  return st || "未知";
}

function getChDraft(edId) {
  if (!state.channelFormDrafts) state.channelFormDrafts = {};
  if (!state.channelFormDrafts[edId]) state.channelFormDrafts[edId] = {};
  return state.channelFormDrafts[edId];
}

function renderChannels() {
  const el = $("#content");
  if (!el) return;
  const editions = state.channelEditions || [];
  const caps = state.channelCapabilities || [];
  const eJobs = state.channelAvailableEJobs || [];
  const slots = state.channelCalendarSlots || [];
  const timeline = state.channelTimeline || [];
  const sandboxReceipts = state.channelSandboxReceipts || [];
  const selected = editions.find((x) => x.editionId === state.channelSelectedEditionId) || editions[0] || null;
  if (selected && state.channelSelectedEditionId !== selected.editionId) {
    state.channelSelectedEditionId = selected.editionId;
  }
  const preview = state.channelPreviewData && selected && state.channelPreviewData.editionId === selected.editionId
    ? state.channelPreviewData
    : null;
  const mTab = state.channelMobileTab || "edit";
  const sec = state.channelEditorSection || "body";
  const draft = selected ? getChDraft(selected.editionId) : {};

  const capHtml = caps.map((c) =>
    '<div class="v3-ch-card">' +
      '<div class="v3-ch-row" style="justify-content:space-between;">' +
        '<strong>' + esc(c.label) + '</strong>' +
        '<span class="v3-ch-pill ' + (c.simulated ? "warn" : "ok") + '">' + esc(c.statusLabel) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">' + esc(c.accountLabel) + ' · 本机模拟</div>' +
      '<div style="font-size:12px;margin-top:6px;">' + esc(c.reason) + '</div>' +
    '</div>'
  ).join("");

  const eImportOpts = eJobs.map((j, idx) => {
    const chLabels = (j.channels || []).map((ch) => ch === "wechat" ? "公众号" : ch === "xhs" ? "小红书" : ch).join("/");
    return '<option value="' + esc(j.jobId) + '">交接任务 #' + (idx + 1) + '（' + esc(chLabels) + '）</option>';
  }).join("");

  const editionTabs = editions.map((ed) => {
    const chName = ed.channel === "wechat" ? "公众号" : "小红书";
    const active = selected && selected.editionId === ed.editionId ? "active" : "";
    return '<button class="v3-ch-tab ' + active + '" data-ch-select="' + esc(ed.editionId) + '">' +
      esc(chName) + ' · ' + esc(chReviewLabel(ed.reviewState)) +
    '</button>';
  }).join("");

  let editorHtml = '<div class="v3-ch-card">还没有导入的渠道稿件。请先从「Agent 交接」导入公众号或小红书稿件。</div>';
  if (selected) {
    const affectedHtml = (selected.affectedParagraphs || []).length > 0
      ? selected.affectedParagraphs.map((ap) =>
          '<div class="v3-ch-affected"><strong>原稿第 ' + (ap.paragraphIndex + 1) + ' 段已变更</strong>：' +
          esc((ap.previousText || "").slice(0, 80)) + '</div>'
        ).join("")
      : "";

    const uncertainBlocks = Array.isArray(selected.uncertainBlocks) ? selected.uncertainBlocks : [];
    const uncertainHtml = uncertainBlocks.length > 0
      ? '<div class="v3-ch-affected" style="margin-bottom:10px;">' +
          '<strong>发现 ' + uncertainBlocks.length + ' 段待归类内容（含内部标识或来源标记，已拦截交付）</strong>' +
          uncertainBlocks.map((blk, bIdx) =>
            '<div style="margin-top:6px;padding:6px;border:1px solid var(--border,#cbd5e1);border-radius:6px;">' +
              '<div style="font-size:12px;overflow-wrap:anywhere;">' + esc(blk) + '</div>' +
              '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="author_check">移入作者检查</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="evidence">移入出处证据</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="caveat">移入待核实</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="reader">保留到读者正文</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="remove">删除</button>' +
              '</div>' +
            '</div>'
          ).join("") +
        '</div>'
      : "";

    const valTitle = draft.title !== undefined ? draft.title : (selected.title || "");
    const valByline = draft.byline !== undefined ? draft.byline : (selected.byline || "");
    const valOpening = draft.opening !== undefined ? draft.opening : (selected.opening || "");
    const valBody = draft.body !== undefined ? draft.body : (selected.body || "");
    const valLinks = draft.links !== undefined ? draft.links : (selected.externalLinks || []).map((l) => l.url).join("\\n");
    const valChecks = draft.authorChecks !== undefined ? draft.authorChecks : (selected.authorChecks || []).join("\\n");
    const valStory = draft.storyboardNotes !== undefined ? draft.storyboardNotes : (selected.storyboardNotes || []).join("\\n");
    const valCaveats = draft.caveats !== undefined ? draft.caveats : (selected.caveats || []).join("\\n");
    const pubBadge = selected.publicAllowed
      ? '<span class="v3-ch-pill ok">允许公开</span>'
      : '<span class="v3-ch-pill err">受限 · 禁公开导出</span>';

    const bodyPane =
      '<div class="v3-ch-field"><label>标题</label><input class="v3-ch-input" id="ch-title" value="' + esc(valTitle) + '"></div>' +
      '<div class="v3-ch-field"><label>作者署名 / 发布身份（缺省禁止交付）</label><input class="v3-ch-input" id="ch-byline" value="' + esc(valByline) + '" placeholder="例如：林舟（本机模拟）"></div>' +
      '<div class="v3-ch-field"><label>开头导语</label><textarea class="v3-ch-textarea" id="ch-opening" style="min-height:68px;">' + esc(valOpening) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>读者可见正文（不会混入内部检查与分镜）</label><textarea class="v3-ch-textarea" id="ch-body">' + esc(valBody) + '</textarea></div>' +
      (selected.channel === "xhs"
        ? '<div class="v3-ch-field"><label>标签（每行或空格分隔，独立于正文）</label><input class="v3-ch-input" id="ch-tags" value="' + esc(draft.tags !== undefined ? draft.tags : (selected.tags || []).map((t) => "#" + t).join(" ")) + '"></div>'
        : '') +
      '<div class="v3-ch-field"><label>外链（每行一条，仅 http/https）</label><textarea class="v3-ch-textarea" id="ch-links" style="min-height:60px;">' + esc(valLinks) + '</textarea></div>';

    const authorPane =
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">以下内容仅供作者核验，预览与导出时会自动排除，不会发给读者。</div>' +
      '<div class="v3-ch-field"><label>作者检查清单（每行一条）</label><textarea class="v3-ch-textarea" id="ch-author-checks">' + esc(valChecks) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>分镜 / 插图建议 / 封面结构（每行一条）</label><textarea class="v3-ch-textarea" id="ch-storyboard">' + esc(valStory) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>出处证据与待核实限制（每行一条）</label><textarea class="v3-ch-textarea" id="ch-caveats">' + esc(valCaveats) + '</textarea></div>';

    editorHtml =
      '<div class="v3-ch-card ' + (mTab !== "edit" ? "v3-ch-mobile-hide" : "") + '">' +
        '<div class="v3-ch-row" style="justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;">' +
          '<div class="v3-ch-row" style="flex-wrap:wrap;"><strong>' + (selected.channel === "wechat" ? "微信公众号" : "小红书") + ' 独立编辑</strong> ' +
            '<span class="v3-ch-pill ' + chReviewPillClass(selected.reviewState) + '">' + esc(chReviewLabel(selected.reviewState)) + '</span> ' +
            pubBadge +
          '</div>' +
          '<div style="font-size:12px;color:var(--muted,#64748b);">账号：' + esc(selected.accountLabel) + '</div>' +
        '</div>' +
        affectedHtml +
        uncertainHtml +
        '<div class="v3-ch-tabs" style="margin-bottom:10px;">' +
          '<button class="v3-ch-tab ' + (sec === "body" ? "active" : "") + '" id="ch-sec-body">正文区（读者可见）</button>' +
          '<button class="v3-ch-tab ' + (sec === "author" ? "active" : "") + '" id="ch-sec-author">作者说明 / 分镜（内部）</button>' +
        '</div>' +
        (sec === "body" ? bodyPane : authorPane) +
        '<div class="v3-ch-row" style="margin-top:10px;flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ch-save">保存此渠道版本</button>' +
          '<button class="v3-btn" id="btn-ch-reconcile-src">检查原稿变更</button>' +
          (selected.reviewState !== "accepted"
            ? '<button class="v3-btn v3-btn-primary" id="btn-ch-accept">明确采纳（允许交付）</button>'
            : '') +
        '</div>' +
        '<details style="margin-top:10px;font-size:12px;"><summary>技术详情（任务 / 版本 / 源稿 / 授权）</summary>' +
          '<div style="margin-top:6px;overflow-wrap:anywhere;">交接任务：<code>' + esc(selected.sourceJobId || "-") + '</code> · 版本：<code>' + esc(selected.editionRev) + '</code> · 源作品：<code>' + esc(selected.sourceWorkId) + '</code> @ <code>' + esc(selected.sourceBaseRev) + '</code> · 账号 ID：<code>' + esc(selected.accountId) + '</code> · publicAllowed：<code>' + String(Boolean(selected.publicAllowed)) + '</code></div>' +
        '</details>' +
      '</div>';
  }

  let previewHtml = '<div class="v3-ch-card ' + (mTab !== "preview" ? "v3-ch-mobile-hide" : "") + '">请选择渠道稿件查看读者预览与检查项。</div>';
  if (selected && preview) {
    const checksHtml = (preview.validation.checks || []).map((ck) =>
      '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:4px 0;border-bottom:1px solid var(--border,#e2e8f0);">' +
        '<span>' + esc(ck.label) + (ck.blocking ? "（必过）" : "") + '</span>' +
        '<span class="v3-ch-pill ' + (ck.ok ? "ok" : ck.blocking ? "err" : "warn") + '">' + (ck.ok ? "通过" : "待处理") + '</span>' +
      '</div>'
    ).join("");
    const existingSlot = slots.find((s) => s.editionMeta && s.editionMeta.editionId === selected.editionId && s.status !== "archived");
    const defaultSched = draft.scheduledAt !== undefined ? draft.scheduledAt : (existingSlot && existingSlot.scheduledAt ? existingSlot.scheduledAt : "");
    const defaultTz = draft.timezone || (existingSlot && existingSlot.timezone) || "Asia/Shanghai";

    previewHtml =
      '<div class="v3-ch-card ' + (mTab !== "preview" ? "v3-ch-mobile-hide" : "") + '">' +
        '<div class="v3-ch-row" style="justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;">' +
          '<strong>读者预览（已隔离作者说明）</strong>' +
          '<div class="v3-ch-row"><span class="v3-ch-pill warn">本机模拟</span>' +
            (selected.publicAllowed ? '<span class="v3-ch-pill ok">允许公开</span>' : '<span class="v3-ch-pill err">受限</span>') +
          '</div>' +
        '</div>' +
        '<div class="v3-ch-preview-box">' + preview.readerHtml + '</div>' +
        '<div style="margin-top:10px;"><strong style="font-size:12px;">送出前检查项</strong>' + checksHtml + '</div>' +
        '<div class="v3-ch-field" style="margin-top:10px;">' +
          '<label>排期时间（ISO 时间，如 2027-02-09T10:30:00+08:00）与时区</label>' +
          '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
            '<input class="v3-ch-input" id="ch-sched-at" style="flex:1;min-width:180px;" placeholder="2027-02-09T10:30:00+08:00" value="' + esc(defaultSched) + '">' +
            '<select class="v3-ch-select" id="ch-sched-tz" style="width:160px;">' +
              '<option value="Asia/Shanghai"' + (defaultTz === "Asia/Shanghai" ? " selected" : "") + '>Asia/Shanghai</option>' +
              '<option value="America/Los_Angeles"' + (defaultTz === "America/Los_Angeles" ? " selected" : "") + '>America/Los_Angeles</option>' +
              '<option value="UTC"' + (defaultTz === "UTC" ? " selected" : "") + '>UTC</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:11px;color:var(--muted,#64748b);margin:-2px 0 8px;">无偏移时间按所选时区本地时间解析；带 Z 或 ±HH:MM 保留绝对时刻。</div>' +
        '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ch-schedule">排入日历</button>' +
          '<button class="v3-btn" id="btn-ch-deliver-bundle">生成本地交付包</button>' +
          '<button class="v3-btn v3-btn-primary" id="btn-ch-deliver-sandbox">模拟草稿交付</button>' +
          '<button class="v3-btn" id="btn-ch-deliver-timeout">模拟超时（结果未知）</button>' +
        '</div>' +
      '</div>';
  }

  const slotRows = slots.slice(0, 16).map((s) => {
    const meta = s.editionMeta || {};
    const slotId = meta.slotId || "";
    const editionId = meta.editionId || "";
    const localDisp = s.displayLocalTime || s.date;
    const canEdit = slotId && editionId && s.status !== "archived";
    return '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;flex-wrap:wrap;">' +
        '<strong>' + esc(s.platformLabel || s.platform) + ' · ' + esc(localDisp) + '</strong>' +
        '<span class="v3-ch-pill ' + (s.status === "failed" ? "err" : s.status === "archived" ? "warn" : "ok") + '">' + esc(chSlotStatusLabel(s.status)) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">时区：' + esc(s.timezone || "Asia/Shanghai") + (s.scheduledAt ? (' · UTC：' + esc(s.scheduledAt)) : '') + ' · 版本：' + esc(meta.editionRev || "-") + ' · 源稿：' + esc(meta.sourceBaseRev || "-") + '</div>' +
      (canEdit
        ? '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
            '<button class="v3-btn" data-ch-reschedule-slot="' + esc(slotId) + '" data-ch-reschedule-ed="' + esc(editionId) + '" data-ch-reschedule-tz="' + esc(s.timezone || "Asia/Shanghai") + '" data-ch-reschedule-iso="' + esc(s.localIso || s.scheduledAt || "") + '">改期</button>' +
            '<button class="v3-btn" data-ch-cancel-slot="' + esc(slotId) + '" data-ch-cancel-ed="' + esc(editionId) + '">撤销排期</button>' +
          '</div>'
        : '') +
    '</div>';
  }).join("");

  const sandboxRows = sandboxReceipts.slice(0, 16).map((t) => {
    const meta = t.editionMeta || {};
    const rcptId = meta.receiptId || "";
    const editionId = meta.editionId || "";
    const isUnknown = t.persistedState === "unknown" || (!t.persistedState && (meta.note === "unknown_outcome_timeout" || t.status === "failed"));
    const badgeText = isUnknown
      ? "结果未知（禁重发）"
      : t.persistedState === "rejected"
        ? "已标记未落盘"
        : "模拟草稿（不计入上线）";
    return '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;flex-wrap:wrap;">' +
        '<strong>' + esc(t.platformLabel || t.platform) + ' · ' + esc(t.workTitle || t.workId) + '</strong>' +
        '<span class="v3-ch-pill ' + (isUnknown ? "err" : "warn") + '">' + esc(badgeText) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">账号：' + esc(t.account || "-") + ' · 本机模拟 · ' + esc(t.postUrl || "") + '</div>' +
      '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
        (editionId ? '<button class="v3-btn" data-ch-snapshot="' + esc(editionId) + '">查看当时原稿快照</button>' : '') +
        '<button class="v3-btn" data-ch-jump-work="' + esc(t.workId) + '">打开作品最新稿</button>' +
        (isUnknown && rcptId
          ? '<button class="v3-btn" data-ch-reconcile="' + esc(rcptId) + '" data-ch-res="mark_draft_saved">核对确认已落盘</button>' +
            '<button class="v3-btn" data-ch-reconcile="' + esc(rcptId) + '" data-ch-res="mark_rejected">标记未落盘</button>'
          : '') +
      '</div>' +
    '</div>';
  }).join("");

  const publishedRows = timeline.slice(0, 12).map((t) =>
    '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;">' +
        '<strong>' + esc(t.platformLabel || t.platform) + ' · ' + esc(t.workTitle || t.workId) + '</strong>' +
        '<span class="v3-ch-pill ok">已上线</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">' + esc(t.postUrl || "") + '</div>' +
    '</div>'
  ).join("");

  const snap = state.channelSourceSnapshot;
  const snapshotHtml = snap
    ? '<div class="v3-ch-card" style="margin-top:12px;border:1px solid var(--accent,#2563eb);">' +
        '<div class="v3-ch-row" style="justify-content:space-between;">' +
          '<strong>当时原稿快照（' + esc(snap.sourceBaseRev) + '）' + (snap.currentMatchesBase ? ' · 与当前一致' : ' · 当前已变为 ' + esc(snap.currentRev)) + '</strong>' +
          '<button class="v3-btn" id="btn-ch-close-snapshot">关闭</button>' +
        '</div>' +
        '<div style="margin-top:8px;max-height:240px;overflow:auto;font-size:12px;">' +
          (snap.paragraphs || []).map((pg) => '<p style="margin:4px 0;"><strong>[第 ' + (pg.index + 1) + ' 段]</strong> ' + esc(pg.text) + '</p>').join("") +
        '</div>' +
      '</div>'
    : "";

  el.innerHTML =
    '<div style="padding:16px;max-width:1280px;">' +
      '<div class="v3-ch-banner">' +
        '<span><strong>本机模拟环境</strong> · 所有草稿、排期与回执仅写入本地沙箱，不会登录真实平台或对外发送内容。</span>' +
        '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
          '<select class="v3-ch-select" id="ch-import-job" style="width:auto;max-width:240px;">' +
            (eImportOpts || '<option value="">暂无含公众号/小红书的交接任务</option>') +
          '</select>' +
          '<button class="v3-btn" id="btn-ch-import-wechat">导入公众号</button>' +
          '<button class="v3-btn" id="btn-ch-import-xhs">导入小红书</button>' +
        '</div>' +
      '</div>' +
      '<div class="v3-ch-cap-grid">' + capHtml + '</div>' +
      '<div class="v3-ch-tabs">' + editionTabs + '</div>' +
      '<div class="v3-ch-tabs v3-ch-mobile-tabs">' +
        '<button class="v3-ch-tab ' + (mTab === "edit" ? "active" : "") + '" data-ch-mtab="edit">1. 编辑</button>' +
        '<button class="v3-ch-tab ' + (mTab === "preview" ? "active" : "") + '" data-ch-mtab="preview">2. 预览与交付</button>' +
        '<button class="v3-ch-tab ' + (mTab === "ledger" ? "active" : "") + '" data-ch-mtab="ledger">3. 排期与回执</button>' +
      '</div>' +
      '<div class="v3-ch-grid">' + editorHtml + previewHtml + '</div>' +
      snapshotHtml +
      '<div class="v3-ch-card ' + (mTab !== "ledger" ? "v3-ch-mobile-hide" : "") + '" style="margin-top:16px;">' +
        '<h3 style="margin:0 0 10px 0;font-size:15px;">排期槽（保留原定日期与时区墙上时间）</h3>' +
        (slotRows || '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">暂无排期槽</div>') +
        '<h3 style="margin:14px 0 10px 0;font-size:15px;">本机模拟回执（不计入真实上线与分析）</h3>' +
        (sandboxRows || '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">暂无模拟回执</div>') +
        '<h3 style="margin:14px 0 10px 0;font-size:15px;">已上线记录（仅真实非模拟）</h3>' +
        (publishedRows || '<div style="font-size:12px;color:var(--muted,#64748b);">暂无真实上线记录</div>') +
      '</div>' +
    '</div>';

  // Persist unsaved form drafts on every input/change so async re-renders NEVER wipe user input
  if (selected) {
    const bindDraft = (sel, key) => {
      const node = $(sel);
      if (!node) return;
      node.oninput = () => { getChDraft(selected.editionId)[key] = node.value; };
      node.onchange = () => { getChDraft(selected.editionId)[key] = node.value; };
    };
    bindDraft("#ch-title", "title");
    bindDraft("#ch-byline", "byline");
    bindDraft("#ch-opening", "opening");
    bindDraft("#ch-body", "body");
    bindDraft("#ch-links", "links");
    bindDraft("#ch-tags", "tags");
    bindDraft("#ch-author-checks", "authorChecks");
    bindDraft("#ch-storyboard", "storyboardNotes");
    bindDraft("#ch-caveats", "caveats");
    bindDraft("#ch-sched-at", "scheduledAt");
    bindDraft("#ch-sched-tz", "timezone");
  }

  // Bind events
  el.querySelectorAll("[data-ch-select]").forEach((btn) => {
    btn.onclick = async () => {
      state.channelSelectedEditionId = btn.dataset.chSelect;
      const prev = await api("/api/v3/byoa/channels/preview", {
        method: "POST",
        body: JSON.stringify({ editionId: state.channelSelectedEditionId }),
      }).catch(() => null);
      state.channelPreviewData = prev && prev.ok ? prev.preview : null;
      renderChannels();
    };
  });
  el.querySelectorAll("[data-ch-mtab]").forEach((btn) => {
    btn.onclick = () => {
      state.channelMobileTab = btn.dataset.chMtab;
      renderChannels();
    };
  });
  const secBodyBtn = $("#ch-sec-body");
  if (secBodyBtn) secBodyBtn.onclick = () => { state.channelEditorSection = "body"; renderChannels(); };
  const secAuthorBtn = $("#ch-sec-author");
  if (secAuthorBtn) secAuthorBtn.onclick = () => { state.channelEditorSection = "author"; renderChannels(); };

  el.querySelectorAll("[data-ch-classify]").forEach((btn) => {
    btn.onclick = async () => {
      if (!selected) return;
      const res = await api("/api/v3/byoa/channels/classify-block", {
        method: "POST",
        body: JSON.stringify({
          editionId: selected.editionId,
          blockIndex: Number(btn.dataset.chClassify),
          target: btn.dataset.chTarget,
        }),
      });
      if (!res.ok) { toast(res.error || "归类失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast("已归类待核对段落");
    };
  });

  const importFn = async (ch) => {
    const jobId = $("#ch-import-job") ? $("#ch-import-job").value : "";
    if (!jobId) { toast("请先选择交接任务"); return; }
    const res = await api("/api/v3/byoa/channels/import-from-e", {
      method: "POST",
      body: JSON.stringify({ jobId, channel: ch }),
    });
    if (!res.ok) { toast(res.error || "导入失败"); return; }
    state.channelSelectedEditionId = res.edition.editionId;
    await refreshByoaChannels();
    renderChannels();
    toast("已导入 " + (ch === "wechat" ? "公众号" : "小红书") + " 版本");
  };
  if ($("#btn-ch-import-wechat")) $("#btn-ch-import-wechat").onclick = () => importFn("wechat");
  if ($("#btn-ch-import-xhs")) $("#btn-ch-import-xhs").onclick = () => importFn("xhs");

  if ($("#btn-ch-save") && selected) {
    $("#btn-ch-save").onclick = async () => {
      const d = getChDraft(selected.editionId);
      const patch = {};
      if ($("#ch-title")) patch.title = $("#ch-title").value;
      else if (d.title !== undefined) patch.title = d.title;
      if ($("#ch-byline")) patch.byline = $("#ch-byline").value;
      else if (d.byline !== undefined) patch.byline = d.byline;
      if ($("#ch-opening")) patch.opening = $("#ch-opening").value;
      else if (d.opening !== undefined) patch.opening = d.opening;
      if ($("#ch-body")) patch.body = $("#ch-body").value;
      else if (d.body !== undefined) patch.body = d.body;
      if ($("#ch-links")) {
        patch.externalLinks = $("#ch-links").value.split(/\\r?\\n/).map((u) => u.trim()).filter(Boolean).map((url) => ({ url }));
      }
      if ($("#ch-tags")) {
        patch.tags = $("#ch-tags").value.split(/[\\s,，]+/).map((t) => t.replace(/^#/, "").trim()).filter(Boolean);
      }
      if ($("#ch-author-checks")) {
        patch.authorChecks = $("#ch-author-checks").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      if ($("#ch-storyboard")) {
        patch.storyboardNotes = $("#ch-storyboard").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      if ($("#ch-caveats")) {
        patch.caveats = $("#ch-caveats").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      const res = await api("/api/v3/byoa/channels/save", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, patch }),
      });
      if (!res.ok) { toast(res.error || "保存失败"); return; }
      const keepSched = { scheduledAt: d.scheduledAt, timezone: d.timezone };
      state.channelFormDrafts[selected.editionId] = keepSched;
      await refreshByoaChannels();
      renderChannels();
      toast("已保存渠道版本 " + res.edition.editionRev);
    };
  }
  if ($("#btn-ch-reconcile-src") && selected) {
    $("#btn-ch-reconcile-src").onclick = async () => {
      const res = await api("/api/v3/byoa/channels/reconcile-source", {
        method: "POST",
        body: JSON.stringify({ workId: selected.sourceWorkId }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.ok ? "已检查原稿变更" : (res.error || "检查失败"));
    };
  }
  if ($("#btn-ch-accept") && selected) {
    $("#btn-ch-accept").onclick = async () => {
      const res = await api("/api/v3/byoa/channels/accept", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, ifMatchRev: selected.editionRev }),
      });
      if (!res.ok) { toast(res.message || res.error || "采纳失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast("已明确采纳，可排期与模拟交付");
    };
  }
  if ($("#btn-ch-schedule") && selected) {
    $("#btn-ch-schedule").onclick = async () => {
      const scheduledAt = $("#ch-sched-at") ? $("#ch-sched-at").value.trim() : "";
      const timezone = $("#ch-sched-tz") ? $("#ch-sched-tz").value : "Asia/Shanghai";
      if (!scheduledAt) { toast("请先填写排期时间"); return; }
      getChDraft(selected.editionId).scheduledAt = scheduledAt;
      getChDraft(selected.editionId).timezone = timezone;
      const res = await api("/api/v3/byoa/channels/schedule", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, scheduledAt, timezone }),
      });
      if (!res.ok) { toast(res.message || res.error || "排期失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已排期");
    };
  }
  const deliverFn = async (mode, simulateTimeout) => {
    if (!selected) return;
    const slot = slots.find((s) => s.editionMeta && s.editionMeta.editionId === selected.editionId && s.status !== "archived");
    const slotId = (slot && slot.editionMeta && slot.editionMeta.slotId) || ("slot_" + selected.channel + "_manual");
    const res = await api("/api/v3/byoa/channels/deliver", {
      method: "POST",
      body: JSON.stringify({ editionId: selected.editionId, slotId, mode, simulateTimeout: Boolean(simulateTimeout) }),
    });
    await refreshByoaChannels();
    renderChannels();
    toast(res.message || (res.ok ? "交付完成" : "已拦截"));
  };
  if ($("#btn-ch-deliver-bundle")) $("#btn-ch-deliver-bundle").onclick = () => deliverFn("local_bundle", false);
  if ($("#btn-ch-deliver-sandbox")) $("#btn-ch-deliver-sandbox").onclick = () => deliverFn("local_sandbox_draft", false);
  if ($("#btn-ch-deliver-timeout")) $("#btn-ch-deliver-timeout").onclick = () => deliverFn("local_sandbox_draft", true);

  el.querySelectorAll("[data-ch-reschedule-slot]").forEach((btn) => {
    btn.onclick = async () => {
      const tz = btn.dataset.chRescheduleTz || "Asia/Shanghai";
      const defaultIso = btn.dataset.chRescheduleIso || "";
      const localDefault = defaultIso ? defaultIso.replace(/([+-]\\d{2}:?\\d{2}|Z)$/i, "").slice(0, 16) : "";
      const nextTime = await v3Dialog({
        title: "调整排期时间",
        message: "按 " + tz + " 本地时间选择新的发布时间（改期不会自动同步外部定时任务）：",
        input: true,
        inputType: "datetime-local",
        defaultValue: localDefault,
        okText: "确认改期",
      });
      if (!nextTime || !nextTime.trim()) return;
      const res = await api("/api/v3/byoa/channels/reschedule", {
        method: "POST",
        body: JSON.stringify({
          editionId: btn.dataset.chRescheduleEd,
          slotId: btn.dataset.chRescheduleSlot,
          newScheduledAt: nextTime.trim(),
          timezone: tz,
          confirmed: true,
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || (res.ok ? "已改期" : "改期失败"));
    };
  });
  el.querySelectorAll("[data-ch-cancel-slot]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/cancel", {
        method: "POST",
        body: JSON.stringify({
          editionId: btn.dataset.chCancelEd,
          slotId: btn.dataset.chCancelSlot,
          reason: "creator_canceled",
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已撤销排期");
    };
  });
  el.querySelectorAll("[data-ch-snapshot]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/source-snapshot?editionId=" + encodeURIComponent(btn.dataset.chSnapshot));
      if (!res.ok) { toast(res.error || "读取快照失败"); return; }
      state.channelSourceSnapshot = res.snapshot;
      renderChannels();
    };
  });
  if ($("#btn-ch-close-snapshot")) {
    $("#btn-ch-close-snapshot").onclick = () => {
      state.channelSourceSnapshot = null;
      renderChannels();
    };
  }
  el.querySelectorAll("[data-ch-jump-work]").forEach((btn) => {
    btn.onclick = () => {
      state.selectedWorkId = btn.dataset.chJumpWork;
      state.view = "works";
      render();
    };
  });
  el.querySelectorAll("[data-ch-reconcile]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/reconcile-receipt", {
        method: "POST",
        body: JSON.stringify({
          idempotencyKey: btn.dataset.chReconcile,
          resolution: btn.dataset.chRes || "mark_draft_saved",
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已核对");
    };
  });
}
`;
