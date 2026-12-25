# Aimake Studio V3 — DESIGN.md

> Calm Studio Workbench design system for Aimake Studio V3 (`src/studio/v3-ui/`).
> Anchors human and multi-agent UI changes so every screen stays legible, restrained, and free of button clutter.

## 1. Visual Philosophy

- **Quiet gallery canvas, content first**: Neutral stone/slate surfaces let the user's artwork, covers, and copy carry the color.
- **One focal action per screen**: Visual weight must guide the eye to the single decisive action rather than competing across filter pills, tabs, and secondary tools.
- **Direct manipulation over forms**: Quick triage decisions (tiering, star rating, short notes) save immediately with quiet inline confirmation instead of requiring a form submit button.

## 2. Color & Surface Tokens

| Token | Light Mode | Dark Mode | Role |
| :--- | :--- | :--- | :--- |
| `--canvas` | `#f6f6f4` | `#151619` | Primary workspace backdrop |
| `--rail-bg` | `#ffffff` | `#191a1e` | Left navigation rail & top bar |
| `--surface` | `#ffffff` | `#1e2025` | Cards, active segmented controls, device frame |
| `--surface-active` | `rgba(20,22,26,0.08)` | `rgba(255,255,255,0.095)` | L2 active filter/nav/toggle fill |
| `--ink` | `#18191c` | `#f3f2ef` | Primary headings & active labels |
| `--ink-secondary` | `#5c5e63` | `#a8a7a3` | Body copy & inactive control labels |
| `--ink-muted` | `#8b8d93` | `#6f6e6a` | Metadata, channel footers, helper captions |
| `--border` | `rgba(20,22,26,0.08)` | `rgba(255,255,255,0.08)` | Hairline dividers & card borders |
| `--border-strong` | `rgba(20,22,26,0.16)` | `rgba(255,255,255,0.15)` | Selected cards & L2 active control borders |
| Semantic `pass` / `warn` / `err` | `#059669` / `#d97706` / `#dc2626` | same | QA status, publish tier tint, redline blockers |

## 3. Control Hierarchy (Strict L1 / L2 / L3)

- **L1 Primary CTA (`.v3-btn-primary`, solid `--btn-primary-bg`)**: Strictly **at most 1 per viewport**. Reserved for the primary publishing/execution action (e.g. `复制草稿制作指令`). Never apply `.v3-btn-primary` to sort toggles, filter pills, platform tabs, or star buttons.
- **L2 Selected / Toggle State (`.v3-seg-btn.active`, `.v3-chip.active`, `.v3-plat-btn.active`, `.v3-tier-btn.active`)**: Soft neutral fill (`--surface` or `--surface-active`), `--border-strong`, and `--ink` (`font-weight: 600`), or subtle semantic tint for quality tiers (`priority`/`ready` emerald, `polish` amber).
- **L3 Ghost / Cross-View Navigation (`.v3-btn-ghost`)**: Borderless, muted until hover. Used for lateral jumps (`去排期 →`, `去发布台 →`) and secondary utilities (`清空维度`). Keep lateral jumps visually separated from platform preview tabs.

## 4. List Card & Inspector Density

- **Work list item (`.v3-work-item`)**:
  1. Header: `#N` tabular rank badge (`.v3-work-rank`) + title (2-line clamp).
  2. Status row: **At most 2 pills** (`QA Pass / N 红线` + rated weight/tier pill).
  3. Channel footer: Single muted inline text line (`小红书 · 公众号 · X`, `.v3-work-plats-line`) instead of wrapping pill tags.
- **Right-panel rating card (`#card-work-rating`)**:
  - Instant-save 3-tier quick buttons (`优先 / 可发 / 打磨`) + compact 5-star strip (`#d97706` active amber) + single-line auto-save note (`Enter` / `blur`).
  - Optional 3-dimension numeric inputs (`内容干货 / 视觉质感 / 传播钩子`) stay folded inside a collapsible `<details class="v3-rating-details">` disclosure unless already populated.

- **Stage sub-header & topbar hygiene**: Keep the global theme toggle (`#btn-theme-toggle`) docked as a compact icon button in `.v3-rail-footer` beside settings rather than repeating it in every view topbar. Dock `.v3-stage-bar` full-width across the top of `.v3-works-stage` above `.v3-stage-scroll` so platform tabs and lateral jumps never float misaligned above narrower device frames.
- **WYSIWYG device preview**: Render `.v3-device-text` through `formatDevicePreviewBody()` so boilerplate `### 标题 / ### 正文 / ### 标签` section markers are stripped visually while preserving raw copy for `复制原稿正文`.

## 5. Typography, Numerals & Stable Contracts

- **Font stack**: System sans (`--font-sans`) for all UI chrome and counts; monospace (`--font-mono`) strictly for code, CLI commands, and CUA prompt previews.
- **Tabular numerals**: Apply `.tabular` (`font-variant-numeric: tabular-nums`) to `#N` rank badges, sidebar counts, and publish weights.
- **DOM/E2E contracts**: Keep `#nav-count-*` text content intact (hide zeros via CSS if needed), and preserve `data-work-rank`, `data-work-sort`, `data-work-tier`, `data-rate-tier`, `data-rate-star`, `#card-work-rating`, `#work-rating-tier-pill`, `#btn-work-to-cal`, `#btn-work-to-pub`, `#btn-copy-cua-prompt`.
