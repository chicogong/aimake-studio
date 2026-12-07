---
title: 搜一张航天实拍，首位却是纸雕
template: xhs-warm-magazine
edition: photo-essay
locale: zh-CN
aspect: "3:4"
author: Aimake · 工具实测
watermark: false
---

<!-- scene: cover | layout: cover | eyebrow: 工具实测　/　CLIPSTRAL　·　AI 概念图 | image-placement: background | cite-label: Mistral 模型卡 | cite: https://huggingface.co/mistralai/Mistral-Multimodal-Embed-1B -->

# 搜一张实拍，首位却是纸雕

## 我用六句中文搜 30 份素材。五次首位就是目标；轮到 NASA 的货船现场图，它排在第三。

![从一沓底片中抽出光学棱镜，AI 概念图](./assets/archive.jpg)

---

<!-- scene: misrank | layout: bullets | eyebrow: 第 2 题　/　真实检索结果 | cite-label: 核对右图 · NASA 现场通报 | cite: https://www.nasa.gov/blogs/spacestation/2026/12/01/cygnus-xl-cargo-craft-captured-with-robotic-arm/ -->

# 为什么还得看图注？

![左：第 1 名，AI 纸雕；右：第 3 名，NASA 当日捕获画面。](./assets/nasa-miss.jpg)

查询明确写了「真实任务画面」。前两名分别是纸雕和 AI 示意图，都画了机械臂与货船。用短词「货运飞船」重搜，这张 NASA 实拍反而排在第一。

---

<!-- scene: score | layout: metrics | eyebrow: 同一批图　/　同一组目标 | cite-label: 六题原始名次 | cite: sources/fact-check.md#L5-L12 -->

# 搜索词，写多具体？

```metric
- 只写主题词，首位找回: 3 / 6
- 写出可见细节，首位找回: 5 / 6
```

含 28 张 AI 原创插画、NASA 与 ESA 各一张真实图片。先登记每句要找的原文件，再以像素和文字做余弦检索。 放宽到前三位时，短词找回 6 份，详细描述找回 6 份。

---

<!-- scene: case | layout: bullets | eyebrow: 原始检索结果　/　Q6 | cite-label: 核对圆筒查询 | cite: sources/fact-check.md#L12 -->

# 只搜「圆筒」会找到什么？

![左：短词的首位结果 I20；右：预先指定的原件 I06。](./assets/rank-comparison.jpg)

这条详细查询是「深蓝背景里，两侧白色圆筒的接口迎面相对，中间留着一条缝。」同一批图、同一个目标，查询更具体后，目标名次从第 3 位变为第 1 位。

---

<!-- scene: checklist | layout: bullets | eyebrow: 收藏卡　/　下次找素材这样写 | cite-label: Clipstral · 作者发布说明 | cite: https://mistral.ai/news/mistral-multimodal-embed/ -->

# 写好找图词

![夹在一起的三张透明片，AI 编辑示意](./assets/prism-index.jpg)

- **主体**　写出棱镜、圆筒或机械臂。
- **关系**　说明相对位置、颜色或动作。
- **出处**　找实拍，回原文核对日期和署名。
