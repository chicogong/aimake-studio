export const VIDEO_INTAKE_SCRIPT = String.raw`
  const videoFile = $('video-source-file');
  const existingSource = $('video-existing-source');
  const existingPreview = $('video-existing-preview');
  const existingPlayer = existingPreview.querySelector('video');
  function updateImportedPreview() {
    const rel = existingSource.value;
    existingPreview.hidden = !rel;
    if (!rel) existingPreview.open = false;
    const url = rel && existingPreview.open
      ? '/api/video/imported-source?' + new URLSearchParams({workspace:state.workspaceDir,rel}) : null;
    if (url === existingPlayer.getAttribute('src')) return;
    existingPlayer.pause();
    existingPreview.querySelector('[role="status"]').textContent = '';
    if (url) existingPlayer.src = url;
    else { existingPlayer.removeAttribute('src'); existingPlayer.load(); }
  }
  existingPreview.addEventListener('toggle', updateImportedPreview);
  existingPlayer.addEventListener('error', () => {
    if (existingPlayer.getAttribute('src')) existingPreview.querySelector('[role="status"]').textContent = '浏览器无法播放此原片格式，仍可生成粗剪。';
  });
  let sourceListRequest = 0;
  async function refreshImportedSources(workspace) {
    const request = ++sourceListRequest;
    const data = await apiJson('/api/video/sources?' + new URLSearchParams({workspace})).catch(() => null);
    if (!data || request !== sourceListRequest || workspace !== state.workspaceDir) return;
    const selected = existingSource.value;
    existingSource.replaceChildren(new Option('选择原片…', ''));
    const sources = data.sources.map(source => ({
      ...source, label: source.name + ' · ' + new Date(source.modifiedAt).toLocaleString() + ' · ' + Math.ceil(source.bytes / 1024) + ' KB'
    }));
    const seen = new Set(), duplicate = new Set();
    for (const source of sources) {
      if (seen.has(source.label)) duplicate.add(source.label);
      seen.add(source.label);
    }
    for (const source of sources) {
      const folder = source.rel.split('/').at(-2);
      const id = folder.startsWith('upload-') ? folder.slice('upload-'.length) : '工作区原件';
      const option = new Option((duplicate.has(source.label) ? id + ' · ' : '') + source.label, source.rel);
      option.title = source.rel;
      existingSource.add(option);
    }
    existingSource.value = selected;
    updateImportedPreview();
    $('video-existing-field').hidden = !data.sources.length;
  }
  videoFile.closest('details').addEventListener('toggle', event => {
    if (event.currentTarget.open && state.workspaceDir) void refreshImportedSources(state.workspaceDir);
  });

  const videoLink = $('video-source-url');
  const videoSub = $('video-subtitle-file');
  const videoLanguage = $('video-language');
  const cutStatus = $('video-cut-status');
  $('video-tools').addEventListener('toggle', async event => {
    if (!event.currentTarget.open) return;
    const output = $('video-tools-status');
    output.textContent = '正在检查…';
    try {
      const tools = await apiJson('/api/video/capabilities');
      const missing = [!tools.ffmpeg && 'FFmpeg', !tools.ffprobe && 'ffprobe'].filter(Boolean);
      const details = [missing.length ? '视频剪辑需要安装 ' + missing.join('、') + '。' : '视频剪辑与外挂字幕已就绪。'];
      if (tools.transcriptionReady) details.push('本地语音识别已就绪，模型 ' + tools.model + '。');
      else {
        details.push('可为已导入的原片选择 SRT/VTT 字幕，再点「生成粗剪」。');
        if (!tools.whisper) details.push('识别无字幕原片需要 whisper-cli。');
        if (!tools.model) details.push('可将多语模型放入 ~/.aimake/models/whisper/，或用 AIMAKE_WHISPER_MODEL 指定。');
      }
      output.textContent = details.join(' ');
    } catch (error) { output.textContent = error.message; }
  });
  const cutButton = $('btn-video-cut');
  const cutResults = $('video-cut-results');
  let videoGeneration = 0;
  let savedVideo;
  let activeIntakeJob = null;
  let uploadingVideo = null;
  const cutCancel = $('btn-video-cancel');
  const intakeJobKey = workspace => 'aimake-video-intake:' + workspace;
  function rememberIntakeJob(workspace, id) {
    try {
      if (id) sessionStorage.setItem(intakeJobKey(workspace), id);
      else sessionStorage.removeItem(intakeJobKey(workspace));
    } catch {}
  }
  function lockVideoInput(locked) {
    videoLanguage.disabled = locked;
    cutButton.disabled = videoFile.disabled = videoLink.disabled = videoSub.disabled = existingSource.disabled = locked;
    cutCancel.hidden = !locked;
    cutCancel.disabled = false;
  }
  function releaseIntakeJob(workspace, terminal) {
    if (terminal && !studioVideoPageLeaving) rememberIntakeJob(workspace, null);
    activeIntakeJob = null;
    uploadingVideo = null;
    lockVideoInput(false);
  }
  function showVideoJobStep(job) {
    if (job.status === 'running') {
      cutStatus.textContent = job.step + (job.total > 0 ? '（' + job.completed + '/' + job.total + '）' : '') + '…';
    }
  }
  cutCancel.addEventListener('click', async () => {
    cutCancel.disabled = true;
    cutStatus.textContent = '正在取消…';
    if (uploadingVideo) { uploadingVideo.abort(); return; }
    const running = activeIntakeJob;
    if (!running) return;
    try {
      await cancelStudioVideoJob(running.workspace, running.id);
    } catch (error) {
      if (activeIntakeJob === running) { cutStatus.textContent = error.message; cutCancel.disabled = false; }
    }
  });

  function resetVideoResults() {
    videoGeneration++;
    cutStatus.textContent = '';
    cutResults.hidden = true;
    delete $('video-cut-open-editor').dataset.project;
    clearVideoCaptions($('video-cut-player'));
    cutResults.querySelector('[data-caption-toggle]').checked = true;
    $('video-cut-player').removeAttribute('src');
    $('video-cut-player').load();
    lockVideoInput(false);
  }
  function resetVideoIntake() {
    clearVideoEditor();
    activeIntakeJob = null;
    uploadingVideo = null;
    resetVideoResults();
    savedVideo = undefined;
    videoFile.value = '';
    videoLink.value = '';
    videoSub.value = '';
    videoLanguage.value = 'auto';
    existingSource.value = '';
    updateImportedPreview();
    $('video-existing-field').hidden = true;
  }
  async function showFinishedVideo(result, current) {
      const player = $('video-cut-player');
      player.src = result.video;
      setVideoCaptions(player, result.video, 'cut');
      for (const [id, key] of [['video-cut-download','video'],['video-cut-captions','captions'],['video-cut-transcript','transcript'],['video-cut-edit-list','editList']]) {
        $(id).href = result[key] + '&download=1';
      }
      $('video-cut-open-editor').dataset.project = result.project || mediaProjectId(new URL(result.video, location.origin).searchParams.get('rel'));
      cutResults.hidden = false;
      const source = {sidecar:'上传字幕',embedded:'内嵌字幕',whisper:'本地语音识别'}[result.transcriptSource] || '字幕';
      cutStatus.textContent = source + ' · 原片 ' + (result.sourceDurationMs/1000).toFixed(1) + ' 秒，粗剪 ' + (result.cutDurationMs/1000).toFixed(1) + ' 秒，共 ' + result.clipCount + ' 段。';
      const media = await apiJson('/api/media').catch(() => null);
      if (current() && media) { state.media = media.items || []; renderSidebar(); }
  }
  async function restoreIntakeVideoJob(workspace) {
    if (videoFile.closest('details').open) void refreshImportedSources(workspace);
    let id;
    try { id = sessionStorage.getItem(intakeJobKey(workspace)); } catch {}
    if (!id) return;
    const generation = videoGeneration;
    const current = () => generation === videoGeneration && workspace === state.workspaceDir;
    activeIntakeJob = {workspace, id};
    let terminal = false;
    lockVideoInput(true);
    try {
      const result = await awaitStudioVideoJob(workspace, id, job => {
        if (!current()) return false;
        showVideoJobStep(job);
      });
      terminal = true;
      if (current()) await showFinishedVideo(result, current);
    } catch (error) {
      terminal = error.videoJobTerminal === true;
      if (current()) cutStatus.textContent = error.message;
    } finally {
      if (current()) releaseIntakeJob(workspace, terminal);
    }
  }
  $('video-cut-open-editor').addEventListener('click', event => openVideoEditor(event.currentTarget.dataset.project, event.currentTarget));
  $('btn-import-video-instead').addEventListener('click', () => {
    closeAllModals();
    openPolishTab('intake');
    videoFile.closest('details').open = true;
    openDrawer('drawer-polish', 'intake', $('btn-import-deck'), videoFile);
  });
  existingSource.addEventListener('change', () => {
    updateImportedPreview();
    if (existingSource.value) { videoFile.value = ''; videoLink.value = ''; savedVideo = undefined; }
    resetVideoResults();
  });
  videoFile.addEventListener('change', () => {
    savedVideo = undefined;
    if (videoFile.files.length) { videoLink.value = ''; existingSource.value = ''; updateImportedPreview(); }
    resetVideoResults();
  });
  videoLink.addEventListener('input', () => {
    if (videoLink.value.trim()) { videoFile.value = ''; existingSource.value = ''; savedVideo = undefined; updateImportedPreview(); }
    resetVideoResults();
  });
  videoSub.addEventListener('change', resetVideoResults);
  cutButton.addEventListener('click', async () => {
    const file = videoFile.files[0];
    const link = videoLink.value.trim();
    const sidecar = videoSub.files[0];
    const workspace = state.workspaceDir;
    const existing = existingSource.value;
    if (!workspace || (!file && !link && !existing)) { cutStatus.textContent = '请选择视频或填写可下载的视频直链。'; return; }
    if (file && file.size > 300 * 1024 * 1024) { cutStatus.textContent = '请选择 300 MiB 以内的视频。'; return; }
    if (sidecar && (sidecar.size > 2 * 1024 * 1024 || !/\.(srt|vtt)$/i.test(sidecar.name))) {
      cutStatus.textContent = '请选择 2 MiB 以内的 SRT 或 VTT 字幕。'; return;
    }
    if (link && !/^https?:\/\//i.test(link)) { cutStatus.textContent = '请输入公开 HTTP 或 HTTPS 视频直链。'; return; }
    resetVideoResults();
    let terminal = false;
    lockVideoInput(true);
    const generation = videoGeneration;
    const current = () => generation === videoGeneration && workspace === state.workspaceDir;
    try {
      let sourceRel = existing || undefined;
      if (file) {
        if (savedVideo?.file === file && savedVideo.workspace === workspace) sourceRel = savedVideo.rel;
        else {
          cutStatus.textContent = '正在导入原片…';
          const url = '/api/video/upload?' + new URLSearchParams({ filename: file.name, workspace });
          const upload = new AbortController();
          uploadingVideo = upload;
          const response = await fetch(url, { method: 'POST', body: file, signal: upload.signal, headers: { 'Content-Type': 'application/octet-stream' } });
          if (uploadingVideo === upload) uploadingVideo = null;
          const imported = await response.json();
          if (!response.ok) throw new Error(imported.error || '视频导入失败');
          if (!current()) return;
          sourceRel = imported.sourceRel;
          savedVideo = { file, workspace, rel: sourceRel };
          void refreshImportedSources(workspace);
        }
      }
      cutStatus.textContent = sidecar ? '正在对齐字幕、剪辑原片…' : '正在读取原片、提取字幕或识别人声…';
      const result = await runStudioVideoJob('/api/video/rough-cut', {
        workspaceDir: workspace, sourceRel, sourceUrl: link || undefined,
        language: videoLanguage.value,
        subtitles: sidecar ? await sidecar.text() : undefined,
        subtitleExt: sidecar ? sidecar.name.split('.').pop().toLowerCase() : undefined,
      }, {
        onId: id => { if (current()) { activeIntakeJob = {workspace, id}; rememberIntakeJob(workspace, id); } },
        onUpdate: job => { if (!current()) return false; showVideoJobStep(job); },
      });
      terminal = true;
      if (!current()) return;
      await showFinishedVideo(result, current);
    } catch (err) {
      terminal = err.videoJobTerminal === true;
      if (current()) {
        const keptSource = existing || (savedVideo?.workspace === workspace && savedVideo.file === file);
        const retryHint = keptSource && !sidecar && /SRT|VTT/i.test(err.message)
          ? ' 原片已保留，可在此选择字幕后重试。' : '';
        cutStatus.textContent = err.name === 'AbortError' ? '已取消视频导入。' : err.message + retryHint;
      }
    } finally {
      if (current()) releaseIntakeJob(workspace, terminal);
    }
  });
`;
