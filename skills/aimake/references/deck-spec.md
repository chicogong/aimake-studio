# Aimake `.deck.md` Storyboard Specification

A `.deck.md` file is a plain-text, Git-friendly Markdown storyboard separated by `---` slide dividers.

```markdown
---
title: Zero-Backend Creator Architecture
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: Chico Gong
handle: "@chicogong"
watermark: true
---

<!-- scene: hook | layout: metrics | eyebrow: BENCHMARK | cite: wiki/token-governance.md#L34 -->
# Why Local-First LLM Wikis Save 95% Context Tokens
## Structured index routing beats naive chunk RAG

```metric
- Prompt Cache Hit: 48.5% (+3.2x efficiency)
- Server Cost: $0.00 (Zero-Backend)
```

::: speech
Most creators drown in repetitive prompts. A compact Markdown index keeps every post grounded in your real experience.
:::

---

<!-- scene: comparison | layout: comparison | eyebrow: ARCHITECTURE -->
# Ad-hoc Chat vs Aimake Flywheel

```compare
Generic AI Chat :: Robotic clichés | Lost context after chat | Manual copy-paste layout
Aimake OS :: Grounded in your Wiki | Four-locale Style DNA | One deck -> 5 deliverables
```
```

### Photo essays

For a portrait photo essay, set `template: xhs-warm-magazine`, `aspect: "3:4"`, and `edition: photo-essay` in the frontmatter. Use a Markdown image with descriptive alt text on the cover and add `image-placement: background` to its scene comment for edge-to-edge artwork. On an interior page, the image becomes a cropped figure with the alt text as its caption. Keep artwork in the deck's directory, for example `![Coast, concept illustration](./assets/coast.jpg)`.

Write headlines, figures, quotes, and sources as text so the author can revise them independently of the image. Use a `metric` block for reported figures, a Markdown blockquote for a quoted line, and a source URL in `cite`. Add `cite-label: Publisher · Report title` for a short, clickable credit. The Playground's HTML download and `aimake render story.deck.md -f html -o story.html` both produce an offline reading copy with embedded pictures. The editable source remains the `.deck.md` file.
