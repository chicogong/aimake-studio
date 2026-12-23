# Aimake Studio v3.0 产品需求单（PRD）与全量 UI/交互设计规格

> 日期：2026-12-20
> 状态：待 Review（审阅通过后直接按里程碑排期进入实现）
> 适用范围：Aimake Studio 桌面端（`calm-ui` → v3 轻量组件化重构）、CLI/MCP 协议、多产品品牌系统、跨平台视频/配音资产沉淀、旗舰模板重构

---

## 1. 产品定位与核心原则

**一句话定位**：面向超级个体与多产品创作者的 **对话式多模态内容与视频总控台**（Local Creative OS）。

**四条不可妥协的设计铁律**：
1. **功能宁少勿乱**：砍掉所有半成品抽屉和重复入口，只保留 **3 个一级视图 + 1 个品牌与设置页**；每个按钮必须有唯一、可预期的点击结果。
2. **零学习成本（对话优先）**：用户不需要学 `.deck.md` 语法、注释标记、模板 ID 或 CLI 参数；通过「中央超级输入框 + 轻量确认卡（Smart Confirm）+ `⌘K` 画布微调」完成全链路创建与修改。
3. **多产品严格隔离**：一人运营多个产品/项目时，个人品牌与各产品 Brand Kit 分层管理，作品、视频、配音、导出预览、发布账号全部按 `productId / projectId / assetId` 强隔离，杜绝串台。
4. **存量视频与配音资产产品化沉淀**：把你在 `promo-studio` 已产出的 **57 条双语宣传/拆解视频 + 36 条高质量配音（WAV）**，以及在 Veo / Sora / Kling / Runway / HeyGen / CosyVoice 等外部平台生成的新视频与配音，统一沉淀为可预览、可试听、可截封面、可换配音/返工、可一键多端发布的一等资产。

---

## 2. 现有高频 Bug 清单（v2.2.x 实机验证，全部纳入 v3 根治）

| 编号 | 严重度 | 实机问题 | 代码根因 | v3.0 根治方案 |
| :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | P0 | 导出「成品预览」跨作品串台（选 Antigravity 却显示另一篇暗色 `slide-03.png`） | `script.ts:1210-1214` 仅在切 `workspaceDir` 时重置预览，切同区作品未清 | 导出状态与预览按 `assetId` 派生，切作品自动重置 |
| **BUG-02** | P0 | `ppt-executive-16x9` 第 3 张 KPI 卡数字 `84.6%` 与副标题挤在同一行未换行 | 模板内联 CSS 缺少数字/标签分块强制换行约束 | 抽取共享 Base Typography CSS，数字/单位/副标题独立块级元素 |
| **BUG-03** | P0 | `xhs-swiss-grid` 4 张 KPI 卡硬塞 3 列网格，第 2 行只剩 1 张卡且右侧空 2/3 | 写死 `3` 列 Grid，未按子项数量自适应 | 共享自适应 Grid 原语：2 项→2 列、3 项→3 列、4 项→2×2 |
| **BUG-04** | P1 | 进入任务总线/灵感雷达/插件/交付/设置时，顶栏依然显示单作品 `编辑/预览/AI协作/导出` | 全局 DOM 壳子靠零散 class 显隐，无路由级 Chrome 隔离 | 路由级布局组件：各视图只渲染自己的顶栏操作 |
| **BUG-05** | P1 | 进入「设置」页左侧边栏塌陷成空白柱；返回按钮存在 4 种不统一模式 | 隐藏侧栏子项未收起容器；各页面各自实现返回逻辑 | 统一壳层布局 + 全应用唯一返回模式 `< 返回资产库` + `Esc` 关浮层 |
| **BUG-06** | P1 | 「源码编辑器」无分屏/无高亮/双滚动条/打开即跳全文最底 | 全屏裸 `<textarea>` 套可滚容器 | 砍掉全屏纯文本弹窗；改为「画布双击改字 + `⌘K` 微调 + 外部编辑器/分屏只读检查」 |
| **BUG-07** | P1 | 右侧 AI 助手抽屉过窄（~200px），快捷胶囊和模型名被截断；默认模型与浮层不一致 | 硬塞 `终端/ACP/助手` 三合一窄抽屉 | 砍掉 200px 窄抽屉，改为「中央超级输入框 + 底部 `⌘K` 悬浮条 + 右上角 BYOA 交接卡」 |
| **BUG-08** | P2 | 灵感雷达「中文优先」排序失效且混入大量数码快讯；侧栏底部条目被裁切；Toast 遮挡工具栏 | 排序逻辑缺陷、固定高度溢出、Toast 定位冲突 | 灵感入口并入对话/资产库且支持订阅源开关；单轴滚动；Toast 固定右下角安全区 |

