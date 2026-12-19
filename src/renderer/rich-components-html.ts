import type {
  ChartBlock,
  ComparisonBlock,
  GridItem,
  MetricItem,
  ParsedGfmTable,
  StepItem,
  TimelineItem,
} from '../schema/types.js';
import { renderChartSvg, type RenderChartOptions } from './chart-svg.js';
import { renderMermaidSvg, type MermaidRenderOptions } from './mermaid-svg.js';

export interface RichHtmlRenderOptions {
  /** 'cli' renders .aimake-table-box/.aimake-table; 'playground' renders .pg-slide-table-wrap/.pg-slide-table */
  variant?: 'cli' | 'playground';
  /** Format inline Markdown (**bold**, `code`) inside rich component text */
  inlineFormat?: boolean;
  /** Attach .anim-item class to individual cards/blocks */
  animated?: boolean;
  /** Target slide aspect ratio (e.g. '16:9', '3:4') for responsive Mermaid reflow & multi-chart grid */
  aspect?: string;
  /** Whether the slide uses a dark palette (used by vector charts) */
  isDark?: boolean;
  /** Optional accent color override for vector charts */
  accentColor?: string;
  /** Optional unique prefix for SVG gradient IDs inside multi-slide documents */
  idPrefix?: string;
}

export interface RichComponentRendererDeps {
  renderChartSvg: (chart: ChartBlock, options?: RenderChartOptions) => string;
  renderMermaidSvg: (code: string, options?: MermaidRenderOptions) => string;
}

/**
 * Self-contained single-source-of-truth HTML renderers for all 8 Aimake rich components
 * (metric, compare, chart, steps, timeline, grid, mermaid, table).
 * Pure TypeScript with zero Node.js imports so CLI (`html-compiler.ts`) and browser
 * Playground (`src/site/playground/`) share one canonical rendering contract.
 */
