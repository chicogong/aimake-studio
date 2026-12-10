import { lucideIcon } from './icons.js';

export const WORKBENCH_TABS_MARKUP = `
      <div class="wb-tabs" id="wb-tabs" role="tablist" aria-label="右侧工作台模式">
        <button type="button" class="wb-tab" role="tab" aria-selected="false" data-wb-tab="terminal">
          ${lucideIcon('terminal', 'ic ic-sm')}
          <span>终端</span>
        </button>
        <button type="button" class="wb-tab" role="tab" aria-selected="false" data-wb-tab="acp">
          ${lucideIcon('plug', 'ic ic-sm')}
          <span>ACP</span>
        </button>
        <button type="button" class="wb-tab active" role="tab" aria-selected="true" data-wb-tab="chat">
          ${lucideIcon('pencil', 'ic ic-sm')}
          <span>助手</span>
        </button>
      </div>
`;

export const WORKBENCH_PANELS_MARKUP = `
      <!-- Pane 2: Embedded Interactive PTY Terminal (Inset Rounded Card) -->
      <div class="wb-pane wb-pane-terminal" data-wb-pane="terminal" hidden>
        <div class="wb-terminal-card">
          <div class="wb-term-chrome">
            <div class="wb-preset-group" id="wb-term-presets" role="group" aria-label="终端预设">
              <button type="button" class="wb-term-pill active" data-term-preset="shell">Shell</button>
              <button type="button" class="wb-term-pill" data-term-preset="opencode">OpenCode</button>
              <button type="button" class="wb-term-pill" data-term-preset="codex">Codex</button>
            </div>
            <div class="wb-term-meta">
              <span class="wb-term-live-badge" id="wb-term-status-row" title="终端状态">
                <span class="wb-status-dot" id="wb-term-dot"></span>
                <span class="wb-term-status-text" id="wb-term-status-text">未启动</span>
              </span>
              <a class="wb-term-icon-btn" id="wb-term-ext-link" href="#" target="_blank" rel="noopener" title="在新窗口打开终端" hidden>${lucideIcon('maximize', 'ic ic-sm')}</a>
              <button type="button" class="wb-term-icon-btn" id="btn-wb-term-restart" title="重启终端">${lucideIcon('rotateCcw', 'ic ic-sm')}</button>
              <button type="button" class="wb-term-icon-btn" id="btn-wb-term-stop" title="停止终端">${lucideIcon('x', 'ic ic-sm')}</button>
            </div>
          </div>
          <div class="wb-terminal-stage" id="wb-terminal-stage">
            <div class="wb-terminal-placeholder" id="wb-terminal-placeholder">
              <div class="wb-placeholder-icon">${lucideIcon('terminal', 'ic ic-lg')}</div>
              <p class="wb-placeholder-title">工作区交互式终端</p>
              <p class="wb-placeholder-desc">直接绑定当前工作区，支持 OpenCode、Codex 与 Git。改稿后左侧画布自动热重载。</p>
              <button type="button" class="wb-term-launch-btn" id="btn-wb-term-launch">启动终端</button>
            </div>
            <iframe id="wb-terminal-iframe" class="wb-terminal-iframe" title="Aimake 页内交互式终端" hidden></iframe>
          </div>
        </div>
        <details class="wb-quick-exec" id="wb-quick-exec">
          <summary><span class="wb-quick-exec-prompt">$</span> <span>单次命令执行（无 PTY 回退）</span></summary>
          <div class="wb-quick-exec-body">
            <div class="wb-quick-exec-row">
              <input type="text" class="wb-input" id="wb-exec-input" placeholder="输入工作区 shell 命令，例如 ls -la 或 git status" />
              <button type="button" class="btn btn-xs btn-primary" id="btn-wb-exec-run">运行</button>
            </div>
            <pre class="wb-exec-output" id="wb-exec-output" hidden></pre>
          </div>
        </details>
      </div>

      <!-- Pane 3: Unified Multi-Agent ACP Protocol Workbench (Cursor / Zed / v0 Composer Style) -->
      <div class="wb-pane wb-pane-acp" data-wb-pane="acp" hidden>
        <div class="wb-acp-log" id="wb-acp-log" aria-live="polite">
          <div class="wb-trace-welcome">
            <div class="wb-welcome-mark">${lucideIcon('workflow', 'ic ic-lg')}</div>
            <div class="wb-trace-welcome-title">ACP 多代理工作台</div>
            <p class="wb-trace-welcome-desc">标准 JSON-RPC 2.0 管道直连本地 CLI，自动折叠思考链并同步分镜到左侧画布。</p>
            <div class="wb-starter-list">
              <button type="button" class="wb-starter-chip" data-wb-starter="读取当前工作区素材，提炼 3 个核心结论并优化当前页排版">优化当前页排版并提炼核心结论</button>
              <button type="button" class="wb-starter-chip" data-wb-starter="根据当前作品主题，新增一页三栏对比卡片并保持风格一致">新增一页三栏对比卡片</button>
              <button type="button" class="wb-starter-chip" data-wb-starter="把当前幻灯片文案精修得更克制、去 AI 味，并保留数据引用">精修文案去 AI 味并保留引用</button>
            </div>
          </div>
        </div>

        <div class="wb-acp-composer">
          <div class="wb-composer-card">
            <textarea class="wb-composer-input" id="wb-acp-input" rows="2" placeholder="向 ACP 代理下达创作或改稿指令…"></textarea>
            <div class="wb-composer-bar">
              <div class="wb-composer-left">
                <div class="wb-agent-pill" title="选择本地 ACP 代理">
                  <span class="wb-status-dot" id="wb-acp-dot"></span>
                  <select class="wb-agent-select" id="wb-acp-provider" aria-label="ACP 协议代理">
                    <option value="aimake">Aimake ACP</option>
                    <option value="opencode">OpenCode</option>
                    <option value="agy">Antigravity (agy)</option>
                    <option value="codebuddy">CodeBuddy</option>
                    <option value="codex">Codex</option>
                    <option value="claude">Claude Code</option>
                    <option value="gemini">Gemini CLI</option>
                  </select>
                  ${lucideIcon('chevronDown', 'ic ic-sm wb-select-chevron')}
                </div>
                <button type="button" class="wb-ghost-pill" id="btn-wb-acp-connect" title="建立 ACP 会话">连接</button>
                <button type="button" class="wb-ghost-pill" id="btn-wb-acp-disconnect" title="断开当前 ACP 会话" hidden>断开</button>
              </div>
              <div class="wb-composer-right">
                <label class="wb-sync-toggle" title="生成分镜后自动同步到左侧画布">
                  <input type="checkbox" id="wb-acp-auto-apply" checked />
                  <span>自动同步</span>
                </label>
                <button type="button" class="wb-ghost-pill wb-cancel-pill" id="btn-wb-acp-cancel" hidden>停止</button>
                <button type="button" class="wb-send-btn" id="btn-wb-acp-send" title="发送 ACP 指令 (Enter)" aria-label="发送 ACP">
                  ${lucideIcon('send', 'ic ic-sm')}
                </button>
              </div>
            </div>
          </div>
          <div class="wb-acp-foot-status" id="wb-acp-status-row">
            <span class="wb-status-text" id="wb-acp-status-text">就绪 · 发送指令时自动握手连接</span>
          </div>
        </div>
      </div>
`;

