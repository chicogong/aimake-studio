---
name: aimake-wiki-synth
description: Maintain source-backed knowledge notes in the active Aimake workspace. Use when the author asks to organize materials, reconcile a correction, retrieve citations, or prepare a knowledge base for the next work.
---

# 用 AI 整理工作区知识库

交付能在下一篇作品中直接引用的笔记。使用当前工作区的语言。第一次整理时，读 `wiki/index.md`、与任务有关的已有笔记以及对应的 `sources/`、`raw/` 原件。

1. 找出材料能回答的具体问题。先检索现有主题、别名和历史快照，决定是补写旧页还是建立新页。每页的标题说明对象或问题，开头用一两句话回答它。
2. 核对每个事实的对象、时间、数量、单位和口径。在陈述后紧跟相对链接；材料有稳定快照时优先引用快照，保留原始发布方的链接。给下游稿件交接 `cite: wiki/<slug>.md#L<number>` 前，逐行核对最终文件。只把实际查看过的材料列为来源。
3. 解释证据支持什么。保留计划时间、实际发生时间与发布日期的区别；材料发生更正时写明新旧说法和各自依据。证据不足的部分作为待查问题。仅在相关时添加小节，不生成空的事实、推断或待办栏目。
4. 更新主题页时保留作者批注和已被稿件引用的原句。需要合并时先从旧页链接到新主题，避免直接删除旧页、快照和证据坐标。更新与本次变化有关的反向链接与简短索引条目；超出上下文预算时沿用归档索引。
5. 使用现有 `aimake_wiki_context`、`aimake_wiki_report`、`aimake_wiki_lint` 核对链接与索引（目标不超过 3,000 tokens）。有问题时修复本次改动再复查。如果宿主只有读取权限，交回可应用的笔记草稿，说明哪些文件尚待写入。完成后返回修改的路径、证据和下一次值得核对的问题。

## 编辑示例

如果发射通报写明飞船已经升空，另给出未来的捕获窗口，笔记可以用「这次补给任务已经完成哪一步？」作标题，分两句交代已发生的发射和仍属计划的捕获。引文锚定通报中对应的两段；下次收到捕获通报时，再补写实际完成时间。只有来源支持时才更新结论。

## 与 Obsidian 同用

主题页使用普通 Markdown。跨页用相对链接或 WikiLink，元数据沿用仓库已有字段。需要填写别名、标签、日期或列表时，直接查随包分发的 [Obsidian 属性格式参考](references/obsidian-properties.md)。格式参考来自 [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills/tree/9c9560a870fd490b0e1a847f2c8401a50e2d931d/plugins/obsidian/skills/obsidian-markdown)，附带 [MIT 许可证](references/obsidian-LICENSE.txt)。
