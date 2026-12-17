# Aimake Studio v2.2 主设计、分工、测试与发布执行方案

> 状态：已立项（v2.2.0 执行蓝图） · 日期：2026-12-16 · 负责人：Chico Gong  
> 仓库：`/Users/haorangong/Github/products/aimake-studio`（当前版本 `2.1.2`，目标发布 `2.2.0`）  
> 标语：**尽管想象，自由创作（Imagine freely. Make it real.）**

---

## 1. 产品北极星与定位

- **核心品类**：**Visual Compiler for BYOA（Bring Your Own Agent）**——面向自带 AI（Claude Code / Cursor / Codex / Gemini / OpenCode）的**本地视觉编译器 + 实时监视器**，而非另一个 AI 聊天壳或在线 SaaS PPT 工具。
- **第一原则（Dogfooding First）**：Aimake Studio 首先必须让 Chico 本人能稳定做出**达到公开发表水准**的多端作品（小红书图文卡、微信公众号富文本、可编辑 PPTX、矢量 PDF、60fps 短视频/剪映工程）。真实自用驱动迭代，真实成品反哺 `aimake.cc` 官网样片库。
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
| **获客触点** | 官网 `aimake.cc` + Web Playground | 高质量 Dogfooding 样片画廊、模板预览墙、零安装试玩、一行 CLI/MCP 上手 |

### 2.2 三大核心使用形态
1. **形态 A · 外部 AI 主导 + 桌面端实时监看（Live Agent-on-Canvas）**
   - 用户在 Claude Code / Cursor / Codex / OpenCode 中自然对话 → AI 调用 `aimake_studio_open`、`aimake_deck_inspect`、`aimake_slide_patch`、`aimake_deck_undo` → 桌面端自动翻页、播放 1.6s 蓝色边框脉冲并在顶部状态栏提供一键 `撤回`。
2. **形态 B · 桌面端亲自把关 + 精修与多端交付（Calm Studio）**
   - 双击画布文字零漂移微调；按 `⌘⇧K` 呼出画布底部内联 AI 微调栏就地出差异并应用/撤回；点状态栏 `焦点坐标` 拾取归一化 `[x, y]` 镜头锚点；最后一键编译全渠道成品。
3. **形态 C · 多 Agent 流水线与内容复利（Local File Bus）**
   - 复杂选题走 `jobs/<date>-<slug>/` 文件总线（`brief.md` → `sources/` → `assets/` → `draft.deck.md` → `renders/` → `publish/handoff.json` → `analytics/metrics.json`），成果与复盘沉淀到 `wiki/` 供下一期复用。

---

## 3. v2.2.0 研发范围与实施节奏（3 条并行轨道）

### Track A · Calm Optical 桌面端 UI 精修与焦点联动
- **已完成（提交 `4cd8762`）**：
  - 中性光学浅色系（`#f1f2f3` 舞台 / `#ffffff` 顶栏与侧栏 / `#202124` 正文），保留 `paper` / `dark` / `system` 主题。
  - 精简顶栏右侧（移除冗余 `终端 / ACP` 按钮，收口至 `AI 协作` 浮层与 `⌘\`` / `⌘J` / `⌘K`）。
  - 画布底部 `⌘⇧K` 内联微调栏（`#inline-ai-bar`）、AI 空间脉冲（`.ai-pulse`）与状态栏一键撤回（`#btn-live-sync-undo`）。
  - 导演焦点坐标拾取器（`#btn-director-pick` + `#director-pick-overlay`），点击生成波纹、复制 `focus: [x, y]` 并自动预填 `⌘⇧K`。
- **下一步待办（Phase 1）**：
  - **A1. 焦点坐标写入 `.deck.md` 导演元数据**：让拾取到的 `focus: [x, y]` 可直接写入当前页 `<!-- director: focus=[x,y] zoom=1.35 -->` 注释，供导出 MP4 / `promo-studio` 镜头动效直接消费。
  - **A2. 真机三态视觉精修**：在 `1440×900` 与 `1280×800` 分辨率下实拍 `light` / `paper` / `dark` 三种外观截图，排查顶栏对齐、状态栏换行、内联微调栏遮挡与对比度问题，做到像素级零瑕疵。

### Track B · Live Agent-on-Canvas MCP 真实闭环验证
- **已完成（提交 `4cd8762`）**：
  - `GET /api/health`、`POST /api/stage/focus` 透传 `revisionId` & `source`。
  - 4 个 MCP 新工具：`aimake_studio_open`、`aimake_deck_inspect`、`aimake_slide_patch`、`aimake_deck_undo`，附离线单测 `tests/mcp-agent-canvas.test.ts`。
