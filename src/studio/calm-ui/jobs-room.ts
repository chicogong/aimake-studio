import { lucideIcon } from './icons.js';

export const JOBS_ROOM_CSS = `
  .loop-stepper .room-nav-btn {
    position: relative;
    height: 100%;
    padding-inline: 12px;
    border-radius: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 13px;
    color: var(--ink-secondary);
  }
  .loop-stepper .room-nav-btn:hover {
    color: var(--ink);
    background: var(--surface-hover);
  }
  .loop-stepper .room-nav-btn.active {
    color: var(--ink);
    font-weight: 650;
  }
  .loop-stepper .room-nav-btn.active::after {
    content: "";
    position: absolute;
    inset: auto 12px 0;
    height: 2px;
    background: currentColor;
  }
  .room-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--surface);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .room-badge:empty { display: none; }

  .jobs-composer {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 18px 20px;
    margin-bottom: 22px;
    box-shadow: var(--shadow-sm);
  }
  .jobs-composer-title {
    margin: 0 0 4px;
    font-size: 15px;
    font-weight: 650;
    color: var(--ink);
    letter-spacing: -0.01em;
  }
  .jobs-composer-sub {
    margin: 0 0 12px;
    font-size: 12.5px;
    color: var(--ink-secondary);
  }
  .jobs-idea-input {
    width: 100%;
    min-height: 82px;
    padding: 11px 13px;
    border: 1px solid var(--border);
    border-radius: 11px;
    background: var(--surface-subtle);
    font-size: 13.5px;
    line-height: 1.55;
    resize: vertical;
    outline: none;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .jobs-idea-input:focus {
    border-color: var(--ink);
    background: var(--surface);
    box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.06);
  }
  .jobs-composer-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 14px;
  }
  .jobs-channel-pills {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .jobs-channel-pill {
    height: 30px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-secondary);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .jobs-channel-pill:hover {
    border-color: var(--border-strong);
    color: var(--ink);
    background: var(--surface-subtle);
  }
  .jobs-channel-pill.active {
    background: var(--ink);
    color: var(--surface);
    border-color: var(--ink);
    font-weight: 600;
  }
  .jobs-composer-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .jobs-template-select {
    appearance: none;
    -webkit-appearance: none;
    height: 32px;
    padding: 0 28px 0 12px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background-color: var(--surface);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2352524c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    transition: border-color 0.14s ease, background-color 0.14s ease;
  }
  .jobs-template-select:hover {
    border-color: var(--border-strong);
    background-color: var(--surface-subtle);
  }
  .jobs-template-select:focus {
    outline: none;
    border-color: var(--ink);
  }
  #btn-create-job {
    border-radius: 999px;
    padding: 0 16px;
    height: 32px;
    border-color: transparent;
  }

  .jobs-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .job-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .job-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-sm);
  }
  .job-card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .job-card-title {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    color: var(--ink);
    line-height: 1.35;
    letter-spacing: -0.01em;
  }
  .job-card-id {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
    margin-top: 3px;
  }
  .job-stage-pill {
    flex-shrink: 0;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--ink-secondary);
  }
  .job-stage-pill[data-stage="rendered"],
  .job-stage-pill[data-stage="published"] {
    background: var(--live-soft);
    color: var(--live);
    border-color: transparent;
  }
  .job-stage-pill[data-stage="assets_pending"] {
    background: var(--hot-soft);
    color: var(--hot);
    border-color: transparent;
  }
  .job-meta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    font-size: 12px;
    color: var(--ink-secondary);
    font-variant-numeric: tabular-nums;
  }
  .job-next-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 10px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .job-next-role {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
    margin-right: 6px;
  }
  .job-card-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .job-card-actions .btn,
  .ops-channel-row .btn,
  .ops-metrics-form .btn {
    border-radius: 999px;
    padding-inline: 13px;
  }
  .job-next-box .btn {
    border-radius: 999px;
    padding-inline: 10px;
    flex-shrink: 0;
    background: var(--surface);
    border: 1px solid var(--border);
  }
  .job-next-box .btn:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }

  .ops-kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    margin-bottom: 22px;
  }
  .ops-kpi-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 15px 17px;
  }
  .ops-kpi-label {
    font-size: 11.5px;
    color: var(--ink-muted);
    margin-bottom: 4px;
  }
  .ops-kpi-value {
    font-size: 24px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .ops-channel-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ops-channel-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 13px;
    border: 1px solid var(--border-subtle);
    border-radius: 11px;
    background: var(--surface-subtle);
  }
  .ops-channel-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .ops-channel-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .ops-channel-files {
    font-size: 11.5px;
    color: var(--ink-muted);
    font-family: var(--font-mono);
  }
  .ops-metrics-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--border-subtle);
  }
  .ops-metric-input {
    width: 100px;
    height: 30px;
    padding: 0 11px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    outline: none;
    transition: border-color 0.14s ease;
  }
  .ops-metric-input:focus {
    border-color: var(--ink);
  }
`;

