import { randomUUID } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { StudioVideoJobs } from '../src/studio/video-jobs.js';

it('coalesces identical work, isolates workspaces and retains completed results on refresh', async () => {
  const jobs = new StudioVideoJobs();
  const id = randomUUID();
  let finish!: () => void;
  const gate = new Promise<void>(resolve => { finish = resolve; });
  const work = vi.fn(async () => { await gate; return { project: 'cut-A' }; });
  const job = jobs.run('A', id, 'cut', { clips: [], text: 'hello' }, work);
  const duplicate = jobs.run('A', id, 'cut', { text: 'hello', clips: [] }, work);
  expect(job).toBe(duplicate);
  expect(jobs.get('A', id).status).toBe('running');
  expect(() => jobs.get('B', id)).toThrow('当前工作区没有此任务');
  expect(() => jobs.run('A', id, 'cut', { text: 'changed' }, work)).toThrow('另一份编辑');
  expect(() => jobs.run('A', id, 'save', { clips: [], text: 'hello' }, work)).toThrow('另一份编辑');
  await expect(jobs.run('B', id, 'cut', {}, async () => ({ project: 'cut-B' }))).resolves.toEqual({ project: 'cut-B' });
  finish();
  await expect(job).resolves.toEqual({ project: 'cut-A' });
  expect(jobs.get('A', id)).toMatchObject({ id, status: 'completed', result: { project: 'cut-A' } });
  await expect(jobs.run('A', id, 'cut', { text: 'hello', clips: [] }, work)).resolves.toEqual({ project: 'cut-A' });
  expect(jobs.cancel('A', id).status).toBe('completed');
  expect(work).toHaveBeenCalledTimes(1);
  await jobs.close();
});

it('acknowledges cancellation after worker cleanup and shuts down anonymous legacy calls too', async () => {
  const jobs = new StudioVideoJobs();
  const id = randomUUID();
  let cleanup!: () => void;
  const cleaning = new Promise<void>(resolve => { cleanup = resolve; });
  let began!: () => void;
  const started = new Promise<void>(resolve => { began = resolve; });
  const pending = jobs.run('A', id, 'cut', {}, async ({ signal, onProgress }) => {
    onProgress?.('剪辑片段', 1, 4);
    began();
    await new Promise(resolve => signal!.addEventListener('abort', resolve, { once: true }));
    await cleaning;
    signal!.throwIfAborted();
    return {};
  });
  const rejection = expect(pending).rejects.toThrow('已取消');
  await started;
  expect(jobs.get('A', id)).toMatchObject({ step: '剪辑片段', completed: 1, total: 4 });
  expect(jobs.cancel('A', id)).toMatchObject({ status: 'running', step: '正在取消' });
  cleanup();
  await rejection;
  expect(jobs.get('A', id)).toMatchObject({ status: 'cancelled' });
  const anonymous = jobs.run('A', undefined, 'cut', {}, async ({ signal }) => {
    await new Promise(resolve => signal!.addEventListener('abort', resolve, { once: true }));
    signal!.throwIfAborted();
    return {};
  });
  const anonymousRejection = expect(anonymous).rejects.toThrow('已取消');
  await jobs.close();
  await anonymousRejection;
  expect(() => jobs.run('A', randomUUID(), 'cut', {}, async () => ({}))).toThrow('正在关闭');
});

it('bounds finished history and preserves actionable failures', async () => {
  const jobs = new StudioVideoJobs();
  const id = randomUUID();
  const fail = vi.fn(async () => { throw new Error('未找到字幕'); });
  await expect(jobs.run('A', id, 'cut', {}, fail)).rejects.toThrow('未找到字幕');
  await expect(jobs.run('A', id, 'cut', {}, fail)).rejects.toThrow('未找到字幕');
  expect(fail).toHaveBeenCalledTimes(1);
  expect(jobs.get('A', id)).toMatchObject({ status: 'failed', error: '未找到字幕' });
  for (let i = 0; i < 64; i++) await jobs.run('A', randomUUID(), 'cut', {}, async () => ({}));
  expect(() => jobs.get('A', id)).toThrow('当前工作区没有此任务');
  const newest = randomUUID();
  await jobs.run('A', newest, 'cut', {}, async () => ({}));
  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 60 * 60 * 1000 + 1);
  try { expect(() => jobs.get('A', newest)).toThrow('当前工作区没有此任务'); }
  finally { clock.mockRestore(); await jobs.close(); }
});
