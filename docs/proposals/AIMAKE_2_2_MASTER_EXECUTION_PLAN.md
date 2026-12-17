# Aimake Studio v2.2 主设计、分工、测试与发布执行方案

> 状态：执行中（v2.2.0 蓝图 · 2026-12-16 修订） · 负责人：Chico Gong  
> 仓库：`~/Github/products/aimake-studio`（当前版本 `2.1.2`，目标发布 `2.2.0`）  
> 标语：**尽管想象，自由创作（Imagine freely. Make it real.）**

---

## 1. 产品北极星与定位

- **核心品类**：**Visual Compiler for BYOA（Bring Your Own Agent）**——面向自带 AI（Claude Code / Cursor / Codex / Gemini CLI / OpenCode / OpenClaw）的**本地视觉编译器 + 实时监视器**，而非另一个 AI 聊天壳或在线 SaaS PPT 工具。
- **第一原则（Dogfooding First）**：Aimake Studio 首先必须让 Chico 本人能稳定做出**达到公开发表水准**的多端作品（小红书图文卡、微信公众号富文本、可编辑 PPTX、矢量 PDF、60fps 短视频/剪映工程）。真实自用驱动迭代，真实成品反哺 `aimake.cc` 官网样片库与产品演示片。
- **三大护城河**（模型做不稳、Aimake 必须做到 100% 确定性的事）：
  1. **确定性杂志级排版**：声明式 `.deck.md` + 36 套严格设计系统，改字不跑版、零布局漂移。
  2. **白盒多格式编译**：一次编辑，原生编译 3x PNG 图组、干净内联 CSS 公众号富文本、可编辑 `.pptx`、矢量 `.pdf`、60fps MP4 及剪映 6 轨可编辑草稿。
  3. **本地资产复利**：`jobs/<id>/` 文件总线 + `.aimake/revisions/` 磁盘快照 + `wiki/` 知识库 + `analytics/metrics.json` 全量留存本机磁盘。
- **战略克制（明确不做）**：不做重型多 Agent 编排平台、不堆 SaaS 仪表盘卡片、不靠臃肿聊天窗与用户已有的主力 AI 抢入口。

---

## 2. 产品形态与三大使用形态

### 2.1 三层产品形态
| 层级 | 载体 | 核心职责 |
| :--- | :--- | :--- |
| **底层引擎** | 本地文件协议 + CLI + MCP Server | `.deck.md` 编译、36 套模板、磁盘快照回滚、多格式导出、MCP 实时操控接口 |
| **主端应用** | 极简本地桌面端（Aimake Studio / `Aimake.app`） | 85%+ 中性光学灰画布、外部 AI 实时监看（脉冲+一键撤回）、`⌘⇧K` 内联精修、焦点坐标拾取 |
| **获客触点** | 官网 `aimake.cc` + Web Playground | 高水准产品演示片、AI 指令一键上手 + AI 工具搭配指南、Dogfooding 样片画廊、零安装试玩 |

### 2.2 三大核心使用形态
1. **形态 A · 外部 AI 主导 + 桌面端实时监看（Live Agent-on-Canvas）**
   - 用户直接给 Claude Code / Cursor / Codex / Gemini CLI / OpenClaw 发自然语言指令 → AI 自动安装/配置并调用 `aimake_studio_open`、`aimake_deck_inspect`、`aimake_slide_patch`、`aimake_deck_undo` → 桌面端自动翻页、播放 1.6s 蓝色边框脉冲并在顶部状态栏提供一键 `撤回`。
2. **形态 B · 桌面端亲自把关 + 精修与多端交付（Calm Studio）**
   - 双击画布文字零漂移微调；按 `⌘⇧K` 呼出画布底部内联 AI 微调栏就地出差异并应用/撤回；点状态栏 `焦点坐标` 拾取归一化 `[x, y]` 镜头锚点；最后一键编译全渠道成品。
3. **形态 C · 本地工作区与内容复利（Local File Bus）**
   - 复杂选题走 `jobs/<date>-<slug>/` 文件总线（`brief.md` → `sources/` → `assets/` → `draft.deck.md` → `renders/` → `publish/handoff.json` → `analytics/metrics.json`），成果与复盘沉淀到 `wiki/` 供下一期复用。

---

## 3. v2.2.0 研发范围与实施节奏（4 条主线，全部由 Gemini 主导落地）

