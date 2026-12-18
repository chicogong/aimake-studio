---
name: aimake
description: Local-first Multi-Agent Creative OS & deterministic rendering bus (HKUDS/CLI-Anything). Use whenever an AI agent (Gemini App, Codex, Claude Code, Grok Bot, Cursor) helps turn a raw idea into researched notes, generated visuals, design-grade .deck.md storyboards, multi-format exports (PNG cards, WeChat HTML, PDF, editable PPTX, CapCut drafts), and publish handoffs inside a local jobs/<id>/ folder.
cli-hub:
  spec_version: "1.0.0"
  standard: "HKUDS/CLI-Anything"
  binary: "aimake"
  version: "2.1.3"
  license: "MIT"
  runtime: "node>=18"
  flags:
    machine_readable: "--json"
    zero_backend: true
    offline_capable: true
---

# Aimake — Multi-Agent Local Creative Bus

Aimake is your **deterministic local factory + visual stage**, designed to collaborate with whichever AI agents you already use (**Gemini App Task Mode**, **Codex**, **Claude Code**, **Grok Bot**, **Cursor**) over plain local files.

Every command supports `--json` (pristine stdout JSON, exit codes `0`=OK, `1`=Error, `2`=Bad Args, `3`=Env/Auth, `4`=Not Found). Full subcommand catalog: see `references/cli-reference.md`.

## 1. Standard Job Folder (`jobs/<date>-<slug>/`)

Every creation runs inside one self-contained local folder that multiple agents can read and write:

```text
jobs/<job-id>/
  job.json              # Live stage: idea -> researching -> assets_pending -> drafted -> rendered -> published
  brief.md              # User's raw idea, target channels, and collaboration checklist
  sources/              # Research Agent drops verified web notes, data, and citations here
  asset-requests.json   # Visual requests with exact aspect/px dimensions & prompts
  assets/               # Image Agent saves generated PNG/JPG files here
  draft.deck.md         # Writer Agent edits the structured Markdown storyboard
  renders/              # Aimake compiles PNG / WeChat HTML / PDF / PPTX / HTML here
  publish/handoff.json  # Platform-ready titles, summaries, tags, and artifact paths
  analytics/            # Ops Agent writes back post-publish metrics snapshots
```

## 2. Multi-Agent Collaboration Loop

1. **Initialize a job from any rough idea**:
   ```bash
   aimake job init "2026 个人硬件美学观察" --channels xhs,wechat,pptx --template xhs-warm-magazine --json
   ```
2. **Research Agent** (Gemini / Grok / Web):
   - Pull live sources (`aimake radar --json` or `aimake intake <url> -w jobs/<id> --json`) or write verified Markdown notes directly into `jobs/<id>/sources/`.
3. **Declare missing visuals** (Writer / Director Agent):
   ```bash
   aimake job assets jobs/<id> --add --slide 1 --placement background --filename cover.png --prompt "Architectural glass tower in alpine snow, editorial photography" --json
   ```
4. **Image Agent** (Gemini / Grok / Local generator):
   - Read `jobs/<id>/asset-requests.json` for `status: "pending"` items, generate images matching `width`×`height`, and save them to `jobs/<id>/assets/<filename>`.
5. **Sync assets & render deliverables** (Aimake Engine):
   ```bash
   aimake job assets jobs/<id> --sync --json
   aimake job render jobs/<id> --formats html,wechat,png --json
   ```
   Or keep live auto-rebuild running while multiple agents work in parallel:
   ```bash
   aimake job watch jobs/<id> --formats html,wechat
   ```
6. **Check live status & handoff**:
   ```bash
   aimake job status jobs/<id> --json
   ```
   Read `nextAction` to see which agent role should act next, or open `publish/handoff.json` for platform publishing.

## 3. Core Existing Commands

- `aimake templates --json` — List all 36 parametric design templates.
- `aimake render <deck.md> -f <png|wechat|pdf|pptx|html|mp4|capcut> --json` — Direct single-file rendering.
- `aimake studio [deck.md]` — Launch local Calm Studio visual stage.
- `aimake wiki context <vault> --focus <topic> --json` — Pull bounded Karpathy LLM Wiki evidence.
- `aimake publish <deck.md> -t all --json` — Build full multi-platform publishing kit & receipt.

## 4. Live Agent-on-Canvas MCP Bridge

Aimake Studio exposes a live visual stage that any MCP-capable AI client (Claude Code, Codex, Cursor, Windsurf, Gemini CLI, OpenCode, OpenClaw) can open, inspect, and edit while the user watches changes animate in real time:

- `aimake_studio_open` — Launch or attach to the live Calm Studio window for a workspace/deck and verify health (`GET /api/health`).
- `aimake_deck_inspect` — Read the current deck's metadata, active template, and slide-by-slide structure (`index`, `eyebrow`, `title`, `bullets`, `director` annotations) before making edits.
- `aimake_slide_patch` — Patch a specific slide's title, subtitle, eyebrow, body, or layout on disk, triggering instant SSE live reload (`revisionId` + `source: "mcp-agent"`) and an AI pulse highlight on the stage.
- `aimake_deck_undo` — Roll back the last AI/agent modification cleanly using the disk revision snapshot.
- `aimake_stage_focus` — Jump the live Studio preview to a target slide index or highlight a normalized focus coordinate (`[x, y]`).
- **Interactive Stage Controls**: Inside Calm Studio, users can press `⌘⇧K` (or click **AI 对话改稿**) to send an inline edit prompt for the active slide, or click **导演取点** to pick a normalized `[x, y]` coordinate that writes `<!-- director: focus=[x,y] zoom=1.35 -->` directly into `.deck.md` for video camera choreography.

## Seller Closed-Loop Rule (Measure -> Iterate)
Before selecting a template, aspect ratio, or opening hook for a new `aimake job init`, always read recent historical performance from the workspace ledger:
```bash
aimake analytics report --channel <target> --since 30d --json
```
(Or invoke the `aimake_analytics_report` MCP tool.) Prioritize top-scoring `(channel, template, hook)` combinations and avoid reusing low-converting styles without explicit cover/hook iteration. After T+24h/T+7d metrics are pulled or imported, run `aimake analytics feedback --workdeck-dir <dir>` to feed high-signal market insights back into WorkDeck.
