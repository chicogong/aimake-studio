---
name: aimake
description: Local-first multimodal visual compiler and V3 Creator Studio. Use whenever an AI agent (Gemini, Codex, Claude Code, Cursor, OpenCode) turns local notes, repos, or briefs into design-grade .deck.md storyboards, multi-format exports (3x PNG cards, WeChat HTML, PDF, editable PPTX, CapCut drafts), and tracked multi-channel publish receipts.
cli-hub:
  spec_version: "1.0.0"
  standard: "HKUDS/CLI-Anything"
  binary: "aimake"
  version: "2.4.0"
  license: "MIT"
  runtime: "node>=22"
  flags:
    machine_readable: "--json"
    zero_backend: true
    offline_capable: true
---

# Aimake — Local-First Multimodal Visual Compiler & V3 Studio

Aimake compiles plain local Markdown (`.deck.md` or `.md`) into publication-grade visual deliverables using **38 deterministic parametric templates**, with a unified **V3 Studio** (`/v3`) for asset management, live preview, channel scheduling, and performance feedback.

Every CLI command supports `--json` (clean stdout JSON; exit codes `0`=OK, `1`=Error, `2`=Bad Args, `3`=Env/Auth, `4`=Not Found).

## 1. Core CLI Workflow

1. **Discover templates & inspect workspace**:
   ```bash
   aimake templates --json
   aimake status --json
   aimake doctor --json
   ```
2. **Ingest sources & distill local knowledge (Karpathy LLM Wiki)**:
   ```bash
   aimake intake <url-or-file> -w <workspace> --json
   aimake wiki context <vaultDir> --focus "<topic>" --json
   ```
3. **Create, lint, and render a `.deck.md` storyboard**:
   ```bash
   aimake create "<topic>" -t xhs-swiss-grid -a 3:4 -o decks/out.deck.md --json
   aimake deck lint decks/out.deck.md --json
   aimake render decks/out.deck.md -f png,wechat,pptx,pdf --json
   ```
4. **Launch unified V3 Studio** (serves `/v3` and `/` identically):
   ```bash
   aimake studio [workspace-or-deck]
   ```
5. **Publish, schedule, and close the Seller feedback loop**:
   ```bash
   aimake publish decks/out.deck.md -t all --json
   aimake cua prompt <workId> --platform xhs --json
   aimake receipt record <workId> --platform xhs --url "<live-url>" --json
   aimake metrics record <workId> --platform xhs --views 1200 --likes 85 --json
   aimake insights report --json
   ```

## 2. Live Agent-on-Canvas MCP Bridge

Connect via `aimake mcp` (stdio). Key tools:
- `aimake_studio_open` — Launch or attach to live V3 Studio and verify `GET /api/health`.
- `aimake_deck_inspect` / `aimake_slide_patch` / `aimake_deck_undo` — Inspect deck metadata/slides, patch individual slides with live SSE reload, or roll back safely.
- `aimake_render_deck` / `aimake_publish_content` — Compile multi-format deliverables and build platform publish kits.
- `aimake_wiki_ingest` / `aimake_wiki_context` / `aimake_wiki_lint` — Maintain grounded local citations.
- `aimake_analytics_report` — Read historical `(channel, template, hook)` performance before picking a template for new work.

## 3. Evergreen Quality Guardrails

- Prefer timeless, high-craft visual systems (`apple-dark-keynote`, `xhs-swiss-grid`, `xhs-paper-editorial`, `poster-risograph`, `wechat-frontpage-news`) over dated news templates.
- Never fabricate metrics, quotes, or citations; keep source files in the local workspace and verify claims before rendering.
- Use `DELETE /api/v3/assets/:id` or `POST /api/workspace/deck/delete` to safely archive unwanted decks into `.aimake/trash/`.
