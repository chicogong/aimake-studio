import { lucideIcon } from './icons.js';

export const JOBS_ROOM_CSS = `
  .room-badge {
    margin-left: auto;
    font-size: 11px;
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    color: var(--ink-muted);
    padding: 0 4px;
    line-height: 1.4;
  }
  .room-badge:empty { display: none; }

  .jobs-composer {
    padding: 0 0 18px;
    margin-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .jobs-idea-input {
    width: 100%;
    min-height: 76px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface-subtle);
    font-size: 13.5px;
    line-height: 1.55;
    resize: vertical;
    outline: none;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .jobs-idea-input:focus {
    border-color: var(--border-strong);
    background: var(--surface);
  }
  .jobs-composer-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 10px;
  }
  .jobs-channel-pills {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
  }
  .jobs-channel-pill {
    height: var(--compact-size);
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: transparent;
    color: var(--ink-secondary);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
  }
  .jobs-channel-pill:hover {
    border-color: var(--border-strong);
    color: var(--ink);
    background: var(--surface-hover);
  }
  .jobs-channel-pill.active {
    background: var(--surface-subtle);
    color: var(--ink);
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
    height: var(--compact-size);
    padding: 0 26px 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background-color: var(--surface);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2352524c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 8px center;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink);
    cursor: pointer;
    transition: border-color 0.12s ease, background-color 0.12s ease;
  }
  .jobs-template-select:hover {
    border-color: var(--border-strong);
    background-color: var(--surface-subtle);
  }
  .jobs-template-select:focus {
    outline: none;
    border-color: var(--ink);
  }

  .jobs-list {
    display: flex;
    flex-direction: column;
  }
  .job-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 16px;
    align-items: start;
    padding: 15px 0;
    border-bottom: 1px solid var(--border-subtle);
  }
  .job-row:last-child {
    border-bottom: 0;
  }
  .job-row-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .job-byline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    font-size: 11.5px;
    color: var(--ink-muted);
    font-variant-numeric: tabular-nums;
  }
  .job-stage-tag {
    font-weight: 600;
    color: var(--ink-secondary);
  }
  .job-stage-tag[data-stage="rendered"],
  .job-stage-tag[data-stage="published"] {
    color: var(--live);
  }
  .job-stage-tag[data-stage="assets_pending"] {
    color: var(--hot);
  }
  .job-row-title {
    margin: 0;
    font-size: 15.5px;
    font-weight: 620;
    color: var(--ink);
    line-height: 1.4;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .job-next-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 12.5px;
    color: var(--ink-secondary);
    line-height: 1.5;
  }
  .job-next-role {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--ink);
    margin-right: 4px;
  }
  .job-row-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding-top: 2px;
  }

  .ops-kpi-strip {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    padding: 0 0 16px;
    margin-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .ops-kpi-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .ops-kpi-label {
    font-size: 11.5px;
    color: var(--ink-muted);
  }
  .ops-kpi-value {
    font-size: 22px;
    font-weight: 650;
    color: var(--ink);
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .ops-row {
    padding: 15px 0;
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ops-row:last-child {
    border-bottom: 0;
  }
  .ops-row-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px 12px;
  }
  .ops-channel-list {
    display: flex;
    flex-direction: column;
  }
  .ops-channel-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    padding: 8px 0;
    border-top: 1px solid var(--border-subtle);
  }
  .ops-channel-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .ops-channel-name {
    font-size: 13px;
    font-weight: 550;
    color: var(--ink);
  }
  .ops-channel-files {
    font-size: 11.5px;
    color: var(--ink-muted);
    font-family: var(--font-mono);
    overflow-wrap: anywhere;
  }
  .ops-metrics-details {
    margin-top: 2px;
  }
  .ops-metrics-details summary {
    font-size: 12px;
    color: var(--ink-secondary);
    cursor: pointer;
    user-select: none;
  }
  .ops-metrics-details summary:hover {
    color: var(--ink);
  }
  .ops-metrics-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }
  .ops-metric-input {
    width: 104px;
    height: var(--compact-size);
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    outline: none;
    transition: border-color 0.12s ease;
  }
  .ops-metric-input:focus {
    border-color: var(--border-strong);
  }

  @media (max-width: 640px) {
    .job-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 10px;
    }
    .ops-kpi-strip {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
`;

