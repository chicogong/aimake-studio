export const VIDEO_JOBS_SCRIPT = String.raw`
  let studioVideoPageLeaving = false;
  window.addEventListener('pagehide', () => { studioVideoPageLeaving = true; });
  window.addEventListener('pageshow', () => { studioVideoPageLeaving = false; });

  function confirmedVideoJobError(message) {
    const error = new Error(message);
    error.videoJobTerminal = true;
    return error;
  }

  async function readStudioVideoJob(workspace, id) {
    const url = '/api/video/jobs?' + new URLSearchParams({workspace, id});
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error || '无法读取视频任务');
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function cancelStudioVideoJob(workspaceDir, id) {
    return apiJson('/api/video/jobs/cancel', {method:'POST', body:JSON.stringify({workspaceDir, id})});
  }

  async function awaitStudioVideoJob(workspace, id, onUpdate) {
    for (let attempt = 0; ; attempt++) {
      let job;
      try {
        job = await readStudioVideoJob(workspace, id);
      } catch (error) {
        if (error.status !== 404) throw error;
        if (attempt >= 2) throw confirmedVideoJobError(error.message);
      }
      if (job) {
        if (onUpdate?.(job) === false) throw new Error('已切换视频任务');
        if (job.status === 'completed') return job.result;
        if (job.status === 'cancelled') throw confirmedVideoJobError('已取消视频处理，原文件已保留。');
        if (job.status === 'failed') throw confirmedVideoJobError(job.error || '视频处理失败，请检查原片或字幕');
      }
      await new Promise(resolve => setTimeout(resolve, 650));
    }
  }

  async function runStudioVideoJob(url, payload, {onId, onUpdate} = {}) {
    const id = crypto.randomUUID();
    const body = JSON.stringify({...payload, jobId:id});
    onId?.(id);
    let finished = false;
    let timer;
    const poll = async () => {
      try {
        const job = await readStudioVideoJob(payload.workspaceDir, id);
        if (!finished && onUpdate?.(job) === false) return;
      } catch { /* The initiating request carries the authoritative outcome. */ }
      if (!finished) timer = setTimeout(poll, 650);
    };
    if (onUpdate) timer = setTimeout(poll, 350);
    try {
      let response;
      try {
        response = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body});
      } catch (error) {
        // A disconnected request may already be rendering in the local service.
        if (error instanceof TypeError) return await awaitStudioVideoJob(payload.workspaceDir, id, onUpdate);
        throw error;
      }
      const data = await response.json();
      if (!response.ok) throw confirmedVideoJobError(data.error || '视频处理失败');
      return data;
    } finally {
      finished = true;
      clearTimeout(timer);
    }
  }
`;
