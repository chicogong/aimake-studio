import { VIDEO_CAPTION_CONTROL } from './video-captions.js';

export const VIDEO_EDITOR_MARKUP = `
  <section class="drawer workspace-view" id="drawer-video-editor" aria-labelledby="video-editor-title">
    <header class="drawer-head">
      <div>
        <h2 class="drawer-title" id="video-editor-title" tabindex="-1">编辑字幕与片段</h2>
        <p class="drawer-sub" id="video-editor-source"></p>
      </div>
      <div class="video-editor-head-actions">
        <button type="button" class="btn btn-ghost btn-sm" id="video-editor-back">返回成片</button>
        <button type="submit" form="video-edit-form" class="btn btn-primary" id="video-edit-save" disabled>另存并预览</button>
      </div>
    </header>
    <div class="drawer-body">
      <p id="video-editor-status" role="status"></p>
      <form id="video-edit-form" hidden>
        <fieldset class="video-editor-fields">
          <div class="video-editor-overview">
            <div>
              <video id="video-editor-preview" controls playsinline preload="metadata" aria-label="已保存的成片"></video>
              <div class="video-edit-player-mode"><span id="video-editor-mode">当前成片</span>${VIDEO_CAPTION_CONTROL}<button type="button" class="btn btn-sm" id="video-edit-show-cut" hidden>回到成片</button></div>
            </div>
            <div>
              <p id="video-edit-runtime"></p>
              <label class="field-label" for="video-edit-audio">成片音轨</label>
              <select class="search-input" id="video-edit-audio">
                <option value="original">保留原声</option>
                <option value="muted">静音</option>
                <option value="narration">按字幕生成系统旁白</option>
              </select>
              <button type="button" class="btn btn-sm" id="video-edit-ai">交给 AI</button>
            </div>
          </div>
          <section aria-labelledby="video-edit-clips-title">
            <h3 id="video-edit-clips-title">片段顺序</h3>
            <p class="delivery-note">起止时间使用原片秒数。按列表顺序拼接成片。</p>
            <div id="video-edit-clips"></div>
            <div class="video-edit-pager" data-pager="clips"></div>
          </section>
          <section aria-labelledby="video-edit-captions-title">
            <h3 id="video-edit-captions-title">原片字幕</h3>
            <p class="delivery-note">调整文字和时间后，成片字幕会随片段重排。</p>
            <div id="video-edit-captions"></div>
            <div class="video-edit-pager" data-pager="captions"></div>
          </section>
          <div class="video-editor-actions">
            <button type="button" class="btn btn-sm" id="video-edit-undo">撤销修改</button>
            <button type="button" class="btn btn-sm" id="video-edit-reset">恢复本版</button>
          </div>
        </fieldset>
        <div id="video-edit-job" hidden>
          <label id="video-edit-job-label" for="video-edit-progress">正在生成新版本…</label>
          <progress id="video-edit-progress"></progress>
          <button class="btn btn-sm" type="button" id="video-edit-cancel">取消本次生成</button>
        </div>
        <p class="delivery-note" id="video-edit-draft-status" role="status"></p>
      </form>
    </div>
  </section>`;

