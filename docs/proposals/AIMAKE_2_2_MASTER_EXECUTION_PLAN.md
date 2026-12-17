# Aimake Studio v2.2 主设计、全量巡检、测试与后续执行计划

> 状态：本地已完成核心开发并提交（2026-12-16 终版修订） · 负责人：Chico Gong  
> 仓库：`~/Github/products/aimake-studio`（当前 `2.1.2`，目标 `2.2.0`，本地 `main` 已落地 v2.2 核心提交）  
> 配套仓库：`~/Github/personal/promo-studio`（`v6-calm-byoa` 42.5s 宣传片已渲染并 QA 通过）  
> 标语：**尽管想象，自由创作（Imagine freely. Make it real.）**

---

## 1. 产品北极星与定位

- **核心品类**：**Visual Compiler for BYOA（Bring Your Own Agent）**——面向自带 AI（Claude Code / OpenAI Codex / Grok Build / OpenCode / Antigravity / Gemini CLI 等）的**本地视觉编译器 + 实时监视器**，而非另一个 AI 聊天壳或在线 SaaS PPT 工具。
- **第一原则（Dogfooding First）**：Aimake Studio 首先必须让创作者稳定做出**达到公开发表水准**的多端作品（小红书图文卡、微信公众号富文本、可编辑 PPTX、矢量 PDF、60fps 短视频/剪映工程）。真实自用驱动迭代，真实成品反哺 `aimake.cc` 官网样片库与产品演示片。
- **三大护城河**（模型做不稳、Aimake 必须做到 100% 确定性的事）：
  1. **确定性杂志级排版**：声明式 `.deck.md` + 36 套严格设计系统，改字不跑版、零布局漂移、零空洞 AI 塑料感。
  2. **白盒多格式编译**：一次编辑，原生编译 3x PNG 图组、干净内联 CSS 公众号富文本、可编辑 `.pptx`、矢量 `.pdf`、60fps MP4 及剪映 6 轨可编辑草稿。
  3. **本地资产复利**：`jobs/<id>/` 文件总线 + `.aimake/revisions/` 磁盘快照 + `wiki/` 知识库 + `analytics/metrics.json` 全量留存本机磁盘。
- **战略克制（明确不做）**：不做重型多 Agent 编排平台、不堆 SaaS 仪表盘卡片、不靠臃肿聊天窗与用户已有的主力 AI 抢入口。

---

## 2. 当前进度总盘点（截至 2026-12-16）

### 2.1 已完成并提交到本地主干
1. **桌面端 Calm Optical & MCP 桥接（`aimake-studio`）**
   - 中性光学浅色系、精简顶栏、`⌘⇧K` 内联微调栏、AI 空间脉冲（`.ai-pulse`）与状态栏一键撤回。
   - 导演焦点坐标拾取器（`#btn-director-pick`）及 4 个 MCP 新工具（`aimake_studio_open`、`aimake_deck_inspect`、`aimake_slide_patch`、`aimake_deck_undo`），单测 `tests/mcp-agent-canvas.test.ts` 5/5 通过。
2. **官网 `aimake.cc` 全面升级（4 语种 `zh/en/ja/ko`）**
   - 全站清零 `OpenClaw`，更新为 2026 年底主流 BYOA AI 工具 4 卡网格（**Claude Code** / **OpenAI Codex** / **Grok Build（原 Cursor）** / **OpenCode · Antigravity**）+ MCP/`SKILL.md` 兼容条。
   - `#cli` 升级为 1–2 行高亮槽位配方卡（`<mark class="ai-prompt-slot">`），复制按钮支持剪贴板→对勾平滑切换（`min-width: 112px` 防抖动）、按压反馈与 `@media (hover: hover)` 防粘连；主题切换消除闪烁（`html.theme-switching`）。
   - `/works/<slug>/` 升级为艺术杂志阅读器：顶部 GPU 进度条、键盘翻页（`←/→`、`J/K`、`Esc`）、底部磨砂悬浮条与“一键复制 AI 同款提示词”。
3. **防空洞排版重构与 3 套跨领域标杆作品**
   - 4 套 `xhs-*` 模版全部打通全出血实拍封面；非封面内页从 `justify-content: center` 改为编辑部顶对齐流（`justify-content: flex-start; padding-top: 26px;`），消除上下大片留白。
   - `src/renderer/html-compiler.ts` 富组件（timeline、steps、2 列 Bento grid、table、metrics、pull-quote）全面放大到 `19px–25px` 杂志字阶。
   - 新增并精修 3 套 2026.12 跨领域标杆作品：`craft-economy-2026`、`glowing-robot-skin-2026`、`virgil-turntable-2026`。
4. **可复用内容与增长资产**
   - 杂志封面合成脚本：`scripts/render-magazine-cover.py`
   - 内容生产手册：`docs/editorial/AIMAKE_CONTENT_PLAYBOOK.md`
   - PLG 视频飞轮方案：`docs/proposals/AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md`
