import { renderV3StudioHtml } from "../src/studio/v3-ui/index.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { V3_STUDIO_STYLES } from "../src/studio/v3-ui/styles.js";

const ROOT = resolve(import.meta.dirname, "..");

describe("Aimake Studio V3 UI hierarchy polish & DESIGN.md", () => {
  it("documents strict L1/L2/L3 control hierarchy and tokens in DESIGN.md", () => {
    const doc = readFileSync(resolve(ROOT, "DESIGN.md"), "utf-8");
    expect(doc).toContain("L1 Primary CTA");
    expect(doc).toContain("L2 Selected / Toggle State");
    expect(doc).toContain("L3 Ghost / Cross-View Navigation");
    expect(doc).toContain("at most 1 per viewport");
    expect(doc).toContain(".v3-work-plats-line");
    expect(doc).toContain("v3-rating-details");
  });

  it("downgrades platform tabs, sort/filter toggles, and rating controls to L2/L3 in CSS", () => {
    // Platform active pill should use L2 surface + border-strong instead of solid L1 primary fill
    expect(V3_STUDIO_STYLES).toMatch(/\.v3-plat-btn\.active\s*\{[^}]*background:\s*var\(--surface\)/);
    expect(V3_STUDIO_STYLES).not.toMatch(/\.v3-plat-btn\.active\s*\{[^}]*background:\s*var\(--btn-primary-bg\)/);

    // New hierarchy classes exist
    expect(V3_STUDIO_STYLES).toContain(".v3-seg-btn.active");
    expect(V3_STUDIO_STYLES).toContain(".v3-chip.active");
    expect(V3_STUDIO_STYLES).toContain(".v3-stage-jumps");
    expect(V3_STUDIO_STYLES).toContain(".v3-work-plats-line");
    expect(V3_STUDIO_STYLES).toContain(".v3-tier-btn.active.tier-priority");
    expect(V3_STUDIO_STYLES).toContain(".v3-star-btn.active");
    expect(V3_STUDIO_STYLES).toContain("v3-rating-details");
  });

  it("enforces single L1 CTA, instant-save 3-tier + star rating, collapsible dimensions, and clean work card footer", () => {
    const src = renderV3StudioHtml();

    // Sort & tier filter controls use L2 segmented/chip classes instead of v3-btn-primary
    expect(src).toContain('class="v3-seg-btn ');
    expect(src).toContain('class="v3-chip ');
    expect(src).not.toMatch(/data-work-sort="updated"[^>]*v3-btn-primary/);
    expect(src).not.toMatch(/data-work-tier="all"[^>]*v3-btn-primary/);

    // Stage lateral jumps are L3 ghost buttons separated from platform tabs
    expect(src).toContain('class="v3-stage-jumps"');
    expect(src).toContain('class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-cal">去排期 →');
    expect(src).toContain('class="v3-btn v3-btn-ghost v3-btn-sm" id="btn-work-to-pub">去发布台 →');

    // Work list card uses muted single-line platform footer instead of pill soup
    expect(src).toContain('class="v3-work-plats-line"');
    expect(src).not.toContain('plats.slice(0, 3).map((p) => \'<span class="v3-pill">\'');

    // Rating card uses instant-save 3-tier buttons, compact star buttons, auto-save note, and collapsible details
    expect(src).toContain('data-rate-tier="');
    expect(src).toContain('class="v3-star-btn ');
    expect(src).toContain('class="v3-rating-details"');
    expect(src).toContain('id="work-rating-save-status"');
    // Rating save button inside details is downgraded to L2 secondary (no v3-btn-primary)
    expect(src).toContain('class="v3-btn v3-btn-sm" id="btn-save-work-rating">应用维度分');
    expect(src).not.toContain('v3-btn-primary v3-btn-sm" id="btn-save-work-rating"');
  });

  it("docks theme toggle in rail footer, aligns full-bleed stage bar, and renders clean device preview body", () => {
    const src = renderV3StudioHtml();

    // Theme toggle lives once inside .v3-rail-footer-row rather than repeated in view topbars
    expect(src).toContain('class="v3-rail-footer-row"');
    expect((src.match(/id="btn-theme-toggle"/g) || []).length).toBe(1);

    // Stage bar sits above dedicated scroll container and is full-width docked in CSS
    expect(src).toContain('class="v3-stage-scroll"');
    expect(V3_STUDIO_STYLES).toMatch(/\.v3-stage-bar\s*\{[^}]*border-bottom:/);
    expect(V3_STUDIO_STYLES).not.toMatch(/\.v3-stage-bar\s*\{[^}]*max-width:\s*640px/);

    // Preview body strips markdown boilerplate via formatDevicePreviewBody
    expect(src).toContain("function formatDevicePreviewBody(");
    expect(src).toContain("formatDevicePreviewBody(ch.body");
  });

  it("reparents the single #btn-theme-toggle into mobile topbar when viewport <= 799px so mobile users and E2E can toggle theme without opening the off-canvas rail", () => {
    const src = renderV3StudioHtml();
    expect(src).toContain("function syncThemeTogglePlacement()");
    expect(src).toContain("window.innerWidth <= 799");
    expect(src).toContain('window.addEventListener("resize", syncThemeTogglePlacement)');
  });

  it("syncs Production Kit topbar count, prevents card delete clipping, and formats BYOA_F timeline notes", () => {
    const html = renderV3StudioHtml();
    expect(html).toContain("function filteredKitItems()");
    expect(html).toContain('const prod = isKit ? "制作素材库"');
    expect(html).toContain(".v3-card-sub-link { min-width: 0; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis;");
    expect(html).toContain(".v3-card-del { margin-left: auto; flex-shrink: 0;");
    expect(html).toContain("function formatTimelineNotes(notes)");
    expect(html).toContain("formatTimelineNotes(e.notes)");
  });
});