export const VIDEO_EDITOR_STYLE = `
  #drawer-video-editor .drawer-head { align-items: center; gap: 8px; flex-wrap: wrap; }
  .video-editor-head-actions { display: flex; gap: 4px; align-items: center; margin-inline-start: auto; }
  #video-editor-source { overflow-wrap: anywhere; }
  .video-edit-player-mode { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; margin-top: 5px; font-size: 12px; color: var(--ink-secondary); }
  .video-edit-player-mode button[hidden] { display: none; }


  #video-editor-status:empty, #video-edit-draft-status:empty { display: none; }
  #video-edit-form[hidden] { display: none; }
  .video-editor-fields { min-width: 0; border: 0; padding: 0; margin: 0; }
  .video-editor-overview { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); align-items: center; gap: 12px 20px; }
  .video-editor-overview video { display: block; width: 100%; max-height: 235px; background: #101114; border-radius: 8px; }
  .video-editor-overview select { display: block; max-width: 100%; margin-bottom: 9px; }
  #video-edit-runtime { font-variant-numeric: tabular-nums; font-size: 13px; }
  .video-editor-fields section { border-top: 1px solid var(--border); margin-top: 20px; padding-top: 14px; }
  .video-editor-fields h3 { margin: 0; font-size: 15px; }
  .video-editor-fields .delivery-note { margin: 3px 0 9px; }
  .video-edit-row { display: grid; gap: 5px 10px; padding: 9px 0; border-bottom: 1px solid var(--border); min-width: 0; }
  .video-edit-fields, .video-edit-controls, .video-editor-actions, .video-edit-pager { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  .video-edit-row b { min-width: 2.4em; font-size: 12px; color: var(--ink-secondary); font-variant-numeric: tabular-nums; }
  .video-edit-fields label { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--ink-secondary); }
  .video-edit-fields input { width: 6.5em; max-width: 28vw; font-variant-numeric: tabular-nums; }
  .video-edit-row textarea { width: 100%; min-width: 0; resize: vertical; }
  .video-edit-pager:not(:empty) { margin-top: 8px; }
  .video-editor-actions { margin-top: 18px; }
  #video-edit-save { margin-inline-start: auto; }
  #video-edit-job:not([hidden]) { position: sticky; bottom: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 9px; border: 1px solid var(--border); background: var(--surface); }
  #video-edit-job progress { flex: 1 1 70px; min-width: 50px; max-width: 160px; }

`;

