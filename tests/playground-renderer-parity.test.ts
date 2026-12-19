import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import { renderChartSvg } from '../src/renderer/chart-svg.js';
import { renderMermaidSvg } from '../src/renderer/mermaid-svg.js';
import {
  renderComparisonHtml,
  renderDiagramHtml,
  renderGridHtml,
  renderMetricsHtml,
  renderStepsHtml,
  renderTableHtml,
  renderTimelineHtml,
} from '../src/renderer/rich-components-html.js';
import { CURATED_TECH_SAMPLES } from '../src/samples/catalog.js';
import { buildPlaygroundParserScript } from '../src/site/playground/client-parser.js';

interface PlaygroundParsedSlide {
  index: number;
  title: string;
  metrics: Array<{ label: string; value: string; delta?: string }>;
  charts: Array<{ type: 'bar' | 'line' | 'radar' | 'pie'; title?: string; data: Array<{ label: string; value: number }> }>;
  steps: Array<{ step: string; title: string; desc?: string }>;
  timeline: Array<{ time: string; event: string; detail?: string }>;
  grid: Array<{ title: string; content: string; tag?: string }>;
  comparison: { leftTitle: string; leftItems: string[]; rightTitle: string; rightItems: string[] } | null;
  diagram: { engine: 'mermaid'; code: string } | null;
  table: { headers: string[]; alignments?: ('left' | 'center' | 'right')[]; rows: string[][] } | null;
  code: { lang: string; code: string; focusLines?: string } | null;
}

interface PlaygroundRuntime {
  parseClientMarkdown: (md: string) => { fm: Record<string, string>; slides: PlaygroundParsedSlide[]; rawSlides: string[] };
  richParsers: {
    parseRichFenceBlock: (lang: string, content: string, meta?: string) => unknown;
    parseTableBlockAt: (lines: string[], startIdx: number) => unknown;
  };
  richHtml: {
    renderMetricsHtml: typeof renderMetricsHtml;
    renderComparisonHtml: typeof renderComparisonHtml;
    renderChartsHtml: (charts: PlaygroundParsedSlide['charts'], options?: Record<string, unknown>) => string;
    renderStepsHtml: typeof renderStepsHtml;
    renderTimelineHtml: typeof renderTimelineHtml;
    renderGridHtml: typeof renderGridHtml;
    renderDiagramHtml: typeof renderDiagramHtml;
    renderTableHtml: typeof renderTableHtml;
  };
  renderSharedChartSvg: typeof renderChartSvg;
  renderSharedMermaidSvg: typeof renderMermaidSvg;
}

function loadIsolatedPlaygroundRuntime(samplePhotos: string[] = []): PlaygroundRuntime {
  const parserScript = buildPlaygroundParserScript();
  expect(parserScript).not.toMatch(/<\/script>/i);

  const factory = new Function(
    'SAMPLE_PHOTOS',
    'COVER_DATA',
    'MAX_COVER_SIZE',
    'window',
    `${parserScript}\nreturn { parseClientMarkdown, richParsers, richHtml, renderSharedChartSvg, renderSharedMermaidSvg };`
  );

  return factory(
    new Set(samplePhotos),
    /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/,
    2_000_000,
    { location: { href: 'https://aimake.cc/playground/' } }
  ) as PlaygroundRuntime;
}

