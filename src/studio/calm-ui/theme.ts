// Studio and the static Playground share application chrome. Artwork has its own stylesheet.
const darkPalette = `
    color-scheme: dark;
    --stage-bg: #18191c;
    --stage-dot: rgba(255, 255, 255, 0.035);
    --chrome-bg: #191a1d;
    --sidebar-bg: #1c1d20;
    --surface: #222327;
    --surface-elev: #2a2b30;
    --surface-subtle: #242529;
    --surface-hover: rgba(255, 255, 255, 0.065);
    --surface-active: rgba(255, 255, 255, 0.11);
    --border: rgba(255, 255, 255, 0.11);
    --border-subtle: rgba(255, 255, 255, 0.065);
    --border-strong: rgba(255, 255, 255, 0.20);
    --ink: #f4f3f0;
    --ink-secondary: #c0bfbc;
    --ink-muted: #a09f9b;
    --accent: #eeede9;
    --accent-hover: #ffffff;
    --accent-ink: #1a1b1d;
    --accent-soft: rgba(255, 255, 255, 0.085);
    --focus-ring: #83baff;
    --live: #73d8a7;
    --live-soft: #19392c;
    --hot: #ff9f84;
    --hot-soft: #44302c;
    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.18);
    --shadow-md: 0 8px 24px rgba(0, 0, 0, 0.24);
    --shadow-lg: 0 14px 40px rgba(0, 0, 0, 0.34);`;

export const WORKSPACE_THEME_CSS = `
  :root {
    color-scheme: light;
    --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI',
                 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
    --font-mono: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
    --text-caption: 12px;
    --text-ui: 13px;
    --text-body: 14px;
    --text-heading: 18px;
    --weight-control: 500;
    --weight-strong: 600;
    --space-1: 4px;
    --space-2: 8px;
    --space-3: 12px;
    --space-4: 16px;
    --control-size: 32px;
    --compact-size: 28px;
    --touch-size: 44px;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --radius-pill: 999px;
    --font-features-numbers: "tnum";
    --duration-fast: 120ms;
    --duration-normal: 180ms;
    --ease-spring: cubic-bezier(0.2, 0.7, 0.3, 1);
    --press-scale: scale(0.985);
    --stage-bg: #f1f2f3;
    --stage-dot: rgba(27, 31, 36, 0.033);
    --chrome-bg: #ffffff;
    --sidebar-bg: #f7f8f9;
    --surface: #ffffff;
    --surface-elev: #ffffff;
    --surface-subtle: #f1f2f3;
    --surface-hover: rgba(27, 31, 36, 0.055);
    --surface-active: rgba(27, 31, 36, 0.09);
    --border: rgba(27, 31, 36, 0.12);
    --border-subtle: rgba(27, 31, 36, 0.07);
    --border-strong: rgba(27, 31, 36, 0.22);
    --ink: #202124;
    --ink-secondary: #494c51;
    --ink-muted: #62666c;
    --accent: #252629;
    --accent-hover: #101113;
    --accent-ink: #ffffff;
    --accent-soft: rgba(27, 31, 36, 0.065);
    --focus-ring: #215eab;
    --live: #176747;
    --live-soft: #e6f3eb;
    --hot: #a63f26;
    --hot-soft: #faece5;
    --shadow-sm: 0 1px 2px rgba(27, 31, 36, 0.06);
    --shadow-md: 0 8px 24px rgba(27, 31, 36, 0.10);
    --shadow-lg: 0 14px 40px rgba(27, 31, 36, 0.14);
  }
  :root[data-theme="paper"] {
    --stage-bg: #eeeae1;
    --sidebar-bg: #f5f2eb;
    --chrome-bg: #faf8f3;
    --surface: #fffdf7;
    --surface-elev: #fffdf8;
    --surface-subtle: #eeebe3;
    --ink: #292822;
    --ink-secondary: #535048;
    --ink-muted: #6a645a;
    --focus-ring: #315e97;
  }
  :root[data-theme="dark"] { ${darkPalette} }
  @media (prefers-color-scheme: dark) {
    :root[data-theme="system"] { ${darkPalette} }
  }`;

export const WORKSPACE_INTERACTION_CSS = `
  :is(button, a[href], input, select, textarea, [tabindex]):focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
  button:disabled, button[aria-disabled="true"] {
    cursor: not-allowed;
    opacity: 0.55;
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0s !important;
      scroll-behavior: auto !important;
    }
    :root { --press-scale: none; }
  }
  @media (forced-colors: active) {
    :is(button, a[href], input, select, textarea, [tabindex]):focus-visible { outline-color: Highlight; }
  }`;
