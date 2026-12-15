---
title: "2× 导出，多了什么？"
template: xhs-swiss-grid
locale: zh-CN
aspect: "3:4"
author: 图像排版笔记
accentColor: "#2856c6"
watermark: false
---

<!-- scene: cover | layout: quote | eyebrow: 图像工程 · 3:4 | cite: https://www.w3.org/TR/png-3/ -->

# 2× 导出，多了什么？

## 用一张 3:4 社交图卡，看清尺寸、像素与可读性的关系。

> 宽和高各乘二，像素总数就乘四。

---

<!-- scene: dimensions | layout: comparison | eyebrow: 尺寸与像素 | cite: https://www.w3.org/TR/png-3/ -->

# 同样是 3:4，像素数不同

| 导出倍率 | 文件尺寸 | 总像素 |
|---|---|---:|
| 1× | 1080 × 1440 | 约 156 万 |
| 2× | 2160 × 2880 | 约 622 万 |

- 版面比例相同，第二张图有更多采样点。
- PNG 是无损格式。实际大小还取决于图像内容。

---

<!-- scene: source | layout: bullets | eyebrow: 分辨率从哪里来 | cite: https://www.w3.org/TR/png-3/ -->

# 文字能变锐，原图细节有限

- 字体和线条可以按导出尺寸重新栅格化。
- 小照片放大后，原照片没有记录的细节不会凭空出现。
- 先看原始素材尺寸，再决定是否值得用 2×。

---

<!-- scene: check | layout: bullets | eyebrow: 交付自查 | cite: https://github.com/chicogong/aimake-studio/issues/88 -->

# 手机全宽看一次

- 看文件详情，确认是 3:4，尺寸与预期相符。
- 核对标题断行、正文和出处。
- 正文太小就重排。提高分辨率可以让字更清晰，阅读字号仍由布局决定。
