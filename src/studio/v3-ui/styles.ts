/**
 * Aimake Studio v3.2 — Quiet Craft Studio Design System
 * Inherits Aimake Calm UI neutral tokens (calm-ui/theme.ts) and benchmarks
 * Frame.io V4 (frameless media cards), Figma (flush monochrome chrome),
 * and Linear (hairline ruled rows, zero box-in-box clutter, zero neon gradients).
 */
export const V3_STUDIO_CSS = `
:root {
  color-scheme: dark;
  --canvas: #151619;
  --rail-bg: #191a1e;
  --surface: #1e2025;
  --surface-hover: rgba(255, 255, 255, 0.055);
  --surface-active: rgba(255, 255, 255, 0.095);
  --input-bg: #18191d;
  --stage-bg: #121316;
  --stage-dot: rgba(255, 255, 255, 0.045);
  --ink: #f3f2ef;
  --ink-secondary: #a8a7a3;
  --ink-muted: #6f6e6a;
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --btn-primary-bg: #f3f2ef;
  --btn-primary-ink: #151619;
  --live: #4ade80;
  --warn: #fbbf24;
  --radius-xs: 5px;
  --radius-sm: 7px;
  --radius-md: 10px;
  --rail-w: 216px;
  --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", "Hiragino Sans GB", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
}

:root[data-theme="light"] {
  color-scheme: light;
  --canvas: #f6f6f4;
  --rail-bg: #ffffff;
  --surface: #ffffff;
  --surface-hover: rgba(20, 22, 26, 0.045);
  --surface-active: rgba(20, 22, 26, 0.08);
  --input-bg: #f3f3f0;
  --stage-bg: #ecebe7;
  --stage-dot: rgba(20, 22, 26, 0.07);
  --ink: #18191c;
  --ink-secondary: #5c5e63;
  --ink-muted: #8b8d93;
  --border: rgba(20, 22, 26, 0.08);
  --border-strong: rgba(20, 22, 26, 0.16);
  --btn-primary-bg: #18191c;
  --btn-primary-ink: #ffffff;
  --live: #16a34a;
  --warn: #d97706;
}

* { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(128,128,128,0.22) transparent; }
*::-webkit-scrollbar { width: 5px; height: 5px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: rgba(128, 128, 128, 0.24); border-radius: 999px; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--canvas);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
.tabular { font-variant-numeric: tabular-nums; }
.v3-ico {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* App Shell */
.v3-app {
  display: grid;
  grid-template-columns: var(--rail-w) minmax(0, 1fr);
  height: 100vh;
  overflow: hidden;
}

/* Flush Left Rail (Figma / Linear style: no boxes, quiet typography) */
.v3-rail {
  background: var(--rail-bg);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 12px 10px;
  gap: 14px;
  overflow: hidden;
}
.v3-brand-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px 4px;
}
.v3-brand-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13.5px;
  letter-spacing: -0.015em;
}
.v3-brand-svg {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  flex-shrink: 0;
}
.v3-ver {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--ink-muted);
}

.v3-nav {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.v3-nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 30px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  border-radius: var(--radius-xs);
  font-weight: 500;
  font-size: 13px;
  color: var(--ink-secondary);
  transition: background 100ms, color 100ms;
}
.v3-nav-btn-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
.v3-nav-btn:hover { background: var(--surface-hover); color: var(--ink); }
.v3-nav-btn.active { background: var(--surface-active); color: var(--ink); }
.v3-count {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--ink-muted);
}

.v3-rail-section-title {
  font-size: 11px;
  font-weight: 500;
  color: var(--ink-muted);
  padding: 0 8px 6px;
}
.v3-product-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.v3-prod-item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  border-radius: var(--radius-xs);
  text-align: left;
  color: var(--ink-secondary);
  font-size: 12.5px;
  transition: background 100ms, color 100ms;
}
.v3-prod-item:hover { background: var(--surface-hover); color: var(--ink); }
.v3-prod-item.active { background: var(--surface-active); color: var(--ink); font-weight: 500; }
.v3-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
}
.v3-prod-name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.v3-rail-footer {
  border-top: 1px solid var(--border);
  padding-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* Main Column */
.v3-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  overflow: hidden;
  background: var(--canvas);
}

/* Quiet 48px Topbar (flush hairline, no heavy elevation) */
.v3-topbar {
  height: 48px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 20px;
  background: var(--rail-bg);
  border-bottom: 1px solid var(--border);
}
.v3-topbar-left, .v3-topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.v3-page-title {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v3-meta-inline {
  font-size: 12px;
  color: var(--ink-muted);
  white-space: nowrap;
}

/* Monochrome Quiet Buttons */
.v3-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  background: transparent;
  color: var(--ink);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  text-decoration: none;
  transition: background 100ms, border-color 100ms;
}
.v3-btn:hover { background: var(--surface-hover); }
.v3-btn-primary {
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
  border-color: transparent;
  font-weight: 600;
}
.v3-btn-primary:hover { opacity: 0.88; background: var(--btn-primary-bg); }
.v3-btn-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--ink-secondary);
}
.v3-btn-ghost:hover { background: var(--surface-hover); color: var(--ink); }

/* Content Viewport */
.v3-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 24px 36px;
}
.v3-content.flush {
  padding: 0;
  overflow: hidden;
}

/* Quiet Command Bar (Linear / Raycast style — NO giant card, NO glow) */
.v3-command-section {
  margin-bottom: 18px;
}
.v3-command-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 6px 0 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition: border-color 120ms;
}
.v3-command-bar:focus-within {
  border-color: var(--border-strong);
}
.v3-omnibox-input {
  flex: 1;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 13px;
  color: var(--ink);
}
.v3-omnibox-input::placeholder { color: var(--ink-muted); }

.v3-quick-links {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 8px;
  padding: 0 2px;
  font-size: 12px;
  color: var(--ink-muted);
  flex-wrap: wrap;
}
.v3-quick-link {
  border: 0;
  background: transparent;
  padding: 0;
  color: var(--ink-secondary);
  font-size: 12px;
  transition: color 100ms;
}
.v3-quick-link:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }

/* Smart Confirm Inline Strip */
.v3-smart-confirm {
  margin-top: 10px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.v3-smart-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.v3-smart-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* Filter Bar (Clean underline tabs + quiet search, zero pill-boxes) */
.v3-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 18px;
  padding-bottom: 0;
}
.v3-tabs-inline {
  display: flex;
  align-items: center;
  gap: 18px;
}
.v3-tab-line {
  position: relative;
  border: 0;
  background: transparent;
  padding: 8px 0 10px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-muted);
  transition: color 100ms;
}
.v3-tab-line:hover { color: var(--ink-secondary); }
.v3-tab-line.active { color: var(--ink); }
.v3-tab-line.active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1.5px;
  background: var(--ink);
}
.v3-toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 6px;
}
.v3-search-input {
  width: 196px;
  height: 28px;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  padding: 0 9px;
  background: var(--input-bg);
  color: var(--ink);
  font-size: 12px;
  outline: none;
}
.v3-search-input:focus { border-color: var(--border-strong); }

.v3-input, .v3-select, .v3-textarea {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  padding: 6px 9px;
  background: var(--input-bg);
  color: var(--ink);
  font-size: 12.5px;
  outline: none;
}
.v3-input:focus, .v3-select:focus, .v3-textarea:focus { border-color: var(--border-strong); }

/* Frame.io V4 Frameless Media Grid (Artwork is hero, zero card borders, zero tag soup) */
.v3-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));
  gap: 20px 16px;
}
.v3-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  min-width: 0;
}
.v3-card-thumb {
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--border);
  transition: border-color 140ms, transform 140ms;
}
.v3-card:hover .v3-card-thumb {
  border-color: var(--border-strong);
}
.v3-card-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.v3-thumb-hover {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.28);
  display: grid;
  place-items: center;
  opacity: 0;
  transition: opacity 140ms;
}
.v3-card:hover .v3-thumb-hover { opacity: 1; }
.v3-play-pill {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: rgba(20, 22, 26, 0.82);
  color: #fff;
  display: grid;
  place-items: center;
}
.v3-duration-chip {
  position: absolute;
  right: 7px;
  bottom: 7px;
  background: rgba(14, 15, 18, 0.78);
  color: #f3f2ef;
  font-size: 10.5px;
  font-family: var(--font-mono);
  padding: 1px 6px;
  border-radius: 4px;
}

/* Crisp Miniature Editorial Preview for Deck Cards */
.v3-deck-mini {
  width: 100%;
  height: 100%;
  background: #faf9f6;
  color: #18191c;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
}
.v3-deck-mini-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 9.5px;
  font-family: var(--font-mono);
  color: #6f6e6a;
  letter-spacing: 0.04em;
}
.v3-deck-mini-title {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: #141518;
  margin: 4px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.v3-deck-mini-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.v3-deck-mini-cell {
  background: #ffffff;
  border: 1px solid rgba(20, 22, 26, 0.09);
  border-radius: 4px;
  padding: 4px 6px;
  font-size: 9.5px;
  color: #5c5e63;
}
.v3-deck-mini-cell strong {
  display: block;
  font-size: 11px;
  color: #18191c;
}

/* Voiceover Card */
.v3-vo-thumb {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px;
}
.v3-wave-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 28px;
}
.v3-wave-bar {
  width: 2.5px;
  border-radius: 2px;
  opacity: 0.7;
}
.v3-wave-bar.playing { opacity: 1; animation: v3Wave 0.6s infinite alternate; }
@keyframes v3Wave { from { transform: scaleY(0.5); } to { transform: scaleY(1.25); } }

.v3-card-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0 2px;
}
.v3-card-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v3-card-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v3-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
  flex-shrink: 0;
}
.v3-status-dot.published { background: var(--live); }
.v3-status-dot.review { background: var(--warn); }
.v3-status-dot.draft { background: var(--ink-muted); }

/* Flush Figma-Style Studio Split View (Zero floating gaps) */
.v3-studio-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 316px;
  height: calc(100vh - 48px);
  overflow: hidden;
}
.v3-stage-pane {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background-color: var(--stage-bg);
  background-image: radial-gradient(var(--stage-dot) 1px, transparent 1px);
  background-size: 20px 20px;
}
.v3-deck-iframe-wrap {
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.v3-deck-iframe {
  position: absolute;
  left: 50%;
  top: 47%;
  border: 0;
  background: #ffffff;
  transform-origin: center center;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.36);
  border-radius: 6px;
}
.v3-floating-dock {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px 6px;
  border-radius: 999px;
  background: rgba(25, 26, 30, 0.92);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36);
  white-space: nowrap;
  z-index: 20;
}
.v3-dock-sep {
  width: 1px;
  height: 14px;
  background: rgba(255, 255, 255, 0.14);
  margin: 0 4px;
  flex-shrink: 0;
}
.v3-dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: #e5e5e2;
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  text-decoration: none;
}
.v3-dock-btn:hover { background: rgba(255, 255, 255, 0.10); color: #ffffff; }
.v3-dock-counter {
  font-size: 11px;
  font-family: var(--font-mono);
  color: #a8a7a3;
  padding: 0 6px;
  white-space: nowrap;
}

.v3-video-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  gap: 14px;
}
.v3-video-stage video {
  max-width: 100%;
  max-height: calc(100vh - 180px);
  border-radius: var(--radius-md);
  background: #000;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
}

/* Flush Right Inspector */
.v3-inspector {
  background: var(--rail-bg);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.v3-inspector-tabs {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border);
}
.v3-inspector-body {
  padding: 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
}
.v3-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.v3-field label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ink-secondary);
}

/* Segmented Channel Switcher (One spacious copy editor at a time!) */
.v3-seg {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--input-bg);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 2px;
  gap: 2px;
}
.v3-seg-btn {
  height: 26px;
  border: 0;
  background: transparent;
  border-radius: 5px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ink-muted);
}
.v3-seg-btn.active {
  background: var(--surface-active);
  color: var(--ink);
}

/* Publish Hub — Linear Quiet Ruled Table (Zero giant KPI boxes, zero tag soup) */
.v3-summary-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 0 14px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}
.v3-stat-inline {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.v3-stat-num {
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.v3-stat-lbl {
  font-size: 12px;
  color: var(--ink-muted);
}

.v3-table-list {
  display: flex;
  flex-direction: column;
}
.v3-pub-row {
  display: grid;
  grid-template-columns: 60px minmax(0, 1fr) 210px auto;
  align-items: center;
  gap: 14px;
  padding: 10px 8px;
  border-bottom: 1px solid var(--border);
  border-radius: var(--radius-xs);
  cursor: pointer;
  transition: background 100ms;
}
.v3-pub-row:hover {
  background: var(--surface-hover);
}
.v3-pub-thumb {
  width: 60px;
  height: 38px;
  border-radius: 5px;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  color: var(--ink-muted);
}
.v3-pub-thumb img { width: 100%; height: 100%; object-fit: cover; }
.v3-pub-ch-list {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 11.5px;
  color: var(--ink-muted);
  white-space: nowrap;
}
.v3-ch-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.v3-ch-item.ready { color: var(--ink-secondary); }
.v3-ch-item.ready .v3-ch-dot { background: var(--live); }
.v3-ch-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--border-strong);
}

/* Modal & Toast */
.v3-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.56);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  z-index: 900;
}
.v3-modal-backdrop[hidden] { display: none; }
.v3-modal {
  width: min(480px, 92vw);
  background: var(--rail-bg);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.v3-toast {
  position: fixed;
  right: 20px;
  bottom: 20px;
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
  padding: 8px 13px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 500;
  opacity: 0;
  transform: translateY(6px);
  pointer-events: none;
  transition: opacity 150ms, transform 150ms;
  z-index: 1000;
}
.v3-toast.show { opacity: 1; transform: translateY(0); }

@media (max-width: 960px) {
  .v3-studio-split { grid-template-columns: 1fr; height: auto; }
  .v3-pub-row { grid-template-columns: 56px minmax(0, 1fr) auto; }
  .v3-pub-ch-list { display: none; }
}
`;
