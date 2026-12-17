# Aimake Studio 2026：多 Agent 本地总线与三端 UI 重构方案

> 日期：2026-12-16
> 状态：设计定稿，进入分阶段落地

## 1. 产品主旨重申

**抛出一个想法，剩下的交给工坊。**
从抓取全网资料、自动成稿排版、外部 Agent 补图与视觉验收，到多端发布、数据监控与复盘运营，全部在本机完成；每一轮产出的资料、模板与爆款结构持续沉淀进本地知识库。

Aimake Studio 的核心壁垒不是再造一个云端聊天框或弱化版编辑器，而是做 **本地多 Agent 创作操作系统（Local Creative OS）**：
- **对外**：兼容用户本机已有的最强 Agent（Gemini App Task 模式 / 原生生图、Codex / Claude Code / Grok Build、Grok Bot 等），不锁死单一模型。
- **对内**：用确定的渲染引擎（36 套设计系统）与结构化本地目录，把各路 Agent 的能力串成可复现、可回滚、可复利的生产流水线。

---

## 2. 三端职责边界

| 表面 | 唯一职责 | 核心交互 | 坚决砍掉 |
| :--- | :--- | :--- | :--- |
| **官网首页 (`aimake.cc`)** | 3 秒看懂定位与审美 | 模板墙浏览、样稿直达、安装命令 | 营销废话、假数据面板 |
| **网页试用 (`/playground/`)** | 零安装模板体验馆 | 选样稿 / 粘贴想法 → 秒换 36 套模板 → 导出或转本地工坊 | 堆叠 15+ 重复控件、后台式五字段表单默认摊开 |
| **桌面工坊 (`calm-ui`)** | 多 Agent 作品总控台 | 盯 `jobs/<id>/` 流水线、实时大画布热预览、一键交接给外部 Agent | 内置重型聊天框、复杂文本编辑器 |

---

## 3. 网页端 `/playground/` 重构方案（Step 1）

### 3.1 现状诊断
实机检查线上 `https://aimake.cc/playground/` 存在三个核心问题：
1. **三层工具栏严重冗余**：顶部已有黑色 `导出` 按钮，旁边却又平铺 `去套话 / 公众号 / PNG / PDF / 下载 / 全屏`；底部工作栏再次重复 `+ / 复制 / 删除 / 全屏`。
2. **默认形态像后台 CRUD 表单**：首屏即展开左栏 + 中栏五字段表单（章节标签、标题、副标题、正文、图表与引文），最值钱的画布被挤压到右侧一角。
3. **视觉与首页割裂**：首页已升级为画廊白 `#fafaf9` 轻盈极简美学，Playground 仍保留偏重灰边框和拥挤控件的后台感。

### 3.2 重构目标
- **统一画廊白 `#fafaf9` 审美**：极轻边框、克制字号、大画布居中呼吸感。
- **极简顶栏（5 个核心控件）**：
  1. 左侧：抽屉开关 + `Aimake 爱创工坊` 返回首页
  2. 中间：精简视图切换（`预览` 默认大画布居中，`编辑` 展开轻侧栏）
  3. 右侧：**模板**（36 套可视化抽屉） | **比例**（`自动 / 3:4 / 4:5 / 16:9 / 9:16 / 1:1`） | **导出**（单一黑色主按钮，收拢全部交付项：公众号富文本 / 当前页 PNG / 整套 PNG ZIP / 离线 HTML / PDF / `.deck.md`） | **本地工坊**（交接弹窗）
  - 彻底砍掉顶栏平铺的 6 个重复快捷按钮（`去套话 / 公众号 / PNG / PDF / 下载 / 全屏`），保留底层兼容 DOM 或收进导出抽屉与编辑工具栏，确保零功能倒退且无重复。
- **大画布优先（默认进入 `预览` 或 70%+ 画布宽）**：
  - 底部只留一条轻盈的悬浮/底栏胶囊：`< 01 / 04 >`、缩放、单页/平铺切换、全屏；砍掉底部与编辑栏重复的 `+ / 复制 / 删除`。
  - 左侧样稿列表与编辑器收拢为可折叠轻抽屉：支持选 4 篇近期新闻样稿或直接粘贴 Markdown/想法，卡片表单与 Markdown 源码作为抽屉内双标签按需展开。
  - 画布内支持**双击标题/副标题/要点直接就地编辑**，改完即刻同步回原稿。

