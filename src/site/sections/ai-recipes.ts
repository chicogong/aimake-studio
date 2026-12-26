import type { LangCopy } from '../pages/i18n.js';
import { esc } from './chrome.js';

function formatPromptHtml(prompt: string): string {
  return esc(prompt).replace(/(\[[^\]]+\])/g, '<mark class="ai-prompt-slot">$1</mark>');
}

export function renderFlywheelSection(copy: LangCopy): string {
  const flywheelStages = copy.bentoItems.slice(0, 4);
  const privacyItem = copy.bentoItems[4];

  const bentoHtml = flywheelStages
    .map((item) => {
      return `
      <div class="bento-card">
        <div>
          <div class="bento-card-head">
            <div class="bento-stage-tag">${esc(item.stage)}</div>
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

  return `  <!-- INTERACTIVE AI PROMPT LAUNCHER, TOOL PAIRING GUIDE & CLI REFERENCE -->
  <section id="cli" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(copy.terminalHeading)}</h2>
        <p>${esc(copy.terminalSub)}</p>
        <p><a href="https://www.npmjs.com/package/aimake-studio">npm</a> · Node.js 22+<br>
          <code>npx aimake-studio@latest studio --demo</code><br>
          <code>npm install -g aimake-studio@latest</code>
        </p>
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

      <div class="ai-tools-section">
        <div class="ai-tools-head">
          <h3>${esc(copy.aiToolGuideHeading)}</h3>
          <p>${esc(copy.aiToolGuideSub)}</p>
        </div>
        <div class="ai-tools-grid">
          ${copy.aiToolGuide
            .map(
              (tool) => `<article class="ai-tool-card">
            <div class="ai-tool-card-top">
              <span class="ai-tool-name">${esc(tool.name)}</span>
              <span class="ai-tool-badge">${esc(tool.badge)}</span>
            </div>
            <p class="ai-tool-best">${esc(tool.bestFor)}</p>
            <p class="ai-tool-workflow">${esc(tool.workflow)}</p>
          </article>`
            )
            .join('')}
        </div>
        <p class="ai-tools-compat">${esc(copy.aiToolCompatLine)}</p>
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

      <p class="cli-ref-label">${esc(copy.cliRefLabel)}</p>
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
  </section>`;
}