export const JOBS_ROOM_MARKUP = `
  <section class="drawer workspace-view" id="drawer-jobs" role="region" aria-labelledby="jobs-title">
    <div class="drawer-head">
      <div>
        <h2 class="drawer-title" id="jobs-title" tabindex="-1">任务收件箱 · 多 Agent 协作总线</h2>
        <p class="drawer-sub">抛出想法即生成本地 <code>jobs/&lt;id&gt;/</code> 任务包，Gemini / Codex / Grok / Claude 可并行写入调研、配图与文稿。</p>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="btn btn-sm" type="button" id="btn-refresh-jobs">${lucideIcon('rotateCcw', 'ic ic-sm')} 刷新</button>
        <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>${lucideIcon('chevronLeft', 'ic ic-sm')} 返回舞台</button>
      </div>
    </div>
    <div class="drawer-body">
      <div class="jobs-composer">
        <h3 class="jobs-composer-title">抛出一个新想法</h3>
        <p class="jobs-composer-sub">不需要写完整正文——写下主题或灵感碎片，Aimake 会创建标准目录并交由外部 AI Agent 协同补全。</p>
        <textarea class="jobs-idea-input" id="job-idea-input" placeholder="例如：拆解 2026 年极简硬件与触觉旋钮回潮，对比 3 款代表产品并生成小红书图文 + 公众号长文…"></textarea>
        <div class="jobs-composer-bar">
          <div class="jobs-channel-pills" id="job-channel-pills" role="group" aria-label="目标发布渠道">
            <button type="button" class="jobs-channel-pill active" data-job-channel="xhs">小红书 3:4</button>
            <button type="button" class="jobs-channel-pill active" data-job-channel="wechat">公众号</button>
            <button type="button" class="jobs-channel-pill" data-job-channel="pptx">PPTX 演示</button>
            <button type="button" class="jobs-channel-pill" data-job-channel="html">离线长图</button>
          </div>
          <div class="jobs-composer-actions">
            <select id="job-template-select" class="jobs-template-select" aria-label="起步视觉风格">
              <option value="xhs-warm-magazine">暖阳杂志 (3:4)</option>
              <option value="xhs-bold-headline">黄黑大字报 (3:4)</option>
              <option value="xhs-apple-notes">苹果备忘录 (3:4)</option>
              <option value="apple-bento-launch">苹果便当盒 (16:9)</option>
              <option value="wechat-deep-report">深度研报 (3:4)</option>
            </select>
            <button type="button" class="btn btn-primary" id="btn-create-job">${lucideIcon('plus', 'ic ic-sm')} 创建任务</button>
          </div>
        </div>
      </div>

      <div class="jobs-list" id="jobs-list-container" aria-live="polite">
        <div class="nav-empty">正在读取当前工作区的任务总线…</div>
      </div>
    </div>
  </section>

  <section class="drawer workspace-view" id="drawer-ops" role="region" aria-labelledby="ops-title">
    <div class="drawer-head">
      <div>
        <h2 class="drawer-title" id="ops-title" tabindex="-1">发布与运营复盘</h2>
        <p class="drawer-sub">集中管理各任务的 <code>publish/handoff.json</code> 多端发布队列与 <code>analytics/metrics.json</code> 数据回流。</p>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <button class="btn btn-sm" type="button" id="btn-refresh-ops">${lucideIcon('rotateCcw', 'ic ic-sm')} 刷新</button>
        <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>${lucideIcon('chevronLeft', 'ic ic-sm')} 返回舞台</button>
      </div>
    </div>
    <div class="drawer-body">
      <div class="ops-kpi-grid" id="ops-kpi-grid">
        <div class="ops-kpi-card"><div class="ops-kpi-label">本地任务总数</div><div class="ops-kpi-value" id="ops-kpi-total">0</div></div>
        <div class="ops-kpi-card"><div class="ops-kpi-label">待发布渠道</div><div class="ops-kpi-value" id="ops-kpi-pending">0</div></div>
        <div class="ops-kpi-card"><div class="ops-kpi-label">已发布渠道</div><div class="ops-kpi-value" id="ops-kpi-published">0</div></div>
        <div class="ops-kpi-card"><div class="ops-kpi-label">累计阅读 / 曝光</div><div class="ops-kpi-value" id="ops-kpi-views">0</div></div>
      </div>
      <div class="jobs-list" id="ops-list-container" aria-live="polite">
        <div class="nav-empty">渲染任意任务后，发布交接包与运营复盘卡片会出现在这里。</div>
      </div>
    </div>
  </section>
`;

