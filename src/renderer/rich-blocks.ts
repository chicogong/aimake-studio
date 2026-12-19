import type {
  ChartBlock,
  ChartItem,
  CodeSnippet,
  ComparisonBlock,
  GridItem,
  MetricItem,
  ParsedGfmTable,
  StepItem,
  TimelineItem,
} from '../schema/types.js';

export type ParsedRichFenceBlock =
  | { kind: 'metric'; metrics: MetricItem[] }
  | { kind: 'compare'; comparison?: ComparisonBlock }
  | { kind: 'chart'; chart?: ChartBlock }
  | { kind: 'steps'; steps: StepItem[] }
  | { kind: 'timeline'; timeline: TimelineItem[] }
  | { kind: 'grid'; grid: GridItem[] }
  | { kind: 'mermaid'; diagram: { engine: 'mermaid'; code: string } }
  | { kind: 'code'; code: CodeSnippet };

export interface ExtractedGfmTable {
  table: ParsedGfmTable;
  startLine: number;
  endLine: number;
  tableLines: Set<number>;
}

/**
 * Self-contained single-source-of-truth rich Markdown block parsers.
 * Zero Node.js built-in imports and zero module-scope helper references so both
 * CLI (`src/renderer/deck-parser.ts`) and browser Playground (`src/site/playground/`)
 * execute the exact same parsing contract for all 8 rich components:
 * metric, compare, chart, steps, timeline, grid, mermaid, and GFM table.
 */
