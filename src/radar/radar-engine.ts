import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { DeckSlide, RadarItem } from '../schema/types.js';
import { serializeDeckMarkdown } from '../renderer/deck-parser.js';
import { CURATED_TECH_SAMPLES, NEWS_WINDOW_DAYS } from '../samples/catalog.js';

export const RADAR_SOURCES = ['hackernews', 'github', 'rss', 'dailyhot', 'x', 'reddit', 'polymarket'] as const;
type RadarSource = typeof RADAR_SOURCES[number];

export interface RadarQueryOptions {
  sources?: RadarSource[];
  language?: string;
  rssUrls?: string[];
  keywords?: string[];
  category?: 'all' | 'ai-tech' | 'social' | 'creative' | 'dev' | 'real-discussion' | 'prediction' | 'x' | string;
  limit?: number;
  timeoutMs?: number;
  apiBase?: string;
  minAuthenticity?: number;
  liveOnly?: boolean;
  channel?: 'all' | 'aimake' | 'workdeck' | 'voice-ai';
  remoteUrl?: string;
  cacheDir?: string;
  cacheTtlMs?: number;
  fetchFn?: typeof fetch;
}

export interface DeckGenerationOptions {
  template?: string;
  aspectRatio?: '3:4' | '16:9' | '4:5' | '9:16';
  author?: string;
}

/**
 * Intelligent template selector that pairs content characteristics
 * with the most aesthetic Aimake parametric design system.
 */
export function inferSuggestedTemplate(
  title: string,
  summary: string = ''
): { template: string; aspectRatio: '3:4' | '16:9' | '4:5' | '9:16' } {
  const text = `${title} ${summary}`.toLowerCase();

  // 1. Data-heavy, benchmark, or launch announcements -> Apple Bento Grid
  if (
    text.includes('benchmark') ||
    text.includes('跑分') ||
    text.includes('发布') ||
    text.includes('launch') ||
    text.includes('metric') ||
    text.includes('vs') ||
    text.includes('m4') ||
    text.includes('deepseek') ||
    text.includes('芯片') ||
    text.includes('架构')
  ) {
    return { template: 'apple-bento-launch', aspectRatio: '3:4' };
  }

  // 2. Academic papers, research, architecture, technical report -> Technical Architecture
  if (
    text.includes('paper') ||
    text.includes('论文') ||
    text.includes('research') ||
    text.includes('arxiv') ||
    text.includes('algorithm') ||
    text.includes('proof') ||
    text.includes('nature') ||
    text.includes('science') ||
    text.includes('architecture')
  ) {
    return { template: 'ppt-tech-architecture', aspectRatio: '16:9' };
  }

  // 3. In-depth essays, editorial analysis, business breakdowns -> Paper Editorial
  if (
    text.includes('深度') ||
    text.includes('复盘') ||
    text.includes('思考') ||
    text.includes('观点') ||
    text.includes('商业') ||
    text.includes('essay') ||
    text.includes('guide') ||
    text.includes('analysis')
  ) {
    return { template: 'xhs-paper-editorial', aspectRatio: '3:4' };
  }

  // 4. Developer tools, terminal, CLI, system internals -> Linear Dark
  if (
    text.includes('cli') ||
    text.includes('terminal') ||
    text.includes('rust') ||
    text.includes('git') ||
    text.includes('kernel') ||
    text.includes('open-source') ||
    text.includes('开源')
  ) {
    return { template: 'ppt-linear-dark', aspectRatio: '16:9' };
  }

  // 5. Social tips, lifestyle, concise quotes -> XHS Quote Card
  if (
    text.includes('小红书') ||
    text.includes('技巧') ||
    text.includes('tips') ||
    text.includes('minimal') ||
    text.includes('日常') ||
    text.includes('quote')
  ) {
    return { template: 'xhs-quote-card', aspectRatio: '3:4' };
  }

  // 6. Visual blueprints, protocols, architecture diagrams -> Zukai Quad
  if (
    text.includes('zukai') ||
    text.includes('図解') ||
    text.includes('mcp') ||
    text.includes('protocol') ||
    text.includes('协议')
  ) {
    return { template: 'x-zukai-quad', aspectRatio: '16:9' };
  }

  // Default: Swiss Grid (clean, versatile editorial aesthetic)
  return { template: 'xhs-swiss-grid', aspectRatio: '3:4' };
}

/**
 * Anti-SEO authenticity weight calculator inspired by mvanhorn/last30days-skill.
 * Filters out AI slop, SEO spam, and clickbait by prioritizing verified human
 * discussions (Reddit comments, HackerNews points), real-money market consensus
 * (Polymarket odds), and open-source code commits (GitHub stars).
 */
