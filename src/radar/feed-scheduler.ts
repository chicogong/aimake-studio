import fs from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { writeExclusive } from '../speech/foundation.js';
import path from 'node:path';
import type { RadarItem } from '../schema/types.js';
import lockfile from 'proper-lockfile';
import { fetchHackerNewsTop, parseFeedXml, rankRecentNews } from './radar-engine.js';

export interface FeedSubscription {
  id: string;
  type: 'hackernews' | 'rss';
  url?: string;
  name: string;
  intervalMinutes: number;
  lastSuccessAt?: string;
  lastAttemptAt?: string;
  lastError?: string;
  nextCheckAt?: string;
  itemCount: number;
}

interface CachedFeedItem extends RadarItem {
  subscriptionId?: string;
  capturedAt?: string;
  snapshots?: string[];
  latestBySubscription?: Record<string, string>;
}

function belongsToFeed(item: CachedFeedItem, feed: FeedSubscription): boolean {
  return item.subscriptionId === feed.id || Object.hasOwn(item.latestBySubscription ?? {}, feed.id) ||
    (!item.subscriptionId && item.source === feed.name);
}

export interface FeedSchedulerState {
  version: '2.0.0';
  subscriptions: FeedSubscription[];
  items: CachedFeedItem[];
  lastCatchUpAt?: string;
}

export interface PollResult {
  subscriptionId: string;
  newItemsCount: number;
  updatedItemsCount?: number;
  totalItemsCount: number;
  success: boolean;
  error?: string;
}

const DEFAULT_SUBSCRIPTIONS: FeedSubscription[] = [
  {
    id: 'hn-top',
    type: 'hackernews',
    name: 'Hacker News Top (Tech & AI)',
    intervalMinutes: 30,
    itemCount: 0,
  },
  {
    id: 'rss-google-ai',
    type: 'rss',
    name: 'Google News / Tech Top Stories',
    url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=zh-CN&gl=CN&ceid=CN:zh-Hans',
    intervalMinutes: 60,
    itemCount: 0,
  },
];

// Single in-flight poll lock per (workspace + subscription) to guarantee deduplicated concurrent runs
const inFlightPolls = new Map<string, Promise<PollResult>>();

// Per-workspace serialization lock to protect state file against concurrent mutation races
const workspaceMutationLocks = new Map<string, Promise<void>>();

async function withWorkspaceLock<T>(workspaceDir: string, fn: () => Promise<T>): Promise<T> {
  const wsKey = path.resolve(workspaceDir);
  const prevLock = workspaceMutationLocks.get(wsKey) || Promise.resolve();
  let release: () => void;
  const currentLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = prevLock.then(() => currentLock);
  workspaceMutationLocks.set(wsKey, queued);
  await prevLock;
  try {
    const dir = path.join(workspaceDir, '.aimake');
    await fs.mkdir(dir, { recursive: true });
    const unlock = await lockfile.lock(dir, {
      lockfilePath: path.join(dir, 'feed-scheduler.lock'),
      retries: { retries: 25, minTimeout: 20, maxTimeout: 150 },
    });
    try { return await fn(); } finally { await unlock(); }
  } finally {
    release!();
    if (workspaceMutationLocks.get(wsKey) === queued) {
      workspaceMutationLocks.delete(wsKey);
    }
  }
}

async function fetchFeedWithTimeout(url: string, timeoutMs: number, signal?: AbortSignal): Promise<Response> {
  const deadline = AbortSignal.timeout(timeoutMs);
  return fetch(url, {
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    headers: {
      'User-Agent': 'Aimake-Feed-Scheduler/2.0 (+https://aimake.cc)',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, application/json',
    },
  });
}

function getSchedulerStatePath(workspaceDir: string): string {
  return path.join(workspaceDir, '.aimake', 'feed-scheduler.json');
}

/**
 * Loads persistent feed scheduler state from .aimake/feed-scheduler.json
 */
export async function loadSchedulerState(workspaceDir: string): Promise<FeedSchedulerState> {
  const filePath = getSchedulerStatePath(workspaceDir);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<FeedSchedulerState>;
    const subs = Array.isArray(parsed.subscriptions)
      ? parsed.subscriptions
      : structuredClone(DEFAULT_SUBSCRIPTIONS);
    const items = rankRecentNews(Array.isArray(parsed.items) ? parsed.items : [], 'all');
    return {
      version: '2.0.0',
      subscriptions: subs.map(feed => ({ ...feed, itemCount: items.filter(item => belongsToFeed(item, feed)).length })),
      items,
      lastCatchUpAt: parsed.lastCatchUpAt,
    };
  } catch {
    return {
      version: '2.0.0',
      subscriptions: structuredClone(DEFAULT_SUBSCRIPTIONS),
      items: [],
    };
  }
}

/**
 * Saves persistent feed scheduler state atomically
 */
