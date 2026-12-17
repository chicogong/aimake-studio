# RFC: Aimake Seller 闭环架构——跨平台自动发布与数据回流引擎 (`Seller Closed-Loop: Publish & Analytics`)

> **文档状态**：`Proposed`（目标版本：`v2.3.0` – `v2.4.0`）  
> **归属模块**：`src/jobs/job-bus.ts` · `src/publisher/` · `src/analytics/`（新增） · `src/studio/calm-ui/jobs-room.ts`  
> **关联提案**：收口并统一 [`2026-11-24-rfc-cdp-draft-publisher.md`](./2026-11-24-rfc-cdp-draft-publisher.md)、[`2026-11-30-creator-connectors.md`](./2026-11-30-creator-connectors.md)、[`2026-12-16-product-strategy-and-dogfooding.md`](./2026-12-16-product-strategy-and-dogfooding.md) 与 [`AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md`](./AIMAKE_PLG_VIDEO_FLYWHEEL_PLAN.md)

---

## 一、 战略背景与问题定义

### 1.1 双端定位：Builder 中枢 vs Seller 引擎

AI 时代正在把个人与小团队的工作收敛为两端：**Builder（创造产品）** 与 **Seller（跨平台触达与建立信任）**。对一人公司 / 独立开发者而言：
- **WorkDeck** 承担 **Builder 侧中枢**（任务网络、多 Agent 调度、代码与工程验收）。
- **Aimake Studio（+ `promo-studio`）** 承担 **Seller 侧引擎**——把 Seller 中最繁琐、最容易让人断更的 **80% 机械摩擦**（多平台审美排版、尺寸/语境改写、多语言适配、逐平台上传、发布后盯数据）彻底工程化，把创作者的精力释放给不可替代的 **20% 核心工作**（选题判断、真实观点、评论区对话与信任建立）。

### 1.2 现有代码审计与关键断层

当前仓库已经具备扎实底座，但各环节尚未形成闭环：

| 现有资产 | 所在位置 | 当前状态与断层 |
| --- | --- | --- |
| 任务总线与交付清单 | `src/jobs/job-bus.ts` | 已生成 `jobs/<id>/publish/handoff.json`，但 `JobChannel` 缺少 `x / youtube / reddit / linkedin / zhihu / juejin / web`，且缺少平台定制文案、UTM 归因参数与回执关联。 |
| 幂等回执与官方草稿 | `src/publisher/channel-receipt.ts` / `channel-delivery.ts` | 已实现 `proper-lockfile` + SHA-256 幂等 ID + `unknown` 预写 + 公众号 `draft/add` 回读 + 凭据防泄漏，但仅覆盖 `wechat-draft` 与 `telegram`，未与 `handoff.json` 统一编排。 |
| 浏览器草稿填充 | `src/publisher/browser-publisher.ts` | 仅基础雏形，尚未插件化拆分，也未接入小红书套图上传与语义选择器降级。 |
| 运营数据复盘 | `src/studio/calm-ui/jobs-room.ts` | 仅支持在 UI 手动录入 `views / likes / saves` 写入 `analytics/metrics.json`，缺少时间窗口快照、自动采集、站外转化归因，也无法跨 Job 聚合反馈给下一轮 Agent。 |

**核心目标**：在**100% 向下兼容现有 `jobs/<id>/` 布局与 Calm UI** 的前提下，打通 **`Compile → Publish → Measure → Iterate`** 四段式 Seller 闭环，实现 `可衡量 + Looping = 持续进化`。

---

## 二、 端到端闭环架构

