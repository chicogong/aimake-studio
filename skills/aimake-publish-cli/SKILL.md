---
name: aimake-publish-cli
description: CLI-first 10-platform content publishing, preflight linting, open multi-style & external skill discovery, and unified draft/publish receipt tracking for Aimake Studio. Use whenever compiling, linting, or recording multi-platform social content across Xiaohongshu, Douyin, Bilibili, WeChat MP, Zhihu, Juejin, Dev.to, X, YouTube, and Bluesky without needing MCP tool bloat.
---

# Aimake Publish CLI — Agent Skill

## Core Philosophy

1. **CLI + Skill First (Zero MCP Bloat)**: Prefer invoking `aimake` CLI subcommands with `--json` over adding heavy MCP tool schemas. CLI commands work identically across Gemini, Claude Code, Codex, OpenCode, and Cursor with zero persistent context overhead.
2. **Open Multi-Style Creation**: Never lock all posts into a single template or visual style. Discover and mix Aimake flagship templates, diverse non-beige aesthetics (Pastel Perspective, Liquid Glass, Scrapbook Collage, Risograph, Acid Brutalist, Swiss Editorial, Apple Dark Keynote, Warm Paper, Geek Whiteboard, Founder Carousel), and any workspace/external `SKILL.md` creative skills.
3. **Draft-First Safety**: Compile and lint locally first, push to platform **drafts** (never auto-click final public publish without explicit user approval), and record every draft/live URL into `ledger.jsonl`.
4. **Reviewer Ownership Boundary**: NEVER auto-set `rating`, `favorite`, or `readyToPublish` on any work or asset—those fields belong strictly to the human creator.

## Standard 4-Step Workflow

### Step 1: Discover Creative Styles & External Skills

Before creating or compiling a work, inspect available styles and external skills so each piece uses the most fitting visual direction:

```bash
aimake style list --workspace <workspaceDir> --json
# Filter for a specific platform (e.g. xhs, douyin, youtube, wechat)
aimake style list --platform douyin --json
# Include extra external skills directories
aimake style list --skills-dir ~/Github/skills --json
```

### Step 2: Compile & Preflight-Lint Across 10 Platforms

Compile a work ID (from `social-works/`) or a standalone Markdown file into platform-ready packages and run strict preflight checks:

```bash
# Lint only (CI / agent gate)
aimake pack lint <workIdOrFile> --dir <socialWorksDir> --strict --json

# Compile all 10 platforms (xhs, douyin, bilibili, wechat, zhihu, juejin, devto, x, youtube, bluesky)
aimake pack compile <workIdOrFile> \
  --dir <socialWorksDir> \
  --style pastel-perspective-carousel \
  --out ./compiled-pack \
  --json

# If YouTube channel is unverified (e.g. +86 phone restriction):
aimake pack compile <workIdOrFile> \
  --platforms youtube,x,bluesky \
  --unverified-youtube \
  --json
```

### Key Platform Guardrails Enforced Automatically

- **小红书 (`xhs`)**: Title ≤ 20 chars, body ≤ 1000 chars, 3–9 carousel images or video, single-session lock (no concurrent browser tabs).
- **抖音 (`douyin`)**: Dual 3:4 + 4:3 covers, warns against bright/white-background screenshots (`DOUYIN_BRIGHT_COVER_RISK`) to prevent throttling.
- **B 站 (`bilibili`)**: Title ≤ 80 chars, blocks empty or default `音乐` category (defaults to `科技数码`).
- **微信公众号 (`wechat`)**: Compiles Markdown to inline safe HTML + enforces dedicated 50–65 char summary (prevents 41-char auto-truncation).
- **知乎 (`zhihu`)**: Strips raw Markdown (`**`, `#`, backticks) into clean paragraphs + `richHtml` so raw syntax never leaks.
- **稀土掘金 (`juejin`)**: Preserves native Markdown, enforces summary ≤ 100 chars, catches unresolved placeholders and mojibake.
- **Dev.to (`devto`)**: Generates YAML frontmatter (`published: false`, ≤ 4 tags), blocks local `/Users/...` or relative image paths (must be public URLs).
- **X (`x`)**: Splits `mainPost` (≤ 280 chars, zero URLs) + `firstReplyCopy` (holds links).
- **YouTube (`youtube`)**: When unverified (`httpsLinksAllowed=false`), strips `https://` prefixes to clean domains and flags video-frame thumbnail mode; always sets COPPA `notMadeForKids: true`.
- **Bluesky (`bluesky`)**: Enforces ≤ 300 chars with canonical link.

### Step 3: Record Draft or Live Publish Receipts

Always record a receipt immediately after saving a draft or publishing live. Include `--asset-id` + `--workspace` to dual-write into `v3-assets.json`:

```bash
# Record a draft awaiting human review
aimake receipt record <workId> \
  --platform wechat \
  --status draft \
  --draft-id "<draftId>" \
  --edit-url "<editorUrl>" \
  --asset-id "<assetId>" \
  --workspace <workspaceDir> \
  --dir <socialWorksDir> \
  --json

# Record a live published post
aimake receipt record <workId> \
  --platform x \
  --status published \
  --url "<liveUrl>" \
  --first-reply "<firstReplyCopy>" \
  --dir <socialWorksDir> \
  --json
```

### Step 4: Audit Pending Drafts & Normalize Legacy Ledgers

```bash
# List all drafts/scheduled items waiting for human review & final click
aimake receipt pending --dir <socialWorksDir> --json

# Dry-run / apply normalization on legacy ledger.jsonl rows (work_id -> workId, wechat_mp -> wechat)
aimake receipt normalize --dir <socialWorksDir> --dry-run --json
aimake receipt normalize --dir <socialWorksDir> --json
```
