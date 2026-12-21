# Aimake — ローカル完結・マルチモーダル制作スタジオ & CLI

[English](./README.md) · [简体中文](./README.zh-CN.md) · **日本語** · [한국어](./README.ko.md)

**講義ノート・街歩きガイド・ブランド新作案内・読書メモ・業務スライド・テック図刊まで対応。36種類のテンプレート（用途・画角フィルタ付き）と5種類のスターターワークスペースを内蔵し、1つのMarkdownからX図解（Zukai）・PDFカルーセル・編集可能なPowerPoint (`.pptx`)・HTMLリーダー・60fps動画 (`MP4`) をローカルで生成します。**

Webプレイグラウンド: **[https://aimake.cc/playground/](https://aimake.cc/playground/)**

```bash
# Node.js 22 以降で、npm からインストール（お試しは npx aimake-studio@latest studio --demo）
npm install -g aimake-studio@latest
aimake --version

# ワークスペース初期化・Studio起動・Marp/Slidevインポート・出力
aimake workspace init ./my-space
aimake studio --demo
aimake import ./slides.md -o ./converted.deck.md
aimake render examples/ja-zukai-blueprint.deck.md -f png -o ./out/zukai
```

[MIT License](./LICENSE) © 2026 Aimake Labs / Chico Gong.
