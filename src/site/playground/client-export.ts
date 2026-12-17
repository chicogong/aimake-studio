import { readerCss, readerScript, readerViewport } from '../../renderer/html-reader.js';

export function buildPlaygroundExportScript(jszipBrowserSource: string): string {
  return `    const btnCopyWechat = document.getElementById('btn-copy-wechat');
    async function copyWechatRichText() {
      const clipboard = navigator.clipboard;
      if (!clipboard?.write || !window.ClipboardItem) {
        if (!clipboard?.writeText) {
          showToast('当前浏览器无法访问剪贴板，可在导出菜单下载原稿');
          return;
        }
        try {
          await clipboard.writeText(elInput.value);
          showToast('已复制 Markdown 原稿，当前浏览器仅支持纯文本');
        } catch {
          showToast('复制失败，请检查浏览器的剪贴板权限或下载原稿');
        }
        return;
      }
      showToast('正在生成公众号排版…');
      let deckRoot = null;
      for (let retry = 0; retry < 12; retry++) {
        try {
          const fDoc = elFrame.contentDocument || elFrame.contentWindow.document;
          deckRoot = fDoc && fDoc.getElementById('aimake-deck-root');
          if (deckRoot) break;
        } catch (_) {}
        await new Promise(r => setTimeout(r, 60));
      }

      if (!deckRoot) {
        showToast('画布还在渲染，请稍后再复制');
        return;
      }

      try {
        const cloned = deckRoot.cloneNode(true);
        const origNodes = [deckRoot, ...deckRoot.querySelectorAll('*')];
        const cloneNodes = [cloned, ...cloned.querySelectorAll('*')];
        const importantProps = [
          'color', 'background-color', 'font-size', 'font-family', 'font-weight',
          'line-height', 'letter-spacing', 'padding', 'margin', 'border', 'border-radius', 'display'
        ];
        const win = elFrame.contentWindow;
        for (let i = 0; i < origNodes.length && i < cloneNodes.length; i++) {
          const o = origNodes[i];
          const c = cloneNodes[i];
          if (o && c && c.style && win) {
            const cs = win.getComputedStyle(o);
            importantProps.forEach(p => {
              const v = cs.getPropertyValue(p);
              if (v) c.style.setProperty(p, v);
            });
          }
        }

        // The single-slide preview hides the other pages. Include all pages in the pasted article.
        const slides = [...cloned.querySelectorAll('.aimake-slide')];
        const layout = slides.find(slide => slide.style.display !== 'none')?.style.display || 'block';
        for (const slide of slides) {
          if (slide.style.display === 'none') slide.style.display = layout;
        }
        const htmlStr = '<section data-tool="aimake-studio">' + cloned.innerHTML + '</section>';
        await clipboard.write([new ClipboardItem({
          'text/html': new Blob([htmlStr], { type: 'text/html' }),
          'text/plain': new Blob([elInput.value], { type: 'text/plain' }),
        })]);
        showToast('已复制微信公众号富文本，可粘贴到编辑器预览');
      } catch {
        showToast('复制失败，请检查浏览器的剪贴板权限或下载原稿');
      }
    }

    if (btnCopyWechat) {
      btnCopyWechat.addEventListener('click', copyWechatRichText);
    }
    const drawerCopyWechat = document.getElementById('btn-drawer-copy-wechat');
    if (drawerCopyWechat) {
      drawerCopyWechat.addEventListener('click', () => {
        closeAllDrawers();
        copyWechatRichText();
      });
    }

    // Export PNG, PDF, MD Download
    const btnExportPng = document.getElementById('btn-export-png');
    const btnDrawerPng = document.querySelector('#btn-drawer-export-png button');
    const pngDownloadLink = document.getElementById('png-download-link');
    let lastPngUrl;

    function asDataUrl(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }

    async function embedArtworkImages(root) {
      const sources = new Map();
      async function fetchDataUrl(src) {
        const response = await fetch(src);
        if (!response.ok) throw new Error('作品配图无法读取');
        return asDataUrl(await response.blob());
      }
      await Promise.all(Array.from(root.querySelectorAll('img'), async image => {
        const src = image.src;
        if (src.startsWith('data:')) return;
        if (!sources.has(src)) sources.set(src, fetchDataUrl(src));
        image.src = await sources.get(src);
      }));
    }

    const htmlButton = document.querySelector('#btn-drawer-html button');
    htmlButton.addEventListener('click', async () => {
      htmlButton.disabled = true;
      try {
        compileNow();
        const { frameStyles, slides, locale, slideTheme } = previewOutput;
        const title = parseClientMarkdown(elInput.value).fm.title || 'Aimake';
        const reader = document.implementation.createHTMLDocument(title);
        reader.documentElement.lang = locale;
        reader.documentElement.dataset.theme = slideTheme;
        reader.head.insertAdjacentHTML('afterbegin', '<meta charset="utf-8">' + ${JSON.stringify(readerViewport)});
        const style = reader.createElement('style');
        style.textContent = frameStyles + ${JSON.stringify(readerCss)};
        reader.head.append(style);
        const root = reader.createElement('main');
        root.id = 'aimake-deck-root';
        root.innerHTML = slides.join('');
        for (const slide of root.children) slide.style.removeProperty('display');
        await embedArtworkImages(root);
        const fit = reader.createElement('script');
        fit.textContent = ${JSON.stringify(readerScript)};
        reader.body.append(root, fit);
        const blob = new Blob(['<!doctype html>', reader.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = downloadBasename(title) + '.html';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已下载 HTML 作品');
      } catch (error) {
        showToast(error.message || 'HTML 导出失败');
      } finally {
        htmlButton.disabled = false;
      }
    });

    async function renderSlidePng(preview, page) {
      const { dim, frameStyles, slides, locale, slideTheme } = preview;
      const slideHtml = slides[page];
      if (!slideHtml) throw new Error('请先添加卡片');
      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      const foreignObject = document.createElementNS(svgNs, 'foreignObject');
      svg.setAttribute('width', dim.w * 2);
      svg.setAttribute('height', dim.h * 2);
      svg.setAttribute('viewBox', '0 0 ' + dim.w + ' ' + dim.h);
      svg.setAttribute('data-theme', slideTheme);
      foreignObject.setAttribute('width', dim.w);
      foreignObject.setAttribute('height', dim.h);

      const artboard = document.createElement('div');
      artboard.lang = locale;
      artboard.dataset.theme = slideTheme;
      artboard.style.cssText = 'margin:0;font-family:var(--font),sans-serif;color:var(--ink);';
      artboard.innerHTML = slideHtml;
      const slide = artboard.firstElementChild;
      slide.style.removeProperty('display');
      const styles = document.createElement('style');
      styles.textContent = frameStyles + '\\n.aimake-slide { margin:0 !important; box-shadow:none !important; }';
      artboard.prepend(styles);
      await embedArtworkImages(artboard);
      foreignObject.append(artboard);
      svg.append(foreignObject);

      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await image.decode();

      const canvas = document.createElement('canvas');
      canvas.width = dim.w * 2;
      canvas.height = dim.h * 2;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('浏览器画布不可用');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法编码图片')), 'image/png');
        });
        return { blob, title: slide.querySelector('h1')?.textContent };
      } finally {
        canvas.width = canvas.height = 0;
      }
    }

    async function exportCurrentPng() {
      if (btnExportPng) btnExportPng.disabled = true;
      btnDrawerPng.disabled = true;
      showToast('正在生成当前页 PNG…');
      try {
        clearTimeout(compileTimeout);
        compileNow();
        const page = currentSlideIdx;
        const { blob, title } = await renderSlidePng(previewOutput, page);
        const number = String(page + 1).padStart(2, '0');
        const name = '第' + number + '页-' + downloadBasename(title || '卡片', 50) + '.png';
        if (lastPngUrl) URL.revokeObjectURL(lastPngUrl);
        lastPngUrl = URL.createObjectURL(blob);
        pngDownloadLink.href = lastPngUrl;
        pngDownloadLink.download = name;
        pngDownloadLink.textContent = '下载 ' + name;
        pngDownloadLink.hidden = false;
        pngDownloadLink.click();
        showToast('已生成 ' + name + '，可在「导出」中再次下载');
      } catch (error) {
        if (error.message === '请先添加卡片') {
          showToast(error.message);
        } else {
          showToast('未能生成 PNG，可在「导出」中另存为 PDF');
        }
      } finally {
        if (btnExportPng) btnExportPng.disabled = false;
        btnDrawerPng.disabled = false;
      }
    }

    if (btnExportPng) btnExportPng.addEventListener('click', exportCurrentPng);
    btnDrawerPng.addEventListener('click', exportCurrentPng);

    function createPngArchive() {
      // The packaged CLI includes this browser build. Initialize it on the first ZIP export.
      if (!window.JSZip) {
        ${jszipBrowserSource}
      }
      return new window.JSZip();
    }

    const zipButton = document.querySelector('#btn-drawer-png-zip button');
    const zipStatus = document.getElementById('png-zip-status');
    const zipLink = document.getElementById('png-zip-link');
    zipButton.addEventListener('click', async () => {
      if (zipButton.disabled) return;
      zipButton.disabled = true;
      zipLink.hidden = true;
      if (zipLink.hasAttribute('href')) {
        URL.revokeObjectURL(zipLink.href);
        zipLink.removeAttribute('href');
      }
      let pageNumber = 0;
      try {
        clearTimeout(compileTimeout);
        compileNow();
        const preview = previewOutput;
        const count = preview.slides.length;
        if (!count) throw new Error('请先添加卡片');
        const archive = createPngArchive();
        const archiveName = downloadBasename(elStageStatusName.textContent, 50) + '-PNG图集.zip';
        const digits = Math.max(2, String(count).length);
        for (let page = 0; page < count; page++) {
          pageNumber = page + 1;
          zipStatus.textContent = '正在生成第 ' + pageNumber + ' / ' + count + ' 页…';
          const { blob, title } = await renderSlidePng(preview, page);
          const number = String(pageNumber).padStart(digits, '0');
          const name = '第' + number + '页-' + downloadBasename(title || '卡片', 50) + '.png';
          archive.file(name, await blob.arrayBuffer());
        }
        pageNumber = 0;
        zipStatus.textContent = '正在打包 ' + count + ' 张 PNG…';
        const zip = await archive.generateAsync({ type: 'blob', compression: 'STORE' });
        zipLink.href = URL.createObjectURL(zip);
        zipLink.download = archiveName;
        zipLink.hidden = false;
        zipLink.click();
        zipStatus.textContent = '已生成 ' + count + ' 张 PNG，可再次下载';
        showToast('已生成 ' + archiveName);
      } catch (error) {
        zipStatus.textContent = (pageNumber ? '第 ' + pageNumber + ' 页导出失败。' : '图集导出失败。') + (error.message || '请重试');
        showToast(zipStatus.textContent);
      } finally {
        zipButton.disabled = false;
      }
    });

    function printDeck() {
      elFrame.contentWindow.print();
    }
    const btnPrintPdf = document.getElementById('btn-print-pdf');
    if (btnPrintPdf) btnPrintPdf.addEventListener('click', printDeck);
    document.querySelector('#btn-drawer-print-pdf button').addEventListener('click', printDeck);

    const btnDownloadMd = document.getElementById('btn-download-md');
    function downloadBasename(title, maxLength = 90) {
      const clean = title.replace(/[<>:"/\\\\|?*\\x00-\\x1F]/g, '-').trim();
      return Array.from(clean).slice(0, maxLength).join('') || 'deck';
    }
    async function downloadMarkdown(handoff = false) {
      const index = currentSlideIdx;
      const original = elInput.value;
      let markdown = original;
      for (const url of SAMPLE_NOTES) {
        markdown = markdown.replaceAll('cite: ' + url, 'cite: ' + new URL(url, location.href).href);
      }
      let photoUnavailable = false;
      const photos = [...SAMPLE_PHOTOS].filter(src => original.includes('](' + src + ')'));
      for (const src of photos) {
        try {
          const response = await fetch(src);
          if (!response.ok) throw new Error('样稿图片无法读取');
          const data = await asDataUrl(await response.blob());
          if (data.length > MAX_COVER_SIZE || !COVER_DATA.test(data)) throw new Error('无法内嵌样稿图片');
          markdown = markdown.replaceAll('](' + src + ')', '](' + data + ')');
        } catch (_) {
          photoUnavailable = true;
        }
      }

      if (handoff === true) markdown = writeTransfer(markdown, index);
      const blob = new Blob([withOriginalLineEndings(markdown)], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadBasename(parseClientMarkdown(original).fm.title) + '.deck.md';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(photoUnavailable ? '已下载原稿，样稿图片需要另存' : '已请求下载 ' + a.download);
    }
    if (btnDownloadMd) btnDownloadMd.addEventListener('click', downloadMarkdown);
    document.querySelector('#btn-drawer-download-md button').addEventListener('click', downloadMarkdown);
    const localAiDialog = document.getElementById('local-ai-dialog');
    const byoaTopicInput = document.getElementById('byoa-topic-input');
    const byoaSceneSelect = document.getElementById('byoa-scene-select');
    const byoaPromptPreview = document.getElementById('byoa-prompt-preview');
    const btnCopyByoaPrompt = document.getElementById('btn-copy-byoa-prompt');

    function buildByoaPrompt(rawTopic, sceneId) {
      const scene = EVERGREEN_SCENE_MAP.get(sceneId) || EVERGREEN_SCENES[0] || {
        id: 'demo_xhs_cafe',
        template: 'xhs-warm-magazine',
        aspect: '3:4',
        title: '小红书探店 / 产品上新',
        topicExample: '社区烘焙店新品上架与手冲推荐',
      };
      const topic = String(rawTopic || '').trim() || scene.topicExample;
      const locale = elLocale?.value || 'zh-CN';
      const isEn = locale.toLowerCase().startsWith('en');
      if (isEn) {
        return [
          'Generate an Aimake Studio \`.deck.md\` presentation directly from this topic:',
          'Topic: ' + topic,
          '',
          'Output requirements:',
          '1. Start with YAML frontmatter: \`title\`, \`template: ' + scene.template + '\`, \`aspect: ' + scene.aspect + '\`, \`locale: ' + locale + '\`.',
          '2. Separate 4-5 slides with \`---\`, starting with a cover (\`layout: metrics\` or \`cover\`), 2-3 structured body cards (\`metric\` / \`compare\` / concise bullets), and a closing summary card.',
          '3. Keep each bullet crisp (<= 22 words) with concrete facts, metrics, and affirmative wording.',
          '4. Return only one clean Markdown code block ready to paste into Aimake Studio Playground or render via \`npx aimake-studio\`.',
        ].join('\\n');
      }
      return [
        '请围绕下面的一句话主题，直接输出一份符合 Aimake Studio 规范的 \`.deck.md\` 原稿：',
        '主题：' + topic,
        '',
        '输出要求：',
        '1. 顶部包含 YAML Frontmatter：\`title\`、\`template: ' + scene.template + '\`、\`aspect: ' + scene.aspect + '\`、\`locale: ' + locale + '\`。',
        '2. 用 \`---\` 分隔 4–5 页卡片：第 1 页为封面（带核心数据 \`metric\` 或精炼副标题），中间 2–3 页结合 \`compare\` 对比块与精炼要点，末页为行动清单或总结金句。',
        '3. 每条要点简洁有力、直接陈述事实与数据，单页控制在 3–4 条要点以保证 3x 出图清晰易读。',
        '4. 只返回一个纯净的 Markdown 代码块，方便直接粘贴回 Aimake 网页体验馆或交给本地 \`npx aimake-studio\` 编译导出。',
      ].join('\\n');
    }

    function refreshByoaPromptPreview() {
      if (!byoaPromptPreview) return;
      const sceneId = byoaSceneSelect?.value || activeEvergreenScene || 'demo_xhs_cafe';
      byoaPromptPreview.value = buildByoaPrompt(byoaTopicInput?.value || '', sceneId);
    }

    function openByoaDialog(preferredSceneId) {
      if (!localAiDialog) return;
      const targetScene = preferredSceneId && EVERGREEN_SCENE_MAP.has(preferredSceneId)
        ? preferredSceneId
        : (EVERGREEN_SCENE_MAP.has(activeEvergreenScene) ? activeEvergreenScene : 'demo_xhs_cafe');
      if (byoaSceneSelect) byoaSceneSelect.value = targetScene;
      refreshByoaPromptPreview();
      if (!localAiDialog.open) localAiDialog.showModal();
    }
    window.openByoaDialog = openByoaDialog;

    if (byoaTopicInput) byoaTopicInput.addEventListener('input', refreshByoaPromptPreview);
    if (byoaSceneSelect) byoaSceneSelect.addEventListener('change', refreshByoaPromptPreview);
    if (btnCopyByoaPrompt) {
      let byoaCopyTimer;
      btnCopyByoaPrompt.addEventListener('click', async () => {
        refreshByoaPromptPreview();
        const text = byoaPromptPreview?.value || '';
        if (!text) return;
        let copied = false;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch (_) {}
        if (!copied && byoaPromptPreview) {
          byoaPromptPreview.focus();
          byoaPromptPreview.select();
          try { copied = document.execCommand('copy'); } catch (_) {}
        }
        const labelSpan = btnCopyByoaPrompt.querySelector('span');
        const defaultLabel = btnCopyByoaPrompt.dataset.labelDefault || '复制 AI 配方';
        const copiedLabel = btnCopyByoaPrompt.dataset.labelCopied || '已复制配方 ✓';
        if (labelSpan) labelSpan.textContent = copiedLabel;
        clearTimeout(byoaCopyTimer);
        byoaCopyTimer = setTimeout(() => {
          if (labelSpan) labelSpan.textContent = defaultLabel;
        }, 2000);
        showToast(copied ? '已复制 BYOA AI 配方，发给你的 AI 助手即可生成' : '已选中配方文本，按 ⌘C / Ctrl+C 即可复制');
      });
    }

    document.getElementById('btn-local-ai').addEventListener('click', () => openByoaDialog());
    document.getElementById('btn-download-for-ai').addEventListener('click', () => downloadMarkdown(true));`;
}
