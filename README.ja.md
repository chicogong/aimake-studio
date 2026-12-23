# Aimake Studio — ローカル完結・マルチモーダル制作スタジオ & CLI

[English](./README.md) · [简体中文](./README.zh-CN.md) · **日本語** · [한국어](./README.ko.md)

**講義ノート・街歩きガイド・ブランド新作案内・読書メモ・業務スライド・テック図刊まで対応。37種類のテンプレート（用途・画角フィルタ付き）と5種類のスターターワークスペースを内蔵し、1つのMarkdownからX図解（Zukai）・PDFカルーセル・編集可能なPowerPoint (`.pptx`)・HTMLリーダー・60fps動画 (`MP4`) をローカルで生成します。**

[Webプレイグラウンド](https://aimake.cc/playground/) · [macOS ダウンロード (v2.3.0)](https://github.com/chicogong/aimake-studio/releases/latest) · [ドキュメント](./docs/DOCS_INDEX.md) · [Discussions](https://github.com/chicogong/aimake-studio/discussions)

![Aimake Studio macOS ステージの Open Bench 作品例](./docs/assets/desktop-open-bench.jpg)

## クイックスタート

```bash
# Node.js 22 以降で npm からインストール（お試しは npx aimake-studio@latest studio --demo）
npm install -g aimake-studio@latest
aimake --version
aimake doctor

# シナリオ別スターターでワークスペース作成（course-notes / lifestyle-guide / brand-launch / reading-notes / tech-journal）
aimake workspace init ./my-course --starter course-notes
aimake studio --workspace ./my-course

# 既存の Marp/Slidev 取り込み・出力
aimake import ./slides.md -o ./converted.deck.md
aimake render examples/ja-zukai-blueprint.deck.md -f png -o ./out/zukai

# CLI v2 コントラクト & スキル管理（v2.3.0+）
aimake schema --json
aimake skill list --json
aimake work list --json
```

## 5種類のスターターワークスペース

- `course-notes` — 講義ノート・知識カード（[サンプル](./examples/workspace-starters/course-notes/)）
- `lifestyle-guide` — 街歩き・カフェ・旅行ガイド（[サンプル](./examples/workspace-starters/lifestyle-guide/)）
- `brand-launch` — ショップ・ブランド新作案内（[サンプル](./examples/workspace-starters/brand-launch/)）
- `reading-notes` — 読書メモ・個人成長ノート（[サンプル](./examples/workspace-starters/reading-notes/)）
- `tech-journal` — テック図刊ワークスペース（[サンプル](./examples/workspace-tech-journal/)）

[MIT License](./LICENSE) © 2026 Aimake Labs / Chico Gong.