```mermaid
flowchart LR
  Source["draft.deck.md + promo-studio 视频"] --> Compile["Aimake Compiler\n(aimake job render / bundle)"]
  Compile --> Bundle["PublishBundle\njobs/&lt;id&gt;/publish/handoff.json (v2)"]
  Bundle --> Gate["Pre-Flight 安全安检\n脱敏 + 凭据扫描 + 产物校验"]
  Gate --> Router["Publisher Router\n按平台风控分级路由"]

  Router --> Tier1["Tier 1: 官方 API / Postiz\nX · YouTube · Reddit · 公众号 · Web"]
  Router --> Tier2["Tier 2: 本地 Chrome CDP\n小红书 · 知乎 · 掘金 (仅填草稿/半自动)"]
  Router --> Tier3["Tier 3: 离线交付包降级\n目录 + 一键复制文案"]

  Tier1 --> Receipt[".aimake/channel-receipts/\n幂等回执 + externalPostId"]
  Tier2 --> Receipt
  Tier3 --> Receipt

  Receipt --> Collector["Analytics Collectors\nT+24h / T+72h / T+7d"]
  WebUTM["官网 UTM / npm / GitHub\n站外转化归因"] --> Collector

  Collector --> Metrics["jobs/&lt;id&gt;/analytics/metrics.json (v2)"]
  Metrics --> Ledger[".aimake/analytics/ledger.jsonl\n跨作品复盘账本"]
  Ledger --> Report["aimake analytics report --json\n&amp; MCP Tool"]
  Report -.->|"反哺下一轮模板/钩子/选题"| Source
```

### 设计铁律（不可妥协）
1. **编译层与发布层严格解耦**：编译器只产出标准 `PublishBundle`，绝不感知平台 API 或 DOM 细节；发布器只消费 `PublishBundle` 并写回 `ChannelReceipt`。
2. **风控分级与账号安全红线**：能走官方 API 的走 API；国内无个人发帖 API 的平台（小红书等）**严禁无头爬虫与验证码绕过**，只复用本地已登录 Chrome Profile 做 CDP 草稿填充，由创作者最后确认。
3. **出境前强制安检**：任何外发前自动运行 `sanitizeContentForPR()` 与 `includesCredential()`，命中内网地址、本机路径（`/Users/...`）或环境变量密钥立即阻断。
4. **本地优先、可离线回归**：所有发布包、回执、指标账本均落盘在本地工作区；所有适配器与采集器必须支持 `AIMAKE_CHANNEL_TEST_ORIGIN` 本地 Mock 端点完成零联网单测。

---

## 三、 核心数据契约设计

### 3.1 扩展 `JobChannel`

在 `src/jobs/job-bus.ts` 保留现有渠道并扩展全平台目标：

```typescript
export type JobChannel =
  | 'xhs' | 'wechat' | 'x' | 'youtube' | 'reddit' | 'linkedin' | 'zhihu' | 'juejin'
  | 'web' | 'pptx' | 'html' | 'pdf' | 'video';

export type PublishMode =
  | 'api_auto'      // 官方 API 直接发布（如 X / Reddit / Web 部署）
  | 'api_draft'     // 官方 API 写入平台草稿箱并回读（如 公众号 draft/add）
  | 'postiz_draft'  // 经自托管 Postiz 写入草稿/排程并回读（如 LinkedIn / YouTube）
  | 'cdp_draft'     // 本地 Chrome CDP 填充草稿页，人工点击最终发布（如 小红书 / 知乎 / 掘金）
  | 'manual_pack';  // 降级输出本地目录 + 文案清单
```

### 3.2 `PublishHandoff` v2（`jobs/<id>/publish/handoff.json`）

向下兼容 v1（读取时 `schemaVersion === 1` 自动补全默认值），新增**平台定制文案、UTM 归因参数、视频资产与回执绑定**：

