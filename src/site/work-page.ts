import fs from 'node:fs/promises';
import path from 'node:path';
import { marked, type Tokens } from 'marked';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import { renderWeChatInlineHtml } from '../renderer/wechat-inliner.js';
import { featuredWorkPagePath, featuredWorkUrl, type FeaturedNewsWork, type FeaturedWork } from './featured-works.js';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function writeFeaturedWorkPage(outDir: string, work: FeaturedNewsWork): Promise<void> {
  const route = featuredWorkPagePath(work);
  const canonical = 'https://aimake.cc' + route;
  const doc = parseDeckMarkdown(work.markdown);
  const sourceRefs = doc.slides.flatMap((slide, index) => {
    if (!work.notes || !slide.cite || slide.cite.split('#')[0] !== work.notes.url) return [];
    const fragment = slide.cite.split('#')[1] || '';
    const label = '编辑核验稿' + (fragment ? ' · ' + fragment.replace('-L', '–') : '');
    return [{ index, href: slide.cite, label, fragment }];
  });
  let textEdition = renderWeChatInlineHtml(doc);
  for (const { href, label } of sourceRefs) {
    textEdition = textEdition.replaceAll('Source Ref: ' + escapeHtml(href), '<a href="' + escapeHtml(href) + '">' + escapeHtml(label) + '</a>');
  }
  // Give the compiler the same local images as the offline reader, then serve each shared file once.
  const pictures = await Promise.all(work.photoUrls.map(async (url) => {
    const picture = await fs.readFile(path.join(outDir, url));
    const mime = url.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    return { url, data: 'data:' + mime + ';base64,' + picture.toString('base64') };
  }));
  for (const slide of doc.slides) {
    const matching = pictures.find(picture => picture.url === slide.imageUrl);
    if (matching) slide.imageUrl = matching.data;
  }
  const compiled = await compileDeckToHtml(doc, { standaloneReader: true });
  let reader = compiled.html;
  for (const picture of pictures) reader = reader.replaceAll(picture.data, picture.url);
  const title = escapeHtml(work.title);
  const description = escapeHtml(work.description.zh);
  const maxWidth = work.aspect === '16:9' ? 1040 : 660;
  const meta = `
    <link rel="canonical" href="${canonical}">
    <meta name="description" content="${description}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Aimake Studio">
    <meta property="og:locale" content="zh_CN">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="https://aimake.cc${escapeHtml(work.coverUrl)}">
    <meta property="og:image:alt" content="${title} · 作品预览">
    <meta name="twitter:card" content="summary_large_image">
    <style>
      @media screen {
        html, body { background: #f3f2ed !important; }
        body { padding: 0 0 36px !important; }
        #aimake-deck-root { zoom: min(var(--reader-scale, 1), ${maxWidth / compiled.manifest.width}) !important; }
      }
      .work-nav, .work-notes, .work-text {
        width: min(calc(100% - 24px), ${maxWidth}px);
        color: #252622;
        font: 15px/1.6 system-ui, "PingFang SC", sans-serif;
        overflow-wrap: anywhere;
      }
      .work-nav { position: sticky; top: 0; z-index: 5; background: #f3f2ed; display: flex; align-items: center; gap: clamp(8px, 2vw, 20px); margin: 0 auto 10px; min-height: 62px; }
      .work-nav a, .work-notes a { color: inherit; text-underline-offset: 4px; }
      #aimake-deck-root .footer-bar a { color: inherit; text-underline-offset: .15em; }
      .work-nav a { text-decoration: none; }
      .work-nav .work-brand { margin-right: auto; font-weight: 650; }
      .work-nav button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 4px; }
      .work-nav a:hover, .work-nav button:hover { text-decoration: underline; }
      .work-nav .remix { padding: 6px 14px; background: #252622; color: #fafaf7; border-radius: 6px; font-weight: 600; }
      .work-notes { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 22px 0 12px; }
      .work-text { border-top: 1px solid #c9c9c1; padding-top: 10px; }
      .work-text summary { cursor: pointer; }
      .work-text[open] summary { margin-bottom: 12px; }
      @media print { .work-nav, .work-notes, .work-text { display: none; } }
    </style>`;
  const nav = `<nav class="work-nav" aria-label="作品">
    <a class="work-brand" href="/#works">Aimake Studio</a>
    <button type="button" id="copy-work-link" aria-live="polite" hidden>复制链接</button>
    <a class="remix" href="${escapeHtml(featuredWorkUrl(work))}">做同款 <span aria-hidden="true">↗</span></a>
  </nav>`;
  const readingNotes = `<footer class="work-notes">
    ${work.projectUrl ? '<a href="' + escapeHtml(work.projectUrl) + '" download>下载可编辑工程</a>' : ''}
    <time datetime="${work.news.publishedAt}">${work.news.publishedAt}</time>
    <a href="${escapeHtml(work.news.sourceUrl)}">${escapeHtml(work.news.publisher)} · 发布原文</a>
    <a href="${escapeHtml(work.news.discussionUrl)}">讨论原帖</a>
    ${work.notes ? '<a href="' + escapeHtml(work.notes.url) + '">编辑核验稿</a>' : ''}
  </footer>
  <details class="work-text"><summary>阅读文字版</summary>${textEdition}</details>
  <script>
    window.addEventListener('DOMContentLoaded', () => {
      const slides = document.querySelectorAll('#aimake-deck-root .aimake-slide');
      for (const ref of ${JSON.stringify(sourceRefs).replace(/</g, '\\u003c')}) {
        const source = slides[ref.index]?.querySelector('.footer-bar > span');
        if (!source) continue;
        const link = document.createElement('a');
        link.href = ref.href;
        link.textContent = ref.label;
        source.replaceChildren(link);
      }
    });
    const copyWorkLink = document.getElementById('copy-work-link');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      copyWorkLink.hidden = false;
      copyWorkLink.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(location.origin + location.pathname);
          copyWorkLink.textContent = '已复制';
        } catch {
          copyWorkLink.textContent = '请复制地址栏链接';
        }
      });
    }
  </script>`;
  const html = reader.replace('</head>', () => meta + '</head>')
    .replace('<div id="aimake-deck-root"></div>', (board) => nav + board + readingNotes);
  const dir = path.join(outDir, route);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'index.html'), html, 'utf8');
  if (work.notes) await writeSourceNotes(outDir, work, work.notes, sourceRefs.map(ref => ref.fragment));
}

