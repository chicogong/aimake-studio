import { V3_STUDIO_STYLES } from './styles.js';

export function renderV3StudioHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Aimake Studio · 爱创工坊</title>
  <style>${V3_STUDIO_STYLES}
/* BYOA F: Channels, Preview, Schedule & Receipts */
.v3-ch-banner{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:10px;background:rgba(217,119,6,0.12);border:1px solid rgba(217,119,6,0.35);color:var(--ink,#1e293b);font-size:13px;margin-bottom:14px;flex-wrap:wrap;}
[data-theme="dark"] .v3-ch-banner{background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.4);color:#fde68a;}
.v3-ch-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;}
.v3-ch-tab{padding:7px 13px;border-radius:7px;border:1px solid var(--border);background:var(--surface);color:var(--ink-secondary);font-size:13px;font-weight:500;cursor:pointer;transition:background 120ms,color 120ms,border-color 120ms;}
.v3-ch-tab:hover{background:var(--surface-hover);color:var(--ink);}
.v3-ch-tab.active{background:var(--btn-primary-bg);color:var(--btn-primary-ink);border-color:transparent;font-weight:600;}
.v3-ch-grid{display:grid;grid-template-columns:1.15fr 0.85fr;gap:16px;align-items:start;}
.v3-ch-card{background:var(--surface,#fff);border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:14px;min-width:0;}
.v3-ch-cap-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px;}
.v3-ch-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;min-width:0;}
.v3-ch-field label{font-size:12px;color:var(--muted,#64748b);}
.v3-ch-input,.v3-ch-textarea,.v3-ch-select{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--border,#cbd5e1);border-radius:8px;background:var(--bg,#fff);color:var(--ink,#0f172a);font-size:13px;font-family:inherit;}
.v3-ch-textarea{min-height:110px;resize:vertical;line-height:1.5;}
.v3-ch-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:5px;font-size:11px;border:1px solid var(--border);white-space:nowrap;}
.v3-ch-pill.ok{background:rgba(16,185,129,0.12);border-color:rgba(16,185,129,0.4);color:#047857;}
.v3-ch-pill.warn{background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.45);color:#b45309;}
.v3-ch-pill.err{background:rgba(239,68,68,0.12);border-color:rgba(239,68,68,0.4);color:#b91c1c;}
[data-theme="dark"] .v3-ch-pill.ok{color:#6ee7b7;}
[data-theme="dark"] .v3-ch-pill.warn{color:#fcd34d;}
[data-theme="dark"] .v3-ch-pill.err{color:#fca5a5;}
.v3-ch-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
.v3-ch-preview-box{border:1px dashed var(--border,#94a3b8);border-radius:10px;padding:12px;font-size:13px;line-height:1.6;overflow-wrap:anywhere;}
.v3-ch-affected{padding:8px 10px;border-radius:8px;background:rgba(245,158,11,0.14);border-left:3px solid #d97706;margin-bottom:8px;font-size:12px;overflow-wrap:anywhere;}
.v3-ch-list-item{border:1px solid var(--border,#e2e8f0);border-radius:10px;padding:10px;margin-bottom:8px;min-width:0;overflow-wrap:anywhere;}
@media (max-width: 900px){
  .v3-ch-grid{grid-template-columns:1fr;}
  .v3-ch-cap-grid{grid-template-columns:1fr;}
}
@media (min-width: 681px){
  .v3-ch-mobile-tabs{display:none;}
}
@media (max-width: 680px){
  .v3-ch-mobile-hide{display:none;}
  .v3-ch-cap-grid{grid-template-columns:1fr;gap:6px;margin-bottom:10px;}
  .v3-ch-cap-grid .v3-ch-card{padding:8px 10px;}
  .v3-ch-cap-grid .v3-ch-card > div:last-child{display:none;}
  .v3-editor-main-pane .v3-editor-pane-head{flex-wrap:wrap !important;}
}
#content{scroll-behavior:smooth;-webkit-overflow-scrolling:touch;}
.g-post-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;max-height:240px;overflow-y:auto;padding:2px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-behavior:smooth;}
.g-post-item{border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;background:var(--surface,#fff);color:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:4px;min-width:0;touch-action:manipulation;transition:border-color .15s ease,box-shadow .15s ease,background-color .15s ease,transform .08s ease;}
.g-post-item:hover{border-color:var(--border-strong);background:var(--surface-hover);}
.g-post-item:active{transform:scale(0.99);}
.g-post-item.active{border-color:var(--border-strong);box-shadow:0 1px 2px rgba(0,0,0,0.04);background:var(--surface-active);}
.g-desktop-table{overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;}
#byoa-g-panel button{touch-action:manipulation;transition:opacity .15s ease,transform .08s ease,border-color .15s ease;}
#byoa-g-panel .v3-meta-inline{white-space:normal;overflow-wrap:anywhere;line-height:1.45;}
#byoa-g-panel button:active:not(:disabled){transform:scale(0.98);}
#byoa-g-panel button:disabled{opacity:.55;cursor:not-allowed;}
.g-post-item-title{font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.g-post-item-meta{font-size:11px;color:var(--text-2,#64748b);display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;}
.g-mobile-cards{display:none;flex-direction:column;gap:8px;}
.g-win-card{border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;font-size:12px;}
.g-win-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}
.g-win-card-kv{display:flex;flex-direction:column;gap:2px;background:var(--surface-2,#f8fafc);border-radius:6px;padding:6px 8px;}
.g-win-card-kv small{font-size:11.5px;color:var(--text-2,#64748b);}
.g-win-card-kv b{font-size:12.5px;font-variant-numeric:tabular-nums;}
.g-learn-form{border:1px solid var(--border-strong);border-radius:8px;padding:12px;background:var(--surface);display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;}
.g-learn-form label{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--text-2,#64748b);}
.g-learn-form-full{grid-column:1 / -1;}
@media (max-width: 720px){
  .g-desktop-table{display:none;}
  .g-mobile-cards{display:flex;}
  .g-post-list{grid-template-columns:1fr;}
}

.v3-cmd-trigger{width:100%;height:30px;flex-shrink:0;padding:0 10px;border-radius:7px;border:1px solid var(--border);background:var(--input-bg);color:var(--ink-muted);font-size:12.5px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;transition:border-color 120ms,color 120ms;}
.v3-cmd-trigger:hover{border-color:var(--border-strong);color:var(--ink-secondary);}
.v3-kbd{font-family:var(--font-mono);font-size:11px;padding:1px 5px;border-radius:4px;border:1px solid var(--border);background:var(--surface);color:var(--ink-muted);}
.v3-cmd-backdrop{position:fixed;inset:0;z-index:1200;background:rgba(0,0,0,0.36);display:none;align-items:flex-start;justify-content:center;padding-top:12vh;}
.v3-cmd-backdrop.open{display:flex;}
.v3-cmd-box{width:min(520px,92vw);background:var(--surface);border:1px solid var(--border-strong);border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,0.22);overflow:hidden;}
.v3-cmd-input{width:100%;border:0;border-bottom:1px solid var(--border);background:transparent;color:var(--ink);padding:13px 16px;font-size:14px;outline:none;}
.v3-cmd-list{max-height:300px;overflow-y:auto;padding:6px 6px 12px;}
.v3-cmd-item{width:100%;border:0;background:transparent;color:var(--ink);padding:9px 10px;border-radius:6px;display:flex;align-items:center;justify-content:space-between;font-size:13px;cursor:pointer;text-align:left;}
.v3-cmd-item:hover,.v3-cmd-item.active{background:var(--surface-active);}
.v3-cmd-item small{font-size:11.5px;color:var(--ink-muted);}
</style>
</head>
<body>
  <div class="v3-app">
    <aside class="v3-rail">
      <div class="v3-brand-header">
        <div class="v3-brand-logo">
          <svg class="v3-brand-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="#17152D"/>
            <path d="M12.5 9.2L7 22.6H11.1L12.3 19.6H17L18.2 22.6H22.4L16.8 9.2H12.5ZM13.6 16.4L14.7 13.4L15.8 16.4H13.6Z" fill="#745DFF"/>
            <rect x="20.4" y="8.8" width="4.8" height="4.8" rx="1.4" fill="#FFCB49"/>
            <circle cx="22.8" cy="19.8" r="2.8" fill="#FF6B74"/>
          </svg>
          <span>Aimake Studio</span>
        </div>
        <span class="v3-ver">v3</span>
      </div>

      <button class="v3-cmd-trigger" id="btn-open-cmd" type="button" title="快速跳转或搜索（⌘K）">
        <span>快速跳转...</span>
        <span class="v3-kbd">⌘K</span>
      </button>

      <div class="v3-rail-scroll">
      <nav class="v3-nav">
        <div class="v3-nav-group-label">创作</div>
        <button class="v3-nav-btn active" data-view="library">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            <span>资产库</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-all" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="studio">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>
            <span>单篇精修</span>
          </span>
          <span class="v3-count v3-count-tag is-zero" id="nav-studio-tag" aria-hidden="true"></span>
        </button>
        <button class="v3-nav-btn" data-view="works">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span>作品原稿</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-works" aria-hidden="true">0</span>
        </button>
        <div class="v3-nav-group-label">素材与协作</div>
        <button class="v3-nav-btn" data-view="sources">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span>资料库</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-sources" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="handoff">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>
            <span>Agent 交接</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-handoff" aria-hidden="true">0</span>
        </button>
        <div class="v3-nav-group-label">分发与复盘</div>
        <button class="v3-nav-btn" data-view="channels">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/></svg>
            <span>渠道适配</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-channels" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="calendar">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>发布日历</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-calendar" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="timeline">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
            <span>上线记录</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-timeline" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="insights">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
            <span>数据复盘</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-insights" aria-hidden="true">0</span>
        </button>
        <button class="v3-nav-btn" data-view="publish" title="批量检查并分发作品与素材">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            <span>一键发布台</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-pub" aria-hidden="true"></span>
        </button>
      </nav>

      <div class="v3-rail-section">
        <div class="v3-rail-section-title">项目目录</div>
        <div class="v3-product-list" id="product-list"></div>
      </div>
      </div>

      <div class="v3-rail-footer">
        <div id="v3-git-bar" style="display:none;margin-bottom:8px;padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg-subtle);font-size:11.5px;"></div>
        <div class="v3-rail-footer-row">
          <button class="v3-nav-btn" id="btn-open-brands">
            <span class="v3-nav-btn-left">
              <svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
              <span>品牌与设置</span>
            </span>
          </button>
          <button type="button" class="v3-icon-btn" id="btn-theme-toggle" aria-label="切换深浅色主题" title="切换深浅色主题">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          </button>
        </div>
      </div>
    </aside>
    <div class="v3-rail-backdrop" id="rail-backdrop"></div>
    <div class="v3-cmd-backdrop" id="v3-cmd-modal" role="dialog" aria-label="快速跳转">
      <div class="v3-cmd-box">
        <input class="v3-cmd-input" id="v3-cmd-input" placeholder="搜索视图、作品或快捷操作..." autocomplete="off" />
        <div class="v3-cmd-list" id="v3-cmd-list"></div>
      </div>
    </div>

    <main class="v3-main">
      <header class="v3-topbar" id="topbar"></header>
      <section class="v3-content" id="content"></section>
    </main>
  </div>

  <!-- Quick Create / Import Modal (keeps Library clean & gallery-first) -->
  <div class="v3-modal-backdrop" id="source-wizard-modal">
    <div class="v3-modal" style="max-width:680px;">
      <div class="v3-modal-head">
        <h3>接入本地目录 / 已克隆 Git 仓（只读索引）</h3>
        <button class="v3-btn v3-btn-ghost" data-close-modal="source-wizard-modal">关闭</button>
      </div>
      <div class="v3-modal-body" id="source-wizard-body"></div>
    </div>
  </div>

  <div class="v3-modal-backdrop" id="import-modal">
    <div class="v3-modal">
      <div class="v3-modal-head">
        <h3>导入素材 / 新建宣发图文</h3>
        <button class="v3-btn v3-btn-ghost" data-close-modal="import-modal">关闭</button>
      </div>
      <div class="v3-seg v3-seg-3" style="grid-template-columns:1fr 1fr 1fr">
        <button class="v3-seg-btn active" data-import-tab="plain-md">新建纯 Markdown</button>
        <button class="v3-seg-btn" data-import-tab="ai-deck">模板图文草稿</button>
        <button class="v3-seg-btn" data-import-tab="external">导入视频 / 配音</button>
      </div>
      <div id="import-pane-plain-md" style="display:flex;flex-direction:column;gap:12px">
        <div class="v3-field">
          <label>文章 / 作品标题（无品牌、无账号即可直接创建）</label>
          <input class="v3-input" id="md-title" placeholder="例如：本周架构复盘笔记" />
        </div>
        <div class="v3-field">
          <label>Markdown 正文（可留空或直接粘贴已有文稿，不会填充假正文）</label>
          <textarea class="v3-textarea" id="md-body" rows="5" placeholder="直接撰写或粘贴 Markdown 内容..."></textarea>
        </div>
        <div class="v3-field">
          <label>可选：从本地 Markdown 文件复制导入（只读导入，不改动源文件）</label>
          <input class="v3-input" id="md-source-path" placeholder="/path/to/existing.md（留空则直接用上方内容创建）" />
        </div>
        <div class="v3-modal-foot">
          <button class="v3-btn" data-close-modal="import-modal">取消</button>
          <button class="v3-btn v3-btn-primary" id="btn-create-markdown">创建作品</button>
        </div>
      </div>
      <div id="import-pane-external" style="display:none;flex-direction:column;gap:12px">
        <div class="v3-field">
          <label>素材类型</label>
          <select class="v3-select" id="imp-kind">
            <option value="video">视频（MP4 / MOV）</option>
            <option value="voiceover">配音（WAV / MP3）</option>
          </select>
        </div>
        <div class="v3-field">
          <label>标题</label>
          <input class="v3-input" id="imp-title" placeholder="例如：WorkDeck V4 发布预告片" />
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="v3-field">
            <label>归属项目</label>
            <select class="v3-select" id="imp-product"></select>
          </div>
          <div class="v3-field">
            <label>来源工具</label>
            <select class="v3-select" id="imp-source">
              <option value="promo-studio">promo-studio</option>
              <option value="veo">Veo</option>
              <option value="sora">Sora</option>
              <option value="kling">可灵 / Kling</option>
              <option value="runway">Runway</option>
              <option value="cosyvoice">CosyVoice</option>
              <option value="other">其他</option>
            </select>
          </div>
        </div>
        <div class="v3-field">
          <label>本地文件路径</label>
          <input class="v3-input" id="imp-path" placeholder="/path/to/output.mp4" />
        </div>
        <div class="v3-modal-foot">
          <button class="v3-btn" data-close-modal="import-modal">取消</button>
          <button class="v3-btn v3-btn-primary" id="btn-submit-import">确认导入</button>
        </div>
      </div>
      <div id="import-pane-ai-deck" style="display:none;flex-direction:column;gap:12px">
        <div class="v3-field">
          <label>宣发主题（自动匹配项目品牌色与旗舰模板）</label>
          <textarea class="v3-textarea" id="modal-deck-prompt" placeholder="例如：给 WorkDeck 做一套 4 页小红书瑞士杂志卡，讲清多 Agent 协同调度"></textarea>
        </div>
        <div class="v3-modal-foot">
          <button class="v3-btn" data-close-modal="import-modal">取消</button>
          <button class="v3-btn v3-btn-primary" id="btn-create-deck">立即生成</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Brand & Settings Modal (Theme lives here: Auto / Light / Dark) -->
  <div class="v3-modal-backdrop" id="brand-modal">
    <div class="v3-modal">
      <div class="v3-modal-head">
        <h3>品牌套件与工作台设置</h3>
        <button class="v3-btn v3-btn-ghost" data-close-modal="brand-modal">关闭</button>
      </div>
      <div class="v3-field">
        <label>外观主题（默认跟随系统）</label>
        <div class="v3-seg v3-seg-3" id="theme-seg">
          <button class="v3-seg-btn" data-theme-pref="system">跟随系统</button>
          <button class="v3-seg-btn" data-theme-pref="light">浅色</button>
          <button class="v3-seg-btn" data-theme-pref="dark">深色</button>
        </div>
      </div>
      <div class="v3-field">
        <label>母品牌 / 作者名</label>
        <input class="v3-input" id="brand-author" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div class="v3-field">
          <label>Handle</label>
          <input class="v3-input" id="brand-handle" />
        </div>
        <div class="v3-field">
          <label>个人主站</label>
          <input class="v3-input" id="brand-website" />
        </div>
      </div>
      <div class="v3-field">
        <label>子品牌目录</label>
        <div id="brand-products-preview" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
      </div>
      <div class="v3-field" style="margin-top:6px;">
        <label style="display:flex;justify-content:space-between;align-items:center;">
          <span>本地作品目录（contentSources，每行一个目录，支持 ~/）</span>
          <button type="button" class="v3-btn" id="btn-pick-content-dir" style="height:24px;padding:0 8px;font-size:11px;">＋ 选择本地目录</button>
        </label>
        <textarea class="v3-input" id="brand-content-sources" rows="3" style="height:auto;padding:8px 10px;font-family:var(--font-mono);font-size:12px;" placeholder="~/my-content-repo/social-works"></textarea>
      </div>
      <div class="v3-field">
        <label>媒体源目录（含 media-manifest.json 或视频产线目录，支持 ~/）</label>
        <input class="v3-input" id="brand-media-dir" style="font-family:var(--font-mono);font-size:12px;" placeholder="~/my-media-dir 或含 media-manifest.json 的目录" />
      </div>
      <div class="v3-field">
        <label>发布台账路径（ledger.jsonl，留空则自动发现）</label>
        <input class="v3-input" id="brand-ledger-path" style="font-family:var(--font-mono);font-size:12px;" placeholder="留空自动在作品目录中查找 ledger.jsonl" />
      </div>
      <div class="v3-field" style="margin-top:6px;">
        <label style="display:flex;justify-content:space-between;align-items:center;">
          <span>本地工作区与资产目录</span>
          <button type="button" class="v3-btn" id="btn-open-workspace-dir" style="height:24px;padding:0 8px;font-size:11px;">在 Finder 中打开</button>
        </label>
        <div id="workspace-dirs-box" style="font-size:11.5px;color:var(--text-2);background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px;line-height:1.6;font-family:var(--font-mono);max-height:110px;overflow:auto;">加载中...</div>
      </div>
      <div class="v3-modal-foot">
        <button class="v3-btn" data-close-modal="brand-modal">取消</button>
        <button class="v3-btn v3-btn-primary" id="btn-save-brand">保存设置</button>
      </div>
    </div>
  </div>

  <!-- Unified Native-Feeling Dialog Modal (replaces prompt/confirm) -->
  <div class="v3-modal-backdrop" id="v3-dialog-modal" role="dialog" aria-modal="true">
    <div class="v3-modal" style="max-width:440px;">
      <div class="v3-modal-head">
        <h3 id="v3-dialog-title">确认操作</h3>
        <button class="v3-btn v3-btn-ghost" id="v3-dialog-x">关闭</button>
      </div>
      <p class="v3-dialog-msg" id="v3-dialog-msg"></p>
      <div class="v3-field" id="v3-dialog-input-wrap" style="display:none;">
        <input class="v3-input" id="v3-dialog-input" type="text" />
      </div>
      <div class="v3-modal-foot">
        <button class="v3-btn" id="v3-dialog-cancel">取消</button>
        <button class="v3-btn v3-btn-primary" id="v3-dialog-ok">确定</button>
      </div>
    </div>
  </div>

  <div class="v3-toast" id="toast"></div>


<div class="v3-shot-modal" id="shot-modal">
  <div class="v3-shot-box">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <strong id="shot-modal-title" style="font-size:13px;">发布留证截图</strong>
      <button class="v3-btn" id="btn-close-shot">关闭</button>
    </div>
    <img id="shot-modal-img" src="" alt="Publish proof screenshot" />
  </div>
</div>

<script>
window.__aimakePrepareToQuit = async () => ({ ready: true });
function revealPathInFinder(targetPath) {
  if (!targetPath) return;
  if (typeof window.__aimakeInvokeNative === "function") {
    window.__aimakeInvokeNative("revealInFinder", { path: targetPath })
      .then(() => toast("已在 Finder 中打开目录"))
      .catch(() => {
        navigator.clipboard?.writeText(targetPath).catch(() => {});
        toast("已复制目录路径：" + targetPath);
      });
    return;
  }
  navigator.clipboard?.writeText(targetPath).catch(() => {});
  toast("已复制目录路径：" + targetPath);
}
window.addEventListener("aimake:deeplink", (ev) => {
  const url = String(ev?.detail?.url || "");
  if (!url.startsWith("aimake://")) return;
  let cleaned = url.slice(9);
  while (cleaned.startsWith("/")) cleaned = cleaned.slice(1);
  const routePart = (cleaned.split("?")[0] || "");
  const segs = routePart.split("/").filter(Boolean);
  const head = (segs[0] || "").toLowerCase();
  const rest = decodeURIComponent(segs.slice(1).join("/"));
  if (head === "works") {
    state.view = "works";
    if (rest === "new") {
      state.workTierFilter = "recent_new";
    } else if (rest === "ready") {
      state.workTierFilter = "ai_ready";
    } else if (rest) {
      state.selectedWorkId = rest;
      state.workTierFilter = "all";
    }
    syncWorkUrl(state.selectedWorkId, "works");
    render();
    return;
  }
  if (head === "studio" && rest) {
    openAssetInStudio(rest);
    return;
  }
  if (head === "library") {
    state.view = "library";
    state.productFilter = "all";
    state.newOnly = rest === "new";
    state.readyOnly = rest === "ready";
    syncLibraryUrl();
    render();
    return;
  }
  if (url === "aimake://pane/settings") {
    const btn = $("#btn-open-brands");
    if (btn) btn.click();
    return;
  }
  if (url === "aimake://action/toggle-immersive") {
    toggleImmersiveMode();
    return;
  }
  if (url === "aimake://action/prev-item") {
    stepActiveItem(-1);
    return;
  }
  if (url === "aimake://action/next-item") {
    stepActiveItem(1);
    return;
  }
  if (url === "aimake://action/reset-layout") {
    resetAllLayoutWidths();
    toast("已恢复默认侧栏宽度");
    return;
  }
  if (url === "aimake://action/quick-clip") {
    const btn = $("#btn-open-import");
    if (btn) btn.click();
    return;
  }
  if (url === "aimake://step/intake" || url === "aimake://pane/wiki") {
    state.view = "sources";
    render();
    return;
  }
  if (url === "aimake://step/author" || url === "aimake://pane/canvas") {
    state.view = "works";
    state.worksSubMode = "editor";
    render();
    return;
  }
  if (url === "aimake://step/stage" || url === "aimake://pane/media") {
    state.view = "library";
    render();
    return;
  }
  if (url === "aimake://step/deliver") {
    state.view = "publish";
    render();
    return;
  }
  if (url === "aimake://pane/ai" || url === "aimake://pane/radar") {
    state.view = "handoff";
    render();
    return;
  }
  if (url.startsWith("aimake://export/")) {
    state.view = "publish";
    render();
    toast("已切至一键发布台，可直接导出发布包");
  }
});
function readCopyVal(asset, ch) {
  const pc = asset.publishCopies || {};
  const legacy = asset.copy || asset.socialCopy || {};
  const key = ch === "xiaohongshu" ? "xhs" : ch;
  const entry = pc[key] ?? pc[ch] ?? legacy[key] ?? legacy[ch] ?? "";
  if (typeof entry === "string") return entry;
  if (entry && typeof entry.body === "string") return entry.body;
  return "";
}
function buildCopyPatch(asset, ch, text) {
  const key = ch === "xiaohongshu" ? "xhs" : ch;
  const prev = asset.publishCopies ? JSON.parse(JSON.stringify(asset.publishCopies)) : {};
  const existing = prev[key] && typeof prev[key] === "object" ? prev[key] : { title: asset.title || "", tags: [] };
  prev[key] = { ...existing, body: text };
  return prev;
}

const state = {
  view: "library",
  byoaJobs: [],
  byoaSkillsCatalog: null,
  byoaSelectedAction: "brand-rewrite",
  byoaSelectedJobId: "",
  byoaDiffData: null,
  byoaHandoffMode: "offline_file",
  byoaHandoffWorkId: "",
  byoaHandoffProjectId: "",
  byoaHandoffBrandId: "",
  byoaManualScopeOverride: false,
  byoaLastSyncedWorkId: "",
  byoaHandoffChannels: "wechat,xhs",
  channelEditions: [],
  channelCapabilities: [],
  channelAvailableEJobs: [],
  channelCalendarSlots: [],
  channelTimeline: [],
  channelSelectedEditionId: "",
  channelMobileTab: "edit",
  channelEditorSection: "body",
  channelPreviewData: null,
  channelFilter: "all",
  byoaLastBrief: null,
  byoaLastEvalPacket: null,
  byoaBusy: false,
  mountedSources: [],
  sourceFilterId: "all",
  sourceKindFilter: "all",
  sourceMediaRoleFilter: "all",
  sourceAvailFilter: "all",
  sourceSearch: "",
  sourcePage: 1,
  sourceItemsResp: { mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: [] },
  selectedSourceWorkId: null,
  selectedChapterPath: null,
  sourceReaderData: null,
  sourceWizard: { step: 1, dirPath: "", label: "", accessTier: "index_only", projectId: "", brandId: "", subpathText: "", preview: null, error: "" },
  workspace: null,
  productFilter: "all",
  kindFilter: "all",
  silentOnly: false,
  commentOnly: false,
  kitCategory: "all",
  kitItems: [],
  kitCounts: null,
  kitLoaded: false,
  kitPlayingId: null,
  statusFilter: "all",
  localeFilter: "all",
  favOnly: false,
  readyOnly: false,
  newOnly: false,
  redoOnly: false,
  immersive: false,
  railCollapsed: false,
  search: "",
  brands: { umbrella: { author: "Creator", handle: "@creator", website: "" }, products: [], contentSources: [], ledgerPath: "" },
  assets: [],
  works: [],
  worksMeta: { socialWorksDir: "", jobsDir: "" },
  gitStatus: { isGitRepo: false, branch: "", changedCount: 0, clean: true },
  calendarPlan: null,
  timelineData: null,
  insightsReport: null,
  byoaInsights: null,
  byoaInsightsFilters: { platform: "all", source: "all", window: "all" },
  byoaInsightsSelectedPostKey: "",
  byoaInsightsSearchQuery: "",
  byoaInsightsPageLimit: 30,
  byoaInsightsFeedbackPreview: null,
  byoaInsightsLearningFormOpen: false,
  byoaInsightsCounterCardId: "",
  calendarMode: "week",
  timelineMode: "feed",
  selectedWorkId: null,
  workPlatform: "xhs",
  workImageIndex: 0,
  workMediaView: "single",
  workLightboxOpen: false,
  workLightboxZoom: false,
  workLightboxGrid: false,
  workSearch: "",
  workSort: "weight",
  workTierFilter: "all",
  workRatingDraft: null,
  workForbidden: (() => { try { return localStorage.getItem("aimake_v3_forbidden_terms") || ""; } catch { return ""; } })(),
  lastCuaPrompt: "",
  templates: [],
  analytics: null,
  selectedAssetId: null,
  slideIndex: 0,
  slideCount: 1,
  inspectorTab: "copy",
  copyChannel: "xhs",
  showRightPanel: true,
  themePref: "system",
  worksSubMode: "pack",
  workEditorState: null,
  workEditorDraft: "",
  workEditorConflict: null,
  workEditorSelectedPara: "",
  workEditorMobileTab: "editor",
  workEditorOutlineOpen: false,
  workEditorPreviewWidth: "mobile",
  workEditorRightTab: "preview",
  kbQuery: "",
  kbRequiredTier: "local_agent",
  kbBrandId: "",
  kbProjectId: "",
  kbScopeWorkId: "",
  kbResult: null,
  handbooksExport: null,
  lastFocusEl: null,
};

const $ = (sel) => document.querySelector(sel);

function uiIcon(name, size = 14) {
  const s = Number(size) || 14;
  const p = {
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    "heart-filled": '<path fill="currentColor" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    redo: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M17 3v18"/><path d="M3 12h18"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    "volume-x": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    panel: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  };
  return '<span class="v3-ico" aria-hidden="true"><svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (p[name] || '') + '</svg></span>';
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

function isEffectiveDarkTheme() {
  if (state.themePref === "dark") return true;
  if (state.themePref === "light") return false;
  return Boolean(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
}
function isWorkEditorDirty() {
  return Boolean(
    state.view === "works" &&
    state.worksSubMode === "editor" &&
    state.workEditorState &&
    !state.workEditorState.error &&
    state.workEditorDraft !== state.workEditorState.content
  );
}
function confirmDiscardUnsavedDraft() {
  if (!isWorkEditorDirty()) return true;
  if (typeof window !== "undefined" && typeof window.confirm === "function") {
    return window.confirm("当前原稿有未保存的修改，确定离开并放弃未保存改动吗？");
  }
  return true;
}
function applyTheme(pref) {
  state.themePref = pref || "system";
  if (state.themePref === "light" || state.themePref === "dark") {
    document.documentElement.setAttribute("data-theme", state.themePref);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try { localStorage.setItem("aimake_v3_theme_pref", state.themePref); } catch {}
  document.querySelectorAll("[data-theme-pref]").forEach((b) => {
    b.classList.toggle("active", b.dataset.themePref === state.themePref);
  });
  const themeBtn = $("#btn-theme-toggle") || (typeof cachedThemeToggleBtn !== "undefined" ? cachedThemeToggleBtn : null);
  if (themeBtn) {
    const darkNow = isEffectiveDarkTheme();
    themeBtn.setAttribute("aria-pressed", String(darkNow));
    themeBtn.setAttribute("title", darkNow ? "切换到浅色主题" : "切换到深色主题");
    themeBtn.innerHTML = darkNow
      ? '<svg class="v3-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
      : '<svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
  if (typeof window.__aimakeInvokeNative === "function") {
    window.__aimakeInvokeNative("setAppearance", { mode: state.themePref }).catch(() => {});
  }
}
try {
  const saved = localStorage.getItem("aimake_v3_theme_pref");
  applyTheme((saved === "light" || saved === "dark" || saved === "system") ? saved : "system");
} catch { applyTheme("system"); }

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2400);
}

window.addEventListener("unhandledrejection", (ev) => {
  const reason = ev && ev.reason;
  const msg = (reason && reason.message) ? reason.message : String(reason || "请求失败");
  toast("操作失败：" + msg);
});

const _apiGetCache = new Map();
const _apiInFlight = new Map();
function invalidateClientApiCache() { _apiGetCache.clear(); }

async function api(path, opts = {}) {
  const method = String((opts && opts.method) || "GET").toUpperCase();
  const isGet = method === "GET" && !path.includes("refresh=1");
  if (!isGet) invalidateClientApiCache();
  if (isGet) {
    const hit = _apiGetCache.get(path);
    if (hit && hit.exp > Date.now()) return hit.data;
    const inflight = _apiInFlight.get(path);
    if (inflight) return inflight;
  }
  const reqP = (async () => {
    const res = await fetch(path, {
      headers: { "content-type": "application/json" },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
    if (isGet) _apiGetCache.set(path, { data, exp: Date.now() + 8000 });
    return data;
  })();
  if (isGet) {
    _apiInFlight.set(path, reqP);
    reqP.finally(() => _apiInFlight.delete(path));
  }
  return reqP;
}

function v3Dialog(opts = {}) {
  return new Promise((resolve) => {
    const modal = $("#v3-dialog-modal");
    const titleEl = $("#v3-dialog-title");
    const msgEl = $("#v3-dialog-msg");
    const wrap = $("#v3-dialog-input-wrap");
    const inp = $("#v3-dialog-input");
    const okBtn = $("#v3-dialog-ok");
    const cancelBtn = $("#v3-dialog-cancel");
    const xBtn = $("#v3-dialog-x");
    titleEl.textContent = opts.title || "确认操作";
    msgEl.textContent = opts.message || "";
    msgEl.style.display = opts.message ? "" : "none";
    okBtn.textContent = opts.okText || "确定";
    cancelBtn.textContent = opts.cancelText || "取消";
    okBtn.className = opts.danger ? "v3-btn v3-btn-danger" : "v3-btn v3-btn-primary";
    if (opts.input) {
      wrap.style.display = "";
      inp.type = opts.inputType || "text";
      inp.placeholder = opts.placeholder || "";
      inp.value = opts.defaultValue || "";
    } else {
      wrap.style.display = "none";
      inp.value = "";
    }
    const done = (val) => {
      modal.classList.remove("open");
      document.removeEventListener("keydown", onKey);
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      xBtn.onclick = null;
      modal.onclick = null;
      resolve(val);
    };
    const submit = () => done(opts.input ? inp.value : true);
    const cancel = () => done(opts.input ? null : false);
    const onKey = (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); cancel(); }
      else if (ev.key === "Enter" && (!opts.input || document.activeElement === inp)) { ev.preventDefault(); submit(); }
    };
    okBtn.onclick = submit;
    cancelBtn.onclick = cancel;
    xBtn.onclick = cancel;
    modal.onclick = (ev) => { if (ev.target === modal) cancel(); };
    document.addEventListener("keydown", onKey);
    modal.classList.add("open");
    setTimeout(() => { if (opts.input) { inp.focus(); inp.select && inp.select(); } else okBtn.focus(); }, 20);
  });
}

document.addEventListener("keydown", (ev) => {
  const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : "";
  const typing = tag === "input" || tag === "textarea" || (ev.target && ev.target.isContentEditable);
  if (typing && ev.key === "Escape") {
    try { ev.target.blur(); } catch {}
    return;
  }
  if (!typing && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
    if (ev.key === "Escape" && state.immersive) {
      ev.preventDefault();
      toggleImmersiveMode();
      return;
    }
    if (ev.key === "f" || ev.key === "F") {
      if (state.view === "works" || state.view === "studio" || state.view === "library") {
        ev.preventDefault();
        toggleImmersiveMode();
        return;
      }
    }
    if (state.view === "studio") {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowUp" || ev.key === "k" || ev.key === "[") {
        ev.preventDefault(); stepStudioAsset(-1); return;
      }
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown" || ev.key === "j" || ev.key === "]") {
        ev.preventDefault(); stepStudioAsset(1); return;
      }
      if (/^[0-5]$/.test(ev.key)) {
        ev.preventDefault();
        if (typeof window.__aimakeStudioQuickRate === "function") window.__aimakeStudioQuickRate(Number(ev.key));
        return;
      }
      if (ev.key === "l" || ev.key === "L") {
        ev.preventDefault();
        if (typeof window.__aimakeStudioToggleFav === "function") window.__aimakeStudioToggleFav();
        return;
      }
      if (ev.key === "p" || ev.key === "P") {
        ev.preventDefault();
        if (typeof window.__aimakeStudioToggleReady === "function") window.__aimakeStudioToggleReady();
        return;
      }
      if (ev.key === "c" || ev.key === "C") {
        ev.preventDefault();
        if (!state.showRightPanel) { state.showRightPanel = true; renderStudio(); }
        setTimeout(() => { const ci = $("#review-comment-input"); if (ci) { ci.focus(); ci.scrollIntoView({ block: "nearest" }); } }, 20);
        return;
      }
      if (ev.key === "r" || ev.key === "R") {
        ev.preventDefault();
        const rb = $("#btn-rev-redo") || $("#btn-dock-redo");
        if (rb) rb.click();
        return;
      }
      if (ev.key === " ") {
        const v = document.querySelector(".v3-stage-video");
        if (v) { ev.preventDefault(); if (v.paused) v.play().catch(() => {}); else v.pause(); return; }
      }
    }
    if (state.view === "works" && !state.workLightboxOpen) {
      if (ev.key === "ArrowUp" || ev.key === "k" || ev.key === "[") {
        ev.preventDefault(); stepWorkItem(-1); return;
      }
      if (ev.key === "ArrowDown" || ev.key === "j" || ev.key === "]") {
        ev.preventDefault(); stepWorkItem(1); return;
      }
    }
  }
  if (state.view === "works" && !typing) {
    if (ev.key === "Escape" && state.workLightboxOpen) {
      ev.preventDefault();
      state.workLightboxOpen = false;
      state.workLightboxZoom = false;
      renderWorks();
      return;
    }
    if (ev.key === "ArrowLeft") {
      const hasArrows = Boolean($("#btn-work-img-prev") || $("#btn-lb-prev"));
      if (hasArrows) { ev.preventDefault(); if (typeof window.__aimakeSyncWorkSlide === "function") { window.__aimakeSyncWorkSlide(state.workImageIndex - 1); } else { state.workImageIndex -= 1; renderWorks(); } return; }
    }
    if (ev.key === "ArrowRight") {
      const hasArrows = Boolean($("#btn-work-img-next") || $("#btn-lb-next"));
      if (hasArrows) { ev.preventDefault(); if (typeof window.__aimakeSyncWorkSlide === "function") { window.__aimakeSyncWorkSlide(state.workImageIndex + 1); } else { state.workImageIndex += 1; renderWorks(); } return; }
    }
    if (ev.key === " " && !state.workLightboxOpen && $("#btn-work-lightbox-open")) {
      ev.preventDefault();
      state.workLightboxOpen = true;
      state.workLightboxZoom = false;
      state.workLightboxGrid = false;
      renderWorks();
      return;
    }
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    document.querySelectorAll(".v3-modal-backdrop.open").forEach((m) => {
      if (m.id !== "v3-dialog-modal") m.classList.remove("open");
    });
  }
});

function getProduct(id) {
  const found = state.brands.products.find((p) => p.id === id);
  if (!found) return { id, name: id || "未分类", color: "#6f6e6a", tagline: "" };
  return { ...found, color: found.primaryColor || found.color || "#6f6e6a" };
}

function fmtDur(sec) {
  if (!sec || !Number.isFinite(sec)) return "";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function isRecentNew(iso) {
  if (!iso) return false;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return false;
  return (Date.now() - t) <= 48 * 3600 * 1000;
}
function kindLabel(k) {
  return k === "video" ? "视频" : k === "voiceover" ? "配音" : k === "deck" ? "图文" : k;
}

function statusLabel(s) {
  return s === "published" ? "已发布" : s === "review" ? "待审" : s === "archived" ? "归档" : "草稿";
}

function cleanTitle(raw, maxLen) {
  const s = String(raw || "").replace(/\`/g, "").replace(/\s+/g, " ").trim();
  if (!maxLen || s.length <= maxLen) return s;
  return s.slice(0, Math.max(1, maxLen - 1)).trimEnd() + "…";
}

function canonicalBrandKey(nameOrId) {
  return String(nameOrId || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "");
}

function normalizedBrandProducts() {
  const raw = (state.brands && Array.isArray(state.brands.products)) ? state.brands.products : [];
  const byKey = new Map();
  for (const p of raw) {
    const key = canonicalBrandKey(p.name || p.id) || String(p.id || "");
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        id: p.id,
        name: p.name || p.id,
        color: p.primaryColor || p.color || "#6f6e6a",
        aliasIds: [p.id],
      });
    } else {
      if (!existing.aliasIds.includes(p.id)) existing.aliasIds.push(p.id);
      if (existing.color === "#6f6e6a" && (p.primaryColor || p.color)) {
        existing.color = p.primaryColor || p.color;
      }
    }
  }
  return Array.from(byKey.values());
}

function brandAliasSet(prodId) {
  if (!prodId || prodId === "all") return null;
  const hit = normalizedBrandProducts().find((g) => g.id === prodId || g.aliasIds.includes(prodId));
  return new Set(hit ? hit.aliasIds : [prodId]);
}

function inferLinkedWork(asset) {
  if (!asset || !Array.isArray(state.works) || !state.works.length) return null;
  if (asset.linkedWorkId) {
    const exact = state.works.find((w) => w.workId === asset.linkedWorkId);
    if (exact) return exact;
  }
  const hay = (String(asset.id || "") + " " + String(asset.title || "") + " " + String(asset.productId || "")).toLowerCase();
  const norm = hay.replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ");
  let best = null, bestScore = 0;
  for (const w of state.works) {
    const wid = String(w.workId || "").toLowerCase();
    const wtitle = String(w.title || "").toLowerCase();
    let score = 0;
    const tokens = wid.split(/[-_]+/).filter((t) => t.length >= 3 && !["promo","video","deck","card","pack","v1","v2","v3","v4","v5","zh","en"].includes(t));
    for (const tk of tokens) {
      if (norm.includes(tk)) score += tk.length >= 6 ? 3 : 2;
    }
    const pid = String(asset.productId || "").toLowerCase();
    if (pid && pid !== "general" && (wid.includes(pid) || wtitle.includes(pid))) score += 4;
    if (score > bestScore) { bestScore = score; best = w; }
  }
  return bestScore >= 3 ? best : null;
}
function findLinkedAssetsForWork(work) {
  if (!work || !Array.isArray(state.assets)) return [];
  const wid = String(work.workId || "").toLowerCase();
  const tokens = wid.split(/[-_]+/).filter((t) => t.length >= 4 && !["local","promo","tools","social","works","video"].includes(t));
  return getUnifiedLibraryItems().filter((a) => {
    if (a.linkedWorkId === work.workId) return true;
    const hay = (String(a.id || "") + " " + String(a.title || "") + " " + String(a.productId || "")).toLowerCase();
    if (a.productId && wid.includes(String(a.productId).toLowerCase()) && String(a.productId).length >= 4) return true;
    return tokens.some((tk) => hay.includes(tk));
  }).slice(0, 8);
}
function getUnifiedLibraryItems() {
  const base = Array.isArray(state.assets) ? [...state.assets] : [];
  const works = Array.isArray(state.works) ? state.works : [];
  const workItems = works.map((w) => {
    const imgs = (w.assets || []).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f));
    const coverImg = imgs[0] || (w.assets && w.assets[0]) || "";
    const widLow = String(w.workId || "").toLowerCase();
    let inferredProd = "general";
    for (const p of normalizedBrandProducts()) {
      const pid = String(p.id || "").toLowerCase();
      if (pid && widLow.includes(pid)) { inferredProd = p.id; break; }
    }
    const pubCount = Object.values(w.channels || {}).filter((ch) => ch && ch.status === "published").length;
    return {
      id: "work:" + w.workId,
      __fromWork: true,
      workId: w.workId,
      kind: "deck",
      productId: inferredProd,
      projectId: inferredProd,
      title: cleanTitle(w.title),
      aspectRatio: imgs.length > 0 ? ("3:4 · " + imgs.length + "图") : "纯文本",
      slideCount: imgs.length,
      coverUrl: coverImg ? workMediaUrl(w.workId, coverImg) : "",
      status: pubCount > 0 ? "published" : "review",
      locale: "zh-CN",
      favorite: Boolean(w.publishTier === "priority"),
      readyToPublish: Boolean(w.rating && w.rating.readyToPublish),
      rating: Number(w.rating?.stars || 0),
      updatedAt: w.updatedAt || "",
      createdAt: w.updatedAt || "",
      tags: Object.keys(w.channels || {}),
      publishCopies: { xhs: w.channels?.xhs?.body || "", x: w.channels?.x?.body || "" },
    };
  });
  return [...workItems, ...base];
}
function filteredAssets() {
  const q = state.search.trim().toLowerCase();
  const aliasSet = brandAliasSet(state.productFilter);
  return getUnifiedLibraryItems().filter((a) => {
    if (aliasSet && !aliasSet.has(a.productId)) return false;
    if (state.kindFilter !== "all" && a.kind !== state.kindFilter) return false;
    if (state.statusFilter !== "all" && a.status !== state.statusFilter) return false;
    if (state.localeFilter !== "all" && a.locale !== state.localeFilter) return false;
    if (state.favOnly && !a.favorite && !(Number(a.rating || 0) >= 4)) return false;
    if (state.readyOnly && !a.readyToPublish) return false;
    if (state.newOnly && !isRecentNew(a.updatedAt || a.createdAt)) return false;
    if (state.redoOnly && !a.redoRequested) return false;
    if (state.silentOnly && !(a.kind === "video" && a.hasAudio === false)) return false;
    if (state.commentOnly && !((a.comments || []).some((cm) => !cm.resolved))) return false;
    if (q) {
      const hay = (a.title + " " + a.productId + " " + a.projectId + " " + (a.tags || []).join(" ")).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    const statusOrd = { published: 0, review: 1, draft: 2, archived: 3 };
    const so = (statusOrd[a.status] ?? 2) - (statusOrd[b.status] ?? 2);
    if (so !== 0) return so;
    const raPub = a.readyToPublish ? 1 : 0;
    const rbPub = b.readyToPublish ? 1 : 0;
    if (rbPub !== raPub) return rbPub - raPub;
    const fa = a.favorite ? 1 : 0;
    const fb = b.favorite ? 1 : 0;
    if (fb !== fa) return fb - fa;
    const ra = Number(a.rating || 0);
    const rb = Number(b.rating || 0);
    if (rb !== ra) return rb - ra;
    const ord = { deck: 0, video: 1, voiceover: 2 };
    const ko = (ord[a.kind] ?? 3) - (ord[b.kind] ?? 3);
    if (ko !== 0) return ko;
    return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
  });
}

function findWorkEntry(idOrSlug) {
  if (!idOrSlug) return null;
  return (
    state.works.find((w) => w.workId === idOrSlug || w.canonicalWorkId === idOrSlug || w.legacySlug === idOrSlug) ||
    null
  );
}
function syncWorkUrl(workId, viewName) {
  try {
    const u = new URL(window.location.href);
    if (viewName) u.searchParams.set("view", viewName);
    if (workId) u.searchParams.set("work", workId);
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}
function syncLibraryUrl() {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("view", "library");
    u.searchParams.delete("work");
    u.searchParams.delete("asset");
    if (state.productFilter && state.productFilter !== "all") u.searchParams.set("product", state.productFilter);
    else u.searchParams.delete("product");
    if (state.kindFilter && state.kindFilter !== "all") u.searchParams.set("kind", state.kindFilter);
    else u.searchParams.delete("kind");
    if (state.statusFilter && state.statusFilter !== "all") u.searchParams.set("status", state.statusFilter);
    else u.searchParams.delete("status");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}
function openWork(idOrSlug, targetView = "works") {
  const matched = findWorkEntry(idOrSlug);
  if (!matched && idOrSlug) return toast("作品未连接或名称有冲突，请检查来源后重新选择");
  const resolvedId = matched ? matched.workId : idOrSlug;
  if (resolvedId) {
    state.selectedWorkId = resolvedId;
    state.workImageIndex = 0;
    state.lastCuaPrompt = "";
    try { localStorage.setItem("aimake_v3_last_work_id", resolvedId); } catch {}
  }
  state.view = targetView;
  document.body.classList.remove("v3-rail-open");
  syncWorkUrl(resolvedId, targetView);
  render();
}
function getLastWorkId() {
  try { return localStorage.getItem("aimake_v3_last_work_id") || ""; } catch { return ""; }
}

function setNavCount(selector, count, tooltipFn) {
  const el = $(selector);
  if (!el) return;
  const n = Math.max(0, Number(count) || 0);
  el.textContent = String(n);
  const isZero = n <= 0;
  el.classList.toggle("is-zero", isZero);
  el.setAttribute("aria-hidden", isZero ? "true" : "false");
  const tip = !isZero && typeof tooltipFn === "function" ? tooltipFn(n) : "";
  if (tip) el.setAttribute("title", tip);
  else el.removeAttribute("title");
}

function renderRail() {
  setNavCount("#nav-count-all", state.assets.length, (n) => "共 " + n + " 项素材资产");
  setNavCount("#nav-count-works", state.works.length, (n) => "共 " + n + " 篇作品原稿");
  const chScheduled = (state.channelCalendarSlots || []).filter((x) => x.status === "scheduled").length;
  const baseScheduled = (state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter((x) => x.status === "scheduled").length : 0);
  setNavCount("#nav-count-calendar", Math.max(baseScheduled, chScheduled), (n) => n + " 条待发布排期");
  const timelineCount = (state.timelineData && state.timelineData.totalPublished ? state.timelineData.totalPublished : 0);
  setNavCount("#nav-count-timeline", timelineCount, (n) => "已记录 " + n + " 条上线回执");
  const gIns = state.byoaInsights;
  const gCnt = gIns && typeof gIns.validPostCount === "number" ? gIns.validPostCount : (gIns && Array.isArray(gIns.posts) ? gIns.posts.length : null);
  const insightsCount = gCnt !== null ? gCnt : (state.insightsReport && state.insightsReport.kpis && !state.insightsReport.lowConfidence ? state.insightsReport.kpis.pendingDecisionsCount : 0);
  setNavCount("#nav-count-insights", insightsCount, (n) => n + " 条有效复盘样本");
  const activeSourcesCount = (state.mountedSources || []).filter((s) => s.status !== "detached").length;
  setNavCount("#nav-count-sources", activeSourcesCount, (n) => "已挂载 " + n + " 份参考资料");
  const allJobs = state.byoaJobs || [];
  const activeJobs = allJobs.filter((j) => j.state !== "completed" && j.state !== "aborted").length;
  setNavCount("#nav-count-handoff", allJobs.length, (n) => activeJobs > 0 ? (n + " 条 Agent 交接任务（进行中 " + activeJobs + "）") : ("共 " + n + " 条 Agent 交接任务"));
  setNavCount("#nav-count-channels", (state.channelEditions || []).length, (n) => "已生成 " + n + " 份渠道适配版");
  const pubEl = $("#nav-count-pub");
  if (pubEl) {
    pubEl.textContent = "";
    pubEl.classList.add("is-zero");
    pubEl.setAttribute("aria-hidden", "true");
    pubEl.removeAttribute("title");
  }
  const cur = state.assets.find((a) => a.id === state.selectedAssetId);
  const studioTagEl = $("#nav-studio-tag");
  if (studioTagEl) {
    const tagText = cur ? kindLabel(cur.kind) : "";
    studioTagEl.textContent = tagText;
    studioTagEl.classList.toggle("is-zero", !tagText);
    studioTagEl.setAttribute("aria-hidden", tagText ? "false" : "true");
    if (tagText) studioTagEl.setAttribute("title", "当前精修：" + tagText);
    else studioTagEl.removeAttribute("title");
  }

  document.querySelectorAll(".v3-nav-btn[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === state.view);
  });

  const counts = {};
  for (const a of state.assets) counts[a.productId] = (counts[a.productId] || 0) + 1;
  const rows = [
    { id: "all", name: "全部项目", color: "#6f6e6a", count: state.assets.length },
    ...normalizedBrandProducts().map((p) => ({ id: p.id, name: p.name, color: p.color, count: p.aliasIds.reduce((sum, id) => sum + (counts[id] || 0), 0) })),
  ];
  $("#product-list").innerHTML = rows.map((r) => \`
    <button class="v3-prod-item \${state.productFilter === r.id ? "active" : ""}" data-prod="\${esc(r.id)}">
      <span class="v3-dot" style="background:\${esc(r.color)}"></span>
      <span class="v3-prod-name">\${esc(r.name)}</span>
      <span class="v3-count tabular\${r.count <= 0 ? " is-zero" : ""}"\${r.count <= 0 ? ' aria-hidden="true"' : ' title="共 ' + r.count + ' 项素材"'}>\${r.count}</span>
    </button>
  \`).join("");
  document.querySelectorAll("[data-prod]").forEach((el) => {
    el.onclick = () => {
      const nextProd = el.dataset.prod;
      if (state.productFilter === nextProd && state.view === "library") return;
      state.productFilter = nextProd;
      if (state.view === "library") {
        document.querySelectorAll("[data-prod]").forEach((b) => b.classList.toggle("active", b.dataset.prod === nextProd));
        const prodName = nextProd === "all" ? "全部项目" : getProduct(nextProd).name;
        const titleEl = $("#topbar .v3-page-title");
        const countEl = $("#topbar .v3-meta-inline");
        if (titleEl) titleEl.textContent = prodName;
        if (countEl) countEl.textContent = filteredAssets().length + " 项";
        const scoped = nextProd === "all" ? state.assets : state.assets.filter((a) => a.productId === nextProd);
        const kindCounts = {
          all: scoped.length,
          video: scoped.filter((a) => a.kind === "video").length,
          deck: scoped.filter((a) => a.kind === "deck").length,
          voiceover: scoped.filter((a) => a.kind === "voiceover").length,
        };
        if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-clear-prod-scope")) $("#btn-clear-prod-scope").onclick = () => { state.productFilter = "all"; syncLibraryUrl(); render(); };
  if ($("#btn-lib-new-only")) $("#btn-lib-new-only").onclick = () => { state.newOnly = !state.newOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-comment-only")) $("#btn-lib-comment-only").onclick = () => { state.commentOnly = !state.commentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-silent-only")) $("#btn-lib-silent-only").onclick = () => { state.silentOnly = !state.silentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-redo-only")) $("#btn-lib-redo-only").onclick = () => { state.redoOnly = !state.redoOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-ready-only")) $("#btn-lib-ready-only").onclick = () => { state.readyOnly = !state.readyOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  document.querySelectorAll("[data-kind]").forEach((b) => {
          const sp = b.querySelector(".v3-count");
          if (sp && b.dataset.kind in kindCounts) sp.textContent = String(kindCounts[b.dataset.kind]);
        });
        syncLibraryUrl();
        renderLibraryBody();
        return;
      }
      if (state.view === "studio") state.view = "library";
      if (state.view === "library") syncLibraryUrl();
      render();
    };
  });
}

function applySavedLayoutWidths() {
  try {
    const r = document.documentElement;
    const saved = JSON.parse(localStorage.getItem("aimake_v3_layout_widths") || "{}");
    if (saved.rail) r.style.setProperty("--rail-w", saved.rail + "px");
    if (saved.worksList) r.style.setProperty("--works-list-w", saved.worksList + "px");
    if (saved.worksQa) r.style.setProperty("--works-qa-w", saved.worksQa + "px");
    if (saved.inspector) r.style.setProperty("--inspector-w", saved.inspector + "px");
  } catch {}
}
function saveLayoutWidth(key, val) {
  try {
    const saved = JSON.parse(localStorage.getItem("aimake_v3_layout_widths") || "{}");
    saved[key] = Math.round(val);
    localStorage.setItem("aimake_v3_layout_widths", JSON.stringify(saved));
  } catch {}
}
function toggleImmersiveMode() {
  state.immersive = !state.immersive;
  const app = document.querySelector(".v3-app");
  if (app) app.classList.toggle("immersive", state.immersive);
  const btn = document.getElementById("btn-toggle-immersive");
  if (btn) {
    btn.classList.toggle("active", state.immersive);
    btn.innerHTML = state.immersive ? (uiIcon("panel", 13) + " 恢复侧栏") : (uiIcon("maximize", 13) + " 沉浸模式");
  }
}
function bindOneResizer(panelSel, side, cssVar, saveKey, minW, maxW, defaultW) {
  const el = document.querySelector(panelSel);
  if (!el || el.querySelector(".v3-resizer")) return;
  const h = document.createElement("div");
  h.className = "v3-resizer " + side;
  h.title = "左右拖拽调整宽度（双击恢复默认）";
  el.appendChild(h);
  h.ondblclick = () => {
    document.documentElement.style.setProperty(cssVar, defaultW + "px");
    saveLayoutWidth(saveKey, defaultW);
  };
  h.onmousedown = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = el.getBoundingClientRect().width;
    h.classList.add("dragging");
    document.body.classList.add("v3-is-resizing");
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const raw = side === "right" ? (startW + dx) : (startW - dx);
      const nextW = raw < 95 ? 0 : Math.max(minW, Math.min(maxW, raw));
      document.documentElement.style.setProperty(cssVar, nextW + "px");
      saveLayoutWidth(saveKey, nextW);
    };
    const onUp = () => {
      h.classList.remove("dragging");
      document.body.classList.remove("v3-is-resizing");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };
}
function attachPanelResizers() {
  bindOneResizer(".v3-rail", "right", "--rail-w", "rail", 168, 360, 224);
  bindOneResizer(".v3-works-list", "right", "--works-list-w", "worksList", 180, 420, 248);
  bindOneResizer(".v3-works-qa", "left", "--works-qa-w", "worksQa", 220, 480, 308);
  bindOneResizer(".v3-inspector", "left", "--inspector-w", "inspector", 240, 520, 348);
}
function ensureImmersiveTopbarBtn() {
  const left = document.querySelector("#topbar .v3-topbar-left");
  if (!left || document.getElementById("btn-toggle-immersive")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.id = "btn-toggle-immersive";
  b.className = "v3-btn v3-btn-ghost v3-btn-sm v3-btn-immersive" + (state.immersive ? " active" : "");
  b.title = "一键收起/恢复左右两侧栏，沉浸看作品（也可直接拖拽左右边框调宽）";
  b.innerHTML = state.immersive ? (uiIcon("panel", 13) + " 恢复侧栏") : (uiIcon("maximize", 13) + " 沉浸模式");
  b.onclick = toggleImmersiveMode;
  left.appendChild(b);
}
applySavedLayoutWidths();
function resetAllLayoutWidths() {
  const r = document.documentElement;
  r.style.setProperty("--rail-w", "224px");
  r.style.setProperty("--works-list-w", "248px");
  r.style.setProperty("--works-qa-w", "308px");
  r.style.setProperty("--inspector-w", "348px");
  try { localStorage.removeItem("aimake_v3_layout_widths"); } catch {}
}
function getCurrentVisibleWorks() {
  const q = (state.workSearch || "").trim().toLowerCase();
  const tierFilter = state.workTierFilter || "all";
  let list = (state.works || []).filter((w) => {
    if (tierFilter === "recent_new" && !isRecentNew(w.updatedAt)) return false;
    if (tierFilter === "ai_ready" && !(w.rating && w.rating.readyToPublish)) return false;
    if (tierFilter === "priority" && w.publishTier !== "priority") return false;
    if (tierFilter === "publishable" && w.publishTier !== "priority" && w.publishTier !== "ready") return false;
    if (!q) return true;
    const hay = (w.workId + " " + w.title + " " + Object.keys(w.channels || {}).join(" ")).toLowerCase();
    return hay.includes(q);
  });
  if (state.workSort === "weight") {
    const pubCnt = (w) => Object.values(w.channels || {}).filter((ch) => ch && ch.status === "published").length;
    list = [...list].sort((a, b) => {
      const pa = pubCnt(a) > 0 ? 1 : 0, pb = pubCnt(b) > 0 ? 1 : 0;
      if (pb !== pa) return pb - pa;
      const ra = (a.rating && a.rating.readyToPublish) ? 1 : 0, rb = (b.rating && b.rating.readyToPublish) ? 1 : 0;
      if (rb !== ra) return rb - ra;
      const wa = typeof a.publishWeight === "number" ? a.publishWeight : -1;
      const wb = typeof b.publishWeight === "number" ? b.publishWeight : -1;
      if (wb !== wa) return wb - wa;
      return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    });
  }
  return list;
}
function stepStudioAsset(delta) {
  const list = filteredAssets().filter((a) => !a.__fromWork);
  if (!list.length) return;
  const idx = list.findIndex((a) => a.id === state.selectedAssetId);
  const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
  const next = list[nextIdx];
  if (next && next.id !== state.selectedAssetId) {
    openAssetInStudio(next.id);
    toast((nextIdx + 1) + " / " + list.length + " · " + cleanTitle(next.title, 28));
  }
}
function stepWorkItem(delta) {
  const list = getCurrentVisibleWorks();
  if (!list.length) return;
  const idx = list.findIndex((w) => w.workId === state.selectedWorkId);
  const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
  const next = list[nextIdx];
  if (next && next.workId !== state.selectedWorkId) {
    state.workRatingDraft = null;
    openWork(next.workId, "works");
    toast((nextIdx + 1) + " / " + list.length + " · " + cleanTitle(next.title, 28));
  }
}
function stepActiveItem(delta) {
  if (state.view === "studio") return stepStudioAsset(delta);
  if (state.view === "works") return stepWorkItem(delta);
}
function renderTopbar() {
  const tb = $("#topbar");
  if (state.view === "library") {
    const prod = state.productFilter === "all" ? "全部项目" : getProduct(state.productFilter).name;
    const list = filteredAssets();
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <h1 class="v3-page-title">\${esc(prod)}</h1>
        <span class="v3-meta-inline tabular">\${list.length} 项</span>
      </div>
      <div class="v3-topbar-right">
        <input class="v3-search" id="search-input" placeholder="搜索项目或标题..." value="\${esc(state.search)}" />
        <button class="v3-btn" id="btn-sync-promo" title="从 promo-studio 与本地项目拉取最新视频、配音与知识">
          <svg class="v3-ico" viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
          <span>同步最新素材</span>
        </button>
        <button class="v3-btn v3-btn-primary" id="btn-open-import">+ 导入 / 新建</button>
      </div>
    \`;
    let _searchTimer = null;
    $("#search-input").oninput = (e) => {
      state.search = e.target.value;
      clearTimeout(_searchTimer);
      _searchTimer = setTimeout(() => {
        const countEl = $("#topbar .v3-meta-inline");
        if (countEl) countEl.textContent = filteredAssets().length + " 项";
        renderLibraryBody();
      }, 60);
    };
    $("#btn-sync-promo").onclick = async () => {
      toast("正在同步媒体源与最新素材...");
      try {
        const res = await api("/api/v3/assets/scan-promo", { method: "POST" });
        await refreshAll();
        if (res.configured === false) {
          toast("尚未配置媒体源目录，请在设置中填写媒体目录或 media-manifest.json 所在路径");
          openBrandModal();
          setTimeout(() => $("#brand-media-dir")?.focus(), 40);
          return;
        }
        toast("已同步 " + res.scannedCount + " 条素材（新增 " + (res.addedCount ?? 0) + "）");
      } catch (e) { toast("同步失败：" + e.message); }
    };
    $("#btn-open-import").onclick = () => openImportModal();
  } else if (state.view === "studio") {
    const asset = state.assets.find((a) => a.id === state.selectedAssetId);
    const prod = asset ? getProduct(asset.productId) : null;
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <button class="v3-btn v3-btn-ghost" id="btn-back-lib">← 资产库</button>
        \${prod ? \`<span class="v3-dot" style="background:\${esc(prod.color)}"></span>\` : ""}
        <h1 class="v3-page-title">\${esc(asset ? asset.title : "单篇精修")}</h1>
        \${asset ? \`<span class="v3-meta-inline">\${esc(prod.name)} · \${esc(asset.aspectRatio || kindLabel(asset.kind))}</span>\` : ""}
      </div>
      <div class="v3-topbar-right">
        <button class="v3-btn v3-btn-ghost" id="btn-toggle-panel">\${state.showRightPanel ? "收起发稿栏" : "展开发稿栏"}</button>
        <button class="v3-btn v3-btn-primary" id="btn-go-publish">一键发布台</button>
      </div>
    \`;
    $("#btn-back-lib").onclick = () => { state.view = "library"; syncLibraryUrl(); render(); };
    $("#btn-toggle-panel").onclick = () => { state.showRightPanel = !state.showRightPanel; render(); };
    $("#btn-go-publish").onclick = () => { state.view = "publish"; render(); };
  } else if (state.view === "works") {
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">作品原稿</h1>' +
        '<span class="v3-meta-inline tabular" title="仅限本机 127.0.0.1 本地预览">' + state.works.length + ' 个作品包 · 本地工作区</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<div class="v3-mode-seg" role="tablist" aria-label="视图模式">' +
          '<button class="v3-mode-seg-btn ' + (state.worksSubMode === "editor" ? "active" : "") + '" id="btn-works-mode-editor">原稿编辑</button>' +
          '<button class="v3-mode-seg-btn ' + (state.worksSubMode !== "editor" ? "active" : "") + '" id="btn-works-mode-pack">渠道宣发</button>' +
        '</div>' +
        '<input class="v3-search" id="works-search-input" placeholder="搜索作品或平台..." value="' + esc(state.workSearch) + '" />' +
        '<button class="v3-btn" id="btn-rescan-works">重新扫描</button>' +
      '</div>';
    $("#works-search-input").oninput = (e) => { state.workSearch = e.target.value; renderWorks(); };
    if ($("#btn-works-mode-editor")) {
      $("#btn-works-mode-editor").onclick = async () => {
        state.worksSubMode = "editor";
        if (state.selectedWorkId) await loadWorkEditor(state.selectedWorkId);
        render();
      };
    }
    if ($("#btn-works-mode-pack")) {
      $("#btn-works-mode-pack").onclick = () => {
        if (!confirmDiscardUnsavedDraft()) return;
        state.worksSubMode = "pack";
        render();
      };
    }
    $("#btn-rescan-works").onclick = async () => {
      if (!confirmDiscardUnsavedDraft()) return;
      toast("正在扫描 social-works 与 jobs 目录...");
      await refreshWorks();
      render();
      toast("已扫描 " + state.works.length + " 个作品包");
    };
  } else if (state.view === "channels") {
    const edCount = (state.channelEditions || []).length;
    const activeSlotCount = (state.channelCalendarSlots || []).filter((s) => s.status !== "archived").length;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">渠道适配</h1>' +
        '<span class="v3-meta-inline tabular">本机模拟 · ' + edCount + ' 份渠道稿 · ' + activeSlotCount + ' 条排期</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-refresh-channels">刷新渠道</button>' +
      '</div>';
    if ($("#btn-refresh-channels")) {
      $("#btn-refresh-channels").onclick = async () => {
        await refreshByoaChannels();
        render();
        toast("已刷新渠道稿件、排期与回执");
      };
    }
  } else if (state.view === "handoff") {
    const activeCount = (state.byoaJobs || []).filter((j) => j.state !== "completed" && j.state !== "aborted").length;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">Agent 交接</h1>' +
        '<span class="v3-meta-inline tabular">' + (state.byoaJobs || []).length + ' 项任务（进行中 ' + activeCount + '）· 仅工作区按需安装</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-refresh-byoa">刷新状态</button>' +
      '</div>';
    if ($("#btn-refresh-byoa")) {
      $("#btn-refresh-byoa").onclick = async () => {
        await refreshByoaHandoff();
        render();
        toast("已刷新交接任务与工作区技能目录");
      };
    }
  } else if (state.view === "sources") {
    const activeSrcs = (state.mountedSources || []).filter((s) => s.status !== "detached");
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">资料库</h1>' +
        '<span class="v3-meta-inline tabular">' + activeSrcs.length + ' 个已挂载来源 · 源目录零写入</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-export-source-registry">导出注册表</button>' +
        '<button class="v3-btn" id="btn-rescan-all-sources">全部重扫</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-open-source-wizard">+ 接入目录 / Git 仓</button>' +
      '</div>';
    $("#btn-open-source-wizard").onclick = () => openSourceWizard();
    $("#btn-rescan-all-sources").onclick = async () => {
      toast("正在只读重扫已挂载内容源...");
      await api("/api/v3/sources/all/rescan", { method: "POST", body: "{}" });
      await refreshMountedSources();
      render();
      toast("已完成增量只读重扫");
    };
    $("#btn-export-source-registry").onclick = async () => {
      const reg = await api("/api/v3/sources/registry/export");
      const jsonText = JSON.stringify(reg, null, 2);
      navigator.clipboard?.writeText(jsonText).catch(() => {});
      toast("已导出可移植注册表（" + reg.worksCount + " 条映射，零绝对路径）");
    };
  } else if (state.view === "calendar") {
    const slotCount = state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter(x=>x.status==="scheduled").length : 0;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">发布日历</h1>' +
        '<span class="v3-meta-inline tabular">' + slotCount + ' 条待发计划 · 已发布内容见时间线</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn' + (state.calendarMode === "week" ? " v3-btn-primary" : "") + '" id="btn-cal-week">波次/周视图</button>' +
        '<button class="v3-btn' + (state.calendarMode === "month" ? " v3-btn-primary" : "") + '" id="btn-cal-month">月视图</button>' +
        '<button class="v3-btn" id="btn-cal-refresh">刷新</button>' +
      '</div>';
    $("#btn-cal-week").onclick = () => { state.calendarMode = "week"; render(); };
    $("#btn-cal-month").onclick = () => { state.calendarMode = "month"; render(); };
    $("#btn-cal-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("排期已刷新"); };
  } else if (state.view === "timeline") {
    const pubCount = state.timelineData ? state.timelineData.totalPublished : 0;
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">上线记录</h1>' +
        '<span class="v3-meta-inline tabular">' + pubCount + ' 条已上线 · 点击平台徽标直达原文</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn' + (state.timelineMode === "feed" ? " v3-btn-primary" : "") + '" id="btn-tl-feed">全局时间流</button>' +
        '<button class="v3-btn' + (state.timelineMode === "story" ? " v3-btn-primary" : "") + '" id="btn-tl-story">单作品生命周期</button>' +
        '<button class="v3-btn" id="btn-tl-refresh">刷新</button>' +
      '</div>';
    $("#btn-tl-feed").onclick = () => { state.timelineMode = "feed"; render(); };
    $("#btn-tl-story").onclick = () => { state.timelineMode = "story"; render(); };
    $("#btn-tl-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("时间线已刷新"); };
  } else if (state.view === "insights") {
    const r = state.insightsReport;
    const g = state.byoaInsights;
    const postCnt = g && typeof g.validPostCount === "number" ? g.validPostCount : (g && Array.isArray(g.posts) ? g.posts.length : 0);
    const sampCnt = g && typeof g.sampleCount === "number" ? g.sampleCount : (r ? r.sampleCount : 0);
    const metaText = g
      ? (postCnt + ' 篇有效帖 · ' + sampCnt + ' 个样本 · ' + (g.best7dSummary || '暂无 7 天完整样本'))
      : (r ? (r.sampleCount + ' 个样本' + (r.lowConfidence ? ' · 样本不足，暂不比较' : '')) : '加载中');
    tb.innerHTML =
      '<div class="v3-topbar-left">' +
        '<h1 class="v3-page-title">数据复盘</h1>' +
        '<span class="v3-meta-inline tabular" id="g-topbar-summary">' + esc(metaText) + '</span>' +
      '</div>' +
      '<div class="v3-topbar-right">' +
        '<button class="v3-btn" id="btn-ins-refresh">刷新分析</button>' +
      '</div>';
    $("#btn-ins-refresh").onclick = async () => { await refreshCalendarAndTimeline(); render(); toast("热度分析已刷新"); };
  } else {
    tb.innerHTML = \`
      <div class="v3-topbar-left">
        <h1 class="v3-page-title">一键发布台</h1>
        <span class="v3-meta-inline">多平台一键复制文案、导出发布包与记录回执</span>
      </div>
      <div class="v3-topbar-right">
        <button class="v3-btn" id="btn-pub-sync">同步最新</button>
        <button class="v3-btn v3-btn-ghost" id="btn-pub-back">← 返回资产库</button>
      </div>
    \`;
    $("#btn-pub-sync").onclick = async () => {
      toast("正在同步最新素材...");
      try {
        const res = await api("/api/v3/assets/scan-promo", { method: "POST" });
        await refreshAll();
        toast("已同步 " + res.scannedCount + " 条素材");
      } catch (e) { toast("同步失败：" + e.message); }
    };
    $("#btn-pub-back").onclick = () => { state.view = "library"; render(); };
  }
  const tbThemeBtn = $("#btn-theme-toggle");
  if (tbThemeBtn && !tbThemeBtn.onclick) {
    tbThemeBtn.onclick = () => {
      applyTheme(isEffectiveDarkTheme() ? "light" : "dark");
      renderTopbar();
    };
  }
  injectResponsiveTopbarControls();
}

function isPortraitAspect(ratio) {
  return ["9:16", "3:4", "4:5", "2:3"].includes(String(ratio || "").trim());
}

function renderCardThumb(a, prod) {
  if (a.kind === "video") {
    const coverSrc = "/api/v3/media/stream?assetId=" + encodeURIComponent(a.id) + "&part=cover";
    const portrait = isPortraitAspect(a.aspectRatio);
    const imgHtml = portrait
      ? \`<img class="v3-thumb-bg" src="\${coverSrc}" loading="lazy" decoding="async" alt="" aria-hidden="true" onerror="this.hidden=true" />
         <img class="v3-thumb-fg" src="\${coverSrc}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />\`
      : \`<img src="\${coverSrc}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />\`;
    return \`
      \${imgHtml}
      <div class="v3-play-hover" style="z-index:2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
      </div>
      \${(a.variants && (a.variants["4k"] || a.variants["2k"])) ? \`<span class="v3-thumb-dur" style="z-index:2;left:8px;right:auto;background:rgba(15,23,42,.82);letter-spacing:.04em;">\${a.variants["4k"] ? "4K" : "2K"}</span>\` : ""}
      \${a.durationSec ? \`<span class="v3-thumb-dur" style="z-index:2">\${fmtDur(a.durationSec)}</span>\` : ""}
    \`;
  }
  if (a.kind === "voiceover") {
    const bars = [12, 24, 16, 30, 20, 34, 18, 28, 14, 26, 22, 12];
    return \`
      <div class="v3-wave">\${bars.map((h) => \`<span style="height:\${h}px"></span>\`).join("")}</div>
      \${a.durationSec ? \`<span class="v3-thumb-dur">\${fmtDur(a.durationSec)}</span>\` : ""}
    \`;
  }
  if (a.__fromWork && a.coverUrl) {
    return \`
      <img class="v3-thumb-bg" src="\${a.coverUrl}" loading="lazy" decoding="async" alt="" aria-hidden="true" onerror="this.hidden=true" />
      <img class="v3-thumb-fg" src="\${a.coverUrl}" loading="lazy" decoding="async" alt="" onerror="this.hidden=true" />
      <span class="v3-thumb-kind">\${uiIcon("image", 12)} 图文 \${a.slideCount || 1}张</span>
    \`;
  }
  return \`
    <div class="v3-deck-mini">
      <div class="v3-deck-mini-accent" style="background:\${esc(prod.color)}"></div>
      <div class="v3-deck-mini-kicker">
        <span>\${esc(prod.name.toUpperCase())} · DECK</span>
        <span>01 / 04</span>
      </div>
      <div class="v3-deck-mini-title">\${esc(a.title)}</div>
      <div class="v3-deck-mini-grid">
        <div class="v3-deck-mini-cell">
          <strong style="color:\${esc(prod.color)}">\${esc(prod.name)}</strong>
          <span>Brand Kit</span>
        </div>
        <div class="v3-deck-mini-cell">
          <strong>4 渠道</strong>
          <span>X · XHS · 公众号</span>
        </div>
      </div>
    </div>
    <span class="v3-thumb-dur">\${esc(a.aspectRatio || "3:4")}</span>
  \`;
}

let _kitAudioPlayer = null;
function stopKitAudio() {
  if (_kitAudioPlayer) { try { _kitAudioPlayer.pause(); } catch {} _kitAudioPlayer = null; }
  state.kitPlayingId = null;
}
function toggleKitAudio(kitId) {
  if (state.kitPlayingId === kitId && _kitAudioPlayer) {
    stopKitAudio();
    renderKitBody();
    return;
  }
  stopKitAudio();
  const src = "/api/v3/kit/stream?kitId=" + encodeURIComponent(kitId);
  const au = new Audio(src);
  _kitAudioPlayer = au;
  state.kitPlayingId = kitId;
  au.onended = () => { state.kitPlayingId = null; _kitAudioPlayer = null; renderKitBody(); };
  au.onerror = () => { state.kitPlayingId = null; _kitAudioPlayer = null; toast("音频加载失败", true); renderKitBody(); };
  au.play().catch(() => { toast("请点击播放以试听", false); });
  renderKitBody();
}
async function ensureKitLoaded(force) {
  if (state.kitLoaded && !force) return;
  try {
    const res = await api("/api/v3/kit" + (force ? "?refresh=1" : ""));
    if (res && res.ok) {
      state.kitItems = res.items || [];
      state.kitCounts = res.counts || {};
      state.kitLoaded = true;
    }
  } catch (e) {
    toast("加载制作素材库失败：" + (e && e.message ? e.message : e), true);
  }
}
function fmtKitBytes(n) {
  if (!n) return "";
  if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}
function renderKitBody() {
  const host = $("#lib-grid-host");
  if (!host) return;
  if (!state.kitLoaded) {
    host.innerHTML = '<div style="padding:36px;text-align:center;color:var(--ink-3);font-size:13px;">正在扫描 BGM、TTS 音色与品牌素材...</div>';
    ensureKitLoaded(false).then(() => { renderLibrary(); });
    return;
  }
  const counts = state.kitCounts || {};
  const cats = [
    ["all", "全部素材", counts.all != null ? counts.all : state.kitItems.length],
    ["bgm", "背景音 BGM", counts.bgm || 0],
    ["voice", "TTS 音色", counts.voice || 0],
    ["intro_outro", "片头片尾", counts.intro_outro || 0],
    ["motion_sfx", "动效与音效", counts.motion_sfx || 0],
    ["brand_visual", "品牌视觉", counts.brand_visual || 0],
  ];
  const q = (state.search || "").trim().toLowerCase();
  const filtered = state.kitItems.filter((it) => {
    if (state.kitCategory !== "all" && it.category !== state.kitCategory) return false;
    if (q && !(String(it.title || "") + " " + String(it.subtitle || "") + " " + (it.tags || []).join(" ")).toLowerCase().includes(q)) return false;
    return true;
  });
  const iconFor = (it) => {
    if (it.mimeKind === "image") return '<img decoding="async" loading="lazy" src="/api/v3/kit/stream?kitId=' + encodeURIComponent(it.id) + '" alt="">';
    if (it.category === "bgm") return uiIcon("music", 18);
    if (it.category === "voice") return uiIcon("mic", 18);
    if (it.category === "intro_outro") return uiIcon("film", 18);
    if (it.category === "motion_sfx") return uiIcon("sparkles", 18);
    return uiIcon("palette", 18);
  };
  const pillsHtml = cats.map(([k, label, cnt]) =>
    '<button type="button" class="v3-kit-pill ' + (state.kitCategory === k ? "active" : "") + '" data-kit-cat="' + k + '">' + label + ' (' + cnt + ')</button>'
  ).join("");
  const cardsHtml = filtered.length === 0
    ? '<div style="padding:48px 16px;text-align:center;color:var(--ink-3);font-size:13px;">该分类暂无素材。将文件放入工作区 <code>.aimake/kit/' + esc(state.kitCategory === "all" ? "intro_outro" : state.kitCategory) + '/</code> 后点击「刷新素材」即可自动收录。</div>'
    : '<div class="v3-kit-grid">' + filtered.map((it) => {
        const isPlaying = state.kitPlayingId === it.id;
        const tagsHtml = (it.tags || []).slice(0, 4).map((t) => '<span class="v3-kit-tag">' + esc(t) + '</span>').join("");
        const actionBtn = it.mimeKind === "audio"
          ? '<button type="button" class="v3-kit-play ' + (isPlaying ? "active" : "") + '" data-kit-play="' + esc(it.id) + '">' + (isPlaying ? "⏸ 暂停试听" : "▶ 立即试听") + '</button>'
          : '<a class="v3-kit-play" href="/api/v3/kit/stream?kitId=' + encodeURIComponent(it.id) + '" target="_blank" rel="noreferrer">' + uiIcon("eye", 13) + ' 预览原件</a>';
        return '<div class="v3-kit-card ' + (isPlaying ? "playing" : "") + '">' +
          '<div class="v3-kit-head"><div class="v3-kit-icon">' + iconFor(it) + '</div>' +
          '<div class="v3-kit-meta"><div class="v3-kit-title" title="' + esc(it.title) + '">' + esc(it.title) + '</div>' +
          '<div class="v3-kit-sub" title="' + esc(it.subtitle) + '">' + esc(it.subtitle) + ' · ' + fmtKitBytes(it.sizeBytes) + '</div></div></div>' +
          '<div class="v3-kit-tags">' + tagsHtml + '</div>' +
          '<div class="v3-kit-actions">' + actionBtn +
          '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" data-kit-copy="' + esc(it.id) + '" title="复制给 AI 直接复用该素材">复制 AI 引用</button></div></div>';
      }).join("") + '</div>';
  host.innerHTML = '<div class="v3-kit-subbar"><div class="v3-kit-pills">' + pillsHtml + '</div>' +
    '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--ink-3);">' +
    '<span>自定义素材可放入 <code>.aimake/kit/</code></span>' +
    '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-kit-refresh">刷新素材</button></div></div>' + cardsHtml;
  host.querySelectorAll("[data-kit-cat]").forEach((b) => {
    b.onclick = () => { state.kitCategory = b.dataset.kitCat; renderKitBody(); };
  });
  if ($("#btn-kit-refresh")) {
    $("#btn-kit-refresh").onclick = async () => { await ensureKitLoaded(true); renderLibrary(); toast("已刷新制作素材库"); };
  }
  host.querySelectorAll("[data-kit-play]").forEach((b) => {
    b.onclick = () => toggleKitAudio(b.dataset.kitPlay);
  });
  host.querySelectorAll("[data-kit-copy]").forEach((b) => {
    b.onclick = () => {
      const it = state.kitItems.find((x) => x.id === b.dataset.kitCopy);
      if (!it) return;
      const snippet = "请复用制作素材库 [" + it.title + "]（分类: " + it.category + "，路径: " + it.filePath + (it.recommendedGainDb ? ("，推荐音量: " + it.recommendedGainDb + " dB") : "") + "）";
      copyText(snippet);
      toast("已复制素材引用指令");
    };
  });
}

function renderLibraryBody() {
  const host = $("#lib-grid-host");
  if (!host) return;
  if (state.kindFilter === "kit") {
    renderKitBody();
    return;
  }
  const list = filteredAssets();
  if (!list.length) {
    host.innerHTML = '<div class="v3-empty">当前筛选条件下暂无素材。点右上角「同步最新素材」或「+ 导入 / 新建」。</div>';
    return;
  }
  host.innerHTML = '<div class="v3-grid">' + list.map((a) => {
    const prod = getProduct(a.productId);
    const _cp = a.copy || a.socialCopy || {}; const hasCopy = Boolean(_cp.xiaohongshu || _cp.x);
    return \`
      <article class="v3-card" data-open-asset="\${esc(a.id)}">
        <div class="v3-thumb \${(a.kind === "video" && isPortraitAspect(a.aspectRatio)) || (a.__fromWork && a.coverUrl) ? "is-portrait" : ""}">\${renderCardThumb(a, prod)}\${isRecentNew(a.updatedAt || a.createdAt) ? '<span class="v3-thumb-new">新</span>' : ""}\${a.redoRequested ? '<span class="v3-thumb-redo" title="' + esc(a.redoNote || "已标记待重做") + '">' + uiIcon("redo", 11) + ' 待重做</span>' : ""}\${a.kind === "video" ? '<span class="v3-thumb-kind">' + uiIcon("film", 11) + ' 视频</span>' : a.kind === "voiceover" ? '<span class="v3-thumb-kind">' + uiIcon("mic", 11) + ' 配音</span>' : ""}\${a.kind === "video" && a.hasAudio === false ? '<span class="v3-thumb-silent" title="' + esc(a.audioNote || "静音视频 · 需配音") + '">' + uiIcon("volume-x", 11) + ' 静音 · 需配音</span>' : ""}\${(() => { const oc = (a.comments || []).filter((cm) => !cm.resolved).length; return oc > 0 ? '<span class="v3-thumb-comments" title="有 ' + oc + ' 条审查评论待 AI 优化">' + uiIcon("comment", 11) + ' ' + oc + '待改</span>' : ''; })()}\${Number(a.rating || 0) > 0 ? \`<span class="v3-thumb-stars">★\${Number(a.rating)}</span>\` : ""}\${!a.__fromWork ? \`<button type="button" class="v3-thumb-fav \${a.favorite ? "active" : ""}" data-fav-asset="\${esc(a.id)}" title="\${a.favorite ? "取消精选收藏" : "点赞收藏，优先排在前面"}">\${a.favorite ? uiIcon("heart-filled", 13) : uiIcon("heart", 13)}</button>\` : ""}</div>
        <div class="v3-card-meta">
          <div class="v3-card-title" title="\${esc(a.title)}">\${esc(a.title)}</div>
          <div class="v3-card-sub">
            <span class="v3-dot" style="background:\${esc(prod.color)}"></span>
            <span>\${esc(prod.name)}</span>
            \${a.aspectRatio ? \`<span>· \${esc(a.aspectRatio)}</span>\` : ""}
            <span>·</span>
            <span class="v3-status-dot \${esc(a.status)}"></span>
            <span>\${statusLabel(a.status)}</span>
            \${(() => {
              if (a.__fromWork) return a.readyToPublish ? '<span style="color:#059669;font-weight:600;">· ' + uiIcon("send", 11) + ' 可发</span>' : '';
              const lw = (a.kind === "voiceover" || a.kind === "video") ? inferLinkedWork(a) : null;
              return lw ? '<span title="关联作品：' + esc(cleanTitle(lw.title)) + '" style="color:#4f46e5;font-weight:500;">· ' + uiIcon("link", 11) + ' ' + esc(cleanTitle(lw.title, 12)) + '</span>' : (hasCopy ? '<span>· 文案就绪</span>' : '');
            })()}
            \${!a.__fromWork ? \`<button type="button" class="v3-btn v3-btn-ghost" data-delete-asset="\${esc(a.id)}" data-delete-title="\${esc(a.title)}" title="移除资产" style="margin-left:auto;height:22px;padding:0 6px;font-size:11px;color:#b91c1c;">移除</button>\` : ''}
          </div>
        </div>
      </article>
    \`;
  }).join("") + '</div>';
  host.querySelectorAll("[data-delete-asset]").forEach((btn) => {
    btn.onclick = async (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.deleteAsset;
      const title = btn.dataset.deleteTitle || id;
      if (!(await v3Dialog({ title: "移除资产", message: "确定从资产库移除「" + title + "」？\\n本地作品原稿会安全移入 .aimake/trash，不会永久丢失。", okText: "确认移除", danger: true }))) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(id), { method: "DELETE" });
        state.assets = state.assets.filter((x) => x.id !== id);
        if (state.selectedAssetId === id) state.selectedAssetId = null;
        renderRail();
        renderTopbar();
        renderLibrary();
        toast("已移除：" + title);
      } catch (e) {
        toast("移除失败：" + e.message, true);
      }
    };
  });
  host.querySelectorAll("[data-fav-asset]").forEach((btn) => {
    btn.onclick = async (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.favAsset;
      const item = state.assets.find((x) => x.id === id);
      if (!item) return;
      const nextFav = !item.favorite;
      item.favorite = nextFav;
      btn.classList.toggle("active", nextFav);
      btn.innerHTML = nextFav ? uiIcon("heart-filled", 13) : uiIcon("heart", 13);
      try {
        await api("/api/v3/assets/" + encodeURIComponent(id), {
          method: "PATCH",
          body: JSON.stringify({ favorite: nextFav }),
        });
        toast(nextFav ? "已收藏为精选素材，发稿时优先前置" : "已取消精选收藏");
      } catch (e) {
        item.favorite = !nextFav;
        btn.classList.toggle("active", !nextFav);
        btn.innerHTML = !nextFav ? uiIcon("heart-filled", 13) : uiIcon("heart", 13);
        toast("收藏保存失败：" + e.message, true);
      }
    };
  });
  host.querySelectorAll("[data-open-asset]").forEach((el) => {
    el.onclick = () => {
      const id = el.dataset.openAsset || "";
      if (id.startsWith("work:")) {
        openWork(id.slice(5), "works");
      } else {
        openAssetInStudio(id);
      }
    };
  });
}

function renderLibrary() {
  const c = $("#content");
  c.classList.remove("flush");
  const _allUnified = getUnifiedLibraryItems();
  const allScope = state.productFilter === "all" ? _allUnified : _allUnified.filter((a) => a.productId === state.productFilter);
  const cntV = allScope.filter((a) => a.kind === "video").length;
  const cntD = allScope.filter((a) => a.kind === "deck").length;
  const cntA = allScope.filter((a) => a.kind === "voiceover").length;
  const cntFav = allScope.filter((a) => a.favorite || Number(a.rating || 0) >= 4).length;
  const cntReady = allScope.filter((a) => a.readyToPublish).length;
  const cntNew = allScope.filter((a) => isRecentNew(a.updatedAt || a.createdAt)).length;
  const cntRedo = allScope.filter((a) => a.redoRequested).length;
  const cntSilent = allScope.filter((a) => a.kind === "video" && a.hasAudio === false).length;
  const cntComments = allScope.filter((a) => (a.comments || []).some((cm) => !cm.resolved)).length;
  const activeProdObj = state.productFilter !== "all" ? normalizedBrandProducts().find((p) => p.id === state.productFilter) : null;
  c.innerHTML = \`
    <div class="v3-filter-bar">
      <div class="v3-tabs-inline">
        <button class="v3-tab-link \${state.kindFilter === "all" ? "active" : ""}" data-kind="all">全部 <span class="v3-count tabular">\${allScope.length}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "video" ? "active" : ""}" data-kind="video">视频 <span class="v3-count tabular">\${cntV}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "deck" ? "active" : ""}" data-kind="deck">图文卡 <span class="v3-count tabular">\${cntD}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "voiceover" ? "active" : ""}" data-kind="voiceover">配音 <span class="v3-count tabular">\${cntA}</span></button>
        <button class="v3-tab-link \${state.kindFilter === "kit" ? "active" : ""}" data-kind="kit" title="通用背景音 BGM、TTS 音色库、片头片尾、动效与品牌视觉">制作素材库 <span class="v3-count tabular">\${state.kitLoaded ? state.kitItems.length : "Kit"}</span></button>
        \${state.works.length > 0 ? \`<button class="v3-tab-link" data-jump-works="1" title="前往作品原稿查看全部图文作品包">作品原稿 <span class="v3-count tabular">\${state.works.length}</span> →</button>\` : ""}
      </div>
      <div class="v3-filter-right" style="\${state.kindFilter === "kit" ? "display:none;" : ""}">
        \${activeProdObj ? '<span class="v3-scope-banner">当前项目：' + esc(activeProdObj.name) + ' <button type="button" id="btn-clear-prod-scope">看全部资产 ×</button></span>' : ""}
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.newOnly ? "active" : ""}" style="\${state.newOnly ? "color:#e11d48;font-weight:600;" : ""}" id="btn-lib-new-only" title="仅看最近 48 小时新产出/更新的素材">\${uiIcon("sparkles", 13)} 新 \${cntNew > 0 ? cntNew : ""}</button>
        \${cntComments > 0 ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.commentOnly ? "active" : ""}" style="\${state.commentOnly ? "color:#4f46e5;font-weight:600;" : ""}" id="btn-lib-comment-only" title="仅看有待 AI 优化评论的素材">\${uiIcon("comment", 13)} 待改 \${cntComments}</button>\` : ""}
        \${cntSilent > 0 ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.silentOnly ? "active" : ""}" style="\${state.silentOnly ? "color:#b45309;font-weight:600;" : ""}" id="btn-lib-silent-only" title="仅看检测到无声音/静音需要配音的视频">\${uiIcon("volume-x", 13)} 缺配音 \${cntSilent}</button>\` : ""}
        \${cntRedo > 0 ? \`<button class="v3-btn v3-btn-ghost v3-btn-sm \${state.redoOnly ? "active" : ""}" style="\${state.redoOnly ? "color:#d97706;font-weight:600;" : ""}" id="btn-lib-redo-only" title="仅看已标记待重做的视频/素材">\${uiIcon("redo", 13)} 待重做 \${cntRedo}</button>\` : ""}
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.readyOnly ? "active" : ""}" style="\${state.readyOnly ? "color:#059669;font-weight:600;" : ""}" id="btn-lib-ready-only" title="仅看已标记「可发布」的素材（AI 可择机发布）">\${uiIcon("send", 13)} 可发布 \${cntReady > 0 ? cntReady : ""}</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.favOnly ? "active" : ""}" style="\${state.favOnly ? "color:#e11d48;font-weight:600;" : ""}" id="btn-lib-fav-only" title="仅看已点赞收藏或 4★ 以上高分素材">\${uiIcon("heart-filled", 13)} 精选 \${cntFav > 0 ? cntFav : ""}</button>
        <span style="opacity:.25;margin:0 2px;">|</span>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "all" ? "active" : ""}" style="\${state.statusFilter === "all" ? "color:var(--ink)" : ""}" data-status="all">全状态</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "review" ? "active" : ""}" style="\${state.statusFilter === "review" ? "color:var(--ink)" : ""}" data-status="review">待审</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "draft" ? "active" : ""}" style="\${state.statusFilter === "draft" ? "color:var(--ink)" : ""}" data-status="draft">草稿</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.statusFilter === "published" ? "active" : ""}" style="\${state.statusFilter === "published" ? "color:var(--ink)" : ""}" data-status="published">已发布</button>
        <span style="opacity:.25;margin:0 2px;">|</span>
        <button class="v3-btn v3-btn-ghost v3-btn-sm \${state.localeFilter === "all" ? "active" : ""}" style="\${state.localeFilter === "all" ? "color:var(--ink)" : ""}" data-loc="all">全语种</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm" style="\${state.localeFilter === "zh-CN" ? "color:var(--ink)" : ""}" data-loc="zh-CN">中文</button>
        <button class="v3-btn v3-btn-ghost v3-btn-sm" style="\${state.localeFilter === "en" ? "color:var(--ink)" : ""}" data-loc="en">EN</button>
      </div>
    </div>

    <div id="lib-grid-host"></div>
  \`;
  if ($("#btn-clear-prod-scope")) $("#btn-clear-prod-scope").onclick = () => { state.productFilter = "all"; syncLibraryUrl(); render(); };
  if ($("#btn-lib-new-only")) $("#btn-lib-new-only").onclick = () => { state.newOnly = !state.newOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-comment-only")) $("#btn-lib-comment-only").onclick = () => { state.commentOnly = !state.commentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-silent-only")) $("#btn-lib-silent-only").onclick = () => { state.silentOnly = !state.silentOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-redo-only")) $("#btn-lib-redo-only").onclick = () => { state.redoOnly = !state.redoOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-ready-only")) $("#btn-lib-ready-only").onclick = () => { state.readyOnly = !state.readyOnly; renderLibrary(); renderTopbar(); };
  if ($("#btn-lib-fav-only")) $("#btn-lib-fav-only").onclick = () => { state.favOnly = !state.favOnly; renderLibrary(); renderTopbar(); };
  document.querySelectorAll("[data-kind]").forEach((b) => {
    b.onclick = () => { if (b.dataset.kind !== "kit") stopKitAudio(); state.kindFilter = b.dataset.kind; syncLibraryUrl(); renderLibrary(); renderTopbar(); };
  });
  document.querySelectorAll("[data-status]").forEach((b) => {
    b.onclick = () => { state.statusFilter = b.dataset.status; syncLibraryUrl(); renderLibrary(); renderTopbar(); };
  });
  document.querySelectorAll("[data-jump-works]").forEach((b) => {
    b.onclick = () => { state.view = "works"; render(); };
  });
  document.querySelectorAll("[data-loc]").forEach((b) => {
    b.onclick = () => { state.localeFilter = b.dataset.loc; renderLibrary(); renderTopbar(); };
  });
  renderLibraryBody();
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
}

async function openAssetInStudio(assetId) {
  state.selectedAssetId = assetId;
  state.slideIndex = 0;
  state.view = "studio";
  state.inspectorTab = "review";
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("view", "studio");
    if (assetId) u.searchParams.set("asset", assetId);
    u.searchParams.delete("work");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
  render();
  const asset = state.assets.find((a) => a.id === assetId);
  if (asset && asset.kind === "deck") await refreshSlideCount(asset.id);
}

async function refreshSlideCount(assetId) {
  try {
    const res = await fetch("/api/v3/decks/preview?assetId=" + encodeURIComponent(assetId) + "&slide=" + state.slideIndex, { method: "HEAD" });
    const cnt = Number(res.headers.get("x-aimake-slide-count") || "1");
    state.slideCount = Number.isFinite(cnt) && cnt > 0 ? cnt : 1;
    const badge = $("#slide-counter");
    if (badge) badge.textContent = String(state.slideIndex + 1).padStart(2, "0") + " / " + String(state.slideCount).padStart(2, "0");
  } catch {}
}

function fitDeckFrame(aspect) {
  const vp = $("#deck-viewport");
  const box = $("#deck-scale-box");
  const ifr = $("#deck-iframe");
  if (!vp || !box || !ifr) return;
  const dims = aspect === "16:9" ? { w: 1920, h: 1080 } : aspect === "9:16" ? { w: 1080, h: 1920 } : aspect === "1:1" ? { w: 1080, h: 1080 } : { w: 1080, h: 1440 };
  const availW = Math.max(260, vp.clientWidth - 20);
  const availH = Math.max(220, vp.clientHeight - 20);
  const scale = Math.min(availW / dims.w, availH / dims.h, 0.56);
  box.style.width = Math.round(dims.w * scale) + "px";
  box.style.height = Math.round(dims.h * scale) + "px";
  ifr.style.width = dims.w + "px";
  ifr.style.height = dims.h + "px";
  ifr.style.transform = "scale(" + scale.toFixed(4) + ")";
}

function renderStudio() {
  const c = $("#content");
  c.classList.add("flush");
  const asset = state.assets.find((a) => a.id === state.selectedAssetId);
  if (!asset) {
    c.classList.remove("flush");
    c.innerHTML = '<div class="v3-empty">从左侧项目目录或资产库点选任意视频、图文或配音，即可预览并一键复制发稿。</div>';
    return;
  }
  const prod = getProduct(asset.productId);
  let stageHtml = "";
  let dockHtml = "";

  if (asset.kind === "video") {
    const src = "/api/v3/media/stream?assetId=" + encodeURIComponent(asset.id);
    const cover = src + "&part=cover";
    stageHtml = \`<div class="v3-video-frame" id="v3-video-frame"><video class="v3-stage-video" controls autoplay preload="auto" playsinline tabindex="-1" poster="\${cover}" src="\${src}"></video></div>\`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <span class="v3-dock-counter">\${esc(asset.aspectRatio || "16:9")} · \${fmtDur(asset.durationSec) || "Video"}\${(asset.variants && (asset.variants["4k"] || asset.variants["2k"])) ? (" · " + (asset.variants["4k"] ? "4K 母版" : "2K 母版")) : ""}</span>
        <div class="v3-dock-sep"></div>
        <button type="button" class="v3-dock-ready \${asset.readyToPublish ? "active" : ""}" id="btn-dock-ready" title="告诉 AI：这条视频已审完，可在合适时机自动发布">\${asset.readyToPublish ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布")}</button>
        <button type="button" class="v3-dock-fav \${asset.favorite ? "active" : ""}" id="btn-dock-fav" title="点赞收藏这条视频，资产库与发稿自动前置">\${asset.favorite ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏")}</button>
        <div class="v3-dock-stars" role="group" aria-label="快捷评分">\${[1,2,3,4,5].map((n) => '<button type="button" class="v3-dock-star ' + (Number(asset.rating || 0) >= n ? 'active' : '') + '" data-dock-star="' + n + '" title="打 ' + n + ' 星">★</button>').join("")}</div>
        <div class="v3-dock-sep"></div>
        <button class="v3-dock-btn" id="btn-capture-cover">截封面</button>
        <button type="button" class="v3-dock-btn" id="btn-stage-fullscreen" title="全屏播放视频">\${uiIcon("maximize", 13)} 全屏</button>
        <button type="button" class="v3-dock-redo \${asset.redoRequested ? "active" : ""}" id="btn-dock-redo" title="标记这条视频需要重做并复制重做指令">\${asset.redoRequested ? (uiIcon("redo", 13) + " 已标重做") : (uiIcon("redo", 13) + " 重做")}</button>
        <button type="button" class="v3-dock-del" id="btn-dock-del" title="删除此视频（移入 .aimake/trash）并自动切到下一条">\${uiIcon("trash", 13)} 删除</button>
      </div>
    \`;
  } else if (asset.kind === "voiceover") {
    const src = "/api/v3/media/stream?assetId=" + encodeURIComponent(asset.id);
    const linkedW = inferLinkedWork(asset);
    stageHtml = \`
      <div class="v3-audio-stage">
        <div style="font-weight:600;font-size:15px;text-align:center;">\${esc(asset.title)}</div>
        <div style="font-size:12px;color:var(--ink-muted)">\${esc(prod.name)} · \${fmtDur(asset.durationSec) || "WAV"} · \${esc(asset.locale)}</div>
        <audio controls style="width:100%" src="\${src}"></audio>
        \${linkedW
          ? \`<button type="button" class="v3-btn v3-btn-sm" id="btn-vo-jump-work" data-vo-work="\${esc(linkedW.workId)}">\${uiIcon("link", 13)} 关联作品：\${esc(cleanTitle(linkedW.title, 26))} →</button>\`
          : '<span style="font-size:12px;color:var(--ink-muted);">尚未关联作品（可在右侧「信息与微调」中手动绑定）</span>'}
      </div>
    \`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <button type="button" class="v3-dock-redo \${asset.redoRequested ? "active" : ""}" id="btn-dock-redo">\${asset.redoRequested ? (uiIcon("redo", 13) + " 已标重做") : (uiIcon("redo", 13) + " 重做配音")}</button>
        <button type="button" class="v3-dock-del" id="btn-dock-del">\${uiIcon("trash", 13)} 删除</button>
      </div>
    \`;
  } else {
    const previewUrl = "/api/v3/decks/preview?assetId=" + encodeURIComponent(asset.id) + "&slide=" + state.slideIndex;
    stageHtml = \`
      <div class="v3-deck-viewport" id="deck-viewport">
        <div class="v3-deck-scale-box" id="deck-scale-box">
          <iframe class="v3-deck-iframe" id="deck-iframe" src="\${previewUrl}"></iframe>
        </div>
      </div>
    \`;
    dockHtml = \`
      <div class="v3-stage-dock">
        <button class="v3-dock-btn" id="btn-prev-slide" title="上一页">←</button>
        <span class="v3-dock-counter tabular" id="slide-counter">\${String(state.slideIndex + 1).padStart(2, "0")} / \${String(state.slideCount).padStart(2, "0")}</span>
        <button class="v3-dock-btn" id="btn-next-slide" title="下一页">→</button>
        <div class="v3-dock-sep"></div>
        <button class="v3-dock-btn" data-export-fmt="html">HTML</button>
        <button class="v3-dock-btn" data-export-fmt="png">PNG</button>
        <button class="v3-dock-btn" data-export-fmt="pptx">PPTX</button>
        <div class="v3-dock-sep"></div>
        <a class="v3-dock-btn" href="\${previewUrl}" target="_blank" title="新窗口全屏">全屏</a>
      </div>
    \`;
  }

  const chMeta = {
    x: { label: "X / Twitter", val: readCopyVal(asset, "x") },
    xhs: { label: "小红书", val: readCopyVal(asset, "xhs") },
    wechat: { label: "微信公众号", val: readCopyVal(asset, "wechat") },
    youtube: { label: "YouTube / B站", val: readCopyVal(asset, "youtube") },
  };
  const curCh = chMeta[state.copyChannel] || chMeta.xhs;

  const allComments = Array.isArray(asset.comments) ? asset.comments : [];
  const openComments = allComments.filter((cm) => !cm.resolved);
  const resolvedComments = allComments.filter((cm) => cm.resolved);
  const hasAnyCopy = Boolean(chMeta.x.val || chMeta.xhs.val || chMeta.wechat.val || chMeta.youtube.val);

  const renderCommentItem = (cm) => \`
    <div class="v3-comment-item \${cm.resolved ? "resolved" : ""}" data-comment-id="\${esc(cm.id)}">
      <button type="button" class="v3-comment-check \${cm.resolved ? "checked" : ""}" data-toggle-comment="\${esc(cm.id)}" title="\${cm.resolved ? "取消勾选（重新打开）" : "打勾标记为已优化"}">\${cm.resolved ? "✓" : ""}</button>
      <div class="v3-comment-body">
        <div class="v3-comment-text">\${esc(cm.text)}</div>
        <div class="v3-comment-meta">\${cm.resolved ? ("✓ 已优化" + (cm.resolutionNote ? " · " + esc(cm.resolutionNote) : "")) : "待 AI 处理"} · \${esc((cm.createdAt || "").slice(5, 16).replace("T", " "))}</div>
      </div>
      <button type="button" class="v3-comment-del" data-del-comment="\${esc(cm.id)}" title="删除评论">×</button>
    </div>
  \`;

  const inspectorBody = \`
    \${asset.kind === "video" && asset.hasAudio === false ? \`
      <div class="v3-review-banner silent">
        \${uiIcon("volume-x", 15)}
        <div><strong>静音 · 需配音</strong><div style="opacity:.88;margin-top:2px;">\${esc(asset.audioNote || "检测到无音轨或静音，建议补配音后再高分或发布。")}</div></div>
      </div>
    \` : ""}
    \${asset.redoRequested ? \`
      <div class="v3-review-banner redo">
        \${uiIcon("redo", 15)}
        <div style="flex:1;"><strong>已打回重做</strong>\${asset.redoNote ? \`<div style="margin-top:2px;">\${esc(asset.redoNote)}</div>\` : ""}</div>
        <button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-clear-redo" style="height:22px;padding:0 6px;font-size:11px;">已完成</button>
      </div>
    \` : ""}

    <div class="v3-review-card">
      <div class="v3-review-row">
        <span style="font-size:12px;font-weight:600;color:var(--ink);">评分 <span style="font-weight:400;color:var(--ink-muted);">(1-5)</span></span>
        <div class="v3-review-stars" role="group" aria-label="快捷评分">
          \${[1,2,3,4,5].map((n) => \`<button type="button" class="v3-review-star \${Number(asset.rating || 0) >= n ? "active" : ""}" data-rev-star="\${n}" title="打 \${n} 星（再点取消）">★</button>\`).join("")}
        </div>
      </div>
      <div class="v3-review-actions">
        <button type="button" class="v3-btn \${asset.favorite ? "active-fav" : ""}" id="btn-rev-fav" title="快捷键 L">\${asset.favorite ? (uiIcon("heart-filled", 14) + " 已收藏") : (uiIcon("heart", 14) + " 收藏 (L)")}</button>
        <button type="button" class="v3-btn \${asset.readyToPublish ? "active-ready" : ""}" id="btn-rev-ready" title="快捷键 P">\${asset.readyToPublish ? (uiIcon("check-circle", 14) + " 可发布") : (uiIcon("send", 14) + " 可发布 (P)")}</button>
        <button type="button" class="v3-btn \${asset.redoRequested ? "active-redo" : ""}" id="btn-rev-redo" title="快捷键 R">\${asset.redoRequested ? (uiIcon("redo", 14) + " 待重做") : (uiIcon("redo", 14) + " 打回重做 (R)")}</button>
        <button type="button" class="v3-btn" id="btn-rev-del" style="color:#b91c1c;" title="移入回收站并切下一条">\${uiIcon("trash", 13)} 删除</button>
      </div>
    </div>

    <div class="v3-comment-section">
      <div class="v3-review-row">
        <span style="font-size:12.5px;font-weight:600;">审查评论 & AI 优化 \${openComments.length > 0 ? \`<span style="color:#4f46e5;">(\${openComments.length} 待改)</span>\` : ""}</span>
        \${openComments.length > 0 ? '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-copy-comments-ai" style="height:24px;padding:0 8px;font-size:11px;">复制待改给 AI</button>' : ""}
      </div>
      <textarea class="v3-comment-input" id="review-comment-input" placeholder="按 C 聚焦，写下修改意见（如：开头节奏太慢 / 需要加配音），⌘+Enter 提交给 AI..."></textarea>
      <div style="display:flex;justify-content:flex-end;gap:6px;">
        <button type="button" class="v3-btn v3-btn-primary v3-btn-sm" id="btn-add-comment">提交评论</button>
      </div>
      \${openComments.length > 0 ? \`<div class="v3-comment-list">\${openComments.map(renderCommentItem).join("")}</div>\` : '<div style="font-size:11.5px;color:var(--ink-muted);padding:2px 0;">暂无待改评论；有问题直接写一条，AI 优化后会打勾 ✓。</div>'}
      \${resolvedComments.length > 0 ? \`
        <details class="v3-details-box" style="margin-top:4px;margin-bottom:0;">
          <summary><span>已优化历史 (\${resolvedComments.length})</span><span>▾</span></summary>
          <div class="v3-comment-list">\${resolvedComments.map(renderCommentItem).join("")}</div>
        </details>
      \` : ""}
    </div>

    <details class="v3-details-box" \${state.studioCopyOpen ? "open" : ""} id="det-studio-copy">
      <summary><span>配套文案（AI 准备 · 只读复制）</span><span>\${hasAnyCopy ? "已就绪 ▾" : "点 AI 补全 ▾"}</span></summary>
      <div class="v3-seg" style="margin-bottom:6px;">
        <button class="v3-seg-btn \${state.copyChannel === "xhs" ? "active" : ""}" data-copy-ch="xhs">\${chMeta.xhs.val ? '<span class="v3-seg-dot"></span>' : ''}小红书</button>
        <button class="v3-seg-btn \${state.copyChannel === "x" ? "active" : ""}" data-copy-ch="x">\${chMeta.x.val ? '<span class="v3-seg-dot"></span>' : ''}X</button>
        <button class="v3-seg-btn \${state.copyChannel === "wechat" ? "active" : ""}" data-copy-ch="wechat">\${chMeta.wechat.val ? '<span class="v3-seg-dot"></span>' : ''}公众号</button>
        <button class="v3-seg-btn \${state.copyChannel === "youtube" ? "active" : ""}" data-copy-ch="youtube">\${chMeta.youtube.val ? '<span class="v3-seg-dot"></span>' : ''}YouTube</button>
      </div>
      \${curCh.val
        ? \`<div class="v3-copy-readonly">\${esc(curCh.val)}</div>
           <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
             <button type="button" class="v3-btn v3-btn-sm" id="btn-copy-current">复制 \${curCh.label}</button>
             <button type="button" class="v3-btn v3-btn-sm" id="btn-gen-copy">让 AI 重新生成</button>
           </div>\`
        : \`<div style="font-size:12px;color:var(--ink-muted);padding:6px 2px;">该渠道文案由 AI 负责补全，无需手动填写。</div>
           <button type="button" class="v3-btn v3-btn-sm" id="btn-gen-copy" style="width:100%;">\${uiIcon("sparkles", 14)} 让 AI 自动补全四端文案</button>\`}
    </details>

    <details class="v3-details-box" \${state.studioInfoOpen ? "open" : ""} id="det-studio-info">
      <summary data-inspector-tab="info"><span>高级属性与关联</span><span>▾</span></summary>
      \${asset.kind === "deck" ? \`
        <div class="v3-field">
          <label>切换版式</label>
          <select class="v3-select" id="sel-deck-template">
            \${state.templates.map((t) => \`<option value="\${esc(t.id)}" \${asset.templateId === t.id ? "selected" : ""}>\${esc(t.nameZh || t.nameEn || t.id)}</option>\`).join("")}
          </select>
        </div>
        <div class="v3-field">
          <label>画幅比例</label>
          <select class="v3-select" id="sel-deck-aspect">
            \${["3:4","16:9","9:16","1:1"].map((r) => \`<option value="\${r}" \${(asset.aspectRatio || "3:4") === r ? "selected" : ""}>\${r}</option>\`).join("")}
          </select>
        </div>
      \` : ""}
      <div class="v3-field">
        <label>标题</label>
        <input class="v3-input" id="ins-title" value="\${esc(asset.title)}" />
      </div>
      <div class="v3-field">
        <label>归属项目</label>
        <select class="v3-select" id="ins-product">
          \${state.brands.products.map((p) => \`<option value="\${esc(p.id)}" \${asset.productId === p.id ? "selected" : ""}>\${esc(p.name)}</option>\`).join("")}
        </select>
      </div>
      <div class="v3-field">
        <label>发布状态</label>
        <select class="v3-select" id="ins-status">
          \${[["draft","草稿"],["review","待审"],["published","已发布"],["archived","归档"]].map(([k,v]) => \`<option value="\${k}" \${asset.status === k ? "selected" : ""}>\${v}</option>\`).join("")}
        </select>
      </div>
      <div class="v3-field">
        <label>关联作品</label>
        <select class="v3-select" id="ins-linked-work">
          <option value="">自动匹配（未手动指定）</option>
          \${(state.works || []).map((w) => \`<option value="\${esc(w.workId)}" \${asset.linkedWorkId === w.workId ? "selected" : ""}>\${esc(cleanTitle(w.title, 30))}</option>\`).join("")}
        </select>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="v3-btn v3-btn-sm" id="btn-save-meta">保存属性</button>
      </div>
    </details>
  \`;

  const rightPanelHtml = state.showRightPanel ? \`
    <aside class="v3-inspector">
      <div class="v3-ins-tabs">
        <div class="v3-ins-tab-group" style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:13px;font-weight:600;color:var(--ink);">审查审批</span>
          <span style="font-size:11px;color:var(--ink-muted);">\${statusLabel(asset.status)}</span>
        </div>
        <span class="v3-status-dot \${esc(asset.status)}" title="\${statusLabel(asset.status)}"></span>
      </div>
      <div class="v3-ins-body">\${inspectorBody}</div>
      <div class="v3-ins-footer">
        <button class="v3-btn" id="btn-export-bundle">导出发布包</button>
        <button class="v3-btn v3-btn-primary" id="btn-mark-shipped">\${asset.status === "published" ? "已发布 · 更新" : "标记已发布"}</button>
      </div>
    </aside>
  \` : "";

  c.innerHTML = \`
    <div class="v3-studio-split \${state.showRightPanel ? "" : "panel-hidden"}">
      <div class="v3-stage-pane">
        \${(() => {
          const fl = filteredAssets().filter((x) => !x.__fromWork);
          const fidx = fl.findIndex((x) => x.id === asset.id);
          if (fl.length <= 1) return "";
          return '<button type="button" class="v3-stage-nav-arrow prev" id="btn-studio-prev-asset" title="上一个素材 / 视频 (← / ↑ / K)">‹</button>' +
            '<button type="button" class="v3-stage-nav-arrow next" id="btn-studio-next-asset" title="下一个素材 / 视频 (→ / ↓ / J)">›</button>' +
            '<span class="v3-carousel-badge" style="position:absolute;top:14px;left:16px;z-index:20;">' + (fidx + 1) + ' / ' + fl.length + ' · ←/→ 切换</span>';
        })()}
        \${stageHtml}
        \${dockHtml}
        <div class="v3-kbd-bar">←/→ 切视频 · 1-5 打分 · L 收藏 · C 评论 · P 可发布 · R 重做 · Space 播放 · F 沉浸</div>
      </div>
      \${rightPanelHtml}
    </div>
  \`;

  if (asset.kind === "deck") {
    requestAnimationFrame(() => fitDeckFrame(asset.aspectRatio || "3:4"));
    window.onresize = () => fitDeckFrame(asset.aspectRatio || "3:4");
    $("#btn-prev-slide").onclick = () => {
      state.slideIndex = (state.slideIndex - 1 + state.slideCount) % state.slideCount;
      renderStudio();
    };
    $("#btn-next-slide").onclick = () => {
      state.slideIndex = (state.slideIndex + 1) % state.slideCount;
      renderStudio();
    };
    document.querySelectorAll("[data-export-fmt]").forEach((btn) => {
      btn.onclick = async () => {
        const fmt = btn.dataset.exportFmt;
        toast("正在导出 " + fmt.toUpperCase() + "...");
        try {
          const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/export", {
            method: "POST",
            body: JSON.stringify({ format: fmt }),
          });
          toast("已导出 " + fmt.toUpperCase() + " 到 exports/");
          if (res.outputDir) revealPathInFinder(res.outputDir);
        } catch (e) { toast("导出失败：" + e.message); }
      };
    });
  }

  if ($("#btn-dock-ready")) {
    $("#btn-dock-ready").onclick = async () => {
      const nextReady = !asset.readyToPublish;
      asset.readyToPublish = nextReady;
      const btn = $("#btn-dock-ready");
      if (btn) {
        btn.classList.toggle("active", nextReady);
        btn.innerHTML = nextReady ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布");
      }
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ readyToPublish: nextReady }),
        });
        toast(nextReady ? "已标为「可发布」：AI 可在合适时机自动发布" : "已取消「可发布」标记");
      } catch (e) { toast("状态保存失败：" + e.message, true); }
    };
  }
  if ($("#btn-studio-prev-asset")) $("#btn-studio-prev-asset").onclick = () => stepStudioAsset(-1);
  if ($("#btn-studio-next-asset")) $("#btn-studio-next-asset").onclick = () => stepStudioAsset(1);
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
  if ($("#btn-vo-jump-work")) {
    $("#btn-vo-jump-work").onclick = () => openWork($("#btn-vo-jump-work").dataset.voWork, "works");
  }
  if ($("#btn-dock-redo")) {
    $("#btn-dock-redo").onclick = async () => {
      const note = await v3Dialog({
        title: "标记重做（" + cleanTitle(asset.title, 20) + "）",
        message: "填一句需要调整的地方（例如：去黑边 / 节奏加快 / 换配音），确认后会标为「待重做」并复制重做指令。",
        input: true,
        defaultValue: asset.redoNote || "",
        placeholder: "例如：换轻快节奏、重新录配音、画面去黑边...",
        okText: "确认标为重做",
      });
      if (note === null) return;
      asset.redoRequested = true;
      asset.redoNote = String(note || "").trim();
      asset.status = "draft";
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ redoRequested: true, redoNote: asset.redoNote, status: "draft", readyToPublish: false }),
        });
        const cmd = "请重做素材「" + asset.title + "」（id: " + asset.id + "，路径: " + (asset.filePath || asset.mediaPath || "") + "）。修改要求：" + (asset.redoNote || "提升画质与节奏，确保无黑边");
        await navigator.clipboard?.writeText(cmd).catch(() => {});
        renderStudio();
        toast("已标记「待重做」并复制重做指令");
      } catch (e) { toast("保存失败：" + e.message, true); }
    };
  }
  if ($("#btn-dock-del")) {
    $("#btn-dock-del").onclick = async () => {
      if (!(await v3Dialog({
        title: "删除素材",
        message: "确定删除「" + asset.title + "」？文件会安全移入 .aimake/trash，并自动切到下一条。",
        okText: "确认删除",
        danger: true,
      }))) return;
      try {
        const fl = filteredAssets().filter((x) => !x.__fromWork);
        const curIdx = fl.findIndex((x) => x.id === asset.id);
        const nextCandidate = fl[curIdx + 1] || fl[curIdx - 1] || null;
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), { method: "DELETE" });
        state.assets = state.assets.filter((x) => x.id !== asset.id);
        renderRail();
        if (nextCandidate) {
          openAssetInStudio(nextCandidate.id);
        } else {
          state.selectedAssetId = null;
          state.view = "library";
          render();
        }
        toast("已删除：" + cleanTitle(asset.title, 22));
      } catch (e) { toast("删除失败：" + e.message, true); }
    };
  }
  if ($("#btn-dock-fav")) {
    $("#btn-dock-fav").onclick = async () => {
      const nextFav = !asset.favorite;
      asset.favorite = nextFav;
      const btn = $("#btn-dock-fav");
      if (btn) {
        btn.classList.toggle("active", nextFav);
        btn.innerHTML = nextFav ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏");
      }
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ favorite: nextFav }),
        });
        toast(nextFav ? "已点赞收藏，资产库优先置顶" : "已取消收藏");
      } catch (e) { toast("收藏保存失败：" + e.message, true); }
    };
  }
  document.querySelectorAll("[data-dock-star]").forEach((sb) => {
    sb.onclick = async () => {
      const n = Number(sb.dataset.dockStar || 0);
      asset.rating = n;
      document.querySelectorAll("[data-dock-star]").forEach((x) => {
        x.classList.toggle("active", Number(x.dataset.dockStar || 0) <= n);
      });
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ rating: n }),
        });
        toast("已评分 ★" + n + "，高分素材自动前置");
      } catch (e) { toast("评分保存失败：" + e.message, true); }
    };
  });
  if (asset.kind === "video") {
    $("#btn-capture-cover").onclick = async () => {
      const v = document.querySelector(".v3-stage-video");
      if (!v || !v.videoWidth) return toast("请先播放或加载视频帧");
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/capture-cover", {
          method: "POST",
          body: JSON.stringify({ timeSec: v.currentTime }),
        });
        await refreshAll();
        toast("已保存当前帧作为封面");
      } catch (e) { toast("截帧失败：" + e.message); }
    };
  }

  const detStudioInfo = $("#det-studio-info");
  if (detStudioInfo) detStudioInfo.ontoggle = () => { state.studioInfoOpen = detStudioInfo.open; };
  document.querySelectorAll("[data-inspector-tab]").forEach((btn) => {
    if (btn.tagName === "SUMMARY") return;
    btn.onclick = () => { state.inspectorTab = btn.dataset.inspectorTab; renderStudio(); };
  });

  const runExportBundle = async () => {
    toast("正在打包四端发布包...");
    try {
      const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/publish-bundle", { method: "POST", body: JSON.stringify({ forbiddenTerms: (state.workForbidden || "").split(/[,，]/) }) });
      await refreshAll();
      toast("已导出到：" + (res.bundleDir || "publish-bundles/"));
      if (res.bundleDir) revealPathInFinder(res.bundleDir);
    } catch (e) { toast("导出失败：" + e.message); }
  };
  if ($("#btn-dock-bundle")) $("#btn-dock-bundle").onclick = runExportBundle;
  if ($("#btn-export-bundle")) $("#btn-export-bundle").onclick = runExportBundle;

  if (state.showRightPanel) {
    $("#btn-mark-shipped").onclick = async () => {
      const url = await v3Dialog({ title: "标记已发布", message: "可选：贴上已发布作品链接，留空将直接记录为已发布。", input: true, placeholder: "https://...", okText: "确认记录" });
      if (url === null) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/receipt", {
          method: "POST",
          body: JSON.stringify({ assetId: asset.id, channel: state.copyChannel, url }),
        });
        await refreshAll();
        toast("已记录发布回执");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  }

  // Keep arrow keys switching videos even after clicking video controls
  const stageVideo = document.querySelector(".v3-stage-video");
  if (stageVideo) {
    const syncVideoAspect = () => {
      if (stageVideo.videoWidth && stageVideo.videoHeight) {
        const ratio = stageVideo.videoWidth + " / " + stageVideo.videoHeight;
        stageVideo.style.aspectRatio = ratio;
        const fr = document.getElementById("v3-video-frame");
        if (fr) fr.style.aspectRatio = ratio;
      }
    };
    stageVideo.addEventListener("loadedmetadata", syncVideoAspect);
    if (stageVideo.readyState >= 1) syncVideoAspect();
    const fsBtn = document.getElementById("btn-stage-fullscreen");
    if (fsBtn) {
      fsBtn.onclick = () => {
        if (stageVideo.requestFullscreen) stageVideo.requestFullscreen().catch(() => {});
        else if (stageVideo.webkitEnterFullscreen) stageVideo.webkitEnterFullscreen();
      };
    }
    stageVideo.addEventListener("focus", () => { try { stageVideo.blur(); } catch {} });
    try {
      const pp = stageVideo.play();
      if (pp && typeof pp.catch === "function") {
        pp.catch(() => {
          stageVideo.muted = true;
          stageVideo.play().catch(() => {});
        });
      }
    } catch {}
    try {
      const fl = filteredAssets().filter((x) => !x.__fromWork && x.kind === "video");
      const curI = fl.findIndex((x) => x.id === asset.id);
      const nextV = curI >= 0 ? fl[(curI + 1) % fl.length] : null;
      if (nextV && nextV.id !== asset.id) {
        let pf = document.getElementById("v3-next-video-prefetch");
        if (!pf) { pf = document.createElement("link"); pf.id = "v3-next-video-prefetch"; pf.rel = "prefetch"; document.head.appendChild(pf); }
        pf.href = "/api/v3/media/stream?assetId=" + encodeURIComponent(nextV.id);
      }
    } catch {}
  }

  const syncRatingUi = (n) => {
    document.querySelectorAll("[data-dock-star]").forEach((x) => x.classList.toggle("active", Number(x.dataset.dockStar || 0) <= n));
    document.querySelectorAll("[data-rev-star]").forEach((x) => x.classList.toggle("active", Number(x.dataset.revStar || 0) <= n));
  };
  const applyQuickRate = async (n) => {
    const nextRating = Number(asset.rating || 0) === n ? 0 : n;
    asset.rating = nextRating;
    syncRatingUi(nextRating);
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ rating: nextRating }),
      });
      toast(nextRating > 0 ? ("已评分 ★" + nextRating) : "已清除评分");
    } catch (e) { toast("评分保存失败：" + e.message, true); }
  };
  const applyToggleFav = async () => {
    const nextFav = !asset.favorite;
    asset.favorite = nextFav;
    const b1 = $("#btn-dock-fav");
    if (b1) { b1.classList.toggle("active", nextFav); b1.innerHTML = nextFav ? (uiIcon("heart-filled", 13) + " 已收藏") : (uiIcon("heart", 13) + " 收藏"); }
    const b2 = $("#btn-rev-fav");
    if (b2) { b2.classList.toggle("active-fav", nextFav); b2.innerHTML = nextFav ? (uiIcon("heart-filled", 14) + " 已收藏") : (uiIcon("heart", 14) + " 收藏 (L)"); }
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ favorite: nextFav }),
      });
      toast(nextFav ? "已收藏，资产库自动置顶" : "已取消收藏");
    } catch (e) { toast("收藏保存失败：" + e.message, true); }
  };
  const applyToggleReady = async () => {
    const nextReady = !asset.readyToPublish;
    asset.readyToPublish = nextReady;
    const b1 = $("#btn-dock-ready");
    if (b1) { b1.classList.toggle("active", nextReady); b1.innerHTML = nextReady ? (uiIcon("check-circle", 13) + " 已标可发布") : (uiIcon("send", 13) + " 标为可发布"); }
    const b2 = $("#btn-rev-ready");
    if (b2) { b2.classList.toggle("active-ready", nextReady); b2.innerHTML = nextReady ? (uiIcon("check-circle", 14) + " 可发布") : (uiIcon("send", 14) + " 可发布 (P)"); }
    try {
      await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
        method: "PATCH",
        body: JSON.stringify({ readyToPublish: nextReady }),
      });
      toast(nextReady ? "已标为「可发布」" : "已取消「可发布」");
    } catch (e) { toast("状态保存失败：" + e.message, true); }
  };
  window.__aimakeStudioQuickRate = applyQuickRate;
  window.__aimakeStudioToggleFav = applyToggleFav;
  window.__aimakeStudioToggleReady = applyToggleReady;

  if ($("#btn-dock-fav")) $("#btn-dock-fav").onclick = applyToggleFav;
  if ($("#btn-dock-ready")) $("#btn-dock-ready").onclick = applyToggleReady;
  document.querySelectorAll("[data-dock-star]").forEach((sb) => {
    sb.onclick = () => applyQuickRate(Number(sb.dataset.dockStar || 0));
  });

  if (state.showRightPanel) {
    document.querySelectorAll("[data-rev-star]").forEach((sb) => {
      sb.onclick = () => applyQuickRate(Number(sb.dataset.revStar || 0));
    });
    if ($("#btn-rev-fav")) $("#btn-rev-fav").onclick = applyToggleFav;
    if ($("#btn-rev-ready")) $("#btn-rev-ready").onclick = applyToggleReady;
    if ($("#btn-rev-redo")) $("#btn-rev-redo").onclick = () => { const b = $("#btn-dock-redo"); if (b) b.click(); };
    if ($("#btn-rev-del")) $("#btn-rev-del").onclick = () => { const b = $("#btn-dock-del"); if (b) b.click(); };
    if ($("#btn-clear-redo")) {
      $("#btn-clear-redo").onclick = async () => {
        asset.redoRequested = false;
        asset.redoNote = "";
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ redoRequested: false, redoNote: "" }),
        }).catch(() => {});
        renderStudio();
        toast("已清除「待重做」标记");
      };
    }

    const saveComments = async (nextList, msg) => {
      asset.comments = nextList;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
          method: "PATCH",
          body: JSON.stringify({ comments: nextList }),
        });
        renderStudio();
        if (msg) toast(msg);
      } catch (e) { toast("评论保存失败：" + e.message, true); }
    };
    const submitComment = async () => {
      const inp = $("#review-comment-input");
      if (!inp) return;
      const text = inp.value.trim();
      if (!text) return toast("先写一句修改意见再提交");
      const next = [...(Array.isArray(asset.comments) ? asset.comments : []), {
        id: "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text,
        createdAt: new Date().toISOString(),
        resolved: false,
      }];
      await saveComments(next, "已添加审查评论，AI 可直接读取优化");
    };
    if ($("#btn-add-comment")) $("#btn-add-comment").onclick = submitComment;
    if ($("#review-comment-input")) {
      $("#review-comment-input").addEventListener("keydown", (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
          ev.preventDefault();
          submitComment();
        }
      });
    }
    document.querySelectorAll("[data-toggle-comment]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.toggleComment;
        const next = (asset.comments || []).map((cm) => cm.id === cid ? {
          ...cm,
          resolved: !cm.resolved,
          resolvedAt: !cm.resolved ? new Date().toISOString() : undefined,
        } : cm);
        saveComments(next, "已更新评论状态");
      };
    });
    document.querySelectorAll("[data-del-comment]").forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.delComment;
        const next = (asset.comments || []).filter((cm) => cm.id !== cid);
        saveComments(next, "已删除评论");
      };
    });
    if ($("#btn-copy-comments-ai")) {
      $("#btn-copy-comments-ai").onclick = async () => {
        const opens = (asset.comments || []).filter((cm) => !cm.resolved);
        const lines = [
          "请根据以下审查评论优化素材并完成后在 Aimake Studio 中勾选 ✓：",
          "- 素材：" + asset.title + " (id: " + asset.id + ")",
          "- 路径：" + (asset.filePath || ""),
          ...opens.map((cm, i) => (i + 1) + ". " + cm.text),
        ];
        await navigator.clipboard?.writeText(lines.join("\\n")).catch(() => {});
        toast("已复制 " + opens.length + " 条待改评论给 AI");
      };
    }

    const detCopy = $("#det-studio-copy");
    if (detCopy) detCopy.ontoggle = () => { state.studioCopyOpen = detCopy.open; };
    document.querySelectorAll("[data-copy-ch]").forEach((btn) => {
      btn.onclick = () => {
        state.copyChannel = btn.dataset.copyCh;
        state.studioCopyOpen = true;
        renderStudio();
      };
    });
    if ($("#btn-copy-current")) {
      $("#btn-copy-current").onclick = async () => {
        const text = curCh.val || "";
        if (!text) return toast("当前渠道暂无文案，可点「让 AI 自动补全」");
        await navigator.clipboard?.writeText(text).catch(() => {});
        toast("已复制 " + curCh.label + " 文案");
      };
    }
    if ($("#btn-gen-copy")) {
      $("#btn-gen-copy").onclick = async () => {
        toast("正在让 AI 补全四端文案...");
        try {
          const res = await api("/api/v3/assets/" + encodeURIComponent(asset.id) + "/generate-copy", { method: "POST", body: JSON.stringify({}) });
          if (res && res.publishCopies) asset.publishCopies = res.publishCopies;
          state.studioCopyOpen = true;
          renderStudio();
          toast("AI 已补全 X / 小红书 / 公众号 / YouTube 文案");
        } catch (e) { toast("生成失败：" + e.message); }
      };
    }

    const selTpl = $("#sel-deck-template");
    const selAsp = $("#sel-deck-aspect");
    const onDeckStyleChange = async () => {
      if (!selTpl || !selAsp) return;
      toast("正在重新渲染版式...");
      await api("/api/v3/decks/update", {
        method: "POST",
        body: JSON.stringify({ assetId: asset.id, templateId: selTpl.value, aspectRatio: selAsp.value }),
      });
      await refreshAll();
      await refreshSlideCount(asset.id);
      toast("已切换为 " + selTpl.options[selTpl.selectedIndex].text + " (" + selAsp.value + ")");
    };
    if (selTpl) selTpl.onchange = onDeckStyleChange;
    if (selAsp) selAsp.onchange = onDeckStyleChange;

    if ($("#btn-save-meta")) {
      $("#btn-save-meta").onclick = async () => {
        try {
          await api("/api/v3/assets/" + encodeURIComponent(asset.id), {
            method: "PATCH",
            body: JSON.stringify({
              title: $("#ins-title").value.trim(),
              productId: $("#ins-product").value,
              status: $("#ins-status").value,
              linkedWorkId: $("#ins-linked-work") ? $("#ins-linked-work").value : "",
            }),
          });
          await refreshAll();
          toast("属性已保存");
        } catch (e) {
          toast("操作失败：" + (e && e.message ? e.message : e));
        }
      };
    }
  }
}

function renderPublish() {
  const c = $("#content");
  c.classList.remove("flush");
  const list = filteredAssets().filter((a) => a.kind !== "voiceover");
  const an = state.analytics || {};
  const totalCount = an.totalAssets ?? state.assets.length;
  const videoCount = an.byKind?.video ?? an.videos ?? state.assets.filter((a) => a.kind === "video").length;
  const deckCount = an.byKind?.deck ?? an.decks ?? state.assets.filter((a) => a.kind === "deck").length;
  const copyReadyCount = an.copyReadyCount ?? state.assets.filter((a) => Boolean(readCopyVal(a, "xhs") || readCopyVal(a, "x"))).length;
  const pubCount = state.timelineData?.totalPublished || 0;
  const schedCount = (state.calendarPlan && state.calendarPlan.slots ? state.calendarPlan.slots.filter(x=>x.status==="scheduled").length : 0);
  const worksPubHtml = state.works.length > 0 ? \`
    <div style="margin-bottom:16px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:8px;">作品包（\${state.works.length} · 点击查看或排期）</div>
      <div class="v3-pub-list">
        \${state.works.map((w) => {
          const pf = w.preflight || { ok: true, errorCount: 0, warnCount: 0 };
          const plats = Object.keys(w.channels || {});
          const isFocus = state.selectedWorkId === w.workId;
          return \`
            <div class="v3-pub-row v3-pub-work" style="\${isFocus ? "border-color:var(--border-strong);" : ""}">
              <div class="v3-pub-info" data-jump-work="\${esc(w.workId)}" style="cursor:pointer;">
                <div class="v3-pub-title">\${esc(cleanTitle(w.title))}</div>
                <div class="v3-pub-sub">
                  <span class="v3-pill \${pf.ok ? "pass" : "err"}">\${pf.ok ? "QA PASS" : (pf.errorCount || 1) + " 项红线阻断"}</span>
                  <span>\${esc(w.manuscriptState === "draft" ? "草稿" : w.manuscriptState)}</span>
                  <span>· \${plats.length} 渠道</span>
                </div>
              </div>
              <div class="v3-pub-actions">
                <button class="v3-btn v3-btn-sm" data-jump-work="\${esc(w.workId)}">查看作品</button>
                <button class="v3-btn v3-btn-ghost v3-btn-sm" data-jump-cal="\${esc(w.workId)}">去排期</button>
              </div>
            </div>
          \`;
        }).join("")}
      </div>
    </div>
  \` : "";
  c.innerHTML = \`
    <div class="v3-summary-strip">
      <div class="v3-stat-inline"><strong class="tabular">\${state.works.length}</strong><span>作品包</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${totalCount}</strong><span>素材资产</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${schedCount}</strong><span>渠道排期</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${copyReadyCount}</strong><span>素材文案就绪</span></div>
      <div class="v3-stat-inline"><strong class="tabular">\${pubCount}</strong><span>上线回执</span></div>
    </div>
    \${worksPubHtml}
    \${list.length > 0 ? '<div style="font-size:12px;font-weight:700;color:var(--text-2);margin-bottom:8px;">媒体素材（' + list.length + '）</div>' : ''}
    <div class="v3-pub-list">
      \${list.slice(0, 40).map((a) => {
        const prod = getProduct(a.productId);
        const cp = {
          x: readCopyVal(a, "x"),
          xhs: readCopyVal(a, "xhs"),
          wechat: readCopyVal(a, "wechat"),
          youtube: readCopyVal(a, "youtube"),
        };
        const hasAny = Boolean(cp.x || cp.xhs || cp.wechat || cp.youtube);
        const thumb = a.kind === "video"
          ? \`<img loading="lazy" decoding="async" src="/api/v3/media/stream?assetId=\${encodeURIComponent(a.id)}&part=cover" alt="" onerror="this.hidden=true" />\`
          : \`<svg class="v3-ico" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>\`;
        return \`
          <div class="v3-pub-row">
            <div class="v3-pub-thumb" data-open-asset="\${esc(a.id)}">\${thumb}</div>
            <div class="v3-pub-info" data-open-asset="\${esc(a.id)}">
              <div class="v3-pub-title">\${esc(a.title)}</div>
              <div class="v3-pub-sub">
                <span class="v3-dot" style="background:\${esc(prod.color)}"></span>
                <span>\${esc(prod.name)}</span>
                <span>·</span>
                <span class="v3-status-dot \${esc(a.status)}"></span>
                <span>\${statusLabel(a.status)}</span>
              </div>
            </div>
            <div class="v3-ch-dots">
              <span class="v3-ch-dot-item \${cp.x ? "ready" : ""}"><span class="v3-ch-dot \${cp.x ? "ready" : ""}"></span>X</span>
              <span class="v3-ch-dot-item \${cp.xhs ? "ready" : ""}"><span class="v3-ch-dot \${cp.xhs ? "ready" : ""}"></span>小红书</span>
              <span class="v3-ch-dot-item \${cp.wechat ? "ready" : ""}"><span class="v3-ch-dot \${cp.wechat ? "ready" : ""}"></span>公众号</span>
              <span class="v3-ch-dot-item \${cp.youtube ? "ready" : ""}"><span class="v3-ch-dot \${cp.youtube ? "ready" : ""}"></span>YT</span>
            </div>
            <div class="v3-pub-actions">
              \${hasAny
                ? \`<button class="v3-btn v3-btn-sm" data-copy-xhs="\${esc(a.id)}">复制小红书</button>\`
                : \`<button class="v3-btn v3-btn-primary v3-btn-sm" data-quick-copy="\${esc(a.id)}">生成文案</button>\`}
              <button class="v3-btn v3-btn-ghost v3-btn-sm" data-quick-bundle="\${esc(a.id)}">发布包</button>
              <button class="v3-btn v3-btn-ghost v3-btn-sm" data-mark-pub="\${esc(a.id)}">\${a.status === "published" ? "已发布" : "标记发布"}</button>
            </div>
          </div>
        \`;
      }).join("")}
    </div>
  \`;
  c.querySelectorAll("[data-open-asset]").forEach((el) => {
    el.onclick = () => openAssetInStudio(el.dataset.openAsset);
  });
  c.querySelectorAll("[data-jump-work]").forEach((el) => {
    el.onclick = () => openWork(el.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-jump-cal]").forEach((el) => {
    el.onclick = () => openWork(el.dataset.jumpCal, "calendar");
  });
  c.querySelectorAll("[data-quick-copy]").forEach((btn) => {
    btn.onclick = async () => {
      toast("正在生成四端文案...");
      try {
        await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.quickCopy) + "/generate-copy", { method: "POST", body: JSON.stringify({}) });
        await refreshAll();
        toast("文案已生成");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  c.querySelectorAll("[data-copy-xhs]").forEach((btn) => {
    btn.onclick = async () => {
      const a = state.assets.find((x) => x.id === btn.dataset.copyXhs);
      const txt = a ? (readCopyVal(a, "xhs") || readCopyVal(a, "x")) : "";
      if (!txt) return toast("暂无文案，请先点生成文案");
      await navigator.clipboard?.writeText(txt).catch(() => {});
      toast("已复制小红书文案");
    };
  });
  c.querySelectorAll("[data-quick-bundle]").forEach((btn) => {
    btn.onclick = async () => {
      toast("正在打包四端发布包...");
      try {
        const res = await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.quickBundle) + "/publish-bundle", { method: "POST", body: JSON.stringify({ forbiddenTerms: (state.workForbidden || "").split(/[,，]/) }) });
        await refreshAll();
        toast("已导出到 publish-bundles/");
        if (res.bundleDir) revealPathInFinder(res.bundleDir);
      } catch (e) { toast("导出失败：" + e.message); }
    };
  });
  c.querySelectorAll("[data-mark-pub]").forEach((btn) => {
    btn.onclick = async () => {
      const url = await v3Dialog({ title: "标记已发布", message: "可选：贴上已发布作品链接，留空将直接记录为已发布。", input: true, placeholder: "https://...", okText: "确认记录" });
      if (url === null) return;
      try {
        await api("/api/v3/assets/" + encodeURIComponent(btn.dataset.markPub) + "/receipt", {
          method: "POST",
          body: JSON.stringify({ channel: "xhs", url }),
        });
        await refreshAll();
        toast("已记录发布回执");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
}

function openImportModal(defaultTab = "plain-md") {
  const prods = state.brands.products.length > 0
    ? state.brands.products
    : [{ id: "neutral", name: "默认中性品牌" }];
  $("#imp-product").innerHTML = prods.map((p) => \`<option value="\${esc(p.id)}">\${esc(p.name)}</option>\`).join("");
  document.querySelectorAll("[data-import-tab]").forEach((x) => x.classList.toggle("active", x.dataset.importTab === defaultTab));
  if ($("#import-pane-plain-md")) $("#import-pane-plain-md").style.display = defaultTab === "plain-md" ? "flex" : "none";
  if ($("#import-pane-external")) $("#import-pane-external").style.display = defaultTab === "external" ? "flex" : "none";
  if ($("#import-pane-ai-deck")) $("#import-pane-ai-deck").style.display = defaultTab === "ai-deck" ? "flex" : "none";
  $("#import-modal").classList.add("open");
}

function openBrandModal() {
  const umb = state.brands.creator || state.brands.umbrella || {};
  $("#brand-author").value = umb.name || umb.author || "";
  $("#brand-handle").value = umb.handle || "";
  $("#brand-website").value = umb.site || umb.website || "";
  const sources = Array.isArray(state.brands.contentSources) && state.brands.contentSources.length
    ? state.brands.contentSources
    : (state.brands.socialWorksDir ? [state.brands.socialWorksDir] : []);
  if ($("#brand-content-sources")) $("#brand-content-sources").value = sources.join("\\n");
  if ($("#brand-media-dir")) $("#brand-media-dir").value = state.brands.promoStudioDir || (state.workspace && state.workspace.promoStudioDir) || "";
  if ($("#brand-ledger-path")) $("#brand-ledger-path").value = state.brands.ledgerPath || "";
  applyTheme(state.themePref);
  const _dedupBrands = normalizedBrandProducts();
  $("#brand-products-preview").innerHTML = _dedupBrands.length
    ? _dedupBrands.map((p) => \`
      <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px;border:1px solid var(--border);font-size:11.5px;color:var(--ink-secondary)">
        <span class="v3-dot" style="background:\${esc(p.color)}"></span>\${esc(p.name)}
      </span>
    \`).join("")
    : '<span style="font-size:11.5px;color:var(--text-3);">未配置（可选，多产品矩阵时在 .aimake/brands.json 中添加）</span>';
  if (state.workspace && $("#workspace-dirs-box")) {
    const dirs = state.workspace.directories || [];
    $("#workspace-dirs-box").innerHTML =
      '<div style="color:var(--text);font-weight:600;margin-bottom:4px;">根目录：' + esc(state.workspace.workspaceDir) + '</div>' +
      dirs.map((d) => '<div>• ' + esc(d.label) + '</div>').join('') +
      '<div style="margin-top:4px;color:var(--text-3);">视频源：' + esc(state.workspace.promoStudioDir || '未配置') + '</div>' +
      (state.gitStatus && state.gitStatus.isGitRepo
        ? '<div style="margin-top:4px;color:var(--text-3);">本地存档仓：' + esc((state.gitStatus.repoName || 'git') + ' (' + (state.gitStatus.branch || 'main') + ') · ' + (state.gitStatus.clean ? '已存档' : state.gitStatus.changedCount + ' 项未存')) + '</div>'
        : '');
    if ($("#btn-open-workspace-dir")) {
      $("#btn-open-workspace-dir").onclick = () => revealPathInFinder(state.workspace.workspaceDir);
    }
  }
  $("#brand-modal").classList.add("open");
}

async function refreshWorks() {
  const q = state.workForbidden ? "?forbidden=" + encodeURIComponent(state.workForbidden) : "";
  const res = await api("/api/v3/works" + q).catch(() => ({ works: [] }));
  state.works = res.works || [];
  state.worksMeta = { socialWorksDir: res.socialWorksDir || "", jobsDir: res.jobsDir || "" };
  if (!state.selectedWorkId && state.works.length > 0) {
    state.selectedWorkId = state.works[0].workId;
    const firstPlats = Object.keys(state.works[0].channels || {});
    if (firstPlats.length > 0) state.workPlatform = firstPlats[0];
  }
}

function workMediaUrl(workId, absPath) {
  const name = String(absPath || "").split(/[\\/]/).pop() || "";
  return "/api/v3/works/media?workId=" + encodeURIComponent(workId) + "&file=" + encodeURIComponent(name);
}

let studioContextSyncTimer = null;
let lastStudioContextSig = "";
function syncStudioViewContext(visibleList) {
  const payload = {
    activeView: state.view || "works",
    focusedWorkId: state.selectedWorkId || null,
    workSort: state.workSort || "updated",
    workTierFilter: state.workTierFilter || "all",
    workSearch: state.workSearch || "",
    visibleWorks: (visibleList || []).map((w, idx) => ({
      rank: idx + 1,
      workId: w.workId,
      title: cleanTitle(w.title),
    })),
  };
  const sig = JSON.stringify(payload);
  if (sig === lastStudioContextSig) return;
  lastStudioContextSig = sig;
  if (studioContextSyncTimer) clearTimeout(studioContextSyncTimer);
  studioContextSyncTimer = setTimeout(() => {
    fetch("/api/v3/studio-context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: sig,
    }).catch(() => {});
  }, 220);
}

let ratingPollInFlight = false;
async function pollExternalWorkRatingUpdates() {
  if (ratingPollInFlight || document.hidden || state.view !== "works" || state.worksSubMode === "editor") return;
  ratingPollInFlight = true;
  try {
    const res = await fetch("/api/v3/works?freshRatings=1", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !Array.isArray(data.works)) return;
    const prevById = {};
    for (const w of state.works || []) prevById[w.workId] = w;
    const changed = [];
    for (const nw of data.works) {
      const pw = prevById[nw.workId];
      if (!pw) continue;
      const prevAt = pw.rating && pw.rating.updatedAt ? pw.rating.updatedAt : "";
      const nextAt = nw.rating && nw.rating.updatedAt ? nw.rating.updatedAt : "";
      const prevW = typeof pw.publishWeight === "number" ? pw.publishWeight : null;
      const nextW = typeof nw.publishWeight === "number" ? nw.publishWeight : null;
      if (prevAt !== nextAt || prevW !== nextW) {
        changed.push({ work: nw, prevWeight: prevW, nextWeight: nextW });
      }
    }
    if (changed.length > 0) {
      state.works = data.works;
      if (!state.pulsedWorkIds) state.pulsedWorkIds = {};
      const expireAt = Date.now() + 1800;
      for (const item of changed) {
        state.pulsedWorkIds[item.work.workId] = expireAt;
      }
      renderWorks();
      const first = changed[0];
      const rankIdx = (state.works || []).findIndex((w) => w.workId === first.work.workId);
      const rankTag = rankIdx >= 0 ? ("#" + (rankIdx + 1) + " ") : "";
      const tLabel = first.work.publishTier === "priority" ? "优先" : first.work.publishTier === "ready" ? "可发" : first.work.publishTier === "polish" ? "打磨" : "未评分";
      const deltaStr = first.nextWeight !== null
        ? ((first.prevWeight !== null ? (first.prevWeight + " → ") : "") + first.nextWeight + "（" + tLabel + "）")
        : "已撤销评分";
      toast("Agent 已更新 " + rankTag + "权重：" + deltaStr);
    }
  } catch {
    // ignore transient poll errors
  } finally {
    ratingPollInFlight = false;
  }
}
if (!window.__aimakeRatingPollStarted) {
  window.__aimakeRatingPollStarted = true;
  setInterval(pollExternalWorkRatingUpdates, 2500);
}

function formatDevicePreviewInline(line) {
  let s = esc(line);
  s = s.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
  s = s.replace(/\\x60([^\\x60]+)\\x60/g, '<code class="v3-preview-code">$1</code>');
  return s;
}
function formatDevicePreviewBody(raw, titleText) {
  const text = String(raw || "").replace(/\\r\\n/g, "\\n").trim();
  if (!text) return '<p class="v3-preview-p">（当前渠道暂无正文）</p>';
  const normTitle = cleanTitle(titleText || "").trim();
  const lines = text.split("\\n");
  const out = [];
  let skipNextTitleLine = false;
  let inTagsSection = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      skipNextTitleLine = false;
      continue;
    }
    if (/^#{1,4}\\s*(标题|title)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = true;
      inTagsSection = false;
      continue;
    }
    if (/^#{1,4}\\s*(正文|内容|body|摘要|summary)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = false;
      inTagsSection = false;
      continue;
    }
    if (/^#{1,4}\\s*(标签|话题|tags?)\\s*$/i.test(trimmed)) {
      skipNextTitleLine = false;
      inTagsSection = true;
      continue;
    }
    if (skipNextTitleLine) {
      skipNextTitleLine = false;
      if (!/^#{1,4}\s/.test(trimmed)) {
        continue;
      }
    }
    if (inTagsSection && /^#\\S+/.test(trimmed)) {
      continue;
    }
    const hMatch = trimmed.match(/^#{1,4}\\s+(.+)$/);
    if (hMatch) {
      out.push('<div class="v3-preview-h">' + formatDevicePreviewInline(hMatch[1]) + '</div>');
      continue;
    }
    const liMatch = trimmed.match(/^[-*•]\\s+(.+)$/);
    if (liMatch) {
      out.push('<div class="v3-preview-li">• ' + formatDevicePreviewInline(liMatch[1]) + '</div>');
      continue;
    }
    out.push('<p class="v3-preview-p">' + formatDevicePreviewInline(trimmed) + '</p>');
  }
  return out.length ? out.join("") : '<p class="v3-preview-p">' + esc(text) + '</p>';
}

function renderWorks() {
  const c = $("#content");
  c.classList.add("flush");
  const q = state.workSearch.trim().toLowerCase();
  const tierFilter = state.workTierFilter || "all";
  let list = state.works.filter((w) => {
    if (tierFilter === "recent_new" && !isRecentNew(w.updatedAt)) return false;
    if (tierFilter === "ai_ready" && !(w.rating && w.rating.readyToPublish)) return false;
    if (tierFilter === "priority" && w.publishTier !== "priority") return false;
    if (tierFilter === "publishable" && w.publishTier !== "priority" && w.publishTier !== "ready") return false;
    if (!q) return true;
    const hay = (w.workId + " " + w.title + " " + Object.keys(w.channels || {}).join(" ")).toLowerCase();
    return hay.includes(q);
  });
  const getWorkPublishedCount = (w) => {
    const chs = Object.values(w.channels || {});
    return chs.filter((ch) => ch && ch.status === "published").length;
  };
  if (state.workSort === "weight") {
    list = [...list].sort((a, b) => {
      const pa = getWorkPublishedCount(a) > 0 ? 1 : 0;
      const pb = getWorkPublishedCount(b) > 0 ? 1 : 0;
      if (pb !== pa) return pb - pa;
      const raReady = (a.rating && a.rating.readyToPublish) ? 1 : 0;
      const rbReady = (b.rating && b.rating.readyToPublish) ? 1 : 0;
      if (rbReady !== raReady) return rbReady - raReady;
      const wa = typeof a.publishWeight === "number" ? a.publishWeight : -1;
      const wb = typeof b.publishWeight === "number" ? b.publishWeight : -1;
      if (wb !== wa) return wb - wa;
      return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
    });
  }
  if (!list.length) {
    const mountedCount = (state.mountedSources || []).reduce((n, s) => n + (s.status !== "detached" ? (s.counts ? s.counts.works : 0) : 0), 0);
    c.classList.remove("flush");
    c.innerHTML = (q || tierFilter !== "all")
      ? '<div class="v3-empty">当前筛选条件下暂无作品包。<button class="v3-btn" id="btn-clear-work-filters" style="margin-left:8px;">清除筛选</button></div>'
      : '<div class="v3-empty" style="max-width:520px;margin:48px auto;text-align:left;padding:24px;border:1px solid var(--border);border-radius:12px;background:var(--bg-card);">' +
          '<div style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:6px;">' + (mountedCount > 0 ? ('工作区暂无创作稿（资料库已只读挂载 ' + mountedCount + ' 篇原件）') : '工作区暂无创作稿') + '</div>' +
          '<div style="font-size:13px;color:var(--text-2);line-height:1.6;margin-bottom:16px;">' + (mountedCount > 0 ? '已挂载的资料库内容始终保持只读。你可以从资料库打开任意章节或文章，一键点击「基于此稿创作」在工作区生成独立衍生稿，或直接新建纯 Markdown 稿件。' : '可以直接新建纯 Markdown 稿件、接入本地只读目录，或一键生成示例作品包体验完整流程。') + '</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            (mountedCount > 0
              ? '<button class="v3-btn v3-btn-primary" id="btn-go-sources-derive">去资料库选稿创作</button><button class="v3-btn" id="btn-empty-new-md">新建纯 Markdown</button>'
              : '<button class="v3-btn v3-btn-primary" id="btn-empty-new-md">新建纯 Markdown</button><button class="v3-btn" id="btn-go-sources-derive">打开资料库</button>') +
            '<button class="v3-btn" id="btn-bind-sources">接入更多目录</button>' +
            '<button class="v3-btn v3-btn-ghost" id="btn-seed-starter">试用示例</button>' +
          '</div>' +
        '</div>';
    if ($("#btn-clear-work-filters")) {
      $("#btn-clear-work-filters").onclick = () => {
        state.workSearch = "";
        state.workTierFilter = "all";
        if ($("#works-search-input")) $("#works-search-input").value = "";
        renderWorks();
      };
    }
    if ($("#btn-go-sources-derive")) {
      $("#btn-go-sources-derive").onclick = () => { state.view = "sources"; render(); };
    }
    if ($("#btn-empty-new-md")) {
      $("#btn-empty-new-md").onclick = () => openImportModal("plain-md");
    }
    if ($("#btn-seed-starter")) {
      $("#btn-seed-starter").onclick = async () => {
        try {
          const seeded = await api("/api/v3/works/seed-starter", { method: "POST", body: "{}" });
          state.selectedWorkId = seeded.workId || "";
          await refreshAll();
          toast("已生成示例作品包：" + (seeded.workId || "00-hello-aimake"));
        } catch (e) { toast("生成失败：" + e.message); }
      };
    }
    if ($("#btn-bind-sources")) {
      $("#btn-bind-sources").onclick = () => {
        openBrandModal();
        setTimeout(() => { if ($("#brand-content-sources")) $("#brand-content-sources").focus(); }, 60);
      };
    }
    return;
  }
  if (!q && state.selectedWorkId && !findWorkEntry(state.selectedWorkId)) {
    c.innerHTML = '<div class="v3-empty">作品未连接或名称有冲突。<button class="v3-btn" id="btn-reset-work">返回全部作品</button></div>';
    $("#btn-reset-work").onclick = () => openWork(list[0].workId, "works");
    return;
  }
  const work = list.find((w) => w.workId === state.selectedWorkId) || list[0];
  state.selectedWorkId = work.workId;
  if (state.worksSubMode === "editor") {
    renderWorkUnifiedEditor(work, list);
    return;
  }
  const platKeys = Object.keys(work.channels || {});
  if (platKeys.length && !work.channels[state.workPlatform]) {
    state.workPlatform = platKeys[0];
    state.workImageIndex = 0;
  }
  const ch = work.channels[state.workPlatform] || {
    platform: state.workPlatform,
    label: state.workPlatform,
    title: work.title,
    body: "",
    tags: [],
    assets: work.assets || [],
    method: "byo-cua",
  };
  const rawImgs = (ch.assets && ch.assets.length ? ch.assets : work.assets || []);
  const zhOnlyImgs = state.workPlatform === "xhs"
    ? rawImgs.filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f))
    : [];
  const imgs = (state.workPlatform === "xhs" && zhOnlyImgs.length > 0) ? zhOnlyImgs : rawImgs;
  const imgIdx = imgs.length ? ((state.workImageIndex % imgs.length) + imgs.length) % imgs.length : 0;
  const activeImg = imgs[imgIdx];
  const isWide = ["zhihu", "juejin", "devto", "bilibili", "x"].includes(state.workPlatform);
  const useSplitShowcase = Boolean(activeImg) && !isWide && state.workPlatform !== "wechat";
  const carouselCls = state.workPlatform === "wechat" ? "wechat-cover" : isWide ? "wide-cover" : "";
  const titleLen = (ch.title || "").trim().length;
  const bodyLen = (ch.body || "").trim().length;
  const xhsHasVideo = (Array.isArray(work.videos) && work.videos.length > 0) || imgs.some((f) => /\\.(mp4|mov|webm)$/i.test(f));
  const xhsZhImgs = imgs.filter((f) => /\\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\\.[a-z0-9]+$/i.test(f));
  const xhsImgCount = xhsZhImgs.length;
  const xhsNeedsCarousel = state.workPlatform === "xhs" && !xhsHasVideo && xhsImgCount <= 1;
  let meterHtml = '<span class="v3-pill">' + bodyLen + ' 字</span>';
  if (state.workPlatform === "xhs") {
    const xhsImgPill = xhsHasVideo
      ? '<span class="v3-pill pass">视频</span>'
      : xhsImgCount <= 1
        ? '<span class="v3-pill warn">' + xhsImgCount + ' 图 · 缺内页</span>'
        : '<span class="v3-pill pass">' + xhsImgCount + ' 图</span>';
    meterHtml = '<span class="v3-pill ' + (titleLen > 20 ? "err" : "pass") + '">标题 ' + titleLen + '/20</span> ' +
      '<span class="v3-pill ' + (bodyLen > 1000 ? "err" : "pass") + '">正文 ' + bodyLen + '/1000</span> ' +
      xhsImgPill;
  } else if (state.workPlatform === "wechat") {
    meterHtml = '<span class="v3-pill">2.35:1 头图</span> <span class="v3-pill">摘要 ' + (ch.summary || "").length + '/120</span>';
  } else if (state.workPlatform === "x") {
    meterHtml = '<span class="v3-pill ' + (bodyLen > 280 ? "warn" : "pass") + '">推文 ' + bodyLen + ' 字符</span>';
  }

  const chIssues = (work.preflight?.issues || []).filter((it) => !it.channel || it.channel === state.workPlatform);
  const qaHtml = chIssues.length === 0
    ? '<div class="v3-pill pass" style="align-self:flex-start">✓ 当前渠道红线质检全部通过</div>'
    : chIssues.map((it) => '<div class="v3-qa-issue ' + esc(it.severity) + '">' + esc(it.message) + '</div>').join("");

  const tierLabel = (tier) => tier === "priority" ? "优先" : tier === "ready" ? "可发" : tier === "polish" ? "打磨" : "";
  const tierPillCls = (tier) => tier === "priority" ? "pass" : tier === "ready" ? "pass" : tier === "polish" ? "warn" : "";
  const listControlsHtml =
    '<div class="v3-works-controls">' +
      '<div class="v3-seg-bar" role="group" aria-label="排序方式">' +
        '<button type="button" class="v3-seg-btn ' + (state.workSort === "weight" ? "active" : "") + '" data-work-sort="weight">按权重</button>' +
        '<button type="button" class="v3-seg-btn ' + (state.workSort === "updated" ? "active" : "") + '" data-work-sort="updated">最新</button>' +
      '</div>' +
      '<div class="v3-filter-chips" role="group" aria-label="发布权重筛选">' +
        '<button type="button" class="v3-chip ' + (tierFilter === "all" ? "active" : "") + '" data-work-tier="all">全部</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "recent_new" ? "active" : "") + '" data-work-tier="recent_new" title="最近 48 小时新产出或更新的作品">' + uiIcon("sparkles", 12) + ' 最近新做</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "ai_ready" ? "active" : "") + '" data-work-tier="ai_ready" title="已标记「可发布」的 AI 待发作品">' + uiIcon("send", 12) + ' AI待发</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "publishable" ? "active" : "") + '" data-work-tier="publishable">可发 ≥70</button>' +
        '<button type="button" class="v3-chip ' + (tierFilter === "priority" ? "active" : "") + '" data-work-tier="priority">优先 ≥85</button>' +
      '</div>' +
    '</div>';
  syncStudioViewContext(list);
  const nowTs = Date.now();
  const listHtml = listControlsHtml + list.map((w, idx) => {
    const pf = w.preflight || { ok: true, errorCount: 0, warnCount: 0 };
    const plats = Object.keys(w.channels || {});
    const platLineText = plats.map((p) => (w.channels && w.channels[p] && w.channels[p].label) ? w.channels[p].label : p).join(" · ");
    const weightBadge = typeof w.publishWeight === "number"
      ? '<span class="v3-pill tabular ' + tierPillCls(w.publishTier) + '">★' + (w.rating?.stars || 0) + ' · ' + w.publishWeight + ' ' + tierLabel(w.publishTier) + '</span>'
      : '';
    const isPulsed = Boolean(state.pulsedWorkIds && state.pulsedWorkIds[w.workId] && state.pulsedWorkIds[w.workId] > nowTs);
    const coverImgs = (w.assets || []).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/-en\.[a-z0-9]+$/i.test(f));
    const vCnt = Array.isArray(w.videos) ? w.videos.length : 0;
    const fmtTag = vCnt > 0 ? (vCnt + " 视频") : coverImgs.length > 0 ? (coverImgs.length + " 图") : "纯文";
    const linkedCnt = findLinkedAssetsForWork(w).length;
    const thumbHtml = coverImgs[0]
      ? '<div class="v3-work-thumb"><img src="' + workMediaUrl(w.workId, coverImgs[0]) + '" loading="lazy" alt="" /></div>'
      : '<div class="v3-work-thumb">' + (vCnt > 0 ? uiIcon('film', 16) : uiIcon('file', 16)) + '</div>';
    return '<button class="v3-work-item ' + (w.workId === work.workId ? "active" : "") + (isPulsed ? " v3-pulse" : "") + '" data-select-work="' + esc(w.workId) + '" data-work-rank="' + (idx + 1) + '">' +
      thumbHtml +
      '<div class="v3-work-body">' +
        '<div class="v3-work-item-head">' +
          (isRecentNew(w.updatedAt) ? '<span class="v3-badge-new" title="最近 48 小时新产出">新</span>' : '') +
          '<div class="v3-work-item-title">' + esc(cleanTitle(w.title)) + '</div>' +
        '</div>' +
        '<div class="v3-work-meta-quiet">' +
          '<span>' + fmtTag + '</span>' +
          (linkedCnt > 0 ? '<span>· ' + uiIcon('link', 11) + ' ' + linkedCnt + '</span>' : '') +
          (w.rating && w.rating.readyToPublish ? '<span class="v3-dot-ok">· ' + uiIcon("send", 11) + ' 可发</span>' : '') +
          (typeof w.publishWeight === "number" ? '<span>· ★' + (w.rating?.stars || 0) + '</span>' : '') +
          (!pf.ok ? '<span class="v3-dot-err">· ' + pf.errorCount + '红线</span>' : '') +
        '</div>' +
        (platLineText ? '<div class="v3-work-plats-line">' + esc(platLineText) + '</div>' : '') +
      '</div>' +
    '</button>';
  }).join("");

  const platTabsHtml = platKeys.map((pk) =>
    '<button class="v3-plat-btn ' + (pk === state.workPlatform ? "active" : "") + '" data-work-plat="' + esc(pk) + '">' + esc(work.channels[pk]?.label || pk) + '</button>'
  ).join("");

  const slideLabel = (i) => i === 0 ? "01 封面" : String(i + 1).padStart(2, "0") + " 内页";
  const showSheet = state.workMediaView === "grid" && imgs.length > 1;
  const filmstripHtml = activeImg && (imgs.length > 1 || xhsNeedsCarousel)
    ? '<div class="v3-carousel-thumbs" aria-label="配图缩略图轨">' +
        imgs.map((im, i) =>
          '<button type="button" class="v3-carousel-thumb ' + (i === imgIdx ? "active" : "") + '" data-work-img-idx="' + i + '" title="' + slideLabel(i) + ' · ' + esc(im) + '">' +
            '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
            '<span class="v3-carousel-thumb-num">' + (i === 0 ? "01 封面" : String(i + 1).padStart(2, "0")) + '</span>' +
          '</button>'
        ).join("") +
        (xhsNeedsCarousel
          ? '<button type="button" class="v3-carousel-thumb-add" id="btn-filmstrip-add-slides" title="当前仅 1 张头图，点击复制小红书 4-6 图补图指令"><span>+ 缺内页</span><small>建议 4-6 图</small></button>'
          : '') +
      '</div>'
    : '';
  const mediaHtml = activeImg
    ? (showSheet
        ? '<div class="v3-carousel-top" style="position:relative;top:0;left:0;right:0;padding:10px 12px 0;background:var(--bg-subtle);">' +
            '<span class="v3-carousel-badge">全套 ' + imgs.length + ' 图平铺审阅</span>' +
            '<div class="v3-carousel-tools">' +
              '<button type="button" class="v3-carousel-tool-btn active" id="btn-work-media-toggle">单图轮播</button>' +
              '<button type="button" class="v3-carousel-tool-btn" id="btn-work-lightbox-open">⤢ 沉浸大图</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-contact-sheet">' +
            imgs.map((im, i) =>
              '<button type="button" class="v3-sheet-card ' + (i === imgIdx ? "active" : "") + '" data-sheet-img-idx="' + i + '" title="点击放大查看 ' + slideLabel(i) + '">' +
                '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                '<span class="v3-sheet-tag">' + slideLabel(i) + '</span>' +
              '</button>'
            ).join("") +
          '</div>'
        : '<div class="v3-carousel ' + carouselCls + '">' +
            '<img id="img-work-stage-active" src="' + workMediaUrl(work.workId, activeImg) + '" alt="" title="点击进入沉浸大图（支持 ← / → 键盘翻页）" />' +
            '<div class="v3-carousel-top">' +
              '<span class="v3-carousel-badge" id="work-slide-badge">' + (imgIdx === 0 ? "封面" : "内页") + ' · ' + (imgIdx + 1) + ' / ' + imgs.length + '</span>' +
              '<div class="v3-carousel-tools">' +
                (imgs.length > 1 ? '<button type="button" class="v3-carousel-tool-btn" id="btn-work-media-toggle" title="并排铺开查看全套构图连贯性">⊞ 全套平铺</button>' : '') +
                '<button type="button" class="v3-carousel-tool-btn" id="btn-work-lightbox-open" title="进入沉浸式大图灯箱（快捷键 Space）">⤢ 沉浸大图</button>' +
              '</div>' +
            '</div>' +
            (imgs.length > 1
              ? '<button type="button" class="v3-carousel-arrow prev" id="btn-work-img-prev" aria-label="上一张" title="上一张 (←)">‹</button>' +
                '<button type="button" class="v3-carousel-arrow next" id="btn-work-img-next" aria-label="下一张" title="下一张 (→)">›</button>' +
                '<div class="v3-carousel-dots">' + imgs.map((_, i) =>
                  '<button type="button" class="v3-carousel-dot ' + (i === imgIdx ? "active" : "") + '" data-work-img-idx="' + i + '" aria-label="第 ' + (i + 1) + ' 张"></button>'
                ).join("") + '</div>'
              : '') +
          '</div>') +
      filmstripHtml
    : '';

  const tagsHtml = ch.tags && ch.tags.length
    ? '<div class="v3-device-tags">' + ch.tags.map((t) => '<span class="v3-tag-blue">' + esc(t) + '</span>').join("") + '</div>'
    : '';

  c.innerHTML =
    '<div class="v3-works-layout">' +
      '<aside class="v3-works-list">' + listHtml + '</aside>' +
      '<section class="v3-works-stage">' +
        '<div class="v3-stage-bar">' +
          '<div class="v3-plat-tabs">' + platTabsHtml + '</div>' +
          '<div class="v3-stage-jumps">' +
            (list.length > 1
              ? '<div class="v3-item-stepper">' +
                  '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-prev-item" title="上一篇作品 (↑ / K / ⌘[)">‹ 上一篇</button>' +
                  '<span class="v3-step-pos">' + (list.findIndex((x) => x.workId === work.workId) + 1) + ' / ' + list.length + '</span>' +
                  '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-next-item" title="下一篇作品 (↓ / J / ⌘])">下一篇 ›</button>' +
                '</div>'
              : '') +
            '<button type="button" class="v3-btn v3-btn-sm v3-work-ready-btn ' + (work.rating && work.rating.readyToPublish ? "active" : "") + '" id="btn-work-ready-toggle" title="告诉 AI：这篇作品已审定，可在合适时机发布">' + (work.rating && work.rating.readyToPublish ? (uiIcon('check-circle', 13) + ' 已标可发布（AI 待发）') : (uiIcon('send', 13) + ' 标为可发布')) + '</button>' +
            '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-cal">去排期 →</button>' +
            '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-pub">去发布台 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="v3-stage-scroll">' +
          '<div class="v3-device-frame ' + (isWide ? "wide" : useSplitShowcase ? "xhs-split" : "") + '">' +
            (useSplitShowcase
              ? '<div class="v3-media-pane">' + mediaHtml + '</div>' +
                '<div class="v3-copy-pane">' +
                  '<div class="v3-device-head">' +
                    '<span>' + esc(ch.label || state.workPlatform) + ' · ' + esc(ch.method === "postiz" ? "API 渠道" : "本地 / 人工交接") + '</span>' +
                    '<div>' + meterHtml + '</div>' +
                  '</div>' +
                  '<div class="v3-device-body">' +
                    '<div class="v3-device-title">' + esc(cleanTitle(ch.title || work.title)) + '</div>' +
                    (ch.summary ? '<div class="v3-device-pin"><strong>摘要：</strong>' + esc(ch.summary) + '</div>' : '') +
                    '<div class="v3-device-text">' + formatDevicePreviewBody(ch.body || "", ch.title || work.title) + '</div>' +
                    tagsHtml +
                    (ch.pinnedComment ? '<div class="v3-device-pin"><strong>置顶评论：</strong>' + esc(ch.pinnedComment) + '</div>' : '') +
                  '</div>' +
                '</div>'
              : '<div class="v3-device-head">' +
                  '<span>' + esc(ch.label || state.workPlatform) + ' · ' + esc(ch.method === "postiz" ? "API 渠道" : "本地 / 人工交接") + '</span>' +
                  '<div>' + meterHtml + '</div>' +
                '</div>' +
                mediaHtml +
                '<div class="v3-device-body">' +
                  '<div class="v3-device-title">' + esc(cleanTitle(ch.title || work.title)) + '</div>' +
                  (ch.summary ? '<div class="v3-device-pin"><strong>摘要：</strong>' + esc(ch.summary) + '</div>' : '') +
                  '<div class="v3-device-text">' + formatDevicePreviewBody(ch.body || "", ch.title || work.title) + '</div>' +
                  tagsHtml +
                  (ch.pinnedComment ? '<div class="v3-device-pin"><strong>置顶评论：</strong>' + esc(ch.pinnedComment) + '</div>' : '') +
                '</div>') +
          '</div>' +
        '</div>' +
      '</section>' +
      '<aside class="v3-works-qa">' +
        '<div class="v3-qa-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<strong style="font-size:13px;">发布前检查</strong>' +
            '<span class="v3-pill ' + (work.preflight?.ok ? "pass" : "err") + '">' + (work.preflight?.ok ? "PASS" : (work.preflight?.errorCount || 0) + " 阻断") + '</span>' +
          '</div>' +
          qaHtml +
          (xhsNeedsCarousel
            ? '<button type="button" class="v3-btn v3-btn-sm" id="btn-copy-xhs-carousel-prompt" style="align-self:flex-start">复制小红书补图指令</button>'
            : '') +
          '<details class="v3-qa-disclosure" open>' +
            '<summary>自定义隐私红线词复检</summary>' +
            '<div style="display:flex;gap:6px;">' +
              '<input class="v3-input" id="input-work-forbidden" placeholder="例如：真名,前司名" value="' + esc(state.workForbidden) + '" />' +
              '<button class="v3-btn v3-btn-sm" id="btn-recheck-work">复检</button>' +
            '</div>' +
          '</details>' +
        '</div>' +
        (() => {
          const linked = findLinkedAssetsForWork(work);
          return '<div class="v3-qa-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong style="font-size:13px;">关联资产（视频 / 配音）</strong>' +
              '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-lib" style="font-size:11px;">资产库 →</button>' +
            '</div>' +
            (linked.length === 0
              ? '<div style="font-size:12px;color:var(--ink-muted);">暂无关联视频或配音，可在资产库中绑定到此作品。</div>'
              : linked.map((la) =>
                  '<button type="button" class="v3-linked-row" data-jump-linked-asset="' + esc(la.id) + '">' +
                    '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + (la.kind === "video" ? uiIcon("film", 12) + " " : la.kind === "voiceover" ? uiIcon("mic", 12) + " " : uiIcon("image", 12) + " ") + esc(cleanTitle(la.title, 22)) + '</span>' +
                    '<span style="font-size:11px;color:var(--ink-muted);flex-shrink:0;">' + (la.redoRequested ? "待重做" : (isRecentNew(la.updatedAt || la.createdAt) ? "新" : "打开 ›")) + '</span>' +
                  '</button>'
                ).join("")) +
          '</div>';
        })() +
        (() => {
          const curRating = (state.workRatingDraft && state.workRatingDraft.workId === work.workId)
            ? state.workRatingDraft
            : {
                workId: work.workId,
                stars: work.rating?.stars || 0,
                substance: work.rating?.dimensions?.substance ?? "",
                visual: work.rating?.dimensions?.visual ?? "",
                hook: work.rating?.dimensions?.hook ?? "",
                note: work.rating?.note || "",
              };
          const wScore = typeof work.publishWeight === "number" ? work.publishWeight : null;
          const wTier = work.publishTier || null;
          const tierText = wTier === "priority" ? "优先" : wTier === "ready" ? "可发" : wTier === "polish" ? "打磨" : "未评分";
          const tierCls = wTier === "priority" || wTier === "ready" ? "pass" : wTier === "polish" ? "warn" : "";
          const hasAnyDims = curRating.substance !== "" || curRating.visual !== "" || curRating.hook !== "";
          const tierBtnsHtml = [
            { id: "priority", label: "优先", title: "一键设为优先档（权重基准 90）" },
            { id: "ready", label: "可发", title: "一键设为可发档（权重基准 75）" },
            { id: "polish", label: "打磨", title: "一键设为打磨档（权重基准 58）" },
          ].map((t) =>
            '<button type="button" class="v3-tier-btn tier-' + t.id + (wTier === t.id ? " active" : "") + '" data-rate-tier="' + t.id + '" title="' + t.title + '">' + t.label + '</button>'
          ).join("");
          const starsHtml = [1, 2, 3, 4, 5].map((n) =>
            '<button type="button" class="v3-star-btn ' + (curRating.stars >= n ? "active" : "") + '" data-rate-star="' + n + '" aria-label="打 ' + n + ' 星" title="点击即时保存 ' + n + ' 星">★</button>'
          ).join("");
          const statusMsg = state.ratingSaveStatus && state.ratingSaveStatus.workId === work.workId
            ? state.ratingSaveStatus.text
            : (wScore !== null ? "点击即保存" : "选档位或星级即保存");
          const statusCls = statusMsg.includes("已保存") ? " saved" : "";
          return '<div class="v3-qa-card" id="card-work-rating">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:13px;" title="综合权重 = 你的打分 70% + 自动质检 30%（≥85 优先，≥70 可发，<70 建议打磨）">作品评分与发布权重</strong>' +
              '<span class="v3-pill tabular ' + tierCls + '" id="work-rating-tier-pill">' + (wScore !== null ? ('权重 ' + wScore + ' · ' + tierText) : '未评分') + '</span>' +
            '</div>' +
            '<div class="v3-tier-group" role="group" aria-label="快速分档">' + tierBtnsHtml + '</div>' +
            '<div class="v3-star-row">' +
              '<div class="v3-star-strip" role="group" aria-label="星级打分">' + starsHtml + '</div>' +
              '<span class="v3-rating-status' + statusCls + '" id="work-rating-save-status">' + esc(statusMsg) + '</span>' +
            '</div>' +
            '<input class="v3-input" id="rate-note" placeholder="一句话备注（回车或失焦自动保存）" value="' + esc(curRating.note) + '" style="font-size:12px;" />' +
            '<details class="v3-rating-details"' + (hasAnyDims ? " open" : "") + '>' +
              '<summary>细分维度（干货 / 视觉 / 钩子）</summary>' +
              '<div class="v3-rating-details-body">' +
                '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
                  '<div class="v3-field"><label style="font-size:11px;">内容干货</label><input class="v3-input" id="rate-dim-substance" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.substance)) + '" /></div>' +
                  '<div class="v3-field"><label style="font-size:11px;">视觉质感</label><input class="v3-input" id="rate-dim-visual" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.visual)) + '" /></div>' +
                  '<div class="v3-field"><label style="font-size:11px;">传播钩子</label><input class="v3-input" id="rate-dim-hook" type="number" min="0" max="100" placeholder="0-100" value="' + esc(String(curRating.hook)) + '" /></div>' +
                '</div>' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
                  '<button type="button" class="v3-btn v3-btn-sm" id="btn-save-work-rating">应用维度分</button>' +
                  (hasAnyDims ? '<button type="button" class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-clear-rate-dims" style="font-size:11px;">清空维度</button>' : '') +
                '</div>' +
              '</div>' +
            '</details>' +
          '</div>';
        })() +
        '<div class="v3-qa-card">' +
          '<strong style="font-size:13px;">交给 AI 处理</strong>' +
          '<div style="font-size:12px;color:var(--ink-muted);line-height:1.5;">助手将准备草稿，发布前停下等你确认。</div>' +
          (work.preflight && (!work.preflight.ok || (work.preflight.errorCount || 0) > 0)
            ? '<div class="v3-hard-block-banner">已触发硬阻断（' + (work.preflight.errorCount || 1) + ' 项红线错误）：禁止导出或复制可执行发布指令。请先修正红线项后复检。</div>' +
              '<button class="v3-btn v3-btn-disabled" id="btn-copy-cua-prompt" disabled aria-disabled="true">存在 ' + (work.preflight.errorCount || 1) + ' 项红线阻断 · 不可导出发布指令</button>'
            : ((work.preflight && (work.preflight.warnCount || 0) > 0)
                ? '<input class="v3-input" id="input-warn-override" placeholder="可选：记录软警告放行原因" style="font-size:12px;" />'
                : '') +
              '<button class="v3-btn v3-btn-primary" id="btn-copy-cua-prompt">复制草稿制作指令</button>') +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
            '<button class="v3-btn v3-btn-sm" id="btn-copy-work-body">复制原稿正文</button>' +
            '<button class="v3-btn v3-btn-sm" id="btn-open-work-dir">打开目录</button>' +
          '</div>' +
          (state.workForbidden && work.preflight && !work.preflight.ok
            ? '<button class="v3-btn v3-btn-sm" id="btn-copy-redacted-body">按红线词复制脱敏草稿（不改原文件）</button>'
            : '') +
          (state.lastCuaPrompt ? '<pre class="v3-cua-preview">' + esc(state.lastCuaPrompt) + '</pre>' : '') +
        '</div>' +
      '</aside>' +
    '</div>' +
    (state.workLightboxOpen && activeImg
      ? '<div class="v3-lightbox" id="v3-work-lightbox" role="dialog" aria-modal="true" aria-label="沉浸式作品审阅灯箱">' +
          '<div class="v3-lightbox-bar">' +
            '<div class="v3-lightbox-meta">' +
              '<span class="v3-carousel-badge" id="lb-slide-badge">' + (imgIdx === 0 ? "封面" : "内页") + ' · ' + (imgIdx + 1) + ' / ' + imgs.length + '</span>' +
              '<strong>' + esc(cleanTitle(ch.title || work.title)) + '</strong>' +
              '<span class="v3-lightbox-file" id="lb-slide-file">' + esc(activeImg) + '</span>' +
            '</div>' +
            '<div class="v3-lightbox-actions">' +
              (imgs.length > 1 ? '<button type="button" class="v3-lightbox-btn ' + (state.workLightboxGrid ? "active" : "") + '" id="btn-lb-grid">' + (state.workLightboxGrid ? "返回单图" : "⊞ 全套平铺") + '</button>' : '') +
              (!state.workLightboxGrid ? '<button type="button" class="v3-lightbox-btn ' + (state.workLightboxZoom ? "active" : "") + '" id="btn-lb-zoom">' + (state.workLightboxZoom ? "适应屏幕" : "1:1 原图") + '</button>' : '') +
              '<button type="button" class="v3-lightbox-btn" id="btn-lb-close">✕ 关闭 (Esc)</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-lightbox-stage ' + (state.workLightboxZoom && !state.workLightboxGrid ? "zoomed" : "") + '" id="v3-lb-stage">' +
            (state.workLightboxGrid && imgs.length > 1
              ? '<div class="v3-lightbox-grid">' + imgs.map((im, i) =>
                  '<button type="button" class="v3-lightbox-grid-item ' + (i === imgIdx ? "active" : "") + '" data-lb-grid-idx="' + i + '">' +
                    '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                    '<span class="v3-sheet-tag">' + slideLabel(i) + '</span>' +
                  '</button>'
                ).join("") + '</div>'
              : '<img id="img-lb-active" src="' + workMediaUrl(work.workId, activeImg) + '" alt="" title="点击切换 1:1 原图 / 适应屏幕" />' +
                (imgs.length > 1
                  ? '<button type="button" class="v3-carousel-arrow prev" id="btn-lb-prev" aria-label="上一张">‹</button>' +
                    '<button type="button" class="v3-carousel-arrow next" id="btn-lb-next" aria-label="下一张">›</button>'
                  : '')) +
          '</div>' +
          (imgs.length > 1
            ? '<div class="v3-lightbox-rail">' + imgs.map((im, i) =>
                '<button type="button" class="v3-carousel-thumb ' + (i === imgIdx ? "active" : "") + '" data-lb-img-idx="' + i + '">' +
                  '<img src="' + workMediaUrl(work.workId, im) + '" alt="" />' +
                  '<span class="v3-carousel-thumb-num">' + (i === 0 ? "01 封面" : String(i + 1).padStart(2, "0")) + '</span>' +
                '</button>'
              ).join("") + '</div>'
            : '') +
        '</div>'
      : '');

  c.querySelectorAll("[data-work-sort]").forEach((el) => {
    el.onclick = () => {
      state.workSort = el.dataset.workSort || "updated";
      renderWorks();
    };
  });
  c.querySelectorAll("[data-work-tier]").forEach((el) => {
    el.onclick = () => {
      state.workTierFilter = el.dataset.workTier || "all";
      renderWorks();
    };
  });
  c.querySelectorAll("[data-select-work]").forEach((el) => {
    el.onclick = () => {
      state.workRatingDraft = null;
      openWork(el.dataset.selectWork, "works");
    };
  });
  const submitWorkRating = async (payload, toastPrefix) => {
    const statusEl = $("#work-rating-save-status");
    if (statusEl) {
      statusEl.textContent = "保存中…";
      statusEl.classList.remove("saved");
    }
    try {
      const res = await api("/api/v3/works/" + encodeURIComponent(work.workId) + "/rating", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.workRatingDraft = null;
      state.ratingSaveStatus = { workId: work.workId, text: "已保存" };
      await refreshWorks();
      renderWorks();
      const tLabel = res.publishTier === "priority" ? "优先" : res.publishTier === "ready" ? "可发" : "打磨";
      toast((toastPrefix || "已保存评分") + "：权重 " + res.publishWeight + "（" + tLabel + "）");
    } catch (e) {
      state.ratingSaveStatus = { workId: work.workId, text: "保存失败" };
      if (statusEl) statusEl.textContent = "保存失败";
      toast("保存评分失败：" + e.message);
    }
  };
  c.querySelectorAll("[data-rate-tier]").forEach((el) => {
    el.onclick = () => {
      const tier = el.dataset.rateTier;
      if (!tier) return;
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : (work.rating?.note || "");
      submitWorkRating({ tier, note: noteVal }, "已切档");
    };
  });
  c.querySelectorAll("[data-rate-star]").forEach((el) => {
    el.onclick = () => {
      const n = Number(el.dataset.rateStar || 0);
      if (!n) return;
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : (work.rating?.note || "");
      submitWorkRating({ stars: n, note: noteVal }, "已打 " + n + " 星");
    };
  });
  if ($("#rate-note")) {
    const saveNoteIfChanged = () => {
      const noteVal = $("#rate-note") ? $("#rate-note").value.trim() : "";
      const prevNote = (work.rating?.note || "").trim();
      if (noteVal === prevNote) return;
      if (work.rating && (typeof work.rating.userScore === "number" || work.rating.stars)) {
        const payload = {
          ...(typeof work.rating.userScore === "number" ? { userScore: work.rating.userScore } : {}),
          ...(work.rating.stars ? { stars: work.rating.stars } : {}),
          ...(work.rating.dimensions ? { dimensions: work.rating.dimensions } : {}),
          note: noteVal,
        };
        submitWorkRating(payload, "已保存备注");
      } else if (noteVal) {
        state.workRatingDraft = {
          workId: work.workId,
          stars: 0,
          substance: $("#rate-dim-substance") ? $("#rate-dim-substance").value : "",
          visual: $("#rate-dim-visual") ? $("#rate-dim-visual").value : "",
          hook: $("#rate-dim-hook") ? $("#rate-dim-hook").value : "",
          note: noteVal,
        };
        const statusEl = $("#work-rating-save-status");
        if (statusEl) statusEl.textContent = "选档位或星级后保存";
      }
    };
    $("#rate-note").onblur = saveNoteIfChanged;
    $("#rate-note").onkeydown = (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        $("#rate-note").blur();
      }
    };
  }
  if ($("#btn-clear-rate-dims")) {
    $("#btn-clear-rate-dims").onclick = () => {
      state.workRatingDraft = {
        workId: work.workId,
        stars: (state.workRatingDraft && state.workRatingDraft.workId === work.workId ? state.workRatingDraft.stars : (work.rating?.stars || 0)),
        substance: "",
        visual: "",
        hook: "",
        note: $("#rate-note") ? $("#rate-note").value : "",
      };
      renderWorks();
    };
  }
  if ($("#btn-save-work-rating")) {
    $("#btn-save-work-rating").onclick = async () => {
      const draft = state.workRatingDraft && state.workRatingDraft.workId === work.workId
        ? state.workRatingDraft
        : { stars: work.rating?.stars || 0 };
      const parseNum = (id) => {
        const raw = $(id) ? String($(id).value || "").trim() : "";
        if (!raw) return undefined;
        const v = Number(raw);
        return Number.isFinite(v) ? v : undefined;
      };
      const substance = parseNum("#rate-dim-substance");
      const visual = parseNum("#rate-dim-visual");
      const hook = parseNum("#rate-dim-hook");
      const dimensions = {};
      if (substance !== undefined) dimensions.substance = substance;
      if (visual !== undefined) dimensions.visual = visual;
      if (hook !== undefined) dimensions.hook = hook;
      const hasDims = Object.keys(dimensions).length > 0;
      const stars = draft.stars || 0;
      if (!stars && !hasDims) {
        toast("请先填写至少一项维度分，或直接点击上方档位/星级");
        return;
      }
      const payload = {
        ...(stars ? { stars } : {}),
        ...(hasDims ? { dimensions } : {}),
        note: $("#rate-note") ? $("#rate-note").value.trim() : "",
      };
      await submitWorkRating(payload, "已更新维度分");
    };
  }
  c.querySelectorAll("[data-work-plat]").forEach((el) => {
    el.onclick = () => {
      state.workPlatform = el.dataset.workPlat;
      state.workImageIndex = 0;
      state.lastCuaPrompt = "";
      renderWorks();
    };
  });
  // Preload all slides of the current work so switching is instantaneous with zero flash
  imgs.forEach((im) => {
    const pre = new Image();
    pre.src = workMediaUrl(work.workId, im);
  });
  const syncWorkSlideInPlace = (nextIdx) => {
    if (!imgs.length) return;
    const norm = ((nextIdx % imgs.length) + imgs.length) % imgs.length;
    state.workImageIndex = norm;
    const nextFile = imgs[norm];
    const nextUrl = workMediaUrl(work.workId, nextFile);
    const labelText = (norm === 0 ? "封面" : "内页") + " · " + (norm + 1) + " / " + imgs.length;
    const stageImg = $("#img-work-stage-active");
    if (stageImg && stageImg.getAttribute("src") !== nextUrl) {
      stageImg.setAttribute("src", nextUrl);
    }
    const lbImg = $("#img-lb-active");
    if (lbImg && lbImg.getAttribute("src") !== nextUrl) {
      lbImg.setAttribute("src", nextUrl);
    }
    const badge = $("#work-slide-badge");
    if (badge) badge.textContent = labelText;
    const lbBadge = $("#lb-slide-badge");
    if (lbBadge) lbBadge.textContent = labelText;
    const lbFile = $("#lb-slide-file");
    if (lbFile) lbFile.textContent = nextFile;
    c.querySelectorAll("[data-work-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.workImgIdx || 0) === norm);
    });
    c.querySelectorAll("[data-lb-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.lbImgIdx || 0) === norm);
    });
    c.querySelectorAll("[data-sheet-img-idx]").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.sheetImgIdx || 0) === norm);
    });
  };
  window.__aimakeSyncWorkSlide = syncWorkSlideInPlace;
  if ($("#btn-work-img-prev")) $("#btn-work-img-prev").onclick = () => syncWorkSlideInPlace(state.workImageIndex - 1);
  if ($("#btn-work-img-next")) $("#btn-work-img-next").onclick = () => syncWorkSlideInPlace(state.workImageIndex + 1);
  if ($("#btn-work-media-toggle")) $("#btn-work-media-toggle").onclick = () => {
    state.workMediaView = state.workMediaView === "grid" ? "single" : "grid";
    renderWorks();
  };
  if ($("#btn-work-lightbox-open")) $("#btn-work-lightbox-open").onclick = () => {
    state.workLightboxOpen = true;
    state.workLightboxZoom = false;
    state.workLightboxGrid = false;
    renderWorks();
  };
  if ($("#img-work-stage-active")) $("#img-work-stage-active").onclick = () => {
    state.workLightboxOpen = true;
    state.workLightboxZoom = false;
    state.workLightboxGrid = false;
    renderWorks();
  };
  if ($("#btn-filmstrip-add-slides")) $("#btn-filmstrip-add-slides").onclick = () => {
    const btn = $("#btn-copy-xhs-carousel-prompt");
    if (btn) btn.click();
  };
  c.querySelectorAll("[data-sheet-img-idx]").forEach((el) => {
    el.onclick = () => {
      state.workImageIndex = Number(el.dataset.sheetImgIdx || 0);
      state.workLightboxOpen = true;
      state.workLightboxZoom = false;
      state.workLightboxGrid = false;
      renderWorks();
    };
  });
  c.querySelectorAll("[data-work-img-idx]").forEach((el) => {
    el.onclick = () => { const target = Number(el.dataset.workImgIdx || 0); if (state.workMediaView === "grid") { state.workImageIndex = target; state.workMediaView = "single"; renderWorks(); } else { syncWorkSlideInPlace(target); } };
  });
  if ($("#btn-lb-close")) $("#btn-lb-close").onclick = () => { state.workLightboxOpen = false; state.workLightboxZoom = false; renderWorks(); };
  if ($("#btn-lb-prev")) $("#btn-lb-prev").onclick = () => syncWorkSlideInPlace(state.workImageIndex - 1);
  if ($("#btn-lb-next")) $("#btn-lb-next").onclick = () => syncWorkSlideInPlace(state.workImageIndex + 1);
  if ($("#btn-lb-zoom")) $("#btn-lb-zoom").onclick = () => { state.workLightboxZoom = !state.workLightboxZoom; renderWorks(); };
  if ($("#img-lb-active")) $("#img-lb-active").onclick = () => { state.workLightboxZoom = !state.workLightboxZoom; renderWorks(); };
  if ($("#btn-lb-grid")) $("#btn-lb-grid").onclick = () => { state.workLightboxGrid = !state.workLightboxGrid; state.workLightboxZoom = false; renderWorks(); };
  c.querySelectorAll("[data-lb-img-idx]").forEach((el) => {
    el.onclick = () => { const target = Number(el.dataset.lbImgIdx || 0); if (state.workLightboxGrid) { state.workImageIndex = target; state.workLightboxGrid = false; renderWorks(); } else { syncWorkSlideInPlace(target); } };
  });
  c.querySelectorAll("[data-lb-grid-idx]").forEach((el) => {
    el.onclick = () => { state.workImageIndex = Number(el.dataset.lbGridIdx || 0); state.workLightboxGrid = false; renderWorks(); };
  });
  if ($("#v3-lb-stage")) $("#v3-lb-stage").onclick = (ev) => {
    if (ev.target && ev.target.id === "v3-lb-stage") { state.workLightboxOpen = false; state.workLightboxZoom = false; renderWorks(); }
  };
  $("#btn-recheck-work").onclick = async () => {
    state.workForbidden = $("#input-work-forbidden").value.trim();
    try { localStorage.setItem("aimake_v3_forbidden_terms", state.workForbidden); } catch {}
    await refreshWorks();
    renderWorks();
    toast("已完成隐私与红线复检");
  };
  if ($("#btn-copy-xhs-carousel-prompt")) {
    $("#btn-copy-xhs-carousel-prompt").onclick = async () => {
      const coverName = xhsZhImgs[0] || imgs[0] || "01-cover.png";
      const promptText = [
        "请为小红书作品「" + cleanTitle(ch.title || work.title) + "」补齐 3 张 3:4（1080×1440）内页轮播图，延续现有封面 " + coverName + " 的视觉风格：",
        "- 作品目录：" + (work.dirPath || work.workId),
        "- 建议结构：P2 数据/核心结论卡 → P3 方法/清单卡 → P4 行动/收藏 CTA 卡",
        "- 完成后请将 02-*.png、03-*.png、04-*.png 保存到该作品目录，并在 POST-PACK.md 配图行按顺序列出 4 张图。",
      ].join("\\n");
      await navigator.clipboard?.writeText(promptText).catch(() => {});
      toast("已复制小红书补图指令，可直接发给 Agent 补齐 3–4 张轮播图");
    };
  }
  $("#btn-copy-work-body").onclick = async () => {
    await navigator.clipboard?.writeText(ch.body || "").catch(() => {});
    toast("已复制 " + (ch.label || state.workPlatform) + " 正文");
  };
  $("#btn-open-work-dir").onclick = () => revealPathInFinder(work.dirPath);
  if ($("#btn-work-ready-toggle")) {
    $("#btn-work-ready-toggle").onclick = async () => {
      const nextReady = !(work.rating && work.rating.readyToPublish);
      try {
        const res = await api("/api/v3/works/" + encodeURIComponent(work.workId) + "/rating", {
          method: "POST",
          body: JSON.stringify({ readyToPublish: nextReady }),
        });
        if (res && res.rating) {
          work.rating = res.rating;
          work.publishWeight = res.rating.publishWeight;
          work.publishTier = res.rating.publishTier;
        }
        renderWorks();
        toast(nextReady ? "已标为「可发布」：AI 将在适宜时机优先发布" : "已取消「可发布」标记");
      } catch (e) { toast("保存失败：" + e.message, true); }
    };
  }
  if ($("#btn-work-prev-item")) $("#btn-work-prev-item").onclick = () => stepWorkItem(-1);
  if ($("#btn-work-next-item")) $("#btn-work-next-item").onclick = () => stepWorkItem(1);
  if ($("#btn-work-to-cal")) $("#btn-work-to-cal").onclick = () => openWork(work.workId, "calendar");
  ensureImmersiveTopbarBtn();
  attachPanelResizers();
  if ($("#btn-work-to-pub")) $("#btn-work-to-pub").onclick = () => openWork(work.workId, "publish");
  if ($("#btn-work-to-lib")) $("#btn-work-to-lib").onclick = () => { state.view = "library"; state.productFilter = "all"; syncLibraryUrl(); render(); };
  c.querySelectorAll("[data-jump-linked-asset]").forEach((el) => { el.onclick = () => openAssetInStudio(el.dataset.jumpLinkedAsset); });
  if ($("#btn-copy-redacted-body")) {
    $("#btn-copy-redacted-body").onclick = async () => {
      const terms = state.workForbidden.split(/[,，\\n]/).map((t) => t.trim()).filter(Boolean);
      let text = ch.body || "";
      for (const term of terms) text = text.split(term).join("[已脱敏]");
      await navigator.clipboard?.writeText(text).catch(() => {});
      toast("已复制脱敏草稿（原文件未修改）");
    };
  }
  $("#btn-copy-cua-prompt").onclick = async () => {
    if (work.preflight && (!work.preflight.ok || (work.preflight.errorCount || 0) > 0)) {
      toast("存在红线硬阻断，无法导出或复制可执行发布指令");
      return;
    }
    try {
      const res = await api("/api/v3/works/cua-prompt", {
        method: "POST",
        body: JSON.stringify({
          workId: work.workId,
          platform: state.workPlatform,
          mode: "draft-first",
          forbiddenTerms: state.workForbidden ? state.workForbidden.split(/[,，]/).map((s) => s.trim()).filter(Boolean) : [],
        }),
      });
      state.lastCuaPrompt = res.prompt || "";
      await navigator.clipboard?.writeText(state.lastCuaPrompt).catch(() => {});
      renderWorks();
      toast("已复制 BYO-CUA 指挥指令，可直接发给 Gemini / OpenAI CUA");
    } catch (e) { toast("生成指令失败：" + e.message); }
  };
}


let calTlRefreshSeq = 0;

async function refreshCalendarAndTimeline() {
  const seq = ++calTlRefreshSeq;
  const gf = state.byoaInsightsFilters || { platform: "all", source: "all", window: "all" };
  const gqs = new URLSearchParams();
  if (gf.platform && gf.platform !== "all") gqs.set("platform", gf.platform);
  if (gf.source && gf.source !== "all") gqs.set("source", gf.source);
  if (gf.window && gf.window !== "all") gqs.set("window", gf.window);
  const gUrl = "/api/v3/byoa/insights" + (gqs.toString() ? ("?" + gqs.toString()) : "");
  const [calRes, tlRes, insRes, gRes] = await Promise.all([
    api("/api/v3/calendar").catch(() => null),
    api("/api/v3/timeline").catch(() => null),
    api("/api/v3/insights").catch(() => null),
    api(gUrl).catch(() => null),
  ]);
  if (seq !== calTlRefreshSeq) return;
  if (calRes && calRes.ok) state.calendarPlan = calRes;
  if (tlRes && tlRes.ok) state.timelineData = tlRes;
  state.insightsReport = insRes?.report || null; state.snapshots = insRes?.snapshots || [];
  if (gRes && gRes.ok) state.byoaInsights = gRes.dashboard || null;
}

function openScreenshotModal(absPath, title) {
  const modal = $("#shot-modal");
  const img = $("#shot-modal-img");
  const t = $("#shot-modal-title");
  if (!modal || !img) return;
  if (t) t.textContent = title || "发布留证截图";
  img.src = "/api/v3/receipts/screenshot?path=" + encodeURIComponent(absPath);
  modal.classList.add("open");
}

function parseByoaSlotMeta(slot) {
  if (!slot || !slot.notes || typeof slot.notes !== "string") return null;
  if (!slot.notes.startsWith("BYOA_F:")) return null;
  try {
    return JSON.parse(slot.notes.slice("BYOA_F:".length));
  } catch {
    return null;
  }
}

function isSimulatedCalendarSlot(slot) {
  const meta = parseByoaSlotMeta(slot);
  if (meta && meta.simulated) return true;
  if (slot && typeof slot.postUrl === "string" && /^https?:\\/\\/(?:localhost|127\\.0\\.0\\.1)\\/sandbox\\//i.test(slot.postUrl)) return true;
  return false;
}

function calSlotStatusZh(slot) {
  const sim = isSimulatedCalendarSlot(slot);
  const st = slot && slot.status;
  if (st === "archived") return "已撤销";
  if (st === "failed") return "结果未知（禁重发）";
  if (st === "draft") return sim ? "模拟草稿已保存" : "草稿";
  if (st === "published") return sim ? "模拟完成（非线上）" : "已发布";
  if (st === "scheduled") return sim ? "已排期（本机模拟）" : "已排期";
  return st || "未知";
}

function renderSlotActionHtml(slot, safePostFn) {
  const meta = parseByoaSlotMeta(slot);
  const sim = isSimulatedCalendarSlot(slot);
  const parts = [];
  if (meta && meta.editionId) {
    parts.push('<button type="button" class="v3-btn v3-btn-ghost" data-jump-channel-edition="' + esc(meta.editionId) + '" style="height:22px;padding:0 6px;font-size:11px;">打开对应渠道版本</button>');
  } else {
    parts.push('<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(slot.workId) + '" style="height:22px;padding:0 6px;font-size:11px;">查看作品</button>');
  }
  if (sim) {
    parts.push('<span class="v3-meta-inline">模拟回执（非线上）</span>');
  } else if (safePostFn(slot.postUrl)) {
    parts.push('<a class="v3-tl-link" href="' + esc(slot.postUrl) + '" target="_blank" rel="noopener noreferrer">查看原文 ↗</a>');
  }
  return '<span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">' + parts.join('') + '</span>';
}

function renderChannelBadgeHtml(slot) {
  if (isSimulatedCalendarSlot(slot)) {
    return '<span class="v3-ch-badge v3-ch-cua">[本机模拟]</span>';
  }
  const cls = slot.channelType === "postiz_api" ? "v3-ch-postiz" : "v3-ch-cua";
  const lockHtml = slot.singleSessionLock ? ' <span class="v3-ch-badge v3-ch-lock">' + uiIcon('lock', 11) + ' 单会话锁</span>' : "";
  return '<span class="v3-ch-badge ' + cls + '">[' + esc(slot.channelBadge || "BYO-CUA") + ']</span>' + lockHtml;
}

function formatMetricsText(m) {
  if (!m) return "";
  const parts = [];
  if (typeof m.views === "number") parts.push(m.views + " 阅读");
  if (typeof m.likes === "number") parts.push(m.likes + " 赞");
  if (typeof m.saves === "number") parts.push(m.saves + " 藏");
  if (typeof m.comments === "number") parts.push(m.comments + " 评");
  return parts.join(" · ");
}

function renderCalendar() {
  const c = $("#content");
  const plan = state.calendarPlan || { slots: [], byDate: {}, unscheduledWorks: [], postizConfigured: false, xhsSingleSessionLockWarning: "" };
  const activeByDate = {};
  const archivedSlots = [];
  for (const [dk, list] of Object.entries(plan.byDate || {})) {
    const active = [];
    for (const s of (list || [])) {
      if (s && s.status === "archived") archivedSlots.push(s);
      else active.push(s);
    }
    if (active.length > 0) activeByDate[dk] = active;
  }
  const dates = Object.keys(activeByDate).sort((a, b) => b.localeCompare(a));
  const workOptions = (state.works || []).map((w) => '<option value="' + esc(w.workId) + '">' + esc(cleanTitle(w.title || w.workId, 36)) + '</option>').join("");
  const todayStr = new Date().toISOString().slice(0, 10);

  let html = '<div class="v3-p2-wrap">';
  html += '<div class="v3-lock-banner">' +
    '<span>小红书通道启用单会话锁：同一时间仅允许 1 个浏览器会话操作后台，避免并发多开标签页。</span>' +
    '<span class="v3-ch-badge ' + (plan.postizConfigured ? "v3-ch-postiz" : "v3-ch-cua") + '">' +
      (plan.postizConfigured ? "外部 API 已连接" : "离线计划模式（未配置 API 密钥）") +
    '</span>' +
  '</div>';

  html += '<div class="v3-p2-bar">' +
    '<strong style="font-size:12.5px;">快速排期：</strong>' +
    '<select class="v3-p2-select" id="cal-work-select">' + (workOptions || '<option value="">无作品包</option>') + '</select>' +
    '<select class="v3-p2-select" id="cal-platform-select">' +
      '<option value="xhs">小红书（人工交接 · 单会话锁）</option>' +
      '<option value="wechat">微信公众号（人工交接）</option>' +
      '<option value="jike">即刻（人工交接）</option>' +
      '<option value="zhihu">知乎（人工交接）</option>' +
      '<option value="juejin">稀土掘金（人工交接）</option>' +
      '<option value="bilibili">B 站（人工交接）</option>' +
      '<option value="x">X (Twitter)（自动接口）</option>' +
      '<option value="devto">Dev.to（自动接口）</option>' +
      '<option value="bluesky">Bluesky（自动接口）</option>' +
      '<option value="linkedin">LinkedIn（自动接口）</option>' +
      '<option value="youtube">YouTube（自动接口）</option>' +
    '</select>' +
    '<input type="date" class="v3-p2-input" id="cal-date-input" value="' + todayStr + '" />' +
    '<input type="text" class="v3-p2-input" id="cal-wave-input" placeholder="波次如 W2" style="width:96px;" />' +
    '<button class="v3-btn v3-btn-primary" id="btn-add-schedule">排入日历</button>' +
  '</div>';

  if (state.calendarMode === "month") {
    const anchor = dates[0] || todayStr;
    const yr = Number(anchor.slice(0, 4)) || new Date().getFullYear();
    const mo = (Number(anchor.slice(5, 7)) || (new Date().getMonth() + 1)) - 1;
    const firstDay = new Date(Date.UTC(yr, mo, 1));
    const startOffset = (firstDay.getUTCDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(Date.UTC(yr, mo + 1, 0)).getUTCDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const monthLabel = yr + ' 年 ' + String(mo + 1).padStart(2, '0') + ' 月（点击任意日期可直接填入排期）';
    html += '<div class="v3-month-wrap">' +
      '<div style="font-size:13px;font-weight:700;color:var(--text-1);">' + esc(monthLabel) + '</div>' +
      '<div class="v3-month-hd"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
      '<div class="v3-month-grid">';
    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startOffset + 1;
      const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
      const cellDate = inMonth ? (yr + '-' + String(mo + 1).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0')) : '';
      const cellSlots = cellDate ? (activeByDate[cellDate] || []) : [];
      const isToday = cellDate === todayStr;
      html += '<div class="v3-month-cell ' + (inMonth ? '' : 'muted') + (isToday ? ' today' : '') + '"' + (cellDate ? ' data-pick-cal-date="' + esc(cellDate) + '"' : '') + '>' +
        '<div class="v3-month-num"><span>' + (inMonth ? dayNum : '') + '</span>' + (cellSlots.length ? '<span class="v3-meta-inline tabular">' + cellSlots.length + '条</span>' : '') + '</div>' +
        cellSlots.slice(0, 3).map((s) =>
          '<div class="v3-month-pill ' + (s.channelType === 'postiz_api' ? 'postiz' : 'cua') + '" title="' + esc(s.platformLabel + ' · ' + s.workTitle) + '">' + esc(s.platformLabel) + ' · ' + esc(s.workTitle.slice(0, 10)) + '</div>'
        ).join('') +
        (cellSlots.length > 3 ? '<div class="v3-meta-inline">+' + (cellSlots.length - 3) + ' 更多</div>' : '') +
      '</div>';
    }
    html += '</div>';
    const focusDate = state.selectedMonthDate || dates[0] || todayStr;
    const focusSlots = activeByDate[focusDate] || [];
    html += '<div class="v3-tl-card" style="margin-top:4px;">' +
      '<div class="v3-tl-head">' +
        '<strong style="font-size:13px;">当日排期明细（' + esc(focusDate) + ' · ' + focusSlots.length + ' 项）</strong>' +
        (focusSlots.length > 0 ? '<button type="button" class="v3-btn v3-btn-sm" id="btn-copy-day-cua" data-day-cua="' + esc(focusDate) + '">复制当日 CUA 任务清单</button>' : '') +
      '</div>';
    if (focusSlots.length === 0) {
      html += '<div style="font-size:12px;color:var(--text-3);">当天暂无排期，已将日期填入上方快速排期栏，可直接排入作品。</div>';
    } else {
      html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:6px;">' +
        focusSlots.map((s) =>
          '<div class="v3-cal-slot">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
              '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + '</strong>' +
              '<span>' + renderChannelBadgeHtml(s) + '</span>' +
            '</div>' +
            '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
              '<span>' + esc(calSlotStatusZh(s)) + (s.wave ? ' · ' + esc(s.wave) : '') + '</span>' +
              renderSlotActionHtml(s, safePost) +
            '</div>' +
          '</div>'
        ).join('') +
      '</div>';
    }
    html += '</div></div>';
  } else if (dates.length === 0) {
    html += '<div class="v3-tl-card"><div style="color:var(--text-2);font-size:13px;">' +
      (archivedSlots.length > 0
        ? '当前没有待发布的排期，可在下方展开查看历史与已撤销记录。'
        : '当前没有待发布的排期。你可以使用上方表单快速排期，或先在「渠道适配」中安排稿件。') +
      '</div></div>';
  } else {
    html += '<div class="v3-cal-grid">';
    for (const d of dates) {
      const slots = activeByDate[d] || [];
      html += '<div class="v3-cal-day">';
      html += '<div class="v3-cal-day-hd"><span>' + esc(d) + '</span><span class="v3-meta-inline tabular">' + slots.length + ' 项</span></div>';
      for (const s of slots) {
        html += '<div class="v3-cal-slot">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + '</strong>' +
            '<span>' + renderChannelBadgeHtml(s) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
            '<span>' + esc(calSlotStatusZh(s)) + (s.wave ? ' · ' + esc(s.wave) : '') + '</span>' +
            renderSlotActionHtml(s, safePost) +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    html += '</div>';
  }

  if (archivedSlots.length > 0) {
    html += '<details class="v3-tl-card" style="margin-top:8px;">' +
      '<summary style="font-size:13px;font-weight:600;cursor:pointer;">历史与已撤销排期（' + archivedSlots.length + ' 项 · 不计入活跃排期）</summary>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:8px;">' +
      archivedSlots.map((s) =>
        '<div class="v3-cal-slot" style="opacity:0.8;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:12.5px;">' + esc(s.platformLabel) + ' · ' + esc(s.date) + '</strong>' +
            '<span>' + renderChannelBadgeHtml(s) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + esc(s.workTitle) + '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--text-3);gap:6px;flex-wrap:wrap;">' +
            '<span>' + esc(calSlotStatusZh(s)) + '</span>' +
            renderSlotActionHtml(s, safePost) +
          '</div>' +
        '</div>'
      ).join('') +
      '</div></details>';
  }
  if (plan.unscheduledWorks && plan.unscheduledWorks.length > 0) {
    html += '<div class="v3-tl-card">' +
      '<div style="font-weight:700;font-size:13px;margin-bottom:6px;">待排期作品包（' + plan.unscheduledWorks.length + ' · 点击任意卡片快速填入上方排期栏）</div>' +
      '<div class="v3-story-chips">' +
        plan.unscheduledWorks.map((w) => {
          const wEntry = findWorkEntry(w.workId);
          const label = cleanTitle(w.title || (wEntry && wEntry.title) || w.workId, 28);
          return '<button type="button" class="v3-ch-badge v3-unsched-chip ' + (w.preflightOk ? "v3-ch-postiz" : "v3-ch-lock") + '" data-pick-unsched="' + esc(w.workId) + '" title="' + esc(w.workId) + '">' +
            esc(label) + '（' + (w.preflightOk ? "可排期" : "待修红线") + '）' +
          '</button>';
        }).join("") +
      '</div>' +
    '</div>';
  }
  html += '</div>';
  c.innerHTML = html;

  const btnAdd = $("#btn-add-schedule");
  if (btnAdd) {
    btnAdd.onclick = async () => {
      const workId = $("#cal-work-select").value;
      const platform = $("#cal-platform-select").value;
      const scheduledAt = $("#cal-date-input").value;
      const wave = $("#cal-wave-input").value.trim();
      if (!workId || !scheduledAt) return toast("请选择作品包与日期");
      try {
        await api("/api/v3/calendar/schedule", {
          method: "POST",
          body: JSON.stringify({ workId, workTitle: findWorkEntry(workId)?.title, platform, scheduledAt, wave }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已排入发布日历");
      } catch (e) { toast("排期失败：" + e.message); }
    };
  }
  c.querySelectorAll("[data-pick-cal-date]").forEach((el) => {
    el.onclick = () => {
      state.selectedMonthDate = el.dataset.pickCalDate;
      renderCalendar();
      const inp = $("#cal-date-input");
      if (inp) inp.value = state.selectedMonthDate;
      toast("已选中排期日期：" + state.selectedMonthDate);
    };
  });
  const btnDayCua = $("#btn-copy-day-cua");
  if (btnDayCua) {
    btnDayCua.onclick = async () => {
      const d = btnDayCua.dataset.dayCua || "";
      const slots = (plan.byDate && plan.byDate[d]) || [];
      const lines = [
        "【Aimake Studio 当日发布/巡检任务清单 · " + d + "】",
        "安全边界：小红书通道严格单会话锁（禁止并发多开），所有中文平台默认 Draft-First 发布前截图确认。",
        "",
        ...slots.map((s, idx) =>
          (idx + 1) + ". [" + (s.channelBadge || "BYO-CUA") + "] " + s.platformLabel + " — " + s.workTitle + " (" + s.workId + ") | 状态: " + s.status + (safePost(s.postUrl) ? " | 原文: " + s.postUrl : "")
        ),
      ];
      await navigator.clipboard?.writeText(lines.join("\\n")).catch(() => {});
      toast("已复制 " + d + " 当日 CUA 任务清单（" + slots.length + " 项）");
    };
  }
  c.querySelectorAll("[data-jump-work]").forEach((btn) => {
    btn.onclick = () => openWork(btn.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-jump-channel-edition]").forEach((btn) => {
    btn.onclick = async () => {
      state.channelSelectedEditionId = btn.dataset.jumpChannelEdition;
      state.view = "channels";
      await refreshByoaChannels();
      render();
    };
  });
  if (state.selectedWorkId && $("#cal-work-select")) {
    const sel = $("#cal-work-select");
    if (Array.from(sel.options).some((o) => o.value === state.selectedWorkId)) {
      sel.value = state.selectedWorkId;
    }
  }
  c.querySelectorAll("[data-pick-unsched]").forEach((el) => {
    el.onclick = () => {
      const sel = $("#cal-work-select");
      if (sel) { sel.value = el.dataset.pickUnsched; toast("已选中待排期作品：" + el.dataset.pickUnsched); }
    };
  });
}

function renderTimeline() {
  const c = $("#content");
  const tl = state.timelineData || { chronological: [], workStories: [], totalPublished: 0, totalReceipts: 0 };
  const workOptions = (state.works || []).map(w => '<option value="' + esc(w.workId) + '"' + (w.workId === state.selectedWorkId ? ' selected' : '') + '>' + esc(w.title) + '</option>').join("");

  let html = '<div class="v3-p2-wrap">';
  html += '<div class="v3-p2-bar">' +
    '<strong style="font-size:12.5px;">录入发布回执：</strong>' +
    '<select class="v3-p2-select" id="rcpt-work-select">' + (workOptions || '<option value="">请选择作品</option>') + '</select>' +
    '<select class="v3-p2-select" id="rcpt-platform-select">' +
      '<option value="xhs">小红书</option><option value="wechat">微信公众号</option><option value="zhihu">知乎</option>' +
      '<option value="juejin">稀土掘金</option><option value="jike">即刻</option><option value="bilibili">B 站</option>' +
      '<option value="x">X (Twitter)</option><option value="devto">Dev.to</option><option value="bluesky">Bluesky</option>' +
    '</select>' +
    '<input type="url" class="v3-p2-input" id="rcpt-url-input" placeholder="线上原文 URL" style="min-width:240px;flex:1;" />' +
    '<input type="text" class="v3-p2-input" id="rcpt-shot-input" placeholder="可选：本地留证截图绝对路径" style="width:200px;" />' +
    '<button class="v3-btn v3-btn-primary" id="btn-record-receipt">写入台账</button>' +
  '</div>';

  if (state.timelineMode === "story") {
    const stories = tl.workStories || [];
    if (stories.length === 0) {
      html += '<div class="v3-tl-card">暂无已发布作品记录。</div>';
    } else {
      html += '<div class="v3-story-grid">';
      for (const st of stories) {
        html += '<div class="v3-story-card">' +
          '<div class="v3-tl-head">' +
            '<strong style="font-size:14px;">' + esc(st.workTitle) + '</strong>' +
            '<span style="display:inline-flex;align-items:center;gap:6px;">' +
              '<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(st.workId) + '" style="height:22px;padding:0 6px;font-size:11px;">查看作品</button>' +
              '<span class="v3-meta-inline tabular">' + st.publishedCount + '/' + st.totalChannels + ' 已上线</span>' +
            '</span>' +
          '</div>' +
          '<div style="font-size:11.5px;color:var(--text-3);font-family:var(--font-mono);">' + esc(st.workId) + ' · 首发 ' + esc((st.firstPublishedAt || "").slice(0, 10)) + '</div>' +
          '<div class="v3-story-chips">' +
            st.channels.map((ch) => {
              const mTxt = formatMetricsText(ch.metrics);
              const badge = safePost(ch.postUrl)
                ? '<a class="v3-tl-link" href="' + esc(ch.postUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ch.platformLabel) + (mTxt ? ' · ' + esc(mTxt) : '') + ' ↗</a>'
                : '<span class="v3-ch-badge v3-ch-cua">' + esc(ch.platformLabel) + ' (' + esc(ch.status) + ')' + (mTxt ? ' · ' + esc(mTxt) : '') + '</span>';
              const shotBtn = ch.screenshotPath
                ? ' <button class="v3-btn" data-shot-path="' + esc(ch.screenshotPath) + '" data-shot-title="' + esc(ch.workTitle + ' · ' + ch.platformLabel) + '" style="height:22px;padding:0 6px;font-size:11px;">留证图</button>'
                : '';
              return '<span style="display:inline-flex;align-items:center;gap:4px;">' + badge + shotBtn + '</span>';
            }).join("") +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
  } else {
    const entries = tl.chronological || [];
    if (entries.length === 0) {
      html += '<div class="v3-tl-card">暂无已发布回执。可使用上方表单录入真实上线链接与留证截图。</div>';
    } else {
      html += '<div class="v3-tl-list">';
      for (const e of entries) {
        const mTxt = formatMetricsText(e.metrics);
        html += '<div class="v3-tl-card">' +
          '<div class="v3-tl-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="v3-meta-inline tabular">' + esc((e.publishedAt || "").slice(0, 10)) + '</span>' +
              '<strong>' + esc(e.workTitle) + '</strong>' +
              renderChannelBadgeHtml(e) +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="v3-btn v3-btn-ghost" data-jump-work="' + esc(e.workId) + '" style="height:24px;padding:0 8px;font-size:11px;">查看作品</button>' +
              (safePost(e.postUrl)
                ? '<a class="v3-tl-link" href="' + esc(e.postUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(e.platformLabel) + ' 原文 ↗</a>' +
                  '<button type="button" class="v3-btn" data-inspect-work="' + esc(e.workId) + '" data-inspect-title="' + esc(e.workTitle) + '" data-inspect-plat="' + esc(e.platform) + '" data-inspect-label="' + esc(e.platformLabel) + '" data-inspect-url="' + esc(e.postUrl) + '" style="height:26px;padding:0 9px;font-size:11.5px;">复制巡检指令</button>'
                : '<span class="v3-ch-badge v3-ch-cua">' + esc(e.platformLabel) + ' · ' + esc(e.status) + '</span>') +
              (e.screenshotPath
                ? '<button class="v3-btn" data-shot-path="' + esc(e.screenshotPath) + '" data-shot-title="' + esc(e.workTitle + ' · ' + e.platformLabel) + '" style="height:26px;padding:0 9px;font-size:11.5px;">查看留证截图</button>'
                : '') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--text-2);">' +
            '<span style="font-family:var(--font-mono);color:var(--text-3);">' + esc(e.workId) + '</span>' +
            (mTxt ? '<span style="color:var(--text);font-weight:600;">' + uiIcon('chart', 12) + ' ' + esc(mTxt) + '</span>' : '') +
            (e.notes ? '<span>' + esc(e.notes) + '</span>' : '') +
          '</div>' +
        '</div>';
      }
      html += '</div>';
    }
  }
  html += '</div>';
  c.innerHTML = html;

  c.querySelectorAll("[data-jump-work]").forEach((btn) => {
    btn.onclick = () => openWork(btn.dataset.jumpWork, "works");
  });
  c.querySelectorAll("[data-shot-path]").forEach((btn) => {
    btn.onclick = () => openScreenshotModal(btn.dataset.shotPath, btn.dataset.shotTitle);
  });
  c.querySelectorAll("[data-inspect-url]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        const res = await api("/api/v3/works/cua-prompt", {
          method: "POST",
          body: JSON.stringify({
            workId: btn.dataset.inspectWork,
            workTitle: btn.dataset.inspectTitle,
            platform: btn.dataset.inspectPlat,
            platformLabel: btn.dataset.inspectLabel,
            inspectUrl: btn.dataset.inspectUrl,
            window: "T+24h",
          }),
        });
        await navigator.clipboard?.writeText(res.prompt || "").catch(() => {});
        toast("已复制 " + (btn.dataset.inspectLabel || "") + " BYO-CUA 巡检指令，发给 CUA 即可自动读数回填");
      } catch (e) { toast("生成巡检指令失败：" + e.message); }
    };
  });

  const btnRec = $("#btn-record-receipt");
  if (btnRec) {
    btnRec.onclick = async () => {
      const workId = $("#rcpt-work-select").value;
      const platform = $("#rcpt-platform-select").value;
      const postUrl = $("#rcpt-url-input").value.trim();
      const screenshotPath = $("#rcpt-shot-input").value.trim();
      if (!workId || !platform) return toast("请选择作品和平台");
      try {
        await api("/api/v3/receipts", {
          method: "POST",
          body: JSON.stringify({ workId, workTitle: findWorkEntry(workId)?.title, platform, status: "published", postUrl: postUrl || undefined, screenshotPath: screenshotPath || undefined }),
        });
        await refreshCalendarAndTimeline();
        render();
        toast("已保存发布回执");
      } catch (e) { toast("写入失败：" + e.message); }
    };
  }
}


function safePost(value) {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}
function renderWindowComparison() {
  const rows = new Map();
  const windows = ["T+24h", "T+7d", "T+30d"];
  for (const e of (state.snapshots || [])) {
    if (!windows.includes(e.window)) continue;
    const k = JSON.stringify([e.workId,e.platform,e.account||"",e.postId||e.postUrl||""]);
    if (!rows.has(k)) rows.set(k, {});
    const row = rows.get(k);
    if (!row[e.window] || Date.parse(e.ts) >= Date.parse(row[e.window].ts)) row[e.window] = e;
  }
  let out = '<div class="v3-tl-card"><div class="v3-tl-head"><strong>单篇表现</strong><span class="v3-meta-inline">各窗口取最后一条累计快照 · — 表示缺测</span></div>';
  if (!rows.size) return out + '<p>在下方录入阅读和收藏数据，比较发布后 24 小时、7 天与 30 天的表现。</p></div>';
  for (const row of rows.values()) {
    const e = Object.values(row)[0], work = findWorkEntry(e.workId);
    const title = work?.title || e.workTitle || e.workId;
    const peak = Math.max(1,...Object.values(row).map(s=>s.metrics.views || 0));
    out += '<div class="v3-tl-head"><button class="v3-btn" data-analyze-work="'+esc(e.workId)+'">'+esc(title)+'</button><span>'+esc(e.platform)+' · '+esc(e.account || "账号未标注")+'</span></div>';
    out += '<div class="v3-windows">'+windows.map((w,i)=>{
      const snap = row[w], views = snap?.metrics.views, saves = snap?.metrics.saves;
      const rate = views > 0 && Number.isFinite(saves) ? (saves*100/views).toFixed(1)+"%" : "—";
      return '<div><small>'+["24 小时","7 天","30 天"][i]+'</small><div class="v3-heat-bar"><div class="v3-heat-fill" style="width:'+Math.min(100,Math.max(0,Number(views)||0)/peak*100)+'%"></div></div><b>阅读 '+esc(String(views??"—"))+'</b><div>收藏 '+esc(String(saves??"—"))+' · 收藏率 '+rate+'</div><small>'+ (snap ? esc(new Date(snap.ts).toLocaleString()) : '待补录')+'</small></div>';
    }).join("")+'</div>';
  }
  return out+'</div>';
}
function renderByoaInsightsSvg(post) {
  const pts = (post && post.orderedPoints) || [];
  if (!pts.length) return '<div style="font-size:12px;color:var(--text-2);">暂无曲线数据</div>';
  const w = 360, h = 110, pad = 22;
  const maxViews = Math.max(1, ...pts.map((p) => (p.snapshot && typeof p.snapshot.views === "number" ? p.snapshot.views : 0)));
  const stepX = pts.length === 1 ? 0 : (w - pad * 2) / (pts.length - 1);
  const coords = pts.map((p, idx) => {
    const v = p.snapshot && typeof p.snapshot.views === "number" ? p.snapshot.views : 0;
    const x = pts.length === 1 ? w / 2 : pad + idx * stepX;
    const y = h - pad - (v / maxViews) * (h - pad * 2);
    return { x: Math.round(x), y: Math.round(y), p, v };
  });
  const segments = [];
  let curSeg = [];
  let breakMarkers = "";
  for (let i = 0; i < coords.length; i++) {
    const c = coords[i];
    if (i > 0 && c.p.seriesBreakFromPrev) {
      if (curSeg.length > 1) segments.push(curSeg);
      const midX = Math.round((coords[i - 1].x + c.x) / 2);
      breakMarkers += '<line x1="' + midX + '" y1="10" x2="' + midX + '" y2="' + (h - 20) + '" stroke="#b45309" stroke-width="1" stroke-dasharray="3,3" />' +
        '<text x="' + midX + '" y="10" text-anchor="middle" font-size="9" fill="#b45309">口径断开</text>';
      curSeg = [c];
    } else {
      curSeg.push(c);
    }
  }
  if (curSeg.length > 1) segments.push(curSeg);
  const polylines = segments
    .map((seg) => '<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="' + seg.map((c) => c.x + "," + c.y).join(" ") + '" />')
    .join("");
  const singleBaseline = coords.length === 1
    ? '<line x1="' + pad + '" y1="' + coords[0].y + '" x2="' + (w - pad) + '" y2="' + coords[0].y + '" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="4,4" />' +
      '<text x="' + (w - pad) + '" y="' + Math.max(12, coords[0].y - 6) + '" text-anchor="end" font-size="10" fill="currentColor" opacity="0.55">单时间窗样本</text>'
    : "";
  const dots = coords.map((c) => {
    const sr = c.p.saveRateDisplay || "不可算";
    const lbl = c.p.window + ": " + c.v + " 阅读 / 收藏率 " + sr + (c.p.deltaBlockedReason ? (" / " + c.p.deltaBlockedReason) : "");
    return '<circle cx="' + c.x + '" cy="' + c.y + '" r="5" fill="' + (c.p.seriesBreakFromPrev ? "#b45309" : "var(--ink)") + '" style="cursor:pointer;" data-g-drill-post="' + esc(post.postKey) + '" data-g-drill-win="' + esc(c.p.window) + '"><title>' + esc(lbl) + '</title></circle>' +
      '<text x="' + c.x + '" y="' + (h - 6) + '" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">' + esc(c.p.window) + '</text>' +
      '<text x="' + c.x + '" y="' + Math.max(12, c.y - 8) + '" text-anchor="middle" font-size="10" fill="currentColor">' + esc(String(c.v)) + '</text>';
  }).join("");
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;max-width:440px;height:110px;display:block;overflow:visible;">' +
    singleBaseline +
    polylines +
    breakMarkers +
    dots +
  '</svg>';
}

function renderByoaPostListItemsHtml(visiblePosts, activePost) {
  let out = "";
  for (const post of visiblePosts) {
    const isSel = activePost && activePost.postKey === post.postKey;
    const latestPt = (post.orderedPoints || [])[post.orderedPoints.length - 1] || null;
    const latestViews = latestPt && latestPt.snapshot && latestPt.snapshot.views !== null ? latestPt.snapshot.views : "缺测";
    const latestRate = latestPt ? latestPt.saveRateDisplay : "不可算";
    out += '<button type="button" class="g-post-item' + (isSel ? ' active' : '') + '" aria-pressed="' + (isSel ? 'true' : 'false') + '" data-g-select-post="' + esc(post.postKey) + '">' +
      '<span class="g-post-item-title">' + esc(post.title) + '</span>' +
      '<span class="g-post-item-meta"><span>' + esc(post.platform) + ' · ' + esc(post.account) + '</span><span class="tabular">阅 ' + esc(String(latestViews)) + ' · 藏率 ' + esc(latestRate) + '</span></span>' +
    '</button>';
  }
  return out || '<div class="v3-meta-inline" style="padding:8px;">无匹配帖子</div>';
}

function renderByoaSelectedPostInnerHtml(post) {
  return '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
    '<div><strong>' + esc(post.title) + '</strong> <span class="v3-meta-inline">' + esc(post.platform) + ' · ' + esc(post.account) + ' · ' + esc(post.format) + '</span></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      (post.seriesBreaks && post.seriesBreaks.length ? '<span class="v3-ch-badge v3-ch-lock">口径断开: ' + esc(post.seriesBreaks.join(",")) + '</span>' : '') +
      (post.backfillWindows && post.backfillWindows.length ? '<span class="v3-ch-badge v3-ch-cua">补录: ' + esc(post.backfillWindows.join(",")) + '</span>' : '') +
      (post.sourceWorkId ? '<button class="v3-btn" data-g-open-work="' + esc(post.sourceWorkId) + '" style="height:24px;padding:0 8px;font-size:11px;">回看来源稿' + (post.sourceBaseRev ? ' (' + esc(post.sourceBaseRev) + ')' : '') + '</button>' : '') +
      (post.liveUrl ? '<a class="v3-btn" href="' + esc(post.liveUrl) + '" target="_blank" rel="noopener noreferrer" style="height:24px;padding:0 8px;font-size:11px;text-decoration:none;display:inline-flex;align-items:center;">上线链接</a>' : '') +
    '</div>' +
  '</div>' +
  renderByoaInsightsSvg(post) +
  '<div class="g-desktop-table"><table style="width:100%;border-collapse:collapse;font-size:12px;">' +
    '<thead><tr style="text-align:left;border-bottom:1px solid var(--border,#e2e8f0);"><th>窗口</th><th>阅读</th><th>收藏</th><th>收藏率</th><th>增量</th><th>来源/时区</th><th>状态/缺测</th><th>同类基线</th></tr></thead>' +
    '<tbody>' +
      (post.orderedPoints || []).map((pt) => {
        const s = pt.snapshot;
        const bl = post.baselines && post.baselines[pt.window];
        const deltaTxt = pt.deltaBlockedReason ? "口径断开，不算增量" : ((pt.viewsDeltaFromPrev !== null ? ((pt.viewsDeltaFromPrev >= 0 ? "+" : "") + pt.viewsDeltaFromPrev + " 阅") : "-") + " / " + (pt.savesDeltaFromPrev !== null ? ((pt.savesDeltaFromPrev >= 0 ? "+" : "") + pt.savesDeltaFromPrev + " 藏") : "-"));
        const flags = [];
        if (pt.missingFields && pt.missingFields.length) flags.push("缺测:" + pt.missingFields.join(","));
        if (pt.unavailableFields && pt.unavailableFields.length) flags.push("不可见:" + pt.unavailableFields.join(","));
        if (pt.zeroFields && pt.zeroFields.length) flags.push("真实零:" + pt.zeroFields.join(","));
        if (s.authExpired) flags.push("授权过期");
        if (s.revision > 1) flags.push("修订 v" + s.revision);
        return '<tr style="border-bottom:1px solid var(--border,#f1f5f9);">' +
          '<td><strong>' + esc(pt.window) + '</strong></td>' +
          '<td class="tabular">' + (s.views === null ? "缺测" : esc(String(s.views))) + '</td>' +
          '<td class="tabular">' + (s.saves === null ? "缺测" : esc(String(s.saves))) + '</td>' +
          '<td class="tabular">' + esc(pt.saveRateDisplay) + '</td>' +
          '<td class="tabular">' + esc(deltaTxt) + '</td>' +
          '<td>' + esc(s.source) + ' · ' + esc(s.displayLocalTime || s.capturedAtUtc) + '</td>' +
          '<td><details><summary style="cursor:pointer;">' + esc(flags.length ? ("共 " + flags.length + " 项提醒") : "完整") + '</summary><div style="padding-top:4px;font-size:11px;color:var(--text-2);">' + esc(flags.length ? flags.join(" / ") : "无缺测") + ' · ' + esc(pt.roiDisplay) + '</div></details></td>' +
          '<td>' + (bl ? esc(bl.sampleSize === 0 ? bl.diffDisplay : (bl.diffDisplay + "（同类 n=" + bl.sampleSize + (bl.canRecommendAllocation ? "）" : "，仅描述）"))) : "-") + '</td>' +
        '</tr>';
      }).join("") +
    '</tbody></table></div>' +
  '<div class="g-mobile-cards">' +
    (post.orderedPoints || []).map((pt) => {
      const s = pt.snapshot;
      const bl = post.baselines && post.baselines[pt.window];
      const flags = [];
      if (pt.missingFields && pt.missingFields.length) flags.push("缺测：" + pt.missingFields.join("、"));
      if (pt.unavailableFields && pt.unavailableFields.length) flags.push("不可见：" + pt.unavailableFields.join("、"));
      if (pt.zeroFields && pt.zeroFields.length) flags.push("真实零：" + pt.zeroFields.join("、"));
      if (s.authExpired) flags.push("授权过期");
      return '<div class="g-win-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>窗口 ' + esc(pt.window) + '</strong><span class="v3-meta-inline">' + esc(s.source) + '</span></div>' +
        '<div class="g-win-card-grid">' +
          '<div class="g-win-card-kv"><small>阅读</small><b>' + (s.views === null ? "缺测" : esc(String(s.views))) + '</b></div>' +
          '<div class="g-win-card-kv"><small>收藏</small><b>' + (s.saves === null ? "缺测" : esc(String(s.saves))) + '</b></div>' +
          '<div class="g-win-card-kv"><small>收藏率</small><b>' + esc(pt.saveRateDisplay) + '</b></div>' +
          '<div class="g-win-card-kv"><small>同类基线</small><b>' + (bl ? esc(bl.diffDisplay) : "—") + '</b></div>' +
        '</div>' +
        '<details><summary style="cursor:pointer;font-size:11.5px;color:var(--text-2);">缺测与口径明细</summary><div style="margin-top:4px;font-size:11px;color:var(--text-2);">' +
          '时区：' + esc(s.displayLocalTime || s.capturedAtUtc) + '<br>' +
          (bl ? ('样本 n=' + bl.sampleSize + (bl.canRecommendAllocation ? '' : '（仅描述）') + '<br>') : '') +
          esc(flags.length ? flags.join("；") : "字段完整") + ' · ' + esc(pt.roiDisplay) +
        '</div></details>' +
      '</div>';
    }).join("") +
  '</div>';
}

function renderByoaInsightsSection() {
  const g = state.byoaInsights || {
    generatedAtUtc: "",
    timersEnabled: false,
    timerNotice: "默认不开启任何后台定时抓取或提醒任务",
    totalSnapshots: 0,
    validPostCount: 0,
    sampleCount: 0,
    legacyLedgerCount: 0,
    importedCount: 0,
    best7dSummary: "暂无 7 天完整样本",
    revisionCount: 0,
    posts: [],
    learnings: [],
    confirmedNextRoundLearnings: [],
    feedbackLog: [],
    emptyNotice: "尚未导入任何非模拟流量快照。",
  };
  const gf = state.byoaInsightsFilters || { platform: "all", source: "all", window: "all" };
  const posts = Array.isArray(g.posts) ? g.posts : [];
  const selectedPost = posts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || posts[0] || null;
  const learnings = Array.isArray(g.learnings) ? g.learnings : [];
  const confirmedLearnings = Array.isArray(g.confirmedNextRoundLearnings) ? g.confirmedNextRoundLearnings : [];
  const fbPrev = state.byoaInsightsFeedbackPreview;

  let h = '<div class="v3-tl-card" id="byoa-g-panel" style="display:flex;flex-direction:column;gap:12px;">';
  h += '<div class="v3-tl-head" style="flex-wrap:wrap;gap:8px;">' +
    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<strong style="font-size:14px;">流量快照、同类基线与复盘闭环（仅导入数据）</strong>' +
      '<span class="v3-ch-badge v3-ch-lock">定时任务：已关闭</span>' +
      '<span class="v3-ch-badge v3-ch-cua">模拟草稿已隔离</span>' +
    '</div>' +
    '<span class="v3-meta-inline tabular">有效帖 ' + (g.validPostCount || posts.length) + ' · 样本 ' + (g.sampleCount || g.totalSnapshots) + '（导入 ' + (g.importedCount || 0) + ' / 旧台账 ' + (g.legacyLedgerCount || 0) + '）· 修订 ' + (g.revisionCount || 0) + ' 次</span>' +
  '</div>';

  // Filters
  h += '<div class="v3-p2-bar" style="flex-wrap:wrap;gap:8px;">' +
    '<label style="font-size:12px;">平台 <select class="v3-p2-select" id="g-filter-platform">' +
      '<option value="all"' + (gf.platform === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="wechat"' + (gf.platform === "wechat" ? " selected" : "") + '>公众号</option>' +
      '<option value="xhs"' + (gf.platform === "xhs" ? " selected" : "") + '>小红书</option>' +
      '<option value="x"' + (gf.platform === "x" ? " selected" : "") + '>X</option>' +
    '</select></label>' +
    '<label style="font-size:12px;">来源 <select class="v3-p2-select" id="g-filter-source">' +
      '<option value="all"' + (gf.source === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="manual"' + (gf.source === "manual" ? " selected" : "") + '>手动</option>' +
      '<option value="csv"' + (gf.source === "csv" ? " selected" : "") + '>CSV</option>' +
      '<option value="json"' + (gf.source === "json" ? " selected" : "") + '>JSON</option>' +
    '</select></label>' +
    '<label style="font-size:12px;">窗口 <select class="v3-p2-select" id="g-filter-window">' +
      '<option value="all"' + (gf.window === "all" ? " selected" : "") + '>全部</option>' +
      '<option value="24h"' + (gf.window === "24h" ? " selected" : "") + '>T+24h</option>' +
      '<option value="7d"' + (gf.window === "7d" ? " selected" : "") + '>T+7d</option>' +
      '<option value="30d"' + (gf.window === "30d" ? " selected" : "") + '>T+30d</option>' +
      '<option value="quarterly"' + (gf.window === "quarterly" ? " selected" : "") + '>季度</option>' +
    '</select></label>' +
    '<span class="v3-meta-inline">缺成本收益时不标作 ROI；互动合计仅称「事件数」</span>' +
  '</div>';

  // Import panel
  h += '<details id="g-import-details" style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;">' +
    '<summary style="cursor:pointer;font-size:12.5px;font-weight:600;">导入流量快照（JSON / CSV，严禁模拟草稿）</summary>' +
    '<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">' +
      '<textarea id="g-import-payload" rows="4" class="v3-p2-input" style="width:100%;font-family:monospace;font-size:11.5px;" placeholder="粘贴 JSON 数组或 CSV（需包含 platform,account,externalPostId,capturedAt,window 等字段）"></textarea>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '<select class="v3-p2-select" id="g-import-format"><option value="json">JSON</option><option value="csv">CSV</option></select>' +
        '<select class="v3-p2-select" id="g-import-tz"><option value="Asia/Shanghai">Asia/Shanghai</option><option value="America/Los_Angeles">America/Los_Angeles</option><option value="UTC">UTC</option></select>' +
        '<button class="v3-btn v3-btn-primary" id="btn-g-import">导入快照</button>' +
      '</div>' +
    '</div>' +
  '</details>';

  // Empty state or Compact selectable post list (with client search + pagination) + SINGLE selected post detail
  if (!posts.length) {
    h += '<div style="padding:12px;border:1px dashed var(--border,#cbd5e1);border-radius:8px;font-size:12.5px;color:var(--text-2);">' + esc(g.emptyNotice || "尚未导入任何非模拟流量快照。") + '</div>';
  } else {
    const q = (state.byoaInsightsSearchQuery || "").trim().toLowerCase();
    const matchedPosts = q
      ? posts.filter((p) => (p.title + " " + p.account + " " + p.externalPostId + " " + p.platform).toLowerCase().includes(q))
      : posts;
    const limit = state.byoaInsightsPageLimit || 30;
    const visiblePosts = matchedPosts.slice(0, limit);
    const activePost = matchedPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || visiblePosts[0] || selectedPost;

    if (posts.length > 6 || q) {
      h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
        '<input type="search" id="g-post-search" class="v3-p2-input" style="flex:1;min-width:160px;" placeholder="快速筛选帖子标题 / 账号…" value="' + esc(state.byoaInsightsSearchQuery || "") + '" />' +
        '<span class="v3-meta-inline tabular" id="g-post-search-count">显示 ' + visiblePosts.length + ' / ' + matchedPosts.length + ' 篇</span>' +
      '</div>';
    }
    h += '<div class="g-post-list" id="g-post-list">' + renderByoaPostListItemsHtml(visiblePosts, activePost) + '</div>';
    if (matchedPosts.length > visiblePosts.length) {
      h += '<div style="display:flex;justify-content:center;"><button type="button" class="v3-btn" id="btn-g-load-more" style="height:26px;font-size:11.5px;">展开更多（剩余 ' + (matchedPosts.length - visiblePosts.length) + ' 篇）</button></div>';
    }
    if (activePost) {
      h += '<div id="g-selected-detail" style="border:1px solid var(--border-strong);background:var(--surface);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px;">' + renderByoaSelectedPostInnerHtml(activePost) + '</div>';
    }
  }

  // Learning Cards + Inline Editable Form + Counter-Evidence + Confirm / Revoke + Isolated Topic Feedback
  const defaultBl = selectedPost && selectedPost.baselines ? (selectedPost.baselines["7d"] || selectedPost.baselines["24h"] || Object.values(selectedPost.baselines)[0] || null) : null;
  h += '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:4px;">' +
    '<strong style="font-size:13px;">复盘经验卡（已确认可载入下轮：' + confirmedLearnings.length + ' 条）</strong>' +
    '<button class="v3-btn" id="btn-g-new-learning" style="height:26px;padding:0 10px;font-size:11.5px;">' + (state.byoaInsightsLearningFormOpen ? '收起表单' : '+ 新建经验卡') + '</button>' +
  '</div>';

  if (state.byoaInsightsLearningFormOpen) {
    h += '<div class="g-learn-form" id="g-learning-form">' +
      '<label class="g-learn-form-full">经验结论 *<input id="g-learn-conclusion" class="v3-p2-input" placeholder="例如：把实操步骤提前到首屏，7 天收藏率提升" /></label>' +
      '<label class="g-learn-form-full">可验证假设 *<input id="g-learn-hypothesis" class="v3-p2-input" placeholder="例如：仅改变首屏结构可提升收藏率" /></label>' +
      '<label>适用范围<input id="g-learn-scope" class="v3-p2-input" value="' + esc(selectedPost ? (selectedPost.platform + ' · ' + selectedPost.format) : '默认栏目') + '" /></label>' +
      '<label>品牌 ID（隔离）<input id="g-learn-brand" class="v3-p2-input" placeholder="例如 brand-a" /></label>' +
      '<label>项目 ID<input id="g-learn-project" class="v3-p2-input" placeholder="可选" /></label>' +
      '<label>到期日期<input id="g-learn-expires" type="date" class="v3-p2-input" /></label>' +
      '<label class="g-learn-form-full">下轮单变量测试<input id="g-learn-next-test" class="v3-p2-input" value="固定其余条件只改单一变量" /></label>' +
      '<div class="g-learn-form-full" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
        '<span class="v3-meta-inline">绑定证据：' + esc(selectedPost ? (selectedPost.title + ' / 样本 n=' + (defaultBl ? defaultBl.sampleSize : 1)) : '未选择帖子') + '</span>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="v3-btn" id="btn-g-cancel-learning">取消</button>' +
          '<button type="button" class="v3-btn v3-btn-primary" id="btn-g-save-learning">保存为待确认经验</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  if (confirmedLearnings.length) {
    h += '<div id="g-confirmed-next-round" style="border:1px solid var(--border-strong);background:var(--bg-subtle);border-radius:8px;padding:10px 12px;font-size:12px;display:flex;flex-direction:column;gap:4px;">' +
      '<strong>已确认 · 可带入下一轮简报（' + confirmedLearnings.length + ' 条）</strong>' +
      confirmedLearnings.map((cl) =>
        '<div>· ' + esc(cl.conclusion) + ' <span class="v3-meta-inline">' +
          esc(cl.brandId ? ('品牌:' + cl.brandId + ' · ') : '') +
          esc(cl.scope) +
          (cl.sampleSize ? (' · 样本 n=' + cl.sampleSize) : '') +
          (cl.expiresAt ? (' · 至 ' + esc(cl.expiresAt)) : '') +
        '</span></div>'
      ).join("") +
    '</div>';
  }

  if (learnings.length) {
    h += '<div style="display:flex;flex-direction:column;gap:8px;">';
    for (const lc of learnings) {
      const stLabel = lc.status === "confirmed" ? "已确认（已载入下轮）" : lc.status === "downgraded" ? "已降级（有反例）" : lc.status === "revoked" ? "已撤销" : lc.status === "archived" ? "已归档" : "待确认";
      const badgeCls = lc.status === "confirmed" ? "v3-ch-postiz" : lc.status === "downgraded" || lc.status === "revoked" ? "v3-ch-lock" : "v3-ch-cua";
      const showCounter = state.byoaInsightsCounterCardId === lc.id;
      h += '<div style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;font-size:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
          '<div><span class="v3-ch-badge ' + badgeCls + '">' + esc(stLabel) + '</span> <strong>' + esc(lc.conclusion) + '</strong></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (lc.status !== "confirmed" ? '<button class="v3-btn" data-g-confirm="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">确认采纳</button>' : '') +
            '<button class="v3-btn" data-g-counter="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">添加反例</button>' +
            (lc.status !== "revoked" ? '<button class="v3-btn" data-g-revoke="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">撤销</button>' : '') +
            '<button class="v3-btn" data-g-feedback="' + esc(lc.id) + '" style="height:24px;padding:0 8px;font-size:11px;">预览选题回流</button>' +
          '</div>' +
        '</div>' +
        '<div style="color:var(--text-2);margin-top:4px;">假设：' + esc(lc.hypothesis) + ' · 范围：' + esc(lc.scope) +
          (lc.brandId ? (' · 品牌：' + esc(lc.brandId)) : '') +
          (lc.sampleSize ? (' · 样本 n=' + lc.sampleSize) : '') +
          (lc.expiresAt ? (' · 到期：' + esc(lc.expiresAt)) : '') +
          ' · 下轮单变量：' + esc(lc.nextVariableTest) + '</div>' +
        (lc.counterEvidence && lc.counterEvidence.length ? '<div style="color:#b45309;margin-top:4px;">反例（' + lc.counterEvidence.length + '）：' + esc(lc.counterEvidence.map((ce) => ce.summary).join("；")) + '</div>' : '') +
        (showCounter ? (
          '<div data-g-counter-form="' + esc(lc.id) + '" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
            '<input data-g-counter-input="' + esc(lc.id) + '" class="v3-p2-input" style="flex:1;min-width:180px;" placeholder="输入新增反例说明" />' +
            '<button type="button" class="v3-btn v3-btn-primary" data-g-counter-submit="' + esc(lc.id) + '" style="height:28px;padding:0 10px;font-size:11.5px;">提交反例</button>' +
            '<button type="button" class="v3-btn" data-g-counter-cancel="' + esc(lc.id) + '" style="height:28px;padding:0 10px;font-size:11.5px;">取消</button>' +
          '</div>'
        ) : '') +
      '</div>';
    }
    h += '</div>';
  } else {
    h += '<div class="v3-meta-inline">暂无复盘经验卡。</div>';
  }

  if (fbPrev) {
    h += '<div id="g-feedback-preview" style="border:1px solid var(--border-strong);background:var(--surface);border-radius:8px;padding:10px 12px;font-size:12px;">' +
      '<strong>选题回流结果（' + esc(fbPrev.mode) + '）：</strong>' + esc(fbPrev.reason) +
      '<div style="color:var(--text-2);margin-top:4px;white-space:pre-wrap;">' + esc(fbPrev.body) + '</div>' +
    '</div>';
  }

  h += '</div>';
  return h;
}

function renderInsights() {
  const c = $("#content");
  const prevScrollTop = c ? c.scrollTop : 0;
  const prevListEl = $("#g-post-list");
  const prevListScroll = prevListEl ? prevListEl.scrollTop : 0;
  const r = state.insightsReport || {
    sampleCount: 0,
    lowConfidence: true,
    kpis: { weightedHeatIndex: 0, highIntentRatePct: 0, topRoiPlatform: "暂无数据", topRoiPlatformScore: 0, pendingDecisionsCount: 0 },
    platformSummaries: [],
    recommendations: [],
    radarSources: [],
  };
  const cleanTitle = (w) => {
    const t = String(w && w.title || "").trim();
    if (!t) return "未命名作品";
    return t.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*[-_·]?\s*/i, "").trim() || t.slice(0, 20);
  };
  const workOptions = (state.works || []).map(w => '<option value="' + esc(w.workId) + '"' + (w.workId === state.selectedWorkId ? ' selected' : '') + '>' + esc(cleanTitle(w)) + '</option>').join("");

  let html = '<div class="v3-p2-wrap">';
  html += renderByoaInsightsSection();
  html += renderWindowComparison();
  html += '<div class="v3-p2-bar" style="flex-wrap:wrap;gap:6px;">' +
    '<strong style="font-size:12.5px;">录入巡检快照：</strong>' +
    '<select class="v3-p2-select" id="met-work">' + (workOptions || '<option value="">请选择作品</option>') + '</select>' +
    '<select class="v3-p2-select" id="met-platform"><option value="xhs">小红书</option><option value="zhihu">知乎</option><option value="wechat">公众号</option><option value="juejin">掘金</option><option value="x">X</option><option value="bilibili">B 站</option><option value="devto">Dev.to</option><option value="bluesky">Bluesky</option></select>' +
    '<select class="v3-p2-select" id="met-window"><option value="T+24h">T+24h</option><option value="T+7d">T+7d</option><option value="T+30d">T+30d</option></select>' +
    '<input type="text" class="v3-p2-input" id="met-account" placeholder="账号（可选）" style="width:110px;" />' +
    '<input type="text" class="v3-p2-input" id="met-post-id" placeholder="外部帖ID（可选，用于去重）" style="width:140px;" />' +
    '<input type="number" class="v3-p2-input" id="met-views" placeholder="阅读" style="width:74px;" />' +
    '<input type="number" class="v3-p2-input" id="met-likes" placeholder="赞" style="width:64px;" />' +
    '<input type="number" class="v3-p2-input" id="met-saves" placeholder="藏" style="width:64px;" />' +
    '<input type="number" class="v3-p2-input" id="met-comments" placeholder="评" style="width:64px;" />' +
    '<input type="text" class="v3-p2-input" id="met-comment-txt" placeholder="可选：高价值读者评论原话" style="min-width:180px;flex:1;" />' +
    '<button class="v3-btn v3-btn-primary" id="btn-save-metrics">记录快照</button>' +
  '</div>';

  if (r.sampleCount > 0) {
    html += '<details style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;">' +
      '<summary style="cursor:pointer;font-size:12.5px;font-weight:600;">旧版热度参考（仅本地 ledger.jsonl，共 ' + r.sampleCount + ' 条；与上方导入范围可能不同）</summary>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">' +
        '<div class="v3-kpi-grid">' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">综合互动热度</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '样本不足' : (r.kpis.weightedHeatIndex + ' / 100')) + '</span><span class="v3-meta-inline">' + (r.lowConfidence ? '不足 5 篇，仅供观察' : '样本充足') + '</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">每百次阅读互动事件</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '待积累' : (r.kpis.highIntentRatePct + ' 次')) + '</span><span class="v3-meta-inline">按本地 ledger.jsonl 计算</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">互动热度较高的平台</span><span class="v3-kpi-val">' + (r.lowConfidence ? "样本不足" : esc(r.kpis.topRoiPlatform)) + '</span><span class="v3-meta-inline tabular">Heat ' + (r.lowConfidence ? '—' : (r.kpis.topRoiPlatformScore + ' / 100')) + '</span></div>' +
          '<div class="v3-kpi-card"><span class="v3-kpi-label">待复核建议</span><span class="v3-kpi-val tabular">' + (r.lowConfidence ? '—' : (r.kpis.pendingDecisionsCount + ' 条')) + '</span><span class="v3-meta-inline">支持一键回流 WorkDeck 选题</span></div>' +
        '</div>';
    if (!r.lowConfidence && r.recommendations && r.recommendations.length > 0) {
      html += '<div style="font-weight:700;font-size:13.5px;">可执行投入建议（Decision Queue）</div>';
      html += '<div class="v3-tl-list">';
      for (let i = 0; i < r.recommendations.length; i++) {
        const rec = r.recommendations[i];
        html += '<div class="v3-tl-card">' +
          '<div class="v3-tl-head">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="v3-ch-badge ' + (rec.priority === "high" ? "v3-ch-postiz" : "v3-ch-cua") + '">' + esc(rec.categoryLabel) + '</span>' +
              '<strong>' + esc(rec.title) + '</strong>' +
            '</div>' +
            '<button class="v3-btn" data-idea-idx="' + i + '" style="height:26px;padding:0 10px;font-size:11.5px;">回流 WorkDeck 选题</button>' +
          '</div>' +
          '<div style="font-size:12.5px;color:var(--text-2);">' + esc(rec.rationale) + '</div>' +
          '<div style="font-size:12.5px;color:var(--text);">' + uiIcon('arrow', 12) + ' ' + esc(rec.action) + '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    if (r.platformSummaries && r.platformSummaries.length > 0) {
      html += '<div style="font-weight:700;font-size:13.5px;">各平台表现</div>';
      html += '<div class="v3-story-grid">';
      for (const p of r.platformSummaries) {
        html += '<div class="v3-story-card">' +
          '<div class="v3-tl-head">' +
            '<strong>' + esc(p.platformLabel) + '</strong>' +
            '<span class="v3-ch-badge ' + (p.tier === "core_60" ? "v3-ch-postiz" : p.tier === "optimize_format" ? "v3-ch-lock" : "v3-ch-cua") + '">' + (p.lowConfidence ? "仅供观察" : esc(p.tierLabel)) + '</span>' +
          '</div>' +
          '<div class="v3-heat-bar"><div class="v3-heat-fill" style="width:' + Math.min(100, p.avgHeatScore) + '%;"></div></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-2);">' +
            '<span>Heat ' + p.avgHeatScore + '/100 · 阅读 ' + p.totalViews + '</span>' +
            '<span>' + (p.curveType === "burst_48h" ? "48h 爆发型" : "长尾搜索型") + (p.lowConfidence ? " · n=" + p.sampleCount + " (低置信)" : "") + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--text-2);">' + (p.lowConfidence ? "先积累同类样本，再比较投入" : esc(p.recommendation)) + '</div>' +
        '</div>';
      }
      html += '</div>';
    }
    html += '</div></details>';
  }

  if (r.radarSources && r.radarSources.length > 0) {
    html += '<details style="border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:8px 10px;"><summary style="cursor:pointer;font-size:12px;color:var(--text-2);">可选的调研与巡检工具 · 未检测连接状态</summary>' +
      '<div class="v3-story-chips" style="margin-top:6px;">' +
      r.radarSources.map((rs) => '<span class="v3-ch-badge v3-ch-cua">' + esc(rs.name) + '</span>').join("") +
      '</div></details>';
  }
  html += '</div>';
  c.innerHTML = html;
  if (prevScrollTop) c.scrollTop = prevScrollTop;
  const nextListEl = $("#g-post-list");
  if (nextListEl && prevListScroll) nextListEl.scrollTop = prevListScroll;

  c.querySelectorAll("[data-analyze-work]").forEach(b => b.onclick = () => openWork(b.dataset.analyzeWork));
  c.querySelectorAll("[data-g-open-work]").forEach(b => b.onclick = () => openWork(b.dataset.gOpenWork));
  const btnSave = $("#btn-save-metrics");
  if (btnSave) {
    btnSave.onclick = async () => {
      try {
        const wId = $("#met-work").value;
        const wObj = (state.works || []).find((x) => x.workId === wId);
        await api("/api/v3/metrics", {
          method: "POST",
          body: JSON.stringify({
            workId: wId,
            workTitle: wObj ? cleanTitle(wObj) : undefined,
            account: ($("#met-account") ? $("#met-account").value.trim() : "") || undefined,
            postId: ($("#met-post-id") ? $("#met-post-id").value.trim() : "") || undefined,
            platform: $("#met-platform").value,
            window: $("#met-window").value,
            views: $("#met-views").value,
            likes: $("#met-likes").value,
            saves: $("#met-saves").value,
            comments: $("#met-comments").value,
            comment: $("#met-comment-txt").value.trim(),
          }),
        });
        await refreshCalendarAndTimeline();
        renderRail();
        renderTopbar();
        renderInsights();
        toast("已保存表现数据");
      } catch (e) { toast("写入失败：" + e.message); }
    };
  }

  c.querySelectorAll("[data-idea-idx]").forEach((btn) => {
    btn.onclick = async () => {
      const rec = r.recommendations[Number(btn.dataset.ideaIdx)];
      if (!rec) return;
      try {
        const out = await api("/api/v3/insights/feedback", {
          method: "POST",
          body: JSON.stringify({ body: rec.suggestedIdeaBody }),
        });
        toast("已回流选题 (" + (out.via || "workdeck") + ")");
      } catch (e) { toast("回流失败：" + e.message); }
    };
  });

  // BYOA G filters, import, drill-down, learning cards & preview-only feedback
  const bindGFilter = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.onchange = async () => {
      state.byoaInsightsFilters[key] = el.value;
      await refreshCalendarAndTimeline();
      renderRail();
      renderTopbar();
      renderInsights();
    };
  };
  bindGFilter("#g-filter-platform", "platform");
  bindGFilter("#g-filter-source", "source");
  bindGFilter("#g-filter-window", "window");

  const selectPostInPlace = (postKey) => {
    state.byoaInsightsSelectedPostKey = postKey || "";
    const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
    const target = gPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || gPosts[0] || null;
    if (!target) return;
    c.querySelectorAll("[data-g-select-post]").forEach((el) => {
      const active = el.dataset.gSelectPost === target.postKey;
      el.classList.toggle("active", active);
      el.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const detailEl = $("#g-selected-detail");
    if (detailEl) {
      detailEl.innerHTML = renderByoaSelectedPostInnerHtml(target);
      detailEl.querySelectorAll("[data-g-open-work]").forEach((b) => { b.onclick = () => openWork(b.dataset.gOpenWork); });
      detailEl.querySelectorAll("[data-g-drill-post]").forEach((dot) => { dot.onclick = () => selectPostInPlace(dot.dataset.gDrillPost || ""); });
    }
  };
  const bindPostListClicks = () => {
    c.querySelectorAll("[data-g-select-post]").forEach((btn) => {
      btn.onclick = () => selectPostInPlace(btn.dataset.gSelectPost || "");
    });
  };
  c.querySelectorAll("[data-g-drill-post]").forEach((dot) => {
    dot.onclick = () => selectPostInPlace(dot.dataset.gDrillPost || "");
  });
  bindPostListClicks();

  const searchInp = $("#g-post-search");
  if (searchInp) {
    searchInp.oninput = () => {
      state.byoaInsightsSearchQuery = searchInp.value;
      const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
      const q = searchInp.value.trim().toLowerCase();
      const matched = q
        ? gPosts.filter((p) => (p.title + " " + p.account + " " + p.externalPostId + " " + p.platform).toLowerCase().includes(q))
        : gPosts;
      const visible = matched.slice(0, state.byoaInsightsPageLimit || 30);
      const active = matched.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || visible[0] || null;
      const listEl = $("#g-post-list");
      if (listEl) {
        listEl.innerHTML = renderByoaPostListItemsHtml(visible, active);
        bindPostListClicks();
      }
      const cntEl = $("#g-post-search-count");
      if (cntEl) cntEl.textContent = "显示 " + visible.length + " / " + matched.length + " 篇";
      if (active) selectPostInPlace(active.postKey);
    };
  }
  const btnLoadMore = $("#btn-g-load-more");
  if (btnLoadMore) {
    btnLoadMore.onclick = () => {
      state.byoaInsightsPageLimit = (state.byoaInsightsPageLimit || 30) + 30;
      renderInsights();
    };
  }

  const btnGImport = $("#btn-g-import");
  if (btnGImport) {
    btnGImport.onclick = async () => {
      if (btnGImport.disabled) return;
      const origTxt = btnGImport.textContent;
      btnGImport.disabled = true;
      btnGImport.textContent = "导入中…";
      const payload = ($("#g-import-payload") ? $("#g-import-payload").value : "").trim();
      const format = $("#g-import-format") ? $("#g-import-format").value : "json";
      const defaultTimezone = $("#g-import-tz") ? $("#g-import-tz").value : "Asia/Shanghai";
      if (!payload) { toast("请先粘贴 JSON 或 CSV 数据"); return; }
      try {
        const body = format === "csv"
          ? { format: "csv", csv: payload, defaultTimezone }
          : { format: "json", items: JSON.parse(payload), defaultTimezone };
        const res = await api("/api/v3/byoa/insights/import", { method: "POST", body: JSON.stringify(body) });
        await refreshCalendarAndTimeline();
        renderRail();
        renderTopbar();
        renderInsights();
        toast("导入完成：新增 " + (res.imported || 0) + "，去重 " + (res.deduped || 0) + "，修订 " + (res.revised || 0) + (res.blockedSimulated ? "，拦截模拟 " + res.blockedSimulated : ""));
      } catch (e) { toast("导入失败：" + (e.message || e)); }
      finally { if (btnGImport.isConnected) { btnGImport.disabled = false; btnGImport.textContent = origTxt; } }
    };
  }

  const btnNewLearn = $("#btn-g-new-learning");
  if (btnNewLearn) {
    btnNewLearn.onclick = () => {
      state.byoaInsightsLearningFormOpen = !state.byoaInsightsLearningFormOpen;
      renderInsights();
    };
  }
  const btnCancelLearn = $("#btn-g-cancel-learning");
  if (btnCancelLearn) {
    btnCancelLearn.onclick = () => {
      state.byoaInsightsLearningFormOpen = false;
      renderInsights();
    };
  }
  const refreshGView = async () => {
    await refreshCalendarAndTimeline();
    renderRail();
    renderTopbar();
    renderInsights();
  };
  const withBtnBusy = async (btn, busyLabel, fn) => {
    if (!btn || btn.disabled) return;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.textContent = busyLabel;
    try {
      await fn();
    } finally {
      if (btn.isConnected) {
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
        btn.textContent = orig;
      }
    }
  };

  const btnSaveLearn = $("#btn-g-save-learning");
  if (btnSaveLearn) {
    btnSaveLearn.onclick = () => withBtnBusy(btnSaveLearn, "保存中…", async () => {
      const conclusion = ($("#g-learn-conclusion") ? $("#g-learn-conclusion").value : "").trim();
      const hypothesis = ($("#g-learn-hypothesis") ? $("#g-learn-hypothesis").value : "").trim();
      const scope = ($("#g-learn-scope") ? $("#g-learn-scope").value : "").trim() || "默认栏目";
      const brandId = ($("#g-learn-brand") ? $("#g-learn-brand").value : "").trim() || undefined;
      const projectId = ($("#g-learn-project") ? $("#g-learn-project").value : "").trim() || undefined;
      const expiresAt = ($("#g-learn-expires") ? $("#g-learn-expires").value : "").trim() || undefined;
      const nextVariableTest = ($("#g-learn-next-test") ? $("#g-learn-next-test").value : "").trim() || "固定其余条件只改单一变量";
      if (!conclusion || !hypothesis) { toast("请填写经验结论与可验证假设"); return; }
      const gPosts = (state.byoaInsights && state.byoaInsights.posts) || [];
      const sel = gPosts.find((x) => x.postKey === state.byoaInsightsSelectedPostKey) || gPosts[0] || null;
      const bl = sel && sel.baselines ? (sel.baselines["7d"] || sel.baselines["24h"] || Object.values(sel.baselines)[0] || null) : null;
      try {
        await api("/api/v3/byoa/insights/learnings", {
          method: "POST",
          body: JSON.stringify({
            conclusion,
            hypothesis,
            scope,
            brandId,
            projectId,
            expiresAt,
            nextVariableTest,
            platform: sel ? sel.platform : undefined,
            sourceWorkId: sel ? sel.sourceWorkId : undefined,
            sourcePostKey: sel ? sel.postKey : undefined,
            sampleSize: bl ? bl.sampleSize : undefined,
            baselineSaveRateDisplay: bl ? bl.medianSaveRateDisplay : undefined,
            supportingEvidence: sel ? [{ summary: sel.title + " (" + sel.postKey + ")", postKey: sel.postKey, sourceWorkId: sel.sourceWorkId, sourceBaseRev: sel.sourceBaseRev }] : [],
          }),
        });
        state.byoaInsightsLearningFormOpen = false;
        await refreshGView();
        toast("已新建待确认经验卡");
      } catch (e) { toast("保存失败：" + (e.message || e)); }
    });
  }

  c.querySelectorAll("[data-g-confirm]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "确认中…", async () => {
      try {
        await api("/api/v3/byoa/insights/learnings/confirm", {
          method: "POST",
          body: JSON.stringify({ cardId: btn.dataset.gConfirm, actor: "author" }),
        });
        await refreshGView();
        toast("已确认并载入下轮复盘");
      } catch (e) { toast("确认失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-counter]").forEach((btn) => {
    btn.onclick = () => {
      const cid = btn.dataset.gCounter || "";
      state.byoaInsightsCounterCardId = state.byoaInsightsCounterCardId === cid ? "" : cid;
      renderInsights();
      const inp = c.querySelector('[data-g-counter-input="' + cid + '"]');
      if (inp) inp.focus();
    };
  });
  c.querySelectorAll("[data-g-counter-cancel]").forEach((btn) => {
    btn.onclick = () => {
      state.byoaInsightsCounterCardId = "";
      renderInsights();
    };
  });
  c.querySelectorAll("[data-g-counter-submit]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "提交中…", async () => {
      const cid = btn.dataset.gCounterSubmit || "";
      const inp = c.querySelector('[data-g-counter-input="' + cid + '"]');
      const summary = inp ? String(inp.value || "").trim() : "";
      if (!summary) { toast("请输入反例说明"); return; }
      try {
        await api("/api/v3/byoa/insights/learnings/counter", {
          method: "POST",
          body: JSON.stringify({ cardId: cid, summary }),
        });
        state.byoaInsightsCounterCardId = "";
        await refreshGView();
        toast("已添加反例并降级经验卡");
      } catch (e) { toast("提交反例失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-revoke]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "撤销中…", async () => {
      try {
        await api("/api/v3/byoa/insights/learnings/revoke", {
          method: "POST",
          body: JSON.stringify({ cardId: btn.dataset.gRevoke, actor: "author", reason: "作者撤销" }),
        });
        await refreshGView();
        toast("已撤销经验卡");
      } catch (e) { toast("撤销失败：" + (e.message || e)); }
    });
  });
  c.querySelectorAll("[data-g-feedback]").forEach((btn) => {
    btn.onclick = () => withBtnBusy(btn, "预览中…", async () => {
      const lc = ((state.byoaInsights && state.byoaInsights.learnings) || []).find((x) => x.id === btn.dataset.gFeedback);
      if (!lc) return;
      try {
        const out = await api("/api/v3/byoa/insights/feedback", {
          method: "POST",
          body: JSON.stringify({
            title: lc.conclusion,
            hypothesis: lc.hypothesis,
            platform: lc.platform,
            sourceWorkId: lc.sourceWorkId,
            learningCardId: lc.id,
          }),
        });
        state.byoaInsightsFeedbackPreview = out.result || null;
        renderInsights();
        const pv = $("#g-feedback-preview");
        if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "nearest" });
        toast((out.result && out.result.reason) || "已预览选题回流");
      } catch (e) { toast("回流预览失败：" + (e.message || e)); }
    });
  });
}

let cachedThemeToggleBtn = null;
function syncThemeTogglePlacement() {
  if (!cachedThemeToggleBtn) cachedThemeToggleBtn = $("#btn-theme-toggle");
  if (!cachedThemeToggleBtn) return;
  if (!cachedThemeToggleBtn.onclick) {
    cachedThemeToggleBtn.onclick = () => {
      applyTheme(isEffectiveDarkTheme() ? "light" : "dark");
      renderTopbar();
    };
  }
  const isMobile = window.innerWidth <= 799;
  const target = isMobile ? $("#topbar .v3-topbar-right") : $(".v3-rail-footer-row");
  if (target && cachedThemeToggleBtn.parentElement !== target) {
    target.appendChild(cachedThemeToggleBtn);
  }
}
window.addEventListener("resize", syncThemeTogglePlacement);

function injectResponsiveTopbarControls() {
  const left = $("#topbar .v3-topbar-left");
  if (left && !$("#btn-toggle-rail")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-toggle-rail";
    btn.className = "v3-mobile-nav-btn";
    btn.setAttribute("aria-label", "打开导航菜单");
    btn.innerHTML = uiIcon("menu", 16);
    btn.onclick = () => document.body.classList.toggle("v3-rail-open");
    left.prepend(btn);
  }
  const right = $("#topbar .v3-topbar-right");
  const lastId = getLastWorkId();
  if (right && lastId && findWorkEntry(lastId) && !(state.view === "works" && state.selectedWorkId === lastId) && !$("#btn-resume-last-work")) {
    const resumeBtn = document.createElement("button");
    resumeBtn.type = "button";
    resumeBtn.id = "btn-resume-last-work";
    resumeBtn.className = "v3-btn v3-btn-ghost v3-btn-sm";
    resumeBtn.textContent = "继续上次编辑";
    resumeBtn.onclick = () => openWork(lastId, "works");
    right.prepend(resumeBtn);
  }
  syncThemeTogglePlacement();
}


async function refreshMountedSources() {
  const res = await api("/api/v3/sources").catch(() => ({ sources: [] }));
  state.mountedSources = Array.isArray(res.sources) ? res.sources : [];
  if (state.sourceFilterId !== "all" && !state.mountedSources.some((s) => s.sourceId === state.sourceFilterId)) {
    state.sourceFilterId = "all";
  }
  await loadSourceItems();
}

async function loadSourceItems() {
  const qs = new URLSearchParams();
  qs.set("kind", state.sourceKindFilter || "all");
  if (state.sourceKindFilter === "media") qs.set("mediaRole", state.sourceMediaRoleFilter || "all");
  if (state.sourceAvailFilter && state.sourceAvailFilter !== "all") qs.set("availability", state.sourceAvailFilter);
  if (state.sourceSearch) qs.set("q", state.sourceSearch);
  qs.set("page", String(state.sourcePage || 1));
  qs.set("pageSize", "25");
  const sid = encodeURIComponent(state.sourceFilterId || "all");
  const res = await api("/api/v3/sources/" + sid + "/items?" + qs.toString()).catch(() => ({
    mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: []
  }));
  state.sourceItemsResp = res;
  if (
    state.view === "sources" &&
    res.mode !== "media" &&
    !state.selectedSourceWorkId &&
    Array.isArray(res.items) &&
    res.items.length > 0 &&
    res.items[0].workId
  ) {
    void openSourceItemContent(res.items[0].workId, null);
  }
}

async function openSourceItemContent(workId, chapterPath) {
  state.selectedSourceWorkId = workId;
  state.selectedChapterPath = chapterPath || null;
  const qs = chapterPath ? "?chapter=" + encodeURIComponent(chapterPath) : "";
  try {
    state.sourceReaderData = await api("/api/v3/sources/items/" + encodeURIComponent(workId) + "/content" + qs);
  } catch (err) {
    state.sourceReaderData = { error: err.message || "无法读取内容" };
  }
  if (state.view === "sources") renderSources();
}

function parseSubpathRulesText(text) {
  const lines = String(text || "").split(String.fromCharCode(10)).map((l) => l.replace(String.fromCharCode(13), "").trim()).filter(Boolean);
  const rules = [];
  for (const line of lines) {
    const parts = line.split("=");
    if (parts.length >= 2) {
      rules.push({ subpath: parts[0].trim(), projectId: parts.slice(1).join("=").trim() });
    }
  }
  return rules;
}

function openSourceWizard() {
  state.sourceWizard = {
    step: 1,
    dirPath: "",
    label: "",
    accessTier: "index_only",
    projectId: "",
    brandId: "",
    subpathText: "",
    preview: null,
    error: "",
  };
  $("#source-wizard-modal").classList.add("open");
  renderSourceWizard();
}

function renderSourceWizard() {
  const w = state.sourceWizard;
  const body = $("#source-wizard-body");
  if (!body) return;
  const stepsHtml =
    '<div class="v3-wizard-steps">' +
      '<div class="v3-wizard-step ' + (w.step === 1 ? "active" : "") + '">1. 选择目录/仓</div>' +
      '<div class="v3-wizard-step ' + (w.step === 2 ? "active" : "") + '">2. 只读预览</div>' +
      '<div class="v3-wizard-step ' + (w.step === 3 ? "active" : "") + '">3. 归属与权限</div>' +
      '<div class="v3-wizard-step ' + (w.step === 4 ? "active" : "") + '">4. 确认挂载</div>' +
    '</div>';

  let inner = "";
  if (w.error) {
    inner += '<div class="v3-source-badge warn" style="margin-bottom:10px;">' + esc(w.error) + '</div>';
  }

  if (w.step === 1) {
    inner +=
      '<div class="v3-field"><label>本地文件夹或已克隆 Git 仓路径（不会写入原目录，不执行 clone/pull）</label>' +
      '<input id="wiz-dir-path" class="v3-input" placeholder="/path/to/local/content-dir" value="' + esc(w.dirPath) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>显示名称（可选）</label>' +
      '<input id="wiz-label" class="v3-input" placeholder="例如：技术书稿 / 博客仓库" value="' + esc(w.label) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>授权分级（默认仅本地索引）</label>' +
      '<select id="wiz-access-tier" class="v3-select">' +
        '<option value="index_only" ' + (w.accessTier === "index_only" ? "selected" : "") + '>仅索引（默认）</option>' +
        '<option value="local_agent" ' + (w.accessTier === "local_agent" ? "selected" : "") + '>可交给本地助手</option>' +
        '<option value="external_service" ' + (w.accessTier === "external_service" ? "selected" : "") + '>可交给指定外部服务</option>' +
        '<option value="public_quote" ' + (w.accessTier === "public_quote" ? "selected" : "") + '>可公开引用</option>' +
      '</select></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" data-close-modal="source-wizard-modal">取消</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-preview">下一步：只读预览</button>' +
      '</div>';
  } else if (w.step === 2 && w.preview) {
    const p = w.preview;
    const c = p.counts;
    inner +=
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
        '<span class="v3-source-badge">逻辑 ID: ' + esc(p.sourceId) + '</span>' +
        '<span class="v3-source-badge">作品: ' + c.worksTotal + '（书 ' + c.books + ' / MDX ' + c.articles + ' / 作品包 ' + c.workPacks + '）</span>' +
        '<span class="v3-source-badge">媒体池（不计作品）: ' + c.mediaTotal + '（原件 ' + c.mediaByRole.raw + ' / 字幕 ' + c.mediaByRole.subtitle + ' / 预览 ' + c.mediaByRole.preview + ' / 成片 ' + c.mediaByRole.final + '）</span>' +
        '<span class="v3-source-badge">LFS 指针: ' + c.lfsPointers + '</span>' +
        '<span class="v3-source-badge">已忽略: ' + c.ignoredCount + '</span>' +
        (c.rejectedSymlinks > 0 ? '<span class="v3-source-badge warn">拦截越界软链接: ' + c.rejectedSymlinks + '</span>' : '') +
        (p.gitMeta && p.gitMeta.isGitRepo ? '<span class="v3-source-badge">Git: ' + esc(p.gitMeta.branch || "HEAD") + (p.gitMeta.dirty ? " · 脏工作区" : " · 干净") + '</span>' : '<span class="v3-source-badge">非 Git 目录</span>') +
      '</div>' +
      (p.conflicts && p.conflicts.length > 0
        ? '<div style="margin-bottom:10px;font-size:12px;color:#b45309;"><strong>发现冲突 / 提示 (' + p.conflicts.length + ')：</strong><br/>' + p.conflicts.slice(0, 5).map((cf) => esc(cf.detail)).join("<br/>") + '</div>'
        : '') +
      '<div style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;padding:8px;font-size:12px;">' +
        (p.works.length === 0 ? '<div>未发现可索引作品（仅媒体或空目录）</div>' : p.works.slice(0, 12).map((item) =>
          '<div style="padding:4px 0;border-bottom:1px solid var(--border);"><strong>' + esc(item.title) + '</strong> · ' + esc(item.kind) + ' · <code>' + esc(item.relativePath) + '</code></div>'
        ).join("")) +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-1">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-to-3">下一步：分配项目与子路径</button>' +
      '</div>';
  } else if (w.step === 3) {
    inner +=
      '<div class="v3-field"><label>默认归属项目 ID（可选）</label>' +
      '<input id="wiz-project-id" class="v3-input" placeholder="例如：book-agent-systems" value="' + esc(w.projectId) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>默认品牌 ID（可选，不填则保持中性）</label>' +
      '<input id="wiz-brand-id" class="v3-input" placeholder="留空即中性，不串色" value="' + esc(w.brandId) + '" /></div>' +
      '<div class="v3-field" style="margin-top:8px;"><label>混合单仓子路径路由（可选，每行一条：子路径=项目ID，按最长前缀匹配）</label>' +
      '<textarea id="wiz-subpath-text" class="v3-textarea" rows="3" placeholder="books=my-book&#10;content/docs=my-blog">' + esc(w.subpathText) + '</textarea></div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-2">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-to-4">下一步：确认只读挂载</button>' +
      '</div>';
  } else if (w.step === 4) {
    inner +=
      '<div style="font-size:13px;line-height:1.6;">' +
        '<p>确认将目录以<strong>只读索引</strong>方式挂载到当前工作区：</p>' +
        '<ul>' +
          '<li>逻辑来源 ID：<code>' + esc(w.preview ? w.preview.sourceId : "") + '</code>（绝对路径仅保存在本机设备映射）</li>' +
          '<li>授权分级：<strong title="' + esc(w.accessTier) + '">' + esc(byoaTierLabel(w.accessTier)) + '</strong></li>' +
          '<li>绝不写入原目录、不注入技能、不执行 MDX 代码</li>' +
        '</ul>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;">' +
        '<button class="v3-btn" id="btn-wiz-back-3">上一步</button>' +
        '<button class="v3-btn v3-btn-primary" id="btn-wiz-confirm-mount">确认只读挂载并检查内容</button>' +
      '</div>';
  }

  body.innerHTML = stepsHtml + inner;

  const btnPrev = $("#btn-wiz-preview");
  if (btnPrev) btnPrev.onclick = async () => {
    w.dirPath = ($("#wiz-dir-path")?.value || "").trim();
    w.label = ($("#wiz-label")?.value || "").trim();
    w.accessTier = $("#wiz-access-tier")?.value || "index_only";
    w.error = "";
    if (!w.dirPath) { w.error = "请填写本地目录路径"; renderSourceWizard(); return; }
    try {
      w.preview = await api("/api/v3/sources/preview", {
        method: "POST",
        body: JSON.stringify({ dirPath: w.dirPath, label: w.label, accessTier: w.accessTier }),
      });
      w.step = 2;
    } catch (err) {
      w.error = err.message || "只读预览失败";
    }
    renderSourceWizard();
  };
  const b1 = $("#btn-wiz-back-1");
  if (b1) b1.onclick = () => { w.step = 1; renderSourceWizard(); };
  const t3 = $("#btn-wiz-to-3");
  if (t3) t3.onclick = () => { w.step = 3; renderSourceWizard(); };
  const b2 = $("#btn-wiz-back-2");
  if (b2) b2.onclick = () => { w.step = 2; renderSourceWizard(); };
  const t4 = $("#btn-wiz-to-4");
  if (t4) t4.onclick = () => {
    w.projectId = ($("#wiz-project-id")?.value || "").trim();
    w.brandId = ($("#wiz-brand-id")?.value || "").trim();
    w.subpathText = $("#wiz-subpath-text")?.value || "";
    w.step = 4;
    renderSourceWizard();
  };
  const b3 = $("#btn-wiz-back-3");
  if (b3) b3.onclick = () => { w.step = 3; renderSourceWizard(); };
  const btnMount = $("#btn-wiz-confirm-mount");
  if (btnMount) btnMount.onclick = async () => {
    try {
      const res = await api("/api/v3/sources/mount", {
        method: "POST",
        body: JSON.stringify({
          dirPath: w.dirPath,
          label: w.label || undefined,
          accessTier: w.accessTier,
          projectId: w.projectId || undefined,
          brandId: w.brandId || undefined,
          subpathRules: parseSubpathRulesText(w.subpathText),
        }),
      });
      $("#source-wizard-modal").classList.remove("open");
      state.view = "sources";
      state.sourceFilterId = res.source ? res.source.sourceId : "all";
      state.sourcePage = 1;
      await refreshMountedSources();
      if (res.source && res.source.works && res.source.works.length > 0) {
        await openSourceItemContent(res.source.works[0].workId);
      }
      render();
      toast("已只读挂载内容源：" + (res.source ? res.source.label : ""));
    } catch (err) {
      w.error = err.message || "挂载失败";
      renderSourceWizard();
    }
  };
}

function renderSources() {
  const c = $("#content");
  c.className = "v3-content flush";
  const srcs = state.mountedSources || [];
  const resp = state.sourceItemsResp || { mode: "works", total: 0, page: 1, pageSize: 25, totalPages: 1, items: [] };
  const reader = state.sourceReaderData;

  const chipsHtml =
    '<div class="v3-source-chip ' + (state.sourceFilterId === "all" ? "active" : "") + '" data-src-select="all">' +
      '<strong>全部活跃来源</strong>' +
    '</div>' +
    srcs.map((s) =>
      '<div class="v3-source-chip ' + (state.sourceFilterId === s.sourceId ? "active" : "") + ' ' + (s.status === "offline" ? "offline" : "") + '" data-src-select="' + esc(s.sourceId) + '">' +
        '<span><strong>' + esc(s.label) + '</strong> (' + s.counts.worksTotal + ' 作品 / ' + s.counts.mediaTotal + ' 媒体)</span>' +
        '<span class="v3-source-badge" title="' + esc(s.accessTier) + '">' + esc(byoaTierLabel(s.accessTier)) + '</span>' +
        (s.status === "offline" ? '<span class="v3-source-badge warn">离线快照 ' + esc((s.snapshotAt || "").slice(0, 16)) + '</span>' : '') +
        (s.status === "detached" ? '<span class="v3-source-badge warn">已断开</span>' : '') +
        (s.status !== "detached" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-rescan="' + esc(s.sourceId) + '">重扫</button>' : '') +
        (s.status !== "detached" && s.accessTier !== "index_only" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-revoke="' + esc(s.sourceId) + '">撤权</button>' : '') +
        (s.status !== "detached" ? '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-src-detach="' + esc(s.sourceId) + '">断开</button>' : '') +
      '</div>'
    ).join("");

  const listHtml = resp.items.length === 0
    ? '<div style="padding:24px;text-align:center;opacity:0.7;font-size:13px;">' +
        (srcs.length === 0 ? '尚未挂载外部只读内容源。点击右上角「+ 接入目录 / Git 仓」开始四步只读接入。' : '当前筛选条件下无匹配条目。') +
      '</div>'
    : resp.mode === "media"
      ? resp.items.map((m) =>
          '<div class="v3-source-item">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(m.name) + '</strong><span class="v3-source-badge">' + esc(m.role) + '</span></div>' +
            '<div style="font-size:11.5px;opacity:0.75;"><code>' + esc(m.relativePath) + '</code></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (m.lfsPointer ? '<span class="v3-source-badge warn">LFS 指针 · ' + esc(String(m.lfsSize || m.sizeBytes)) + ' B</span>' : '<span class="v3-source-badge">' + esc(String(m.sizeBytes)) + ' B</span>') +
              '<span class="v3-source-badge">' + esc(m.availability) + '</span>' +
            '</div>' +
          '</div>'
        ).join("")
      : resp.items.map((item) =>
          '<button class="v3-source-item ' + (state.selectedSourceWorkId === item.workId ? "active" : "") + '" data-open-source-work="' + esc(item.workId) + '">' +
            '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">' +
              '<strong>' + esc(item.title) + '</strong>' +
              '<span class="v3-source-badge">' + esc(({ article: "文章", book: "书稿", "work-pack": "作品包", "source-doc": "参考文档", "code-evidence": "代码证据" }[item.kind] || item.kind)) + (item.chapterCount ? ' · ' + item.chapterCount + '章' : '') + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;opacity:0.75;"><code>' + esc(item.relativePath) + '</code></div>' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
              (item.localePair && item.localePair.locale !== "default" ? '<span class="v3-source-badge">' + esc(item.localePair.locale) + (item.localePair.pairedRelativePath ? ' · 待确认配对' : '') + '</span>' : '') +
              (item.externalModified ? '<span class="v3-source-badge warn">外部已改</span>' : '') +
              (item.availability !== "active" ? '<span class="v3-source-badge warn">' + esc(item.availability) + '</span>' : '') +
            '</div>' +
          '</button>'
        ).join("");

  let readerHtml = '<div style="padding:32px;text-align:center;opacity:0.7;font-size:13px;">点击左侧任意书稿、MDX 或作品包，在此直接只读预览目录与原稿正文（不执行 MDX，不修改原文件）。</div>';
  if (reader && reader.error) {
    readerHtml = '<div style="padding:24px;color:#b45309;">' + esc(reader.error) + '</div>';
  } else if (reader && reader.work) {
    const rw = reader.work;
    const chapters = Array.isArray(rw.chapters) ? rw.chapters : [];
    const hasTree = chapters.length > 0;
    const treeHtml = hasTree
      ? '<div class="v3-chapter-tree">' +
          chapters.map((ch) => {
            if (ch.section === "part") {
              return '<div class="v3-chapter-part">' + esc(ch.title) + '</div>';
            }
            const active = reader.activeChapterPath === ch.relativePath && (!state.selectedChapterPath || state.selectedChapterPath === ch.relativePath);
            return '<button class="v3-chapter-btn ' + (active ? "active" : "") + '" data-open-chapter="' + esc(ch.relativePath) + '">' +
              (ch.section === "front" ? '[前言] ' : '') + esc(ch.title) + (ch.missing ? ' (缺文件)' : '') +
            '</button>';
          }).join("") +
        '</div>'
      : '';
    readerHtml =
      '<div class="v3-sources-reader-head">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<h3 style="margin:0;font-size:15px;">' + esc(rw.title) + '</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
            '<button class="v3-btn v3-btn-primary" id="btn-derive-from-source" data-source-work-id="' + esc(rw.workId) + '">基于此稿创作</button>' +
            '<span class="v3-source-badge" title="' + esc(reader.accessTier) + '">只读 · ' + esc(byoaTierLabel(reader.accessTier)) + '</span>' +
            (reader.format === "mdx-static" ? '<span class="v3-source-badge">静态预览 · 未执行 MDX</span>' : '') +
            (reader.offlineSnapshot ? '<span class="v3-source-badge warn">离线快照 ' + esc((reader.snapshotAt || "").slice(0, 16)) + '</span>' : '') +
            (rw.externalModified ? '<span class="v3-source-badge warn">源文件已在外部修改</span>' : '') +
          '</div>' +
        '</div>' +
        '<div style="font-size:12px;opacity:0.85;display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
          '<span>原文件：<code>' + esc(reader.activeChapterPath) + '</code></span>' +
          (rw.siteRoute ? '<span>原站路由：<code>' + esc(rw.siteRoute) + '</code></span>' : '') +
          (rw.licenseMeta && rw.licenseMeta.licenseFile ? '<span>许可：<code>' + esc(rw.licenseMeta.licenseFile) + '</code></span>' : '') +
          (rw.customComponents && rw.customComponents.length > 0 ? '<span>自定义组件：<code>' + esc(rw.customComponents.join(", ")) + '</code></span>' : '') +
          '<details class="v3-tech-details" style="margin-top:0;"><summary>技术详情 ▾</summary><code>' + esc(rw.sourceId + ":" + reader.activeChapterPath) + '</code></details>' +
        '</div>' +
      '</div>' +
      '<div class="v3-sources-reader-grid ' + (hasTree ? "" : "single-col") + '">' +
        treeHtml +
        '<pre class="v3-static-preview" id="source-static-preview">' + esc(reader.content || "") + '</pre>' +
      '</div>';
  }

  c.innerHTML =
    '<div class="v3-sources-wrap">' +
      '<div class="v3-sources-strip">' + chipsHtml + '</div>' +
      '<div class="v3-sources-toolbar">' +
        '<select id="src-kind-filter" class="v3-select">' +
          '<option value="all" ' + (state.sourceKindFilter === "all" ? "selected" : "") + '>全部作品（不含媒体）</option>' +
          '<option value="book" ' + (state.sourceKindFilter === "book" ? "selected" : "") + '>书稿（单文件 / manifest）</option>' +
          '<option value="article" ' + (state.sourceKindFilter === "article" ? "selected" : "") + '>MDX / 文章</option>' +
          '<option value="work-pack" ' + (state.sourceKindFilter === "work-pack" ? "selected" : "") + '>POST-PACK 作品包</option>' +
          '<option value="source-doc" ' + (state.sourceKindFilter === "source-doc" ? "selected" : "") + '>参考源文档</option>' +
          '<option value="code-evidence" ' + (state.sourceKindFilter === "code-evidence" ? "selected" : "") + '>代码库证据</option>' +
          '<option value="media" ' + (state.sourceKindFilter === "media" ? "selected" : "") + '>媒体池（原件/字幕/预览/成片）</option>' +
        '</select>' +
        (state.sourceKindFilter === "media"
          ? '<select id="src-media-role" class="v3-select">' +
              '<option value="all" ' + (state.sourceMediaRoleFilter === "all" ? "selected" : "") + '>全部媒体角色</option>' +
              '<option value="raw" ' + (state.sourceMediaRoleFilter === "raw" ? "selected" : "") + '>原件 (raw)</option>' +
              '<option value="subtitle" ' + (state.sourceMediaRoleFilter === "subtitle" ? "selected" : "") + '>字幕 (subtitle)</option>' +
              '<option value="preview" ' + (state.sourceMediaRoleFilter === "preview" ? "selected" : "") + '>预览 (preview)</option>' +
              '<option value="final" ' + (state.sourceMediaRoleFilter === "final" ? "selected" : "") + '>成片 (final)</option>' +
            '</select>'
          : '') +
        '<select id="src-avail-filter" class="v3-select">' +
          '<option value="all" ' + (state.sourceAvailFilter === "all" ? "selected" : "") + '>全部状态</option>' +
          '<option value="active" ' + (state.sourceAvailFilter === "active" ? "selected" : "") + '>正常可读</option>' +
          '<option value="modified" ' + (state.sourceAvailFilter === "modified" ? "selected" : "") + '>外部已修改</option>' +
          '<option value="missing" ' + (state.sourceAvailFilter === "missing" ? "selected" : "") + '>缺源</option>' +
          '<option value="offline" ' + (state.sourceAvailFilter === "offline" ? "selected" : "") + '>离线快照</option>' +
        '</select>' +
        '<input id="src-search-input" class="v3-search" placeholder="筛选标题、相对路径或路由..." value="' + esc(state.sourceSearch) + '" />' +
      '</div>' +
      '<div class="v3-sources-split">' +
        '<div class="v3-sources-list-pane">' +
          '<div class="v3-sources-list-body">' + listHtml + '</div>' +
          '<div class="v3-sources-pager">' +
            '<span class="tabular">共 ' + resp.total + ' 项 · 第 ' + resp.page + ' / ' + resp.totalPages + ' 页</span>' +
            '<div style="display:flex;gap:6px;">' +
              '<button class="v3-btn" id="btn-src-prev" ' + (resp.page <= 1 ? "disabled" : "") + '>上一页</button>' +
              '<button class="v3-btn" id="btn-src-next" ' + (resp.page >= resp.totalPages ? "disabled" : "") + '>下一页</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v3-sources-reader">' + readerHtml + '</div>' +
      '</div>' +
    '</div>';

  c.querySelectorAll("[data-src-select]").forEach((el) => {
    el.onclick = async (e) => {
      if (e.target.closest("button")) return;
      state.sourceFilterId = el.dataset.srcSelect;
      state.sourcePage = 1;
      await loadSourceItems();
      renderSources();
    };
  });
  c.querySelectorAll("[data-src-rescan]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api("/api/v3/sources/" + encodeURIComponent(btn.dataset.srcRescan) + "/rescan", { method: "POST", body: "{}" });
        await refreshMountedSources();
        render();
        toast("已增量重扫该来源");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  c.querySelectorAll("[data-src-revoke]").forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const sid = btn.dataset.srcRevoke;
      if (!sid) return;
      const r = await fetch("/api/v3/kb/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId: sid, newAccessTier: "index_only", reason: "creator_ui_revoke" }),
      }).then((x) => x.json()).catch(() => ({ ok: false }));
      if (r && r.ok) {
        toast("已撤权降级为 index_only，并立即失效旧任务包（epoch=" + String(r.grantEpoch || "") + "）");
        await refreshMountedSources();
        renderSources();
      } else {
        toast("撤权失败：" + String((r && r.error) || "未知错误"));
      }
    };
  });
  c.querySelectorAll("[data-src-detach]").forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api("/api/v3/sources/" + encodeURIComponent(btn.dataset.srcDetach), { method: "DELETE" });
        await refreshMountedSources();
        render();
        toast("已断开只读挂载（原目录文件已完整保留）");
      } catch (e) {
        toast("操作失败：" + (e && e.message ? e.message : e));
      }
    };
  });
  $("#src-kind-filter").onchange = async (e) => {
    state.sourceKindFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  const mr = $("#src-media-role");
  if (mr) mr.onchange = async (e) => {
    state.sourceMediaRoleFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#src-avail-filter").onchange = async (e) => {
    state.sourceAvailFilter = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#src-search-input").oninput = async (e) => {
    state.sourceSearch = e.target.value;
    state.sourcePage = 1;
    await loadSourceItems();
    renderSources();
  };
  $("#btn-src-prev").onclick = async () => {
    if (state.sourcePage > 1) { state.sourcePage--; await loadSourceItems(); renderSources(); }
  };
  $("#btn-src-next").onclick = async () => {
    if (state.sourcePage < resp.totalPages) { state.sourcePage++; await loadSourceItems(); renderSources(); }
  };
  c.querySelectorAll("[data-open-source-work]").forEach((btn) => {
    btn.onclick = () => openSourceItemContent(btn.dataset.openSourceWork);
  });
  const btnDerive = $("#btn-derive-from-source");
  if (btnDerive) {
    btnDerive.onclick = async () => {
      const srcWorkId = btnDerive.dataset.sourceWorkId;
      if (!srcWorkId) return;
      try {
        toast("正在工作区创建独立衍生稿（原目录只读）...");
        const derived = await api("/api/v3/works/derive-from-source", {
          method: "POST",
          body: JSON.stringify({
            sourceWorkId: srcWorkId,
            chapterPath: state.selectedChapterPath || undefined,
          }),
        });
        await refreshWorks();
        state.selectedWorkId = derived.slug || derived.workId;
        state.byoaHandoffWorkId = state.selectedWorkId;
        state.worksSubMode = "editor";
        state.workEditorState = derived.editorState || null;
        state.workEditorDraft = derived.editorState ? derived.editorState.content : "";
        state.workEditorConflict = null;
        state.view = "works";
        render();
        toast("已创建独立衍生稿，原件保持只读");
      } catch (err) {
        toast("创建衍生稿失败：" + (err.message || "未知错误"));
      }
    };
  }
  c.querySelectorAll("[data-open-chapter]").forEach((btn) => {
    btn.onclick = () => openSourceItemContent(state.selectedSourceWorkId, btn.dataset.openChapter);
  });
}


async function loadWorkEditor(workId) {
  try {
    const res = await api("/api/v3/works/" + encodeURIComponent(workId) + "/editor");
    state.workEditorState = res.editor;
    state.workEditorDraft = res.editor ? res.editor.content : "";
    state.workEditorConflict = null;
    if (res.editor && res.editor.paragraphs && res.editor.paragraphs.length > 0 && !state.workEditorSelectedPara) {
      state.workEditorSelectedPara = res.editor.paragraphs[0].paragraphId;
    }
  } catch (err) {
    state.workEditorState = { error: err.message || "无法加载原稿编辑器" };
  }
}

function renderEditorLine(raw) {
  // Show destinations without loading resources or running embedded markup.
  return esc(raw).replace(/!?\\[([^\\]]+)\\]\\(([^)]+)\\)/g, (all, label, target) =>
    '<span style="text-decoration:underline;text-underline-offset:3px;">' + label + '</span> <small style="opacity:.7;overflow-wrap:anywhere;">' + target + '</small>'
  ).replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
}

function renderSafeChannelPreview(content) {
  const nl = String.fromCharCode(10);
  const fenceTicks = String.fromCharCode(96, 96, 96);
  const lines = String(content || "").split(nl);
  const out = [];
  let inCode = false;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const t = raw.trim();
    if (t.startsWith(fenceTicks) || t.startsWith("~~~")) {
      inCode = !inCode;
      out.push('<div style="font-family:monospace;font-size:12px;opacity:0.75;">' + esc(raw) + '</div>');
      continue;
    }
    if (inCode) {
      out.push('<pre style="margin:2px 0;font-size:12px;overflow-x:auto;">' + esc(raw) + '</pre>');
      continue;
    }
    if (t.length > 2 && t[0] === "<" && t[1] >= "A" && t[1] <= "Z") {
      let endIdx = 2;
      while (endIdx < t.length && t[endIdx] !== " " && t[endIdx] !== "/" && t[endIdx] !== ">") endIdx++;
      const tag = t.slice(1, endIdx);
      out.push('<div class="v3-mdx-placeholder"><strong>MDX 静态占位 · &lt;' + esc(tag) + '&gt;</strong>（未执行代码）<pre style="margin:4px 0 0;font-size:11px;white-space:pre-wrap;">' + esc(raw) + '</pre></div>');
      continue;
    }
    const tickRe = new RegExp(String.fromCharCode(96) + "([^" + String.fromCharCode(96) + "]+)" + String.fromCharCode(96), "g");
    const boldRe = /\\*\\*([^*]+)\\*\\*/g;
    const fmtInline = (s) => renderEditorLine(s)
      .replace(tickRe, "<code>$1</code>")
      .replace(boldRe, "<strong>$1</strong>");
    if (t.startsWith("# ")) out.push('<h2 style="margin:10px 0 6px;font-size:18px;">' + fmtInline(cleanTitle(t.slice(2))) + '</h2>');
    else if (t.startsWith("## ")) out.push('<h3 style="margin:12px 0 6px;font-size:15px;">' + fmtInline(cleanTitle(t.slice(3))) + '</h3>');
    else if (t.startsWith("### ")) out.push('<h4 style="margin:10px 0 4px;font-size:14px;">' + fmtInline(cleanTitle(t.slice(4))) + '</h4>');
    else if (t === "---" || t === "***" || t === "___") out.push('<hr />');
    else if (t.startsWith("> ")) out.push('<blockquote>' + fmtInline(t.slice(2).replace(/^[-*]\s+/, "• ")) + '</blockquote>');
    else if (t.startsWith("- ") || t.startsWith("* ")) out.push('<div class="v3-preview-li">' + fmtInline(t.slice(2)) + '</div>');
    else if (t === "") out.push('<div style="height:6px;"></div>');
    else out.push('<p style="margin:4px 0;">' + fmtInline(raw) + '</p>');
  }
  return out.join("");
}

function renderEditorKbPanel() {
  const activeSrcs = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const ed = state.workEditorState || {};
  const projectSet = new Set();
  const brandSet = new Set();
  if (ed.projectId) projectSet.add(ed.projectId);
  if (state.kbProjectId) projectSet.add(state.kbProjectId);
  if (ed.brandId) brandSet.add(ed.brandId);
  if (state.kbBrandId) brandSet.add(state.kbBrandId);
  activeSrcs.forEach((s) => {
    if (s.projectId) projectSet.add(s.projectId);
    if (s.brandId) brandSet.add(s.brandId);
  });
  const projectOpts = Array.from(projectSet);
  const brandOpts = Array.from(brandSet);
  const res = state.kbResult;
  const hitsHtml = !res
    ? '<div style="font-size:12.5px;color:var(--ink-muted);margin-top:8px;line-height:1.6;">仅在已授权的本地资料范围内检索，支持按权限范围、品牌与版本追溯。</div>'
    : (res.missingEvidence
        ? '<div style="margin-top:8px;padding:8px;border:1px solid var(--warn,#d97706);border-radius:8px;font-size:12px;"><strong>缺证据提示：</strong>' + esc((res.evidenceGaps || []).join("；") || "当前授权范围内未找到可引用的证据。") + '</div>'
        : '') +
      ((res.contradictions && res.contradictions.length > 0)
        ? '<div style="margin-top:6px;padding:8px;border:1px solid var(--danger,#dc2626);border-radius:8px;font-size:12px;"><strong>检测到 ' + res.contradictions.length + ' 处来源表述冲突，请核对版本。</strong></div>'
        : '') +
      (res.hits || []).map((h) =>
        '<div style="margin-top:10px;padding:12px;border:1px solid var(--border);border-radius:8px;font-size:13px;background:var(--surface);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong>' + esc((h.chunk && h.chunk.title) || h.sourceRef.relativePath) + '</strong><span class="v3-source-badge">' + esc(byoaTierLabel(h.chunk && h.chunk.accessTier)) + '</span></div>' +
          '<div style="font-size:12px;color:var(--ink-muted);margin:4px 0 6px;">' + esc(h.sourceRef.relativePath) + (h.sourceRef.lineStart ? ' · 第 ' + h.sourceRef.lineStart + ' 行' : '') + '</div>' +
          '<div style="white-space:pre-wrap;line-height:1.6;color:var(--ink-secondary);">' + esc(((h.chunk && h.chunk.text) || "").slice(0, 220)) + '</div>' +
          '<div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">命中理由：' + esc((h.hitReasons || []).join(" · ")) + '</div>' +
          '<details class="v3-tech-details"><summary>技术详情 ▾</summary><code>' + esc(h.sourceRef.sourceId + ":" + h.sourceRef.relativePath) + (h.sourceRef.lineStart ? ' · L' + h.sourceRef.lineStart : '') + ' · ' + esc((h.chunk && h.chunk.accessTier) || "") + '</code></details>' +
        '</div>'
      ).join("");
  return '<div style="display:flex;flex-direction:column;gap:8px;min-width:0;">' +
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;min-width:0;">' +
      '<input id="ed-kb-query" class="v3-input" style="width:100%;min-width:0;box-sizing:border-box;" placeholder="检索授权资料与产品证据..." value="' + esc(state.kbQuery) + '" />' +
      '<select id="ed-kb-tier" class="v3-select" aria-label="授权层级" style="width:auto;max-width:136px;box-sizing:border-box;">' +
        '<option value="index_only" ' + (state.kbRequiredTier === "index_only" ? "selected" : "") + '>仅检索</option>' +
        '<option value="local_agent" ' + (state.kbRequiredTier === "local_agent" ? "selected" : "") + '>本机助手可用</option>' +
        '<option value="external_service" ' + (state.kbRequiredTier === "external_service" ? "selected" : "") + '>可交外部服务</option>' +
        '<option value="public_quote" ' + (state.kbRequiredTier === "public_quote" ? "selected" : "") + '>可公开引用</option>' +
      '</select>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;min-width:0;">' +
      '<select id="ed-kb-project" class="v3-select" aria-label="项目范围" style="width:100%;min-width:0;box-sizing:border-box;">' +
        '<option value="" ' + (!state.kbProjectId ? "selected" : "") + '>全部项目（不限）</option>' +
        projectOpts.map((p) => '<option value="' + esc(p) + '" ' + (state.kbProjectId === p ? "selected" : "") + '>项目：' + esc(p) + '</option>').join("") +
      '</select>' +
      '<select id="ed-kb-brand" class="v3-select" aria-label="品牌范围" style="width:100%;min-width:0;box-sizing:border-box;">' +
        '<option value="" ' + (!state.kbBrandId ? "selected" : "") + '>全部品牌（不限）</option>' +
        brandOpts.map((b) => '<option value="' + esc(b) + '" ' + (state.kbBrandId === b ? "selected" : "") + '>品牌：' + esc(b) + '</option>').join("") +
      '</select>' +
    '</div>' +
    '<div style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;">' +
      '<button class="v3-btn" id="btn-ed-kb-rebuild" style="padding:4px 10px;font-size:12px;">重建索引</button>' +
      '<button class="v3-btn" id="btn-ed-kb-search" style="padding:4px 12px;font-size:12px;">检索证据</button>' +
    '</div>' +
    hitsHtml +
  '</div>';
}

function renderEditorHandbooksPanel() {
  const hb = state.handbooksExport;
  if (!hb) {
    return '<div style="font-size:12px;opacity:0.75;">正在加载四本手册（品牌、产品、编辑、排期）...</div>';
  }
  const rules = (hb.handbooks && hb.handbooks.editorial && hb.handbooks.editorial.rules) || [];
  const rulesHtml = rules.length === 0
    ? '<div style="font-size:12px;opacity:0.7;">暂无编辑规则。改稿建议需明确采纳后才会生效。</div>'
    : rules.map((r) =>
        '<div style="padding:8px;border:1px solid var(--border);border-radius:8px;font-size:12px;margin-top:6px;">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(r.title) + '</strong><span class="v3-source-badge">' + esc(r.status + " · v" + r.version) + '</span></div>' +
          '<div style="margin:4px 0;opacity:0.85;">' + esc(r.instruction) + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            (r.status !== "adopted" ? '<button class="v3-btn v3-btn-primary" style="padding:2px 8px;font-size:11px;" data-rule-action="adopt" data-rule-id="' + esc(r.ruleId) + '">采纳</button>' : '') +
            (r.status === "adopted" ? '<button class="v3-btn" style="padding:2px 8px;font-size:11px;" data-rule-action="revoke" data-rule-id="' + esc(r.ruleId) + '">撤销</button>' : '') +
            ((r.previousVersions && r.previousVersions.length > 0) ? '<button class="v3-btn" style="padding:2px 8px;font-size:11px;" data-rule-action="rollback" data-rule-id="' + esc(r.ruleId) + '">回滚</button>' : '') +
          '</div>' +
        '</div>'
      ).join("");
  return '<div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
      '<strong>版本化四本手册</strong>' +
      '<button class="v3-btn" id="btn-ed-hb-export" style="padding:3px 8px;font-size:11px;">导出 JSON</button>' +
    '</div>' +
    '<pre style="margin:0;padding:8px;background:var(--surface-2,rgba(0,0,0,0.04));border-radius:8px;white-space:pre-wrap;font-size:11.5px;">' + esc(hb.markdownSummary || "") + '</pre>' +
    '<div style="font-weight:700;margin-top:4px;">编辑规则采纳与回滚</div>' +
    rulesHtml +
  '</div>';
}

function renderWorkUnifiedEditor(work, list) {
  const c = $("#content");
  c.className = "v3-content flush";
  const ed = state.workEditorState;
  if (!ed || (ed.slug !== work.workId && ed.workId !== work.workId && !ed.error)) {
    c.innerHTML = '<div class="v3-empty">正在加载无损原稿编辑器...</div>';
    loadWorkEditor(work.workId).then(() => { if (state.view === "works" && state.worksSubMode === "editor") renderWorkUnifiedEditor(work, list); });
    return;
  }
  if (ed.error) {
    c.innerHTML = '<div class="v3-empty">' + esc(ed.error) + '<div style="margin-top:10px;"><button class="v3-btn" id="btn-ed-back-pack">返回渠道宣发视图</button></div></div>';
    $("#btn-ed-back-pack").onclick = () => { state.worksSubMode = "pack"; render(); };
    return;
  }

  if (state.kbScopeWorkId !== ed.workId) {
    state.kbScopeWorkId = ed.workId;
    state.kbBrandId = ed.brandId || work.brandId || "";
    state.kbProjectId = ed.projectId || work.projectId || "";
    state.kbResult = null;
  }
  const pendingSugs = (ed.suggestions || []).filter((s) => s.status === "pending");
  const conflict = state.workEditorConflict;

  const outlineHtml = (ed.outline || []).length
    ? ed.outline.map((o) =>
        '<button class="v3-outline-item ' + (state.workEditorSelectedPara === o.paragraphId ? "active" : "") + '" data-jump-para="' + esc(o.paragraphId) + '" style="padding-left:' + (8 + (o.level - 1) * 10) + 'px;">' +
          '<span>' + esc(cleanTitle(o.title)) + '</span><span style="opacity:0.6;">L' + o.startLine + '</span>' +
        '</button>'
      ).join("")
    : (ed.paragraphs || []).slice(0, 20).map((p, idx) =>
        '<button class="v3-outline-item ' + (state.workEditorSelectedPara === p.paragraphId ? "active" : "") + '" data-jump-para="' + esc(p.paragraphId) + '">' +
          '<span>段落 ' + (idx + 1) + ' (' + esc(p.kind) + ')</span><span style="opacity:0.6;">L' + p.startLine + '</span>' +
        '</button>'
      ).join("");

  const footnotesHtml = (ed.footnotes || []).length
    ? '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;"><div style="font-size:11px;font-weight:700;opacity:0.75;margin-bottom:4px;">脚注定位 (' + ed.footnotes.length + ')</div>' +
        ed.footnotes.map((f) => '<button class="v3-outline-item" data-jump-para="' + esc(f.paragraphId) + '"><span>' + esc(f.label) + ' ' + esc(f.text.slice(0, 22)) + '</span><span>L' + f.startLine + '</span></button>').join("") +
      '</div>'
    : '';

  const mediaHtml =
    '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">' +
      '<div style="font-size:11px;font-weight:700;opacity:0.75;margin-bottom:6px;">关联影音与素材 (' + (ed.linkedMedia || []).length + ')</div>' +
      ((ed.linkedMedia || []).map((m) =>
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:12px;padding:4px 0;">' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + esc(m.relativePath) + '">[' + esc(m.role) + '] ' + esc(m.label || m.relativePath) + (m.missing ? " (缺文件)" : "") + '</span>' +
          '<button class="v3-btn v3-btn-ghost" style="padding:2px 6px;font-size:11px;" data-unlink-media="' + esc(m.id) + '">解绑</button>' +
        '</div>'
      ).join("") || '<div style="font-size:12px;opacity:0.65;">尚未关联媒体指针</div>') +
      '<div style="display:flex;gap:4px;margin-top:6px;min-width:0;">' +
        '<input id="ed-media-path" class="v3-input" style="flex:1;min-width:0;font-size:12px;padding:4px 6px;" placeholder="如 media/cover.png" />' +
        '<button class="v3-btn" id="btn-ed-link-media" style="flex:0 0 auto;font-size:12px;padding:4px 8px;">关联</button>' +
      '</div>' +
    '</div>';

  const conflictHtml = conflict
    ? '<div class="v3-conflict-banner" id="ed-conflict-banner">' +
        '<div style="font-weight:700;margin-bottom:4px;">外部修改冲突（HTTP 409）</div>' +
        '<div>' + esc(conflict.message) + '</div>' +
        '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ed-reload-disk">载入本地最新</button>' +
          '<button class="v3-btn v3-btn-primary" id="btn-ed-force-save">保留当前并覆盖</button>' +
        '</div>' +
      '</div>'
    : '';

  const sugsHtml = pendingSugs.length
    ? pendingSugs.map((s) =>
        '<div class="v3-suggestion-card" data-sug-id="' + esc(s.id) + '">' +
          '<div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">' +
            '<strong>段落建议 · ' + esc(s.reason) + '</strong>' +
            '<span style="opacity:0.65;">' + esc(s.paragraphId) + '</span>' +
          '</div>' +
          '<div class="v3-diff-del">- ' + esc(s.before) + '</div>' +
          '<div class="v3-diff-add">+ ' + esc(s.after) + '</div>' +
          '<div style="display:flex;gap:6px;margin-top:6px;">' +
            '<button class="v3-btn v3-btn-primary" data-apply-sug="' + esc(s.id) + '">接受此段</button>' +
            '<button class="v3-btn" data-reject-sug="' + esc(s.id) + '">退回</button>' +
          '</div>' +
        '</div>'
      ).join("")
    : '<div style="font-size:12px;opacity:0.7;margin-top:8px;">当前暂无待审段落建议。选中大纲段落后可在下方发起按段修改建议。</div>';

  c.innerHTML =
    '<div style="display:flex;flex-direction:column;height:100%;min-height:0;">' +
      '<div class="v3-editor-mobile-tabs">' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "editor" ? "v3-btn-primary" : "") + '" data-ed-mob="editor">原稿</button>' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "preview" ? "v3-btn-primary" : "") + '" data-ed-mob="preview">预览</button>' +
        '<button class="v3-btn ' + (state.workEditorMobileTab === "qa" ? "v3-btn-primary" : "") + '" data-ed-mob="qa">质检</button>' +
        '<button class="v3-btn" id="btn-ed-mob-outline">大纲</button>' +
      '</div>' +
      '<div class="v3-editor-shell ' + (state.workEditorOutlineOpen ? "outline-open" : "") + '" data-mobile-tab="' + esc(state.workEditorMobileTab) + '">' +
        '<aside class="v3-editor-pane v3-editor-outline-pane ' + (state.workEditorOutlineOpen ? "drawer-open" : "") + '" aria-label="章节与段落大纲">' +
          '<div class="v3-editor-pane-head">' +
            '<strong style="font-size:13px;">章节与段落</strong>' +
            '<button class="v3-btn v3-btn-ghost" id="btn-close-outline-drawer" style="padding:2px 6px;font-size:11px;">收起</button>' +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            outlineHtml + footnotesHtml + mediaHtml +
          '</div>' +
        '</aside>' +
        '<section class="v3-editor-pane v3-editor-main-pane">' +
          '<div class="v3-editor-pane-head" style="flex-wrap:nowrap;">' +
            '<div style="display:flex;gap:6px;align-items:center;min-width:0;flex:1;overflow:hidden;">' +
              '<button class="v3-btn v3-btn-ghost" id="btn-ed-back-works" style="flex-shrink:0;padding:4px 8px;font-size:12px;">← 作品列表</button>' +
              '<button class="v3-btn" id="btn-toggle-outline-drawer" aria-expanded="' + String(Boolean(state.workEditorOutlineOpen)) + '" style="flex-shrink:0;padding:4px 8px;font-size:12px;">大纲</button>' +
              ((list && list.length > 1)
                ? '<select id="ed-work-switcher" class="v3-select" aria-label="切换作品" style="max-width:170px;min-width:0;font-size:12px;padding:3px 6px;">' +
                    list.map((w) => '<option value="' + esc(w.workId) + '" ' + (w.workId === work.workId ? "selected" : "") + '>' + esc(w.title || w.workId) + '</option>').join("") +
                  '</select>'
                : '<strong style="font-size:14px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + esc(ed.title) + '">' + esc(ed.title) + '</strong>') +
              (ed.derivedFrom ? '<span class="v3-pill" style="flex-shrink:0;" title="衍生自只读原件：' + esc(ed.derivedFrom.chapterPath || ed.derivedFrom.relativePath) + '">只读原件派生</span>' : '<span class="v3-pill" style="flex-shrink:0;">工作区原稿</span>') +
              '<span class="v3-source-badge warn" id="ed-dirty-badge" style="flex-shrink:0;display:' + (state.workEditorDraft !== ed.content ? "inline-flex" : "none") + ';">未保存修改</span>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-shrink:0;">' +
              '<button class="v3-btn v3-btn-sm" id="btn-ed-undo" ' + (ed.undoDepth <= 0 ? "disabled" : "") + '>撤销 (' + ed.undoDepth + ')</button>' +
              '<button class="v3-btn v3-btn-sm ' + (state.workEditorDraft !== ed.content ? "v3-btn-primary" : "v3-btn-ghost") + '" id="btn-ed-save" ' + (state.workEditorDraft !== ed.content ? "" : "disabled") + '>' + (state.workEditorDraft !== ed.content ? "保存原稿" : "已保存") + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            conflictHtml +
            '<textarea id="editor-raw-textarea" class="v3-editor-textarea" aria-label="Markdown 原稿编辑区">' + esc(state.workEditorDraft) + '</textarea>' +
            '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">' +
              '<div style="font-size:12px;font-weight:700;">按段审稿建议（' + pendingSugs.length + ' 条待处理）</div>' +
              sugsHtml +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="v3-editor-pane v3-editor-preview-pane">' +
          '<div class="v3-editor-pane-head">' +
            '<div class="v3-ins-tab-group">' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "preview" ? "active" : "") + '" id="btn-ed-rtab-preview">渠道预览</button>' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "kb" ? "active" : "") + '" id="btn-ed-rtab-kb">证据检索</button>' +
              '<button class="v3-ins-tab ' + (state.workEditorRightTab === "handbooks" ? "active" : "") + '" id="btn-ed-rtab-handbooks">四本手册</button>' +
            '</div>' +
            (state.workEditorRightTab === "preview"
              ? '<div class="v3-mode-seg v3-mode-seg-sm">' +
                  '<button class="v3-mode-seg-btn ' + (state.workEditorPreviewWidth === "mobile" ? "active" : "") + '" id="btn-ed-w-mobile">手机</button>' +
                  '<button class="v3-mode-seg-btn ' + (state.workEditorPreviewWidth === "wide" ? "active" : "") + '" id="btn-ed-w-wide">宽栏</button>' +
                '</div>'
              : '') +
          '</div>' +
          '<div class="v3-editor-pane-body">' +
            (state.workEditorRightTab === "preview"
              ? '<div class="v3-preview-frame ' + (state.workEditorPreviewWidth === "mobile" ? "mobile-width" : "") + '">' +
                  renderSafeChannelPreview(state.workEditorDraft) +
                '</div>'
              : state.workEditorRightTab === "kb"
                ? renderEditorKbPanel()
                : renderEditorHandbooksPanel()) +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';

  const ta = $("#editor-raw-textarea");
  if (ta) {
    ta.oninput = (e) => {
      state.workEditorDraft = e.target.value;
      const isDirtyNow = state.workEditorDraft !== ed.content;
      const dirtyBadge = $("#ed-dirty-badge");
      if (dirtyBadge) dirtyBadge.style.display = isDirtyNow ? "inline-flex" : "none";
      const saveBtn = $("#btn-ed-save");
      if (saveBtn) {
        saveBtn.disabled = !isDirtyNow;
        saveBtn.textContent = isDirtyNow ? "保存原稿" : "已保存";
        saveBtn.classList.toggle("v3-btn-primary", isDirtyNow);
        saveBtn.classList.toggle("v3-btn-ghost", !isDirtyNow);
      }
      const pf = c.querySelector(".v3-preview-frame");
      if (pf) pf.innerHTML = renderSafeChannelPreview(state.workEditorDraft);
    };
    ta.onkeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        if ($("#btn-ed-save")) $("#btn-ed-save").click();
      }
    };
  }
  if ($("#btn-ed-back-works")) {
    $("#btn-ed-back-works").onclick = () => {
      if (!confirmDiscardUnsavedDraft()) return;
      state.worksSubMode = "pack";
      render();
    };
  }
  if ($("#ed-work-switcher")) {
    $("#ed-work-switcher").onchange = async (e) => {
      const nextId = e.target.value;
      if (!nextId || nextId === work.workId) return;
      if (!confirmDiscardUnsavedDraft()) {
        e.target.value = work.workId;
        return;
      }
      state.selectedWorkId = nextId;
      state.workEditorState = null;
      await loadWorkEditor(nextId);
      render();
    };
  }
  const openDrawer = (opener) => {
    state.lastFocusId = (opener && opener.id) || "btn-toggle-outline-drawer";
    state.workEditorOutlineOpen = true;
    renderWorkUnifiedEditor(work, list);
    const closeBtn = $("#btn-close-outline-drawer");
    if (closeBtn) { try { closeBtn.focus(); } catch {} }
  };
  const closeDrawer = () => {
    state.workEditorOutlineOpen = false;
    renderWorkUnifiedEditor(work, list);
    const restoreEl = document.getElementById(state.lastFocusId || "btn-toggle-outline-drawer");
    if (restoreEl && typeof restoreEl.focus === "function") {
      try { restoreEl.focus(); } catch {}
    }
  };
  if ($("#btn-toggle-outline-drawer")) $("#btn-toggle-outline-drawer").onclick = (e) => state.workEditorOutlineOpen ? closeDrawer() : openDrawer(e.currentTarget);
  if ($("#btn-ed-mob-outline")) $("#btn-ed-mob-outline").onclick = (e) => state.workEditorOutlineOpen ? closeDrawer() : openDrawer(e.currentTarget);
  if ($("#btn-close-outline-drawer")) $("#btn-close-outline-drawer").onclick = () => closeDrawer();

  c.querySelectorAll("[data-ed-mob]").forEach((btn) => {
    btn.onclick = () => { state.workEditorMobileTab = btn.dataset.edMob; renderWorkUnifiedEditor(work, list); };
  });
  if ($("#btn-ed-w-mobile")) $("#btn-ed-w-mobile").onclick = () => { state.workEditorPreviewWidth = "mobile"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-w-wide")) $("#btn-ed-w-wide").onclick = () => { state.workEditorPreviewWidth = "wide"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-preview")) $("#btn-ed-rtab-preview").onclick = () => { state.workEditorRightTab = "preview"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-kb")) $("#btn-ed-rtab-kb").onclick = () => { state.workEditorRightTab = "kb"; renderWorkUnifiedEditor(work, list); };
  if ($("#btn-ed-rtab-handbooks")) $("#btn-ed-rtab-handbooks").onclick = async () => {
    state.workEditorRightTab = "handbooks";
    state.handbooksExport = await fetch("/api/v3/handbooks/export").then((x) => x.json()).catch(() => null);
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-kb-rebuild")) $("#btn-ed-kb-rebuild").onclick = async () => {
    await fetch("/api/v3/kb/rebuild", { method: "POST" }).catch(() => null);
    toast("知识库派生索引已重建（未修改任何外部原件）");
  };
  if ($("#ed-kb-project")) $("#ed-kb-project").onchange = (e) => {
    state.kbProjectId = e.target.value || "";
    state.kbResult = null;
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#ed-kb-brand")) $("#ed-kb-brand").onchange = (e) => {
    state.kbBrandId = e.target.value || "";
    state.kbResult = null;
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-kb-search")) $("#btn-ed-kb-search").onclick = async () => {
    state.kbQuery = ($("#ed-kb-query") && $("#ed-kb-query").value) || "";
    state.kbRequiredTier = ($("#ed-kb-tier") && $("#ed-kb-tier").value) || "local_agent";
    state.kbBrandId = ($("#ed-kb-brand") && $("#ed-kb-brand").value) || "";
    state.kbProjectId = ($("#ed-kb-project") && $("#ed-kb-project").value) || "";
    state.kbResult = await fetch("/api/v3/kb/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: state.kbQuery,
        requiredTier: state.kbRequiredTier,
        brandId: state.kbBrandId || undefined,
        projectId: state.kbProjectId || undefined,
      }),
    }).then((x) => x.json()).catch(() => null);
    renderWorkUnifiedEditor(work, list);
  };
  if ($("#btn-ed-hb-export")) $("#btn-ed-hb-export").onclick = () => {
    if (!state.handbooksExport) return;
    const blob = new Blob([JSON.stringify(state.handbooksExport, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aimake-handbooks-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  c.querySelectorAll("[data-rule-action]").forEach((btn) => {
    btn.onclick = async () => {
      const act = btn.dataset.ruleAction;
      const rid = btn.dataset.ruleId;
      if (!act || !rid) return;
      await fetch("/api/v3/handbooks/editorial/rules/" + encodeURIComponent(rid) + "/" + act, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmedBy: "creator" }),
      }).catch(() => null);
      state.handbooksExport = await fetch("/api/v3/handbooks/export").then((x) => x.json()).catch(() => null);
      renderWorkUnifiedEditor(work, list);
    };
  });

  c.querySelectorAll("[data-jump-para]").forEach((btn) => {
    btn.onclick = () => {
      state.workEditorSelectedPara = btn.dataset.jumpPara;
      const p = (ed.paragraphs || []).find((x) => x.paragraphId === btn.dataset.jumpPara);
      if (p && ta) {
        ta.focus();
        ta.setSelectionRange(p.startOffset, p.endOffset);
      }
      if (state.workEditorOutlineOpen) closeDrawer();
    };
  });

  const doSave = async (forceOverwrite) => {
    const res = await fetch("/api/v3/works/" + encodeURIComponent(ed.workId) + "/save", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: state.workEditorDraft,
        expectedBaseHash: (forceOverwrite && state.workEditorConflict?.diskHash) || ed.diskHash,
        forceOverwrite: Boolean(forceOverwrite),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.conflict) {
      state.workEditorConflict = data.conflict;
      renderWorkUnifiedEditor(work, list);
      toast("检测到外部修改冲突，已阻止覆盖");
      return;
    }
    if (!res.ok) {
      toast("保存失败：" + (data.error || res.status));
      return;
    }
    state.workEditorState = data.editor;
    state.workEditorDraft = data.editor.content;
    state.workEditorConflict = null;
    renderWorkUnifiedEditor(work, list);
    toast("已无损保存原稿");
  };
  if ($("#btn-ed-save")) $("#btn-ed-save").onclick = () => doSave(false);
  if ($("#btn-ed-force-save")) $("#btn-ed-force-save").onclick = () => doSave(true);
  if ($("#btn-ed-reload-disk")) $("#btn-ed-reload-disk").onclick = async () => { await loadWorkEditor(ed.workId); renderWorkUnifiedEditor(work, list); toast("已载入本地最新原稿"); };
  if ($("#btn-ed-undo")) $("#btn-ed-undo").onclick = async () => {
    if (state.workEditorDraft !== ed.content) return toast("请先保存当前修改，再撤销已保存的版本");
    let u;
    try {
      u = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/undo", { method: "POST", body: JSON.stringify({ expectedBaseHash: ed.diskHash }) });
    } catch (err) {
      toast(err.message || "撤销失败，请先核对原稿");
      return;
    }
    state.workEditorState = u.state;
    state.workEditorDraft = u.state.content;
    state.workEditorConflict = null;
    renderWorkUnifiedEditor(work, list);
    toast(u.undone ? "已撤销上一次修改" : "没有可撤销的记录");
  };

  c.querySelectorAll("[data-apply-sug]").forEach((btn) => {
    btn.onclick = async () => {
      if (state.workEditorDraft !== ed.content) return toast("请先保存当前修改，再接受建议");
      const sugId = btn.dataset.applySug;
      const res = await fetch("/api/v3/works/" + encodeURIComponent(ed.workId) + "/suggestions/" + encodeURIComponent(sugId) + "/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedBaseHash: ed.diskHash }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.conflict) {
        state.workEditorConflict = data.conflict;
        renderWorkUnifiedEditor(work, list);
        toast("原稿已变更，建议无法直接套用");
        return;
      }
      state.workEditorState = data.editor;
      state.workEditorDraft = data.editor.content;
      renderWorkUnifiedEditor(work, list);
      toast("已按段接受建议");
    };
  });
  c.querySelectorAll("[data-reject-sug]").forEach((btn) => {
    btn.onclick = async () => {
      const sugId = btn.dataset.rejectSug;
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/suggestions/" + encodeURIComponent(sugId) + "/reject", { method: "POST", body: "{}" });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已退回该段建议");
    };
  });
  if ($("#btn-ed-link-media")) {
    $("#btn-ed-link-media").onclick = async () => {
      const p = ($("#ed-media-path") ? $("#ed-media-path").value : "").trim();
      if (!p) return;
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/media/link", {
        method: "POST",
        body: JSON.stringify({ relativePath: p, role: "preview" }),
      });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已关联媒体指针");
    };
  }
  c.querySelectorAll("[data-unlink-media]").forEach((btn) => {
    btn.onclick = async () => {
      const data = await api("/api/v3/works/" + encodeURIComponent(ed.workId) + "/media/" + encodeURIComponent(btn.dataset.unlinkMedia), { method: "DELETE" });
      state.workEditorState = data.editor;
      renderWorkUnifiedEditor(work, list);
      toast("已解绑媒体指针");
    };
  });
}

async function byoaFetch(url, opts) {
  const res = await fetch(url, {
    headers: { "content-type": "application/json" },
    ...(opts || {}),
  });
  const data = await res.json().catch(() => ({}));
  const errMsg = (data && data.error && typeof data.error === "object" ? data.error.message : data && data.error) || (data && data.message) || ("HTTP " + res.status);
  return { ok: res.ok, status: res.status, data, errMsg };
}

function byoaTierLabel(tier) {
  if (tier === "index_only") return "仅检索";
  if (tier === "local_agent") return "本机助手可用";
  if (tier === "external_service") return "可交外部服务";
  if (tier === "public_quote") return "可公开引用";
  return tier || "未指定";
}

function byoaChannelLabel(ch) {
  if (ch === "wechat") return "微信公众号";
  if (ch === "xhs" || ch === "xiaohongshu") return "小红书";
  if (ch === "x" || ch === "twitter") return "X";
  if (ch === "zhihu") return "知乎";
  return ch || "未知渠道";
}

function byoaAuditFlagLabel(val, trueLabel, falseLabel) {
  if (val === true) return trueLabel;
  if (val === false) return falseLabel;
  return "未核实（未全仓审计）";
}

function getSelectedByoaChannels() {
  return String(state.byoaHandoffChannels || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function resolveWorkScopeDefaults(activeWork) {
  if (!activeWork) return { projectId: "", brandId: "" };
  const mounted = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const matchedSrc = activeWork.sourceId ? mounted.find((s) => s.sourceId === activeWork.sourceId) : null;
  const projectId = activeWork.projectId || activeWork.productId || (matchedSrc && matchedSrc.projectId) || "";
  const brandId = activeWork.brandId || (matchedSrc && matchedSrc.brandId) || "";
  return { projectId, brandId };
}

function syncByoaSelectionFromWorks() {
  const works = state.works || [];
  if (works.length === 0) {
    state.byoaHandoffWorkId = "";
    state.byoaLastSyncedWorkId = "";
    if (!state.byoaManualScopeOverride) {
      state.byoaHandoffProjectId = "";
      state.byoaHandoffBrandId = "";
    }
    return;
  }
  const existsByoa = state.byoaHandoffWorkId && works.some((w) => w.workId === state.byoaHandoffWorkId);
  if (!existsByoa) {
    const existsSel = state.selectedWorkId && works.some((w) => w.workId === state.selectedWorkId);
    state.byoaHandoffWorkId = existsSel ? state.selectedWorkId : (works[0].workId || "");
  }
  const activeWork = works.find((w) => w.workId === state.byoaHandoffWorkId);
  const workChanged = state.byoaLastSyncedWorkId !== state.byoaHandoffWorkId;
  if (workChanged) {
    state.byoaLastSyncedWorkId = state.byoaHandoffWorkId;
    state.byoaManualScopeOverride = false;
    const defaults = resolveWorkScopeDefaults(activeWork);
    state.byoaHandoffProjectId = defaults.projectId;
    state.byoaHandoffBrandId = defaults.brandId;
  } else if (!state.byoaManualScopeOverride && activeWork) {
    const defaults = resolveWorkScopeDefaults(activeWork);
    state.byoaHandoffProjectId = defaults.projectId;
    state.byoaHandoffBrandId = defaults.brandId;
  }
}

async function refreshByoaHandoff() {
  const [jobsRes, skillsRes] = await Promise.all([
    byoaFetch("/api/v3/byoa/jobs").catch(() => ({ ok: false, data: { data: [] } })),
    byoaFetch("/api/v3/byoa/skills").catch(() => ({ ok: false, data: null })),
  ]);
  state.byoaJobs = jobsRes.ok && Array.isArray(jobsRes.data && jobsRes.data.data) ? jobsRes.data.data : [];
  state.byoaSkillsCatalog = skillsRes.ok && skillsRes.data && skillsRes.data.ok ? skillsRes.data : null;
  syncByoaSelectionFromWorks();
}

function byoaStatusClass(st) {
  if (st === "completed") return "is-done";
  if (st === "proposed") return "is-review";
  if (st === "disconnected" || st === "awaiting_human" || st === "unknown_outcome" || st === "failed") return "is-warn";
  return "";
}

function renderHandoff() {
  const c = $("#content");
  if (!c) return;
  syncByoaSelectionFromWorks();

  const catalog = state.byoaSkillsCatalog || { actions: [], skills: [], externalCandidates: [] };
  const actions = catalog.actions || [];
  const authoredSkills = catalog.skills || [];
  const externalCandidates = catalog.externalCandidates || [];
  const works = state.works || [];
  const jobs = state.byoaJobs || [];
  const mounted = (state.mountedSources || []).filter((s) => s.status !== "detached");
  const selectedChannels = getSelectedByoaChannels();

  const projectSet = new Set();
  const brandSet = new Set();
  for (const w of works) {
    if (w.projectId) projectSet.add(w.projectId);
    if (w.brandId) brandSet.add(w.brandId);
  }
  for (const s of mounted) {
    if (s.projectId) projectSet.add(s.projectId);
    if (s.brandId) brandSet.add(s.brandId);
  }
  for (const p of (state.brands && state.brands.products) || []) {
    if (p.id) brandSet.add(p.id);
  }
  if (state.byoaHandoffProjectId) projectSet.add(state.byoaHandoffProjectId);
  if (state.byoaHandoffBrandId) brandSet.add(state.byoaHandoffBrandId);

  const projectOptionsHtml =
    '<option value="" ' + (!state.byoaHandoffProjectId ? "selected" : "") + '>自动跟随当前作品</option>' +
    Array.from(projectSet).map((pid) =>
      '<option value="' + esc(pid) + '" ' + (state.byoaHandoffProjectId === pid ? "selected" : "") + '>' + esc(pid) + '</option>'
    ).join("");

  const brandOptionsHtml =
    '<option value="" ' + (!state.byoaHandoffBrandId ? "selected" : "") + '>自动跟随当前作品</option>' +
    Array.from(brandSet).map((bid) => {
      const prod = ((state.brands && state.brands.products) || []).find((p) => p.id === bid);
      return '<option value="' + esc(bid) + '" ' + (state.byoaHandoffBrandId === bid ? "selected" : "") + '>' + esc(prod ? prod.name : bid) + '</option>';
    }).join("");

  const channelDefs = [
    { id: "wechat", label: "微信公众号" },
    { id: "xhs", label: "小红书" },
    { id: "x", label: "X" },
    { id: "zhihu", label: "知乎" },
  ];
  const channelsHtml = channelDefs.map((ch) =>
    '<label class="v3-handoff-check-pill">' +
      '<input type="checkbox" data-byoa-channel="' + esc(ch.id) + '" ' + (selectedChannels.includes(ch.id) ? "checked" : "") + ' />' +
      '<span>' + esc(ch.label) + '</span>' +
    '</label>'
  ).join("");

  const actionChipsHtml = actions.map((a) =>
    '<button class="v3-handoff-action-chip ' + (state.byoaSelectedAction === a.actionId ? "active" : "") + '" data-byoa-action="' + esc(a.actionId) + '" title="' + esc(a.description || "") + '">' +
      '<span>' + esc(a.label) + '</span>' +
    '</button>'
  ).join("");

  const workOptionsHtml = works.length === 0
    ? '<option value="">暂无作品（请先在资料库派生或创建作品）</option>'
    : works.map((w) =>
        '<option value="' + esc(w.workId) + '" ' + (state.byoaHandoffWorkId === w.workId ? "selected" : "") + '>' +
          esc(w.title || w.workId) +
        '</option>'
      ).join("");

  const brief = state.byoaLastBrief;
  const briefHtml = brief
    ? '<div class="v3-handoff-audit-row">' +
        '<div><strong>证据简报已生成：</strong>可用事实 ' + (brief.usableFacts ? brief.usableFacts.length : 0) + ' 条，内部背景 ' + (brief.internalBackground ? brief.internalBackground.length : 0) + ' 条，缺少授权 ' + (brief.missingAuthorization ? brief.missingAuthorization.length : 0) + ' 项。</div>' +
        (brief.blockingConflicts && brief.blockingConflicts.length > 0
          ? '<div style="color:var(--warn);margin-top:4px;">阻断提示：' + esc(brief.blockingConflicts.join("；")) + '</div>'
          : '<div style="color:var(--live);margin-top:4px;">当前授权范围校验通过，可进入交接与待审改编。</div>') +
        (brief.missingAuthorization && brief.missingAuthorization.length > 0
          ? '<div style="margin-top:4px;">未纳入来源：' + brief.missingAuthorization.map((m) => esc(m.label + "（当前：" + byoaTierLabel(m.actualTier) + "，需要：" + byoaTierLabel(m.requiredTier) + "）")).join("、") + '</div>'
          : '') +
      '</div>'
    : '';

  const jobsHtml = jobs.length === 0
    ? '<div class="v3-handoff-audit-row">当前工作区还没有交接任务。你可以确认作品后，点击左侧「创建交接任务」发起离线交接或交给 Gemini。</div>'
    : jobs.map((job) => {
        const isSel = state.byoaSelectedJobId === job.jobId;
        const outputsHtml = (job.outputs || []).map((out) =>
          '<div class="v3-handoff-btn-row" style="align-items:center;margin-top:4px;">' +
            '<span class="v3-meta-inline">待审稿：' + esc(byoaChannelLabel(out.channel)) + '（' + (out.status === "accepted" ? "已采纳" : "待审阅") + '）</span>' +
            '<button class="v3-btn" data-byoa-diff="' + esc(out.editionId) + '" data-byoa-job="' + esc(job.jobId) + '">查看差异</button>' +
            (out.status !== "accepted"
              ? '<button class="v3-btn v3-btn-primary" data-byoa-accept="' + esc(out.editionId) + '" data-byoa-job="' + esc(job.jobId) + '" data-byoa-rev="' + esc(job.baseRev || "") + '">按版本采纳</button>'
              : '') +
          '</div>'
        ).join("");
        const modeLabel = job.handoffMode === "external_gemini" ? "交给 Gemini（需可交外部服务授权）" : "离线文件交接（本机）";
        return '<div class="v3-handoff-job-item ' + (isSel ? "selected" : "") + '">' +
          '<div class="v3-handoff-job-top">' +
            '<strong>' + esc(job.title || job.jobId) + '</strong>' +
            '<span class="v3-handoff-status-pill ' + byoaStatusClass(job.state) + '">' + esc(job.stateLabel || job.state) + '</span>' +
          '</div>' +
          '<div class="v3-handoff-card-sub">' +
            esc(modeLabel) +
            (job.legacyCompatible ? ' · 兼容旧版任务' : '') +
            (!job.grantValid ? ' · 授权已失效' : '') +
          '</div>' +
          (!job.grantValid && job.grantIssues && job.grantIssues.length > 0
            ? '<div style="font-size:12px;color:var(--warn);">授权提示：' + esc(job.grantIssues.join("；")) + '</div>'
            : '') +
          '<div class="v3-handoff-btn-row">' +
            '<button class="v3-btn" data-byoa-copy="' + esc(job.jobId) + '">复制交接指令</button>' +
            (job.grantValid && job.state !== "completed" && job.state !== "unknown_outcome"
              ? '<button class="v3-btn" data-byoa-adapt="' + esc(job.jobId) + '">生成待审稿</button>'
              : '') +
            (job.state === "disconnected" || job.state === "awaiting_human" || job.state === "pending_pickup"
              ? '<button class="v3-btn" data-byoa-resume="' + esc(job.jobId) + '">继续恢复</button>'
              : '') +
            (job.state === "unknown_outcome"
              ? '<button class="v3-btn" data-byoa-resolve="confirmed_not_sent" data-byoa-job="' + esc(job.jobId) + '">确认未发出并重做</button>' +
                '<button class="v3-btn" data-byoa-resolve="confirmed_remote" data-byoa-job="' + esc(job.jobId) + '">确认已生效</button>'
              : '') +
          '</div>' +
          outputsHtml +
          '<details class="v3-handoff-details">' +
            '<summary>技术详情与恢复命令</summary>' +
            '<pre class="v3-handoff-tech-pre">' +
              esc(
                "jobId: " + job.jobId +
                (job.workId ? "\\nworkId: " + job.workId : "") +
                (job.baseRev ? "\\nbaseRev: " + job.baseRev : "") +
                (job.projectId ? "\\nprojectId: " + job.projectId : "") +
                (job.brandId ? "\\nbrandId: " + job.brandId : "") +
                (job.requiredTier ? "\\nrequiredTier: " + job.requiredTier : "") +
                "\\njobDir: " + (job.jobDir || "") +
                "\\n恢复命令: " + (job.recoveryCommand || "")
              ) +
            '</pre>' +
          '</details>' +
        '</div>';
      }).join("");

  const diff = state.byoaDiffData;
  const diffHtml = diff
    ? '<div class="v3-handoff-diff-box">' +
        '<div class="v3-handoff-card-head">' +
          '<h3 class="v3-handoff-card-title">待审稿差异预览（' + esc(byoaChannelLabel(diff.channel)) + '）</h3>' +
          '<button class="v3-btn v3-btn-ghost" id="btn-close-byoa-diff">关闭</button>' +
        '</div>' +
        '<div class="v3-handoff-card-sub">' +
          '新增 ' + diff.addedLines + ' 行 · 删除 ' + diff.removedLines + ' 行 · ' +
          (diff.baseRevMatch ? '版本一致' : '版本已变化（存在冲突）') + ' · ' +
          (diff.grantValid ? '授权有效' : '授权已撤销') +
        '</div>' +
        (diff.blockReasons && diff.blockReasons.length > 0
          ? '<div style="font-size:12px;color:var(--warn);">采纳拦截：' + esc(diff.blockReasons.join("；")) + '</div>'
          : '') +
        '<pre class="v3-handoff-tech-pre">' +
          (diff.previewLines || []).slice(0, 60).map((ln) => esc((ln.kind === "add" ? "+ " : ln.kind === "remove" ? "- " : "  ") + ln.text)).join("\\n") +
        '</pre>' +
      '</div>'
    : '';

  const skillsHtml = authoredSkills.map((s) =>
    '<div class="v3-handoff-skill-card">' +
      '<div class="v3-handoff-job-top">' +
        '<strong>' + esc(s.title) + '</strong>' +
        '<span class="v3-handoff-status-pill ' + (s.installed ? (s.locallyModified ? "is-warn" : "is-done") : "") + '">' +
          (s.installed ? (s.locallyModified ? "已装入（本地已改动）" : "已装入工作区") : "未安装") +
        '</span>' +
      '</div>' +
      '<div class="v3-handoff-card-sub">' + esc(s.summary) + '</div>' +
      '<div class="v3-handoff-btn-row">' +
        (!s.installed
          ? '<button class="v3-btn" data-byoa-install="' + esc(s.id) + '">装入当前工作区</button>'
          : (s.locallyModified
              ? '<button class="v3-btn" data-byoa-install-force="' + esc(s.id) + '">覆盖本地改动并同步</button>'
              : '<button class="v3-btn" data-byoa-install="' + esc(s.id) + '">重新校验安装</button>')) +
      '</div>' +
      '<details class="v3-handoff-details">' +
        '<summary>技能路径与校验信息</summary>' +
        '<pre class="v3-handoff-tech-pre">' +
          esc(
            "skillId: " + s.id +
            "\\nversion: " + s.version +
            "\\nlicense: " + s.license +
            "\\npermissions: " + (s.permissions || []).join(", ") +
            (s.installedTargets && s.installedTargets.length > 0 ? "\\ninstalledTargets: " + s.installedTargets.join(", ") : "\\n目标目录: <workspace>/.agents/skills/" + s.id) +
            (s.installedSha256 ? "\\nsha256: " + s.installedSha256 : "")
          ) +
        '</pre>' +
      '</details>' +
    '</div>'
  ).join("");

  const evalPkt = state.byoaLastEvalPacket;
  const evalHtml = evalPkt
    ? '<div class="v3-handoff-audit-row">' +
        '<strong>已生成同题隔离评测样例：</strong>' + esc(evalPkt.evalDir) + '（状态：未做外部模型盲测，未执行任何外部脚本）' +
      '</div>'
    : '';

  const externalAuditHtml = externalCandidates.map((c) => {
    const st = c.staticAudit || {};
    return '<div class="v3-handoff-audit-row">' +
      '<div><strong>' + esc(c.name) + '</strong> · 许可：' + esc(c.license) + '</div>' +
      '<div>静态审查范围：仅具体技能级 · 脚本：' + esc(byoaAuditFlagLabel(st.containsScripts, "已见脚本（默认禁用）", "未见脚本")) + ' · 联网：' + esc(byoaAuditFlagLabel(st.requiresNetwork, "需联网", "无需联网")) + '</div>' +
      '<div>对照评测：<strong>未做外部模型盲测（不伪造外网跑分）</strong> · ' + esc((c.comparisonRubric && c.comparisonRubric.honestNote) || "") + '</div>' +
    '</div>';
  }).join("");

  c.innerHTML =
    '<div class="v3-handoff-wrap">' +
      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">常用创作动作</h2>' +
          '<span class="v3-meta-inline">点选动作即可带入对应能力，所有产出先进入待审提议区</span>' +
        '</div>' +
        '<div class="v3-handoff-actions-bar">' + actionChipsHtml + '</div>' +
      '</div>' +

      '<div class="v3-handoff-grid">' +
        '<div class="v3-handoff-card">' +
          '<div class="v3-handoff-card-head">' +
            '<h2 class="v3-handoff-card-title">发起交接与证据简报</h2>' +
          '</div>' +
          '<p class="v3-handoff-card-sub">离线文件交接可用「本机助手可用」来源；交给外部 Gemini 必须具备「可交外部服务」或「可公开引用」授权，「仅检索」来源始终排除。</p>' +
          '<div class="v3-handoff-form-row">' +
            '<div class="v3-field">' +
              '<label>选择作品</label>' +
              '<select class="v3-select" id="byoa-work-select">' + workOptionsHtml + '</select>' +
            '</div>' +
            '<div class="v3-field">' +
              '<label>交接方式</label>' +
              '<select class="v3-select" id="byoa-mode-select">' +
                '<option value="offline_file" ' + (state.byoaHandoffMode === "offline_file" ? "selected" : "") + '>离线文件交接（本机）</option>' +
                '<option value="external_gemini" ' + (state.byoaHandoffMode === "external_gemini" ? "selected" : "") + '>交给 Gemini（需可交外部服务授权）</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="v3-handoff-form-row">' +
            '<div class="v3-field">' +
              '<label>项目范围</label>' +
              '<select class="v3-select" id="byoa-project-select">' + projectOptionsHtml + '</select>' +
            '</div>' +
            '<div class="v3-field">' +
              '<label>品牌范围</label>' +
              '<select class="v3-select" id="byoa-brand-select">' + brandOptionsHtml + '</select>' +
            '</div>' +
          '</div>' +
          '<div class="v3-field">' +
            '<label>目标渠道</label>' +
            '<div class="v3-handoff-check-row">' + channelsHtml + '</div>' +
          '</div>' +
          '<div class="v3-handoff-btn-row">' +
            '<button class="v3-btn" id="btn-byoa-build-brief">生成证据简报</button>' +
            '<button class="v3-btn v3-btn-primary" id="btn-byoa-create-handoff">创建交接任务</button>' +
          '</div>' +
          briefHtml +
          diffHtml +
        '</div>' +

        '<div class="v3-handoff-card">' +
          '<div class="v3-handoff-card-head">' +
            '<h2 class="v3-handoff-card-title">交接任务与断点恢复</h2>' +
            '<span class="v3-meta-inline tabular">' + jobs.length + ' 项</span>' +
          '</div>' +
          '<p class="v3-handoff-card-sub">复制交接指令不会伪造“执行中”状态，任务仍保持“待领取”直到实际领取；重启后可跳过已完成步骤并保留部分结果。</p>' +
          '<div class="v3-handoff-job-list">' + jobsHtml + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">工作区按需技能（仅装入当前工作区）</h2>' +
          '<span class="v3-meta-inline">锁定于工作区技能锁文件 · 绝不写入用户主目录</span>' +
        '</div>' +
        '<div class="v3-handoff-skills-grid">' + skillsHtml + '</div>' +
      '</div>' +

      '<div class="v3-handoff-card">' +
        '<div class="v3-handoff-card-head">' +
          '<h2 class="v3-handoff-card-title">外部候选许可核查与能力边界</h2>' +
          '<button class="v3-btn" id="btn-byoa-gen-eval">生成同题隔离评测样例</button>' +
        '</div>' +
        '<div class="v3-handoff-audit-list">' +
          evalHtml +
          externalAuditHtml +
          '<div class="v3-handoff-audit-row">' +
            '<strong>当前阶段能力边界（如实说明）：</strong>本阶段（BYOA E）未包含自动外发渠道发布、真实平台账号登录及自动化数据抓取（属后续阶段 F/G）；未安装或运行任何外部候选脚本，也未做外部模型盲测。' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.querySelectorAll("[data-byoa-action]").forEach((btn) => {
    btn.onclick = () => {
      state.byoaSelectedAction = btn.dataset.byoaAction;
      renderHandoff();
    };
  });

  const readCurrentScope = () => ({
    workId: ($("#byoa-work-select") ? $("#byoa-work-select").value : "") || state.byoaHandoffWorkId || state.selectedWorkId || (works[0] ? works[0].workId : ""),
    projectId: ($("#byoa-project-select") ? $("#byoa-project-select").value : state.byoaHandoffProjectId) || undefined,
    brandId: ($("#byoa-brand-select") ? $("#byoa-brand-select").value : state.byoaHandoffBrandId) || undefined,
  });

  if ($("#byoa-work-select")) {
    $("#byoa-work-select").onchange = (e) => {
      state.byoaHandoffWorkId = e.target.value;
      state.byoaLastSyncedWorkId = state.byoaHandoffWorkId;
      state.byoaManualScopeOverride = false;
      const w = works.find((x) => x.workId === state.byoaHandoffWorkId);
      const defaults = resolveWorkScopeDefaults(w);
      state.byoaHandoffProjectId = defaults.projectId;
      state.byoaHandoffBrandId = defaults.brandId;
      renderHandoff();
    };
  }
  if ($("#byoa-mode-select")) {
    $("#byoa-mode-select").onchange = (e) => { state.byoaHandoffMode = e.target.value; };
  }
  if ($("#byoa-project-select")) {
    $("#byoa-project-select").onchange = (e) => {
      state.byoaHandoffProjectId = e.target.value;
      state.byoaManualScopeOverride = true;
    };
  }
  if ($("#byoa-brand-select")) {
    $("#byoa-brand-select").onchange = (e) => {
      state.byoaHandoffBrandId = e.target.value;
      state.byoaManualScopeOverride = true;
    };
  }
  document.querySelectorAll("[data-byoa-channel]").forEach((chk) => {
    chk.onchange = () => {
      const checked = Array.from(document.querySelectorAll("[data-byoa-channel]"))
        .filter((el) => el.checked)
        .map((el) => el.dataset.byoaChannel);
      state.byoaHandoffChannels = checked.join(",");
    };
  });

  if ($("#btn-byoa-build-brief")) {
    $("#btn-byoa-build-brief").onclick = async () => {
      const sc = readCurrentScope();
      if (!sc.workId) { toast("请先选择作品"); return; }
      state.byoaHandoffWorkId = sc.workId;
      const res = await byoaFetch("/api/v3/byoa/brief", {
        method: "POST",
        body: JSON.stringify({
          workId: sc.workId,
          handoffMode: state.byoaHandoffMode,
          projectId: sc.projectId,
          brandId: sc.brandId,
        }),
      });
      if (!res.ok) { toast("生成简报被拦截：" + res.errMsg); return; }
      state.byoaLastBrief = res.data && res.data.data ? res.data.data : null;
      toast("证据简报已生成");
      renderHandoff();
    };
  }

  if ($("#btn-byoa-create-handoff")) {
    $("#btn-byoa-create-handoff").onclick = async () => {
      const sc = readCurrentScope();
      if (!sc.workId) { toast("请先选择作品"); return; }
      const chs = getSelectedByoaChannels();
      if (chs.length === 0) { toast("请至少勾选一个目标渠道"); return; }
      state.byoaHandoffWorkId = sc.workId;
      const act = actions.find((a) => a.actionId === state.byoaSelectedAction);
      const res = await byoaFetch("/api/v3/byoa/handoff", {
        method: "POST",
        body: JSON.stringify({
          workId: sc.workId,
          handoffMode: state.byoaHandoffMode,
          skillId: act ? act.skillId : undefined,
          channels: chs,
          projectId: sc.projectId,
          brandId: sc.brandId,
        }),
      });
      if (!res.ok) { toast("创建交接失败：" + res.errMsg); return; }
      state.byoaSelectedJobId = res.data && res.data.data ? res.data.data.jobId : "";
      await refreshByoaHandoff();
      toast("已创建交接任务（当前状态：待领取）");
      render();
    };
  }

  if ($("#btn-byoa-gen-eval")) {
    $("#btn-byoa-gen-eval").onclick = async () => {
      const res = await byoaFetch("/api/v3/byoa/skills/eval", { method: "POST", body: JSON.stringify({}) });
      if (!res.ok) { toast("生成评测样例失败：" + res.errMsg); return; }
      state.byoaLastEvalPacket = res.data;
      toast("已生成同题隔离评测样例（未做外部模型盲测）");
      renderHandoff();
    };
  }

  if ($("#btn-close-byoa-diff")) {
    $("#btn-close-byoa-diff").onclick = () => {
      state.byoaDiffData = null;
      renderHandoff();
    };
  }

  document.querySelectorAll("[data-byoa-copy]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaCopy;
      const job = jobs.find((j) => j.jobId === jobId);
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/copy", {
        method: "POST",
        body: JSON.stringify({ actor: "studio-ui" }),
      });
      if (!res.ok) { toast("记录复制失败：" + res.errMsg); return; }
      const cmd = (job && job.recoveryCommand) || ("aimake job inspect " + jobId);
      navigator.clipboard?.writeText(cmd).catch(() => {});
      await refreshByoaHandoff();
      toast("已复制交接指令（任务仍保持待领取）");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-adapt]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaAdapt;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/adapt", {
        method: "POST",
        body: JSON.stringify({ ownerId: "studio-local-worker" }),
      });
      if (!res.ok) { toast("生成待审稿失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已生成渠道待审稿，请查看差异后采纳");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-resume]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaResume;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/resume", {
        method: "POST",
        body: JSON.stringify({ checkExisting: true, ownerId: "studio-resume-worker" }),
      });
      if (!res.ok) { toast("恢复任务失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已按断点恢复任务");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-resolve]").forEach((btn) => {
    btn.onclick = async () => {
      const jobId = btn.dataset.byoaJob;
      const resolution = btn.dataset.byoaResolve;
      const res = await byoaFetch("/api/v3/byoa/jobs/" + encodeURIComponent(jobId) + "/resolve", {
        method: "POST",
        body: JSON.stringify({ resolution, note: "创作者在交接台确认处理方式" }),
      });
      if (!res.ok) { toast("处理未知结果失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已更新任务核对结果");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-diff]").forEach((btn) => {
    btn.onclick = async () => {
      const editionId = btn.dataset.byoaDiff;
      const jobId = btn.dataset.byoaJob;
      const res = await byoaFetch("/api/v3/byoa/editions/" + encodeURIComponent(editionId) + "/diff?jobId=" + encodeURIComponent(jobId));
      if (!res.ok) { toast("读取差异失败：" + res.errMsg); return; }
      state.byoaDiffData = res.data && res.data.data ? res.data.data : null;
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-accept]").forEach((btn) => {
    btn.onclick = async () => {
      const editionId = btn.dataset.byoaAccept;
      const jobId = btn.dataset.byoaJob;
      const ifMatchRev = btn.dataset.byoaRev;
      const res = await byoaFetch("/api/v3/byoa/editions/" + encodeURIComponent(editionId) + "/accept", {
        method: "POST",
        body: JSON.stringify({ jobId, ifMatchRev }),
      });
      if (!res.ok) { toast("采纳被拦截：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已通过版本校验并采纳到工作区");
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-install]").forEach((btn) => {
    btn.onclick = async () => {
      const skillId = btn.dataset.byoaInstall;
      const res = await byoaFetch("/api/v3/byoa/skills/install", {
        method: "POST",
        body: JSON.stringify({ skillId }),
      });
      if (!res.ok) { toast("安装提示：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已装入当前工作区：" + skillId);
      renderHandoff();
    };
  });

  document.querySelectorAll("[data-byoa-install-force]").forEach((btn) => {
    btn.onclick = async () => {
      const skillId = btn.dataset.byoaInstallForce;
      if (!(await v3Dialog({ title: "覆盖本地技能改动", message: "检测到该技能在工作区内有本地改动，确认覆盖并重新锁定吗？", okText: "覆盖同步", danger: true }))) return;
      const res = await byoaFetch("/api/v3/byoa/skills/install", {
        method: "POST",
        body: JSON.stringify({ skillId, overwriteLocalChanges: true }),
      });
      if (!res.ok) { toast("同步失败：" + res.errMsg); return; }
      await refreshByoaHandoff();
      toast("已覆盖同步并更新技能锁文件");
      renderHandoff();
    };
  });
}


let byoaChRefreshSeq = 0;

async function refreshByoaChannels(syncCalendar = true) {
  const seq = ++byoaChRefreshSeq;
  try {
    const [res] = await Promise.all([
      api("/api/v3/byoa/channels"),
      syncCalendar !== false ? refreshCalendarAndTimeline() : Promise.resolve(),
    ]);
    if (seq !== byoaChRefreshSeq) return;
    if (res && res.ok) {
      state.channelEditions = Array.isArray(res.editions) ? res.editions : [];
      state.channelCapabilities = Array.isArray(res.capabilities) ? res.capabilities : [];
      state.channelAvailableEJobs = Array.isArray(res.availableEJobs) ? res.availableEJobs : [];
      state.channelCalendarSlots = Array.isArray(res.calendarSlots) ? res.calendarSlots : [];
      state.channelTimeline = Array.isArray(res.timeline) ? res.timeline : [];
      state.channelSandboxReceipts = Array.isArray(res.sandboxReceipts) ? res.sandboxReceipts : [];
      if (!state.channelFormDrafts) state.channelFormDrafts = {};
      if (!state.channelSelectedEditionId && state.channelEditions.length > 0) {
        state.channelSelectedEditionId = state.channelEditions[0].editionId;
      }
      renderRail();
      if (state.channelSelectedEditionId) {
        const prev = await api("/api/v3/byoa/channels/preview", {
          method: "POST",
          body: JSON.stringify({ editionId: state.channelSelectedEditionId }),
        }).catch(() => null);
        if (seq !== byoaChRefreshSeq) return;
        state.channelPreviewData = prev && prev.ok ? prev.preview : null;
      } else {
        state.channelPreviewData = null;
      }
      renderRail();
      renderTopbar();
    }
  } catch (e) {
    if (seq !== byoaChRefreshSeq) return;
    toast("刷新渠道状态失败：" + (e.message || e));
  }
}

function chReviewLabel(st) {
  if (st === "accepted") return "已采纳（可交付）";
  if (st === "needs_recheck") return "原稿有变更 · 待复核";
  return "待审（仅预览/比对）";
}

function chReviewPillClass(st) {
  if (st === "accepted") return "ok";
  if (st === "needs_recheck") return "warn";
  return "warn";
}

function chSlotStatusLabel(st) {
  if (st === "scheduled") return "已排期（模拟）";
  if (st === "draft") return "模拟草稿已保存";
  if (st === "failed") return "结果未知（禁重发）";
  if (st === "archived") return "已撤销";
  if (st === "published") return "已发布";
  return st || "未知";
}

function getChDraft(edId) {
  if (!state.channelFormDrafts) state.channelFormDrafts = {};
  if (!state.channelFormDrafts[edId]) state.channelFormDrafts[edId] = {};
  return state.channelFormDrafts[edId];
}

function renderChannels() {
  const el = $("#content");
  if (!el) return;
  const editions = state.channelEditions || [];
  const caps = state.channelCapabilities || [];
  const eJobs = state.channelAvailableEJobs || [];
  const slots = state.channelCalendarSlots || [];
  const timeline = state.channelTimeline || [];
  const sandboxReceipts = state.channelSandboxReceipts || [];
  const selected = editions.find((x) => x.editionId === state.channelSelectedEditionId) || editions[0] || null;
  if (selected && state.channelSelectedEditionId !== selected.editionId) {
    state.channelSelectedEditionId = selected.editionId;
  }
  const preview = state.channelPreviewData && selected && state.channelPreviewData.editionId === selected.editionId
    ? state.channelPreviewData
    : null;
  const mTab = state.channelMobileTab || "edit";
  const sec = state.channelEditorSection || "body";
  const draft = selected ? getChDraft(selected.editionId) : {};

  const capHtml = caps.map((c) =>
    '<div class="v3-ch-card">' +
      '<div class="v3-ch-row" style="justify-content:space-between;">' +
        '<strong>' + esc(c.label) + '</strong>' +
        '<span class="v3-ch-pill ' + (c.simulated ? "warn" : "ok") + '">' + esc(c.statusLabel) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">' + esc(c.accountLabel) + ' · 本机模拟</div>' +
      '<div style="font-size:12px;margin-top:6px;">' + esc(c.reason) + '</div>' +
    '</div>'
  ).join("");

  const eImportOpts = eJobs.map((j, idx) => {
    const chLabels = (j.channels || []).map((ch) => ch === "wechat" ? "公众号" : ch === "xhs" ? "小红书" : ch).join("/");
    return '<option value="' + esc(j.jobId) + '">交接任务 #' + (idx + 1) + '（' + esc(chLabels) + '）</option>';
  }).join("");

  const editionTabs = editions.map((ed) => {
    const chName = ed.channel === "wechat" ? "公众号" : "小红书";
    const active = selected && selected.editionId === ed.editionId ? "active" : "";
    return '<button class="v3-ch-tab ' + active + '" data-ch-select="' + esc(ed.editionId) + '">' +
      esc(chName) + ' · ' + esc(chReviewLabel(ed.reviewState)) +
    '</button>';
  }).join("");

  let editorHtml = '<div class="v3-ch-card">还没有导入的渠道稿件。请先从「Agent 交接」导入公众号或小红书稿件。</div>';
  if (selected) {
    const affectedHtml = (selected.affectedParagraphs || []).length > 0
      ? selected.affectedParagraphs.map((ap) =>
          '<div class="v3-ch-affected"><strong>原稿第 ' + (ap.paragraphIndex + 1) + ' 段已变更</strong>：' +
          esc((ap.previousText || "").slice(0, 80)) + '</div>'
        ).join("")
      : "";

    const uncertainBlocks = Array.isArray(selected.uncertainBlocks) ? selected.uncertainBlocks : [];
    const uncertainHtml = uncertainBlocks.length > 0
      ? '<div class="v3-ch-affected" style="margin-bottom:10px;">' +
          '<strong>发现 ' + uncertainBlocks.length + ' 段待归类内容（含内部标识或来源标记，已拦截交付）</strong>' +
          uncertainBlocks.map((blk, bIdx) =>
            '<div style="margin-top:6px;padding:6px;border:1px solid var(--border,#cbd5e1);border-radius:6px;">' +
              '<div style="font-size:12px;overflow-wrap:anywhere;">' + esc(blk) + '</div>' +
              '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="author_check">移入作者检查</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="evidence">移入出处证据</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="caveat">移入待核实</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="reader">保留到读者正文</button>' +
                '<button class="v3-btn" data-ch-classify="' + bIdx + '" data-ch-target="remove">删除</button>' +
              '</div>' +
            '</div>'
          ).join("") +
        '</div>'
      : "";

    const valTitle = draft.title !== undefined ? draft.title : (selected.title || "");
    const valByline = draft.byline !== undefined ? draft.byline : (selected.byline || "");
    const valOpening = draft.opening !== undefined ? draft.opening : (selected.opening || "");
    const valBody = draft.body !== undefined ? draft.body : (selected.body || "");
    const valLinks = draft.links !== undefined ? draft.links : (selected.externalLinks || []).map((l) => l.url).join("\\n");
    const valChecks = draft.authorChecks !== undefined ? draft.authorChecks : (selected.authorChecks || []).join("\\n");
    const valStory = draft.storyboardNotes !== undefined ? draft.storyboardNotes : (selected.storyboardNotes || []).join("\\n");
    const valCaveats = draft.caveats !== undefined ? draft.caveats : (selected.caveats || []).join("\\n");
    const pubBadge = selected.publicAllowed
      ? '<span class="v3-ch-pill ok">允许公开</span>'
      : '<span class="v3-ch-pill err">受限 · 禁公开导出</span>';

    const bodyPane =
      '<div class="v3-ch-field"><label>标题</label><input class="v3-ch-input" id="ch-title" value="' + esc(valTitle) + '"></div>' +
      '<div class="v3-ch-field"><label>作者署名 / 发布身份（缺省禁止交付）</label><input class="v3-ch-input" id="ch-byline" value="' + esc(valByline) + '" placeholder="例如：林舟（本机模拟）"></div>' +
      '<div class="v3-ch-field"><label>开头导语</label><textarea class="v3-ch-textarea" id="ch-opening" style="min-height:68px;">' + esc(valOpening) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>读者可见正文（不会混入内部检查与分镜）</label><textarea class="v3-ch-textarea" id="ch-body">' + esc(valBody) + '</textarea></div>' +
      (selected.channel === "xhs"
        ? '<div class="v3-ch-field"><label>标签（每行或空格分隔，独立于正文）</label><input class="v3-ch-input" id="ch-tags" value="' + esc(draft.tags !== undefined ? draft.tags : (selected.tags || []).map((t) => "#" + t).join(" ")) + '"></div>'
        : '') +
      '<div class="v3-ch-field"><label>外链（每行一条，仅 http/https）</label><textarea class="v3-ch-textarea" id="ch-links" style="min-height:60px;">' + esc(valLinks) + '</textarea></div>';

    const authorPane =
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">以下内容仅供作者核验，预览与导出时会自动排除，不会发给读者。</div>' +
      '<div class="v3-ch-field"><label>作者检查清单（每行一条）</label><textarea class="v3-ch-textarea" id="ch-author-checks">' + esc(valChecks) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>分镜 / 插图建议 / 封面结构（每行一条）</label><textarea class="v3-ch-textarea" id="ch-storyboard">' + esc(valStory) + '</textarea></div>' +
      '<div class="v3-ch-field"><label>出处证据与待核实限制（每行一条）</label><textarea class="v3-ch-textarea" id="ch-caveats">' + esc(valCaveats) + '</textarea></div>';

    editorHtml =
      '<div class="v3-ch-card ' + (mTab !== "edit" ? "v3-ch-mobile-hide" : "") + '">' +
        '<div class="v3-ch-row" style="justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;">' +
          '<div class="v3-ch-row" style="flex-wrap:wrap;"><strong>' + (selected.channel === "wechat" ? "微信公众号" : "小红书") + ' 独立编辑</strong> ' +
            '<span class="v3-ch-pill ' + chReviewPillClass(selected.reviewState) + '">' + esc(chReviewLabel(selected.reviewState)) + '</span> ' +
            pubBadge +
          '</div>' +
          '<div style="font-size:12px;color:var(--muted,#64748b);">账号：' + esc(selected.accountLabel) + '</div>' +
        '</div>' +
        affectedHtml +
        uncertainHtml +
        '<div class="v3-ch-tabs" style="margin-bottom:10px;">' +
          '<button class="v3-ch-tab ' + (sec === "body" ? "active" : "") + '" id="ch-sec-body">正文区（读者可见）</button>' +
          '<button class="v3-ch-tab ' + (sec === "author" ? "active" : "") + '" id="ch-sec-author">作者说明 / 分镜（内部）</button>' +
        '</div>' +
        (sec === "body" ? bodyPane : authorPane) +
        '<div class="v3-ch-row" style="margin-top:10px;flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ch-save">保存此渠道版本</button>' +
          '<button class="v3-btn" id="btn-ch-reconcile-src">检查原稿变更</button>' +
          (selected.reviewState !== "accepted"
            ? '<button class="v3-btn v3-btn-primary" id="btn-ch-accept">明确采纳（允许交付）</button>'
            : '') +
        '</div>' +
        '<details style="margin-top:10px;font-size:12px;"><summary>技术详情（任务 / 版本 / 源稿 / 授权）</summary>' +
          '<div style="margin-top:6px;overflow-wrap:anywhere;">交接任务：<code>' + esc(selected.sourceJobId || "-") + '</code> · 版本：<code>' + esc(selected.editionRev) + '</code> · 源作品：<code>' + esc(selected.sourceWorkId) + '</code> @ <code>' + esc(selected.sourceBaseRev) + '</code> · 账号 ID：<code>' + esc(selected.accountId) + '</code> · publicAllowed：<code>' + String(Boolean(selected.publicAllowed)) + '</code></div>' +
        '</details>' +
      '</div>';
  }

  let previewHtml = '<div class="v3-ch-card ' + (mTab !== "preview" ? "v3-ch-mobile-hide" : "") + '">请选择渠道稿件查看读者预览与检查项。</div>';
  if (selected && preview) {
    const checksHtml = (preview.validation.checks || []).map((ck) =>
      '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:4px 0;border-bottom:1px solid var(--border,#e2e8f0);">' +
        '<span>' + esc(ck.label) + (ck.blocking ? "（必过）" : "") + '</span>' +
        '<span class="v3-ch-pill ' + (ck.ok ? "ok" : ck.blocking ? "err" : "warn") + '">' + (ck.ok ? "通过" : "待处理") + '</span>' +
      '</div>'
    ).join("");
    const existingSlot = slots.find((s) => s.editionMeta && s.editionMeta.editionId === selected.editionId && s.status !== "archived");
    const defaultSched = draft.scheduledAt !== undefined ? draft.scheduledAt : (existingSlot && existingSlot.scheduledAt ? existingSlot.scheduledAt : "");
    const defaultTz = draft.timezone || (existingSlot && existingSlot.timezone) || "Asia/Shanghai";

    previewHtml =
      '<div class="v3-ch-card ' + (mTab !== "preview" ? "v3-ch-mobile-hide" : "") + '">' +
        '<div class="v3-ch-row" style="justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;">' +
          '<strong>读者预览（已隔离作者说明）</strong>' +
          '<div class="v3-ch-row"><span class="v3-ch-pill warn">本机模拟</span>' +
            (selected.publicAllowed ? '<span class="v3-ch-pill ok">允许公开</span>' : '<span class="v3-ch-pill err">受限</span>') +
          '</div>' +
        '</div>' +
        '<div class="v3-ch-preview-box">' + preview.readerHtml + '</div>' +
        '<div style="margin-top:10px;"><strong style="font-size:12px;">送出前检查项</strong>' + checksHtml + '</div>' +
        '<div class="v3-ch-field" style="margin-top:10px;">' +
          '<label>排期时间（ISO 时间，如 2027-02-09T10:30:00+08:00）与时区</label>' +
          '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
            '<input class="v3-ch-input" id="ch-sched-at" style="flex:1;min-width:180px;" placeholder="2027-02-09T10:30:00+08:00" value="' + esc(defaultSched) + '">' +
            '<select class="v3-ch-select" id="ch-sched-tz" style="width:160px;">' +
              '<option value="Asia/Shanghai"' + (defaultTz === "Asia/Shanghai" ? " selected" : "") + '>Asia/Shanghai</option>' +
              '<option value="America/Los_Angeles"' + (defaultTz === "America/Los_Angeles" ? " selected" : "") + '>America/Los_Angeles</option>' +
              '<option value="UTC"' + (defaultTz === "UTC" ? " selected" : "") + '>UTC</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:11px;color:var(--muted,#64748b);margin:-2px 0 8px;">无偏移时间按所选时区本地时间解析；带 Z 或 ±HH:MM 保留绝对时刻。</div>' +
        '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
          '<button class="v3-btn" id="btn-ch-schedule">排入日历</button>' +
          '<button class="v3-btn" id="btn-ch-deliver-bundle">生成本地交付包</button>' +
          '<button class="v3-btn v3-btn-primary" id="btn-ch-deliver-sandbox">模拟草稿交付</button>' +
          '<button class="v3-btn" id="btn-ch-deliver-timeout">模拟超时（结果未知）</button>' +
        '</div>' +
      '</div>';
  }

  const slotRows = slots.slice(0, 16).map((s) => {
    const meta = s.editionMeta || {};
    const slotId = meta.slotId || "";
    const editionId = meta.editionId || "";
    const localDisp = s.displayLocalTime || s.date;
    const canEdit = slotId && editionId && s.status !== "archived";
    return '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;flex-wrap:wrap;">' +
        '<strong>' + esc(s.platformLabel || s.platform) + ' · ' + esc(localDisp) + '</strong>' +
        '<span class="v3-ch-pill ' + (s.status === "failed" ? "err" : s.status === "archived" ? "warn" : "ok") + '">' + esc(chSlotStatusLabel(s.status)) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">时区：' + esc(s.timezone || "Asia/Shanghai") + (s.scheduledAt ? (' · UTC：' + esc(s.scheduledAt)) : '') + ' · 版本：' + esc(meta.editionRev || "-") + ' · 源稿：' + esc(meta.sourceBaseRev || "-") + '</div>' +
      (canEdit
        ? '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
            '<button class="v3-btn" data-ch-reschedule-slot="' + esc(slotId) + '" data-ch-reschedule-ed="' + esc(editionId) + '" data-ch-reschedule-tz="' + esc(s.timezone || "Asia/Shanghai") + '" data-ch-reschedule-iso="' + esc(s.localIso || s.scheduledAt || "") + '">改期</button>' +
            '<button class="v3-btn" data-ch-cancel-slot="' + esc(slotId) + '" data-ch-cancel-ed="' + esc(editionId) + '">撤销排期</button>' +
          '</div>'
        : '') +
    '</div>';
  }).join("");

  const sandboxRows = sandboxReceipts.slice(0, 16).map((t) => {
    const meta = t.editionMeta || {};
    const rcptId = meta.receiptId || "";
    const editionId = meta.editionId || "";
    const isUnknown = t.persistedState === "unknown" || (!t.persistedState && (meta.note === "unknown_outcome_timeout" || t.status === "failed"));
    const badgeText = isUnknown
      ? "结果未知（禁重发）"
      : t.persistedState === "rejected"
        ? "已标记未落盘"
        : "模拟草稿（不计入上线）";
    return '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;flex-wrap:wrap;">' +
        '<strong>' + esc(t.platformLabel || t.platform) + ' · ' + esc(t.workTitle || t.workId) + '</strong>' +
        '<span class="v3-ch-pill ' + (isUnknown ? "err" : "warn") + '">' + esc(badgeText) + '</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">账号：' + esc(t.account || "-") + ' · 本机模拟 · ' + esc(t.postUrl || "") + '</div>' +
      '<div class="v3-ch-row" style="margin-top:6px;flex-wrap:wrap;">' +
        (editionId ? '<button class="v3-btn" data-ch-snapshot="' + esc(editionId) + '">查看当时原稿快照</button>' : '') +
        '<button class="v3-btn" data-ch-jump-work="' + esc(t.workId) + '">打开作品最新稿</button>' +
        (isUnknown && rcptId
          ? '<button class="v3-btn" data-ch-reconcile="' + esc(rcptId) + '" data-ch-res="mark_draft_saved">核对确认已落盘</button>' +
            '<button class="v3-btn" data-ch-reconcile="' + esc(rcptId) + '" data-ch-res="mark_rejected">标记未落盘</button>'
          : '') +
      '</div>' +
    '</div>';
  }).join("");

  const publishedRows = timeline.slice(0, 12).map((t) =>
    '<div class="v3-ch-list-item">' +
      '<div class="v3-ch-row" style="justify-content:space-between;">' +
        '<strong>' + esc(t.platformLabel || t.platform) + ' · ' + esc(t.workTitle || t.workId) + '</strong>' +
        '<span class="v3-ch-pill ok">已上线</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted,#64748b);margin-top:4px;">' + esc(t.postUrl || "") + '</div>' +
    '</div>'
  ).join("");

  const snap = state.channelSourceSnapshot;
  const snapshotHtml = snap
    ? '<div class="v3-ch-card" style="margin-top:12px;border:1px solid var(--accent,#2563eb);">' +
        '<div class="v3-ch-row" style="justify-content:space-between;">' +
          '<strong>当时原稿快照（' + esc(snap.sourceBaseRev) + '）' + (snap.currentMatchesBase ? ' · 与当前一致' : ' · 当前已变为 ' + esc(snap.currentRev)) + '</strong>' +
          '<button class="v3-btn" id="btn-ch-close-snapshot">关闭</button>' +
        '</div>' +
        '<div style="margin-top:8px;max-height:240px;overflow:auto;font-size:12px;">' +
          (snap.paragraphs || []).map((pg) => '<p style="margin:4px 0;"><strong>[第 ' + (pg.index + 1) + ' 段]</strong> ' + esc(pg.text) + '</p>').join("") +
        '</div>' +
      '</div>'
    : "";

  el.innerHTML =
    '<div style="padding:16px;max-width:1280px;">' +
      '<div class="v3-ch-banner">' +
        '<span><strong>本机模拟环境</strong> · 所有草稿、排期与回执仅写入本地沙箱，不会登录真实平台或对外发送内容。</span>' +
        '<div class="v3-ch-row" style="flex-wrap:wrap;">' +
          '<select class="v3-ch-select" id="ch-import-job" style="width:auto;max-width:240px;">' +
            (eImportOpts || '<option value="">暂无含公众号/小红书的交接任务</option>') +
          '</select>' +
          '<button class="v3-btn" id="btn-ch-import-wechat">导入公众号</button>' +
          '<button class="v3-btn" id="btn-ch-import-xhs">导入小红书</button>' +
        '</div>' +
      '</div>' +
      '<div class="v3-ch-cap-grid">' + capHtml + '</div>' +
      '<div class="v3-ch-tabs">' + editionTabs + '</div>' +
      '<div class="v3-ch-tabs v3-ch-mobile-tabs">' +
        '<button class="v3-ch-tab ' + (mTab === "edit" ? "active" : "") + '" data-ch-mtab="edit">1. 编辑</button>' +
        '<button class="v3-ch-tab ' + (mTab === "preview" ? "active" : "") + '" data-ch-mtab="preview">2. 预览与交付</button>' +
        '<button class="v3-ch-tab ' + (mTab === "ledger" ? "active" : "") + '" data-ch-mtab="ledger">3. 排期与回执</button>' +
      '</div>' +
      '<div class="v3-ch-grid">' + editorHtml + previewHtml + '</div>' +
      snapshotHtml +
      '<div class="v3-ch-card ' + (mTab !== "ledger" ? "v3-ch-mobile-hide" : "") + '" style="margin-top:16px;">' +
        '<h3 style="margin:0 0 10px 0;font-size:15px;">排期槽（保留原定日期与时区墙上时间）</h3>' +
        (slotRows || '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">暂无排期槽</div>') +
        '<h3 style="margin:14px 0 10px 0;font-size:15px;">本机模拟回执（不计入真实上线与分析）</h3>' +
        (sandboxRows || '<div style="font-size:12px;color:var(--muted,#64748b);margin-bottom:8px;">暂无模拟回执</div>') +
        '<h3 style="margin:14px 0 10px 0;font-size:15px;">已上线记录（仅真实非模拟）</h3>' +
        (publishedRows || '<div style="font-size:12px;color:var(--muted,#64748b);">暂无真实上线记录</div>') +
      '</div>' +
    '</div>';

  // Persist unsaved form drafts on every input/change so async re-renders NEVER wipe user input
  if (selected) {
    const bindDraft = (sel, key) => {
      const node = $(sel);
      if (!node) return;
      node.oninput = () => { getChDraft(selected.editionId)[key] = node.value; };
      node.onchange = () => { getChDraft(selected.editionId)[key] = node.value; };
    };
    bindDraft("#ch-title", "title");
    bindDraft("#ch-byline", "byline");
    bindDraft("#ch-opening", "opening");
    bindDraft("#ch-body", "body");
    bindDraft("#ch-links", "links");
    bindDraft("#ch-tags", "tags");
    bindDraft("#ch-author-checks", "authorChecks");
    bindDraft("#ch-storyboard", "storyboardNotes");
    bindDraft("#ch-caveats", "caveats");
    bindDraft("#ch-sched-at", "scheduledAt");
    bindDraft("#ch-sched-tz", "timezone");
  }

  // Bind events
  el.querySelectorAll("[data-ch-select]").forEach((btn) => {
    btn.onclick = async () => {
      state.channelSelectedEditionId = btn.dataset.chSelect;
      const prev = await api("/api/v3/byoa/channels/preview", {
        method: "POST",
        body: JSON.stringify({ editionId: state.channelSelectedEditionId }),
      }).catch(() => null);
      state.channelPreviewData = prev && prev.ok ? prev.preview : null;
      renderChannels();
    };
  });
  el.querySelectorAll("[data-ch-mtab]").forEach((btn) => {
    btn.onclick = () => {
      state.channelMobileTab = btn.dataset.chMtab;
      renderChannels();
    };
  });
  const secBodyBtn = $("#ch-sec-body");
  if (secBodyBtn) secBodyBtn.onclick = () => { state.channelEditorSection = "body"; renderChannels(); };
  const secAuthorBtn = $("#ch-sec-author");
  if (secAuthorBtn) secAuthorBtn.onclick = () => { state.channelEditorSection = "author"; renderChannels(); };

  el.querySelectorAll("[data-ch-classify]").forEach((btn) => {
    btn.onclick = async () => {
      if (!selected) return;
      const res = await api("/api/v3/byoa/channels/classify-block", {
        method: "POST",
        body: JSON.stringify({
          editionId: selected.editionId,
          blockIndex: Number(btn.dataset.chClassify),
          target: btn.dataset.chTarget,
        }),
      });
      if (!res.ok) { toast(res.error || "归类失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast("已归类待核对段落");
    };
  });

  const importFn = async (ch) => {
    const jobId = $("#ch-import-job") ? $("#ch-import-job").value : "";
    if (!jobId) { toast("请先选择交接任务"); return; }
    const res = await api("/api/v3/byoa/channels/import-from-e", {
      method: "POST",
      body: JSON.stringify({ jobId, channel: ch }),
    });
    if (!res.ok) { toast(res.error || "导入失败"); return; }
    state.channelSelectedEditionId = res.edition.editionId;
    await refreshByoaChannels();
    renderChannels();
    toast("已导入 " + (ch === "wechat" ? "公众号" : "小红书") + " 版本");
  };
  if ($("#btn-ch-import-wechat")) $("#btn-ch-import-wechat").onclick = () => importFn("wechat");
  if ($("#btn-ch-import-xhs")) $("#btn-ch-import-xhs").onclick = () => importFn("xhs");

  if ($("#btn-ch-save") && selected) {
    $("#btn-ch-save").onclick = async () => {
      const d = getChDraft(selected.editionId);
      const patch = {};
      if ($("#ch-title")) patch.title = $("#ch-title").value;
      else if (d.title !== undefined) patch.title = d.title;
      if ($("#ch-byline")) patch.byline = $("#ch-byline").value;
      else if (d.byline !== undefined) patch.byline = d.byline;
      if ($("#ch-opening")) patch.opening = $("#ch-opening").value;
      else if (d.opening !== undefined) patch.opening = d.opening;
      if ($("#ch-body")) patch.body = $("#ch-body").value;
      else if (d.body !== undefined) patch.body = d.body;
      if ($("#ch-links")) {
        patch.externalLinks = $("#ch-links").value.split(/\\r?\\n/).map((u) => u.trim()).filter(Boolean).map((url) => ({ url }));
      }
      if ($("#ch-tags")) {
        patch.tags = $("#ch-tags").value.split(/[\\s,，]+/).map((t) => t.replace(/^#/, "").trim()).filter(Boolean);
      }
      if ($("#ch-author-checks")) {
        patch.authorChecks = $("#ch-author-checks").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      if ($("#ch-storyboard")) {
        patch.storyboardNotes = $("#ch-storyboard").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      if ($("#ch-caveats")) {
        patch.caveats = $("#ch-caveats").value.split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
      }
      const res = await api("/api/v3/byoa/channels/save", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, patch }),
      });
      if (!res.ok) { toast(res.error || "保存失败"); return; }
      const keepSched = { scheduledAt: d.scheduledAt, timezone: d.timezone };
      state.channelFormDrafts[selected.editionId] = keepSched;
      await refreshByoaChannels();
      renderChannels();
      toast("已保存渠道版本 " + res.edition.editionRev);
    };
  }
  if ($("#btn-ch-reconcile-src") && selected) {
    $("#btn-ch-reconcile-src").onclick = async () => {
      const res = await api("/api/v3/byoa/channels/reconcile-source", {
        method: "POST",
        body: JSON.stringify({ workId: selected.sourceWorkId }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.ok ? "已检查原稿变更" : (res.error || "检查失败"));
    };
  }
  if ($("#btn-ch-accept") && selected) {
    $("#btn-ch-accept").onclick = async () => {
      const res = await api("/api/v3/byoa/channels/accept", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, ifMatchRev: selected.editionRev }),
      });
      if (!res.ok) { toast(res.message || res.error || "采纳失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast("已明确采纳，可排期与模拟交付");
    };
  }
  if ($("#btn-ch-schedule") && selected) {
    $("#btn-ch-schedule").onclick = async () => {
      const scheduledAt = $("#ch-sched-at") ? $("#ch-sched-at").value.trim() : "";
      const timezone = $("#ch-sched-tz") ? $("#ch-sched-tz").value : "Asia/Shanghai";
      if (!scheduledAt) { toast("请先填写排期时间"); return; }
      getChDraft(selected.editionId).scheduledAt = scheduledAt;
      getChDraft(selected.editionId).timezone = timezone;
      const res = await api("/api/v3/byoa/channels/schedule", {
        method: "POST",
        body: JSON.stringify({ editionId: selected.editionId, scheduledAt, timezone }),
      });
      if (!res.ok) { toast(res.message || res.error || "排期失败"); return; }
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已排期");
    };
  }
  const deliverFn = async (mode, simulateTimeout) => {
    if (!selected) return;
    const slot = slots.find((s) => s.editionMeta && s.editionMeta.editionId === selected.editionId && s.status !== "archived");
    const slotId = (slot && slot.editionMeta && slot.editionMeta.slotId) || ("slot_" + selected.channel + "_manual");
    const res = await api("/api/v3/byoa/channels/deliver", {
      method: "POST",
      body: JSON.stringify({ editionId: selected.editionId, slotId, mode, simulateTimeout: Boolean(simulateTimeout) }),
    });
    await refreshByoaChannels();
    renderChannels();
    toast(res.message || (res.ok ? "交付完成" : "已拦截"));
  };
  if ($("#btn-ch-deliver-bundle")) $("#btn-ch-deliver-bundle").onclick = () => deliverFn("local_bundle", false);
  if ($("#btn-ch-deliver-sandbox")) $("#btn-ch-deliver-sandbox").onclick = () => deliverFn("local_sandbox_draft", false);
  if ($("#btn-ch-deliver-timeout")) $("#btn-ch-deliver-timeout").onclick = () => deliverFn("local_sandbox_draft", true);

  el.querySelectorAll("[data-ch-reschedule-slot]").forEach((btn) => {
    btn.onclick = async () => {
      const tz = btn.dataset.chRescheduleTz || "Asia/Shanghai";
      const defaultIso = btn.dataset.chRescheduleIso || "";
      const localDefault = defaultIso ? defaultIso.replace(/([+-]\\d{2}:?\\d{2}|Z)$/i, "").slice(0, 16) : "";
      const nextTime = await v3Dialog({
        title: "调整排期时间",
        message: "按 " + tz + " 本地时间选择新的发布时间（改期不会自动同步外部定时任务）：",
        input: true,
        inputType: "datetime-local",
        defaultValue: localDefault,
        okText: "确认改期",
      });
      if (!nextTime || !nextTime.trim()) return;
      const res = await api("/api/v3/byoa/channels/reschedule", {
        method: "POST",
        body: JSON.stringify({
          editionId: btn.dataset.chRescheduleEd,
          slotId: btn.dataset.chRescheduleSlot,
          newScheduledAt: nextTime.trim(),
          timezone: tz,
          confirmed: true,
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || (res.ok ? "已改期" : "改期失败"));
    };
  });
  el.querySelectorAll("[data-ch-cancel-slot]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/cancel", {
        method: "POST",
        body: JSON.stringify({
          editionId: btn.dataset.chCancelEd,
          slotId: btn.dataset.chCancelSlot,
          reason: "creator_canceled",
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已撤销排期");
    };
  });
  el.querySelectorAll("[data-ch-snapshot]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/source-snapshot?editionId=" + encodeURIComponent(btn.dataset.chSnapshot));
      if (!res.ok) { toast(res.error || "读取快照失败"); return; }
      state.channelSourceSnapshot = res.snapshot;
      renderChannels();
    };
  });
  if ($("#btn-ch-close-snapshot")) {
    $("#btn-ch-close-snapshot").onclick = () => {
      state.channelSourceSnapshot = null;
      renderChannels();
    };
  }
  el.querySelectorAll("[data-ch-jump-work]").forEach((btn) => {
    btn.onclick = () => {
      state.selectedWorkId = btn.dataset.chJumpWork;
      state.view = "works";
      render();
    };
  });
  el.querySelectorAll("[data-ch-reconcile]").forEach((btn) => {
    btn.onclick = async () => {
      const res = await api("/api/v3/byoa/channels/reconcile-receipt", {
        method: "POST",
        body: JSON.stringify({
          idempotencyKey: btn.dataset.chReconcile,
          resolution: btn.dataset.chRes || "mark_draft_saved",
        }),
      });
      await refreshByoaChannels();
      renderChannels();
      toast(res.message || "已核对");
    };
  });
}

function stopActiveStageMedia() {
  try {
    document.querySelectorAll("#content video, #content audio").forEach((m) => {
      try { m.pause(); } catch {}
    });
  } catch {}
  if (state.view !== "library" || state.kindFilter !== "kit") stopKitAudio();
}
function render() {
  stopActiveStageMedia();
  const appEl = document.querySelector(".v3-app");
  if (appEl) appEl.classList.toggle("rail-collapsed", Boolean(state.railCollapsed));
  renderRail();
  renderTopbar();
  const tbLeft = document.querySelector("#topbar .v3-topbar-left");
  if (tbLeft && !tbLeft.querySelector("#btn-toggle-rail")) {
    const rb = document.createElement("button");
    rb.type = "button";
    rb.id = "btn-toggle-rail";
    rb.className = "v3-icon-btn";
    rb.title = state.railCollapsed ? "展开左侧栏" : "收起左侧栏，放大画布空间";
    rb.innerHTML = '<svg class="v3-ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg>';
    rb.onclick = () => {
      state.railCollapsed = !state.railCollapsed;
      const app = document.querySelector(".v3-app");
      if (app) app.classList.toggle("rail-collapsed", state.railCollapsed);
      rb.title = state.railCollapsed ? "展开左侧栏" : "收起左侧栏，放大画布空间";
    };
    tbLeft.insertBefore(rb, tbLeft.firstChild);
  }
  injectResponsiveTopbarControls();
  if (state.view === "library") renderLibrary();
  else if (state.view === "studio") renderStudio();
  else if (state.view === "works") renderWorks();
  else if (state.view === "sources") renderSources();
  else if (state.view === "handoff") renderHandoff();
  else if (state.view === "channels") renderChannels();
  else if (state.view === "calendar") renderCalendar();
  else if (state.view === "timeline") renderTimeline();
  else if (state.view === "insights") renderInsights();
  else renderPublish();
}

async function refreshAll() {
  // Phase 1: Single-roundtrip /api/v3/bootstrap (gzip + ETag/304) for instant first paint.
  const boot = await api("/api/v3/bootstrap");
  const brandsRes = boot.brands || {};
  state.brands = {
    creator: brandsRes.creator || brandsRes.umbrella || {},
    umbrella: brandsRes.creator || brandsRes.umbrella || {},
    products: brandsRes.products || [],
    contentSources: Array.isArray(brandsRes.contentSources) ? brandsRes.contentSources : [],
    socialWorksDir: brandsRes.socialWorksDir || "",
    ledgerPath: brandsRes.ledgerPath || "",
    promoStudioDir: brandsRes.promoStudioDir || "",
  };
  state.assets = Array.isArray(boot.assets) ? boot.assets : [];
  state.templates = Array.isArray(boot.templates) ? boot.templates : [];
  state.analytics = boot.analytics || null;
  state.workspace = boot.workspace && boot.workspace.ok ? boot.workspace : null;
  // Phase 2: Hydrate secondary tabs and git status non-blockingly in background after first paint.
  Promise.allSettled([
    refreshWorks(),
    refreshCalendarAndTimeline(),
    refreshMountedSources(),
    refreshByoaHandoff(),
    refreshByoaChannels(false),
  ]).then(() => {
    renderRail();
    if (["works", "calendar", "timeline", "sources", "handoff", "channels", "insights", "publish"].includes(state.view)) {
      render();
    }
  });
  api("/api/v3/git/status")
    .then((gs) => { state.gitStatus = gs; renderGitBar(); })
    .catch(() => { state.gitStatus = { isGitRepo: false, branch: "", changedCount: 0, clean: true }; renderGitBar(); });
  if (!state.initialViewPicked) {
    state.initialViewPicked = true;
    try {
      const qs = new URLSearchParams(window.location.search);
      const qView = qs.get("view");
      const qWork = qs.get("work") || (window.location.hash.startsWith("#work=") ? decodeURIComponent(window.location.hash.slice(6)) : "");
      const qAsset = qs.get("asset") || "";
      const qProduct = (qs.get("product") || "").trim();
      const qKind = (qs.get("kind") || "").trim();
      const qStatus = (qs.get("status") || "").trim();
      if (qProduct) {
        state.productFilter = qProduct;
      }
      if (qKind && ["all", "video", "deck", "voiceover"].includes(qKind)) {
        state.kindFilter = qKind;
      }
      if (qStatus && ["all", "draft", "review", "published"].includes(qStatus)) {
        state.statusFilter = qStatus;
      }
      if (qWork) {
        const found = findWorkEntry(qWork);
        state.selectedWorkId = found ? found.workId : qWork;
      }
      if (qAsset) {
        state.selectedAssetId = qAsset;
      }
      if (qView && ["library", "studio", "works", "sources", "handoff", "channels", "calendar", "timeline", "insights", "publish"].includes(qView)) {
        state.view = qView;
      } else if (qAsset) {
        state.view = "studio";
      } else if (qWork) {
        state.view = "works";
      } else if (qProduct || qKind || qStatus) {
        state.view = "library";
      } else if (state.view === "library" && state.assets.length === 0 && state.works.length > 0) {
        state.view = "works";
      }
    } catch {
      if (state.view === "library" && state.assets.length === 0 && state.works.length > 0) {
        state.view = "works";
      }
    }
  }
  render();
}

function renderGitBar() {
  const bar = $("#v3-git-bar");
  if (!bar) return;
  const g = state.gitStatus || {};
  if (!g.isGitRepo) {
    bar.style.display = "none";
    return;
  }
  bar.style.display = "block";
  const repoLabel = g.repoName || (g.repoRoot ? String(g.repoRoot).split("/").filter(Boolean).pop() : "作品仓");
  const branchName = g.branch || "main";
  const statusText = g.clean
    ? '<span style="color:#16a34a;">已存档</span>'
    : '<span style="color:#d97706;">' + g.changedCount + ' 项未存</span>';
  const titleTip = esc(
    "本地版本存档：" + repoLabel + " (" + branchName + ")" +
    (g.repoRoot ? " · " + g.repoRoot : "") +
    (g.clean ? " · 当前已全部存档" : " · " + g.changedCount + " 项未存档，仅本地 commit 不推送")
  );
  bar.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;" title="' + titleTip + '">' +
      '<div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;">' +
        '<strong style="color:var(--text);">' + esc(repoLabel) + '</strong> · ' + statusText +
      '</div>' +
      (!g.clean
        ? '<button class="v3-btn" id="btn-git-snapshot" title="预览改动并保存本地版本快照（不推送远端）" style="height:22px;padding:0 7px;font-size:11px;flex-shrink:0;">存档</button>'
        : '') +
    '</div>';
  if ($("#btn-git-snapshot")) {
    $("#btn-git-snapshot").onclick = async () => {
      const files = Array.isArray(g.changedFiles) ? g.changedFiles : [];
      const previewLines = files.slice(0, 8).map((f) => "• " + f);
      if (g.changedCount > previewLines.length) {
        previewLines.push("… 以及另外 " + (g.changedCount - previewLines.length) + " 项改动");
      }
      const msg =
        "目标目录：" + repoLabel + " (" + branchName + ")" +
        (g.repoRoot ? "\\n路径：" + g.repoRoot : "") +
        "\\n待存档改动（共 " + g.changedCount + " 项）：\\n" +
        (previewLines.length ? previewLines.join("\\n") : "• 未列出具体文件") +
        "\\n\\n说明：此操作仅在本地创建 Git 存档点，不会推送到远端。";
      const ok = await v3Dialog({
        title: "确认本地版本存档",
        message: msg,
        okText: "确认本地存档",
        cancelText: "取消",
      });
      if (!ok) return;
      try {
        const res = await api("/api/v3/git/snapshot", { method: "POST", body: "{}" });
        if (res.status) state.gitStatus = res.status;
        renderGitBar();
        toast(res.nothingToCommit ? "工作区已干净，无需存档" : "已保存本地存档：" + (res.commitSha || "OK") + "（未推送远端）");
      } catch (e) { toast("存档失败：" + e.message); }
    };
  }
}

window.addEventListener("beforeunload", (e) => {
  if (isWorkEditorDirty()) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.workEditorOutlineOpen) {
    state.workEditorOutlineOpen = false;
    if (state.view === "works" && state.worksSubMode === "editor") {
      render();
      const restoreEl = document.getElementById(state.lastFocusId || "btn-toggle-outline-drawer");
      if (restoreEl && typeof restoreEl.focus === "function") {
        try { restoreEl.focus(); } catch {}
      }
    }
  }
});
const v3TabFreshAt = { handoff: 0, channels: 0, calTl: 0 };
const V3_TAB_SWR_MS = 3000;
document.querySelectorAll(".v3-nav-btn[data-view]").forEach((btn) => {
  btn.onclick = () => {
    if (btn.dataset.view !== state.view && !confirmDiscardUnsavedDraft()) return;
    const nowMs = Date.now();
    state.view = btn.dataset.view;
    if (state.view === "library") { state.productFilter = "all"; }
    document.body.classList.remove("v3-rail-open");
    if (state.view === "library") syncLibraryUrl(); else syncWorkUrl(state.selectedWorkId, state.view);
    render();
    if (state.view === "sources") {
      if (
        state.sourceItemsResp &&
        state.sourceItemsResp.mode !== "media" &&
        !state.selectedSourceWorkId &&
        Array.isArray(state.sourceItemsResp.items) &&
        state.sourceItemsResp.items.length > 0 &&
        state.sourceItemsResp.items[0].workId
      ) {
        void openSourceItemContent(state.sourceItemsResp.items[0].workId, null);
      } else if (!state.sourceItemsResp) {
        void loadSourceItems().then(() => { if (state.view === "sources") renderSources(); }).catch(() => {});
      }
    } else if (state.view === "handoff") {
      if (nowMs - v3TabFreshAt.handoff > V3_TAB_SWR_MS) {
        v3TabFreshAt.handoff = nowMs;
        refreshByoaHandoff().then(() => { if (state.view === "handoff") render(); }).catch(() => {});
      }
    } else if (state.view === "channels") {
      if (nowMs - v3TabFreshAt.channels > V3_TAB_SWR_MS) {
        v3TabFreshAt.channels = nowMs;
        refreshByoaChannels(true).then(() => { if (state.view === "channels") render(); }).catch(() => {});
      }
    } else if (state.view === "calendar" || state.view === "timeline" || state.view === "insights") {
      if (nowMs - v3TabFreshAt.calTl > V3_TAB_SWR_MS) {
        v3TabFreshAt.calTl = nowMs;
        refreshCalendarAndTimeline().then(() => {
          if (state.view === "calendar" || state.view === "timeline" || state.view === "insights") {
            renderRail();
            renderTopbar();
            if (state.view === "calendar") renderCalendar();
            else if (state.view === "timeline") renderTimeline();
            else renderInsights();
          }
        }).catch(() => {});
      }
    }
  };
});
if ($("#rail-backdrop")) {
  $("#rail-backdrop").onclick = () => document.body.classList.remove("v3-rail-open");
}
$("#btn-open-brands").onclick = openBrandModal;
document.querySelectorAll("[data-close-modal]").forEach((b) => {
  b.onclick = () => $("#" + b.dataset.closeModal).classList.remove("open");
});
document.querySelectorAll("[data-theme-pref]").forEach((b) => {
  b.onclick = () => { applyTheme(b.dataset.themePref); toast("已切换外观：" + b.textContent); };
});
document.querySelectorAll("[data-import-tab]").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll("[data-import-tab]").forEach((x) => x.classList.toggle("active", x === b));
    if ($("#import-pane-plain-md")) $("#import-pane-plain-md").style.display = b.dataset.importTab === "plain-md" ? "flex" : "none";
    $("#import-pane-external").style.display = b.dataset.importTab === "external" ? "flex" : "none";
    $("#import-pane-ai-deck").style.display = b.dataset.importTab === "ai-deck" ? "flex" : "none";
  };
});
if ($("#btn-create-markdown")) {
  $("#btn-create-markdown").onclick = async () => {
    const title = ($("#md-title")?.value || "").trim();
    const body = $("#md-body")?.value || "";
    const sourceFilePath = ($("#md-source-path")?.value || "").trim();
    if (!title && !sourceFilePath) return toast("请输入作品标题或选择本地 Markdown 文件");
    try {
      const res = await api("/api/v3/works/create-markdown", {
        method: "POST",
        body: JSON.stringify({ title, body, sourceFilePath: sourceFilePath || undefined }),
      });
      $("#import-modal").classList.remove("open");
      if ($("#md-title")) $("#md-title").value = "";
      if ($("#md-body")) $("#md-body").value = "";
      if ($("#md-source-path")) $("#md-source-path").value = "";
      await refreshAll();
      openWork(res.workId || res.legacySlug, "works");
      toast("已创建作品：" + res.title);
    } catch (e) { toast("创建失败：" + e.message); }
  };
}
$("#btn-submit-import").onclick = async () => {
  const title = $("#imp-title").value.trim();
  const filePath = $("#imp-path").value.trim();
  if (!title || !filePath) return toast("请填写标题和本地文件路径");
  try {
    const res = await api("/api/v3/assets/import", {
      method: "POST",
      body: JSON.stringify({
        kind: $("#imp-kind").value,
        title,
        productId: $("#imp-product").value,
        sourcePlatform: $("#imp-source").value,
        filePath,
      }),
    });
    $("#import-modal").classList.remove("open");
    await refreshAll();
    openAssetInStudio(res.asset.id);
    toast("素材已导入");
  } catch (e) { toast("导入失败：" + e.message); }
};
$("#btn-create-deck").onclick = async () => {
  const prompt = $("#modal-deck-prompt").value.trim();
  if (!prompt) return toast("请输入一句宣发主题");
  toast("正在按品牌套件生成图文...");
  try {
    const planned = await api("/api/v3/plan", { method: "POST", body: JSON.stringify({ prompt, selectedProductId: state.productFilter && state.productFilter !== "all" ? state.productFilter : undefined }) });
    const created = await api("/api/v3/create", { method: "POST", body: JSON.stringify({ plan: planned.plan }) });
    $("#import-modal").classList.remove("open");
    await refreshAll();
    openAssetInStudio(created.asset.id);
    toast("已生成：" + created.asset.title);
  } catch (e) { toast("生成失败：" + e.message); }
};
if ($("#btn-pick-content-dir")) {
  $("#btn-pick-content-dir").onclick = async () => {
    if (typeof window.__aimakeInvokeNative === "function") {
      try {
        const res = await window.__aimakeInvokeNative("pickFolder", {
          title: "选择本地作品目录",
          prompt: "绑定目录",
        });
        if (res && !res.cancelled && res.path) {
          const box = $("#brand-content-sources");
          const lines = (box.value || "").split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
          if (!lines.includes(res.path)) lines.push(res.path);
          box.value = lines.join("\\n");
          toast("已添加目录：" + res.path);
        }
      } catch (e) { toast("打开目录选择器失败：" + e.message); }
    } else {
      toast("浏览器模式请直接在下方文本框粘贴本地目录路径（桌面端支持一键弹窗选择）");
      if ($("#brand-content-sources")) $("#brand-content-sources").focus();
    }
  };
}
$("#btn-save-brand").onclick = async () => {
  try {
    await api("/api/v3/brands", {
      method: "POST",
      body: JSON.stringify({
        creator: {
          ...(state.brands.creator || state.brands.umbrella || {}),
          name: $("#brand-author").value.trim(),
          handle: $("#brand-handle").value.trim(),
          site: $("#brand-website").value.trim(),
        },
        products: state.brands.products,
        contentSources: ($("#brand-content-sources")?.value || "").split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean),
        promoStudioDir: ($("#brand-media-dir")?.value || "").trim(),
        ledgerPath: ($("#brand-ledger-path")?.value || "").trim(),
      }),
    });
    $("#brand-modal").classList.remove("open");
    await refreshAll();
    toast("设置已保存");
  } catch (e) { toast("保存失败：" + e.message); }
};

const closeShotBtn = $("#btn-close-shot");
if (closeShotBtn) closeShotBtn.onclick = () => $("#shot-modal").classList.remove("open");
const shotModal = $("#shot-modal");
if (shotModal) shotModal.onclick = (e) => { if (e.target === shotModal) shotModal.classList.remove("open"); };

refreshAll();

// Quiet Monochrome ⌘K Command Palette
(function initCmdPalette() {
  const modal = document.getElementById("v3-cmd-modal");
  const input = document.getElementById("v3-cmd-input");
  const listEl = document.getElementById("v3-cmd-list");
  const trigger = document.getElementById("btn-open-cmd");
  if (!modal || !input || !listEl) return;

  function getItems(q) {
    const query = (q || "").trim().toLowerCase();
    const views = [
      { label: "作品原稿", sub: "创作", run: () => { state.view = "works"; render(); } },
      { label: "资产库", sub: "创作", run: () => { state.view = "library"; render(); } },
      { label: "单篇精修", sub: "创作", run: () => { state.view = "studio"; render(); } },
      { label: "资料库", sub: "素材与协作", run: () => { state.view = "sources"; render(); } },
      { label: "Agent 交接", sub: "素材与协作", run: () => { state.view = "handoff"; render(); } },
      { label: "渠道适配", sub: "排期与复盘", run: () => { state.view = "channels"; render(); } },
      { label: "发布日历", sub: "排期与复盘", run: () => { state.view = "calendar"; render(); } },
      { label: "上线记录", sub: "排期与复盘", run: () => { state.view = "timeline"; render(); } },
      { label: "数据复盘", sub: "排期与复盘", run: () => { state.view = "insights"; render(); } },
      { label: "一键发布台", sub: "排期与复盘", run: () => { state.view = "publish"; render(); } },
      { label: "切换深浅色主题", sub: "外观", run: () => { applyTheme(isEffectiveDarkTheme() ? "light" : "dark"); renderTopbar(); } },
      { label: "品牌与设置", sub: "设置", run: () => { const b = document.getElementById("btn-open-brands"); if (b) b.click(); } }
    ];
    const works = (state.works || []).slice(0, 12).map((w) => ({
      label: cleanTitle(w.title || w.workId),
      sub: "作品",
      run: () => { state.view = "works"; state.selectedWorkId = w.workId; state.worksSubMode = "editor"; loadWorkEditor(w.workId).then(() => render()); }
    }));
    const all = [...works, ...views];
    return query ? all.filter((it) => (it.label + " " + it.sub).toLowerCase().includes(query)) : all;
  }

  let activeIdx = 0;
  let currentItems = [];

  function renderCmdList() {
    currentItems = getItems(input.value);
    if (activeIdx >= currentItems.length) activeIdx = 0;
    listEl.innerHTML = currentItems.length
      ? currentItems.map((it, i) => '<button type="button" class="v3-cmd-item' + (i === activeIdx ? ' active' : '') + '" data-cmd-idx="' + i + '"><span>' + esc(it.label) + '</span><small>' + esc(it.sub) + '</small></button>').join("")
      : '<div style="padding:14px;font-size:12.5px;color:var(--ink-muted);text-align:center;">没有匹配项</div>';
    listEl.querySelectorAll(".v3-cmd-item").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute("data-cmd-idx"));
        closeCmd();
        if (currentItems[idx]) currentItems[idx].run();
      };
    });
  }

  function openCmd() {
    modal.classList.add("open");
    input.value = "";
    activeIdx = 0;
    renderCmdList();
    setTimeout(() => input.focus(), 10);
  }
  function closeCmd() { modal.classList.remove("open"); }

  if (trigger) trigger.onclick = openCmd;
  modal.onclick = (e) => { if (e.target === modal) closeCmd(); };
  input.oninput = () => { activeIdx = 0; renderCmdList(); };
  input.onkeydown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, currentItems.length); renderCmdList(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = (activeIdx - 1 + Math.max(1, currentItems.length)) % Math.max(1, currentItems.length); renderCmdList(); }
    else if (e.key === "Enter" && currentItems[activeIdx]) { e.preventDefault(); const fn = currentItems[activeIdx].run; closeCmd(); fn(); }
    else if (e.key === "Escape") { e.preventDefault(); closeCmd(); }
  };
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      modal.classList.contains("open") ? closeCmd() : openCmd();
    } else if (e.key === "Escape") {
      if (modal.classList.contains("open")) {
        closeCmd();
      } else {
        document.querySelectorAll(".v3-modal-backdrop.open").forEach((m) => m.classList.remove("open"));
      }
    }
  });
})();

</script>
</body>
</html>`;
}
