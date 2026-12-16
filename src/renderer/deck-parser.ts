import matter from 'gray-matter';
import YAML from 'yaml';
import type {
  AspectRatio,
  ChartBlock,
  ChartItem,
  ComparisonBlock,
  DeckDocument,
  DeckFrontmatter,
  DeckSlide,
  GridItem,
  MetricItem,
  ParsedGfmTable,
  SlideLayout,
  StepItem,
  SupportedLocale,
  TimelineItem,
} from '../schema/types.js';

const DEFAULT_FRONTMATTER: DeckFrontmatter = {
  title: 'Untitled Aimake Deck',
  template: 'xhs-swiss-grid',
  locale: 'zh-CN',
  aspect: '3:4',
  watermark: true,
  fps: 30,
  secondsPerSlide: 4,
  tags: [],
};

function slideRanges(body: string): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = [];
  let start = 0;
  let fenceMarker = '';

  const append = (end: number) => {
    const section = body.slice(start, end);
    if (section.trim()) {
      ranges.push({
        start: start + section.length - section.trimStart().length,
        end: start + section.trimEnd().length,
      });
    }
  };

  for (const match of body.matchAll(/[^\n]*\n|[^\n]+$/g)) {
    const line = match[0].trim();
    const fence = line.match(/^(`{3,}|~{3,})/);
    if (fence) {
      if (!fenceMarker) fenceMarker = fence[1][0];
      else if (line.startsWith(fenceMarker.repeat(3))) fenceMarker = '';
    } else if (!fenceMarker && /^---+$/.test(line)) {
      append(match.index);
      start = match.index + match[0].length;
    }
  }

  append(body.length);
  return ranges;
}

function readDeckMatter(markdown: string) {
  return matter(markdown, {
    engines: {
      yaml: (source: string) => (YAML.parse(source.replace(/\r\n?/g, '\n')) as Record<string, unknown>) || {},
    },
  });
}

/** Source offsets for slide edits that must preserve the surrounding Markdown verbatim. */
export function getDeckSlideSourceRanges(markdown: string): { start: number; end: number }[] {
  const { content } = readDeckMatter(markdown);
  const offset = markdown.length - content.length;
  return slideRanges(content).map(({ start, end }) => ({ start: start + offset, end: end + offset }));
}

function parseSceneComment(chunk: string): {
  meta: Record<string, string>;
  cleaned: string;
} {
  const meta: Record<string, string> = {};
  const cleaned = chunk.replace(/<!--\s*([\s\S]*?)\s*-->/g, (_full, inner: string) => {
    const pairs = inner.split('|').map((s) => s.trim());
    for (const pair of pairs) {
      const idx = pair.indexOf(':');
      if (idx > 0) {
        const key = pair.slice(0, idx).trim().toLowerCase();
        const val = pair.slice(idx + 1).trim();
        if (key && val) meta[key] = val;
      }
    }
    return '';
  });
  return { meta, cleaned: cleaned.trim() };
}

function inferLayout(slide: Partial<DeckSlide>, index: number, total: number): SlideLayout {
  if (slide.diagram) return 'diagram';
  if (slide.metrics && slide.metrics.length > 0) return 'metrics';
  if (slide.code) return 'code';
  if (slide.comparison) return 'comparison';
  if (slide.quote && (!slide.bullets || slide.bullets.length === 0)) return 'quote';
  if (index === 0) return 'cover';
  if (index === total - 1 && total > 2 && (!slide.bullets || slide.bullets.length <= 2)) {
    return 'outro';
  }
  return 'bullets';
}

function parseMetricFence(content: string): MetricItem[] {
  const items: MetricItem[] = [];
  for (const rawLine of content.split('\n')) {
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
  const lines = content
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

function parseChartFence(content: string, focus?: string): ChartBlock | undefined {
  let chartType: ChartBlock['type'] = 'bar';
  let title: string | undefined;

  if (focus) {
    const typeMatch = focus.match(/type\s*[:=]\s*([a-zA-Z]+)/i);
    if (typeMatch) {
      const t = typeMatch[1].toLowerCase();
      if (t === 'line' || t === 'radar' || t === 'pie' || t === 'bar') {
        chartType = t;
      }
    }
    const titleMatch = focus.match(/title\s*[:=]\s*["']?([^"';}]+)["']?/i);
    if (titleMatch) title = titleMatch[1].trim();
  }

  const items: ChartItem[] = [];
  for (const rawLine of content.split('\n')) {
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
      title = line.split(/[:=]/)[1].trim();
      continue;
    }
    const separatorMatch = line.match(/^([^:=]+)[:=](.+)$/);
    if (separatorMatch) {
      const label = separatorMatch[1].trim();
      const valStr = separatorMatch[2].trim();
      const num = parseFloat(valStr.replace(/[^0-9.-]/g, ''));
      if (!isNaN(num)) {
        items.push({ label, value: num });
      }
    }
  }

  if (items.length === 0) return undefined;
  return { type: chartType, title, data: items };
}

function parseStepsFence(content: string): StepItem[] {
  const steps: StepItem[] = [];
  for (const rawLine of content.split('\n')) {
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
  for (const rawLine of content.split('\n')) {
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
  for (const rawLine of content.split('\n')) {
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

export function extractTableBlockFromLines(lines: string[]): { table: ParsedGfmTable; tableLines: Set<number> } | null {
  let startIdx = -1;
  for (let i = 0; i < lines.length - 1; i++) {
    const curr = lines[i].trim();
    const next = lines[i + 1].trim();
    if (curr.includes('|') && /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(next)) {
      startIdx = i;
      break;
    }
  }
  if (startIdx === -1) return null;

  const splitCells = (line: string): string[] => {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return trimmed.split('|').map((c) => c.trim());
  };

  const headerLine = lines[startIdx];
  const delimiterLine = lines[startIdx + 1];
  const rawHeaders = splitCells(headerLine);
  const rawDelims = splitCells(delimiterLine);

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
  const rows: string[][] = [];
  for (let i = startIdx + 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.includes('|')) break;
    tableLines.add(i);
    const cells = splitCells(line);
    const row = headers.map((_, cIdx) => cells[cIdx] || '');
    rows.push(row);
  }

  return { table: { headers, alignments, rows }, tableLines };
}

function parseSingleSlide(rawChunk: string, index: number, total: number): DeckSlide {
  const { meta, cleaned } = parseSceneComment(rawChunk);
  let working = cleaned;

  // Extract ::: speech ... ::: block
  const speechParts: string[] = [];
  working = working.replace(/:::\s*speech\s*\n([\s\S]*?)\n:::/g, (_m, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) speechParts.push(trimmed);
    return '';
  });
  const speech: string | undefined = speechParts.length > 0 ? speechParts.join('\n\n') : undefined;

  // Extract fenced blocks
  const metrics: MetricItem[] = [];
  let comparison: ComparisonBlock | undefined;
  let code: DeckSlide['code'];
  let diagram: DeckSlide['diagram'];
  const charts: ChartBlock[] = [];
  let steps: StepItem[] | undefined;
  let timeline: TimelineItem[] | undefined;
  let grid: GridItem[] | undefined;

  working = working.replace(/```([a-zA-Z0-9_-]*)(?:\s+\{([^}]+)\})?\n([\s\S]*?)```/g, (_m, lang: string, focus: string | undefined, inner: string) => {
    const normalizedLang = (lang || '').toLowerCase();
    if (normalizedLang === 'metric' || normalizedLang === 'metrics') {
      metrics.push(...parseMetricFence(inner));
      return '';
    }
    if (normalizedLang === 'compare' || normalizedLang === 'comparison') {
      comparison = parseCompareFence(inner);
      return '';
    }
    if (normalizedLang === 'chart') {
      const chart = parseChartFence(inner, focus);
      if (chart) charts.push(chart);
      return '';
    }
    if (normalizedLang === 'steps' || normalizedLang === 'step') {
      steps = parseStepsFence(inner);
      return '';
    }
    if (normalizedLang === 'timeline') {
      timeline = parseTimelineFence(inner);
      return '';
    }
    if (normalizedLang === 'grid' || normalizedLang === 'bento') {
      grid = parseGridFence(inner);
      return '';
    }
    if (normalizedLang === 'mermaid') {
      diagram = {
        engine: 'mermaid',
        code: inner.replace(/\n$/, '').trim(),
      };
      return '';
    }
    code = {
      lang: normalizedLang || 'text',
      code: inner.replace(/\n$/, ''),
      focusLines: focus,
    };
    return '';
  });

  // Extract images ![prompt](gen://...) or ![alt](url)
  let imagePrompt: string | undefined;
  let imageUrl: string | undefined;
  working = working.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, target: string) => {
    if (target.startsWith('gen://')) {
      imagePrompt = decodeURIComponent(target.slice('gen://'.length)) || alt;
    } else {
      imageUrl = target.trim();
      if (!imagePrompt && alt) imagePrompt = alt;
    }
    return '';
  });

  let title = '';
  let subtitle: string | undefined;
  let eyebrow = meta.eyebrow;
  const bullets: string[] = [];
  const bodyParagraphs: string[] = [];
  const quoteLines: string[] = [];

  let table: ParsedGfmTable | undefined;
  const rawLines = working.split('\n');
  const tableResult = extractTableBlockFromLines(rawLines);
  if (tableResult) {
    table = tableResult.table;
  }

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    if (tableResult && tableResult.tableLines.has(lineIdx)) {
      continue;
    }
    const line = rawLines[lineIdx].trim();
    if (!line) continue;

    if (line.startsWith('# ') && !title) {
      title = line.slice(2).trim();
    } else if (line.startsWith('## ')) {
      if (!title) {
        title = line.slice(3).trim();
      } else if (!subtitle) {
        subtitle = line.slice(3).trim();
      } else {
        bullets.push(line.slice(3).trim());
      }
    } else if (line.startsWith('### ') && !eyebrow) {
      eyebrow = line.slice(4).trim();
    } else if (/^[-*+]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      bullets.push(line.replace(/^([-*+]|\d+\.)\s+/, '').trim());
    } else if (line.startsWith('>')) {
      quoteLines.push(line.replace(/^>\s?/, '').trim());
    } else {
      bodyParagraphs.push(line);
    }
  }

  let quote: DeckSlide['quote'];
  if (quoteLines.length > 0) {
    const joined = quoteLines.join(' ');
    const dashMatch = joined.match(/^(.*?)\s+[—–-]{1,2}\s+([^-—–]+)$/);
    if (dashMatch) {
      quote = { text: dashMatch[1].trim(), author: dashMatch[2].trim() };
    } else {
      quote = { text: joined };
    }
  }

  if (!title) {
    title = subtitle || bodyParagraphs.shift() || `Slide ${index + 1}`;
  }

  const chart = charts.at(-1);
  const partial: Partial<DeckSlide> = {
    metrics,
    code,
    diagram,
    comparison,
    table,
    chart,
    steps,
    timeline,
    grid,
    quote,
    bullets,
  };

  const explicitLayout = meta.layout as SlideLayout | undefined;
  const validLayouts: SlideLayout[] = [
    'cover',
    'bullets',
    'metrics',
    'code',
    'diagram',
    'comparison',
    'quote',
    'quad',
    'flashcard',
    'outro',
  ];

  const layout: SlideLayout =
    explicitLayout && validLayouts.includes(explicitLayout)
      ? explicitLayout
      : inferLayout(partial, index, total);

  const placement = meta['image-placement'];
  return {
    index,
    id: meta.scene || meta.id || `slide-${index + 1}`,
    layout,
    eyebrow,
    title,
    subtitle,
    bullets,
    bodyParagraphs,
    metrics,
    quote,
    code,
    diagram,
    comparison,
    table,
    chart,
    ...(charts.length > 1 ? { charts } : {}),
    steps,
    timeline,
    grid,
    imagePrompt,
    imageUrl,
    ...(placement === 'background' || placement === 'inset' ? { imagePlacement: placement } : {}),
    ...(meta.badge ? { badge: meta.badge } : {}),
    cite: meta.cite,
    ...(meta['cite-label'] ? { citeLabel: meta['cite-label'] } : {}),
    speech,
  };
}

export function parseDeckMarkdown(markdown: string, sourcePath?: string): DeckDocument {
  const parsed = readDeckMatter(markdown);
  const data = parsed.data as Record<string, unknown>;

  const frontmatter: DeckFrontmatter = {
    title: typeof data.title === 'string' ? data.title : DEFAULT_FRONTMATTER.title,
    template: typeof data.template === 'string' ? data.template : DEFAULT_FRONTMATTER.template,
    locale: (typeof data.locale === 'string' ? data.locale : DEFAULT_FRONTMATTER.locale) as SupportedLocale,
    aspect: (typeof data.aspect === 'string' ? data.aspect : DEFAULT_FRONTMATTER.aspect) as AspectRatio,
    ...(data.edition === 'photo-essay' ? { edition: data.edition } : {}),
    persona: typeof data.persona === 'string' ? data.persona : undefined,
    author: typeof data.author === 'string' ? data.author : undefined,
    handle: typeof data.handle === 'string' ? data.handle : undefined,
    accentColor: typeof data.accentColor === 'string' ? data.accentColor : undefined,
    badge: typeof data.badge === 'string' ? data.badge : undefined,
    watermark: typeof data.watermark === 'boolean' ? data.watermark : true,
    fps: typeof data.fps === 'number' ? data.fps : 30,
    secondsPerSlide: typeof data.secondsPerSlide === 'number' ? data.secondsPerSlide : 4,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
  };

  const rawChunks = slideRanges(parsed.content).map(({ start, end }) =>
    parsed.content.slice(start, end).replace(/\r\n/g, '\n')
  );
  const slides = rawChunks.map((chunk, idx) => parseSingleSlide(chunk, idx, rawChunks.length));

  if (slides.length === 0) {
    slides.push({
      index: 0,
      id: 'slide-1',
      layout: 'cover',
      title: frontmatter.title,
      bullets: [],
      bodyParagraphs: [],
      metrics: [],
    });
  }

  return {
    frontmatter,
    slides,
    sourcePath,
  };
}

export function serializeDeckMarkdown(doc: DeckDocument): string {
  const fmObj: Record<string, unknown> = {
    title: doc.frontmatter.title,
    template: doc.frontmatter.template,
    locale: doc.frontmatter.locale,
    aspect: doc.frontmatter.aspect,
  };
  if (doc.frontmatter.edition) fmObj.edition = doc.frontmatter.edition;
  if (doc.frontmatter.persona) fmObj.persona = doc.frontmatter.persona;
  if (doc.frontmatter.author) fmObj.author = doc.frontmatter.author;
  if (doc.frontmatter.handle) fmObj.handle = doc.frontmatter.handle;
  if (doc.frontmatter.accentColor) fmObj.accentColor = doc.frontmatter.accentColor;
  if (doc.frontmatter.badge) fmObj.badge = doc.frontmatter.badge;
  fmObj.watermark = doc.frontmatter.watermark;
  if (doc.frontmatter.fps !== 30) fmObj.fps = doc.frontmatter.fps;
  if (doc.frontmatter.secondsPerSlide !== 4) fmObj.secondsPerSlide = doc.frontmatter.secondsPerSlide;
  if (doc.frontmatter.tags.length > 0) fmObj.tags = doc.frontmatter.tags;

  const fmYaml = YAML.stringify(fmObj).trim();
  const slideBlocks = doc.slides.map((s) => {
    const parts: string[] = [];
    const metaPairs = [`scene: ${s.id}`, `layout: ${s.layout}`];
    if (s.eyebrow) metaPairs.push(`eyebrow: ${s.eyebrow}`);
    if (s.badge) metaPairs.push(`badge: ${s.badge}`);
    if (s.citeLabel) metaPairs.push(`cite-label: ${s.citeLabel}`);
    if (s.cite) metaPairs.push(`cite: ${s.cite}`);
    if (s.imagePlacement) metaPairs.push(`image-placement: ${s.imagePlacement}`);
    parts.push(`<!-- ${metaPairs.join(' | ')} -->`);
    parts.push(`# ${s.title}`);
    if (s.subtitle) parts.push(`## ${s.subtitle}`);
    for (const p of s.bodyParagraphs) parts.push(p);
    for (const b of s.bullets) parts.push(`- ${b}`);
    if (s.quote) {
      parts.push(s.quote.author ? `> ${s.quote.text} — ${s.quote.author}` : `> ${s.quote.text}`);
    }
    if (s.metrics.length > 0) {
      const mLines = s.metrics.map((m) => `- ${m.label}: ${m.value}${m.delta ? ` (${m.delta})` : ''}`);
      parts.push(['```metric', ...mLines, '```'].join('\n'));
    }
    const charts = s.charts ?? (s.chart ? [s.chart] : []);
    for (const chart of charts) {
      const typeOpt = `type: ${chart.type}`;
      const titleOpt = chart.title ? `, title: "${chart.title}"` : '';
      const cLines = chart.data.map((d) => `- ${d.label}: ${d.value}`);
      parts.push([`\`\`\`chart {${typeOpt}${titleOpt}}`, ...cLines, '```'].join('\n'));
    }
    if (s.table) {
      const headerRow = `| ${s.table.headers.join(' | ')} |`;
      const sepRow = `| ${s.table.headers.map((_, i) => {
        const align = s.table?.alignments?.[i] || 'left';
        if (align === 'center') return ':---:';
        if (align === 'right') return '---:';
        return '---';
      }).join(' | ')} |`;
      const bodyRows = s.table.rows.map((r) => `| ${r.join(' | ')} |`);
      parts.push([headerRow, sepRow, ...bodyRows].join('\n'));
    }
    if (s.steps && s.steps.length > 0) {
      const sLines = s.steps.map((st) => st.desc ? `${st.step}. ${st.title} :: ${st.desc}` : `${st.step}. ${st.title}`);
      parts.push(['```steps', ...sLines, '```'].join('\n'));
    }
    if (s.timeline && s.timeline.length > 0) {
      const tLines = s.timeline.map((t) => t.detail ? `${t.time} :: ${t.event} :: ${t.detail}` : `${t.time} :: ${t.event}`);
      parts.push(['```timeline', ...tLines, '```'].join('\n'));
    }
    if (s.grid && s.grid.length > 0) {
      const gLines = s.grid.map((g) => g.tag ? `${g.title} :: ${g.content} :: ${g.tag}` : `${g.title} :: ${g.content}`);
      parts.push(['```grid', ...gLines, '```'].join('\n'));
    }
    if (s.comparison) {
      parts.push(
        [
          '```compare',
          `${s.comparison.leftTitle} :: ${s.comparison.leftItems.join(' | ')}`,
          `${s.comparison.rightTitle} :: ${s.comparison.rightItems.join(' | ')}`,
          '```',
        ].join('\n')
      );
    }
    if (s.diagram) {
      parts.push(['```mermaid', s.diagram.code, '```'].join('\n'));
    }
    if (s.code) {
      const fenceHead = s.code.focusLines ? `\`\`\`${s.code.lang} {${s.code.focusLines}}` : `\`\`\`${s.code.lang}`;
      parts.push([fenceHead, s.code.code, '```'].join('\n'));
    }
    if (s.imageUrl) {
      parts.push(`![${s.imagePrompt || ''}](${s.imageUrl})`);
    } else if (s.imagePrompt) {
      parts.push(`![${s.imagePrompt}](gen://${encodeURIComponent(s.imagePrompt)})`);
    }
    if (s.speech) {
      parts.push(['::: speech', s.speech, ':::'].join('\n'));
    }
    return parts.join('\n\n');
  });

  return `---\n${fmYaml}\n---\n\n${slideBlocks.join('\n\n---\n\n')}\n`;
}

