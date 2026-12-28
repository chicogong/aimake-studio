export const V3_STUDIO_STYLES = `
:root { color-scheme: light dark; --canvas: #151619; --rail-bg: #191a1e; --surface: #1e2025; --surface-hover: rgba(255, 255, 255, 0.055); --surface-active: rgba(255, 255, 255, 0.095); --input-bg: #18191d; --stage-bg: #121316; --stage-dot: rgba(255, 255, 255, 0.045); --ink: #f3f2ef; --ink-secondary: #b5b4b0; --ink-muted: #90929a; --border: rgba(255, 255, 255, 0.08); --border-strong: rgba(255, 255, 255, 0.15); --btn-primary-bg: #f3f2ef; --btn-primary-ink: #151619; --live: #4ade80; --warn: #fbbf24; --pass-ink: #34d399; --warn-ink: #fbbf24; --err-ink: #f87171; --bg: var(--canvas); --bg-panel: var(--surface); --bg-card: var(--surface); --bg-subtle: #181a1f; --surface-2: #252830; --text: var(--ink); --text-1: var(--ink); --text-2: var(--ink-secondary); --text-3: var(--ink-muted); --accent: #3b82f6; --accent-soft: rgba(59, 130, 246, 0.16); --line: var(--border); --ink-2: var(--ink-secondary); --ink-3: var(--ink-muted); --bg-surface: var(--surface); --bg-base: var(--canvas); --bg-soft: var(--surface-2); --radius-xs: 5px; --radius-sm: 7px; --radius-md: 10px; --rail-w: 224px; --inspector-w: 348px; --works-list-w: 248px; --works-qa-w: 308px; --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", "Hiragino Sans GB", sans-serif; --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; }
@media (prefers-color-scheme: light) {
:root:not([data-theme="dark"]) { --canvas: #f6f6f4; --rail-bg: #ffffff; --surface: #ffffff; --surface-hover: rgba(20, 22, 26, 0.045); --surface-active: rgba(20, 22, 26, 0.08); --input-bg: #f3f3f0; --stage-bg: #ecebe7; --stage-dot: rgba(20, 22, 26, 0.07); --ink: #18191c; --ink-secondary: #5c5e63; --ink-muted: #8b8d93; --border: rgba(20, 22, 26, 0.08); --border-strong: rgba(20, 22, 26, 0.16); --btn-primary-bg: #18191c; --btn-primary-ink: #ffffff; --live: #16a34a; --warn: #d97706; --pass-ink: #059669; --warn-ink: #d97706; --err-ink: #dc2626; --bg: var(--canvas); --bg-panel: var(--surface); --bg-card: var(--surface); --bg-subtle: #f4f4f1; --surface-2: #f1f1ee; --text: var(--ink); --text-1: var(--ink); --text-2: var(--ink-secondary); --text-3: var(--ink-muted); --accent: #2563eb; --accent-soft: rgba(37, 99, 235, 0.10); --line: var(--border); --ink-2: var(--ink-secondary); --ink-3: var(--ink-muted); --bg-surface: var(--surface); --bg-base: var(--canvas); --bg-soft: var(--surface-2); }
}
:root[data-theme="light"] { color-scheme: light; --canvas: #f6f6f4; --rail-bg: #ffffff; --surface: #ffffff; --surface-hover: rgba(20, 22, 26, 0.045); --surface-active: rgba(20, 22, 26, 0.08); --input-bg: #f3f3f0; --stage-bg: #ecebe7; --stage-dot: rgba(20, 22, 26, 0.07); --ink: #18191c; --ink-secondary: #5c5e63; --ink-muted: #8b8d93; --border: rgba(20, 22, 26, 0.08); --border-strong: rgba(20, 22, 26, 0.16); --btn-primary-bg: #18191c; --btn-primary-ink: #ffffff; --live: #16a34a; --warn: #d97706; --pass-ink: #059669; --warn-ink: #d97706; --err-ink: #dc2626; --bg: var(--canvas); --bg-panel: var(--surface); --bg-card: var(--surface); --bg-subtle: #f4f4f1; --surface-2: #f1f1ee; --text: var(--ink); --text-1: var(--ink); --text-2: var(--ink-secondary); --text-3: var(--ink-muted); --accent: #2563eb; --accent-soft: rgba(37, 99, 235, 0.10); --line: var(--border); --ink-2: var(--ink-secondary); --ink-3: var(--ink-muted); --bg-surface: var(--surface); --bg-base: var(--canvas); --bg-soft: var(--surface-2); }
:root[data-theme="dark"] { color-scheme: dark; }
* { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(128,128,128,0.22) transparent; }
*::-webkit-scrollbar { width: 5px; height: 5px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: rgba(128, 128, 128, 0.24); border-radius: 999px; }
html, body { margin: 0; padding: 0; height: 100%; background: var(--canvas); color: var(--ink); font-family: var(--font-sans); font-size: 14px; line-height: 1.55; -webkit-font-smoothing: antialiased; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
.tabular { font-variant-numeric: tabular-nums; }
.v3-ico { width: 14px; height: 14px; flex-shrink: 0; stroke: currentColor; fill: none; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.v3-app { display: grid; grid-template-columns: var(--rail-w) minmax(0, 1fr); height: 100vh; overflow: hidden; transition: grid-template-columns 160ms ease; }
.v3-app.rail-collapsed { grid-template-columns: 0px minmax(0, 1fr); }
.v3-app.rail-collapsed .v3-rail { display: none; }
.v3-app.rail-collapsed .v3-device-frame.xhs-split { max-width: 960px; }
.v3-rail { background: var(--rail-bg); border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 12px 10px; gap: 8px; overflow: hidden; min-height: 0; }
.v3-brand-header { display: flex; align-items: center; justify-content: space-between; padding: 2px 6px; flex-shrink: 0; }
.v3-brand-logo { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13.5px; letter-spacing: -0.015em; }
.v3-brand-svg { width: 22px; height: 22px; border-radius: 5px; flex-shrink: 0; }
.v3-ver { font-size: 11px; font-family: var(--font-mono); color: var(--ink-muted); }
.v3-rail-scroll { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-right: 2px; margin-right: -2px; }
.v3-rail-scroll > * { flex-shrink: 0; }
.v3-nav { display: flex; flex-direction: column; gap: 1px; flex-shrink: 0; }
.v3-nav-group-label { font-size: 11px; font-weight: 500; letter-spacing: 0.02em; color: var(--ink-muted); padding: 10px 10px 4px; flex-shrink: 0; }
.v3-nav-group-label:first-child { padding-top: 2px; }
.v3-nav-btn { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 30px; padding: 0 10px; border: 0; background: transparent; border-radius: var(--radius-sm); font-weight: 500; font-size: 13px; color: var(--ink-secondary); white-space: nowrap; flex-shrink: 0; transition: background 120ms, color 120ms; }
.v3-nav-btn-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.v3-nav-btn .v3-ico { opacity: 0.72; transition: opacity 120ms; }
.v3-nav-btn:hover { background: var(--surface-hover); color: var(--ink); }
.v3-nav-btn:hover .v3-ico, .v3-nav-btn.active .v3-ico { opacity: 1; }
.v3-nav-btn.active { background: var(--surface-active); color: var(--ink); font-weight: 600; }
.v3-count { font-size: 11.5px; font-family: var(--font-sans); font-variant-numeric: tabular-nums; font-weight: 500; line-height: 1; color: var(--ink-muted); flex-shrink: 0; }
.v3-nav-btn.active .v3-count, .v3-prod-item.active .v3-count { color: var(--ink-secondary); }
.v3-count.is-zero { display: none; }
.v3-count-tag { font-size: 11px; font-weight: 500; line-height: 1; padding: 2px 6px; border-radius: 999px; background: var(--surface-active); color: var(--ink-secondary); }
.v3-count-tag:empty { display: none; }
.v3-rail-section { display: flex; flex-direction: column; flex-shrink: 0; border-top: 1px solid var(--border); padding-top: 8px; }
.v3-rail-section-title { font-size: 11px; font-weight: 500; color: var(--ink-muted); padding: 0 8px 4px; flex-shrink: 0; }
.v3-product-list { display: flex; flex-direction: column; gap: 1px; flex-shrink: 0; }
.v3-prod-item { display: flex; align-items: center; gap: 8px; height: 28px; flex-shrink: 0; padding: 0 8px; border: 0; background: transparent; border-radius: var(--radius-xs); text-align: left; color: var(--ink-secondary); font-size: 12.5px; transition: background 100ms, color 100ms; }
.v3-prod-item:hover { background: var(--surface-hover); color: var(--ink); }
.v3-prod-item.active { background: var(--surface-active); color: var(--ink); font-weight: 500; }
.v3-dot { width: 7px; height: 7px; border-radius: 999px; flex-shrink: 0; }
.v3-prod-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.v3-rail-footer { border-top: 1px solid var(--border); padding-top: 8px; display: flex; flex-direction: column; flex-shrink: 0; }
.v3-rail-footer-row { display: flex; align-items: center; gap: 4px; }
.v3-rail-footer-row .v3-nav-btn { flex: 1; min-width: 0; }
.v3-icon-btn { width: 30px; height: 30px; padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--ink-secondary); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 120ms, color 120ms; }
.v3-icon-btn:hover { background: var(--surface-hover); color: var(--ink); }
.v3-main { display: flex; flex-direction: column; min-width: 0; height: 100vh; overflow: hidden; background: var(--canvas); }
.v3-topbar { height: 54px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 24px; background: var(--rail-bg); border-bottom: 1px solid var(--border); }
.v3-topbar-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.v3-topbar-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.v3-page-title { font-size: 15px; font-weight: 600; letter-spacing: -0.015em; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.v3-meta-inline { font-size: 12px; color: var(--ink-muted); white-space: nowrap; }
.v3-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface); color: var(--ink); font-size: 13px; font-weight: 500; white-space: nowrap; flex-shrink: 0; text-decoration: none; transition: background 120ms, border-color 120ms; }
.v3-btn:hover { background: var(--surface-hover); border-color: var(--border-strong); }
.v3-btn-primary { background: var(--btn-primary-bg); color: var(--btn-primary-ink); border-color: transparent; font-weight: 600; }
.v3-btn-primary:hover { opacity: 0.9; background: var(--btn-primary-bg); }
.v3-btn-ghost { border-color: transparent; color: var(--ink-secondary); padding: 0 8px; }
.v3-btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }
.v3-btn-sm { height: 28px; padding: 0 10px; font-size: 12px; }
.v3-content { flex: 1; min-height: 0; overflow-y: auto; padding: 22px 28px 40px; }
.v3-content.flush { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
.v3-filter-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 16px; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 18px; }
.v3-tabs-inline { display: flex; align-items: center; flex-wrap: nowrap; gap: 18px; flex-shrink: 0; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.v3-tabs-inline::-webkit-scrollbar { display: none; }
.v3-tab-link { position: relative; border: 0; background: transparent; padding: 4px 0 6px; font-size: 13px; font-weight: 500; color: var(--ink-muted); display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0; transition: color 100ms; }
.v3-tab-link:hover { color: var(--ink-secondary); }
.v3-tab-link.active { color: var(--ink); }
.v3-tab-link.active::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1.5px; background: var(--ink); }
.v3-filter-right { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }
.v3-search-wrap { position: relative; display: inline-flex; align-items: center; }
.v3-search { height: 32px; width: clamp(148px, 14vw, 204px); padding: 0 26px 0 11px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--input-bg); font-size: 13px; outline: none; }
.v3-search-clear { position: absolute; right: 6px; width: 18px; height: 18px; border: 0; border-radius: 999px; background: transparent; color: var(--ink-muted); font-size: 13px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.v3-search-clear:hover { background: var(--surface-hover); color: var(--ink); }
.v3-deck-mini-kicker { padding-left: 42px; }
.v3-load-more-bar { display: flex; justify-content: center; padding: 18px 0 8px; }
.v3-search:focus { border-color: var(--border-strong); }
.v3-search::placeholder { color: var(--ink-muted); }
.v3-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(268px, 1fr)); gap: 22px 18px; }
.v3-card { content-visibility: auto; contain: layout style paint; contain-intrinsic-size: 280px 240px; transition: transform 110ms ease; display: flex; flex-direction: column; gap: 8px; cursor: pointer; min-width: 0; }
.v3-thumb { position: relative; aspect-ratio: 16 / 10; border-radius: var(--radius-sm); overflow: hidden; background: var(--surface); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; transition: border-color 140ms, transform 140ms; }
.v3-card:hover .v3-thumb { border-color: var(--border-strong); }
.v3-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
[hidden], .v3-thumb img[hidden], .v3-pub-thumb img[hidden] { display: none !important; }
.v3-mode-seg { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: var(--radius-sm); background: var(--surface-hover); border: 1px solid var(--border); flex-shrink: 0; }
.v3-mode-seg-btn { height: 26px; padding: 0 10px; border: 0; border-radius: 5px; background: transparent; color: var(--ink-muted); font-size: 12px; font-weight: 500; cursor: pointer; transition: background 120ms ease, color 120ms ease, box-shadow 120ms ease; white-space: nowrap; }
.v3-mode-seg-btn:hover { color: var(--ink); }
.v3-mode-seg-btn.active { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
.v3-mode-seg-sm .v3-mode-seg-btn { height: 22px; padding: 0 7px; font-size: 11px; }
.v3-thumb.is-portrait { background: linear-gradient(180deg, rgba(128, 128, 128, 0.08), rgba(128, 128, 128, 0.14)); }
.v3-thumb.is-portrait img.v3-thumb-bg { position: absolute; inset: -12px; width: calc(100% + 24px); height: calc(100% + 24px); object-fit: cover; filter: blur(18px) saturate(1.1); opacity: 0.36; transform: scale(1.06); pointer-events: none; }
.v3-thumb.is-portrait img.v3-thumb-fg { position: relative; z-index: 1; width: auto; max-width: 100%; height: 100%; object-fit: contain; border-radius: 3px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18); }
.v3-play-hover { position: absolute; width: 38px; height: 38px; border-radius: 999px; background: rgba(15, 16, 20, 0.72); backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.22); color: #ffffff; display: flex; align-items: center; justify-content: center; opacity: 0; transform: scale(0.92); transition: opacity 150ms, transform 150ms; pointer-events: none; }
.v3-card:hover .v3-play-hover { opacity: 1; transform: scale(1); }
.v3-thumb-dur { position: absolute; right: 7px; bottom: 7px; padding: 2px 6px; border-radius: 4px; background: rgba(12, 13, 16, 0.78); color: #f3f2ef; font-size: 11px; font-family: var(--font-mono); letter-spacing: 0.02em; }
.v3-deck-mini { width: 100%; height: 100%; background: #faf9f6; color: #18191c; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; position: relative; }
.v3-deck-mini-accent { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
.v3-deck-mini-kicker { display: flex; align-items: center; justify-content: space-between; font-size: 11px; font-family: var(--font-mono); color: #6b7280; letter-spacing: 0.04em; }
.v3-deck-mini-title { font-size: 13.5px; font-weight: 700; line-height: 1.3; letter-spacing: -0.015em; color: #141518; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.v3-deck-mini-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.v3-deck-mini-cell { background: #ffffff; border: 1px solid #e6e4de; border-radius: 4px; padding: 6px 8px; }
.v3-deck-mini-cell strong { display: block; font-size: 11px; font-weight: 700; }
.v3-deck-mini-cell span { font-size: 11px; color: #71717a; }
.v3-wave { display: flex; align-items: center; justify-content: center; gap: 3px; height: 36px; }
.v3-wave span { width: 2.5px; border-radius: 999px; background: var(--ink-muted); opacity: 0.65; }
.v3-card-meta { display: flex; flex-direction: column; gap: 3px; padding: 2px 1px 0; min-width: 0; width: 100%; max-width: 100%; }
.v3-card-title { font-size: 13px; font-weight: 500; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.35; }
.v3-card-sub { display: flex; align-items: center; gap: 5px; min-width: 0; width: 100%; max-width: 100%; font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; }
.v3-card-sub-proj { min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-secondary); font-weight: 500; }
.v3-card-sub-fixed { flex-shrink: 0; white-space: nowrap; }
.v3-card-foot { display: flex; align-items: center; gap: 6px; min-width: 0; width: 100%; min-height: 22px; font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; }
.v3-card-ready-pill { display: inline-flex; align-items: center; gap: 3px; color: var(--pass-ink); font-weight: 600; flex-shrink: 0; }
.v3-card-sub-link { min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; color: #4f46e5; font-weight: 500; }
html[data-theme="dark"] .v3-card-sub-link { color: #818cf8; }
.v3-card-sub-shrink { min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.v3-status-dot { width: 6px; height: 6px; border-radius: 999px; flex-shrink: 0; background: var(--ink-muted); }
.v3-status-dot.published { background: var(--live); }
.v3-status-dot.review { background: var(--warn); }
.v3-studio-split { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) var(--inspector-w); overflow: hidden; position: relative; }
.v3-studio-split.panel-hidden { grid-template-columns: minmax(0, 1fr); }
.v3-stage-pane { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: var(--stage-bg); background-image: radial-gradient(var(--stage-dot) 1px, transparent 1px); background-size: 20px 20px; padding: 20px 28px 66px; overflow: hidden; min-width: 0; }
.v3-video-frame { position: relative; display: flex; align-items: center; justify-content: center; max-width: min(94%, 1280px); max-height: calc(100vh - 178px); border-radius: 12px; overflow: hidden; background: transparent; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 0 0 1px rgba(15, 23, 42, 0.08); }
.v3-stage-video { width: 100% !important; height: 100% !important; max-width: 100% !important; max-height: calc(100vh - 178px) !important; border-radius: 12px; background: transparent !important; object-fit: cover; box-shadow: none !important; display: block; }
.v3-audio-stage { width: 100%; max-width: 460px; padding: 28px 24px; border-radius: var(--radius-md); background: var(--surface); border: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; gap: 16px; }
.v3-deck-viewport { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.v3-deck-scale-box { position: relative; overflow: hidden; border-radius: 5px; background: #ffffff; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(255, 255, 255, 0.08); flex-shrink: 0; }
.v3-deck-iframe { border: 0; display: block; transform-origin: top left; background: #ffffff; }
.v3-stage-dock { position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 8px; border-radius: 999px; background: var(--rail-bg); border: 1px solid var(--border-strong); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35); white-space: nowrap; }
.v3-dock-sep { width: 1px; height: 14px; background: var(--border-strong); margin: 0 3px; }
.v3-dock-btn { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px; white-space: nowrap; flex-shrink: 0; border: 0; border-radius: 999px; background: transparent; color: var(--ink-secondary); font-size: 11.5px; font-weight: 500; text-decoration: none; transition: background 100ms, color 100ms; }
.v3-dock-btn:hover { background: var(--surface-hover); color: var(--ink); }
.v3-dock-counter { font-size: 11.5px; font-family: var(--font-mono); color: var(--ink); padding: 0 6px; }
.v3-inspector { background: var(--rail-bg); border-left: 1px solid var(--border); display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.v3-ins-tabs { display: flex; align-items: center; justify-content: space-between; padding: 0 18px; height: 44px; flex-shrink: 0; border-bottom: 1px solid var(--border); }
.v3-ins-tab-group { display: flex; gap: 16px; height: 100%; }
.v3-ins-tab { position: relative; border: 0; background: transparent; height: 100%; padding: 0; font-size: 12.5px; font-weight: 500; color: var(--ink-muted); white-space: nowrap; flex-shrink: 0; }
.v3-ins-tab:hover { color: var(--ink-secondary); }
.v3-ins-tab.active { color: var(--ink); }
.v3-ins-tab.active::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 1.5px; background: var(--ink); }
.v3-ins-body { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 18px; display: flex; flex-direction: column; gap: 14px; }
.v3-ins-body > * { flex-shrink: 0; }
.v3-ins-footer { padding: 12px 18px; border-top: 1px solid var(--border); display: grid; grid-template-columns: 1fr 1.15fr; gap: 10px; flex-shrink: 0; }
.v3-seg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; padding: 2px; border-radius: var(--radius-xs); background: var(--input-bg); border: 1px solid var(--border); }
.v3-seg-3 { grid-template-columns: repeat(3, 1fr); }
.v3-seg-btn { height: 26px; border: 0; border-radius: 4px; background: transparent; color: var(--ink-muted); font-size: 11.5px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 4px; transition: background 100ms, color 100ms; }
.v3-seg-btn:hover { color: var(--ink-secondary); }
.v3-seg-btn.active { background: var(--surface-active); color: var(--ink); }
.v3-seg-dot { width: 5px; height: 5px; border-radius: 999px; background: var(--live); }
.v3-copy-head { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--ink-muted); }
.v3-copy-editor { width: 100%; flex: 1; min-height: 240px; padding: 12px 14px; font-size: 13px; line-height: 1.7; border-radius: var(--radius-xs); border: 1px solid var(--border); background: var(--input-bg); color: var(--ink); font-size: 12.5px; line-height: 1.65; resize: none; outline: none; }
.v3-copy-editor:focus { border-color: var(--border-strong); }
.v3-field { display: flex; flex-direction: column; gap: 5px; }
.v3-field label { font-size: 11.5px; color: var(--ink-muted); font-weight: 500; }
.v3-input, .v3-select, .v3-textarea { width: 100%; padding: 7px 10px; border-radius: var(--radius-xs); border: 1px solid var(--border); background: var(--input-bg); color: var(--ink); font-size: 12.5px; outline: none; }
.v3-input:focus, .v3-select:focus, .v3-textarea:focus { border-color: var(--border-strong); }
.v3-textarea { min-height: 82px; resize: vertical; line-height: 1.55; }
.v3-select-compact { height: 28px; padding: 0 8px; border-radius: var(--radius-xs); border: 1px solid var(--border-strong); background: var(--input-bg); color: var(--ink); font-size: 12px; outline: none; }
.v3-summary-strip { display: flex; align-items: baseline; gap: 22px; padding-bottom: 14px; margin-bottom: 4px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.v3-stat-inline { display: inline-flex; align-items: baseline; gap: 6px; }
.v3-stat-inline strong { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; color: var(--ink); }
.v3-stat-inline span { font-size: 12px; color: var(--ink-muted); }
.v3-windows { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr)); gap:16px; margin:12px 0 24px; font-size:13px; }
.v3-windows small { color:var(--text-2); }
.v3-windows .v3-heat-bar { margin:8px 0; }
.v3-pub-list { display: flex; flex-direction: column; }
.v3-pub-row { display: grid; grid-template-columns: 60px minmax(0, 1fr) auto auto; align-items: center; gap: 14px; padding: 11px 4px; border-bottom: 1px solid var(--border); transition: background 100ms; }
.v3-pub-row:hover { background: var(--surface-hover); }
.v3-pub-thumb { width: 60px; height: 38px; border-radius: 4px; overflow: hidden; background: var(--surface); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; }
.v3-pub-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.v3-pub-info { min-width: 0; cursor: pointer; }
.v3-pub-title { font-size: 13px; font-weight: 500; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.v3-pub-sub { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--ink-muted); margin-top: 2px; }
.v3-ch-dots { display: flex; align-items: center; gap: 10px; font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; }
.v3-ch-dot-item { display: inline-flex; align-items: center; gap: 4px; }
.v3-ch-dot { width: 5px; height: 5px; border-radius: 999px; background: var(--border-strong); }
.v3-ch-dot.ready { background: var(--live); }
.v3-ch-dot-item.ready { color: var(--ink-secondary); }
.v3-pub-actions { display: flex; align-items: center; gap: 6px; }
.v3-modal-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.56); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; z-index: 1100; padding: 20px; }
#v3-dialog-modal { z-index: 1150; }
.v3-modal-backdrop.open { display: flex; }
.v3-modal { width: 100%; max-width: 520px; max-height: 86vh; overflow-y: auto; background: var(--rail-bg); border: 1px solid var(--border-strong); border-radius: var(--radius-md); padding: 18px 20px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45); display: flex; flex-direction: column; gap: 14px; }
.v3-modal > * { flex-shrink: 0; }
.v3-modal-head { display: flex; align-items: center; justify-content: space-between; }
.v3-modal-head h3 { margin: 0; font-size: 14px; font-weight: 600; }
.v3-modal-foot { position: sticky; bottom: -18px; background: var(--rail-bg); display: flex; justify-content: flex-end; gap: 8px; padding: 12px 0 4px; border-top: 1px solid var(--border); margin-top: 4px; z-index: 2; }
.v3-toast { position: fixed; right: 20px; bottom: 20px; background: var(--btn-primary-bg); color: var(--btn-primary-ink); padding: 8px 14px; border-radius: var(--radius-xs); font-size: 12px; font-weight: 500; opacity: 0; transform: translateY(6px); pointer-events: none; transition: opacity 150ms, transform 150ms; z-index: 1400; }
.v3-toast.show { opacity: 1; transform: translateY(0); }
.v3-empty { text-align: center; padding: 64px 20px; color: var(--ink-muted); font-size: 13px; }
.v3-works-layout { display: grid; grid-template-columns: var(--works-list-w) minmax(360px, 1fr) var(--works-qa-w); height: 100%; min-height: 0; overflow: hidden; position: relative; }
.v3-works-list { border-right: 1px solid var(--border); overflow-y: auto; padding: 12px 10px; display: flex; flex-direction: column; gap: 4px; }
.v3-works-list > * { flex-shrink: 0; }
.v3-work-item { text-align: left; width: 100%; background: transparent; border: 1px solid transparent; border-radius: 8px; padding: 10px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 5px; transition: border-color 120ms, background 120ms; content-visibility: auto; contain-intrinsic-size: 68px; }
.v3-work-item:hover { background: var(--surface-hover); border-color: var(--border); }
.v3-work-item.active { background: var(--surface); border-color: var(--border-strong); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04); }
@keyframes v3PulseGlow { 0% { box-shadow: 0 0 0 0 rgba(5, 150, 105, 0.45); border-color: #059669; } 60% { box-shadow: 0 0 0 5px rgba(5, 150, 105, 0.12); border-color: #059669; } 100% { box-shadow: 0 0 0 0 rgba(5, 150, 105, 0); } }
.v3-work-item.v3-pulse { animation: v3PulseGlow 1.5s ease-out; }
.v3-work-item-head { display: flex; align-items: flex-start; gap: 6px; min-width: 0; }
.v3-work-rank { flex-shrink: 0; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.4; padding: 0 5px; border-radius: 5px; background: var(--bg-subtle); border: 1px solid var(--border); color: var(--ink-muted); margin-top: 1px; }
.v3-work-item.active .v3-work-rank { color: var(--ink); border-color: var(--border-strong); }
.v3-work-item-title { font-size: 13.5px; font-weight: 600; color: var(--ink); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex: 1; min-width: 0; }
.v3-work-badges { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.v3-pill { font-size: 11px; padding: 2px 7px; border-radius: 5px; border: 1px solid var(--border); color: var(--ink-secondary); background: var(--bg-subtle); white-space: nowrap; flex-shrink: 0; }
.v3-pill.pass { color: var(--pass-ink); border-color: rgba(16,185,129,.35); background: rgba(16,185,129,.10); }
.v3-pill.err { color: var(--err-ink); border-color: rgba(239,68,68,.35); background: rgba(239,68,68,.10); }
.v3-pill.warn { color: var(--warn-ink); border-color: rgba(245,158,11,.35); background: rgba(245,158,11,.10); }
.v3-works-stage { overflow: hidden; padding: 0; display: flex; flex-direction: column; background: var(--bg-subtle); min-height: 0; }
.v3-stage-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 24px 36px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.v3-stage-scroll > * { flex-shrink: 0; }
.v3-works-controls { display: flex; flex-direction: column; gap: 6px; padding: 0 2px 10px; margin-bottom: 6px; border-bottom: 1px solid var(--border); }
.v3-seg-bar { display: grid; grid-template-columns: repeat(2, 1fr); gap: 3px; padding: 2px; border-radius: var(--radius-sm); background: var(--bg-subtle); border: 1px solid var(--border); }
.v3-seg-btn { height: 26px; padding: 0 8px; border: 1px solid transparent; border-radius: var(--radius-xs); background: transparent; color: var(--ink-secondary); font-size: 12px; font-weight: 500; white-space: nowrap; flex-shrink: 0; transition: background 120ms, color 120ms, border-color 120ms; }
.v3-seg-btn:hover { color: var(--ink); }
.v3-seg-btn.active { background: var(--surface); color: var(--ink); border-color: var(--border-strong); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }
.v3-filter-chips { display: flex; gap: 4px; flex-wrap: wrap; }
.v3-chip { height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--border); background: transparent; color: var(--ink-secondary); font-size: 11.5px; font-weight: 500; white-space: nowrap; flex-shrink: 0; transition: background 120ms, color 120ms, border-color 120ms; }
.v3-chip:hover { background: var(--surface-hover); color: var(--ink); }
.v3-chip.active { background: var(--surface-active); color: var(--ink); border-color: var(--border-strong); font-weight: 600; }
.v3-work-plats-line { font-size: 11px; color: var(--ink-muted); line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-left: 1px; }
.v3-stage-bar { width: 100%; flex-shrink: 0; padding: 8px 20px; background: var(--rail-bg); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.v3-plat-tabs { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.v3-plat-btn { height: 28px; padding: 0 11px; border-radius: 999px; border: 1px solid transparent; background: transparent; color: var(--ink-secondary); font-size: 12px; font-weight: 500; white-space: nowrap; flex-shrink: 0; cursor: pointer; transition: background 120ms, color 120ms, border-color 120ms; }
.v3-plat-btn:hover { background: var(--surface-hover); color: var(--ink); }
.v3-plat-btn.active { background: var(--surface); color: var(--ink); border-color: var(--border-strong); font-weight: 600; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }
.v3-stage-jumps { display: flex; align-items: center; gap: 2px; padding-left: 8px; border-left: 1px solid var(--border); }
.v3-tier-group { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
.v3-tier-btn { height: 30px; padding: 0 8px; white-space: nowrap; flex-shrink: 0; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-subtle); color: var(--ink-secondary); font-size: 12px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 4px; transition: background 120ms, color 120ms, border-color 120ms; }
.v3-tier-btn:hover { background: var(--surface-hover); color: var(--ink); border-color: var(--border-strong); }
.v3-tier-btn.active.tier-priority, .v3-tier-btn.active.tier-ready { background: rgba(16, 185, 129, 0.12); color: var(--pass-ink); border-color: rgba(16, 185, 129, 0.42); font-weight: 600; }
.v3-tier-btn.active.tier-polish { background: rgba(245, 158, 11, 0.12); color: var(--warn-ink); border-color: rgba(245, 158, 11, 0.42); font-weight: 600; }
.v3-star-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.v3-star-strip { display: inline-flex; align-items: center; gap: 2px; }
.v3-star-btn { width: 26px; height: 26px; padding: 0; border-radius: var(--radius-xs); border: 1px solid transparent; background: transparent; color: var(--ink-muted); font-size: 15px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; transition: background 100ms, color 100ms, transform 100ms; }
.v3-star-btn:hover { background: var(--surface-hover); color: var(--warn-ink); }
.v3-star-btn.active { color: var(--warn-ink); }
.v3-rating-status { font-size: 11px; color: var(--ink-muted); white-space: nowrap; }
.v3-rating-status.saved { color: var(--pass-ink); }
.v3-rating-details { border-top: 1px solid var(--border); padding-top: 7px; }
.v3-rating-details > summary { list-style: none; cursor: pointer; font-size: 11.5px; color: var(--ink-secondary); display: flex; align-items: center; justify-content: space-between; user-select: none; }
.v3-rating-details > summary::-webkit-details-marker { display: none; }
.v3-rating-details > summary::after { content: "展开 ▾"; font-size: 11px; color: var(--ink-muted); }
.v3-rating-details[open] > summary::after { content: "收起 ▴"; }
.v3-rating-details-body { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
.v3-device-frame { width: 100%; max-width: 420px; flex-shrink: 0; background: var(--bg-card, var(--surface)); border: 1px solid var(--border); border-radius: 16px; overflow: hidden; box-shadow: 0 12px 32px rgba(0,0,0,.08); }
.v3-device-frame.wide { max-width: 680px; }
.v3-device-frame.xhs-split { max-width: 860px; display: grid; grid-template-columns: minmax(0, 1.18fr) minmax(260px, 0.82fr); align-items: stretch; }
@media (max-width: 1180px) { .v3-device-frame.xhs-split { max-width: 520px; grid-template-columns: 1fr; } }
.v3-media-pane { display: flex; flex-direction: column; min-width: 0; background: var(--bg-subtle); border-right: 1px solid var(--border); }
@media (max-width: 1180px) { .v3-media-pane { border-right: none; border-bottom: 1px solid var(--border); } }
.v3-copy-pane { display: flex; flex-direction: column; min-width: 0; max-height: 660px; overflow-y: auto; background: var(--bg-card, var(--surface)); }
.v3-copy-pane > * { flex-shrink: 0; }
.v3-device-head { padding: 10px 14px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--ink-muted); background: var(--bg-card, var(--surface)); position: sticky; top: 0; z-index: 2; }
.v3-carousel { position: relative; background: var(--bg-subtle); padding: 14px; aspect-ratio: 3 / 4; max-height: 548px; width: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; user-select: none; }
.v3-carousel.wechat-cover { aspect-ratio: 2.35 / 1; max-height: 300px; background: var(--bg-subtle); }
.v3-carousel.wide-cover { aspect-ratio: 16 / 9; max-height: 380px; padding: 10px; background: var(--bg-subtle); }
.v3-carousel img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; border-radius: 10px; border: 1px solid var(--border); box-shadow: 0 8px 24px rgba(0,0,0,.09); cursor: zoom-in; transition: opacity 110ms ease; }
.v3-carousel-top { position: absolute; top: 10px; left: 10px; right: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; pointer-events: none; z-index: 3; }
.v3-carousel-badge { pointer-events: auto; background: rgba(15,16,20,.72); backdrop-filter: blur(8px); color: #fff; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,.14); font-variant-numeric: tabular-nums; }
.v3-carousel-tools { pointer-events: auto; display: flex; gap: 6px; align-items: center; }
.v3-carousel-tool-btn { background: rgba(15,16,20,.72); backdrop-filter: blur(8px); color: #fff; border: 1px solid rgba(255,255,255,.16); border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 500; cursor: pointer; transition: background 140ms, border-color 140ms; }
.v3-carousel-tool-btn:hover, .v3-carousel-tool-btn.active { background: rgba(255,255,255,.18); border-color: rgba(255,255,255,.45); }
.v3-carousel-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 38px; height: 38px; border-radius: 999px; border: 1px solid rgba(255,255,255,.22); background: rgba(15,16,20,.64); backdrop-filter: blur(8px); color: #fff; font-size: 20px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 3; transition: background 140ms, transform 140ms; }
.v3-carousel-arrow:hover { background: rgba(15,16,20,.88); transform: translateY(-50%) scale(1.06); }
.v3-carousel-arrow.prev { left: 10px; }
.v3-carousel-arrow.next { right: 10px; }
.v3-carousel-dots { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); display: flex; gap: 5px; align-items: center; padding: 4px 9px; border-radius: 999px; background: rgba(15,16,20,.58); backdrop-filter: blur(6px); z-index: 3; }
.v3-carousel-dot { width: 6px; height: 6px; border-radius: 999px; background: rgba(255,255,255,.38); border: none; padding: 0; cursor: pointer; transition: width 150ms, background 150ms; }
.v3-carousel-dot.active { width: 16px; background: #ff2442; }
.v3-contact-sheet { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 12px; background: var(--bg-subtle); max-height: 548px; overflow-y: auto; }
.v3-sheet-card { position: relative; border-radius: 10px; overflow: hidden; border: 2px solid var(--border); background: var(--surface); cursor: pointer; padding: 0; aspect-ratio: 3 / 4; transition: border-color 140ms, transform 140ms; }
.v3-sheet-card:hover { transform: translateY(-2px); border-color: rgba(255,255,255,.45); }
.v3-sheet-card.active { border-color: #ff2442; }
.v3-sheet-card img { width: 100%; height: 100%; object-fit: contain; display: block; }
.v3-sheet-tag { position: absolute; top: 6px; left: 6px; background: rgba(15,16,20,.78); color: #fff; font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 999px; }
.v3-carousel-thumbs { display: flex; gap: 8px; padding: 10px 14px; overflow-x: auto; border-top: 1px solid var(--border); background: var(--rail-bg, var(--surface)); align-items: center; }
.v3-carousel-thumb { position: relative; width: 52px; height: 68px; border-radius: 8px; overflow: hidden; border: 2px solid var(--border); padding: 0; cursor: pointer; flex: 0 0 auto; background: var(--surface); opacity: 0.78; transition: opacity 140ms, border-color 140ms, transform 140ms; }
.v3-carousel-thumb:hover { opacity: 0.96; transform: translateY(-1px); }
.v3-carousel-thumb.active { border-color: #ff2442; opacity: 1; box-shadow: 0 0 0 1px rgba(255,36,66,.4); }
.v3-carousel-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.v3-carousel-thumb-num { position: absolute; bottom: 2px; left: 2px; right: 2px; text-align: center; background: rgba(0,0,0,.72); color: #fff; font-size: 11px; font-weight: 600; border-radius: 4px; padding: 1px 0; line-height: 1.25; }
.v3-carousel-thumb-add { width: 88px; height: 68px; border-radius: 8px; border: 1.5px dashed rgba(245,158,11,.55); background: rgba(245,158,11,.10); color: #fbbf24; font-size: 11px; font-weight: 600; padding: 4px 6px; cursor: pointer; flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; line-height: 1.25; transition: background 140ms, border-color 140ms; }
.v3-carousel-thumb-add:hover { background: rgba(245,158,11,.2); border-color: #fbbf24; }
.v3-carousel-thumb-add small { font-size: 11px; font-weight: 400; opacity: 0.85; }
.v3-lightbox { position: fixed; inset: 0; z-index: 1000; background: rgba(10,11,14,.94); backdrop-filter: blur(18px); display: flex; flex-direction: column; color: #f5f5f7; }
.v3-lightbox-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; border-bottom: 1px solid rgba(255,255,255,.1); flex-shrink: 0; }
.v3-lightbox-meta { display: flex; align-items: center; gap: 10px; min-width: 0; font-size: 13px; }
.v3-lightbox-meta strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 420px; }
.v3-lightbox-file { font-family: var(--font-mono); font-size: 11.5px; color: rgba(255,255,255,.6); }
.v3-lightbox-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.v3-lightbox-btn { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.18); border-radius: 8px; padding: 6px 12px; font-size: 12px; font-weight: 500; cursor: pointer; transition: background 140ms; }
.v3-lightbox-btn:hover, .v3-lightbox-btn.active { background: rgba(255,255,255,.22); border-color: rgba(255,255,255,.45); }
.v3-lightbox-stage { flex: 1; min-height: 0; position: relative; display: flex; align-items: center; justify-content: center; overflow: auto; padding: 20px 68px; }
.v3-lightbox-stage img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 10px; box-shadow: 0 24px 64px rgba(0,0,0,.55); cursor: zoom-in; }
.v3-lightbox-stage.zoomed { align-items: flex-start; justify-content: flex-start; }
.v3-lightbox-stage.zoomed img { max-width: none; max-height: none; width: auto; height: auto; margin: 0 auto; cursor: zoom-out; }
.v3-lightbox-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; width: 100%; max-width: 1280px; align-self: flex-start; }
.v3-lightbox-grid-item { position: relative; border-radius: 12px; overflow: hidden; border: 2px solid rgba(255,255,255,.12); background: #18191e; cursor: pointer; padding: 0; transition: border-color 140ms, transform 140ms; }
.v3-lightbox-grid-item:hover { border-color: rgba(255,255,255,.48); transform: translateY(-2px); }
.v3-lightbox-grid-item.active { border-color: #ff2442; }
.v3-lightbox-grid-item img { width: 100%; aspect-ratio: 3 / 4; object-fit: contain; display: block; box-shadow: none; border-radius: 0; }
.v3-lightbox-rail { display: flex; gap: 10px; padding: 12px 20px; justify-content: center; overflow-x: auto; border-top: 1px solid rgba(255,255,255,.1); background: rgba(15,16,20,.88); flex-shrink: 0; }
.v3-device-body { padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 10px; }
.v3-device-title { font-size: 16px; font-weight: 700; color: var(--ink); line-height: 1.4; }
.v3-device-text { font-size: 13.5px; color: var(--ink-secondary); line-height: 1.7; word-break: break-word; display: flex; flex-direction: column; gap: 8px; }
.v3-preview-p { margin: 0; white-space: pre-wrap; }
.v3-preview-h { font-size: 13.5px; font-weight: 600; color: var(--ink); margin-top: 4px; }
.v3-preview-li { padding-left: 12px; text-indent: -10px; }
.v3-preview-code { font-family: var(--font-mono); font-size: 12px; padding: 1px 5px; border-radius: 4px; background: var(--bg-subtle); color: var(--ink); }
.v3-device-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.v3-tag-blue { font-size: 12px; color: #2563eb; }
.v3-device-pin { font-size: 12px; padding: 8px 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border); color: var(--ink-secondary); }
.v3-works-qa { border-left: 1px solid var(--border); overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
.v3-works-qa > * { flex-shrink: 0; }
.v3-qa-card { border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; background: var(--bg-card, var(--surface)); display: flex; flex-direction: column; gap: 8px; }
.v3-qa-issue { font-size: 12px; line-height: 1.45; padding: 6px 8px; border-radius: 6px; }
.v3-qa-issue.error { background: rgba(220,38,38,.10); color: var(--err-ink); border: 1px solid rgba(220,38,38,.28); }
.v3-qa-issue.warn { background: rgba(217,119,6,.12); color: var(--warn-ink); border: 1px solid rgba(217,119,6,.32); }
.v3-cua-preview { font-family: var(--font-mono); font-size: 11px; line-height: 1.5; background: var(--bg-subtle); border: 1px solid var(--border); border-radius: 8px; padding: 10px; max-height: 220px; overflow: auto; white-space: pre-wrap; word-break: break-word; color: var(--ink-secondary); }
.v3-p2-wrap { padding: 20px 24px 36px; display: flex; flex-direction: column; gap: 16px; }
.v3-lock-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; border-radius: 10px; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.35); color: var(--text); font-size: 12.5px; line-height: 1.5; }
.v3-p2-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; background: var(--bg-panel); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
.v3-p2-input, .v3-p2-select { height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: 12.5px; }
.v3-ch-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; white-space: nowrap; flex-shrink: 0; border-radius: 6px; font-size: 11.5px; font-weight: 500; letter-spacing: 0.01em; }
.v3-ch-postiz { background: var(--surface-2); color: var(--ink-secondary); border: 1px solid var(--border); }
.v3-ch-cua { background: var(--surface-2); color: var(--ink-secondary); border: 1px solid var(--border); }
.v3-ch-lock { background: rgba(217, 119, 6, 0.09); color: var(--warn); border: 1px solid rgba(217, 119, 6, 0.24); }
.v3-cal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }
.v3-cal-day { background: var(--bg-panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
.v3-cal-day-hd { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700; color: var(--text); border-bottom: 1px solid var(--border); padding-bottom: 6px; }
.v3-cal-slot { padding: 8px 10px; border-radius: 8px; background: var(--bg-subtle); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 5px; }
.v3-tl-list { display: flex; flex-direction: column; gap: 10px; }
.v3-tl-card { background: var(--bg-panel); border: 1px solid var(--border); border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }
.v3-tl-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.v3-tl-link { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; white-space: nowrap; flex-shrink: 0; border-radius: 999px; background: var(--accent-soft, rgba(37,99,235,0.1)); color: var(--accent, #2563eb); font-size: 12px; font-weight: 600; text-decoration: none; border: 1px solid rgba(37,99,235,0.22); }
.v3-tl-link:hover { filter: brightness(0.95); text-decoration: underline; }
.v3-story-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 14px; }
.v3-story-card { background: var(--bg-panel); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
.v3-story-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.v3-shot-modal { position: fixed; inset: 0; z-index: 999; background: rgba(0,0,0,0.72); display: none; align-items: center; justify-content: center; padding: 24px; }
.v3-shot-modal.open { display: flex; }
.v3-shot-box { max-width: 90vw; max-height: 88vh; background: var(--bg-panel); border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.v3-shot-box img { max-width: 84vw; max-height: 76vh; object-fit: contain; border-radius: 8px; }
.v3-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.v3-kpi-card { background: var(--bg-panel); border: 1px solid var(--border); border-radius: 10px; padding: 16px 18px; display: flex; flex-direction: column; gap: 6px; }
.v3-kpi-label { font-size: 12px; color: var(--text-2); }
.v3-kpi-val { font-size: 24px; font-weight: 700; color: var(--text); letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.v3-heat-bar { height: 6px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; width: 100%; }
.v3-heat-fill { height: 100%; border-radius: 999px; background: var(--ink); opacity: 0.72; }

.v3-btn-warn { background: #dc2626; color: #fff; border: 1px solid #b91c1c; }
.v3-btn-warn:hover { background: #b91c1c; }
.v3-month-wrap { display: flex; flex-direction: column; gap: 8px; }
.v3-month-hd { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; font-size: 12px; font-weight: 600; color: var(--text-2); text-align: center; }
.v3-month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
.v3-month-cell { min-height: 96px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); padding: 8px; display: flex; flex-direction: column; gap: 5px; cursor: pointer; transition: border-color 0.12s ease; }
.v3-month-cell:hover { border-color: var(--border-strong); }
.v3-month-cell.muted { opacity: 0.42; background: var(--surface-2); }
.v3-month-cell.today { border-color: var(--border-strong); box-shadow: inset 0 0 0 1px var(--ink); }
.v3-month-num { font-size: 12px; font-weight: 600; display: flex; justify-content: space-between; align-items: center; color: var(--text-1); }
.v3-month-pill { font-size: 11px; padding: 2px 6px; border-radius: 6px; background: var(--surface-2); border: 1px solid var(--border); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-1); }
.v3-month-pill.postiz { background: var(--surface-2); border-color: var(--border-strong); color: var(--ink); }
.v3-month-pill.cua { background: var(--surface-2); border-color: var(--border); color: var(--ink-secondary); }
.v3-unsched-chip { cursor: pointer; transition: transform 0.1s ease, opacity 0.12s ease; }
.v3-unsched-chip:hover { opacity: 0.85; transform: translateY(-1px); }
.v3-btn-disabled, .v3-btn:disabled { opacity: 0.52; cursor: not-allowed; pointer-events: auto; background: var(--bg-subtle); color: var(--text-3); border: 1px solid var(--border); }
.v3-hard-block-banner { font-size: 12px; line-height: 1.5; padding: 8px 10px; border-radius: 8px; background: rgba(220, 38, 38, 0.1); border: 1px solid rgba(220, 38, 38, 0.35); color: #dc2626; }
.v3-mobile-nav-btn { display: none; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-panel); color: var(--text); cursor: pointer; flex: 0 0 auto; }
.v3-rail-backdrop { display: none; }
.v3-pub-row.v3-pub-work { grid-template-columns: minmax(0,1fr) auto; }
.v3-pub-work .v3-pub-sub { flex-wrap: wrap; overflow-wrap: anywhere; }
@media (min-width: 800px) and (max-width: 1210px) {
.v3-works-layout { grid-template-columns: minmax(0,1fr) minmax(260px,32%); grid-template-rows: auto minmax(0,1fr); }
.v3-works-list { grid-column: 1 / -1; flex-direction:row; overflow-x:auto; border-bottom:1px solid var(--border); padding:8px; }
.v3-work-item { flex:0 0 200px; }
.v3-works-stage,.v3-works-qa { min-width:0; padding:12px }
.v3-device-frame, .v3-device-frame.wide { max-width:100%; min-width:0 }
}
@media (max-width: 799px) {
.v3-works-layout > * { flex-shrink:0 }
.v3-pub-row.v3-pub-work { grid-template-columns: minmax(0,1fr) }
.v3-pub-work .v3-pub-title { white-space:normal }
html, body { overflow-x: hidden; }
.v3-app { display: flex; flex-direction: column; grid-template-columns: 1fr; width: 100%; max-width: 100vw; overflow-x: hidden; }
.v3-mobile-nav-btn { display: inline-flex; }
.v3-rail { position: fixed; top: 0; left: 0; bottom: 0; width: 248px; z-index: 950; transform: translateX(-105%); transition: transform 0.18s ease; box-shadow: 0 12px 36px rgba(0, 0, 0, 0.28); }
body.v3-rail-open .v3-rail { transform: translateX(0); }
body.v3-rail-open .v3-rail-backdrop { display: block; position: fixed; inset: 0; z-index: 940; background: rgba(0, 0, 0, 0.42); }
.v3-main { width: 100%; min-width: 0; flex: 1; }
.v3-topbar { padding: 8px 12px; gap: 8px; flex-wrap: wrap; height: auto; min-height: 48px; }
.v3-topbar-left { flex-wrap: wrap; row-gap: 2px; flex: 1 1 auto; min-width: 0; }
.v3-topbar-left .v3-page-title { flex-shrink: 0; }
.v3-topbar-left .v3-meta-inline { flex: 1 1 100%; overflow: hidden; text-overflow: ellipsis; font-size: 11.5px; }
.v3-topbar-right { flex-wrap: nowrap; overflow-x: auto; max-width: 100%; gap: 6px; scrollbar-width: none; padding-bottom: 1px; }
.v3-topbar-right::-webkit-scrollbar { display: none; }
.v3-search { width: 140px; }
.v3-works-layout { display: flex; flex-direction: column; grid-template-columns: 1fr; height: auto; min-height: 0; overflow-y: auto; overflow-x: hidden; }
.v3-works-list { border-right: none; border-bottom: 1px solid var(--border); max-height: 148px; flex-direction: row; overflow-x: auto; overflow-y: hidden; padding: 8px 10px; gap: 8px; }
.v3-work-item { min-width: 180px; max-width: 220px; flex: 0 0 auto; }
.v3-works-stage { padding: 12px; overflow: visible; width: 100%; min-width: 0; }
.v3-device-frame, .v3-device-frame.wide { width: 100%; max-width: 100%; }
.v3-works-qa { border-left: none; border-top: 1px solid var(--border); overflow: visible; padding: 12px; width: 100%; }
.v3-p2-wrap { padding: 12px; }
.v3-cal-grid, .v3-story-grid { grid-template-columns: 1fr; }
.v3-month-grid { gap: 4px; }
.v3-month-cell { min-height: 64px; padding: 4px; }
}
.v3-sources-wrap { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px; min-height: 0; height: 100%; box-sizing: border-box; }
.v3-sources-strip { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.v3-source-chip { display: inline-flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-surface); font-size: 12px; cursor: pointer; }
.v3-source-chip.active { border-color: var(--border-strong); background: var(--surface-active); font-weight: 500; }
.v3-source-chip.offline { border-style: dashed; opacity: 0.85; }
.v3-sources-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.v3-sources-toolbar .v3-select { width: auto; max-width: 240px; }
.v3-sources-split { display: grid; grid-template-columns: minmax(280px, 360px) minmax(0, 1fr); gap: 14px; flex: 1; min-height: 420px; }
.v3-sources-list-pane { display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-surface); overflow: hidden; min-height: 0; }
.v3-sources-list-body { flex: 1; min-height: 0; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
.v3-sources-list-body > * { flex-shrink: 0; }
.v3-source-item { padding: 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-base); cursor: pointer; display: flex; flex-direction: column; gap: 4px; text-align: left; content-visibility: auto; contain-intrinsic-size: 78px; }
.v3-source-item.active { border-color: var(--border-strong); background: var(--surface-active); }
.v3-sources-pager { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-top: 1px solid var(--border); font-size: 12px; }
.v3-sources-reader { display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: 10px; background: var(--bg-surface); overflow: hidden; min-width: 0; min-height: 0; }
.v3-sources-reader-head { padding: 12px 14px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 6px; }
.v3-sources-reader-grid { display: grid; grid-template-columns: minmax(180px, 230px) minmax(0, 1fr); flex: 1; min-height: 0; }
.v3-sources-reader-grid.single-col { grid-template-columns: minmax(0, 1fr); }
.v3-chapter-tree { border-right: 1px solid var(--border); min-height: 0; overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 4px; background: var(--bg-subtle); }
.v3-chapter-tree > * { flex-shrink: 0; }
.v3-chapter-btn { text-align: left; padding: 6px 8px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: inherit; font-size: 12px; cursor: pointer; }
.v3-chapter-btn.active { border-color: var(--border-strong); background: var(--surface-active); font-weight: 600; }
.v3-chapter-part { font-size: 11px; font-weight: 700; opacity: 0.7; padding: 8px 6px 2px; text-transform: uppercase; }
.v3-static-preview { padding: 14px 16px; overflow-y: auto; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; line-height: 1.6; margin: 0; }
.v3-source-badge { flex-shrink: 0; white-space: nowrap; display: inline-flex; align-items: center; padding: 2px 6px; border-radius: 999px; font-size: 11px; border: 1px solid var(--border); background: var(--bg-subtle); }
.v3-source-badge.warn { border-color: #d97706; color: #b45309; }
.v3-wizard-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; }
.v3-wizard-step { padding: 6px 8px; border-radius: 6px; font-size: 11.5px; text-align: center; border: 1px solid var(--border); opacity: 0.65; }
.v3-wizard-step.active { opacity: 1; border-color: var(--accent, #2563eb); font-weight: 600; }
@media (max-width: 1080px) {
.v3-sources-split { grid-template-columns: 1fr; }
.v3-sources-reader-grid { grid-template-columns: 1fr; }
.v3-chapter-tree { border-right: none; border-bottom: 1px solid var(--border); max-height: 180px; }
}
.v3-editor-shell { display: grid; grid-template-columns: minmax(0, 1fr) 368px; gap: 0; height: 100%; min-height: 0; padding: 0; box-sizing: border-box; overflow: hidden; background: var(--surface); }
.v3-editor-shell.outline-open { grid-template-columns: 236px minmax(0, 1fr) 368px; }
.v3-editor-pane { background: transparent; border: 0; border-radius: 0; display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.v3-editor-outline-pane { display: none; background: var(--canvas); border-right: 1px solid var(--border); }
.v3-editor-shell.outline-open .v3-editor-outline-pane { display: flex; }
.v3-editor-main-pane { background: var(--surface); }
.v3-editor-preview-pane { background: var(--canvas); border-left: 1px solid var(--border); }
.v3-editor-pane-head { height: 44px; padding: 0 16px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: nowrap; flex-shrink: 0; }
.v3-editor-pane-body { padding: 18px 22px; overflow-y: auto; flex: 1; min-height: 0; }
.v3-editor-textarea { width: 100%; max-width: 720px; margin: 0 auto; display: block; min-height: 460px; resize: vertical; box-sizing: border-box; padding: 14px 16px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--ink); font-family: var(--font-sans); font-size: 15.5px; line-height: 1.85; outline: none; transition: border-color 140ms ease; }
.v3-editor-textarea:focus { border-color: var(--border); }
.v3-outline-item { width: 100%; text-align: left; padding: 7px 10px; border: 0; background: transparent; color: var(--ink-secondary); border-radius: 6px; cursor: pointer; font-size: 13px; display: flex; justify-content: space-between; gap: 6px; transition: background 100ms, color 100ms; }
.v3-outline-item:hover { background: var(--surface-hover); color: var(--ink); }
.v3-outline-item.active { background: var(--surface-active); color: var(--ink); font-weight: 500; }
.v3-tech-details { margin-top: 6px; font-size: 11.5px; color: var(--ink-muted); }
.v3-tech-details summary { cursor: pointer; user-select: none; list-style: none; display: inline-flex; align-items: center; gap: 4px; }
.v3-tech-details summary::-webkit-details-marker { display: none; }
.v3-tech-details code { display: block; margin-top: 4px; padding: 4px 6px; border-radius: 5px; background: var(--bg-subtle); font-family: var(--font-mono); font-size: 11px; word-break: break-all; }
.v3-suggestion-card { border: 1px solid var(--border); border-radius: 8px; padding: 10px; margin-top: 8px; background: var(--bg-soft); font-size: 12px; }
.v3-diff-del { background: rgba(220, 38, 38, 0.12); padding: 4px 6px; border-radius: 4px; white-space: pre-wrap; word-break: break-word; margin: 4px 0; }
.v3-diff-add { background: rgba(22, 163, 74, 0.14); padding: 4px 6px; border-radius: 4px; white-space: pre-wrap; word-break: break-word; margin: 4px 0; }
.v3-conflict-banner { border: 1px solid #d97706; background: rgba(217, 119, 6, 0.12); border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; font-size: 12px; }
.v3-mdx-placeholder { border: 1px dashed var(--border); background: var(--bg-soft); border-radius: 8px; padding: 8px 10px; margin: 8px 0; font-size: 12px; }
.v3-preview-frame { margin: 0 auto; border: 0; border-radius: 0; padding: 4px 2px; background: transparent; color: var(--ink); font-size: 14.5px; line-height: 1.78; word-break: break-word; }
.v3-preview-frame.mobile-width { max-width: 340px; padding: 14px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.v3-preview-frame blockquote { margin: 8px 0; padding: 6px 12px; border-left: 2px solid var(--border-strong); color: var(--ink-secondary); background: var(--surface-hover); border-radius: 0 6px 6px 0; font-size: 13.5px; }
.v3-preview-frame hr { border: 0; border-top: 1px solid var(--border); margin: 14px 0; }
.v3-preview-frame code { font-family: var(--font-mono); font-size: 12.5px; padding: 1px 5px; border-radius: 4px; background: var(--surface-hover); border: 1px solid var(--border); }
.v3-preview-frame .v3-preview-li { margin: 3px 0; padding-left: 14px; position: relative; }
.v3-preview-frame .v3-preview-li::before { content: "•"; position: absolute; left: 2px; color: var(--ink-muted); }
.v3-editor-mobile-tabs { display: none; gap: 6px; padding: 8px 12px 0; }
@media (max-width: 1199px) {
.v3-editor-shell, .v3-editor-shell.outline-open { grid-template-columns: minmax(0, 1fr) minmax(0, 340px); }
.v3-editor-outline-pane, .v3-editor-shell.outline-open .v3-editor-outline-pane { display: none; }
.v3-editor-outline-pane.drawer-open, .v3-editor-shell.outline-open .v3-editor-outline-pane.drawer-open { display: flex; position: fixed; top: 56px; left: 12px; bottom: 12px; width: min(290px, calc(100vw - 24px)); z-index: 60; border: 1px solid var(--border); border-radius: 10px; box-shadow: 0 12px 32px rgba(0,0,0,0.28); }
}
@media (max-width: 799px) {
.v3-editor-mobile-tabs { display: flex; }
.v3-editor-shell { grid-template-columns: minmax(0, 1fr); padding: 8px; }
.v3-editor-shell[data-mobile-tab="editor"] .v3-editor-preview-pane { display: none; }
.v3-editor-shell[data-mobile-tab="preview"] .v3-editor-main-pane { display: none; }
.v3-editor-shell[data-mobile-tab="qa"] .v3-editor-main-pane { display: none; }
}
.v3-handoff-wrap { display: flex; flex-direction: column; gap: 16px; padding: 16px 20px 40px; max-width: 1240px; width: 100%; box-sizing: border-box; }
.v3-handoff-actions-bar { display: flex; flex-wrap: wrap; gap: 8px; }
.v3-handoff-action-chip { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; white-space: nowrap; flex-shrink: 0; border-radius: 999px; border: 1px solid var(--border-strong); background: var(--surface); color: var(--ink); font-size: 13px; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease; }
.v3-handoff-action-chip:hover { background: var(--surface-hover); border-color: var(--border-strong); }
.v3-handoff-action-chip.active { background: var(--btn-primary-bg); border-color: transparent; color: var(--btn-primary-ink); font-weight: 600; }
.v3-handoff-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 16px; align-items: start; }
.v3-handoff-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 16px; display: flex; flex-direction: column; gap: 12px; min-width: 0; box-sizing: border-box; }
.v3-handoff-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.v3-handoff-card-title { font-size: 15px; font-weight: 600; color: var(--ink); margin: 0; }
.v3-handoff-card-sub { font-size: 12.5px; color: var(--ink-secondary); margin: 0; line-height: 1.5; }
.v3-handoff-form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.v3-handoff-job-list { display: flex; flex-direction: column; gap: 10px; }
.v3-handoff-job-item { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px; background: var(--bg-subtle); display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.v3-handoff-job-item.selected { border-color: var(--accent); }
.v3-handoff-job-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.v3-handoff-status-pill { display: inline-flex; align-items: center; padding: 2px 9px; white-space: nowrap; flex-shrink: 0; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid var(--border-strong); background: var(--surface); color: var(--ink); }
.v3-handoff-status-pill.is-done { border-color: rgba(74, 222, 128, 0.45); color: var(--live); }
.v3-handoff-status-pill.is-warn { border-color: rgba(251, 191, 36, 0.5); color: var(--warn); }
.v3-handoff-status-pill.is-review { border-color: rgba(59, 130, 246, 0.5); color: var(--accent); }
.v3-handoff-btn-row { display: flex; flex-wrap: wrap; gap: 6px; }
.v3-handoff-details { border-top: 1px dashed var(--border); padding-top: 8px; font-size: 12px; color: var(--ink-secondary); }
.v3-handoff-details summary { cursor: pointer; color: var(--ink-muted); user-select: none; }
.v3-handoff-tech-pre { margin: 6px 0 0; padding: 8px 10px; border-radius: var(--radius-xs); background: var(--input-bg); border: 1px solid var(--border); font-family: var(--font-mono); font-size: 11.5px; color: var(--ink-secondary); white-space: pre-wrap; word-break: break-word; overflow-x: auto; }
.v3-handoff-diff-box { border: 1px solid var(--border-strong); border-radius: var(--radius-sm); padding: 12px; background: var(--input-bg); display: flex; flex-direction: column; gap: 8px; }
.v3-handoff-skills-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.v3-handoff-skill-card { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px; background: var(--bg-subtle); display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.v3-handoff-audit-list { display: flex; flex-direction: column; gap: 8px; }
.v3-handoff-audit-row { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 12px; background: var(--bg-subtle); font-size: 12.5px; color: var(--ink-secondary); line-height: 1.5; }
@media (max-width: 980px) {
.v3-handoff-grid, .v3-handoff-skills-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 680px) {
.v3-handoff-wrap { padding: 12px 12px 32px; }
.v3-handoff-form-row { grid-template-columns: minmax(0, 1fr); }
}
.v3-handoff-check-row { display: flex; flex-wrap: wrap; gap: 8px; }
.v3-handoff-check-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: var(--radius-xs); border: 1px solid var(--border-strong); background: var(--input-bg); color: var(--ink); font-size: 12.5px; cursor: pointer; white-space: normal; }
.v3-handoff-check-pill input { margin: 0; accent-color: var(--accent); }
.v3-handoff-wrap .v3-handoff-card-sub, .v3-handoff-wrap .v3-handoff-audit-row, .v3-handoff-wrap .v3-meta-inline, .v3-handoff-wrap .v3-handoff-job-top strong { white-space: normal; overflow-wrap: anywhere; word-break: break-word; overflow: visible; text-overflow: clip; }
@media (max-width: 680px) {
.v3-handoff-card { padding: 12px; }
.v3-handoff-wrap .v3-meta-inline { display: inline-block; max-width: 100%; line-height: 1.45; }
}
@keyframes v3FadeIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
.v3-content > * { animation: v3FadeIn 140ms ease-out; }
.v3-modal-backdrop { transition: opacity 150ms ease; }
.v3-modal-backdrop.open .v3-modal { animation: v3FadeIn 160ms cubic-bezier(.16,1,.3,1); }
.v3-dialog-msg { font-size: 13px; color: var(--text-2); line-height: 1.6; white-space: pre-wrap; margin: 0; }
.v3-btn-danger { background: #dc2626; border-color: #dc2626; color: #fff; }
.v3-btn-danger:hover { background: #b91c1c; border-color: #b91c1c; color: #fff; }

.v3-prod-item { transition: background 100ms ease, color 100ms ease, transform 90ms ease; }
.v3-prod-item:active { transform: scale(0.985); }
.v3-card-del { margin-left: auto; flex-shrink: 0; height: 22px; padding: 0 6px; font-size: 11px; color: var(--ink-muted); opacity: 0.55; transition: opacity 120ms, color 120ms; }
html[data-theme="dark"] .v3-card-del { opacity: 0.72; }
.v3-card:hover .v3-card-del { opacity: 0.78; }
.v3-card-del:hover { opacity: 1 !important; color: #dc2626 !important; }
.v3-card:active { transform: scale(0.992); }

.v3-thumb-fav { position: absolute; top: 8px; right: 8px; z-index: 4; width: 28px; height: 28px; border-radius: 999px; border: 1px solid rgba(255,255,255,.22); background: rgba(15,16,20,.58); backdrop-filter: blur(6px); color: rgba(255,255,255,.85); font-size: 13px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: transform 140ms, background 140ms, color 140ms; }
.v3-thumb-fav:hover { transform: scale(1.08); background: rgba(15,16,20,.82); color: #fff; }
.v3-thumb-fav.active { background: #ff2442; border-color: #ff2442; color: #fff; box-shadow: 0 2px 10px rgba(255,36,66,.4); }
.v3-thumb-stars { position: absolute; top: 8px; left: 8px; z-index: 4; padding: 2px 7px; border-radius: 999px; background: rgba(15,16,20,.74); backdrop-filter: blur(6px); color: #fbbf24; font-size: 11px; font-weight: 700; font-variant-numeric: tabular-nums; border: 1px solid rgba(251,191,36,.35); }
.v3-dock-fav { height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--border); background: transparent; color: var(--ink-secondary); font-size: 12px; font-weight: 500; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; transition: background 120ms, color 120ms, border-color 120ms; }
.v3-dock-fav:hover { background: var(--surface-hover); color: var(--ink); }
.v3-dock-fav.active { background: rgba(255,36,66,.12); border-color: rgba(255,36,66,.45); color: #e11d48; font-weight: 600; }
.v3-dock-stars { display: inline-flex; align-items: center; gap: 1px; }
.v3-dock-star { width: 22px; height: 24px; padding: 0; border: 0; background: transparent; color: var(--border-strong); font-size: 14px; line-height: 1; cursor: pointer; transition: color 120ms, transform 120ms; }
.v3-dock-star:hover { transform: scale(1.15); color: #f59e0b; }
.v3-dock-star.active { color: #f59e0b; }



/* Ready-to-publish (AI Queue) toggles */
.v3-thumb-ready {
  position: absolute; top: 8px; left: 8px; z-index: 4;
  height: 24px; padding: 0 8px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.22); background: rgba(15,23,42,.58); color: #e2e8f0;
  font-size: 11px; font-weight: 600; cursor: pointer; backdrop-filter: blur(8px);
  display: inline-flex; align-items: center; gap: 3px; transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease, opacity 150ms ease;
}
.v3-thumb-ready:hover { background: rgba(16,185,129,.88); color: #fff; border-color: rgba(16,185,129,.9); }
.v3-thumb-ready.active { background: #059669; color: #fff; border-color: #10b981; box-shadow: 0 2px 8px rgba(5,150,105,.38); }
.v3-dock-ready {
  height: 28px; padding: 0 11px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08); color: #e2e8f0;
  font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease, opacity 150ms ease;
}
.v3-dock-ready:hover { background: rgba(16,185,129,.22); border-color: #34d399; color: #fff; }
.v3-dock-ready.active { background: #059669; border-color: #10b981; color: #fff; }
.v3-work-ready-btn.active { background: #059669 !important; border-color: #059669 !important; color: #fff !important; }

.v3-badge-new {
  display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px;
  background: linear-gradient(135deg, #f43f5e, #fb7185); color: #fff;
  font-size: 11px; font-weight: 700; letter-spacing: .02em; line-height: 1.4;
}
.v3-pill-media { background: rgba(59, 130, 246, 0.12); color: var(--accent); border-color: rgba(59, 130, 246, 0.32); font-weight: 600; }
.v3-pill-media.video { background: rgba(236, 72, 153, 0.12); color: var(--err-ink); border-color: rgba(236, 72, 153, 0.32); }
.v3-pill-ready { background: rgba(16, 185, 129, 0.12); color: var(--pass-ink); border-color: rgba(16, 185, 129, 0.32); font-weight: 600; }
.v3-scope-banner {
  display: inline-flex; align-items: center; gap: 8px; padding: 4px 10px; white-space: nowrap; flex-shrink: 0;
  border-radius: 999px; background: var(--accent-soft); border: 1px solid rgba(59, 130, 246, 0.32);
  color: var(--accent); font-size: 12px; font-weight: 600;
}
.v3-scope-banner button {
  border: none; background: #1d4ed8; color: #fff; border-radius: 999px;
  padding: 2px 8px; font-size: 11px; font-weight: 600; cursor: pointer;
}

/* Draggable sidebars & 1-click Immersive Mode */
.v3-works-list, .v3-works-qa, .v3-inspector { position: relative; }
@media (min-width: 800px) { .v3-rail { position: relative; } }
.v3-resizer {
  position: absolute; top: 0; bottom: 0; width: 7px; z-index: 30;
  cursor: col-resize; background: transparent; transition: background .15s;
}
.v3-resizer.right { right: -3px; }
.v3-resizer.left { left: -3px; }
.v3-resizer:hover, .v3-resizer.dragging { background: rgba(59, 130, 246, .48); }
body.v3-is-resizing { cursor: col-resize !important; user-select: none !important; }
body.v3-is-resizing iframe { pointer-events: none !important; }
.v3-app.immersive { grid-template-columns: minmax(0, 1fr) !important; }
.v3-app.immersive .v3-rail { display: none !important; }
.v3-app.immersive .v3-works-layout { grid-template-columns: minmax(0, 1fr) !important; }
.v3-app.immersive .v3-works-list, .v3-app.immersive .v3-works-qa { display: none !important; }
.v3-app.immersive .v3-studio-split { grid-template-columns: minmax(0, 1fr) !important; }
.v3-app.immersive .v3-inspector { display: none !important; }
.v3-app.immersive .v3-device-frame.xhs-split { max-width: 1120px !important; }
.v3-btn-immersive.active { background: #1d4ed8 !important; color: #fff !important; border-color: #1d4ed8 !important; }

/* Smooth prev/next item switcher (video & works) */
.v3-stage-pane { position: relative; }
.v3-stage-nav-arrow {
  position: absolute; top: 50%; transform: translateY(-50%); z-index: 22;
  width: 40px; height: 64px; border-radius: 12px;
  border: 1px solid rgba(255,255,255,.16); background: rgba(15,23,42,.58);
  color: #fff; font-size: 26px; line-height: 1; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  backdrop-filter: blur(8px); opacity: .72; transition: opacity .15s, background .15s, transform .15s;
}
.v3-stage-nav-arrow:hover { opacity: 1; background: rgba(15,23,42,.88); transform: translateY(-50%) scale(1.04); }
.v3-stage-nav-arrow.prev { left: 14px; }
.v3-stage-nav-arrow.next { right: 14px; }
.v3-item-stepper {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 4px; border-radius: 8px; border: 1px solid var(--border);
  background: var(--bg-subtle);
}
.v3-item-stepper .v3-step-pos {
  font-size: 11.5px; color: var(--ink-muted); padding: 0 5px; font-variant-numeric: tabular-nums;
}

/* Zero-black-bar video & crisp Library badges */
.v3-ico { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; vertical-align: -0.15em; }
.v3-ico svg { display: block; }
.v3-app.immersive .v3-video-frame { max-width: min(96vw, 1520px); max-height: calc(100vh - 148px); }
.v3-app.immersive .v3-stage-video { max-height: calc(100vh - 148px) !important; }
.v3-stage-video:fullscreen, .v3-stage-video:-webkit-full-screen { width: 100vw !important; height: 100vh !important; max-width: 100vw !important; max-height: 100vh !important; object-fit: contain !important; background: #000 !important; border-radius: 0 !important; }
.v3-thumb-new {
  position: absolute; top: 8px; left: 8px; z-index: 4;
  padding: 2px 7px; border-radius: 999px;
  background: linear-gradient(135deg, #f43f5e, #e11d48); color: #fff;
  font-size: 11px; font-weight: 700; letter-spacing: .02em;
  box-shadow: 0 2px 8px rgba(225, 29, 72, .38);
}
.v3-thumb-redo {
  position: absolute; top: 8px; left: 46px; z-index: 4;
  padding: 2px 7px; border-radius: 999px;
  background: rgba(217, 119, 6, .92); color: #fff;
  font-size: 11px; font-weight: 600;
}
.v3-thumb-kind {
  position: absolute; left: 8px; bottom: 7px; z-index: 3;
  padding: 2px 6px; border-radius: 4px;
  background: rgba(15, 23, 42, .74); color: #f8fafc;
  font-size: 11px; font-weight: 500;
}
.v3-dock-redo {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px;
  border-radius: 999px; border: 1px solid rgba(217,119,6,.35); background: transparent;
  color: #d97706; font-size: 11.5px; font-weight: 600; cursor: pointer;
}
.v3-dock-redo:hover, .v3-dock-redo.active { background: #d97706; color: #fff; border-color: #d97706; }
.v3-dock-del {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px;
  border-radius: 999px; border: 1px solid rgba(220,38,38,.3); background: transparent;
  color: #dc2626; font-size: 11.5px; font-weight: 600; cursor: pointer;
}
.v3-dock-del:hover { background: #dc2626; color: #fff; border-color: #dc2626; }
/* Calm, editorial Works list items with cover thumbnail */
.v3-work-item {
  flex-direction: row !important; align-items: center !important; gap: 10px !important;
  padding: 8px 10px !important; border-radius: 10px !important;
}
.v3-work-thumb {
  width: 40px; height: 52px; border-radius: 6px; overflow: hidden; flex-shrink: 0;
  background: var(--bg-subtle); border: 1px solid var(--border);
  display: flex; align-items: center; justify-content: center; font-size: 15px;
}
.v3-work-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.v3-work-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.v3-work-meta-quiet {
  display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--ink-muted);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.v3-work-meta-quiet .v3-dot-ok { color: #059669; font-weight: 600; }
.v3-work-meta-quiet .v3-dot-err { color: #dc2626; font-weight: 600; }
.v3-linked-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 9px; border-radius: 8px; border: 1px solid var(--border);
  background: var(--bg-subtle); font-size: 12px; cursor: pointer; transition: border-color .12s;
}
.v3-linked-row:hover { border-color: var(--border-strong); background: var(--surface-hover); }
.v3-qa-disclosure {
  border-top: 1px solid var(--border); padding-top: 8px; margin-top: 4px;
}
.v3-qa-disclosure summary {
  cursor: pointer; font-size: 12px; color: var(--ink-muted); font-weight: 500; user-select: none;
}
.v3-qa-disclosure[open] summary { color: var(--ink); margin-bottom: 8px; }

.v3-thumb-silent {
  position: absolute;
  left: 8px;
  bottom: 8px;
  z-index: 6;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(180, 83, 9, 0.92);
  color: #fff;
  backdrop-filter: blur(6px);
  pointer-events: none;
}
.v3-thumb-comments {
  position: absolute;
  right: 8px;
  bottom: 8px;
  z-index: 6;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(79, 70, 229, 0.92);
  color: #fff;
  backdrop-filter: blur(6px);
  pointer-events: none;
}
.v3-kbd-bar {
  font-size: 11px;
  color: var(--ink-muted);
  text-align: center;
  margin-top: 10px;
  padding: 2px 10px 4px;
  letter-spacing: 0.01em;
  user-select: none;
  opacity: 0.78;
}
.v3-review-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.45;
  margin-bottom: 10px;
}
.v3-review-banner.silent {
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(217, 119, 6, 0.35);
  color: var(--warn-ink);
}
.v3-review-banner.redo {
  background: rgba(239, 68, 68, 0.09);
  border: 1px solid rgba(220, 38, 38, 0.28);
  color: var(--err-ink);
}
.v3-review-card {
  background: var(--surface, #fff);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.v3-review-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.v3-review-stars {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.v3-review-star {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 19px;
  line-height: 1;
  color: #d6d3d1;
  padding: 2px;
  transition: transform 0.1s ease, color 0.12s ease;
}
.v3-review-star:hover { transform: scale(1.15); color: #f59e0b; }
.v3-review-star.active { color: #f59e0b; }
.v3-review-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}
.v3-review-actions .v3-btn.active-fav {
  background: rgba(225, 29, 72, 0.12);
  border-color: rgba(225, 29, 72, 0.4);
  color: var(--err-ink);
  font-weight: 600;
}
.v3-review-actions .v3-btn.active-ready {
  background: rgba(5, 150, 105, 0.12);
  border-color: rgba(5, 150, 105, 0.4);
  color: var(--pass-ink);
  font-weight: 600;
}
.v3-review-actions .v3-btn.active-redo {
  background: rgba(217, 119, 6, 0.12);
  border-color: rgba(217, 119, 6, 0.42);
  color: var(--warn-ink);
  font-weight: 600;
}
.v3-comment-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}
.v3-comment-input {
  width: 100%;
  min-height: 64px;
  resize: vertical;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 12.5px;
  line-height: 1.5;
  background: var(--surface, #fff);
  color: var(--ink);
  font-family: inherit;
  box-sizing: border-box;
}
.v3-comment-input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.14);
}
.v3-comment-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.v3-comment-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--surface, #fff);
  font-size: 12.5px;
  line-height: 1.45;
}
.v3-comment-item.resolved {
  opacity: 0.65;
  background: rgba(16, 185, 129, 0.05);
  border-color: rgba(16, 185, 129, 0.22);
}
.v3-comment-item.resolved .v3-comment-text {
  text-decoration: line-through;
  color: var(--ink-muted);
}
.v3-comment-check {
  width: 18px;
  height: 18px;
  min-width: 18px;
  border-radius: 5px;
  border: 1.5px solid #9ca3af;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: transparent;
  margin-top: 1px;
  padding: 0;
}
.v3-comment-check.checked {
  background: #10b981;
  border-color: #10b981;
  color: #fff;
}
.v3-comment-body { flex: 1; min-width: 0; word-break: break-word; }
.v3-comment-meta { font-size: 11px; color: var(--ink-muted); margin-top: 3px; }
.v3-comment-del {
  border: none;
  background: transparent;
  color: var(--ink-muted);
  cursor: pointer;
  font-size: 12px;
  padding: 0 3px;
  opacity: 0.6;
}
.v3-comment-del:hover { opacity: 1; color: #dc2626; }
.v3-details-box {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 8px 10px;
  margin-bottom: 10px;
  background: rgba(0, 0, 0, 0.015);
}
.v3-details-box > summary {
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-muted);
  user-select: none;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.v3-details-box > summary::-webkit-details-marker { display: none; }
.v3-details-box[open] > summary { color: var(--ink); margin-bottom: 10px; }
.v3-copy-readonly {
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  background: var(--surface, #fff);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 10px;
  max-height: 190px;
  overflow-y: auto;
  color: var(--ink);
  margin: 8px 0;
}

/* Production Kit (BGM / TTS Voices / Brand Assets) */
.v3-kit-subbar { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin:0 0 14px; padding:10px 14px; border-radius:12px; background:var(--surface-2, rgba(0,0,0,.03)); border:1px solid var(--border); }
.v3-kit-pills { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.v3-kit-pill { border:1px solid var(--border); background:var(--surface); color:var(--ink-2); font-size:12px; font-weight:500; padding:5px 11px; border-radius:999px; white-space:nowrap; flex-shrink:0; cursor:pointer; transition:all .15s ease; }
.v3-kit-pill:hover { border-color:var(--ink-3); color:var(--ink); }
.v3-kit-pill.active { background:var(--ink); color:var(--bg); border-color:var(--ink); }
.v3-kit-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(290px, 1fr)); gap:12px; }
.v3-kit-card { content-visibility:auto; contain-intrinsic-size:290px 136px; display:flex; flex-direction:column; gap:10px; padding:14px; border-radius:12px; background:var(--surface); border:1px solid var(--border); transition:border-color .15s ease, transform .15s ease; }
.v3-kit-card:hover { border-color:var(--ink-3); transform:translateY(-1px); }
.v3-kit-card.playing { border-color:#2563eb; box-shadow:0 0 0 2px rgba(37,99,235,.14); }
.v3-kit-head { display:flex; align-items:flex-start; gap:10px; }
.v3-kit-icon { width:40px; height:40px; border-radius:10px; flex:0 0 40px; display:flex; align-items:center; justify-content:center; font-size:18px; background:var(--surface-2, rgba(0,0,0,.04)); border:1px solid var(--border); overflow:hidden; }
.v3-kit-icon img { width:100%; height:100%; object-fit:contain; padding:4px; }
.v3-kit-meta { min-width:0; flex:1; }
.v3-kit-title { font-size:13px; font-weight:600; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.v3-kit-sub { font-size:11.5px; color:var(--ink-3); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.v3-kit-tags { display:flex; gap:5px; flex-wrap:wrap; }
.v3-kit-tag { font-size: 11px; padding:2px 7px; border-radius:6px; background:var(--surface-2, rgba(0,0,0,.05)); color:var(--ink-2); white-space:nowrap; flex-shrink:0; }
.v3-kit-actions { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:auto; padding-top:4px; }
.v3-kit-play { display:inline-flex; align-items:center; gap:6px; padding:5px 12px; white-space:nowrap; flex-shrink:0; border-radius:999px; border:1px solid var(--border); background:var(--surface); color:var(--ink); font-size:12px; font-weight:600; cursor:pointer; text-decoration:none; }
.v3-kit-play.active { background:#2563eb; border-color:#2563eb; color:#fff; }

/* WorkDeck-style Author Attribution Bar & Badges */
.v3-author-subbar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin:-4px 0 12px; padding:6px 10px; border-radius:9px; background:var(--bg-subtle, rgba(0,0,0,.025)); border:1px solid var(--border); }
.v3-author-subbar-label { font-size:11px; font-weight:600; color:var(--ink-muted); margin-right:2px; display:inline-flex; align-items:center; gap:4px; }
.v3-author-chip { display:inline-flex; align-items:center; gap:5px; height:24px; padding:0 9px; border-radius:999px; border:1px solid var(--border); background:var(--surface); color:var(--ink-secondary); font-size:11.5px; font-weight:500; cursor:pointer; transition:background 120ms,color 120ms,border-color 120ms; }
.v3-author-chip:hover { background:var(--surface-hover); color:var(--ink); border-color:var(--border-strong); }
.v3-author-chip.active { background:var(--btn-primary-bg); color:var(--btn-primary-ink); border-color:transparent; font-weight:600; }
.v3-author-chip .v3-count { font-size:11px; opacity:0.78; }
.v3-author-badge { display:inline-flex; align-items:center; gap:4px; padding:1px 6px; border-radius:5px; border:1px solid var(--border); background:var(--bg-subtle, rgba(15,23,42,.04)); color:var(--ink-secondary); font-size:11px; font-weight:600; line-height:1.35; flex-shrink:0; max-width:110px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.v3-author-badge.is-compact { font-size:11px; padding:0 5px; max-width:90px; flex-shrink:0; }
.v3-author-dot { width:6px; height:6px; border-radius:999px; flex-shrink:0; background:#64748b; }
.v3-author-badge.tone-gemini { border-color:rgba(37,99,235,.28); background:rgba(37,99,235,.08); color:#1d4ed8; }
.v3-author-badge.tone-gemini .v3-author-dot { background:#2563eb; }
.v3-author-badge.tone-codex { border-color:rgba(16,185,129,.3); background:rgba(16,185,129,.09); color:#047857; }
.v3-author-badge.tone-codex .v3-author-dot { background:#10b981; }
.v3-author-badge.tone-claude { border-color:rgba(217,119,6,.3); background:rgba(217,119,6,.1); color:#b45309; }
.v3-author-badge.tone-claude .v3-author-dot { background:#d97706; }
.v3-author-badge.tone-cursor { border-color:rgba(124,58,237,.28); background:rgba(124,58,237,.08); color:#6d28d9; }
.v3-author-badge.tone-cursor .v3-author-dot { background:#7c3aed; }
.v3-author-badge.tone-agy { border-color:rgba(225,29,72,.28); background:rgba(225,29,72,.08); color:#be123c; }
.v3-author-badge.tone-agy .v3-author-dot { background:#e11d48; }
.v3-author-badge.tone-grok { border-color:rgba(14,116,144,.3); background:rgba(14,116,144,.09); color:#0e7490; }
.v3-author-badge.tone-grok .v3-author-dot { background:#06b6d4; }
.v3-author-badge.tone-human { border-color:rgba(79,70,229,.28); background:rgba(79,70,229,.08); color:#4338ca; }
.v3-author-badge.tone-human .v3-author-dot { background:#4f46e5; }
[data-theme="dark"] .v3-author-badge.tone-gemini { color:#93c5fd; }
[data-theme="dark"] .v3-author-badge.tone-codex { color:#6ee7b7; }
[data-theme="dark"] .v3-author-badge.tone-claude { color:#fcd34d; }
[data-theme="dark"] .v3-author-badge.tone-cursor { color:#c4b5fd; }
[data-theme="dark"] .v3-author-badge.tone-agy { color:#fda4af; }
[data-theme="dark"] .v3-author-badge.tone-grok { color:#67e8f9; }
[data-theme="dark"] .v3-author-badge.tone-human { color:#a5b4fc; }
.v3-author-quick-pills { display:flex; gap:4px; flex-wrap:wrap; margin-top:4px; }
.v3-author-quick-btn { height:22px; padding:0 7px; border-radius:999px; border:1px solid var(--border); background:var(--surface); color:var(--ink-secondary); font-size:11px; cursor:pointer; }
.v3-author-quick-btn:hover { border-color:var(--border-strong); color:var(--ink); }
.v3-author-quick-btn.active { background:var(--btn-primary-bg); color:var(--btn-primary-ink); border-color:transparent; font-weight:600; }
`;
