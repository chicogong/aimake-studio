import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import lockfile from 'proper-lockfile';
import { ensureChildDirectory } from '../speech/foundation.js';
import { feedQueueStatus, readJson, runFeedCycle, writeJson, workerDirectory } from './feed-worker.js';
import { loadSchedulerState } from './feed-scheduler.js';
import { isApiConfigured, loadWorkspaceAiConfig } from '../studio/chat-engine.js';

interface WorkerSession {
  id: string;
  pid: number;
  since: string;
  ai: boolean;
  intervalSeconds: number;
  stoppedAt?: string;
  lastError?: string;
}

const leaseOptions = (dir: string) => ({ lockfilePath: path.join(dir, 'service.lock'), stale: 15_000 });
const sessionFile = (dir: string) => path.join(dir, 'session.json');

async function activeSession(dir: string): Promise<WorkerSession | null> {
  const session = await readJson<WorkerSession | null>(sessionFile(dir), null);
  if (!session || session.stoppedAt) return null;
  return await lockfile.check(dir, leaseOptions(dir)) ? session : null;
}

export async function feedWorkerStatus(workspace: string) {
  const dir = workerDirectory(workspace);
  const [session, active, queue, feeds, model] = await Promise.all([
    readJson<WorkerSession | null>(sessionFile(dir), null), activeSession(dir),
    feedQueueStatus(workspace), loadSchedulerState(workspace), loadWorkspaceAiConfig(workspace),
  ]);
  return {
    workspace, running: Boolean(active), interrupted: Boolean(session && !session.stoppedAt && !active), session, queue,
    model: isApiConfigured(model.api) ? model.api.model : null,
    subscriptions: feeds.subscriptions.map(({ id, name, nextCheckAt, lastSuccessAt, lastError }) => ({
      id, name, nextCheckAt, lastSuccessAt, lastError,
    })),
  };
}

export async function serveFeedWorker(workspace: string, ai: boolean, intervalSeconds: number): Promise<void> {
  const dir = await ensureChildDirectory(workspace, '.aimake', 'feed-worker');
  const unlock = await lockfile.lock(dir, leaseOptions(dir));
  const session: WorkerSession = { id: randomUUID(), pid: process.pid, since: new Date().toISOString(), ai, intervalSeconds };
  const stopFile = path.join(dir, 'stop-' + session.id);
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
  const monitor = setInterval(() => { void fs.access(stopFile).then(stop, () => {}); }, 250);
  try {
    await writeJson(sessionFile(dir), session);
    while (!controller.signal.aborted) {
      const previousError = session.lastError;
      try {
        await runFeedCycle(workspace, { ai, signal: controller.signal });
        delete session.lastError;
      } catch (error) {
        if (controller.signal.aborted) break;
        // A concurrent one-shot run already owns this cycle. The service will check again on its next tick.
        if ((error as NodeJS.ErrnoException).code !== 'ELOCKED') {
          session.lastError = error instanceof Error ? error.message : '后台采集失败';
        }
      }
      if (previousError !== session.lastError) await writeJson(sessionFile(dir), session);
      await delay(intervalSeconds * 1000, undefined, { signal: controller.signal }).catch(() => {});
    }
  } finally {
    clearInterval(monitor);
    process.removeListener('SIGTERM', stop);
    process.removeListener('SIGINT', stop);
    try {
      session.stoppedAt = new Date().toISOString();
      await writeJson(sessionFile(dir), session);
      await fs.rm(stopFile, { force: true });
    } finally { await unlock(); }
  }
}

export async function startFeedWorker(workspace: string, ai: boolean, intervalSeconds: number) {
  const dir = await ensureChildDirectory(workspace, '.aimake', 'feed-worker');
  const previous = await readJson<WorkerSession | null>(sessionFile(dir), null);
  const existing = await activeSession(dir);
  if (existing) {
    if (existing.ai !== ai || existing.intervalSeconds !== intervalSeconds) {
      throw new Error('此工作区的后台任务正在使用其他设置。请先运行 watch stop，再用新设置启动。');
    }
    return existing;
  }
  // Use the current executable and its loader so npm binaries and TS source entry points both work.
  const log = await fs.open(path.join(dir, 'service.log'), constants.O_APPEND | constants.O_CREAT | constants.O_WRONLY | constants.O_NOFOLLOW, 0o600);
  const child = spawn(process.execPath, [
    ...process.execArgv, path.resolve(process.argv[1]), 'watch', 'serve', '--workspace', workspace,
    '--interval', String(intervalSeconds), ...(ai ? ['--ai'] : []),
  ], { detached: true, windowsHide: true, stdio: ['ignore', log.fd, log.fd] });
  let spawnError: Error | undefined;
  child.once('error', error => { spawnError = error; });
  child.unref();
  await log.close();
  for (let i = 0; i < 120; i++) {
    const session = await activeSession(dir);
    if (session && session.id !== previous?.id && session.ai === ai && session.intervalSeconds === intervalSeconds) return session;
    if (spawnError) throw spawnError;
    if (child.exitCode !== null || child.signalCode) break;
    await delay(100);
  }
  throw new Error('后台任务未能启动。查看工作区 .aimake/feed-worker/service.log，或运行 aimake watch serve 查看原因。');
}

export async function stopFeedWorker(workspace: string) {
  const dir = workerDirectory(workspace);
  const session = await activeSession(dir);
  if (!session) return { stopped: true, wasRunning: false };
  // A token-specific request cannot stop a later session or an unrelated process that reused its PID.
  await fs.writeFile(path.join(dir, 'stop-' + session.id), '', { mode: 0o600 });
  for (let i = 0; i < 100; i++) {
    if ((await activeSession(dir))?.id !== session.id) return { stopped: true, wasRunning: true };
    await delay(100);
  }
  throw new Error('停止请求已送达，任务正在完成本地写入。请用 watch status 查看。');
}