export function calcAuthenticityScore(item: Partial<RadarItem>): number {
  let score = 50;

  // Source base weights
  if (item.sourceKind === 'polymarket' || item.source?.toLowerCase().includes('polymarket')) {
    score = 88; // Prediction market with skin in the game
  } else if (item.sourceKind === 'reddit' || item.source?.toLowerCase().includes('reddit')) {
    score = 82; // Human community forum
  } else if (item.sourceKind === 'hackernews' || item.source?.toLowerCase().includes('hacker news')) {
    score = 84; // Tech practitioner discussion
  } else if (item.sourceKind === 'github' || item.source?.toLowerCase().includes('github')) {
    score = 80; // Concrete code & repositories
  } else if (item.sourceKind === 'x' || item.source?.toLowerCase().includes('x / twitter') || item.source?.toLowerCase().includes('x.com')) {
    score = 75; // Curated domain experts
  }

  // Signal boosts
  if (typeof item.polymarketOdds === 'number' && item.polymarketOdds > 0) {
    score += Math.min(10, Math.round(item.polymarketOdds / 10));
  }
  if (typeof item.redditComments === 'number' && item.redditComments > 0) {
    score += Math.min(15, Math.round(Math.log10(item.redditComments + 1) * 6));
  }
  if (typeof item.score === 'number' && item.score > 0) {
    score += Math.min(10, Math.round(Math.log10(item.score + 1) * 3));
  }

  const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();

  // SEO Slop / Clickbait penalties
  const seoFluffTerms = [
    'ultimate guide', 'top 10', 'top 5', 'top 7', 'game changer', 'revolutionize',
    'cheat sheet', 'secrets revealed', 'you won\'t believe', '10x your', 'must know',
    'guaranteed', 'easy money', 'best ai tools in 2026', '终极指南', '十大神器', '千万别错过', '绝密'
  ];
  for (const term of seoFluffTerms) {
    if (text.includes(term)) {
      score -= 15;
    }
  }

  // Grounded technical / empirical signals bonus
  const authenticTerms = [
    'benchmark', 'rfc', 'post-mortem', 'paper', 'arxiv', 'reproducible',
    'weights', 'compiler', 'runtime', 'latency', 'eval', 'm4', 'deepseek',
    'odds', 'percent', '复盘', '实测', '架构', '源码', '开源', '评测', '对齐'
  ];
  for (const term of authenticTerms) {
    if (text.includes(term)) {
      score += 4;
    }
  }

  return Math.max(10, Math.min(99, Math.round(score)));
}

/** @deprecated Use runTrendRadar for live topics. This offline catalogue contains dated editorial references. */
export const CURATED_TREND_FIXTURES: RadarItem[] = CURATED_TECH_SAMPLES.flatMap((sample) =>
  sample.news ? [{
    id: sample.key,
    source: sample.news.publisher,
    title: sample.description.zh,
    url: sample.news.sourceUrl,
    discussionUrl: sample.news.discussionUrl,
    publishedAt: sample.news.publishedAt,
    category: 'ai-tech',
  }] : []
);

function parseRssXml(xml: string, sourceLabel: string): RadarItem[] {
  const items: RadarItem[] = [];

  // RSS 2.0 <item> blocks
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const match of itemMatches) {
    const block = match[1];
    const title = extractXmlTag(block, 'title');
    const link = extractXmlTag(block, 'link') || extractXmlTag(block, 'guid');
    const pubDate = extractXmlTag(block, 'pubDate') || extractXmlTag(block, 'dc:date');
    const desc = extractXmlTag(block, 'description');
    if (title && link) {
      const cleanTitle = stripTags(cleanCdata(title));
      const cleanSummary = desc ? feedExcerpt(desc) : undefined;
      const { template, aspectRatio } = inferSuggestedTemplate(cleanTitle, cleanSummary);
      items.push({
        id: `${sourceLabel}:${cleanCdata(link)}`,
        source: sourceLabel,
        sourceKind: 'rss',
        title: cleanTitle,
        url: cleanCdata(link),
        discussionUrl: httpUrl(cleanCdata(extractXmlTag(block, 'comments') || '')),
        publishedAt: safeIsoDate(pubDate),
        summary: cleanSummary,
        category: 'ai-tech',
        suggestedTemplate: template,
        suggestedAspectRatio: aspectRatio,
      });
    }
  }

  // Atom <entry> blocks
  if (items.length === 0) {
    const entryMatches = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);
    for (const match of entryMatches) {
      const block = match[1];
      const title = extractXmlTag(block, 'title');
      const links = block.match(/<link\b[^>]*>/gi) || [];
      const articleLink = links.find(tag => !/\brel=/.test(tag) || /\brel=["']alternate["']/i.test(tag));
      const link = articleLink?.match(/\bhref=["']([^"']+)["']/i)?.[1] || extractXmlTag(block, 'id');
      const published = extractXmlTag(block, 'published');
      const summary = extractXmlTag(block, 'summary') || extractXmlTag(block, 'content');
      if (title && link) {
        const cleanTitle = stripTags(cleanCdata(title));
        const cleanSummary = summary ? feedExcerpt(summary) : undefined;
        const { template, aspectRatio } = inferSuggestedTemplate(cleanTitle, cleanSummary);
        items.push({
          id: `${sourceLabel}:${cleanCdata(link)}`,
          source: sourceLabel,
          sourceKind: 'rss',
          title: cleanTitle,
          url: cleanCdata(link),
          publishedAt: safeIsoDate(published),
          summary: cleanSummary,
          category: 'ai-tech',
          suggestedTemplate: template,
          suggestedAspectRatio: aspectRatio,
        });
      }
    }
  }

  return items;
}

