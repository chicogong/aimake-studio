---
title: "AI 改稿，确认后再写入"
template: ppt-linear-dark
locale: zh-CN
aspect: "16:9"
author: Aimake 技术样稿
accentColor: "#55c7b2"
watermark: false
---

<!-- scene: cover | layout: code | eyebrow: 编辑器工程 · 一次标题修改 | cite: https://github.com/chicogong/aimake-studio/issues/41 -->

# AI 改稿，确认后再写入

## 让建议先成为可读的差异，再决定是否更新作品。

```diff
- # PNG 导出后在哪里找成品
+ # 找到导出的 PNG
```

---

<!-- scene: workflow | layout: diagram | eyebrow: 写入路径 | cite: https://github.com/chicogong/aimake-studio/issues/41 -->

# 写入只有一个时点

- 提案阶段读取当前页和原稿版本。
- 查看差异后点「应用」，写入才发生。

```mermaid
flowchart LR
  A["选择一页"] --> B["生成差异"]
  B --> C["确认应用"]
  C --> D["写入原稿"]
```

---

<!-- scene: conflict | layout: comparison | eyebrow: 版本和作品 | cite: https://github.com/chicogong/aimake-studio/issues/54 -->

# 作品变了，就重新核对

```compare
可以应用 :: 仍在原作品 | 文件与生成提案时一致
重新生成 :: 已经切到另一部作品 | 原稿期间有新的编辑
```

---

<!-- scene: rollback | layout: bullets | eyebrow: 一分钟自测 | cite: https://github.com/chicogong/aimake-studio/issues/97 -->

# 读差异，再做一次还原

- 发一条「只改标题」指令，应用前在画布核对原题。
- 应用后核对第二页、来源链接和其它段落。
- 点「还原」，核对标题及文件内容是否回到改稿前。
