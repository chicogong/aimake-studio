---
name: aimake-deliver-narrator
description: "Prepare spoken narration pacing (speech blocks and SRT timing), export finished Aimake .deck.md decks into PNG, WeChat inline HTML, PDF, native editable PPTX, or 60fps MP4 inside exports/, and save editorial decisions and delivery receipts. Use for an explicitly requested native WeChat draft or Telegram review notification."
---

# Aimake Deliver & Narrator — Multimodal Export & Asset Compounding (`exports/` -> `wiki/`)

Turn an approved, humanized `decks/<slug>.deck.md` into ready-to-publish deliverables across 5 native formats inside `exports/`, then save the editorial decisions so the next issue can reuse them.

## Input & Output Contract

- **Inputs**:
  - Approved `decks/<slug>.deck.md`
  - Desired export format(s): `png`, `wechat`, `pdf`, `pptx`, `mp4` (and optional template override)
- **Outputs**:
  - Narration-paced `decks/<slug>.deck.md` (with `::: speech :::` blocks when exporting `mp4` or presentation speaker notes)
  - Rendered artifacts in `exports/<YYYY-MM-DD>-<slug>/` (or `exports/<slug>.<ext>`)
  - A local bundle receipt at `summary.receiptPath` and an edition record in `outputs/` when using a workspace
  - Requested platform actions return separate JSON receipts in `.aimake/channel-receipts/`

## Workflow Steps

1. **Author or Pace Spoken Narration (`::: speech :::`)**:
   - Required for `mp4` short videos (`video-kinetic-reel`, `video-cinema-talk`) and recommended for `pptx` speaker notes.
   - Match natural spoken cadence to `secondsPerSlide` (default `4-6s` per card):
     - `zh-CN`: ~3.8–4.5 characters/sec (15–26 chars per 4–6s slide; ~220–260 chars/min)
     - `en`: ~2.3–2.8 words/sec (10–16 words per 4–6s slide; ~140–165 wpm)
     - `ja`: ~4.5–5.5 characters/sec (20–30 chars per 4–6s slide)
     - `ko`: ~3.5–4.2 syllables/sec (15–24 chars per 4–6s slide)
   - Write conversational sentences with natural breath pauses (commas/periods) so TTS synthesis and auto-generated SRT captions align cleanly without cramped 3-line subtitle wraps.

2. **Prepare channel files in `exports/`**:
   Use Aimake MCP (`aimake_render_deck`, `aimake_publish_content`) or deterministic Aimake CLI (`aimake render`, `aimake publish`):

   - **Channel-specific delivery files** (WeChat Official, Zhihu, Juejin, Xiaohongshu):
     `aimake publish decks/<slug>.deck.md --target wechat,zhihu,juejin,xiaohongshu`
     Or via MCP: `aimake_publish_content({ sourceFile: "decks/<slug>.deck.md", workspaceDir: ".", targets: ["all"], editorNote: "<author-approved decision>" })`
   - **PNG Card Set** (Xiaohongshu / Greenbook / IG / Zukai):
     `aimake_render_deck({ deckPath: "decks/<slug>.deck.md", format: "png", output: "exports/<slug>-png", vaultDir: "." })`
   - **WeChat Inline HTML** (100% inline-CSS copy-paste):
     `aimake_render_deck({ deckPath: "decks/<slug>.deck.md", format: "wechat", output: "exports/<slug>-wechat.html", vaultDir: "." })`
   - **Multi-Page Vector PDF** (LinkedIn 4:5 Carousel / Printable Flashcards):
     `aimake_render_deck({ deckPath: "decks/<slug>.deck.md", format: "pdf", output: "exports/<slug>.pdf", vaultDir: "." })`
   - **Native Editable PowerPoint (`.pptx`)**:
     `aimake_render_deck({ deckPath: "decks/<slug>.deck.md", format: "pptx", output: "exports/<slug>.pptx", vaultDir: "." })`
   - **60fps Short Video (`.mp4`)**:
     `aimake_render_deck({ deckPath: "decks/<slug>.deck.md", format: "mp4", output: "exports/<slug>.mp4", vaultDir: "." })`

3. **Verify Export Artifacts On Disk**:
   - Confirm every expected output file exists inside `exports/` and has non-zero file size.
   - If exporting multiple formats from the same `.deck.md`, list each produced path clearly.

4. **Verify the handoff and remember the issue**

   Read `summary.receiptPath` returned by `aimake_publish_content`. Check each requested artifact, the original source links, and the status for each target. `packaged` means local files exist. `editor_opened` means the platform editor opened. Describe any subsequent publication using confirmation from that platform.

   When the creator has an editorial decision worth reusing, pass it in `editorNote` with the workspace directory. Use `aimake_creative_memory` in a new session to select and read the saved edition. For a render-only workflow use `aimake_render_deck` with `vaultDir` and `editorNote`.

## When the author chooses a platform action

- A local delivery finishes at the bundle receipt. When the author explicitly chooses a WeChat Official Account and manuscript, use the active workspace and its approved file. For the bundled technology journal, the command is `aimake channel wechat-draft decks/cygnus/xiaohongshu.deck.md --workspace . --account <selected-app-id> --json`. An article with no illustrations needs the chosen account’s permanent cover ID via `--thumb-media-id`.
- The CLI reads `AIMAKE_WECHAT_APP_ID` and `AIMAKE_WECHAT_APP_SECRET` from the running host. Keep secret values out of chat, commands, files and receipts. Report `draft_saved` with the returned media ID as a verified draft awaiting editorial review.
- Only when the author separately requests a notification and identifies the intended chat channel, use the workspace's configured publish/receipt workflow (`aimake publish` / `aimake receipt`); legacy `aimake channel telegram-notify <draft-receipt-id> --workspace . --chat-id=<selected-numeric-id> --json`. The bot token comes from `AIMAKE_TELEGRAM_BOT_TOKEN`. Report `notified` with the returned message ID.
- Read local receipt state with `aimake receipt list --workspace . --json`. On `draft_unverified`, repeat the original command with the same manuscript revision to read back the known draft. On `unknown`, stop sending and report the receipt. After the author identifies the draft in the account, append `--recover-media-id <confirmed-id>` to the original command for a read-only check.

## Verification

Open the exported work at its intended reading size. Check the crops, line breaks, cited sources, and requested formats. For video, listen to the narration and compare subtitle timings before handing over the files.
