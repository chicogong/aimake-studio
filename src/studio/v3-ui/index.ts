import { V3_STUDIO_CSS } from './styles.js';

export function renderV3StudioHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Aimake Studio v3.0 · 品牌宣发与视频总控台</title>
  <style>${V3_STUDIO_CSS}</style>
</head>
<body>
  <div class="v3-app" id="v3-root">
    <!-- Fixed 232px Left Rail (Linear / Frame.io V4 style) -->
    <aside class="v3-rail" aria-label="主导航">
      <div class="v3-brand-header">
        <div class="v3-brand-logo">
          <span class="v3-brand-mark">A</span>
          <span>Aimake Studio</span>
        </div>
        <span class="v3-version-pill">v3.1</span>
      </div>

      <nav class="v3-nav" aria-label="一级视图">
        <button class="v3-nav-btn active" data-view="library">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
            <span>资产库</span>
          </span>
          <span class="v3-count tabular" id="nav-count-assets">0</span>
        </button>
        <button class="v3-nav-btn" data-view="studio">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>
            <span>制作台</span>
          </span>
          <span class="v3-count" id="nav-studio-hint">未选</span>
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
        <div class="v3-rail-section-title">产品与项目品牌</div>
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
            <svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
            <span id="theme-label">切换浅色画室</span>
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

  <!-- Import External Video/Voiceover Modal -->
  <div class="v3-modal-backdrop" id="modal-import" hidden>
    <div class="v3-modal" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 id="import-modal-title" style="margin:0;font-size:15px;">导入外部 AI 视频 / 配音</h3>
        <button class="v3-btn v3-btn-ghost" id="btn-close-import">Esc</button>
      </div>
      <div class="v3-field">
        <label>资产类型</label>
        <select class="v3-select" id="imp-kind">
          <option value="video">视频（MP4 / MOV）</option>
          <option value="voiceover">配音（WAV / MP3 / M4A）</option>
        </select>
      </div>
      <div class="v3-field">
        <label>标题</label>
        <input class="v3-input" id="imp-title" placeholder="例如：WorkDeck v1.4 Veo 产品片" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="v3-field">
          <label>归属产品</label>
          <select class="v3-select" id="imp-product"></select>
        </div>
        <div class="v3-field">
          <label>项目 / 版本标签</label>
          <input class="v3-input" id="imp-project" placeholder="例如：v3.0 / EP09" />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
        <div class="v3-field">
          <label>来源 AI 平台</label>
          <select class="v3-select" id="imp-platform">
            <option value="promo-studio">Promo Studio</option>
            <option value="veo">Google Veo</option>
            <option value="sora">OpenAI Sora</option>
            <option value="kling">可灵 Kling</option>
            <option value="runway">Runway</option>
            <option value="heygen">HeyGen</option>
            <option value="cosyvoice">CosyVoice</option>
            <option value="local">本地制作</option>
          </select>
        </div>
        <div class="v3-field">
          <label>画幅</label>
          <select class="v3-select" id="imp-aspect">
            <option value="16:9">16:9 横屏</option>
            <option value="9:16">9:16 竖屏</option>
            <option value="3:4">3:4 卡片</option>
            <option value="1:1">1:1 方形</option>
          </select>
        </div>
        <div class="v3-field">
          <label>语种</label>
          <select class="v3-select" id="imp-locale">
            <option value="zh-CN">中文</option>
            <option value="en">English</option>
            <option value="bilingual">双语</option>
          </select>
        </div>
      </div>
      <div class="v3-field">
        <label>本地文件绝对路径</label>
        <input class="v3-input" id="imp-filepath" placeholder="/Users/.../output.mp4" />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
        <button class="v3-btn" id="btn-cancel-import">取消</button>
        <button class="v3-btn v3-btn-primary" id="btn-submit-import">加入资产库</button>
      </div>
    </div>
  </div>

  <!-- Safe Bottom-Right Toast -->
  <div class="v3-toast" id="v3-toast" role="status" aria-live="polite"></div>

  <script>
  (() => {
    const state = {
      view: 'library',
      theme: localStorage.getItem('aimake_v3_theme') || 'dark',
      selectedProductId: 'all',
      filterKind: 'all',
      filterLocale: 'all',
      filterStatus: 'all',
      search: '',
      brands: { creator: { name: 'Chico Gong', handle: '@chicogong', defaultLocale: 'zh-CN', socialAccounts: {} }, products: [], promoStudioDir: '' },
      assets: [],
      activeAssetId: null,
      inspectorTab: 'meta',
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
      { label: 'WorkDeck 小红书杂志卡', prompt: '给 WorkDeck 制作一套 4 页小红书瑞士网格杂志卡，强调多 Agent 任务调度与实时看板' },
      { label: '苹果风 Bento 卖点图', prompt: '给 Aimake Studio 制作一套 16:9 苹果风 Bento 卖点发布图' },
      { label: '暗黑剧场产品发布', prompt: '给 PhotoCarry 制作一套暗黑剧场风格的产品发布横版卡片' },
      { label: '9:16 品牌视频封面', prompt: '给 WorkDeck 制作一张 9:16 竖屏品牌视频封面' },
    ];

    const ICONS = {
      spark: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
      play: '<svg class="v3-ico" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;"><polygon points="8,5 19,12 8,19"/></svg>',
      refresh: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
      plus: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
      back: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
      send: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
      copy: '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
      download: '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
      expand: '<svg class="v3-ico" viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
      check: '<svg class="v3-ico" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
      film: '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 12h20"/></svg>',
      layers: '<svg class="v3-ico" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    };

    function applyTheme() {
      if (state.theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      const lbl = $('theme-label');
      if (lbl) lbl.textContent = state.theme === 'light' ? '切换深色暗室' : '切换浅色画室';
    }

    const globalAudio = new Audio();
    globalAudio.addEventListener('ended', () => {
      state.playingAudioId = null;
      renderContent();
    });

    const $ = (id) => document.getElementById(id);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    let toastTimer = null;
    function showToast(msg) {
      const el = $('v3-toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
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
        tokens: { primary: '#18181b', accent: '#3b82f6', surface: '#fafaf9', fontZh: 'Noto Sans SC', fontEn: 'Inter', fontMono: 'JetBrains Mono' },
      };
    }

    // Visual-first sorting: Decks & Videos (with cover thumbnails first) always surface before raw voiceovers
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
          if (state.filterStatus !== 'all' && a.status !== state.filterStatus) return false;
          if (q && !(a.title.toLowerCase().includes(q) || a.productId.toLowerCase().includes(q) || (a.projectId || '').toLowerCase().includes(q))) return false;
          return true;
        })
        .sort((a, b) => {
          const diff = visualScore(b) - visualScore(a);
          if (diff !== 0) return diff;
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
    }

    function setView(view) {
      state.view = view;
      renderAll();
    }

    function getDeckTemplateId(asset) {
      return asset?.templateId || 'xhs-swiss-grid';
    }

    function getCanvasDims(aspect) {
      if (aspect === '16:9') return [1920, 1080];
      if (aspect === '9:16') return [1080, 1920];
      if (aspect === '4:5') return [1080, 1350];
      if (aspect === '1:1') return [1080, 1080];
      return [1080, 1440];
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
      if (asset && asset.kind === 'deck') {
        syncDeckSlideCount(assetId);
      }
    }

    function toggleInlineAudio(assetId, e) {
      if (e) e.stopPropagation();
      if (state.playingAudioId === assetId && !globalAudio.paused) {
        globalAudio.pause();
        state.playingAudioId = null;
      } else {
        globalAudio.src = '/api/v3/media/stream?assetId=' + encodeURIComponent(assetId);
        globalAudio.play().catch(() => showToast('音频文件暂不可播放'));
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
      $('nav-studio-hint').textContent = activeAsset ? (activeAsset.kind === 'video' ? '视频' : activeAsset.kind === 'voiceover' ? '配音' : '图文') : '未选';
      $('nav-count-publish').textContent = String(state.assets.filter((a) => a.kind === 'video' || a.kind === 'deck').length);

      const counts = {};
      state.assets.forEach((a) => { counts[a.productId] = (counts[a.productId] || 0) + 1; });

      const items = [
        '<div class="v3-rail-section-title">产品与项目品牌</div>',
        '<button class="v3-prod-item ' + (state.selectedProductId === 'all' ? 'active' : '') + '" data-prod="all">' +
          '<span class="v3-dot" style="background:#60a5fa"></span>' +
          '<span class="v3-prod-name">全部产品</span>' +
          '<span class="v3-count tabular">' + state.assets.length + '</span></button>',
        ...state.brands.products.map((p) =>
          '<button class="v3-prod-item ' + (state.selectedProductId === p.id ? 'active' : '') + '" data-prod="' + esc(p.id) + '">' +
            '<span class="v3-dot" style="background:' + esc(p.tokens?.accent || '#3b82f6') + '"></span>' +
            '<span class="v3-prod-name">' + esc(p.name) + '</span>' +
            '<span class="v3-count tabular">' + (counts[p.id] || 0) + '</span></button>'
        ),
      ];
      $('rail-products').innerHTML = items.join('');
    }

    function renderTopbar() {
      const bar = $('v3-topbar');
      if (state.view === 'library') {
        const currentBrand = state.selectedProductId === 'all' ? '全部产品资产库' : getBrand(state.selectedProductId).name + ' · 资产库';
        bar.innerHTML =
          '<div class="v3-topbar-left">' +
            '<h1 class="v3-page-title">' + esc(currentBrand) + '</h1>' +
            '<span class="v3-version-pill tabular">' + filteredAssets().length + ' 项资产</span>' +
          '</div>' +
          '<div class="v3-topbar-right">' +
            '<button class="v3-btn" id="btn-scan-promo">' + ICONS.refresh + '<span>同步 promo-studio</span></button>' +
            '<button class="v3-btn v3-btn-primary" id="btn-open-import">' + ICONS.plus + '<span>导入视频 / 配音</span></button>' +
          '</div>';
      } else if (state.view === 'studio') {
        const asset = state.assets.find((a) => a.id === state.activeAssetId);
        if (!asset) {
          bar.innerHTML = '<div class="v3-topbar-left"><button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>返回资产库</span></button><h1 class="v3-page-title">制作台</h1></div>';
        } else {
          const brand = getBrand(asset.productId);
          const deckSwitchers = asset.kind === 'deck'
            ? '<select class="v3-select" id="sel-deck-template" style="width:196px;height:32px;padding:0 10px;">' +
                state.templates.map((t) => '<option value="' + esc(t.id) + '"' + (t.id === getDeckTemplateId(asset) ? ' selected' : '') + '>' + esc(t.nameZh) + '</option>').join('') +
              '</select>' +
              '<select class="v3-select" id="sel-deck-aspect" style="width:82px;height:32px;padding:0 8px;">' +
                ['3:4', '4:5', '16:9', '9:16', '1:1'].map((r) => '<option value="' + r + '"' + ((asset.aspectRatio || '3:4') === r ? ' selected' : '') + '>' + r + '</option>').join('') +
              '</select>'
            : '';
          bar.innerHTML =
            '<div class="v3-topbar-left">' +
              '<button class="v3-btn v3-btn-ghost" id="btn-back-lib">' + ICONS.back + '<span>资产库</span></button>' +
              '<span class="v3-tag"><span class="v3-dot" style="background:' + esc(brand.tokens?.accent || '#3b82f6') + '"></span>' + esc(brand.name) + '</span>' +
              '<h1 class="v3-page-title">' + esc(asset.title) + '</h1>' +
            '</div>' +
            '<div class="v3-topbar-right">' +
              deckSwitchers +
              '<button class="v3-btn v3-btn-accent" id="btn-go-publish">' + ICONS.send + '<span>去发布台</span></button>' +
            '</div>';
        }
      } else if (state.view === 'publish') {
        bar.innerHTML =
          '<div class="v3-topbar-left"><h1 class="v3-page-title">发布台 · 多平台分发与回执</h1></div>' +
          '<div class="v3-topbar-right"><button class="v3-btn" id="btn-back-lib">' + ICONS.back + '<span>返回资产库</span></button></div>';
      } else {
        bar.innerHTML =
          '<div class="v3-topbar-left"><h1 class="v3-page-title">品牌与设置</h1></div>' +
          '<div class="v3-topbar-right"><button class="v3-btn" id="btn-back-lib">' + ICONS.back + '<span>返回资产库</span></button></div>';
      }
    }

    function buildSmartConfirm(promptText) {
      const lower = promptText.toLowerCase();
      let matchedProduct = state.selectedProductId !== 'all' ? state.selectedProductId : 'aimake-studio';
      for (const p of state.brands.products) {
        if (lower.includes(p.id.toLowerCase()) || lower.includes(p.name.toLowerCase())) {
          matchedProduct = p.id;
          break;
        }
      }
      return {
        prompt: promptText,
        title: promptText.slice(0, 24),
        productId: matchedProduct,
        templateId: 'xhs-swiss-grid',
        aspectRatio: '3:4',
        locale: 'zh-CN',
        pageCount: 4,
      };
    }

    function renderStatusPill(status) {
      const cls = status === 'published' ? 'published' : status === 'review' ? 'review' : 'draft';
      const label = status === 'published' ? '已发布' : status === 'review' ? '待审' : '草稿';
      return '<span class="v3-status-pill ' + cls + '">' + label + '</span>';
    }

    function renderLibrary() {
      const list = filteredAssets();
      const smart = state.smartConfirm
        ? '<div class="v3-smart-confirm">' +
            '<div class="v3-smart-grid">' +
              '<div class="v3-field"><label>归属产品品牌</label><select class="v3-select" id="sc-product">' +
                state.brands.products.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === state.smartConfirm.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>8 套旗舰模板</label><select class="v3-select" id="sc-template">' +
                state.templates.map((t) => '<option value="' + esc(t.id) + '"' + (t.id === state.smartConfirm.templateId ? ' selected' : '') + '>' + esc(t.nameZh) + ' (' + esc(t.defaultAspect) + ')</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>画幅比例</label><select class="v3-select" id="sc-aspect">' +
                ['3:4', '4:5', '16:9', '9:16', '1:1'].map((r) => '<option value="' + r + '"' + (r === state.smartConfirm.aspectRatio ? ' selected' : '') + '>' + r + '</option>').join('') +
              '</select></div>' +
              '<div class="v3-field"><label>语种与页数</label><div style="display:flex;gap:6px;">' +
                '<select class="v3-select" id="sc-locale"><option value="zh-CN"' + (state.smartConfirm.locale === 'zh-CN' ? ' selected' : '') + '>中文</option><option value="en"' + (state.smartConfirm.locale === 'en' ? ' selected' : '') + '>EN</option></select>' +
                '<input class="v3-input" id="sc-pages" type="number" min="1" max="8" value="' + esc(state.smartConfirm.pageCount || 4) + '" style="width:68px;" />' +
              '</div></div>' +
            '</div>' +
            '<div class="v3-smart-actions">' +
              '<div class="v3-agent-pills">' +
                '<span style="font-size:11.5px;color:var(--ink-muted);">本机 Agent：</span>' +
                (state.agents.filter((a) => a.installed).slice(0, 4).map((a) => '<span class="v3-tag">' + esc(a.name) + '</span>').join('') || '<span class="v3-tag">内置零依赖生成</span>') +
              '</div>' +
              '<div style="display:flex;gap:8px;">' +
                '<button class="v3-btn" id="btn-cancel-smart">取消</button>' +
                '<button class="v3-btn" id="btn-confirm-smart">复制 BYOA 指令</button>' +
                '<button class="v3-btn v3-btn-accent" id="btn-create-deck"' + (state.creatingDeck ? ' disabled' : '') + '>' + (state.creatingDeck ? '生成中…' : '立即生成品牌图文') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '';

      const cards = list.length
        ? list.map((a) => {
            const brand = getBrand(a.productId);
            const accent = brand.tokens?.accent || '#3b82f6';
            const mediaHtml = a.kind === 'voiceover'
              ? '<div class="v3-card-media voiceover">' +
                  '<div class="v3-wave-bars">' +
                    [14, 24, 18, 30, 22, 12, 28, 20, 16, 26, 18, 22, 14, 28, 20, 12].map((h) =>
                      '<span class="v3-wave-bar ' + (state.playingAudioId === a.id ? 'playing' : '') + '" style="height:' + h + 'px;background:' + esc(accent) + ';"></span>'
                    ).join('') +
                  '</div>' +
                  '<button class="v3-btn" data-play-audio="' + esc(a.id) + '">' + (state.playingAudioId === a.id ? '⏸ 暂停试听' : '▶ 原位试听') + '</button>' +
                  (a.voicePersona ? '<span class="v3-media-badge-tl">' + esc(a.voicePersona) + '</span>' : '') +
                '</div>'
              : a.kind === 'deck'
                ? '<div class="v3-card-media deck-thumb" style="border-top:3px solid ' + esc(accent) + ';">' +
                    '<div style="display:flex;align-items:center;gap:6px;width:100%;justify-content:space-between;">' +
                      '<span class="v3-tag">' + ICONS.layers + '<span>旗舰图文</span></span>' +
                      '<span class="v3-version-pill">' + esc(a.aspectRatio || '3:4') + '</span>' +
                    '</div>' +
                    '<div style="font-size:15px;font-weight:700;line-height:1.35;letter-spacing:-0.015em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(a.title) + '</div>' +
                    '<div style="font-size:11.5px;color:var(--ink-secondary);">模板 · ' + esc(a.templateId || 'xhs-swiss-grid') + '</div>' +
                  '</div>'
                : '<div class="v3-card-media">' +
                    '<img src="/api/v3/media/stream?assetId=' + encodeURIComponent(a.id) + '&part=cover" alt="" loading="lazy" onerror="this.hidden=true" />' +
                    '<div class="v3-play-overlay"><span class="v3-play-circle">' + ICONS.play + '</span></div>' +
                    '<span class="v3-media-badge-tl">' + esc(a.sourcePlatform) + '</span>' +
                    '<span class="v3-media-badge-br">' + esc(a.aspectRatio || '16:9') + (a.durationSec ? ' · ' + a.durationSec + 's' : '') + '</span>' +
                  '</div>';

            return '<article class="v3-card" data-open-asset="' + esc(a.id) + '">' +
              mediaHtml +
              '<div class="v3-card-body">' +
                '<div class="v3-card-title">' + esc(a.title) + '</div>' +
                '<div class="v3-card-meta-row">' +
                  '<div class="v3-card-tags">' +
                    '<span class="v3-tag"><span class="v3-dot" style="background:' + esc(accent) + '"></span>' + esc(brand.name) + '</span>' +
                    '<span class="v3-tag">' + esc(a.locale === 'en' ? 'EN' : '中文') + '</span>' +
                  '</div>' +
                  renderStatusPill(a.status) +
                '</div>' +
              '</div>' +
            '</article>';
          }).join('')
        : '<div style="padding:48px;text-align:center;color:var(--ink-muted);">暂无匹配资产。点击右上角「同步 promo-studio」可一键导入成品视频与配音。</div>';

      return (
        '<div class="v3-omnibox-wrap">' +
          '<div class="v3-omnibox-row">' +
            '<span class="v3-omnibox-spark">' + ICONS.spark + '</span>' +
            '<input class="v3-omnibox-input" id="v3-omnibox" value="' + esc(state.omniboxPrompt) + '" placeholder="说一句你想做的宣发素材（自动匹配产品 Brand Kit + 旗舰模板 + 四端文案）…" />' +
            '<span class="v3-kbd">↵</span>' +
            '<button class="v3-btn v3-btn-accent" id="btn-omnibox-go">' + ICONS.spark + '<span>对话创建</span></button>' +
          '</div>' +
          '<div class="v3-recipes">' +
            '<span style="font-size:11.5px;color:var(--ink-muted);margin-right:2px;">快捷模板：</span>' +
            RECIPES.map((r, i) => '<button class="v3-recipe-chip" data-recipe="' + i + '">' + esc(r.label) + '</button>').join('') +
          '</div>' +
          smart +
        '</div>' +
        '<div class="v3-filters">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<div class="v3-pills">' +
              [['all', '全部'], ['deck', '旗舰图文'], ['video', '视频'], ['voiceover', '配音']].map(([k, l]) =>
                '<button class="v3-pill ' + (state.filterKind === k ? 'active' : '') + '" data-filter-kind="' + k + '">' + l + '</button>'
              ).join('') +
            '</div>' +
            '<div class="v3-pills">' +
              [['all', '全语种'], ['zh-CN', '中文'], ['en', 'EN']].map(([k, l]) =>
                '<button class="v3-pill ' + (state.filterLocale === k ? 'active' : '') + '" data-filter-locale="' + k + '">' + l + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<input class="v3-input" id="v3-search" style="width:230px;" value="' + esc(state.search) + '" placeholder="搜索标题 / 产品 / 版本…" />' +
        '</div>' +
        '<div class="v3-grid">' + cards + '</div>'
      );
    }

    function renderStudio() {
      const asset = state.assets.find((a) => a.id === state.activeAssetId);
      if (!asset) {
        return '<div style="padding:56px;text-align:center;color:var(--ink-muted);">请先从资产库点击任意一条图文、视频或配音进入制作台。</div>';
      }
      const linkedVo = asset.linkedVoiceoverId ? state.assets.find((a) => a.id === asset.linkedVoiceoverId) : null;

      const stageHtml = asset.kind === 'video'
        ? '<div class="v3-video-frame">' +
            '<video id="v3-video-player" controls preload="metadata" src="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '" poster="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '&part=cover"></video>' +
          '</div>' +
          '<div class="v3-player-bar">' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
              '<span style="font-size:12px;color:var(--ink-muted);">倍速</span>' +
              [0.75, 1, 1.25, 1.5, 2].map((r) => '<button class="v3-btn" data-rate="' + r + '">' + r + 'x</button>').join('') +
            '</div>' +
            '<button class="v3-btn v3-btn-primary" id="btn-capture-cover">截取当前帧为封面</button>' +
          '</div>' +
          (linkedVo
            ? '<div class="v3-player-bar">' +
                '<div style="display:flex;align-items:center;gap:8px;"><span class="v3-tag">关联配音</span><strong>' + esc(linkedVo.title) + '</strong><span class="v3-tag">' + esc(linkedVo.voicePersona || '') + '</span></div>' +
                '<audio controls preload="none" src="/api/v3/media/stream?assetId=' + encodeURIComponent(linkedVo.id) + '" style="height:32px;"></audio>' +
              '</div>'
            : '')
        : asset.kind === 'deck'
          ? (() => {
              const [cw, ch] = getCanvasDims(asset.aspectRatio || '3:4');
              const availW = Math.max(360, Math.min(720, window.innerWidth - 232 - 348 - 108));
              const availH = Math.max(340, Math.min(540, window.innerHeight - 210));
              const scale = Math.min(availW / cw, availH / ch);
              const previewUrl = '/api/v3/decks/preview?assetId=' + encodeURIComponent(asset.id) + '&slide=' + state.deckSlideIdx + '&v=' + state.deckPreviewNonce;
              const fullUrl = '/api/v3/decks/preview?assetId=' + encodeURIComponent(asset.id);
              return '<div class="v3-deck-stage">' +
                '<div class="v3-deck-iframe-wrap">' +
                  '<iframe class="v3-deck-iframe" id="v3-deck-iframe" src="' + previewUrl + '" style="width:' + cw + 'px;height:' + ch + 'px;transform:translate(-50%,-50%) scale(' + scale.toFixed(4) + ');"></iframe>' +
                '</div>' +
                '<div class="v3-floating-dock">' +
                  '<button class="v3-dock-btn" id="btn-slide-prev">←</button>' +
                  '<span class="v3-version-pill tabular">' + String(state.deckSlideIdx + 1).padStart(2, '0') + ' / ' + String(state.deckSlideCount || 1).padStart(2, '0') + '</span>' +
                  '<button class="v3-dock-btn" id="btn-slide-next">→</button>' +
                  '<span class="v3-dock-sep"></span>' +
                  '<button class="v3-dock-btn" data-export-deck="html">' + ICONS.download + '<span>HTML</span></button>' +
                  '<button class="v3-dock-btn" data-export-deck="png">PNG</button>' +
                  '<button class="v3-dock-btn" data-export-deck="pptx">PPTX</button>' +
                  '<span class="v3-dock-sep"></span>' +
                  '<a class="v3-dock-btn" href="' + fullUrl + '" target="_blank" rel="noopener">' + ICONS.expand + '<span>全屏</span></a>' +
                '</div>' +
              '</div>';
            })()
        : '<div class="v3-player-bar" style="flex-direction:column;align-items:stretch;padding:28px;gap:16px;">' +
            '<div style="font-size:16px;font-weight:600;">' + esc(asset.title) + '</div>' +
            '<div style="font-size:12px;color:var(--ink-muted);font-family:var(--font-mono);">' + esc(asset.filePath) + '</div>' +
            '<audio controls style="width:100%;" src="/api/v3/media/stream?assetId=' + encodeURIComponent(asset.id) + '"></audio>' +
          '</div>';

      let inspectorHtml = '';
      if (state.inspectorTab === 'meta') {
        inspectorHtml =
          '<div class="v3-field"><label>标题</label><input class="v3-input" id="ed-title" value="' + esc(asset.title) + '" /></div>' +
          '<div class="v3-field"><label>归属产品</label><select class="v3-select" id="ed-product">' +
            state.brands.products.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === asset.productId ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
          '</select></div>' +
          '<div class="v3-field"><label>项目 / 版本</label><input class="v3-input" id="ed-project" value="' + esc(asset.projectId || '') + '" placeholder="如 v3.0 / EP08" /></div>' +
          '<div class="v3-field"><label>状态</label><select class="v3-select" id="ed-status">' +
            [['draft', '草稿'], ['review', '待审'], ['published', '已发布']].map(([k, l]) =>
              '<option value="' + k + '"' + (asset.status === k ? ' selected' : '') + '>' + l + '</option>'
            ).join('') +
          '</select></div>' +
          '<div class="v3-field"><label>本地路径</label><input class="v3-input" value="' + esc(asset.filePath) + '" readonly style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);" /></div>' +
          '<button class="v3-btn v3-btn-primary" id="btn-save-meta">保存归属信息</button>';
      } else if (state.inspectorTab === 'copy') {
        const xCopy = asset.publishCopies?.x?.body || '';
        const xhsCopy = asset.publishCopies?.xhs?.body || '';
        const wechatCopy = asset.publishCopies?.wechat?.body || '';
        const ytCopy = asset.publishCopies?.youtube?.body || '';
        inspectorHtml =
          '<button class="v3-btn v3-btn-accent" id="btn-gen-copy">' + ICONS.spark + '<span>AI 一键生成四端文案</span></button>' +
          '<div class="v3-field"><div class="v3-copy-head"><label>X (Twitter)</label><button class="v3-btn" style="height:26px;padding:0 8px;" data-copy-channel="x">' + ICONS.copy + '<span>复制</span></button></div><textarea class="v3-textarea" id="ed-copy-x" rows="3" placeholder="推文文案…">' + esc(xCopy) + '</textarea></div>' +
          '<div class="v3-field"><div class="v3-copy-head"><label>小红书</label><button class="v3-btn" style="height:26px;padding:0 8px;" data-copy-channel="xhs">' + ICONS.copy + '<span>复制</span></button></div><textarea class="v3-textarea" id="ed-copy-xhs" rows="4" placeholder="小红书笔记正文与标签…">' + esc(xhsCopy) + '</textarea></div>' +
          '<div class="v3-field"><div class="v3-copy-head"><label>公众号</label><button class="v3-btn" style="height:26px;padding:0 8px;" data-copy-channel="wechat">' + ICONS.copy + '<span>复制</span></button></div><textarea class="v3-textarea" id="ed-copy-wechat" rows="3" placeholder="公众号标题与导语…">' + esc(wechatCopy) + '</textarea></div>' +
          '<div class="v3-field"><div class="v3-copy-head"><label>YouTube</label><button class="v3-btn" style="height:26px;padding:0 8px;" data-copy-channel="youtube">' + ICONS.copy + '<span>复制</span></button></div><textarea class="v3-textarea" id="ed-copy-youtube" rows="3" placeholder="视频简介…">' + esc(ytCopy) + '</textarea></div>' +
          '<button class="v3-btn" id="btn-save-copy">保存四端文案</button>';
      } else {
        inspectorHtml =
          '<div class="v3-field"><label>AI 返工修改意见（BYOA 交接）</label><textarea class="v3-textarea" id="ed-rework-note" rows="5" placeholder="例如：前 3 秒节奏加快、换英文 Orus 配音、放大第 12 秒的光标点击…"></textarea></div>' +
          '<button class="v3-btn v3-btn-primary" id="btn-copy-rework">复制带路径的 Agent 返工指令</button>';
      }

      return (
        '<div class="v3-studio-split">' +
          '<div class="v3-stage-pane">' + stageHtml + '</div>' +
          '<aside class="v3-inspector">' +
            '<div class="v3-tabs">' +
              [['meta', '归属与标签'], ['copy', '封面与文案'], ['rework', 'AI 返工']].map(([k, l]) =>
                '<button class="v3-tab ' + (state.inspectorTab === k ? 'active' : '') + '" data-inspector-tab="' + k + '">' + l + '</button>'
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
      const kpiStrip =
        '<div class="v3-kpi-strip">' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">总纳管资产</span><span class="v3-kpi-val">' + an.totalAssets + '</span><span class="v3-kpi-sub">' + an.videos + ' 视频 · ' + an.voiceovers + ' 配音 · ' + an.decks + ' 图文</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">四端文案就绪</span><span class="v3-kpi-val">' + an.copyReady + '</span><span class="v3-kpi-sub">X / 小红书 / 公众号 / YouTube</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">已发布作品</span><span class="v3-kpi-val">' + an.published + '</span><span class="v3-kpi-sub">含渠道发布回执追踪</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">覆盖产品线</span><span class="v3-kpi-val">' + an.productsCovered + '</span><span class="v3-kpi-sub">独立 Brand Kit 隔离</span></div>' +
        '</div>';

      const rows = ready.map((a) => {
        const brand = getBrand(a.productId);
        const accent = brand.tokens?.accent || '#3b82f6';
        const copies = a.publishCopies || {};
        const hasCopy = Boolean(copies.x?.body || copies.xhs?.body);
        const thumbHtml = a.kind === 'deck'
          ? '<div class="v3-pub-thumb" style="border-top:2px solid ' + esc(accent) + ';">' + ICONS.layers + '</div>'
          : '<div class="v3-pub-thumb"><img src="/api/v3/media/stream?assetId=' + encodeURIComponent(a.id) + '&part=cover" alt="" loading="lazy" onerror="this.hidden=true" /></div>';
        const channels = [
          ['x', 'X'],
          ['xhs', '小红书'],
          ['wechat', '公众号'],
          ['youtube', 'YouTube'],
        ].map(([k, label]) => {
          const ok = Boolean(copies[k]?.body);
          return '<span class="v3-ch-chip ' + (ok ? 'ready' : '') + '">' + (ok ? '● ' : '○ ') + label + '</span>';
        }).join('');

        return '<article class="v3-publish-row" data-open-asset="' + esc(a.id) + '">' +
          thumbHtml +
          '<div style="min-width:0;display:flex;flex-direction:column;gap:6px;">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
              '<span class="v3-dot" style="background:' + esc(accent) + '"></span>' +
              '<strong style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(a.title) + '</strong>' +
              renderStatusPill(a.status) +
            '</div>' +
            '<div class="v3-pub-channels">' +
              '<span class="v3-tag">' + esc(brand.name) + '</span>' +
              channels +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
            (!hasCopy ? '<button class="v3-btn v3-btn-accent" data-pub-gen="' + esc(a.id) + '">' + ICONS.spark + '<span>生成文案</span></button>' : '') +
            (copies.x?.body ? '<button class="v3-btn" data-pub-copy="' + esc(a.id) + ':x">复制 X</button>' : '') +
            (copies.xhs?.body ? '<button class="v3-btn" data-pub-copy="' + esc(a.id) + ':xhs">复制小红书</button>' : '') +
            '<button class="v3-btn" data-pub-bundle="' + esc(a.id) + '">打包发布包</button>' +
            '<button class="v3-btn ' + (a.status === 'published' ? '' : 'v3-btn-primary') + '" data-mark-published="' + esc(a.id) + '">' + (a.status === 'published' ? '已发布 ✓' : '标记发布') + '</button>' +
          '</div>' +
        '</article>';
      }).join('');

      return kpiStrip + '<div class="v3-publish-list">' + rows + '</div>';
    }

    function renderSettings() {
      const c = state.brands.creator;
      return (
        '<div style="max-width:780px;display:flex;flex-direction:column;gap:18px;">' +
          '<div class="v3-omnibox-wrap">' +
            '<h3 style="margin:0 0 12px;font-size:15px;">个人创作者品牌（Creator Profile）</h3>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
              '<div class="v3-field"><label>署名</label><input class="v3-input" id="set-creator-name" value="' + esc(c.name) + '" /></div>' +
              '<div class="v3-field"><label>Handle</label><input class="v3-input" id="set-creator-handle" value="' + esc(c.handle) + '" /></div>' +
            '</div>' +
            '<div class="v3-field" style="margin-top:10px;"><label>promo-studio 本地目录（零拷贝挂载）</label><input class="v3-input" id="set-promo-dir" value="' + esc(state.brands.promoStudioDir || '') + '" /></div>' +
            '<div style="margin-top:12px;display:flex;gap:8px;">' +
              '<button class="v3-btn v3-btn-primary" id="btn-save-settings">保存品牌与目录设置</button>' +
              '<button class="v3-btn" id="btn-settings-scan">立即扫描 promo-studio</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-omnibox-wrap">' +
            '<h3 style="margin:0 0 12px;font-size:15px;">已挂载的产品 Brand Kit（' + state.brands.products.length + ' 个）</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;">' +
              state.brands.products.map((p) =>
                '<div style="padding:10px 12px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--border);display:flex;flex-direction:column;gap:4px;">' +
                  '<div style="display:flex;align-items:center;gap:8px;font-weight:600;"><span class="v3-dot" style="background:' + esc(p.tokens?.accent || '#3b82f6') + '"></span>' + esc(p.name) + '</div>' +
                  '<div style="font-size:12px;color:var(--ink-secondary);">' + esc(p.tagline) + '</div>' +
                  '<div style="font-size:11px;font-family:var(--font-mono);color:var(--ink-muted);">' + esc(p.watermarkText) + '</div>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderContent() {
      const container = $('v3-content');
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
      showToast('正在扫描 promo-studio 视频与配音…');
      const res = await api('/api/v3/assets/scan-promo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      await refreshData();
      showToast('已同步 ' + res.scannedCount + ' 条资产（' + res.productsCount + ' 个产品）');
    }

    function openImportModal() {
      $('imp-product').innerHTML = state.brands.products.map((p) =>
        '<option value="' + esc(p.id) + '"' + (p.id === state.selectedProductId ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      ).join('');
      $('modal-import').hidden = false;
      $('imp-title').focus();
    }

    function closeImportModal() {
      $('modal-import').hidden = true;
    }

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
            const res = await api('/api/v3/plan', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ prompt: r.prompt, selectedProductId: state.selectedProductId }),
            });
            state.smartConfirm = res.plan;
            state.agents = res.agents || [];
          } catch {
            state.smartConfirm = buildSmartConfirm(r.prompt);
          }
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
      if (target.dataset.rate) {
        const v = $('v3-video-player');
        if (v) { v.playbackRate = Number(target.dataset.rate); showToast('倍速已切换为 ' + target.dataset.rate + 'x'); }
        return;
      }
      if (target.dataset.markPublished) {
        e.stopPropagation();
        await api('/api/v3/assets/' + encodeURIComponent(target.dataset.markPublished), {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ status: 'published' }),
        });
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
        if (!title || !filePath) { showToast('请填写标题和本地文件路径'); return; }
        const res = await api('/api/v3/assets/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            kind: $('imp-kind').value,
            title,
            productId: $('imp-product').value,
            projectId: $('imp-project').value.trim(),
            sourcePlatform: $('imp-platform').value,
            aspectRatio: $('imp-aspect').value,
            locale: $('imp-locale').value,
            filePath,
          }),
        });
        closeImportModal();
        await refreshData();
        openAsset(res.asset.id);
        showToast('已导入资产库');
        return;
      }
      if (target.id === 'btn-back-lib') { setView('library'); return; }
      if (target.id === 'btn-go-publish') { setView('publish'); return; }
      if (target.dataset.exportDeck && state.activeAssetId) {
        const fmt = target.dataset.exportDeck;
        showToast('正在导出 ' + fmt.toUpperCase() + '…');
        try {
          const res = await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/export', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ format: fmt }),
          });
          showToast('已导出 ' + fmt.toUpperCase() + '（' + (res.files?.length || 1) + ' 个文件）至 ' + res.outputDir);
        } catch (err) {
          showToast('导出失败：' + (err?.message || '请检查环境'));
        }
        return;
      }
      if (target.dataset.pubBundle) {
        e.stopPropagation();
        const res = await api('/api/v3/assets/' + encodeURIComponent(target.dataset.pubBundle) + '/publish-bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        });
        await refreshData();
        showToast('已生成四端发布包：' + res.bundleDir);
        return;
      }
      if (target.dataset.pubGen) {
        e.stopPropagation();
        await api('/api/v3/assets/' + encodeURIComponent(target.dataset.pubGen) + '/generate-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        await refreshData();
        showToast('已生成 X / 小红书 / 公众号 / YouTube 四端文案');
        return;
      }
      if (target.dataset.pubCopy) {
        e.stopPropagation();
        const [aid, ch] = target.dataset.pubCopy.split(':');
        const asset = state.assets.find((a) => a.id === aid);
        const txt = asset?.publishCopies?.[ch]?.body || '';
        if (txt) {
          await navigator.clipboard?.writeText(txt).catch(() => {});
          showToast('已复制 ' + ch.toUpperCase() + ' 文案');
        }
        return;
      }
      if (target.dataset.copyChannel) {
        const el = $('ed-copy-' + target.dataset.copyChannel);
        if (el && el.value) {
          await navigator.clipboard?.writeText(el.value).catch(() => {});
          showToast('已复制 ' + target.dataset.copyChannel.toUpperCase() + ' 文案');
        }
        return;
      }
      if (target.id === 'btn-slide-prev') {
        state.deckSlideIdx = Math.max(0, state.deckSlideIdx - 1);
        renderContent();
        return;
      }
      if (target.id === 'btn-slide-next') {
        state.deckSlideIdx = Math.min(Math.max(0, (state.deckSlideCount || 1) - 1), state.deckSlideIdx + 1);
        renderContent();
        return;
      }
      if (target.id === 'btn-gen-copy' && state.activeAssetId) {
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/generate-copy', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        });
        await refreshData();
        showToast('已生成四端发布文案');
        return;
      }
      if (target.id === 'btn-omnibox-go') {
        const val = ($('v3-omnibox')?.value || '').trim();
        if (!val) return;
        state.omniboxPrompt = val;
        try {
          const res = await api('/api/v3/plan', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ prompt: val, selectedProductId: state.selectedProductId }),
          });
          state.smartConfirm = res.plan;
          state.agents = res.agents || [];
        } catch {
          state.smartConfirm = buildSmartConfirm(val);
        }
        renderContent();
        return;
      }
      if (target.id === 'btn-cancel-smart') { state.smartConfirm = null; renderContent(); return; }
      if (target.id === 'btn-create-deck' && state.smartConfirm) {
        state.creatingDeck = true;
        renderContent();
        try {
          const payload = {
            prompt: state.smartConfirm.prompt,
            title: state.smartConfirm.title,
            productId: $('sc-product')?.value || state.smartConfirm.productId,
            templateId: $('sc-template')?.value || state.smartConfirm.templateId,
            aspectRatio: $('sc-aspect')?.value || state.smartConfirm.aspectRatio,
            locale: $('sc-locale')?.value || state.smartConfirm.locale,
            pageCount: Number($('sc-pages')?.value || state.smartConfirm.pageCount || 4),
          };
          const res = await api('/api/v3/create', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          });
          state.smartConfirm = null;
          state.creatingDeck = false;
          await refreshData();
          openAsset(res.asset.id);
          showToast('已生成品牌图文并载入制作台');
        } catch (err) {
          state.creatingDeck = false;
          renderContent();
          showToast('生成失败：' + (err?.message || '未知错误'));
        }
        return;
      }
      if (target.id === 'btn-confirm-smart' && state.smartConfirm) {
        const pid = $('sc-product')?.value || state.smartConfirm.productId;
        const tpl = $('sc-template')?.value || state.smartConfirm.templateId;
        const asp = $('sc-aspect')?.value || state.smartConfirm.aspectRatio;
        const brand = getBrand(pid);
        const handoff = '[Aimake v3 BYOA 任务]\\n产品：' + brand.name + ' (' + brand.id + ')\\n模板：' + tpl + ' (' + asp + ')\\n需求：' + state.smartConfirm.prompt;
        await navigator.clipboard?.writeText(handoff).catch(() => {});
        state.smartConfirm = null;
        renderContent();
        showToast('已复制结构化 BYOA 指令');
        return;
      }
      if (target.id === 'btn-capture-cover' && state.activeAssetId) {
        const v = $('v3-video-player');
        const timeSec = v ? Number(v.currentTime.toFixed(2)) : 1;
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId) + '/capture-cover', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ timeSec }),
        });
        await refreshData();
        showToast('已截取 ' + timeSec + 's 画面作为封面');
        return;
      }
      if (target.id === 'btn-save-meta' && state.activeAssetId) {
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId), {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            title: $('ed-title').value.trim(),
            productId: $('ed-product').value,
            projectId: $('ed-project').value.trim(),
            status: $('ed-status').value,
          }),
        });
        await refreshData();
        showToast('归属与标签已保存');
        return;
      }
      if (target.id === 'btn-save-copy' && state.activeAssetId) {
        await api('/api/v3/assets/' + encodeURIComponent(state.activeAssetId), {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            publishCopies: {
              x: { body: $('ed-copy-x')?.value || '' },
              xhs: { body: $('ed-copy-xhs')?.value || '' },
              wechat: { body: $('ed-copy-wechat')?.value || '' },
              youtube: { body: $('ed-copy-youtube')?.value || '' },
            },
          }),
        });
        await refreshData();
        showToast('多平台文案已保存');
        return;
      }
      if (target.id === 'btn-copy-rework' && state.activeAssetId) {
        const asset = state.assets.find((a) => a.id === state.activeAssetId);
        const note = $('ed-rework-note')?.value.trim() || '';
        const text = '[Aimake v3 返工任务]\\n资产：' + asset.title + '\\n路径：' + asset.filePath + '\\n产品：' + asset.productId + '\\n修改要求：' + note;
        await navigator.clipboard?.writeText(text).catch(() => {});
        showToast('已复制带路径的返工指令');
        return;
      }
      if (target.id === 'btn-save-settings') {
        await api('/api/v3/brands', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            creator: {
              ...state.brands.creator,
              name: $('set-creator-name').value.trim(),
              handle: $('set-creator-handle').value.trim(),
            },
            promoStudioDir: $('set-promo-dir').value.trim(),
          }),
        });
        await refreshData();
        showToast('品牌与目录配置已保存');
        return;
      }

      if (target.dataset.openAsset) {
        openAsset(target.dataset.openAsset);
      }
    });

    document.addEventListener('change', async (e) => {
      if ((e.target.id === 'sel-deck-template' || e.target.id === 'sel-deck-aspect') && state.activeAssetId) {
        const templateId = $('sel-deck-template')?.value;
        const aspectRatio = $('sel-deck-aspect')?.value;
        await api('/api/v3/decks/update', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ assetId: state.activeAssetId, templateId, aspectRatio }),
        });
        state.deckPreviewNonce += 1;
        await refreshData();
        showToast('已实时切换模板与画幅');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'v3-search') {
        state.search = e.target.value;
        renderContent();
      } else if (e.target.id === 'v3-omnibox') {
        state.omniboxPrompt = e.target.value;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('modal-import').hidden) closeImportModal();
        else if (state.smartConfirm) { state.smartConfirm = null; renderContent(); }
      }
      if (e.key === 'Enter' && document.activeElement?.id === 'v3-omnibox') {
        $('btn-omnibox-go')?.click();
      }
    });

    applyTheme();
    refreshData().then(async () => {
      if (state.assets.length === 0) {
        await scanPromo().catch(() => {});
      }
    });
  })();
  </script>
</body>
</html>`;
}
