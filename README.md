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
| **Production Kit (Reusable BGM, TTS Voices & Brand Assets)** | **One-Click Publish Hub (Channel QA & Release Receipts)** |
| ![Production Kit for reusable BGM beds, TTS voices, micro-SFX, and brand visuals](./docs/assets/desktop-v3-production-kit.jpg) | ![One-Click Publish Hub with per-work QA status, scheduling, and release receipts](./docs/assets/desktop-v3-publish-hub.jpg) |
| **Immersive Stage (Distraction-Free Review & Fullscreen)** | **Creator Control Plane** |
| ![Immersive full-width review stage with quick keyboard dock](./docs/assets/desktop-v3-immersive.jpg) | Local-first asset review queue (`GET /api/v3/review-queue`), silent-video audio audit, macOS `Cmd+=`/`Cmd+-`/`Cmd+0` zoom, native fullscreen, and keyboard review shortcuts (`←`/`→`, `1`–`5`, `L`, `P`, `C`, `R`). See [Creator Control Plane Guide](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md). |

## Get started

**Zero-click setup with your AI (recommended).** You don't even need to download the desktop app first—copy this prompt into Claude Code, Codex, Gemini, Cursor, or OpenCode, and your AI will install Aimake, initialize a clean workspace, generate your first previewable piece, and walk you through how to use it:

> Install Aimake Studio (`npm install -g aimake-studio@latest`), run `aimake onboard --locale en --json` (do not touch my global home directory), open the generated `previewHtmlPath` for me to review, and explain in 3 short bullets how I can send you files or ideas to create and review deliverables going forward.

(Advanced multi-repo mounting & git hygiene: [AI Setup Guide](./docs/guides/AI_SETUP_GUIDE.md).)

**Try it in the browser.** Open a sample in the [web playground](https://aimake.cc/playground/), edit one page, and export the finished work.

**macOS app.** Download the DMG or ZIP from [Releases](https://github.com/chicogong/aimake-studio/releases/latest), then open Aimake. The v2.3 Apple Silicon installer includes Node.js and supports macOS 14 or later. Files marked Preview use an ad-hoc signature and may be blocked on first launch by Gatekeeper. The CLI below also opens a local workspace. Create a workspace in a folder you can write to, or open one with a `.deck.md` file. See [desktop export dependencies](#export-formats) and the [packaging issue](https://github.com/chicogong/aimake-studio/issues/53) if an export fails.

Starting in 2.1.2, Aimake in Applications automatically checks for and downloads signed desktop updates. You can also use Check for Updates in the app menu. Install the new app once when upgrading from 2.1.1 or earlier. Aimake Dev can track the main branch separately. [Developer setup](./docs/guides/DEVELOPMENT_WORKFLOW.md)

**CLI.** With Node.js 22 or newer, try `npx aimake-studio@latest studio --demo` or install globally from npm.

```bash
npm install -g aimake-studio@latest
aimake --version
aimake doctor
aimake studio --demo
```

**Start from a scenario workspace.** When creating a workspace in Aimake Studio or via `aimake workspace init --starter <name>`, choose from five ready-to-edit starters: `course-notes` (course handouts & knowledge cards), `lifestyle-guide` (cafe & travel guides), `brand-launch` (shop & brand launches), `reading-notes` (book notes & personal growth), and `tech-journal` (a two-issue technology journal). Each starter includes an editable `.deck.md`, original CC0 or attributed media with license notes, a local wiki index, and an offline HTML export. [Explore the tech journal sample](https://aimake.cc/downloads/aimake-tech-journal.zip).

## From source material to a deliverable

| Stage | What you can do |
| --- | --- |
| Collect | Import files or supported URLs into a workspace with `aimake intake`. Run `aimake radar` on demand for results from connectors including Hacker News, GitHub, and RSS. Track the reliability of live results in [#28](https://github.com/chicogong/aimake-studio/issues/28). |
| Distill | Turn source material into a brief with `aimake distill`. Check the brief against its sources before drafting. |
| Create | Start from one of 37 templates, edit slides on the stage or in Markdown, and add metrics, tables, code, or Mermaid diagrams. AI-assisted editing is optional and uses the model provider or local agent you configure. |
| Deliver | Export files from the app, or use `aimake publish` to build local bundles for WeChat, Zhihu, Juejin, and Xiaohongshu. Use `aimake channel` to save a native WeChat draft and optionally notify a Telegram chat. [Channel guide](./docs/guides/CHANNEL_DRAFTS.zh-CN.md). |

[Try the social workflow](./examples/news-ai-shopping/) with post copy, four PNG cards, and an article that exports to rich HTML.

For the proposed LinkedIn, Instagram, X, newsletter and video workflows, see the [international creator strategy and channel guide](./docs/CREATOR_STRATEGY.md).

### Export formats

The default npm install includes the Playwright driver. It can use Chrome, Edge, or Playwright Chromium already on your machine. Run `aimake doctor` to check the browser and get the installation command if needed.

| Format | Use | Runtime |
| --- | --- | --- |
| PNG | High-resolution social cards and slide images | Playwright and Chromium |
| PDF | Documents and carousels | Playwright and Chromium |
| PPTX | Editable text and shapes for PowerPoint | Node.js. Mermaid diagram images also use Playwright and Chromium. |
| WeChat HTML | Copy formatted content to the WeChat editor | Node.js |
| MP4 | A rendered slide video | Playwright, Chromium, and FFmpeg |
| CapCut draft | A local draft project to continue editing | Playwright and Chromium |

With a deck and an article in the current directory, these commands produce social cards and a local publishing bundle.

```bash
aimake render ./my-deck.deck.md -f png -o ./social-cards
aimake publish ./my-article.md --target wechat,zhihu,juejin,xiaohongshu
```

## Agent integrations & CLI v2

Run `aimake mcp` as a stdio server for a compatible host, or use the [Aimake agent skill](./skills/aimake/SKILL.md) in a local coding agent. Aimake v2.3 adds the `/v3` **Creator Control Plane** (read-only content sources, unified manuscript editor with evidence search, workspace-scoped handoffs, channel editions, release calendar, timeline, and multi-window insights; see [Creator Control Plane guide (zh-CN)](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md)) and strong CLI v2 contracts across 9 canonical domains with Envelope v1 JSON output and `--fields` projection:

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

[MIT License](./LICENSE) © 2026 Aimake Labs / Chico Gong.