### Track A · Calm Optical 桌面端 UI 精修与焦点联动
- **已完成（提交 `4cd8762`）**：
  - 中性光学浅色系（`#f1f2f3` 舞台 / `#ffffff` 顶栏与侧栏 / `#202124` 正文），保留 `paper` / `dark` / `system` 主题。
  - 精简顶栏右侧（移除冗余 `终端 / ACP` 按钮，收口至 `AI 协作` 浮层与 `⌘\`` / `⌘J` / `⌘K`）。
  - 画布底部 `⌘⇧K` 内联微调栏（`#inline-ai-bar`）、AI 空间脉冲（`.ai-pulse`）与状态栏一键撤回（`#btn-live-sync-undo`）。
  - 导演焦点坐标拾取器（`#btn-director-pick` + `#director-pick-overlay`），点击生成波纹、复制 `focus: [x, y]` 并自动预填 `⌘⇧K`。
- **待落地**：
  - **A1. 焦点坐标写入 `.deck.md` 导演元数据**：让拾取到的 `focus: [x, y]` 可直接写入当前页 `<!-- director: focus=[x,y] zoom=1.35 -->` 注释，供导出 MP4 / `promo-studio` 镜头动效直接消费。
  - **A2. 真机三态视觉精修**：在 `1440×900` 与 `1280×800` 分辨率下实拍 `light` / `paper` / `dark` 三种外观截图，排查顶栏对齐、状态栏换行、内联微调栏遮挡与对比度问题，做到像素级零瑕疵。

### Track B · Live Agent-on-Canvas MCP 真实闭环与文档同步
- **已完成（提交 `4cd8762`）**：
  - `GET /api/health`、`POST /api/stage/focus` 透传 `revisionId` & `source`。
  - 4 个 MCP 新工具：`aimake_studio_open`、`aimake_deck_inspect`、`aimake_slide_patch`、`aimake_deck_undo`，附离线单测 `tests/mcp-agent-canvas.test.ts`。
- **待落地**：
  - **B1. 本地回环真机联调**：在 macOS 本机真实启动 Studio 服务，跑通外部 MCP 客户端连续执行：`open` → `inspect` → `patch(update)` → `patch(insert)` → SSE 接收脉冲与 `revisionId` → `undo` 磁盘回滚。
  - **B2. 插件与文档同步**：更新 `skills/aimake/SKILL.md`、`skills/aimake/references/cli-reference.md` 和 `README*.md` 中的 MCP 工具说明与 `⌘⇧K` 快捷操作指南，并通过 `pnpm validate:skill` & `pnpm plugin:verify`。

### Track C · 官网 `aimake.cc` 升级（复制 AI 指令 + 工具搭配指南 + 重制 42s 演示片）
- **C1. 改版「用 AI 助手直接创作」区块（`src/site/site-builder.ts`，覆盖中/英/日/韩 4 语种）**：
  - **核心交互从「复制命令」升级为「复制指令（Copy Prompt）」**：4 个高频创作场景（一键启动并起稿 / 对话直改画布 / 一稿编译五端交付 / 自动配置 MCP 工作区），用户把指令直接贴进自己的 AI 工具，AI 自动拉起 Aimake、打开画布并执行全流程；底层 CLI 命令退居次级折叠/注释参考。
  - **新增「用什么 AI 工具、搭配 Aimake 做什么最顺手」搭配矩阵**：
    - **Claude Code / Codex**：深度调研 + 端到端起稿 + 自动编译长图文与演示稿（最适合从 0 到 1 出整套成品）。
    - **Cursor / Windsurf / Antigravity**：一边改代码或产品文档，一边在桌面端 `⌘⇧K` 实时精修 `.deck.md` 发布图与技术分享。
    - **Gemini CLI / OpenCode**：多模态素材清洗（网页、PDF、字幕入库 `wiki/`）+ 批量套用 36 套模板生成系列图卡。
    - **OpenClaw / 自动化 Agent**：定时追踪行业热点 → 自动编译草稿到 `jobs/` → 人工把关后多平台分发。
- **C2. 重制官网 42 秒产品演示视频（替换旧版 `v5-light-narrated/promo.mp4`）**：
  - 彻底淘汰旧视频里粗糙的演示素材。
  - 由 Gemini 亲自在 `~/Github/personal/promo-studio` 使用全新 Calm Optical 桌面端实拍 + Track D 高审美标杆作品素材 + 导演运镜（镜头平滑缩放、光标点击、聚光灯高亮、手绘圈注、自动同步微音效）重制 `v6-calm-optical/promo.mp4` 与封面图，上传至 `media.aimake.cc` 并更新 `site-builder.ts`。

