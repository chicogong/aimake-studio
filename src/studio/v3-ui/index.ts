import { V3_STUDIO_CSS } from './styles.js';

export function renderV3StudioHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Aimake Studio · 爱创工坊</title>
  <style>${V3_STUDIO_CSS}</style>
</head>
<body>
  <div class="v3-app" id="v3-root">
    <!-- Flush Left Rail (Aimake Calm UI + Linear/Figma craft) -->
    <aside class="v3-rail" aria-label="主导航">
      <div class="v3-brand-header">
        <div class="v3-brand-logo">
          <svg class="v3-brand-svg" viewBox="0 0 512 512" aria-hidden="true">
            <rect width="512" height="512" rx="113" fill="#17152D"/>
            <path fill="#745DFF" d="M117 121 L258 79 Q293 69 286 103 L231 370 Q226 394 205 394 H117 Q93 394 93 370 V148 Q93 130 117 121 Z"/>
            <rect fill="#FFCB49" x="304" y="98" width="156" height="156" rx="28"/>
            <path fill="#B7AAFF" d="M292 273 H346 Q364 273 360 296 L345 379 Q342 395 321 395 H276 Q258 395 263 377 L281 295 Q285 273 292 273 Z"/>
            <path fill="#FF6B74" d="M460 282 V368 Q460 395 432 395 H361 Q358 395 359 384 C367 316 399 286 448 282 Z"/>
          </svg>
          <span>Aimake Studio</span>
        </div>
        <span class="v3-ver">v3</span>
      </div>

      <nav class="v3-nav" aria-label="视图">
        <button class="v3-nav-btn active" data-view="library">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></svg>
            <span>资产库</span>
          </span>
          <span class="v3-count tabular" id="nav-count-assets">0</span>
        </button>
        <button class="v3-nav-btn" data-view="studio">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>
            <span>制作台</span>
          </span>
          <span class="v3-count" id="nav-studio-hint"></span>
        </button>
        <button class="v3-nav-btn" data-view="publish">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            <span>发布台</span>
          </span>
          <span class="v3-count tabular" id="nav-count-publish">0</span>
        </button>
      </nav>

      <div class="v3-product-list" id="rail-products">
        <div class="v3-rail-section-title">产品品牌</div>
      </div>

      <div class="v3-rail-footer">
        <button class="v3-nav-btn" data-view="settings">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            <span>品牌与设置</span>
          </span>
        </button>
        <button class="v3-nav-btn" id="btn-toggle-theme">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg>
            <span id="theme-label">浅色模式</span>
          </span>
        </button>
      </div>
    </aside>

    <!-- Main Column -->
    <main class="v3-main">
      <header class="v3-topbar" id="v3-topbar"></header>
      <section class="v3-content" id="v3-content"></section>
    </main>
  </div>

  <!-- Import Modal -->
  <div class="v3-modal-backdrop" id="modal-import" hidden>
    <div class="v3-modal" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 id="import-modal-title" style="margin:0;font-size:14px;font-weight:600;">导入外部视频或配音</h3>
        <button class="v3-btn v3-btn-ghost" id="btn-close-import">Esc</button>
      </div>
      <div class="v3-field">
        <label>类型</label>
        <select class="v3-select" id="imp-kind">
          <option value="video">视频（MP4 / MOV）</option>
          <option value="voiceover">配音（WAV / MP3 / M4A）</option>
        </select>
      </div>
      <div class="v3-field">
        <label>标题</label>
        <input class="v3-input" id="imp-title" placeholder="例如：WorkDeck v1.4 产品片" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="v3-field"><label>归属产品</label><select class="v3-select" id="imp-product"></select></div>
        <div class="v3-field"><label>版本标签</label><input class="v3-input" id="imp-project" placeholder="v3.0" /></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
        <div class="v3-field">
          <label>来源</label>
          <select class="v3-select" id="imp-platform">
            <option value="promo-studio">Promo Studio</option>
            <option value="veo">Google Veo</option>
            <option value="sora">OpenAI Sora</option>
            <option value="kling">可灵</option>
            <option value="runway">Runway</option>
            <option value="local">本地</option>
          </select>
        </div>
        <div class="v3-field">
          <label>画幅</label>
          <select class="v3-select" id="imp-aspect">
            <option value="16:9">16:9</option>
            <option value="9:16">9:16</option>
            <option value="3:4">3:4</option>
            <option value="1:1">1:1</option>
          </select>
        </div>
        <div class="v3-field">
          <label>语种</label>
          <select class="v3-select" id="imp-locale">
            <option value="zh-CN">中文</option>
            <option value="en">EN</option>
          </select>
        </div>
      </div>
      <div class="v3-field">
        <label>本地路径</label>
        <input class="v3-input" id="imp-filepath" placeholder="/Users/.../promo.mp4" />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
        <button class="v3-btn" id="btn-cancel-import">取消</button>
        <button class="v3-btn v3-btn-primary" id="btn-submit-import">导入</button>
      </div>
    </div>
  </div>

  <div class="v3-toast" id="v3-toast" role="status" aria-live="polite"></div>

  <script>
  (() => {
    const state = {
      view: 'library',
      theme: localStorage.getItem('aimake_v3_theme') || 'dark',
      selectedProductId: 'all',
      filterKind: 'all',
      filterLocale: 'all',
      search: '',
      brands: { creator: { name: 'Chico Gong', handle: '@chicogong', defaultLocale: 'zh-CN', socialAccounts: {} }, products: [], promoStudioDir: '' },
      assets: [],
      activeAssetId: null,
      inspectorTab: 'meta',
      activeCopyChannel: 'xhs',
      omniboxPrompt: '',
      smartConfirm: null,
      templates: [],
      agents: [],
      analytics: null,
      deckSlideIdx: 0,
      deckSlideCount: 4,
      deckPreviewNonce: 0,
      creatingDeck: false,
      playingAudioId: null,
    };

    const RECIPES = [
      { label: 'WorkDeck 小红书杂志卡', prompt: 'WorkDeck 多 Agent 任务调度指南' },
      { label: 'Aimake 苹果风 Bento 卖点图', prompt: 'Aimake Studio 16:9 苹果风 Bento 发布图' },
      { label: 'PhotoCarry 暗黑剧场卡片', prompt: 'PhotoCarry 暗黑剧场产品发布图' },
      { label: '9:16 品牌视频封面', prompt: 'WorkDeck 9:16 竖屏品牌视频封面' },
    ];

    const ICONS = {
      play: '<svg class="v3-ico" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;"><polygon points="8,5 19,12 8,19"/></svg>',
      refresh: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
      plus: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
      back: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
      copy: '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
      expand: '<svg class="v3-ico" viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
      layers: '<svg class="v3-ico" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
      search: '<svg class="v3-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    };

    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function applyTheme() {
      if (state.theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
      else document.documentElement.removeAttribute('data-theme');
      const lbl = $('theme-label');
      if (lbl) lbl.textContent = state.theme === 'light' ? '深色模式' : '浅色模式';
    }

    const globalAudio = new Audio();
    globalAudio.addEventListener('ended', () => { state.playingAudioId = null; renderContent(); });

    let toastTimer = null;
    function showToast(msg) {
      const el = $('v3-toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
    }

    async function api(url, opts) {
      const res = await fetch(url, opts);
      const data = await res.json();
      if (!res.ok || data.ok === false) throw new Error(data.error || '请求失败');
      return data;
    }

    function getBrand(productId) {
      return state.brands.products.find((p) => p.id === productId) || {
        id: productId,
        name: productId,
        tokens: { primary: '#18181b', accent: '#6366f1', surface: '#fafaf9' },
      };
    }

    function visualScore(a) {
      if (a.kind === 'deck') return 300;
      if (a.kind === 'video' && a.coverPath) return 250;
      if (a.kind === 'video') return 200;
      return 100;
    }

    function filteredAssets() {
      const q = state.search.trim().toLowerCase();
      return state.assets
        .filter((a) => {
          if (state.selectedProductId !== 'all' && a.productId !== state.selectedProductId) return false;
          if (state.filterKind !== 'all' && a.kind !== state.filterKind) return false;
          if (state.filterLocale !== 'all' && a.locale !== state.filterLocale) return false;
          if (q && !(a.title.toLowerCase().includes(q) || a.productId.toLowerCase().includes(q) || (a.projectId || '').toLowerCase().includes(q))) return false;
          return true;
        })
        .sort((a, b) => {
          const diff = visualScore(b) - visualScore(a);
          if (diff !== 0) return diff;
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
    }

    function statusText(s) {
      return s === 'published' ? '已发布' : s === 'review' ? '待审' : '草稿';
    }

    function getCanvasDims(aspect) {
      if (aspect === '16:9') return [1920, 1080];
      if (aspect === '9:16') return [1080, 1920];
      if (aspect === '4:5') return [1080, 1350];
      if (aspect === '1:1') return [1080, 1080];
      return [1080, 1440];
    }

    function setView(view) {
      state.view = view;
      renderAll();
    }

    async function syncDeckSlideCount(assetId) {
      try {
        const res = await fetch('/api/v3/decks/preview?assetId=' + encodeURIComponent(assetId) + '&slide=0');
        const cnt = Number(res.headers.get('x-aimake-slide-count') || 0);
        if (cnt > 0 && state.activeAssetId === assetId) {
          state.deckSlideCount = cnt;
          if (state.deckSlideIdx >= cnt) state.deckSlideIdx = 0;
          renderContent();
        }
      } catch {}
    }

    function openAsset(assetId) {
      state.activeAssetId = assetId;
      state.inspectorTab = 'meta';
      state.deckSlideIdx = 0;
      state.deckPreviewNonce += 1;
      state.view = 'studio';
      renderAll();
      const asset = state.assets.find((a) => a.id === assetId);
      if (asset && asset.kind === 'deck') syncDeckSlideCount(assetId);
    }

    function toggleInlineAudio(assetId, e) {
      if (e) e.stopPropagation();
      if (state.playingAudioId === assetId && !globalAudio.paused) {
        globalAudio.pause();
        state.playingAudioId = null;
      } else {
        globalAudio.src = '/api/v3/media/stream?assetId=' + encodeURIComponent(assetId);
        globalAudio.play().catch(() => showToast('音频暂不可播放'));
        state.playingAudioId = assetId;
      }
      renderContent();
    }

    function renderRail() {
      document.querySelectorAll('.v3-nav-btn[data-view]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.view === state.view);
      });
      $('nav-count-assets').textContent = String(state.assets.length);
      const activeAsset = state.assets.find((a) => a.id === state.activeAssetId);
      $('nav-studio-hint').textContent = activeAsset ? (activeAsset.kind === 'video' ? '视频' : activeAsset.kind === 'voiceover' ? '配音' : '图文') : '';
      $('nav-count-publish').textContent = String(state.assets.filter((a) => a.kind === 'video' || a.kind === 'deck').length);

      const counts = {};
      state.assets.forEach((a) => { counts[a.productId] = (counts[a.productId] || 0) + 1; });

      const items = [
        '<div class="v3-rail-section-title">产品品牌</div>',
        '<button class="v3-prod-item ' + (state.selectedProductId === 'all' ? 'active' : '') + '" data-prod="all">' +
          '<span class="v3-dot" style="background:var(--ink-muted)"></span>' +
          '<span class="v3-prod-name">全部产品</span>' +
          '<span class="v3-count tabular">' + state.assets.length + '</span></button>',
        ...state.brands.products.map((p) =>
          '<button class="v3-prod-item ' + (state.selectedProductId === p.id ? 'active' : '') + '" data-prod="' + esc(p.id) + '">' +
            '<span class="v3-dot" style="background:' + esc(p.tokens?.accent || '#6366f1') + '"></span>' +
            '<span class="v3-prod-name">' + esc(p.name) + '</span>' +
            '<span class="v3-count tabular">' + (counts[p.id] || 0) + '</span></button>'
        ),
      ];
      $('rail-products').innerHTML = items.join('');
    }

    function renderTopbar() {
      const bar = $('v3-topbar');
      if (state.view === 'library') {
        const name = state.selectedProductId === 'all' ? '全部资产' : getBrand(state.selectedProductId).name;
        bar.innerHTML =
          '<div class="v3-topbar-left">' +
            '<h1 class="v3-page-title">' + esc(name) + '</h1>' +
            '<span class="v3-meta-inline tabular">' + filteredAssets().length + ' 项</span>' +
          '</div>' +
          '<div class="v3-topbar-right">' +
            '<button class="v3-btn v3-btn-ghost" id="btn-scan-promo">' + ICONS.refresh + '<span>同步 promo-studio</span></button>' +
            '<button class="v3-btn v3-btn-primary" id="btn-open-import">' + ICONS.plus + '<span>导入素材</span></button>' +
          '</div>';
      } else if (state.view === 'studio') {
        const asset = state.assets.find((a) => a.id === state.activeAssetId);
        if (!asset) {
          bar.innerHTML = '<div class="v3-topbar-left"><button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>资产库</span></button><h1 class="v3-page-title">制作台</h1></div>';
        } else {
          const brand = getBrand(asset.productId);
          const deckSwitchers = asset.kind === 'deck'
            ? '<select class="v3-select" id="sel-deck-template" style="width:172px;height:28px;padding:0 8px;">' +
                state.templates.map((t) => '<option value="' + esc(t.id) + '"' + (t.id === (asset.templateId || 'xhs-swiss-grid') ? ' selected' : '') + '>' + esc(t.nameZh) + '</option>').join('') +
              '</select>' +
              '<select class="v3-select" id="sel-deck-aspect" style="width:72px;height:28px;padding:0 6px;">' +
                ['3:4', '4:5', '16:9', '9:16', '1:1'].map((r) => '<option value="' + r + '"' + ((asset.aspectRatio || '3:4') === r ? ' selected' : '') + '>' + r + '</option>').join('') +
              '</select>'
            : '';
          bar.innerHTML =
            '<div class="v3-topbar-left">' +
              '<button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>资产库</span></button>' +
              '<span class="v3-dot" style="background:' + esc(brand.tokens?.accent || '#6366f1') + '"></span>' +
              '<h1 class="v3-page-title">' + esc(asset.title) + '</h1>' +
            '</div>' +
            '<div class="v3-topbar-right">' +
              deckSwitchers +
              '<button class="v3-btn v3-btn-primary" id="btn-go-publish">去发布台</button>' +
            '</div>';
        }
      } else if (state.view === 'publish') {
        bar.innerHTML =
          '<div class="v3-topbar-left"><h1 class="v3-page-title">发布台</h1><span class="v3-meta-inline">多平台分发与回执</span></div>' +
          '<div class="v3-topbar-right"><button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>返回资产库</span></button></div>';
      } else {
        bar.innerHTML =
          '<div class="v3-topbar-left"><h1 class="v3-page-title">品牌与设置</h1></div>' +
          '<div class="v3-topbar-right"><button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>返回资产库</span></button></div>';
      }
    }

    function renderLibrary() {
      const list = filteredAssets();
      const smart = state.smartConfirm
        ? '<div class="v3-smart-confirm">' +
            '<div class="v3-smart-grid">' +
              '<div class="v3-field"><label>产品品牌</label><select class="v3-select" id="sc-product">' +
                state.brands.products.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === state.smartConfirm.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>旗舰模板</label><select class="v3-select" id="sc-template">' +
                state.templates.map((t) => '<option value="' + esc(t.id) + '"' + (t.id === state.smartConfirm.templateId ? ' selected' : '') + '>' + esc(t.nameZh) + '</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>画幅</label><select class="v3-select" id="sc-aspect">' +
                ['3:4', '4:5', '16:9', '9:16', '1:1'].map((r) => '<option value="' + r + '"' + (r === state.smartConfirm.aspectRatio ? ' selected' : '') + '>' + r + '</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>语种与页数</label><div style="display:flex;gap:6px;">' +
                '<select class="v3-select" id="sc-locale"><option value="zh-CN"' + (state.smartConfirm.locale === 'zh-CN' ? ' selected' : '') + '>中文</option><option value="en"' + (state.smartConfirm.locale === 'en' ? ' selected' : '') + '>EN</option></select>' +
                '<input class="v3-input" id="sc-pages" type="number" min="1" max="8" value="' + esc(state.smartConfirm.pageCount || 4) + '" style="width:60px;" />' +
              '</div></div>' +
            '</div>' +
            '<div class="v3-smart-actions">' +
              '<span class="v3-meta-inline">确认后立即生成品牌图文并载入制作台</span>' +
              '<div style="display:flex;gap:6px;">' +
                '<button class="v3-btn v3-btn-ghost" id="btn-cancel-smart">取消</button>' +
                '<button class="v3-btn" id="btn-confirm-smart">复制 BYOA 指令</button>' +
                '<button class="v3-btn v3-btn-primary" id="btn-create-deck"' + (state.creatingDeck ? ' disabled' : '') + '>' + (state.creatingDeck ? '生成中…' : '立即生成') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '';

      const cards = list.length
        ? list.map((a) => {
            const brand = getBrand(a.productId);
            const accent = brand.tokens?.accent || '#2563eb';
            let thumbHtml = '';
            if (a.kind === 'voiceover') {
              thumbHtml =
                '<div class="v3-card-thumb"><div class="v3-vo-thumb">' +
                  '<div class="v3-wave-bars">' +
                    [10, 20, 14, 24, 18, 10, 22, 16, 12, 20, 14, 18, 10, 22, 16].map((h) =>
                      '<span class="v3-wave-bar ' + (state.playingAudioId === a.id ? 'playing' : '') + '" style="height:' + h + 'px;background:' + esc(accent) + ';"></span>'
                    ).join('') +
                  '</div>' +
                  '<button class="v3-btn" data-play-audio="' + esc(a.id) + '">' + (state.playingAudioId === a.id ? '暂停' : '试听') + '</button>' +
                '</div><span class="v3-duration-chip">' + esc(a.voicePersona || 'WAV') + '</span></div>';
            } else if (a.kind === 'deck') {
              thumbHtml =
                '<div class="v3-card-thumb">' +
                  '<div class="v3-deck-mini" style="border-top:3px solid ' + esc(accent) + ';">' +
                    '<div class="v3-deck-mini-top"><span>' + esc(brand.name.toUpperCase()) + ' · DECK</span><span>01 / 04</span></div>' +
                    '<div class="v3-deck-mini-title">' + esc(a.title) + '</div>' +
                    '<div class="v3-deck-mini-grid">' +
                      '<div class="v3-deck-mini-cell"><strong style="color:' + esc(accent) + ';">' + esc(brand.name) + '</strong><span>Brand Kit</span></div>' +
                      '<div class="v3-deck-mini-cell"><strong>4 渠道</strong><span>X · XHS · 公众号</span></div>' +
                    '</div>' +
                  '</div>' +
                  '<span class="v3-duration-chip">' + esc(a.aspectRatio || '3:4') + '</span>' +
                '</div>';
            } else {
              thumbHtml =
                '<div class="v3-card-thumb">' +
                  '<img src="/api/v3/media/stream?assetId=' + encodeURIComponent(a.id) + '&part=cover" alt="" loading="lazy" onerror="this.hidden=true" />' +
                  '<div class="v3-thumb-hover"><span class="v3-play-pill">' + ICONS.play + '</span></div>' +
                  '<span class="v3-duration-chip">' + esc(a.durationSec ? '0:' + String(a.durationSec).padStart(2, '0') : (a.aspectRatio || '16:9')) + '</span>' +
                '</div>';
            }

            return '<article class="v3-card" data-open-asset="' + esc(a.id) + '">' +
              thumbHtml +
              '<div class="v3-card-info">' +
                '<div class="v3-card-title">' + esc(a.title) + '</div>' +
                '<div class="v3-card-sub">' +
                  '<span class="v3-dot" style="background:' + esc(accent) + '"></span>' +
                  '<span>' + esc(brand.name) + '</span>' +
                  '<span>·</span>' +
                  '<span>' + esc(a.aspectRatio || (a.kind === 'voiceover' ? '配音' : '16:9')) + '</span>' +
                  '<span>·</span>' +
                  '<span class="v3-status-dot ' + esc(a.status) + '"></span>' +
                  '<span>' + statusText(a.status) + '</span>' +
                '</div>' +
              '</div>' +
            '</article>';
          }).join('')
        : '<div style="padding:56px;text-align:center;color:var(--ink-muted);">暂无匹配资产</div>';

      return (
        '<div class="v3-command-section">' +
          '<div class="v3-command-bar">' +
            '<input class="v3-omnibox-input" id="v3-omnibox" value="' + esc(state.omniboxPrompt) + '" placeholder="输入一句宣发需求，自动匹配品牌套件与模板创建图文…" />' +
            '<button class="v3-btn v3-btn-primary" id="btn-omnibox-go">创建</button>' +
          '</div>' +
          '<div class="v3-quick-links">' +
            '<span>快速开始：</span>' +
            RECIPES.map((r, i) => '<button class="v3-quick-link" data-recipe="' + i + '">' + esc(r.label) + '</button>').join('') +
          '</div>' +
          smart +
        '</div>' +
        '<div class="v3-toolbar">' +
          '<div class="v3-tabs-inline">' +
            [['all', '全部'], ['deck', '图文'], ['video', '视频'], ['voiceover', '配音']].map(([k, l]) =>
              '<button class="v3-tab-line ' + (state.filterKind === k ? 'active' : '') + '" data-filter-kind="' + k + '">' + l + '</button>'
            ).join('') +
          '</div>' +
          '<div class="v3-toolbar-right">' +
            '<div class="v3-tabs-inline" style="gap:10px;margin-right:4px;">' +
              [['all', '全语种'], ['zh-CN', '中文'], ['en', 'EN']].map(([k, l]) =>
                '<button class="v3-quick-link" style="' + (state.filterLocale === k ? 'color:var(--ink);font-weight:600;' : '') + '" data-filter-locale="' + k + '">' + l + '</button>'
              ).join('') +
            '</div>' +
            '<input class="v3-search-input" id="v3-search" value="' + esc(state.search) + '" placeholder="筛选标题或产品…" />' +
          '</div>' +
        '</div>' +
        '<div class="v3-grid">' + cards + '</div>'
      );
    }

    function renderStudio() {
      const asset = state.assets.find((a) => a.id === state.activeAssetId);
      if (!asset) {
        return '<div style="padding:56px;text-align:center;color:var(--ink-muted);">请从资产库选择一条作品进入制作台</div>';
      }
      const linkedVo = asset.linkedVoiceoverId ? state.assets.find((a) => a.id === asset.linkedVoiceoverId) : null;

      let stageHtml = '';
      if (asset.kind === 'video') {
        stageHtml =
          '<div class="v3-video-stage">' +
            '<video id="v3-video-player" controls preload="metadata" src="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '" poster="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '&part=cover"></video>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              [0.75, 1, 1.25, 1.5, 2].map((r) => '<button class="v3-btn" data-rate="' + r + '">' + r + 'x</button>').join('') +
              '<button class="v3-btn v3-btn-primary" id="btn-capture-cover">截取当前帧为封面</button>' +
            '</div>' +
            (linkedVo ? '<audio controls preload="none" src="/api/v3/media/stream?assetId=' + encodeURIComponent(linkedVo.id) + '" style="height:30px;width:min(480px,90%);"></audio>' : '') +
          '</div>';
      } else if (asset.kind === 'deck') {
        const [cw, ch] = getCanvasDims(asset.aspectRatio || '3:4');
        const availW = Math.max(360, Math.min(760, window.innerWidth - 216 - 316 - 88));
        const availH = Math.max(340, Math.min(560, window.innerHeight - 160));
        const scale = Math.min(availW / cw, availH / ch);
        const previewUrl = '/api/v3/decks/preview?assetId=' + encodeURIComponent(asset.id) + '&slide=' + state.deckSlideIdx + '&v=' + state.deckPreviewNonce;
        const fullUrl = '/api/v3/decks/preview?assetId=' + encodeURIComponent(asset.id);
        stageHtml =
          '<div class="v3-deck-iframe-wrap">' +
            '<iframe class="v3-deck-iframe" id="v3-deck-iframe" src="' + previewUrl + '" style="width:' + cw + 'px;height:' + ch + 'px;transform:translate(-50%,-50%) scale(' + scale.toFixed(4) + ');"></iframe>' +
          '</div>' +
          '<div class="v3-floating-dock">' +
            '<button class="v3-dock-btn" id="btn-slide-prev">←</button>' +
            '<span class="v3-dock-counter tabular">' + String(state.deckSlideIdx + 1).padStart(2, '0') + ' / ' + String(state.deckSlideCount || 1).padStart(2, '0') + '</span>' +
            '<button class="v3-dock-btn" id="btn-slide-next">→</button>' +
            '<span class="v3-dock-sep"></span>' +
            '<button class="v3-dock-btn" data-export-deck="html">HTML</button>' +
            '<button class="v3-dock-btn" data-export-deck="png">PNG</button>' +
            '<button class="v3-dock-btn" data-export-deck="pptx">PPTX</button>' +
            '<span class="v3-dock-sep"></span>' +
            '<a class="v3-dock-btn" href="' + fullUrl + '" target="_blank" rel="noopener">' + ICONS.expand + '</a>' +
          '</div>';
      } else {
        stageHtml =
          '<div class="v3-video-stage">' +
            '<div style="font-size:15px;font-weight:600;">' + esc(asset.title) + '</div>' +
            '<audio controls style="width:min(480px,90%);" src="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '"></audio>' +
          '</div>';
      }

      let inspectorHtml = '';
      if (state.inspectorTab === 'meta') {
        inspectorHtml =
          '<div class="v3-field"><label>标题</label><input class="v3-input" id="ed-title" value="' + esc(asset.title) + '" /></div>' +
          '<div class="v3-field"><label>归属产品</label><select class="v3-select" id="ed-product">' +
            state.brands.products.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === asset.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
          '</select></div>' +
          '<div class="v3-field"><label>项目 / 版本</label><input class="v3-input" id="ed-project" value="' + esc(asset.projectId || '') + '" placeholder="v3.0" /></div>' +
          '<div class="v3-field"><label>发布状态</label><select class="v3-select" id="ed-status">' +
            [['draft', '草稿'], ['review', '待审'], ['published', '已发布']].map(([k, l]) =>
              '<option value="' + k + '"' + (asset.status === k ? ' selected' : '') + '>' + l + '</option>'
            ).join('') +
          '</select></div>' +
          '<div class="v3-field"><label>本地路径</label><input class="v3-input" value="' + esc(asset.filePath) + '" readonly style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);" /></div>' +
          '<button class="v3-btn v3-btn-primary" id="btn-save-meta" style="width:100%;height:32px;margin-top:4px;">保存修改</button>';
      } else if (state.inspectorTab === 'copy') {
        const ch = state.activeCopyChannel || 'xhs';
        const copyText = asset.publishCopies?.[ch]?.body || '';
        const chLabels = { x: 'X (Twitter)', xhs: '小红书', wechat: '公众号', youtube: 'YouTube' };
        inspectorHtml =
          '<div class="v3-seg">' +
            [['x', 'X'], ['xhs', '小红书'], ['wechat', '公众号'], ['youtube', 'YouTube']].map(([k, l]) =>
              '<button class="v3-seg-btn ' + (ch === k ? 'active' : '') + '" data-copy-tab="' + k + '">' + l + '</button>'
            ).join('') +
          '</div>' +
          '<div class="v3-field" style="flex:1;display:flex;flex-direction:column;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<label>' + esc(chLabels[ch]) + ' 文案</label>' +
              '<span class="v3-meta-inline tabular">' + copyText.length + ' 字</span>' +
            '</div>' +
            '<textarea class="v3-textarea" id="ed-copy-active" rows="13" style="flex:1;resize:none;line-height:1.6;" placeholder="点击下方按钮一键生成四端适配文案…">' + esc(copyText) + '</textarea>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button class="v3-btn" id="btn-copy-active" style="flex:1;height:32px;">' + ICONS.copy + '<span>复制文案</span></button>' +
            '<button class="v3-btn" id="btn-save-copy-active" style="flex:1;height:32px;">保存</button>' +
          '</div>' +
          '<button class="v3-btn v3-btn-primary" id="btn-gen-copy" style="width:100%;height:32px;">AI 一键生成四端文案</button>';
      } else {
        inspectorHtml =
          '<div class="v3-field"><label>修改意见（BYOA Agent 返工交接）</label><textarea class="v3-textarea" id="ed-rework-note" rows="8" style="line-height:1.6;" placeholder="例如：前 3 秒加快节奏、换英文配音、突出多 Agent 并发看板…"></textarea></div>' +
          '<button class="v3-btn v3-btn-primary" id="btn-copy-rework" style="width:100%;height:32px;">复制带路径的返工指令</button>';
      }

      return (
        '<div class="v3-studio-split">' +
          '<div class="v3-stage-pane">' + stageHtml + '</div>' +
          '<aside class="v3-inspector">' +
            '<div class="v3-inspector-tabs">' +
              [['meta', '属性'], ['copy', '四端文案'], ['rework', 'AI 返工']].map(([k, l]) =>
                '<button class="v3-tab-line ' + (state.inspectorTab === k ? 'active' : '') + '" data-inspector-tab="' + k + '">' + l + '</button>'
              ).join('') +
            '</div>' +
            '<div class="v3-inspector-body">' + inspectorHtml + '</div>' +
          '</aside>' +
        '</div>'
      );
    }

    function renderPublish() {
      const ready = filteredAssets().filter((a) => a.kind === 'video' || a.kind === 'deck');
      const an = state.analytics || { totalAssets: state.assets.length, videos: 0, voiceovers: 0, decks: 0, published: 0, copyReady: 0, productsCovered: state.brands.products.length };

      const summary =
        '<div class="v3-summary-bar">' +
          '<div class="v3-stat-inline"><span class="v3-stat-num">' + an.totalAssets + '</span><span class="v3-stat-lbl">总资产</span></div>' +
          '<div class="v3-stat-inline"><span class="v3-stat-num">' + an.videos + '</span><span class="v3-stat-lbl">视频</span></div>' +
          '<div class="v3-stat-inline"><span class="v3-stat-num">' + an.voiceovers + '</span><span class="v3-stat-lbl">配音</span></div>' +
          '<div class="v3-stat-inline"><span class="v3-stat-num">' + an.copyReady + '</span><span class="v3-stat-lbl">文案就绪</span></div>' +
          '<div class="v3-stat-inline"><span class="v3-stat-num">' + an.published + '</span><span class="v3-stat-lbl">已发布</span></div>' +
        '</div>';

      const rows = ready.map((a) => {
        const brand = getBrand(a.productId);
        const accent = brand.tokens?.accent || '#6366f1';
        const copies = a.publishCopies || {};
        const hasCopy = Boolean(copies.x?.body || copies.xhs?.body);
        const thumb = a.kind === 'deck'
          ? '<div class="v3-pub-thumb" style="border-top:2px solid ' + esc(accent) + ';">' + ICONS.layers + '</div>'
          : '<div class="v3-pub-thumb"><img src="/api/v3/media/stream?assetId=' + encodeURIComponent(a.id) + '&part=cover" alt="" loading="lazy" onerror="this.hidden=true" /></div>';

        const chs = [['x', 'X'], ['xhs', '小红书'], ['wechat', '公众号'], ['youtube', 'YT']].map(([k, lbl]) => {
          const ok = Boolean(copies[k]?.body);
          return '<span class="v3-ch-item ' + (ok ? 'ready' : '') + '"><span class="v3-ch-dot"></span>' + lbl + '</span>';
        }).join('');

        return '<article class="v3-pub-row" data-open-asset="' + esc(a.id) + '">' +
          thumb +
          '<div style="min-width:0;display:flex;flex-direction:column;gap:2px;">' +
            '<div class="v3-card-title">' + esc(a.title) + '</div>' +
            '<div class="v3-card-sub">' +
              '<span class="v3-dot" style="background:' + esc(accent) + '"></span>' +
              '<span>' + esc(brand.name) + '</span>' +
              '<span>·</span>' +
              '<span class="v3-status-dot ' + esc(a.status) + '"></span>' +
              '<span>' + statusText(a.status) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="v3-pub-ch-list">' + chs + '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;">' +
            (hasCopy
              ? '<button class="v3-btn" data-pub-copy="' + esc(a.id) + ':xhs">复制小红书</button>'
              : '<button class="v3-btn v3-btn-primary" data-pub-gen="' + esc(a.id) + '">生成文案</button>') +
            '<button class="v3-btn v3-btn-ghost" data-pub-bundle="' + esc(a.id) + '">发布包</button>' +
            '<button class="v3-btn v3-btn-ghost" data-mark-published="' + esc(a.id) + '">' + (a.status === 'published' ? '已发布' : '标记发布') + '</button>' +
          '</div>' +
        '</article>';
      }).join('');

      return summary + '<div class="v3-table-list">' + rows + '</div>';
    }

    function renderSettings() {
      const c = state.brands.creator;
      return (
        '<div style="max-width:680px;display:flex;flex-direction:column;gap:24px;">' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<div style="font-size:13.5px;font-weight:600;">创作者档案</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
              '<div class="v3-field"><label>署名</label><input class="v3-input" id="set-creator-name" value="' + esc(c.name) + '" /></div>' +
              '<div class="v3-field"><label>Handle</label><input class="v3-input" id="set-creator-handle" value="' + esc(c.handle) + '" /></div>' +
            '</div>' +
            '<div class="v3-field"><label>promo-studio 本地目录</label><input class="v3-input" id="set-promo-dir" value="' + esc(state.brands.promoStudioDir || '') + '" /></div>' +
            '<div style="display:flex;gap:8px;"><button class="v3-btn v3-btn-primary" id="btn-save-settings">保存设置</button><button class="v3-btn" id="btn-settings-scan">重新扫描</button></div>' +
          '</div>' +
          '<div style="border-top:1px solid var(--border);padding-top:18px;">' +
            '<div style="font-size:13.5px;font-weight:600;margin-bottom:12px;">产品 Brand Kit（' + state.brands.products.length + '）</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px;">' +
              state.brands.products.map((p) =>
                '<div style="padding:10px 12px;border-radius:7px;border:1px solid var(--border);display:flex;flex-direction:column;gap:3px;">' +
                  '<div style="display:flex;align-items:center;gap:7px;font-weight:500;"><span class="v3-dot" style="background:' + esc(p.tokens?.accent || '#6366f1') + '"></span>' + esc(p.name) + '</div>' +
                  '<div style="font-size:11.5px;color:var(--ink-muted);">' + esc(p.tagline) + '</div>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderContent() {
      const container = $('v3-content');
      container.classList.toggle('flush', state.view === 'studio');
      if (state.view === 'library') container.innerHTML = renderLibrary();
      else if (state.view === 'studio') container.innerHTML = renderStudio();
      else if (state.view === 'publish') container.innerHTML = renderPublish();
      else container.innerHTML = renderSettings();
    }

    function renderAll() {
      applyTheme();
      renderRail();
      renderTopbar();
      renderContent();
    }

    async function refreshData() {
      const [brands, assetsRes, tplRes, anRes] = await Promise.all([
        api('/api/v3/brands'),
        api('/api/v3/assets'),
        api('/api/v3/templates').catch(() => ({ templates: [] })),
        api('/api/v3/analytics').catch(() => ({ analytics: null })),
      ]);
      state.brands = brands;
      state.assets = assetsRes.assets || [];
      state.templates = tplRes.templates || [];
      state.analytics = anRes.analytics || null;
      renderAll();
    }

    async function scanPromo() {
      showToast('正在同步 promo-studio…');
      const res = await api('/api/v3/assets/scan-promo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      await refreshData();
      showToast('已同步 ' + res.scannedCount + ' 项资产');
    }

    function openImportModal() {
      $('imp-product').innerHTML = state.brands.products.map((p) =>
        '<option value="' + esc(p.id) + '"' + (p.id === state.selectedProductId ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      ).join('');
      $('modal-import').hidden = false;
      $('imp-title').focus();
    }
    function closeImportModal() { $('modal-import').hidden = true; }

    document.addEventListener('click', async (e) => {
      const target = e.target.closest('button, article');
      if (!target) return;

      if (target.id === 'btn-toggle-theme') {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('aimake_v3_theme', state.theme);
        applyTheme();
        return;
      }
      if (target.dataset.recipe !== undefined) {
        const r = RECIPES[Number(target.dataset.recipe)];
        if (r) {
          state.omniboxPrompt = r.prompt;
          try {
            const res = await api('/api/v3/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: r.prompt, selectedProductId: state.selectedProductId }) });
            state.smartConfirm = res.plan;
            state.agents = res.agents || [];
          } catch {}
          renderContent();
        }
        return;
      }
      if (target.dataset.view) { setView(target.dataset.view); return; }
      if (target.dataset.prod) { state.selectedProductId = target.dataset.prod; renderAll(); return; }
      if (target.dataset.filterKind) { state.filterKind = target.dataset.filterKind; renderContent(); return; }
      if (target.dataset.filterLocale) { state.filterLocale = target.dataset.filterLocale; renderContent(); return; }
      if (target.dataset.playAudio) { toggleInlineAudio(target.dataset.playAudio, e); return; }
      if (target.dataset.inspectorTab) { state.inspectorTab = target.dataset.inspectorTab; renderContent(); return; }
      if (target.dataset.copyTab) { state.activeCopyChannel = target.dataset.copyTab; renderContent(); return; }
      if (target.dataset.rate) {
        const v = $('v3-video-player');
        if (v) { v.playbackRate = Number(target.dataset.rate); showToast('倍速 ' + target.dataset.rate + 'x'); }
        return;
      }
      if (target.dataset.markPublished) {
        e.stopPropagation();
        await api('/api/v3/assets/' + encodeURIComponent(target.dataset.markPublished), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'published' }) });
        await refreshData();
        showToast('已标记为已发布');
        return;
      }
      if (target.id === 'btn-scan-promo' || target.id === 'btn-settings-scan') { await scanPromo(); return; }
      if (target.id === 'btn-open-import') { openImportModal(); return; }
      if (target.id === 'btn-close-import' || target.id === 'btn-cancel-import') { closeImportModal(); return; }
      if (target.id === 'btn-submit-import') {
        const title = $('imp-title').value.trim();
        const filePath = $('imp-filepath').value.trim();
        if (!title || !filePath) { showToast('请填写标题与路径'); return; }
        const res = await api('/api/v3/assets/import', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind: $('imp-kind').value, title, productId: $('imp-product').value, projectId: $('imp-project').value.trim(), sourcePlatform: $('imp-platform').value, aspectRatio: $('imp-aspect').value, locale: $('imp-locale').value, filePath }),
        });
        closeImportModal();
        await refreshData();
        openAsset(res.asset.id);
        return;
      }
      if (target.id === 'btn-back-lib') { setView('library'); return; }
      if (target.id === 'btn-go-publish') { setView('publish'); return; }
      if (target.dataset.exportDeck && state.activeAssetId) {
        const fmt = target.dataset.exportDeck;
        showToast('正在导出 ' + fmt.toUpperCase() + '…');
        try {
          const res = await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/export', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: fmt }) });
          showToast('已导出至 ' + res.outputDir);
        } catch (err) { showToast('导出失败：' + (err?.message || '')); }
        return;
      }
      if (target.dataset.pubBundle) {
        e.stopPropagation();
        const res = await api('/api/v3/assets/' + encodeURIComponent(target.dataset.pubBundle) + '/publish-bundle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        await refreshData();
        showToast('已生成发布包：' + res.bundleDir);
        return;
      }
      if (target.dataset.pubGen) {
        e.stopPropagation();
        await api('/api/v3/assets/' + encodeURIComponent(target.dataset.pubGen) + '/generate-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        await refreshData();
        showToast('已生成四端文案');
        return;
      }
      if (target.dataset.pubCopy) {
        e.stopPropagation();
        const [aid, ch] = target.dataset.pubCopy.split(':');
        const txt = state.assets.find((a) => a.id === aid)?.publishCopies?.[ch]?.body || '';
        if (txt) { await navigator.clipboard?.writeText(txt).catch(() => {}); showToast('已复制文案'); }
        return;
      }
      if (target.id === 'btn-copy-active') {
        const txt = $('ed-copy-active')?.value || '';
        if (txt) { await navigator.clipboard?.writeText(txt).catch(() => {}); showToast('已复制文案'); }
        return;
      }
      if (target.id === 'btn-save-copy-active' && state.activeAssetId) {
        const asset = state.assets.find((a) => a.id === state.activeAssetId);
        const nextCopies = { ...(asset?.publishCopies || {}), [state.activeCopyChannel]: { body: $('ed-copy-active')?.value || '' } };
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ publishCopies: nextCopies }) });
        await refreshData();
        showToast('已保存');
        return;
      }
      if (target.id === 'btn-slide-prev') { state.deckSlideIdx = Math.max(0, state.deckSlideIdx - 1); renderContent(); return; }
      if (target.id === 'btn-slide-next') { state.deckSlideIdx = Math.min(Math.max(0, (state.deckSlideCount || 1) - 1), state.deckSlideIdx + 1); renderContent(); return; }
      if (target.id === 'btn-gen-copy' && state.activeAssetId) {
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/generate-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        await refreshData();
        showToast('已生成四端文案');
        return;
      }
      if (target.id === 'btn-omnibox-go') {
        const val = ($('v3-omnibox')?.value || '').trim();
        if (!val) return;
        state.omniboxPrompt = val;
        const res = await api('/api/v3/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: val, selectedProductId: state.selectedProductId }) });
        state.smartConfirm = res.plan;
        state.agents = res.agents || [];
        renderContent();
        return;
      }
      if (target.id === 'btn-cancel-smart') { state.smartConfirm = null; renderContent(); return; }
      if (target.id === 'btn-create-deck' && state.smartConfirm) {
        state.creatingDeck = true;
        renderContent();
        const res = await api('/api/v3/create', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ prompt: state.smartConfirm.prompt, title: state.smartConfirm.title, productId: $('sc-product')?.value || state.smartConfirm.productId, templateId: $('sc-template')?.value || state.smartConfirm.templateId, aspectRatio: $('sc-aspect')?.value || state.smartConfirm.aspectRatio, locale: $('sc-locale')?.value || state.smartConfirm.locale, pageCount: Number($('sc-pages')?.value || 4) }),
        });
        state.smartConfirm = null;
        state.creatingDeck = false;
        await refreshData();
        openAsset(res.asset.id);
        showToast('已生成并载入制作台');
        return;
      }
      if (target.id === 'btn-confirm-smart' && state.smartConfirm) {
        await navigator.clipboard?.writeText('[Aimake BYOA] ' + state.smartConfirm.prompt).catch(() => {});
        state.smartConfirm = null;
        renderContent();
        showToast('已复制 BYOA 指令');
        return;
      }
      if (target.id === 'btn-capture-cover' && state.activeAssetId) {
        const v = $('v3-video-player');
        const timeSec = v ? Number(v.currentTime.toFixed(2)) : 1;
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/capture-cover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ timeSec }) });
        await refreshData();
        showToast('已截取封面');
        return;
      }
      if (target.id === 'btn-save-meta' && state.activeAssetId) {
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId), { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: $('ed-title').value.trim(), productId: $('ed-product').value, projectId: $('ed-project').value.trim(), status: $('ed-status').value }) });
        await refreshData();
        showToast('已保存');
        return;
      }
      if (target.id === 'btn-copy-rework' && state.activeAssetId) {
        const asset = state.assets.find((a) => a.id === state.activeAssetId);
        const note = $('ed-rework-note')?.value.trim() || '';
        await navigator.clipboard?.writeText('[Aimake 返工] ' + asset.title + '\\n' + asset.filePath + '\\n' + note).catch(() => {});
        showToast('已复制返工指令');
        return;
      }
      if (target.id === 'btn-save-settings') {
        await api('/api/v3/brands', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ creator: { ...state.brands.creator, name: $('set-creator-name').value.trim(), handle: $('set-creator-handle').value.trim() }, promoStudioDir: $('set-promo-dir').value.trim() }) });
        await refreshData();
        showToast('设置已保存');
        return;
      }
      if (target.dataset.openAsset) openAsset(target.dataset.openAsset);
    });

    document.addEventListener('change', async (e) => {
      if ((e.target.id === 'sel-deck-template' || e.target.id === 'sel-deck-aspect') && state.activeAssetId) {
        await api('/api/v3/decks/update', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ assetId: state.activeAssetId, templateId: $('sel-deck-template')?.value, aspectRatio: $('sel-deck-aspect')?.value }) });
        state.deckPreviewNonce += 1;
        await refreshData();
        showToast('已切换模板');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'v3-search') { state.search = e.target.value; renderContent(); }
      else if (e.target.id === 'v3-omnibox') { state.omniboxPrompt = e.target.value; }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('modal-import').hidden) closeImportModal();
        else if (state.smartConfirm) { state.smartConfirm = null; renderContent(); }
      }
      if (e.key === 'Enter' && document.activeElement?.id === 'v3-omnibox') $('btn-omnibox-go')?.click();
    });

    applyTheme();
    refreshData().then(async () => {
      if (state.assets.length === 0) await scanPromo().catch(() => {});
    });
  })();
  </script>
</body>
</html>`;
}
