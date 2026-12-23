# Set Up Aimake Studio with Any AI Agent

[简体中文](./AI_SETUP_GUIDE.zh-CN.md)

This guide gives you a **clean, workspace-isolated, zero-debt setup** for Aimake Studio (`v2.3+`)—designed so you can either follow it yourself or paste one prompt into Claude Code, Codex, Cursor, Gemini CLI, OpenCode, or another local coding agent to configure everything automatically.

---

## 1. Zero-Click Copy-Paste Prompt (Recommended)

No desktop download or manual config required—paste this zero-placeholder prompt into any local AI agent:

> Install Aimake Studio (`npm install -g aimake-studio@latest`), run `aimake onboard --locale en --json` (do not touch my global home directory), open the generated `previewHtmlPath` for me to review, and explain in 3 short bullets how I can send you files or ideas to create and review deliverables going forward.

`aimake onboard` idempotently initializes `~/aimake-workspace`, links `.claude/skills -> ../.agents/skills` as a single source of truth, installs and verifies the 3 core BYOA skills, writes portable `.aimake/v3-brands.json`, and compiles an instant offline preview at `exports/first-preview.html`.

### Advanced: Custom Workspace + Read-Only Source Mounts

If you already have existing blog, book, or video repos, replace `<workspace-dir>` and `<source-dirs>` and paste:

> Please set up Aimake Studio for me as a clean, workspace-isolated creator hub:
>
> 1. Run `aimake --version` and `aimake doctor` to check Node.js (>=22), browser, FFmpeg, and 37 templates. Do NOT run `aimake init --apply` against my global home directory unless I explicitly ask.
> 2. Initialize `<workspace-dir>` with `aimake workspace init <workspace-dir> --name "<Brand Name>" --scenario creator-growth --locale en --no-claude` (preserve any existing `AGENTS.md` and `.gitignore`).
> 3. Keep `.agents/skills/` as the single source of truth, and create one bridge symlink `.claude/skills -> ../.agents/skills` so Claude Code reads the same skills without duplicate files.
> 4. Install only the 3 core on-demand BYOA skills with `--no-claude`: `aimake-evidence-brief`, `aimake-channel-adapt`, and `aimake-lesson-review`, then run `aimake skill verify -w <workspace-dir> --strict`.
> 5. For each existing content repo in `<source-dirs>` (blogs, books, docs, video folders), run `aimake source scan <dir> -w <workspace-dir> --dry-run --json` first, then attach it read-only with `aimake source attach <dir> -w <workspace-dir> --read-only --project <slug> --access-tier local_agent --label "<Label>"`. Do NOT mount private note vaults or secret folders.
> 6. Create `<workspace-dir>/.aimake/v3-brands.json` binding `socialWorksDir` and `ledgerPath` (using portable `~/` or relative paths), make sure `.gitignore` excludes local runtime caches (`.aimake/device-source-map.json`, `.aimake/sources-index.json`, `.aimake/studio-runtime.json`, `.aimake/feed-history/`, `.aimake/works/`, `.aimake/workspace-manifest.json`, `exports/`, `publish-bundles/`), and report the final verification output.

---

## 2. Recommended Directory Layout (One Hub + Read-Only Mounts)

Avoid turning a multi-repo code directory into your Aimake workspace. Use **one dedicated creator workspace** and mount existing content repositories read-only:

```text
my-creator-workspace/                # Track text, briefs, decks, wiki, ledger in Git (private recommended)
├── .agents/skills/                  # Single source of truth for Aimake skills
├── .claude/skills -> ../.agents/skills
├── .aimake/
│   ├── workspace.json               # Tracked workspace config
│   ├── brand-kit.json               # Tracked brand voice & default templates
│   ├── v3-brands.json               # Tracked creator profile, socialWorksDir & ledgerPath
│   ├── skill-manifest.json          # Tracked preset skill hashes
│   └── skills.lock.json             # Tracked BYOA skill lockfile (SHA-256)
├── sources/                         # One-off captured or imported notes
├── wiki/                            # Evergreen synthesis cards
├── briefs/                          # Creative briefs before drafting
├── decks/                           # Editable .deck.md storyboards
├── social-works/                    # Multi-platform work packs + ledger.jsonl
└── exports/ publish-bundles/        # Ignored rendered artifacts
```

Original repositories (blog, book, docs, video repo) stay in their own directories and are mounted read-only—Aimake never copies or mutates them.

---

