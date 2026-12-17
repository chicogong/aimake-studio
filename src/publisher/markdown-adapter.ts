import matter from 'gray-matter';
import { marked } from 'marked';
import path from 'node:path';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { renderWeChatInlineHtml } from '../renderer/wechat-inliner.js';
import { renderMermaidSvg } from '../renderer/mermaid-svg.js';
import type { DeckDocument } from '../schema/types.js';
import type { PlatformFormattedContent, PublishPlatform, PublishOptions } from './types.js';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineText(text: string, accent: string): string {
  return esc(text).replace(
    /\[([^\]\n]+)\]\((https?:\/\/[^\s()<>]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g,
    (_, label: string, url: string, bold: string, code: string) => {
      if (url) return `<a href="${url}" style="color:${accent};text-decoration:underline;">${label}</a>`;
      if (bold) return `<strong style="color:${accent};font-weight:700;">${bold}</strong>`;
      return `<code style="background:#f1f5f9;color:#0f172a;padding:2px 6px;border-radius:4px;font-family:Menlo,Consolas,monospace;font-size:0.9em;">${code}</code>`;
    }
  );
}

function inlineFormatHtml(text: string, accent = '#2B6BE6'): string {
  if (!text.includes('![')) return formatInlineText(text, accent);
  return marked.Lexer.lexInline(text).map(token => {
    if (token.type === 'image') return `<img src="${esc(token.href)}" alt="${esc(token.text)}" style="max-width:100%;height:auto;" />`;
    return formatInlineText(token.raw, accent);
  }).join('');
}

export function normalizeToCdn(text: string): string {
  // Use a CDN only when the author supplied the GitHub image's repository, ref and path.
  return text.replace(
    /(!\[[^\]]*\]\()https:\/\/raw\.githubusercontent\.com\/([^/\s]+)\/([^/\s]+)\/([^/\s]+)\/([^\s)]+)\)/g,
    '$1https://cdn.jsdelivr.net/gh/$2/$3@$4/$5)',
  );
}

/**
 * Converts a standard Markdown string into WeChat-ready inline HTML.
 */