export function applyEditablePatch(
  doc: DeckDocument,
  slideIndex: number,
  field: string,
  value: string
): DeckDocument {
  const cloned: DeckDocument = structuredClone(doc);
  const slide = cloned.slides[slideIndex];
  if (!slide) return cloned;

  if (field === 'title') {
    slide.title = value;
  } else if (field === 'subtitle') {
    slide.subtitle = value;
  } else if (field === 'eyebrow') {
    slide.eyebrow = value;
  } else if (field === 'speech') {
    slide.speech = value;
  } else if (field === 'quote.text' && slide.quote) {
    slide.quote.text = value;
  } else if (field.startsWith('bullet.')) {
    const idx = Number(field.slice('bullet.'.length));
    if (!Number.isNaN(idx) && idx >= 0 && idx < slide.bullets.length) {
      slide.bullets[idx] = value;
    }
  } else if (field.startsWith('body.')) {
    const idx = Number(field.slice('body.'.length));
    if (!Number.isNaN(idx) && idx >= 0 && idx < slide.bodyParagraphs.length) {
      slide.bodyParagraphs[idx] = value;
    }
  } else if (field.startsWith('metric.')) {
    const [, idxStr, subField] = field.split('.');
    const idx = Number(idxStr);
    if (!Number.isNaN(idx) && slide.metrics[idx]) {
      if (subField === 'label') slide.metrics[idx].label = value;
      if (subField === 'value') slide.metrics[idx].value = value;
      if (subField === 'delta') slide.metrics[idx].delta = value;
    }
  }

  return cloned;
}
