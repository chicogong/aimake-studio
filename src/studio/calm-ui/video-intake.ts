export const VIDEO_INTAKE_SCRIPT = String.raw`
  const videoFile = $('video-source-file');
  const videoLink = $('video-source-url');
  const videoSub = $('video-subtitle-file');
  const cutStatus = $('video-cut-status');
  const cutButton = $('btn-video-cut');
  const cutResults = $('video-cut-results');
  let videoGeneration = 0;
  let savedVideo;
  function resetVideoResults() {
    videoGeneration++;
    cutStatus.textContent = '';
    cutResults.hidden = true;
    $('video-cut-player').removeAttribute('src');
    $('video-cut-player').load();
    cutButton.disabled = false;
  }
  function resetVideoIntake() {
    resetVideoResults();
    savedVideo = undefined;
    videoFile.value = '';
    videoLink.value = '';
    videoSub.value = '';
  }
  $('btn-import-video-instead').addEventListener('click', () => {
    closeAllModals();
    openPolishTab('intake');
    videoFile.closest('details').open = true;
    openDrawer('drawer-polish', 'intake', $('btn-import-deck'), videoFile);
  });
  videoFile.addEventListener('change', () => {
    savedVideo = undefined;
    if (videoFile.files.length) videoLink.value = '';
    resetVideoResults();
  });
  videoLink.addEventListener('input', () => {
    if (videoLink.value.trim()) { videoFile.value = ''; savedVideo = undefined; }
    resetVideoResults();
  });
  videoSub.addEventListener('change', resetVideoResults);
  cutButton.addEventListener('click', async () => {
    const file = videoFile.files[0];
    const link = videoLink.value.trim();
    const sidecar = videoSub.files[0];
    const workspace = state.workspaceDir;
    if (!workspace || (!file && !link)) { cutStatus.textContent = '请选择视频或填写可下载的视频直链。'; return; }
    if (file && file.size > 300 * 1024 * 1024) { cutStatus.textContent = '请选择 300 MiB 以内的视频。'; return; }
    if (sidecar && (sidecar.size > 2 * 1024 * 1024 || !/\.(srt|vtt)$/i.test(sidecar.name))) {
      cutStatus.textContent = '请选择 2 MiB 以内的 SRT 或 VTT 字幕。'; return;
    }
    if (link && !/^https?:\/\//i.test(link)) { cutStatus.textContent = '请输入公开 HTTP 或 HTTPS 视频直链。'; return; }
    resetVideoResults();
    cutButton.disabled = true;
    const generation = videoGeneration;
    const current = () => generation === videoGeneration && workspace === state.workspaceDir;
    try {
      let sourceRel;
      if (file) {
        if (savedVideo?.file === file && savedVideo.workspace === workspace) sourceRel = savedVideo.rel;
        else {
          cutStatus.textContent = '正在导入原片…';
          const url = '/api/video/upload?' + new URLSearchParams({ filename: file.name, workspace });
          const response = await fetch(url, { method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' } });
          const imported = await response.json();
          if (!response.ok) throw new Error(imported.error || '视频导入失败');
          if (!current()) return;
          sourceRel = imported.sourceRel;
          savedVideo = { file, workspace, rel: sourceRel };
        }
      }
      cutStatus.textContent = sidecar ? '正在对齐字幕、剪辑原片…' : '正在读取原片、提取字幕或识别人声…';
      const result = await apiJson('/api/video/rough-cut', { method: 'POST', body: JSON.stringify({
        workspaceDir: workspace, sourceRel, sourceUrl: link || undefined,
        subtitles: sidecar ? await sidecar.text() : undefined,
        subtitleExt: sidecar ? sidecar.name.split('.').pop().toLowerCase() : undefined,
      }) });
      if (!current()) return;
      const player = $('video-cut-player');
      player.src = result.video;
      for (const [id, key] of [['video-cut-download','video'],['video-cut-captions','captions'],['video-cut-transcript','transcript'],['video-cut-edit-list','editList']]) {
        $(id).href = result[key] + '&download=1';
      }
      cutResults.hidden = false;
      const source = {sidecar:'上传字幕',embedded:'内嵌字幕',whisper:'本地语音识别'}[result.transcriptSource] || '字幕';
      cutStatus.textContent = source + ' · 原片 ' + (result.sourceDurationMs/1000).toFixed(1) + ' 秒，粗剪 ' + (result.cutDurationMs/1000).toFixed(1) + ' 秒，共 ' + result.clipCount + ' 段。';
      const media = await apiJson('/api/media').catch(() => null);
      if (current() && media) { state.media = media.items || []; renderSidebar(); }
    } catch (err) {
      if (current()) cutStatus.textContent = err.message;
    } finally {
      if (current()) cutButton.disabled = false;
    }
  });
`;
