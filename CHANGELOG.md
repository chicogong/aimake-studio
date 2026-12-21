# Changelog

## 2.2.0

- Launch Aimake Studio v3.0 Calm Studio Control Room UI with multi-product brand kits, conversational deck creation, 8 flagship templates, promo-studio media hub, Range video streaming, frame-cover capture, and unified 4-channel Publish Deck analytics (#151).
- Unify the Playground and CLI Markdown rich-block parser and renderer, keep compact mobile Playground controls readable, and align four-locale hero headlines and subtitles across `aimake.cc` (#147, #152, #153, #154).
- Add 2026 flagship macro showcase decks and brand art assets, relocate relative assets under `examples/assets/brand-art-2026/`, add `ratio:` frontmatter fallback warnings, and emit explicit CLI warnings for unsafe image paths (#148, #150).
- Parallelize `aimake doctor` environment probes and align CLI test timeouts (#149).

## 2.1.3

- Upgrade image-size to 2.4.0 for PowerPoint image handling and remove the legacy transitive parser from npm installations.
- Bundle the PPTX renderer and its TypeScript declarations. Allow extra time for a cold browser launch during export diagnostics.
- Add channel previews, publication receipts and a local analytics ledger. WorkDeck feedback defaults to a dry run.
- Align the CLI installation instructions across all four languages.