5. **新版 42.5 秒宣传片（`promo-studio` `7ea73d0`）**
   - `v6-calm-byoa` 已渲染并 QA 通过（`1920x1080@30fps`、`42.500s`、`-14.9 LUFS`、`0` 黑帧、`10.19 MB`），已暂存至 `dist-cdn/videos/aimake-studio/v6-calm-byoa/promo.mp4`，官网代码已指向该路径。
6. **本地门禁已通过**
   - `pnpm typecheck`（0 错误）、`pnpm build`、`node dist/cli.js site build --out dist-site`（311 HTML、168 sitemap URL、全站 0 处 `OpenClaw`）、`pnpm audit:secrets`（502 文件 0 泄漏）、Chrome 实屏抽检及本地离线预览包（`~/Github/.workdeck/aimake-preview/`）。

### 2.2 现存问题与全量 11 套 `/works/` 作品巡检结果

| 作品 Slug | 当前模版 | 全出血封面 / 配图 | 富组件使用 | 当前状态与问题 |
| :--- | :--- | :--- | :--- | :--- |
| `craft-economy-2026` | `xhs-warm-magazine` | 有 / 有 | `chart`, `grid`, `metrics` | 标杆达标 |
| `glowing-robot-skin-2026` | `xhs-neon-tech` | 有 / 有 | `steps`, `table`, `metrics` | 标杆达标 |
| `virgil-turntable-2026` | `xhs-paper-editorial` | 有 / 有 | `grid`, `timeline`, `metrics` | 标杆达标 |
| `ai-economy-dec-2026` | `ppt-executive-16x9` | **无 / 无** | 仅 `metrics` | **纯字无图，AI PPT 味重** |
| `gpt-62-context` | `ppt-linear-dark` | **无 / 无** | 仅 `metrics` | **纯字无图，AI PPT 味重** |
| `bonsai-27b` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |
| `cygnus-xl` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |
| `genie-4-weather` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |
| `la-marzocco-retro` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |
| `pantone-2027-aqua` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |
| `titlis-tower-2026` | `xhs-warm-magazine` | 有 / 有 | 仅 `metrics` | 模版同质化 + 内页结构单一 |

其他已识别缺口：
- **缺少编译期“稀疏页密度预警”门禁**：目前靠人工抽检，尚未在编译器/校验层自动检测文字过少、无富组件或留白过大的页面。
- **Playwright E2E 断言仍与易变样例文案耦合**：已建 WorkDeck 任务单独解耦，避免每次换样片都打红 CI。
- **尚未上线与未跑宿主机门禁**：`origin/main` 已合入 PR #139（`374f4f4`），本地需 rebase 后推送；`v6-calm-byoa` 尚未推到 `aimake-media` CDN；宿主机 `pnpm test` / `desktop:build` / `test:e2e` 与 Grok Bot 真实用户挑毛病尚未执行。

---

## 3. 分阶段后续执行计划（与 WorkDeck 一一对应）

### Phase 1（P1）· 宿主机门禁验证、v6 CDN 部署与 v2.2 推送上线
> 对应 WorkDeck：P1 `TODO`（验收并推送 v2.2 官网/多模版升级与部署 v6 视频 CDN）

在宿主机终端按顺序执行：
```bash
# 1. 宿主机完整测试、技能审计与桌面端构建
cd /Users/haorangong/Github/products/aimake-studio
pnpm test && pnpm audit:skills && pnpm desktop:build && pnpm test:e2e

# 2. 部署 v6-calm-byoa 视频到 Cloudflare Pages CDN (media.aimake.cc)
npx wrangler pages deploy "/Users/haorangong/Github/personal/promo-studio/dist-cdn" \
  --project-name "aimake-media" --branch="aimake-media"

# 3. 同步远端 PR #139 并推送 aimake-studio 与 promo-studio
cd /Users/haorangong/Github/products/aimake-studio
git pull --rebase origin main && git push origin main

cd /Users/haorangong/Github/personal/promo-studio
git push origin main
```
**Phase 1 验收标准**：
- `aimake.cc` 正常播放 `v6-calm-byoa` 宣传片，4 语种工具卡无 `OpenClaw`，3 套新作品阅读器与复制提示词交互正常。
- 可选正式发版收口：升级 `package.json` 至 `2.2.0` → 本机 Passkey 授权 `npm publish --access public`（`aimake-studio`）→ `pnpm desktop:dmg` 上传 GitHub Release。

---

### Phase 2（P2）· 真实用户模拟挑毛病 + 存量 8 套作品翻新 + 编译期防空洞门禁

#### 2A. Grok Bot 真实用户模拟评审（对应 WorkDeck P2 `TASK`）
> 分工铁律：Gemini 主导全部代码、视觉、内容与修复；Grok Bot 仅扮演**第一次上手的真实创作者/挑剔读者**做黑盒体验挑毛病。

