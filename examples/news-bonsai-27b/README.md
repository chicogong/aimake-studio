# 下载 Bonsai 2.5 前，我先看这两行

PrismML 的模型卡列出 **5.93 GB** 的 Bonsai 2.5 27B PTQ1_0 权重和 **53.8 GB** 的 Qwen3.8 27B FP16 对照。下载前先核对文件名和引擎，再用自己的任务测峰值内存。

| 想看什么 | 从这里开始 |
| --- | --- |
| 中文图卡、竖屏稿、发布正文 | [中文样稿与导出](./shared-evidence/README.zh-CN.md) |
| 英文 LinkedIn 图文、Shorts | [英文样稿与导出](./shared-evidence/README.md) |
| 详细格式与评测口径 | [中文长文](./article.md) · [事实卡](./sources/fact-check.md) |
| 经典四页图文与横屏分镜 | [3:4 图文](./xiaohongshu.deck.md) · [16:9 分镜](./video.deck.md) · [发布文案](./publishing.md) |

## 数字来自哪里

[![PrismML 模型卡 Size 行。Qwen3.8 FP16 为 53.8 GB，Bonsai 2.5 27B 为 5.93 GB。](./assets/model-card-size-row.jpg)](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF#agentic-tool-calling)

PrismML 在 Hugging Face 发布的模型卡，截取表头和 Size 行，2026-11-30。截图记录当日原表。可编辑稿里的数据维护在 [evidence.json](./shared-evidence/evidence.json)。[发布公告](https://prismml.com/news/bonsai-2-5-27b) · [运行引擎与格式说明](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF#which-llamacpp-runs-which-file)

## 版式参考

- Julia Evans 从一个读者真正会遇到的问题开始，再用具体的排查场景解释。样稿的中文标题也从下载前要做的决定切入。[文章原文](https://jvns.ca/blog/2023/07/28/why-is-dns-still-hard-to-learn/) · [Hacker News，507 分](https://news.ycombinator.com/item?id=36909427)
- phiresky 把可交互的 ISBN 地图放到制作过程之前。样稿也把真正支撑比较的原表摆在复现步骤前，读者可以点开核对。[作品原文](https://phiresky.github.io/blog/2025/visualizing-all-books-in-isbn-space/) · [Hacker News 历史首页，486 分](https://news.ycombinator.com/front?day=2025-02-01)

## 复用与导出

正文可用 Aimake 从 Markdown 生成带内联样式的 HTML 和各平台本地文件，桌面端打开 `.deck.md` 即可预览图文与分镜：

```bash
aimake publish ./examples/news-bonsai-27b/article.md --target wechat,zhihu,juejin,xiaohongshu --out ./exports/bonsai-news
aimake render ./examples/news-bonsai-27b/xiaohongshu.deck.md -f png -o ./exports/bonsai-news/cards
```
