# Aimake Studio

Create course handouts, travel and lifestyle guides, brand launch lookbooks, reading notes, work decks, and tech journals from one Markdown draft. Try an evergreen sample in the web playground, pick a starter workspace, and export cards, slides, PDFs, HTML readers, and narrated video locally.

**English** · [简体中文](./README.zh-CN.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md)

[Try the web playground](https://aimake.cc/playground/) · [AI Setup Guide](./docs/guides/AI_SETUP_GUIDE.md) · [macOS Preview](https://github.com/chicogong/aimake-studio/releases/latest) · [Documentation](./docs/DOCS_INDEX.md) · [Discussions](https://github.com/chicogong/aimake-studio/discussions)

![Aimake Studio V3 native macOS desktop asset library](./docs/assets/desktop-v3-library.jpg)

*Aimake Studio V3 native macOS desktop app: unified monochrome icon system, zero-copy local media indexing across videos, carousels, voiceovers, and Production Kit, plus five ready-to-edit starter packs ([course handouts, lifestyle & travel guides, brand launches, reading notes](./examples/workspace-starters/), and the [technology journal](./examples/news-cygnus-xl/)).*

## Showcase

| V3 Studio Reviewer Mode (Borderless Stage & AI Comment Loop) | Works & Preflight Gate (Multi-Platform Preview & Guardrails) |
| --- | --- |
| ![V3 Studio Reviewer Mode with borderless video stage, cover capture, fullscreen, and AI review comments](./docs/assets/desktop-v3-studio-reviewer.jpg) | ![Works editor with live preflight guardrails, multi-platform tabs, and linked assets](./docs/assets/desktop-v3-works.jpg) |
| **Production Kit (Reusable BGM, TTS Voices, Micro-SFX & Brand Assets)** | **One-Click Publish Hub (Channel QA & Release Receipts)** |
| ![Production Kit for reusable BGM beds, TTS voices, micro-SFX, and brand visuals](./docs/assets/desktop-v3-production-kit.jpg) | ![One-Click Publish Hub with per-work QA status, scheduling, and release receipts](./docs/assets/desktop-v3-publish-hub.jpg) |
| **Immersive Stage (Distraction-Free Review & Fullscreen)** | **Creator Control Plane** |
| ![Immersive full-width review stage with quick keyboard dock](./docs/assets/desktop-v3-immersive.jpg) | Local-first asset review queue (`GET /api/v3/review-queue`), silent-video audio audit, macOS `Cmd+=`/`Cmd+-`/`Cmd+0` zoom, native fullscreen, and keyboard review shortcuts (`←`/`→`, `1`–`5`, `L`, `P`, `C`, `R`). See [Creator Control Plane Guide](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md). |

## Get started

> **Prerequisites:** CLI and AI-guided setup require **Node.js 22+**. The macOS desktop app bundles its own Node.js runtime and supports **macOS 14+ (Apple Silicon)**.

### 1. CLI or AI-guided setup (Node.js 22+)

Install globally from npm (or preview without installing via `npx aimake-studio@latest studio --demo`):

```bash
npm install -g aimake-studio@latest
aimake --version
aimake doctor
aimake studio --demo
```

**Guided setup with your AI agent.** Copy this prompt into Claude Code, Codex, Gemini, Cursor, or OpenCode to install Aimake, initialize an isolated workspace, and generate your first previewable piece:

> Install Aimake Studio (`npm install -g aimake-studio@latest`), run `aimake onboard --locale en --json` (do not touch my global home directory), open the generated `previewHtmlPath` for me to review, and explain in 3 short bullets how I can send you files or ideas to create and review deliverables going forward.

(Advanced multi-repo mounting & git hygiene: [AI Setup Guide](./docs/guides/AI_SETUP_GUIDE.md).)

### 2. Try in the browser

Open an evergreen sample in the [web playground](https://aimake.cc/playground/), edit a slide, and export locally—no installation needed.

### 3. macOS desktop app (v2.4.0)

- **Download & install:** Get the Apple Silicon DMG or ZIP from [Releases](https://github.com/chicogong/aimake-studio/releases/latest) (macOS 14+, bundled Node.js). Choose a writable folder to create or open a workspace containing `.deck.md` files.
- **Signing, notarization & Sparkle updates:** Builds labeled `Preview` use an ad-hoc signature without an Apple notarization ticket, so macOS Gatekeeper may prompt or block on first launch (standard notarized releases carry Developer ID signing and an Apple notarization ticket). In-app updates via Sparkle (`Check for Updates…`, since v2.1.2) verify update archives with an Ed25519 signature in `appcast.xml`, which is separate from Apple's initial Gatekeeper check. See [macOS signing & release guide](./docs/release/macos.md) and [Developer setup](./docs/guides/DEVELOPMENT_WORKFLOW.md) for `Aimake Dev`.
- **Troubleshooting:** If an export fails, run `aimake doctor` and check [export dependencies](#export-formats) or the [packaging issue](https://github.com/chicogong/aimake-studio/issues/53).

### 4. Start from a scenario workspace (`--starter`)

Pick from five ready-to-edit starters (`course-notes`, `lifestyle-guide`, `brand-launch`, `reading-notes`, `tech-journal`), each bundled with an editable `.deck.md`, CC0/attributed media with license notes, a local wiki index, and an offline HTML sample:

```bash
aimake workspace init ./my-course --starter course-notes
aimake studio --workspace ./my-course
```

[Explore the tech journal sample](https://aimake.cc/downloads/aimake-tech-journal.zip).

## From source material to a deliverable

| Stage | What you can do |
| --- | --- |
| Collect | Import files or supported URLs into a workspace with `aimake intake`. Run `aimake radar` on demand for results from connectors including Hacker News, GitHub, and RSS. Track the reliability of live results in [#28](https://github.com/chicogong/aimake-studio/issues/28). |
| Distill | Turn source material into a brief with `aimake distill`. Check the brief against its sources before drafting. |
| Create | Start from one of 38 templates, edit slides on the stage or in Markdown, and add metrics, tables, code, or Mermaid diagrams. AI-assisted editing is optional and uses the model provider or local agent you configure. |
| Deliver | Export files from the app, compile 10-platform publishing packages with `aimake pack compile` / `aimake pack lint`, or use `aimake publish` for WeChat, Zhihu, Juejin, and Xiaohongshu bundles. Use `aimake channel` to save a native WeChat draft and optionally notify a Telegram chat. [Channel guide](./docs/guides/CHANNEL_DRAFTS.zh-CN.md). |

[Try the social workflow](./examples/news-ai-shopping/) with post copy, four PNG cards, and an article that exports to rich HTML.

For the proposed LinkedIn, Instagram, X, newsletter and video workflows, see the [international creator strategy and channel guide](./docs/CREATOR_STRATEGY.md).

### Export formats

The default npm install includes the Playwright driver. It can use Chrome, Edge, or Playwright Chromium already on your machine. Run `aimake doctor` to check the browser and get the installation command if needed.

| Format | Use | Runtime |
| --- | --- | --- |
| PNG | High-resolution social cards and slide images | Playwright and Chromium |
| PDF | Documents and carousels | Playwright and Chromium |
| PPTX | Editable text and shapes for PowerPoint | Node.js. Mermaid diagram images also use Playwright and Chromium. |
| Standalone HTML (`-f html`) | Self-contained offline reader with embedded assets | Node.js |
| Multi-ratio Cover (`-f cover`) | 16:9, 3:4, and 4:3 cover images from one deck | Playwright and Chromium |
| WeChat HTML | Copy formatted content to the WeChat editor | Node.js |
| MP4 | A rendered slide video | Playwright, Chromium, and FFmpeg |
| CapCut draft | A local draft project to continue editing | Playwright and Chromium |

With a deck, article, or work pack in the current directory, these commands render visual deliverables and compile multi-platform publishing bundles:

```bash
aimake render ./my-deck.deck.md -f png,html,cover -o ./exports
aimake pack compile ./works/00-hello-aimake --all --json
aimake pack lint ./works/00-hello-aimake
aimake publish ./my-article.md --target wechat,zhihu,juejin,xiaohongshu
```

## Agent integrations & CLI v2

Run `aimake mcp` as a stdio server for a compatible host, or use the [Aimake agent skill](./skills/aimake/SKILL.md) in a local coding agent. Aimake v2.4.0 includes the `/v3` **Creator Control Plane** (Overview dashboard, read-only content sources, unified manuscript editor with evidence search, author attribution, 10-platform publisher compiler, release calendar, timeline, and multi-window insights; see [Creator Control Plane guide (zh-CN)](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md)) and strong CLI v2 contracts across 9 canonical domains with Envelope v1 JSON output and `--fields` projection:

```bash
aimake schema --json          # 9 canonical CLI domains, exit codes & contracts
aimake skill list --json      # workspace-scoped BYOA skills & preset skills
aimake work list --json       # list managed works with --fields projection
```

Studio can also launch OpenCode from a workspace with its context. Review the current [OpenCode write behavior](https://github.com/chicogong/aimake-studio/issues/41) before using it on a deck.

## Build and contribute

```bash
pnpm install --frozen-lockfile
pnpm verify
```

- Learn about the CLI, renderer, and agent integrations. [Architecture](./docs/ARCHITECTURE.md) · [Document index](./docs/DOCS_INDEX.md)
- Contribute a template, sample, or reproducible fix. [Contributing guide](./CONTRIBUTING.md) · [Issue tracker](https://github.com/chicogong/aimake-studio/issues)
- Follow work on the desktop app and publishing workflows. [Project board](https://github.com/users/chicogong/projects/3) · [Desktop feedback](https://github.com/chicogong/aimake-studio/discussions/47) · [Current development](https://github.com/chicogong/aimake-studio/discussions/63)
- Read about data collection, dependencies, and project policies. [Intake research](./docs/INTAKE_ECOSYSTEM_RESEARCH.md) · [Third-party notices](./THIRD_PARTY_NOTICES.md) · [Security](./SECURITY.md) · [Code of conduct](./CODE_OF_CONDUCT.md)

[MIT License](./LICENSE) © 2027 Aimake Labs / Chico Gong.
