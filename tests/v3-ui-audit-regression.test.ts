import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { renderV3StudioHtml } from "../src/studio/v3-ui/index.js";
import { buildCalendarPlan } from "../src/studio/creator-ledger.js";
import { V3_SCRIPT_CORE } from "../src/studio/v3-ui/scripts/core.js";
import { V3_SCRIPT_OVERVIEW } from "../src/studio/v3-ui/scripts/overview.js";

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

  it("adds search clear button, kind-scoped filter counts, chunked grid load-more, sidebar collapse, and localized timeline badges", () => {
    expect(html).toContain('id="btn-search-clear"');
    expect(html).toContain('const kindScope =');
    expect(html).toContain('id="btn-lib-load-more"');
    expect(html).toContain('id="btn-empty-go-lib"');
    expect(html).toContain('id="btn-toggle-more-prods"');
    expect(html).toContain('renderRail();');
    expect(html).not.toContain('renderSidebar()');
    expect(html).toContain('.v3-deck-mini-kicker { padding-left: 42px; }');
    expect(html).toContain('e.platformLabel === "douyin" ? "抖音"');
    expect(html).toContain('style="width:204px;"');
    expect(html).toContain('NOISE_BRAND_KEYS');
    expect(html).toContain('标为可发布 (P)');
  });
  it("enforces Escape priority stack, escapes coverUrl/previewUrl, guards refreshWorks race, and improves dark mode contrast (PR #217)", () => {
    expect(html).toContain('if (m.id !== "v3-dialog-modal") m.classList.remove("open");');
    expect(html).toContain('const hasOpenOverlay = Boolean(document.querySelector(".v3-modal-backdrop.open") || state.workEditorOutlineOpen);');
    expect(html).toContain('src="${esc(a.coverUrl)}"');
    expect(html).toContain('src="${esc(previewUrl)}"');
    expect(html).toContain('let _refreshWorksSeq = 0;');
    expect(html).toContain('if (seq !== _refreshWorksSeq) return;');
    expect(html).toContain('--ink-muted: #90929a;');
    expect(html).toContain('color: var(--warn-ink);');
  });

  it("uses local timezone for calendar todayStr and guards ⌘K navigation against unsaved drafts", () => {
    expect(html).not.toContain('const todayStr = new Date().toISOString().slice(0, 10);');
    expect(html).toContain('const _now = new Date();');
    expect(html).toContain('if (!confirmDiscardUnsavedDraft()) return; const fn = currentItems[activeIdx].run; closeCmd(); fn();');
  });

  it("guards metrics submit button against double-submit and hardens all 6 createReadStream calls in studio-server", () => {
    expect(html).toContain('if (btnSave.disabled) return;');
    expect(html).toContain('finally { btnSave.disabled = false; }');
    const serverSrc = fs.readFileSync(path.resolve("src/studio/studio-server.ts"), "utf-8");
    const streamCount = (serverSrc.match(/createReadStream\(/g) || []).length;
    const closeCleanupCount = (serverSrc.match(/res\.on\('close'/g) || []).length;
    expect(streamCount).toBeGreaterThanOrEqual(6);
    expect(closeCleanupCount).toBeGreaterThanOrEqual(streamCount);
  });

  it("sets dialog a11y attributes on all modals, guards #btn-save-brand double-submit, and anchors calendar focusDate to current month", () => {
    for (const id of ["source-wizard-modal", "import-modal", "brand-modal", "v3-dialog-modal"]) {
      expect(html).toContain(`id="${id}" role="dialog" aria-modal="true"`);
    }
    expect(html).toContain('<button type="button" class="v3-btn v3-btn-primary" id="btn-save-brand">保存设置</button>');
    expect(html).toContain('if (btnSaveBrand.disabled) return;');
    expect(html).toContain('finally { btnSaveBrand.disabled = false; }');
    expect(html).toContain('const defaultFocusDate = (todayStr.startsWith(monthPrefix) && activeByDate[todayStr])');
    const mediaHubSrc = fs.readFileSync(path.resolve("src/studio/v3-media-hub.ts"), "utf-8");
    expect(mediaHubSrc).toContain('.tmp');
    expect(mediaHubSrc).toContain('await fs.rename(');
  });

  it("exposes Studio Overview dashboard from top-right button, brand header, ⌘K, and ⌘⇧O", () => {
    expect(html).toContain('ovBtn.id = "btn-open-overview";');
    expect(html).toContain('function renderOverview()');
    expect(html).toContain('function openOverview(toggle, skipConfirm)');
    expect(html).toContain('工作室大盘（总览）');
    expect(html).toContain('今日排期（');
    expect(html).toContain('红线阻断待处理（');
    expect(html).toContain('项目素材分布（Top 6）');
    expect(html).toContain('getUnifiedLibraryItems === "function" ? getUnifiedLibraryItems()');
    expect(html).toContain('.v3-tab-link { position: relative; border: 0; background: transparent; padding: 4px 0 6px; font-size: 13px; font-weight: 500; color: var(--ink-muted); display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0; transition: color 100ms; }');
    expect(html).toContain('.v3-filter-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;');
  });

  it("defines every referenced CSS variable across :root and [data-theme=light], enforces dark contrast and nowrap hardening, and keeps Overview/Library in sync", () => {
    const stylesSrc = fs.readFileSync(path.resolve("src/studio/v3-ui/styles.ts"), "utf-8");
    const lines = stylesSrc.split("\n");
    const rootDefs = new Set([...lines[1].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
    const lightMediaDefs = new Set([...lines[3].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
    const lightAttrDefs = new Set([...lines[5].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map((m) => m[1]));
    const usedVars = new Set([...stylesSrc.matchAll(/var\((--[a-zA-Z0-9_-]+)\)/g)].map((m) => m[1]));
    const undefinedVars = [...usedVars].filter((v) => !rootDefs.has(v));
    expect(undefinedVars).toEqual([]);
    const missingInAttrLight = [...lightMediaDefs].filter((v) => !lightAttrDefs.has(v));
    expect(missingInAttrLight).toEqual([]);
    expect(stylesSrc).not.toContain('[data-theme="dark"] { --bg: #111317;');
    expect(stylesSrc).toContain(".v3-topbar-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }");
    expect(html).toContain(".v3-ov-ok,.v3-ov-empty.v3-ov-ok{color:var(--pass-ink,#059669);}");
    expect(html).toContain('state.statusFilter = "review"');
    expect(html).toContain('const V3_VALID_VIEWS = new Set(["overview", "library", "studio", "works"');
    expect(html).toContain('if (state.view === "overview") renderOverview();');
    expect(html).toContain('state.localeFilter === "zh-CN" ? "active" : ""');
    expect(html).toContain('state.localeFilter === "en" ? "active" : ""');
  });

  it("enforces z-index modal/toast hierarchy, safe external http(s) URL filtering, zero hardcoded dark-unfriendly inline colors, and double-submit guards", () => {
    expect(html).toContain("#v3-dialog-modal { z-index: 1150; }");
    expect(html).toContain("z-index: 1400;");
    expect(html).toContain("function safeExternalUrl(raw)");
    expect(html).toContain("safeExternalUrl(slot.postUrl)");
    expect(html).toContain("safeExternalUrl(post.liveUrl)");
    expect(html).toContain("async function runWithButtonLock(btn, fn)");
    expect(html).toContain("runWithButtonLock(btnGitSnap");
    expect(html).toContain("runWithButtonLock(btnCreateMd");
    expect(html).toContain("runWithButtonLock(btnSubmitImp");
    expect(html).toContain('producthunt: "Product Hunt"');
    expect(html).toContain("let _unifiedItemsCache =");
    expect(html).toContain('const searchEl = $("#search-input");');
  });

  it("guards Chinese IME composition on Enter, cleans up media/kit audio on view switch, scrolls ⌘K active item, and prevents stale async poll overwrites", () => {
    expect(html).toContain("if (e.isComposing || e.keyCode === 229) return;");
    expect(html).toContain("!ev.isComposing && ev.keyCode !== 229");
    expect(html).toContain("if (ev.isComposing || ev.keyCode === 229) return;");
    expect(html).toContain('document.querySelectorAll("#content video, #content audio").forEach');
    expect(html).toContain('typeof stopKitAudio === "function") stopKitAudio();');
    expect(html).toContain('act.scrollIntoView({ block: "nearest" })');
    expect(html).toContain('if (state.view === "works" && state.worksSubMode !== "editor") renderWorks();');
    expect(html).toContain('setTimeout(() => URL.revokeObjectURL(url), 1000);');
    expect(html).toContain('syncWorkUrl(state.selectedWorkId, "overview");');
  });

  it("guards #226 overview regressions, #218 deck redo/delete actions, and #217 active filter chip retention", () => {
    // #226: #btn-open-overview persists across direct renderTopbar() calls
    const topbarIdx = html.indexOf("function renderTopbar()");
    const ovBtnIdx = html.indexOf('ovBtn.id = "btn-open-overview";');
    expect(topbarIdx).toBeGreaterThan(-1);
    expect(ovBtnIdx).toBeGreaterThan(topbarIdx);
    // #226: ⌘K arrow-key scrolling uses listEl (never undefined list)
    expect(html).toContain('const act = listEl.querySelector(".v3-cmd-item.active");');
    expect(html).not.toContain('const act = list.querySelector(".v3-cmd-item.active");');
    // #226: ⌘0 / Ctrl+0 is not intercepted; overview uses ⌘⇧O with typing & modal guards
    expect(html).not.toContain('(e.metaKey || e.ctrlKey) && e.key === "0"');
    expect(html).toContain('(e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === "o"');
    // #226: overview refresh bypasses 8s cache and awaits Phase 2 + git
    expect(html).toContain('await refreshAll({ force: true, awaitSecondary: true });');
    expect(html).toContain('if (force) invalidateClientApiCache();');
    expect(html).toContain('if (awaitSecondary) {');
    // #226: ⌘K skips duplicate unsaved-draft confirmation; sidebar project click leaves overview; publish syncs URL
    expect(html).toContain('run: () => openOverview(false, true)');
    expect(html).toContain('if (state.view === "studio" || state.view === "overview") state.view = "library";');
    expect(html).toContain('syncWorkUrl(state.selectedWorkId, "publish");');
    expect(html.indexOf(".v3-ov-empty{")).toBeLessThan(html.indexOf(".v3-ov-ok,.v3-ov-empty.v3-ov-ok{"));
    // #218: deck assets expose redo/delete handlers directly on both dock and review panel
    expect(html).toContain("const triggerStudioAssetRedo = async () => {");
    expect(html).toContain("const triggerStudioAssetDelete = async () => {");
    expect(html).toContain('if ($("#btn-rev-redo")) $("#btn-rev-redo").onclick = triggerStudioAssetRedo;');
    expect(html).toContain('if ($("#btn-rev-del")) $("#btn-rev-del").onclick = triggerStudioAssetDelete;');
    // #217: active filter chips stay visible even when count drops to 0 on another kind tab
    expect(html).toContain('(cntComments > 0 || state.commentOnly)');
    expect(html).toContain('(cntSilent > 0 || state.silentOnly)');
    expect(html).toContain('(cntRedo > 0 || state.redoOnly)');
    // Zero-blemish polish: no duplicate overview back button, unified publish count, and clean URL params across views
    expect(html).toContain('if (state.view !== "overview" && tbRightOv && !tbRightOv.querySelector("#btn-open-overview")) {');
    expect(html).toContain('const totalCount = typeof getUnifiedLibraryItems === "function" ? getUnifiedLibraryItems().length : (an.totalAssets ?? state.assets.length);');
    expect(html).toContain('u.searchParams.delete("kind");');
    expect(html).toContain('u.searchParams.delete("product");');
    expect(html).toContain('u.searchParams.delete("status");');
    expect(html).toContain('u.searchParams.delete("author");');
    expect(html).toContain('u.searchParams.delete("asset");');
    expect(html).toContain('$("#btn-pub-back").onclick = () => { state.view = "library"; syncLibraryUrl(); render(); };');
    expect(html).toContain('b.onclick = () => { state.view = "works"; syncWorkUrl(state.selectedWorkId, "works"); render(); };');
  });

  it("restores the selected asset URL when returning from overview to Studio", () => {
    const coreStart = V3_SCRIPT_CORE.indexOf("function syncWorkUrl(");
    const coreEnd = V3_SCRIPT_CORE.indexOf("function openWork(", coreStart);
    const overviewEnd = V3_SCRIPT_OVERVIEW.indexOf("function renderOverview(");
    const window = {
      location: { href: "http://localhost/v3?view=studio&asset=asset_1" },
      history: { replaceState(_a: unknown, _b: unknown, url: string) { window.location.href = new URL(url, window.location.href).href; } },
    };
    const state = { view: "studio", prevView: "", selectedAssetId: "asset_1" as string | null, selectedWorkId: "" };
    const ctx = vm.createContext({ window, state, URL, confirmDiscardUnsavedDraft: () => true, render: () => {} });
    vm.runInContext(V3_SCRIPT_CORE.slice(coreStart, coreEnd) + "\n" + V3_SCRIPT_OVERVIEW.slice(0, overviewEnd), ctx);
    const params = () => new URL(window.location.href).searchParams;
    vm.runInContext("openOverview(false)", ctx);
    expect(params().get("view")).toBe("overview");
    expect(params().has("asset")).toBe(false);
    vm.runInContext("openOverview(true)", ctx);
    expect(params().get("view")).toBe("studio");
    expect(params().get("asset")).toBe("asset_1");
    vm.runInContext('syncWorkUrl("work_1", "works")', ctx);
    expect(params().get("work")).toBe("work_1");
    expect(params().has("asset")).toBe(false);
    vm.runInContext('state.selectedAssetId = null; syncWorkUrl("", "studio")', ctx);
    expect(params().has("asset")).toBe(false);
  });

  it("excludes works already scheduled/published under legacySlug from buildCalendarPlan unscheduledWorks", () => {
    const plan = buildCalendarPlan(
      "/tmp/ledger.jsonl",
      [
        {
          eventId: "evt_1",
          type: "receipt",
          ts: "2026-12-27T10:00:00.000Z",
          workId: "legacy-work-slug",
          platform: "xhs",
          status: "published",
        },
      ],
      [
        {
          workId: "wk_canonical_1",
          canonicalWorkId: "wk_canonical_1",
          legacySlug: "legacy-work-slug",
          title: "Scheduled via Legacy Slug",
          dirPath: "/tmp/legacy-work-slug",
          channels: { xhs: { platform: "xhs", copyPath: "/tmp/copy.md", copy: "hi", images: [] } },
          preflight: { ok: true, warnings: [], blockers: [] },
        } as never,
        {
          workId: "wk_canonical_2",
          canonicalWorkId: "wk_canonical_2",
          legacySlug: "truly-unscheduled-slug",
          title: "Truly Unscheduled",
          dirPath: "/tmp/truly-unscheduled-slug",
          channels: { xhs: { platform: "xhs", copyPath: "/tmp/copy2.md", copy: "hi", images: [] } },
          preflight: { ok: true, warnings: [], blockers: [] },
        } as never,
      ],
    );
    expect(plan.unscheduledWorks.map((w) => w.workId)).toEqual(["wk_canonical_2"]);
    expect(plan.slots[0]?.workTitle).toBe("Scheduled via Legacy Slug");
  });

  it("polishes overview published feed, topbar active state, overflow cues, author filter reset, and two-row asset card footer (v2.4.1)", () => {
    // Overview "最近上线" strictly renders published events rather than scheduled items
    expect(html).toContain('const publishedEvents = tlEvents.filter((e) => e && e.status === "published");');
    expect(html).toContain('publishedEvents.length > 0');
    expect(html).toContain('尚无已发布上线回执，可在上线记录页补录发布链接。');
    // Top-right #btn-open-overview keeps "大盘" label with aria-current="page" on overview (no duplicate "返回")
    expect(html).toContain('if (state.view === "overview") ovBtn.setAttribute("aria-current", "page");');
    expect(html).toContain('<span>大盘</span>');
    expect(html).not.toContain('(state.view === "overview" ? "返回" : "大盘")');
    // Overflow footer buttons for truncated overview lists & standardized row action container
    expect(html).toContain('.v3-ov-more-btn{');
    expect(html).toContain('.v3-ov-row-actions{');
    expect(html).toContain("还有 ' + (todaySlots.length - 6) + ' 项今日排期，打开月视图 →");
    expect(html).toContain("还有 ' + (blockedWorks.length - 6) + ' 项红线阻断，查看全部作品 →");
    expect(html).toContain("还有 ' + (publishedEvents.length - 5) + ' 条已上线记录，查看全部 →");
    // Overview KPI/project jumps reset authorFilter too
    expect(html).toContain('state.authorFilter = "all";');
    // Asset card separates project/status row (.v3-card-sub-proj) from author/link/delete footer (.v3-card-foot)
    expect(html).toContain('<span class="v3-card-sub-proj"');
    expect(html).toContain('<div class="v3-card-foot">');
    expect(html).toContain('.v3-card-foot { display: flex; align-items: center;');
    expect(html).toContain('.v3-card-ready-pill {');
  });

  it("emits syntactically valid inline JavaScript in renderV3StudioHtml()", () => {
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(scripts.length).toBeGreaterThan(0);
    for (const code of scripts) {
      if (code.trim()) {
        expect(() => new vm.Script(code)).not.toThrow();
      }
    }
  });
});
