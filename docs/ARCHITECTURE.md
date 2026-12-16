# Aimake Studio · 架构与工程规范 (Architecture & Engineering Guide)

本文档阐述 **Aimake Studio（爱创工坊）** 的完整系统架构、代码分层、目录拓扑以及与生态项目的协作边界。

---

## 1. 系统架构与模块分工

Aimake 采用聚焦高效的模块化架构：

```
                    ┌──────────────────────────────┐
                    │      Aimake（爱创）母品牌      │
                    │   面向超级个体的创作基础设施   │
                    └──────────────┬───────────────┘
                                   │
       ┌───────────────────────────┴───────────────────────────┐
       ▼                                                       ▼
【旗舰主创工坊 · 交付门户】                                 【底层核心引擎 · 媒体内核】
 Aimake Studio (爱创工坊)                                   Aimake Engine (核心内核)
 ───────────────────────                                    ───────────────────────
 • npm: aimake-studio                                       • 模块: 内置于 aimake-studio
 • CLI: aimake                                              • CLI: aimake render
 • 门户: aimake.cc                                          • 协议: aimake acp / mcp
 • 交付: 36 套设计模板、7 大全渠道直出、Calm Studio 画布       • 定位: 确定性媒体收据、Whisper 词级对齐、剪映草稿导出
```

---

媒体渲染、配音和修订都在本仓 `src/renderer/`、`src/speech/`、`src/revision/`。

## 2. 旗舰工坊源码拓扑 (products/aimake-studio)

```
products/aimake-studio/
├── assets/                     # 生产环境静态资产
│   └── brand/                  # 官方品牌视觉包 (Codex Creator Canvas 规范)
│       ├── backgrounds/        # 极光微光 (aurora)、点阵坐标背景
│       ├── decorations/        # 轨道环、彩色纸屑装饰
│       ├── hero/               # 3D 透明高精度首屏素材 (webp / png)
│       ├── icons/              # Favicon、PWA manifest、Apple Touch Icon
│       ├── illustrations/      # 核心特性矢量插画 (一稿多格式、AI 助理、画布)
│       ├── logos/              # 矢量 Logo、标徽、暗/亮 App 图标全套
│       ├── social/             # GitHub 1280x640 / OG 1200x630 分享卡片
│       ├── tokens/             # 设计代币 (tokens.css, components.css)
│       └── ui-icons/           # 14 枚 currentColor 线性 UI SVG 图标
├── desktop/                    # Swift macOS 原生壳与系统托盘菜单
├── dist/                       # tsup 打包产出的 CLI 与 SDK (ESM + DTS)
├── dist-desktop/               # 原生 macOS DMG 安装包产物
├── dist-site/                  # 官网静态产物 (HTML/Sitemap/CNAME/Playground)
├── docs/                       # 架构设计、品牌指南与研究文档
│   ├── brand-kit/              # 品牌全套设计指南与概念稿
│   └── ARCHITECTURE.md         # 本工程架构规范
├── examples/                   # 官方真实示例故事板 (.deck.md)
├── scripts/                    # 运维与发布脚本 (DMG 打包、机密审计等)
├── skills/                     # MCP 协议端与 AI 助手工作区配置
├── src/                        # 核心 TypeScript 源码
│   ├── chat/                   # Studio 内嵌 AI 助手与离线编辑指令派发
│   ├── cli.ts                  # 全局 CLI 命令行总入口 (aimake)
│   ├── desktop/                # OpenCode / Swift 桥接层
│   ├── importers/              # Markdown / PPTX / HTML 逆向解析器
│   ├── renderer/               # 7 大全介质渲染器 (PNG/PDF/PPTX/MP4/CapCut/WeChat/HTML)
│   ├── scrapers/               # 多平台抓取器 (WeChat/X/Bilibili/知乎/即刻)
│   ├── site/                   # 官方静态站与 Playground 免安装沙盒构建器
│   ├── studio/                 # 本地实时编辑器 (Koa/SSE 热重载服务)
│   └── wiki/                   # Karpathy 知识库 Vault 与 LWC 索引桥接
├── templates/                  # 36 套专业级排版设计模板 (含 CSS/HTML)
└── tests/                      # 单元测试 (Vitest) 与端到端自动化测试 (Playwright)
```

---

## 3. 四阶创作飞轮流水线 (4-Stage Creative Flywheel)

系统通过统一 CLI 命令和 MCP 工具贯彻超级个体的创作闭环：

```mermaid
flowchart LR
    A["① 抓取 Intake<br/><code>aimake intake</code>"] --> B["② 萃取 Distill<br/><code>aimake distill</code>"]
    B --> C["③ 创作 Create<br/><code>aimake create</code>"]
    C --> D["④ 发布 Publish<br/><code>aimake publish</code>"]

    subgraph Inspection ["全流程进度状态机"]
      E["<code>aimake pipeline</code> / <code>aimake_pipeline_inspect</code>"]
    end
```

1. **Stage ① 抓取 (Intake)**: 抓取外部 URL 或文档，转换为带元数据的标准 Markdown 并持久化至 `sources/`。
2. **Stage ② 萃取 (Distill)**: 提炼形成 ≤3000 Tokens 的结构化知识卡片并生成 `briefs/<slug>.brief.md`。
3. **Stage ③ 创作 (Create)**: 基于选题与模板，人机协作生成声明式故事板文件 `<slug>.deck.md`。
4. **Stage ④ 发布 (Publish)**: 一键向全平台分发（支持 CDP 自动化及离线富文本导出），记录发布日志。

---

## 4. 交付介质渲染管线 (7 Omnichannel Deliverables)

从一份声明式的 `deck.md` 故事板文件，确定性编译为七种专业交付介质：

