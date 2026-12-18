import { SITE_CORE_CSS } from './styles-core.js';
import { SITE_SECTIONS_CSS } from './styles-sections.js';

export function sharedSiteCss(): string {
  return SITE_CORE_CSS + SITE_SECTIONS_CSS;
}

export function templateDetailPageCss(): string {
  return `
    .detail-layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 28px; padding: 36px 0 72px; }
    .detail-layout > * { min-width: 0; max-width: 100%; }
    @media (max-width: 900px) {
      .detail-layout { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 20px 0 48px; }
      .preview-box { height: 460px; }
    }
    .preview-box { background: var(--bg-obsidian-deep); border: var(--hairline-dark); border-radius: 14px; overflow: hidden; height: 680px; box-shadow: var(--shadow-stage); width: 100%; }
    .preview-box iframe { width: 100%; height: 100%; border: none; display: block; }
    .info-panel { background: var(--surface); backdrop-filter: blur(20px); border: 1px solid var(--border); border-radius: 14px; padding: 24px; height: fit-content; box-shadow: 0 16px 40px rgba(0,0,0,0.35); width: 100%; }
    .detail-cli-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin: 0;
      background: var(--bg);
      padding: 9px 11px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--code-ink);
      cursor: pointer;
      width: 100%;
      text-align: left;
      transition: border-color 0.15s ease;
    }
    .detail-cli-row:hover { border-color: var(--cobalt); }
    .detail-cli-code { min-width: 0; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
    .detail-cli-code::-webkit-scrollbar { display: none; }
    .detail-formats { display: flex; flex-wrap: wrap; gap: 6px; }`;
}
