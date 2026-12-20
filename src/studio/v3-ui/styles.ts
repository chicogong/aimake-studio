export const V3_STUDIO_STYLES = `
:root {
  --bg: #fafaf9;
  --surface: #ffffff;
  --surface-subtle: #f5f5f4;
  --ink: #18181b;
  --ink-secondary: #52525b;
  --ink-muted: #71717a;
  --border: rgba(24, 24, 27, 0.08);
  --border-strong: rgba(24, 24, 27, 0.14);
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(24, 24, 27, 0.05);
  --shadow-md: 0 10px 30px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(24, 24, 27, 0.06);
  --accent: #18181b;
  --accent-ink: #ffffff;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Noto Sans SC", sans-serif;
  --font-mono: "SF Mono", "JetBrains Mono", ui-monospace, monospace;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.tabular { font-variant-numeric: tabular-nums; }

.v3-app {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  height: 100vh;
  width: 100vw;
  overflow: hidden;
}

/* Fixed Left Rail - Never Collapses */
.v3-rail {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--surface);
  border-right: 1px solid var(--border);
  padding: 14px 12px;
  gap: 14px;
  overflow: hidden;
}
.v3-brand-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px;
}
.v3-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.v3-logo-mark {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--ink);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}
.v3-badge-v3 {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-muted);
  background: var(--surface-subtle);
  padding: 1px 6px;
  border-radius: 999px;
}

.v3-product-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.v3-product-picker label {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-muted);
  padding: 0 6px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.v3-select, .v3-input, .v3-textarea {
  width: 100%;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: 13px;
  padding: 7px 10px;
  transition: border-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out);
}
.v3-select:focus, .v3-input:focus, .v3-textarea:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.08);
}

.v3-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.v3-nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: left;
  transition: background 140ms var(--ease-out), color 140ms var(--ease-out);
}
.v3-nav-btn:hover { background: var(--surface-subtle); color: var(--ink); }
.v3-nav-btn.active {
  background: var(--ink);
  color: #fff;
}
.v3-nav-btn .v3-count {
  font-size: 11px;
  opacity: 0.7;
  font-variant-numeric: tabular-nums;
}

.v3-rail-products {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
  border-top: 1px solid var(--border);
}
.v3-rail-section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-muted);
  padding: 4px 8px;
}
.v3-prod-item {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  font: inherit;
  font-size: 12.5px;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;
  text-align: left;
}
.v3-prod-item:hover { background: var(--surface-subtle); color: var(--ink); }
.v3-prod-item.active { background: var(--surface-subtle); color: var(--ink); font-weight: 600; }
.v3-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}
.v3-prod-name {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.v3-rail-footer {
  padding-top: 8px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Main Stage Column */
.v3-main {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow: hidden;
}
.v3-topbar {
  height: 54px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 22px;
  background: rgba(250, 250, 249, 0.85);
  backdrop-filter: blur(12px);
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
  font-weight: 600;
  letter-spacing: -0.015em;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.v3-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  white-space: nowrap;
  transition: transform 120ms var(--ease-out), background 140ms var(--ease-out), box-shadow 140ms var(--ease-out);
}
.v3-btn:hover { background: var(--surface-subtle); }
.v3-btn:active { transform: scale(0.98); }
.v3-btn-primary {
  background: var(--ink);
  color: #fff;
  border-color: var(--ink);
}
.v3-btn-primary:hover { background: #27272a; }
.v3-btn-ghost { border-color: transparent; background: transparent; color: var(--ink-secondary); }
.v3-btn-ghost:hover { background: var(--surface-subtle); color: var(--ink); }

.v3-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 24px 36px;
}

/* Omnibox & Smart Confirm */
.v3-omnibox-wrap {
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 14px 16px;
  margin-bottom: 18px;
}
.v3-omnibox-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.v3-omnibox-input {
  flex: 1;
  border: 0;
  outline: none;
  font: inherit;
  font-size: 14px;
  background: transparent;
  color: var(--ink);
  padding: 4px 2px;
}
.v3-smart-confirm {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.v3-smart-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
}

/* Filters */
.v3-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.v3-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.v3-pill {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
}
.v3-pill.active {
  background: var(--ink);
  color: #fff;
  border-color: var(--ink);
}

/* Asset Grid */
.v3-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(268px, 1fr));
  gap: 14px;
}
.v3-card {
  background: var(--surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: transform 160ms var(--ease-out), box-shadow 160ms var(--ease-out);
}
.v3-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
.v3-card-media {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #141417;
  color: #e4e4e7;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.v3-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.v3-card-media.voiceover {
  background: linear-gradient(135deg, #f4f4f5, #e4e4e7);
  color: var(--ink);
  aspect-ratio: 16 / 7;
  padding: 14px;
  flex-direction: column;
  gap: 10px;
}
.v3-media-badge-tl {
  position: absolute;
  top: 8px;
  left: 8px;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(24, 24, 27, 0.72);
  color: #fff;
  backdrop-filter: blur(6px);
}
.v3-media-badge-br {
  position: absolute;
  bottom: 8px;
  right: 8px;
  font-size: 11px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(24, 24, 27, 0.78);
  color: #fff;
}
.v3-card-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.v3-card-title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
  font-size: 11.5px;
  color: var(--ink-secondary);
  background: var(--surface-subtle);
  padding: 2px 7px;
  border-radius: 6px;
}

/* Waveform bars */
.v3-wave-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 32px;
  width: 100%;
  justify-content: center;
}
.v3-wave-bar {
  width: 3px;
  border-radius: 3px;
  background: var(--ink);
  opacity: 0.35;
}
.v3-wave-bar.playing { opacity: 0.9; }

/* Studio Detail View */
.v3-studio-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 18px;
  height: 100%;
  min-height: 0;
}
.v3-stage-pane {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
}
.v3-video-frame {
  background: #09090b;
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 360px;
  max-height: 64vh;
  box-shadow: var(--shadow-md);
}
.v3-video-frame video {
  width: 100%;
  height: 100%;
  max-height: 64vh;
  object-fit: contain;
}
.v3-player-bar {
  background: var(--surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.v3-inspector {
  background: var(--surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}
.v3-tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  padding: 6px;
  gap: 4px;
}
.v3-tab {
  flex: 1;
  border: 0;
  background: transparent;
  color: var(--ink-secondary);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  padding: 7px 8px;
  border-radius: 8px;
  cursor: pointer;
}
.v3-tab.active { background: var(--surface-subtle); color: var(--ink); font-weight: 600; }
.v3-inspector-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.v3-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.v3-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-secondary);
}

/* Modal & Safe Toast */
.v3-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(24, 24, 27, 0.35);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  z-index: 900;
}
.v3-modal-backdrop[hidden] { display: none; }
.v3-modal {
  width: min(520px, 92vw);
  background: var(--surface);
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
  background: var(--ink);
  color: #fff;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 500;
  box-shadow: var(--shadow-md);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
  z-index: 1000;
}
.v3-toast.show { opacity: 1; transform: translateY(0); }


/* M3 Smart Confirm & Deck Stage */
.v3-smart-confirm {
  margin-top: 12px;
  padding: 14px 16px;
  background: var(--canvas);
  border: 1px solid var(--border);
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
.v3-deck-stage {
  background: #ecebe6;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 540px;
}
.v3-deck-iframe-wrap {
  position: relative;
  width: 100%;
  height: 560px;
  overflow: hidden;
}
.v3-deck-iframe {
  position: absolute;
  left: 50%;
  top: 50%;
  border: 0;
  background: #ffffff;
  transform-origin: center center;
  box-shadow: 0 18px 42px rgba(24, 24, 27, 0.16);
  border-radius: 12px;
}
.v3-card-media.deck-thumb {
  background: linear-gradient(145deg, #fafaf9 0%, #f1f0ec 100%);
  color: var(--ink);
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  padding: 14px 16px;
}
.v3-copy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.v3-publish-snippet {
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink-secondary);
  background: var(--canvas);
  border-radius: 8px;
  padding: 8px 10px;
  white-space: pre-wrap;
  max-height: 74px;
  overflow: hidden;
}


/* M4 Publish Analytics KPI Strip */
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
.v3-kpi-label {
  font-size: 12px;
  color: var(--ink-muted);
  font-weight: 500;
}
.v3-kpi-val {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.v3-kpi-sub {
  font-size: 11.5px;
  color: var(--ink-secondary);
}
@media (max-width: 820px) {
  .v3-kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 980px) {
  .v3-studio-split { grid-template-columns: 1fr; }
}
`;
