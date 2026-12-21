# Aimake Studio v3.0 顶层战略、用户习惯洞察与开源组件复用调研

> 日期：2026-12-20
> 配套文档：`docs/proposals/2026-12-20-aimake-v3-prd-and-design-spec.md`
> 定位：作为 Aimake Studio 下一代（v3.0）从规划层立项的顶层战略与技术选型依据。

---

## 1. 产品主旨、核心价值与战略定位

### 1.1 一句话主旨
**把硬核产品，用对话编译成有艺术气息的宣发作品，并体面地发向全世界。**

### 1.2 核心价值主张（为什么非做不可）
- **时代转移**：AI 时代「造产品（Builder）」成本断崖式下降，真正的稀缺变成「让别人 3 秒看懂、觉得高级、愿意传播和试用（Seller）」。
- **解决三大死穴**：
  1. **审美门槛**：开发者随手截的图和写的文案像说明书，缺少杂志级排版、统一品牌感与电影级镜头节奏。
  2. **工具碎片化**：生图、视频、配音、封面、排版、多端发布分散在 5–6 个工具里，每次宣发消耗半天，导致 90% 的更新根本没发出去。
  3. **资产流失与断链**：视频、配音、封面、多端文案和发布数据散落各处，无法按产品/项目沉淀复用，也无法形成数据复盘闭环。

### 1.3 产品战略（双引擎闭环 + PLG 飞轮）
- **矩阵分工**：`WorkDeck (#1 Builder Hub)` 负责造产品；`Aimake Studio (#2 Seller Engine)` 负责把刚做完的产品/功能放大成高审美视频、卡片、配图与多平台内容，并把 T+7d 发布数据回流给 WorkDeck 指导下一轮迭代。
- **增长飞轮（Dogfooding First）**：创始人自己每周为 WorkDeck、CosyVoice、PhotoCarry、个人博客产出 1–2 次艺术感宣传片与图文组，每条爆款内容本身就是 Aimake 的活广告。
- **商业化分层**：
  - **Open-Core 免费层**：本地资产库（图文/视频/配音）、多产品 Brand Kit、基础对话创建、BYOA（接本机 Claude Code / Gemini / Codex）、基础旗舰模板与本地导出。
  - **Pro 付费层**：出版级高审美旗舰模板库、电影级视频/配音配方工作流、多端自动草稿发布与跨平台归因复盘。
- **唯一功能准入红线**：
  > “这个功能，能不能让独立开发者在 5 分钟内，为刚做完的产品产出一条更有艺术气息、更让人想转发的宣传视频或卡片，并顺利发出去？”——能就做透，不能就砍掉。

---

## 2. 目标用户（独立开发者 / 超级个体 / 技术创作者）真实使用习惯洞察

1. **「黄金 10 分钟」窗口效应**：创作者最想宣发的时刻，是刚修完一个亮眼功能、刚跑通一个 Demo 的那 10 分钟。只要工具需要“先建项目、再挑 36 个模板、再手写 Markdown 注释、再切软件做封面和字幕”，就会直接放弃。
2. **Visual-First（视觉优先）已成为 2026 Build in Public 标配**：纯文字动态在 X / 小红书 / 公众号几乎没有自然流量，能跑出来的技术动态几乎都带「杂志级对比卡 / 架构图 / 30–45 秒演示视频」。
3. **排斥“AI 味空话”，极度看重产品真实上下文**：通用 AI 写手之所以被嫌弃，是因为脱离代码库与真实截图；贴着本地仓库、产品 Brand Kit、真实配音与录屏生成的“工程师级叙事”，才既有专业度又有艺术感。
4. **多产品并行是常态**：超级个体往往同时维护 2–5 个产品 + 1 个个人 IP，习惯按「产品 → 版本/项目」心智整理素材，而不是按“文件类型”堆成一锅粥。
5. **宁要“对话生成 + 局部微调”，不要“从零拖拽排版”**：习惯像跟设计总监说话一样提需求（一句话出初稿 → Smart Confirm 确认 → 画布双击改字 / `⌘K` 提修改意见 → 一键发布）。

---

## 3. 开源组件复用调研矩阵（坚决不重复造轮子）

