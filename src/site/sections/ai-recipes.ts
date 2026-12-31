import type { LangCopy } from '../pages/i18n.js';
import { esc } from './chrome.js';

function renderAiToolIcon(toolName: string, idx: number): string {
  const lower = toolName.toLowerCase();
  const key = lower.includes('claude')
    ? 'claude'
    : lower.includes('codex') || lower.includes('openai')
      ? 'codex'
      : lower.includes('grok') || lower.includes('cursor')
        ? 'grok-build'
        : lower.includes('opencode') || lower.includes('antigravity')
          ? 'opencode'
          : (['claude', 'codex', 'grok-build', 'opencode'][idx % 4] ?? 'opencode');

  const icons: Record<string, string> = {
    // Claude starburst spark
    claude:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v18M3 12h18M5.64 5.64l12.72 12.72M18.36 5.64L5.64 18.36"/></svg>',
    // OpenAI / Codex geometric hexagonal knot
    codex:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2a4.3 4.3 0 0 1 6.1 1.6 4.3 4.3 0 0 1 1.5 5.9 4.3 4.3 0 0 1-1.6 6.1 4.3 4.3 0 0 1-6 1.5 4.3 4.3 0 0 1-6.1-1.6 4.3 4.3 0 0 1-1.5-5.9A4.3 4.3 0 0 1 6 4.7 4.3 4.3 0 0 1 12 3.2Z"/><polygon points="12 8.2 15.3 10.1 15.3 13.9 12 15.8 8.7 13.9 8.7 10.1"/></svg>',
    // Grok Build angular slash & ring
    'grok-build':
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 4.5 4.5 19.5"/><path d="M17.2 13.2a6.4 6.4 0 1 1-6.4-7.4"/><path d="M14.5 4.5h5v5"/></svg>',
    // OpenCode · Antigravity terminal prompt
    opencode:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3.5"/><polyline points="7.5 9.5 11 12 7.5 14.5"/><line x1="12.8" y1="14.5" x2="16.5" y2="14.5"/></svg>',
  };

  return `<span class="ai-compat-icon ai-compat-icon--${key}" data-tool-icon="${key}" aria-hidden="true">${icons[key]}</span>`;
}

function formatPromptHtml(prompt: string): string {
  return esc(prompt).replace(/(\[[^\]]+\])/g, '<mark class="ai-prompt-slot">$1</mark>');
}

export function renderFlywheelSection(copy: LangCopy): string {
  const flywheelStages = copy.bentoItems.slice(0, 4);
  const privacyItem = copy.bentoItems[4];

  const stageIcons = [
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  ];

  const bentoHtml = flywheelStages
    .map((item, idx) => {
      return `
      <div class="bento-card">
        <div>
          <div class="bento-card-head">
            <div class="bento-stage-wrap">
              <span class="bento-stage-icon">${stageIcons[idx % stageIcons.length]}</span>
              <div class="bento-stage-tag">${esc(item.stage)}</div>
            </div>
            <span class="bento-badge">${esc(item.badge)}</span>
          </div>
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.desc)}</p>
        </div>
        <div class="bento-details">
          ${item.details
            .map(
              (d) =>
                `<div class="bento-detail-item"><span class="bento-detail-check">·</span><span>${esc(d)}</span></div>`
            )
            .join('')}
        </div>
      </div>`;
    })
    .join('\n');

  const vaultBannerHtml = privacyItem
    ? `
      <div class="flywheel-vault-banner">
        <div style="flex:1 1 400px;min-width:0;">
          <div class="bento-stage-tag" style="margin-bottom:4px;">${esc(privacyItem.stage)}</div>
          <h3 style="margin:0 0 5px;font-size:17px;font-weight:700;letter-spacing:-0.02em;color:var(--ink);">${esc(privacyItem.title)}</h3>
          <p style="margin:0;font-size:13px;color:var(--muted);line-height:1.58;">${esc(privacyItem.desc)}</p>
        </div>
        <div class="flywheel-vault-pills">
          ${privacyItem.details
            .map((d) => `<span class="flywheel-vault-pill">· ${esc(d)}</span>`)
            .join('')}
        </div>
      </div>`
    : '';

  return `  <!-- SYMMETRICAL 2x2 FLYWHEEL + PRIVACY VAULT -->
  <section id="flywheel" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">THE 4-STAGE CREATIVE FLYWHEEL</div>
        <h2>${esc(copy.flywheelHeading)}</h2>
        <p>${esc(copy.flywheelSub)}</p>
      </div>
      <div class="bento-grid">${bentoHtml}</div>
      ${vaultBannerHtml}
    </div>
  </section>`;
}