### Track D · Dogfooding 标杆实作（首篇自用旗舰作品）
- **目标**：由 Gemini 亲自用 Aimake 完成 1 组**可直接公开发布**的高水准作品，验证端到端体验并同时作为官网新画廊与新 42s 演示片的高颜值素材。
- **默认首期选题**（可随时替换为 Chico 指定选题）：
  - 《为什么 2026 年的 AI 创作工具不该只有聊天框：本地视觉编译器 Aimake 实录》（6–8 页，覆盖痛点对比、架构图解、实拍案例与开源上手）。
- **交付物清单（一稿五出）**：
  1. 小红书 3:4 3x 高清 PNG 图组（零文字溢出、高信息密度杂志感）
  2. 微信公众号富文本 HTML（直接粘贴公众号后台无样式丢失）
  3. 原生可编辑 `.pptx`（Keynote / PowerPoint 打开逐元素可编辑）
  4. 矢量 `.pdf`（文字可选中、排版锐利）
  5. 9:16 竖屏宣传短视频（`promo-studio` 镜头缩放 + 焦点坐标 + 自动微音效）

---

## 4. 团队与 AI 分工原则（Gemini 全权主导，Grok Bot 做真实用户模拟挑毛病）

> **铁律**：所有产品设计、代码实现、UI 精修、官网改版、视频制作、标杆内容创作都由 **Gemini 主动主导并亲自做到最高水准**。不按 Grok Bot 原本的岗位名称分派生产任务；而是把他们当作**真实用户模拟器 & 挑刺测试员**，并在沙箱物理受限的极少数操作上做执行兜底。

| 角色 | 定位 | 具体职责与边界 |
| :--- | :--- | :--- |
| **Gemini（主架构 & 全栈开发 & 视频/视觉主创）** | **核心主导者（做一切）** | 亲自写全部代码（Track A/B/C）、亲自做官网改版、亲自用 `promo-studio` 做 42s 演示视频与 9:16 短片、亲自做 Dogfooding 标杆作品、亲自做视觉 QA 与问题修复 |
| **Grok Bot 军团（真实用户模拟 & 挑刺官）** | **用户模拟 + 挑毛病** | 拿到 Gemini 做好的成品（桌面端、官网新区块、新 42s 视频、标杆图文/PPTX）后，扮演**第一次上手的真实创作者 / 挑剔读者 / 视频观众**去真实试用、挑刺、找丑的地方、找文案迷惑点与操作卡点，输出具体问题清单给 Gemini 修复 |
| **Grok Bot（沙箱受限操作兜底）** | **本机物理受限代跑** | **仅**在 Gemini 沙箱物理无法执行时转交：本机 `127.0.0.1` 回环集成测试（`pnpm test` / `pnpm verify:pr`）、本机 Chromium 视觉 E2E 截图（`pnpm test:e2e`）、`pnpm desktop:build` & `desktop:dmg` 打包、`git push origin main`、GitHub Release 上传 |
| **Chico（产品负责人 & 终审）** | **方向拍板 & 发布放行** | 拍板选题与审美终审、本机 Passkey/2FA 授权 `npm publish`、决定对外发布节奏 |

---

## 5. 四级测试与验收门禁（QA Gates）

发布 `v2.2.0` 前必须 100% 通过以下 4 道门禁，任何一项未过不发布：

### Gate 1 · 静态编译、官网构建、技能与密钥审计（Gemini 本地执行）
```bash
pnpm typecheck
pnpm build
pnpm site:build
pnpm validate:skill
pnpm audit:skills
pnpm audit:secrets
pnpm plugin:verify
```
- 通过标准：全部退出码 `0`，零 TypeScript 错误、零私密信息/内网域名/真实姓名泄露。

### Gate 2 · 全量单元测试与本地回环集成测试（本机执行）
```bash
pnpm test:smoke
pnpm test
```
- 重点覆盖：`tests/mcp-agent-canvas.test.ts`、`tests/mcp-apps-and-native.test.ts`（含 `127.0.0.1` 真实回环通知）、`tests/studio-jobs-room.test.ts`、`tests/studio-workbench.test.ts`、`tests/site-builder*`。
- 通过标准：全部通过，0 failed，0 意外 skip。