可直接发给 Grok Bot 的评审指令：
> 请扮演第一次访问 `aimake.cc`（或本地预览 `/Users/haorangong/Github/.workdeck/aimake-preview/index.html`）的独立开发者/内容创作者，重点体验：(1) 首页 `v6` 演示片与 4 张 AI 工具搭配卡；(2) `#cli` 配方卡一键复制体验；(3) `craft-economy-2026`、`glowing-robot-skin-2026`、`virgil-turntable-2026` 三个作品页的桌面与手机端阅读节奏。请不要客套，直接列出 Top 5 最影响观感、理解成本或操作顺滑度的真实槽点与具体页面位置。

#### 2B. 存量 8 套作品差异化翻新计划（对应 WorkDeck P2 `TASK`）
目标：消除 2 套纯字 16:9 演示稿的“无图 AI 感”与 6 套 `xhs-warm-magazine` 的模版同质化：

| 作品 Slug | 目标模版 | 改造动作 |
| :--- | :--- | :--- |
| `ai-economy-dec-2026` | `ppt-executive-16x9` | 补全出血数据主图封面 + 柱状图/对比表，压缩纯文字要点 |
| `gpt-62-context` | `ppt-linear-dark` | 补深色技术架构配图 + 上下文窗口对比表/指标卡 |
| `bonsai-27b` | 切至 `xhs-neon-tech` | 端侧量化技术流：加入 `table`（参数/显存对比）+ `steps`（本地跑通步骤） |
| `cygnus-xl` | 切至 `xhs-swiss-grid` | 硬件/参数评测风：加入 `chart` + 2 列 Bento `grid` |
| `genie-4-weather` | 切至 `xhs-neon-tech` | 科学预测风：加入 `timeline`（气象预测演进）+ `table` 精度对比 |
| `la-marzocco-retro` | 保留 `xhs-warm-magazine` | 咖啡工业设计风：补 `timeline`（经典机型演变）+ 2 列工艺 `grid` |
| `pantone-2027-aqua` | 切至 `xhs-paper-editorial` | 色彩趋势编辑部风：补配色应用场景 `grid` + 拉引语 |
| `titlis-tower-2026` | 切至 `xhs-swiss-grid` | 建筑/工程风：补高度/结构 `metrics` + 建造 `steps` |

#### 2C. 编译器“稀疏页版面密度预警”门禁（对应 WorkDeck P2 `TASK`）
- 在 `src/renderer/html-compiler.ts` 或 `aimake lint` / `validate` 中增加非封面页版面密度检查：
  - 当单页正文字符数过低且未包含图片、图表、表格、网格、步骤或时间线等富组件时，输出明确 warning（提示补充单句编辑导语、补充富组件或切换紧凑版式）。
  - 覆盖单元测试，确保后续 AI 批量生成 `.deck.md` 时不再产出“上下大片空白、中间几行字”的稀疏页。

#### 2D. 解耦 Playwright E2E 断言（对应 WorkDeck 既有 P2 `TASK`）
- 将 `tests/e2e/playground-first-use.spec.ts` 中硬编码的过期样例 key、中文标题与固定模板数改为基于目录与 `data-testid` 动态断言。

---

### Phase 3（P2）· 「内容即 Demo」PLG 视频与 `@平台` 增长飞轮
> 对应 WorkDeck：P2 `IDEA`（落地「内容即 Demo」PLG 飞轮）及 `docs/proposals/AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md`

- **标准化周更产线**：使用 `docs/editorial/AIMAKE_CONTENT_PLAYBOOK.md` + `scripts/render-magazine-cover.py`，围绕 AI/设计/建筑/商业/消费科技等跨领域热点持续产出 3:4 杂志图刊与 9:16 竖屏短视频。
- **统一导流闭环**：每期视频片尾、置顶评论与简介统一 `@ Aimake Studio`，并附上对应的 `aimake.cc/works/<slug>/` 作品页链接，让观众一键查看完整图刊并复制同款 AI 提示词复刻。
- **数据回流**：将点击与收藏表现记录到 `analytics/metrics.json`，反哺热门模板与官网首屏样片排序。

---

## 4. 四级验收与回滚原则

1. **Gate 1（本地静态门禁）**：`pnpm typecheck`、`pnpm build`、`pnpm site:build`、`pnpm validate:skill`、`pnpm audit:secrets` 全部 0 错。
2. **Gate 2（宿主机单测与回环）**：`pnpm test`、`pnpm audit:skills` 全绿。
3. **Gate 3（桌面端与 E2E）**：`pnpm desktop:build`、`pnpm test:e2e` 全绿 + Grok Bot 真实用户模拟复核。
4. **Gate 4（回滚预案）**：官网异常用 Vercel 一键回滚；CDN 视频保留历史版本目录（`v5` / `v6` 并存不覆盖）；npm 包 72h 内可发 `2.2.1` 覆盖 `latest`；桌面端保留上一版 GitHub Release 资产。
