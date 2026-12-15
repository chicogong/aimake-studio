import { describe, expect, it, vi } from 'vitest';
import type { RadarItem } from '../src/schema/types.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import path from 'node:path';
import {
  isTwitterUrl,
  isWechatUrl,
  isZhihuUrl,
  isTableFile,
  isTranscriptFile,
  scrapeTwitterPost,
  scrapeWebArticle,
  parseTableToMarkdown,
  parseTranscriptToMarkdown,
  normalizeSource,
} from '../src/intake/index.js';

describe('Multi-Platform Universal Intake & Scrapers', () => {
  it('correctly identifies URL and file types', () => {
    expect(isTwitterUrl('https://x.com/karpathy/status/1753123456789012345')).toBe(true);
    expect(isTwitterUrl('https://twitter.com/jack/status/20')).toBe(true);
    expect(isTwitterUrl('https://example.com/not-twitter')).toBe(false);

    expect(isWechatUrl('https://mp.weixin.qq.com/s/abcdef123456')).toBe(true);
    expect(isZhihuUrl('https://zhuanlan.zhihu.com/p/123456')).toBe(true);
    expect(isZhihuUrl('https://www.zhihu.com/question/123456/answer/789')).toBe(true);

    expect(isTableFile('metrics.csv')).toBe(true);
    expect(isTableFile('data.tsv')).toBe(true);
    expect(isTableFile('deck.deck.md')).toBe(false);

    expect(isTranscriptFile('speech.vtt')).toBe(true);
    expect(isTranscriptFile('movie.srt')).toBe(true);
  });

  it('parses CSV tables and auto-extracts Bento metrics', () => {
    const csvContent = [
      'Metric,2026 Target,Growth,Status',
      'Active Users,1.2M,+45% YoY,Green',
      'API Latency,85ms,-32% QoQ,Green',
      'Token Cost,$0.55/1M,-95%,Crushing',
    ].join('\n');

    const res = parseTableToMarkdown(csvContent, 'metrics.csv', {
      title: 'Q1 Performance Metrics',
    });

    expect(res.sourceType).toBe('table-csv');
    expect(res.title).toBe('Q1 Performance Metrics');
    expect(res.metrics?.length).toBeGreaterThanOrEqual(3);
    expect(res.metrics?.[0]).toEqual({
      label: 'Active Users',
      value: '1.2M',
      delta: '+45% YoY',
    });
    expect(res.markdown).toContain('## 📊 Extracted Bento Metrics');
    expect(res.markdown).toContain('Active Users :: 1.2M | +45% YoY');
    expect(res.markdown).toContain('| Metric | 2026 Target | Growth | Status |');
  });

  it('parses WebVTT transcripts into clean timestamped speech paragraphs', () => {
    const vttContent = [
      'WEBVTT',
      '',
      '1',
      '00:00:01.000 --> 00:00:04.500',
      '[Speaker A] Welcome to the new multimodal architecture.',
      '',
      '2',
      '00:00:05.100 --> 00:00:08.200',
      '[Speaker B] We are unifying research and distribution.',
    ].join('\n');

    const res = parseTranscriptToMarkdown(vttContent, 'keynote.vtt');
    expect(res.sourceType).toBe('transcript');
    expect(res.markdown).toContain('`[00:01]` **Speaker A**: Welcome to the new multimodal architecture.');
    expect(res.markdown).toContain('`[00:05]` **Speaker B**: We are unifying research and distribution.');
    expect(res.markdown).not.toContain('-->');
  });

  it('scrapes or handles X/Twitter posts deterministically in offline environments', async () => {
    const res = await scrapeTwitterPost('https://x.com/karpathy/status/1753123456789012345', {
      timeoutMs: 1500,
    });

    expect(res.sourceType).toBe('x-twitter');
    expect(res.author).toContain('karpathy');
    expect(res.markdown).toContain('karpathy');
  });

  it('scrapes or handles web articles with fallback', async () => {
    const res = await scrapeWebArticle('https://mp.weixin.qq.com/s/sample_test_slug', {
      timeoutMs: 1500,
    });

    expect(res.sourceType).toBe('wechat');
    expect(res.markdown).toContain('mp.weixin.qq.com');
  });

  it('normalizes local sample files via universal normalizeSource router', async () => {
    const csvFile = path.resolve('examples/sources/deepseek-benchmark-table.csv');
    const res = await normalizeSource(csvFile);

    expect(res.sourceType).toBe('table-csv');
    expect(res.metrics?.length).toBeGreaterThan(0);
    expect(res.markdown).toContain('DeepSeek-R1');
  });

  it('keeps a selected feed entry and a discussion link through MCP discovery and draft creation', async () => {
    const { inferSuggestedTemplate, runTrendRadar } = await import('../src/radar/radar-engine.js');
    expect(inferSuggestedTemplate('DeepSeek-R1 Benchmark vs o1').template).toBe('apple-bento-launch');
    expect(inferSuggestedTemplate('Nature Research Paper on Quantum Diffusion').template).toBe('ppt-tech-architecture');

    const now = new Date();
    const url = 'https://publisher.example/story';
    const feed = `<rss><channel><item><title>New release</title><link>${url}</link><pubDate>${now.toUTCString()}</pubDate>
      <description>&lt;p&gt;The source reports &lt;b&gt;results&lt;/b&gt;.&lt;/p&gt;</description></item></channel></rss>`;
    vi.stubGlobal('fetch', vi.fn(async (request: string) => {
      if (request === 'https://publisher.example/rss') return new Response(feed);
      if (request.includes('hn.algolia.com')) return Response.json({ hits: [{
        objectID: '321', title: 'New release', url, created_at_i: Math.floor(now.getTime() / 1000), points: 0,
      }] });
      return new Response('', { status: 503 });
    }));
    try {
      const result = await handleMcpRequest({
        jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'aimake_radar_topics', arguments: {
          sources: ['rss', 'hackernews'], rssUrls: ['https://publisher.example/rss'], keywords: ['release'], limit: 2,
        } },
      });
      const data = (result?.result as { content: Array<{text: string}> }).content;
      const topics = JSON.parse(data[0].text) as RadarItem[];
      expect(topics).toHaveLength(1);
      expect(topics[0]).toMatchObject({ url, discussionUrl: 'https://news.ycombinator.com/item?id=321',
        sourceKind: 'rss', summary: 'The source reports results.' });
      const callsBeforeDraft = vi.mocked(fetch).mock.calls.length;
      const draft = await handleMcpRequest({
        jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'aimake_radar_draft', arguments: {
          item: topics[0], template: 'xhs-warm-magazine', aspectRatio: '3:4',
        } },
      });
      expect(vi.mocked(fetch).mock.calls).toHaveLength(callsBeforeDraft);
      const output = JSON.parse((draft?.result as { content: Array<{text: string}> }).content[0].text);
      const doc = parseDeckMarkdown(output.deckMarkdown);
      expect(doc.frontmatter.edition).toBe('photo-essay');
      expect(doc.slides.map(s => s.cite)).toEqual([url, url, topics[0].discussionUrl]);
      expect(output.deckMarkdown).not.toMatch(/98.5°C|真实评分|500ms|高关注/);
      expect(await runTrendRadar({ sources: ['reddit', 'polymarket', 'x'] })).toEqual([]);
    } finally { vi.unstubAllGlobals(); }
  });

  it('calculates anti-SEO authenticity weight scores and filters real-world human signals', async () => {
    const { calcAuthenticityScore, filterRadarItems } =
      await import('../src/radar/radar-engine.js');

    // 1. Anti-SEO penalties for clickbait/SEO fluff
    const clickbaitScore = calcAuthenticityScore({
      sourceKind: 'rss',
      title: 'Top 10 Ultimate Guide to Game Changer AI Tools',
      summary: 'You won\'t believe this cheat sheet guaranteed to 10x your life',
    });

    // 2. High authenticity for verified Reddit human discussion with empirical technical keywords
    const authenticScore = calcAuthenticityScore({
      sourceKind: 'reddit',
      redditComments: 450,
      title: 'Benchmark and architecture post-mortem on offline weights',
      summary: 'DeepSeek reproducible latency evaluation with zero cloud dependency',
    });

    expect(authenticScore).toBeGreaterThan(clickbaitScore);
    expect(authenticScore).toBeGreaterThanOrEqual(90);
    expect(clickbaitScore).toBeLessThan(50);

    // 3. Category filtering for real-discussion and prediction
    const base = { title: 'A topic', url: 'https://example.com/story', publishedAt: '2026-11-30' };
    const topics: RadarItem[] = [
      { ...base, id: 'post', source: 'Reddit', sourceKind: 'reddit' },
      { ...base, id: 'market', source: 'Polymarket', sourceKind: 'polymarket' },
    ];
    const discussionItems = filterRadarItems(topics, [], 'real-discussion');
    expect(discussionItems.length).toBeGreaterThanOrEqual(1);
    expect(discussionItems.some((it) => it.sourceKind === 'reddit' || (it.redditComments ?? 0) > 0)).toBe(true);

    const predictionItems = filterRadarItems(topics, [], 'prediction');
    expect(predictionItems.length).toBeGreaterThanOrEqual(1);
    expect(predictionItems.some((it) => it.sourceKind === 'polymarket' || it.polymarketOdds !== undefined)).toBe(true);
  });
});
