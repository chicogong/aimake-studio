# Aimake Studio「内容即演示 · @平台串联」PLG 增长飞轮方案

> 日期：2026-12-16 ｜ 适用版本：Aimake Studio `v2.2+`
> 核心命题：以后每一条高质量视频与图文都在自然 `@Aimake Studio`——把「做内容」和「推产品」合成同一件事，让观众因为审美和干货停下来，因为「怎么做出这么好看的」主动去用 Aimake。

---

## 1. 为什么「做视频 @ 平台」是 Aimake 最强的增长飞轮？

绝大多数 AI 工具做宣传会掉进两个割裂的坑：
- **纯产品广告片**：用户一眼识别成软广，完播率低、没人收藏，更不会去装工具。
- **纯热点干货号**：播放和点赞高，但观众不知道作品怎么来的，流量和产品零转化。

**「内容即演示（Content-as-Demo）」彻底打通这两端**：
1. **90% 真实价值**：输出跨领域（建筑、工业设计、机器人材料、消费文化、科技经济、航天）的杂志级图卡与 45–60s 高密短视频，只靠审美与信息密度赢得自然流量和收藏。
2. **10% 自然串联**：画面中顺带闪过 2 秒 Aimake 画布编译/AI 改稿瞬间，尾帧带克制的「徕卡式」杂志角标（`Made with Aimake.cc · #xhs-warm-magazine`），正文与置顶评论自然 `@Aimake Studio`。
3. **零摩擦承接**：观众被审美钩住 → 点进 `@Aimake Studio` 或 `aimake.cc/works/<slug>/` → 一键 **「复制 AI 同款指令」** → 粘贴到自己的 Claude Code / Codex / Cursor / Gemini CLI / OpenClaw → 自动拉起 Aimake 做出属于自己的同款作品。

这完美契合 **Dogfooding First + 一人公司精力模型**：无需额外精力硬写营销软文，**每一条你本来就要发的优质内容，都是 Aimake 最有说服力的活广告**。

---

## 2. 端到端 4 步闭环架构

```
公域高审美内容（小红书 / B站 / 抖音 / X / 公众号）
   │  正文 & 置顶评论 @Aimake Studio + 尾帧同款模板号
   ▼
官方承接页（aimake.cc/works/<slug>/ + 官方号主页）
   │  展示本期成品 + 一键「复制 AI 同款指令」
   ▼
用户本机 BYOA 工具（Claude Code / Codex / Cursor / Gemini CLI / OpenClaw）
   │  粘贴指令 → 自动配置并启动 Aimake Studio → 套用同款模板生成用户自己的作品
   ▼
用户发布自己的作品（默认带克制杂志角标或 @Aimake） → 反哺公域新流量
```

---

## 3. 四个立即可落地的串联改造

### 改造 A：官网 `/works/<slug>/` 作品页升级为「一键做同款」转化页
目前 `aimake.cc` 已经为每期精选作品自动生成独立页面（`/works/<slug>/`），只需在作品页顶部增加 **「复制 AI 同款指令」** 模块：
- 自动拼入当前作品的 `template`（如 `xhs-warm-magazine`）、`aspect`（如 `3:4`）与 4 页结构大纲：
  > 「使用 Aimake Studio 的 `xhs-warm-magazine`（3:4）模板，按『封面摄影钩子 → 3 条核查事实 → 跨界趋势 → 一句话手记』的 4 页结构，帮我把【替换成你的主题】编译成同款杂志图卡并打开实时画布。」
- 旁配次级按钮「在浏览器 Playground 试玩同款」。

### 改造 B：`aimake publish` 自动输出带 `@Aimake` 联动的发布包
执行 `aimake publish <deck.md> -t all` 时，自动生成四平台配套文案包（`publish/social-copy.md`）：
- **正文**：克制、去营销腔，重点讲内容本身。
- **置顶评论模板**：
  > 「这期封面排版和视频是用 `@Aimake Studio` 本地编译的（模板 `#xhs-warm-magazine`）。去 `aimake.cc` 复制一句指令粘给 Claude / Codex / Cursor 就能让 AI 自动做出同款，纯本地开源免费。」
- **标签矩阵**：2 个内容垂类标签 + 1 个工具/工作流标签（如 `#工业设计 #黑胶唱机 #AI创作工作流`）。

### 改造 C：视频与图卡统一「克制胶片水印 + 3 秒 PLG 尾帧」
- **图卡底栏**：采用极细出版级脚标 `Made with Aimake.cc · #xhs-warm-magazine`（像胶片边栏/徕卡水印一样成为审美背书；frontmatter 支持 `watermark: false` 随时关闭）。
- **短视频（`promo-studio`）**：
  - 全片 90% 讲跨领域高价值选题（用高清实拍/中画幅摄影 + 镜头推拉 + 标注气泡 + 旁白）。
  - 中段 1–2 秒自然穿插 Calm Studio 实时编译或 AI Diff 改稿画面。
  - 最后 3 秒统一 PLG 尾帧：`本片由 Aimake Studio 编译 · 同款模板 #xhs-warm-magazine · aimake.cc`。

### 改造 D：双号 `@` 协同运营机制（防限流、强转化）
| 账号角色 | 内容定位 | 职责 |
|---|---|---|
| **主号（创作者/专栏视角）** | 跨领域高审美热点（建筑、设计、材料、消费、AI 工程） | 负责破圈、涨粉、立审美口碑；正文末尾或置顶评论轻巧 `@Aimake Studio` |
| **官方号（`@Aimake Studio`）** | 工具主页 + 模板目录 + 30 秒上手教程 | 承接 `@` 点击流量；主页置顶「复制一句指令让你的 AI 自动启动 Aimake」，评论区回复求模板的观众 |

---

## 4. 低耗可持续的周更生产流水线（Gemini 主导 + Chico 5 分钟把关）

1. **选题与事实核查（Gemini 主导）**：抓取本周跨领域真实热点（建筑/设计/科学/消费/科技经济），产出 `sources/fact-check.md`（带原始一手链接）。
2. **底图与封面合成（Gemini 主导）**：生成无文字、无 AI 塑料感的胶片摄影底图，用 `scripts/render-magazine-cover.py` 合成 3:4 / 16:9 杂志封面。
3. **一稿多出编译（Aimake + promo-studio）**：
   - `aimake render` 产出 3x PNG 图卡、公众号 HTML、可编辑 PPTX；
   - `promo-studio` 复用标准分镜产出 45–60s 竖屏（9:16）+ 横屏（16:9）短视频；
   - `aimake publish` 输出带 `@Aimake` 置顶评论的各平台发布包。
4. **官网活水同步**：将新作品注册进 `src/samples/catalog.ts`，官网 `#works` 自动滚动展示最新 30 天实战作品。
5. **Chico 审稿与发布（5 分钟）**：确认审美与措辞 → 一键发布到小红书 / B站 / X / 公众号，形成持续复利。

---

## 5. 衡量指标（只看 3 个真指标）

1. **评论区「求模板 / 怎么做的」自然追问率**：验证审美钩子是否成立。
2. **`/works/<slug>/`「复制 AI 同款指令」点击率**：验证从内容到产品入口的转化效率。
3. **周新增 `aimake-studio` npm 安装与 MCP 首次拉起数**：验证最终留存与真实使用。