```typescript
export interface UtmParams {
  utm_source: string;    // 如 'xhs' | 'x' | 'wechat' | 'youtube'
  utm_medium: string;    // 如 'social' | 'video' | 'article'
  utm_campaign: string;  // 如 'aimake-v2-2' | 'workdeck-launch'
  utm_content: string;   // 强制绑定 jobId + template，如 '2026-12-17-virgil__xhs-warm-magazine'
}

export interface PlatformCopy {
  title: string;
  body: string;
  pinnedComment?: string;   // PLG 飞轮置顶评论（自然 @Aimake Studio + 模板号 + UTM 短链）
  threadPosts?: string[];   // X Thread 分条文案
  tags: string[];
}

export interface PublishHandoffItemV2 {
  channel: JobChannel;
  accountId?: string;       // 区分主号 / @Aimake Studio 官方号 / 测试号
  publishMode: PublishMode;
  status: 'pending' | 'draft_saved' | 'published' | 'failed';
  copy: PlatformCopy;
  files: string[];          // 图卡 PNG / 富文本 HTML / PDF
  videoFiles?: string[];    // 对接 promo-studio 产出的 16:9 / 9:16 视频
  targetUrl?: string;       // 带 UTM 的落地页（如 aimake.cc/works/<slug>/?utm_...）
  utm?: UtmParams;
  receiptId?: string;       // 关联 .aimake/channel-receipts/<sha256>/receipt.json
  externalPostId?: string;  // 平台返回的真实帖子 ID（供数据回流精准查询）
  publishedUrl?: string;
  publishedAt?: string;
}

export interface PublishHandoffV2 {
  schemaVersion: 2;
  jobId: string;
  contentId: string;        // 全局稳定内容 ID（默认与 jobId 一致，重编译不变）
  sourceSha256: string;     // draft.deck.md + assets 哈希，用于幂等去重
  template: string;
  aspect: string;
  hookStyle?: string;       // 如 'data-contrast' | 'editorial-cover' | 'demo-first'，用于复盘归因
  updatedAt: string;
  items: PublishHandoffItemV2[];
}
```

### 3.3 幂等回执状态机演进（复用 `src/publisher/channel-receipt.ts`）

直接沿用现有的 `runChannelOperation`（文件锁 + 原子写 + `unknown` 预写保护），仅做增量扩展：
- `DeliveryState` 增加 `'published'`（对应 `api_auto` 直发回读确认）。
- `ChannelReceipt['channel']` 扩展为支持所有 `JobChannel` + `'telegram'`。
- 新增 `externalPostId?: string` 与 `externalUrl?: string`，发布成功后自动回写到 `jobs/<id>/publish/handoff.json`，使发布与后续数据采集无缝串联。

### 3.4 `analytics/metrics.json` v2 与跨作品账本 `.aimake/analytics/ledger.jsonl`

保留现有 `snapshots[]` 中的 `views / likes / saves` 字段以兼容 Calm UI 现有渲染，同时升级为**按渠道 + 时间窗口 + 站外转化**的完整模型：

```typescript
export type MetricWindow = 'T+24h' | 'T+72h' | 'T+7d' | 'T+30d' | 'manual';

export interface ChannelMetricSnapshot {
  capturedAt: string;
  channel: JobChannel;
  window: MetricWindow;
  source: 'api' | 'cdp_readonly' | 'manual';
  // 平台内互动（反映封面/钩子/排版质量）
  views: number;            // 曝光 / 阅读 / 播放（兼容现有 UI 字段）
  likes: number;
  saves: number;            // 收藏 / Bookmark
  comments?: number;
  shares?: number;
  clicks?: number;          // 卡片/链接点击
  completionRate?: number;  // 视频完播率 (0-1)
  // 站外真实转化（反映产品卖点与 PLG 转化效率）
  conversions?: {
    siteVisits?: number;        // UTM 归因到 aimake.cc 的访问
    copyPromptClicks?: number;  // /works/<slug>/「复制 AI 同款指令」点击
    cliInstalls?: number;       // 同期归因窗口 npm 安装增量
    githubStars?: number;       // 同期 GitHub Star 增量
  };
  notes?: string;
}

export interface JobMetricsFileV2 {
  schemaVersion: 2;
  jobId: string;
  contentId: string;
  template: string;
  aspect: string;
  hookStyle?: string;
  snapshots: ChannelMetricSnapshot[];
}
```

