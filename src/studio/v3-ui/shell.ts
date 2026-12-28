// Studio V3 shell markup & view-specific style overrides.
export const V3_STUDIO_EXTRA_CSS = `/* Phase 3: Creator-first progressive sidebar disclosure */
.v3-nav-disclosure{margin-top:6px;border-top:1px solid var(--border);padding-top:6px;}
.v3-nav-disclosure>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;padding:5px 10px;border-radius:7px;font-size:11px;font-weight:600;letter-spacing:0.04em;color:var(--ink-muted);cursor:pointer;user-select:none;transition:background 120ms,color 120ms;}
.v3-nav-disclosure>summary::-webkit-details-marker{display:none;}
.v3-nav-disclosure>summary:hover{background:var(--bg-subtle);color:var(--ink-secondary);}
.v3-nav-disclosure>summary .v3-disc-chevron{width:12px;height:12px;transition:transform 160ms ease;opacity:0.75;}
.v3-nav-disclosure[open]>summary .v3-disc-chevron{transform:rotate(90deg);}
.v3-nav-disclosure-body{display:flex;flex-direction:column;gap:2px;margin-top:2px;}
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
.v3-cmd-item{width:100%;border:0;background:transparent;color:var(--ink);padding:9px 10px;border-radius:6px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;cursor:pointer;text-align:left;}
.v3-cmd-item:hover,.v3-cmd-item.active{background:var(--surface-active);}
.v3-cmd-item small{font-size:11.5px;color:var(--ink-muted);white-space:nowrap;flex-shrink:0;}
/* Studio Overview Dashboard */
.v3-brand-header{cursor:pointer;}
.v3-ov-root{display:flex;flex-direction:column;gap:16px;max-width:1280px;margin:0 auto;padding-bottom:24px;}
.v3-ov-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
.v3-ov-kpi{text-align:left;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px 16px;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:border-color 120ms,background 120ms,transform 100ms;}
.v3-ov-kpi:hover{border-color:var(--border-strong);background:var(--surface-hover);}
.v3-ov-kpi:active{transform:scale(0.99);}
.v3-ov-kpi-label{font-size:12px;font-weight:600;color:var(--ink-secondary);}
.v3-ov-kpi-val{font-size:26px;font-weight:700;color:var(--ink);line-height:1.15;display:flex;align-items:baseline;gap:6px;}
.v3-ov-kpi-unit{font-size:12px;font-weight:500;color:var(--ink-muted);}
.v3-ov-kpi-sub{font-size:12px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.v3-ov-grid{display:grid;grid-template-columns:1.1fr 0.9fr;gap:14px;align-items:start;}
.v3-ov-col{display:flex;flex-direction:column;gap:14px;min-width:0;}
.v3-ov-card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;min-width:0;}
.v3-ov-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}
.v3-ov-card-head h3{margin:0;font-size:13.5px;font-weight:700;color:var(--ink);}
.v3-ov-list{display:flex;flex-direction:column;gap:6px;}
.v3-ov-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);min-width:0;}
.v3-ov-row-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;}
.v3-ov-row-title{font-size:12.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.v3-ov-row-meta{font-size:11.5px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.v3-ov-row-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;}
.v3-ov-more-btn{width:100%;border:1px dashed var(--border);border-radius:8px;background:transparent;color:var(--ink-secondary);font-size:12px;font-weight:500;padding:7px 10px;cursor:pointer;text-align:center;transition:border-color 120ms,color 120ms,background 120ms;}
.v3-ov-more-btn:hover{border-color:var(--border-strong);color:var(--ink);background:var(--surface-hover);}
.v3-ov-err{color:var(--err-ink,#dc2626);font-weight:600;}
.v3-ov-empty{font-size:12.5px;color:var(--ink-muted);padding:10px 2px;}
.v3-ov-ok,.v3-ov-empty.v3-ov-ok{color:var(--pass-ink,#059669);}
.v3-ov-bars{display:flex;flex-direction:column;gap:8px;}
.v3-ov-bar-row{border:0;background:transparent;padding:4px 2px;cursor:pointer;display:flex;flex-direction:column;gap:5px;text-align:left;width:100%;}
.v3-ov-bar-row:hover .v3-ov-bar-top{color:var(--ink);}
.v3-ov-bar-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-secondary);}
.v3-ov-bar-top span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.v3-ov-bar-track{height:6px;border-radius:999px;background:var(--bg-subtle);border:1px solid var(--border);overflow:hidden;}
.v3-ov-bar-fill{height:100%;border-radius:999px;background:var(--ink-secondary);opacity:0.72;}
.v3-ov-git-strip{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border);font-size:12px;color:var(--ink-secondary);}
.v3-btn-ov-active{background:var(--surface-active);border-color:var(--border-strong);color:var(--ink);font-weight:600;}
@media (max-width: 1120px){
  .v3-ov-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
}
@media (max-width: 960px){
  .v3-ov-grid{grid-template-columns:1fr;}
}
@media (max-width: 560px){
  .v3-ov-kpi-grid{grid-template-columns:1fr;}
}`;

export const V3_STUDIO_BODY_HTML = `<body>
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
        <div class="v3-nav-group-label">分发</div>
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
        <button class="v3-nav-btn" data-view="publish" title="批量检查并分发作品与素材">
          <span class="v3-nav-btn-left">
            <svg class="v3-ico" viewBox="0 0 24 24"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            <span>一键发布台</span>
          </span>
          <span class="v3-count tabular is-zero" id="nav-count-pub" aria-hidden="true"></span>
        </button>
        <details class="v3-nav-disclosure" id="v3-nav-more">
          <summary title="展开或收起复盘与高级协作工具">
            <span>复盘与高级工具</span>
            <svg class="v3-disc-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </summary>
          <div class="v3-nav-disclosure-body">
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
          </div>
        </details>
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
  <div class="v3-modal-backdrop" id="source-wizard-modal" role="dialog" aria-modal="true">
    <div class="v3-modal" style="max-width:680px;">
      <div class="v3-modal-head">
        <h3>接入本地目录 / 已克隆 Git 仓（只读索引）</h3>
        <button class="v3-btn v3-btn-ghost" data-close-modal="source-wizard-modal">关闭</button>
      </div>
      <div class="v3-modal-body" id="source-wizard-body"></div>
    </div>
  </div>

  <div class="v3-modal-backdrop" id="import-modal" role="dialog" aria-modal="true">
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
        <div class="v3-field">
          <label>作者 / 创建者（可选，WorkDeck 同款 actor：gemini / codex / claude / human）</label>
          <input class="v3-input" id="md-author" list="v3-author-presets" placeholder="例如：gemini 或 human" />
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
          <label>作者 / 创建者（WorkDeck 同款：gemini / codex / claude / cursor / human）</label>
          <input class="v3-input" id="imp-author" list="v3-author-presets" placeholder="例如：gemini（留空也可稍后指定）" />
        </div>
        <div class="v3-field">
          <label>本地文件路径</label>
          <input class="v3-input" id="imp-path" placeholder="/path/to/output.mp4" />
        </div>
        <datalist id="v3-author-presets">
          <option value="gemini"></option>
          <option value="codex"></option>
          <option value="claude"></option>
          <option value="cursor"></option>
          <option value="agy"></option>
          <option value="grok-bot"></option>
          <option value="chatgpt"></option>
          <option value="human"></option>
          <option value="aimake"></option>
        </datalist>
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
  <div class="v3-modal-backdrop" id="brand-modal" role="dialog" aria-modal="true">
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
        <button type="button" class="v3-btn v3-btn-primary" id="btn-save-brand">保存设置</button>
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
`;
