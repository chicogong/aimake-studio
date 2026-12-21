import { WORKSPACE_INTERACTION_CSS, WORKSPACE_THEME_CSS } from '../../studio/calm-ui/theme.js';

export function buildPlaygroundStyles(): string {
  return `
    ${WORKSPACE_THEME_CSS}
    :root {
      --topbar-height: 52px;
      --workbar-height: 44px;
      --stage-bg: #f4f4f1;
      --chrome-bg: #fafaf9;
      --sidebar-bg: #ffffff;
      --surface: #ffffff;
      --surface-subtle: #f1f1ee;
      --surface-hover: rgba(24, 24, 27, 0.05);
      --border: rgba(24, 24, 27, 0.08);
      --border-strong: rgba(24, 24, 27, 0.16);
      --ink: #18181b;
      --ink-secondary: #52525b;
      --ink-muted: #71717a;
      --accent: #18181b;
      --accent-hover: #27272a;
    }
    :root[data-theme="dark"] {
      --stage-bg: #141416;
      --chrome-bg: #18181b;
      --sidebar-bg: #1c1c20;
      --surface: #222226;
      --surface-subtle: #27272c;
      --surface-hover: rgba(255, 255, 255, 0.07);
      --border: rgba(255, 255, 255, 0.09);
      --border-strong: rgba(255, 255, 255, 0.18);
      --ink: #f4f4f5;
      --ink-secondary: #a1a1aa;
      --ink-muted: #71717a;
      --accent: #fafaf9;
      --accent-hover: #ffffff;
    }
    @media (prefers-color-scheme: dark) {
      :root[data-theme="system"] {
        --stage-bg: #141416;
        --chrome-bg: #18181b;
        --sidebar-bg: #1c1c20;
        --surface: #222226;
        --surface-subtle: #27272c;
        --surface-hover: rgba(255, 255, 255, 0.07);
        --border: rgba(255, 255, 255, 0.09);
        --border-strong: rgba(255, 255, 255, 0.18);
        --ink: #f4f4f5;
        --ink-secondary: #a1a1aa;
        --ink-muted: #71717a;
        --accent: #fafaf9;
        --accent-hover: #ffffff;
      }
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; height: 100%;
      background: var(--stage-bg); color: var(--ink);
      font-family: var(--font-sans); font-size: var(--text-body); line-height: 1.45;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    button, input, select, textarea {
      font-family: inherit; color: inherit;
    }
    .ic, .lucide-icon {
      width: 14px; height: 14px;
      display: inline-block; vertical-align: middle; flex-shrink: 0;
    }
    .ic-sm { width: 12px; height: 12px; }
    .ic-lg { width: 16px; height: 16px; }

    /* Chrome and shared actions */
    header.pg-topbar {
      height: var(--topbar-height);
      background: var(--chrome-bg);
      border-bottom: 1px solid var(--border);
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center;
      gap: 10px;
      padding: 0 16px;
      z-index: 60;
      position: relative;
      user-select: none;
    }

    .topbar-left {
      display: flex; align-items: center; gap: 8px; min-width: 0;
    }
    .plain-action, .icon-btn, .cat-pill, .loop-step {
      min-height: var(--control-size); padding: 0 10px; border: 0;
      background: transparent; border-radius: var(--radius-sm); color: var(--ink-secondary);
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      flex-shrink: 0; cursor: pointer; font-size: var(--text-ui); font-weight: var(--weight-control); white-space: nowrap;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .plain-action:hover, .icon-btn:hover, .cat-pill:hover, .loop-step:hover {
      background: var(--surface-hover); color: var(--ink);
    }
    .plain-action:disabled { opacity: 0.45; cursor: not-allowed; }
    .plain-action[hidden] { display: none; }
    .card-image-actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
    .card-image-actions .plain-action { min-height:36px; }
    @media (pointer: coarse) { .card-image-actions .plain-action { min-height:44px; } }
    #btn-open-draft { margin-inline-start: auto; }
    .pg-dialog {
      width: min(540px, calc(100% - 32px)); max-height: 90vh; overflow-y: auto; padding: 22px;
      background: var(--surface); color: var(--ink); border: 1px solid var(--border);
      border-radius: var(--radius-md); font: inherit; box-shadow: var(--shadow-lg);
    }
    .pg-dialog::backdrop { background: rgba(0, 0, 0, 0.36); backdrop-filter: blur(4px); }
    .pg-dialog form, .pg-dialog-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .pg-dialog form { justify-content: space-between; }
    .pg-dialog h2 { margin: 0; font-size: 16px; }
    .pg-dialog p { color: var(--ink-muted); line-height: 1.65; font-size: 13px; }
    .pg-dialog a { text-decoration: none; }
    .byoa-recipe-box {
      margin: 12px 0 14px; padding: 12px; border-radius: var(--radius-sm);
      background: var(--surface-subtle); border: 1px solid var(--border);
      display: flex; flex-direction: column; gap: 10px;
    }
    .byoa-recipe-title {
      font-size: 12.5px; font-weight: 650; color: var(--ink);
    }
    .byoa-row {
      display: grid; grid-template-columns: minmax(0, 1fr) 170px; gap: 8px;
    }
    @media (max-width: 560px) {
      .byoa-row { grid-template-columns: minmax(0, 1fr); }
    }
    .byoa-field {
      display: flex; flex-direction: column; gap: 4px; min-width: 0;
    }
    .byoa-field label {
      font-size: 11px; font-weight: 600; color: var(--ink-secondary);
    }
    .byoa-input, .byoa-select, .byoa-preview {
      width: 100%; border-radius: var(--radius-sm); border: 1px solid var(--border);
      background: var(--surface); color: var(--ink); padding: 7px 10px; font-size: 12.5px;
      box-sizing: border-box;
    }
    .byoa-preview {
      font-family: var(--font-mono); font-size: 11.5px; line-height: 1.5;
      resize: vertical; min-height: 118px;
    }
    .byoa-recipe-actions {
      display: flex; align-items: center; justify-content: flex-end; gap: 8px;
    }
    .pg-dialog-divider {
      border: 0; border-top: 1px solid var(--border); margin: 12px 0;
    }
    .icon-btn { width: var(--control-size); padding: 0; }
    .pg-brand {
      display: flex; align-items: center; gap: 8px;
      text-decoration: none; color: var(--ink);
      white-space: nowrap; min-width: 0;
    }
    .pg-brand .brand-token { flex: none; }
    .pg-brand strong {
      font-size: 13.5px; line-height: 1.2; font-weight: 650; letter-spacing: -0.02em;
      overflow: hidden; text-overflow: ellipsis;
    }

    .loop-stepper {
      display: inline-flex; align-items: center; justify-content: center; gap: 2px;
      background: var(--surface-subtle); padding: 2px; border-radius: 8px;
      border: 1px solid var(--border);
    }
    .loop-step {
      min-height: 28px; padding-inline: 12px; border-radius: var(--radius-sm); font-size: 12.5px;
    }
    .loop-step.active {
      color: var(--ink); font-weight: 600; background: var(--surface); box-shadow: var(--shadow-sm);
    }
    .editor-tab-btn.active, .cat-pill.active, .card-slide-pill.active {
      color: var(--ink); font-weight: 650; background: var(--surface-hover);
    }

    /* Right Controls */
    .topbar-right {
      display: flex; align-items: center; gap: 6px; justify-self: end; min-width: 0;
    }
    .topbar-aspect-select {
      appearance: none; -webkit-appearance: none;
      height: var(--control-size); padding: 0 26px 0 10px; border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background-color: var(--surface);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2352525b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat; background-position: right 8px center;
      color: var(--ink-secondary); font-size: 12.5px; font-weight: 500; cursor: pointer;
      transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
    }
    .topbar-aspect-select:hover { border-color: var(--border-strong); color: var(--ink); background-color: var(--surface-subtle); }

    .btn {
      height: var(--control-size); padding: 0 var(--space-3); border-radius: var(--radius-sm);
      border: 1px solid var(--border); background: var(--surface);
      color: var(--ink); font-size: var(--text-ui); font-weight: var(--weight-control);
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      white-space: nowrap; transition: all 0.15s ease;
    }
    .btn:hover {
      background: var(--surface-subtle); border-color: var(--border-strong);
    }
    .btn-primary, #btn-open-export {
      background: var(--accent); color: var(--accent-ink); font-weight: var(--weight-strong);
      border-radius: var(--radius-sm); padding-inline: 12px;
    }
    .btn-primary:hover, #btn-open-export:hover {
      background: var(--accent-hover); color: var(--accent-ink);
    }
    .pg-select-compat {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      border: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    @media (max-width: 980px) {
      .topbar-right > .plain-action:not(#btn-open-export) .btn-text { display: none; }
    }
    .pg-workbar {
      display: grid; grid-template-columns: 1fr minmax(0, auto) 1fr; align-items: center;
      height: var(--workbar-height); padding-inline: 16px;
      background: var(--chrome-bg); border-top: 1px solid var(--border);
    }
    .pg-workbar .pg-stage-dock { grid-column: 2; }
    .pg-workbar .workbar-left { grid-column: 1; justify-self: start; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .pg-workbar .workbar-right { grid-column: 3; justify-self: end; display: flex; align-items: center; gap: 6px; }
    .workbar-hint { font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 920px) { .workbar-hint { display: none; } }
    .pg-appearance { position: relative; display: inline-grid; place-items: center; }
    .pg-appearance select {
      position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;
    }
    .pg-appearance:has(select:focus-visible) { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
    /* 2. Main Studio Shell */
    .shell-body {
      display: flex;
      height: calc(100% - var(--topbar-height) - var(--workbar-height));
      width: 100%; position: relative; overflow: hidden;
    }

    /* 2.1 Left Collapsible Sidebar */
    .sidebar {
      width: 256px; flex-shrink: 0;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border);
      display: flex; flex-direction: column; height: 100%;
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1), margin-left 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative; z-index: 40; user-select: none;
    }
    .sidebar.collapsed:not(.mobile-open) { visibility: hidden; }
    .sidebar.collapsed {
      width: 0 !important; margin-left: -256px !important;
      overflow: hidden; border-right: none;
    }
    .sidebar-scroll {
      flex: 1; overflow-y: auto; overflow-x: hidden;
      padding: 10px 10px 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .sidebar-scroll::-webkit-scrollbar { width: 4px; }
    .sidebar-scroll::-webkit-scrollbar-thumb {
      background: rgba(127, 127, 127, 0.2); border-radius: 2px;
    }
    .category-pills {
      display: flex; align-items: center; gap: 4px; flex-shrink: 0;
      overflow-x: auto; scrollbar-width: none; padding: 2px 0;
    }
    .category-pills::-webkit-scrollbar { display: none; }
    .cat-pill { padding-inline: 6px; }

    .nav-group { display: flex; flex-direction: column; gap: 4px; }
    .nav-group-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 4px 6px; font-size: 11px; font-weight: 600; color: var(--ink-muted);
      text-transform: uppercase; letter-spacing: 0.05em;
    }
    .nav-list { display: flex; flex-direction: column; gap: 3px; }
    .nav-subhead {
      padding: 10px 6px 4px;
      margin-top: 6px;
      border-top: 1px solid var(--border);
      font-size: 11px;
      font-weight: 600;
      color: var(--ink-muted);
      letter-spacing: 0.04em;
    }
    .plain-action.sample-row {
      width: 100%;
      min-height: 59px;
      padding: 7px 5px;
      justify-content: flex-start;
      align-items: center;
      gap: 10px;
      text-align: left;
    }
    .sample-row .nav-item-main { min-width: 0; }
    .sample-row .nav-item-title { white-space: normal; line-height: 1.35; }
    .sample-row .nav-item-sub { padding-top: 3px; font-size: 11.5px; }
    .sample-row[aria-current="true"] .nav-item-title { font-weight: 700; }
    .work-thumbnail {
      display: block;
      width: 50px;
      height: 62px;
      flex: 0 0 auto;
      object-fit: cover;
      border-radius: 4px;
    }

    .nav-item-title {
      display: block;
      font-size: 13px; font-weight: 550; color: var(--ink);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .nav-item-badge {
      font-size: 9.5px; font-family: var(--font-mono); padding: 1px 5px;
      border-radius: 4px; background: rgba(127, 127, 127, 0.14); color: var(--ink-muted); flex-shrink: 0;
    }
    .nav-item-sub {
      display: block;
      font-size: 11px; color: var(--ink-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .sidebar-footer {
      padding: 10px 12px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; background: var(--sidebar-bg);
    }
    .skill-badge-btn {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 11px; color: var(--ink-muted); border: none; background: transparent;
      cursor: pointer; padding: 2px 4px; border-radius: 4px;
    }
    .skill-badge-btn:hover { color: var(--ink); }

    /* 2.2 Editor Pane: Card Form First (Zero Intimidation) */
    .editor-pane {
      width: 420px; flex-shrink: 0;
      background: var(--sidebar-bg); border-right: 1px solid var(--border);
      display: flex; flex-direction: column; height: 100%; min-width: 0;
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 30;
    }
    .editor-tabs-bar {
      min-height: 42px; padding: 0 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      border-bottom: 1px solid var(--border);
    }
    .editor-segmented { display: inline-flex; gap: 3px; }

    /* Card Mode Form View */
    #card-editor-pane {
      flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px;
    }
    #card-editor-pane.hidden { display: none !important; }
    .card-pills-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px;
    }
    .card-slide-pills {
      display: flex; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none;
    }
    .card-slide-pills::-webkit-scrollbar { display: none; }
    .card-slide-pill { min-width: 30px; }
    .card-field {
      display: flex; flex-direction: column; gap: 4px;
    }
    .card-field label {
      font-size: 11px; font-weight: 600; color: var(--ink-secondary); letter-spacing: 0.02em;
    }
    .card-input, .card-textarea {
      width: 100%; border-radius: var(--radius-sm); border: 1px solid var(--border);
      background: var(--surface); color: var(--ink); padding: 7px 10px; font-size: 12.5px;
      transition: border-color 0.14s ease; box-sizing: border-box;
    }
    .card-input:focus, .card-textarea:focus {
      border-color: var(--border-strong); background: var(--surface-elev);
    }
    .card-textarea { resize: vertical; line-height: 1.5; font-family: inherit; }

    /* Source Mode Editor View (Advanced) */
    #source-editor-wrap {
      flex: 1; display: flex; flex-direction: column; min-height: 0;
    }
    #source-editor-wrap.hidden { display: none !important; }
    .editor-head {
      height: 36px; padding: 0 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      border-bottom: 1px solid var(--border); font-size: 11px; color: var(--ink-muted);
      background: var(--sidebar-bg);
    }
    .editor-head-left { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .editor-head-title { font-weight: 600; color: var(--ink); font-size: 11.5px; }
    .snippet-chips {
      display: flex; align-items: center; gap: 3px; overflow-x: auto; scrollbar-width: none;
    }
    .snippet-chips::-webkit-scrollbar { display: none; }
    .chip-btn { min-height: 26px; padding-inline: 6px; font-size: 11px; }
    .editor-code-container {
      flex: 1; display: flex; min-height: 0; position: relative; background: var(--sidebar-bg);
    }
    .editor-gutter {
      width: 40px; padding: 12px 6px 12px 0; text-align: right;
      font-family: var(--font-mono); font-size: 11.5px; line-height: 1.6;
      color: var(--ink-muted); user-select: none; border-right: 1px solid var(--border);
      background: var(--sidebar-bg); overflow: hidden;
    }
    .editor-textarea-wrapper { flex: 1; display: flex; min-height: 0; position: relative; }
    #md-input {
      width: 100%; height: 100%; padding: 12px 14px; margin: 0; border: none;
      background: transparent; color: var(--ink); font-family: var(--font-mono);
      font-size: 12.5px; line-height: 1.6; resize: none; white-space: pre; overflow: auto;
    }
    .pg-split-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      padding: 8px 12px; border-top: 1px solid var(--border);
      background: var(--surface-subtle); color: var(--ink); font-size: 12px;
    }
    .pg-split-banner[hidden] { display: none !important; }
    .pg-split-banner-text { flex: 1; min-width: 140px; line-height: 1.4; font-weight: 500; }
    .pg-split-banner-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .pg-split-btn { height: 28px; padding: 0 10px; font-size: 11.5px; }
    .pg-split-btn[hidden] { display: none !important; }
    .pg-split-close { width: 26px; min-height: 26px; }
    .editor-footer {
      height: 28px; padding: 0 12px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between;
      font-size: 11px; color: var(--ink-muted); background: var(--sidebar-bg);
    }

    /* Preview layout */
    .stage-pane {
      flex: 1; min-width: 0; min-height: 0;
      display: grid; grid-template-rows: 42px auto minmax(0, 1fr);
      background: var(--stage-bg); overflow: hidden; padding: 0 20px;
    }
    .stage-status-bar {
      display: flex; align-items: center; gap: 6px; min-width: 0;
      font-size: 12px; color: var(--ink-secondary);
    }
    #status-deck-name {
      flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; color: var(--ink);
    }
    .stage-tools {
      display: flex; align-items: center; gap: 4px; margin-left: auto; flex: none;
    }
    .status-tactile-select { font: inherit; padding-inline: 4px; }

    /* Live Demo Strip */
    .pg-live-demo-bar {
      display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%;
      padding: 4px 8px; margin-bottom: 6px;
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
      user-select: none;
    }
    .demo-bar-track {
      flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px;
      overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .demo-bar-track::-webkit-scrollbar { display: none; }
    .demo-bar-group {
      display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0;
    }
    .demo-bar-cta-group { margin-left: auto; }
    .demo-bar-badge {
      font-size: 10.5px; font-weight: 650; color: var(--ink-muted); letter-spacing: 0.02em;
      padding: 2px 6px; border-radius: 5px; background: var(--surface-subtle); white-space: nowrap;
    }
    .demo-pill, .demo-chip {
      height: 26px; padding: 0 9px; border-radius: 999px;
      border: 1px solid transparent; background: transparent; color: var(--ink-secondary);
      font-size: 11.5px; font-weight: 550; white-space: nowrap; cursor: pointer;
      display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0;
      transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
    }
    .demo-pill:hover, .demo-chip:hover {
      background: var(--surface-hover); color: var(--ink);
    }
    .demo-pill.active, .demo-chip.active {
      background: var(--accent); color: var(--accent-ink); font-weight: 600;
    }
    .demo-pill-subtle {
      border-color: var(--border); background: var(--surface-subtle); color: var(--ink);
    }
    .demo-pill-subtle:hover {
      border-color: var(--border-strong); background: var(--surface-hover);
    }
    .demo-pill-accent {
      border-color: var(--border-strong); background: var(--surface-subtle); color: var(--ink); font-weight: 600;
    }
    .demo-pill-accent:hover {
      background: var(--accent); color: var(--accent-ink); border-color: var(--accent);
    }
    .demo-chip-mono {
      font-family: var(--font-mono); font-size: 11px; padding: 0 7px;
    }
    .demo-bar-divider {
      height: 14px; border-left: 1px solid var(--border); flex-shrink: 0;
    }
    .demo-bar-toggle {
      width: 26px; min-height: 26px; height: 26px; flex-shrink: 0;
    }
    .demo-bar-toggle svg { transition: transform 0.18s ease; }
    .pg-live-demo-bar.collapsed {
      padding: 2px 8px;
    }
    .pg-live-demo-bar.collapsed .demo-bar-track > *:not(.demo-bar-scenes) {
      display: none;
    }
    .pg-live-demo-bar.collapsed .demo-bar-scenes > *:not(.demo-bar-badge) {
      display: none;
    }
    .pg-live-demo-bar.collapsed .demo-bar-toggle svg {
      transform: rotate(180deg);
    }

    .stage-viewport { width: 100%; height: 100%; min-height: 0; }
    #preview-frame { display: block; width: 100%; height: 100%; border: 0; }

    .pg-stage-dock {
      justify-self: center; align-self: center;
      display: flex; align-items: center; justify-content: center; gap: 4px;
      user-select: none;
    }
    .pg-slide-indicator {
      padding: 0 4px; color: var(--ink-secondary); font-size: 11px;
      font-variant-numeric: tabular-nums; white-space: nowrap;
    }
    .pg-quick-actions, .pg-zoom-actions {
      display: flex; align-items: center; flex: none;
    }
    .pg-dock-divider { height: 14px; border-left: 1px solid var(--border-strong); }
    .pg-dock-icon-btn { width: 26px; padding: 0; }
    .pg-dock-icon-btn-danger:hover { color: var(--hot); }

    /* 3. Drawers & Modals (Radar, Templates, Export, Context) */
    .drawer-backdrop {
      position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      z-index: 9000; opacity: 0; pointer-events: none; transition: opacity 220ms ease;
    }
    .drawer-backdrop.show { opacity: 1; pointer-events: auto; }

    .side-drawer {
      position: fixed; top: 0; right: -560px; width: 540px; max-width: 94vw; height: 100%;
      background: var(--sidebar-bg); border-left: 1px solid var(--border);
      box-shadow: -16px 0 48px -8px rgba(0, 0, 0, 0.65);
      display: flex; flex-direction: column; z-index: 9001;
      transition: right 240ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .side-drawer[inert] { visibility: hidden; }
    .side-drawer.show { right: 0; }
    .drawer-header {
      height: 48px; padding: 0 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-shrink: 0;
    }
    .drawer-title-group { display: flex; align-items: center; gap: 8px; }
    .drawer-title { margin: 0; font-size: 13.5px; font-weight: 650; color: var(--ink); }
    .drawer-body {
      flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .source-list { margin: 0; padding-top: 4px; list-style: none; gap: 0; }
    .source-list li { display: grid; gap: 4px; padding: 14px 0; overflow-wrap: anywhere; }
    .source-list li + li { border-top: 1px solid var(--border); }
    .source-list strong { font-size: 12px; font-weight: 650; }
    .source-list span, .source-list a { font-size: 12px; color: var(--ink-secondary); }
    .source-list a { text-underline-offset: 3px; }
    .source-list a:hover { color: var(--ink); }
    .drawer-search-box {
      position: relative; width: 100%; margin-bottom: 4px; flex-shrink: 0;
    }
    .drawer-search-input {
      width: 100%; height: 32px; padding: 0 10px 0 32px; border-radius: var(--radius-sm);
      border: 1px solid var(--border); background: var(--surface); color: var(--ink);
      font-size: 12px; box-sizing: border-box;
    }
    .drawer-search-icon {
      position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
      color: var(--ink-muted); pointer-events: none;
    }

    /* Template Cards in Drawer */
    .template-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;
    }
    .drawer-card {
      border: 0; border-radius: 5px; background: transparent; padding: 5px;
      text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 6px;
    }
    .drawer-card:hover, .drawer-card.active { background: var(--surface-hover); }
    .drawer-card.active .drawer-card-title { text-decoration: underline; text-underline-offset: 3px; }
    .drawer-thumb-box {
      height: 110px; border-radius: 8px; overflow: hidden; position: relative;
      display: flex; align-items: center; justify-content: center;
    }
    .drawer-thumb-img {
      width: 100%; height: 100%; object-fit: cover;
    }
    .drawer-card-top {
      display: flex; align-items: center; justify-content: space-between; gap: 4px;
    }
    .drawer-card-title { font-size: 12px; font-weight: 600; color: var(--ink); }
    .drawer-card-aspect {
      font-size: 10px; font-variant-numeric: tabular-nums; color: var(--ink-secondary);
    }
    .drawer-card-desc { font-size: 11px; color: var(--ink-muted); line-height: 1.4; }

    /* Export Drawer Option Cards */
    .export-option-card {
      padding: 6px 0 14px; display: flex; align-items: center; justify-content: space-between;
      gap: 12px; border-bottom: 1px solid var(--border);
    }
    .export-option-left {
      display: flex; align-items: center; gap: 10px;
    }
    .export-option-title { font-size: 12.5px; font-weight: 600; color: var(--ink); }
    .export-option-desc { font-size: 11px; color: var(--ink-muted); }
    #png-download-link, #png-zip-link { color: var(--ink); font-size: 11px; text-decoration: underline; }

    /* 4. Global Toast Notification */
    #toast {
      position: fixed; top: calc(var(--topbar-height) + 10px); right: 16px;
      transform: translateY(-10px);
      background: #18181b; color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 999px; padding: 8px 16px; font-size: 12px; font-weight: 550;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.32);
      opacity: 0; transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none; z-index: 10002; white-space: nowrap;
    }
    #toast.show { opacity: 1; transform: translateY(0); }

    .fullscreen-mode #preview-frame {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      border: none; border-radius: 0; z-index: 9999;
    }
    .fullscreen-mode .pg-stage-dock {
      position: fixed; z-index: 10001; bottom: 12px; left: 50%;
      transform: translateX(-50%); padding: 0 6px; background: var(--sidebar-bg);
    }
    .spin { animation: spin 0.8s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .playground-note { color: var(--ink-secondary); font-size: 11px; }
    #shell-body[data-pane="preview"] .editor-pane { display: none; }
    @media (max-width: 1040px) {
      .toolbar-shortcuts { display: none; }
    }
    @media (max-width: 760px) {
      :root { --topbar-height: 92px; }
      header.pg-topbar {
        display: grid; grid-template: 45px 38px / minmax(0, 1fr) auto;
        gap: 2px 6px; padding: 0 8px;
      }
      .topbar-left { gap: 5px; }
      .pg-brand { min-width: 0; flex-shrink: 1; }
      .pg-brand strong { font-size: 12px; }
      .pg-brand { gap: 4px; }
      .pg-topbar .topbar-aspect-select {
        appearance: auto; -webkit-appearance: auto; background-image: none;
        padding-inline: 4px; font-size: 12px;
      }
      .topbar-right { grid-column: 2; grid-row: 1; gap: 4px; }
      .loop-stepper { grid-column: 1 / -1; grid-row: 2; justify-self: center; }
      .loop-step { min-height: 29px; }
      .playground-note { display: none; }
      .sidebar {
        position: absolute; left: 0; top: 0; width: min(280px, 88vw);
        display: none; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
      }
      .sidebar.mobile-open { display: flex; }
      .sidebar.mobile-open.collapsed { width: min(280px, 88vw) !important; margin-left: 0 !important; }
      .editor-pane { width: 100%; border-right: 0; }
      #shell-body[data-pane="editor"] .stage-pane { display: none; }
      .stage-pane { grid-template-rows: 38px auto minmax(0, 1fr); padding: 0 8px; }
      .pg-live-demo-bar { padding: 3px 6px; margin-bottom: 4px; gap: 4px; }
      .demo-pill, .demo-chip { height: 26px; padding: 0 8px; font-size: 11px; }
      .demo-bar-cta-group { margin-left: 0; }
      .stage-status-bar { gap: 4px; }
      .stage-tools { gap: 1px; }
      .pg-workbar { grid-template-columns: auto minmax(0, 1fr); column-gap: var(--space-2); }
      .pg-workbar .pg-stage-dock { gap: 2px; }

      .pg-quick-actions, .pg-zoom-actions, .pg-dock-divider { display: none; }
      #card-editor-pane { padding: 10px; }
      .card-pills-row > div { min-width: 0; }
      .editor-footer { min-height: 28px; height: auto; gap: 6px; }
      #toast { top: calc(var(--topbar-height) + 8px); right: auto; left: 50%; transform: translateX(-50%) translateY(-10px); max-width: calc(100% - 16px); white-space: normal; }
      #toast.show { transform: translateX(-50%) translateY(0); }
    }

    @media (max-width: 540px) {
      .pg-topbar .topbar-right { display: contents; }
      header.pg-topbar { grid-template-columns: minmax(0, 1fr) auto auto auto; }
      .pg-topbar #btn-open-templates { grid-row: 1; grid-column: 2; }
      .pg-topbar #btn-local-ai { grid-row: 1; grid-column: 3; }
      .pg-topbar #btn-open-export { grid-row: 1; grid-column: 4; }
      .pg-topbar .topbar-aspect-select { grid-row: 2; grid-column: 2 / -1; justify-self: end; }
      .pg-topbar .loop-stepper { grid-column: 1; justify-self: start; }
    }
    @media (max-width: 360px) {
      .pg-brand .brand-token { display: none !important; }
      .pg-topbar #btn-open-export { padding-inline: 6px; }
      .pg-topbar #btn-open-export svg { display: none; }
      #pg-view-mode .pg-dock-label { display: none; }
    }
    @media (pointer: coarse) {
      .pg-workbar .pg-appearance, .pg-topbar :is(.icon-btn,.plain-action,.loop-step), .pg-stage-dock .plain-action,
      .side-drawer .btn, .pg-dialog .btn { min-height: var(--touch-size); min-width: var(--touch-size); }
      .card-input, .card-textarea { font-size: 16px; }
    }
    @media (max-width: 760px) and (pointer: coarse) {
      :root { --topbar-height: 96px; --workbar-height: 48px; }
      header.pg-topbar { grid-template-rows: 46px 46px; }
      .stage-pane { grid-template-rows: 40px auto minmax(0, 1fr); }
    }
    ${WORKSPACE_INTERACTION_CSS}
  `;
}
