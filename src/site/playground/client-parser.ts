export function buildPlaygroundParserScript(): string {
  return `    // Markdown Parser
    function parseClientMarkdown(mdText) {
      const fm = { title: '', template: '', locale: 'zh-CN', aspect: '', edition: '', author: 'Aimake Studio', handle: '@aimake.cc' };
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
        let metrics = [];
        let comparison = null;
        let diagram = null;
        let code = null;
        let quote = null;
        let speech = '';
        let image = null;
        let imageSlot = null;
        let imagePlacement = '';
        let table = null;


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
              blockLang = trim.slice(fenceMarker.length).trim().toLowerCase().split(/\\s+/)[0] || '';
              blockBuf = [];
            } else {
              if (blockLang === 'metric' || blockLang === 'metrics') {
                for (const ml of blockBuf) {
                  const mm = ml.replace(/^[*-]\\s*/, '').match(/^([^:]+):\\s*([^(]+)(?:\\((.*)\\))?/);
                  if (mm) {
                    metrics.push({ label: mm[1].trim(), value: mm[2].trim(), delta: (mm[3] || '').trim() });
                  }
                }
              } else if (blockLang === 'compare' || blockLang === 'comparison') {
                const cLines = blockBuf.map(s => s.trim()).filter(Boolean);
                if (cLines.length >= 2) {
                  const leftParts = cLines[0].split('::');
                  const rightParts = cLines[1].split('::');
                  comparison = {
                    leftTitle: leftParts[0].trim(),
                    leftItems: (leftParts[1] || '').split('|').map(s => s.trim()).filter(Boolean),
                    rightTitle: rightParts[0].trim(),
                    rightItems: (rightParts[1] || '').split('|').map(s => s.trim()).filter(Boolean)
                  };
                }
              } else if (blockLang === 'mermaid') {
                diagram = { engine: 'mermaid', code: blockBuf.join('\\n').trim() };
              } else {
                code = { lang: blockLang || 'bash', code: blockBuf.join('\\n').trim() };
              }
              fields.extra.push({ start: blockStart, end });
              fenceMarker = '';
              blockLang = '';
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
          const separator = plainLines[lineIndex + 1]?.text.trim() || '';
          if (trim.startsWith('|') && trim.endsWith('|') && /^\\|(?:\\s*:?-{3,}:?\\s*\\|)+$/.test(separator)) {
            const cells = row => row.trim().slice(1, -1).split('|').map(value => value.trim());
            const head = cells(trim);
            const rows = [];
            const start = lineIndex++;
            while (plainLines[lineIndex + 1]?.text.trim().startsWith('|') && plainLines[lineIndex + 1].text.trim().endsWith('|')) {
              rows.push(cells(plainLines[++lineIndex].text));
            }
            table = { head, rows };
            fields.extra.push({ start: plainLines[start].start, end: plainLines[lineIndex].end });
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
              fields.extra.push(valueRange(trim));
            }
          } else if (trim.startsWith('- ') || trim.startsWith('* ')) {
            const value = trim.slice(2).trim();
            bullets.push(value);
            fields.bullets.push({ ...valueRange(value), marker: line.start + line.text.indexOf(trim) });
          } else {
            bodyParagraphs.push(trim);
            fields.extra.push(valueRange(trim));
          }
        }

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
          metrics,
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

    // Dynamic Client-Side Mermaid Flowchart Renderer
    function parseClientNodeToken(tok) {
      const t = String(tok || '').trim();
      const roundPill = t.match(/^([A-Za-z0-9_-]+)\\(\\[([^\\]]+)\\]\\)$/);
      if (roundPill) return { id: roundPill[1], label: roundPill[2].trim(), shape: 'round' };
      const paren = t.match(/^([A-Za-z0-9_-]+)\\(([^)]+)\\)$/);
      if (paren) return { id: paren[1], label: paren[2].trim(), shape: 'round' };
      const brace = t.match(/^([A-Za-z0-9_-]+)\\{([^}]+)\\}$/);
      if (brace) return { id: brace[1], label: brace[2].trim(), shape: 'diamond' };
      const bracket = t.match(/^([A-Za-z0-9_-]+)\\[([^\\]]+)\\]$/);
      if (bracket) return { id: bracket[1], label: bracket[2].trim(), shape: 'rect' };
      const bare = t.match(/^([A-Za-z0-9_-]+)/);
      const id = bare ? bare[1] : t.replace(/\\W+/g, '_') || 'node';
      return { id, label: t, shape: 'rect' };
    }

    function renderClientMermaidSvg(rawCode) {
      const code = String(rawCode || '').trim();
      const lines = code.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
      const isLR = /\\b(LR|RL)\\b/i.test(lines[0] || '');
      const nodes = new Map();
      const edges = [];

      const upsert = (spec) => {
        if (!spec || !spec.id) return;
        const prev = nodes.get(spec.id);
        if (!prev || (prev.label === prev.id && spec.label !== spec.id)) {
          nodes.set(spec.id, spec);
        }
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (i === 0 && /^(flowchart|graph)\\b/i.test(line)) continue;
        if (/^(subgraph|end|classDef|style|linkStyle)\\b/i.test(line)) continue;

        const mEdge = line.match(/^(.+?)\\s*(?:--\\s*([^->]+?)\\s*-->|-->\\\\|([^|]+)\\\\||-->|-.->|==>)\\s*(.+)$/);
        if (mEdge) {
          const from = parseClientNodeToken(mEdge[1]);
          const label = (mEdge[2] || mEdge[3] || '').trim();
          const to = parseClientNodeToken(mEdge[4]);
          upsert(from);
          upsert(to);
          edges.push({ from: from.id, to: to.id, label });
        } else if (/^([A-Za-z0-9_-]+)[\\[({]/.test(line)) {
          upsert(parseClientNodeToken(line));
        }
      }

      if (nodes.size === 0) {
        const previewLines = lines.slice(0, 5);
        const h = Math.max(180, 64 + previewLines.length * 30);
        const body = previewLines.map((l, idx) =>
          '<text x="36" y="' + (68 + idx * 30) + '" fill="#cbd5e1" font-family="monospace" font-size="18">' + esc(l) + '</text>'
        ).join('');
        return '<svg class="aimake-mermaid-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ' + h + '" style="width:100%;max-height:360px;height:auto;display:block;border-radius:16px;background:#0f172a;border:1px solid rgba(148,163,184,0.22);">' +
          '<text x="36" y="34" fill="#94a3b8" font-family="sans-serif" font-size="16" font-weight="700">MERMAID DIAGRAM</text>' + body + '</svg>';
      }

      const ids = Array.from(nodes.keys());
      const depth = new Map(ids.map(id => [id, 0]));
      for (let pass = 0; pass < ids.length; pass++) {
        for (const e of edges) {
          const next = (depth.get(e.from) || 0) + 1;
          if (next > (depth.get(e.to) || 0)) depth.set(e.to, Math.min(next, ids.length));
        }
      }

      const layers = new Map();
      for (const id of ids) {
        const d = depth.get(id) || 0;
        if (!layers.has(d)) layers.set(d, []);
        layers.get(d).push(nodes.get(id));
      }

      const layerKeys = Array.from(layers.keys()).sort((a, b) => a - b);
      const maxPerLayer = Math.max(1, ...layerKeys.map(k => layers.get(k).length));
      const nodeW = 240;
      const nodeH = 72;
      const gapX = 96;
      const gapY = 64;
      const pad = 40;

      const svgW = isLR
        ? Math.max(840, pad * 2 + layerKeys.length * nodeW + Math.max(0, layerKeys.length - 1) * gapX)
        : Math.max(840, pad * 2 + maxPerLayer * nodeW + Math.max(0, maxPerLayer - 1) * gapX);
      const svgH = isLR
        ? Math.max(260, pad * 2 + maxPerLayer * nodeH + Math.max(0, maxPerLayer - 1) * gapY)
        : Math.max(300, pad * 2 + layerKeys.length * nodeH + Math.max(0, layerKeys.length - 1) * gapY);

      const pos = new Map();
      layerKeys.forEach((lk, lIdx) => {
        const group = layers.get(lk);
        group.forEach((n, i) => {
          if (isLR) {
            const totalH = group.length * nodeH + (group.length - 1) * gapY;
            const startY = (svgH - totalH) / 2;
            pos.set(n.id, { x: pad + lIdx * (nodeW + gapX), y: startY + i * (nodeH + gapY) });
          } else {
            const totalW = group.length * nodeW + (group.length - 1) * gapX;
            const startX = (svgW - totalW) / 2;
            pos.set(n.id, { x: startX + i * (nodeW + gapX), y: pad + lIdx * (nodeH + gapY) });
          }
        });
      });

      let edgeSvg = '';
      for (const e of edges) {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) continue;
        const x1 = isLR ? a.x + nodeW : a.x + nodeW / 2;
        const y1 = isLR ? a.y + nodeH / 2 : a.y + nodeH;
        const x2 = isLR ? b.x - 6 : b.x + nodeW / 2;
        const y2 = isLR ? b.y + nodeH / 2 : b.y - 6;
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        const dPath = isLR
          ? 'M ' + x1 + ' ' + y1 + ' C ' + cx + ' ' + y1 + ', ' + cx + ' ' + y2 + ', ' + x2 + ' ' + y2
          : 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + cy + ', ' + x2 + ' ' + cy + ', ' + x2 + ' ' + y2;
        edgeSvg += '<path d="' + dPath + '" fill="none" stroke="rgba(148,163,184,0.78)" stroke-width="2.5" marker-end="url(#pg-mermaid-arrow)"/>';
        if (e.label) {
          edgeSvg += '<rect x="' + (cx - 56) + '" y="' + (cy - 15) + '" width="112" height="28" rx="8" fill="#1e293b" stroke="rgba(148,163,184,0.4)"/>' +
            '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="15">' + esc(e.label.slice(0, 14)) + '</text>';
        }
      }

      let nodeSvg = '';
      for (const n of nodes.values()) {
        const p = pos.get(n.id);
        if (!p) continue;
        const label = esc(n.label.length > 18 ? n.label.slice(0, 17) + '…' : n.label);
        if (n.shape === 'diamond') {
          const mx = p.x + nodeW / 2;
          const my = p.y + nodeH / 2;
          nodeSvg += '<polygon points="' + mx + ',' + p.y + ' ' + (p.x + nodeW) + ',' + my + ' ' + mx + ',' + (p.y + nodeH) + ' ' + p.x + ',' + my + '" fill="rgba(99,102,241,0.18)" stroke="#818cf8" stroke-width="2.2"/>';
        } else {
          const rx = n.shape === 'round' ? '36' : '14';
          nodeSvg += '<rect x="' + p.x + '" y="' + p.y + '" width="' + nodeW + '" height="' + nodeH + '" rx="' + rx + '" fill="#1e293b" stroke="rgba(245,244,240,0.35)" stroke-width="2"/>';
        }
        nodeSvg += '<text x="' + (p.x + nodeW / 2) + '" y="' + (p.y + nodeH / 2 + 6) + '" text-anchor="middle" fill="#f8fafc" font-family="sans-serif" font-size="18" font-weight="600">' + label + '</text>';
      }

      return '<svg class="aimake-mermaid-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + svgW + ' ' + svgH + '" style="width:100%;max-height:380px;height:auto;display:block;border-radius:16px;background:#0f172a;border:1px solid rgba(148,163,184,0.22);">' +
        '<defs><marker id="pg-mermaid-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 8 5 L 0 9 z" fill="#94a3b8"/></marker></defs>' +
        edgeSvg + nodeSvg + '</svg>';
    }

    // Syntax Highlighter
    // Syntax Highlighter
    function highlightClientCode(rawCode) {
      const code = String(rawCode || '');
      const tokenRe = new RegExp('(\\\\\\/\\\\\\/.*$|#.*$|"(?:\\\\\\\\.|[^"])*"|\\'(?:\\\\\\\\.|[^\\'])*\\'|\\\\b(?:import|from|export|const|let|var|function|async|await|return|if|else|type|interface|class|new|npx|pnpm|aimake|ollama)\\\\b|\\\\b\\\\d+(?:\\\\.\\\\d+)?\\\\b)', 'gm');
      let out = '';
      let last = 0;
      let m;
      while ((m = tokenRe.exec(code)) !== null) {
        if (m.index > last) out += esc(code.slice(last, m.index));
        const tok = m[0];
        let cls = 'hljs-keyword';
        if (tok.startsWith('//') || tok.startsWith('#')) cls = 'hljs-comment';
        else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'hljs-string';
        else if (/^\\d/.test(tok)) cls = 'hljs-number';
        out += '<span class="' + cls + '">' + esc(tok) + '</span>';
        last = tokenRe.lastIndex;
      }
      if (last < code.length) out += esc(code.slice(last));
      return out;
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