每次 `metrics.json` 更新时，同步追加/归并一行摘要记录至工作区根级 **`.aimake/analytics/ledger.jsonl`**（按 `jobId + channel + window` 幂等覆盖），供 Agent 毫秒级检索全局历史表现，无需遍历所有 `jobs/` 子目录。

---

## 四、 跨平台发布适配器矩阵（分档落地策略）

统一适配器接口位于 `src/publisher/adapters/types.ts`：

```typescript
export interface SellerPublishAdapter {
  readonly channel: JobChannel;
  readonly supportedModes: readonly PublishMode[];
  validate(item: PublishHandoffItemV2): Promise<ValidationIssue[]>;
  execute(ctx: PublishExecutionContext, item: PublishHandoffItemV2): Promise<PublishExecutionOutcome>;
  fetchMetrics?(ctx: MetricsFetchContext, item: PublishHandoffItemV2): Promise<Partial<ChannelMetricSnapshot> | null>;
}
```

| 渠道 | 首选模式 | 实现方案与防风控细节 | 降级策略 |
| --- | --- | --- | --- |
| **X (`x`)** | `api_auto` / `postiz_draft` | X API v2 媒体上传 + Thread 串发（首条挂图/视频，末条或回复挂带 UTM 的 `aimake.cc/works/<slug>/` 链接），返回 `tweet_id` 并回读核验。 | 输出按 280 字符切分的 Thread 文本 + 媒体目录，或打开 Web Intent。 |
| **小红书 (`xhs`)** | `cdp_draft` | 连接本地已登录 Chrome (`127.0.0.1:9222`)，三层语义选择器批量上传 `renders/png/*.png`（或 9:16 视频），自动填入标题、正文、`#标签` 并**保存草稿/停在预览页**；人工一键确认发布后回填帖子 URL/ID。 | 打包导出目录 + 复制文案到剪贴板并高亮打开文件夹。 |
| **微信公众号 (`wechat`)** | `api_draft` | **直接复用现有 `deliverWeChatDraft`**（`media/uploadimg` + `draft/add` + `draft/get` 逐字回读）。 | 无 API 权限账号降级为 `cdp_draft`（Dual-MIME 剪贴板注入）或复制内联 HTML。 |
| **YouTube / LinkedIn** | `postiz_draft` / `api_auto` | 优先通过自托管 Postiz 统一接口（`type: draft` + 回读），或直连 YouTube Data API 上传 `promo-studio` 16:9 / Shorts 视频。 | 导出视频 + 标题/描述/章节时间戳清单。 |
| **Reddit / 知乎 / 掘金** | `api_auto` (Reddit) / `cdp_draft` (知乎/掘金) | Reddit 走官方 API（自动去营销腔、强化架构与数据）；知乎/掘金走本地 CDP 填草稿（CodeMirror / `contenteditable` 语义定位）。 | 输出对应平台规范 Markdown 与配图目录。 |
| **官网 (`web`)** | `api_auto` | 自动注册作品到 `src/samples/catalog.ts`，推送视频至 `aimake-media` CDN，生成带「复制 AI 同款指令」的 `/works/<slug>/` 静态页。 | 本地预览构建。 |

---

## 五、 数据回流与 Agent 自进化闭环

### 5.1 三类数据采集器（`src/analytics/collectors/`）

1. **API 自动拉数器（`api`）**：
   - X API v2（`public_metrics`：impressions、likes、retweets、replies、bookmarks）。
   - YouTube Data API（views、likes、comments、平均观看时长）。
   - Reddit API（score、upvote_ratio、num_comments）。
   - 公众号统计接口（阅读、点赞、在看、分享）。
2. **封闭平台只读采集 / 快录降级（`cdp_readonly` + `manual`）**：
   - 小红书创作者后台无公开个人统计 API：支持复用本地 Chrome 登录态只读解析创作者数据列表页（按标题匹配回写 `views / likes / saves / comments`），若页面改版或未开 Chrome，平滑降级为 CLI 一行快录（`aimake analytics record <jobDir> --channel xhs --views 4200 --likes 180 --saves 310`）或 Calm UI 表单录入。
