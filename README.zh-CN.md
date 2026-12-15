# Aimake Studio 爱创工坊

尽管想象，自由创作。从一个科技选题出发，把原始报道、图片和自己的判断做成图刊、演示文稿或视频。在工坊里试做一页，用本地 AI 接续改稿，给下一期留下来源和编辑手记。

[English](./README.md) · **简体中文** · [日本語](./README.ja.md) · [한국어](./README.ko.md)

[在线工坊](https://aimake.cc/playground/) · [macOS 技术预览版](https://github.com/chicogong/aimake-studio/releases/latest) · [AI 插件安装](./docs/guides/LOCAL_AI_PLUGIN.zh-CN.md) · [科技图刊示例工作区](./docs/guides/STARTER_WORKSPACE.zh-CN.md) · [文档](./docs/DOCS_INDEX.md) · [讨论区](https://github.com/chicogong/aimake-studio/discussions)

![macOS 科技图刊工作区中的《空间站的货单》](./docs/assets/desktop-tech-journal.jpg)

*《空间站的货单》保留了 NASA 发射现场和空间站实验的原始照片。[查看原稿和图片](./examples/news-cygnus-xl/)。*

## 开始使用

**在线试做。** 在[在线工坊](https://aimake.cc/playground/)打开一份样稿，改一页，再导出成品。

**macOS 桌面端。** 从 [Releases](https://github.com/chicogong/aimake-studio/releases/latest) 下载 DMG 或 ZIP 后打开 Aimake。v2.1 的 Apple Silicon 安装包适用于 macOS 14 及以上，内置 Node.js。文件名带 Preview 的体验包使用本地签名，macOS 默认安全设置可能拦截首次打开。也可以通过下面的 CLI 打开本地工作区。先选择有写入权限的文件夹作为工作区，再创建或打开 `.deck.md` 作品。遇到导出失败，可以查看[导出依赖](#导出格式)和[安装包问题](https://github.com/chicogong/aimake-studio/issues/53)。

从 2.1.2 起，安装在「应用程序」中的 Aimake 会自动检查并下载已签名的桌面更新，也可以在应用菜单选「检查更新…」。2.1.1 及更早版本需要先安装一次新版。开发版可以单独启用主分支同步。[开发版安装与更新](./docs/guides/DEVELOPMENT_WORKFLOW.zh-CN.md)

**命令行。** 使用 Node.js 22 或更高版本，可用 npm 直接安装本次 GitHub 发行包并打开内置演示。

```bash
npm install -g https://github.com/chicogong/aimake-studio/releases/download/v2.1.2/aimake-studio-2.1.2.tgz
aimake doctor
aimake studio --demo
```

**用一份完整图刊上手。** 在工作区菜单选择「新建工作区」，使用「科技图刊」示例。两期作品、三张带署名的图片、知识笔记和离线读物会一起保存在你的文件夹。已有空白工作区可直接从来源核验、主题综述或持续跟踪模板起笔。[示例工作区指南](./docs/guides/STARTER_WORKSPACE.zh-CN.md)

## 从资料到成品

| 阶段 | 现在可以做什么 |
| --- | --- |
| 采集 | 用 `aimake intake` 把本地文件和受支持的链接收进工作区。用 `aimake radar` 按需查询 Hacker News、GitHub、RSS 等来源，实时数据可靠性见 [#28](https://github.com/chicogong/aimake-studio/issues/28)。 |
| 萃取 | 用 `aimake distill` 整理资料和简报，写作前可以回查原始来源。 |
| 创作 | 从 36 套模板选版式，在舞台或 Markdown 中修改内容，加入指标、表格、代码和 Mermaid 图解。AI 改稿可选，接入你配置的模型服务或本机代理。 |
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

## 接入 AI 工具

可用 `aimake mcp` 为支持 stdio 的宿主启动服务，或在本机代理中使用 [Aimake 技能](./skills/aimake/SKILL.md)。工作台也可以携带工作区上下文启动 OpenCode，改稿前可查看[当前写入行为](https://github.com/chicogong/aimake-studio/issues/41)。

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
