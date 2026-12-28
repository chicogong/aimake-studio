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
  return `用 Aimake（如未安装先 npm i -g aimake-studio 并连接 MCP），按《${work.title}》的 ${work.template}（${work.aspect}，${slideCount} 页${formatLabel}）风格，围绕「[你的主题]」生成本地 .deck.md，封面用杂志摄影配图、内页混用数据图表/对比/卡片，导出 HTML、公众号与 PPTX。`;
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
  const aiRemixPromptHtml = escapeHtml(aiRemixPrompt).replace(
    '[你的主题]',
    '<mark class="dock-slot">[你的主题]</mark>'
  );
  const maxWidth = work.aspect === '16:9' ? 1040 : 660;
  const totalSlides = doc.slides.length;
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
      :root {
        --ease-out-quart: cubic-bezier(0.22, 1, 0.36, 1);
      }
      @media screen {
        html {
          background: #f3f2ed !important;
          scroll-behavior: smooth;
          scroll-snap-type: y proximity;
          scroll-padding-top: 64px;
        }
        body {
          background: #f3f2ed !important;
          padding: 0 0 112px !important;
          -webkit-font-smoothing: antialiased;
        }
        #aimake-deck-root {
          zoom: min(var(--reader-scale, 1), ${maxWidth / compiled.manifest.width}) !important;
        }
        #aimake-deck-root .aimake-slide {
          scroll-snap-align: center;
          box-shadow: 0 14px 38px rgba(24, 25, 23, 0.08), 0 1px 2px rgba(24, 25, 23, 0.05) !important;
          transition: transform 280ms var(--ease-out-quart);
        }
      }
      .reading-progress {
        position: fixed;
        inset: 0 0 auto 0;
        height: 2.5px;
        background: #1c1d1a;
        transform-origin: 0 50%;
        transform: scaleX(0);
        z-index: 60;
        pointer-events: none;
      }
      @supports (animation-timeline: scroll()) {
        .reading-progress {
          animation: work-grow-progress linear both;
          animation-timeline: scroll(root block);
        }
        @keyframes work-grow-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      }
      .work-nav, .work-notes, .work-text {
        width: min(calc(100% - 24px), ${maxWidth}px);
        color: #252622;
        font: 15px/1.6 system-ui, -apple-system, "PingFang SC", sans-serif;
        overflow-wrap: anywhere;
      }
      .work-nav {
        position: sticky;
        top: 0;
        z-index: 20;
        background: rgba(243, 242, 237, 0.86);
        backdrop-filter: blur(12px) saturate(140%);
        -webkit-backdrop-filter: blur(12px) saturate(140%);
        display: flex;
        align-items: center;
        gap: clamp(8px, 2vw, 18px);
        margin: 0 auto 12px;
        min-height: 54px;
      }
      .work-nav a, .work-notes a { color: inherit; text-underline-offset: 4px; }
      #aimake-deck-root .footer-bar a { color: inherit; text-underline-offset: .15em; }
      .work-nav a { text-decoration: none; }
      .work-nav .work-brand { margin-right: auto; font-weight: 650; letter-spacing: -0.01em; }
      .work-nav button {
        font: inherit;
        font-size: 14px;
        color: #55574f;
        background: none;
        border: 0;
        cursor: pointer;
        padding: 5px 8px;
        border-radius: 6px;
        user-select: none;
        transition: background-color 150ms ease, color 150ms ease, transform 150ms var(--ease-out-quart);
      }
      .work-nav .remix {
        padding: 6px 14px;
        background: #252622;
        color: #fafaf7;
        border-radius: 999px;
        font-size: 13.5px;
        font-weight: 600;
        user-select: none;
        transition: opacity 150ms ease, transform 150ms var(--ease-out-quart);
      }
      @media (hover: hover) {
        .work-nav button:hover { background: rgba(37, 38, 34, 0.06); color: #1c1d1a; }
        .work-nav .remix:hover { opacity: 0.88; }
      }
      .work-nav button:active, .work-nav .remix:active { transform: scale(0.975); }

      /* Floating Keynote/Art-Magazine Bottom Dock */
      .work-dock-wrap {
        position: fixed;
        left: 50%;
        bottom: max(16px, env(safe-area-inset-bottom));
        transform: translateX(-50%);
        z-index: 45;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        max-width: calc(100vw - 24px);
        font: 14px/1.45 system-ui, -apple-system, "PingFang SC", sans-serif;
      }
      .work-dock-popover {
        width: min(calc(100vw - 24px), 520px);
        padding: 16px 18px;
        border-radius: 16px;
        background: rgba(250, 250, 247, 0.96);
        backdrop-filter: blur(14px) saturate(140%);
        -webkit-backdrop-filter: blur(14px) saturate(140%);
        border: 1px solid rgba(28, 29, 26, 0.12);
        box-shadow: 0 18px 46px rgba(20, 21, 18, 0.16), 0 2px 8px rgba(20, 21, 18, 0.06);
        color: #1c1d1a;
        transform-origin: bottom center;
        opacity: 0;
        transform: translateY(8px) scale(0.95);
        pointer-events: none;
        visibility: hidden;
        transition: opacity 180ms var(--ease-out-quart), transform 200ms var(--ease-out-quart), visibility 180ms;
      }
      .work-dock-popover[data-open="true"] {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
        visibility: visible;
      }
      .work-dock-pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .work-dock-pop-title {
        font-size: 13px;
        font-weight: 650;
        color: #1c1d1a;
      }
      .work-dock-pop-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 10px;
        font-size: 11.5px;
        color: #5b5e55;
      }
      .work-dock-pop-meta span {
        padding: 2px 8px;
        border-radius: 999px;
        background: #ecebe4;
      }
      .work-dock-recipe {
        margin: 0 0 10px;
        padding: 11px 13px;
        border-radius: 10px;
        background: #f3f2ed;
        border: 1px solid #e1e0d7;
        font-size: 13.5px;
        line-height: 1.6;
        color: #252622;
      }
      .dock-slot {
        background: rgba(180, 83, 9, 0.12);
        color: #92400e;
        padding: 1px 6px;
        border-radius: 5px;
        font-weight: 600;
      }
      .work-dock-pop-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 12px;
        color: #62655c;
      }
      .work-dock-pop-foot a {
        color: #1c1d1a;
        font-weight: 600;
        text-decoration: none;
      }
      .work-dock-pop-foot a:hover { text-decoration: underline; }
      .work-dock {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px 6px 10px;
        border-radius: 999px;
        background: rgba(250, 250, 247, 0.88);
        backdrop-filter: blur(14px) saturate(150%);
        -webkit-backdrop-filter: blur(14px) saturate(150%);
        border: 1px solid rgba(28, 29, 26, 0.12);
        box-shadow: 0 10px 30px rgba(20, 21, 18, 0.14), 0 1px 3px rgba(20, 21, 18, 0.06);
      }
      .dock-nav-btn {
        width: 32px;
        height: 32px;
        border-radius: 999px;
        border: 0;
        background: transparent;
        color: #252622;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        user-select: none;
        transition: background-color 150ms ease, transform 150ms var(--ease-out-quart), opacity 150ms ease;
      }
      .dock-nav-btn:disabled { opacity: 0.32; pointer-events: none; }
      .dock-counter {
        min-width: 48px;
        text-align: center;
        font: 600 12.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
        font-variant-numeric: tabular-nums;
        color: #4f524a;
        user-select: none;
      }
      .dock-divider {
        width: 1px;
        height: 18px;
        background: rgba(28, 29, 26, 0.14);
        margin: 0 2px;
      }
      .dock-copy-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-width: 146px;
        height: 34px;
        padding: 0 14px;
        border-radius: 999px;
        border: 1px solid #1c1d1a;
        background: #1c1d1a;
        color: #fafaf7;
        font: 600 13px/1 system-ui, -apple-system, "PingFang SC", sans-serif;
        cursor: pointer;
        user-select: none;
        transition: opacity 150ms ease, transform 150ms var(--ease-out-quart), background-color 180ms ease;
      }
      .dock-copy-btn[data-copied="true"] {
        background: #14532d;
        border-color: #14532d;
      }
      .dock-copy-icons {
        position: relative;
        width: 15px;
        height: 15px;
        flex-shrink: 0;
      }
      .dock-copy-icons svg {
        position: absolute;
        inset: 0;
        transition: opacity 180ms var(--ease-out-quart), transform 180ms var(--ease-out-quart), filter 180ms var(--ease-out-quart);
      }
      .dock-copy-btn .ic-check { opacity: 0; transform: scale(0.7); filter: blur(2px); }
      .dock-copy-btn[data-copied="true"] .ic-copy { opacity: 0; transform: scale(0.7); filter: blur(2px); }
      .dock-copy-btn[data-copied="true"] .ic-check { opacity: 1; transform: scale(1); filter: blur(0); }
      .dock-preview-btn {
        height: 34px;
        padding: 0 11px;
        border-radius: 999px;
        border: 1px solid rgba(28, 29, 26, 0.14);
        background: transparent;
        color: #252622;
        font: 500 12.5px/1 system-ui, -apple-system, "PingFang SC", sans-serif;
        cursor: pointer;
        user-select: none;
        transition: background-color 150ms ease, transform 150ms var(--ease-out-quart);
      }
      @media (hover: hover) {
        .dock-nav-btn:hover, .dock-preview-btn:hover { background: rgba(28, 29, 26, 0.07); }
        .dock-copy-btn:hover { opacity: 0.92; }
      }
      .dock-nav-btn:active, .dock-copy-btn:active, .dock-preview-btn:active { transform: scale(0.97); }
      .dock-nav-btn:focus-visible, .dock-copy-btn:focus-visible, .dock-preview-btn:focus-visible,
      .work-nav button:focus-visible, .work-nav a:focus-visible {
        outline: 2px solid #1c1d1a;
        outline-offset: 2px;
      }
      .work-notes { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 22px 0 12px; }
      .work-text { border-top: 1px solid #c9c9c1; padding-top: 10px; }
      .work-text summary { cursor: pointer; }
      .work-text[open] summary { margin-bottom: 12px; }
      @media (prefers-reduced-motion: reduce) {
        html { scroll-behavior: auto; }
        *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
      }
      @media print {
        .reading-progress, .work-nav, .work-dock-wrap, .work-notes, .work-text { display: none !important; }
      }
    </style>`;
  const nav = `<div class="reading-progress" id="reading-progress" aria-hidden="true"></div>
  <nav class="work-nav" aria-label="作品">
    <a class="work-brand" href="/#works">Aimake Studio</a>
    <button type="button" id="copy-work-link" data-testid="work-copy-link" aria-live="polite" hidden>复制链接</button>
    <a class="remix" data-testid="work-remix-link" href="${escapeHtml(featuredWorkUrl(work))}">做同款 <span aria-hidden="true">↗</span></a>
  </nav>`;
  const readingNotes = `<footer class="work-notes">
    <time datetime="${work.news.publishedAt}">${work.news.publishedAt}</time>
    <a data-testid="work-source-link" href="${escapeHtml(work.news.sourceUrl)}">${escapeHtml(work.news.publisher)} · 发布原文</a>
    <a href="${escapeHtml(work.news.discussionUrl)}">讨论原帖</a>
    ${work.notes ? '<a href="' + escapeHtml(work.notes.url) + '">编辑核验稿</a>' : ''}
  </footer>
  <details class="work-text"><summary>阅读文字版</summary>${textEdition}</details>
  <aside class="work-dock-wrap" aria-label="作品浏览与 AI 复刻工具栏">
    <div class="work-dock-popover" id="work-dock-popover" data-open="false" role="region" aria-label="AI 同款指令预览">
      <div class="work-dock-pop-head">
        <span class="work-dock-pop-title">复制后直接粘贴给 Claude Code / Codex / Grok Build / OpenCode</span>
      </div>
      <div class="work-dock-pop-meta">
        <span>模板：${escapeHtml(work.template)}</span>
        <span>画幅：${escapeHtml(work.aspect)}</span>
        <span>${totalSlides} 页</span>
      </div>
      <p class="work-dock-recipe" id="work-ai-prompt" data-raw-prompt="${escapeHtml(aiRemixPrompt)}">${aiRemixPromptHtml}</p>
      <div class="work-dock-pop-foot">
        <span>快捷键：← / → 或 J / K 翻页</span>
        <a href="/#cli">查看 AI 工具搭配 ↗</a>
      </div>
    </div>
    <div class="work-dock">
      <button type="button" class="dock-nav-btn" id="dock-prev" aria-label="上一页" title="上一页 (← / K)">‹</button>
      <span class="dock-counter" id="dock-counter" aria-live="polite">01 / ${String(totalSlides).padStart(2, '0')}</span>
      <button type="button" class="dock-nav-btn" id="dock-next" aria-label="下一页" title="下一页 (→ / J)">›</button>
      <span class="dock-divider" aria-hidden="true"></span>
      <button type="button" class="dock-copy-btn" id="copy-work-ai-prompt" aria-live="polite">
        <span class="dock-copy-icons" aria-hidden="true">
          <svg class="ic-copy" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/></svg>
          <svg class="ic-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>
        </span>
        <span class="dock-copy-label">复制 AI 同款指令</span>
      </button>
      <button type="button" class="dock-preview-btn" id="toggle-ai-prompt" aria-expanded="false" aria-controls="work-dock-popover">指令 ▴</button>
    </div>
  </aside>
  <script>
    window.addEventListener('DOMContentLoaded', () => {
      const slides = [...document.querySelectorAll('#aimake-deck-root .aimake-slide')];
      for (const ref of ${JSON.stringify(sourceRefs).replace(/</g, '\\u003c')}) {
        const source = slides[ref.index]?.querySelector('.footer-bar > span');
        if (!source) continue;
        const link = document.createElement('a');
        link.href = ref.href;
        link.textContent = ref.label;
        source.replaceChildren(link);
      }

      // Active slide tracking + smooth keyboard / dock flipping
      const counter = document.getElementById('dock-counter');
      const prevBtn = document.getElementById('dock-prev');
      const nextBtn = document.getElementById('dock-next');
      let current = 0;
      const updateNav = (idx) => {
        current = Math.max(0, Math.min(slides.length - 1, idx));
        if (counter) counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
        if (prevBtn) prevBtn.disabled = current <= 0;
        if (nextBtn) nextBtn.disabled = current >= slides.length - 1;
      };
      const jumpTo = (idx) => {
        const clamped = Math.max(0, Math.min(slides.length - 1, idx));
        slides[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        updateNav(clamped);
      };
      if (slides.length && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          for (const e of entries) {
            if (e.isIntersecting) updateNav(slides.indexOf(e.target));
          }
        }, { threshold: 0.5 });
        slides.forEach((s) => io.observe(s));
      }
      updateNav(0);
      prevBtn?.addEventListener('click', () => jumpTo(current - 1));
      nextBtn?.addEventListener('click', () => jumpTo(current + 1));
      window.addEventListener('keydown', (e) => {
        if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return;
        if (['ArrowRight', 'ArrowDown', 'j', 'J'].includes(e.key)) {
          e.preventDefault();
          jumpTo(current + 1);
        } else if (['ArrowLeft', 'ArrowUp', 'k', 'K'].includes(e.key)) {
          e.preventDefault();
          jumpTo(current - 1);
        } else if (e.key === 'Escape') {
          popover?.setAttribute('data-open', 'false');
          toggleBtn?.setAttribute('aria-expanded', 'false');
        }
      });

      // Fallback reading progress bar if CSS animation-timeline is unavailable
      const progressBar = document.getElementById('reading-progress');
      if (progressBar && !CSS.supports('animation-timeline', 'scroll()')) {
        let ticking = false;
        window.addEventListener('scroll', () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(() => {
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            progressBar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / maxScroll)).toFixed(4) + ')';
            ticking = false;
          });
        }, { passive: true });
      }

      // Popover toggle & inline checkmark morph copy
      const popover = document.getElementById('work-dock-popover');
      const toggleBtn = document.getElementById('toggle-ai-prompt');
      toggleBtn?.addEventListener('click', () => {
        const nextOpen = popover?.getAttribute('data-open') !== 'true';
        popover?.setAttribute('data-open', String(nextOpen));
        toggleBtn.setAttribute('aria-expanded', String(nextOpen));
      });
      document.addEventListener('click', (e) => {
        if (popover?.getAttribute('data-open') !== 'true') return;
        if (!e.target?.closest?.('.work-dock-wrap')) {
          popover.setAttribute('data-open', 'false');
          toggleBtn?.setAttribute('aria-expanded', 'false');
        }
      });

      const copyAiPromptBtn = document.getElementById('copy-work-ai-prompt');
      const copyLabel = copyAiPromptBtn?.querySelector('.dock-copy-label');
      const aiPromptEl = document.getElementById('work-ai-prompt');
      if (copyAiPromptBtn && aiPromptEl) {
        let timer = 0;
        copyAiPromptBtn.addEventListener('click', async () => {
          const text = aiPromptEl.getAttribute('data-raw-prompt') || aiPromptEl.textContent || '';
          let copied = false;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            try { await navigator.clipboard.writeText(text); copied = true; } catch {}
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
          if (copied) {
            copyAiPromptBtn.dataset.copied = 'true';
            if (copyLabel) copyLabel.textContent = '已复制 · 去粘贴给 AI';
            clearTimeout(timer);
            timer = setTimeout(() => {
              delete copyAiPromptBtn.dataset.copied;
              if (copyLabel) copyLabel.textContent = '复制 AI 同款指令';
            }, 2000);
          } else {
            popover?.setAttribute('data-open', 'true');
            toggleBtn?.setAttribute('aria-expanded', 'true');
          }
        });
      }
    });
    const copyWorkLink = document.getElementById('copy-work-link');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      copyWorkLink.hidden = false;
      copyWorkLink.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(location.origin + location.pathname);
          copyWorkLink.textContent = '已复制';
          setTimeout(() => { copyWorkLink.textContent = '复制链接'; }, 1800);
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
  const title = escapeHtml(work.title) + ' · 编辑核验稿 · Aimake Studio';
  const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${escapeHtml(work.description.zh)}"><link rel="canonical" href="https://aimake.cc${escapeHtml(notes.url)}">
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
<nav aria-label="核验稿"><a data-testid="work-notes-back-link" href="${escapeHtml(route)}">← ${escapeHtml(work.title)}</a><a href="fact-check.md" download>下载原稿</a></nav>
<main aria-label="编辑核验稿">${lines}</main></body></html>`;
  const dir = path.join(outDir, notes.url);
  await fs.mkdir(dir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(dir, 'index.html'), html, 'utf8'),
    fs.writeFile(path.join(dir, 'fact-check.md'), notes.markdown, 'utf8'),
  ]);
}