### Gate 3 · 桌面端构建、视觉 E2E 与真实用户模拟挑刺（本机 Playwright + Grok Bot 用户模拟）
```bash
pnpm desktop:build
pnpm test:e2e
```
- 目视截图 + 用户模拟验收矩阵（`1440×900` 与 `1280×800`）：
  - [ ] 浅色（Calm Optical `#f1f2f3`）、暖纸（`paper`）、深色（`dark`）三态层次干净无脏灰，顶栏右侧仅保留 `AI 协作` 与 `导出`。
  - [ ] `⌘⇧K` 内联微调栏与 `焦点坐标` 拾取写入 `.deck.md` 全流程流畅不遮挡。
  - [ ] 外部 MCP 修改触发 `.ai-pulse` 蓝色边框脉冲与顶部一键 `撤回`。
  - [ ] 官网「用 AI 助手创作」区块复制指令后直接贴进 AI 工具可顺畅启动，AI 工具搭配推荐清晰易懂。
  - [ ] 新版 42s 演示片素材高审美、节奏紧凑、字幕清晰无遮挡，通过用户模拟挑刺复核。

### Gate 4 · Dogfooding 成品交付验收（真实软件打开验货）
- [ ] PNG 图组：3x 清晰度、中文断行自然、无元素裁切/重叠、无 AI 套话。
- [ ] 公众号 HTML：复制粘贴到公众号编辑器后字体、配色、引用块与列表保持一致。
- [ ] `.pptx`：在 Keynote / PowerPoint 中打开，标题、要点、卡片均可二次选中编辑。
- [ ] `.pdf`：矢量清晰，文字可选中复制。
- [ ] 短视频 MP4（16:9 官网片 + 9:16 社交片）：帧率稳定、字幕在安全区内、运镜聚焦准确、微音效贴合。

---

## 6. 发布流程与回滚预案（Release Runbook · v2.2.0）

1. **版本收口与变更日志**
   - 将 `package.json` 版本号升至 `2.2.0`，补全 `docs/release/` 下的 `v2.2.0` 发布说明。
   - 运行 `pnpm pack:check` 检查 npm tarball 内容，确认无多余临时文件或敏感路径。
2. **新版视频上传 CDN + 推送官网自动部署**
   - 上传重制后的 `v6-calm-optical/promo.mp4`、字幕与封面至 `media.aimake.cc`（Cloudflare Pages）。
   - 本机执行 `git push origin main`，验证 Vercel 自动部署后的 `https://aimake.cc`（新视频、新 AI 指令区、新样片画廊、`/playground/`）全部正常。
3. **npm 公开发布（遵循 unscoped 规范）**
   - 在 Chico 本机终端执行 `npm publish --access public`（包名 `aimake-studio`，个人账号 `gonghaoran`，官方源 `https://registry.npmjs.org/`，浏览器完成 Passkey/2FA 确认）。
   - 验证 `npm view aimake-studio version` 返回 `2.2.0`，且 `npx aimake-studio@2.2.0 --version` 可正常运行。
4. **macOS 桌面端打包与 GitHub Release**
   - 本机执行 `pnpm desktop:dmg` 生成 macOS 安装包，打 tag `v2.2.0` 并发布 GitHub Release 上传 `.dmg` 资产与中英双语更新日志。
5. **应急回滚预案**
   - 官网异常：Vercel 控制台一键回滚至上一个生产部署。
   - npm 包异常：72 小时内发布热修复 `2.2.1` 覆盖 `latest` tag。
   - 桌面端异常：保留上一版 GitHub Release 资产并将 `latest` 指向稳定版。

---

## 7. 执行顺序（立刻启动）

1. **Step 1（Gemini 立刻落地 · Track C1 + A1 + B2 + Gate 1）**：
   - 改版官网 `#cli` 区块为「复制 AI 指令 + AI 工具搭配指南」（4 语种）
   - 补齐 `焦点坐标` 写入 `.deck.md` 导演元数据
   - 同步 `skills/aimake/SKILL.md` 与 CLI 文档，跑通 Gate 1
2. **Step 2（Gemini 亲自打造 · Track D + Track C2）**：
   - 产出高审美 Dogfooding 标杆作品（一稿五出）并接入官网画廊
   - 用全新桌面端界面 + 高审美作品素材在 `promo-studio` 重制 42 秒产品演示视频与封面，替换旧版丑视频
3. **Step 3（本机测试 + Grok Bot 用户模拟挑刺 · Gate 2/3/4）**：
   - 本机跑通全量 loopback 测试、桌面端构建与三态截图
   - 让 Grok Bot 扮演真实用户走查桌面端、官网新指令区、新 42s 视频与五端成品，收集挑刺清单由 Gemini 亲自修完
4. **Step 4（Chico 终审后正式发布 · v2.2.0）**：
   - 升版 `2.2.0`、上传新版视频到 `media.aimake.cc`、推送 `main` 部署官网、npm 发布与 GitHub Release `.dmg` 上线。