---

## 3. 存量视频与配音资产沉淀方案（`promo-studio` + 外部 AI 平台）

### 3.1 已盘点的本地高价值存量资产（配套视频目录 `<promo-studio-workspace>`）
- **57 条成品视频**（`promo.registry.tsv` + `dist-cdn/`，含 16:9 横屏 & 9:16 竖屏、中英双语）：
  - **产品宣传片**：`aimake-studio`（V3 / V6 Calm Optical + BYOA）、`workdeck`（V1/V2/V4 开源首发）、`photo-carry`（Mac & iPhone）、`contextland`、`qingyan-vault`（青砚）、`llm-wiki-canvas`
  - **个人品牌名片**：`personal-intro`（Chico Gong 个人介绍 16:9 & 9:16 中英版）
  - **系列技术拆解 / 栏目**：`agent-systems`（图解 Agent 系统）、`explainer-prompt-cache`（EP01）、`explainer-context-memory`（EP02）、`explainer-guardrails`（EP03）、`explainer-eval-pass-k`（EP04）、`grok-bot-team`（EP07/EP08）
- **36 条配音音频**（`inbox-vo/*.wav`）：含中文配音、英文多音色（`orus`、`christopher` 等）、快剪版/标准版。

### 3.2 沉淀为 Aimake v3.0 原生产品能力（3 个直接产出）
1. **一键挂载与扫描（Zero-Copy Importer）**
   - Aimake 内置 `promo-studio` 注册表适配器：配置一次目录后，自动解析 `promo.registry.tsv`、`products/`、`inbox-vo/`、`dist-cdn/`，按 `productSlug` 自动归类到对应产品下，无需复制大文件。
   - 同时支持**拖入/导入外部 AI 平台视频**（Veo / Sora / Kling / Runway / HeyGen / 剪映）与外部配音文件（`.wav` / `.mp3` / `.m4a`）。
2. **「配音与音色库」作为独立可复用资产类型（Audio / Voiceover Asset）**
   - 每条配音沉淀：音频波形试听、时长、语种（ZH/EN）、音色标签（如 `Orus` / `Christopher` / `CosyVoice` / `自录`）、对应口播脚本（`.txt`/`.md`）、关联的视频列表。
   - 支持在视频制作台里直接**切换配音版本**（如中文版 ↔ 英文 `Orus` 版 ↔ 快剪版），或一键派发给 `promo-studio` / `cosyvoice-turbo` 重新合成配音与字幕。
3. **「视频 × 封面 × 多平台文案」同源打包（Video Bundle）**
   - 每条视频自动关联：主视频文件、关键帧截取或模板生成的品牌封面图（16:9 / 9:16）、关联配音轨、字幕文件（`.srt`）、各平台发布文案（X / 小红书 / 公众号 / B站 / YouTube）及发布回执。

---

## 4. 核心数据模型（极简 JSON 契约）

