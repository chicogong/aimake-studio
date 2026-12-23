import { MARKET_RESOURCES_CSS } from './market-resources.js';
import { WORKSPACE_IMAGES_CSS } from './workspace-images.js';
import { WORKBENCH_CSS } from './workbench.js';
import { JOBS_ROOM_CSS } from './jobs-room.js';
import { WORKSPACE_INTERACTION_CSS, WORKSPACE_THEME_CSS } from './theme.js';

export const CALM_STUDIO_CSS = `
  ${MARKET_RESOURCES_CSS}
  ${WORKSPACE_IMAGES_CSS}
  ${WORKSPACE_THEME_CSS}
  * { box-sizing: border-box; }
  [hidden]:not([hidden="until-found"]) { display: none !important; }
  html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    overflow: hidden;
    background: var(--stage-bg);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: var(--text-body);
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  button, input, select, textarea {
    font-family: inherit;
    color: inherit;
  }

  svg.ic {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    display: inline-block;
    vertical-align: middle;
  }
  svg.ic-sm { width: 12.5px; height: 12.5px; }
  svg.ic-lg { width: 16px; height: 16px; }

  /* The workspace switcher and view modes share one shelf in every Studio. */
  :root { --workbar-height: 48px; }
  .topbar {
    height: var(--workbar-height);
    display: grid;
    grid-template-columns: minmax(0, 248px) auto 1fr;
    align-items: center;
    gap: 18px;
    padding-right: var(--space-4);
    background: var(--chrome-bg);
    border-bottom: 1px solid var(--border);
    position: relative;
    z-index: 60;
    user-select: none;
  }

  .workspace-tab-list {
    display: flex;
    min-width: 0;
    gap: 3px;
    overflow-x: auto;
    scrollbar-width: thin;
  }
  .workspace-tab-item {
    flex: none;
    max-width: 100%;
    display: inline-flex;
    align-items: center;
  }
  .workspace-tab-button, .workspace-tab-close {
    color: var(--ink-secondary);
    background: none;
    border: 0;
    cursor: pointer;
    border-radius: 5px;
  }
  .workspace-tab-button {
    min-width: 0;
    height: var(--compact-size);
    padding: 0 var(--space-2);
    font: inherit;
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }
  .workspace-tab-button[aria-selected="true"] {
    font-weight: 650;
    color: var(--ink);
    font-size: 13px;
  }
  .workspace-tab-close {
    flex: none;
    width: 24px;
    height: 24px;
    margin-right: 2px;
    font-size: 14px;
    line-height: 1;
  }
  .workspace-tab-close:hover, .workspace-tab-button:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }
  .topbar .workspace-menu-trigger {
    width: 24px;
    margin-left: -4px;
  }
  #popover-workspace {
    top: calc(var(--workbar-height) + 4px);
    left: 10px;
    width: min(365px, calc(100vw - 20px));
    max-height: calc(100dvh - var(--workbar-height) - 14px);
  }
  #popover-workspace.open { display: flex; flex-direction: column; gap: var(--space-2); }
  #popover-workspace [hidden], #modal-new-workspace [hidden], #modal-open-workspace [hidden] { display: none; }
  #workspace-filter { flex: none; }
  .workspace-menu-folders { overflow-y: auto; min-height: 0; }
  .workspace-menu-row { display: flex; align-items: center; gap: 2px; }
  .workspace-menu-folders .nav-item { flex: 1; min-width: 0; align-items: center; }
  .workspace-menu-folders .nav-item-sub {
    display: block;
    direction: rtl;
    text-align: left;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .workspace-current { margin-left: auto; color: var(--ink-secondary); font-size: 11px; flex: none; }
  .workspace-menu-actions { display: flex; justify-content: space-between; gap: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--border); }
  @media (min-width: 641px) {
    .topbar:has(.workspace-tab-item:nth-child(2)) { grid-template-columns: minmax(248px, max-content) auto 1fr; }
    .topbar-left:has(.workspace-tab-item:nth-child(2)) { max-width: min(44vw, 540px); }
  }
  @media (max-width: 640px) {
    .workspace-tab-list .workspace-tab-item:not(.active) { display: none; }
    .workspace-tab-item .workspace-tab-close { display: none; }
  }
  .settings-page[hidden], .settings-page [hidden] {
    display: none;
  }
  .settings-open > .chat-panel,
  #shell-body.settings-open .stage-wrap > :not(.settings-page) {
    display: none;
  }
  body:has(.has-workspace-view, .settings-open) .topbar .loop-stepper,
  body:has(.settings-open) #btn-open-export,
  body:has(.has-workspace-view:not(:has(#drawer-source.open))) #btn-open-export {
    opacity: 0;
    pointer-events: none;
  }
  #drawer-source.open .drawer-body {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .settings-page {
    flex: 1;
    min-height: 0;
    overflow: auto;
    background: var(--surface);
    padding: 24px clamp(16px, 4vw, 44px);
  }
  .settings-header, .settings-layout {
    width: min(100%, 1000px);
    margin-inline: auto;
  }
  .settings-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 15px;
    border-bottom: 1px solid var(--border);
  }
  .settings-header h2 {
    margin: 0;
    font-size: 24px;
    font-weight: var(--weight-strong);
    letter-spacing: -0.02em;
  }
  .settings-layout {
    display: grid;
    grid-template-columns: minmax(140px, 178px) minmax(0, 1fr);
    gap: clamp(20px, 3vw, 42px);
    margin-top: 20px;
  }
  .settings-nav {
    align-self: start;
    display: grid;
    gap: 3px;
  }
  .settings-nav span {
    margin: 12px 9px 3px;
    font-size: 11px;
    color: var(--ink-muted);
  }
  .settings-nav span:first-child {
    margin-top: 5px;
  }
  .settings-nav button {
    text-align: left;
    min-height: 34px;
    width: 100%;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 13px;
    padding: 7px 9px;
    cursor: pointer;
  }
  .settings-nav button:hover {
    background: var(--surface-hover);
  }
  .settings-nav button[aria-current="true"] {
    background: var(--surface-subtle);
    font-weight: 650;
  }
  .settings-content {
    min-width: 0;
    max-width: 660px;
  }
  .settings-content h3 {
    font-size: var(--text-heading);
    font-weight: var(--weight-strong);
    margin: 2px 0 var(--space-2);
  }
  .settings-group, .settings-form {
    padding: 16px 0;
    border-bottom: 1px solid var(--border);
  }
  .settings-group h4, .settings-group legend {
    font-weight: 650;
    margin: 0 0 8px;
  }
  .settings-group label, .settings-form label {
    display: grid;
    gap: 5px;
    color: var(--ink-secondary);
    font-size: 12px;
  }
  .settings-group fieldset {
    border: 0;
    margin: 0;
    padding: 0;
  }
  .settings-group fieldset label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px 7px 0;
  }
  .settings-group input[type="radio"] {
    accent-color: var(--accent);
  }
  .settings-fields {
    display: flex;
    align-items: end;
    flex-wrap: wrap;
    gap: 10px;
  }
  .settings-fields label {
    min-width: 110px;
    flex: 1;
  }
  .settings-fields .search-input, #settings-radar-language {
    height: 32px;
    margin: 0;
  }
  #settings-feed-url {
    min-width: 170px;
  }
  .settings-path, .settings-description {
    color: var(--ink-secondary);
    overflow-wrap: anywhere;
    font-size: 12px;
    margin: 6px 0 0;
  }
  .settings-shortcuts {
    margin: 0;
    font-size: 12px;
  }
  .settings-shortcuts div, .settings-feed-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 0;
  }
  .settings-shortcuts dd {
    margin: 0;
    color: var(--ink-secondary);
  }
  .settings-feed-row span {
    overflow-wrap: anywhere;
  }
  #settings-feed-list {
    margin-bottom: 8px;
    min-height: 22px;
  }
  .settings-form {
    display: grid;
    gap: 14px;
  }
  .settings-form .chat-cfg-input {
    height: 34px;
  }
  .settings-form .chat-cfg-row {
    grid-template-columns: minmax(0, 2fr) minmax(110px, 1fr);
  }
  @media (max-width: 640px) {
    .settings-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 15px;
    }
    .settings-nav {
      display: flex;
      flex-wrap: wrap;
    }
    .settings-nav span {
      display: none;
    }
    .settings-nav button {
      width: auto;
    }
  }

  .topbar-left {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    height: 100%;
    padding: 0 10px;
    border-right: 1px solid var(--border);
  }

  .icon-btn {
    width: var(--control-size);
    height: var(--control-size);
    border: 1px solid transparent;
    background: transparent;
    border-radius: var(--radius-sm);
    color: var(--ink-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform var(--duration-fast) var(--ease-spring),
                background var(--duration-fast) ease,
                color var(--duration-fast) ease;
    flex-shrink: 0;
  }
  .icon-btn:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }
  .icon-btn:active {
    transform: var(--press-scale);
  }

  .loop-stepper {
    height: 100%;
    display: flex;
    align-items: stretch;
    gap: var(--space-1);
  }
  .loop-stepper .loop-step {
    position: relative;
    height: 100%;
    padding-inline: 12px;
    border-radius: 0;
  }
  .loop-stepper .active {
    color: var(--ink);
    font-weight: 650;
  }
  .loop-stepper .active::after {
    content: "";
    position: absolute;
    inset: auto 12px 0;
    height: 2px;
    background: currentColor;
  }

  .topbar-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 7px;
  }

  .btn {
    height: var(--control-size);
    padding: 0 var(--space-3);
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink);
    font-size: var(--text-ui);
    font-weight: var(--weight-control);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    box-shadow: none;
    transition: transform var(--duration-fast) var(--ease-spring),
                background var(--duration-fast) ease,
                border-color var(--duration-fast) ease,
                box-shadow var(--duration-fast) ease;
    white-space: nowrap;
  }
  .btn:hover {
    background: var(--surface-subtle);
    border-color: var(--border-strong);
  }
  .btn:active {
    transform: var(--press-scale);
  }
  .btn-ghost {
    border-color: transparent;
    background: transparent;
    box-shadow: none;
    color: var(--ink-secondary);
  }
  .btn-ghost:hover {
    background: var(--surface-hover);
    color: var(--ink);
    border-color: transparent;
  }
  .btn-primary {
    background: var(--accent);
    color: var(--accent-ink);
    border-color: transparent;
    font-weight: 600;
    box-shadow: none;
  }
  .btn-primary:hover {
    background: var(--accent-hover);
    color: var(--accent-ink);
    border-color: transparent;
  }
  .btn-sm {
    height: var(--compact-size);
    padding: 0 10px;
    font-size: 12px;
    border-radius: 7px;
  }
  .btn-xs {
    height: 24px;
    padding: 0 8px;
    font-size: 11.5px;
    border-radius: 6px;
  }

  .live-dot {
    width: 6.5px;
    height: 6.5px;
    border-radius: 50%;
    background: var(--live);
    flex-shrink: 0;
  }
  .live-dot.pulse {
    animation: aimakePulse 1.4s ease-out 2;
  }
  @keyframes aimakePulse {
    0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
    100% { box-shadow: 0 0 0 9px rgba(16, 185, 129, 0); }
  }

  /* =========================================================================
     MAIN BODY: COLLAPSIBLE LEFT RAIL + 85%+ IMMERSIVE STAGE
     ========================================================================= */
  .shell-body {
    height: calc(100vh - var(--workbar-height) - var(--utility-height));
    height: calc(100dvh - var(--workbar-height) - var(--utility-height));
    display: flex;
    position: relative;
    overflow: hidden;
  }

  .sidebar-scrim { display: none; }
  .sidebar {
    width: var(--workspace-sidebar-width);
    flex-shrink: 0;
    background: var(--sidebar-bg);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    transition: width var(--duration-normal) var(--ease-spring), opacity var(--duration-fast) ease;
    overflow: hidden;
  }
  .shell-body.sidebar-collapsed .sidebar {
    visibility: hidden;
    width: 0;
    opacity: 0;
    border-right-color: transparent;
    pointer-events: none;
  }

  .sidebar-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 12px 10px 16px;
  }

  .sidebar-shortcuts {
    display: grid;
    gap: 2px;
    margin: 0 0 14px;
  }
  .sidebar-shortcuts .nav-item {
    justify-content: flex-start;
    font-size: 12.5px;
    padding-block: 6px;
  }
  .sidebar-shortcuts .ic {
    color: var(--ink-secondary);
  }
  .hot-pill {
    font-size: 10px;
    font-family: var(--font-mono);
    font-feature-settings: var(--font-features-numbers);
    font-weight: 500;
    letter-spacing: 0.02em;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    color: var(--ink-muted);
    line-height: 1.25;
    flex-shrink: 0;
  }
  .hot-pill.radar-pill {
    color: var(--ink-secondary);
    border-color: var(--border);
    background: var(--surface-subtle);
  }

  .portfolio-controls {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .portfolio-controls select {
    max-width: 76px;
    border: 0;
    background: transparent;
    color: var(--ink-secondary);
    font: inherit;
    cursor: pointer;
  }
  .portfolio-controls .icon-btn { width: 24px; height: 24px; }

  .nav-group {
    margin-bottom: 16px;
    position: relative;
  }
  .nav-group:not(:first-child) {
    border-top: 1px solid var(--border-subtle);
    padding-top: 12px;
  }
  .nav-group-link {
    border: 0;
    background: none;
    color: inherit;
    padding: 4px 0;
    font: inherit;
    cursor: pointer;
  }
  .nav-group-link:hover, .nav-group-link:focus-visible { color: var(--ink); }
  .nav-group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 2px 8px 6px;
    font-size: var(--text-caption);
    font-weight: var(--weight-strong);
    color: var(--ink-muted);
    letter-spacing: 0;
    text-transform: uppercase;
  }
  .nav-add-btn {
    border: none;
    background: transparent;
    color: var(--ink-muted);
    font-size: 11.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 5px;
    transition: background var(--duration-fast) ease, color var(--duration-fast) ease;
  }
  .nav-add-btn:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }

  .nav-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .nav-item-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .nav-item-row > .nav-item {
    flex: 1;
    min-width: 0;
    padding-right: 26px;
  }
  .nav-item-delete {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 20px;
    height: 20px;
    border: none;
    border-radius: 5px;
    background: transparent;
    color: var(--ink-muted);
    font-size: 14px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transition: opacity var(--duration-fast) ease, background var(--duration-fast) ease, color var(--duration-fast) ease;
  }
  .nav-item-row:hover .nav-item-delete,
  .nav-item-delete:focus-visible {
    opacity: 1;
  }
  .nav-item-delete:hover {
    background: rgba(220, 38, 38, 0.12);
    color: #dc2626;
  }
  .nav-item {
    width: 100%;
    position: relative;
    border: 1px solid transparent;
    background: transparent;
    border-radius: 6px;
    padding: 6px 9px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    text-align: left;
    cursor: pointer;
    color: var(--ink-secondary);
    transition: all var(--duration-fast) var(--ease-spring);
  }
  .nav-item:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }
  .nav-item.active {
    background: var(--surface-active);
    color: var(--ink);
    border-color: var(--border);
    font-weight: 550;
    box-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  }
  .nav-item.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 5px;
    bottom: 5px;
    width: 2.5px;
    border-radius: 999px;
    background: var(--ink);
  }
  .nav-item-main {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .nav-item-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    width: 100%;
  }
  .nav-item-badge {
    font-size: 10px;
    font-weight: 550;
    padding: 1px 5px;
    border-radius: var(--radius-pill);
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    color: var(--ink-muted);
    line-height: 1.3;
    flex-shrink: 0;
  }
  .nav-item:hover .nav-item-badge {
    color: var(--ink-secondary);
    border-color: var(--border);
  }
  .nav-item.active .nav-item-badge {
    background: var(--surface);
    color: var(--ink);
    border-color: var(--border-strong);
  }
  .nav-item-title {
    font-size: 12.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nav-item-sub {
    font-size: 11px;
    color: var(--ink-muted);
    font-feature-settings: var(--font-features-numbers);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nav-empty {
    padding: 8px 10px;
    font-size: 11.5px;
    color: var(--ink-muted);
    line-height: 1.5;
  }

  .sidebar-footer {
    padding: 10px 12px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .sidebar-skills {
    display: flex;
    align-items: center;
    width: 100%;
    gap: 8px;
    padding: 7px 6px;
    background: transparent;
    border: 0;
    border-radius: var(--radius-sm);
    color: var(--ink-secondary);
    font: inherit;
    font-size: 12px;
    cursor: pointer;
  }
  .sidebar-skills:hover { background: var(--surface-hover); }
  .sidebar-skills[aria-current="page"] { background: var(--accent-soft); color: var(--accent); }
  .plugin-body .segmented-tabs { width: fit-content; max-width: 100%; }
  .plugin-section-head, .plugin-host, .ai-launch-heading, .ai-launch-actions {
    display: flex; align-items: center; gap: 10px; justify-content: space-between;
  }
  .plugin-section-head, .plugin-description { margin: 16px 0 8px; }
  .plugin-body p, .plugin-body small, #ai-handoff-status { color: var(--ink-secondary); font-size: 13px; line-height: 1.55; }
  .plugin-host, .plugin-details { border-bottom: 1px solid var(--border); padding: 12px 0; }
  .plugin-host > div { min-width: 0; }
  .plugin-details summary { cursor: pointer; list-style-position: inside; }
  .plugin-details summary small { float: right; }
  .plugin-host small { margin-inline-start: 8px; }
  .plugin-details strong, .plugin-host strong { font-size: 14px; font-weight: 600; }
  .plugin-body code, .plugin-body pre { display: block; font-size: 12px; color: var(--ink-secondary); overflow-wrap: anywhere; white-space: pre-wrap; margin: 5px 0 0; }
  .plugin-details p { margin: 7px 0 4px; }
  #plugin-feedback:empty, #ai-handoff-status:empty { display: none; }
  .ai-launch-heading { margin-bottom: 12px; }
  .ai-launch-field { display: grid; gap: 5px; font-size: 12px; color: var(--ink-secondary); margin: 10px 0; }
  .ai-launch-field .search-input { width: 100%; font: inherit; font-size: 13px; color: var(--ink); }
  .ai-launch-field textarea { height: auto; resize: vertical; padding-block: 8px; }
  .ai-launch-actions { justify-content: flex-start; flex-wrap: wrap; gap: 6px; }
  #ai-handoff-field[hidden], #btn-copy-ready-cmd[hidden] { display: none; }
  #ai-handoff-status { margin: 8px 0; }
  #btn-launcher-settings { margin-top: 6px; }


  /* =========================================================================
     IMMERSIVE CALM VISUAL STAGE (85%+ OF VIEWPORT)
     ========================================================================= */
  .stage-wrap {
    flex: 1;
    min-width: 0;
    position: relative;
    display: flex;
    flex-direction: column;
    background-color: var(--stage-bg);
    background-image: radial-gradient(var(--stage-dot) 1px, transparent 1px);
    background-size: 20px 20px;
    overflow: hidden;
  }

  .stage-viewport {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px 20px;
    position: relative;
    overflow: hidden;
  }

  #preview-frame {
    width: 100%;
    height: 100%;
    max-width: 1280px;
    margin: 0 auto;
    border: none;
    border-radius: 0;
    background: transparent;
    color-scheme: normal;
    box-shadow: none;
    display: block;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  #preview-frame::-webkit-scrollbar {
    display: none;
  }

  #preview-container,
  .preview-container {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto;
    border: none;
    background: transparent;
    box-shadow: none;
  }

  .stage-status-bar {
    flex: none;
    min-width: 0;
    display: flex;
    align-items: center;
    min-height: 34px;
    padding: 4px 14px;
    gap: 10px;
    background: var(--stage-bg);
    color: var(--ink-secondary);
    font-size: 12px;
  }
  .stage-status-bar .status-label {
    font-weight: 600;
    color: var(--ink);
    max-width: 35%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .status-detail {
    flex: none;
    color: var(--ink-muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .stage-sync-message {
    min-width: 0;
    margin-inline-start: auto;
    color: var(--ink-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .stage-wrap.fullscreen-mode .stage-status-bar {
    display: none;
  }

  .context-drawer {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 360px;
    max-width: 90vw;
    background: var(--chrome-bg);
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    border-left: 1px solid var(--border-strong);
    box-shadow: none !important;
    display: flex;
    flex-direction: column;
    z-index: 50;
    transform: translateX(100%);
    visibility: hidden;
    pointer-events: none;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.24s ease,
                visibility 0s 0.28s;
  }
  .context-drawer.open {
    transform: translateX(0);
    visibility: visible;
    pointer-events: auto;
    box-shadow: -1px 0 0 rgba(0, 0, 0, 0.08), -10px 0 24px rgba(0, 0, 0, 0.05) !important;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.24s ease,
                visibility 0s;
  }
  .context-drawer-header {
    height: 46px;
    padding: 0 16px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink);
  }
  .context-drawer-title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .context-drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .context-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .context-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .context-section-title {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink-secondary);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .context-detail {
    color: var(--ink-muted);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .context-card-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .context-card {
    padding: 8px 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .context-card + .context-card {
    border-top: 1px solid var(--border);
  }
  .context-card-heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .context-card-title {
    font-size: 12px;
    font-weight: 550;
    color: var(--ink);
    line-height: 1.35;
  }
  .context-card-desc {
    font-size: 11px;
    color: var(--ink-muted);
    line-height: 1.4;
  }
  .context-card-meta {
    font-size: 10px;
    color: var(--ink-muted);
    display: flex;
    align-items: center;
    gap: 6px;
    font-feature-settings: var(--font-features-numbers);
  }
  .context-artifacts-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .artifact-tile {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ink-secondary);
  }
  .dock-actions-secondary {
    display: none !important;
  }

  :root { --utility-height: 42px; --workspace-sidebar-width: 248px; }
  .studio-bottom-bar {
    height: var(--utility-height);
    display: grid;
    grid-template-columns: var(--workspace-sidebar-width) minmax(0, 1fr);
    align-items: center;
    background: var(--chrome-bg);
    border-top: 1px solid var(--border);
  }
  .studio-bottom-bar .stage-dock { grid-column: 2; max-width: 100%; }
  .studio-identity {
    grid-column: 1;
    grid-row: 1;
    align-self: stretch;
    min-width: 0;
    background: var(--sidebar-bg);
    border-right: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 4px;
    padding-inline: 8px;
  }
  .studio-identity > button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    color: var(--ink-secondary);
    background: transparent;
    cursor: pointer;
  }
  .studio-identity > button:hover { background: var(--surface-hover); }
  .studio-identity > .author-trigger {
    display: flex; flex: 1; min-width: 0; width: auto; gap: 8px; padding-inline: 5px;
    text-align: left; font: inherit; font-size: 13px; font-weight: 500; color: var(--ink);
  }
  #studio-author-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .studio-identity > .icon-btn { flex-shrink: 0; }
  .author-monogram { flex-shrink: 0;
    width: 25px;
    height: 25px;
    display: inline-grid;
    place-items: center;
    overflow: hidden;
    border-radius: 50%;
    background: var(--surface-subtle);
    box-shadow: inset 0 0 0 1px var(--border);
    color: var(--ink);
    font-size: 12px;
    font-weight: 600;
  }
  .author-monogram img { width: 100%; height: 100%; object-fit: cover; }
  .author-form { max-width: 440px; }
  .author-form > label { display: grid; gap: 6px; }
  .author-photo-row { display: flex; align-items: center; gap: 8px; }
  .author-photo-row .author-monogram { width: 44px; height: 44px; font-size: 18px; }
  .wiki-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  #polish-panel-wiki:has(#new-wiki-note:not([hidden])) > .source-reader,
  #polish-panel-wiki:has(#new-wiki-note:not([hidden])) > .source-reader-inspection { display: none; }
  .wiki-note-form:not([hidden]) { display: grid; max-width: 44rem; gap: 8px; margin-bottom: 24px; }
  .wiki-note-form label { font-size: 13px; font-weight: 600; }
  .wiki-note-form p { margin: 0 0 8px; font-size: 13px; }
  .wiki-note-form input, .wiki-note-form textarea, .wiki-note-form select { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; color: var(--ink); background: var(--surface); font: inherit; }
  .wiki-note-form textarea { line-height: 1.6; resize: vertical; }
  .wiki-note-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  #wiki-note-status { color: var(--ink-secondary); font-size: 13px; }
  body:has(.has-workspace-view, .settings-open) .studio-bottom-bar .stage-dock { display: none; }
  body:has(.fullscreen-mode) .studio-bottom-bar {
    position: fixed;
    inset: auto 0 0;
    z-index: 10000;
    background: transparent;
    border: 0;
  }
  body:has(.fullscreen-mode) .studio-identity { display: none; }
  body:has(.fullscreen-mode) .studio-bottom-bar { grid-template-columns: minmax(0, 1fr); }
  body:has(.fullscreen-mode) .studio-bottom-bar .stage-dock { grid-column: 1; }
  @media (max-width: 960px) {
    .studio-bottom-bar { grid-template-columns: auto minmax(0,1fr); }
    .studio-identity { padding-inline: 3px; gap: 0; }
    .studio-identity #studio-author-name { display: none; }
    .studio-identity > .author-trigger { flex: none; width: 34px; justify-content: center; padding: 0; }
    .studio-bottom-bar .stage-dock { min-width: 0; justify-self: center; }
  }
  @media (pointer: coarse) {
    :root { --utility-height: 48px; }
    .studio-identity > button, .studio-identity > .author-trigger { min-width: 44px; height: 44px; }
  }

  .stage-dock {
    flex: none;
    width: max-content;
    max-width: calc(100% - 24px);
    min-height: 36px;
    margin-inline: auto;
    padding: 4px;
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    scrollbar-width: none;
    z-index: 30;
  }
  .stage-dock::-webkit-scrollbar { display: none; }

  .slide-nav-group {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }
  .slide-pills-wrap {
    max-width: 280px;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-behavior: smooth;
    display: inline-flex;
    align-items: center;
  }
  .slide-pills-wrap::-webkit-scrollbar { display: none; }
  .slide-pills {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 0 2px;
  }
  .slide-pill {
    min-width: 26px;
    justify-content: center;
    padding-inline: 5px;
    font-variant-numeric: tabular-nums;
  }
  .slide-pill[aria-current="page"] {
    color: var(--ink);
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .slide-quick-actions {
    display: inline-flex;
    align-items: center;
  }
  .dock-icon-btn-danger:hover {
    background: var(--hot-soft);
    color: var(--hot);
  }
  .btn-success-anim {
    background: var(--live-soft) !important;
    color: var(--live) !important;
    border-color: var(--live) !important;
  }
  .btn-loading-anim {
    opacity: 0.85;
    pointer-events: none;
    cursor: wait;
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .ic.spin, .lucide-icon.spin {
    animation: spin 0.8s linear infinite;
  }

  .stage-dock .icon-btn {
    width: 26px;
    height: 26px;
  }
  .stage-dock .btn[aria-pressed="true"] {
    color: var(--ink);
    background: var(--surface-hover);
  }
  .dock-divider {
    width: 1px;
    height: 14px;
    background: var(--border);
    flex-shrink: 0;
    margin: 0 3px;
  }


  /* =========================================================================
     POPOVERS (Workspace Switcher / Beginner AI Studio Launcher / Locale)
     ========================================================================= */
  .popover {
    position: fixed;
    top: 54px;
    min-width: 300px;
    max-width: 440px;
    background: var(--surface-elev);
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    box-shadow: var(--shadow-lg);
    padding: 10px;
    z-index: 70;
    display: none;
  }
  .popover.open {
    display: block;
    animation: popIn 0.16s cubic-bezier(0.2, 0.9, 0.3, 1);
  }
  @keyframes popIn {
    from { opacity: 0; transform: translateY(-5px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .popover-section-title {
    font-size: 11px;
    font-weight: 650;
    color: var(--ink-muted);
    padding: 6px 8px 5px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .popover-sep {
    height: 1px;
    background: var(--border);
    margin: 8px 2px;
  }

  /* Beginner AI Studio Launcher Inside Popover */
  .ai-popover {
    right: 14px;
    width: 428px;
    max-height: calc(100vh - 70px);
    overflow-y: auto;
    padding: 12px;
  }
  .terminal-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    padding: 4px 2px 8px;
  }
  .term-pill {
    height: 25px;
    padding: 0 9px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--ink-secondary);
    font-size: 11px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    transition: all 0.12s ease;
  }
  .term-pill:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .term-pill.active {
    background: var(--ink);
    color: var(--surface);
    border-color: transparent;
    font-weight: 600;
  }
  .term-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--live);
  }

  .status-pill-tiny {
    font-size: 10px;
    padding: 1.5px 6px;
    border-radius: var(--radius-pill);
    background: var(--live-soft);
    color: var(--live);
    font-weight: 600;
  }
  .status-pill-tiny.muted {
    background: var(--surface-subtle);
    color: var(--ink-muted);
  }

  /* =========================================================================
     PROGRESSIVE-DISCLOSURE DRAWERS & VISUAL GALLERY (36 TEMPLATES + TRENDING)
     ========================================================================= */
  .drawer-backdrop {
    position: fixed;
    inset: var(--workbar-height) 0 0;
    background: rgba(0, 0, 0, 0.06);
    backdrop-filter: blur(1.5px);
    -webkit-backdrop-filter: blur(1.5px);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 0.22s ease, visibility 0s 0.22s;
    z-index: 50;
  }
  .drawer-backdrop.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition: opacity 0.22s ease, visibility 0s;
  }
  body.has-wide-drawer .drawer-backdrop.open {
    background: rgba(0, 0, 0, 0.22);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
  }

  .drawer {
    position: fixed;
    top: var(--workbar-height);
    right: 0;
    bottom: 0;
    width: 448px;
    max-width: 94vw;
    background: var(--surface);
    border-left: 1px solid var(--border);
    box-shadow: none !important;
    transform: translateX(100%);
    visibility: hidden;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    z-index: 65;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.24s ease,
                visibility 0s 0.28s;
  }
  .drawer.wide {
    position: fixed;
    top: calc(50% + 23px);
    left: 50%;
    right: auto;
    bottom: auto;
    width: 980px;
    max-width: 92vw;
    height: 84vh;
    max-height: 860px;
    border-left: none;
    border: 1px solid var(--border-strong);
    border-radius: 16px;
    box-shadow: none !important;
    transform: translate(-50%, -46%) scale(0.97);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    display: flex;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.2s ease,
                visibility 0s 0.28s;
    z-index: 70;
  }
  .drawer.wide.open {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    box-shadow: 0 16px 48px -8px rgba(0, 0, 0, 0.18), 0 4px 16px rgba(0, 0, 0, 0.06) !important;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                opacity 0.2s ease,
                visibility 0s;
  }
  .drawer.open:not(.wide) {
    transform: translateX(0);
    visibility: visible;
    pointer-events: auto;
    box-shadow: -1px 0 0 rgba(0, 0, 0, 0.08), -12px 0 32px rgba(0, 0, 0, 0.06) !important;
    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
                box-shadow 0.24s ease,
                visibility 0s;
  }

  .drawer-head {
    padding: 15px 20px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-shrink: 0;
  }
  .drawer-title {
    font-size: 15px;
    font-weight: 650;
    margin: 0;
  }
  .drawer-sub {
    font-size: 11.5px;
    color: var(--ink-muted);
    margin: 2px 0 0;
  }
  .drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px 20px 28px;
  }

  #workspace-empty:not([hidden]) { flex: 1; display: grid; place-content: center; justify-items: center; gap: 16px; padding: 24px; }
  .empty-workspace-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  #workspace-empty h2 { margin: 0; font-size: 22px; font-weight: 600; }
  .empty-workspace .stage-status-bar, .empty-workspace .stage-viewport, .empty-workspace .stage-dock,
  .empty-workspace .stage-wrap.has-workspace-view > #workspace-empty,
  .empty-workspace .stage-wrap:has(.settings-page:not([hidden])) > #workspace-empty { display: none !important; }
  .workspace-seed { margin: 18px 0; padding-block: 12px; border-block: 1px solid var(--border); display: flex; align-items: center; gap: 12px; }
  .workspace-seed > div { flex: 1; }
  .workspace-seed p { color: var(--ink-secondary); font-size: 12px; line-height: 1.5; margin: 4px 0 0; }
  .stage-wrap.has-workspace-view {
    background: var(--surface);
  }
  .stage-wrap.has-workspace-view > :not(.workspace-view, .settings-page) {
    display: none;
  }
  .stage-wrap > .workspace-view {
    display: none;
  }
  .stage-wrap > .workspace-view.open:not(.wide) {
    position: relative;
    inset: auto;
    flex: 1;
    display: flex;
    width: 100%;
    min-height: 0;
    max-width: none;
    border: 0;
    background: var(--surface);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    transform: none;
    box-shadow: none !important;
    transition: none;
  }
  .workspace-view > .drawer-head,
  .workspace-view > .drawer-body,
  .workspace-view > .context-drawer-header,
  .workspace-view > .context-drawer-body {
    width: 100%;
    max-width: 960px;
    margin-inline: auto;
  }
  .workspace-view > .drawer-body {
    padding: 18px clamp(16px, 3vw, 32px) 32px;
  }
  .workspace-view > .drawer-head {
    padding: 23px clamp(16px, 3vw, 32px) 14px;
    border: 0;
  }
  .workspace-view .drawer-title {
    font-size: 23px;
    font-weight: 650;
    letter-spacing: -0.025em;
  }
  .workspace-view .drawer-sub {
    color: var(--ink-secondary);
    font-size: 13px;
    margin-top: 5px;
  }
  .workspace-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 22px;
  }
  .workspace-tab {
    appearance: none;
    padding: 8px 0;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--ink-secondary);
    font: inherit;
    cursor: pointer;
  }
  .workspace-tab.active {
    border-bottom-color: var(--ink);
    font-weight: 650;
    color: var(--ink);
  }
  .nav-item[aria-current="true"] {
    background: var(--surface-active);
  }
  .source-reader,
  .source-reader-inspection {
    max-width: 72ch;
    color: var(--ink);
    font-size: 15px;
    line-height: 1.72;
    overflow-wrap: anywhere;
  }
  .source-reader-path {
    font-family: var(--font-mono);
    color: var(--ink-secondary);
    font-size: 11px;
    margin-bottom: 12px;
  }
  .source-reader-path:empty {
    display: none;
  }
  .source-reader h1,
  .source-reader h2,
  .source-reader h3 {
    margin: 1.35em 0 0.4em;
    line-height: 1.27;
  }
  .source-reader h1:first-child {
    margin-top: 0;
  }
  .source-reader pre {
    overflow: auto;
    padding: 12px;
    background: var(--surface-subtle);
  }
  .source-reader table {
    border-collapse: collapse;
    display: block;
    overflow: auto;
  }
  .source-reader th, .source-reader td {
    padding: 6px 10px;
    border: 1px solid var(--border);
  }
  .source-reader-inspection {
    margin-top: 24px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .source-reader-inspection summary {
    font-size: 13px;
    cursor: pointer;
  }
  .delivery-layout {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 335px), 1fr));
    gap: clamp(20px, 3vw, 36px);
    align-content: start;
  }
  .delivery-section {
    padding-block: 16px;
    border-bottom: 1px solid var(--border);
  }
  .delivery-section:first-child {
    padding-top: 0;
  }
  .delivery-section-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    margin-bottom: 10px;
  }
  .delivery-section h4,
  .delivery-preview h4 {
    font-size: 14px;
    font-weight: 650;
    margin: 0 0 10px;
  }
  .delivery-section-head h4 {
    margin: 0;
  }
  .delivery-note,
  .delivery-empty,
  .delivery-options label {
    font-size: 12px;
    line-height: 1.5;
    color: var(--ink-secondary);
  }
  .delivery-options {
    margin-top: 10px;
  }
  .delivery-options summary,
  .delivery-capcut summary {
    color: var(--ink-secondary);
    cursor: pointer;
  }
  .delivery-options .export-grid {
    margin-top: 10px;
  }
  .delivery-options .search-input {
    margin-top: 4px;
    height: 32px;
  }
  .delivery-preview {
    min-width: 0;
    min-height: 156px;
    padding: 14px 16px;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--surface-subtle);
  }
  .delivery-empty {
    margin-block: 16px;
  }

  .segmented-tabs {
    display: inline-flex;
    padding: 3px;
    border-radius: 10px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    margin-bottom: 14px;
    gap: 2px;
  }
  .seg-tab {
    height: 28px;
    padding: 0 13px;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--ink-secondary);
    font-size: 12px;
    font-weight: 550;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: all 0.14s ease;
  }
  .seg-tab:hover {
    color: var(--ink);
  }
  .seg-tab.active {
    background: var(--surface);
    color: var(--ink);
    font-weight: 650;
    box-shadow: none;
  }

  .filter-bar {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 16px;
  }
  .search-input {
    width: 100%;
    height: 36px;
    padding: 0 12px;
    border-radius: 9px;
    border: 1px solid var(--border-strong);
    background: var(--surface-subtle);
    font-size: 13px;
    outline: none;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .search-input:focus {
    border-color: var(--accent);
    background: var(--surface);
  }
  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .filter-chip {
    height: 27px;
    padding: 0 11px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--border);
    background: transparent;
    color: var(--ink-secondary);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.12s ease;
  }
  .filter-chip:hover {
    border-color: var(--border-strong);
    color: var(--ink);
  }
  .filter-chip.active {
    background: var(--ink);
    color: var(--surface);
    border-color: transparent;
    font-weight: 600;
  }

  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(218px, 1fr));
    gap: 14px;
  }
  .tpl-card {
    border-radius: 13px;
    border: 1px solid var(--border);
    background: var(--surface);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    cursor: pointer;
    transition: transform 0.18s cubic-bezier(0.2, 0.85, 0.25, 1), box-shadow 0.18s ease, border-color 0.15s ease;
  }
  .tpl-card:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
    border-color: var(--border-strong);
  }
  .tpl-card.active {
    border-color: var(--accent);
    box-shadow: 0 0 0 1.5px var(--accent);
  }
  .tpl-status-badge {
    font-size: 11px;
    font-weight: 600;
    padding: 4px 8px;
    border-radius: var(--radius-pill);
    text-align: center;
    width: 100%;
    box-sizing: border-box;
    display: inline-block;
  }
  .tpl-status-badge.active {
    background: var(--accent-soft);
    color: var(--accent);
    border: 1px solid var(--accent);
  }
  .tpl-btn-apply {
    width: 100%;
    font-weight: 600;
  }
  .tpl-thumb-wrap {
    aspect-ratio: 4 / 3;
    background: var(--surface-subtle);
    overflow: hidden;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tpl-thumb-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    display: block;
    transition: transform 0.28s ease;
  }
  .tpl-thumb-wrap.is-wide img {
    object-fit: contain;
    object-position: center;
    padding: 8px;
  }
  .tpl-card:hover .tpl-thumb-wrap img {
    transform: scale(1.03);
  }
  .tpl-aspect-tag {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 2px 7px;
    border-radius: var(--radius-pill);
    background: rgba(15, 18, 26, 0.72);
    color: #fff;
    font-size: 10px;
    font-family: var(--font-mono);
    backdrop-filter: blur(6px);
  }
  .sample-gallery-item .tpl-thumb-wrap img {
    object-fit: contain;
    object-position: center;
  }
  .sample-gallery-item .tpl-card-body {
    padding-inline: 0;
  }
  .sample-gallery-item :where(.tpl-card-name, .tpl-card-desc) {
    margin: 0;
  }
  .tpl-card-body {
    padding: 11px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex: 1;
  }
  .tpl-card-name {
    font-size: 13px;
    font-weight: 650;
    line-height: 1.35;
  }
  .tpl-card-desc {
    font-size: 11.5px;
    color: var(--ink-muted);
    line-height: 1.45;
    flex: 1;
  }
  .tpl-card-actions {
    display: flex;
    gap: 6px;
    margin-top: 6px;
  }
  .tpl-card-actions .btn {
    flex: 1;
    justify-content: center;
  }

  .pack-strip {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 12px;
  }
  .pack-card {
    padding: 14px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .pack-actions { display: flex; align-items: start; justify-content: space-between; gap: var(--space-2); }
  .pack-actions summary { cursor: pointer; padding-block: 4px; color: var(--ink-secondary); font-size: 12px; }
  .pack-members { display: grid; padding-block: 4px; }
  .pack-members button { justify-content: start; white-space: normal; text-align: left; height: auto; }
  .pack-card-title {
    font-size: 13px;
    font-weight: 650;
    line-height: 1.35;
  }
  .pack-card-desc {
    font-size: 11.5px;
    color: var(--ink-muted);
    line-height: 1.5;
    flex: 1;
  }

  .stage-wrap > .radar-drawer.open { overflow: hidden; z-index: 0; }
  .radar-heading, .radar-panel {
    width: 100%;
    max-width: 920px;
    margin-inline: auto;
  }
  .radar-heading {
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding: 24px 28px 14px;
  }
  .radar-heading h2 {
    margin: 0;
    color: var(--ink);
    font-size: 24px;
    line-height: 1.3;
    font-weight: 650;
  }
  .radar-heading h2:focus { outline: none; }
  .radar-range, #radar-status {
    font-size: 12px;
    color: var(--ink-secondary);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .radar-back {
    margin-left: auto;
    align-self: center;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px 0 5px 8px;
    border: 0;
    color: var(--ink-secondary);
    background: transparent;
    font: inherit;
    font-size: 12px;
    cursor: pointer;
  }
  .radar-back:hover { color: var(--ink); text-decoration: underline; }
  .radar-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .radar-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 26px 14px;
    border-bottom: 1px solid var(--border);
  }
  .radar-toolbar select, .radar-refresh, .radar-draft {
    font: inherit;
    font-size: 12px;
    line-height: 1.4;
    cursor: pointer;
    color: var(--ink-secondary);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 6px;
  }
  .radar-toolbar select {
    height: 30px;
    padding-inline: 8px 4px;
  }
  .radar-update {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .radar-refresh {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 30px;
    padding: 3px 8px;
  }
  .radar-refresh:disabled, .radar-draft:disabled { opacity: .55; cursor: progress; }
  .radar-feed { overflow: auto; min-height: 0; overscroll-behavior: contain; }
  .radar-story {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 20px;
    align-items: center;
    margin: 0 26px;
    padding: 14px 0;
    border-bottom: 1px solid var(--border-subtle);
  }
  .radar-story:last-child { border-bottom: 0; }
  .radar-byline {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 10px;
    color: var(--ink-secondary);
    font-size: 11.5px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }
  .radar-byline span { font-weight: 600; }
  .radar-byline time::before { content: '·'; margin-right: 8px; }
  .radar-story h3 { margin: 4px 0; font-size: 16px; font-weight: 620; line-height: 1.46; overflow-wrap: anywhere; }
  .radar-story h3 a { color: var(--ink); text-decoration: none; }
  .radar-story h3 a:hover, .radar-discussion:hover { text-decoration: underline; text-underline-offset: 3px; }
  .radar-story p {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
    margin: 0;
    color: var(--ink-secondary);
    font-size: 13px;
    line-height: 1.55;
  }
  .radar-discussion { color: var(--ink-secondary); text-decoration: underline; text-underline-offset: 2px; }
  .radar-draft { padding: 6px 3px; white-space: nowrap; background: transparent; border-color: transparent; }
  .radar-draft::before { content: '+'; margin-right: 4px; }
  .radar-draft:hover, .radar-refresh:hover { color: var(--ink); border-color: var(--border-strong); background: var(--surface-subtle); }
  .radar-empty { margin: 22px 26px; font-size: 13px; color: var(--ink-secondary); }
  .radar-empty a { color: var(--ink); }
  @media (max-width: 600px) {
    .radar-heading { gap: 8px; padding: 14px 14px 10px; }
    .radar-heading h2 { font-size: 19px; }
    .radar-toolbar { padding: 0 14px 12px; gap: 6px; }
    .radar-update { gap: 5px; }
    #radar-status { display: none; }
    .radar-story { margin-inline: 14px; padding-block: 10px 13px; gap: 2px 8px; }
    .radar-story-text { display: contents; }
    .radar-byline, .radar-draft { grid-row: 1; }
    .radar-draft { grid-column: 2; padding: 6px 0 6px 4px; }
    .radar-story h3, .radar-story p { grid-column: 1 / -1; }
    .radar-story h3 { font-size: 15px; margin: 0; }
    .radar-empty { margin: 18px 14px; }
  }

  /* Form / Inspector Cards */
  .section-block {
    padding: 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    margin-bottom: 14px;
  }
  .section-block h4 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 650;
  }
  .section-block p {
    margin: 0 0 10px;
    font-size: 12px;
    color: var(--ink-secondary);
    line-height: 1.5;
  }
  .export-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .export-grid .btn-wide {
    grid-column: 1 / -1;
    justify-content: center;
  }
  .field-label {
    display: block;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink-secondary);
    margin: 10px 0 5px;
  }
  .textarea-clean {
    width: 100%;
    min-height: 120px;
    padding: 10px 12px;
    border-radius: 9px;
    border: 1px solid var(--border-strong);
    background: var(--surface);
    font-size: 12.5px;
    line-height: 1.55;
    resize: vertical;
    outline: none;
  }
  .textarea-clean:focus {
    border-color: var(--accent);
  }
  .code-editor {
    width: 100%;
    height: calc(100vh - 190px);
    padding: 14px;
    border-radius: 9px;
    border: 1px solid var(--border-strong);
    background: var(--surface-subtle);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.6;
    resize: none;
    outline: none;
  }

  /* Modals & Command Palette (⌘K) */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.36);
    backdrop-filter: blur(5px);
    display: none;
    align-items: flex-start;
    justify-content: center;
    padding-top: 10vh;
    z-index: 90;
  }
  .modal-backdrop.open {
    display: flex;
  }
  .cmdk-box {
    width: 560px;
    max-width: 92vw;
    background: var(--surface-elev);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    overflow: hidden;
    animation: popIn 0.14s ease-out;
  }
  .cmdk-input {
    width: 100%;
    height: 48px;
    padding: 0 18px;
    border: none;
    border-bottom: 1px solid var(--border);
    background: transparent;
    font-size: 14px;
    outline: none;
  }
  .cmdk-list {
    max-height: 370px;
    overflow-y: auto;
    padding: 8px;
  }
  .cmdk-item {
    width: 100%;
    border: none;
    background: transparent;
    border-radius: 8px;
    padding: 9px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
    cursor: pointer;
    font-size: 13px;
    color: var(--ink);
  }
  .cmdk-item:hover, .cmdk-item.focused {
    background: var(--surface-active);
  }
  .cmdk-kbd {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink-muted);
    padding: 2px 7px;
    border-radius: 5px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
  }

  .dialog-box {
    width: 540px;
    max-width: 92vw;
    max-height: 82vh;
    background: var(--surface-elev);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: popIn 0.15s ease-out;
  }

  .preset-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin: 6px 0 12px;
  }
  .preset-option {
    padding: 10px 11px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    text-align: left;
    cursor: pointer;
    transition: border-color 0.12s ease, background 0.12s ease, transform 0.1s ease;
  }
  .preset-option:hover {
    border-color: var(--border-strong);
  }
  .preset-option.active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .preset-option strong {
    display: block;
    font-size: 12.5px;
    margin-bottom: 3px;
  }
  .preset-option span {
    font-size: 11px;
    color: var(--ink-muted);
    line-height: 1.35;
  }

  /* Drag-and-Drop File Intake Glass Overlay */
  .drop-overlay {
    position: fixed;
    inset: 0;
    background: var(--accent-soft);
    backdrop-filter: blur(8px);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 110;
    pointer-events: none;
  }
  .drop-overlay.active {
    display: flex;
  }
  .drop-card {
    padding: 28px 42px;
    border-radius: 20px;
    background: var(--surface-elev);
    border: 2px dashed var(--accent);
    box-shadow: var(--shadow-lg);
    text-align: center;
  }
  .drop-card strong {
    display: block;
    font-size: 16px;
    margin-bottom: 6px;
  }
  .drop-card span {
    font-size: 12.5px;
    color: var(--ink-secondary);
  }

  .media-preview-box video,
  .media-preview-box img {
    width: 100%;
    max-height: 360px;
    border-radius: 9px;
    object-fit: contain;
  }
  .media-preview-box video {
    background: #000;
  }

  .export-preview-card {
    display: grid;
    justify-items: start;
    gap: 8px;
    overflow-wrap: anywhere;
  }


  /* Keep notifications above the chat composer when the panel is open. */
  #toast {
    position: fixed;
    top: auto;
    bottom: 64px;
    left: auto;
    right: 24px;
    padding: 8px 15px;
    border-radius: var(--radius-pill);
    background: var(--surface-elev);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-md);
    font-size: 12px;
    font-weight: 550;
    color: var(--ink);
    z-index: 120;
    opacity: 0;
    transform: translateX(-50%) translateY(-8px);
    pointer-events: none;
    transition: opacity 0.18s ease, transform 0.18s ease;
    max-width: min(520px, 88vw);
    white-space: normal;
    line-height: 1.45;
    text-align: center;
  }
  body:has(.chat-panel:not(.collapsed)) #toast {
    top: 58px;
    bottom: auto;
  }
  #toast.show {
    opacity: 1;
    transform: translateY(0);
  }

  /* =======================================================================
   * CONVERSATIONAL CREATION & CHAT CO-PILOT ("1+1" Real AI + Model Settings)
   * ======================================================================= */
  .chat-panel {
    width: var(--workbench-width, 400px);
    height: 100%;
    background: var(--sidebar-bg);
    border-left: 1px solid var(--border);
    box-shadow: -8px 0 28px rgba(15, 23, 42, 0.045);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    transition: width var(--duration-normal) var(--ease-spring), opacity var(--duration-normal) ease, box-shadow var(--duration-normal) ease;
    z-index: 10;
    position: relative;
  }
  .chat-panel.collapsed {
    visibility: hidden;
    width: 0 !important;
    min-width: 0 !important;
    border-left: none !important;
    border-left-width: 0 !important;
    border: none !important;
    overflow: hidden !important;
    opacity: 0 !important;
    pointer-events: none !important;
    box-shadow: none !important;
  }
  .chat-panel-head {
    height: 44px;
    padding: 0 8px 0 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid var(--border);
    background: var(--chrome-bg);
    flex-shrink: 0;
  }
  .chat-title-group {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .chat-title-text {
    font-size: 13px;
    font-weight: 650;
    color: var(--ink);
    white-space: nowrap;
  }
  .chat-slide-badge {
    font-size: 10.5px;
    font-family: var(--font-mono);
    font-feature-settings: var(--font-features-numbers);
    padding: 2px 6px;
    border-radius: 5px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    color: var(--ink-muted);
    font-weight: 550;
    white-space: nowrap;
  }
  .chat-preset-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .chat-preset-pill {
    font-size: 11px;
    padding: 3px 8px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--ink-secondary);
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.14s ease;
  }
  .chat-preset-pill:hover,
  .chat-preset-pill.active {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--accent-soft);
  }
  .chat-cfg-input {
    width: 100%;
    height: 29px;
    padding: 0 9px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--ink);
    font-size: 11.5px;
    font-family: var(--font-mono);
    outline: none;
  }
  .chat-cfg-input:focus {
    border-color: var(--accent);
    background: var(--surface-elev);
  }
  .chat-cfg-row {
    display: grid;
    grid-template-columns: 1fr 110px;
    gap: 6px;
  }
  .chat-cfg-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-top: 2px;
  }
  .chat-pills-strip {
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    gap: 5px;
    padding: 8px 26px 8px 12px;
    border-bottom: 1px solid var(--border-subtle);
    background: transparent;
    flex-shrink: 0;
    -webkit-mask-image: linear-gradient(to right, #000 88%, transparent 100%);
    mask-image: linear-gradient(to right, #000 88%, transparent 100%);
  }
  .chat-pills-strip::-webkit-scrollbar {
    display: none;
  }
  .chat-action-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    flex-shrink: 0;
    font-size: 11px;
    padding: 4px 9px;
    border-radius: var(--radius-pill);
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--ink-secondary);
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .chat-action-chip:hover {
    border-color: var(--border-strong);
    color: var(--ink);
    background: var(--surface-elev);
  }
  .chat-messages-wrap {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .chat-msg {
    max-width: 94%;
    padding: 10px 13px;
    border-radius: var(--radius-md);
    font-size: 12.5px;
    line-height: 1.55;
    word-break: break-word;
  }
  .chat-msg.user {
    align-self: flex-end;
    background: var(--accent);
    color: var(--accent-ink);
    border-bottom-right-radius: 4px;
  }
  .chat-msg.ai {
    align-self: flex-start;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--ink);
    border-bottom-left-radius: 4px;
    box-shadow: var(--shadow-sm);
  }
  .chat-engine-tag {
    display: inline-block;
    font-size: 10px;
    font-weight: 600;
    padding: 1.5px 6px;
    border-radius: var(--radius-pill);
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    color: var(--ink-muted);
    margin-bottom: 5px;
  }
  .chat-diff-card {
    margin-top: 8px;
    padding: 10px 12px;
    border-radius: var(--radius-sm);
    background: var(--surface-subtle);
    border: 1px solid var(--border-strong);
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 11.5px;
  }
  .chat-diff-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .chat-diff-title-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .chat-diff-badge {
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--accent-soft);
    color: var(--accent);
  }
  .chat-diff-text {
    color: var(--ink);
    font-weight: 600;
    font-size: 11.5px;
  }
  .chat-diff-view-toggle {
    display: inline-flex;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-pill);
    padding: 1.5px;
    gap: 2px;
  }
  .chat-diff-tab {
    font-size: 10px;
    padding: 2px 7px;
    border-radius: var(--radius-pill);
    border: none;
    background: transparent;
    color: var(--ink-muted);
    cursor: pointer;
    font-weight: 550;
    transition: all 0.12s ease;
  }
  .chat-diff-tab.active {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .chat-diff-body {
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .chat-diff-lines {
    font-family: var(--font-mono);
    font-size: 10.5px;
    line-height: 1.45;
    color: var(--ink-secondary);
    padding: 6px 8px;
    max-height: 220px;
    overflow-y: auto;
  }
  .chat-diff-line-add {
    color: var(--live);
    background: rgba(34, 197, 94, 0.08);
    border-radius: 2px;
    padding: 1px 3px;
  }
  .chat-diff-line-del {
    color: var(--hot);
    background: rgba(239, 68, 68, 0.08);
    opacity: 0.85;
    border-radius: 2px;
    padding: 1px 3px;
  }
  .chat-diff-side-by-side {
    display: grid;
    grid-template-columns: 1fr 1fr;
    font-family: var(--font-mono);
    font-size: 10px;
    line-height: 1.45;
    max-height: 240px;
    overflow-y: auto;
    border-top: 1px solid var(--border);
  }
  .chat-diff-side-col {
    padding: 6px 8px;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }
  .chat-diff-side-col.before {
    background: rgba(239, 68, 68, 0.03);
    border-right: 1px solid var(--border);
    color: var(--ink-secondary);
  }
  .chat-diff-side-col.after {
    background: rgba(34, 197, 94, 0.04);
    color: var(--ink);
  }
  .chat-diff-col-head {
    font-weight: 700;
    font-size: 9.5px;
    text-transform: uppercase;
    padding-bottom: 4px;
    margin-bottom: 4px;
    border-bottom: 1px dashed var(--border);
  }
  .chat-diff-col-head.before { color: var(--hot); }
  .chat-diff-col-head.after { color: var(--live); }
  .chat-diff-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 4px;
    border-top: 1px solid var(--border);
  }
  .chat-diff-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .chat-diff-actions [hidden] { display: none; }
  .chat-apply-btn {
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 6px;
    background: var(--accent);
    color: var(--accent-ink);
    border: 1px solid var(--accent);
    cursor: pointer;
    font-weight: 600;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: opacity 0.15s ease;
  }
  .chat-apply-btn:hover { opacity: 0.9; }
  .chat-revert-btn, .chat-rollback-btn {
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 6px;
    background: var(--surface);
    border: 1px solid var(--border-strong);
    color: var(--ink-secondary);
    cursor: pointer;
    font-weight: 600;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: all 0.15s ease;
  }
  .chat-revert-btn:hover, .chat-rollback-btn:hover {
    color: var(--hot);
    border-color: var(--hot);
    background: var(--hot-soft);
  }
  .chat-status-pill {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: var(--radius-pill);
    background: var(--surface-subtle);
    color: var(--ink-muted);
  }
  .chat-status-pill.applied {
    background: rgba(34, 197, 94, 0.12);
    color: var(--live);
  }
  .chat-status-pill.reverted {
    background: rgba(239, 68, 68, 0.1);
    color: var(--hot);
  }
  .chat-progressive-phases {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ink-secondary);
  }
  .typing-cursor {
    display: inline-block;
    width: 2px;
    height: 12px;
    background: var(--accent);
    margin-left: 2px;
    vertical-align: middle;
    animation: typingBlink 0.8s infinite;
  }
  @keyframes typingBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }
  .chat-input-area {
    padding: 6px 12px 12px;
    background: transparent;
    flex-shrink: 0;
  }
  #chat-memory-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--ink-tertiary);
    margin-bottom: 6px;
  }
  #chat-memory-label[hidden] {
    display: none;
  }
  .chat-memory-select {
    flex: 1;
    min-width: 0;
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-subtle);
    color: var(--ink-secondary);
    outline: none;
  }
  .chat-input-textarea {
    width: 100%;
    min-height: 54px;
    max-height: 140px;
    padding: 11px 13px 6px;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 13px;
    line-height: 1.5;
    resize: none;
    outline: none;
    display: block;
    box-shadow: none;
  }
  .chat-input-textarea::placeholder {
    color: var(--ink-tertiary);
  }
  .chat-input-controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 5px 8px 8px 10px;
    margin-top: 0;
    width: 100%;
  }
  .chat-mode-pill {
    flex: 1 1 auto;
    max-width: calc(100% - 38px);
  }
  .chat-mode-select {
    appearance: none;
    -webkit-appearance: none;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 11.5px;
    font-weight: 550;
    flex: 1;
    min-width: 0;
    width: auto;
    max-width: none;
    padding: 0;
    outline: none;
    cursor: pointer;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  /* Fullscreen Presentation Mode */
  .stage-wrap.fullscreen-mode {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    z-index: 9999;
    background: #000000;
  }
  .stage-wrap.fullscreen-mode .stage-dock {
    position: absolute;
    inset: auto 0 8px;
    opacity: 0.15;
    transition: opacity 0.2s ease;
  }
  .stage-wrap.fullscreen-mode .stage-dock:hover,
  .stage-wrap.fullscreen-mode .stage-dock:focus-within {
    opacity: 1;
  }

  /* Responsive breakpoints for sub-1024px screens */
  @media (max-width: 960px) {
    .topbar {
      grid-template-columns: minmax(0, 210px) auto 1fr;
      padding-right: 10px;
      gap: 8px;
    }
    .stage-wrap:not(.fullscreen-mode) { isolation: isolate; }
    .sidebar-scrim:not([hidden]) {
      display: block;
      position: absolute;
      inset: 0;
      z-index: 41;
      background: rgba(18, 20, 24, 0.28);
    }
    #shell-body.settings-open:not(.sidebar-collapsed) > .sidebar { display: flex; }
    .sidebar {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: 42;
      box-shadow: var(--shadow-lg);
    }
    .chat-panel {
      position: absolute;
      top: 0;
      bottom: 0;
      right: 0;
      z-index: 40;
      width: min(380px, 100vw);
      box-shadow: var(--shadow-lg);
    }
  }
  @media (max-width: 640px) {
    .topbar {
      grid-template-columns: minmax(82px, 1fr) auto auto;
      padding-right: 5px;
      gap: 3px;
    }
    .topbar-left { padding-inline: 3px; }
    .topbar-right { gap: 1px; }
    .topbar-right .btn { padding-inline: 7px; }
    .topbar-right .btn-ghost span { display: none; }
    .loop-stepper { gap: 0; }
    .loop-stepper .loop-step { padding-inline: 6px; }
    .loop-stepper .active::after { left: 5px; right: 5px; }
    .workspace-tab-button { padding-inline: 3px; }
    .ai-popover { right: 5px; width: min(428px, calc(100vw - 10px)); }
    .stage-dock {
      max-width: calc(100% - 12px);
      padding: 0 4px;
    }
    .stage-status-bar {
      gap: 6px;
      padding-inline: 8px;
    }
    .stage-sync-message {
      display: none;
    }
  }
  @media (pointer: coarse) {
    .topbar .icon-btn, .topbar .btn, .settings-nav button, .sidebar-skills,
    .portfolio-controls .icon-btn, .stage-dock .icon-btn, .stage-dock .btn {
      min-height: var(--touch-size);
    }
    .topbar .icon-btn, .stage-dock .icon-btn { min-width: var(--touch-size); }
    .topbar .workspace-menu-trigger { min-width: 32px; }
    .stage-dock { min-height: 48px; }
    .drawer-body :is(input, select, textarea), .settings-content :is(input, select, textarea) { font-size: 16px; }
  }
  ${WORKBENCH_CSS}
  ${JOBS_ROOM_CSS}
  ${WORKSPACE_INTERACTION_CSS}
  .wb-composer-card .chat-input-textarea:focus,
  .wb-composer-card .chat-input-textarea:focus-visible,
  .wb-composer-card .wb-composer-input:focus,
  .wb-composer-card .wb-composer-input:focus-visible,
  .wb-composer-card .chat-mode-select:focus,
  .wb-composer-card .chat-mode-select:focus-visible,
  .wb-composer-card .wb-agent-select:focus,
  .wb-composer-card .wb-agent-select:focus-visible {
    outline: none;
    border: 0;
    box-shadow: none;
  }

  /* AI Spatial Presence Pulse + Inline Undo */
  .stage-viewport.ai-pulse {
    box-shadow: inset 0 0 0 2px rgba(26, 115, 232, 0.55), 0 0 0 3px rgba(26, 115, 232, 0.12);
    animation: aimakeAiPresence 1.6s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes aimakeAiPresence {
    0% {
      box-shadow: inset 0 0 0 2px rgba(26, 115, 232, 0.78), 0 0 0 5px rgba(26, 115, 232, 0.22);
    }
    100% {
      box-shadow: inset 0 0 0 1px rgba(26, 115, 232, 0), 0 0 0 0 rgba(26, 115, 232, 0);
    }
  }
  .stage-sync-message {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .live-sync-undo {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--ink);
    font-size: 11px;
    font-weight: 550;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .live-sync-undo:hover {
    background: var(--surface-hover);
    border-color: var(--accent);
    color: var(--accent);
  }
  .live-sync-undo[hidden] {
    display: none;
  }

  /* Cursor-style Canvas Inline AI Micro-Edit Bar (⌘⇧K) */
  .inline-ai-bar {
    position: absolute;
    left: 50%;
    bottom: 18px;
    transform: translateX(-50%) translateY(8px);
    width: min(620px, calc(100% - 32px));
    background: var(--surface-elev, #ffffff);
    border: 1px solid var(--border-strong);
    border-radius: 14px;
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06);
    padding: 10px 12px;
    z-index: 42;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.16s ease, transform 0.16s ease;
  }
  .inline-ai-bar.open {
    opacity: 1;
    pointer-events: auto;
    transform: translateX(-50%) translateY(0);
  }
  .inline-ai-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .inline-ai-badge {
    flex-shrink: 0;
    font-size: 11px;
    font-weight: 600;
    color: var(--accent, #1a73e8);
    background: rgba(26, 115, 232, 0.08);
    border: 1px solid rgba(26, 115, 232, 0.2);
    border-radius: 7px;
    padding: 3px 7px;
    font-family: var(--font-mono, ui-monospace, monospace);
  }
  .inline-ai-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--ink, #202124);
    font-size: 13px;
    line-height: 1.45;
    padding: 4px 2px;
  }
  .inline-ai-input::placeholder {
    color: var(--ink-muted, #6b7280);
  }
  .inline-ai-result {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-secondary);
  }
  .inline-ai-result[hidden] {
    display: none;
  }
  .inline-ai-diff-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
  }

  /* Screen Studio / Descript Director Coordinate Picker */
  .director-pick-overlay {
    position: absolute;
    inset: 0;
    z-index: 36;
    display: none;
    cursor: crosshair;
    background: rgba(26, 115, 232, 0.04);
    border: 1.5px dashed rgba(26, 115, 232, 0.55);
  }
  .director-pick-overlay.active {
    display: block;
  }
  .director-pick-hint {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(20, 22, 26, 0.88);
    color: #ffffff;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.01em;
    pointer-events: none;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
  }
  .director-pick-ripple {
    position: absolute;
    width: 18px;
    height: 18px;
    margin-left: -9px;
    margin-top: -9px;
    border-radius: 999px;
    border: 2px solid #1a73e8;
    background: rgba(26, 115, 232, 0.25);
    pointer-events: none;
    animation: aimakePickRipple 0.7s ease-out forwards;
  }
  @keyframes aimakePickRipple {
    0% {
      transform: scale(0.4);
      opacity: 1;
    }
    100% {
      transform: scale(2.4);
      opacity: 0;
    }
  }
  #btn-director-pick[aria-pressed="true"] {
    background: rgba(26, 115, 232, 0.12);
    color: var(--accent, #1a73e8);
    border-color: rgba(26, 115, 232, 0.35);
  }
`;