- **下一步待办（Phase 1）**：
  - **B1. 本地回环真机联调**：在 macOS 本机真实启动 Studio 服务，跑通外部 MCP 客户端（或 `scripts/verify-mcp-live.mjs`）连续执行：`open` → `inspect` → `patch(update)` → `patch(insert)` → SSE 接收脉冲与 `revisionId` → `undo` 磁盘回滚。
  - **B2. 插件与文档同步**：更新 `skills/aimake/SKILL.md`、`skills/aimake/references/cli-reference.md` 和 `README*.md` 中的 MCP 工具说明与 `⌘⇧K` 快捷操作指南，并通过 `pnpm validate:skill` & `pnpm plugin:verify`。

### Track C · Dogfooding 标杆实作（首篇自用旗舰作品）
- **目标**：用 Aimake 自己完成 1 组**可直接公开发布**的高水准作品，验证端到端体验并替换官网旧样片。
- **推荐首期选题**（可随时替换为 Chico 指定选题）：
  - 《为什么 2026 年的 AI 创作工具不该只有聊天框：本地视觉编译器 Aimake 实录》（6–8 页，覆盖痛点对比、架构图解、实拍案例与开源上手）。
- **交付物清单（一稿五出）**：
  1. 小红书 3:4 3x 高清 PNG 图组（零文字溢出、高信息密度杂志感）
  2. 微信公众号富文本 HTML（直接粘贴公众号后台无样式丢失）
  3. 原生可编辑 `.pptx`（Keynote / PowerPoint 打开逐元素可编辑）
  4. 矢量 `.pdf`（文字可选中、排版锐利）
  5. 9:16 竖屏宣传短视频（复用 `promo-studio` 镜头缩放 + 焦点坐标 + 自动微音效）
- **官网反哺**：将通过验收的成品预览图接入 `aimake.cc` 首页画廊与示例库。

---

## 4. 团队与 AI 分工矩阵

| 角色 | 职责范围 | 产出物 / 责任边界 |
| :--- | :--- | :--- |
| **Gemini（主架构 & 主程 & 审美把关）** | 产品与架构设计、核心代码实现（Track A/B）、Dogfooding 标杆稿件与视觉设计（Track C）、文档与测试编写、视觉 QA 审查 | 对架构一致性、代码质量、视觉审美与最终验收标准负总责 |
| **Grok Bot · 小杰（全栈开发辅助）** | 沙盒外本机执行：全量回环测试（`pnpm test` / `pnpm verify:pr` / `pnpm test:e2e`）、`pnpm desktop:build` & `desktop:dmg` 打包、`git push`、GitHub Release 创建 | 仅处理本机网络/回环/打包/推送类支持任务，不私自改写核心设计 |
| **Grok Bot · 小芝（内容运营辅助）** | 站在小红书/公众号读者视角，对 Gemini 产出的 Dogfooding 成品做标题吸引力、节奏与转化点评审 | 提供评审意见清单，不直接交付粗糙视觉稿 |
| **Grok Bot · 小雨（视频剪辑辅助）** | 对 `promo-studio` 渲染出的宣传短视频做镜头节奏、字幕安全区与音效同步复核 | 提供时间轴微调建议 |
| **Chico（产品负责人 & 终审）** | 拍板 Dogfooding 选题、目视终审桌面端 UI 与标杆成品、本机 Passkey/2FA 授权 `npm publish`、决定对外发布节奏 | 拥有所有对外发布与商业决策最终拍板权 |

---

## 5. 四级测试与验收门禁（QA Gates）

发布 `v2.2.0` 前必须 100% 通过以下 4 道门禁，任何一项未过不发布：