```ts
// 1. 用户个人品牌（全局唯一）
interface CreatorProfile {
  name: string;                  // e.g. "Chico Gong"
  handle: string;                // e.g. "@chicogong"
  avatarPath?: string;
  defaultLocale: 'zh-CN' | 'en';
  socialAccounts: Record<'x' | 'xhs' | 'wechat' | 'youtube' | 'bilibili', string>;
}

// 2. 产品 / 项目品牌套件（可建 N 个）
interface ProductBrand {
  id: string;                    // e.g. "workdeck", "aimake-studio", "personal-ip"
  name: string;                  // e.g. "WorkDeck"
  tagline: string;
  logoLightPath?: string;
  logoDarkPath?: string;
  tokens: {
    primary: string;
    accent: string;
    surface: string;
    fontZh: string;              // e.g. "Noto Sans SC"
    fontEn: string;              // e.g. "Inter"
    fontMono: string;            // e.g. "JetBrains Mono"
  };
  watermarkText: string;         // e.g. "WorkDeck · aimake.cc"
  projects: Array<{ id: string; name: string; status: 'active' | 'archived' }>;
  linkedDirs: {
    repoDir?: string;
    promoDir?: string;           // 挂载 promo-studio/products/<slug>
    jobsDir?: string;
  };
}

// 3. 统一资产项（图文 / 视频 / 配音三合一）
interface StudioAsset {
  id: string;
  kind: 'deck' | 'video' | 'voiceover';
  title: string;
  productId: string;             // 必选：归属产品
  projectId?: string;            // 可选：归属具体项目/版本（如 "v3.0" / "EP08"）
  sourcePlatform: 'aimake' | 'promo-studio' | 'veo' | 'sora' | 'kling' | 'runway' | 'heygen' | 'cosyvoice' | 'local';
  locale: 'zh-CN' | 'en' | 'bilingual';
  aspectRatio?: '16:9' | '9:16' | '3:4' | '4:5' | '1:1';
  durationSec?: number;
  filePath: string;
  coverPath?: string;
  linkedVoiceoverId?: string;    // 视频关联的配音资产
  scriptPath?: string;           // 口播稿/字幕路径
  status: 'draft' | 'review' | 'published';
  publishCopies: Partial<Record<'x' | 'xhs' | 'wechat' | 'youtube' | 'bilibili', { title?: string; body: string; tags?: string[] }>>;
  receipts: Array<{ channel: string; status: 'drafted' | 'published'; url?: string; publishedAt?: string }>;
  updatedAt: string;
}
```

---

## 5. 全量 UI 布局、交互与按钮点击逻辑表

### 5.1 全局壳层（3 视图 + 1 设置）
- **左侧极简导航（固定 200px，永不塌陷）**：
  - 顶部：**产品切换器下拉**（`全部产品` + 已建产品列表 + `+ 新建产品品牌`）
  - 主导航（仅 3 项，严格单选高亮）：
    1. `资产库`（图文 · 视频 · 配音）
    2. `制作台`（当前打开的资产；未打开时置灰或显示最近 1 项）
    3. `发布台`（待发草稿队列 · 已发布与数据回流）
  - 底部固定区（不与上方列表碰撞）：`品牌与设置`（点击进入设置页，左侧导航保持完整可见）

### 5.2 视图一：资产库（Library）+ 对话式发起（Omnibox）
- **顶部「超级对话输入框」（零学习成本核心入口）**：
  - 支持直接输入自然语言或拖入任意 `.mp4 / .wav / .md / URL`。
  - 按钮逻辑：
    - `回车 / 发送` → 触发 **Smart Confirm 确认卡**（展示 AI 推断的：归属产品、项目、形态、模板/配音方案、预估产出），用户点 `开始生成`（或直接回车）才执行；点 `修改参数` 可就地改产品或模板。
    - `+ 导入本地视频 / 配音` → 打开 macOS 原生文件选择器，自动识别时长/画幅并弹窗确认产品与来源平台标签。
    - `同步 promo-studio` → 增量扫描已绑定的 `promo.registry.tsv` 与 `inbox-vo/`，把新视频/配音挂入资产库。