| 介质格式 | 渲染核心 | 特性与保障 |
| :--- | :--- | :--- |
| **Retina PNG** | Puppeteer Chromium | 2x / 3x 像素密度，支持长图拼合与逐页切图 |
| **微信富文本** | Inline CSS 编译器 | 完全内联样式，兼容微信公众号编辑排版限制 |
| **矢量 PDF** | Chromium Print PDF | 高清矢量文字，支持打印与离线分发 |
| **可编辑 PPTX** | PptxGenJS + Visual IR | 真实的文本框、形状、高分屏 Mermaid 矢量图与色彩变量，支持 PowerPoint/Keynote 二次编辑 |
| **剪映工程** | CapCut Draft Engine | 6 轨白盒化时间轴草稿工程（画面·字幕·人声·BGM），支持无损二次精剪 |
| **60fps MP4** | Remotion + FFmpeg | 逐帧时间线编排，支持本地离线 Edge TTS / Whisper 词级字幕对齐 |
| **免安装沙盒** | Web Playground | 纯前端 WebAssembly/Canvas 模拟，零环境依赖即开即用 |

---

## 5. Local-First 与隐私防线

- **零数据上报**：除用户显式配置的大模型 API Endpoint（如 DeepSeek/OpenAI/Ollama），绝不向任何外部遥测服务器发送请求。
- **本地状态持久化**：所有的草稿、知识库、导出产物均以纯文本 Markdown 和标准媒体格式存储在本地文件系统中。
- **密钥安全防线**：内置 `pnpm audit:secrets`，在提交前全面扫描源码、防止任何密钥与敏感路径泄露。

---

## 6. Local-First 统一工作区拓扑与 .agents 规范

为了解决多工作区切换混乱与跨平台 Agent 协作割裂的问题，Aimake 确立了统一的根目录结构（默认位于 `~/Documents/Aimake/`，可通过 `--workspace` 自定义）：

```
~/Documents/Aimake/
├── .aimake/                      # 【系统状态与运行配置】
│   ├── config.json               # 创作者偏好、默认画幅、选定引擎配置
│   ├── radar-feeds.json          # 订阅源配置 (RSS, Hacker News, 自定义源)
│   ├── queue/                    # 导出渲染与定时抓取任务队列 (支持断点续传)
│   └── cache/                    # 外部依赖与临时快照缓存
│
├── .agents/                      # 【跨 Agent 协作规范 (AI-Native 标准)】
│   ├── skills/                   # 跨平台 Skill 工具包 (aimake-create / cite-verifier / style-guard)
│   ├── prompts/                  # 提示词库 (金句提炼、Bento 结构化拆解)
│   └── rules/                    # 规范 (兼容 Claude Code / Cursor / Codex / OpenCode / AGY)
│
├── wiki/                         # 【超级个体沉淀的知识壁垒 (真实护城河)】
│   ├── token-governance.md       # 本地沉淀的高价值认知笔记
│   ├── inflection.md             # 科技拐点事实库
│   └── index.md                  # 知识路由索引，为 AI 提供精准检索与出处定位
│
├── sources/                      # 【灵感与前沿资讯库 (雷达采集与手动投喂)】
│   ├── gemini-agy-inflection.md   # 最新科技资讯
│   ├── black-friday-2026.md      # 商业/优惠/算力资讯
│   └── karpathy-vibe-coding.md   # 行业一手文章
│
├── projects/                     # 【创作者的多项目作品集 (打破单一 Deck 束缚)】
│   ├── work/                     # 商业提案与工作项目 (支持多版本、多格式)
│   ├── life/                     # 个人生活与复盘记录
│   ├── media/                    # 社交媒体矩阵 (小红书、微信公众号、X)
│   └── tech/                     # 深度技术布道文章与幻灯片
│
└── deliverables/                 # 【全格式交付成品归档】
    ├── xhs-cards/                # 导出的 3:4 小红书超清切片图
    ├── wechat-html/              # 带内联样式的公众号富文本 HTML (含 Mermaid SVG)
    ├── pptx/                     # 可编辑的 Office 演示文稿
    └── clips/                    # 剪映草稿工程与 60fps MP4 口播视频
```

### 跨 Agent 标准互通
在 `~/Documents/Aimake/` 下，任何遵循 `.agents/` 规范的外部 Agent（Claude Code、Cursor Composer、Codex CLI、OpenCode、Google Antigravity）均可无缝读取 Skills 与规则，并通过 CLI 原生执行：
```bash
# 外部 Agent 直接调起 Aimake 渲染引擎
aimake create --from sources/gemini-agy-inflection.md --template apple-bento --ratio 3:4 --out deliverables/xhs-cards/
```

---

## 7. Anti-Hallucination 知识引用与上下文壁垒 (Context Moat)

排版工具易被复制，但超级个体在本地积累的资料与上下文无可替代：
1. **真实来源可追溯 (Grounding & Provenance)**：每一张 Slide 卡片均通过 `cite:` 锚点与 `wiki/` 或 `sources/` 具体行号绑定（如 `wiki/token-governance.md#L34`），前端严谨区分 `已核验`、`待核验` 与 `失效引用`。
2. **知识资产复利**：每次创作完成后，系统支持提取核心论点与数据结构化反哺至 `wiki/`，通过 `index.md` 索引供下一次创作引用，实现个人认知的复利滚雪球。
3. **Mermaid 流程图无损直出**：在微信排版流水线中，通过离线无头或 SVG 转码引擎，将声明式 Mermaid 流程图内联编译为自适应 SVG/Base64 图片，并保留结构化卡片降级兜底，彻底杜绝图表丢失。

