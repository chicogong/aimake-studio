import { describe, it, expect } from "vitest";
import { renderV3StudioHtml } from "../src/studio/v3-ui/index.js";

describe("Studio V3 sidebar badge polish", () => {
  const html = renderV3StudioHtml();

  it("produces valid inline client JavaScript syntax", () => {
    const matches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(() => new Function(m[1])).not.toThrow();
    }
  });

  it("hides zero badges cleanly with sans tabular numerals", () => {
    expect(html).toContain(".v3-count.is-zero { display: none; }");
    expect(html).toContain(".v3-count { font-size: 11.5px; font-family: var(--font-sans); font-variant-numeric: tabular-nums;");
    expect(html).toContain('id="nav-count-handoff" aria-hidden="true">0</span>');
    expect(html).toContain('id="nav-count-channels" aria-hidden="true">0</span>');
    expect(html).toContain('id="nav-count-calendar" aria-hidden="true">0</span>');
    expect(html).toContain('id="nav-count-insights" aria-hidden="true">0</span>');
  });

  it("keeps 一键发布台 clean without an ambiguous combined count", () => {
    expect(html).toContain('id="nav-count-pub" aria-hidden="true"></span>');
    expect(html).not.toContain('const pubCount = state.works.length');
  });

  it("preserves DOM textContent for E2E assertions while adding hover tooltips", () => {
    expect(html).toContain("function setNavCount(selector, count, tooltipFn)");
    expect(html).toContain("el.textContent = String(n);");
    expect(html).toContain('el.classList.toggle("is-zero", isZero);');
    expect(html).toContain("共 \" + n + \" 项素材资产");
    expect(html).toContain("条待发布排期");
    expect(html).toContain("已记录 \" + n + \" 条上线回执");
  });

  it("uses unified library items for rail asset, project directory, and scoped tab counts", () => {
    expect(html).toContain("const unifiedItems = getUnifiedLibraryItems();");
    expect(html).toContain('setNavCount("#nav-count-all", unifiedItems.length');
    expect(html).toContain('{ id: "all", name: "全部项目", color: "#6f6e6a", count: unifiedItems.length }');
    expect(html).toContain("const scoped = aliasSet ? getUnifiedLibraryItems().filter((a) => aliasSet.has(a.productId)) : getUnifiedLibraryItems();");
  });
});