- **筛选条**：形态（`全部` / `图文` / `视频` / `配音`） · 项目/版本 · 语种（`ZH` / `EN`） · 来源平台 · 状态（`草稿` / `待审` / `已发布`）。
- **资产卡片网格**：
  - 图文卡：封面缩略图 + 页数 + 产品色标徽章 + 标题 + 状态点。
  - 视频卡：封面图 + 右下角时长与画幅（`16:9 · 0:42`）+ 左上角来源平台标（`Promo Studio` / `Veo` 等）+ 悬停静音预览播放 + 产品/项目标签。
  - 配音卡：迷你波形条 + 点击直接原位试听/暂停 + 音色/语种/时长标 + 关联视频数。
  - **点击卡片** → 直接进入「制作台」并加载该 `assetId`（同步重置所有局部状态）。

### 5.3 视图二：制作台（Studio，按资产形态自适应）
- **顶栏（严格 3 段，绝不塞杂项）**：
  - 左：`< 返回资产库` + 产品色标徽章 + 可双击重命名的标题
  - 中（仅图文显示）：`画幅切换（3:4 / 4:5 / 16:9）` · `模板切换（8 套旗舰模板）`
  - 右：`在 Finder 中显示` · `去发布`（主按钮）
- **A. 图文制作台**：
  - 主舞台（占 85% 宽）：居中高清大画布，**双击任意标题/正文/指标卡直接就地改字**；底部悬浮极简翻页胶囊（`< 01 / 04 >`、`+ 加页`、`删除本页`、`⌘K AI 微调本页`）。
  - 砍掉 200px 窄聊天栏与全屏源码文本框；需要看源码时提供「在外部编辑器打开」或可拖拽宽度的分屏代码视图（单滚动条 + 高亮）。
- **B. 视频制作台**：
  - 左 70%：原生播放器（空格播/停、左右键逐帧、倍速 `0.5x–2x`、`截取当前帧做封面` 按钮）+ 底部配音轨道条（显示关联的 `.wav`，支持试听与切换同产品下的其他配音版本）。
  - 右 30% 检查器（仅 3 个 Tab）：
    1. `归属与标签`：修改产品、项目/版本、来源平台、语种、状态。
    2. `封面与文案`：选封面（截帧 / 拖图 / 套品牌封面模板）+ X / 小红书 / 公众号 / YouTube 分平台标题与正文（支持点 `AI 一键生成多端文案`）。
    3. `AI 返工`：输入修改意见（如「前 3 秒太慢、换英文 Orus 配音」），一键生成带文件路径的返工指令并派发给 `promo-studio` 或本机 Agent，完成后自动热刷新。
- **C. 配音制作台**：
  - 居中波形播放器 + 语速/音量试听 + 口播文稿对照编辑 + `关联到视频` / `复制为新配音模板` / `在 Finder 中显示`。

### 5.4 视图三：发布台（Publish）
- 左侧：按产品分组的「待发布队列」与「已发布归档」。
- 右侧：分平台预览与一键动作——打通已写好的 `aimake publish` 引擎（X API v2、小红书 Chrome CDP 草稿箱、公众号草稿箱、B站/YouTube 本地打包导出包），底部展示 `aimake analytics` 曝光/点赞/点击回流数据，并支持一键写回 WorkDeck 复盘。

### 5.5 品牌与设置页（Settings）
- 4 个清晰 Tab：`个人品牌` · `产品 Brand Kit 管理` · `本地目录与 promo-studio 挂载` · `AI 引擎与外部 Agent（BYOA 自动探测）`。

---

## 6. 字体、排版与 8 套旗舰模板升级规范（吸收 Claude Skills 精髓）

- **UI 字体与动效标准**（吸收 `emil-design-eng` + `vercel-labs/agent-skills`）：
  - 字体：`-apple-system, BlinkMacSystemFont, "PingFang SC"` + 全局数字 `font-variant-numeric: tabular-nums`。
  - 字阶严格 4 档：`12px` 辅助标 / `13px` 控件 / `15px` 卡片标题 / `20px` 页头。
  - 动效：入场统一 `ease-out`（160–220ms）、退场 `ease-in`（120ms）、微阴影替代死板 1px 灰框、严格尊重 `prefers-reduced-motion`、所有 Toast 固定右下角安全区。
