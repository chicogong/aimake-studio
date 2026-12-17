import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import { renderWeChatInlineHtml } from '../renderer/wechat-inliner.js';
import { featuredWorkPagePath, featuredWorkUrl, type FeaturedNewsWork, type FeaturedWork } from './featured-works.js';

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildWorkAiRemixPrompt(work: FeaturedNewsWork, slideCount: number): string {
  const formatLabel = work.format === 'presentation' ? '演示稿' : '图文杂志';
  return [
    `请使用 Aimake CLI（如未安装先执行 npm i -g aimake-studio 并运行 aimake workspace agents journal --configure），参考《${work.title}》的版式节奏，为我创作一份新的「${formatLabel}」：`,
    `- 模板与画幅：template=${work.template}，aspect=${work.aspect}，共 ${slideCount} 页`,
    `- 我的主题：[替换成你的选题 / 链接 / 笔记]`,
    `- 质量要求：先核验关键事实与出处，封面用杂志级摄影配图而非纯字白底；生成本地 .deck.md 后导出 HTML、公众号与 PPTX，并可直接用 aimake studio 在线微调。`,
  ].join('\n');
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
  const aiRemixPrompt = buildWorkAiRemixPrompt(work, doc.slides.length);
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
      .work-nav, .work-ai-remix, .work-notes, .work-text {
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
      .work-ai-remix {
        margin: 0 auto 18px;
        padding: 16px 18px;
        background: #fafaf7;
        border: 1px solid #dcdbd3;
        border-radius: 12px;
        box-shadow: 0 1px 2px rgba(24, 25, 23, 0.04);
      }
      .work-ai-remix-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px 14px;
        margin-bottom: 10px;
      }
      .work-ai-remix-kicker {
        margin: 0 0 2px;
        font: 600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #6b6d64;
      }
      .work-ai-remix-title {
        margin: 0;
        font-size: 16px;
        line-height: 1.35;
        font-weight: 650;
        color: #1c1d1a;
      }
      .work-ai-remix-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .work-ai-copy-btn {
        font: 600 13px/1 system-ui, "PingFang SC", sans-serif;
        padding: 9px 14px;
        border-radius: 8px;
        border: 1px solid #1c1d1a;
        background: #1c1d1a;
        color: #fafaf7;
        cursor: pointer;
        transition: opacity 0.15s ease;
      }
      .work-ai-copy-btn:hover { opacity: 0.88; }
      .work-ai-guide-link {
        font-size: 13px;
        color: #4f524a;
        text-decoration: none;
      }
      .work-ai-guide-link:hover { text-decoration: underline; }
      .work-ai-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 10px;
        margin-bottom: 10px;
        font-size: 12px;
        color: #5b5e55;
      }
      .work-ai-meta span {
        padding: 2px 8px;
        border-radius: 999px;
        background: #efeee8;
      }
      .work-ai-prompt {
        margin: 0;
        padding: 12px 14px;
        background: #f3f2ed;
        border: 1px solid #e3e2da;
        border-radius: 8px;
        font: 12.5px/1.6 ui-monospace, SFMono-Regular, Menlo, "PingFang SC", monospace;
        color: #252622;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .work-notes { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 22px 0 12px; }
      .work-text { border-top: 1px solid #c9c9c1; padding-top: 10px; }
      .work-text summary { cursor: pointer; }
      .work-text[open] summary { margin-bottom: 12px; }
      @media print { .work-nav, .work-ai-remix, .work-notes, .work-text { display: none; } }
    </style>`;
  const nav = `<nav class="work-nav" aria-label="作品">
    <a class="work-brand" href="/#works">Aimake Studio</a>
    <button type="button" id="copy-work-link" aria-live="polite" hidden>复制链接</button>
    <a class="remix" href="${escapeHtml(featuredWorkUrl(work))}">做同款 <span aria-hidden="true">↗</span></a>
  </nav>
  <section class="work-ai-remix" aria-label="用 AI 工具复刻同款">
    <div class="work-ai-remix-head">
      <div>
        <p class="work-ai-remix-kicker">BYOA · 同款复用</p>
        <h2 class="work-ai-remix-title">复制给你的 AI 工具，直接生成同款排版</h2>
      </div>
      <div class="work-ai-remix-actions">
        <button type="button" class="work-ai-copy-btn" id="copy-work-ai-prompt" aria-live="polite">复制 AI 同款指令</button>
        <a class="work-ai-guide-link" href="/#cli">工具搭配指南 ↗</a>
      </div>
    </div>
    <div class="work-ai-meta">
      <span>模板：${escapeHtml(work.template)}</span>
      <span>画幅：${escapeHtml(work.aspect)}</span>
      <span>${doc.slides.length} 页结构</span>
      <span>Claude Code / Codex / Cursor / Gemini CLI</span>
    </div>
    <pre class="work-ai-prompt" id="work-ai-prompt">${escapeHtml(aiRemixPrompt)}</pre>
  </section>`;
  const readingNotes = `<footer class="work-notes">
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
    const copyAiPromptBtn = document.getElementById('copy-work-ai-prompt');
    const aiPromptEl = document.getElementById('work-ai-prompt');
    if (copyAiPromptBtn && aiPromptEl) {
      copyAiPromptBtn.addEventListener('click', async () => {
        const text = aiPromptEl.textContent || '';
        let copied = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            copied = true;
          } catch {}
        }
        if (!copied) {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { copied = document.execCommand('copy'); } catch {}
          ta.remove();
        }
        copyAiPromptBtn.textContent = copied ? '已复制 · 粘贴给你的 AI 工具' : '请手动选中上方指令复制';
        if (copied) {
          setTimeout(() => { copyAiPromptBtn.textContent = '复制 AI 同款指令'; }, 2400);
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

async function writeSourceNotes(
  outDir: string, work: FeaturedNewsWork, notes: NonNullable<FeaturedWork['notes']>, fragments: string[]
) {
  const ranges = new Set(fragments.filter(fragment => /^L\d+-L\d+$/.test(fragment)));
  const highlightRanges = [...ranges].map(range => {
    const [first, last] = range.substring(1).split('-L');
    return `main:has(#${range}:target) .line:nth-child(n+${first}):nth-child(-n+${last})`;
  });
  const lines = notes.markdown.trimEnd().split(/\r?\n/).map((text, i) => {
    const line = 'L' + (i + 1);
    const aliases = [...ranges].filter(range => range.startsWith(line + '-'))
      .map(range => '<span class="range" id="' + range + '"></span>').join('');
    const heading = /^(#{1,6})\s+(.+)$/.exec(text);
    const tag = heading ? 'h' + heading[1]!.length : 'p';
    const body = heading ? heading[2]! : text.replace(/^- /, '• ');
    const content = marked.parseInline(body, { async: false });
    return `<div class="line" id="${line}">${aliases}<a class="number" href="#${line}" aria-label="第 ${i + 1} 行">${i + 1}</a><${tag}>${content}</${tag}></div>`;
  }).join('\n');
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
  ${['.line:target', ...highlightRanges].join(', ')} { background: #d9e9d9; }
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
