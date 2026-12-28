import { describe, expect, it } from "vitest";
import { renderV3StudioHtml } from "../src/studio/v3-ui/index.js";

describe("Aimake Studio V3 UI audit regressions", () => {
  const html = renderV3StudioHtml();

  it("preserves escaped \\s regexes in generated client JS (cleanTitle must not strip lowercase 's')", () => {
    expect(html).toContain('.replace(/\\s+/g, " ")');
    expect(html).not.toContain('.replace(/s+/g, " ")');
    expect(html).toContain('replace(/^[-*]\\s+/, "• ")');
    expect(html).toContain('if (!/^#{1,4}\\s/.test(trimmed))');
  });

  it("re-attaches immersive mode button on topbar re-render and keeps panel toggle synced", () => {
    expect(html).toContain('ensureImmersiveTopbarBtn();');
    expect(html).toContain('(!state.immersive && state.showRightPanel) ? "收起发稿栏" : "展开发稿栏"');
  });

  it("provides prev/this/next month navigation in calendar month view", () => {
    expect(html).toContain('id="btn-cal-prev-month"');
    expect(html).toContain('id="btn-cal-this-month"');
    expect(html).toContain('id="btn-cal-next-month"');
  });

  it("prevents command palette right tag wrapping and enhances dark mode card contrast", () => {
    expect(html).toContain('.v3-cmd-item small{font-size:11.5px;color:var(--ink-muted);white-space:nowrap;flex-shrink:0;}');
    expect(html).toContain('html[data-theme="dark"] .v3-card-sub-link { color: #818cf8; }');
  });

  it("surfaces other-channel red-line blockers in works preflight card", () => {
    expect(html).toContain('其他渠道红线阻断');
  });
});