export function convertStandardMarkdownToWechatHtml(rawMd: string, title: string, accent = '#2B6BE6'): string {
  const normalizedMd = normalizeToCdn(rawMd);
  const lines = normalizedMd.split('\n');
  const htmlParts: string[] = [];

  htmlParts.push(`
    <section data-tool="aimake-publisher" style="max-width:677px;margin:0 auto;padding:18px 14px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#1f2937;background:#ffffff;line-height:1.8;word-wrap:break-word;">
      <section style="margin:0 0 28px 0;padding:24px 20px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);border-radius:12px;color:#f8fafc;">
        <h1 style="margin:0;font-size:22px;line-height:1.45;font-weight:800;color:#ffffff;letter-spacing:-0.2px;">${esc(title)}</h1>
      </section>
  `);

  let skippedTitle = false;
  let inCodeBlock = false;
  let codeLang = '';
  let codeBuffer: string[] = [];
  let inList = false;
  let inTable = false;
  let tableRows: string[][] = [];

  const flushTable = () => {
    if (!inTable || tableRows.length === 0) return;
    const [header, ...rows] = tableRows;
    const bodyRows = rows.filter((r) => !r.every((c) => /^[-:| ]+$/.test(c)));

    let tableHtml = `
      <div style="margin:22px 0;overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.6;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
    `;
    if (header) {
      tableHtml += `
        <thead>
          <tr style="background:#f1f5f9;color:#0f172a;font-weight:700;">
            ${header.map((c) => `<th style="padding:10px 12px;border:1px solid #e2e8f0;text-align:left;">${inlineFormatHtml(c, accent)}</th>`).join('')}
          </tr>
        </thead>
      `;
    }
    tableHtml += `<tbody>`;
    for (let ri = 0; ri < bodyRows.length; ri++) {
      const bg = ri % 2 === 0 ? '#ffffff' : '#f8fafc';
      tableHtml += `
        <tr style="background:${bg};">
          ${bodyRows[ri].map((c) => `<td style="padding:10px 12px;border:1px solid #e2e8f0;color:#334155;vertical-align:top;">${inlineFormatHtml(c, accent)}</td>`).join('')}
        </tr>
      `;
    }
    tableHtml += `</tbody></table></div>`;
    htmlParts.push(tableHtml);
    tableRows = [];
    inTable = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();

    // Tables
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      inTable = true;
      const cells = line.trim().slice(1, -1).split('|').map((c) => c.trim());
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      flushTable();
    }

    // Code blocks
    if (line.startsWith('```')) {
      if (!inCodeBlock) {
        if (inList) {
          htmlParts.push(`</ul>`);
          inList = false;
        }
        inCodeBlock = true;
        codeLang = line.replace(/^```/, '').trim();
        codeBuffer = [];
      } else {
        inCodeBlock = false;
        if (codeLang === 'mermaid') {
          try {
            const rawSvg = renderMermaidSvg(codeBuffer.join('\n'));
            const themedSvg = rawSvg
              .replace(/var\(--bg,\s*[^)]+\)/g, '#ffffff')
              .replace(/var\(--surface,\s*[^)]+\)/g, '#ffffff')
              .replace(/var\(--border,\s*[^)]+\)/g, '#cbd5e1')
              .replace(/var\(--ink,\s*[^)]+\)/g, '#0f172a')
              .replace(/var\(--accent,\s*[^)]+\)/g, accent)
              .replace(/var\(--muted,\s*[^)]+\)/g, '#64748b');

            htmlParts.push(`
              <section style="margin:20px 0;padding:16px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid ${accent};border-radius:10px;text-align:center;">
                <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;color:${accent};letter-spacing:1.2px;text-transform:uppercase;">架构与逻辑流程 (Mermaid)</p>
                <div style="overflow-x:auto;max-width:100%;margin:0 auto;">
                  ${themedSvg}
                </div>
              </section>
            `);
          } catch (_) {
            htmlParts.push(`
              <section style="margin:18px 0;background:#0f172a;border-radius:8px;padding:14px 16px;overflow-x:auto;">
                <p style="margin:0 0 6px 0;font-size:11px;color:#94a3b8;font-family:Menlo,Consolas,monospace;text-transform:uppercase;">mermaid</p>
                <pre style="margin:0;font-family:Menlo,Consolas,monospace;font-size:13px;line-height:1.6;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;"><code>${esc(codeBuffer.join('\n'))}</code></pre>
              </section>
            `);
          }
        } else {
          htmlParts.push(`
            <section style="margin:18px 0;background:#0f172a;border-radius:8px;padding:14px 16px;overflow-x:auto;">
              ${codeLang ? `<p style="margin:0 0 6px 0;font-size:11px;color:#94a3b8;font-family:Menlo,Consolas,monospace;text-transform:uppercase;">${esc(codeLang)}</p>` : ''}
              <pre style="margin:0;font-family:Menlo,Consolas,monospace;font-size:13px;line-height:1.6;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;"><code>${esc(codeBuffer.join('\n'))}</code></pre>
            </section>
          `);
        }
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Horizontal rule
    if (/^(---|___|\*\*\*)$/.test(line.trim())) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      htmlParts.push(`<hr style="border:none;border-top:1px dashed #cbd5e1;margin:28px 0;" />`);
      continue;
    }

    // Images: ![alt](url)
    const inline = line.trimStart().startsWith('![') ? marked.Lexer.lexInline(line.trim()) : [];
    const image = inline.length === 1 && inline[0].type === 'image' ? inline[0] : undefined;
    if (image) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      const alt = image.text;
      const src = image.href;
      htmlParts.push(`
        <figure style="margin:24px 0;text-align:center;">
          <img src="${esc(src)}" alt="${esc(alt)}" style="display:block;max-width:100%;margin:0 auto;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,0.08);" />
          ${alt ? `<figcaption style="margin-top:8px;font-size:12.5px;color:#64748b;line-height:1.4;">${esc(alt)}</figcaption>` : ''}
        </figure>
      `);
      continue;
    }

    // Headings
    if (line.startsWith('# ')) {
      const heading = line.slice(2).trim();
      if (!skippedTitle && heading === title) {
        skippedTitle = true;
      } else {
        htmlParts.push(`<h2 style="font-size:19px;line-height:1.45;">${esc(heading)}</h2>`);
      }
      continue;
    } else if (line.startsWith('## ')) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      const text = line.replace(/^## /, '').trim();
      htmlParts.push(`
        <section style="margin:36px 0 16px 0;display:flex;align-items:center;">
          <span style="display:inline-block;width:4px;height:22px;background:${accent};border-radius:2px;margin-right:10px;"></span>
          <h2 style="margin:0;font-size:18px;line-height:1.45;font-weight:700;color:#0f172a;">${esc(text)}</h2>
        </section>
      `);
      continue;
    } else if (line.startsWith('### ')) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      const text = line.replace(/^### /, '').trim();
      htmlParts.push(`
        <h3 style="margin:24px 0 12px 0;font-size:16px;line-height:1.5;font-weight:700;color:#1e293b;">${esc(text)}</h3>
      `);
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
      const text = line.replace(/^> /, '').trim();
      htmlParts.push(`
        <blockquote style="margin:16px 0;padding:12px 16px;background:#f8fafc;border-left:4px solid ${accent};border-radius:0 8px 8px 0;color:#334155;font-size:15px;line-height:1.75;">
          ${inlineFormatHtml(text, accent)}
        </blockquote>
      `);
      continue;
    }

    // Lists
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      if (!inList) {
        htmlParts.push(`<ul style="margin:12px 0 18px 0;padding-left:22px;">`);
        inList = true;
      }
      const itemText = line.trim().replace(/^[-*]\s+/, '');
      htmlParts.push(`<li style="margin:0 0 8px 0;font-size:15px;line-height:1.75;color:#334155;">${inlineFormatHtml(itemText, accent)}</li>`);
      continue;
    } else {
      if (inList) {
        htmlParts.push(`</ul>`);
        inList = false;
      }
    }

    // Regular paragraphs
    if (line.trim().length > 0) {
      htmlParts.push(`<p style="margin:0 0 14px 0;font-size:15.5px;color:#1f2937;line-height:1.8;text-align:justify;">${inlineFormatHtml(line.trim(), accent)}</p>`);
    }
  }

  if (inTable) {
    flushTable();
  }

  if (inList) {
    htmlParts.push(`</ul>`);
  }

  htmlParts.push(`
      <section style="margin:36px 0 12px 0;padding-top:16px;border-top:1px solid #e2e8f0;text-align:center;font-size:12px;color:#94a3b8;">
        Created with <strong style="color:#0f172a;">Aimake.cc</strong> · Local-First Multimodal Content Studio
      </section>
    </section>
  `);

  return htmlParts.join('\n');
}

function normalizeCaptionLine(line: string | undefined): string {
  return (line || '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Build the caption from the author's own lines so it stays in the same voice. */
function extractSocialSummary(title: string, markdown: string, tags: string[], deck: DeckDocument | null): string {
  const cleanTitle = normalizeCaptionLine(title);
  const tagLine = tags.map(tag => '#' + tag.replace(/^#/, '').trim().replace(/\s+/g, '')).join(' ');

  if (!deck) {
    const lines = markdown.replace(/```[\s\S]*?```/g, '').split('\n').filter(line => !/^\s*[#!|<>]/.test(line));
    const seen = new Set<string>(cleanTitle ? [cleanTitle] : []);
    const selected: string[] = [];
    for (const raw of lines) {
      const text = normalizeCaptionLine(raw);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      selected.push(text);
      if (selected.length >= 8) break;
    }
    return [cleanTitle, ...selected, tagLine].filter(Boolean).join('\n\n');
  }

  const seen = new Set<string>(cleanTitle ? [cleanTitle] : []);
  const pushUnique = (target: string[], raw: string | undefined, prefix = ''): boolean => {
    const text = normalizeCaptionLine(raw);
    if (!text || seen.has(text)) return false;
    seen.add(text);
    target.push(prefix ? `${prefix}${text}` : text);
    return true;
  };

  const sections: string[] = [];
  for (let i = 0; i < deck.slides.length; i++) {
    const slide = deck.slides[i];
    const parts: string[] = [];
    const slideTitle = normalizeCaptionLine(slide.title);
    const firstPara = normalizeCaptionLine(slide.bodyParagraphs[0]);
    const stripPunct = (s: string) => s.replace(/[。！？.!?;；:：\s]+$/g, '');
    const titleBase = stripPunct(slideTitle);
    const lineStartsWithTitle = (line: string) => Boolean(
      titleBase &&
      line &&
      (line === slideTitle ||
        stripPunct(line) === titleBase ||
        line.startsWith(`${titleBase}。`) ||
        line.startsWith(`${titleBase}：`) ||
        line.startsWith(`${titleBase}:`) ||
        line.startsWith(`${titleBase} `) ||
        line.startsWith(`${titleBase}，`) ||
        line.startsWith(`${titleBase},`) ||
        line.startsWith(`${titleBase}—`) ||
        line.startsWith(`${titleBase}-`))
    );
    const paraStartsWithTitle = lineStartsWithTitle(firstPara);
    const bulletStartsWithTitle = !firstPara && slide.bullets.some((b) => lineStartsWithTitle(normalizeCaptionLine(b)));
    if (i > 0 && slideTitle && !seen.has(slideTitle)) {
      seen.add(slideTitle);
      if (!paraStartsWithTitle && !bulletStartsWithTitle) {
        parts.push(`▸ ${slideTitle}`);
      }
    }
    pushUnique(parts, slide.subtitle);
    if (slide.bodyParagraphs[0]) {
      pushUnique(parts, slide.bodyParagraphs[0], i > 0 && paraStartsWithTitle ? '▸ ' : '');
    }
    if (slide.metrics.length > 0) {
      const metricsLine = slide.metrics.map(m => `${m.label} ${m.value}`).join(' · ');
      pushUnique(parts, metricsLine);
    }
    if (slide.comparison) {
      if (slide.comparison.leftItems.length > 0) {
        pushUnique(parts, `${slide.comparison.leftTitle}：${slide.comparison.leftItems.join('；')}`);
      }
      if (slide.comparison.rightItems.length > 0) {
        pushUnique(parts, `${slide.comparison.rightTitle}：${slide.comparison.rightItems.join('；')}`);
      }
    }
    for (const bullet of slide.bullets.slice(0, 6)) {
      pushUnique(parts, bullet, '• ');
    }
    if (slide.diagram?.code) {
      const nodeLabels: string[] = [];
      const seenNodes = new Set<string>();
      const nodeRegex = /\b[A-Za-z0-9_]+\s*(?:\[\s*"([^"]+)"\s*\]|\[\s*([^\]]+)\s*\]|\(\s*"([^"]+)"\s*\)|\(\s*([^)]+)\s*\)|\{\s*"([^"]+)"\s*\}|\{\s*([^}]+)\s*\})/g;
      for (const match of slide.diagram.code.matchAll(nodeRegex)) {
        const rawLabel = match.slice(1).find(Boolean);
        const cleanLabel = normalizeCaptionLine(rawLabel?.replace(/<br\s*\/?>/gi, ' '));
        if (cleanLabel && !seenNodes.has(cleanLabel)) {
          seenNodes.add(cleanLabel);
          nodeLabels.push(cleanLabel);
        }
      }
      if (nodeLabels.length > 0) {
        pushUnique(parts, nodeLabels.join(' → '));
      }
    }
    if (slide.quote?.text) {
      const quoteText = slide.quote.author ? `“${slide.quote.text}” — ${slide.quote.author}` : `“${slide.quote.text}”`;
      pushUnique(parts, quoteText);
    }
    if (parts.length <= (i > 0 && slideTitle ? 1 : 0) && slide.speech) {
      pushUnique(parts, slide.speech);
    }
    if (parts.length > 0) {
      sections.push(parts.join('\n'));
    }
  }

  return [cleanTitle, ...sections, tagLine].filter(Boolean).join('\n\n');
}

export function parsePublicationDeck(raw: string, sourcePath: string): DeckDocument | null {
  const normalized = raw.replace(/^---[a-zA-Z0-9_-]+\n/, '---\n');
  const header = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] || '';
  if (sourcePath.endsWith('.deck.md') || /^---deck\r?\n/.test(raw) || /^template:\s*\S+/m.test(header)) {
    return parseDeckMarkdown(normalized, sourcePath);
  }
  return null;
}

/**
 * Safely parses frontmatter with gray-matter, normalizing non-standard headers like ---deck.
 */
function safeParseMatter(raw: string) {
  const normalized = raw.replace(/^---[a-zA-Z0-9_-]+\n/, '---\n');
  return matter(normalized);
}

/**
 * Adapts raw content (.deck.md or .md) into multi-platform formatted deliverables.
 */
export function adaptContentForPlatforms(
  rawContent: string,
  sourcePath: string,
  options: PublishOptions = {},
  deckDoc: DeckDocument | null = parsePublicationDeck(rawContent, sourcePath),
  slideImages?: readonly (string | undefined)[],
): Record<PublishPlatform, PlatformFormattedContent> {
  let title = 'Untitled Article';
  let cleanMarkdown: string;
  let sourceTags: string[] = [];
  let sourceCategory: string | undefined;
  if (deckDoc) {
    title = deckDoc.frontmatter.title || deckDoc.slides[0]?.title || 'Untitled Deck';
    sourceTags = deckDoc.frontmatter.tags;
    const slideParts: string[] = [`# ${title}\n`];
    for (const slide of deckDoc.slides) {
      if (slide.title !== title) slideParts.push(`## ${slide.title}\n`);
      if (slide.subtitle) slideParts.push(`*${slide.subtitle}*\n`);
      for (const paragraph of slide.bodyParagraphs) slideParts.push(`${paragraph}\n`);
      for (const metric of slide.metrics) slideParts.push(`- ${metric.label}: ${metric.value}${metric.delta ? ' ' + metric.delta : ''}`);
      for (const bullet of slide.bullets) slideParts.push(`- ${bullet}`);
      if (slide.quote) slideParts.push(`> ${slide.quote.text}${slide.quote.author ? ' — ' + slide.quote.author : ''}\n`);
      if (slide.code) slideParts.push(`\n\`\`\`${slide.code.lang}\n${slide.code.code}\n\`\`\`\n`);
      if (slide.diagram) slideParts.push(`\n\`\`\`mermaid\n${slide.diagram.code}\n\`\`\`\n`);
      if (slide.cite && /^https?:\/\//i.test(slide.cite)) {
        slideParts.push(`\n[${slide.citeLabel || slide.cite}](${slide.cite})\n`);
      }
    }
    cleanMarkdown = slideParts.join('\n');
  } else {
    const parsed = safeParseMatter(rawContent);
    cleanMarkdown = parsed.content.trim();
    title = String(parsed.data.title || cleanMarkdown.match(/^#\s+(.+)$/m)?.[1]?.trim() || title);
    if (Array.isArray(parsed.data.tags)) sourceTags = parsed.data.tags.map(String);
    if (typeof parsed.data.category === 'string') sourceCategory = parsed.data.category;
  }
  const tags = options.tags || sourceTags;
  const category = options.category || sourceCategory;
  const topics = options.topics || [];

  // Normalize all image URLs to fast, reliable CDN (jsdelivr) for domestic access
  cleanMarkdown = normalizeToCdn(cleanMarkdown);

  // Strip relative local file links (e.g. [返回首页](../../README.md)) as they are invalid on external platforms
  const platformCleanMarkdown = cleanMarkdown
    .replace(/(?:^|\n)\s*\[返回[^\]]*\]\([^)]+\)[^\n]*/g, '')
    .replace(/(?<!\!)\[([^\]]+)\]\((?!https?:\/\/|#|mailto:)([^)]+)\)/g, '$1');

  // 1. WeChat: 100% Inline CSS HTML
  const wechatHtml = deckDoc
    ? renderWeChatInlineHtml(deckDoc, slideImages)
    : convertStandardMarkdownToWechatHtml(platformCleanMarkdown, title);

  // 2. Zhihu: Clean Markdown with topics header & LaTeX math support
  const zhihuContent = [
    `# ${title}`,
    '',
    ...(topics.length ? [`> 推荐话题：${topics.join(' / ')}`, ''] : []),
    platformCleanMarkdown.replace(/^#\s+.+\n+/, ''), // Strip redundant duplicate H1
  ].join('\n');

  // 3. Juejin: Bytemd frontmatter + GitHub markdown
  const juejinContent = [
    '---',
    'theme: juejin',
    'highlight: github',
    ...(category ? [`category: ${JSON.stringify(category)}`] : []),
    `tags: ${JSON.stringify(tags)}`,
    '---',
    '',
    platformCleanMarkdown,
  ].join('\n');

  // 4. Xiaohongshu: High-engagement short copy
  const xhsContent = extractSocialSummary(title, platformCleanMarkdown, tags, deckDoc);

  const channelFiles = { wechat: 'wechat.html', zhihu: 'zhihu.md', juejin: 'juejin.md', xiaohongshu: 'xiaohongshu.txt' };
  const platforms = Object.keys(channelFiles).filter(channel =>
    !options.targets?.length || options.targets.includes('all') || options.targets.includes(channel as PublishPlatform)
  );
  const manifest = {
    title,
    category,
    tags,
    topics,
    sourcePath: path.basename(sourcePath),
    createdAt: new Date().toISOString(),
    platforms,
    files: Object.fromEntries(platforms.map(platform => [platform, channelFiles[platform as keyof typeof channelFiles]])),
  };

  const wordCount = cleanMarkdown.length;

  return {
    wechat: {
      platform: 'wechat',
      title,
      content: wechatHtml,
      format: 'html',
      wordCount: wechatHtml.length,
      fileName: 'wechat.html',
      metadata: { target: '微信公众号草稿箱 / 富文本粘贴' },
    },
    zhihu: {
      platform: 'zhihu',
      title,
      content: zhihuContent,
      format: 'markdown',
      wordCount,
      fileName: 'zhihu.md',
      metadata: { topics },
    },
    juejin: {
      platform: 'juejin',
      title,
      content: juejinContent,
      format: 'markdown',
      wordCount,
      fileName: 'juejin.md',
      metadata: { category, tags },
    },
    xiaohongshu: {
      platform: 'xiaohongshu',
      title: title.slice(0, 20),
      content: xhsContent,
      format: 'text',
      wordCount: xhsContent.length,
      fileName: 'xiaohongshu.txt',
      metadata: { tags },
    },
    pack: {
      platform: 'pack',
      title,
      content: JSON.stringify(manifest, null, 2),
      format: 'text',
      wordCount: JSON.stringify(manifest).length,
      fileName: 'manifest.json',
      metadata: manifest,
    },
    all: {
      platform: 'all',
      title,
      content: cleanMarkdown,
      format: 'markdown',
      wordCount,
      fileName: 'article.md',
      metadata: manifest,
    },
  };
}