export const JOBS_ROOM_MARKUP = `
  <section class="drawer workspace-view" id="drawer-jobs" role="region" aria-labelledby="jobs-title">
    <div class="drawer-head">
      <div>
        <h2 class="drawer-title" id="jobs-title" tabindex="-1">任务总线</h2>
        <p class="drawer-sub">抛出想法即生成本地 <code>jobs/&lt;id&gt;/</code> 任务包，交由本地 AI Agent 协同完成调研、配图、成稿与发布复盘。</p>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <button class="btn btn-ghost btn-sm" type="button" id="btn-refresh-jobs">${lucideIcon('rotateCcw', 'ic ic-sm')} 刷新</button>
        <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>${lucideIcon('chevronLeft', 'ic ic-sm')} 返回作品</button>
      </div>
    </div>
    <div class="drawer-body">
      <div class="workspace-tabs" role="tablist" aria-label="任务总线视图">
        <button type="button" class="workspace-tab active" role="tab" aria-selected="true" data-jobs-tab="inbox">任务收件箱</button>
        <button type="button" class="workspace-tab" role="tab" aria-selected="false" data-jobs-tab="ops">发布与运营</button>
      </div>

      <div id="jobs-panel-inbox" role="tabpanel">
        <div class="jobs-composer">
          <textarea class="jobs-idea-input" id="job-idea-input" placeholder="抛出一个想法或主题（例如：拆解 2026 年极简硬件与触觉旋钮回潮，对比 3 款代表产品并生成小红书图文 + 公众号长文）…"></textarea>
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
              <button type="button" class="btn btn-primary btn-sm" id="btn-create-job">${lucideIcon('plus', 'ic ic-sm')} 创建任务</button>
            </div>
          </div>
        </div>

        <div class="jobs-list" id="jobs-list-container" aria-live="polite">
          <div class="nav-empty">正在读取当前工作区的任务总线…</div>
        </div>
      </div>

      <div id="jobs-panel-ops" role="tabpanel" hidden>
        <div class="ops-kpi-strip" id="ops-kpi-grid">
          <div class="ops-kpi-item"><span class="ops-kpi-label">本地任务</span><span class="ops-kpi-value" id="ops-kpi-total">0</span></div>
          <div class="ops-kpi-item"><span class="ops-kpi-label">待发布渠道</span><span class="ops-kpi-value" id="ops-kpi-pending">0</span></div>
          <div class="ops-kpi-item"><span class="ops-kpi-label">已上线渠道</span><span class="ops-kpi-value" id="ops-kpi-published">0</span></div>
          <div class="ops-kpi-item"><span class="ops-kpi-label">累计曝光</span><span class="ops-kpi-value" id="ops-kpi-views">0</span></div>
        </div>
        <div class="jobs-list" id="ops-list-container" aria-live="polite">
          <div class="nav-empty">渲染任意任务后，发布交接包与运营复盘记录会出现在这里。</div>
        </div>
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
  state.jobsTab = 'inbox';

  function setRoomNavActive(viewName) {
    const jobsSide = $('btn-sidebar-jobs');
    if (jobsSide) {
      const active = viewName === 'jobs' || viewName === 'ops';
      jobsSide.classList.toggle('active', active);
      if (active) jobsSide.setAttribute('aria-current', 'page');
      else jobsSide.removeAttribute('aria-current');
    }
  }

  function switchJobsTab(tabName) {
    const next = tabName === 'ops' ? 'ops' : 'inbox';
    state.jobsTab = next;
    document.querySelectorAll('[data-jobs-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-jobs-tab') === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const inboxPanel = $('jobs-panel-inbox');
    const opsPanel = $('jobs-panel-ops');
    if (inboxPanel) inboxPanel.hidden = next !== 'inbox';
    if (opsPanel) opsPanel.hidden = next !== 'ops';
  }

  function openJobsRoom(tabName = 'inbox') {
    closeSettings(false);
    openDrawer('drawer-jobs', 'jobs');
    switchJobsTab(tabName);
    setRoomNavActive('jobs');
    $('jobs-title')?.focus({ preventScroll: true });
    refreshJobsRoom();
  }

  function openOpsRoom() {
    openJobsRoom('ops');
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
            '<article class="job-row" data-job-id="' + esc(m.id) + '">' +
              '<div class="job-row-main">' +
                '<div class="job-byline">' +
                  '<span class="job-stage-tag" data-stage="' + esc(job.stage) + '">' + esc(stageLabel) + '</span>' +
                  '<span>' + esc(channels) + '</span>' +
                  '<span>调研 ' + c.sources + '</span>' +
                  '<span>配图 ' + c.assetsReady + '/' + c.assetsRequested + '</span>' +
                  '<span>' + c.slides + ' 页</span>' +
                  '<span>产物 ' + c.renders + '</span>' +
                '</div>' +
                '<h4 class="job-row-title">' + esc(m.title) + '</h4>' +
                '<div class="job-next-line">' +
                  '<span><span class="job-next-role">[' + esc(job.nextAction?.role || 'agent') + ']</span>' + esc(job.nextAction?.summary || '') + '</span>' +
                  '<button type="button" class="btn btn-ghost btn-xs" data-job-copy-cmd="' + esc(nextCmd) + '">复制指令</button>' +
                '</div>' +
              '</div>' +
              '<div class="job-row-actions">' +
                '<button type="button" class="btn btn-sm" data-job-open="' + esc(m.id) + '">打开舞台</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-job-sync="' + esc(m.id) + '">同步</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-job-render="' + esc(m.id) + '">渲染</button>' +
              '</div>' +
            '</article>'
          );
        }).join('');
      }
    }

    // Render Ops tab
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
          '<div class="nav-empty">暂无已生成的发布交接包。在「任务收件箱」点击「渲染」，或运行 <code>aimake job render</code>。</div>';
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
                  '<span class="ops-channel-name">' + esc(label) + '</span>' +
                  '<span class="ops-channel-files">' + esc((it.files || []).join(', ') || '无产物') + (it.publishedUrl ? ' · ' + esc(it.publishedUrl) : '') + '</span>' +
                '</div>' +
                '<div>' +
                  (isPub
                    ? '<span class="job-stage-tag" data-stage="published">已上线</span>'
                    : '<button type="button" class="btn btn-sm" data-ops-mark-pub="' + esc(m.id) + '" data-ops-channel="' + esc(it.channel) + '">标记已发布</button>') +
                '</div>' +
              '</div>'
            );
          }).join('');
          const metricSummary = latest
            ? '曝光 ' + (latest.views || 0) + ' · 点赞 ' + (latest.likes || 0) + ' · 收藏 ' + (latest.saves || 0)
            : '尚未记录发布后数据';
          return (
            '<article class="ops-row" data-ops-job="' + esc(m.id) + '">' +
              '<div class="ops-row-head">' +
                '<h4 class="job-row-title">' + esc(m.title) + '</h4>' +
                '<div class="job-byline">' +
                  '<span class="job-stage-tag" data-stage="' + esc(job.stage) + '">' + esc(JOB_STAGE_LABELS[job.stage] || job.stage) + '</span>' +
                  '<span>' + esc(metricSummary) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="ops-channel-list">' + rows + '</div>' +
              '<details class="ops-metrics-details">' +
                '<summary>记录发布后数据</summary>' +
                '<form class="ops-metrics-form" data-ops-metrics-form="' + esc(m.id) + '">' +
                  '<input type="number" min="0" class="ops-metric-input" name="views" placeholder="曝光 / 阅读" />' +
                  '<input type="number" min="0" class="ops-metric-input" name="likes" placeholder="点赞" />' +
                  '<input type="number" min="0" class="ops-metric-input" name="saves" placeholder="收藏" />' +
                  '<button type="submit" class="btn btn-sm">保存数据</button>' +
                '</form>' +
              '</details>' +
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

  $('btn-sidebar-jobs')?.addEventListener('click', () => openJobsRoom('inbox'));
  $('btn-refresh-jobs')?.addEventListener('click', refreshJobsRoom);
  document.querySelectorAll('[data-jobs-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchJobsTab(btn.getAttribute('data-jobs-tab') || 'inbox'));
  });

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