export const WORKBENCH_CSS = `
  /* =======================================================================
   * IN-PAGE DOCKED WORKBENCH (Zed / Cursor / Linear Inspired Aesthetic)
   * ======================================================================= */
  .wb-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .chat-panel.workbench-wide {
    width: var(--workbench-wide-width, 520px);
  }
  .chat-panel.is-resizing {
    transition: none !important;
  }
  .workbench-resize-handle {
    position: absolute;
    left: -3px;
    top: 0;
    bottom: 0;
    width: 6px;
    cursor: col-resize;
    z-index: 20;
    background: transparent;
    transition: background 0.15s ease;
  }
  .workbench-resize-handle:hover,
  .chat-panel.is-resizing .workbench-resize-handle {
    background: var(--accent);
    opacity: 0.35;
  }

  /* Single-row Header Segmented Switcher */
  .wb-tabs {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: 9px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
  }
  .wb-tab {
    height: 26px;
    padding: 0 10px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: var(--ink-secondary);
    font-size: 12px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.14s ease;
  }
  .wb-tab:hover {
    color: var(--ink);
  }
  .wb-tab.active {
    background: var(--surface);
    color: var(--ink);
    border-color: var(--border);
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  }
  .wb-head-actions {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }
  .wb-head-actions .icon-btn {
    width: 28px;
    height: 28px;
  }

  .wb-pane {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* ---- Embedded Terminal Pane: Inset Rounded Dark Card ---- */
  .wb-pane-terminal {
    padding: 10px 10px 8px;
    gap: 8px;
    background: var(--sidebar-bg);
  }
  .wb-terminal-card {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: 12px;
    background: #111318;
    border: 1px solid rgba(255, 255, 255, 0.09);
    box-shadow: 0 4px 18px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    overflow: hidden;
  }
  .wb-term-chrome {
    height: 38px;
    padding: 0 8px 0 10px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: #171a21;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    flex-shrink: 0;
  }
  .wb-preset-group {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
  }
  .wb-term-pill {
    height: 24px;
    padding: 0 9px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: #94a3b8;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.12s ease;
  }
  .wb-term-pill:hover:not(:disabled) {
    color: #e2e8f0;
    background: rgba(255, 255, 255, 0.06);
  }
  .wb-term-pill.active {
    background: rgba(255, 255, 255, 0.12);
    color: #f8fafc;
    border-color: rgba(255, 255, 255, 0.10);
    font-weight: 600;
  }
  .wb-term-pill:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  .wb-term-meta {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }
  .wb-term-live-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 7px;
    margin-right: 2px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    font-size: 10.5px;
    font-family: var(--font-mono);
    color: #94a3b8;
    max-width: 130px;
  }
  .wb-term-status-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wb-term-icon-btn {
    width: 24px;
    height: 24px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #94a3b8;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    text-decoration: none;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .wb-term-icon-btn:hover {
    background: rgba(255, 255, 255, 0.09);
    color: #f8fafc;
  }
  .wb-status-dot {
    width: 6.5px;
    height: 6.5px;
    border-radius: 50%;
    background: var(--ink-muted);
    flex-shrink: 0;
  }
  .wb-status-dot.live {
    background: #34d399;
    box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.18);
  }
  .wb-status-dot.busy {
    background: #818cf8;
    animation: aimakePulse 1.2s infinite;
  }
  .wb-terminal-stage {
    flex: 1;
    min-height: 0;
    position: relative;
    background: #111318;
    padding: 6px 8px 8px;
    display: flex;
    flex-direction: column;
  }
  .wb-terminal-placeholder {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 24px 20px;
    text-align: center;
    color: #cbd5e1;
  }
  .wb-placeholder-icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #e2e8f0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 2px;
  }
  .wb-placeholder-title {
    margin: 0;
    font-size: 13.5px;
    font-weight: 600;
    color: #f8fafc;
  }
  .wb-placeholder-desc {
    margin: 0 0 8px;
    font-size: 12px;
    line-height: 1.55;
    color: #94a3b8;
    max-width: 280px;
  }
  .wb-term-launch-btn {
    height: 30px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: #f8fafc;
    color: #0f172a;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.12s ease, transform 0.12s ease;
  }
  .wb-term-launch-btn:hover {
    opacity: 0.92;
  }
  .wb-terminal-iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
    background: #111318;
  }
  .wb-quick-exec {
    border-radius: 9px;
    border: 1px solid var(--border-subtle);
    background: var(--surface);
    flex-shrink: 0;
    overflow: hidden;
  }
  .wb-quick-exec summary {
    list-style: none;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 11px;
    font-size: 11.5px;
    color: var(--ink-muted);
    cursor: pointer;
    user-select: none;
    transition: color 0.12s ease;
  }
  .wb-quick-exec summary::-webkit-details-marker {
    display: none;
  }
  .wb-quick-exec summary:hover {
    color: var(--ink);
  }
  .wb-quick-exec-prompt {
    font-family: var(--font-mono);
    font-weight: 700;
    color: var(--ink-secondary);
  }
  .wb-quick-exec-body {
    padding: 0 10px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .wb-quick-exec-row {
    display: flex;
    gap: 6px;
  }
  .wb-input {
    flex: 1;
    min-width: 0;
    height: 28px;
    padding: 0 9px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 11.5px;
    outline: none;
  }
  .wb-input:focus {
    border-color: var(--border-strong);
    background: var(--surface);
  }
  .wb-exec-output {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    background: #111318;
    color: #e2e8f0;
    font-family: var(--font-mono);
    font-size: 11px;
    line-height: 1.45;
    max-height: 140px;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }

  /* ---- ACP Pane: Editorial Trace Stream + Floating Cursor-Style Composer ---- */
  .wb-pane-acp {
    background: var(--sidebar-bg);
  }
  .wb-acp-log {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 18px 14px 12px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .wb-trace-welcome {
    margin: auto 0;
    padding: 18px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }
  .wb-welcome-mark {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: var(--surface);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 2px;
  }
  .wb-trace-welcome-title {
    font-size: 14px;
    font-weight: 650;
    color: var(--ink);
    letter-spacing: -0.01em;
  }
  .wb-trace-welcome-desc {
    margin: 0;
    max-width: 310px;
    font-size: 12px;
    line-height: 1.55;
    color: var(--ink-muted);
  }
  .wb-starter-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    max-width: 320px;
    margin-top: 10px;
  }
  .wb-starter-chip {
    width: 100%;
    padding: 8px 12px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-secondary);
    font-size: 12px;
    line-height: 1.4;
    text-align: left;
    cursor: pointer;
    transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease, transform 0.12s ease;
  }
  .wb-starter-chip:hover {
    border-color: var(--border-strong);
    color: var(--ink);
    background: var(--surface-elev);
    transform: translateY(-1px);
  }
  .wb-trace-notice {
    align-self: center;
    font-size: 11px;
    color: var(--ink-muted);
    padding: 2px 10px;
    max-width: 92%;
    text-align: center;
  }
  .wb-trace-user {
    align-self: flex-end;
    max-width: 86%;
    padding: 9px 13px;
    border-radius: 14px 14px 4px 14px;
    background: var(--accent);
    color: var(--accent-ink);
    font-size: 12.5px;
    line-height: 1.5;
    word-break: break-word;
  }
  .wb-trace-turn {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 13px;
    border-radius: 12px;
    border: 1px solid var(--border-subtle);
    background: var(--surface);
  }
  .wb-trace-turn.has-error {
    border-color: rgba(239, 68, 68, 0.32);
    background: rgba(239, 68, 68, 0.035);
  }
  .wb-trace-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .wb-trace-agent {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ink);
  }
  .wb-trace-badge {
    font-size: 10px;
    font-weight: 550;
    padding: 1px 6px;
    border-radius: 999px;
    background: var(--surface-subtle);
    color: var(--ink-muted);
  }
  .wb-trace-state {
    font-size: 10.5px;
    color: var(--ink-muted);
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .wb-trace-state.running {
    color: var(--ink-secondary);
  }
  .wb-trace-state.done {
    color: var(--live);
  }
  .wb-trace-state.error {
    color: var(--hot);
  }

  /* Auto-folding Reasoning Block */
  .wb-trace-reasoning {
    border-radius: 8px;
    border: 1px solid var(--border-subtle);
    background: var(--surface-subtle);
    overflow: hidden;
  }
  .wb-trace-reasoning summary {
    list-style: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 10px;
    font-size: 11.5px;
    font-weight: 500;
    color: var(--ink-secondary);
    cursor: pointer;
    user-select: none;
  }
  .wb-trace-reasoning summary::-webkit-details-marker {
    display: none;
  }
  .wb-trace-reasoning[data-thinking="true"] .wb-reasoning-label {
    background: linear-gradient(90deg, var(--ink-secondary) 0%, var(--ink) 50%, var(--ink-secondary) 100%);
    background-size: 200% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: wbShimmer 1.6s linear infinite;
  }
  .wb-reasoning-chevron {
    font-size: 10px;
    color: var(--ink-muted);
    transition: transform 0.15s ease;
  }
  .wb-trace-reasoning[open] .wb-reasoning-chevron {
    transform: rotate(180deg);
  }
  .wb-trace-reasoning-body {
    margin: 0;
    padding: 7px 10px 8px;
    font-size: 11.5px;
    line-height: 1.55;
    color: var(--ink-secondary);
    white-space: pre-wrap;
    word-break: break-word;
    border-top: 1px dashed var(--border);
    max-height: 180px;
    overflow-y: auto;
  }

  /* Compact Nested Tool Call Capsules */
  .wb-trace-steps {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding-left: 8px;
    border-left: 1.5px solid var(--border);
  }
  .wb-trace-step {
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    background: var(--surface-subtle);
    overflow: hidden;
  }
  .wb-trace-step summary {
    list-style: none;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 9px;
    font-size: 11.5px;
    color: var(--ink);
    cursor: pointer;
    user-select: none;
  }
  .wb-trace-step summary::-webkit-details-marker {
    display: none;
  }
  .wb-step-icon {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 9.5px;
    font-weight: 700;
    flex-shrink: 0;
  }
  .wb-step-icon.running {
    border: 1.5px solid var(--accent);
    border-top-color: transparent;
    animation: wbSpin 0.8s linear infinite;
  }
  .wb-step-icon.completed {
    background: rgba(16, 185, 129, 0.14);
    color: var(--live);
  }
  .wb-step-icon.error {
    background: rgba(239, 68, 68, 0.14);
    color: var(--hot);
  }
  .wb-step-name {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 550;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .wb-step-meta {
    font-size: 10.5px;
    color: var(--ink-muted);
    font-family: var(--font-mono);
    flex-shrink: 0;
  }
  .wb-step-detail {
    padding: 7px 9px;
    border-top: 1px solid var(--border-subtle);
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .wb-step-detail-label {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--ink-muted);
  }
  .wb-step-json {
    margin: 2px 0 0;
    padding: 6px 8px;
    border-radius: 6px;
    background: var(--surface-subtle);
    font-family: var(--font-mono);
    font-size: 10.5px;
    line-height: 1.45;
    color: var(--ink-secondary);
    max-height: 140px;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }

  /* Inline Approval Pill */
  .wb-trace-approval {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 6px 9px;
    border-radius: 8px;
    border: 1px solid rgba(16, 185, 129, 0.25);
    background: rgba(16, 185, 129, 0.06);
    font-size: 11px;
    color: var(--ink-secondary);
  }
  .wb-trace-approval-tag {
    font-size: 10px;
    font-weight: 650;
    color: var(--live);
    background: rgba(16, 185, 129, 0.14);
    padding: 1px 6px;
    border-radius: 999px;
    flex-shrink: 0;
  }

  /* Clean Streaming Answer Body */
  .wb-trace-answer {
    font-size: 12.5px;
    line-height: 1.62;
    color: var(--ink);
    word-break: break-word;
  }
  .wb-trace-answer p {
    margin: 0 0 6px;
  }
  .wb-trace-answer p:last-child {
    margin-bottom: 0;
  }
  .wb-trace-answer code {
    font-family: var(--font-mono);
    font-size: 11.5px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
  }
  .wb-trace-answer pre {
    margin: 6px 0;
    padding: 8px 10px;
    border-radius: 8px;
    background: #111318;
    color: #e2e8f0;
    font-family: var(--font-mono);
    font-size: 11px;
    line-height: 1.5;
    overflow-x: auto;
  }
  .wb-trace-answer pre code {
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
  }
  .wb-trace-answer ul {
    margin: 4px 0 6px;
    padding-left: 18px;
  }
  .wb-trace-answer li {
    margin: 2px 0;
  }
  .wb-trace-error {
    font-size: 12px;
    color: var(--hot);
    line-height: 1.5;
  }
  .wb-trace-deck-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    font-size: 11.5px;
    color: var(--ink-secondary);
  }

  /* Floating Rounded Composer Card (Cursor / Claude / v0 Style) */
  .wb-acp-composer {
    padding: 4px 12px 10px;
    background: transparent;
    flex-shrink: 0;
  }
  .wb-composer-card {
    border-radius: 14px;
    border: 1px solid var(--border);
    background: var(--surface);
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
    overflow: hidden;
  }
  .wb-composer-card:focus-within {
    border-color: var(--border-strong);
    box-shadow: 0 4px 18px rgba(15, 23, 42, 0.08);
  }
  .wb-composer-input {
    width: 100%;
    min-height: 54px;
    max-height: 150px;
    padding: 11px 13px 6px;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 13px;
    line-height: 1.5;
    resize: none;
    outline: none;
    display: block;
  }
  .wb-composer-input::placeholder {
    color: var(--ink-muted);
  }
  .wb-composer-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 5px 8px 8px 10px;
  }
  .wb-composer-left,
  .wb-composer-right {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }
  .wb-agent-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 7px 0 8px;
    border-radius: 999px;
    background: var(--surface-subtle);
    border: 1px solid var(--border-subtle);
    max-width: 190px;
    transition: border-color 0.12s ease, background 0.12s ease;
  }
  .wb-agent-pill:hover {
    border-color: var(--border);
    background: var(--surface-hover);
  }
  .wb-agent-select {
    appearance: none;
    -webkit-appearance: none;
    border: 0;
    background: transparent;
    color: var(--ink);
    font-size: 11.5px;
    font-weight: 550;
    outline: none;
    cursor: pointer;
    min-width: 0;
    max-width: 145px;
    text-overflow: ellipsis;
    padding-right: 2px;
  }
  .wb-select-chevron {
    pointer-events: none;
    opacity: 0.6;
    flex-shrink: 0;
    margin-left: -2px;
  }
  .wb-ghost-pill {
    height: 24px;
    padding: 0 8px;
    border-radius: 999px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--ink-muted);
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .wb-ghost-pill:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }
  .wb-cancel-pill {
    color: var(--hot);
    background: var(--hot-soft);
  }
  .wb-sync-toggle {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 11px;
    color: var(--ink-secondary);
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
    transition: background 0.12s ease;
  }
  .wb-sync-toggle:hover {
    background: var(--surface-hover);
  }
  .wb-sync-toggle input {
    width: 12px;
    height: 12px;
    margin: 0;
    accent-color: var(--accent);
    cursor: pointer;
  }
  .wb-send-btn {
    width: 28px;
    height: 28px;
    border-radius: 9px;
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: opacity 0.12s ease, transform 0.12s ease;
  }
  .wb-send-btn:hover:not(:disabled) {
    opacity: 0.9;
  }
  .wb-send-btn:active:not(:disabled) {
    transform: scale(0.95);
  }
  .wb-send-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .wb-acp-foot-status {
    display: flex;
    align-items: center;
    padding: 5px 4px 0;
    font-size: 10.5px;
    color: var(--ink-muted);
  }
  .wb-status-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :root[data-theme="dark"] .chat-panel {
    box-shadow: -8px 0 28px rgba(0, 0, 0, 0.32);
  }
  :root[data-theme="dark"] .wb-composer-card {
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.24);
  }
  :root[data-theme="dark"] .wb-composer-card:focus-within {
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.36);
  }
  :root[data-theme="dark"] .wb-terminal-card {
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.32);
  }
  @keyframes wbShimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes wbSpin {
    to { transform: rotate(360deg); }
  }
`;