export function createRichComponentRenderers(deps: RichComponentRendererDeps) {
  function escapeHtml(str: string): string {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInlineHtml(str: string): string {
    return escapeHtml(str)
      .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:var(--accent);">$1</strong>')
      .replace(
        /`([^`]+)`/g,
        '<code style="font-family:var(--mono);background:rgba(127,127,127,0.16);padding:2px 8px;border-radius:5px;">$1</code>'
      );
  }

  function formatText(str: string, inlineFormat?: boolean): string {
    return inlineFormat ? formatInlineHtml(str) : escapeHtml(str);
  }

  function renderMetricsHtml(
    metrics: MetricItem[] | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!metrics || metrics.length === 0) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const cards = metrics
      .map(
        (m) =>
          `<div class="metric-card${animCls}">` +
          `<div class="metric-label">${escapeHtml(m.label)}</div>` +
          `<div class="metric-val"><span>${escapeHtml(m.value)}</span>` +
          (m.delta ? `<span class="metric-delta">${escapeHtml(m.delta)}</span>` : '') +
          `</div>` +
          `</div>`
      )
      .join('');
    return `<div class="metrics-grid aimake-metrics-grid">${cards}</div>`;
  }

  function renderComparisonHtml(
    comparison: ComparisonBlock | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!comparison) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const inline = options.inlineFormat !== false;
    const leftItems = comparison.leftItems
      .map((it) => `<p>• ${formatText(it, inline)}</p>`)
      .join('');
    const rightItems = comparison.rightItems
      .map((it) => `<p>✓ ${formatText(it, inline)}</p>`)
      .join('');
    return (
      `<div class="compare-grid">` +
      `<div class="compare-col${animCls}"><h3>${escapeHtml(comparison.leftTitle)}</h3>${leftItems}</div>` +
      `<div class="compare-col highlight${animCls}"><h3>${escapeHtml(comparison.rightTitle)}</h3>${rightItems}</div>` +
      `</div>`
    );
  }

  function renderChartsHtml(
    charts: ChartBlock[] | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!charts || charts.length === 0) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const isWide = options.aspect === '16:9';
    const chartBoxes = charts
      .map((chart, chartIndex) => {
        const svg = deps.renderChartSvg(chart, {
          isDark: Boolean(options.isDark),
          accentColor: options.accentColor,
          idPrefix: options.idPrefix ? `${options.idPrefix}-${chartIndex}` : undefined,
        });
        return `<div class="aimake-chart-box${animCls}">${svg}</div>`;
      })
      .join('');
    if (charts.length > 1) {
      const columns = Math.min(charts.length, isWide ? 2 : 1);
      return `<div class="aimake-chart-grid" style="--chart-columns:${columns};">${chartBoxes}</div>`;
    }
    return chartBoxes;
  }

  function renderStepsHtml(
    steps: StepItem[] | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!steps || steps.length === 0) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const inline = Boolean(options.inlineFormat);
    const items = steps
      .map(
        (s) =>
          `<div class="aimake-step-item${animCls}">` +
          `<div class="aimake-step-badge">${escapeHtml(s.step)}</div>` +
          `<div class="aimake-step-body">` +
          `<div class="aimake-step-title">${formatText(s.title, inline)}</div>` +
          (s.desc ? `<div class="aimake-step-desc">${formatText(s.desc, inline)}</div>` : '') +
          `</div>` +
          `</div>`
      )
      .join('');
    return `<div class="aimake-steps-box">${items}</div>`;
  }

  function renderTimelineHtml(
    timeline: TimelineItem[] | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!timeline || timeline.length === 0) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const inline = Boolean(options.inlineFormat);
    const items = timeline
      .map(
        (t) =>
          `<div class="aimake-timeline-item${animCls}">` +
          `<div class="aimake-timeline-marker"></div>` +
          `<div class="aimake-timeline-time">${escapeHtml(t.time)}</div>` +
          `<div class="aimake-timeline-event">${formatText(t.event, inline)}</div>` +
          (t.detail ? `<div class="aimake-timeline-detail">${formatText(t.detail, inline)}</div>` : '') +
          `</div>`
      )
      .join('');
    return `<div class="aimake-timeline-box">${items}</div>`;
  }

  function renderGridHtml(
    grid: GridItem[] | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!grid || grid.length === 0) return '';
    const animCls = options.animated ? ' anim-item' : '';
    const inline = Boolean(options.inlineFormat);
    const items = grid
      .map(
        (g) =>
          `<div class="aimake-grid-card${animCls}">` +
          `<div class="aimake-grid-head">` +
          `<span class="aimake-grid-title">${formatText(g.title, inline)}</span>` +
          (g.tag ? `<span class="aimake-grid-tag">${escapeHtml(g.tag)}</span>` : '') +
          `</div>` +
          `<div class="aimake-grid-content">${formatText(g.content, inline)}</div>` +
          `</div>`
      )
      .join('');
    return `<div class="aimake-grid-box">${items}</div>`;
  }

  function renderDiagramHtml(
    diagram: { engine: 'mermaid'; code: string } | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!diagram || !diagram.code) return '';
    const svg = deps.renderMermaidSvg(diagram.code, { aspect: options.aspect });
    return `<div class="aimake-diagram-box">${svg}</div>`;
  }

  function renderTableHtml(
    table: ParsedGfmTable | null | undefined,
    options: RichHtmlRenderOptions = {}
  ): string {
    if (!table || !table.headers || table.headers.length === 0) return '';
    const isPlayground = options.variant === 'playground';
    const animCls = options.animated ? ' anim-item' : '';
    const inline = Boolean(options.inlineFormat);

    const alignAttr = (align?: 'left' | 'center' | 'right') => {
      if (align === 'center') return ' style="text-align:center"';
      if (align === 'right') return ' style="text-align:right"';
      return isPlayground ? '' : ' style="text-align:left"';
    };

    const scopeAttr = isPlayground ? ' scope="col"' : '';
    const ths = table.headers
      .map((h, i) => `<th${scopeAttr}${alignAttr(table.alignments?.[i])}>${formatText(h, inline)}</th>`)
      .join('');
    const trs = table.rows
      .map((row) => {
        const tds = table.headers
          .map((_, i) => `<td${alignAttr(table.alignments?.[i])}>${formatText(row[i] || '', inline)}</td>`)
          .join('');
        return `<tr>${tds}</tr>`;
      })
      .join('');

    const wrapClass = isPlayground ? `pg-slide-table-wrap${animCls}` : 'aimake-table-box';
    const tableClass = isPlayground ? 'pg-slide-table' : 'aimake-table';
    return `<div class="${wrapClass}"><table class="${tableClass}"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
  }

  return {
    escapeHtml,
    formatInlineHtml,
    renderMetricsHtml,
    renderComparisonHtml,
    renderChartsHtml,
    renderStepsHtml,
    renderTimelineHtml,
    renderGridHtml,
    renderDiagramHtml,
    renderTableHtml,
  };
}

const sharedRichComponentRenderers = createRichComponentRenderers({
  renderChartSvg,
  renderMermaidSvg,
});

export const {
  escapeHtml,
  formatInlineHtml,
  renderMetricsHtml,
  renderComparisonHtml,
  renderChartsHtml,
  renderStepsHtml,
  renderTimelineHtml,
  renderGridHtml,
  renderDiagramHtml,
  renderTableHtml,
} = sharedRichComponentRenderers;
