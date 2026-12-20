/**
 * Aimake Studio v3.0 — Cinematic Dark Studio Control Room CSS
 * Benchmarked against Frame.io V4 (media cards), Runway (AI command bar + starter kits),
 * Linear (crisp hairlines, tabular numbers, icon-led nav), and Typefully (publish rows).
 * Default: Obsidian Dark Studio; 1-click switchable to Warm Atelier Light via [data-theme="light"].
 */
export const V3_STUDIO_CSS = `
:root {
  --canvas: #0b0d12;
  --surface: #12151c;
  --surface-elevated: #181c26;
  --surface-subtle: #1e2330;
  --ink: #f3f5f8;
  --ink-secondary: #a1a9b8;
  --ink-muted: #6c7486;
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.16);
  --accent: #3b82f6;
  --accent-soft: rgba(59, 130, 246, 0.16);
  --primary-btn-bg: #f3f5f8;
  --primary-btn-ink: #0b0d12;
  --stage-bg: #080a0e;
  --stage-dot: rgba(255, 255, 255, 0.07);
  --shadow-sm: 0 2px 10px rgba(0, 0, 0, 0.32);
  --shadow-md: 0 18px 44px rgba(0, 0, 0, 0.48);
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --rail-w: 232px;
  --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", "Noto Sans SC", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
}

:root[data-theme="light"] {
  --canvas: #f7f6f3;
  --surface: #ffffff;
  --surface-elevated: #ffffff;
  --surface-subtle: #f0eee9;
  --ink: #14161a;
  --ink-secondary: #525866;
  --ink-muted: #868d9c;
  --border: rgba(20, 22, 26, 0.08);
  --border-strong: rgba(20, 22, 26, 0.16);
  --accent: #2563eb;
  --accent-soft: rgba(37, 99, 235, 0.10);
  --primary-btn-bg: #14161a;
  --primary-btn-ink: #ffffff;
  --stage-bg: #eae8e2;
  --stage-dot: rgba(20, 22, 26, 0.09);
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 14px 34px rgba(0, 0, 0, 0.12);
}

* { box-sizing: border-box; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.16) transparent; }
*::-webkit-scrollbar { width: 6px; height: 6px; }
*::-webkit-scrollbar-track { background: transparent; }
*::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.14); border-radius: 999px; }
*::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.24); }
:root[data-theme="light"] * { scrollbar-color: rgba(20,22,26,0.18) transparent; }
:root[data-theme="light"] *::-webkit-scrollbar-thumb { background: rgba(20, 22, 26, 0.16); }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--canvas);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 13.5px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
.tabular { font-variant-numeric: tabular-nums; }
.v3-ico { width: 15px; height: 15px; flex-shrink: 0; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

/* Shell */
.v3-app {
  display: grid;
  grid-template-columns: var(--rail-w) minmax(0, 1fr);
  height: 100vh;
  overflow: hidden;
}

/* Fixed 232px Left Rail (Linear / Frame.io V4 style) */
.v3-rail {
  background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 14px 12px;
  gap: 14px;
  overflow-y: auto;
}
.v3-brand-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 6px 6px;
}
.v3-brand-logo {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 700;
  font-size: 14.5px;
  letter-spacing: -0.02em;
}
.v3-brand-mark {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.35);
}
.v3-version-pill {
  white-space: nowrap;
  flex-shrink: 0;
  font-size: 10.5px;
  font-family: var(--font-mono);
  color: var(--ink-secondary);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  padding: 2px 7px;
  border-radius: 999px;
}

.v3-nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.v3-nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid transparent;
  background: transparent;
  border-radius: var(--radius-sm);
  font-weight: 500;
  color: var(--ink-secondary);
  transition: background 140ms var(--ease-out), color 140ms var(--ease-out), border-color 140ms;
}
.v3-nav-btn-left {
  display: flex;
  align-items: center;
  gap: 9px;
}
.v3-nav-btn:hover { background: var(--surface-elevated); color: var(--ink); }
.v3-nav-btn.active {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}
.v3-count {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--ink-muted);
}
.v3-nav-btn.active .v3-count { color: var(--ink-secondary); }

.v3-rail-section-title {
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--ink-muted);
  padding: 0 8px 4px;
}
.v3-product-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.v3-prod-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 9px;
  border: 0;
  background: transparent;
  border-radius: var(--radius-sm);
  text-align: left;
  color: var(--ink-secondary);
  transition: background 120ms, color 120ms;
}
.v3-prod-item:hover { background: var(--surface-elevated); color: var(--ink); }
.v3-prod-item.active {
  background: var(--surface-subtle);
  color: var(--ink);
  font-weight: 600;
}
.v3-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.06);
}
.v3-prod-name {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 13px;
}

.v3-rail-footer {
  border-top: 1px solid var(--border);
  padding-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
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
.v3-topbar {
  height: 56px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 22px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.v3-topbar-left, .v3-topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.v3-page-title {
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.015em;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Buttons */
.v3-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface-elevated);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  text-decoration: none;
  transition: background 120ms, border-color 120ms, transform 100ms;
}
.v3-btn:hover { background: var(--surface-subtle); border-color: rgba(255, 255, 255, 0.24); }
.v3-btn:active { transform: scale(0.98); }
.v3-btn-primary {
  background: var(--primary-btn-bg);
  color: var(--primary-btn-ink);
  border-color: transparent;
  font-weight: 600;
}
.v3-btn-primary:hover { opacity: 0.92; background: var(--primary-btn-bg); }
.v3-btn-accent {
  background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
  color: #ffffff;
  border-color: transparent;
  font-weight: 600;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.32);
}
.v3-btn-accent:hover { filter: brightness(1.08); }
.v3-btn-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--ink-secondary);
}
.v3-btn-ghost:hover { background: var(--surface-elevated); color: var(--ink); }

/* Content Viewport */
.v3-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 24px 36px;
}

/* Runway / Raycast AI Command Omnibox */
.v3-omnibox-wrap {
  background: linear-gradient(180deg, var(--surface-elevated) 0%, var(--surface) 100%);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  padding: 14px 16px;
  box-shadow: var(--shadow-sm), 0 0 0 1px rgba(59, 130, 246, 0.08);
  margin-bottom: 18px;
}
.v3-omnibox-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.v3-omnibox-spark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--accent-soft);
  color: #60a5fa;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.v3-omnibox-input {
  flex: 1;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 14px;
  padding: 4px 2px;
  color: var(--ink);
}
.v3-omnibox-input::placeholder { color: var(--ink-muted); }
.v3-kbd {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--ink-muted);
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  padding: 2px 6px;
  border-radius: 6px;
}
.v3-recipes {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
.v3-recipe-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-secondary);
  font-size: 12px;
  transition: border-color 120ms, color 120ms, background 120ms;
}
.v3-recipe-chip:hover {
  border-color: var(--accent);
  color: var(--ink);
  background: var(--accent-soft);
}

/* Smart Confirm 4-Column Bar */
.v3-smart-confirm {
  margin-top: 12px;
  padding: 14px 16px;
  background: var(--canvas);
  border: 1px solid rgba(59, 130, 246, 0.32);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  width: 100%;
}
.v3-smart-grid {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.v3-smart-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.v3-agent-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* Filters */
.v3-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.v3-pills {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 3px;
  border-radius: 10px;
}
.v3-pill {
  padding: 5px 11px;
  border-radius: 7px;
  border: 0;
  background: transparent;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-secondary);
  transition: background 120ms, color 120ms;
}
.v3-pill:hover { color: var(--ink); }
.v3-pill.active {
  background: var(--surface-subtle);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}
.v3-input, .v3-select, .v3-textarea {
  width: 100%;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 7px 10px;
  background: var(--surface);
  color: var(--ink);
  font-size: 13px;
  outline: none;
}
.v3-input:focus, .v3-select:focus, .v3-textarea:focus {
  border-color: var(--accent);
}

/* Frame.io V4 Media Grid */
.v3-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0 12px;
}
.v3-section-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-muted);
}
.v3-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(264px, 1fr));
  gap: 16px;
}
.v3-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 150ms var(--ease-out), border-color 150ms, box-shadow 150ms;
}
.v3-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}
.v3-card-media {
  position: relative;
  aspect-ratio: 16 / 10;
  background: #0d1017;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.v3-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.v3-play-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.58) 100%);
  display: grid;
  place-items: center;
  opacity: 0.85;
  transition: opacity 150ms;
}
.v3-card:hover .v3-play-overlay { opacity: 1; }
.v3-play-circle {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  background: rgba(18, 21, 28, 0.72);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #fff;
  display: grid;
  place-items: center;
}
.v3-card-media.deck-thumb {
  background: linear-gradient(145deg, #1b202e 0%, #11141d 100%);
  color: #f3f5f8;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  padding: 14px 16px;
}
:root[data-theme="light"] .v3-card-media.deck-thumb {
  background: linear-gradient(145deg, #fafaf8 0%, #efede7 100%);
  color: #14161a;
}
.v3-card-media.voiceover {
  background: linear-gradient(135deg, #151924 0%, #10131b 100%);
  flex-direction: column;
  gap: 10px;
  padding: 16px;
}
:root[data-theme="light"] .v3-card-media.voiceover {
  background: linear-gradient(135deg, #f3f2ee 0%, #e9e7e0 100%);
}
.v3-media-badge-tl {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(11, 13, 18, 0.74);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #e2e8f0;
  font-size: 10.5px;
  font-family: var(--font-mono);
  padding: 2px 7px;
  border-radius: 6px;
}
.v3-media-badge-br {
  position: absolute;
  right: 8px;
  bottom: 8px;
  background: rgba(11, 13, 18, 0.80);
  backdrop-filter: blur(6px);
  color: #f8fafc;
  font-size: 11px;
  font-family: var(--font-mono);
  padding: 2px 7px;
  border-radius: 6px;
}
.v3-wave-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 34px;
}
.v3-wave-bar {
  width: 3px;
  border-radius: 3px;
  background: var(--accent);
  opacity: 0.65;
}
.v3-wave-bar.playing { opacity: 1; animation: v3Wave 0.6s infinite alternate; }
@keyframes v3Wave { from { transform: scaleY(0.5); } to { transform: scaleY(1.25); } }

.v3-card-body {
  padding: 12px 14px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.v3-card-title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.38;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.v3-card-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.v3-card-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.v3-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--surface-subtle);
  border: 1px solid var(--border);
  color: var(--ink-secondary);
}
.v3-status-pill {
  white-space: nowrap;
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
}
.v3-status-pill.published { background: rgba(16, 185, 129, 0.15); color: #34d399; }
.v3-status-pill.review { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.v3-status-pill.draft { background: var(--surface-subtle); color: var(--ink-muted); }

/* Studio Split View (Figma / Frame.io V4 Stage + Floating Dock + Sleek Inspector) */
.v3-studio-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 348px;
  gap: 18px;
  height: calc(100vh - 96px);
  min-height: 540px;
}
.v3-stage-pane {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  min-height: 0;
}
.v3-deck-stage {
  position: relative;
  flex: 1;
  min-height: 480px;
  background-color: var(--stage-bg);
  background-image: radial-gradient(var(--stage-dot) 1px, transparent 1px);
  background-size: 20px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.v3-deck-iframe-wrap {
  position: relative;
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
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.52);
  border-radius: 12px;
}
.v3-floating-dock {
  white-space: nowrap;
  position: absolute;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(18, 21, 28, 0.86);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  z-index: 20;
}
.v3-dock-sep {
  width: 1px;
  height: 18px;
  background: rgba(255, 255, 255, 0.14);
  margin: 0 2px;
}
.v3-dock-btn {
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
  text-decoration: none;
  transition: background 120ms, color 120ms;
}
.v3-dock-btn:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }

.v3-video-frame {
  flex: 1;
  background: #07080b;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360px;
}
.v3-video-frame video {
  max-width: 100%;
  max-height: 100%;
  display: block;
}
.v3-player-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

/* Right Inspector */
.v3-inspector {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.v3-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 6px;
  border-bottom: 1px solid var(--border);
  background: var(--canvas);
}
.v3-tab {
  border: 0;
  background: transparent;
  padding: 7px 6px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-muted);
}
.v3-tab.active {
  background: var(--surface-elevated);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}
.v3-inspector-body {
  padding: 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}
.v3-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.v3-field label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--ink-secondary);
}
.v3-copy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* Publish Hub (Linear / Typefully Rows + KPI Strip) */
.v3-kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.v3-kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.v3-kpi-label { font-size: 12px; color: var(--ink-muted); font-weight: 500; }
.v3-kpi-val { font-size: 26px; font-weight: 700; letter-spacing: -0.025em; font-variant-numeric: tabular-nums; color: var(--ink); }
.v3-kpi-sub { font-size: 11.5px; color: var(--ink-secondary); }

.v3-publish-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.v3-publish-row {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  transition: border-color 140ms, background 140ms;
}
.v3-publish-row:hover {
  border-color: var(--border-strong);
  background: var(--surface-elevated);
}
.v3-pub-thumb {
  width: 76px;
  height: 50px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--surface-subtle);
  display: grid;
  place-items: center;
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--ink-muted);
}
.v3-pub-thumb img { width: 100%; height: 100%; object-fit: cover; }
.v3-pub-channels {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.v3-ch-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--canvas);
  font-size: 11.5px;
  color: var(--ink-secondary);
}
.v3-ch-chip.ready {
  border-color: rgba(16, 185, 129, 0.35);
  color: #34d399;
}

/* Modal & Safe Toast */
.v3-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  z-index: 900;
}
.v3-modal-backdrop[hidden] { display: none; }
.v3-modal {
  width: min(520px, 92vw);
  background: var(--surface-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.v3-toast {
  position: fixed;
  right: 22px;
  bottom: 22px;
  background: var(--primary-btn-bg);
  color: var(--primary-btn-ink);
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 600;
  box-shadow: var(--shadow-md);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
  z-index: 1000;
}
.v3-toast.show { opacity: 1; transform: translateY(0); }

@media (max-width: 980px) {
  .v3-studio-split { grid-template-columns: 1fr; height: auto; }
  .v3-smart-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .v3-kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`;