3. **站外转化北极星采集器（`conversion`）**：
   - **官网 UTM 转化**：在 `aimake.cc` 接入极简 Cloudflare Web Analytics / 轻量 Pages Function，按 `utm_content` 统计页面访问与「复制 AI 同款指令」按钮点击数。
   - **包分发与开源势能**：拉取 `api.npmjs.org/downloads/point/last-week/aimake-studio` 与 GitHub Repo Stars 快照，与发布窗口对齐，避免只看虚荣曝光指标。

### 5.2 闭环如何真正反哺下一轮创作（Looping 生效机制）

数据回流本身不产生价值，**被下一轮 Agent 消费**才产生复利。新增聚合分析命令与 MCP 工具：

- **综合得分模型（可配置权重）**：
  - `EngagementScore` = 收藏率 × 0.5 + 评论率 × 0.3 + 点赞率 × 0.2（收藏最反映内容干货与审美复看价值）。
  - `ConversionScore` = `copyPromptClicks / views` + `siteVisits` 权重（直接衡量 Seller 转化为产品用户的效率）。
- **结构化复盘输出（`aimake analytics report --json`）**：
  - 按 `(channel, template, aspect, hookStyle)` 维度输出 Top-3 表现最佳与 Bottom-3 表现最差组合，附带具体作品案例与建议（例如：“小红书渠道 `xhs-warm-magazine` + `editorial-cover` 的平均收藏率是纯文字模板的 3.2 倍”）。
- **写入 `SKILL.md` 的硬约束**：
  - 任何 BYOA Agent 在执行 `aimake job init` 选模板和起草钩子前，先调用 `aimake analytics report --channel <target> --since 30d --json` 读取历史账本，优先沿用高分组合并避开已证伪的低效样式。

---

## 六、 CLI、MCP 与 Calm UI 契约

### 6.1 CLI 子命令设计（全部支持 `--json`）

```bash
# 1. 从 draft.deck.md (+ 可选 promo-studio 视频) 编译出标准化 PublishBundle (handoff.json v2)
aimake job bundle jobs/<id> --channels xhs,x,wechat --campaign aimake-v2-2 --video ../promo-studio/dist-cdn/v6.mp4 --json

# 2. 按渠道执行发布（默认支持 --dry-run 预检，小红书等渠道默认 --mode cdp_draft）
aimake publish run jobs/<id> --channel x --mode api_auto --json
aimake publish run jobs/<id> --channel xhs --mode cdp_draft --chrome-port 9222 --json
aimake publish run jobs/<id> --channel wechat --mode api_draft --json

# 3. 数据回流采集（按时间窗拉取平台互动 + 站外 UTM 转化，并更新 ledger.jsonl）
aimake analytics pull jobs/<id> --window T+24h --json
aimake analytics pull --all --window T+7d --json

# 4. 封闭平台兜底快录
aimake analytics record jobs/<id> --channel xhs --window T+72h --views 5200 --likes 210 --saves 390 --json

# 5. 生成供 Agent 消费的复盘报告（闭环入口）
aimake analytics report --since 30d --by channel,template,hook --json
```

### 6.2 MCP 工具扩展（`src/mcp/mcp-server.ts`）

仅暴露 4 个高内聚工具，保持 BYOA 协议精简：
- `aimake_job_bundle`：生成/更新 `publish/handoff.json` v2（自动拼入 UTM 与 `@Aimake` 置顶评论）。
- `aimake_publish_run`：执行单渠道发布或草稿填充（外部写入前强制走确认与脱敏安检）。
- `aimake_analytics_pull`：拉取并写入最新指标快照至 `metrics.json` 与 `ledger.jsonl`。
- `aimake_analytics_report`：返回 Top/Bottom 模板与钩子复盘数据，供 Writer Agent 选题选型参考。

