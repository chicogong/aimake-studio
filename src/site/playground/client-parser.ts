import { createRichBlockParsers } from '../../renderer/rich-blocks.js';
import { renderChartSvg } from '../../renderer/chart-svg.js';
import { renderMermaidSvg } from '../../renderer/mermaid-svg.js';
import { createRichComponentRenderers } from '../../renderer/rich-components-html.js';

export function buildPlaygroundParserScript(): string {
  return `    // Shared Single-Source-of-Truth Rich Block Parsers & Renderers (from src/renderer/)
    var __name = typeof __name === 'function' ? __name : function (fn) { return fn; };
    const richParsers = (${createRichBlockParsers.toString()})();
    const renderSharedChartSvg = ${renderChartSvg.toString()};
    const renderSharedMermaidSvg = ${renderMermaidSvg.toString()};
    const richHtml = (${createRichComponentRenderers.toString()})({
      renderChartSvg: renderSharedChartSvg,
      renderMermaidSvg: renderSharedMermaidSvg,
    });

    // Markdown Parser (preserves exact source ranges for Playground Card Form bi-directional editing)
    function parseClientMarkdown(mdText) {
      const fm = { title: '', template: '', locale: 'zh-CN', aspect: '', edition: '', author: 'Aimake Studio', handle: '@aimake.cc', accentColor: '' };
      mdText = mdText.replace(/\\r\\n/g, '\\n');
      let bodyText = mdText;

      const fmMatch = mdText.match(/^---\\n([\\s\\S]*?)\\n---\\n?([\\s\\S]*)$/);
      if (fmMatch) {
        bodyText = fmMatch[2];
        const lines = fmMatch[1].split('\\n');
        for (const line of lines) {
          const m = line.match(/^([a-zA-Z0-9_-]+):\\s*(.*)$/);
          if (m) {
            const k = m[1].trim();
            const v = m[2].trim();
            let value = v.replace(/^['"]|['"]$/g, '');
            if (v.startsWith('"') && v.endsWith('"')) {
              try { value = JSON.parse(v); } catch (_) {}
            }
            if (Object.hasOwn(fm, k) || k === 'theme' || k === 'watermark') fm[k] = value;
          }
        }
      }

      const rawSlides = [];
      let curSlideLines = [];
      let splitFence = '';
      for (const ln of bodyText.split('\\n')) {
        const trim = ln.trim();
        const fence = trim.match(/^([~\\x60]{3,})/);
        if (fence && (!splitFence || trim === splitFence)) {
          splitFence = splitFence ? '' : fence[1];
          curSlideLines.push(ln);
          continue;
        }
        if (!splitFence && /^---+\\s*$/.test(trim)) {
          if (curSlideLines.join('\\n').trim()) rawSlides.push(curSlideLines.join('\\n').trim());
          curSlideLines = [];
          continue;
        }
        curSlideLines.push(ln);
      }
      if (curSlideLines.join('\\n').trim()) rawSlides.push(curSlideLines.join('\\n').trim());

      let sourceCursor = mdText.length - bodyText.length;
      const slides = rawSlides.map((raw, idx) => {
        const sourceStart = mdText.indexOf(raw, sourceCursor);
        sourceCursor = sourceStart + raw.length;
        const fields = { title: [], subtitle: [], bullets: [], extra: [] };
        let eyebrow = '';
        let layout = 'bullets';
        let cite = '';
        let citeLabel = '';
        let title = '';
        let subtitle = '';
        let bullets = [];
        const bodyParagraphs = [];
        const paragraphItems = [];
        let metrics = [];
        let charts = [];
        let steps = [];
        let timeline = [];
        let grid = [];
        let comparison = null;
        let diagram = null;
        let code = null;
        let quote = null;
        let speech = '';
        let image = null;
        let imageSlot = null;
        let imagePlacement = '';
        let table = null;
        let firstRichOffset = Infinity;

        const commentMatch = [...raw.matchAll(/<!--\\s*([\\s\\S]*?)\\s*-->/g)]
          .find(match => /(?:^|\\|)\\s*(?:scene|layout|cite|eyebrow|image-placement)\\s*:/i.test(match[1]));
        if (commentMatch) {
          const parts = commentMatch[1].split('|');
          for (const p of parts) {
            const kv = p.split(':');
            if (kv.length >= 2) {
              const k = kv[0].trim();
              const v = kv.slice(1).join(':').trim();
              if (k === 'eyebrow') eyebrow = v;
              if (k === 'layout') layout = v;
              if (k === 'cite') cite = v;
              if (k === 'cite-label') citeLabel = v;
              if (k === 'image-placement') imagePlacement = v;
            }
          }
        }

        const speechMatch = raw.match(/:::\\s*speech\\s*\\n([\\s\\S]*?)\\n:::/);
        if (speechMatch) speech = speechMatch[1].trim();

        // Mask hidden metadata without shifting the source offsets used by the card form.
        const masked = text => text.replace(/[^\\n]/g, ' ');
        const cleanedRaw = raw
          .replace(/<!--\\s*[\\s\\S]*?\\s*-->/g, masked)
          .replace(/:::\\s*speech\\s*\\n[\\s\\S]*?\\n:::/g, masked);

        const plainLines = [];
        const slideLines = cleanedRaw.split('\\n');
        let fenceMarker = '';
        let blockStart = 0;
        let blockLang = '';
        let blockMeta = '';
        let blockBuf = [];
        let offset = 0;

        for (const ln of slideLines) {
          const start = offset;
          const end = start + ln.length;
          offset = end + 1;
          const trim = ln.trim();
          const fence = trim.match(/^([~\\x60]{3,})/);
          if (fence && (!fenceMarker || trim === fenceMarker)) {
            if (!fenceMarker) {
              fenceMarker = fence[1];
              blockStart = start;
              blockMeta = trim.slice(fenceMarker.length).trim();
              blockLang = blockMeta.toLowerCase().split(/[\\s{]+/)[0] || '';
              blockBuf = [];
            } else {
              if (blockStart < firstRichOffset) firstRichOffset = blockStart;
              const blockRestMeta = blockMeta.slice(blockLang.length).trim() || undefined;
              const parsedBlock = richParsers.parseRichFenceBlock(blockLang, blockBuf.join('\\n'), blockRestMeta);
              if (parsedBlock.kind === 'metric') {
                metrics.push(...parsedBlock.metrics);
              } else if (parsedBlock.kind === 'compare') {
                if (parsedBlock.comparison) comparison = parsedBlock.comparison;
              } else if (parsedBlock.kind === 'chart') {
                if (parsedBlock.chart) charts.push(parsedBlock.chart);
              } else if (parsedBlock.kind === 'steps') {
                steps.push(...parsedBlock.steps);
              } else if (parsedBlock.kind === 'timeline') {
                timeline.push(...parsedBlock.timeline);
              } else if (parsedBlock.kind === 'grid') {
                grid.push(...parsedBlock.grid);
              } else if (parsedBlock.kind === 'mermaid') {
                diagram = parsedBlock.diagram;
              } else {
                code = parsedBlock.code;
              }
              fields.extra.push({ start: blockStart, end });
              fenceMarker = '';
              blockLang = '';
              blockMeta = '';
              blockBuf = [];
            }
            continue;
          }
          if (fenceMarker) {
            blockBuf.push(raw.slice(start, end));
          } else {
            plainLines.push({ text: ln, start, end });
          }
        }

        const plainLineTexts = plainLines.map(l => l.text);
        for (let lineIndex = 0; lineIndex < plainLines.length; lineIndex++) {
          const line = plainLines[lineIndex];
          const trim = line.text.trim();
          if (!trim) continue;
          const illustration = trim.match(/^!\\[([^\\]]*)\\]\\(([^\\s)]+)\\)$/);
          if (illustration) {
            const src = illustration[2];
            const builtIn = SAMPLE_PHOTOS.has(src) ? new URL(src, window.location.href).href : '';
            const embedded = src.length <= MAX_COVER_SIZE && COVER_DATA.test(src) ? src : '';
            const safeImage = builtIn || embedded;
            const start = line.start + line.text.indexOf(trim);
            const slot = { start, end: start + trim.length };
            if (safeImage) image = { url: safeImage, alt: illustration[1], slot };
            imageSlot = slot;
            continue;
          }
          const tableMatch = richParsers.parseTableBlockAt(plainLineTexts, lineIndex);
          if (tableMatch) {
            table = tableMatch.table;
            if (plainLines[tableMatch.startLine].start < firstRichOffset) {
              firstRichOffset = plainLines[tableMatch.startLine].start;
            }
            fields.extra.push({
              start: plainLines[tableMatch.startLine].start,
              end: plainLines[tableMatch.endLine].end,
            });
            lineIndex = tableMatch.endLine;
            continue;
          }
          const valueRange = value => {
            const start = line.start + line.text.lastIndexOf(value);
            return { start, end: start + value.length };
          };
          const heading = /^([ \\t]*)(#{1,2})(?:([ \\t]+)(.*?)[ \\t]*|$)$/.exec(line.text);
          if (heading) {
            const key = heading[2] === '#' ? 'title' : 'subtitle';
            if (!fields[key].length) {
              const value = heading[4] || '';
              const start = line.start + heading[1].length + heading[2].length + (heading[3] || '').length;
              fields[key].push({ start, end: start + value.length, bare: !heading[3] });
              if (key === 'title') title = value;
              else subtitle = value;
            }
          } else if (trim.startsWith('> ')) {
            if (!quote) {
              const qRaw = trim.slice(2).trim();
              const parts = qRaw.split(/\\s+[—–-]\\s+/);
              quote = { text: parts[0].trim(), author: parts[1] ? parts[1].trim() : '' };
              if (line.start < firstRichOffset) firstRichOffset = line.start;
              fields.extra.push(valueRange(trim));
            }
          } else if (trim.startsWith('- ') || trim.startsWith('* ')) {
            const value = trim.slice(2).trim();
            bullets.push(value);
            if (line.start < firstRichOffset) firstRichOffset = line.start;
            fields.bullets.push({ ...valueRange(value), marker: line.start + line.text.indexOf(trim) });
          } else {
            bodyParagraphs.push(trim);
            paragraphItems.push({ text: trim, start: line.start });
            fields.extra.push(valueRange(trim));
          }
        }

        const leadParagraphs = paragraphItems.filter(p => p.start < firstRichOffset).map(p => p.text);
        const trailingParagraphs = paragraphItems.filter(p => p.start >= firstRichOffset).map(p => p.text);

        // Keep source order and authored whitespace inside adjacent editable blocks.
        const extra = [];
        for (const part of fields.extra.sort((a, b) => a.start - b.start)) {
          const previous = extra.at(-1);
          if (previous && !raw.slice(previous.end, part.start).trim()) previous.end = part.end;
          else extra.push(part);
        }
        fields.extra = extra;
        return {
          index: idx,
          raw,
          commentStart: commentMatch?.index,
          commentRaw: commentMatch ? commentMatch[0] : '',
          eyebrow,
          layout,
          cite,
          citeLabel,
          title: title || fm.title || ('第 ' + (idx + 1) + ' 页'),
          subtitle,
          bullets,
          bodyParagraphs,
          leadParagraphs,
          trailingParagraphs,
          metrics,
          charts,
          steps,
          timeline,
          grid,
          comparison,
          diagram,
          code,
          quote,
          speech,
          image,
          imagePlacement,
          imageSlot: image?.slot || imageSlot,
          table,
          sourceStart, fields
        };
      });

      return { fm, slides, rawSlides };
    }

    function autoTitleFontSize(text, isCover, isWide) {
      const len = (text || '').length;
      if (isCover) {
        if (len > 70) return isWide ? 42 : 38;
        if (len > 42) return isWide ? 52 : 46;
        return isWide ? 60 : 54;
      }
      if (len > 70) return 34;
      if (len > 42) return 40;
      return isWide ? 46 : 42;
    }`;
}
