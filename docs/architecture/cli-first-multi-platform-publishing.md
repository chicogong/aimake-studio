# CLI-First Multi-Platform Publishing & Open Style Architecture

## 1. Why CLI + Agent Skill Instead of Expanding MCP

For Aimake Studio's multi-platform publishing workflow, we intentionally chose **CLI (`aimake ... --json`) + Agent Skill (`skills/aimake-publish-cli/SKILL.md`)** over expanding `src/mcp/mcp-server.ts` with dozens of new MCP tools:

| Dimension | CLI + Agent Skill | Heavy MCP Server Expansion |
| --- | --- | --- |
| **Context Token Cost** | Zero idle overhead; Skill loads on demand only when publishing | Every MCP tool JSON schema is injected into every turn |
| **Agent Portability** | Works uniformly in Gemini, Claude Code, Codex, OpenCode, Cursor, CI | Requires per-host MCP config, restarts, and transport debugging |
| **Composability** | Pipes cleanly with `jq`, `ffmpeg`, `git`, and WorkDeck CLI | Rigid request/response JSON-RPC boundary |
| **Debuggability** | Human and agent run the exact same reproducible command | Harder to replay and inspect outside an MCP host |

**When MCP still makes sense**: Keep the existing lean MCP surface for non-shell hosts or structured UI-card integrations. All publishing compilation, preflight linting, style discovery, and receipt ledger operations live in the CLI first.

## 2. Architecture Overview

```text
Work Pack (POST-PACK.md / pack.json / Markdown)
   │
   ├──► style-registry.ts ───► Curated Aesthetics (10 non-beige styles)
   │                       ├──► Aimake V3 Flagship Templates
   │                       └──► Live External Skills (SKILL.md discovery)
   │
   ├──► platform-registry.ts ─► 10 Core + 3 Extended Platform Specs
   │                            + Alias Normalization (wechat_mp -> wechat, bsky -> bluesky)
   │                            + PlatformAccountProfile / Capabilities
   │
   ├──► platform-compiler.ts ─► 10-Platform Compiler + Preflight Linter
   │                            + Douyin Dark-Frame Cover Extractor (ffmpeg)
   │
   └──► creator-ledger.ts ────► Append-only ledger.jsonl (draftId, draftEditUrl, firstReplyCopy)
        + v3-media-hub.ts       + Dual-write to v3-assets.json
        + studio-server.ts      + GET /api/v3/drafts/pending & POST /api/v3/receipts
```

## 3. Open Multi-Style & External Skill Discovery

Creators should never be trapped in a single visual template. `src/publisher/style-registry.ts` aggregates three pluggable layers into one unified catalog (`aimake style list`):

1. **Curated Diverse Aesthetics (`curated-aesthetic`)**: 10 distinct non-beige directions—`pastel-perspective-carousel`, `liquid-glass-showcase`, `scrapbook-collage`, `risograph-two-tone`, `acid-brutalist-type`, `swiss-editorial-grid`, `apple-dark-keynote`, `warm-paper-editorial`, `geek-whiteboard`, and `founder-story-carousel`.
2. **Aimake Flagship Templates (`aimake-template`)**: Automatically surfaces `V3_FLAGSHIP_TEMPLATES` with aspect ratio and platform recommendations.
3. **External & Workspace Skills (`external-skill`)**: Scans `SKILL.md` frontmatter from:
   - `<workspace>/.agents/skills/*/SKILL.md`
   - `<workspace>/.claude/skills/*/SKILL.md`
   - `<repo>/skills/*/SKILL.md`
   - `~/Github/skills/*/SKILL.md` and any `--skills-dir` path passed to the CLI.

## 4. 10-Platform Compilation & Preflight Rule Matrix

| Platform | Key | Delivery | Hard Errors (`error`) | Warnings / Auto-Transforms |
| --- | --- | --- | --- | --- |
| 小红书 | `xhs` | `byo_cua` | Title > 20 chars; Body > 1000 chars; 0 media | < 3 carousel images warn; single-session lock notice |
| 抖音 | `douyin` | `byo_cua` | Unresolved placeholders / mojibake | Missing 3:4+4:3 cover or bright/white screenshot risk (`extractDarkCoverFrames`) |
| B 站 | `bilibili` | `byo_cua` | Title > 80 chars; empty or default `音乐` category | Defaults category to `科技数码`; 16:9 + 4:3 safe-zone cover hints |
| 微信公众号 | `wechat` | `byo_cua` | Title > 64 chars; summary > 120 chars | Markdown -> inline safe HTML; auto-generates 50–65 char summary to prevent 41-char truncation |
| 知乎 | `zhihu` | `byo_cua` | Raw Markdown (`**`, `#`) leak in plain body | Strips Markdown into clean paragraphs + generates `richHtml` |
| 稀土掘金 | `juejin` | `byo_cua` | Summary > 100 chars; unresolved placeholders | Preserves native Markdown; auto-truncates auto-generated summary ≤ 100 chars |
| Dev.to | `devto` | `postiz_api` | Tags > 4; local image paths (`/Users/...`, `./...`) in body | Generates YAML frontmatter (`published: false`); warns on local `cover_image` |
| X (Twitter) | `x` | `postiz_api` | `mainPost` > 280 chars; `mainPost` contains URL | Splits URLs out of `mainPost` into `firstReplyCopy` |
| YouTube | `youtube` | `postiz_api` | Title > 100 chars; protocol URL when `httpsLinksAllowed=false` | Auto-strips `https://` for unverified accounts; flags video-frame thumbnail; sets COPPA `notMadeForKids: true` |
| Bluesky | `bluesky` | `postiz_api` | Body > 300 chars | Fits body + canonical URL cleanly within 300 chars |

## 5. Unified Receipt Ledger & Dual-Write

- **Canonical Schema (`ledger.jsonl`)**: Every event uses camelCase (`workId`, `platform`, `status`, `draftId`, `draftEditUrl`, `draftPreviewUrl`, `firstReplyCopy`, `assetId`, `wave`, `postUrl`).
- **Backward Compatibility**: `readLedgerEvents` transparently normalizes legacy `work_id`, `wechat_mp`, `drafted`, or missing `eventId`/`type` rows. Run `aimake receipt normalize --dir <dir>` to rewrite legacy files cleanly in-place.
- **Studio Dual-Write**: `POST /api/v3/receipts` and `aimake receipt record --asset-id <id> --workspace <ws>` write to both `ledger.jsonl` and `.aimake/v3-assets.json`.
- **Pending Drafts Queue**: `GET /api/v3/drafts/pending` and `aimake receipt pending` surface all `draft` and `scheduled` items ready for human review and final publish.

## 6. CLI Quick Reference

```bash
# 1. Discover creative styles & external skills
aimake style list --workspace ~/aimake-workspace --json
aimake style list --platform xhs --source curated-aesthetic

# 2. Lint & compile across all 10 platforms
aimake pack lint my-work-id --dir ~/Github/personal/creator-ops/social-works --strict --json
aimake pack compile my-work-id --platforms all --style apple-dark-keynote --out /tmp/out --json
aimake pack compile ./article.md --platforms youtube,x,bluesky --unverified-youtube --json

# 3. Record draft/published receipts & inspect pending drafts
aimake receipt record my-work-id --platform wechat --status draft --draft-id d123 --edit-url https://mp.weixin.qq.com/... --dir ./social-works
aimake receipt pending --dir ./social-works --json
aimake receipt normalize --dir ./social-works --dry-run --json
```
