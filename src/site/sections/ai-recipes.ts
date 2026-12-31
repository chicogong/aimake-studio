import type { LangCopy, SiteLang } from '../pages/i18n.js';
import { esc, MACOS_RELEASE_URL } from './chrome.js';
import { journalDownloadPath } from '../workspace-download.js';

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

const QUICKSTART_LABELS: Record<
  SiteLang,
  {
    step1Sub: string;
    step2Sub: string;
    step3Title: string;
    step3Sub: string;
    devSummary: string;
    devHint: string;
  }
> = {
  zh: {
    step1Sub: '浏览器即开即用 · 零安装',
    step2Sub: 'macOS 本地客户端 · 数据全留本地',
    step3Title: '下载示例工作区 (.zip)',
    step3Sub: '内含 Markdown 原稿与多端成品范例',
    devSummary: '开发者与自动化：CLI、AI Prompt 与 MCP 接入',
    devHint: '展开查看 ▾',
  },
  en: {
    step1Sub: 'Browser Playground · 0 install',
    step2Sub: 'Aimake Studio v2.4.0 · Local-first',
    step3Title: 'Sample Workspace (.zip)',
    step3Sub: 'Markdown + multi-format examples',
    devSummary: 'Developer Automation: CLI, AI Prompt & MCP',
    devHint: 'Expand ▾',
  },
  ja: {
    step1Sub: 'ブラウザですぐ試せる · インストール不要',
    step2Sub: 'macOS ローカル版 · データは手元に保存',
    step3Title: 'サンプルワークスペース (.zip)',
    step3Sub: 'Markdown 原稿と多形式出力サンプル付き',
    devSummary: '開発者向け自動化：CLI・AI Prompt・MCP 連携',
    devHint: '開く ▾',
  },
  ko: {
    step1Sub: '브라우저에서 바로 시작 · 설치 불필요',
    step2Sub: 'macOS 로컬 앱 · 데이터 100% 로컬 보관',
    step3Title: '샘플 워크스페이스 (.zip)',
    step3Sub: 'Markdown 원고 및 멀티포맷 예제 포함',
    devSummary: '개발자 자동화: CLI · AI Prompt · MCP 연동',
    devHint: '펼치기 ▾',
  },
};

export function renderAiAndCliSection(lang: SiteLang, copy: LangCopy): string {
  const firstScenario = copy.terminalScenarios[0];
  const firstPromptScenario = copy.aiPromptScenarios[0];
  const qs = QUICKSTART_LABELS[lang];

  return `  <!-- GETTING STARTED & DEVELOPER AUTOMATION -->
  <section id="cli" class="section-block section-compact">
    <div class="container">
      <div class="quickstart-strip">
        <a class="quickstart-card" href="/playground/">
          <span class="quickstart-step">01</span>
          <strong>${esc(copy.primaryCta)}</strong>
          <span>${esc(qs.step1Sub)}</span>
        </a>
        <a class="quickstart-card" href="${MACOS_RELEASE_URL}">
          <span class="quickstart-step">02</span>
          <strong>${esc(copy.downloadCta)}</strong>
          <span>${esc(qs.step2Sub)}</span>
        </a>
        <a class="quickstart-card" data-testid="hero-workspace-download" href="${journalDownloadPath}" download>
          <span class="quickstart-step">03</span>
          <strong>${esc(qs.step3Title)}</strong>
          <span>${esc(qs.step3Sub)}</span>
        </a>
      </div>
      <details class="dev-details-disclosure">
        <summary class="dev-details-summary">
          <span>${esc(qs.devSummary)}</span>
          <span class="dev-details-hint">${esc(qs.devHint)}</span>
        </summary>
        <div class="dev-details-body">
      <div class="section-head">
        <h2>${esc(copy.terminalHeading)}</h2>
        <p>${esc(copy.terminalSub)}</p>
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
            .map((tool, idx) => {
              const toolIcons = [
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 10.7l-5.2 3.3 1.7 6-4.5-3.4L7.5 20l1.7-6L4 10.7l6.1-1.9L12 3z"/></svg>',
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
              ];
              return `<article class="ai-tool-card">
            <div class="ai-tool-card-top">
              <div class="ai-tool-title-wrap">
                <span class="ai-tool-icon">${toolIcons[idx % toolIcons.length]}</span>
                <span class="ai-tool-name">${esc(tool.name)}</span>
              </div>
              <span class="ai-tool-badge">${esc(tool.badge)}</span>
            </div>
            <p class="ai-tool-best">${esc(tool.bestFor)}</p>
            <p class="ai-tool-workflow">${esc(tool.workflow)}</p>
          </article>`;
            })
            .join('')}
        </div>
        <p class="ai-tools-compat">${esc(copy.aiToolCompatLine)}</p>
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
