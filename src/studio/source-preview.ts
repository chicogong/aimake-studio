import path from 'node:path';
import { Marked, Renderer } from 'marked';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function isReadableSource(rel: string): boolean {
  return /^(?:vault\/)?(?:sources|wiki|raw)\//.test(rel) && /\.(md|txt)$/i.test(rel) ||
    /^decks\/(?:[^/]+\/)*sources\/(?:[^/]+\/)*[^/]+\.(?:md|txt)$/i.test(rel);
}

export function isEditableKnowledgePage(rel: string): boolean {
  return /^wiki\/(?:wiki\/)?[^/]+\.md$/i.test(rel) &&
    !['index.md', 'archive-index.md', 'log.md', 'published.md'].includes(path.posix.basename(rel).toLowerCase());
}

export function noteFrontmatter(markdown: string): string {
  return markdown.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/)?.[0] ?? '';
}

function sourceLink(href: string, sourceRel: string, label: string): string {
  if (!sourceRel || /^(?:[a-z][a-z0-9+.-]*:|[/#])/i.test(href)) return label;
  const [pathname, anchor] = href.split('#');
  let relative;
  try { relative = decodeURIComponent(pathname); } catch { return label; }
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(sourceRel), relative));
  if (relative.includes('\\')) return label;
  if (/^decks\/.+\.deck\.md$/i.test(resolved)) {
    return '<a href="#stage-frame" data-linked-deck="' + escapeHtml(resolved) + '">' + label + '</a>';
  }
  if (/^exports\/.+\.html$/i.test(resolved)) {
    return '<a href="#export-preview-stage" data-linked-export="' + escapeHtml(resolved) + '">' + label + '</a>';
  }
  if (!isReadableSource(resolved)) return label;
  const match = /^L([1-9]\d{0,6})$/.exec(anchor || '');
  const line = match ? ' data-source-line="' + match[1] + '"' : '';
  return '<a href="#source-reader-content" data-snapshot-rel="' + escapeHtml(resolved) + '"' + line + '>' + label + '</a>';
}

export function renderSourcePreview(source: string, markdown: boolean, sourceRel = ''): string {
  if (!markdown) return '<pre>' + escapeHtml(source) + '</pre>';

  const renderer = new Renderer();
  renderer.html = ({ text }) => escapeHtml(text);
  renderer.image = ({ text }) => escapeHtml(text);
  renderer.link = function ({ href, tokens }) {
    const label = this.parser.parseInline(tokens);
    if (!/^https?:\/\//i.test(href)) return sourceLink(href, sourceRel, label);
    return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  };

  const body = source.slice(noteFrontmatter(source).length);
  const parser = new Marked({ renderer });
  parser.use({
    extensions: [{
      name: 'wikiLink',
      level: 'inline',
      start: text => text.indexOf('[['),
      tokenizer(text) {
        const match = /^\[\[([^|\]\r\n]+)(?:\|([^\]\r\n]+))?\]\]/.exec(text);
        if (!match) return;
        const target = match[1];
        const snapshot = target.startsWith('../raw/');
        const label = match[2] && match[2] !== path.posix.basename(target)
          ? match[2] : snapshot ? '查看原始快照' : path.posix.basename(target, '.md');
        const [filename, anchor] = target.split('#');
        const href = (/\.md$/i.test(filename) ? filename : filename + '.md') + (anchor ? '#' + anchor : '');
        return { type: 'wikiLink', raw: match[0], href, label };
      },
      renderer(token) {
        return sourceLink(token.href, sourceRel, escapeHtml(token.label));
      },
    }],
  });
  return parser.parse(body, { async: false });
}
