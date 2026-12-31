# 本地创作者控制面与工作区指南（Creator Control Plane）

Aimake Studio `/v3` 采用**「引擎与内容仓库彻底解耦（Local-First & Git-Optional）」**设计：Aimake Studio 是本地创作与分发控制引擎，你的文稿、封面图、发布排期和热度复盘台账全部以纯文本（Markdown + JSONL）保存在你自己的本地文件夹或私有 Git 仓库中，零云端锁定。

## 1. 三层架构与目录约定

| 层级 | 存储位置 | 职责与是否进 Git |
| :--- | :--- | :--- |
| **开源引擎层** | `aimake-studio`（CLI / 本地 Server / macOS 桌面壳） | 中性默认配置（`Creator` / `@creator`），零硬编码个人路径 |
| **工作区层** | `<workspace>/.aimake/workspace.json`、`brand-kit.json` | 品牌规范、约定目录（`sources/`、`wiki/`、`briefs/`、`decks/`、`works/`） |
| **本机全局配置** | `~/.aimake/studio-config.json` | 用户本机挂载的多作品目录 `contentSources[]` 与自定义 `ledgerPath`，永不进仓库 |

### 作品目录解析优先级（六层回退）

`resolveCreatorContentDirs()` 自动合并去重并展开 `~/`：

1. 显式调用参数（API `?dir=` 或 CLI `--dir`）
2. 工作区 `v3-brands.json` 中的 `contentSources[]`
3. 环境变量 `AIMAKE_WORKS_DIR` / `AIMAKE_SOCIAL_WORKS_DIR`（支持逗号或换行分隔多目录）
4. 工作区 `.aimake/workspace.json` 中的 `contentSources[]`
5. 约定目录：当前工作区下的 `works/`、`social-works/`、`jobs/`
6. 本机全局 `~/.aimake/studio-config.json` 中的 `contentSources[]`

发布台账 `ledger.jsonl` 会按上述目录顺序自动发现；全新工作区默认落盘在 `<workspace>/.aimake/ledger.jsonl`。

## 2. 快速开始

### 方式 A：初始化独立 Git 内容仓库（推荐）

```bash
aimake workspace init ~/my-creator-repo --git
aimake studio --workspace ~/my-creator-repo
```

`--git` 会自动：
- 创建标准目录（`sources/`、`wiki/`、`briefs/`、`decks/`、`works/`、`exports/`、`.aimake/`）
- 写入创作者专用 `.gitignore`（跟踪文本、定稿封面与 `works/ledger.jsonl`；自动忽略 `exports/`、`publish-bundles/`、`imports/*.mp4|mov|wav|m4a` 及本机索引缓存）
- 生成可直接通过红线质检（`QA PASS`）的示例作品包 `works/00-hello-aimake/`
- 执行 `git init` 并完成初始提交

### 方式 B：挂载已有内容目录（零迁移）

启动 `aimake studio` 打开 `/v3` 后：
- 空状态页可直接点击**「一键生成示例作品包」**体验全流程，或点击**「绑定本地作品目录」**；
- 在左下角**「品牌与设置」**弹窗中支持多行配置 `contentSources`（macOS 桌面端点击**「＋ 选择本地目录」**直接呼出系统 `NSOpenPanel` 弹窗选择，浏览器端可直接粘贴路径）；
- 若工作区或挂载目录是 Git 仓库，左侧栏底部会自动出现 `git:<branch>` 状态条，有改动时可一键**「保存快照」**生成语义化 commit。

## 3. 作品包格式规范（`works/<slug>/`）

每个选题对应一个独立子目录，推荐结构：

```text
works/
├── ledger.jsonl                 # 追加式发布排期、回执与热度台账
└── 00-hello-aimake/
    ├── POST-PACK.md             # 多平台文案（按二级标题分区）
    ├── 01-cover.svg             # 封面 / 轮播图（支持 png/jpg/webp/gif/svg）
    └── 02-slide.png
```

`POST-PACK.md` 使用二级标题区分平台（自动识别小红书、微信公众号、X/Twitter、即刻、知乎、掘金、Dev.to、B站）：

````markdown
# 作品主标题

## 一、小红书
**标题**：`20字以内小红书标题`
**正文**：正文内容...
**话题标签**：`#效率工具` `#AI工作流`

## 二、微信公众号
**标题**：`公众号标题`
**摘要**：文章摘要
**正文**：正文内容...

## 三、X (Twitter)
```text
English or bilingual post copy...
```
````