### 6.3 Calm UI 增量原则（严守编辑部语法）
- 仅在现有「任务总线 → 发布与运营」Tab 内做克制增强：
  - 每个渠道行展示真实状态标签（`待发布` / `草稿已核验` / `已上线`）与一键操作按钮（`填草稿` / `API 发布` / `拉取数据`）。
  - 顶部 4 格 `ops-kpi-strip` 维持简洁数字条，不引入花哨图表大卡片；历史复盘以细线表格/摘要呈现。

---

## 七、 分阶段实施路线图与验收门禁

为避免一口吃成胖子，严格按“先跑通最小闭环、再扩平台”的三阶段推进：

### Phase 0：契约统一与归因底座（预计 1–2 天，Milestone `v2.3.0-alpha`）
- **交付**：
  1. 升级 `PublishHandoff` 至 v2（向下兼容 v1）、扩展 `JobChannel`、内置 UTM 生成器与 PLG 置顶评论模板。
  2. 升级 `metrics.json` 至 v2 + 落地 `.aimake/analytics/ledger.jsonl` 读写与幂等合并。
  3. 扩展 `ChannelReceipt` 支持多渠道与 `externalPostId` 回写。
- **验收门禁**：Vitest 覆盖 v1→v2 兼容性、UTM 拼装、凭据脱敏阻断、回执幂等重试 100% 通过。

### Phase 1：双轨 MVP 打通真实发布（预计 3–5 天，Milestone `v2.3.0`）
- **交付**：
  1. **API 轨**：实现 `x-adapter`（X API v2 发图/视频 + Thread + `tweet_id` 回读）并把现有 `wechat` 官方草稿接入统一 Router。
  2. **CDP 轨**：拆分 `src/publisher/adapters/`，实现 `xhs-adapter`（本地 Chrome 9222 批量传图 + 填标题/正文/标签 + 保存草稿 + Mock HTML 零联网 Playwright 测试）。
  3. **视频接入**：支持 `aimake job bundle --video` 把 `promo-studio` 成片打包进 `handoff.json`。
- **验收门禁**：使用 Aimake 真实自用作品（Dogfooding）跑通 **公众号 + 小红书 + X** 至少 3 篇完整发布，人工操作耗时控制在每篇 ≤ 5 分钟。

### Phase 2：数据回流与 Agent 复盘闭环（预计 3–4 天，Milestone `v2.4.0`）
- **交付**：
  1. 上线 `aimake analytics pull`（X API 互动拉取 + 官网 UTM 转化统计 + npm 周下载拉取）。
  2. 上线小红书创作者后台只读采集与 CLI 快录兜底。
  3. 上线 `aimake analytics report --json` 与 MCP 工具，并在 `SKILL.md` 写入“起草前先读复盘报告”规则。
- **验收门禁**：3 篇真实作品在 T+24h / T+7d 自动回流数据至 `ledger.jsonl`，并由 BYOA Agent 成功读取报告指导第 4 篇作品的模板与钩子选择。

### Phase 3：渠道扩展与定时巡检（持续演进）
- 按需接入 Postiz（YouTube / LinkedIn）、Reddit API、知乎/掘金 CDP 适配器，以及本地定时调度（macOS `launchd` / 定时 Agent 巡检 T+24h/T+7d 数据回流）。

---

## 八、 非目标（Non-Goals）与风险边界

1. **不做云端托管 SaaS 账号池**：所有 Cookie、API Key、Chrome Profile 永远留在创作者本机，Aimake 不碰用户账号密码。
2. **不做违规养号/群控/验证码破解**：对无官方 API 的平台严格坚持 `cdp_draft`（人机协同、人工点发布），宁可慢一步，绝不赌封号风险。
3. **不在 Phase 1 追求覆盖所有平台**：先用 **X（API）+ 小红书（CDP）+ 公众号（已有官方草稿）** 这 3 个最具代表性的渠道把“编译 → 发布 → 回流 → 迭代”闭环彻底跑穿，再横向复制适配器。