export const WORKBENCH_SCRIPT = `
  // =========================================================================
  // IN-PAGE DOCKED AGENT & TERMINAL WORKBENCH (ttyd PTY + Trace ACP UI)
  // =========================================================================
  const wbState = {
    activeTab: 'chat',
    terminalPreset: 'shell',
    terminalRunning: false,
    terminalUrl: '',
    acpConnected: false,
    acpBusy: false,
    acpProvider: 'aimake',
    acpAgentLabel: 'Aimake ACP',
    acpSse: null,
    lastAcpDeckMarkdown: '',
    activeTurn: null,
  };
  const defaultWbAcpLog = $('wb-acp-log') ? $('wb-acp-log').innerHTML : '';

  function clearWorkbenchAcpLog() {
    wbState.activeTurn = null;
    wbState.lastAcpDeckMarkdown = '';
    const log = $('wb-acp-log');
    if (log) log.innerHTML = defaultWbAcpLog;
    showToast('已清空 ACP 会话记录');
  }

  function restoreWorkbenchWidth() {
    const saved = Number(localStorage.getItem('aimake-workbench-width') || 0);
    if (saved >= 340 && saved <= 1100) {
      document.documentElement.style.setProperty('--workbench-wide-width', saved + 'px');
    }
  }
  restoreWorkbenchWidth();

  function setWorkbenchActiveTab(tabName) {
    wbState.activeTab = ['terminal', 'acp', 'chat'].includes(tabName) ? tabName : 'chat';
    document.querySelectorAll('#wb-tabs [data-wb-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-wb-tab') === wbState.activeTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('#chat-panel [data-wb-pane]').forEach((pane) => {
      pane.hidden = pane.getAttribute('data-wb-pane') !== wbState.activeTab;
    });
    const panel = $('chat-panel');
    if (panel) {
      panel.classList.toggle('workbench-wide', wbState.activeTab !== 'chat');
    }
    const titleEl = document.querySelector('#chat-panel .chat-title-text');
    if (titleEl) {
      titleEl.textContent =
        wbState.activeTab === 'terminal'
          ? '页内终端'
          : wbState.activeTab === 'acp'
            ? 'ACP 工作台'
            : '分镜助手';
    }
    const clearBtn = $('btn-chat-clear');
    if (clearBtn) {
      clearBtn.hidden = wbState.activeTab === 'terminal';
      clearBtn.title = wbState.activeTab === 'acp' ? '清空 ACP 记录' : '清空对话历史';
    }
  }

  function openWorkbenchTab(tabName, forceOpen) {
    closeSettings(false);
    closeAllPopovers();
    const panel = $('chat-panel');
    const wasCollapsed = panel && panel.classList.contains('collapsed');
    if (forceOpen === false) {
      toggleChatPanel(false);
      return;
    }
    if (forceOpen === true || wasCollapsed || wbState.activeTab !== tabName) {
      setWorkbenchActiveTab(tabName);
      toggleChatPanel(true);
      refreshWorkbenchStatus();
      if (tabName === 'terminal' && !wbState.terminalRunning) {
        startWorkbenchTerminal(wbState.terminalPreset);
      } else if (tabName === 'acp') {
        connectAcpStream();
        if (!wbState.acpConnected) {
          connectWorkbenchAcp(wbState.acpProvider);
        }
      }
    } else {
      toggleChatPanel(false);
    }
  }

  function resetWorkbenchForWorkspace() {
    wbState.terminalRunning = false;
    wbState.terminalUrl = '';
    wbState.acpConnected = false;
    wbState.acpBusy = false;
    wbState.activeTurn = null;
    const iframe = $('wb-terminal-iframe');
    if (iframe) {
      iframe.src = 'about:blank';
      iframe.hidden = true;
    }
    const ph = $('wb-terminal-placeholder');
    if (ph) ph.hidden = false;
    if (wbState.acpSse) {
      try { wbState.acpSse.close(); } catch (_) {}
      wbState.acpSse = null;
    }
    refreshWorkbenchStatus();
  }

  function renderTerminalStatus(term) {
    if (!term) return;
    wbState.terminalRunning = Boolean(term.running && term.url);
    wbState.terminalUrl = term.url || '';
    if (term.preset) wbState.terminalPreset = term.preset;

    const dot = $('wb-term-dot');
    const text = $('wb-term-status-text');
    const ext = $('wb-term-ext-link');
    const iframe = $('wb-terminal-iframe');
    const ph = $('wb-terminal-placeholder');

    if (dot) dot.classList.toggle('live', wbState.terminalRunning);
    if (text) {
      if (wbState.terminalRunning) {
        text.textContent = ':' + term.port;
      } else if (!term.ttydAvailable) {
        text.textContent = '需安装 ttyd';
      } else {
        text.textContent = '未启动';
      }
    }
    if (ext) {
      ext.hidden = !wbState.terminalRunning;
      if (wbState.terminalRunning) ext.href = term.url;
    }
    if (iframe && ph) {
      if (wbState.terminalRunning) {
        if (iframe.src !== term.url) iframe.src = term.url;
        iframe.hidden = false;
        ph.hidden = true;
      } else {
        iframe.hidden = true;
        ph.hidden = false;
      }
    }

    if (Array.isArray(term.presets)) {
      document.querySelectorAll('#wb-term-presets [data-term-preset]').forEach((btn) => {
        const pid = btn.getAttribute('data-term-preset');
        const info = term.presets.find((p) => p.id === pid);
        btn.classList.toggle('active', pid === wbState.terminalPreset);
        if (info) {
          btn.disabled = !info.available;
          btn.title = info.available ? info.description : info.label + ' 未在本机安装';
        }
      });
    }
  }

  function renderAcpStatus(acp) {
    if (!acp) return;
    wbState.acpConnected = Boolean(acp.connected);
    wbState.acpBusy = Boolean(acp.busy);
    if (acp.provider) wbState.acpProvider = acp.provider;
    if (acp.agentName) wbState.acpAgentLabel = acp.agentName;

    const dot = $('wb-acp-dot');
    const text = $('wb-acp-status-text');
    const btnConn = $('btn-wb-acp-connect');
    const btnDisc = $('btn-wb-acp-disconnect');
    const btnCancel = $('btn-wb-acp-cancel');
    const btnSend = $('btn-wb-acp-send');
    const select = $('wb-acp-provider');

    if (dot) {
      dot.classList.toggle('live', wbState.acpConnected && !wbState.acpBusy);
      dot.classList.toggle('busy', wbState.acpBusy);
    }
    if (text) {
      if (wbState.acpBusy) {
        text.textContent = '执行中 · ' + (acp.agentName || wbState.acpProvider);
      } else if (wbState.acpConnected) {
        text.textContent = '已连接 · ' + (acp.agentName || wbState.acpProvider) + (acp.sessionId ? ' · ' + acp.sessionId.slice(0, 8) : '');
      } else {
        text.textContent = '就绪 · 发送指令时自动握手连接';
      }
    }
    if (btnConn) btnConn.hidden = wbState.acpConnected;
    if (btnDisc) btnDisc.hidden = !wbState.acpConnected;
    if (btnCancel) btnCancel.hidden = !wbState.acpBusy;
    if (btnSend) btnSend.disabled = wbState.acpBusy;

    if (select && Array.isArray(acp.providers)) {
      const currentVal = wbState.acpProvider || select.value;
      select.innerHTML = acp.providers
        .map((p) => '<option value="' + esc(p.id) + '"' + (p.available ? '' : ' disabled') + '>' + esc(p.label) + (p.available ? '' : '（未安装）') + '</option>')
        .join('');
      if (acp.providers.some((p) => p.id === currentVal && p.available)) {
        select.value = currentVal;
      }
    }
  }

  async function refreshWorkbenchStatus() {
    try {
      const res = await apiJson('/api/workbench/status');
      if (res && res.ok) {
        renderTerminalStatus(res.terminal);
        renderAcpStatus(res.acp);
      }
    } catch (_) {}
  }

  async function startWorkbenchTerminal(preset) {
    const targetPreset = preset || wbState.terminalPreset || 'shell';
    wbState.terminalPreset = targetPreset;
    const text = $('wb-term-status-text');
    if (text) text.textContent = '启动中…';
    try {
      const res = await apiJson('/api/workbench/terminal/start', {
        method: 'POST',
        body: JSON.stringify({
          preset: targetPreset,
          theme: 'dark',
        }),
      });
      if (res && res.terminal) renderTerminalStatus(res.terminal);
    } catch (err) {
      if (text) text.textContent = '启动失败';
      showToast('内嵌终端启动失败：' + err.message);
    }
  }

  async function stopWorkbenchTerminal() {
    try {
      const res = await apiJson('/api/workbench/terminal/stop', { method: 'POST', body: '{}' });
      if (res && res.terminal) renderTerminalStatus(res.terminal);
      showToast('已停止内嵌终端');
    } catch (err) {
      showToast('停止终端失败：' + err.message);
    }
  }

  async function runWorkbenchQuickExec() {
    const input = $('wb-exec-input');
    const out = $('wb-exec-output');
    const btn = $('btn-wb-exec-run');
    if (!input || !out) return;
    const cmd = input.value.trim();
    if (!cmd) return;
    if (btn) btn.disabled = true;
    out.hidden = false;
    out.textContent = '$ ' + cmd + '\\n执行中…';
    try {
      const res = await apiJson('/api/workbench/terminal/exec', {
        method: 'POST',
        body: JSON.stringify({ command: cmd }),
      });
      const combined = [res.stdout, res.stderr].filter(Boolean).join('\\n').trim();
      out.textContent = '$ ' + cmd + '\\n' + (combined || '(无输出)') + '\\n[exit ' + res.exitCode + ' · ' + res.durationMs + 'ms]';
    } catch (err) {
      out.textContent = '$ ' + cmd + '\\n错误：' + err.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ---- Trace-style ACP Rendering Helpers ----
  function renderSimpleMarkdown(md) {
    const safe = esc(md || '');
    const blocks = safe.split(/(\`\`\`[\\s\\S]*?\`\`\`)/g);
    return blocks
      .map((part) => {
        if (part.startsWith('\`\`\`') && part.endsWith('\`\`\`')) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\\n/, '');
          return '<pre><code>' + inner + '</code></pre>';
        }
        const lines = part.split('\\n');
        let html = '';
        let inList = false;
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            if (inList) { html += '</ul>'; inList = false; }
            continue;
          }
          const inline = line
            .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
            .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
          if (/^[-*]\\s+/.test(line)) {
            if (!inList) { html += '<ul>'; inList = true; }
            html += '<li>' + inline.replace(/^[-*]\\s+/, '') + '</li>';
          } else {
            if (inList) { html += '</ul>'; inList = false; }
            html += '<p>' + inline + '</p>';
          }
        }
        if (inList) html += '</ul>';
        return html;
      })
      .join('');
  }

  function formatTraceJson(val) {
    if (val === undefined || val === null) return '';
    if (typeof val === 'string') return val;
    try { return JSON.stringify(val, null, 2); } catch (_) { return String(val); }
  }

  function scrollAcpLog() {
    const log = $('wb-acp-log');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function appendAcpNotice(text) {
    const log = $('wb-acp-log');
    if (!log || !text) return;
    const welcome = log.querySelector('.wb-trace-welcome');
    if (welcome && log.children.length > 1) welcome.remove();
    const el = document.createElement('div');
    el.className = 'wb-trace-notice';
    el.textContent = text;
    log.appendChild(el);
    scrollAcpLog();
  }

  function ensureActiveTraceTurn() {
    if (wbState.activeTurn && wbState.activeTurn.root.isConnected) {
      return wbState.activeTurn;
    }
    const log = $('wb-acp-log');
    if (!log) return null;
    const welcome = log.querySelector('.wb-trace-welcome');
    if (welcome) welcome.remove();
    const root = document.createElement('div');
    root.className = 'wb-trace-turn';
    root.innerHTML =
      '<div class="wb-trace-head">' +
        '<div class="wb-trace-agent"><span>' + esc(wbState.acpAgentLabel || wbState.acpProvider) + '</span><span class="wb-trace-badge">' + esc(wbState.acpProvider) + '</span></div>' +
        '<span class="wb-trace-state running">运行中…</span>' +
      '</div>';
    log.appendChild(root);
    const turn = {
      root,
      stateEl: root.querySelector('.wb-trace-state'),
      reasoningEl: null,
      reasoningBodyEl: null,
      reasoningLabelEl: null,
      reasoningStartedAt: 0,
      reasoningCollapsed: false,
      stepsContainer: null,
      stepsMap: new Map(),
      answerEl: null,
      answerRaw: '',
    };
    wbState.activeTurn = turn;
    scrollAcpLog();
    return turn;
  }

  function appendTraceReasoning(text) {
    const turn = ensureActiveTraceTurn();
    if (!turn || !text) return;
    if (!turn.reasoningEl) {
      turn.reasoningStartedAt = Date.now();
      const details = document.createElement('details');
      details.className = 'wb-trace-reasoning';
      details.open = true;
      details.setAttribute('data-thinking', 'true');
      details.innerHTML =
        '<summary><span class="wb-reasoning-label">正在思考…</span><span class="wb-reasoning-chevron">▾</span></summary>' +
        '<div class="wb-trace-reasoning-body"></div>';
      turn.root.appendChild(details);
      turn.reasoningEl = details;
      turn.reasoningLabelEl = details.querySelector('.wb-reasoning-label');
      turn.reasoningBodyEl = details.querySelector('.wb-trace-reasoning-body');
    }
    turn.reasoningBodyEl.textContent += text;
    turn.reasoningBodyEl.scrollTop = turn.reasoningBodyEl.scrollHeight;
    if (turn.stateEl) {
      turn.stateEl.className = 'wb-trace-state running';
      turn.stateEl.textContent = '思考中…';
    }
    scrollAcpLog();
  }

  function collapseTraceReasoning(turn) {
    if (!turn || !turn.reasoningEl || turn.reasoningCollapsed) return;
    turn.reasoningCollapsed = true;
    turn.reasoningEl.setAttribute('data-thinking', 'false');
    turn.reasoningEl.open = false;
    const elapsedSec = Math.max(0.1, (Date.now() - (turn.reasoningStartedAt || Date.now())) / 1000);
    if (turn.reasoningLabelEl) {
      turn.reasoningLabelEl.textContent = '已思考 ' + elapsedSec.toFixed(1) + 's';
    }
  }

  function upsertTraceToolStep(ev) {
    const turn = ensureActiveTraceTurn();
    if (!turn) return;
    if (!turn.stepsContainer) {
      const steps = document.createElement('div');
      steps.className = 'wb-trace-steps';
      turn.root.appendChild(steps);
      turn.stepsContainer = steps;
    }
    const id = ev.toolCallId || ('tool-' + ev.seq);
    const status = String(ev.status || 'in_progress');
    const isErr = /err|fail|cancel/i.test(status);
    const isDone = !isErr && /complete|done|success|finish/i.test(status);
    const visualStatus = isErr ? 'error' : isDone ? 'completed' : 'running';

    let entry = turn.stepsMap.get(id);
    if (!entry) {
      const stepEl = document.createElement('details');
      stepEl.className = 'wb-trace-step';
      stepEl.innerHTML =
        '<summary>' +
          '<span class="wb-step-icon running"></span>' +
          '<span class="wb-step-name"></span>' +
          '<span class="wb-step-meta"></span>' +
        '</summary>' +
        '<div class="wb-step-detail"></div>';
      turn.stepsContainer.appendChild(stepEl);
      entry = { el: stepEl, input: undefined, output: undefined };
      turn.stepsMap.set(id, entry);
    }
    if (ev.toolInput !== undefined) entry.input = ev.toolInput;
    if (ev.toolOutput !== undefined) entry.output = ev.toolOutput;
    const stepEl = entry.el;

    const icon = stepEl.querySelector('.wb-step-icon');
    const nameEl = stepEl.querySelector('.wb-step-name');
    const metaEl = stepEl.querySelector('.wb-step-meta');
    const detailEl = stepEl.querySelector('.wb-step-detail');

    if (icon) {
      icon.className = 'wb-step-icon ' + visualStatus;
      icon.textContent = visualStatus === 'completed' ? '✓' : visualStatus === 'error' ? '!' : '';
    }
    if (nameEl) nameEl.textContent = ev.toolName || ev.text || 'workspace tool';
    if (metaEl) {
      metaEl.textContent = typeof ev.durationMs === 'number'
        ? ev.durationMs + 'ms'
        : visualStatus === 'running'
          ? '运行中'
          : visualStatus === 'completed'
            ? '完成'
            : '失败';
    }

    const parts = [];
    if (entry.input !== undefined) {
      parts.push('<div><div class="wb-step-detail-label">Input</div><pre class="wb-step-json">' + esc(formatTraceJson(entry.input)) + '</pre></div>');
    }
    if (entry.output !== undefined) {
      parts.push('<div><div class="wb-step-detail-label">Output</div><pre class="wb-step-json">' + esc(formatTraceJson(entry.output)) + '</pre></div>');
    }
    if (!parts.length && ev.text) {
      parts.push('<pre class="wb-step-json">' + esc(ev.text) + '</pre>');
    }
    if (detailEl && parts.length) detailEl.innerHTML = parts.join('');

    if (turn.stateEl) {
      turn.stateEl.className = 'wb-trace-state running';
      turn.stateEl.textContent = '调用工具…';
    }
    scrollAcpLog();
  }

  function appendTraceApproval(ev) {
    const turn = ensureActiveTraceTurn();
    if (!turn) return;
    const denied = ev.status === 'denied';
    const pill = document.createElement('div');
    pill.className = 'wb-trace-approval';
    pill.innerHTML =
      '<span class="wb-trace-approval-tag">' + (denied ? '已拦截' : '已授权') + '</span>' +
      '<span>' + esc(ev.text || ('工作区权限：' + (ev.toolName || 'workspace'))) + '</span>';
    turn.root.appendChild(pill);
    scrollAcpLog();
  }

  function appendTraceChunk(text) {
    const turn = ensureActiveTraceTurn();
    if (!turn || !text) return;
    collapseTraceReasoning(turn);
    if (!turn.answerEl) {
      const ans = document.createElement('div');
      ans.className = 'wb-trace-answer';
      turn.root.appendChild(ans);
      turn.answerEl = ans;
    }
    turn.answerRaw += text;
    turn.answerEl.innerHTML = renderSimpleMarkdown(turn.answerRaw);
    if (turn.stateEl) {
      turn.stateEl.className = 'wb-trace-state running';
      turn.stateEl.textContent = '输出中…';
    }
    scrollAcpLog();
  }

  function attachTraceDeckBar(text, deckMarkdown) {
    const turn = ensureActiveTraceTurn();
    if (!turn || !deckMarkdown) return;
    wbState.lastAcpDeckMarkdown = deckMarkdown;
    const label = text || 'ACP 分镜产物已就绪';
    if (turn.deckBarEl && turn.deckBarEl.isConnected) {
      const span = turn.deckBarEl.querySelector('.wb-trace-deck-label');
      if (span) span.textContent = label;
      scrollAcpLog();
      return;
    }
    const bar = document.createElement('div');
    bar.className = 'wb-trace-deck-bar';
    bar.innerHTML =
      '<span class="wb-trace-deck-label">' + esc(label) + '</span>' +
      '<button type="button" class="btn btn-xs btn-primary" data-wb-apply-deck="1">一键应用到画布</button>';
    turn.root.appendChild(bar);
    turn.deckBarEl = bar;
    scrollAcpLog();
  }

  function finalizeTraceTurn(status, fallbackText, isError) {
    const turn = wbState.activeTurn;
    if (!turn) return;
    collapseTraceReasoning(turn);
    if (isError) {
      turn.root.classList.add('has-error');
      const errEl = document.createElement('div');
      errEl.className = 'wb-trace-error';
      errEl.textContent = fallbackText || '执行失败';
      turn.root.appendChild(errEl);
      if (turn.stateEl) {
        turn.stateEl.className = 'wb-trace-state error';
        turn.stateEl.textContent = '失败';
      }
    } else {
      if (!turn.answerRaw && fallbackText) {
        appendTraceChunk(fallbackText);
      }
      if (turn.stateEl) {
        turn.stateEl.className = 'wb-trace-state done';
        turn.stateEl.textContent = status === 'cancelled' ? '已取消' : '已完成';
      }
    }
    wbState.activeTurn = null;
    scrollAcpLog();
  }

  function connectAcpStream() {
    if (wbState.acpSse) return;
    const es = new EventSource('/api/workbench/acp/stream');
    wbState.acpSse = es;
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'bridge-status' && msg.status) {
          renderAcpStatus(msg.status);
          return;
        }
        if (msg.type === 'connected') {
          refreshWorkbenchStatus();
        } else if (msg.type === 'reasoning' && msg.text) {
          appendTraceReasoning(msg.text);
        } else if (msg.type === 'tool') {
          upsertTraceToolStep(msg);
        } else if (msg.type === 'approval') {
          appendTraceApproval(msg);
        } else if (msg.type === 'status' && msg.text) {
          const text = $('wb-acp-status-text');
          if (text) text.textContent = msg.text;
        } else if (msg.type === 'chunk' && msg.text) {
          appendTraceChunk(msg.text);
        } else if (msg.type === 'deck' && msg.deckMarkdown) {
          attachTraceDeckBar(msg.text, msg.deckMarkdown);
        } else if (msg.type === 'complete') {
          finalizeTraceTurn(msg.status || 'completed', msg.text || '', false);
        } else if (msg.type === 'error') {
          ensureActiveTraceTurn();
          finalizeTraceTurn('error', msg.text || '执行失败', true);
        } else if (msg.type === 'stopped') {
          wbState.activeTurn = null;
          refreshWorkbenchStatus();
        }
      } catch (_) {}
    };
    es.onerror = () => {
      try { es.close(); } catch (_) {}
      wbState.acpSse = null;
    };
  }

  async function connectWorkbenchAcp(provider) {
    const select = $('wb-acp-provider');
    const target = provider || (select && select.value) || 'aimake';
    wbState.acpProvider = target;
    connectAcpStream();
    const text = $('wb-acp-status-text');
    if (text) text.textContent = '正在握手 ' + target + '…';
    try {
      const res = await apiJson('/api/workbench/acp/connect', {
        method: 'POST',
        body: JSON.stringify({ provider: target }),
      });
      if (res && res.acp) renderAcpStatus(res.acp);
    } catch (err) {
      ensureActiveTraceTurn();
      finalizeTraceTurn('error', err.message, true);
      refreshWorkbenchStatus();
    }
  }

  async function sendWorkbenchAcpPrompt() {
    const input = $('wb-acp-input');
    const log = $('wb-acp-log');
    if (!input || !log) return;
    const promptText = input.value.trim();
    if (!promptText || wbState.acpBusy) return;
    input.value = '';

    const welcome = log.querySelector('.wb-trace-welcome');
    if (welcome) welcome.remove();

    const userBubble = document.createElement('div');
    userBubble.className = 'wb-trace-user';
    userBubble.textContent = promptText;
    log.appendChild(userBubble);
    wbState.activeTurn = null;
    ensureActiveTraceTurn();

    connectAcpStream();
    wbState.acpBusy = true;
    renderAcpStatus({ connected: wbState.acpConnected, busy: true, provider: wbState.acpProvider });
    const autoApply = Boolean($('wb-acp-auto-apply') && $('wb-acp-auto-apply').checked);
    try {
      const res = await apiJson('/api/workbench/acp/prompt', {
        method: 'POST',
        body: JSON.stringify({
          prompt: promptText,
          provider: ($('wb-acp-provider') && $('wb-acp-provider').value) || wbState.acpProvider,
          autoApply,
          activeSlideIndex: state.activeSlideIndex,
          template: state.deck?.frontmatter?.template,
          locale: state.deck?.frontmatter?.locale,
        }),
      });
      if (res.applied) {
        if (wbState.activeTurn && wbState.activeTurn.deckBarEl) {
          const applyBtn = wbState.activeTurn.deckBarEl.querySelector('[data-wb-apply-deck]');
          if (applyBtn) {
            applyBtn.textContent = '已自动同步 ✓';
            applyBtn.disabled = true;
          }
        }
        await refreshState(true);
        showToast('ACP 代理已实时更新画布');
      } else if (res.deckMarkdown && wbState.activeTurn) {
        attachTraceDeckBar(res.responseText, res.deckMarkdown);
      }
      if (wbState.activeTurn) {
        finalizeTraceTurn(res.status || 'completed', res.responseText || '', false);
      }
    } catch (err) {
      ensureActiveTraceTurn();
      finalizeTraceTurn('error', err.message, true);
      showToast('ACP 执行失败：' + err.message);
    } finally {
      wbState.acpBusy = false;
      refreshWorkbenchStatus();
    }
  }

  // Event bindings for Workbench UI
  const btnOpenWorkbench = $('btn-open-workbench');
  if (btnOpenWorkbench) {
    btnOpenWorkbench.addEventListener('click', () => openWorkbenchTab('terminal'));
  }
  const btnPopTerm = $('btn-popover-open-terminal');
  if (btnPopTerm) {
    btnPopTerm.addEventListener('click', () => openWorkbenchTab('terminal', true));
  }
  const wbTabs = $('wb-tabs');
  if (wbTabs) {
    wbTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-wb-tab]');
      if (!btn) return;
      const tab = btn.getAttribute('data-wb-tab');
      setWorkbenchActiveTab(tab);
      if (tab === 'terminal') {
        refreshWorkbenchStatus();
        if (!wbState.terminalRunning) startWorkbenchTerminal(wbState.terminalPreset);
      } else if (tab === 'acp') {
        connectAcpStream();
        refreshWorkbenchStatus();
        if (!wbState.acpConnected) connectWorkbenchAcp(wbState.acpProvider);
      }
    });
  }
  const wbPresets = $('wb-term-presets');
  if (wbPresets) {
    wbPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-term-preset]');
      if (!btn || btn.disabled) return;
      startWorkbenchTerminal(btn.getAttribute('data-term-preset'));
    });
  }
  $('btn-wb-term-launch')?.addEventListener('click', () => startWorkbenchTerminal(wbState.terminalPreset));
  $('btn-wb-term-restart')?.addEventListener('click', () => startWorkbenchTerminal(wbState.terminalPreset));
  $('btn-wb-term-stop')?.addEventListener('click', () => stopWorkbenchTerminal());
  $('btn-wb-exec-run')?.addEventListener('click', () => runWorkbenchQuickExec());
  $('wb-exec-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runWorkbenchQuickExec();
    }
  });
  $('btn-wb-acp-connect')?.addEventListener('click', () => connectWorkbenchAcp());
  $('btn-wb-acp-disconnect')?.addEventListener('click', async () => {
    await apiJson('/api/workbench/acp/stop', { method: 'POST', body: '{}' }).catch(() => {});
    refreshWorkbenchStatus();
    showToast('已断开 ACP 会话');
  });
  $('wb-acp-provider')?.addEventListener('change', (e) => {
    wbState.acpProvider = e.target.value;
    if (wbState.acpConnected) connectWorkbenchAcp(wbState.acpProvider);
  });
  $('btn-wb-acp-send')?.addEventListener('click', () => sendWorkbenchAcpPrompt());
  $('wb-acp-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendWorkbenchAcpPrompt();
    }
  });
  $('btn-wb-acp-cancel')?.addEventListener('click', async () => {
    await apiJson('/api/workbench/acp/cancel', { method: 'POST', body: '{}' }).catch(() => {});
  });
  $('wb-acp-log')?.addEventListener('click', async (e) => {
    const starter = e.target.closest('[data-wb-starter]');
    if (starter) {
      const input = $('wb-acp-input');
      if (input) {
        input.value = starter.getAttribute('data-wb-starter') || '';
        input.focus();
      }
      return;
    }
    const btn = e.target.closest('[data-wb-apply-deck]');
    if (!btn || !wbState.lastAcpDeckMarkdown) return;
    btn.disabled = true;
    try {
      await apiJson('/api/workbench/acp/apply', {
        method: 'POST',
        body: JSON.stringify({ deckMarkdown: wbState.lastAcpDeckMarkdown }),
      });
      await refreshState(true);
      btn.textContent = '已应用 ✓';
      showToast('已将 ACP 生成的分镜应用到实时画布');
    } catch (err) {
      btn.disabled = false;
      showToast('应用失败：' + err.message);
    }
  });

  // Left-edge drag resize handle for Docked Workbench
  const resizeHandle = $('workbench-resize-handle');
  if (resizeHandle) {
    resizeHandle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const panel = $('chat-panel');
      if (!panel) return;
      panel.classList.add('is-resizing');
      const termIframe = $('wb-terminal-iframe');
      const stageIframe = $('preview-frame');
      if (termIframe) termIframe.style.pointerEvents = 'none';
      if (stageIframe) stageIframe.style.pointerEvents = 'none';

      const onMove = (ev) => {
        const nextWidth = Math.max(340, Math.min(window.innerWidth * 0.82, window.innerWidth - ev.clientX));
        const px = Math.round(nextWidth) + 'px';
        document.documentElement.style.setProperty('--workbench-wide-width', px);
        document.documentElement.style.setProperty('--workbench-width', px);
      };
      const onUp = () => {
        panel.classList.remove('is-resizing');
        if (termIframe) termIframe.style.pointerEvents = '';
        if (stageIframe) stageIframe.style.pointerEvents = '';
        const finalWidth = Math.round(panel.getBoundingClientRect().width);
        if (finalWidth >= 340) localStorage.setItem('aimake-workbench-width', String(finalWidth));
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }
`;