const ALL_EIGHT_RICH_COMPONENTS_DECK = [
  '---',
  'title: Single Source of Truth Parity Deck',
  'template: xhs-swiss-grid',
  'locale: zh-CN',
  'aspect: "3:4"',
  'accentColor: "#2563eb"',
  '---',
  '',
  '<!-- scene: s1 | layout: metrics | eyebrow: PARITY · 01 -->',
  '# 指标与对比组件一致性',
  '',
  '```metric',
  '- 首屏响应: 118ms (-64%)',
  '- 本地隐私: 100% (零云端)',
  '```',
  '',
  '```compare',
  '旧方案 :: 手写双份解析器 | 规则漂移 | 雷达图缺失',
  '新方案 :: 单一事实来源 | 八大富组件一致 | 离线零依赖',
  '```',
  '',
  '---',
  '',
  '<!-- scene: s2 | layout: bullets | eyebrow: PARITY · 02 -->',
  '# 四种矢量图表一致性',
  '',
  '```chart {type: bar, title: "季度对比 (%)"}',
  '- Q1: 42',
  '- Q2: 88',
  '```',
  '',
  '```chart {type: radar, title: "多维能力"}',
  '- 速度: 95',
  '- 精度: 92',
  '- 隐私: 100',
  '```',
  '',
  '```chart {type: line, title: "月度增长"}',
  '- 1月: 12',
  '- 2月: 34',
  '- 3月: 67',
  '```',
  '',
  '```chart {type: pie, title: "渠道占比"}',
  '- 自然流量: 65',
  '- 社区推荐: 35',
  '```',
  '',
  '---',
  '',
  '<!-- scene: s3 | layout: bullets | eyebrow: PARITY · 03 -->',
  '# 步骤、时间线与网格卡片',
  '',
  '```steps',
  '1. 读取原稿 :: 从本地磁盘加载 `.deck.md`',
  '2. 统一解析 :: 调用共享 **rich-blocks** 解析器',
  '3. 多端输出 :: 直出 Playground、HTML、PNG 与 PPTX',
  '```',
  '',
  '```timeline',
  'Phase 1 :: 抽取共享解析器 :: 消除双份正则漂移',
  'Phase 2 :: 统一富组件渲染 :: CLI 与网页端共用契约',
  '```',
  '',
  '```grid',
  '确定性排版 :: 同一份原稿在 CLI 与网页端呈现一致结构 :: 核心',
  '零外部依赖 :: 离线矢量 SVG 图表与流程图 :: 离线',
  '```',
  '',
  '---',
  '',
  '<!-- scene: s4 | layout: diagram | eyebrow: PARITY · 04 -->',
  '# 流程图与 GFM 表格一致性',
  '',
  '```mermaid',
  'flowchart LR',
  '  MD[Markdown 原稿] -->|共享解析| AST{Rich AST}',
  '  AST --> CLI([CLI HTML/PNG])',
  '  AST --> PG([Playground 预览])',
  '```',
  '',
  '| 组件类型 | 对齐方式 | 状态 |',
  '| :--- | :---: | ---: |',
  '| **metric** | 居中 | 100% |',
  '| `mermaid` | 居中 | 100% |',
  '',
].join('\n');