export const JOBS_ROOM_SCRIPT = `
  const JOB_STAGE_LABELS = {
    idea: '构思中',
    researching: '调研中',
    assets_pending: '待生图',
    drafted: '已成稿',
    rendered: '已渲染',
    published: '已发布',
  };

  const JOB_CHANNEL_LABELS = {
    xhs: '小红书',
    wechat: '公众号',
    pptx: 'PPTX',
    html: '离线 HTML',
    pdf: 'PDF',
    video: '短视频',
  };

  state.jobs = [];

  function setRoomNavActive(viewName) {
    document.querySelectorAll('[data-room-view]').forEach((btn) => {
      const active = btn.dataset.roomView === viewName;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    const jobsSide = $('btn-sidebar-jobs');
    if (jobsSide) {
      jobsSide.classList.toggle('active', viewName === 'jobs');
      if (viewName === 'jobs') jobsSide.setAttribute('aria-current', 'page');
      else jobsSide.removeAttribute('aria-current');
    }
    const opsSide = $('btn-sidebar-ops');
    if (opsSide) {
      opsSide.classList.toggle('active', viewName === 'ops');
      if (viewName === 'ops') opsSide.setAttribute('aria-current', 'page');
      else opsSide.removeAttribute('aria-current');
    }
  }

  function openJobsRoom() {
    closeSettings(false);
    openDrawer('drawer-jobs', 'jobs');
    setRoomNavActive('jobs');
    $('jobs-title')?.focus({ preventScroll: true });
    refreshJobsRoom();
  }

  function openOpsRoom() {
    closeSettings(false);
    openDrawer('drawer-ops', 'ops');
    setRoomNavActive('ops');
    $('ops-title')?.focus({ preventScroll: true });
    refreshJobsRoom();
  }

  function renderJobsRoom() {
    const jobs = state.jobs || [];
    const badge = $('room-jobs-badge');
    if (badge) badge.textContent = jobs.length ? String(jobs.length) : '';

    const container = $('jobs-list-container');
    if (container) {
      if (jobs.length === 0) {
        container.innerHTML =
          '<div class="nav-empty">当前工作区还没有任务包。在上方抛出一个想法，或运行 <code>aimake job init "你的想法"</code>。</div>';
      } else {
        container.innerHTML = jobs.map((job) => {
          const m = job.manifest;
          const c = job.counts;
          const stageLabel = JOB_STAGE_LABELS[job.stage] || job.stage;
          const channels = (m.channels || []).map((ch) => JOB_CHANNEL_LABELS[ch] || ch).join(' · ');
          const nextCmd = job.nextAction?.command || ('aimake job status jobs/' + m.id + ' --json');
          return (
            '<article class="job-card" data-job-id="' + esc(m.id) + '">' +
              '<div class="job-card-head">' +
                '<div>' +
                  '<h4 class="job-card-title">' + esc(m.title) + '</h4>' +
                  '<div class="job-card-id">jobs/' + esc(m.id) + ' · ' + esc(channels) + '</div>' +
                '</div>' +
                '<span class="job-stage-pill" data-stage="' + esc(job.stage) + '">' + esc(stageLabel) + '</span>' +
              '</div>' +
              '<div class="job-meta-row">' +
                '<span>调研资料 ' + c.sources + ' 份</span>' +
                '<span>配图 ' + c.assetsReady + '/' + c.assetsRequested + ' 就绪</span>' +
                '<span>分页 ' + c.slides + ' 页</span>' +
                '<span>渲染产物 ' + c.renders + ' 个</span>' +
              '</div>' +
              '<div class="job-next-box">' +
                '<div><span class="job-next-role">[' + esc(job.nextAction?.role || 'agent') + ']</span>' + esc(job.nextAction?.summary || '') + '</div>' +
                '<button type="button" class="btn btn-ghost btn-xs" data-job-copy-cmd="' + esc(nextCmd) + '">复制指令</button>' +
              '</div>' +
              '<div class="job-card-actions">' +
                '<button type="button" class="btn btn-primary btn-sm" data-job-open="' + esc(m.id) + '">在舞台打开</button>' +
                '<button type="button" class="btn btn-sm" data-job-sync="' + esc(m.id) + '">同步配图</button>' +
                '<button type="button" class="btn btn-sm" data-job-render="' + esc(m.id) + '">渲染并生成交付包</button>' +
              '</div>' +
            '</article>'
          );
        }).join('');
      }
    }

    // Render Ops view
    let pendingChannels = 0;
    let publishedChannels = 0;
    let totalViews = 0;

    for (const job of jobs) {
      const items = job.handoff?.items || [];
      for (const it of items) {
        if (it.status === 'published') publishedChannels++;
        else pendingChannels++;
      }
      const snapshots = job.metrics?.snapshots || [];
      const latest = snapshots[snapshots.length - 1];
      if (latest && typeof latest.views === 'number') totalViews += latest.views;
    }

    if ($('ops-kpi-total')) $('ops-kpi-total').textContent = String(jobs.length);
    if ($('ops-kpi-pending')) $('ops-kpi-pending').textContent = String(pendingChannels);
    if ($('ops-kpi-published')) $('ops-kpi-published').textContent = String(publishedChannels);
    if ($('ops-kpi-views')) $('ops-kpi-views').textContent = String(totalViews);

    const opsContainer = $('ops-list-container');
    if (opsContainer) {
      const opsJobs = jobs.filter((j) => (j.handoff?.items?.length || 0) > 0 || (j.metrics?.snapshots?.length || 0) > 0);
      if (opsJobs.length === 0) {
        opsContainer.innerHTML =
          '<div class="nav-empty">暂无已生成的发布交接包。在「任务收件箱」点击「渲染并生成交付包」，或运行 <code>aimake job render</code>。</div>';
      } else {
        opsContainer.innerHTML = opsJobs.map((job) => {
          const m = job.manifest;
          const items = job.handoff?.items || [];
          const snapshots = job.metrics?.snapshots || [];
          const latest = snapshots[snapshots.length - 1];
          const rows = items.map((it) => {
            const isPub = it.status === 'published';
            const label = JOB_CHANNEL_LABELS[it.channel] || it.channel;
            return (
              '<div class="ops-channel-row">' +
                '<div class="ops-channel-info">' +
                  '<span class="ops-channel-name">' + esc(label) + ' · ' + (isPub ? '已发布' : '待发布') + '</span>' +
                  '<span class="ops-channel-files">' + esc((it.files || []).join(', ') || '无产物') + (it.publishedUrl ? ' · ' + esc(it.publishedUrl) : '') + '</span>' +
                '</div>' +
                '<div style="display:flex;gap:6px;align-items:center;">' +
                  (isPub
                    ? '<span class="job-stage-pill" data-stage="published">已上线</span>'
                    : '<button type="button" class="btn btn-primary btn-xs" data-ops-mark-pub="' + esc(m.id) + '" data-ops-channel="' + esc(it.channel) + '">标记已发布</button>') +
                '</div>' +
              '</div>'
            );
          }).join('');
          const metricSummary = latest
            ? '最新快照：曝光 ' + (latest.views || 0) + ' · 点赞 ' + (latest.likes || 0) + ' · 收藏 ' + (latest.saves || 0)
            : '尚未记录发布后数据';
          return (
            '<article class="job-card" data-ops-job="' + esc(m.id) + '">' +
              '<div class="job-card-head">' +
                '<div>' +
                  '<h4 class="job-card-title">' + esc(m.title) + '</h4>' +
                  '<div class="job-card-id">' + esc(metricSummary) + '</div>' +
                '</div>' +
                '<span class="job-stage-pill" data-stage="' + esc(job.stage) + '">' + esc(JOB_STAGE_LABELS[job.stage] || job.stage) + '</span>' +
              '</div>' +
              '<div class="ops-channel-list">' + rows + '</div>' +
              '<form class="ops-metrics-form" data-ops-metrics-form="' + esc(m.id) + '">' +
                '<input type="number" min="0" class="ops-metric-input" name="views" placeholder="曝光/阅读" />' +
                '<input type="number" min="0" class="ops-metric-input" name="likes" placeholder="点赞" />' +
                '<input type="number" min="0" class="ops-metric-input" name="saves" placeholder="收藏" />' +
                '<button type="submit" class="btn btn-sm">记录复盘数据</button>' +
              '</form>' +
            '</article>'
          );
        }).join('');
      }
    }
  }

  async function refreshJobsRoom() {
    try {
      const res = await apiJson('/api/jobs');
      state.jobs = res.jobs || [];
      renderJobsRoom();
    } catch (err) {
      const container = $('jobs-list-container');
      if (container && (!state.jobs || state.jobs.length === 0)) {
        container.innerHTML =
          '<div class="nav-empty">读取任务总线失败：' + esc(err?.message || '请稍后重试') + '</div>';
      }
      showToast('读取任务列表失败：' + (err?.message || '请重试'));
    }
  }

  $('btn-room-jobs')?.addEventListener('click', openJobsRoom);
  $('btn-room-ops')?.addEventListener('click', openOpsRoom);
  $('btn-sidebar-jobs')?.addEventListener('click', openJobsRoom);
  $('btn-sidebar-ops')?.addEventListener('click', openOpsRoom);
  $('btn-refresh-jobs')?.addEventListener('click', refreshJobsRoom);
  $('btn-refresh-ops')?.addEventListener('click', refreshJobsRoom);

  $('job-channel-pills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-job-channel]');
    if (!pill) return;
    pill.classList.toggle('active');
  });

  $('btn-create-job')?.addEventListener('click', async () => {
    const idea = ($('job-idea-input')?.value || '').trim();
    if (!idea) {
      showToast('请先输入一个想法或主题');
      $('job-idea-input')?.focus();
      return;
    }
    const channels = Array.from(document.querySelectorAll('#job-channel-pills .jobs-channel-pill.active'))
      .map((el) => el.getAttribute('data-job-channel'))
      .filter(Boolean);
    const template = $('job-template-select')?.value || 'xhs-warm-magazine';
    const btn = $('btn-create-job');
    btn.disabled = true;
    try {
      const res = await apiJson('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          idea,
          template,
          channels: channels.length ? channels : ['xhs', 'wechat'],
          openInStage: false,
        }),
      });
      $('job-idea-input').value = '';
      await refreshJobsRoom();
      await refreshWorkspaceAndEcosystem();
      showToast('已创建本地任务包 jobs/' + res.manifest.id);
    } catch (err) {
      showToast('创建任务失败：' + err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('jobs-list-container')?.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-job-copy-cmd]');
    if (copyBtn) {
      const cmd = copyBtn.getAttribute('data-job-copy-cmd') || '';
      try {
        await navigator.clipboard.writeText(cmd);
        showToast('已复制 Agent 协作指令：' + cmd);
      } catch (_) {
        showToast(cmd);
      }
      return;
    }
    const openBtn = e.target.closest('[data-job-open]');
    if (openBtn) {
      const jobId = openBtn.getAttribute('data-job-open');
      try {
        await apiJson('/api/jobs/open', { method: 'POST', body: JSON.stringify({ jobId }) });
        state.activeSlideIndex = 0;
        closeAllDrawers(false);
        await refreshState(true);
        await refreshWorkspaceAndEcosystem();
        showToast('已在舞台打开任务：' + jobId);
      } catch (err) {
        showToast('打开失败：' + err.message);
      }
      return;
    }
    const syncBtn = e.target.closest('[data-job-sync]');
    if (syncBtn) {
      const jobId = syncBtn.getAttribute('data-job-sync');
      syncBtn.disabled = true;
      try {
        const res = await apiJson('/api/jobs/sync', { method: 'POST', body: JSON.stringify({ jobId }) });
        await refreshJobsRoom();
        showToast('配图同步完成：' + res.readyCount + ' 张就绪，' + res.pendingCount + ' 张待生成');
      } catch (err) {
        showToast('同步失败：' + err.message);
      } finally {
        syncBtn.disabled = false;
      }
      return;
    }
    const renderBtn = e.target.closest('[data-job-render]');
    if (renderBtn) {
      const jobId = renderBtn.getAttribute('data-job-render');
      const matchedJob = (state.jobs || []).find((j) => j.manifest?.id === jobId);
      const channelFormatMap = { xhs: 'png', wechat: 'wechat', pptx: 'pptx', pdf: 'pdf', html: 'html' };
      const derivedFormats = Array.from(
        new Set(
          ((matchedJob?.manifest?.channels || [])
            .map((ch) => channelFormatMap[ch])
            .filter(Boolean))
        )
      );
      const formats = derivedFormats.length ? derivedFormats : ['html', 'wechat'];
      renderBtn.disabled = true;
      try {
        await apiJson('/api/jobs/render', { method: 'POST', body: JSON.stringify({ jobId, formats }) });
        await refreshJobsRoom();
        showToast('渲染完成（' + formats.join(' / ') + '）并已生成 publish/handoff.json');
      } catch (err) {
        showToast('渲染失败：' + err.message);
      } finally {
        renderBtn.disabled = false;
      }
    }
  });

  $('ops-list-container')?.addEventListener('click', async (e) => {
    const pubBtn = e.target.closest('[data-ops-mark-pub]');
    if (!pubBtn) return;
    const jobId = pubBtn.getAttribute('data-ops-mark-pub');
    const channel = pubBtn.getAttribute('data-ops-channel');
    pubBtn.disabled = true;
    try {
      await apiJson('/api/jobs/ops', {
        method: 'POST',
        body: JSON.stringify({ jobId, channel, status: 'published' }),
      });
      await refreshJobsRoom();
      showToast('已将 ' + (JOB_CHANNEL_LABELS[channel] || channel) + ' 标记为已发布');
    } catch (err) {
      showToast('更新发布状态失败：' + err.message);
      pubBtn.disabled = false;
    }
  });

  $('ops-list-container')?.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-ops-metrics-form]');
    if (!form) return;
    e.preventDefault();
    const jobId = form.getAttribute('data-ops-metrics-form');
    const fd = new FormData(form);
    const views = Number(fd.get('views') || 0);
    const likes = Number(fd.get('likes') || 0);
    const saves = Number(fd.get('saves') || 0);
    try {
      await apiJson('/api/jobs/ops', {
        method: 'POST',
        body: JSON.stringify({ jobId, metrics: { views, likes, saves } }),
      });
      form.reset();
      await refreshJobsRoom();
      showToast('已将运营复盘数据写入 analytics/metrics.json');
    } catch (err) {
      showToast('保存数据失败：' + err.message);
    }
  });
`;
