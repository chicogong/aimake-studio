---
title: 百万上下文，能记住项目吗？
template: ppt-linear-dark
locale: zh-CN
aspect: "16:9"
author: 创作工具观察
accentColor: "#9eb8f4"
watermark: false
---

<!-- scene: cover | layout: cover | eyebrow: 11.17 · GPT-6.2 | cite: https://openai.com/index/introducing-gpt-6-2-astra-sol/ -->

# 百万上下文，能记住项目吗？

## GPT-6.2 发布后，从模型窗口到创作交接还有几步

---

<!-- scene: limits | layout: metrics | eyebrow: 模型规格 · OPENAI API | cite: https://developers.openai.com/api/docs/models/gpt-6.2-astra -->

# 先看 API 的两项上限

```metric
- 总上下文窗口: 105 万
- 最大输入 token: 92.2 万
```

- Astra 和 Sol 的模型文档都列出这两项上限。
- 创作时，真正进入当前请求的是所选资料、消息与工具结果，还要为输出留空间。

---

<!-- scene: report | layout: bullets | eyebrow: 客户端实测 · 单例 | cite: https://github.com/openai/codex/issues/62638 -->

# 同一个模型，界面里的预算会变

- 11 月 20 日，一位 Windows Codex 用户报告观察到 828,400 个有效 token。
- 该数值来自特定客户端版本和登录方式，Issue 仍在讨论。
- 复测时记下客户端版本、模型和日志里的有效预算。

---

<!-- scene: debate | layout: bullets | eyebrow: 值得讨论 | cite: https://github.com/openai/codex/issues/62638 -->

# 开新对话时，把决定交接过去

## 用同一篇稿做一次交接测试，看看新会话还能否接着改。

- 给它当前稿、已经定下的取舍、可核对的来源和下一步目标。
- 只要求改第二页，再检查观点、引用和其余页面是否保持原样。