## 3. Understanding the 3 Skill Layers

| Layer | Where It Lives | Recommended Default | Purpose |
| --- | --- | --- | --- |
| **Global `aimake` skill** (1) | `~/.*/skills/aimake` | **Skip** (legacy) | Optional symlink via `aimake init --apply` only if you want Aimake available inside every unrelated directory |
| **Workspace preset skills** (7) | `<ws>/.agents/skills/` | **Enabled** (`7/7 synced`) | Closed-loop pipeline: `pilot`, `intake`, `wiki-synth`, `brief-architect`, `deck-composer`, `humanizer`, `deliver-narrator` |
| **BYOA on-demand skills** (6) | `<ws>/.agents/skills/` + `.aimake/skills.lock.json` | **Install 2–3 as needed** | Control plane packs: `evidence-brief`, `channel-adapt`, `lesson-review`, `book-continuity`, `release-story`, `editorial-review` |

Common commands:

```bash
aimake schema --json                                                # Inspect 9 CLI v2 domains & Envelope v1 contracts
aimake skill list -w <ws>                                           # View both BYOA and preset skill status
aimake skill install aimake-editorial-review --no-claude -w <ws>    # Install on demand (single-source)
aimake skill verify -w <ws> --strict                                # Detect local edits or missing files
aimake skill rollback aimake-editorial-review -w <ws>               # Safe uninstall
aimake workspace skills <ws> --sync                                 # Refresh preset skills while preserving edits
```

---

## 4. `.aimake/v3-brands.json` Minimal Template

Use `.aimake/v3-brands.json` (not `brands.json`) to connect your existing works folder and analytics ledger:

```json
{
  "creator": {
    "name": "Your Name",
    "handle": "@yourhandle",
    "defaultLocale": "en",
    "socialAccounts": {}
  },
  "products": [],
  "contentSources": ["~/path/to/my-creator-workspace/social-works"],
  "socialWorksDir": "~/path/to/my-creator-workspace/social-works",
  "ledgerPath": "~/path/to/my-creator-workspace/social-works/ledger.jsonl",
  "updatedAt": "2026-12-23T00:00:00.000Z"
}
```

---

## 5. Git Tracking Hygiene

| Track in Git | Ignore Locally (auto-configured by `workspace init`) |
| --- | --- |
| `AGENTS.md`, `CLAUDE.md`, `.gitignore` | `.aimake/device-source-map.json`, `.aimake/sources-index.json` |
| `.agents/skills/`, `.claude/skills` | `.aimake/studio-runtime.json`, `.aimake/last-opened-deck.txt` |
| `.aimake/workspace.json`, `brand-kit.json`, `v3-brands.json`, `skill-manifest.json`, `skills.lock.json` | `.aimake/feed-history/`, `.aimake/feed-scheduler.json`, `.aimake/works/`, `.aimake/workspace-manifest.json`, `.aimake/kb-index.json`, `.aimake/kb-handoff-packs/` |
| `sources/`, `wiki/`, `briefs/`, `decks/`, `social-works/` (`ledger.jsonl`) | `exports/`, `publish-bundles/`, heavy video/audio files |

---

## 6. Daily Closed-Loop Workflow & Verification

1. **Open Studio**:
   - Web/CLI: `aimake studio --workspace <ws>`
   - macOS App: `open -a /Applications/Aimake.app --args --workspace <ws>`
   - Note: on macOS, ad-hoc Preview builds may prompt for `Documents` permission if your workspace sits under `~/Documents/`. Storing your workspace under a regular home subdirectory (e.g., `~/workspace/creator-hub`) avoids that prompt.
2. **Create**: Browse read-only sources in `/v3` → click **Derive work** → edit in the calm paper editor or via your AI agent → render PNG / WeChat HTML / PDF / PPTX / MP4 / CapCut draft in `/`.
3. **Publish & Measure**: Review preflight gates in `/v3` → save draft/schedule/receipt → import T+24h/7d/30d snapshots into `ledger.jsonl` → confirm learning cards.
4. **Optional Feedback Bridge**: Preview insights before writing to any external task ledger:
   ```bash
   aimake analytics feedback --workdeck-dir ./.workdeck --json          # dry-run preview
   aimake analytics feedback --workdeck-dir ./.workdeck --apply --json  # write after review
   ```
5. **Quick Health Check**:
   ```bash
   aimake doctor
   aimake work list -w <ws> --json
   aimake skill verify -w <ws> --strict
   ```