### Gate 1 · 静态编译、技能与密钥审计（自动化）
```bash
pnpm typecheck
pnpm build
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
- 重点覆盖：`tests/mcp-agent-canvas.test.ts`、`tests/mcp-apps-and-native.test.ts`（含 `127.0.0.1` 真实回环通知）、`tests/studio-jobs-room.test.ts`（含 `/api/jobs*` HTTP 集成）、`tests/studio-workbench.test.ts`、`tests/studio-proposal-and-draft.test.ts`。
- 通过标准：全部通过，0 failed，0 意外 skip。

### Gate 3 · 桌面端构建与视觉 E2E 验收（本机 Playwright + 目视）
```bash
pnpm site:build
pnpm desktop:build
pnpm test:e2e
```
- 目视截图验收矩阵（`1440×900` 与 `1280×800`）：
  - [ ] 浅色（Calm Optical `#f1f2f3`）、暖纸（`paper`）、深色（`dark`）三态顶栏/侧栏/画布层次干净无脏灰。
  - [ ] 顶栏右侧仅保留 `AI 协作` 与 `导出`，无重复按钮；`⌘\`` / `⌘J` / `⌘K` 均可正常呼出对应面板。
  - [ ] `⌘⇧K` 内联微调栏浮在画布底部，生成提案 → 应用 → 撤回全流程无报错、不遮挡关键操作。
  - [ ] `焦点坐标` 拾取模式点击画布可见蓝色波纹、剪贴板写入 `focus: [x, y]` 并自动带入 `⌘⇧K`。
  - [ ] 外部 MCP 修改触发 `.ai-pulse` 蓝色边框脉冲与顶部一键 `撤回`。

### Gate 4 · Dogfooding 成品交付验收（真实软件打开验货）
- [ ] PNG 图组：3x 清晰度、中文断行自然、无元素裁切/重叠、无 AI 套话。
- [ ] 公众号 HTML：复制粘贴到公众号编辑器后字体、配色、引用块与列表保持一致。
- [ ] `.pptx`：在 Keynote / PowerPoint 中打开，标题、要点、卡片均可二次选中编辑。
- [ ] `.pdf`：矢量清晰，文字可选中复制。
- [ ] 短视频 MP4：帧率稳定、字幕在安全区内、镜头缩放聚焦准确。

---

## 6. 发布流程与回滚预案（Release Runbook · v2.2.0）

1. **版本收口与变更日志**
   - 将 `package.json` 版本号升至 `2.2.0`，补全 `docs/release/` 下的 `v2.2.0` 发布说明。
   - 运行 `pnpm pack:check` 检查 npm tarball 内容，确认无多余临时文件或敏感路径。
2. **代码推送与官网自动部署**
   - 本机执行 `git push origin main`（含本地已积压提交）。
   - 验证 Vercel 自动部署后的 `https://aimake.cc` 首页画廊与 `/playground/` 正常访问、无控制台报错。
3. **npm 公开发布（遵循 unscoped 规范）**
   - 在 Chico 本机终端执行 `npm publish --access public`（包名 `aimake-studio`，个人账号 `gonghaoran`，官方源 `https://registry.npmjs.org/`，浏览器完成 Passkey/2FA 确认）。
   - 验证 `npm view aimake-studio version` 返回 `2.2.0`，且 `npx aimake-studio@2.2.0 --version` 可正常运行。
4. **macOS 桌面端打包与 GitHub Release**
   - 本机执行 `pnpm desktop:dmg` 生成签名/校验完备的 macOS 安装包。
   - 创建 Git tag `v2.2.0` 并发布 GitHub Release，上传 `.dmg` 资产与中英双语更新日志。
5. **应急回滚预案**
   - 官网异常：Vercel 控制台一键回滚至上一个生产部署。
   - npm 包异常：72 小时内如发现阻断级 Bug，发布热修复 `2.2.1` 覆盖 `latest` tag（不直接 unpublish 以免破坏依赖）。
   - 桌面端异常：保留上一版 GitHub Release 资产并将 `latest` 指向稳定版。

---

## 7. 执行顺序（立刻启动）

1. **Step 1（马上动手 · Track A1 + B2）**：补齐 `焦点坐标` 写入 `.deck.md` 导演元数据 + 更新 `skills/aimake/SKILL.md` / CLI 参考文档并跑完 Gate 1。
2. **Step 2（本机联动 · Track B1 + Gate 2/3）**：交由小杰（或本机终端）跑完 `pnpm test`、`pnpm desktop:build`、`pnpm test:e2e` 并回传桌面端 3 态截图，Gemini 目视审查并收口所有细节问题。
3. **Step 3（标杆实作 · Track C + Gate 4）**：用真实选题跑通「外部 AI 起稿 → 桌面端 `⌘⇧K` 精修 → 五端交付」，小芝/小雨辅助挑刺评审，Chico 终审定稿并更新 `aimake.cc` 样片。
4. **Step 4（正式发布 · v2.2.0）**：升级版本号、推送 `main` 部署官网、Chico 授权发布 `aimake-studio@2.2.0` 到 npm、打包 `.dmg` 发布 GitHub Release。
