import { featuredWorkPagePath, type FeaturedNewsWork } from '../featured-works.js';

export function buildRadarPayload(currentWorks: FeaturedNewsWork[], asOf: Date) {
  const radarItems = currentWorks.map((work) => ({
    id: work.key,
    title: work.title,
    source: work.news.publisher,
    url: work.news.sourceUrl,
    discussionUrl: work.news.discussionUrl,
    workUrl: 'https://aimake.cc' + featuredWorkPagePath(work),
    publishedAt: work.news.publishedAt,
    summary: work.description.zh,
    category: 'ai-tech',
    suggestedTemplate: work.template,
    suggestedAspectRatio: work.aspect,
  }));

  return {
    status: 'ok',
    updatedAt: asOf.toISOString(),
    source: 'Aimake editorial selections',
    homepage: 'https://aimake.cc',
    endpoints: {
      radar: 'https://aimake.cc/api/radar.json',
      health: 'https://aimake.cc/api/health.json',
    },
    total: radarItems.length,
    items: radarItems,
  };
}

export function buildSitemapXml(urls: string[], lastmod?: string): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => lastmod ? `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>` : `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

export function buildLlmsTxt(templateCount: number, packCount: number): string {
  return [
    '# Aimake Studio (aimake.cc)',
    '',
    '> MIT-licensed, local-first multimodal creative studio & LLM Wiki workspace by Chico Gong.',
    '> Author one plain-Markdown storyboard (.deck.md) and compile natively to 3x social cards (PNG), 100% inline WeChat HTML, vector PDF, editable OOXML PPTX, and 60fps narrated MP4.',
    '',
    '## Core Entrypoints',
    '- [Homepage (ZH)](https://aimake.cc/zh/): Chinese homepage of Aimake Studio',
    '- [Homepage (EN)](https://aimake.cc/en/): English homepage of Aimake Studio',
    '- [Homepage (JA)](https://aimake.cc/ja/): Japanese homepage of Aimake Studio',
    '- [Homepage (KO)](https://aimake.cc/ko/): Korean homepage of Aimake Studio',
    '- [Web Playground](https://aimake.cc/playground/): Zero-install browser playground',
    '- [Sitemap](https://aimake.cc/sitemap.xml): XML sitemap of aimake.cc',
    '- [Radar JSON API](https://aimake.cc/api/radar.json): Machine-readable radar feed',
    '',
    '## Open Source & Desktop',
    `- [Built-in Marketplace](https://aimake.cc/): ${templateCount} parametric design templates and ${packCount} versioned industry packs`,
    '- [GitHub Repository (MIT)](https://github.com/chicogong/aimake-studio): Source repository for Aimake Studio',
    '- [macOS Preview Releases](https://github.com/chicogong/aimake-studio/releases/latest): Latest macOS preview builds',
    '- [Agent Protocols](https://github.com/chicogong/aimake-studio): CLI (--json), MCP (stdio), and experimental ACP',
    '',
    '## Author & Ecosystem',
    '- [Author: Chico Gong](https://chico.aimake.cc/): Personal site of Chico Gong',
    '- [Engineering Blog](https://blog.aimake.cc/): Engineering notes by Chico Gong',
    '- [Products Hub](https://products.aimake.cc/): Product directory',
    '- [Open-Source Book (Illustrated Agent Systems)](https://books.aimake.cc/): Illustrated Agent Systems book',
    '- [WorkDeck](https://github.com/chicogong/workdeck): Local Markdown workbench for ideas, todos, and multi-product tasks',
    '- [aimake-mcp](https://www.npmjs.com/package/aimake-mcp): MCP distribution for Aimake Studio',
    '- [workdeck-mcp](https://www.npmjs.com/package/workdeck-mcp): MCP distribution for WorkDeck',
    '- [realtime-ai.chat](https://realtime-ai.chat/): Realtime voice AI radar and engineering notes',
    '- [aidone.cc](https://aidone.cc/): Aidone site',
    '',
  ].join('\n');
}

export function buildVercelConfig() {
  return {
    cleanUrls: true,
    trailingSlash: true,
    headers: [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ],
  };
}