export function createRichBlockParsers() {
  function parseMetricFence(content: string): MetricItem[] {
    const items: MetricItem[] = [];
    for (const rawLine of String(content || '').split('\n')) {
      const line = rawLine.replace(/^[-*]\s*/, '').trim();
      if (!line) continue;
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const label = line.slice(0, colonIdx).trim();
      let rest = line.slice(colonIdx + 1).trim();
      let delta: string | undefined;
      const deltaMatch = rest.match(/\(([^)]+)\)\s*$/);
      if (deltaMatch) {
        delta = deltaMatch[1].trim();
        rest = rest.slice(0, deltaMatch.index).trim();
      }
      items.push({ label, value: rest, delta });
    }
    return items;
  }

  function parseCompareFence(content: string): ComparisonBlock | undefined {
    const lines = String(content || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return undefined;
    const parseSide = (line: string) => {
      const [head, tail = ''] = line.split('::');
      return {
        title: head.replace(/^[-*]\s*/, '').trim(),
        items: tail
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    };
    const left = parseSide(lines[0]);
    const right = parseSide(lines[1]);
    return {
      leftTitle: left.title,
      leftItems: left.items,
      rightTitle: right.title,
      rightItems: right.items,
    };
  }

  function parseChartFence(content: string, meta?: string): ChartBlock | undefined {
    let chartType: ChartBlock['type'] = 'bar';
    let title: string | undefined;

    if (meta) {
      const typeMatch = meta.match(/type\s*[:=]\s*([a-zA-Z]+)/i);
      if (typeMatch) {
        const t = typeMatch[1].toLowerCase();
        if (t === 'line' || t === 'radar' || t === 'pie' || t === 'bar') {
          chartType = t;
        }
      }
      const titleMatch = meta.match(/title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^"';,}]+))/i);
      const rawTitle = titleMatch ? (titleMatch[1] ?? titleMatch[2] ?? titleMatch[3] ?? '').trim() : '';
      if (rawTitle) title = rawTitle;
    }

    const items: ChartItem[] = [];
    for (const rawLine of String(content || '').split('\n')) {
      const line = rawLine.replace(/^[-*]\s*/, '').trim();
      if (!line) continue;
      if (/^type\s*[:=]/i.test(line)) {
        const val = line.split(/[:=]/)[1].trim().toLowerCase();
        if (val === 'line' || val === 'radar' || val === 'pie' || val === 'bar') {
          chartType = val;
        }
        continue;
      }
      if (/^title\s*[:=]/i.test(line)) {
        const rawTitle = line
          .split(/[:=]/)
          .slice(1)
          .join(':')
          .trim()
          .replace(/^["']|["']$/g, '');
        if (rawTitle) title = rawTitle;
        continue;
      }
      const separatorMatch = line.match(/^([^:=]+)[:=](.+)$/);
      if (separatorMatch) {
        const label = separatorMatch[1].trim();
        const valStr = separatorMatch[2].trim();
        const num = parseFloat(valStr.replace(/[^0-9.-]/g, ''));
        if (!Number.isNaN(num)) {
          items.push({ label, value: num });
        }
      }
    }

    if (items.length === 0) return undefined;
    return { type: chartType, title, data: items };
  }

  function parseStepsFence(content: string): StepItem[] {
    const steps: StepItem[] = [];
    for (const rawLine of String(content || '').split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      const match = line.match(/^(\d+\.?|[-*+])\s*(.*?)(?:::|\|)(.*)$/);
      if (match) {
        const stepNum = match[1].replace(/\.$/, '').trim() || String(steps.length + 1);
        const title = match[2].trim();
        const desc = match[3].trim();
        steps.push({ step: stepNum, title, desc: desc || undefined });
      } else {
        const clean = line.replace(/^(\d+\.?|[-*+])\s*/, '').trim();
        steps.push({ step: String(steps.length + 1), title: clean });
      }
    }
    return steps;
  }

  function parseTimelineFence(content: string): TimelineItem[] {
    const items: TimelineItem[] = [];
    for (const rawLine of String(content || '').split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(/::|\|/).map((s) => s.trim());
      if (parts.length >= 2) {
        items.push({
          time: parts[0].replace(/^[-*+]\s*/, '').trim(),
          event: parts[1],
          detail: parts[2] || undefined,
        });
      }
    }
    return items;
  }

  function parseGridFence(content: string): GridItem[] {
    const items: GridItem[] = [];
    for (const rawLine of String(content || '').split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      const parts = line.split(/::|\|/).map((s) => s.trim());
      if (parts.length >= 2) {
        items.push({
          title: parts[0].replace(/^[-*+]\s*/, '').trim(),
          content: parts[1],
          tag: parts[2] || undefined,
        });
      }
    }
    return items;
  }

  function parseRichFenceBlock(
    lang: string,
    content: string,
    meta?: string
  ): ParsedRichFenceBlock {
    const normalizedLang = String(lang || '').trim().toLowerCase();
    if (normalizedLang === 'metric' || normalizedLang === 'metrics') {
      return { kind: 'metric', metrics: parseMetricFence(content) };
    }
    if (normalizedLang === 'compare' || normalizedLang === 'comparison') {
      return { kind: 'compare', comparison: parseCompareFence(content) };
    }
    if (normalizedLang === 'chart') {
      return { kind: 'chart', chart: parseChartFence(content, meta) };
    }
    if (normalizedLang === 'steps' || normalizedLang === 'step') {
      return { kind: 'steps', steps: parseStepsFence(content) };
    }
    if (normalizedLang === 'timeline') {
      return { kind: 'timeline', timeline: parseTimelineFence(content) };
    }
    if (normalizedLang === 'grid' || normalizedLang === 'bento') {
      return { kind: 'grid', grid: parseGridFence(content) };
    }
    if (normalizedLang === 'mermaid') {
      return {
        kind: 'mermaid',
        diagram: {
          engine: 'mermaid',
          code: String(content || '').replace(/\n$/, '').trim(),
        },
      };
    }
    const cleanMeta = typeof meta === 'string' ? meta.trim() : '';
    const bracedFocus = cleanMeta.match(/^\{([^}]+)\}$/);
    const focusLines = cleanMeta ? (bracedFocus ? bracedFocus[1].trim() : cleanMeta) : undefined;
    return {
      kind: 'code',
      code: {
        lang: normalizedLang || 'text',
        code: String(content || '').replace(/\n$/, ''),
        ...(focusLines ? { focusLines } : {}),
      },
    };
  }

  function parseTableBlockAt(lines: string[], startIdx: number): ExtractedGfmTable | null {
    if (startIdx < 0 || startIdx >= lines.length - 1) return null;
    const curr = (lines[startIdx] || '').trim();
    const next = (lines[startIdx + 1] || '').trim();
    const isDelimiter =
      /^\|(?:\s*:?-+:?\s*\|)+$/.test(next) ||
      /^\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(next);
    if (!curr.includes('|') || !isDelimiter) return null;

    const splitCells = (line: string): string[] => {
      const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
      return trimmed.split('|').map((c) => c.trim());
    };

    const rawHeaders = splitCells(curr);
    const rawDelims = splitCells(next);
    const numCols = Math.min(rawHeaders.length, rawDelims.length);
    if (numCols === 0) return null;

    const headers = rawHeaders.slice(0, numCols);
    const alignments: ('left' | 'center' | 'right')[] = rawDelims.slice(0, numCols).map((d) => {
      const hasLeft = d.startsWith(':');
      const hasRight = d.endsWith(':');
      if (hasLeft && hasRight) return 'center';
      if (hasRight) return 'right';
      return 'left';
    });

    const tableLines = new Set<number>([startIdx, startIdx + 1]);
    let endLine = startIdx + 1;
    const rows: string[][] = [];
    for (let i = startIdx + 2; i < lines.length; i++) {
      const line = (lines[i] || '').trim();
      if (!line || !line.includes('|')) break;
      tableLines.add(i);
      endLine = i;
      const cells = splitCells(line);
      const row = headers.map((_, cIdx) => cells[cIdx] || '');
      rows.push(row);
    }

    return { table: { headers, alignments, rows }, startLine: startIdx, endLine, tableLines };
  }

  function extractTableBlockFromLines(lines: string[], startIndex = 0): ExtractedGfmTable | null {
    for (let i = Math.max(0, startIndex); i < lines.length - 1; i++) {
      const parsed = parseTableBlockAt(lines, i);
      if (parsed) return parsed;
    }
    return null;
  }

  return {
    parseMetricFence,
    parseCompareFence,
    parseChartFence,
    parseStepsFence,
    parseTimelineFence,
    parseGridFence,
    parseRichFenceBlock,
    parseTableBlockAt,
    extractTableBlockFromLines,
  };
}

const sharedRichBlockParsers = createRichBlockParsers();

export const {
  parseMetricFence,
  parseCompareFence,
  parseChartFence,
  parseStepsFence,
  parseTimelineFence,
  parseGridFence,
  parseRichFenceBlock,
  parseTableBlockAt,
  extractTableBlockFromLines,
} = sharedRichBlockParsers;
