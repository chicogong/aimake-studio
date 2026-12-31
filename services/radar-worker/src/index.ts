import { dedupeAndRank, stableId } from './dedupe.js';
import { collectAllSources, type FetchLike } from './sources.js';
import type {
  RadarChannel,
  RadarFeedPayload,
  RadarHealthPayload,
  UnifiedRadarItem,
  WorkerEnv,
  WorkerExecutionContext,
} from './types.js';

export const FEED_KEYS: Record<RadarChannel, string> = {
  all: 'v1/all.json',
  aimake: 'v1/aimake.json',
  workdeck: 'v1/workdeck.json',
  'voice-ai': 'v1/voice-ai.json',
};
export const HEALTH_KEY = 'v1/health.json';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
};

function jsonResponse(body: string, status = 200, etag?: string): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': status === 200 ? 'public, max-age=300, stale-while-revalidate=600' : 'no-store',
    ...CORS_HEADERS,
  };
  if (etag) headers.ETag = etag;
  return new Response(body, { status, headers });
}

export async function refreshAllFeeds(
  env: WorkerEnv,
  options: { fetchFn?: FetchLike; nowMs?: number } = {}
): Promise<RadarHealthPayload> {
  const nowMs = options.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const windowDays = Math.max(1, Number(env.RADAR_WINDOW_DAYS || 30) || 30);

  const { items: rawItems, sources } = await collectAllSources(env, options.fetchFn ?? fetch, nowMs);
  const ranked = dedupeAndRank(rawItems, windowDays, nowMs);

  // Zero-empty-overwrite guard: preserve last-known-good KV snapshots if every upstream fails.
  if (ranked.length === 0) {
    let prevGoodAt: string | undefined;
    try {
      const prevHealthRaw = await env.RADAR_KV.get(HEALTH_KEY);
      if (prevHealthRaw) {
        const prev = JSON.parse(prevHealthRaw) as Partial<RadarHealthPayload>;
        prevGoodAt = prev.lastGoodAt || prev.updatedAt;
      }
    } catch {
      // ignore malformed previous health
    }
    const degraded: RadarHealthPayload = {
      version: '1',
      status: 'degraded',
      updatedAt: nowIso,
      lastGoodAt: prevGoodAt,
      totalItems: 0,
      channelCounts: { all: 0, aimake: 0, workdeck: 0, 'voice-ai': 0 },
      sources,
    };
    await env.RADAR_KV.put(HEALTH_KEY, JSON.stringify(degraded, null, 2));
    return degraded;
  }

  const channelBuckets: Record<RadarChannel, UnifiedRadarItem[]> = {
    all: ranked.slice(0, 120),
    aimake: ranked.filter((it) => it.channels.includes('aimake')).slice(0, 60),
    workdeck: ranked.filter((it) => it.channels.includes('workdeck')).slice(0, 60),
    'voice-ai': ranked.filter((it) => it.channels.includes('voice-ai')).slice(0, 60),
  };

  for (const channel of Object.keys(FEED_KEYS) as RadarChannel[]) {
    const payload: RadarFeedPayload = {
      version: '1',
      channel,
      generatedAt: nowIso,
      windowDays,
      count: channelBuckets[channel].length,
      items: channelBuckets[channel],
    };
    await env.RADAR_KV.put(FEED_KEYS[channel], JSON.stringify(payload));
  }

  const allSourcesOk = sources.every((s) => s.ok);
  const health: RadarHealthPayload = {
    version: '1',
    status: allSourcesOk ? 'ok' : 'degraded',
    updatedAt: nowIso,
    lastGoodAt: nowIso,
    totalItems: channelBuckets.all.length,
    channelCounts: {
      all: channelBuckets.all.length,
      aimake: channelBuckets.aimake.length,
      workdeck: channelBuckets.workdeck.length,
      'voice-ai': channelBuckets['voice-ai'].length,
    },
    sources,
  };
  await env.RADAR_KV.put(HEALTH_KEY, JSON.stringify(health, null, 2));
  return health;
}

const PUBLIC_PATHS = new Set([
  '/v1/all.json',
  '/v1/aimake.json',
  '/v1/workdeck.json',
  '/v1/voice-ai.json',
  '/v1/health.json',
]);

export async function handleRequest(
  request: Request,
  env: WorkerEnv,
  options: { fetchFn?: FetchLike; nowMs?: number } = {}
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (pathname === '/' && (request.method === 'GET' || request.method === 'HEAD')) {
    const index = JSON.stringify({
      service: 'aimake-radar-worker',
      version: '1',
      endpoints: [...PUBLIC_PATHS],
    });
    return jsonResponse(index, 200);
  }

  if (pathname === '/v1/refresh' && request.method === 'POST') {
    const token = env.RADAR_ADMIN_TOKEN;
    const auth = request.headers.get('Authorization') || '';
    if (!token || auth !== `Bearer ${token}`) {
      return jsonResponse(JSON.stringify({ error: 'forbidden' }), 403);
    }
    const health = await refreshAllFeeds(env, options);
    return jsonResponse(JSON.stringify(health, null, 2), 200);
  }

  if (PUBLIC_PATHS.has(pathname) && (request.method === 'GET' || request.method === 'HEAD')) {
    const key = pathname.slice(1);
    const cached = await env.RADAR_KV.get(key);
    if (!cached) {
      return jsonResponse(JSON.stringify({ error: 'not_warmed_yet', key }), 503);
    }
    const etag = `"${stableId('etag', cached)}"`;
    if (request.headers.get('If-None-Match') === etag) {
      return new Response(null, {
        status: 304,
        headers: { ETag: etag, 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600', ...CORS_HEADERS },
      });
    }
    return request.method === 'HEAD'
      ? new Response(null, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
            ETag: etag,
            ...CORS_HEADERS,
          },
        })
      : jsonResponse(cached, 200, etag);
  }

  return jsonResponse(JSON.stringify({ error: 'not_found' }), 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleRequest(request, env);
  },
  async scheduled(_event: unknown, env: WorkerEnv, ctx: WorkerExecutionContext): Promise<void> {
    ctx.waitUntil(refreshAllFeeds(env));
  },
};
