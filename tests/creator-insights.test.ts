import { describe, it, expect } from 'vitest';
import {
  buildCreatorInsightsReport,
  computeHeatScore,
  getPlatformCurveType,
} from '../src/analytics/creator-insights.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';
import type { CreatorLedgerEvent } from '../src/studio/creator-ledger.js';

describe('creator-insights (Creator Control Plane Phase 3)', () => {
  it('computes normalized Heat Score (0-100) and classifies burst vs long-tail curves', () => {
    expect(getPlatformCurveType('xhs')).toBe('burst_48h');
    expect(getPlatformCurveType('zhihu')).toBe('long_tail_search');

    const zero = computeHeatScore({ views: 0, likes: 0, saves: 0, comments: 0 });
    expect(zero.heatScore).toBe(0);

    const high = computeHeatScore({ views: 100, likes: 12, saves: 8, comments: 4 });
    expect(high.heatScore).toBeGreaterThan(45);
    expect(high.heatScore).toBeLessThanOrEqual(100);
    expect(high.highIntentRate).toBeCloseTo(0.12, 2);
  });

  it('generates Decision-First KPIs, Low Confidence flag, 4-category advisor, and comment feedback', () => {
    const events: CreatorLedgerEvent[] = [
      {
        eventId: 'e1',
        type: 'receipt',
        ts: '2026-12-21T12:00:00Z',
        workId: 'wave-1',
        workTitle: 'Wave 1 Intro',
        platform: 'xhs',
        status: 'published',
        publishedAt: '2026-12-21T12:00:00Z',
        metrics: { views: 10, likes: 3, saves: 1 },
      },
      {
        eventId: 'e2',
        type: 'receipt',
        ts: '2026-11-01T12:00:00Z',
        workId: 'wave-1',
        workTitle: 'Wave 1 Intro',
        platform: 'zhihu',
        status: 'published',
        publishedAt: '2026-11-01T12:00:00Z',
        metrics: { views: 92, likes: 2, saves: 1 },
      },
      {
        eventId: 'e3',
        type: 'receipt',
        ts: '2026-12-21T12:00:00Z',
        workId: 'wave-1',
        workTitle: 'Wave 1 Intro',
        platform: 'bilibili',
        status: 'published',
        publishedAt: '2026-12-21T12:00:00Z',
        metrics: { views: 0, likes: 0 },
      },
      {
        eventId: 'e4',
        type: 'metrics',
        ts: '2026-12-22T12:00:00Z',
        workId: 'wave-1',
        platform: 'juejin',
        window: 'T+24h',
        metrics: { views: 25, comments: 1 },
        topComments: ['能不能讲讲多 Agent 怎么防止并发改坏同一个仓库？'],
      },
    ];

    const report = buildCreatorInsightsReport(events, [], new Date('2026-12-22T12:00:00Z'));
    expect(report.sampleCount).toBe(4);
    expect(report.lowConfidence).toBe(true);
    expect(report.kpis.weightedHeatIndex).toBeGreaterThan(0);
    expect(report.audienceComments).toHaveLength(1);
    const categories = report.recommendations.map((r) => r.category);
    expect(categories).toContain('platform_allocation');
    expect(categories).toContain('winner_attribution');
    expect(categories).toContain('evergreen_refresh');
    expect(categories).toContain('comment_to_idea');
  });

  it('renders /v3 Studio HTML with Insights tab and syntactically valid client script', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="insights"');
    expect(html).toContain('热度与建议');
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    expect(() => new Function(match![1])).not.toThrow();
  });
});
