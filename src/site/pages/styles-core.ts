export const SITE_CORE_CSS = `
    :root {
      /* ==========================================================================
         1. Brand & Core Accent Tokens (Calm Studio Apple / Linear Hierarchy)
         ========================================================================== */
      --am-blue: #0071e3;
      --am-blue-hover: #0077ed;
      --am-blue-active: #0062c4;
      --am-blue-glow: rgba(0, 113, 227, 0.25);
      --am-blue-soft: rgba(0, 113, 227, 0.08);
      --am-blue-hairline: rgba(0, 113, 227, 0.35);

      --am-emerald: #10b981;
      --am-emerald-soft: rgba(16, 185, 129, 0.12);
      --am-amber: #f59e0b;
      --am-amber-soft: rgba(245, 158, 11, 0.12);
      --am-coral: #f43f5e;
      --am-yellow: #f59e0b;
      --am-sky: #38bdf8;
      --indigo: #2563eb;
      --violet: #0284c7;
      --amber: #f59e0b;
      --emerald: #10b981;
      --rose: #f43f5e;
      --code-ink: #93c5fd;

      /* ==========================================================================
         2. Typography & Micro-Features (Geist & Apple Aligned)
         ========================================================================== */
      --sans: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text',
                   'Inter', 'PingFang SC', 'Hiragino Sans', 'Pretendard', sans-serif;
      --mono: 'JetBrains Mono', 'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

      --font-sans: var(--sans);
      --font-mono: var(--mono);

      /* High-End OpenType Flags */
      --font-features-base: "cv02", "cv03", "cv04", "cv11", "ss01";
      --font-features-numbers: "tnum", "cv02", "cv03", "cv04", "cv11";

      --tracking-tighter: -0.035em;
      --tracking-tight: -0.02em;
      --tracking-normal: 0em;
      --tracking-wide: 0.04em;

      /* ==========================================================================
         3. Hairline Borders & Inset Lighting (Linear Micro-Refraction)
         ========================================================================== */
      --hairline-dark: 1px solid rgba(255, 255, 255, 0.08);
      --hairline-dark-strong: 1px solid rgba(255, 255, 255, 0.14);
      --hairline-dark-hover: 1px solid rgba(255, 255, 255, 0.22);
      --hairline-accent: 1px solid rgba(0, 113, 227, 0.40);

      --inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06);
      --inset-highlight-strong: inset 0 1px 0 rgba(255, 255, 255, 0.12);
      --inset-highlight-button: inset 0 1px 0 rgba(255, 255, 255, 0.20), inset 0 -1px 0 rgba(0, 0, 0, 0.20);

      /* ==========================================================================
         4. Physics Spring & Micro-Interactions (Raycast 240ms Damping)
         ========================================================================== */
      --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
      --ease-spring-snappy: cubic-bezier(0.2, 0.9, 0.2, 1);
      --duration-fast: 140ms;
      --duration-normal: 240ms;
      --duration-smooth: 320ms;

      --press-scale: scale(0.975);

      /* ==========================================================================
         5. Deep Obsidian Grayscale (Dark Mode / Showcase / Optical Darkroom)
         ========================================================================== */
      --bg-obsidian-deep: #07080c;       /* Stage & page canvas base */
      --bg-obsidian-surface: #0e1017;    /* Topbar, sidebar, secondary cards */
      --bg-obsidian-elevated: #151821;   /* Flyout drawers, modals, floating pills */
      --bg-obsidian-subtle: #1c202c;     /* Active pill, hover states */

      --bg: #07080c;
      --bg-alt: #0e1017;
      --surface: rgba(14, 16, 23, 0.76);
      --surface-elevated: rgba(21, 24, 33, 0.88);
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.14);
      --border-hover: rgba(255, 255, 255, 0.22);
      --cobalt: var(--am-blue);
      --cobalt-glow: var(--am-blue-glow);

      --ink: #f4f5f8;
      --muted: #9da1b2;
      --dim: #65697b;

      --pill-bg: rgba(0, 113, 227, 0.10);
      --pill-ink: #38bdf8;
      --pill-border: rgba(0, 113, 227, 0.28);

      --shadow-obsidian-card: 0 16px 36px -8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      --shadow-obsidian-hover: 0 24px 48px -10px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(0, 113, 227, 0.25) inset;
      --shadow-obsidian-dock: 0 16px 40px -6px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1);
      --shadow-stage: 0 24px 64px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }

    [data-theme="light"] {
      --bg-obsidian-deep: #fafaf9;       /* Crisp gallery alabaster */
      --bg-obsidian-surface: #f4f4f2;    /* Soft neutral stone surface */
      --bg-obsidian-elevated: #ffffff;   /* Pure white card surface */
      --bg-obsidian-subtle: #ebebe8;     /* Subtle divider / hover */

      --bg: #fafaf9;
      --bg-alt: #f4f4f2;
      --surface: rgba(255, 255, 255, 0.92);
      --surface-elevated: #ffffff;

      --hairline-dark: 1px solid rgba(20, 20, 19, 0.08);
      --hairline-dark-strong: 1px solid rgba(20, 20, 19, 0.15);
      --hairline-dark-hover: 1px solid rgba(20, 20, 19, 0.26);

      --inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.85);
      --inset-highlight-strong: inset 0 1px 0 #ffffff;

      --border: rgba(20, 20, 19, 0.08);
      --border-strong: rgba(20, 20, 19, 0.15);
      --border-hover: rgba(0, 113, 227, 0.45);

      --ink: #141413;
      --muted: #57554f;
      --dim: #8c887f;

      --cobalt: #0071e3;
      --cobalt-glow: rgba(0, 113, 227, 0.2);
      --code-ink: #0284c7;

      --pill-bg: #eff6ff;
      --pill-ink: #0284c7;
      --pill-border: #bfdbfe;

      --shadow-obsidian-card: 0 8px 24px -4px rgba(20, 20, 19, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      --shadow-obsidian-hover: 0 16px 36px -6px rgba(20, 20, 19, 0.12), 0 0 0 1px rgba(0, 113, 227, 0.2) inset;
      --shadow-stage: 0 20px 48px rgba(20, 20, 19, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8);
    }

    /* Light mode specific element styling */
    [data-theme="light"] body {
      background-color: var(--bg);
      background-image: none;
      color: var(--ink);
    }
    [data-theme="light"] nav.topbar {
      background: rgba(250, 250, 249, 0.88);
      border-bottom-color: var(--border);
    }
    [data-theme="light"] .btn-secondary {
      background: #ffffff;
      color: #141413;
      border-color: var(--border-strong);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04), var(--inset-highlight);
    }
    [data-theme="light"] .btn-secondary:hover {
      background: #f4f4f2;
      border-color: rgba(20, 20, 19, 0.3);
    }
    [data-theme="light"] .bento-card,
    [data-theme="light"] .feature-card,
    [data-theme="light"] .pillar-card,
    [data-theme="light"] .scenario-box,
    [data-theme="light"] .preset-card {
      background: #ffffff;
      box-shadow: var(--shadow-obsidian-card);
      border-color: var(--border);
    }
    [data-theme="light"] .bento-detail-item {
      color: #334155;
    }
    [data-theme="light"] .bento-art {
      background: #f4f4f2;
    }
    [data-theme="light"] .nav-pill-highlight {
      color: #0071e3 !important;
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    [data-theme="light"] .nav-pill-highlight:hover {
      background: #0071e3;
      border-color: #0071e3;
      color: #ffffff !important;
    }
    [data-theme="light"] .mobile-nav-pill-highlight {
      color: #0071e3 !important;
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    [data-theme="light"] .family-card,
    [data-theme="light"] .info-panel {
      background: #ffffff;
      border-color: var(--border);
      box-shadow: var(--shadow-obsidian-card);
    }
    [data-theme="light"] .family-badge,
    [data-theme="light"] .radar-method-badge {
      background: transparent;
      color: var(--muted);
      border-color: transparent;
    }
    [data-theme="light"] .flywheel-vault-pill {
      background: transparent;
      color: var(--muted);
      border-color: transparent;
    }
    [data-theme="light"] .stage-foot-badge { color: var(--muted); }
    [data-theme="light"] .fmt-tag {
      background: #f4f4f2;
      border-color: rgba(20, 20, 19, 0.1);
      color: #475569;
    }
    [data-theme="light"] .fmt-tag-family {
      background: #f4f4f2;
      color: #141413;
      border-color: rgba(20, 20, 19, 0.14);
    }
    [data-theme="light"] .aspect-16-9,
    [data-theme="light"] .aspect-3-4,
    [data-theme="light"] .aspect-4-5,
    [data-theme="light"] .aspect-9-16,
    [data-theme="light"] .aspect-1-1,
    [data-theme="light"] .aspect-flow {
      background: transparent;
      color: var(--muted);
      border-color: rgba(20, 20, 19, 0.14);
    }
    [data-theme="light"] .bento-badge {
      background: transparent;
      color: var(--muted);
      border-color: transparent;
    }
    [data-theme="light"] .radar-hotness {
      color: var(--muted);
    }
    [data-theme="light"] .eyebrow {
      color: var(--muted);
    }
    [data-theme="light"] footer {
      background: #f4f4f2;
      border-top-color: var(--border);
    }

    /* Dedicated Section Filter Chips (Dark & Light High Contrast) */
    .market-controls { display: grid; gap: 12px; margin-bottom: 22px; }
    #site-market-search {
      width: min(100%, 28rem); padding: 10px 14px; font: inherit; color: var(--ink);
      background: var(--surface); border: 1px solid var(--border-strong); border-radius: 8px;
    }
    #site-market-filters { display: flex; gap: 7px; flex-wrap: wrap; }
    #site-market-empty { color: var(--muted); }
    .filter-chip {
      background: var(--surface);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 500;
      padding: 6px 13px;
      border-radius: 999px;
      cursor: pointer;
      font-family: var(--sans);
      white-space: nowrap;
      transition: all var(--duration-fast) var(--ease-spring);
    }
    .filter-chip:hover {
      color: var(--ink);
      border-color: var(--hairline-dark-hover);
      background: var(--surface-elevated);
      transform: translateY(-1px);
    }
    .filter-chip[aria-pressed="true"] {
      background: #18181b;
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.28);
      font-weight: 600;
      box-shadow: var(--inset-highlight-button), 0 2px 8px rgba(0, 0, 0, 0.35);
    }
    [data-theme="light"] .filter-chip {
      background: #ffffff;
      color: #57554f;
      border-color: rgba(20, 20, 19, 0.12);
      box-shadow: var(--inset-highlight);
    }
    [data-theme="light"] .filter-chip:hover {
      color: #141413;
      border-color: rgba(20, 20, 19, 0.28);
    }
    [data-theme="light"] .filter-chip[aria-pressed="true"] {
      background: #141413;
      color: #ffffff;
      border-color: #141413;
      box-shadow: 0 2px 8px rgba(20, 20, 19, 0.18);
    }
    .is-collapsed-extra { display: none !important; }
    .section-expand-wrap {
      display: flex;
      justify-content: center;
      margin-top: 26px;
    }
    .btn-expand-more {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 22px;
      border-radius: 999px;
      background: var(--surface);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      color: var(--ink);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all var(--duration-fast) var(--ease-spring);
    }
    .btn-expand-more:hover {
      border-color: var(--hairline-dark-hover);
      background: var(--surface-elevated);
      color: var(--ink);
      transform: translateY(-1px);
    }
    * { box-sizing: border-box; }
    html {
      scroll-behavior: smooth;
      background-color: var(--bg-obsidian-deep);
      color-scheme: dark light;
    }
    html[data-theme="light"] {
      background-color: #fafaf9;
    }
    body.is-loading * {
      transition: none !important;
      animation: none !important;
    }
    body {
      margin: 0;
      background-color: var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      font-feature-settings: var(--font-features-base);
      letter-spacing: var(--tracking-normal);
      line-height: 1.62;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      overflow-x: hidden;
    }
    a { color: inherit; text-decoration: none; }
    a:focus-visible, button:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }
    .container { max-width: 1240px; margin: 0 auto; padding: 0 24px; }

    /* Topbar - Obsidian & Vellum Glassmorphism */
    nav.topbar {
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: 10px 0;
      background: rgba(14, 16, 23, 0.82);
      position: sticky;
      top: 0;
      z-index: 50;
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      box-shadow: 0 1px 0 rgba(255, 255, 255, 0.04);
      transition: background var(--duration-fast), border-color var(--duration-fast);
    }
    .nav-inner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: nowrap;
      min-width: 0;
    }
    .nav-brand-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .logo {
      font-weight: 700;
      font-size: 16.5px;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      letter-spacing: var(--tracking-tight);
      color: var(--ink);
      white-space: nowrap;
    }
    .logo-badge {
      display: none;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 20px;
      font-size: 13.5px;
      color: var(--muted);
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 1;
    }
    .nav-links a { transition: color var(--duration-fast); }
    .nav-links a:hover { color: var(--ink); }
    .nav-pill-highlight {
      color: #38bdf8 !important;
      background: rgba(0, 113, 227, 0.12);
      border: 1px solid rgba(0, 113, 227, 0.35);
      padding: 4px 12px;
      border-radius: 999px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring) !important;
    }
    .nav-pill-highlight:hover {
      background: rgba(0, 113, 227, 0.24);
      border-color: var(--am-blue);
      color: #fff !important;
      transform: translateY(-0.5px);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .nav-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 14px;
      background: #f4f4f5;
      color: #09090b !important;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 8px;
      border: 1px solid #f4f4f5;
      text-decoration: none;
      transition: opacity var(--duration-fast) ease, transform var(--duration-fast) var(--ease-spring);
      white-space: nowrap;
    }
    .nav-cta-btn:hover {
      opacity: 0.88;
      transform: translateY(-1px);
    }
    [data-theme="light"] .nav-cta-btn {
      background: #141413;
      border-color: #141413;
      color: #ffffff !important;
    }
    [data-theme="light"] .nav-cta-btn:hover {
      opacity: 0.88;
    }
    .theme-toggle-btn {
      background: var(--surface);
      border: var(--hairline-dark);
      color: var(--muted);
      border-radius: 8px;
      width: 32px;
      height: 32px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring);
      flex-shrink: 0;
    }
    .theme-toggle-btn:hover {
      border-color: var(--hairline-dark-hover);
      color: var(--ink);
      background: var(--surface-elevated);
      transform: translateY(-0.5px);
    }
    .theme-toggle-btn svg {
      transition: transform var(--duration-normal) var(--ease-spring);
    }
    .theme-toggle-btn:hover svg {
      transform: rotate(15deg);
    }
    .theme-toggle-btn .icon-moon { display: none; }
    .theme-toggle-btn .icon-sun { display: block; }
    [data-theme="light"] .theme-toggle-btn .icon-sun { display: none; }
    [data-theme="light"] .theme-toggle-btn .icon-moon { display: block; }

    /* Language Switcher Dropdown */
    .lang-dropdown {
      position: relative;
    }
    .lang-trigger {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--surface);
      border: var(--hairline-dark);
      color: var(--muted);
      border-radius: 8px;
      padding: 0 10px;
      height: 32px;
      font-size: 12.5px;
      font-family: var(--sans);
      font-weight: 500;
      cursor: pointer;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring);
      line-height: 1;
    }
    .lang-trigger:hover,
    .lang-dropdown:hover .lang-trigger,
    .lang-dropdown.open .lang-trigger,
    .lang-dropdown:focus-within .lang-trigger {
      border-color: var(--hairline-dark-hover);
      color: var(--ink);
      background: var(--surface-elevated);
    }
    .lang-chevron {
      transition: transform var(--duration-fast) ease;
      opacity: 0.6;
    }
    .lang-dropdown:hover .lang-chevron,
    .lang-dropdown.open .lang-chevron,
    .lang-dropdown:focus-within .lang-chevron {
      transform: rotate(180deg);
      opacity: 1;
    }
    .lang-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 140px;
      background: rgba(14, 16, 23, 0.96);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border: var(--hairline-dark);
      border-radius: 10px;
      padding: 5px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.5), var(--inset-highlight);
      opacity: 0;
      pointer-events: none;
      transform: translateY(-4px) scale(0.98);
      transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease;
      z-index: 100;
    }
    [data-theme="light"] .lang-menu {
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 16px 36px rgba(20, 20, 19, 0.1), var(--inset-highlight);
    }
    .lang-dropdown:hover .lang-menu,
    .lang-dropdown.open .lang-menu,
    .lang-dropdown:focus-within .lang-menu {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    .lang-menu-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 10px;
      border-radius: 6px;
      font-size: 12.5px;
      font-family: var(--sans);
      color: var(--muted);
      text-decoration: none;
      transition: all 0.12s ease;
    }
    .lang-menu-item:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--ink);
    }
    [data-theme="light"] .lang-menu-item:hover {
      background: rgba(20, 20, 19, 0.05);
    }
    .lang-menu-item.active {
      color: #fff;
      font-weight: 600;
      background: var(--am-blue-soft);
    }
    [data-theme="light"] .lang-menu-item.active {
      color: var(--cobalt);
      background: rgba(0, 113, 227, 0.08);
    }

    /* Hero */
    .hero {
      --hero-accent: #9da1b2;
      padding: clamp(47px, 6vw, 88px) 0 clamp(43px, 5vw, 76px);
      border-bottom: var(--hairline-dark);
      background: var(--bg);
    }
    [data-theme="light"] .hero { --hero-accent: #636059; }
    .hero-split {
      display: grid;
      grid-template-columns: minmax(0, 0.96fr) minmax(0, 1.04fr);
      gap: clamp(32px, 5vw, 76px);
      align-items: center;
    }
    .hero-split > :only-child { grid-column: 1 / -1; }
    .hero-split:has(.hero-sample[hidden]) { grid-template-columns: minmax(0, 1fr); }
    [data-news-expires][hidden], #works[hidden] { display: none !important; }
    @media (max-width: 860px) {
      .hero-split { grid-template-columns: minmax(0, 1fr); }
    }
    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--am-emerald);
      box-shadow: 0 0 6px var(--am-emerald);
      animation: am-breathe 2.4s ease-in-out infinite;
    }
    @keyframes am-breathe {
      0%, 100% { opacity: 0.6; transform: scale(0.95); }
      50% { opacity: 1; transform: scale(1.05); }
    }
    .hero-headline {
      margin: 0 0 22px;
      font-family: var(--font-sans);
      font-size: clamp(36px, 3.65vw, 54px);
      line-height: 1.12;
      letter-spacing: -0.04em;
      font-weight: 770;
      color: var(--ink);
      overflow-wrap: anywhere;
    }
    .hero-headline span { display: block; text-wrap: balance; }
    .hero-headline-accent { color: var(--hero-accent); }
    .hero p.lead {
      font-size: clamp(15px, 1.28vw, 17px);
      color: var(--muted);
      margin: 0 0 27px;
      max-width: 31em;
      line-height: 1.72;
      text-wrap: pretty;
    }
    .hero p.lead span { display: block; }
    .hero-cta-group { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .hero-cta-group .btn-primary {
      min-width: 0;
      background: var(--ink);
      border-color: var(--ink);
      color: var(--bg) !important;
      box-shadow: none;
    }
    .hero-cta-group .btn-primary:hover { opacity: 0.86; background: var(--ink); border-color: var(--ink); box-shadow: none; }
    .hero-cta-group .btn-secondary { box-shadow: none; }
    .hero-workspace-link { display: inline-block; margin-top: 14px; color: var(--muted); font-size: 13.5px; text-underline-offset: 3px; }
    .hero-workspace-link:hover { color: var(--ink); }
    .hero-sample { min-width: 0; margin: 0; }
    .hero-sample-art {
      display: grid;
      grid-template-columns: minmax(0, 1.16fr) minmax(0, 0.84fr);
      align-items: center;
      padding: clamp(28px, 3.2vw, 48px) clamp(26px, 4.4vw, 68px);
      border-radius: 18px;
      border: var(--hairline-dark);
      background: #14161d;
      overflow: hidden;
    }
    [data-theme="light"] .hero-sample-art {
      border-color: rgba(20, 20, 19, 0.07);
      background: #f1f1ee;
    }
    .hero-sample-art img {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 6px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28), 0 2px 6px rgba(0, 0, 0, 0.12);
      transition: transform 0.35s var(--ease-spring);
    }
    .hero-sample-cover { z-index: 1; transform: rotate(-4deg); }
    .hero-sample-checklist { transform: translate(-5%, 5%) rotate(6deg); }
    .hero-sample-art:hover .hero-sample-cover { transform: rotate(-2deg) translateY(-3px); }
    .hero-sample-art:hover .hero-sample-checklist { transform: translate(-3%, 2%) rotate(3.5deg); }
    .hero-sample figcaption {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 18px;
      align-items: baseline;
      justify-content: space-between;
      padding: 14px 0 0;
      color: var(--muted);
      font-size: 13px;
    }
    .hero-sample figcaption strong { color: var(--ink); font-size: 14px; }
    .hero-sample-details { display: inline-flex; gap: 4px 10px; flex-wrap: wrap; align-items: baseline; }
    .hero-sample-link { color: var(--ink); text-decoration: underline; text-decoration-color: var(--border-strong); text-underline-offset: 4px; font-weight: 600; }
    .hero-sample-link:hover { text-decoration-thickness: 2px; }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 42px;
      background: #f4f4f5;
      color: #09090b !important;
      font-weight: 600;
      font-size: 13.5px;
      padding: 0 20px;
      border-radius: 9px;
      border: 1px solid #f4f4f5;
      box-shadow: none;
      transition: transform var(--duration-fast) var(--ease-spring),
                  background var(--duration-fast) ease,
                  opacity var(--duration-fast) ease;
      white-space: nowrap;
      text-decoration: none;
      box-sizing: border-box;
      cursor: pointer;
    }
    .btn-primary:hover {
      background: #ffffff;
      border-color: #ffffff;
      transform: translateY(-1px);
    }
    .btn-primary:active { transform: var(--press-scale); }
    [data-theme="light"] .btn-primary {
      background: #18181b;
      border-color: #18181b;
      color: #fff !important;
      box-shadow: 0 2px 8px rgba(24, 24, 27, 0.16);
    }
    [data-theme="light"] .btn-primary:hover {
      background: #27272a;
      border-color: #27272a;
    }
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 42px;
      background: var(--surface);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      color: var(--ink);
      font-weight: 600;
      font-size: 13.5px;
      padding: 0 16px;
      border-radius: 9px;
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      transition: transform var(--duration-fast) var(--ease-spring),
                  border-color var(--duration-fast) ease,
                  background var(--duration-fast) ease,
                  box-shadow var(--duration-fast) ease;
      white-space: nowrap;
      text-decoration: none;
      box-sizing: border-box;
      cursor: pointer;
    }
    .btn-secondary:hover {
      border-color: var(--hairline-dark-hover);
      background: var(--surface-elevated);
      transform: translateY(-1px);
      box-shadow: var(--inset-highlight-strong), 0 6px 20px rgba(0, 0, 0, 0.25);
    }
    .btn-secondary:active { transform: var(--press-scale); }
    .stage-foot-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--am-emerald);
      font-size: 10.5px;
      flex-shrink: 0;
    }`;