export function renderAiAndCliSection(copy: LangCopy): string {
  const firstScenario = copy.terminalScenarios[0];
  const firstPromptScenario = copy.aiPromptScenarios[0];

  return `  <!-- FOCUSED LOCAL AI PROMPT LAUNCHER, COMPACT TOOL STRIP & COLLAPSIBLE CLI REFERENCE -->
  <section id="cli" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(copy.terminalHeading)}</h2>
        <p>${esc(copy.terminalSub)}</p>
      </div>

      <div class="ai-prompt-shell" id="ai-prompt-shell">
        <div class="terminal-tabs">
          ${copy.aiPromptScenarios
            .map(
              (sc, idx) =>
                `<button type="button" class="terminal-tab-btn ai-prompt-tab-btn ${idx === 0 ? 'active' : ''}" aria-pressed="${idx === 0}" data-prompt-id="${esc(sc.id)}">${esc(sc.label)}</button>`
            )
            .join('')}
        </div>
        <div class="ai-prompt-body">
          <p class="ai-prompt-quote" id="ai-prompt-active-text">${formatPromptHtml(firstPromptScenario.prompt)}</p>
          <div class="ai-prompt-actions">
            <span class="ai-prompt-meta" id="ai-prompt-active-best">${esc(firstPromptScenario.bestFor)}</span>
            <button type="button" class="btn-copy-prompt" id="btn-copy-ai-prompt" data-copy="${esc(firstPromptScenario.prompt)}" data-copy-target="ai-prompt-active-text" data-copy-notice="${esc(copy.aiPromptCopyNotice)}" data-default-label="${esc(copy.aiPromptCopyButton)}" data-copied-label="${esc(copy.aiPromptCopiedLabel)}">
              <span class="icon-wrap" aria-hidden="true">
                <svg class="icon-copy" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <svg class="icon-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </span>
              <span class="copy-label">${esc(copy.aiPromptCopyButton)}</span>
            </button>
          </div>
        </div>
        <div class="ai-prompt-foot" id="ai-prompt-active-steps">${esc(firstPromptScenario.autoSteps)}</div>
      </div>

      <div class="ai-compat-strip" aria-label="${esc(copy.aiToolGuideHeading)}">
        <span class="ai-compat-label">${esc(copy.aiToolGuideHeading)}</span>
        <div class="ai-compat-pills">
          ${copy.aiToolGuide
            .map(
              (tool, idx) =>
                `<span class="ai-compat-pill">${renderAiToolIcon(tool.name, idx)}<span>${esc(tool.name)}</span></span>`
            )
            .join('')}
        </div>
        <span class="ai-compat-more">${esc(copy.aiToolCompatLine)}</span>
      </div>

      <details class="cli-disclosure" id="cli-reference">
        <summary class="cli-disclosure-summary">
          <span class="cli-disclosure-title">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
            <span>${esc(copy.cliRefLabel)}</span>
          </span>
          <span class="cli-disclosure-chevron" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </summary>

        <div class="cli-disclosure-body">
          <div class="cli-quick-strip" aria-label="npm quick start">
            <a class="cli-quick-meta" href="https://www.npmjs.com/package/aimake-studio" target="_blank" rel="noopener">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              <span>npm</span>
              <span class="cli-quick-sep">·</span>
              <span>Node.js 22+</span>
            </a>
            <button type="button" class="cli-quick-pill" data-copy="npx aimake-studio@latest studio --demo" title="Click to copy">
              <code>npx aimake-studio@latest studio --demo</code>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
            <button type="button" class="cli-quick-pill" data-copy="npm install -g aimake-studio@latest" title="Click to copy">
              <code>npm install -g aimake-studio@latest</code>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>

          <div class="terminal-shell">
            <div class="terminal-tabs">
              ${copy.terminalScenarios
                .map(
                  (sc, idx) =>
                    `<button type="button" class="terminal-tab-btn ${idx === 0 ? 'active' : ''}" aria-pressed="${idx === 0}" data-scenario-id="${esc(sc.id)}">${esc(sc.label)}</button>`
                )
                .join('')}
            </div>

            <div class="terminal-prompt-bar">
              <div class="terminal-prompt-cmd">
                <span id="terminal-active-cmd" data-command-text>${esc(firstScenario.cmd)}</span>
              </div>
              <button type="button" class="btn-copy-cmd" id="btn-copy-terminal" data-copy="${esc(firstScenario.cmd)}">
                <svg id="copy-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                <span>${esc(copy.cliCopyButton)}</span>
              </button>
            </div>

            <pre class="terminal-output" id="terminal-active-output">${esc(firstScenario.output)}</pre>
            <div class="terminal-desc-foot" id="terminal-active-desc">${esc(firstScenario.desc)}</div>
          </div>
        </div>
      </details>

      <div class="workdeck-bridge" data-testid="workdeck-bridge">
        <div class="workdeck-bridge-copy">
          <span class="workdeck-bridge-badge">${esc(copy.workdeckBridge.badge)}</span>
          <p>${esc(copy.workdeckBridge.text)}</p>
        </div>
        <a class="workdeck-bridge-link" href="${esc(copy.workdeckBridge.href)}" target="_blank" rel="noopener">
          <span>${esc(copy.workdeckBridge.cta)}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  </section>`;
}
