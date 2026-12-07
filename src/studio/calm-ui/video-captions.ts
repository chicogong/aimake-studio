export const VIDEO_CAPTION_CONTROL = `<label class="video-caption-control"><input type="checkbox" data-caption-toggle checked>显示字幕</label><small data-caption-status role="status"></small>`;

export const VIDEO_CAPTIONS_SCRIPT = String.raw`
  const managedVideoCaptions = new WeakMap();
  function clearVideoCaptions(player) {
    managedVideoCaptions.get(player)?.();
    managedVideoCaptions.delete(player);
  }
  function setVideoCaptions(player, videoUrl, timeline) {
    const control = player.parentElement.querySelector('[data-caption-toggle]');
    const feedback = player.parentElement.querySelector('[data-caption-status]');
    clearVideoCaptions(player);
    feedback.textContent = '';
    const url = new URL(videoUrl, location.href);
    const rel = url.searchParams.get('rel') || '';
    url.searchParams.set('rel', rel.replace(/[^/]+$/, timeline === 'source' ? 'transcript.srt' : 'rough-cut.srt'));
    url.searchParams.set('track', 'vtt');
    const element = document.createElement('track');
    element.kind = 'subtitles';
    element.label = timeline === 'source' ? '原片字幕' : '成片字幕';
    element.srclang = 'und';
    element.src = url.href;
    function selectTrack() {
      for (const track of player.textTracks) {
        if (track.kind !== 'subtitles' && track.kind !== 'captions') continue;
        const mode = track === element.track && control.checked ? 'showing' : 'disabled';
        if (track.mode !== mode) track.mode = mode;
      }
    }
    function syncNativeSelection() {
      if (element.readyState !== 2) return;
      control.checked = Array.from(player.textTracks).some(track =>
        (track.kind === 'subtitles' || track.kind === 'captions') && track.mode === 'showing');
      selectTrack();
    }
    function toggle() {
      if (control.checked && element.readyState === 3) {
        setVideoCaptions(player, videoUrl, timeline);
        return;
      }
      selectTrack();
    }
    function reportError() { feedback.textContent = '字幕加载失败，可关闭再开启重试。'; }
    element.addEventListener('load', selectTrack);
    element.addEventListener('error', reportError);
    control.addEventListener('change', toggle);
    // WebKit may discover the MP4's embedded mov_text after loading our external track.
    player.textTracks.addEventListener('addtrack', selectTrack);
    player.textTracks.addEventListener('change', syncNativeSelection);
    player.addEventListener('loadedmetadata', selectTrack);
    player.append(element);
    selectTrack();
    managedVideoCaptions.set(player, () => {
      element.removeEventListener('load', selectTrack);
      element.removeEventListener('error', reportError);
      control.removeEventListener('change', toggle);
      player.textTracks.removeEventListener('addtrack', selectTrack);
      player.textTracks.removeEventListener('change', syncNativeSelection);
      player.removeEventListener('loadedmetadata', selectTrack);
      element.track.mode = 'disabled';
      element.remove();
    });
  }
`;
