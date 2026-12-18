export function buildPlaygroundRenderScript(): string {
  return `    function renderNativeSlideHtml(slide, idx, total, tpl, aspect, fm, animate, photoEssay) {
      const isWide = aspect === '16:9';
      const isCover = idx === 0 || slide.layout === 'cover';
      const titlePx = autoTitleFontSize(slide.title, isCover, isWide);
      const hiddenStyle = (viewMode === 'single' && idx !== currentSlideIdx) ? ' style="display:none;"' : '';
      const supportsBackdrop = Boolean(tpl.css && tpl.css.includes('.photo-background'));
      const photoBackground = supportsBackdrop && isCover && slide.image && slide.imagePlacement === 'background';
      const intro = animate && viewMode === 'single' && idx === currentSlideIdx;
      const photo = slide.image ? '<img src="' + esc(slide.image.url) + '" alt="' + esc(slide.image.alt) +
        '"' + (photoBackground ? ' class="cover-backdrop"' : '') + '>' : '';
      const isDarkSlide = fm.theme === 'dark' || (fm.theme !== 'light' && /dark|neon|midnight|cyber|obsidian|terminal|cinema/i.test(tpl.id));

      const topParagraphs = photoEssay ? slide.bodyParagraphs : (slide.leadParagraphs || slide.bodyParagraphs);
      const bottomParagraphs = photoEssay ? [] : (slide.trailingParagraphs || []);

      let bodyHtml = topParagraphs.map(text =>
        '<p class="slide-subtitle anim-item">' + formatInline(text) + '</p>').join('');

      if (slide.diagram) {
        bodyHtml += '<div class="aimake-diagram-box">' + renderClientMermaidSvg(slide.diagram.code) + '</div>';
      }

      if (photo && !photoBackground) {
        bodyHtml += '<figure class="pg-slide-figure">' + photo + '</figure>';
      }

      if (slide.table) {
        const header = slide.table.head.map(cell => '<th scope="col">' + formatInline(cell) + '</th>').join('');
        const rows = slide.table.rows.map(row => '<tr>' + slide.table.head.map((_, col) =>
          '<td>' + formatInline(row[col]) + '</td>').join('') + '</tr>').join('');
        bodyHtml += '<div class="pg-slide-table-wrap anim-item"><table class="pg-slide-table"><thead><tr>' + header + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      }

      if (slide.metrics && slide.metrics.length > 0) {
        bodyHtml += '<div class="metrics-grid aimake-metrics-grid">' +
          slide.metrics.map(m =>
            '<div class="metric-card anim-item">' +
              '<div class="metric-label">' + esc(m.label) + '</div>' +
              '<div class="metric-val"><span>' + esc(m.value) + '</span>' +
              (m.delta ? '<span class="metric-delta">' + esc(m.delta) + '</span>' : '') +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>';
      }

      if (slide.charts && slide.charts.length > 0) {
        const chartBoxes = slide.charts.map(c =>
          '<div class="aimake-chart-box anim-item">' + renderClientChartSvg(c, isDarkSlide) + '</div>'
        ).join('');
        bodyHtml += slide.charts.length > 1
          ? '<div class="aimake-chart-grid" style="--chart-columns:' + Math.min(slide.charts.length, isWide ? 2 : 1) + ';">' + chartBoxes + '</div>'
          : chartBoxes;
      }

      if (slide.steps && slide.steps.length > 0) {
        bodyHtml += '<div class="aimake-steps-box">' +
          slide.steps.map(s =>
            '<div class="aimake-step-item anim-item">' +
              '<div class="aimake-step-badge">' + esc(s.step) + '</div>' +
              '<div class="aimake-step-body">' +
                '<div class="aimake-step-title">' + formatInline(s.title) + '</div>' +
                (s.desc ? '<div class="aimake-step-desc">' + formatInline(s.desc) + '</div>' : '') +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>';
      }

      if (slide.timeline && slide.timeline.length > 0) {
        bodyHtml += '<div class="aimake-timeline-box">' +
          slide.timeline.map(t =>
            '<div class="aimake-timeline-item anim-item">' +
              '<div class="aimake-timeline-marker"></div>' +
              '<div class="aimake-timeline-time">' + esc(t.time) + '</div>' +
              '<div class="aimake-timeline-event">' + formatInline(t.event) + '</div>' +
              (t.detail ? '<div class="aimake-timeline-detail">' + formatInline(t.detail) + '</div>' : '') +
            '</div>'
          ).join('') +
        '</div>';
      }

      if (slide.grid && slide.grid.length > 0) {
        bodyHtml += '<div class="aimake-grid-box">' +
          slide.grid.map(g =>
            '<div class="aimake-grid-card anim-item">' +
              '<div class="aimake-grid-head">' +
                '<span class="aimake-grid-title">' + formatInline(g.title) + '</span>' +
                (g.tag ? '<span class="aimake-grid-tag">' + esc(g.tag) + '</span>' : '') +
              '</div>' +
              '<div class="aimake-grid-content">' + formatInline(g.content) + '</div>' +
            '</div>'
          ).join('') +
        '</div>';
      }

      if (slide.comparison) {
        bodyHtml += '<div class="compare-grid">' +
          '<div class="compare-col anim-item"><h3>' + esc(slide.comparison.leftTitle) + '</h3>' +
            slide.comparison.leftItems.map(it => '<p>• ' + formatInline(it) + '</p>').join('') +
          '</div>' +
          '<div class="compare-col highlight anim-item"><h3>' + esc(slide.comparison.rightTitle) + '</h3>' +
            slide.comparison.rightItems.map(it => '<p>✓ ' + formatInline(it) + '</p>').join('') +
          '</div>' +
        '</div>';
      }

      if (slide.bullets && slide.bullets.length > 0) {
        const useGrid = (isWide && slide.bullets.length >= 4) || slide.layout === 'quad';
        bodyHtml += '<ul class="bullet-list aimake-bullets' + (useGrid ? ' grid-2col' : '') + '">' +
          slide.bullets.map((b, bIdx) =>
            '<li class="anim-item"><span class="bullet-dot">' + String(bIdx + 1).padStart(2, '0') + '</span>' +
            '<span>' + formatInline(b) + '</span></li>'
          ).join('') +
        '</ul>';
      }

      if (slide.code) {
        bodyHtml += '<pre class="code-box anim-item"><code>' + esc(slide.code.code) + '</code></pre>';
      }

      if (bottomParagraphs.length > 0) {
        bodyHtml += bottomParagraphs.map(text =>
          '<p class="slide-subtitle anim-item">' + formatInline(text) + '</p>').join('');
      }

      if (slide.quote) {
        bodyHtml += '<div class="quote-box anim-item"><div>“' + formatInline(slide.quote.text) + '”</div>' +
          (slide.quote.author ? '<div class="quote-author">— ' + esc(slide.quote.author) + '</div>' : '') +
        '</div>';
      }

      const citation = readerCitation(slide.cite, slide.citeLabel, fm.locale);
      const citeLabel = citation ? readerCitationElement(citation).outerHTML : esc(fm.author || 'Aimake Studio');
      const wmLabel = 'Made with Aimake.cc · #' + esc(tpl.id);
      const slideNum = String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      const progressScale = ((idx + 1) / Math.max(1, total)).toFixed(3);

      const markup = '<section class="aimake-slide layout-' + esc(slide.layout || 'bullets') +
        (photoBackground ? ' photo-background' : '') + (intro ? ' pg-enter' : '') +
        '" id="slide-' + idx + '" data-slide-idx="' + idx + '"' + hiddenStyle + '>' +
        (photoBackground ? photo : '') +
        '<div class="progress-track" style="transform:scaleX(' + progressScale + ');"></div>' +
        '<div class="top-bar">' +
          '<span class="eyebrow">' + esc(slide.eyebrow || (tpl.category || 'DECK').toUpperCase()) + '</span>' +
          '<span class="page-index">' + slideNum + '</span>' +
        '</div>' +
        '<div class="content-zone">' +
          '<h1 class="slide-title aimake-title anim-item" data-base-px="' + titlePx + '" style="font-size:' + titlePx + 'px;">' + formatInline(slide.title) + '</h1>' +
          (slide.subtitle ? '<p class="slide-subtitle anim-item">' + formatInline(slide.subtitle) + '</p>' : '') +
          bodyHtml +
        '</div>' +
        '<div class="footer-bar">' +
          '<span>' + citeLabel + '</span>' +
          (fm.watermark === 'false' ? '' : '<span>' + wmLabel + '</span>') +
        '</div>' +
      '</section>';
      if (!photoEssay) return markup;
      const fragment = document.createElement('template');
      fragment.innerHTML = markup;
      const section = fragment.content.firstElementChild;
      composePhotoEssayPage(section, slide.image?.url, slide.image?.alt, slide.imagePlacement);
      return section.outerHTML;
    }

    let compileTimeout = null;
    let previewOutput;
    function scheduleCompile() {
      if (compileTimeout) clearTimeout(compileTimeout);
      compileTimeout = setTimeout(compileNow, 80);
    }

    function compileNow(animate = false) {
      const raw = elInput.value;
      updateGutter();

      const parsed = parseClientMarkdown(raw);
      totalSlides = Math.max(1, parsed.slides.length);
      currentSlideIdx = Math.max(0, Math.min(totalSlides - 1, currentSlideIdx));
      syncPageActions();
      rememberDraft();

      const tplId = TEMPLATE_MAP.has(parsed.fm.template) ? parsed.fm.template : 'apple-bento-launch';
      const tpl = TEMPLATE_MAP.get(tplId);
      elTemplate.value = tplId;

      const sourceAspect = allowedAspects.includes(parsed.fm.aspect) ? parsed.fm.aspect : 'auto';
      const aspect = sourceAspect === 'auto' ? tpl.aspect : sourceAspect;
      elAspect.value = sourceAspect;
      const locale = Array.from(elLocale.options).some(option => option.value === parsed.fm.locale)
        ? parsed.fm.locale : 'zh-CN';
      elLocale.value = locale;

      const curTitle = parsed.fm.title || parsed.slides[0]?.title || '未命名作品';
      if (elStageStatusName) elStageStatusName.textContent = curTitle;

      const sourceCount = parsed.slides.filter(slide => slide.cite).length;
      sourceToggle.hidden = sourceCount === 0;
      sourceToggle.textContent = '来源 (' + sourceCount + ')';

      const isWide = aspect === '16:9';
      const nativeDims = {
        '16:9': { w: 1920, h: 1080 },
        '3:4': { w: 1080, h: 1440 },
        '9:16': { w: 1080, h: 1920 },
        '4:5': { w: 1080, h: 1350 },
        '1:1': { w: 1080, h: 1080 }
      };
      const dim = nativeDims[aspect] || { w: 1920, h: 1080 };

      const photoEssay = isPhotoEssay(parsed.fm.edition, tpl.id, aspect);
      const slides = parsed.slides.map((s, idx) => renderNativeSlideHtml(s, idx, totalSlides, tpl, aspect, parsed.fm, animate, photoEssay));
      const slidesHtml = slides.join('') ||
        '<section class="aimake-slide"><div class="content-zone"><h1 class="slide-title">写下第一张卡片的标题</h1></div></section>';

      const slideTheme = ['light', 'dark'].includes(parsed.fm.theme) ? parsed.fm.theme : 'template';

      const stageScript = '<script>' +
        'var NATIVE_W = ' + dim.w + '; var NATIVE_H = ' + dim.h + '; var VIEW_MODE = "' + viewMode + '"; var USER_ZOOM = ' + (typeof userZoomScale === 'number' ? userZoomScale : '"auto"') + ';' +
        'function fitPgStage() {' +
        '  var root = document.getElementById("aimake-deck-root");' +
        '  if (!root) return;' +
        '  var vw = document.documentElement.clientWidth || window.innerWidth;' +
        '  var vh = document.documentElement.clientHeight || window.innerHeight;' +
        '  if (vw < 40 || vh < 40) return;' +
        '  var padX = vw < 520 ? 20 : 40;' +
        '  var padY = vw < 520 ? 20 : 36;' +
        '  var autoScale = VIEW_MODE === "single"' +
        '    ? Math.min(1, (vw - padX) / NATIVE_W, (vh - padY) / NATIVE_H)' +
        '    : Math.min(0.68, (vw - padX) / NATIVE_W);' +
        '  var appliedScale = USER_ZOOM === "auto" ? autoScale : USER_ZOOM;' +
        '  root.style.zoom = String(Math.max(0.05, appliedScale).toFixed(4));' +
        '}' +
        'function autoFitPgSlides() {' +
        '  var slides = document.querySelectorAll(".aimake-slide:not(.photo-essay)");' +
        '  for (var i = 0; i < slides.length; i++) {' +
        '    var sl = slides[i];' +
        '    if (sl.style.display === "none" || sl.offsetHeight === 0) continue;' +
        '    var zone = sl.querySelector(".content-zone");' +
        '    if (!zone) continue;' +
        '    var titleEl = sl.querySelector("h1.slide-title");' +
        '    var basePx = titleEl ? parseFloat(titleEl.dataset.basePx || "46") : 46;' +
        '    var scale = 1.0;' +
        '    sl.style.setProperty("--content-scale", "1");' +
        '    if (titleEl) titleEl.style.fontSize = Math.round(basePx) + "px";' +
        '    while (zone.scrollHeight > zone.clientHeight + 2 && scale > 0.64) {' +
        '      scale = Number((scale - 0.04).toFixed(2));' +
        '      sl.style.setProperty("--content-scale", String(scale));' +
        '      if (titleEl) titleEl.style.fontSize = Math.round(basePx * scale) + "px";' +
        '    }' +
        '  }' +
        '}' +
        'window.fitPgStage = fitPgStage;' +
        'window.autoFitPgSlides = autoFitPgSlides;' +
        'window.addEventListener("resize", fitPgStage);' +
        'window.addEventListener("DOMContentLoaded", function() { fitPgStage(); autoFitPgSlides(); });' +
        'window.addEventListener("message", function(ev) {' +
        '  if (ev.data && ev.data.type === "aimake:pg-zoom") {' +
        '    USER_ZOOM = ev.data.zoom; fitPgStage();' +
        '  }' +
        '});' +
        'fitPgStage(); autoFitPgSlides(); setTimeout(function() { fitPgStage(); autoFitPgSlides(); }, 40);' +
        '<' + '/script>';

      const frameStyles = tpl.css +
        '\\nhtml { width:100%; height:100%; margin:0; padding:0; }\\n' +
        'body { width:100%; margin:0; padding:' + (viewMode === 'single' ? '0' : '24px 0 48px') + '; min-height:100vh; height:' + (viewMode === 'single' ? '100vh' : 'auto') + '; background:transparent !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:' + (viewMode === 'single' ? 'center' : 'flex-start') + ' !important; box-sizing:border-box; overflow:' + (viewMode === 'single' ? 'hidden' : 'auto') + '; }\\n' +
        '#aimake-deck-root { display:flex !important; flex-direction:column !important; gap:40px !important; align-items:center !important; }\\n' +
        '.aimake-slide { width:' + dim.w + 'px !important; height:' + dim.h + 'px !important; flex-shrink:0; }\\n' +
        '@media screen and (prefers-reduced-motion: no-preference) { .pg-preview .pg-enter .slide-title { animation: pg-heading-in 240ms ease-out; } .pg-preview .pg-enter .cover-backdrop { animation: pg-photo-settle 650ms ease-out; } }\\n' +
        '@keyframes pg-heading-in { from { transform:translateY(12px); opacity:0.65; } } @keyframes pg-photo-settle { from { transform:scale(1.035); } }\\n' +
        (photoEssay ? PHOTO_ESSAY_CSS :
        '/* Metric KPI cards, rich blocks, and scale-aware typography */\\n' +
        '.content-zone { flex: 1 !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; gap: calc(24px * var(--content-scale, 1)) !important; min-height: 0 !important; overflow: hidden !important; margin-top: 12px !important; }\\n' +
        'h1.slide-title { text-wrap: balance; }\\n' +
        '.aimake-slide.photo-background h1.slide-title { border-bottom: none !important; padding-bottom: 0 !important; }\\n' +
        '.aimake-slide.photo-background .eyebrow { background: transparent !important; border-left: none !important; padding: 0 !important; color: rgba(248, 245, 239, 0.92) !important; }\\n' +
        '.aimake-slide.photo-background .page-index { background: transparent !important; padding: 0 !important; color: rgba(248, 245, 239, 0.86) !important; }\\n' +
        '.pg-slide-figure { margin:0; width:100%; min-height:0; flex:1; overflow:hidden; }\\n' +
        '.pg-slide-figure img { display:block; width:100%; height:100%; object-fit:contain; }\\n' +
        '.pg-slide-table-wrap { width:100%; max-width:100%; overflow:hidden; border:var(--bw, 1px) solid var(--border); border-radius:var(--radius, 10px); background:var(--surface); box-shadow:var(--card-shadow, 0 6px 20px rgba(0,0,0,0.05)); flex-shrink:0; }\\n' +
        '.pg-slide-table { width:100%; max-width:100%; border-collapse:collapse; table-layout:auto; font-size:calc(' + (isWide ? '22px' : '24px') + ' * var(--content-scale, 1)); line-height:1.52; color:var(--ink); background:transparent; }\\n' +
        '.pg-slide-table th, .pg-slide-table td { border-bottom:1px solid var(--border); padding:calc(' + (isWide ? '16px' : '18px') + ' * var(--content-scale, 1)) calc(' + (isWide ? '22px' : '20px') + ' * var(--content-scale, 1)); text-align:start; vertical-align:top; overflow-wrap:anywhere; text-wrap:pretty; }\\n' +
        '.pg-slide-table thead th { font-weight:700; color:var(--accent); background:var(--accent-soft, rgba(127,127,127,0.08)); border-bottom:1.5px solid var(--border); vertical-align:middle; line-height:1.38; }\\n' +
        '.pg-slide-table tbody tr:last-child td { border-bottom:none; }\\n' +
        '.pg-slide-table th:first-child, .pg-slide-table td:first-child { white-space:nowrap; width:1%; font-weight:600; color:var(--ink); padding-inline-end:' + (isWide ? '28px' : '24px') + '; }\\n' +
        '.pg-slide-table thead th:first-child { color:var(--accent); }\\n' +
        '.pg-slide-table th + th, .pg-slide-table td + td { border-inline-start:1px solid color-mix(in srgb, var(--border) 60%, transparent); }\\n' +
        '.pg-slide-table-wrap + .bullet-list { gap:calc(14px * var(--content-scale, 1)) !important; }\\n' +
        '.pg-slide-table-wrap + .bullet-list li { padding:calc(' + (isWide ? '16px' : '18px') + ' * var(--content-scale, 1)) calc(22px * var(--content-scale, 1)) !important; font-size:calc(' + (isWide ? '21px' : '23px') + ' * var(--content-scale, 1)) !important; line-height:1.5 !important; }\\n' +
        '.aimake-chart-box { padding:calc(16px * var(--content-scale, 1)) calc(20px * var(--content-scale, 1)); border-radius:var(--radius, 12px); background:var(--surface); border:var(--bw, 1px) solid var(--border); box-shadow:var(--card-shadow, 0 6px 20px rgba(0,0,0,0.05)); display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0; }\\n' +
        '.aimake-chart-svg { width:100%; max-height:calc(420px * var(--content-scale, 1)); height:auto; display:block; }\\n' +
        '.aimake-chart-grid { display:grid; grid-template-columns:repeat(var(--chart-columns, 2), minmax(0, 1fr)); gap:16px; width:100%; }\\n' +
        '.aimake-steps-box { display:flex; flex-direction:column; gap:calc(16px * var(--content-scale, 1)); width:100%; }\\n' +
        '.aimake-step-item { display:flex; align-items:flex-start; gap:18px; padding:calc(20px * var(--content-scale, 1)) calc(24px * var(--content-scale, 1)); border-radius:var(--radius, 12px); background:var(--surface); border:var(--bw, 1px) solid var(--border); box-shadow:var(--card-shadow, 0 6px 20px rgba(0,0,0,0.05)); }\\n' +
        '.aimake-step-badge { background:var(--accent); color:#ffffff; font-family:var(--mono); font-size:calc(18px * var(--content-scale, 1)); font-weight:700; width:calc(38px * var(--content-scale, 1)); height:calc(38px * var(--content-scale, 1)); border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:2px; }\\n' +
        '.aimake-step-body { flex:1; min-width:0; }\\n' +
        '.aimake-step-title { font-size:calc(24px * var(--content-scale, 1)); font-weight:700; line-height:1.35; color:var(--ink); }\\n' +
        '.aimake-step-desc { font-size:calc(20px * var(--content-scale, 1)); line-height:1.52; color:var(--muted); margin-top:6px; }\\n' +
        '.aimake-timeline-box { position:relative; padding-left:34px; border-left:3px solid var(--accent); display:flex; flex-direction:column; gap:calc(20px * var(--content-scale, 1)); width:100%; }\\n' +
        '.aimake-timeline-item { position:relative; padding:calc(18px * var(--content-scale, 1)) calc(22px * var(--content-scale, 1)); border-radius:var(--radius, 12px); background:var(--surface); border:var(--bw, 1px) solid var(--border); box-shadow:var(--card-shadow, 0 6px 20px rgba(0,0,0,0.05)); }\\n' +
        '.aimake-timeline-marker { position:absolute; left:-43px; top:24px; width:14px; height:14px; border-radius:50%; background:var(--accent); border:3px solid var(--bg); }\\n' +
        '.aimake-timeline-time { font-family:var(--mono); font-size:calc(17px * var(--content-scale, 1)); font-weight:700; letter-spacing:0.04em; color:var(--accent); margin-bottom:4px; }\\n' +
        '.aimake-timeline-event { font-size:calc(24px * var(--content-scale, 1)); font-weight:700; line-height:1.32; color:var(--ink); }\\n' +
        '.aimake-timeline-detail { font-size:calc(20px * var(--content-scale, 1)); line-height:1.52; color:var(--muted); margin-top:6px; }\\n' +
        '.aimake-grid-box { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:calc(18px * var(--content-scale, 1)); width:100%; }\\n' +
        '.aimake-grid-card { padding:calc(22px * var(--content-scale, 1)) calc(24px * var(--content-scale, 1)); border-radius:var(--radius, 12px); background:var(--surface); border:var(--bw, 1px) solid var(--border); box-shadow:var(--card-shadow, 0 6px 20px rgba(0,0,0,0.05)); display:flex; flex-direction:column; gap:10px; min-width:0; }\\n' +
        '.aimake-grid-head { display:flex; align-items:center; justify-content:space-between; gap:10px; }\\n' +
        '.aimake-grid-title { font-size:calc(23px * var(--content-scale, 1)); font-weight:700; line-height:1.3; color:var(--ink); }\\n' +
        '.aimake-grid-tag { font-size:calc(15px * var(--content-scale, 1)); font-weight:600; padding:3px 10px; border-radius:999px; background:var(--accent-soft, rgba(59,130,246,0.12)); color:var(--accent); flex-shrink:0; }\\n' +
        '.aimake-grid-content { font-size:calc(19px * var(--content-scale, 1)); color:var(--muted); line-height:1.52; }\\n' +
        '.quote-box { font-size:calc(' + (isWide ? '22px' : '24px') + ' * var(--content-scale, 1)) !important; line-height:1.58 !important; padding:calc(' + (isWide ? '20px' : '22px') + ' * var(--content-scale, 1)) calc(26px * var(--content-scale, 1)) !important; font-style:italic; flex-shrink:0; }\\n' +
        '.quote-box .quote-author { margin-top:8px; font-size:calc(' + (isWide ? '17px' : '18px') + ' * var(--content-scale, 1)); font-style:normal; color:var(--muted); }\\n' +
        '.code-box { margin:0; padding:calc(18px * var(--content-scale, 1)) calc(22px * var(--content-scale, 1)); border-radius:12px; background:var(--code-bg, #0b0f19); color:var(--code-ink, #e2e8f0); border:1px solid var(--code-border, #263147); font-family:var(--mono); font-size:calc(19px * var(--content-scale, 1)); line-height:1.52; overflow:auto; flex-shrink:0; }\\n' +
        '.aimake-metrics-grid { display: grid !important; gap: calc(22px * var(--content-scale, 1)) !important; margin-top: 8px !important; }\\n' +
        '.aimake-metrics-grid:has(.metric-card:nth-child(4)) { grid-template-columns: 1fr 1fr !important; }\\n' +
        '.aimake-metrics-grid:has(.metric-card:nth-child(3)):not(:has(.metric-card:nth-child(4))) { grid-template-columns: repeat(3, 1fr) !important; }\\n' +
        '.aimake-metrics-grid:not(:has(.metric-card:nth-child(3))) { grid-template-columns: 1fr 1fr !important; }\\n' +
        '.metric-card { min-width: 0 !important; overflow: hidden !important; display: flex !important; flex-direction: column !important; justify-content: center !important; gap: calc(14px * var(--content-scale, 1)) !important; padding: calc(' + (isWide ? '32px' : '26px') + ' * var(--content-scale, 1)) calc(' + (isWide ? '38px' : '30px') + ' * var(--content-scale, 1)) !important; border-radius: var(--radius, 24px) !important; background: var(--surface) !important; border: var(--bw, 1px) solid var(--border) !important; box-shadow: var(--card-shadow, 0 8px 24px rgba(0,0,0,0.06)) !important; }\\n' +
        '.metric-label { font-size: calc(' + (isWide ? '22px' : '19px') + ' * var(--content-scale, 1)) !important; font-weight: 600 !important; color: var(--muted) !important; white-space: nowrap !important; text-wrap: balance !important; word-break: keep-all !important; overflow: hidden !important; text-overflow: ellipsis !important; margin: 0 !important; }\\n' +
        '.metric-val { font-family: var(--mono) !important; white-space: nowrap !important; flex-wrap: nowrap !important; display: flex !important; align-items: baseline !important; gap: 12px !important; font-size: calc(' + (isWide ? '54px' : '44px') + ' * var(--content-scale, 1)) !important; font-weight: 800 !important; color: var(--accent) !important; font-variant-numeric: tabular-nums !important; margin: 0 !important; }\\n' +
        '.metric-val > span { white-space: nowrap !important; }\\n' +
        '.metric-delta { font-family: var(--mono) !important; white-space: nowrap !important; font-size: calc(' + (isWide ? '18px' : '16px') + ' * var(--content-scale, 1)) !important; font-weight: 600 !important; padding: 4px 12px !important; border-radius: 999px !important; background: var(--accent-soft, rgba(0, 113, 227, 0.12)) !important; color: var(--accent) !important; flex-shrink: 0 !important; }\\n' +
        '.compare-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: calc(20px * var(--content-scale, 1)) !important; margin-top: 8px !important; }\\n' +
        '.compare-col { padding: calc(24px * var(--content-scale, 1)) calc(26px * var(--content-scale, 1)) !important; border-radius: var(--radius, 20px) !important; border: var(--bw, 1px) solid var(--border) !important; background: var(--surface) !important; display: flex !important; flex-direction: column !important; gap: calc(14px * var(--content-scale, 1)) !important; }\\n' +
        '.compare-col h3 { margin: 0 !important; font-size: calc(25px * var(--content-scale, 1)) !important; font-weight: 700 !important; color: var(--accent) !important; }\\n' +
        '.compare-col p { margin: 0 !important; font-size: calc(' + (isWide ? '21px' : '22px') + ' * var(--content-scale, 1)) !important; line-height: 1.55 !important; color: var(--muted) !important; }\\n' +
        '.compare-col.highlight { border-color: var(--accent) !important; background: var(--accent-soft, rgba(0, 113, 227, 0.06)) !important; }\\n' +
        '.compare-col.highlight p { color: var(--ink) !important; }\\n') +
        '@media print { @page { size:' + (dim.w / 96) + 'in ' + (dim.h / 96) + 'in; margin:0; } body { background:#fff !important; padding:0 !important; height:auto !important; overflow:visible !important; } #aimake-deck-root { zoom:1 !important; gap:0 !important; } .aimake-slide { display:flex !important; break-after:page; box-shadow:none !important; print-color-adjust:exact; } }\\n';
      previewOutput = { dim, frameStyles, slides, locale, slideTheme };
      const frameKey = [tpl.id, locale, slideTheme, aspect, viewMode, photoEssay ? '1' : '0', typeof userZoomScale === 'number' ? userZoomScale : 'auto'].join('|');
      const existingDoc = elFrame.contentDocument;
      const existingRoot = existingDoc && existingDoc.getElementById('aimake-deck-root');
      if (existingRoot && existingRoot.dataset.frameKey === frameKey) {
        const prevImgs = new Map();
        existingRoot.querySelectorAll('img[src]').forEach(img => {
          const src = img.getAttribute('src');
          if (src && img.complete && img.naturalWidth > 0 && !prevImgs.has(src)) {
            prevImgs.set(src, img);
          }
        });
        const temp = existingDoc.createElement('div');
        temp.innerHTML = slidesHtml;
        temp.querySelectorAll('img[src]').forEach(newImg => {
          const src = newImg.getAttribute('src');
          const cached = src && prevImgs.get(src);
          if (cached && cached.className === newImg.className && cached.getAttribute('style') === newImg.getAttribute('style')) {
            const nextAlt = newImg.getAttribute('alt');
            if (nextAlt === null) cached.removeAttribute('alt');
            else cached.setAttribute('alt', nextAlt);
            prevImgs.delete(src);
            newImg.replaceWith(cached);
          }
        });
        existingRoot.replaceChildren(...Array.from(temp.childNodes));
        if (typeof elFrame.contentWindow?.fitPgStage === 'function') {
          elFrame.contentWindow.fitPgStage();
        }
        if (typeof elFrame.contentWindow?.autoFitPgSlides === 'function') {
          elFrame.contentWindow.autoFitPgSlides();
        }
      } else {
        const fullHtml = '<!DOCTYPE html><html lang="' + locale + '" data-theme="' + slideTheme + '"><head><meta charset="utf-8"/><style>' + frameStyles +
          'html { background: transparent !important; color-scheme: normal; }</style></head><body class="pg-preview" data-width="' + dim.w + '" data-height="' + dim.h + '"><div id="aimake-deck-root" data-frame-key="' + esc(frameKey) + '">' + slidesHtml + '</div>' + stageScript + '</body></html>';
        elFrame.srcdoc = fullHtml;
      }
      elCharCount.textContent = raw.length + ' 字符 · ' + totalSlides + ' 页 · 模板: ' + tpl.id;
      const ind = document.getElementById('pg-slide-indicator');
      if (ind) {
        ind.textContent = String(currentSlideIdx + 1).padStart(2, '0') + ' / ' + String(totalSlides).padStart(2, '0');
      }
      renderCardSlidePills();
      if (!isApplyingFromCard) {
        syncCardFormFromMarkdown();
      }
      if (typeof syncDemoBarState === 'function') {
        syncDemoBarState(tpl.id, aspect);
      }
    }

    // Card Form Bi-directional Sync
    const cardEyebrow = document.getElementById('card-eyebrow');
    const cardTitle = document.getElementById('card-title');
    const imageInput = document.getElementById('cover-background-file');
    const imageButton = document.getElementById('btn-page-image');
    const placementButton = document.getElementById('btn-cover-background');
    let pickerSelection;
    const cardSubtitle = document.getElementById('card-subtitle');
    const cardBullets = document.getElementById('card-bullets');
    const cardExtra = document.getElementById('card-extra');

    function syncCardFormFromMarkdown() {
      const parsed = parseClientMarkdown(elInput.value);
      const slide = parsed.slides[currentSlideIdx] || parsed.slides[0];
      const activeTpl = TEMPLATE_MAP.get(parsed.fm.template) || TEMPLATE_MAP.get('apple-bento-launch');
      const cover = Boolean(activeTpl?.css?.includes('.photo-background')) && (currentSlideIdx === 0 || slide?.layout === 'cover');
      const background = cover && slide?.imagePlacement === 'background';
      imageButton.dataset.placement = background ? 'background' : 'inset';
      imageButton.querySelector('span').textContent = background ? '替换封面背景图' : slide?.imageSlot ? '替换本页插图' : '添加本页插图';
      placementButton.hidden = !cover;
      placementButton.textContent = background ? '改为本页插图' : slide?.image ? '用作封面背景' : '选择封面背景图';
      if (!slide) return;
      if (document.activeElement !== cardEyebrow) cardEyebrow.value = slide.eyebrow || '';
      if (document.activeElement !== cardTitle) cardTitle.value = slide.title || '';
      if (document.activeElement !== cardSubtitle) cardSubtitle.value = slide.subtitle || '';
      if (document.activeElement !== cardBullets) cardBullets.value = (slide.bullets || []).join('\\n');
      if (document.activeElement !== cardExtra) {
        cardExtra.value = slide.fields.extra.map(part => slide.raw.slice(part.start, part.end)).join('\\n\\n');
      }
    }

    function patchExtraField(slide, value) {
      const ranges = slide.fields.extra;
      const previous = ranges.map(part => slide.raw.slice(part.start, part.end)).join('\\n\\n');
      if (value === previous) return [];
      if (!ranges.length) return [{ start: slide.raw.length, end: slide.raw.length, text: '\\n\\n' + value }];

      let left = 0;
      while (left < previous.length && left < value.length && previous[left] === value[left]) left++;
      let right = previous.length;
      let nextRight = value.length;
      while (right > left && nextRight > left && previous[right - 1] === value[nextRight - 1]) {
        right--;
        nextRight--;
      }
      // The form joins editable blocks with blank lines. Keep intervening images, speech and metadata in place.
      const edits = [];
      let position = 0;
      let inserted = false;
      for (const part of ranges) {
        const size = part.end - part.start;
        const start = Math.max(0, Math.min(left - position, size));
        const end = Math.max(0, Math.min(right - position, size));
        const insertHere = !inserted && left <= position + size;
        const text = insertHere ? value.slice(left, nextRight) : '';
        if (end > start || text) edits.push({ start: part.start + start, end: part.start + end, text });
        if (insertHere) inserted = true;
        position += size + 2;
      }
      return edits;
    }

    function patchBulletField(slide, value) {
      const parts = slide.fields.bullets;
      const before = parts.map(part => slide.raw.slice(part.start, part.end));
      const after = value.split('\\n').map(line => line.trim().replace(/^[-*]\\s+/, '')).filter(Boolean);
      let first = 0;
      while (first < before.length && first < after.length && before[first] === after[first]) first++;
      let oldEnd = before.length;
      let newEnd = after.length;
      while (oldEnd > first && newEnd > first && before[oldEnd - 1] === after[newEnd - 1]) {
        oldEnd--; newEnd--;
      }
      const edits = [];
      const shared = Math.min(oldEnd, newEnd);
      for (let i = first; i < shared; i++) edits.push({ ...parts[i], text: after[i] });
      for (let i = shared; i < oldEnd; i++) edits.push({ start: parts[i].marker, end: parts[i].end, text: '' });
      if (newEnd > shared) {
        const rows = after.slice(shared, newEnd).map(line => '- ' + line).join('\\n');
        const next = parts[oldEnd];
        const at = next ? next.marker : parts.at(-1)?.end ?? slide.raw.length;
        edits.push({ start: at, end: at, text: next ? rows + '\\n' : '\\n' + rows });
      }
      return edits;
    }

    function patchCardField(slide, field, value) {
      if (field === 'extra') return patchExtraField(slide, value);
      if (field === 'bullets') return patchBulletField(slide, value);
      if (field === 'eyebrow') {
        const comment = slide.commentRaw;
        const pair = /(?:<!--|\\|)(\\s*eyebrow\\s*:\\s*)([^|]*?)(?=\\s*(?:\\||-->))/.exec(comment);
        if (pair) {
          const start = slide.commentStart + pair.index + pair[0].length - pair[2].length;
          return [{ start, end: start + pair[2].length, text: value }];
        }
        if (!value) return [];
        if (comment) {
          const at = slide.commentStart + comment.lastIndexOf('-->');
          return [{ start: at, end: at, text: '| eyebrow: ' + value + ' ' }];
        }
        return [{ start: 0, end: 0, text: '<!-- eyebrow: ' + value + ' -->\\n\\n' }];
      }
      const part = slide.fields[field][0];
      if (part) return [{ ...part, text: part.bare && value ? ' ' + value : value }];
      if (!value) return [];
      const after = field === 'subtitle' ? slide.fields.title[0]?.end : undefined;
      const at = after ?? (slide.commentRaw ? slide.commentStart + slide.commentRaw.length : 0);
      return [{ start: at, end: at, text: (at ? '\\n' : '') + (field === 'subtitle' ? '## ' : '# ') + value + '\\n' }];
    }

    function applySlideEdits(manuscript, slide, edits) {
      let updated = slide.raw;
      for (const edit of edits.sort((a, b) => b.start - a.start)) {
        updated = updated.slice(0, edit.start) + edit.text + updated.slice(edit.end);
      }
      const separator = !slide.raw && manuscript && !manuscript.endsWith('\\n') ? '\\n\\n' : '';
      elInput.value = manuscript.slice(0, slide.sourceStart) + separator + updated + manuscript.slice(slide.sourceStart + slide.raw.length);
    }

    function applyCardFormToMarkdown(event) {
      const manuscript = elInput.value;
      const slide = parseClientMarkdown(manuscript).slides[currentSlideIdx]
        || { raw: '', sourceStart: manuscript.length, commentRaw: '', fields: { title: [], subtitle: [], bullets: [], extra: [] } };
      const field = event.target.id.slice('card-'.length);
      const edits = patchCardField(slide, field, event.target.value);
      if (!edits.length) return;
      applySlideEdits(manuscript, slide, edits);
      isApplyingFromCard = true;
      try { compileNow(); } finally { isApplyingFromCard = false; }
    }

    for (const control of [cardEyebrow, cardTitle, cardSubtitle, cardBullets, cardExtra]) {
      control.addEventListener('input', applyCardFormToMarkdown);
    }

    function writePageImage(mode, data, alt) {
      const manuscript = elInput.value;
      const { slides } = parseClientMarkdown(manuscript);
      const slide = slides[currentSlideIdx] || { raw: '', sourceStart: manuscript.length };
      const edits = [];
      if (data) {
        const markdown = '![' + alt + '](' + data + ')';
        const slot = slide.imageSlot;
        edits.push(slot ? { ...slot, text: markdown } : {
          start: slide.raw.length, end: slide.raw.length, text: (slide.raw ? '\\n\\n' : '') + markdown
        });
      }
      // Magazine photography fills its spread. A chosen inset preserves the illustration's edges.
      const before = slide.commentRaw;
      const placement = mode === 'background' ? 'background' : 'inset';
      if (!before) {
        edits.push({ start: 0, end: 0, text: '<!-- image-placement: ' + placement + ' -->\\n\\n' });
      } else {
        const field = /((?:<!--|\\|)\\s*image-placement\\s*:\\s*)[^|]*?(?=\\s*(?:\\||-->))/i;
        const after = field.test(before)
          ? before.replace(field, (_, prefix) => prefix + placement)
          : before.replace(/(\\s*-->)$/, ' | image-placement: ' + placement + '$1');
        edits.push({ start: slide.commentStart, end: slide.commentStart + before.length, text: after });
      }
      applySlideEdits(manuscript, slide, edits);
      compileNow(true);
    }

    function selectPageImage(mode) {
      pickerSelection = { mode, manuscript: elInput.value, page: currentSlideIdx, version: ++imageSelectionVersion };
      imageInput.click();
    }
    imageButton.addEventListener('click', () => selectPageImage(imageButton.dataset.placement));
    placementButton.addEventListener('click', () => {
      const slide = parseClientMarkdown(elInput.value).slides[currentSlideIdx];
      if (!slide?.image) return selectPageImage('background');
      writePageImage(slide.imagePlacement === 'background' ? 'inset' : 'background');
    });

    // Preserve transparency and the original bytes of small diagrams. Bound larger images for portable drafts.
    async function readPageImage(file) {
      const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      const signature = file.type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
      if (!signature.every((byte, i) => header[i] === byte)) throw new Error();
      const bitmap = await createImageBitmap(file);
      try {
        let scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size * 4 / 3 + 32 <= MAX_COVER_SIZE) {
          const data = await asDataUrl(file);
          if (COVER_DATA.test(data)) return data;
        }
        const canvas = document.createElement('canvas');
        do {
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const data = canvas.toDataURL(file.type, 0.87);
          if (data.length <= MAX_COVER_SIZE && COVER_DATA.test(data)) return data;
          scale *= 0.75;
        } while (Math.max(canvas.width, canvas.height) > 1);
        throw new Error();
      } finally { bitmap.close(); }
    }
    imageInput.addEventListener('cancel', () => { pickerSelection = null; });
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files[0];
      const target = pickerSelection || {
        mode: imageButton.dataset.placement, manuscript: elInput.value,
        page: currentSlideIdx, version: ++imageSelectionVersion
      };
      pickerSelection = null;
      imageInput.value = '';
      if (!file) return;
      if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 16 * 1024 * 1024) {
        showToast('请选择 16 MB 以内的 JPG 或 PNG');
        return;
      }
      try {
        const data = await readPageImage(file);
        if (target.version !== imageSelectionVersion || target.manuscript !== elInput.value || target.page !== currentSlideIdx) {
          showToast('页面或原稿已改变，请在目标页重新选图');
          return;
        }
        const alt = target.mode === 'background' ? '封面背景图' :
          file.name.replace(/\\.(?:png|jpe?g)$/i, '').replace(/[\\[\\]\\x00-\\x1f]/g, '').trim().slice(0, 120) || '本页插图';
        writePageImage(target.mode, data, alt);
      } catch (_) { showToast('图片无法读取，请换一张 JPG 或 PNG'); }
    });

    function editSlideSequence(action) {
      const manuscript = elInput.value;
      const { slides } = parseClientMarkdown(manuscript);
      const slide = slides[currentSlideIdx];
      if (action === 'delete' && slides.length <= 1) {
        showToast('至少保留一页卡片');
        return;
      }
      imageSelectionVersion++;
      if (action === 'delete') {
        const next = slides[currentSlideIdx + 1];
        const start = next ? slide.sourceStart : slides[currentSlideIdx - 1].sourceStart + slides[currentSlideIdx - 1].raw.length;
        const end = next ? next.sourceStart : slide.sourceStart + slide.raw.length;
        elInput.value = manuscript.slice(0, start) + manuscript.slice(end);
        currentSlideIdx = Math.min(currentSlideIdx, slides.length - 2);
      } else {
        const text = action === 'copy' && slide ? slide.raw : '# 新卡片';
        const end = slide ? slide.sourceStart + slide.raw.length : manuscript.length;
        elInput.value = manuscript.slice(0, end) + (slide ? '\\n\\n---\\n\\n' : '\\n') + text + manuscript.slice(end);
        currentSlideIdx = slide ? currentSlideIdx + 1 : 0;
      }
      compileNow();
      showToast({ add: '已新增一页', copy: '已复制当前页', delete: '已删除当前页' }[action]);
    }
    [
      ['add', 'btn-card-add-slide', 'pg-add-slide'],
      ['copy', 'btn-card-dup-slide', 'pg-copy-slide'],
      ['delete', 'btn-card-del-slide', 'pg-del-slide'],
    ].forEach(([action, ...ids]) => {
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => editSlideSequence(action));
      });
    });

    function renderCardSlidePills() {
      const container = document.getElementById('card-slide-pills');
      if (!container) return;
      let html = '';
      for (let i = 0; i < totalSlides; i++) {
        const isCur = i === currentSlideIdx;
        html += '<button type="button" class="plain-action card-slide-pill' + (isCur ? ' active' : '') + '" onclick="goToSlide(' + i + ')">' +
          String(i + 1).padStart(2, '0') +
        '</button>';
      }
      container.innerHTML = html;
    }

    function syncPageActions() {
      const prevBtn = document.getElementById('pg-prev-slide');
      const nextBtn = document.getElementById('pg-next-slide');
      const dockDel = document.getElementById('pg-del-slide');
      const cardDel = document.getElementById('btn-card-del-slide');
      if (prevBtn) prevBtn.disabled = currentSlideIdx === 0;
      if (nextBtn) nextBtn.disabled = currentSlideIdx >= totalSlides - 1;
      if (dockDel) dockDel.disabled = totalSlides < 2;
      if (cardDel) cardDel.disabled = totalSlides < 2;
    }

    function goToSlide(idx) {
      const previous = currentSlideIdx;
      currentSlideIdx = Math.max(0, Math.min(totalSlides - 1, idx));
      if (previous !== currentSlideIdx) imageSelectionVersion++;
      syncPageActions();
      rememberDraft();
      const ind = document.getElementById('pg-slide-indicator');
      if (ind) ind.textContent = String(currentSlideIdx + 1).padStart(2, '0') + ' / ' + String(totalSlides).padStart(2, '0');

      try {
        const fDoc = elFrame.contentDocument || elFrame.contentWindow.document;
        if (fDoc && viewMode === 'single') {
          fDoc.querySelectorAll('.aimake-slide').forEach((sl, sIdx) => {
            sl.style.display = sIdx === currentSlideIdx ? '' : 'none';
            if (previous !== currentSlideIdx) sl.classList.toggle('pg-enter', sIdx === currentSlideIdx);
          });
          if (elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
          if (elFrame.contentWindow && elFrame.contentWindow.autoFitPgSlides) {
            elFrame.contentWindow.autoFitPgSlides();
          }
        }
      } catch (_) {}

      renderCardSlidePills();
      syncCardFormFromMarkdown();
    }
    window.goToSlide = goToSlide;

    const btnPrev = document.getElementById('pg-prev-slide');
    const btnNext = document.getElementById('pg-next-slide');
    if (btnPrev) btnPrev.addEventListener('click', () => goToSlide(currentSlideIdx - 1));
    if (btnNext) btnNext.addEventListener('click', () => goToSlide(currentSlideIdx + 1));

    // Snippet Inserters (+mermaid, +metric, etc.)
    document.querySelectorAll('[data-insert]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-insert');
        let snippet = '';
        if (kind === 'metric') {
          snippet = '\\n\\n\`\`\`metric\\n- 核心指标: 99.8% (同比提升 +42%)\\n- 响应时延: 120ms (-88%)\\n\`\`\`\\n';
        } else if (kind === 'mermaid') {
          snippet = '\\n\\n\`\`\`mermaid\\nflowchart LR\\n  Input[Markdown 原稿] --> Engine{Aimake AST}\\n  Engine --> Output([Slide · Diagram · SVG])\\n\`\`\`\\n';
        } else if (kind === 'compare') {
          snippet = '\\n\\n\`\`\`compare\\n传统方案 :: 流程漫长 | 维护高昂 | 数据上云\\n爱创方案 :: 纯本地优先 | 零云端依赖 | 终身私有留存\\n\`\`\`\\n';
        } else if (kind === 'code') {
          snippet = '\\n\\n\`\`\`bash\\naimake render deck.md -f pptx -o output/\\n\`\`\`\\n';
        } else if (kind === 'quote') {
          snippet = '\\n\\n> 敲击代码行数归零，每个人都成为专属软件造物主。\\n';
        } else if (kind === 'slide') {
          snippet = '\\n\\n---\\n\\n<!-- scene: new-scene | layout: bullets | eyebrow: CHAPTER -->\\n# 新增幻灯片标题\\n## 补充副标题阐述\\n\\n- 核心论据要点一\\n- 核心数据论据二\\n';
        }
        if (snippet && elInput) {
          const hasCursor = document.activeElement === elInput && typeof elInput.selectionStart === 'number' && elInput.selectionStart > 0 && elInput.selectionStart < elInput.value.length;
          if (kind !== 'slide' && !hasCursor) {
            const fmMatch = elInput.value.match(/^(---\\n[\\s\\S]*?\\n---\\n?)([\\s\\S]*)$/);
            const fmHeader = fmMatch ? fmMatch[1] : '';
            const parsed = parseClientMarkdown(elInput.value);
            const slidesArr = parsed.rawSlides.slice();
            const targetIdx = Math.min(Math.max(0, currentSlideIdx), Math.max(0, slidesArr.length - 1));
            if (slidesArr[targetIdx] !== undefined) {
              slidesArr[targetIdx] = slidesArr[targetIdx].trimEnd() + '\\n\\n' + snippet.trim();
              elInput.value = (fmHeader ? fmHeader.trimEnd() + '\\n\\n' : '') + slidesArr.join('\\n\\n---\\n\\n') + '\\n';
            } else {
              elInput.value = elInput.value.trimEnd() + '\\n' + snippet;
            }
          } else {
            const pos = elInput.selectionStart || elInput.value.length;
            elInput.value = elInput.value.slice(0, pos) + snippet + elInput.value.slice(pos);
          }
          compileNow();
          syncCardFormFromMarkdown();
          showToast('已插入 ' + (btn.textContent || kind) + ' 模块');
        }
      });
    });

    // Humanize Cleaner
    function runHumanizer() {
      const raw = elInput.value;
      const cleaned = raw
        .replace(/毫无疑问|毋庸置疑|众所周知/g, "关键突破")
        .replace(/颠覆性创新/g, "效能跃升")
        .replace(/底层逻辑/g, "核心机制")
        .replace(/赋能/g, "驱动")
        .replace(/打通闭环/g, "交付产出");
      elInput.value = cleaned;
      showToast("已完成去 AI 味套话清洗");
      scheduleCompile();
    }
    const btnHumanize = document.getElementById("btn-humanize");
    if (btnHumanize) btnHumanize.addEventListener("click", runHumanizer);
    const btnSrcHumanize = document.getElementById("btn-source-humanize");
    if (btnSrcHumanize) btnSrcHumanize.addEventListener("click", runHumanizer);

    // Template Selector
    if (elTemplate) {
      elTemplate.addEventListener('change', () => applyTemplateFromDrawer(elTemplate.value));
    }

    if (elAspect) {
      elAspect.addEventListener('change', () => {
        elInput.value = setFrontmatter(elInput.value, 'aspect', elAspect.value);
        compileNow();
      });
    }
    if (elLocale) {
      elLocale.addEventListener('change', () => {
        elInput.value = setFrontmatter(elInput.value, 'locale', elLocale.value);
        compileNow();
      });
    }`;
}
