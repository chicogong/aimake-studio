import { randomUUID } from 'node:crypto';
import type { VideoTaskControl } from '../media/runtime.js';
import { canonicalJson, sha256Hex } from '../speech/foundation.js';

const retentionMs = 60 * 60 * 1000;
const maxRetained = 64;
type JobResult = Record<string, unknown>;
type JobStatus = 'running' | 'completed' | 'cancelled' | 'failed';

interface VideoJobSnapshot {
  id: string;
  status: JobStatus;
  step: string;
  completed?: number;
  total?: number;
  result?: JobResult;
  error?: string;
}

interface Entry {
  fingerprint: string;
  controller: AbortController;
  state: VideoJobSnapshot;
  done: Promise<JobResult>;
  finishedAt?: number;
}

export class VideoJobError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message);
  }
}

function validJobId(id: unknown): string {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    throw new VideoJobError(400, '无效的视频任务编号。');
  }
  return id.toLowerCase();
}

export class StudioVideoJobs {
  private readonly entries = new Map<string, Entry>();
  private closing = false;

  run(
    workspace: string, id: unknown, action: string, input: unknown,
    work: (control: VideoTaskControl) => Promise<JobResult>
  ): Promise<JobResult> {
    if (this.closing) throw new VideoJobError(503, '工作台正在关闭。');
    this.prune();
    const tracked = id !== undefined;
    const jobId = tracked ? validJobId(id) : randomUUID();
    const key = workspace + '\0' + jobId;
    const fingerprint = tracked ? sha256Hex(canonicalJson([action, input])) : '';
    const existing = this.entries.get(key);
    if (existing) {
      if (existing.fingerprint !== fingerprint) throw new VideoJobError(409, '此任务编号已用于另一份编辑，请新建任务。');
      return existing.done;
    }

    const controller = new AbortController();
    const state: VideoJobSnapshot = { id: jobId, status: 'running', step: '准备处理' };
    const control: VideoTaskControl = {
      signal: controller.signal,
      onProgress(step, completed, total) {
        if (controller.signal.aborted) return;
        state.step = step;
        state.completed = completed;
        state.total = total;
      },
    };
    const done = Promise.resolve().then(async () => {
      controller.signal.throwIfAborted();
      return work(control);
    }).then(result => {
      // The worker returns only after the atomic publication point. A late
      // cancellation must leave that completed result discoverable.
      state.status = 'completed';
      state.step = '已完成';
      state.result = result;
      return result;
    }, error => {
      if (controller.signal.aborted) {
        state.status = 'cancelled';
        state.step = '已取消';
        state.error = '视频任务已取消。';
        throw new VideoJobError(409, state.error);
      }
      state.status = 'failed';
      state.step = '未完成';
      state.error = error instanceof Error ? error.message : '视频任务失败。';
      throw error;
    }).finally(() => {
      entry.finishedAt = Date.now();
      if (!tracked) this.entries.delete(key);
      this.prune();
    });
    const entry: Entry = { fingerprint, controller, state, done };
    this.entries.set(key, entry);
    return done;
  }

  get(workspace: string, id: unknown): VideoJobSnapshot {
    return { ...this.find(workspace, id).state };
  }

  cancel(workspace: string, id: unknown): VideoJobSnapshot {
    const entry = this.find(workspace, id);
    if (entry.state.status === 'running') {
      entry.state.step = '正在取消';
      entry.controller.abort();
    }
    return { ...entry.state };
  }

  async close(): Promise<void> {
    this.closing = true;
    const active = [...this.entries.values()].filter(entry => entry.state.status === 'running');
    for (const entry of active) entry.controller.abort();
    await Promise.allSettled(active.map(entry => entry.done));
    this.entries.clear();
  }

  private find(workspace: string, id: unknown): Entry {
    this.prune();
    const entry = this.entries.get(workspace + '\0' + validJobId(id));
    if (!entry) throw new VideoJobError(404, '当前工作区没有此任务；已导出的文件可在工作区找回。');
    return entry;
  }

  private prune(): void {
    const oldest = Date.now() - retentionMs;
    const retained: [string, number][] = [];
    for (const [key, entry] of this.entries) {
      if (entry.finishedAt === undefined) continue;
      if (entry.finishedAt <= oldest) this.entries.delete(key);
      else retained.push([key, entry.finishedAt]);
    }
    if (retained.length > maxRetained) {
      retained.sort((a, b) => a[1] - b[1]);
      for (const [key] of retained.slice(0, retained.length - maxRetained)) this.entries.delete(key);
    }
  }
}
