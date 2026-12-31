export const SITE_SECTIONS_CSS = `

    /* Sections */
    .section-block { padding: clamp(52px, 5.5vw, 68px) 0; border-bottom: var(--hairline-dark); position: relative; }
    .section-head { margin-bottom: 32px; }
    .eyebrow { font-family: var(--mono); font-size: 11.5px; color: var(--muted); letter-spacing: 0.08em; text-transform: uppercase; font-weight: 500; margin-bottom: 8px; }
    .section-head h2 { font-size: clamp(24px, 3.2vw, 36px); margin: 0 0 10px; letter-spacing: var(--tracking-tight); font-weight: 700; line-height: 1.25; }
    .section-head p { margin: 0; color: var(--muted); font-size: 15px; max-width: 780px; line-height: 1.65; }

    /* Promo Video Showcase */
    .promo-video-shell {
      position: relative;
      width: 100%;
      border-radius: 14px;
      overflow: hidden;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark-strong);
    }
    .promo-video-shell video {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: var(--bg-obsidian-deep);
      object-fit: cover;
    }
    [data-theme="light"] .promo-video-shell {
      background: #ffffff;
      border-color: rgba(20, 20, 19, 0.12);
    }

    /* Symmetrical 2x2 Architectural Flywheel Bento Grid */
    .bento-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
    }
    @media (max-width: 860px) { .bento-grid { grid-template-columns: 1fr; } }
    .bento-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(24px) saturate(160%);
      -webkit-backdrop-filter: blur(24px) saturate(160%);
      border: var(--hairline-dark);
      border-radius: 16px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      position: relative;
      overflow: hidden;
      box-shadow: var(--shadow-obsidian-card);
      transition: transform var(--duration-normal) var(--ease-spring),
                  border-color var(--duration-normal) ease,
                  box-shadow var(--duration-normal) ease;
    }
    .bento-card:hover {
      transform: translateY(-2.5px);
      border-color: var(--hairline-dark-hover);
      box-shadow: var(--shadow-obsidian-hover);
    }
    .bento-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    .bento-stage-tag { font-family: var(--mono); font-size: 11px; color: var(--muted); font-weight: 600; letter-spacing: 0.05em; }
    [data-theme="light"] .bento-stage-tag { color: var(--muted); }
    .bento-card h3 { margin: 0 0 8px; font-size: 18px; line-height: 1.35; font-weight: 700; letter-spacing: var(--tracking-tight); color: var(--ink); }
    .bento-card p { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.6; }
    .bento-badge {
      display: inline-flex;
      align-items: center;
      font-family: var(--mono);
      font-size: 11px;
      font-weight: 500;
      padding: 0;
      background: transparent;
      color: var(--muted);
      border: none;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .flywheel-micro-ui {
      background: rgba(7, 8, 12, 0.75);
      border: var(--hairline-dark);
      border-radius: 10px;
      padding: 13px 15px;
      font-family: var(--mono);
      font-feature-settings: var(--font-features-numbers);
      font-size: 11.5px;
      color: #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 9px;
      box-shadow: var(--inset-highlight);
    }
    [data-theme="light"] .flywheel-micro-ui {
      background: #fdfdfc;
      border-color: rgba(20, 20, 19, 0.1);
      color: #334155;
    }
    .micro-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .micro-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.05);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      font-size: 11px;
      color: #e2e8f0;
    }
    [data-theme="light"] .micro-pill {
      background: #ffffff;
      border-color: rgba(20, 20, 19, 0.12);
      color: #1e293b;
    }
    .micro-pill-ok {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.34);
      color: #6ee7b7;
    }
    [data-theme="light"] .micro-pill-ok {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #047857;
    }
    .micro-pill-accent {
      background: rgba(0, 113, 227, 0.14);
      border-color: rgba(56, 189, 248, 0.34);
      color: #7dd3fc;
    }
    [data-theme="light"] .micro-pill-accent {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: #1d4ed8;
    }
    .micro-meter-track {
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: rgba(127, 127, 127, 0.18);
      overflow: hidden;
    }
    .micro-meter-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #10b981, #0d9488);
    }
    .bento-details {
      padding-top: 12px;
      border-top: var(--hairline-dark);
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px 12px;
    }
    @media (max-width: 560px) { .bento-details { grid-template-columns: 1fr; } }
    .bento-detail-item {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      color: #cbd5e1;
      font-family: var(--mono);
    }
    .bento-detail-check { color: var(--muted); font-weight: 600; font-size: 11px; flex-shrink: 0; }
    .flywheel-vault-banner {
      margin-top: 22px;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      border-radius: 14px;
      padding: 18px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      flex-wrap: wrap;
      box-shadow: var(--shadow-obsidian-card);
    }
    [data-theme="light"] .flywheel-vault-banner {
      background: #ffffff;
      box-shadow: 0 4px 18px rgba(20, 20, 19, 0.04);
    }
    .flywheel-vault-pills {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--muted);
    }
    .flywheel-vault-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 0;
      background: transparent;
      border: none;
      color: var(--muted);
      font-weight: 500;
    }

    .terminal-shell {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    .terminal-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      padding: 6px 20px 0;
      border-bottom: 1px solid var(--border);
    }
    .terminal-tab-btn {
      font: inherit;
      font-size: 14px;
      background: none;
      border: 0;
      border-bottom: 2px solid transparent;
      padding: 10px 0;
      color: var(--muted);
      cursor: pointer;
    }
    .terminal-tab-btn:hover, .terminal-tab-btn.active { color: var(--ink); }
    .terminal-tab-btn.active { border-bottom-color: currentColor; }
    .terminal-prompt-bar {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding: 18px 20px 8px;
    }
    .terminal-prompt-cmd { flex: 1 1 32ch; min-width: 0; overflow-wrap: anywhere; font: 14px/1.6 var(--mono); color: var(--code-ink); }
    .btn-copy-cmd {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 0;
      color: var(--ink);
      font: inherit;
      font-size: 13px;
      padding: 6px 0;
      cursor: pointer;
    }
    .btn-copy-cmd:hover { text-decoration: underline; }
    .terminal-output {
      font: 13px/1.6 var(--mono);
      color: var(--muted);
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: 0;
      padding: 6px 20px 16px;
    }
    .terminal-desc-foot { padding: 12px 20px; border-top: 1px solid var(--border); color: var(--ink); font-size: 14px; }

    /* Theme-toggle transition hygiene (zero color-flash) */
    html.theme-switching,
    html.theme-switching * {
      transition: none !important;
    }


    /* Bento Stage & AI Tool Monochrome Icon Badges */
    .bento-stage-wrap {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .bento-stage-icon,
    .ai-tool-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--ink);
      flex-shrink: 0;
    }
    .ai-tool-title-wrap {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    /* CLI Quick-Start Pill Strip */
    .cli-quick-strip {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .cli-quick-meta {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 11px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-family: var(--mono);
      font-size: 12px;
      font-weight: 500;
      color: var(--muted);
      text-decoration: none;
      transition: border-color var(--duration-fast) ease, color var(--duration-fast) ease;
    }
    .cli-quick-meta:hover {
      border-color: var(--border-strong);
      color: var(--ink);
    }
    .cli-quick-sep { opacity: 0.45; }
    .cli-quick-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 8px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink);
      font: 12.5px/1.4 var(--mono);
      cursor: pointer;
      transition: border-color var(--duration-fast) ease, background var(--duration-fast) ease, transform var(--duration-fast) ease;
    }
    .cli-quick-pill code {
      font-family: inherit;
      font-size: inherit;
      color: inherit;
      background: transparent;
      padding: 0;
    }
    .cli-quick-pill svg {
      color: var(--muted);
      flex-shrink: 0;
      transition: color var(--duration-fast) ease;
    }
    .cli-quick-pill:hover {
      border-color: var(--border-strong);
    }
    .cli-quick-pill:hover svg {
      color: var(--ink);
    }
    .cli-quick-pill:active {
      transform: scale(0.985);
    }
    [data-theme="light"] .cli-quick-meta,
    [data-theme="light"] .cli-quick-pill {
      background: #ffffff;
    }

    /* Primary AI Prompt Launcher & Tool Pairing Guide */
    .ai-prompt-shell {
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      background: var(--surface);
      overflow: hidden;
      margin-bottom: 28px;
    }
    .ai-prompt-body {
      padding: 20px 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .ai-prompt-quote {
      margin: 0;
      padding: 16px 18px;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--ink);
      font-size: 15.5px;
      line-height: 1.7;
      white-space: pre-wrap;
    }
    .ai-prompt-slot {
      display: inline-block;
      background: rgba(14, 165, 233, 0.14);
      color: var(--accent, #0ea5e9);
      padding: 1px 7px;
      border-radius: 5px;
      font-weight: 600;
      border: 1px solid rgba(14, 165, 233, 0.28);
    }
    [data-theme="light"] .ai-prompt-slot {
      background: rgba(0, 113, 227, 0.09);
      color: #0058b0;
      border-color: rgba(0, 113, 227, 0.22);
    }
    .ai-prompt-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }
    .ai-prompt-meta {
      font-size: 13px;
      color: var(--muted);
      line-height: 1.5;
    }
    .btn-copy-prompt {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-width: 112px;
      background: var(--ink);
      color: var(--bg);
      border: 0;
      border-radius: 8px;
      padding: 9px 16px;
      font: inherit;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease, background-color 0.2s ease;
      flex-shrink: 0;
    }
    .btn-copy-prompt:active { transform: scale(0.975); }
    @media (hover: hover) {
      .btn-copy-prompt:hover { opacity: 0.9; }
    }
    .btn-copy-prompt[data-copied="true"] {
      background: #10b981;
      color: #ffffff;
    }
    .btn-copy-prompt .icon-wrap {
      position: relative;
      width: 14px;
      height: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .btn-copy-prompt .icon-wrap svg {
      position: absolute;
      inset: 0;
      transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1), transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), filter 0.2s ease;
    }
    .btn-copy-prompt .icon-check {
      opacity: 0;
      transform: scale(0.65);
      filter: blur(2px);
    }
    .btn-copy-prompt[data-copied="true"] .icon-copy {
      opacity: 0;
      transform: scale(0.65);
      filter: blur(2px);
    }
    .btn-copy-prompt[data-copied="true"] .icon-check {
      opacity: 1;
      transform: scale(1);
      filter: blur(0);
    }
    .ai-prompt-foot {
      padding: 11px 22px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 13px;
      font-family: var(--mono);
    }
    .ai-tools-section {
      margin: 28px 0 32px;
    }
    .ai-tools-head {
      margin-bottom: 14px;
    }
    .ai-tools-head h3 {
      margin: 0 0 4px;
      font-size: 18px;
      font-weight: 600;
      color: var(--ink);
      letter-spacing: -0.015em;
    }
    .ai-tools-head p {
      margin: 0;
      font-size: 14px;
      color: var(--muted);
    }
    .ai-tools-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (max-width: 760px) {
      .ai-tools-grid { grid-template-columns: 1fr; }
    }
    .ai-tool-card {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease;
    }
    @media (hover: hover) {
      .ai-tool-card:hover {
        transform: translateY(-2px);
        border-color: var(--border-strong);
      }
    }
    .ai-tools-compat {
      margin: 14px 0 0;
      font-size: 12.5px;
      color: var(--muted);
      line-height: 1.6;
    }
    .workdeck-bridge {
      margin-top: 16px;
      padding: 14px 18px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      transition: border-color var(--duration-fast) ease;
    }
    .workdeck-bridge:hover {
      border-color: var(--border-strong);
    }
    [data-theme="light"] .workdeck-bridge {
      background: #ffffff;
    }
    .workdeck-bridge-copy {
      display: flex;
      align-items: baseline;
      gap: 12px;
      flex: 1 1 420px;
      min-width: 0;
      flex-wrap: wrap;
    }
    .workdeck-bridge-badge {
      font-family: var(--mono);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.05em;
      color: var(--muted);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .workdeck-bridge-copy p {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.6;
      color: var(--ink);
    }
    .workdeck-bridge-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
      font-weight: 600;
      color: var(--ink);
      text-decoration: none;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--bg);
      white-space: nowrap;
      flex-shrink: 0;
      transition: border-color var(--duration-fast) ease, background var(--duration-fast) ease;
    }
    .workdeck-bridge-link:hover {
      border-color: var(--border-strong);
      text-decoration: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .btn-copy-prompt,
      .btn-copy-prompt .icon-wrap svg,
      .ai-tool-card {
        transition: none !important;
      }
      .ai-tool-card:hover,
      .btn-copy-prompt:active {
        transform: none !important;
      }
    }
    .ai-tool-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .ai-tool-name {
      font-size: 15px;
      font-weight: 600;
      color: var(--ink);
    }
    .ai-tool-badge {
      font-size: 11.5px;
      font-weight: 500;
      color: var(--muted);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 2px 9px;
      background: var(--bg);
    }
    .ai-tool-best {
      margin: 0;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink);
      line-height: 1.5;
    }
    .ai-tool-workflow {
      margin: 0;
      font-size: 13px;
      color: var(--muted);
      line-height: 1.55;
    }
    .cli-ref-label {
      margin: 0 0 10px;
      font-size: 13px;
      color: var(--muted);
    }
    [data-theme="light"] .ai-prompt-shell,
    [data-theme="light"] .ai-tool-card {
      background: #ffffff;
      border-color: var(--border);
    }
    [data-theme="light"] .ai-prompt-quote {
      background: #f7f7f8;
    }

    /* Template Gallery (Frameless Native-Ratio Artwork Wall) */
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-auto-flow: dense;
      align-items: start;
      gap: 32px 22px;
    }
    @media (max-width: 960px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 16px; } }
    .tpl-card {
      background: transparent;
      border: none;
      border-radius: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      box-shadow: none;
    }
    .tpl-card[data-aspect="16:9"] {
      grid-column: span 2;
    }
    @media (max-width: 640px) {
      .tpl-card[data-aspect="16:9"] { grid-column: auto; }
    }
    .tpl-thumb-box {
      display: block;
      position: relative;
      aspect-ratio: 4 / 5;
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 12px;
      background: #14161d;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.06);
      transition: transform 0.35s var(--ease-spring), box-shadow 0.35s var(--ease-spring);
    }
    .tpl-card[data-aspect="16:9"] .tpl-thumb-box {
      aspect-ratio: 16 / 9;
    }
    .tpl-card[data-aspect="1:1"] .tpl-thumb-box {
      aspect-ratio: 1 / 1;
    }
    [data-theme="light"] .tpl-thumb-box {
      background: #f1f1ee;
      box-shadow: 0 10px 28px rgba(20, 20, 19, 0.08), 0 1px 3px rgba(20, 20, 19, 0.05);
    }
    .tpl-card:hover .tpl-thumb-box {
      transform: translateY(-4px);
      box-shadow: 0 18px 36px rgba(0, 0, 0, 0.38), 0 0 0 1px rgba(255, 255, 255, 0.14);
    }
    [data-theme="light"] .tpl-card:hover .tpl-thumb-box {
      box-shadow: 0 18px 38px rgba(20, 20, 19, 0.14), 0 2px 6px rgba(20, 20, 19, 0.08);
    }
    .tpl-thumb-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      display: block;
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tpl-card:hover .tpl-thumb-img { transform: scale(1.025); }
    .tpl-thumb-link {
      display: block;
      width: 100%;
      height: 100%;
    }
    .tpl-hover-actions {
      position: absolute;
      right: 10px;
      bottom: 10px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.2s ease, transform 0.25s var(--ease-spring);
      z-index: 2;
    }
    .tpl-card:hover .tpl-hover-actions,
    .tpl-card:focus-within .tpl-hover-actions {
      opacity: 1;
      transform: translateY(0);
    }
    .tpl-hover-cta,
    .tpl-hover-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 30px;
      border-radius: 999px;
      background: rgba(14, 16, 23, 0.88);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.01em;
      transition: background 0.15s ease;
    }
    .tpl-hover-cta { padding: 0 12px; gap: 4px; }
    .tpl-hover-icon { width: 30px; padding: 0; }
    .tpl-hover-cta:hover, .tpl-hover-icon:hover { background: #141413; }
    .tpl-caption-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 4px;
    }
    .tpl-card h3 {
      margin: 0;
      font-size: 14.5px;
      font-weight: 650;
      letter-spacing: var(--tracking-tight);
      line-height: 1.38;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tpl-card h3 a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .tpl-aspect-text {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--dim);
      flex-shrink: 0;
    }
    .tpl-card p {
      margin: 0;
      font-size: 12.5px;
      color: var(--muted);
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .tpl-swatch {
      aspect-ratio: 4 / 5;
      border-radius: 10px;
      padding: 18px;
      margin-bottom: 12px;
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(127, 127, 127, 0.16);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .tpl-swatch-bar { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
    .tpl-swatch-lines { display: flex; flex-direction: column; gap: 6px; }
    .tpl-swatch-h { height: 9px; width: 68%; border-radius: 3px; opacity: 0.85; }
    .tpl-swatch-s { height: 5px; width: 46%; border-radius: 2px; opacity: 0.35; }
    .tpl-swatch-cards { display: flex; gap: 6px; }
    .tpl-swatch-card { flex: 1; height: 28px; border-radius: 4px; border: 1px solid rgba(127, 127, 127, 0.2); }
    .fmt-tag { font-family: var(--mono); font-size: 10.5px; padding: 2px 7px; border-radius: 4px; background: transparent; border: var(--hairline-dark); color: var(--muted); white-space: nowrap; flex-shrink: 0; }

    /* Industry Packs */
    .pillars-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
    @media (max-width: 980px) { .pillars-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 640px) { .pillars-grid { grid-template-columns: 1fr; } }
    .pillar-card {
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      border-radius: 12px;
      padding: 22px;
      transition: border-color var(--duration-fast) ease;
    }
    .pillar-card:hover { border-color: var(--hairline-dark-hover); }
    .pillar-code { font-family: var(--mono); font-size: 11px; color: var(--muted); margin-bottom: 8px; letter-spacing: 0.03em; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-theme="light"] .pillar-code { color: var(--muted); }
    .pillar-card h3 { margin: 0 0 8px; font-size: 16.5px; font-weight: 700; letter-spacing: var(--tracking-tight); line-height: 1.38; }
    .pillar-card p { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.6; }
    .pack-cmd-box {
      font-family: var(--mono);
      font-size: 11px;
      color: var(--ink);
      background: var(--bg);
      padding: 8px 10px;
      border-radius: 6px;
      border: var(--hairline-dark);
      overflow-x: auto;
      white-space: nowrap;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      transition: border-color var(--duration-fast) ease;
    }
    .pack-cmd-box:hover { border-color: var(--hairline-dark-hover); }

    /* Family */
    .family-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 20px; }
    .family-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(20px);
      border: var(--hairline-dark);
      border-radius: 16px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      box-shadow: var(--shadow-obsidian-card);
      transition: all var(--duration-normal) var(--ease-spring);
    }
    .family-card:hover { border-color: var(--hairline-dark-hover); transform: translateY(-2px); box-shadow: var(--shadow-obsidian-hover); }
    .family-badge {
      display: inline-block;
      font-family: var(--mono);
      font-size: 11px;
      padding: 0;
      background: transparent;
      color: var(--muted);
      border: none;
      box-shadow: none;
      width: fit-content;
      font-weight: 500;
      letter-spacing: 0.06em;
    }

    /* Featured works (full-bleed 4-up editorial wall) */
    .works-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: clamp(18px, 2vw, 26px);
    }
    @media (max-width: 1040px) { .works-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .works-grid { grid-template-columns: minmax(0, 1fr); } }
    .featured-work {
      display: flex;
      flex-direction: column;
      color: var(--ink);
      text-decoration: none;
    }
    .featured-work.is-landscape {
      grid-column: 1 / -1;
      order: 10;
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
      gap: clamp(20px, 3vw, 40px);
      align-items: center;
      padding-top: 8px;
    }
    @media (max-width: 860px) {
      .featured-work.is-landscape {
        grid-template-columns: minmax(0, 1fr);
        gap: 14px;
        padding-top: 0;
      }
    }
    .featured-work-media {
      aspect-ratio: 3 / 4;
      display: block;
      padding: 0;
      margin-bottom: 14px;
      border-radius: 12px;
      background: #0c0d11;
      border: 1px solid rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .featured-work.is-landscape .featured-work-media {
      aspect-ratio: 16 / 9;
      margin-bottom: 0;
    }
    [data-theme="light"] .featured-work-media {
      background: #f1efe9;
      border-color: rgba(20, 20, 19, 0.1);
    }
    .featured-work-media img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .featured-work:hover .featured-work-media img {
      transform: scale(1.03);
    }
    .featured-work-body { min-width: 0; }
    .featured-work h3 { margin: 6px 0 8px; font-size: clamp(17px, 1.6vw, 20px); line-height: 1.35; text-wrap: balance; }
    .featured-work.is-landscape h3 { font-size: clamp(20px, 2vw, 25px); margin: 8px 0 10px; }
    .featured-work:hover h3 { text-decoration: underline; text-underline-offset: 4px; }
    .featured-work-meta { color: var(--muted); font-size: 12px; font-family: var(--mono); }
    .featured-work p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.6; }
    .featured-work.is-landscape p { font-size: 14.5px; line-height: 1.68; max-width: 34em; }

    /* Companion & Maker Section */
    .maker-section {
      border-bottom: none;
    }
    .maker-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
    }
    @media (max-width: 820px) {
      .maker-grid { grid-template-columns: 1fr; }
    }
    .maker-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: var(--hairline-dark);
      border-radius: 16px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
      box-shadow: var(--shadow-obsidian-card);
      transition: border-color var(--duration-normal) ease, transform var(--duration-normal) var(--ease-spring), box-shadow var(--duration-normal) ease;
    }
    .maker-card:hover {
      border-color: var(--hairline-dark-hover);
      transform: translateY(-2px);
      box-shadow: var(--shadow-obsidian-hover);
    }
    [data-theme="light"] .maker-card {
      background: #ffffff;
    }
    .maker-card-body h3 {
      margin: 12px 0 8px;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: var(--tracking-tight);
      color: var(--ink);
    }
    .maker-card-body p {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.65;
      color: var(--muted);
    }
    .maker-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 14px;
    }
    .maker-tag {
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--muted);
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--bg);
    }
    .maker-author-head {
      display: flex;
      align-items: center;
      gap: 14px;
      margin: 12px 0 12px;
    }
    .maker-avatar {
      width: 52px;
      height: 52px;
      border-radius: 999px;
      object-fit: cover;
      border: 1px solid var(--border-strong);
      flex-shrink: 0;
      background: var(--bg);
    }
    .maker-author-meta {
      min-width: 0;
    }
    .maker-author-meta h3 {
      margin: 0 0 3px;
      font-size: 18px;
    }
    .maker-author-role {
      font-size: 12.5px;
      color: var(--muted);
      line-height: 1.45;
    }
    .maker-links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding-top: 14px;
      border-top: var(--hairline-dark);
    }
    .maker-links a {
      font-size: 13px;
      font-weight: 500;
      color: var(--ink);
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      transition: opacity var(--duration-fast) ease;
    }
    .maker-links a:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    /* Modern 5-Column Software Footer */
    footer {
      background: var(--bg-alt);
      border-top: var(--hairline-dark);
      padding: 56px 0 32px;
      margin-top: 0;
    }
    .footer-cols {
      display: grid;
      grid-template-columns: 1.5fr 1fr 1fr 1fr 0.85fr;
      gap: 32px;
      margin-bottom: 40px;
    }
    @media (max-width: 860px) {
      .footer-cols { grid-template-columns: repeat(2, 1fr); gap: 28px; }
    }
    @media (max-width: 520px) {
      .footer-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 16px; }
      .footer-col:first-child, .footer-col:last-child { grid-column: 1 / -1; }
      .footer-col:last-child ul { flex-flow: row wrap; gap: 8px 16px; }
    }
    .footer-col h4 {
      font-size: 12.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ink);
      margin: 0 0 14px;
    }
    .footer-col ul {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .footer-col a {
      color: var(--muted);
      text-decoration: none;
      font-size: 13px;
      transition: color var(--duration-fast) ease;
    }
    .footer-col a:hover {
      color: var(--ink);
    }
    .footer-bottom-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 22px;
      border-top: var(--hairline-dark);
      font-size: 12px;
      color: var(--dim);
      flex-wrap: wrap;
      gap: 12px;
    }
    .footer-bottom-bar a {
      color: var(--muted);
      text-decoration: none;
    }
    .footer-bottom-bar a:hover {
      color: var(--ink);
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    /* Radar Section Styling (compact editorial source index) */
    .radar-grid {
      display: flex;
      flex-direction: column;
      margin-top: 12px;
      border-top: var(--hairline-dark);
    }
    .radar-card {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: baseline;
      gap: 8px 24px;
      padding: 15px 4px;
      border-bottom: var(--hairline-dark);
    }
    @media (max-width: 720px) {
      .radar-card { grid-template-columns: 1fr; gap: 8px; }
    }
    .radar-card-head {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 4px;
    }
    .radar-card-head time {
      font-family: var(--mono);
      font-size: 12px;
      color: var(--muted);
    }
    .radar-card-head > span { color: var(--dim); font-size: 12px; font-family: var(--mono); }
    .radar-title {
      font-size: 15.5px;
      font-weight: 650;
      line-height: 1.4;
      margin: 0 0 3px;
      color: var(--ink);
      letter-spacing: var(--tracking-tight);
    }
    .radar-title a { color: inherit; text-decoration: none; }
    .radar-title a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .radar-foot > a, #radar .section-head > a { color: var(--muted); text-decoration: none; font-size: 12.5px; }
    .radar-foot > a:hover, #radar .section-head > a:hover { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
    .radar-summary {
      font-size: 13px;
      color: var(--muted);
      line-height: 1.5;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .radar-foot {
      display: inline-flex;
      align-items: center;
      gap: 16px;
      font-size: 12.5px;
      white-space: nowrap;
    }
    /* Mobile Nav Strip */
    .mobile-nav-strip {
      display: none;
      border-top: var(--hairline-dark);
      background: rgba(7, 8, 12, 0.95);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
    }
    [data-theme="light"] .mobile-nav-strip {
      background: rgba(250, 250, 249, 0.96);
    }
    .mobile-nav-scroll {
      display: flex;
      align-items: center;
      gap: 10px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      padding: 8px 16px;
      white-space: nowrap;
    }
    .mobile-nav-scroll::-webkit-scrollbar { display: none; }
    .mobile-nav-scroll a {
      font-size: 13px;
      color: var(--muted);
      padding: 4px 8px;
      border-radius: 6px;
      flex-shrink: 0;
      transition: color var(--duration-fast);
    }
    .mobile-nav-scroll a:hover {
      color: var(--ink);
    }
    .mobile-nav-pill-highlight {
      color: #38bdf8 !important;
      background: rgba(0, 113, 227, 0.14);
      border: 1px solid rgba(0, 113, 227, 0.35);
      font-weight: 600;
    }

    /* Responsive Overhaul */
    @media (max-width: 860px) {
      .nav-links, .nav-actions .nav-cta-btn { display: none; }
      .mobile-nav-strip { display: block; }
      .hero-headline { font-size: clamp(36px, 7.2vw, 58px); }
      .hero-sample { width: 100%; max-width: 600px; }
    }
    .grid > *, .radar-grid > *, .pillars-grid > *, .family-grid > *, .works-grid > *, .bento-grid > * {
      min-width: 0;
      max-width: 100%;
    }
    .pack-cmd-box > span {
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .pack-cmd-box > span::-webkit-scrollbar { display: none; }
    @media (max-width: 640px) {
      .container { padding: 0 16px; }
      .grid { grid-template-columns: minmax(0, 1fr); }
      .radar-grid { grid-template-columns: minmax(0, 1fr); }
      .pillars-grid { grid-template-columns: minmax(0, 1fr); }
      .family-grid { grid-template-columns: minmax(0, 1fr); }
      .works-grid { grid-template-columns: minmax(0, 1fr); }
      .bento-grid { grid-template-columns: minmax(0, 1fr); }
    }

    /* Toast */
    #site-toast {
      position: fixed;
      bottom: 28px;
      right: 28px;
      background: rgba(14, 16, 23, 0.96);
      backdrop-filter: blur(20px);
      border: var(--hairline-dark-strong);
      color: #fff;
      padding: 10px 18px;
      border-radius: 9px;
      font-size: 12.5px;
      font-family: var(--mono);
      box-shadow: 0 12px 32px rgba(0,0,0,0.45);
      z-index: 100;
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px);
      transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #site-toast.show {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      * { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
    }
  
    /* ==================== V3 LANDING OVERHAUL ==================== */
    .section-compact { padding: clamp(40px, 4.5vw, 62px) 0; }
    .hero-v3 { padding: clamp(42px, 5vw, 72px) 0 clamp(32px, 4vw, 52px); }
    .hero-split-v3 {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
      gap: clamp(28px, 4vw, 52px);
      align-items: center;
    }
    @media (max-width: 960px) {
      .hero-split-v3 { grid-template-columns: minmax(0, 1fr); gap: 28px; }
    }
    .hero-version-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      padding: 5px 11px;
      border-radius: 999px;
      background: rgba(99, 102, 241, 0.1);
      color: var(--accent);
      margin-bottom: 16px;
    }
    .hero-v3-stage {
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }
    .hero-v3-frame {
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--surface);
      box-shadow: 0 18px 42px rgba(15, 23, 42, 0.08);
    }
    .hero-v3-img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      background: var(--surface);
    }
    .theme-img-dark { display: none; }
    [data-theme="dark"] .theme-img-light { display: none; }
    [data-theme="dark"] .theme-img-dark { display: block; }
    .hero-outputs-bar {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .hero-outputs-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      letter-spacing: 0.02em;
    }
    .hero-outputs-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    @media (max-width: 560px) {
      .hero-outputs-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .hero-output-chip {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 6px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      text-decoration: none;
      font-size: 12px;
      font-weight: 600;
      text-align: center;
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .hero-output-chip:hover { transform: translateY(-2px); border-color: var(--accent); }
    .hero-output-chip img {
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: 6px;
      background: #f1efe9;
      display: block;
    }
    [data-theme="dark"] .hero-output-chip img { background: #1c1f26; }

    /* V3 Interactive Showcase Tabs */
    .v3-showcase-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
    }
    .v3-tab-btn {
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .v3-tab-btn.active {
      background: var(--ink);
      color: var(--bg);
      border-color: var(--ink);
    }
    .v3-showcase-stage {
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--surface);
      margin-bottom: 28px;
    }
    .v3-stage-img {
      width: 100%;
      height: auto;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      background: #f1efe9;
    }
    [data-theme="dark"] .v3-stage-img { background: #16181d; }
    .v3-stage-caption {
      margin: 0;
      padding: 12px 16px;
      font-size: 13.5px;
      color: var(--muted);
      border-top: 1px solid var(--border);
    }

    /* Compact Promo Video + Chapters */
    .promo-video-compact { margin-top: 12px; }
    .promo-video-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    .promo-video-bar h3 { margin: 4px 0 0; font-size: 18px; }
    .promo-chapters { display: flex; flex-wrap: wrap; gap: 6px; }
    .promo-chapter-btn {
      padding: 5px 11px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font-size: 12px;
      cursor: pointer;
    }
    .promo-chapter-btn:hover { color: var(--ink); border-color: var(--ink); }
    [data-theme="light"] .promo-video-shell video,
    [data-theme="light"] .featured-work-media,
    [data-theme="light"] .tpl-thumb-box {
      background: #f1efe9 !important;
    }

    /* Quick Start Strip & Disclosures */
    .quickstart-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }
    @media (max-width: 760px) {
      .quickstart-strip { grid-template-columns: minmax(0, 1fr); }
    }
    .quickstart-card {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px 18px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      text-decoration: none;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .quickstart-card:hover { border-color: var(--accent); transform: translateY(-1px); }
    .quickstart-step { font-size: 11px; font-weight: 700; color: var(--accent); letter-spacing: 0.06em; }
    .quickstart-card strong { font-size: 15px; }
    .quickstart-card span:last-child { font-size: 12.5px; color: var(--muted); }
    .dev-details-disclosure,
    .packs-disclosure {
      margin-top: 18px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
      padding: 14px 18px;
    }
    .dev-details-summary,
    .packs-disclosure-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
      list-style: none;
    }
    .dev-details-hint { font-size: 12px; color: var(--muted); font-weight: 500; }
    .dev-details-body { margin-top: 20px; }

    /* Visual Polish Pass: Studio Ambient Glow + Hero Bento Mosaic + Dark Cinema Stage */
    .hero-v3 {
      background:
        radial-gradient(62% 70% at 82% 28%, rgba(99, 102, 241, 0.08) 0%, rgba(99, 102, 241, 0) 70%),
        radial-gradient(45% 55% at 15% 15%, rgba(217, 119, 87, 0.06) 0%, rgba(217, 119, 87, 0) 72%);
    }
    [data-theme="dark"] .hero-v3 {
      background:
        radial-gradient(62% 70% at 82% 28%, rgba(129, 140, 248, 0.14) 0%, rgba(129, 140, 248, 0) 70%),
        radial-gradient(45% 55% at 15% 15%, rgba(244, 114, 182, 0.07) 0%, rgba(244, 114, 182, 0) 72%);
    }
    .hero-trust-line {
      margin: 18px 0 0;
      font-size: 13px;
      color: var(--muted);
      letter-spacing: 0.01em;
    }
    .hero-mosaic-stage {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 14px;
      border-radius: 18px;
      border: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.72);
      box-shadow: 0 24px 60px -24px rgba(15, 23, 42, 0.14), 0 1px 0 rgba(255, 255, 255, 0.8) inset;
    }
    [data-theme="dark"] .hero-mosaic-stage {
      background: rgba(24, 26, 32, 0.78);
      box-shadow: 0 28px 64px -24px rgba(0, 0, 0, 0.65);
    }
    .hero-mosaic-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 2px 4px;
    }
    .hero-md-pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 999px;
      font-family: var(--mono);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--ink);
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .hero-mosaic-flow {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
    }
    .hero-mosaic-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .hero-mosaic-card {
      display: flex;
      flex-direction: column;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--surface);
      text-decoration: none;
      color: var(--ink);
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, border-color 0.2s ease;
    }
    .hero-mosaic-card:hover {
      transform: translateY(-3px);
      border-color: var(--accent);
      box-shadow: 0 12px 24px -12px rgba(15, 23, 42, 0.2);
    }
    .hero-mosaic-card.is-wide {
      grid-column: 1 / -1;
    }
    .hero-mosaic-media {
      width: 100%;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      background: #f1efe9;
    }
    .hero-mosaic-card.is-wide .hero-mosaic-media {
      aspect-ratio: 16 / 9;
      background: #111216;
    }
    .hero-mosaic-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top center;
      display: block;
    }
    .hero-mosaic-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 8px 10px;
      font-size: 12px;
    }
    .hero-mosaic-title { font-weight: 600; color: var(--ink); }
    .hero-mosaic-ratio {
      font-family: var(--mono);
      font-size: 10.5px;
      color: var(--muted);
    }
    .v3-showcase-stage {
      box-shadow: 0 24px 60px -28px rgba(15, 23, 42, 0.18);
    }
    [data-theme="dark"] .v3-showcase-stage {
      box-shadow: 0 28px 64px -24px rgba(0, 0, 0, 0.65);
    }

    /* Dark Cinema Stage for 73s Product Film (high-contrast visual anchor in light & dark mode) */
    .promo-cinema-stage {
      margin-top: 28px;
      padding: 26px 28px 28px;
      border-radius: 20px;
      background: linear-gradient(180deg, #17181c 0%, #101114 100%);
      border: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow: 0 28px 64px -28px rgba(10, 12, 18, 0.45);
      color: #f4f3ef;
    }
    @media (max-width: 640px) {
      .promo-cinema-stage { padding: 18px 16px 20px; border-radius: 16px; }
    }
    .promo-cinema-stage .eyebrow { color: rgba(244, 243, 239, 0.62); }
    .promo-cinema-stage h3 { color: #ffffff; }
    .promo-cinema-stage .promo-chapter-btn {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 255, 255, 0.14);
      color: rgba(244, 243, 239, 0.86);
    }
    .promo-cinema-stage .promo-chapter-btn:hover {
      background: rgba(255, 255, 255, 0.16);
      border-color: rgba(255, 255, 255, 0.35);
      color: #ffffff;
    }
    .promo-cinema-stage .promo-video-shell {
      border-color: rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      overflow: hidden;
    }
    .packs-disclosure-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }


    /* Hero Interactive Markdown Source Flip */
    .hero-md-toggle-btn {
      gap: 7px;
      cursor: pointer;
      transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
    }
    .hero-md-toggle-btn:hover {
      border-color: var(--accent);
      transform: translateY(-1px);
    }
    .hero-md-toggle-btn.is-active {
      background: var(--ink);
      color: var(--bg);
      border-color: var(--ink);
    }
    .hero-md-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      flex-shrink: 0;
    }
    .hero-md-toggle-tag {
      padding: 1px 6px;
      border-radius: 999px;
      font-family: var(--sans);
      font-size: 10.5px;
      font-weight: 600;
      background: rgba(99, 102, 241, 0.12);
      color: var(--accent);
    }
    .hero-md-toggle-btn.is-active .hero-md-toggle-tag {
      background: rgba(255, 255, 255, 0.18);
      color: var(--bg);
    }
    .hero-md-preview {
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: #12141a;
      color: #e6e8ee;
    }
    .hero-md-code {
      margin: 0;
      padding: 20px 22px;
      font-family: var(--mono);
      font-size: 12.5px;
      line-height: 1.72;
      overflow-x: auto;
      white-space: pre-wrap;
      color: #e2e8f0;
    }
    .hero-md-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 18px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.03);
      font-size: 12px;
    }
    .hero-md-stats {
      font-family: var(--mono);
      font-size: 11px;
      color: rgba(226, 232, 240, 0.58);
    }
    .hero-md-try-link {
      color: #93c5fd;
      font-weight: 600;
      text-decoration: none;
    }
    .hero-md-try-link:hover { text-decoration: underline; }
    .hero-mosaic-grid[hidden],
    .hero-md-preview[hidden] { display: none !important; }

`;
