---
title: Aimake Studio · 六项反 AI 塑料感设计系统
template: xhs-pastel-carousel
locale: zh-CN
aspect: 3:4
author: Chico Gong · Aimake Studio
handle: "@chicogong"
theme: light
watermark: true
---

<!-- scene: cover | layout: cover | eyebrow: 设计诊断 · 01 | cite: Aimake Studio · 反 AI 塑料感指南 -->

# 为什么 90% 的 AI 卡片一眼假？

## 紫黑渐变、居中大字加三个 emoji 图标——这是最容易被划走的模板味

- **缺空间层次**：所有元素平铺在同一平面，没有景深、叠层与呼吸感
- **缺系统约束**：字体字号随意跳变，留白和圆角毫无数学比例
- **缺真实展台**：大段纯文字堆砌，没有指标卡、代码窗或对照结构

::: speech
先诊断版式结构，再改配色；结构没立住，换再多渐变也是塑料感。
:::

> “消除 AI 塑料感的关键，不是堆更多特效，而是建立像 DESIGN.md 一样克制的视觉规范。” — Aimake Studio

---

<!-- scene: spec | layout: code | eyebrow: 规范底座 · 02 | cite: Inspired by Google DESIGN.md -->

# 01 · DESIGN.md：把审美写进版本控制

## 用一份声明式设计契约锁定色板、字体阶梯与留白密度

```yaml
design_tokens:
  canvas: "1080x1440 (3:4)"
  surface: "#FFFFFF · radius 36px"
  pastel_cycle: ["Indigo", "Teal", "Violet", "Amber", "Rose", "Emerald"]
  typography: "Tabular Mono + Bold Display"
```

- **单一真相源**：模板与内容彻底解耦，改一次 Token 全局生效
- **零随机发挥**：禁止 AI 临时编造渐变色、怪异阴影与错位边距
- **可复用技能**：团队审美规范直接沉淀成可共享的设计技能包

::: speech
把字号阶梯、圆角与色轮写进 YAML/CSS 变量，每次生成都稳定在线。
:::

> “好的设计系统让普通作者也能稳定产出杂志级排版。” — DESIGN.md

---

<!-- scene: perspective | layout: metrics | eyebrow: 空间透视 · 03 | cite: xhs-pastel-carousel -->

# 02 · 透视轮播感：让用户一眼想往右滑

## 用真实的相邻卡露出与柔波进度，自然触发翻页与完读欲

```metric
- 主卡片黄金宽度: 848px (大圆角沉浸阅读)
- 相邻卡倾斜角度: ±5.5° (左右透视自然露出)
- 卡片圆角曲率: 36px (柔和高级亲和力)
```

- **顶部分类胶囊**：一眼看清整套卡片的章节结构，点击直接跳页
- **两侧真实透视**：左右边缘露出相邻卡片的真实色板与标题，天然触发翻页欲
- **底部波浪星芒线**：用柔波进度代替生硬长条，强化完整阅读体验

::: speech
左右露出约 100px 真实邻卡，比放一个“右滑查看”大箭头高级十倍。
:::

> “视觉动线决定停留时长，透视露出是最克制的翻页提示。” — Aimake Core

---

<!-- scene: stage | layout: comparison | eyebrow: 信息架构 · 04 | cite: Visual Compiler Engine -->

# 03 · 拒绝纯文字墙：为每页选对展台

## 1 页只讲 1 个核心观点，配最贴合的数据、对比或代码展台

```compare
常见 AI 卡片做法 :: 整页塞满 8 条加粗要点 | 数据埋在段落里找不到重点 | 每张图版式完全雷同，审美疲劳
Aimake 展台编排法 :: 指标页用 KPI 浮雕卡放大数字 | 选型页用双栏对照卡呈现取舍 | 技术页用深色代码窗稳住视觉重心
```

- **信息分层**：上方浅色展台负责 3 秒抓眼球，下方正文区负责沉淀观点
- **克制密度**：每张卡片只保留 2–3 条高密度证据，给读者留足呼吸空间
- **节奏切换**：6 页内交替排布指标、对照与代码窗，完读率显著更高

::: speech
写内容前先定每页展台类型：数字用 KPI，取舍用对照，规范用代码窗。
:::

> “版式不是装饰，而是帮读者 3 秒抓到信息结构的脚手架。” — @chicogong

---

<!-- scene: palette | layout: bullets | eyebrow: 色彩秩序 · 05 | cite: Pastel Color System -->

# 04 · 粉彩低饱和色轮：6 页 6 色不串味

## 把刺眼霓虹换成 6 组明度统一的粉彩基底，翻页有新鲜感却同源统一

- **靛蓝 Indigo / 青绿 Teal**：适合开篇定调与硬核工程数据页
- **柔紫 Violet / 琥珀 Amber**：适合架构拆解、对比权衡与关键洞察
- **玫瑰 Rose / 翠绿 Emerald**：适合踩坑警示、行动清单与收尾 CTA
- **WCAG 对比度底线**：正文一律深墨 `#0F172A`，绝不用浅灰字牺牲可读性

::: speech
背景极浅、主卡纯白、点缀色只落在胶囊/编号/进度线三处，永不花哨。
:::

> “高级粉彩的秘诀是背景极浅、主卡纯白、点缀色精准克制。” — Aimake Studio

---

<!-- scene: workflow | layout: metrics | eyebrow: 工作流闭环 · 06 | cite: aimake.cc -->

# 05 · 从 Markdown 一键编译全平台资产

## 写完一份源码，直接产出小红书长图、交互网页与 60fps 动效视频

```metric
- 统一内容源码: 1 份 (.deck.md 纯文本)
- 原生导出格式: 4 种 (HTML / PNG / PDF / MP4)
- 手动调图耗时: 0 分钟 (自动溢出缩放校验)
```

- **实时微调**：原生支持 `Aimake Studio` 点击修改文案，改字不破坏整体构图
- **一键轮播**：导出交互 HTML 自带自动轮播与全景平铺，直接当产品专题页
- **技能沉淀**：开源模板体系可自由扩展，把团队的设计规范变成长期复利

::: speech
下次发干货，只需写好 300 字 .deck.md，剩下的排版与导出交给 Aimake。
:::

> “用工程化的确定性，批量生产有温度的设计作品。” — aimake.cc