function extractXmlTag(block: string, tag: string): string | undefined {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? m[1].trim() : undefined;
}

function cleanCdata(raw: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return raw.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, '$1').replace(
    /&(amp|lt|gt|quot|apos|nbsp|#x[\da-f]+|#\d+);/gi,
    (entity: string, code: string) => {
      if (!code.startsWith('#')) return named[code.toLowerCase()] ?? entity;
      const value = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
    }
  ).trim();
}

function stripTags(html: string): string {
  return html.replace(/<(?:br|\/p|\/div|\/li)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function feedExcerpt(raw: string): string {
  const text = stripTags(cleanCdata(raw));
  if (text.length <= 640) return text;
  const prefix = text.slice(0, 640);
  const endings = [...prefix.matchAll(/[。！？]|[.!?](?=\s)/g)];
  const end = endings.at(-1)?.index;
  if (end !== undefined && end > 80) return prefix.slice(0, end + 1);
  // Keep a partial number or a cut-off word out of the quoted excerpt.
  return prefix.replace(/[\p{Script=Latin}\d.,%-]+$/u, '').trimEnd() + '…';
}

function httpUrl(input?: string): string | undefined {
  if (!input) return;
  try {
    const url = new URL(input);
    if ((url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password) return url.href;
  } catch { /* Skip items without a usable source. */ }
}

function isoTimestamp(input?: number): string {
  if (typeof input !== 'number' || !Number.isFinite(input)) return '';
  const ms = input < 1e12 ? input * 1000 : input;
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function safeIsoDate(input?: string): string {
  const date = new Date(input || '');
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

export function parseFeedXml(xml: string, sourceLabel = 'rss'): RadarItem[] {
  return parseRssXml(xml, sourceLabel);
}

async function fetchWithTimeout(url: string, timeoutMs: number, signal?: AbortSignal): Promise<Response> {
  const deadline = AbortSignal.timeout(timeoutMs);
  return fetch(url, {
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    headers: { 'User-Agent': 'Aimake-Radar/2.0 (+https://aimake.cc)', Connection: 'close' },
  });
}

interface HackerNewsStory {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  time?: number;
  by?: string;
  text?: string;
}

function hackerNewsItem(story: HackerNewsStory): RadarItem | undefined {
  if (!story?.title || !Number.isSafeInteger(story.id)) return;
  const discussionUrl = `https://news.ycombinator.com/item?id=${story.id}`;
  const { template, aspectRatio } = inferSuggestedTemplate(story.title);
  return {
    id: `hn:${story.id}`, source: 'Hacker News', sourceKind: 'hackernews', category: 'ai-tech',
    title: cleanCdata(story.title), url: story.url || discussionUrl, discussionUrl,
    summary: story.text ? feedExcerpt(story.text) : undefined,
    publishedAt: isoTimestamp(story.time), score: story.score,
    hotness: typeof story.score === 'number' ? `${story.score} pts` : undefined,
    author: story.by ? `@${story.by}` : undefined, suggestedTemplate: template, suggestedAspectRatio: aspectRatio,
  };
}

export async function fetchHackerNewsTop(limit: number, timeoutMs: number, signal?: AbortSignal): Promise<RadarItem[]> {
  const res = await fetchWithTimeout('https://hacker-news.firebaseio.com/v0/topstories.json', timeoutMs, signal);
  if (!res.ok) return [];
  const ids = ((await res.json()) as number[]).slice(0, limit);
  const items = await Promise.allSettled(ids.map(async id => {
    const story = await fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, timeoutMs, signal);
    return story.ok ? hackerNewsItem(await story.json() as HackerNewsStory) : undefined;
  }));
  return items.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
}

async function searchHackerNews(keyword: string, timeoutMs: number): Promise<RadarItem[]> {
  const query = new URLSearchParams({
    query: keyword, tags: 'story', hitsPerPage: '30',
    numericFilters: `created_at_i>=${Math.floor(windowStart(Date.now()) / 1000)}`,
  });
  const res = await fetchWithTimeout(`https://hn.algolia.com/api/v1/search?${query}`, timeoutMs);
  if (!res.ok) return [];
  const body = await res.json() as { hits: Array<{
    objectID: string; title: string; url?: string; points?: number; created_at_i: number; author?: string; story_text?: string;
  }> };
  return body.hits.flatMap(hit => {
    const item = hackerNewsItem({
      id: Number(hit.objectID), title: hit.title, url: hit.url, score: hit.points, time: hit.created_at_i,
      by: hit.author, text: hit.story_text,
    });
    return item ? [item] : [];
  });
}

async function fetchGitHubHotRepos(limit: number, timeoutMs: number): Promise<RadarItem[]> {
  const startDate = new Date(windowStart(Date.now())).toISOString().slice(0, 10);
  const url = `https://api.github.com/search/repositories?q=created:>=${startDate}&sort=stars&order=desc&per_page=${Math.min(limit, 15)}`;
  const res = await fetchWithTimeout(url, timeoutMs);
  if (!res.ok) return [];
  const json = (await res.json()) as {
    items?: Array<{
      id: number;
      full_name: string;
      html_url: string;
      description?: string;
      stargazers_count: number;
      created_at: string;
      owner?: { login: string };
    }>;
  };
  return (json.items || []).map((repo) => {
    const { template, aspectRatio } = inferSuggestedTemplate(repo.full_name, repo.description || '');
    return {
      id: `gh:${repo.id}`,
      source: 'GitHub',
      sourceKind: 'github' as const,
      category: 'dev',
      title: repo.full_name,
      url: repo.html_url,
      publishedAt: repo.created_at,
      summary: repo.description || undefined,
      score: repo.stargazers_count,
      hotness: typeof repo.stargazers_count === 'number' ? `★ ${repo.stargazers_count}` : undefined,
      author: repo.owner?.login ? `@${repo.owner.login}` : undefined,
      suggestedTemplate: template,
      suggestedAspectRatio: aspectRatio,
    };
  });
}

/**
 * Fetch hot trends from open DailyHotApi endpoints (Zhihu, 36Kr, Weibo, Bilibili)
 */
async function fetchDailyHotEndpoint(
  endpoint: string,
  sourceName: string,
  category: 'ai-tech' | 'social' | 'creative' | 'dev',
  limit: number,
  timeoutMs: number
): Promise<RadarItem[]> {
  try {
    const res = await fetchWithTimeout(endpoint, timeoutMs);
    if (!res.ok) return [];
    const json = (await res.json()) as {
      code?: number;
      data?: Array<{
        id?: string | number;
        title?: string;
        desc?: string;
        url?: string;
        hot?: string | number;
        timestamp?: number;
        publishedAt?: string;
        author?: string;
      }>;
    };
    if (!json.data || !Array.isArray(json.data)) return [];
    return json.data.slice(0, limit).map((d) => {
      const cleanTitle = (d.title || '').trim();
      const cleanSummary = (d.desc || '').trim();
      const { template, aspectRatio } = inferSuggestedTemplate(cleanTitle, cleanSummary);
      const item: RadarItem = {
        id: `dailyhot:${sourceName}:${d.id || cleanTitle.slice(0, 20)}`,
        source: sourceName,
        sourceKind: 'dailyhot',
        category,
        title: cleanTitle,
        url: d.url || '',
        publishedAt: d.publishedAt ? safeIsoDate(d.publishedAt) : isoTimestamp(d.timestamp),
        summary: cleanSummary || undefined,
        hotness: d.hot == null ? undefined : String(d.hot),
        author: d.author,
        suggestedTemplate: template,
        suggestedAspectRatio: aspectRatio,
      };
      return item;
    });
  } catch {
    return [];
  }
}

/**
 * Fetch prediction market consensus from Polymarket
 */
async function fetchPolymarketPredictions(limit: number, timeoutMs: number): Promise<RadarItem[]> {
  try {
    const res = await fetchWithTimeout(
      `https://gamma-api.polymarket.com/events?closed=false&limit=${Math.min(limit, 10)}`,
      timeoutMs
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      id: string | number;
      title?: string;
      description?: string;
      volume?: number;
      slug?: string;
      createdAt?: string;
      markets?: Array<{ outcomes?: string; outcomePrices?: string }>;
    }>;
    if (!Array.isArray(data)) return [];
    return data.slice(0, limit).map((ev) => {
      const title = (ev.title || '').trim();
      const summary = feedExcerpt(ev.description || '');
      let odds: number | undefined;
      if (ev.markets?.length === 1) {
        try {
          const outcomes: unknown = JSON.parse(ev.markets[0].outcomes || '[]');
          const prices: unknown = JSON.parse(ev.markets[0].outcomePrices || '[]');
          if (Array.isArray(outcomes) && Array.isArray(prices)) {
            const index = outcomes.findIndex((outcome) => outcome === 'Yes');
            const price = prices[index];
            if ((typeof price === 'number' || (typeof price === 'string' && price.trim())) &&
                Number(price) >= 0 && Number(price) <= 1) odds = Math.round(Number(price) * 100);
          }
        } catch { /* Unpriced markets still carry a source link. */ }
      }
      const { template, aspectRatio } = inferSuggestedTemplate(title, summary);
      const item: RadarItem = {
        id: `polymarket:${ev.id}`,
        source: 'Polymarket 预测市场',
        sourceKind: 'polymarket',
        category: 'prediction',
        title,
        url: ev.slug ? `https://polymarket.com/event/${encodeURIComponent(ev.slug)}` : '',
        publishedAt: safeIsoDate(ev.createdAt),
        summary: summary || undefined,
        polymarketOdds: odds,
        score: ev.volume,
        hotness: odds === undefined ? undefined : `Yes 报价 ${odds}%`,
        suggestedTemplate: template,
        suggestedAspectRatio: aspectRatio,
      };
      return item;
    });
  } catch {
    return [];
  }
}

/**
 * Fetch human community discussions from Reddit
 */
async function fetchRedditDiscussions(limit: number, timeoutMs: number): Promise<RadarItem[]> {
  try {
    const res = await fetchWithTimeout(
      `https://www.reddit.com/r/LocalLLaMA/hot.json?limit=${Math.min(limit, 10)}`,
      timeoutMs
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: {
        children?: Array<{
          data?: {
            id: string;
            title: string;
            selftext?: string;
            permalink: string;
            url_overridden_by_dest?: string;
            num_comments: number;
            score: number;
            author: string;
            created_utc: number;
          };
        }>;
      };
    };
    const posts = json?.data?.children || [];
    if (posts.length === 0) return [];
    return posts.slice(0, limit).map(({ data }) => {
      const title = (data?.title || '').trim();
      const summary = feedExcerpt(data?.selftext || '');
      const { template, aspectRatio } = inferSuggestedTemplate(title, summary);
      const item: RadarItem = {
        id: `reddit:localllama:${data?.id || data?.permalink || ''}`,
        source: 'Reddit r/LocalLLaMA',
        sourceKind: 'reddit',
        category: 'real-discussion',
        title,
        url: httpUrl(data?.url_overridden_by_dest) || (data?.permalink ? `https://www.reddit.com${data.permalink}` : ''),
        discussionUrl: data?.permalink ? `https://www.reddit.com${data.permalink}` : undefined,
        publishedAt: isoTimestamp(data?.created_utc),
        summary: summary || undefined,
        redditComments: data?.num_comments,
        score: data?.score,
        hotness: typeof data?.num_comments === 'number' ? `${data.num_comments} 条评论` : undefined,
        author: data?.author ? `u/${data.author}` : undefined,
        suggestedTemplate: template,
        suggestedAspectRatio: aspectRatio,
      };
      return item;
    });
  } catch {
    return [];
  }
}

export function filterRadarItems(
  items: RadarItem[],
  keywords: string[] = [],
  category?: string
): RadarItem[] {
  let res = items;
  if (category && category !== 'all') {
    if (category === 'real-discussion') {
      res = res.filter(
        (item) =>
          item.sourceKind === 'reddit' ||
          item.sourceKind === 'hackernews' ||
          (item.redditComments !== undefined && item.redditComments > 0) ||
          item.category === 'real-discussion' ||
          (item.source || '').toLowerCase().includes('reddit') ||
          (item.source || '').toLowerCase().includes('hacker news')
      );
    } else if (category === 'prediction') {
      res = res.filter(
        (item) =>
          item.sourceKind === 'polymarket' ||
          item.polymarketOdds !== undefined ||
          item.category === 'prediction' ||
          (item.source || '').toLowerCase().includes('polymarket')
      );
    } else if (category === 'x') {
      res = res.filter(
        (item) =>
          item.sourceKind === 'x' ||
          (item.source || '').toLowerCase().includes('twitter')
      );
    } else {
      res = res.filter((item) => (item.category || 'ai-tech') === category);
    }
  }
  if (keywords.length > 0) {
    const lowered = keywords.map((k) => k.toLowerCase().trim()).filter(Boolean);
    if (lowered.length > 0) {
      res = res.filter((item) => {
        const hay = `${item.title} ${item.summary || ''} ${item.source} ${item.author || ''}`.toLowerCase();
        return lowered.some((kw) => hay.includes(kw));
      });
    }
  }

  // Anti-SEO prioritization: sort by authenticityScore descending, then score descending
  return [...res].sort((a, b) => {
    const authA = a.authenticityScore ?? calcAuthenticityScore(a);
    const authB = b.authenticityScore ?? calcAuthenticityScore(b);
    if (authB !== authA) return authB - authA;
    return (b.score || 0) - (a.score || 0);
  });
}

const NEWS_FEEDS: Readonly<Record<string, string>> = {
  'https://www.ithome.com/rss/': 'IT之家',
  'https://blog.google/technology/ai/rss/': 'Google AI',
  'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/rss/': 'Google DeepMind',
  'https://openai.com/news/rss.xml': 'OpenAI',
  'https://www.nasa.gov/feed/': 'NASA',
};

function windowStart(now: number): number {
  const today = new Date(now);
  return Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - NEWS_WINDOW_DAYS + 1);
}

/** The current UTC date and the previous 29 dates; future instants are excluded. */
export function rankRecentNews(items: RadarItem[], language: string, now = Date.now()): RadarItem[] {
  const oldest = windowStart(now);
  const byUrl = new Map<string, RadarItem>();
  for (const item of items) {
    const published = Date.parse(item.publishedAt);
    const url = httpUrl(item.url);
    if (!item.title?.trim() || !url || !(published >= oldest && published <= now)) continue;
    const previous = byUrl.get(url);
    // An article retains its publication date when a community thread links to the same URL.
    const preferCurrent = !previous || (item.sourceKind === 'rss' && previous.sourceKind !== 'rss') ||
      ((item.sourceKind === 'rss') === (previous.sourceKind === 'rss') && published > Date.parse(previous.publishedAt));
    const selected = preferCurrent ? item : previous;
    const discussionUrl = selected.discussionUrl || previous?.discussionUrl || item.discussionUrl ||
      CURATED_TREND_FIXTURES.find(known => known.url === url)?.discussionUrl;
    byUrl.set(url, discussionUrl ? { ...selected, discussionUrl } : selected);
  }
  const prefersChinese = /^zh(?:-|$)/i.test(language);
  return [...byUrl.values()].sort((a, b) => {
    const chineseFirst = prefersChinese ? Number(/\p{Script=Han}/u.test(b.title)) - Number(/\p{Script=Han}/u.test(a.title)) : 0;
    return chineseFirst || Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || a.id.localeCompare(b.id);
  });
}

const CATEGORY_SOURCES: Record<string, RadarSource[]> = {
  'real-discussion': ['hackernews', 'reddit'], dev: ['github'], prediction: ['polymarket'],
  social: ['dailyhot'], x: [],
};

const DEFAULT_REMOTE_RADAR_HOST = 'radar.aimake.cc';
const DEFAULT_REMOTE_CACHE_TTL_MS = 10 * 60 * 1000;

function resolveRemoteRadarBase(explicit?: string): string {
  const raw = (explicit ?? process.env.AIMAKE_RADAR_URL ?? `https://${DEFAULT_REMOTE_RADAR_HOST}`).trim();
  return raw.replace(/\/+$/, '');
}

function resolveRadarCacheFile(channel: string, cacheDir?: string): string {
  const dir = cacheDir || process.env.AIMAKE_RADAR_CACHE_DIR || path.join(os.homedir(), '.aimake', 'cache');
  return path.join(dir, `radar-v1-${channel}.json`);
}

export async function fetchRemoteRadarFeed(
  options: Pick<RadarQueryOptions, 'channel' | 'remoteUrl' | 'cacheDir' | 'cacheTtlMs' | 'timeoutMs' | 'fetchFn'> = {}
): Promise<RadarItem[] | null> {
  const channel = options.channel || 'all';
  const base = resolveRemoteRadarBase(options.remoteUrl);
  if (!base || base === 'off' || base === 'disabled') return null;

  const ttlMs = options.cacheTtlMs ?? (Number(process.env.AIMAKE_RADAR_CACHE_TTL_MS) || DEFAULT_REMOTE_CACHE_TTL_MS);
  const cacheFile = resolveRadarCacheFile(channel, options.cacheDir);

  // 1. Check short-lived local disk cache first (<5ms hit)
  if (ttlMs > 0) {
    try {
      const stat = await fs.stat(cacheFile);
      if (Date.now() - stat.mtimeMs <= ttlMs) {
        const raw = JSON.parse(await fs.readFile(cacheFile, 'utf8')) as { items?: RadarItem[] } | RadarItem[];
        const cachedItems = Array.isArray(raw) ? raw : raw?.items;
        if (Array.isArray(cachedItems) && cachedItems.length > 0) {
          return cachedItems;
        }
      }
    } catch {
      // cache miss or unreadable
    }
  }

  // 2. Fetch remote Cloudflare Worker JSON feed
  const endpoint = `${base}/v1/${channel}.json`;
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = Math.min(options.timeoutMs ?? 4000, 5000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(endpoint, {
      headers: { Accept: 'application/json', 'User-Agent': 'AimakeStudioCLI/2.4' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { items?: RadarItem[] } | RadarItem[];
    const items = Array.isArray(payload) ? payload : payload?.items;
    if (!Array.isArray(items) || items.length === 0) return null;

    // Best-effort cache write (never fail on read-only FS)
    if (ttlMs > 0) {
      try {
        await fs.mkdir(path.dirname(cacheFile), { recursive: true });
        await fs.writeFile(cacheFile, JSON.stringify({ items }), 'utf8');
      } catch {
        // ignore cache write failure
      }
    }
    return items;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function runTrendRadar(options: RadarQueryOptions = {}): Promise<RadarItem[]> {
  const limit = options.limit ?? 16;
  const useRemoteFirst =
    !options.liveOnly &&
    process.env.AIMAKE_RADAR_MODE !== 'live' &&
    (!options.sources || options.sources.length === 0) &&
    (!options.rssUrls || options.rssUrls.length === 0);

  if (useRemoteFirst) {
    const remoteItems = await fetchRemoteRadarFeed(options);
    if (remoteItems && remoteItems.length > 0) {
      let filtered = filterRadarItems(remoteItems, options.keywords, options.category);
      const threshold = options.minAuthenticity ?? 0;
      if (threshold > 0) filtered = filtered.filter((item) => calcAuthenticityScore(item) >= threshold);
      const ranked = rankRecentNews(filtered, options.language || 'all');
      if (ranked.length > 0) {
        const seen = new Set<string>();
        const firstPerSource: RadarItem[] = [];
        const otherItems: RadarItem[] = [];
        for (const item of ranked) {
          if (seen.has(item.source)) otherItems.push(item);
          else {
            seen.add(item.source);
            firstPerSource.push(item);
          }
        }
        return [...firstPerSource, ...otherItems].slice(0, limit);
      }
    }
  }

  const sources = options.sources ?? CATEGORY_SOURCES[options.category || 'all'] ?? ['rss', 'hackernews'];
  const timeout = options.timeoutMs ?? 5000;
  const dailyHotApi = options.apiBase || process.env.AIMAKE_DAILYHOT_API || 'https://dailyhot.imsyy.top';
  const feedUrls = options.rssUrls ?? Object.keys(NEWS_FEEDS);
  const tasks: Promise<RadarItem[]>[] = [];
  for (const source of new Set(sources)) {
    switch (source) {
      case 'hackernews': {
        const keywords = [...new Set(options.keywords?.map(word => word.trim()).filter(Boolean))];
        if (keywords.length) tasks.push(...keywords.map(word => searchHackerNews(word, timeout)));
        else tasks.push(fetchHackerNewsTop(20, timeout));
        break;
      }
      case 'github': tasks.push(fetchGitHubHotRepos(15, timeout)); break;
      case 'reddit': tasks.push(fetchRedditDiscussions(10, timeout)); break;
      case 'polymarket': tasks.push(fetchPolymarketPredictions(10, timeout)); break;
      case 'dailyhot':
        tasks.push(fetchDailyHotEndpoint(`${dailyHotApi}/zhihu?limit=10`, '知乎热榜', 'social', 10, timeout));
        tasks.push(fetchDailyHotEndpoint(`${dailyHotApi}/36kr?limit=10`, '36Kr 科技', 'ai-tech', 10, timeout));
        break;
      case 'rss':
        for (const feedUrl of new Set(feedUrls)) {
          tasks.push((async () => {
            if (!httpUrl(feedUrl)) return [];
            const res = await fetchWithTimeout(feedUrl, timeout);
            if (!res.ok) return [];
            return parseFeedXml(await res.text(), NEWS_FEEDS[feedUrl] || new URL(feedUrl).hostname);
          })());
        }
    }
  }
  const responses = await Promise.allSettled(tasks);
  const collected = responses.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
  let items = filterRadarItems(collected, options.keywords, options.category);
  const threshold = options.minAuthenticity ?? 0;
  if (threshold > 0) items = items.filter(item => calcAuthenticityScore(item) >= threshold);
  const ranked = rankRecentNews(items, options.language || 'all');
  // Show one recent lead per source before repeating high-volume wire feeds.
  const seen = new Set<string>();
  const firstPerSource: RadarItem[] = [];
  const otherItems: RadarItem[] = [];
  for (const item of ranked) {
    if (seen.has(item.source)) otherItems.push(item);
    else {
      seen.add(item.source);
      firstPerSource.push(item);
    }
  }
  return [...firstPerSource, ...otherItems].slice(0, limit);
}

export async function runRecentNews(category: string, language: string, limit: number): Promise<RadarItem[]> {
  return runTrendRadar({ category, language, limit });
}

/** Build a source-backed starting manuscript from the exact selected feed record. */
export function generateDeckFromRadarItem(item: RadarItem, options: DeckGenerationOptions = {}) {
  const url = httpUrl(item.url);
  const publishedAt = safeIsoDate(item.publishedAt);
  const title = item.title?.replace(/\s+/g, ' ').trim();
  if (!url || !publishedAt || !title || !item.source?.trim()) throw new Error('选题需要标题、来源、有效的原文网址和日期。');
  const cleanLabel = (text: string) => text.replace(/[|<>\r\n]+/g, ' ').trim();
  const source = cleanLabel(item.source);
  const discussionUrl = httpUrl(item.discussionUrl);
  const template = options.template || item.suggestedTemplate || 'xhs-warm-magazine';
  const aspectRatio = options.aspectRatio || item.suggestedAspectRatio || '3:4';
  if (!['3:4', '16:9', '4:5', '9:16'].includes(aspectRatio)) throw new Error('不支持该画幅。');
  const dateLabel = item.sourceKind === 'hackernews' || item.sourceKind === 'reddit' ? '讨论发布' :
    item.sourceKind === 'github' ? '仓库创建' : item.sourceKind === 'polymarket' ? '市场创建' : '发布';
  const date = publishedAt.slice(0, 10);
  const slides: DeckSlide[] = [{
    index: 0, id: 'cover', layout: 'cover', title, eyebrow: source,
    subtitle: `${date} · ${dateLabel}`, cite: url, citeLabel: source, bullets: [], bodyParagraphs: [], metrics: [],
  }];
  const summary = item.summary?.replace(/\s+/g, ' ').trim();
  if (summary) slides.push({
    index: slides.length, id: 'source', layout: 'bullets', title: '来源摘要', eyebrow: source, cite: url,
    citeLabel: source, bullets: [], bodyParagraphs: [summary], metrics: [],
  });
  if (discussionUrl) {
    const metrics = typeof item.redditComments === 'number'
      ? [{ label: '采集时评论数', value: String(item.redditComments) }] : [];
    slides.push({
      index: slides.length, id: 'discussion', layout: metrics.length ? 'metrics' : 'bullets',
      title: '讨论里还有哪些问题？', cite: discussionUrl, citeLabel: '讨论原帖',
      eyebrow: source, bullets: [], metrics,
      bodyParagraphs: ['打开讨论原帖，找一条具体的使用经验，与原文中的说法对照。'],
    });
  }
  const deckMarkdown = serializeDeckMarkdown({
    frontmatter: {
      title, template, aspect: aspectRatio as NonNullable<DeckGenerationOptions['aspectRatio']>, locale: 'zh-CN',
      ...(template === 'xhs-warm-magazine' && aspectRatio === '3:4' ? { edition: 'photo-essay' } : {}),
      author: options.author || '创作草稿', watermark: false, fps: 30, secondsPerSlide: 4, tags: [],
    }, slides,
  });
  return { deckMarkdown, template, aspectRatio, title };
}