/** Locate GFM tables without treating examples inside fenced code as data. */
function sourceTables(markdown: string): Map<number, Tokens.Table> {
  const tables = new Map<number, Tokens.Table>();
  let offset = 0;
  let line = 1;
  for (const token of marked.lexer(markdown)) {
    const start = markdown.indexOf(token.raw, offset);
    if (start < 0) continue;
    line += markdown.slice(offset, start).split('\n').length - 1;
    if (token.type === 'table') tables.set(line, token as Tokens.Table);
    line += token.raw.split('\n').length - 1;
    offset = start + token.raw.length;
  }
  return tables;
}

async function writeSourceNotes(
  outDir: string, work: FeaturedNewsWork, notes: NonNullable<FeaturedWork['notes']>, fragments: string[]
) {
  const ranges = [...new Set(fragments.filter(fragment => /^L\d+-L\d+$/.test(fragment)))].map(id => {
    const [first, last] = id.substring(1).split('-L').map(Number);
    return { id, first: first!, last: last! };
  });
  const highlightRanges = ranges.map(({ id }) => `main:has(#${id}:target) [data-ranges~="${id}"]`);
  const aliases = (line: number) => ranges.filter(range => range.first === line)
    .map(range => '<span class="range" id="' + range.id + '"></span>').join('');
  function lineAttrs(line: number) {
    const groups = ranges.filter(range => range.first <= line && line <= range.last).map(range => range.id);
    return `id="L${line}" data-ranges="${groups.join(' ')}"`;
  }
  const numberLink = (line: number) =>
    `${aliases(line)}<a class="number" href="#L${line}" aria-label="第 ${line} 行">${line}</a>`;
  const rawLines = notes.markdown.trimEnd().split(/\r?\n/);
  const tables = sourceTables(rawLines.join('\n'));
  const blocks: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const text = rawLines[i]!;
    const line = i + 1;
    const table = tables.get(line);
    if (table) {
      const alignment = (column: number) => table.align[column] ? ' style="text-align:' + table.align[column] + '"' : '';
      const separator = `<span class="range" id="L${line + 1}"></span>` + aliases(line + 1);
      const headers = table.header.map((cell, col) => '<th scope="col"' + alignment(col) + '>' + marked.parseInline(cell.text) + '</th>');
      const rows = table.rows.map((cells, index) => {
        const row = line + index + 2;
        const content = cells.map((cell, col) => '<td' + alignment(col) + '>' + marked.parseInline(cell.text) + '</td>');
        return `<tr ${lineAttrs(row)}><td>${numberLink(row)}</td>${content.join('')}</tr>`;
      });
      blocks.push(`<div class="source-table"><table aria-label="核验稿第 ${line} 行的表格">
        <thead><tr ${lineAttrs(line)}><th scope="col" aria-label="原稿行号">${separator}${numberLink(line)}</th>${headers.join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody></table></div>`);
      i += table.rows.length + 1;
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    const tag = heading ? 'h' + heading[1]!.length : 'p';
    const body = heading ? heading[2]! : text.replace(/^- /, '• ');
    blocks.push(`<div class="line" ${lineAttrs(line)}>${numberLink(line)}<${tag}>${marked.parseInline(body)}</${tag}></div>`);
  }
  const lines = blocks.join('\n');
  const route = featuredWorkPagePath(work);
  const title = escapeHtml(work.title) + ' · 编辑核验稿';
  const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><link rel="canonical" href="https://aimake.cc${escapeHtml(notes.url)}">
<style>
  * { box-sizing: border-box; }
  html { background: #f3f2ed; color: #252622; font: 16px/1.75 system-ui, "PingFang SC", sans-serif; }
  body { max-width: 48rem; margin: 0 auto; padding: 1rem clamp(.75rem, 3vw, 2rem) 5rem; }
  nav { border-bottom: 1px solid #c9c9c1; display: flex; justify-content: space-between; gap: 1rem; padding-bottom: .75rem; margin-bottom: 1.5rem; }
  a { color: #205544; text-underline-offset: .2em; }
  nav a { color: inherit; }
  .line { display: grid; grid-template-columns: 2rem 1fr; gap: .6rem; padding: .2rem .4rem; position: relative; overflow-wrap: anywhere; }
  .source-table { max-width: 100%; overflow-x: auto; margin-block: .8rem; }
  table { width: 100%; border-collapse: collapse; font-size: .94rem; }
  th, td { text-align: start; padding: .4rem; border-bottom: 1px solid #c9c9c1; vertical-align: top; }
  thead { background: #e7e8de; }
  tbody tr:nth-child(even) { background: #efefe7; }
  ${['.line:target', 'thead tr:target', 'tbody tr:target', ...highlightRanges].join(', ')} { background: #d9e9d9; }
  tr, th:first-child, td:first-child { position: relative; }
  tr > :first-child { width: 2.4rem; }
  @media (max-width: 480px) {
    th, td { padding: .3rem .2rem; }
    table { font-size: .85rem; }
  }
  .number { color: #657264; font: 12px/2.3 ui-monospace, monospace; text-decoration: none; text-align: right; }
  .number:hover, .number:focus { text-decoration: underline; }
  .range { position: absolute; inset: 0 auto auto 0; }
  h1,h2,h3,h4,h5,h6,p { margin: 0; }
  h1 { font-size: clamp(1.45rem, 4vw, 2.15rem); line-height: 1.35; }
  h2 { font-size: 1.22rem; }
</style></head><body>
<nav aria-label="核验稿"><a href="${escapeHtml(route)}">← ${escapeHtml(work.title)}</a><a href="fact-check.md" download>下载原稿</a></nav>
<main aria-label="编辑核验稿">${lines}</main></body></html>`;
  const dir = path.join(outDir, notes.url);
  await fs.mkdir(dir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(dir, 'index.html'), html, 'utf8'),
    fs.writeFile(path.join(dir, 'fact-check.md'), notes.markdown, 'utf8'),
  ]);
}
