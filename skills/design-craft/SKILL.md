---
name: design-craft
description: Authoritative design system and aesthetic craft skill synthesizing Calm Technology, Dieter Rams' principles, Swiss Typographic Style, and modern studio craft (Linear, Apple Pro, Pitch). Enforces anti-AI-slop visual discipline, strict grid rhythm, and typographic precision across UI, web, and presentation storyboards.
version: "1.1.0"
author: Chico Gong & Aimake Core Design
standard: "HKUDS/CLI-Anything"
tags: [design-system, ui-craft, calm-tech, swiss-style, typography, dieter-rams, linear-style, anti-ai]
---

# Design Craft — 静默设计与高阶排版工程宪章

> **“The best interface is quiet, precise, and respectful of human cognition.”**
> 完整排版细则、色板 Token 与组件示例见 `references/design-craft-handbook.md`（按需查阅）。

## 1. 四大核心支柱

1. **Calm Technology（静默技术）**：常规界面保持静态克制，禁止无意义的呼吸灯、闪烁徽章或虚假“AI 思考动画”，只在必要时优雅进入焦点。
2. **Dieter Rams（少，但更好）**：每个像素与留白必须有功能动机；能用排版和间距解决的不用边框，能用层级解决的不用分割线。
3. **瑞士国际主义网格**：严格遵循 `4px / 8px` 基线节律与 12/6 栏网格；用清晰的左对齐与字号反差（标题:正文 >= 2.5x）建立视觉张力。
4. **现代工匠质感**：1px 发丝边框、低饱和高对比墨色/纸面层次、自然物理过渡，彻底杜绝廉价霓虹渐变与 AI 塑料卡。

## 2. 强制排印与防 AI 味底线

- **零悬挂孤字**：标题与正文强制 `text-wrap: balance` / `pretty`，中文末行禁止落单字，标点严格避头尾。
- **中西文混排**：中文与英文/数字之间保持清晰间距，数据与指标使用 `font-variant-numeric: tabular-nums`。
- **克制用色**：90% 中性纸白/深墨底色，10% 单一强调色只标记核心结论与主操作。
- **密度与留白**：单页只讲一个核心论点，页面留白比例不低于 30%，禁止文字贴边或溢出裁切。
- **诚实文案**：严禁“赋能 / 颠覆 / 重塑 / 一键魔法”等空洞营销词，用具体数据、机制与真实结构说话。

## 3. 何时查阅完整手册

需要具体 CSS Token、暗黑/纸质色值表、卡片阴影参数或复杂多栏版式规范时，读取 `references/design-craft-handbook.md`。
