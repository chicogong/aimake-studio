# One technical comparison, four channel drafts

[中文使用说明](./README.zh-CN.md)

This English example reuses the Bonsai news story and Aimake's existing editorial template, editable metrics, citations and rendering features. The vendor's announcement provides context and its model card supplies the comparison. The recommendation to measure memory is the author's takeaway. Both source pages are published by the vendor.

From the repository root, run:

```sh
pnpm build
example=examples/news-bonsai-27b/shared-evidence
trial=$(mktemp -d)
node "$example/prepare.mjs" "$trial/current"
node dist/cli.js render "$trial/current/decks/linkedin.deck.md" -f png -o "$trial/linkedin"
node dist/cli.js render "$trial/current/decks/linkedin.deck.md" -f pdf -o "$trial/linkedin.pdf"
node dist/cli.js render "$trial/current/decks/shorts.deck.md" -f mp4 -o "$trial/shorts.mp4"
```

The workspace contains four editable decks, a cited source note and `linkedin-post.md`. Open it in desktop Studio to edit either deck. The rendered MP4 is silent. PNG and video rendering require a supported browser; video also requires FFmpeg.

## Try a correction

1. Copy this example directory to the temporary trial directory. In the copied `linkedin.deck.in` and `shorts.deck.in`, give the channels different headlines.
2. In the copy's `evidence.json`, set `compressedWeightGb` to `5.9` for a trial run using the announcement's rounded figure. Generate a new workspace named `rounded`.
3. Restore `5.93` from the model card in the copy of `evidence.json` and generate a second workspace named `precise`. Compare them with `diff -ru "$trial/rounded" "$trial/precise"`. Both channel comparisons, the source note and the LinkedIn post all take the new number. The two hand-edited template headlines persist.
4. Open the new workspace and inspect each channel before re-exporting.

The example writes to a fresh workspace each time. Edit the input templates before regenerating if you want to carry custom wording across revisions. Edits made directly to generated decks belong to that workspace. In-app conflict handling and review of saved channel versions are tracked in [#93](https://github.com/chicogong/aimake-creator/issues/93).