| 模块层 | 业界成熟开源方案 | 协议与特点 | Aimake v3.0 选型决策与改造点 |
| :--- | :--- | :--- | :--- |
| **桌面 UI 组件与命令面板** | **`shadcn/ui`（Radix / Base UI）+ `cmdk` + Tailwind CSS + Lucide** | MIT；无障碍、焦点态、键盘导航、`Esc` 关浮层开箱即用 | **直接采用**，彻底替代 1.15 万行 `calm-ui` 字符串拼接；配合 `emil-design-eng` 与 `vercel-labs/agent-skills` 规范微交互、微阴影和 `tabular-nums` 等宽数字 |
| **配音波形与全局音频试听** | **`WaveSurfer.js`**（配合 React 封装如 `wavesurfer-react-player`） | BSD-3 / MIT；支持服务端预计算峰值（pre-computed peaks）、`IntersectionObserver` 懒加载、全局单音频 Context、音量渐入与持久化 | **直接采用**，承接 `promo-studio/inbox-vo/` 的 36 条配音与后续 CosyVoice 产出，列表页原位点播零卡顿 |
| **视频播放与关键帧截封面** | **原生 `<video>` + 轻量 React 控件壳 + 本地 `ffmpeg`** | 零额外重型依赖；支持倍速 `0.5x–2x`、快捷键播停/逐帧、`ffmpeg` 毫秒级精准抽帧 | **直接采用**，拒绝塞进重型网页视频剪辑器；把省下来的复杂度投入到「截封面 + 套品牌封面模板 + 换配音 + 多端文案」 |
| **卡片/封面渲染引擎** | **主引擎：HTML/CSS + Playwright（2x Retina）**<br>**快出图候选：`vercel/satori` 或 `kane50613/takumi`** | Playwright 完整支持复杂 CJK 排版与 Grid；`takumi`（Rust 无浏览器渲染 JSX/HTML→PNG/SVG/PDF）与 `satori` 毫秒级轻量出图 | **双轨制**：复杂杂志卡/PPT 用 Playwright + 共享 `base-typography.css` 保证出版级精度；视频封面/缩略图/列表预览可按需引入 `takumi` 或 `satori` 提速 |
| **视频合成与导演动画** | **自有 `promo-studio`（导演镜头/光标/聚光灯/微音效）** + 借鉴 `Remotion` 镜头配方 Skill（`Vincentwei1021`）与 `HeyGen` HTML Video Skill | 完全可控、已沉淀 57 条双语成品 | **零拷贝挂载为 Aimake 原生视频引擎**：Aimake 管资产、审片、配音与返工指令，`promo-studio` 专注渲染出片 |
| **AI 卡片/生图/架构图方法论** | **`baoyu-skills`**（首图锚定链 + Smart Confirm）、**`typography-skills`**（21 项 CJK/微排版审计）、**`Diagram Design`**（品牌色 SVG 架构图）、**`nano-banana`**（多参考图生图） | Agent Skills 标准（Markdown + 脚本），零锁死 | **内化为 Aimake v3 引擎规范与 8 套旗舰模板底座**，并接入 Playwright 自动视觉质检门禁 |
| **多平台发布与排期** | 调研对比：**`Postiz`**（41k+ Stars，AGPL-3.0，重 Postgres/Redis/Temporal，自带 MCP）、**`Mixpost Lite`**（MIT，PHP/Laravel）、**`Shoutrrr`**（Apache-2.0） | Postiz 海外渠道最全但部署重且有 AGPL 传染风险；国内小红书/公众号几乎无现成海外开源覆盖 | **坚持自研轻量本地发布器**（复用已写好的 X API v2 + 小红书本地 Chrome CDP 草稿 + 公众号草稿 + 本地发布包），同时把 Postiz MCP 列为**可选外部扩展接口** |
| **本地存储与热刷新** | **SQLite + 本地目录 JSON 契约 + `chokidar`** | 零云端依赖、Git 友好、外部 Agent 改文件 1 秒热刷新 | **直接采用**：`brands.json` / `assets.sqlite` + 文件系统真源，保障 BYOA 多 Agent 协作无锁冲突 |

---

## 4. 下一步执行路径（从规划层切入落地）

1. **规划冻结**：以本战略文档 + `2026-12-20-aimake-v3-prd-and-design-spec.md` 作为 v3.0 唯一事实源（SSOT）。
2. **M1 止血与资产挂载（2 天）**：先修掉现版本 6 个最痛 Bug + 落地多产品 Brand Kit 与 `promo-studio`（57 视频 + 36 配音）零拷贝扫描 API。
3. **M2–M4 迭代演进（2–3 周）**：依次交付组件化三视图 MVP（`shadcn/ui` + `WaveSurfer.js` + 视频/图文制作台）→ 对话全链路与 8 套旗舰模板 → 发布台与数据归因闭环。