describe('Playground & CLI single-source-of-truth Markdown parser and rich renderer parity', () => {
  it('parses all 8 rich component types identically between CLI parseDeckMarkdown and Playground runtime', () => {
    const cliDoc = parseDeckMarkdown(ALL_EIGHT_RICH_COMPONENTS_DECK);
    const pgRuntime = loadIsolatedPlaygroundRuntime();
    const pgDoc = pgRuntime.parseClientMarkdown(ALL_EIGHT_RICH_COMPONENTS_DECK);

    expect(pgDoc.slides).toHaveLength(cliDoc.slides.length);

    // Slide 1: metric + compare
    expect(pgDoc.slides[0]!.metrics).toEqual(cliDoc.slides[0]!.metrics);
    expect(pgDoc.slides[0]!.comparison).toEqual(cliDoc.slides[0]!.comparison);
    expect(pgDoc.slides[0]!.code).toBeNull();

    // Slide 2: all 4 chart types (bar, radar, line, pie)
    const cliCharts = cliDoc.slides[1]!.charts ?? (cliDoc.slides[1]!.chart ? [cliDoc.slides[1]!.chart] : []);
    expect(pgDoc.slides[1]!.charts).toEqual(cliCharts);
    expect(pgDoc.slides[1]!.charts.map((c) => c.type)).toEqual(['bar', 'radar', 'line', 'pie']);
    expect(pgDoc.slides[1]!.code).toBeNull();

    // Slide 3: steps + timeline + grid
    expect(pgDoc.slides[2]!.steps).toEqual(cliDoc.slides[2]!.steps);
    expect(pgDoc.slides[2]!.timeline).toEqual(cliDoc.slides[2]!.timeline);
    expect(pgDoc.slides[2]!.grid).toEqual(cliDoc.slides[2]!.grid);
    expect(pgDoc.slides[2]!.code).toBeNull();

    // Slide 4: mermaid + GFM table (with alignments)
    expect(pgDoc.slides[3]!.diagram).toEqual(cliDoc.slides[3]!.diagram);
    expect(pgDoc.slides[3]!.table).toEqual(cliDoc.slides[3]!.table);
    expect(pgDoc.slides[3]!.table?.alignments).toEqual(['left', 'center', 'right']);
    expect(pgDoc.slides[3]!.code).toBeNull();
  });

  it('renders identical vector SVGs and rich component HTML contracts between CLI and Playground', async () => {
    const cliDoc = parseDeckMarkdown(ALL_EIGHT_RICH_COMPONENTS_DECK);
    const compiled = await compileDeckToHtml(cliDoc);
    const pgRuntime = loadIsolatedPlaygroundRuntime();
    const pgDoc = pgRuntime.parseClientMarkdown(ALL_EIGHT_RICH_COMPONENTS_DECK);

    // 1. Metric
    expect(pgRuntime.richHtml.renderMetricsHtml(pgDoc.slides[0]!.metrics, { animated: true })).toBe(
      renderMetricsHtml(cliDoc.slides[0]!.metrics, { animated: true })
    );

    // 2. Compare
    expect(pgRuntime.richHtml.renderComparisonHtml(pgDoc.slides[0]!.comparison, { inlineFormat: true, animated: true })).toBe(
      renderComparisonHtml(cliDoc.slides[0]!.comparison, { inlineFormat: true, animated: true })
    );

    // 3. Charts (bar, radar, line, pie) — exact SVG parity including radar support!
    for (const [idx, chart] of pgDoc.slides[1]!.charts.entries()) {
      const cliSvg = renderChartSvg(chart, { isDark: false, accentColor: '#2563eb', idPrefix: `c-${idx}` });
      const pgSvg = pgRuntime.renderSharedChartSvg(chart, { isDark: false, accentColor: '#2563eb', idPrefix: `c-${idx}` });
      expect(pgSvg).toBe(cliSvg);
      expect(compiled.html).toContain(chart.title!);
    }

    // 4. Steps
    expect(pgRuntime.richHtml.renderStepsHtml(pgDoc.slides[2]!.steps)).toBe(
      renderStepsHtml(cliDoc.slides[2]!.steps)
    );
    expect(compiled.html).toContain('aimake-steps-box');

    // 5. Timeline
    expect(pgRuntime.richHtml.renderTimelineHtml(pgDoc.slides[2]!.timeline)).toBe(
      renderTimelineHtml(cliDoc.slides[2]!.timeline)
    );
    expect(compiled.html).toContain('aimake-timeline-box');

    // 6. Grid
    expect(pgRuntime.richHtml.renderGridHtml(pgDoc.slides[2]!.grid)).toBe(
      renderGridHtml(cliDoc.slides[2]!.grid)
    );
    expect(compiled.html).toContain('aimake-grid-box');

    // 7. Mermaid (including portrait 3:4 auto-reflow parity)
    const cliMermaid = renderMermaidSvg(cliDoc.slides[3]!.diagram!.code, { aspect: '3:4' });
    const pgMermaid = pgRuntime.renderSharedMermaidSvg(pgDoc.slides[3]!.diagram!.code, { aspect: '3:4' });
    expect(pgMermaid).toBe(cliMermaid);
    expect(pgRuntime.richHtml.renderDiagramHtml(pgDoc.slides[3]!.diagram, { aspect: '3:4' })).toBe(
      renderDiagramHtml(cliDoc.slides[3]!.diagram, { aspect: '3:4' })
    );
    expect(compiled.html).toContain('aimake-mermaid-svg');

    // 8. Table (CLI variant & Playground .pg-slide-table variant)
    expect(pgRuntime.richHtml.renderTableHtml(pgDoc.slides[3]!.table, { variant: 'cli' })).toBe(
      renderTableHtml(cliDoc.slides[3]!.table, { variant: 'cli' })
    );
    const pgTableHtml = pgRuntime.richHtml.renderTableHtml(pgDoc.slides[3]!.table, {
      variant: 'playground',
      inlineFormat: true,
      animated: true,
    });
    expect(pgTableHtml).toContain('class="pg-slide-table-wrap anim-item"');
    expect(pgTableHtml).toContain('class="pg-slide-table"');
    expect(pgTableHtml).toContain('scope="col"');
    expect(pgTableHtml).toContain('style="text-align:center"');
    expect(pgTableHtml).toContain('style="text-align:right"');
    expect(pgTableHtml).toContain('<strong style="color:var(--accent);">metric</strong>');
  });

  it('parses and renders every CURATED_TECH_SAMPLES deck with zero rich-component .code-box fallback', async () => {
    const pgRuntime = loadIsolatedPlaygroundRuntime();

    for (const sample of CURATED_TECH_SAMPLES) {
      const deckPath = path.resolve('examples', sample.folder, sample.deck);
      const markdown = await fs.readFile(deckPath, 'utf8');
      const cliDoc = parseDeckMarkdown(markdown, deckPath);
      const pgDoc = pgRuntime.parseClientMarkdown(markdown);

      expect(pgDoc.slides.length, `${sample.key} slide count`).toBe(cliDoc.slides.length);

      for (let i = 0; i < cliDoc.slides.length; i++) {
        const cliSlide = cliDoc.slides[i]!;
        const pgSlide = pgDoc.slides[i]!;
        const label = `${sample.key}#slide-${i}`;

        // All 8 rich components match CLI AST
        expect(pgSlide.metrics, `${label} metrics`).toEqual(cliSlide.metrics);
        expect(pgSlide.comparison ?? undefined, `${label} comparison`).toEqual(cliSlide.comparison);
        const cliCharts = cliSlide.charts ?? (cliSlide.chart ? [cliSlide.chart] : []);
        expect(pgSlide.charts, `${label} charts`).toEqual(cliCharts);
        expect(pgSlide.steps.length ? pgSlide.steps : undefined, `${label} steps`).toEqual(cliSlide.steps);
        expect(pgSlide.timeline.length ? pgSlide.timeline : undefined, `${label} timeline`).toEqual(cliSlide.timeline);
        expect(pgSlide.grid.length ? pgSlide.grid : undefined, `${label} grid`).toEqual(cliSlide.grid);
        expect(pgSlide.diagram ?? undefined, `${label} diagram`).toEqual(cliSlide.diagram);
        expect(pgSlide.table ?? undefined, `${label} table`).toEqual(cliSlide.table);

        // No rich component may ever degrade to .code-box
        if (!cliSlide.code) {
          expect(pgSlide.code, `${label} must not fall back to code-box`).toBeNull();
        }
        // All real news works have zero code blocks and must render zero .code-box fallbacks
        if (sample.news) {
          expect(pgSlide.code, `${label} news slide must have zero code-box fallback`).toBeNull();
        }

        // Verify every present rich component renders non-empty semantic HTML/SVG via shared richHtml
        if (pgSlide.metrics.length > 0) {
          expect(pgRuntime.richHtml.renderMetricsHtml(pgSlide.metrics, { animated: true })).toContain('aimake-metrics-grid');
        }
        if (pgSlide.comparison) {
          expect(pgRuntime.richHtml.renderComparisonHtml(pgSlide.comparison, { animated: true })).toContain('compare-grid');
        }
        if (pgSlide.charts.length > 0) {
          expect(pgRuntime.richHtml.renderChartsHtml(pgSlide.charts, { aspect: cliDoc.frontmatter.aspect })).toContain('aimake-chart-svg');
        }
        if (pgSlide.steps.length > 0) {
          expect(pgRuntime.richHtml.renderStepsHtml(pgSlide.steps, { inlineFormat: true })).toContain('aimake-step-item');
        }
        if (pgSlide.timeline.length > 0) {
          expect(pgRuntime.richHtml.renderTimelineHtml(pgSlide.timeline, { inlineFormat: true })).toContain('aimake-timeline-item');
        }
        if (pgSlide.grid.length > 0) {
          expect(pgRuntime.richHtml.renderGridHtml(pgSlide.grid, { inlineFormat: true })).toContain('aimake-grid-card');
        }
        if (pgSlide.diagram) {
          expect(pgRuntime.richHtml.renderDiagramHtml(pgSlide.diagram, { aspect: cliDoc.frontmatter.aspect })).toContain('aimake-mermaid-svg');
        }
        if (pgSlide.table) {
          expect(pgRuntime.richHtml.renderTableHtml(pgSlide.table, { variant: 'playground' })).toContain('pg-slide-table-wrap');
        }
      }
    }
  });
});
