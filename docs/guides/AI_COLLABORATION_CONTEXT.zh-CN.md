# Aimake 外部 AI 协作与上下文

在本地 Studio 打开项目文件夹，从「协同创作」选择 OpenCode、Codex 或 Claude Code 等工具。外部工具可在同一工作区读取原稿和资料，用本机 CLI 或 MCP 请求排版与导出。在线工坊可下载带封面图的 `.deck.md`，在本地 Studio 导入后接着工作。

## 连接方式

| 方式 | 当前实现 | AI 读到什么 |
| --- | --- | --- |
| 外部工具打开工作区 | Studio 生成启动命令和开工提示，引导外部工具读取 `AGENTS.md` 与 `.agents/skills/`。可为宿主生成项目内配置，如 `opencode.json`、`.codex/config.toml` 或 `.mcp.json`。 | 启动提示带工作区、当前稿件路径、任务目标和创作规则。源文件、知识卡和人物风格由宿主按任务读取。 |
| MCP | `aimake mcp` 通过本机标准输入输出交换逐行 JSON-RPC 2.0，当前握手声明 `2024-11-05`。提供工具列表、知识查询、稿件渲染和预览资源，支持预览资源的客户端可以内嵌查看。 | 宿主显式调用 `aimake_wiki_context`，带 `vaultDir` 和 `focus`。宿主决定怎样把返回的 Markdown 放进模型请求。 |
| Studio 分镜助手 | 本机 CLI 子进程、OpenAI 兼容 `/chat/completions` 或离线规则。改稿先生成差异，确认才写回原稿。 | 当前页 Markdown、全稿页标题与版式大纲、模板画幅、语种、指令和最近 4 条对话消息。内嵌封面图留在原稿。选「参考往期作品」可将本期指定的一条编辑记录加入请求。 |
| ACP | `aimake acp` 提供项目自带的 JSON-RPC 标准输入输出适配器，包含会话、进度和稿件操作。当前 `session/prompt` 执行路径默认用离线规则。 | 项目适配器以字符串任务和明确的稿件为主要输入。ACP v1 的 `ContentBlock[]` 提示格式当前无法直接走通，使用标准 ACP 的 IDE 还需要兼容性验证。 |

工作区配置保存在对应宿主的项目文件里。外部工具直接写入同一份 `.deck.md` 后，本地文件监听会刷新画布。OpenCode 的工作区插件还可以通知 Studio 将画布定位到活动作品。

## 知识库怎样进入创作

`sources/` 留存原始资料，`wiki/` 提供索引、摘要和知识卡。`briefs/` 保存某次工作已确认的选题、素材取舍与交付目标，`decks/` 保存作品，`wiki/published.md` 可以记录交付结果。`personas/` 是可引用的个人风格说明。Wiki 检查给 `wiki/index.md` 设约 3,000 token 的预算，给每份 Persona 设约 800 token 的预算。

外部 AI 可以先读取 `wiki/index.md`，再按事实链接读取所需资料，也可以请求一个较小的上下文包。在工作区运行下面的命令可查看生成的知识包。

```bash
aimake wiki context . --focus wiki/index.md --depth 1 --max-words 1200 --json
```

CLI 和 MCP 用同一套按链接取知识的实现。它从焦点页出发，默认取一跳，允许零到两跳，默认最多 8 页和约 2,000 个词。包里包含实际使用的 Markdown、来源、截断信息及原文件 SHA‑256。创作简报和成品可以继续引用 `sources/` 文件及行号。客户端读取某个工作区的范围受宿主和本机进程权限支配。

显式旧接口 `/api/ai/run` 可以附上 `wikiContext`，也可从当前工作区的 `wiki/index.md` 取索引。它和默认的分镜助手是两个入口。Wiki 页面、资料收入与旧接口现在以同一份工作区索引为准。

## 换模型或换会话之后

在 Studio 的「交付」填写「写给下一期的编辑手记」，再选「存入知识库」。记录保存在当前工作区的 `outputs/`，包含版式、各页标题与引用、这次导出的文件及作者手记。原稿继续修改后，定稿和按内容保存的图片仍可回读。交付给平台时，`aimake_publish_content` 接受同一个 `editorNote`，并返回逐渠道的本地文件回执。回执中的 `packaged` 表示渠道文件就绪，`editor_opened` 表示平台编辑器已打开。实际发帖需以平台结果为准。

下一次打开工作区时，外部 AI 先用 `aimake_creative_memory` 列出记录，再用 `record` 精读选中的一期。取记录中保存的定稿快照 `snapshot`（含当时的配图）作为 `aimake_remix_deck` 的 `sourceDeckPath`，本期原稿作为 `targetDeckPath`，即可沿用栏目风格，并保留本期配图和引用。Studio 分镜助手也可从下拉框挑一期作参考。CLI 可用 `aimake wiki memories . --json` 查找，`--record outputs/…md` 回读。

热点选题从 `aimake_radar_topics` 的近 30 天结果选择，宿主把原始条目交给 `aimake_radar_draft`，用文件工具将返回的 Markdown 保存到 `decks/`。用 `aimake_intake_source` 留存原始材料，保留官方报道和社区讨论各自的日期与用途。核对出处和手机排版后，带本期的编辑手记交付。[本机插件安装](LOCAL_AI_PLUGIN.zh-CN.md)

外部模型的会话和记忆由该宿主管理。Aimake 可被接续的部分是工作区里的原稿、指令文件、知识卡、简报和来源。Studio 最近对话用于当前页面的改稿请求，保存下来的草稿与修订用于恢复文件。下一轮从同一个项目文件夹继续，便可重新读到已经写入的决定。使用云模型时，实际提交给它的上下文由所选请求和宿主配置决定。

[Aimake MCP](../../src/mcp/mcp-server.ts) · [工作区接入](../../src/workspace/agent-connector.ts) · [分镜提示](../../src/studio/chat-engine.ts) · [知识包](../../src/wiki/lwc-bridge.ts) · [ACP v1 规范](https://agentclientprotocol.com/protocol/v1/overview)
