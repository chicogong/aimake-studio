# Aimake Studio 爱创工坊

尽管想象，自由创作。把一份 Markdown 原稿和素材做成课程讲义、探店旅行指南、小店上新图册、读书笔记、职场汇报或科技图刊。在在线工坊试做常青示例，或在桌面端选一套起步工作区，本地直出图文、演示稿、HTML 读物与旁白视频。

[English](./README.md) · **简体中文** · [日本語](./README.ja.md) · [한국어](./README.ko.md)

[在线工坊](https://aimake.cc/playground/) · [AI 一键配置指南](./docs/guides/AI_SETUP_GUIDE.zh-CN.md) · [macOS 技术预览版](https://github.com/chicogong/aimake-studio/releases/latest) · [AI 插件安装](./docs/guides/LOCAL_AI_PLUGIN.zh-CN.md) · [示例工作区指南](./docs/guides/STARTER_WORKSPACE.zh-CN.md) · [创作者控制面指南](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md) · [文档](./docs/DOCS_INDEX.md) · [讨论区](https://github.com/chicogong/aimake-studio/discussions)

![Aimake Studio V3 macOS 原生桌面端作品资产库](./docs/assets/desktop-v3-library.jpg)

*Aimake Studio V3 macOS 原生桌面端实拍：统一线性图标体系，本地零拷贝归档多产品视频、图文轮播、配音与制作素材库。内置五套开箱即用场景起步包（[课程讲义、探店旅行指南、品牌上新、读书笔记](./examples/workspace-starters/)，以及[科技图刊](./examples/news-cygnus-xl/)）。*

## 作品与界面预览

| 单篇精修审查模式（零黑框舞台 · 快捷键打分与 AI 评论闭环） | 作品原稿与发布前红线质检（多平台预览 · 实时硬阻断） |
| --- | --- |
| ![单篇精修审查模式：零黑框视频舞台、截封面、全屏与 AI 评论闭环](./docs/assets/desktop-v3-studio-reviewer.jpg) | ![作品原稿与发布前红线质检：多平台文案与轮播图同屏预览](./docs/assets/desktop-v3-works.jpg) |
| **制作素材库 Production Kit（BGM · TTS 音色 · 动效一键复用）** | **一键发布台（多渠道 QA 门禁与排期回执闭环）** |
| ![制作素材库 Production Kit：背景音 BGM、TTS 音色与品牌视觉复用](./docs/assets/desktop-v3-production-kit.jpg) | ![一键发布台：多渠道红线检查、排期日历与上线回执闭环](./docs/assets/desktop-v3-publish-hub.jpg) |
| **沉浸模式（无干扰全宽审片与全屏切换）** | **本地创作者控制面与审批队列** |
| ![沉浸模式：无干扰全宽审片与底部快捷操作栏](./docs/assets/desktop-v3-immersive.jpg) | 支持 `GET /api/v3/review-queue` 审批队列、静音视频自动标红、macOS `Cmd+=`/`Cmd+-`/`Cmd+0` 缩放、全屏审片与键盘快捷键（`←`/`→`、`1`–`5`、`L`/`P`/`C`/`R`）。详见[创作者控制面指南](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md)。 |

## 开始使用

**复制一段 Prompt 给你的 AI，30 秒装好并跑通（推荐）。** 甚至不需要先下载或打开桌面端——直接把下面这段话发给 Claude Code、Codex、Gemini、Cursor 或 OpenCode，AI 会自动帮你装好 Aimake、建好隔离工作区、产出第一份可预览作品并教会你以后怎么指挥它：

> 帮我安装 Aimake Studio（`npm install -g aimake-studio@latest`），运行 `aimake onboard --locale zh-CN --json`（保持工作区隔离、不要污染用户主目录），打开生成的 `previewHtmlPath` 给我预览审查，并用 3 句话告诉我以后如何直接发文件或想法让你帮我创作和交付。

（如需只读挂载已有博客/书稿仓库，详见 [AI 一键配置指南](./docs/guides/AI_SETUP_GUIDE.zh-CN.md)。）

**在线试做。** 在[在线工坊](https://aimake.cc/playground/)打开一份样稿，改一页，再导出成品。

**macOS 桌面端。** 从 [Releases](https://github.com/chicogong/aimake-studio/releases/latest) 下载 DMG 或 ZIP 后打开 Aimake。v2.3 的 Apple Silicon 安装包适用于 macOS 14 及以上，内置 Node.js。文件名带 Preview 的体验包使用本地签名，macOS 默认安全设置可能拦截首次打开。也可以通过下面的 CLI 打开本地工作区。先选择有写入权限的文件夹作为工作区，再创建或打开 `.deck.md` 作品。遇到导出失败，可以查看[导出依赖](#导出格式)和[安装包问题](https://github.com/chicogong/aimake-studio/issues/53)。

从 2.1.2 起，安装在「应用程序」中的 Aimake 会自动检查并下载已签名的桌面更新，也可以在应用菜单选「检查更新…」。2.1.1 及更早版本需要先安装一次新版。开发版可以单独启用主分支同步。[开发版安装与更新](./docs/guides/DEVELOPMENT_WORKFLOW.zh-CN.md)

**命令行。** 使用 Node.js 22 或更高版本，可运行 `npx aimake-studio@latest studio --demo` 体验内置演示，或从 npm 全局安装。

```bash
npm install -g aimake-studio@latest
aimake --version
aimake doctor
aimake studio --demo
```

**按场景选择起步工作区。** 在「新建工作区」或 `aimake workspace init --starter <名称>` 中提供五套开箱即用的起步包：`course-notes`（课程讲义/知识卡）、`lifestyle-guide`（探店旅行/生活方式）、`brand-launch`（小店上新/品牌）、`reading-notes`（读书笔记/个人成长），以及 `tech-journal`（科技图刊）。每个起步包自带可编辑 `.deck.md` 原稿、配图授权说明、本地知识库索引和离线 HTML 导出样例。[示例工作区指南](./docs/guides/STARTER_WORKSPACE.zh-CN.md)

## 从资料到成品

| 阶段 | 现在可以做什么 |
| --- | --- |
| 采集 | 用 `aimake intake` 把本地文件和受支持的链接收进工作区。用 `aimake radar` 按需查询 Hacker News、GitHub、RSS 等来源，实时数据可靠性见 [#28](https://github.com/chicogong/aimake-studio/issues/28)。 |
| 萃取 | 用 `aimake distill` 整理资料和简报，写作前可以回查原始来源。 |
| 创作 | 从 37 套模板选版式，在舞台或 Markdown 中修改内容，加入指标、表格、代码和 Mermaid 图解。AI 改稿可选，接入你配置的模型服务或本机代理。 |
| 交付 | 从桌面端导出，或用 `aimake publish` 为微信、知乎、掘金和小红书生成本地交付包。用 `aimake channel` 保存并回读公众号草稿，也可以单独通知 Telegram 审核人。[渠道交付指南](./docs/guides/CHANNEL_DRAFTS.zh-CN.md) |

[从科技新闻做成社交帖](./examples/news-ai-shopping/)包含四张竖版图、可复制的平台文案和可导出 HTML 的正文。

### 导出格式

默认 npm 安装内含 Playwright 驱动，可以直接使用电脑上的 Chrome、Edge 或 Playwright Chromium。`aimake doctor` 会实际启动浏览器，缺少组件时显示对应的安装命令。

| 格式 | 用途 | 运行依赖 |
| --- | --- | --- |
| PNG | 高清卡片、幻灯片图片 | Playwright 和 Chromium |
| PDF | 文档、轮播图 | Playwright 和 Chromium |
| PPTX | PowerPoint 可编辑文本和形状 | Node.js。Mermaid 图解转为图片还需要 Playwright 和 Chromium。 |
| 微信 HTML | 复制排版后粘贴至公众号编辑器 | Node.js |
| MP4 | 幻灯片视频 | Playwright、Chromium、FFmpeg |
| 剪映 / CapCut 草稿 | 导出到本地后继续剪辑 | Playwright 和 Chromium |

在作品目录里，可以生成社交卡片和各平台的本地待发布包。

```bash
aimake render ./my-deck.deck.md -f png -o ./social-cards
aimake publish ./my-article.md --target wechat,zhihu,juejin,xiaohongshu
```

创作工作区支持在工坊关闭后持续采集订阅，并将新闻摘要整理成带来源的知识卡。[后台订阅与 AI 研读](./docs/guides/FEED_WATCH.zh-CN.md)

## 接入 AI 工具与 CLI v2

可用 `aimake mcp` 为支持 stdio 的宿主启动服务，或在本机代理中使用 [Aimake 技能](./skills/aimake/SKILL.md)。v2.3 新增 **`/v3` 创作者控制面**（只读资料源、纸面编辑器与证据检索、BYOA 交接任务、渠道独立稿、排期日历、上线时间线与多时间窗复盘，详见[创作者控制面指南](./docs/guides/CREATOR_CONTROL_PLANE.zh-CN.md)）以及 9 大资源域 CLI v2（统一 Envelope v1 与 `--fields` 裁剪）：

```bash
aimake schema --json          # 9 大资源域契约、权限与语义退出码
aimake skill list --json      # 工作区 BYOA 技能与 7 个预设技能状态
aimake work list --json       # 列出托管作品（支持筛选与 --fields 裁剪）
```

工作台也可以携带工作区上下文启动 OpenCode，改稿前可查看[当前写入行为](https://github.com/chicogong/aimake-studio/issues/41)。

## 构建与贡献

```bash
pnpm install --frozen-lockfile
pnpm verify
```

- 了解命令行、渲染引擎和 AI 接入。[架构](./docs/ARCHITECTURE.md) · [文档索引](./docs/DOCS_INDEX.md)
- 贡献模板、样稿或可复现的问题。[贡献指南](./CONTRIBUTING.md) · [Issue 列表](https://github.com/chicogong/aimake-studio/issues)
- 跟进桌面端、采集和发布工作。[项目看板](https://github.com/users/chicogong/projects/3) · [桌面端体验讨论](https://github.com/chicogong/aimake-studio/discussions/47) · [当前进展](https://github.com/chicogong/aimake-studio/discussions/63)
- 查看资料采集、依赖和项目规范。[采集调研](./docs/INTAKE_ECOSYSTEM_RESEARCH.md) · [第三方声明](./THIRD_PARTY_NOTICES.md) · [安全](./SECURITY.md) · [行为准则](./CODE_OF_CONDUCT.md)

[MIT 许可证](./LICENSE) © 2026 Aimake Labs / Chico Gong.