export const VIDEO_EDITOR_SCRIPT = String.raw`
  let videoEditor;
  let videoEditorRequest = 0;
  const videoEditForm = $('video-edit-form');
  const editPageSize = 12;
  const secondsLabel = ms => (ms / 1000).toFixed(3).replace(/\.?0+$/, '') || '0';
  const mediaProjectId = rel => /^video-cuts\/(video-[a-f0-9-]+)\/(?:rough-cut\.mp4|edit-list\.json|(?:rough-cut|transcript)\.srt)$/.exec(rel)?.[1];
  function editableVideoFields(data) {
    return { clips: data.clips, captions: data.captions, audioMode: data.audioMode };
  }
  function notifyVideoDraft(record, message) {
    if (record && videoEditor?.draft === record) $('video-edit-draft-status').textContent = message;
  }
  let videoRangeTimer;
  function clearVideoEditor() {
    videoEditorRequest++;
    clearTimeout(videoRangeTimer);
    if (videoEditor?.draft) void flushMarkdownDraft(videoEditor.draft);
    videoEditor = undefined;
    clearVideoCaptions($('video-editor-preview'));
    videoEditForm.querySelector('[data-caption-toggle]').checked = true;
    $('video-editor-preview').removeAttribute('src');
    $('video-editor-preview').load();
    videoEditForm.hidden = true;
    $('video-edit-job').hidden = true;
    $('video-edit-save').disabled = true;
    $('video-editor-status').textContent = '';
    $('video-editor-source').textContent = '';
    $('video-edit-draft-status').textContent = '';
    $('video-edit-clips').replaceChildren();
    $('video-edit-captions').replaceChildren();
  }
  function resetVideoEditButtons() {
    const e = videoEditor;
    const total = e.values.clips.reduce((sum, c) => sum + Math.max(0, c.sourceEndMs - c.sourceStartMs), 0);
    $('video-edit-runtime').textContent = '原片 ' + secondsLabel(e.data.sourceDurationMs) + ' 秒 · 当前剪辑 ' + secondsLabel(total) + ' 秒';
    $('video-edit-undo').disabled = !e.history.length;
    $('video-edit-reset').disabled = !e.draft.value;
    $('video-edit-save').textContent = e.disconnected ? '重新连接' : '另存并预览';
    $('video-edit-save').disabled = e.saving || (!e.disconnected && !e.draft.value);
  }
  function rememberVideoEdit() {
    const e = videoEditor;
    const encoded = JSON.stringify(e.values);
    e.draft.value = encoded === e.original ? null : encoded;
    mirrorMarkdownDraft(e.draft);
    clearTimeout(e.draft.timer);
    e.draft.timer = setTimeout(() => flushMarkdownDraft(e.draft), 180);
    const message = e.draft.value === e.draft.diskValue && !e.draft.pending
      ? '草稿已保存在工作区。预览显示已保存的版本。' : '编辑中，预览显示已保存的版本。';
    notifyVideoDraft(e.draft, e.draft.value ? message : '');
    resetVideoEditButtons();
  }
  function checkpointVideoEdit() {
    const e = videoEditor;
    e.history.push(JSON.stringify(e.values));
    if (e.history.length > 12) e.history.shift();
  }
  function editorButton(label, action, index, aria, disabled) {
    return '<button type="button" class="btn btn-sm" data-edit-action="' + action + '" data-index="' + index + '" aria-label="' + esc(aria) + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
  }
  function videoEditRows(group) {
    const e = videoEditor;
    const entries = e.values[group];
    const isClip = group === 'clips';
    const label = isClip ? '片段' : '字幕';
    const pages = Math.max(1, Math.ceil(entries.length / editPageSize));
    e.page[group] = Math.min(e.page[group], pages - 1);
    const start = e.page[group] * editPageSize;
    const timeInput = (item, i, field, name) => '<label>' + name + '<input class="search-input" type="number" inputmode="decimal" required min="0" step="0.001" max="' + e.data.sourceDurationMs / 1000 + '" data-field="' + field + '" aria-label="' + label + (i + 1) + name + '秒" value="' + (item[field] == null ? '' : Number(item[field]) / 1000) + '"></label>';
    $('video-edit-' + group).innerHTML = entries.slice(start, start + editPageSize).map((item, offset) => {
      const i = start + offset;
      const preview = e.data.sourceVideo ? editorButton(isClip ? '预览' : '试听', 'preview', i, '播放原片' + label + (i + 1), false) : '';
      const controls = isClip ? '<span class="video-edit-controls">' + preview +
        editorButton('上移', 'up', i, '上移片段' + (i + 1), i === 0) +
        editorButton('下移', 'down', i, '下移片段' + (i + 1), i === entries.length - 1) +
        editorButton('复制', 'duplicate', i, '复制片段' + (i + 1), entries.length >= 600) +
        editorButton('移除', 'remove', i, '移除片段' + (i + 1), entries.length <= 1) + '</span>' : preview;
      return '<div class="video-edit-row" data-group="' + group + '" data-index="' + i + '"><div class="video-edit-fields"><b>' + label + (i + 1) + '</b>' +
        timeInput(item, i, 'sourceStartMs', '开始') + timeInput(item, i, 'sourceEndMs', '结束') + controls + '</div>' +
        (isClip ? '' : '<textarea class="search-input" rows="2" required data-field="text" aria-label="字幕' + (i + 1) + '文字">' + esc(item.text) + '</textarea>') + '</div>';
    }).join('');
    const pager = videoEditForm.querySelector('[data-pager="' + group + '"]');
    pager.innerHTML = pages === 1 ? '' : editorButton('上一页', 'previous', 0, label + '上一页', !e.page[group]) +
      '<span>' + (e.page[group] + 1) + ' / ' + pages + '</span>' +
      editorButton('下一页', 'next', 0, label + '下一页', e.page[group] === pages - 1);
  }
  const editPlayer = $('video-editor-preview');
  function showEditedCut(e) {
    clearTimeout(videoRangeTimer);
    e.range = null;
    editPlayer.pause();
    editPlayer.setAttribute('aria-label', '已保存的成片');
    $('video-editor-mode').textContent = '当前成片';
    $('video-edit-show-cut').hidden = true;
    editPlayer.src = e.data.video;
    setVideoCaptions(editPlayer, e.data.video, 'cut');
  }
  function checkRangeEnd() {
    clearTimeout(videoRangeTimer);
    const range = videoEditor?.range;
    if (!range?.started || editPlayer.paused || editPlayer.seeking) return;
    const secondsLeft = range.end - editPlayer.currentTime;
    if (secondsLeft <= 0.025) {
      editPlayer.pause();
      editPlayer.currentTime = Math.min(range.end, editPlayer.duration);
      range.started = false;
      return;
    }
    videoRangeTimer = setTimeout(checkRangeEnd, Math.max(15, 1000 * secondsLeft / (editPlayer.playbackRate || 1)));
  }
  function startRangePlayback() {
    const e = videoEditor, range = e?.range;
    if (!range || range.started || editPlayer.readyState < 1) return;
    range.started = true;
    editPlayer.currentTime = range.start;
    editPlayer.play().catch(() => {
      if (videoEditor === e && range === e.range && editPlayer.paused) {
        $('video-editor-status').textContent = '原片已定位，可以按播放键试听。';
      }
    });
  }
  function previewVideoRange(e, group, i) {
    const item = e.values[group][i];
    if (!Number.isSafeInteger(item.sourceStartMs) || !Number.isSafeInteger(item.sourceEndMs) ||
      item.sourceStartMs < 0 || item.sourceStartMs >= item.sourceEndMs || item.sourceEndMs > e.data.sourceDurationMs) {
      $('video-editor-status').textContent = '请先核对这一段的开始和结束时间。'; return;
    }
    if (!e.data.sourceVideo) return;
    const source = new URL(e.data.sourceVideo, location.href).href;
    clearTimeout(videoRangeTimer);
    editPlayer.pause();
    e.range = {start:item.sourceStartMs / 1000, end:item.sourceEndMs / 1000, started:false};
    const label = (group === 'clips' ? '原片 · 片段' : '原片 · 字幕') + (i + 1);
    editPlayer.setAttribute('aria-label', label);
    $('video-editor-mode').textContent = label + '　' + secondsLabel(item.sourceStartMs) + '–' + secondsLabel(item.sourceEndMs) + ' 秒';
    $('video-edit-show-cut').hidden = false;
    $('video-editor-status').textContent = '';
    if (editPlayer.src !== source) {
      editPlayer.src = source;
      setVideoCaptions(editPlayer, e.data.sourceVideo, 'source');
    } else startRangePlayback();
  }
  $('video-edit-show-cut').addEventListener('click', () => { if (videoEditor) showEditedCut(videoEditor); });
  editPlayer.addEventListener('loadedmetadata', startRangePlayback);
  for (const event of ['playing','seeked','ratechange','timeupdate']) editPlayer.addEventListener(event, checkRangeEnd);
  editPlayer.addEventListener('pause', () => clearTimeout(videoRangeTimer));
  editPlayer.addEventListener('error', () => {
    if (!videoEditor?.range) return;
    showEditedCut(videoEditor);
    $('video-editor-status').textContent = '浏览器无法预览这份原片，已切回成片。仍可按原片时间编辑。';
  });
  function renderVideoEditValues() {
    $('video-edit-audio').value = videoEditor.values.audioMode;
    videoEditRows('clips');
    videoEditRows('captions');
    resetVideoEditButtons();
  }
  async function openVideoEditor(project, trigger, message) {
    if (!project) return;
    clearVideoEditor();
    const epoch = workspaceEpoch;
    const workspace = state.workspaceDir;
    const request = videoEditorRequest;
    openDrawer('drawer-video-editor', 'deliver', trigger, $('video-editor-title'));
    $('video-editor-status').textContent = '正在读取剪辑工程…';
    try {
      const data = await apiJson('/api/video/edit-project?' + new URLSearchParams({project, workspace}));
      if (workspaceEpoch !== epoch || state.workspaceDir !== workspace || request !== videoEditorRequest) return;
      const original = JSON.stringify(editableVideoFields(data));
      const draft = restoreLocalDraft(data.draft, '', data.revision, 'video', project);
      let values = JSON.parse(original);
      let status = message || '';
      if (draft.value) {
        try {
          const recovered = JSON.parse(draft.value);
          if (!Array.isArray(recovered.clips) || !Array.isArray(recovered.captions) ||
            !['original', 'muted', 'narration'].includes(recovered.audioMode)) throw new Error();
          values = editableVideoFields(recovered);
          status = draft.baseHash === data.revision ? '已恢复这份版本的草稿。' : '原版有更新，请核对恢复的草稿。';
        } catch (_) { status = '草稿无法读取，已打开保存的版本。'; }
      }
      videoEditor = { workspace, project, data, original, values, draft, history: [], page:{clips:0,captions:0}, saving:false };
      $('video-editor-source').textContent = data.sourceName + ' · ' + project.slice(-6);
      showEditedCut(videoEditor);
      $('video-editor-status').textContent = status;
      videoEditForm.hidden = false;
      videoEditForm.querySelector('fieldset').disabled = false;
      renderVideoEditValues();
      const e = videoEditor;
      let previous;
      try {
        previous = sessionStorage.getItem(videoEditJobKey(e));
        e.jobDraftVersion = sessionStorage.getItem(videoEditJobKey(e) + ':draft-version') || null;
      } catch (_) {}
      if (previous) {
        e.jobId = previous;
        void finishVideoEdit(e, update => awaitStudioVideoJob(e.workspace, previous, update));
      }
    } catch (error) {
      if (epoch === workspaceEpoch && request === videoEditorRequest) $('video-editor-status').textContent = error.message;
    }
  }
  videoEditForm.addEventListener('input', event => {
    const e = videoEditor;
    if (!e || e.saving) return;
    const input = event.target;
    const row = input.closest('[data-group]');
    if (input.id !== 'video-edit-audio' && !row) return;
    if (e.lastInput !== input) checkpointVideoEdit();
    e.lastInput = input;
    if (input.id === 'video-edit-audio') e.values.audioMode = input.value;
    else {
      const value = input.dataset.field === 'text' ? input.value : input.value === '' ? null : Math.round(Number(input.value) * 1000);
      e.values[row.dataset.group][Number(row.dataset.index)][input.dataset.field] = value;
    }
    $('video-editor-status').textContent = '';
    rememberVideoEdit();
  });
  videoEditForm.addEventListener('focusout', () => { if (videoEditor) videoEditor.lastInput = null; });
  videoEditForm.addEventListener('click', event => {
    const button = event.target.closest('[data-edit-action]');
    if (!button || !videoEditor || videoEditor.saving) return;
    const e = videoEditor, action = button.dataset.editAction;
    const pager = button.closest('[data-pager]');
    if (pager) {
      e.page[pager.dataset.pager] += action === 'next' ? 1 : -1;
      videoEditRows(pager.dataset.pager);
      $('video-edit-' + pager.dataset.pager).querySelector('input')?.focus();
      return;
    }
    const i = Number(button.dataset.index), clips = e.values.clips;
    if (action === 'preview') { previewVideoRange(e, button.closest('[data-group]').dataset.group, i); return; }
    checkpointVideoEdit();
    let next = i;
    if (action === 'up' || action === 'down') {
      next += action === 'up' ? -1 : 1;
      [clips[i], clips[next]] = [clips[next], clips[i]];
    } else if (action === 'duplicate') {
      clips.splice(i + 1, 0, {...clips[i]}); next++;
    } else if (action === 'remove') {
      clips.splice(i, 1); next = Math.min(i, clips.length - 1);
    }
    e.page.clips = Math.floor(next / editPageSize);
    videoEditRows('clips');
    $('video-edit-clips').querySelector('[data-index="' + next + '"] input')?.focus();
    rememberVideoEdit();
  });
  $('video-edit-undo').addEventListener('click', () => {
    if (!videoEditor?.history.length) return;
    videoEditor.values = JSON.parse(videoEditor.history.pop());
    renderVideoEditValues(); rememberVideoEdit();
  });
  $('video-edit-reset').addEventListener('click', () => {
    if (!videoEditor) return;
    checkpointVideoEdit();
    videoEditor.values = JSON.parse(videoEditor.original);
    renderVideoEditValues(); rememberVideoEdit();
  });
  function checkVideoEdit(e) {
    for (const group of ['clips','captions']) {
      const i = e.values[group].findIndex(row => !Number.isSafeInteger(row.sourceStartMs) ||
        !Number.isSafeInteger(row.sourceEndMs) || row.sourceStartMs < 0 ||
        row.sourceEndMs > e.data.sourceDurationMs || row.sourceEndMs - row.sourceStartMs < (group === 'clips' ? 40 : 1) ||
        (group === 'captions' && !row.text.trim()));
      if (i < 0) continue;
      e.page[group] = Math.floor(i / editPageSize);
      videoEditRows(group);
      $('video-edit-' + group).querySelector('[data-index="' + i + '"] input')?.focus();
      throw new Error((group === 'clips' ? '片段' : '字幕') + (i + 1) + '：请核对原片时间范围' +
        (group === 'clips' ? '，至少保留 0.04 秒。' : '和字幕文字。'));
    }
  }
  function videoEditJobKey(e) {
    return 'aimake-video-edit-job:' + JSON.stringify([e.workspace, e.project, e.data.revision]);
  }
  function showVideoJob(e, update) {
    if (videoEditor !== e || e.workspace !== state.workspaceDir) return false;
    const completed = Number(update.completed), total = Number(update.total);
    const count = Number.isFinite(completed) && Number.isFinite(total) && total > 0;
    const progress = $('video-edit-progress');
    if (update.status === 'running' && e.jobId && !e.cancelling) $('video-edit-cancel').disabled = false;
    if (count) { progress.max = total; progress.value = completed; }
    else progress.removeAttribute('value');
    $('video-edit-job-label').textContent = (update.step || '生成新版本') +
      (count ? ' · ' + completed + '/' + total : '');
  }
  async function finishVideoEdit(e, operation) {
    const epoch = workspaceEpoch, request = videoEditorRequest;
    const current = () => videoEditor === e && epoch === workspaceEpoch && request === videoEditorRequest;
    let handled = false;
    e.saving = true;
    e.disconnected = false;
    e.cancelling = false;
    $('video-edit-save').disabled = true;
    videoEditForm.querySelector('fieldset').disabled = true;
    $('video-edit-job').hidden = false;
    $('video-edit-cancel').disabled = true;
    showVideoJob(e, {step:'准备生成新版本'});
    $('video-editor-status').textContent = '';
    try {
      const result = await operation(update => showVideoJob(e, update));
      if (epoch === workspaceEpoch) {
        const media = await apiJson('/api/media').catch(() => null);
        if (media && epoch === workspaceEpoch) { state.media = media.items || []; renderSidebar(); }
      }
      if (!current() || !$('drawer-video-editor').classList.contains('open')) return;
      handled = true;
      let message = '已另存新版，预览已更新。';
      if (e.jobDraftVersion === e.draft.version && e.draft.value === e.draft.diskValue) {
        e.draft.value = null;
        mirrorMarkdownDraft(e.draft);
        await flushMarkdownDraft(e.draft);
      } else {
        message += '原版本上较新的草稿仍保留。';
      }
      if (current()) await openVideoEditor(result.project, $('video-editor-title'), message);
    } catch (error) {
      if (current() && $('drawer-video-editor').classList.contains('open')) {
        handled = error.videoJobTerminal === true || !e.jobId;
        e.disconnected = !handled;
        $('video-editor-status').textContent = e.disconnected ? '连接已中断，请重新连接查看这次生成的结果。' : error.message;
      }
    } finally {
      e.saving = false;
      // An editor left during rendering can reconnect to its job when it reopens.
      if (handled && e.jobId && !studioVideoPageLeaving) {
        try {
          const key = videoEditJobKey(e);
          if (sessionStorage.getItem(key) === e.jobId) {
            sessionStorage.removeItem(key);
            sessionStorage.removeItem(key + ':draft-version');
          }
        } catch (_) {}
        e.jobId = null;
      }
      if (current()) {
        $('video-edit-job').hidden = true;
        videoEditForm.querySelector('fieldset').disabled = Boolean(e.disconnected);
        resetVideoEditButtons();
      }
    }
  }
  videoEditForm.addEventListener('submit', async event => {
    event.preventDefault();
    const e = videoEditor;
    if (!e || e.saving) return;
    if (e.disconnected && e.jobId) {
      await finishVideoEdit(e, update => awaitStudioVideoJob(e.workspace, e.jobId, update));
      return;
    }
    if (!e.draft.value) return;
    try { checkVideoEdit(e); }
    catch (error) { $('video-editor-status').textContent = error.message; return; }
    await finishVideoEdit(e, async onUpdate => {
      await flushMarkdownDraft(e.draft);
      return runStudioVideoJob('/api/video/edit-project', {
        workspaceDir:e.workspace, project:e.project, revision:e.data.revision, ...e.values,
      }, { onUpdate, onId:id => {
        e.jobId = id;
        e.jobDraftVersion = e.draft.version;
        try {
          const key = videoEditJobKey(e);
          sessionStorage.setItem(key, id);
          sessionStorage.setItem(key + ':draft-version', e.jobDraftVersion || '');
        } catch (_) {}
        if (videoEditor === e) $('video-edit-cancel').disabled = false;
      }});
    });
  });
  $('video-edit-cancel').addEventListener('click', async () => {
    const e = videoEditor;
    if (!e?.saving || !e.jobId) return;
    e.cancelling = true;
    $('video-edit-cancel').disabled = true;
    try {
      // The first click may arrive while the local server is registering the upload.
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const snapshot = await readStudioVideoJob(e.workspace, e.jobId);
          if (snapshot.status === 'running') await cancelStudioVideoJob(e.workspace, e.jobId);
          break;
        } catch (error) {
          if (error.status !== 404 || attempt === 3) throw error;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    } catch (error) {
      if (videoEditor === e && e.saving) {
        e.cancelling = false;
        $('video-editor-status').textContent = error.message;
        $('video-edit-cancel').disabled = false;
      }
    }
  });
  $('video-edit-ai').addEventListener('click', () => {
    const e = videoEditor;
    if (!e?.data.workspaceFiles) return;
    const paths = e.data.workspaceFiles;
    const goal = '我正在编辑视频《' + e.data.sourceName + '》。请读取这个已保存版本的剪辑表 ' + paths.editList +
      '、原片转录 ' + paths.transcript + '，必要时参考成片 ' + paths.video +
      '。项目 ' + e.project + '。请结合我的创作意图提出字幕或镜头顺序的调整，保留来源时间码。' +
      '可以用 aimake_video_project 读取，明确要生成候选时用 aimake_video_save_version 另存并保留原版。';
    openAiLauncher({goal, scope:'video'});
  });
  $('video-editor-back').addEventListener('click', () => {
    const e = videoEditor;
    openDrawer('drawer-export', 'deliver');
    if (!e) return;
    previewExportItem('video-cuts/' + e.project + '/rough-cut.mp4', 'mp4', e.data.sourceName + ' · 粗剪视频', '', e.data.video);
  });
`;