export async function saveSchedulerState(
  workspaceDir: string,
  state: FeedSchedulerState
): Promise<void> {
  const filePath = getSchedulerStatePath(workspaceDir);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${randomUUID()}`;
  await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tmpPath, filePath);
}

export async function addFeedSubscription(workspaceDir: string, subscription: FeedSubscription): Promise<void> {
  await withWorkspaceLock(workspaceDir, async () => {
    const state = await loadSchedulerState(workspaceDir);
    if (state.subscriptions.some(existing => existing.id === subscription.id)) throw new Error('订阅 ID 已存在');
    state.subscriptions.push(subscription);
    await saveSchedulerState(workspaceDir, state);
  });
}

export async function removeFeedSubscription(workspaceDir: string, id: string): Promise<void> {
  await withWorkspaceLock(workspaceDir, async () => {
    const state = await loadSchedulerState(workspaceDir);
    if (!state.subscriptions.some(feed => feed.id === id)) throw new Error('找不到该订阅');
    state.subscriptions = state.subscriptions.filter(feed => feed.id !== id);
    await saveSchedulerState(workspaceDir, state);
  });
}

function articleContent(item: RadarItem): string {
  return JSON.stringify([item.title, item.summary || '', item.url, item.publishedAt, item.author || '', item.discussionUrl || '']);
}

function snapshotPath(item: RadarItem): string {
  const hash = createHash('sha256').update(JSON.stringify([item.source, item.id, articleContent(item)])).digest('hex');
  return '.aimake/feed-history/' + hash + '.json';
}

async function saveSnapshot(workspace: string, item: CachedFeedItem): Promise<string> {
  const relative = snapshotPath(item);
  const file = path.join(workspace, relative);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const { snapshots: _history, latestBySubscription: _feeds, ...evidence } = item;
  try {
    await writeExclusive(file, JSON.stringify(evidence, null, 2) + '\n');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return relative;
}

/**
 * Core intake worker: Polls a specific subscription with concurrency lock & deduplication.
 */
export async function pollSubscription(
  workspaceDir: string,
  subId: string,
  timeoutMs = 12000,
  signal?: AbortSignal
): Promise<PollResult> {
  const inFlightKey = `${path.resolve(workspaceDir)}::${subId}`;

  // 1. Re-use existing in-flight poll if one is currently active for this workspace and subscription
  if (inFlightPolls.has(inFlightKey)) {
    return inFlightPolls.get(inFlightKey)!;
  }

  const pollPromise = (async () => {
    const initialState = await loadSchedulerState(workspaceDir);
    const subConfig = initialState.subscriptions.find((s) => s.id === subId);
    if (!subConfig) {
      throw new Error(`Feed subscription '${subId}' not found.`);
    }

    const now = new Date().toISOString();

    let fetchedItems: RadarItem[] = [];
    try {
      if (subConfig.type === 'hackernews') {
        fetchedItems = rankRecentNews(await fetchHackerNewsTop(20, timeoutMs, signal), 'all').slice(0, 8);
        if (!fetchedItems.length) throw new Error('未获取到有发布日期的 Hacker News 选题');
      } else if (subConfig.type === 'rss' && subConfig.url) {
        const res = await fetchFeedWithTimeout(subConfig.url, timeoutMs, signal);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const xml = await res.text();
        fetchedItems = parseFeedXml(xml, subConfig.name);
        if (fetchedItems.length === 0) {
          throw new Error('未在该 RSS/Atom 订阅源解析出有效文章条目');
        }
      }

      const recent = rankRecentNews(fetchedItems, 'all');
      return await withWorkspaceLock(workspaceDir, async () => {
        if (signal?.aborted) throw new Error('订阅检查已停止');
        const latestState = await loadSchedulerState(workspaceDir);
        const sub = latestState.subscriptions.find(s => s.id === subId);
        if (!sub) return { subscriptionId: subId, success: false, error: '订阅已取消', newItemsCount: 0, totalItemsCount: 0 };
        const byUrl = new Map(latestState.items.map(item => [item.url, item]));
        let newItemsCount = 0;
        let updatedItemsCount = 0;
        for (const article of recent) {
          const previous = byUrl.get(article.url);
          const incoming: CachedFeedItem = { ...article, subscriptionId: subId, capturedAt: now };
          const history = new Set(previous?.snapshots);
          const lastByFeed = new Map(Object.entries(previous?.latestBySubscription ?? {}));
          if (previous && !history.size) history.add(await saveSnapshot(workspaceDir, previous));
          if (previous?.subscriptionId && !lastByFeed.has(previous.subscriptionId)) {
            lastByFeed.set(previous.subscriptionId, snapshotPath(previous));
          }
          const priorVersion = lastByFeed.get(subId);
          const currentVersion = snapshotPath(incoming);
          if (priorVersion !== currentVersion) {
            history.add(await saveSnapshot(workspaceDir, incoming));
            lastByFeed.set(subId, currentVersion);
          }
          // Two feeds may describe one URL differently. An unchanged old feed cannot undo a correction.
          const corrected = priorVersion !== undefined && priorVersion !== currentVersion;
          const selected = !previous || corrected || previous.subscriptionId === subId ? incoming : previous;
          if (previous && priorVersion === currentVersion && selected === incoming) selected.capturedAt = previous.capturedAt ?? now;
          if (!previous) newItemsCount++;
          else if (corrected) updatedItemsCount++;
          byUrl.set(article.url, { ...selected, snapshots: [...history], latestBySubscription: Object.fromEntries(lastByFeed) });
        }
        latestState.items = rankRecentNews([...byUrl.values()], 'all').slice(0, 100);
        for (const feed of latestState.subscriptions) {
          feed.itemCount = latestState.items.filter(item => belongsToFeed(item, feed)).length;
        }

        sub.lastAttemptAt = now;
        sub.lastSuccessAt = now;
        sub.lastError = undefined;
        sub.nextCheckAt = new Date(Date.now() + sub.intervalMinutes * 60 * 1000).toISOString();

        await saveSchedulerState(workspaceDir, latestState);

        return {
          subscriptionId: subId,
          newItemsCount, updatedItemsCount,
          totalItemsCount: sub.itemCount,
          success: true,
        };
      });
    } catch (err: any) {
      if (signal?.aborted) return { subscriptionId: subId, success: false, error: '订阅检查已停止', newItemsCount: 0, totalItemsCount: 0 };
      return await withWorkspaceLock(workspaceDir, async () => {
        const latestState = await loadSchedulerState(workspaceDir);
        const sub = latestState.subscriptions.find((s) => s.id === subId);
        if (sub) {
          sub.lastAttemptAt = now;
          sub.lastError = err.message || '上游请求超时或网络不可用';
          sub.nextCheckAt = new Date(Date.now() + Math.min(sub.intervalMinutes, 5) * 60 * 1000).toISOString();
          await saveSchedulerState(workspaceDir, latestState);
        }

        return {
          subscriptionId: subId,
          newItemsCount: 0,
          totalItemsCount: sub ? sub.itemCount : 0,
          success: false,
          error: sub ? sub.lastError : err.message,
        };
      });
    } finally {
      inFlightPolls.delete(inFlightKey);
    }
  })();

  inFlightPolls.set(inFlightKey, pollPromise);
  return pollPromise;
}

/**
 * On-boot / Restart catch-up polling:
 * Inspects all subscriptions. If any subscription is due or has never succeeded,
 * runs catch-up poll immediately without blocking server boot.
 */
export async function runCatchUpPoll(
  workspaceDir: string,
  timeoutMs = 10000,
  signal?: AbortSignal
): Promise<PollResult[]> {
  const state = await loadSchedulerState(workspaceDir);
  const now = Date.now();
  const results: PollResult[] = [];

  for (const sub of state.subscriptions) {
    const isDue =
      !sub.nextCheckAt || !(Date.parse(sub.nextCheckAt) > now);

    if (signal?.aborted) break;
    if (isDue) {
      try {
        const res = await pollSubscription(workspaceDir, sub.id, timeoutMs, signal);
        results.push(res);
      } catch (err: any) {
        results.push({
          subscriptionId: sub.id,
          newItemsCount: 0,
          totalItemsCount: sub.itemCount,
          success: false,
          error: err.message,
        });
      }
    }
  }

  if (signal?.aborted) return results;
  await withWorkspaceLock(workspaceDir, async () => {
    const updatedState = await loadSchedulerState(workspaceDir);
    updatedState.lastCatchUpAt = new Date().toISOString();
    await saveSchedulerState(workspaceDir, updatedState);
  });

  return results;
}

/** Runs only for an open Studio workspace, sleeping until its next subscription is due. */
export function startFeedPolling(workspaceDir: string) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> | undefined;
  let requested = false;
  async function tick() {
    let delay = 60_000;
    try {
      await runCatchUpPoll(workspaceDir, 10_000, controller.signal);
      if (controller.signal.aborted) return;
      const state = await loadSchedulerState(workspaceDir);
      const due = state.subscriptions.map(sub => Date.parse(sub.nextCheckAt || '') || Date.now());
      if (due.length) delay = Math.max(50, Math.min(2_147_483_647, Math.min(...due) - Date.now()));
    } catch {
      // Retry workspace reads on the next tick; each upstream error has its own retry deadline.
    } finally {
      running = undefined;
      if (!controller.signal.aborted) {
        timer = setTimeout(refresh, requested ? 0 : delay);
        timer.unref();
        requested = false;
      }
    }
  }
  function refresh() {
    clearTimeout(timer);
    if (controller.signal.aborted) return;
    if (running) requested = true;
    else running = tick();
  }
  refresh();
  return {
    refresh,
    async stop() {
      controller.abort();
      clearTimeout(timer);
      await running;
    },
  };
}
