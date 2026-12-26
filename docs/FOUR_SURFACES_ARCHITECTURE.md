# Aimake Studio Four-Surface Architecture & Convergence Plan

> Defines the clear boundaries, single-source-of-truth rules, and 3-phase maintenance simplification roadmap across **Landing Page**, **Web Playground**, **Local Web UI**, and **macOS Desktop App**.

## 1. Surface Boundaries & Non-Goals

| Surface | Entry / Build | Primary Job | Explicit Non-Goals |
| :--- | :--- | :--- | :--- |
| **Landing Page** (`aimake.cc`) | `src/site/pages/landing.ts` -> `pnpm site:build` -> `dist-site` | Conversion funnel & product showcase: communicate the 5 pillars of the local-first Content OS, embed latest flagship video & V3 desktop screenshots, drive macOS DMG download + CLI install + Playground tryout. | Do not embed workspace app logic or maintain divergent manual copy/screenshots disconnected from `docs/assets/` and `promo-studio`. |
| **Web Playground** (`aimake.cc/playground`) | `src/site/playground/` -> `dist-site/playground/` | 30-second zero-install hook: paste Markdown, switch 3:4 carousel / 16:9 deck templates live, export PNG/HTML, and guide users to the desktop app for multi-product libraries & 4K video review. | Do not replicate local filesystem indexing, 4K video review, or full BYOA preflight workflows in the browser. |
| **Local Web UI** (`aimake studio`) | `src/studio/v3-ui/` served by `src/studio/studio-server.ts` | **Single Source of Truth** for all studio UI & creator workflows. Used directly by CLI users, Linux/Windows users, and hot-reload development. | No divergent web-only feature fork; every UI fix lands here first. |
| **macOS Desktop App** (`Aimake.app` / `Aimake Dev.app`) | `desktop/macos/` + `scripts/build-macos-app.mjs` | Native shell for daily solo-creator production: fixed local port (`4395` dev / `4319` release), native menu zoom (`Cmd+=`/`-`/`0`) & fullscreen, Finder reveal bridge, drag-and-drop import, clean quit lifecycle. | Zero business-UI logic duplicated in Swift; desktop always renders the exact Local Web UI bundle. |

## 2. Single-Source-of-Truth Contracts

1. **UI Parity**: Never maintain separate UI code for Web vs. Desktop. Develop and verify interactions in Local Web UI first, then package/install the macOS shell (`pnpm desktop:build`) as a thin wrapper.
2. **Release Media Sync**: `promo-studio` is the authoritative generator for flagship launch videos and sunlit editorial covers; `docs/assets/desktop-v3-*.jpg` are the authoritative live screenshots referenced by READMEs and `src/site/`.
3. **Creator-Safe Local Backup**: Local Git backup (`#v3-git-bar` -> `/api/v3/git/status` + `/api/v3/git/snapshot`) must always identify the target repository name and path, preview uncommitted files before committing, and state clearly that snapshots are local-only (never auto-pushed).

## 3. Three-Phase Convergence Roadmap

### Phase 1 — Boundary Clarity & Safe Creator UX (Shipped)
- Replace raw `git:main · N 改动 [快照]` debug strip with creator-friendly `<repoName> · N 项未存 [存档]`, backed by `repoName` + `changedFiles` preview in `CreatorGitStatus` and a mandatory confirmation dialog before local snapshot commit.
- Surface local backup repo status inside **Brand & Settings** (`品牌与设置`).
- Publish this four-surface contract (`docs/FOUR_SURFACES_ARCHITECTURE.md`) as the governing architecture reference.

### Phase 2 — Decompose `src/studio/v3-ui/index.ts` Monolith & Clean Legacy `/studio/` Residue (Shipped)
- Split the 7,832-line monolith in `src/studio/v3-ui/index.ts` into `shell.ts` + 7 domain script modules under `src/studio/v3-ui/scripts/` with byte-for-byte identical output (reducing `index.ts` to a 38-line assembler shared identically by `aimake studio` and `Aimake.app`).
- Replace the duplicate `dist-site/studio/index.html` playground copy with a lightweight `noindex,follow` canonical redirect to `/playground/` and remove `/studio/` from `sitemap.xml`.

### Phase 3 — Creator-First Navigation Simplification (Shipped)
- Group the 10 flat sidebar views into 3 progressive tiers (**Create**: Library / Reviewer / Works; **Distribute**: Channels / Calendar / Publish Hub; **Review & Settings**: Timeline / Insights / Sources / Handoff / Local Backup), keeping advanced developer/BYOA diagnostics behind collapsible disclosures.
