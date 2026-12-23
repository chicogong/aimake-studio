# Changelog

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