- **作品内容排版底座**（吸收 `typography-skills` + `baoyu-skills` + `Diagram Design`）：
  - 所有模板强制继承 `base-typography.css`：中英混排配对、CJK `line-break: strict`、KPI 数字/副标题强制分块换行、KPI 容器按 2/3/4 项自动切换 2 列/3 列/2×2 网格。
  - 生图遵循 `baoyu-xhs-images` **首图锚定链（Image-1 Anchor Chain）**，确保多页配图风格一致；架构图/流程图优先输出品牌色 HTML/SVG。
- **36 套参差模板 → 收敛为 8 套旗舰模板**（全部自动注入当前产品 Brand Kit）：
  1. 瑞士编辑杂志卡（3:4，小红书主力）
  2. 极客白板架构图（4:5 / 16:9，技术拆解）
  3. 苹果风 Bento 发布会（16:9，产品卖点）
  4. 暗黑剧场产品发布（16:9，开发者/AI 工具）
  5. 欧美创人滑动卡（4:5，X / LinkedIn）
  6. 高密度商业简报 PPT（16:9，可编辑 PPTX）
  7. 暖纸人文长图文（公众号专栏）
  8. 品牌视频统一封面（16:9 & 9:16，专供 AI 视频一键套封面）
- **自动化视觉门禁**（吸收 `webapp-testing` + `pbakaus` Design Vocabulary）：每次改模板自动跑 Playwright 渲染 8 套模板样本并校验：零文字溢出、零 KPI 同行挤压、底部留白合理。

---

## 7. 分期实施需求单与排期（审阅通过后直接开干）

| 里程碑 | 交付内容 | 预计工作量 | 验收标准（含 Computer Use 实机点检） |
| :--- | :--- | :--- | :--- |
| **M1：止血 + 资产模型底座** | 修复现有 6 个 P0/P1 Bug（导出串台、KPI 换行/网格、顶栏/设置页塌陷、雷达排序、编辑器双滚动条）；落地 `CreatorProfile` / `ProductBrand` / `StudioAsset` 本地存储与 `promo-studio` 一键扫描 API（导入 57 视频 + 36 配音） | 2 天 | 现有桌面端零串台/零错位；API 能完整列出 `promo-studio` 全部视频与配音并按产品自动分组 |
| **M2：v3.0 轻量组件化桌面端 MVP** | 新建 Vite + React + TypeScript 桌面前端（替代 1.15 万行字符串拼接）；落地「三视图 + 底部设置 + 顶栏产品切换器 + 资产库（图文/视频/配音三卡）+ 视频播放器/截封面/配音试听/文案编辑 + 图文大画布双击改字与 `⌘K`」 | 4–5 天 | 全应用所有按钮点击逻辑 100% 闭环；打开 Aimake 可直接播 `promo-studio` 视频、试听 `inbox-vo` 配音、拖入外部 AI 视频标注产品与项目 |
| **M3：对话式全链路 + 8 套旗舰模板** | 接入首页超级输入框 + Smart Confirm 确认卡 + BYOA 自动引擎探测；重构 8 套旗舰模板（共享排版底座 + 首图锚定链生图 + SVG 架构图 + 品牌自动注入）+ Playwright 视觉门禁 | 3–4 天 | 一句话从 0 生成带产品品牌的 4 页图文或视频封面+多端文案；8 套模板视觉门禁全绿 |
| **M4：发布台闭环与复盘沉淀** | 桌面端发布台接通 `aimake publish`（X / 小红书 CDP / 公众号草稿 / 本地发布包）与 `aimake analytics` 归因回流，支持把爆款数据与配音/视频配方沉淀回知识库与 WorkDeck | 2–3 天 | 桌面端一键完成「选产品资产 → 推多端草稿 → 回看数据」全闭环 |