---

## 4. 多 Agent 协作协议（BYOA 本地总线 · Step 2）

不自建封闭模型网关，而是用**本地文件系统 + 标准 JSON 契约 + Skill/MCP**作为所有外部 Agent 的共享工作台。

### 4.1 统一任务目录 `jobs/<id>/`
```text
jobs/2026-12-16-my-idea/
├── job.json                   # 选题、目标平台、模板、阶段状态、责任分工
├── sources/                   # 联网调研抓取的正文、摘要与引用 URL
├── assets/
│   ├── asset-requests.json    # 排版引擎生成的缺图清单（页码/比例/画面意图/风格）
│   └── cover.png              # Gemini App 等外部 Agent 补齐并回填的图片
├── deck.deck.md               # 结构化原稿
├── out/                       # 确定性渲染产物（PNG / PDF / 公众号 HTML / PPTX）
├── publish/
│   └── handoff.json           # 平台适配好的标题、正文、配图路径（交给 Grok Bot 等）
└── analytics/                 # 发布后 24h / 72h 数据回收，反哺 wiki/playbooks/
```

### 4.2 接入层瘦身（复用现有 16 Skill 宿主 + 8 MCP 宿主）
- 保留 `src/installer/host-installer.ts`（16 个 Skill 宿主）与 `src/workspace/agent-connector.ts`（8 个 MCP 宿主）。
- 将当前 18.5KB 偏命令行手册的 `skills/aimake/SKILL.md` 瘦身，围绕 `jobs/<id>/` 契约明确角色分工：
  - **调研与成稿（Codex / Claude Code / Gemini）**：写 `sources/` 与 `deck.deck.md`。
  - **原生生图与视觉验收（Gemini App Task 模式）**：读 `assets/asset-requests.json`，生成配图写回 `assets/`，验收 `out/` 截图。
  - **构建与发布跑腿（Codex / Grok Bot）**：跑 `aimake render` 导出，按 `publish/handoff.json` 推各平台草稿箱。

### 4.3 最小实验（Experiment 1）
1. 新增 `aimake job init "<idea>"`：初始化 `jobs/<id>/` 目录与 `job.json`。
2. 新增 `aimake job assets <id>`：扫描 `deck.deck.md` 输出 `assets/asset-requests.json`。
3. 新增 `aimake watch <id>`：监听 `deck.deck.md` 与 `assets/` 变动，自动热重渲染。
4. 实机用本机 Gemini App + Aimake CLI 完整跑通一篇真实选题，验收端到端耗时与成片质量。

---

## 5. 桌面端 `calm-ui` 重构（Step 3）

把近 800KB 的重型前端收敛为 **Calm Control Room（冷静总控台）**，仅保留 3 个核心视图：
1. **Inbox（想法与流水线）**：一句话建 Job 或勾选每日雷达选题；状态灯直观展示 `调研 → 缺图 → 成稿 → 渲染 → 待发 → 监控`。
2. **Stage（实时大画布）**：订阅 `aimake watch`，任何外部 Agent 改动原稿或补图，1 秒热刷新；右上角提供**一键交接卡片**（复制/派发给 Gemini / Codex / Grok Bot）。
3. **Ops（发布与数据回流）**：追踪 `publish/handoff.json` 草稿/发布状态，展示 `analytics/` 表现并沉淀至 `wiki/playbooks/`。

---

## 6. 里程碑与验收标准

| 阶段 | 核心交付 | 验收方式 |
| :--- | :--- | :--- |
| **Step 1（网页端重构）** | 重构 `src/site/playground-builder.ts`，画廊白极简 5 控件顶栏 + 默认大画布 + 双击改字 + 收拢导出 | `pnpm typecheck` + `vitest` + `dist-site` 构建 + Chrome 实机截图验收 |
| **Step 2（多 Agent 实验）** | `aimake job init / assets / watch` + 瘦身版 `skills/aimake/SKILL.md` | 本机实测 Gemini App + Aimake CLI 跑通 1 篇完整多图作品 |
| **Step 3（桌面总控台）** | `calm-ui` 精简为 Inbox / Stage / Ops 三视图 + `publish/handoff.json` | 本地启动 Studio 实机演示热刷新与外部 Agent 交接闭环 |
