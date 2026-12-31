import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { classifyChannels } from '../services/radar-worker/src/classify.js';
import { canonicalizeUrl, dedupeAndRank } from '../services/radar-worker/src/dedupe.js';
import { FEED_KEYS, handleRequest, HEALTH_KEY, refreshAllFeeds } from '../services/radar-worker/src/index.js';
import type { RadarKVStore, UnifiedRadarItem, WorkerEnv } from '../services/radar-worker/src/types.js';
import { fetchRemoteRadarFeed, runTrendRadar } from '../src/radar/radar-engine.js';

const LOCAL_ORIGIN = ['http:', '//127.0.0.1:8787'].join('');

function createMemoryKV(): RadarKVStore & { dump: () => Map<string, string> } {
  const map = new Map<string, string>();
  return {
    async get(key) {
      return map.get(key) ?? null;
    },
    async put(key, value) {
      map.set(key, value);
    },
    dump: () => map,
  };
}

describe('Unified Radar Worker (Phase 1)', () => {
  const nowMs = Date.parse('2026-12-31T08:00:00Z');

  it('canonicalizes URLs, enforces 30-day window, and merges cross-source duplicates', () => {
    expect(canonicalizeUrl(`${LOCAL_ORIGIN}/org/repo/?utm_source=hn&ref=top#readme`)).toBe(
      `${LOCAL_ORIGIN}/org/repo`
    );

    const items: UnifiedRadarItem[] = [
      {
        id: 'hn-1',
        source: 'Hacker News',
        sourceKind: 'hackernews',
        title: 'CosyVoice 3: 100ms Streaming TTS',
        url: `${LOCAL_ORIGIN}/org/cosyvoice3?utm_source=hn`,
        discussionUrl: `${LOCAL_ORIGIN}/hn/12345`,
        publishedAt: '2026-12-30T10:00:00Z',
        score: 240,
        authenticityScore: 86,
        channels: ['voice-ai', 'aimake'],
        lang: 'en',
        voiceCategory: 'TTS',
      },
      {
        id: 'gh-1',
        source: 'GitHub Trending',
        sourceKind: 'github',
        title: 'CosyVoice 3: 100ms Streaming TTS',
        url: `${LOCAL_ORIGIN}/org/cosyvoice3/`,
        publishedAt: '2026-12-30T09:00:00Z',
        summary: 'Ultra-low-latency streaming TTS model with 100ms TTFT',
        score: 500,
        authenticityScore: 84,
        channels: ['voice-ai', 'workdeck'],
        lang: 'en',
        voiceCategory: 'TTS',
      },
      {
        id: 'old-1',
        source: 'Hacker News',
        sourceKind: 'hackernews',
        title: 'Stale item older than 30 days',
        url: `${LOCAL_ORIGIN}/org/stale`,
        publishedAt: '2026-11-01T00:00:00Z',
        score: 999,
        authenticityScore: 90,
        channels: ['aimake'],
        lang: 'en',
      },
    ];

    const ranked = dedupeAndRank(items, 30, nowMs);
    expect(ranked).toHaveLength(1);
    expect(ranked[0].url).toBe(`${LOCAL_ORIGIN}/org/cosyvoice3`);
    expect(ranked[0].channels.sort()).toEqual(['aimake', 'voice-ai', 'workdeck']);
    expect(ranked[0].authenticityScore).toBeGreaterThan(86);
    expect(ranked[0].discussionUrl).toBe(`${LOCAL_ORIGIN}/hn/12345`);
  });

  it('classifies items into aimake, workdeck, and voice-ai channels with voice categories', () => {
    const voice = classifyChannels({
      title: 'Full-duplex speech-to-speech voice agent with 10ms first-frame',
      summary: 'Open-source WebRTC barge-in pipeline',
      source: 'arXiv Audio & Speech',
      category: 'ai-tech',
    });
    expect(voice.channels).toContain('voice-ai');
    expect(voice.voiceCategory).toBe('端到端语音');

    const dev = classifyChannels({
      title: 'Claude Code MCP multi-agent worktree runner',
      summary: 'CLI developer workflow tool in Rust',
      source: 'GitHub Trending',
      category: 'dev',
    });
    expect(dev.channels).toContain('workdeck');
  });

  it('populates v1 feeds, supports ETag 304 + CORS + admin refresh, and protects KV on upstream outage', async () => {
    const kv = createMemoryKV();
    const env: WorkerEnv = {
      RADAR_KV: kv,
      RADAR_WINDOW_DAYS: '30',
      RADAR_ADMIN_TOKEN: 'secret-token',
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('hn.algolia.com')) {
        return new Response(
          JSON.stringify({
            hits: [
              {
                objectID: '9001',
                title: 'Open-source Full-Duplex Voice Agent with WebRTC',
                url: `${LOCAL_ORIGIN}/voice/agent`,
                points: 180,
                num_comments: 64,
                created_at: '2026-12-30T12:00:00Z',
                author: 'builder',
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('api.github.com')) {
        return new Response(
          JSON.stringify({
            items: [
              {
                full_name: 'chicogong/workdeck-mcp',
                html_url: `${LOCAL_ORIGIN}/chicogong/workdeck-mcp`,
                description: 'Local-first multi-agent CLI & MCP kanban',
                stargazers_count: 320,
                created_at: '2026-12-29T08:00:00Z',
                owner: { login: 'chicogong' },
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('<rss><channel></channel></rss>', { status: 200 });
    };

    const health = await refreshAllFeeds(env, { fetchFn: mockFetch, nowMs });
    expect(health.totalItems).toBe(2);
    expect(health.channelCounts['voice-ai']).toBe(1);
    expect(health.channelCounts.workdeck).toBeGreaterThanOrEqual(1);

    const res = await handleRequest(new Request(`${LOCAL_ORIGIN}/v1/voice-ai.json`), env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    const etag = res.headers.get('ETag');
    expect(etag).toBeTruthy();

    const notModified = await handleRequest(
      new Request(`${LOCAL_ORIGIN}/v1/voice-ai.json`, { headers: { 'If-None-Match': etag! } }),
      env
    );
    expect(notModified.status).toBe(304);

    const forbidden = await handleRequest(new Request(`${LOCAL_ORIGIN}/v1/refresh`, { method: 'POST' }), env);
    expect(forbidden.status).toBe(403);

    const failingFetch: typeof fetch = async () => {
      throw new Error('network down');
    };
    const degraded = await refreshAllFeeds(env, { fetchFn: failingFetch, nowMs: nowMs + 7200_000 });
    expect(degraded.status).toBe('degraded');
    expect(degraded.lastGoodAt).toBe(health.lastGoodAt);
    const preserved = await kv.get(FEED_KEYS['voice-ai']);
    expect(preserved).toBeTruthy();
    expect(JSON.parse(preserved!).count).toBe(1);
    expect(await kv.get(HEALTH_KEY)).toContain('"status": "degraded"');
  });
});

describe('Aimake CLI/MCP remote-first radar client', () => {
  it('reads remote v1/all.json, caches locally, and serves subsequent calls from disk cache', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-radar-cache-'));
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;
      return new Response(
        JSON.stringify({
          version: '1',
          channel: 'all',
          items: [
            {
              id: 'remote-1',
              source: 'Hacker News',
              sourceKind: 'hackernews',
              title: 'Realtime Voice Agent Benchmark',
              url: `${LOCAL_ORIGIN}/org/voice-bench`,
              publishedAt: new Date().toISOString(),
              score: 300,
              category: 'ai-tech',
            },
          ],
        }),
        { status: 200 }
      );
    };

    try {
      const first = await runTrendRadar({
        remoteUrl: LOCAL_ORIGIN,
        cacheDir: tmpDir,
        cacheTtlMs: 60_000,
        fetchFn: mockFetch,
        limit: 5,
      });
      expect(first).toHaveLength(1);
      expect(first[0].title).toBe('Realtime Voice Agent Benchmark');
      expect(calls).toBe(1);

      const second = await fetchRemoteRadarFeed({
        remoteUrl: LOCAL_ORIGIN,
        cacheDir: tmpDir,
        cacheTtlMs: 60_000,
        fetchFn: mockFetch,
      });
      expect(second).toHaveLength(1);
      expect(calls).toBe(1);

      const failed = await fetchRemoteRadarFeed({
        remoteUrl: LOCAL_ORIGIN,
        cacheDir: path.join(tmpDir, 'miss'),
        fetchFn: async () => new Response('down', { status: 503 }),
      });
      expect(failed).toBeNull();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
