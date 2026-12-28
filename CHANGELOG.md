# Changelog

## 2.4.0

- Add overview and publish outbound "查看原文 ↗" links, hide simulated and sandbox_* slots from the formal release calendar by default, keep published ledger works from being marked as draft blockers, and derive missing postUrl values from postId (recomputing them when a later receipt changes postId) (#229).
- Fix xhs-pastel-carousel export so PNG, PDF and MP4 render every slide and the carousel navigation no longer leaks into exported pages; harden the 10-platform publisher compiler, reject unknown platform names, preserve unknown receipt lines and fields, and make the CLI and Studio share the same default ledger path (#193, #224, #223, #222) (#232).
- Fix Studio Overview regressions (topbar button disappearing, ⌘K arrow ReferenceError, ⌘0 zoom conflict, stale refresh), deck redo/delete buttons, and stuck filter chips; fix Production Kit "复制 AI 引用", stale /api/v3/works cache after creating a work, colliding kitIds for Chinese filenames, readyToPublish persistence, and CLI/Studio workId mismatch for ratings (#226, #218, #217, #206, #205, #200, #199, #192) (#230).
- Add the Studio Overview dashboard opened from the top-right button, brand header, ⌘K and ⌘0 alternatives (#225), and add WorkDeck-style author attribution across assets, works, CLI and UI (#215).
- Add the CLI-first 10-platform publisher compiler with an open style/skill registry, and harden the UI and desktop app (#220).
- Modularize the V3 UI and clean up the site (#203), add V3 reviewer mode, Production Kit and fixed ports (#198), replace emoji with linear SVG icons and complete macOS zoom and fullscreen (#201), and apply UI/UX audit fixes and hardening (#216, #219, #214, #209).
- Add missing theme-color, SVG icon link, og:image dimensions and @chicogong twitter handles on the website (#231), and fix canonical URLs, sitemap lastmod and playground canonical (#228).

## 2.3.1

- Add a voice/agent-friendly work rating CLI (`#N` and `@current` targets, `--delta`, `--tier`, `--above`, `--append-note`, `--undo`) with `.aimake/studio-context.json`, and keep the Studio page in sync through 2.5s polling that requests `/api/v3/works?freshRatings=1` to bypass the 15s works cache, highlighting the changed work and showing a toast (#196).
- Add `DESIGN.md` and apply a strict L1/L2/L3 control hierarchy so the only primary button on screen is "复制草稿制作指令"; make the stage bar full width, move the theme toggle to a moon/sun icon at the bottom of the left rail on desktop and into the top bar on viewports of 799px and below, upgrade the right rating card to one-click three-tier rating, compact 5-star rating, auto-saved notes on Enter or blur, and collapsible detail dimensions, strip Markdown template headers from the preview, and improve dark-mode semantic contrast (#196).
- Polish the sidebar count badges, hide zero counts, remove the ambiguous publish sum, and keep the count tag at the 11px font floor (#195).
- Add work quality rating, publish weight scoring, and a soft preflight gate, support the `--score` alias in work rating, add the clear-dimensions action in the UI, add the `xhs-pastel-carousel` template (38 templates) with two flagship showcase decks, support media-manifest mounting, variant platform routing, and library URL filter deeplinks, sort library assets newest-first with 4K/2K master badges, serve WebVTT subtitle variants as `text/vtt`, harden the PDF FlateDecode limit, and fix #181, #182, and #185 (#187).
- Unify the V3 Studio UI: delete the legacy Calm UI, add V3 asset delete and trash-safe deck archive, replace stale news decks with evergreen flagships, speed up `/api/v3/*` with caches, parallel realpath, `/v3` ETag, an mtime-keyed deck preview LRU cache, and a single-roundtrip `/api/v3/bootstrap`, slim the studio server and lazy-load the CLI, wire desktop bridges and deeplinks, add the standard macOS Edit menu, enforce the 11px font floor, and complete the WorkDeck UX sweep (#174, #175 and follow-up commits).
- Add zero-dependency local PDF, DOCX, and XLSX structured Markdown intake, a unified four-site cross-site `utm_content` builder and parser, the zero-click AI onboard command with single-prompt README bootstrap, and remove unreferenced docs, assets, and scripts (#180).
- Add a bilingual AI setup guide (#173), and fix #170 and #171 while syncing the four-locale READMEs and DOCS_INDEX to v2.3.0 (#172).

## 2.3.0

- Ship the BYOA A–G creator control plane in `/v3`: read-only local/Git content sources, unified work editor with knowledge-base evidence retrieval and handbooks, workspace-scoped handoff jobs, independent channel editions with draft/schedule/receipt separation, release calendar and published timeline, multi-window insights snapshots, cohort baselines, and learning card lifecycle (#164).
- Add CLI v2 strong contracts: 9-domain `aimake schema` registry, `aimake skill` package manager (`list`, `inspect`, `install`, `verify`, `eval`, `rollback` with SHA-256 lockfile and workspace preset visibility), `aimake work list`, unified Envelope v1 (including error and argument validation envelopes), and `--fields` projection (#164).
- Polish the Studio UI with calm monochrome tokens, 3-group sidebar navigation, single-row desktop editor toolbar, collapsible technical details, `⌘K` command palette, global `Escape` modal dismissal, consistent theme toggles across all 10 views, auto-selected first source preview, and `390px` mobile layout fixes (#164).
- Auto-detect the nearest `.aimake/workspace.json` root when launching `aimake studio decks/<file>.deck.md` without `--workspace`, unify derived work titles across views, hydrate brand defaults from `.aimake/brand-kit.json`, fix the `renderCalendar` scroll-restore regression, and sync `aimake-deck-composer` template count copy to 37 templates (#164).
- Harden `scripts/audit-secrets.mjs` against private workspace paths and sanitize legacy documentation path references (#167).
- Fix `deriveHighlightTitle` decimal-dot splitting (#157), `getTemplateScenario` explicit ID precedence (#160), `resolveJobLocale` frontmatter fallback (#161), global `--json` flag placement before CLI v2 subcommands (#165), and `aimake skill verify` mismatched/missing target SHA reporting (#166) (#168).

## 2.2.0

- Launch Aimake Studio v3.0 Calm Studio Control Room UI with multi-product brand kits, conversational deck creation, 8 flagship templates, promo-studio media hub, Range video streaming, frame-cover capture, and unified 4-channel Publish Deck analytics (#151).
- Unify the Playground and CLI Markdown rich-block parser and renderer, keep compact mobile Playground controls readable, and align four-locale hero headlines and subtitles across `aimake.cc` (#147, #152, #153, #154).
- Add 2026 flagship macro showcase decks and brand art assets, relocate relative assets under `examples/assets/brand-art-2026/`, add `ratio:` frontmatter fallback warnings, and emit explicit CLI warnings for unsafe image paths (#148, #150).
- Parallelize `aimake doctor` environment probes and align CLI test timeouts (#149).

## 2.1.3

- Upgrade image-size to 2.4.0 for PowerPoint image handling and remove the legacy transitive parser from npm installations.
- Bundle the PPTX renderer and its TypeScript declarations. Allow extra time for a cold browser launch during export diagnostics.
- Add channel previews, publication receipts and a local analytics ledger. WorkDeck feedback defaults to a dry run.
- Align the CLI installation instructions across all four languages.