## 4. 四大控制面模块

1. **作品预览（Works Preview & Preflight Gate）**：同屏切换多平台真实视觉预览，支持多图轮播条、实时红线质检（禁用词、占位符、小红书 20 字标题上限、缺失配图），未通过红线时复制 BYO-CUA 指令前会二次确认。
2. **发布排期（7 列月历 + BYO-CUA）**：标准周一至周日 7 列月历，点击日期可查看当日全部排期并一键复制当日 CUA 任务清单；海外平台支持 Postiz 自动化，国内平台坚持 Draft-First BYO-CUA 规避风控。
3. **上线时间线（Published Timeline）**：按时间轴聚合 `ledger.jsonl` 中的全部已发布链接与截图，每条回执均支持一键复制 T+24h / T+7d / T+30d 巡检指令。
4. **热度复盘（Decision-First Insights）**：将多平台互动数据归一化为 0–100 Heat Score，识别爆发型与长尾型曲线，输出可执行建议与评论反哺。

## 4.5 V3 审查审批流（Reviewer Mode）

针对「AI 负责批量出稿与修复，人只负责看片、打分、提意见和放行」的高频审片场景，Aimake Studio V3 资产库提供极简审查审批工作台：

![Aimake Studio V3 审查审批模式](../assets/studio-v3-reviewer-mode.jpg)

1. **人机所有权边界**：评分（`rating`）、收藏（`favorite`）与可发布标记（`readyToPublish`）严格归属人工审查，AI 与扫描器永不自动打星或自动勾选发布。
2. **静音视频自动审计**：自动检测视频音轨，缺少有效人声/配音的成片会在卡片与右侧审批栏标红提示 `🔇 静音 · 需配音`，并支持工具栏一键筛选 `🔇 缺配音`。
3. **评论 → AI 优化 → ✓ 打勾闭环**：审查者直接输入修改意见，AI 通过 `GET /api/v3/review-queue` 拉取全部未解决评论（或一键复制给 AI 指令），修复完成后在评论右侧点击 `✓` 标记已解决；工具栏支持 `💬 待改` 筛选。
4. **键盘极速审片与播放优化**：支持 `←`/`→` 切作品、`1`–`5`/`0` 评分、`L` 收藏、`P` 可发布、`C` 聚焦评论、`R` 触发重做、`Space` 播放/暂停、`F` 全屏；视频流启用 `Cache-Control` + `ETag` 与下一条预加载，彻底消除切换卡顿。
5. **可拖拽双侧栏与协议深链**：左右侧栏支持拖拽调宽或折叠以获得沉浸式画布；支持 `aimake://` 协议深链直达指定作品与模块。

## 5. 桌面端与网页端边界

- **macOS 桌面端（`desktop/macos/AimakeApp.swift`）**：原生 Swift WKWebView + Sparkle 自动更新，体积极小；启动时自动拉起本地 `127.0.0.1` 引擎，并通过 `window.__aimakeInvokeNative("pickFolder")` 提供原生文件夹选择与 Finder 联动。
- **本地 Web 端（`127.0.0.1/v3`）**：与桌面端共享同一套界面，支持并发单飞缓存（Singleflight + TTL）、`ledger.jsonl` mtime 缓存及媒体 ETag `304 Not Modified`。
- **公网官网（`aimake.cc`）**：仅提供模板展示、文档与下载分发，绝不上传或托管你的本地草稿与台账。

## 6. 常用 CLI 命令速查

```bash
# 初始化带 Git 与示例作品包的创作者工作区
aimake workspace init ~/my-creator-repo --git

# 扫描作品包与发布前红线状态（单篇 10 平台发布前检查可用 aimake pack lint）
aimake cua list --dir ~/my-creator-repo/works
aimake pack lint ~/my-creator-repo/works/00-hello-aimake

# 生成 BYO-CUA 发布指令
aimake cua prompt 00-hello-aimake --platform xhs --dir ~/my-creator-repo/works

# 记录排期、发布回执与热度指标（海外平台 Postiz 排期可用 aimake postiz plan <workId> --platform x --mode schedule --date <iso>）
aimake receipt record 00-hello-aimake --platform xhs --status scheduled --scheduled-at 2026-12-25T19:00:00+08:00
aimake receipt record 00-hello-aimake --platform xhs --url <post_url>
aimake metrics record 00-hello-aimake --platform xhs --window T+24h --views 1200 --likes 88 --saves 42

# 输出热度复盘报告
aimake insights report --dir ~/my-creator-repo/works
```
