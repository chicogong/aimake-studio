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

export function buildSitemapXml(urls: string[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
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
    '- Homepage (ZH): https://aimake.cc/zh/',
    '- Homepage (EN): https://aimake.cc/en/',
    '- Homepage (JA): https://aimake.cc/ja/',
    '- Homepage (KO): https://aimake.cc/ko/',
    '- Web Playground (Zero-install): https://aimake.cc/playground/',
    '- Sitemap: https://aimake.cc/sitemap.xml',
    '- Radar JSON API: https://aimake.cc/api/radar.json',
    '',
    '## Open Source & Desktop',
    `- Built-in Marketplace: ${templateCount} parametric design templates & ${packCount} versioned industry packs`,
    '- GitHub Repository (MIT): https://github.com/chicogong/aimake-studio',
    '- macOS Preview Releases: https://github.com/chicogong/aimake-studio/releases/latest',
    '- Agent Protocols: CLI (--json), MCP (stdio), and experimental ACP',
    '',
    '## Author & Ecosystem',
    '- Author: Chico Gong (https://chico.aimake.cc/)',
    '- Engineering Blog: https://blog.aimake.cc/',
    '- Products Hub: https://products.aimake.cc/',
    '- Open-Source Book (Illustrated Agent Systems): https://books.aimake.cc/',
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
