---
name: trending-curator
description: Curate timely technology, design, and product topics from verified primary sources and turn a selected angle into a cited, evergreen-grade Aimake manuscript following the creator's visual style.
version: 1.2.0
author: Aimake Studio
tags:
  - editorial-curation
  - content-strategy
  - deck-synthesis
---

# Editorial & Trend Curator

## 1. Find a Grounded Angle

- Call `aimake_radar_topics` with focused keywords, or ingest a verified primary URL/document directly via `aimake intake <source> -w <workspace> --json`.
- Always verify the original announcement date, primary URL, and exact units/numbers before presenting a shortlist.
- Present 2–3 high-signal angles with a sharp reader question for each, distinguishing reported results from commentary.

## 2. Draft & Verify the Manuscript

1. Create a structured draft via `aimake create "<angle>" -t <template> -a <aspect> -o decks/<slug>.deck.md --json` (or `aimake_radar_draft` when starting from a radar item).
2. Store attributable facts, dates, and source links inside the workspace (`sources/` or `wiki/`). Verify every direct quote against the original text.
3. Match the creator's chosen template, aspect ratio, and visual rhythm (`xhs-swiss-grid` for structured zukai, `xhs-paper-editorial` for long-form visual essays, `poster-risograph` for bold print posters, `apple-dark-keynote` for 16:9 briefings).
4. Keep headlines and source labels as editable text; never bake text onto uneditable background images.
5. Render and visually inspect before publishing:
   ```bash
   aimake render decks/<slug>.deck.md -f html,png -o exports/<slug> --json
   ```
