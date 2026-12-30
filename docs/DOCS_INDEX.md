# Aimake Studio 文档索引

## 新用户上手（Getting Started）

- [桌面端与 CLI 快速上手](../README.zh-CN.md#开始使用) — 安装入口（Node.js 22+）、起步工作区与导出依赖。
- [AI 一键配置指南（EN）](./guides/AI_SETUP_GUIDE.md) / [简体中文](./guides/AI_SETUP_GUIDE.zh-CN.md) — 复制即用的 AI 提示词、工作区隔离、单源 `.agents/skills/`、只读挂载与 `.aimake/v3-brands.json` 配置模板。
- [示例工作区指南](./guides/STARTER_WORKSPACE.zh-CN.md) — 五套场景起步工作区（`course-notes` / `lifestyle-guide` / `brand-launch` / `reading-notes` / `tech-journal`）结构与用法。
- [在 AI 工具里使用 Aimake Studio（本地插件）](./guides/LOCAL_AI_PLUGIN.zh-CN.md) — Codex、Claude Code、WorkBuddy 与 stdio MCP 插件包安装与源码打包。
- [macOS 安装包签名与公证](./release/macos.md) — Preview 与公开公证包的获取、构建、Sparkle 更新清单和验证方式。
- [版本更新日志（CHANGELOG）](../CHANGELOG.md) — 各版本核心功能、修复与破坏性变更记录。

## 日常创作与分发（Daily Creation & Publishing）

- [创作者控制面指南（`/v3`）](./guides/CREATOR_CONTROL_PLANE.zh-CN.md) — 只读内容源、统一编辑器、审查审批流、渠道独立稿、排期时间线与复盘闭环。
- [工作区素材与组件](./guides/WORKSPACE_RESOURCES.zh-CN.md) — NASA 摄影及 Mermaid 版式组件的来源、许可、安装、编辑与卸载。
- [多渠道草稿与回执交付](./guides/CHANNEL_DRAFTS.zh-CN.md) — 公众号原生草稿、Telegram 审核通知与多平台本地交付包。
- [后台订阅与 AI 研读](./guides/FEED_WATCH.zh-CN.md) — 关闭 Studio 后持续采集订阅源并自动整理带出处的本地知识卡。
- [外部 AI 协作与上下文](./guides/AI_COLLABORATION_CONTEXT.zh-CN.md) — CLI、MCP、ACP、工作区记忆和 Wiki 注入的实际行为。
- 精选样稿：[黑五 AI 比价社交稿](../examples/news-ai-shopping/README.md) · [Bonsai 2.5 新闻样稿](../examples/news-bonsai-27b/README.md) · [Open Bench 样稿](../examples/open-bench/README.md)。

## 维护、产品战略与历史记录（Maintenance & Archive）

- 产品战略：[English · International channels](./CREATOR_STRATEGY.md)（channel formats, delivery options and pilot criteria） · [简体中文 · 国内平台](./CREATOR_STRATEGY.zh-CN.md)（多来源与灵感、Studio 创作、多平台分发）。
- [UI 渐进式单色打磨记录](./design/UI_REDESIGN_2026_12.zh-CN.md) — 导航轻分组、纸面编辑、技术详情折叠与 `⌘K` 面板。
- 历史体验与 QA 快照：[桌面与网页创作体验对照（2026-11-28 历史快照，英文）](./research/2026-11-28-desktop-playground-creator-review.md) · [首次体验记录](./qa/2026-11-30-first-use.md) · [修复与 GitHub 事项核对](./qa/2026-11-30-first-use-follow-up.md) · [产品就绪度评估](./qa/2026-11-30-product-readiness.zh-CN.md) · [工作台设计复核](./qa/2026-11-30-studio-design.zh-CN.md)。
- 社区追踪：[桌面端体验讨论](https://github.com/chicogong/aimake-studio/discussions/47) · [采集与分发方案](https://github.com/chicogong/aimake-studio/discussions/58) · [项目看板](https://github.com/users/chicogong/projects/3)。

## 一、 治理、审计与任务看板 (Governance, Audit & Backlog)

| 文档 | 核心内容与用途 | 当前状态 |
| :--- | :--- | :--- |
| [**Aimake Studio 产品战略与路线图**](./CREATOR_STRATEGY.zh-CN.md) | 多来源与灵感、Studio 的 AI 工具协作、预制资源与知识库、自动采集和分发 | `Proposed` |
| [**NORTH_STAR_TOP_TIER_BLUEPRINT.md**](./NORTH_STAR_TOP_TIER_BLUEPRINT.md) | **顶流项目北极星蓝图**：UI 视觉工艺实测复盘、Deck AST v2、Visual IR 与平台化架构 | `Active` |
| [**AGENTS.md**](../AGENTS.md) | 仓库核心架构不变量、MIT 开源安全守则与 `pnpm verify` 验证流程 | `Active` |
| [**PRODUCT_AUDIT_AND_ARCHITECTURE_2026.md**](./PRODUCT_AUDIT_AND_ARCHITECTURE_2026.md) | **全栈产品审计报告**：P0/P1 代码缺陷定位、模块化债务盘点、开源对标与演进蓝图 | `Active` |
| [**BACKLOG_AND_AGENT_TASKS.md**](./BACKLOG_AND_AGENT_TASKS.md) | **多 Agent 可认领任务总看板**：按 `v2.0.1`–`v2.3.0` 分排的 TODO、精确目标文件与验收命令 | `Active` |
| [**ROADMAP-2.0.md**](./ROADMAP-2.0.md) | 对齐 GitHub 4 大里程碑（`v2.0.1` → `v2.3.0`）的开源演进路线图 | `Active` |
| [**ACCEPTANCE-1.0.md**](./ACCEPTANCE-1.0.md) | Aimake 1.0 基线功能与语音/修订能力验收记录 | `Reference` |

---

## 二、 设计系统与架构规范 (Design System & Architecture)

| 文档 | 核心内容与用途 | 当前状态 |
| :--- | :--- | :--- |
| [**design/UI_DESIGN_SYSTEM.md**](./design/UI_DESIGN_SYSTEM.md) | **四端统一 UI 设计系统**：Showcase/Atelier 双面色板、CSS Tokens、四语种断行、快捷键与增量组件 | `Active` |
| [**ARCHITECTURE.md**](./ARCHITECTURE.md) | Aimake Studio 旗舰工坊、核心引擎与 ACP/MCP 协议栈全景架构 | `Active` |
| [**AIMAKE_2_0_CALM_WORKSPACE_DESIGN.md**](./AIMAKE_2_0_CALM_WORKSPACE_DESIGN.md) | 2.0 Calm Studio 沉浸式单窗工作台与工作区 7 大预设 Skill 交互设计规范 | `Active` |
| [**INTAKE_ECOSYSTEM_RESEARCH.md**](./INTAKE_ECOSYSTEM_RESEARCH.md) | 多源素材（X、微信、表格、字幕）摄入架构与零凭证抓取技术设计 | `Active` |

---

## 三、 工程规范与协作指南 (Engineering Guides & Standards)

| 文档 | 核心内容与用途 | 当前状态 |
| :--- | :--- | :--- |
| [**guides/DEVELOPMENT_WORKFLOW.md**](./guides/DEVELOPMENT_WORKFLOW.md) · [**中文版**](./guides/DEVELOPMENT_WORKFLOW.zh-CN.md) | Issue 生命周期、Project #3 看板自动化、Git Worktree 隔离机制、`pnpm issue:create` 用法与分支/PR 规范 | `Active` |
| [**guides/TESTING_AND_ENGINEERING_STANDARDS.md**](./guides/TESTING_AND_ENGINEERING_STANDARDS.md) | 四层测试金字塔（Smoke / Vitest / 黑盒 / E2E）、秘密审计与代码质量准则 | `Active` |

---

## 四、 架构提案与 RFC (Proposals & RFCs)

| 文档 | 核心内容与用途 | 关联 Issue / 状态 |
| :--- | :--- | :--- |
| [**proposals/2026-11-24-rfc-acp-protocol-integration.md**](./proposals/2026-11-24-rfc-acp-protocol-integration.md) | Agent Client Protocol (ACP) 接入架构与双向 IDE（Zed / JetBrains / Cursor）协同规范 | [#9](https://github.com/chicogong/aimake-studio/issues/9) · `Proposed` |
| [**proposals/2026-11-24-rfc-local-voice-cloning-tts.md**](./proposals/2026-11-24-rfc-local-voice-cloning-tts.md) | Apple Silicon 端侧语音克隆与 TTS 合成引擎（`mlx-audio` / `Kokoro-82M` / `Qwen3-TTS` / `CosyVoice 2`） | [#3](https://github.com/chicogong/aimake-studio/issues/3) · `Proposed` |
| [**proposals/2026-11-24-rfc-cdp-draft-publisher.md**](./proposals/2026-11-24-rfc-cdp-draft-publisher.md) | 多平台无头 Chrome CDP 草稿填充架构（Human-in-the-Loop Draft Only 安全边界） | [#4](https://github.com/chicogong/aimake-studio/issues/4) · `Proposed` |
| [**proposals/2026-11-24-rfc-knowledge-vault-connectors.md**](./proposals/2026-11-24-rfc-knowledge-vault-connectors.md) | Obsidian / 飞书 (`lark-mcp`) / Notion / Readwise 知识库增量连接器与脱敏门禁规范 | [#11](https://github.com/chicogong/aimake-studio/issues/11) · `Proposed` |
| [**proposals/2026-11-30-creator-connectors.md**](./proposals/2026-11-30-creator-connectors.md) | 手机 IM、RSSHub、AI 宿主和平台草稿的连接方式与验收 | [Discussion #58](https://github.com/chicogong/aimake-studio/discussions/58) · `Proposed` |
| [**proposals/2026-12-16-product-strategy-and-dogfooding.md**](./proposals/2026-12-16-product-strategy-and-dogfooding.md) | 产品战略与多 AI 自用（Dogfooding）闭环复盘 | `Active` |
| [**proposals/2026-12-17-rfc-seller-loop-publish-and-analytics.md**](./proposals/2026-12-17-rfc-seller-loop-publish-and-analytics.md) | Seller 发布闭环、PublishHandoff v2 与数据复盘契约 RFC | `Active` |
| [**proposals/2026-12-20-aimake-v3-prd-and-design-spec.md**](./proposals/2026-12-20-aimake-v3-prd-and-design-spec.md) | Aimake Studio v3 创作者控制面 PRD 与视觉设计规范 | `Active` |
| [**proposals/AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md**](./proposals/AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md) | PLG 视频飞轮与封面视觉制作执行方案 | `Active` |

---

## 五、 前沿开源调研报告 (Open-Source Deep-Dive Research)

| 文档 | 调研对象与核心洞察 | 关联 Issue / 状态 |
| :--- | :--- | :--- |
| [**research/2026-11-23-ai-video-motion-landscape.md**](./research/2026-11-23-ai-video-motion-landscape.md) | AI 动效引擎与开源视频合成技术版图调研（Remotion / Motion Canvas 等） | `Reference` |
| [**research/2026-11-24-capcut-draft-and-timeline-engine.md**](./research/2026-11-24-capcut-draft-and-timeline-engine.md) | 剪映 / CapCut `draft_content.json` 多轨草稿工程结构与时间轴引擎设计 | [#10](https://github.com/chicogong/aimake-studio/issues/10) · `Reference` |
| [**research/2026-11-24-super-individual-creator-wiki-persona-assets.md**](./research/2026-11-24-super-individual-creator-wiki-persona-assets.md) | 超级个体 Knowledge Vault 与风格 DNA (`personas/`) 私有数字资产架构 | [#11](https://github.com/chicogong/aimake-studio/issues/11) · `Proposed` |
| [**research/2026-11-24-autoclip-deep-dive-and-cross-pollination.md**](./research/2026-11-24-autoclip-deep-dive-and-cross-pollination.md) | `zhouxiaoka/autoclip` 架构、MCP 服务与 158 条短视频驱动因素实证拆解 | [#14](https://github.com/chicogong/aimake-studio/issues/14) · `Proposed` |
| [**research/2026-11-24-agent-native-ecosystem-and-tools-research.md**](./research/2026-11-24-agent-native-ecosystem-and-tools-research.md) | `Ghost-Downloader-3`、`last30days-skill` 与港大 `HKUDS/CLI-Anything` 协同方案 | [#15](https://github.com/chicogong/aimake-studio/issues/15) · [#16](https://github.com/chicogong/aimake-studio/issues/16) · [#22](https://github.com/chicogong/aimake-studio/issues/22) |

---

## 六、 品牌资产与发布推广 (Brand Kit & Promotions)

| 文档 | 核心内容与用途 |
| :--- | :--- |
| [**brand-kit/BRAND_GUIDELINES.md**](./brand-kit/BRAND_GUIDELINES.md) | Aimake 视觉识别系统、Creator Violet 主色系与矢量资产说明 |
| [**brand-kit/wordmarks/WORDMARKS.md**](./brand-kit/wordmarks/WORDMARKS.md) | Aimake 标志字与多场景组合规范 |
| [**LAUNCH_AND_PROMOTION_KIT.md**](./LAUNCH_AND_PROMOTION_KIT.md) | 全渠道发布物料包（X / 小红书 / 即刻 / 技术社区） |
| [**promotions/aimake-studio-intro**](./promotions/aimake-studio-intro/) | Aimake Studio 产品介绍视觉标准（封面 / 流程图 / 共创分享卡，2026-11-28 定稿） |
| [**promotions/wechat-article-launch.md**](./promotions/wechat-article-launch.md) | 微信公众号开源发布深度长文成稿 |
