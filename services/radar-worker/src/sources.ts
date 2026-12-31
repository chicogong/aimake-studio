import { classifyChannels, detectLang, inferSuggestedTemplate } from './classify.js';
import { calcAuthenticityScore, canonicalizeUrl, stableId } from './dedupe.js';
import type { SourceHealth, UnifiedRadarItem, WorkerEnv } from './types.js';

const USER_AGENT = 'AimakeRadarWorker/1.0 (radar.aimake.cc)';

export type FetchLike = typeof fetch;

async function fetchWithTimeout(
  url: string,
  fetchFn: FetchLike,
  timeoutMs = 8000,
  headers: Record<string, string> = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, application/xml, text/xml, */*', ...headers },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function stripXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? stripXml(match[1]) : '';
}

function extractAtomLink(block: string): string {
  const alt = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i);
  if (alt) return alt[1].trim();
  const href = block.match(/<link[^>]+href=["']([^"']+)["']/i);
  if (href) return href[1].trim();
  return extractTag(block, 'link');
}

function buildItem(partial: {
  source: string;
  sourceKind: UnifiedRadarItem['sourceKind'];
  title: string;
  url: string;
  discussionUrl?: string;
  publishedAt: string;
  summary?: string;
  score?: number;
  category?: string;
  author?: string;
  tags?: string[];
}): UnifiedRadarItem | null {
  const url = canonicalizeUrl(partial.url);
  const title = partial.title.replace(/\s+/g, ' ').trim();
  if (!url || !title) return null;
  const parsedTs = Date.parse(partial.publishedAt);
  const publishedAt = Number.isNaN(parsedTs) ? new Date().toISOString() : new Date(parsedTs).toISOString();
  const summary = partial.summary?.replace(/\s+/g, ' ').trim().slice(0, 280) || undefined;
  const { channels, voiceCategory } = classifyChannels({
    title,
    summary,
    source: partial.source,
    category: partial.category,
  });
  const { template, aspectRatio } = inferSuggestedTemplate(title, summary);
  const lang = detectLang(`${title} ${summary || ''}`);
  const authenticityScore = calcAuthenticityScore({
    source: partial.source,
    sourceKind: partial.sourceKind,
    title,
    summary,
    score: partial.score,
  });

  return {
    id: stableId(partial.sourceKind, url),
    source: partial.source,
    sourceKind: partial.sourceKind,
    title,
    url,
    discussionUrl: partial.discussionUrl ? canonicalizeUrl(partial.discussionUrl) || undefined : undefined,
    publishedAt,
    summary,
    score: partial.score,
    category: partial.category || 'ai-tech',
    suggestedTemplate: template,
    suggestedAspectRatio: aspectRatio,
    author: partial.author,
    hotness: typeof partial.score === 'number' && partial.score > 0 ? `${partial.score}` : undefined,
    authenticityScore,
    channels,
    lang,
    tags: partial.tags?.length ? partial.tags : undefined,
    voiceCategory,
  };
}

/** 1. Hacker News via Algolia (2 subrequests instead of 20+ Firebase item calls). */
export async function fetchHackerNews(fetchFn: FetchLike = fetch): Promise<UnifiedRadarItem[]> {
  const base = 'https://hn.algolia.com/api/v1';
  const urls = [
    `${base}/search?tags=front_page&hitsPerPage=25`,
    `${base}/search_by_date?query=voice%20OR%20TTS%20OR%20ASR%20OR%20MCP%20OR%20agent&tags=story&numericFilters=points>25&hitsPerPage=20`,
  ];
  const out: UnifiedRadarItem[] = [];
  for (const endpoint of urls) {
    const res = await fetchWithTimeout(endpoint, fetchFn);
    if (!res.ok) continue;
    const data = (await res.json()) as {
      hits?: Array<{
        objectID?: string;
        title?: string;
        url?: string;
        author?: string;
        points?: number;
        num_comments?: number;
        created_at?: string;
      }>;
    };
    for (const hit of data.hits || []) {
      if (!hit.title || !hit.objectID) continue;
      const discussionUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const item = buildItem({
        source: 'Hacker News',
        sourceKind: 'hackernews',
        title: hit.title,
        url: hit.url || discussionUrl,
        discussionUrl,
        publishedAt: hit.created_at || new Date().toISOString(),
        summary: `${hit.points ?? 0} points · ${hit.num_comments ?? 0} comments on Hacker News`,
        score: (hit.points ?? 0) + (hit.num_comments ?? 0),
        category: 'real-discussion',
        author: hit.author,
      });
      if (item) out.push(item);
    }
  }
  return out;
}

/** 2. GitHub hot repos created in the last 30 days (2 key-free Search API calls). */
export async function fetchGitHubHot(fetchFn: FetchLike = fetch, nowMs = Date.now()): Promise<UnifiedRadarItem[]> {
  const since = new Date(nowMs - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const queries = [
    `created:>=${since} stars:>150 (agent OR mcp OR llm OR cli OR coding)`,
    `created:>=${since} stars:>40 (tts OR asr OR voice OR speech OR audio OR webrtc)`,
  ];
  const out: UnifiedRadarItem[] = [];
  for (const q of queries) {
    const endpoint = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=15`;
    const res = await fetchWithTimeout(endpoint, fetchFn, 8000, {
      Accept: 'application/vnd.github+json',
    });
    if (!res.ok) continue;
    const data = (await res.json()) as {
      items?: Array<{
        full_name?: string;
        html_url?: string;
        description?: string;
        stargazers_count?: number;
        created_at?: string;
        pushed_at?: string;
        owner?: { login?: string };
        topics?: string[];
      }>;
    };
    for (const repo of data.items || []) {
      if (!repo.full_name || !repo.html_url) continue;
      const item = buildItem({
        source: 'GitHub Trending',
        sourceKind: 'github',
        title: `${repo.full_name}: ${repo.description || 'Open-source repository'}`,
        url: repo.html_url,
        publishedAt: repo.created_at || repo.pushed_at || new Date(nowMs).toISOString(),
        summary: repo.description || `GitHub repository (${repo.stargazers_count ?? 0} stars)`,
        score: repo.stargazers_count ?? 0,
        category: 'dev',
        author: repo.owner?.login,
        tags: repo.topics?.slice(0, 4),
      });
      if (item) out.push(item);
    }
  }
  return out;
}

/** 3. arXiv Audio & Speech RSS feed (key-free). */
export async function fetchPapers(fetchFn: FetchLike = fetch, env: Partial<WorkerEnv> = {}): Promise<UnifiedRadarItem[]> {
  const out: UnifiedRadarItem[] = [];
  const arxivBase = 'https://arxiv.org';
  const arxivUrl = env.ARXIV_FEED_URL || `${arxivBase}/rss/eess.AS`;
  const res = await fetchWithTimeout(arxivUrl, fetchFn, 8000);
  if (!res.ok) return out;
  const xml = await res.text();
  const entries = xml.match(/<item>[\s\S]*?<\/item>|<entry>[\s\S]*?<\/entry>/gi) || [];
  for (const entry of entries.slice(0, 20)) {
    const title = extractTag(entry, 'title');
    const link = extractTag(entry, 'link') || extractAtomLink(entry) || extractTag(entry, 'id');
    const published = extractTag(entry, 'pubDate') || extractTag(entry, 'published') || extractTag(entry, 'updated') || new Date().toISOString();
    const summary = extractTag(entry, 'description') || extractTag(entry, 'summary');
    const item = buildItem({
      source: 'arXiv Audio & Speech',
      sourceKind: 'rss',
      title,
      url: link,
      publishedAt: published,
      summary,
      score: 80,
      category: 'ai-tech',
      tags: ['arxiv', 'paper', 'voice-ai'],
    });
    if (item) out.push(item);
  }
  return out;
}

/** 4. Tech & Chinese RSS feeds (proven key-free feeds + optional DailyHotApi). */
export async function fetchTechFeeds(
  fetchFn: FetchLike = fetch,
  env: Partial<WorkerEnv> = {}
): Promise<UnifiedRadarItem[]> {
  const defaultFeeds = [
    { name: 'IT之家', url: 'https://www.ithome.com/rss/', category: 'ai-tech' },
    { name: 'Google AI', url: 'https://blog.google/technology/ai/rss/', category: 'ai-tech' },
    { name: 'OpenAI', url: 'https://openai.com/news/rss.xml', category: 'ai-tech' },
  ];
  const extraFeeds = (env.EXTRA_RSS_FEEDS || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean)
    .map((u) => ({ name: new URL(u).hostname.replace(/^www\./, ''), url: u, category: 'ai-tech' }));

  const out: UnifiedRadarItem[] = [];
  for (const feed of [...defaultFeeds, ...extraFeeds]) {
    try {
      const res = await fetchWithTimeout(feed.url, fetchFn, 8000);
      if (!res.ok) continue;
      const xml = await res.text();
      const blocks = xml.match(/<item>[\s\S]*?<\/item>|<entry>[\s\S]*?<\/entry>/gi) || [];
      for (const block of blocks.slice(0, 15)) {
        const title = extractTag(block, 'title');
        const link = extractTag(block, 'link') || extractAtomLink(block);
        const pubDate = extractTag(block, 'pubDate') || extractTag(block, 'published') || extractTag(block, 'updated');
        const desc = extractTag(block, 'description') || extractTag(block, 'summary');
        const item = buildItem({
          source: feed.name,
          sourceKind: 'rss',
          title,
          url: link,
          publishedAt: pubDate,
          summary: desc,
          score: 65,
          category: feed.category,
        });
        if (item) out.push(item);
      }
    } catch {
      // isolate per-feed failure
    }
  }

  const dailyHotBase = env.DAILYHOT_API_BASE?.replace(/\/+$/, '');
  if (dailyHotBase) {
    try {
      const res = await fetchWithTimeout(`${dailyHotBase}/zhihu?limit=10`, fetchFn, 6000);
      if (res.ok) {
        const body = (await res.json()) as { data?: Array<{ title?: string; url?: string; desc?: string; hot?: number }> };
        for (const row of body.data || []) {
          if (!row.title || !row.url) continue;
          const item = buildItem({
            source: '知乎热榜',
            sourceKind: 'dailyhot',
            title: row.title,
            url: row.url,
            publishedAt: new Date().toISOString(),
            summary: row.desc,
            score: typeof row.hot === 'number' ? Math.round(row.hot / 1000) : 50,
            category: 'social',
          });
          if (item) out.push(item);
        }
      }
    } catch {
      // optional upstream
    }
  }

  return out;
}

export async function collectAllSources(
  env: Partial<WorkerEnv>,
  fetchFn: FetchLike = fetch,
  nowMs = Date.now()
): Promise<{ items: UnifiedRadarItem[]; sources: SourceHealth[] }> {
  const collectors: Array<{ id: string; run: () => Promise<UnifiedRadarItem[]> }> = [
    { id: 'hackernews', run: () => fetchHackerNews(fetchFn) },
    { id: 'github', run: () => fetchGitHubHot(fetchFn, nowMs) },
    { id: 'papers', run: () => fetchPapers(fetchFn, env) },
    { id: 'tech-feeds', run: () => fetchTechFeeds(fetchFn, env) },
  ];

  const items: UnifiedRadarItem[] = [];
  const sources: SourceHealth[] = [];

  await Promise.all(
    collectors.map(async (collector) => {
      const start = Date.now();
      try {
        const batch = await collector.run();
        items.push(...batch);
        sources.push({
          id: collector.id,
          ok: batch.length > 0,
          count: batch.length,
          latencyMs: Date.now() - start,
          error: batch.length === 0 ? 'empty_response' : undefined,
        });
      } catch (err) {
        sources.push({
          id: collector.id,
          ok: false,
          count: 0,
          latencyMs: Date.now() - start,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })
  );

  return { items, sources };
}
