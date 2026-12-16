# Aimake 创作连接器方案

本提案覆盖从 IM 和订阅收素材、在同一件作品上改稿，以及按渠道交付。个人微信、飞书和 Telegram 使用同一个创作流程。OpenClaw 和 AstrBot 用户可以通过已有宿主调用 Aimake。各连接器按需启用，桌面端与手机使用同一件可编辑作品。

```mermaid
flowchart LR
  IM["微信 · 飞书 · Telegram"] --> Input["消息接入"]
  Host["OpenClaw · AstrBot"] --> Input
  Feed["原生 RSS · RSSHub · Hacker News"] --> Materials["素材与灵感"]
  Input --> Materials
  Materials --> Work["Aimake 作品 · 候选稿 · 确认版本"]
  Work --> Export["图卡 · 富文本 · 视频"]
  Export --> Bundle["本地交付包"]
  Export --> Draft["Postiz 草稿 · 已核验的平台草稿"]
  Bundle --> Reply["回传到 IM 或桌面端"]
  Draft --> Reply
```

## 项目与接入方式

| 入口 | 可复用的开源项目与方式 | Aimake 的验收 |
| --- | --- | --- |
| 个人微信 | 首版用社区维护的 [`@weixin-ts/bot`](https://weixin-ts.yunyoujun.cn/) 实现扫码和轮询，配合其媒体包。若走统一聊天 SDK，则使用社区 [`chat-adapter-weixin`](https://chat-sdk.dev/adapters)。 | 测单聊文字、链接、图片、文件、断线重连和账号失效。版本确认可用「确认 B2」文字命令，按钮和主动通知以实测能力为准。 |
| 飞书 / Lark | 用[飞书 Node SDK 的 Channel](https://github.com/larksuite/node-sdk/blob/main/README.zh.md) 接收单聊与媒体。多 IM 部署可用飞书维护的 [Chat SDK 适配器](https://chat-sdk.dev/adapters)。 | 用应用机器人验证消息事件、附件和卡片回调，卡片按钮与文字确认按同一规则执行。 |
| Telegram | 单渠道用 [grammY](https://grammy.dev/guide/)，多 IM 部署用 [Chat SDK 的 Telegram 适配器](https://github.com/vercel/chat/blob/main/packages/adapter-telegram/README.md)。 | 验证文件回传、按钮确认和文本回退。 |
| OpenClaw / AstrBot | 已部署宿主的用户可用 stdio 连接 `aimake mcp`，从同一个工具入口接入。Aimake 的轻量运行模式使用上面选中的 IM 适配器，两个宿主按需独立部署。 | 各跑一次工具发现、素材交接和成品回传。配置工具权限和工作区，审批工具和保存确认由 Aimake 执行。[OpenClaw MCP](https://docs.openclaw.ai/tools/mcp) · [AstrBot MCP](https://docs.astrbot.app/use/mcp.html) |
| RSSHub | 把 [RSSHub](https://github.com/DIYgod/RSSHub) 当作独立的 RSS 来源服务。路由产出的 feed URL 可直接填入现有订阅入口。原生 RSS 继续直连。 | 每条路由记录最近成功、上游时间、错误及是否需要凭据。验证同一条目通过两个订阅进入时如何合并，以及更新后能否保留两个版本。 |
| Postiz | [Postiz](https://github.com/gitroomhq/postiz-app) 可独立部署。通过[已连接账号列表](https://docs.postiz.com/public-api/integrations/list)选择账号，用[创建接口](https://docs.postiz.com/public-api/posts/create)的 `type: draft` 保存到 Postiz，再通过[列表接口](https://docs.postiz.com/public-api/posts/list)按返回标识回读。优先验证 LinkedIn 和 YouTube。 | 回读账号、稿件和附件，确认用户可在 Postiz 打开同一版。回执显示「Postiz 草稿」。平台原生草稿各自验收。 |
| 公众号 / 小红书 | 复用现有公众号 HTML、小红书文案和 PNG 渲染。公众号草稿对接沿用[平台草稿 RFC](./2026-11-24-rfc-cdp-draft-publisher.md)。 | 先验证文件交接。只有目标账号回读到对应稿件后，才能显示「平台草稿已保存」。公众号后台首页、编辑器首页和预填内容都按实际状态反馈。 |

同一渠道选一种传输实现。前两条 IM 接通后再决定是否启用 [Vercel Chat SDK](https://chat-sdk.dev/adapters) 来合并重复的消息渲染代码。轻量部署可在主机上只开一个连接器和 Aimake。凭据留在各连接器或执行主机内，活动工作区只保存连接引用。任何已安装的第三方宿主与自托管服务都保持独立升级。

## 共享创作流程

1. **收素材。** 验证发送人和工作区的绑定，保存消息 ID、附件、来源 URL 和来源日期。订阅条目先进入素材库。相同来源内容按哈希去重，内容变化时保留旧快照及旧引用。
2. **做提案。** 把聊天中选中的素材和指令交给现有工作区、CLI 或 MCP。每个提案关联作品和基础版本，预览使用候选稿。桌面端和手机端可以看到同一个待审版本。
3. **确认版本。** 文本确认和卡片按钮都携带具体提案编号。重复的 IM 事件和重复点击只确认一次。若桌面在此期间已改稿，显示冲突并要求重新审阅。保留撤销入口。
4. **导出和交付。** 候选稿随时可以在本地渲染和打包。正式交付绑定提交时的快照，并保留各平台的标题、配文、素材顺序和作者改动。首次向外送出或改变范围时，将平台、账号、版本和附件合在一张交付预览上。回读成功后把回执连回这次导出；超时且结果未知时先核对再重试。
5. **恢复和回传。** 重启后恢复接收游标和待处理任务。电脑离线时，有常在线接收端的部署可以排队并反馈待处理状态；纯本机部署在恢复连接后补收。文件下载链接按用户授权访问，直接发往 IM 的附件遵循该平台的保存规则。

三类连接器以这些字段作为最小交接约定。首轮在现有工作区里持久化所需信息，媒体和作品使用现有磁盘布局。

| 交接 | Aimake 保留的字段 | 重试依据 |
| --- | --- | --- |
| 收到消息 | 渠道、连接、会话、发送人、消息 ID、内容及附件引用 | 渠道 + 连接 + 消息 ID |
| 收到订阅条目 | 订阅、条目 ID 或原文 URL、发布日期、抓取时间、内容哈希 | 来源身份 + 内容哈希 |
| 产生编辑提案 | 工作区、作品、基础版本、提案 ID、预览产物、确认人 | 提案 ID + 基础版本 |
| 交付成品 | 作品版本、平台版本、目标账号、交付状态、外部 ID、已查到的链接 | 作品版本 + 平台版本 + 目标账号 |

交付结果记为「已生成文件」「交付方草稿」或「平台原生草稿」。这三种结果可以独立成立，回执里保留去哪里打开。公开发布留给用户在目标平台或 Postiz 确认。

## 在关键节点确认

- **直接做，保留记录。** 收取用户主动发送的素材、萃取、出候选稿、换布局、生成预览和本地交付包都可以连续执行。候选稿自动保存到独立版本。用户可继续改、查看变化或撤销。必要的来源问题可以在预览中集中显示。
- **把确认并入用户的动作。** 「用第二版」就是应用该版的确认。「把 B2 存到品牌号的草稿」在当前用户、版本及目标都明确时直接执行。若用户只说「帮我发过去」，一次显示版本、账号及附件，请用户选定。同批多个目的地可在一张交付卡确认，每个目的地分别回传结果。
- **确认范围变化时再问。** 覆盖正式稿需要用户明确采用候选版。更换账号、发送对象、交付版本、共享范围或将草稿改为排程或发布，重新取得对应动作的授权。版本已变时显示最新预览；重复点击沿用第一次的结果；重复任务和超时重试复用同一交付记录。试点由用户在平台完成公开发布。
- **可选的长期授权。** 明确配置的订阅可持续采集。后续如开放定时创建外部草稿，授权限定工作区、账号、动作和有效期，并提供暂停和撤销。个人模式以用户本人选择为准；团队模式可按渠道指定发布前的审核人。

Canva 的企业审批可以配置为必需或可选，发布前核对定稿，继续编辑后可重新审批。Buffer 按角色和渠道控制进入队列的权限，创作者平时可以编辑自己的草稿。Gemini 把确认重点放在发送、删除或共享敏感信息等动作。Aimake 借用的是同一节奏：草稿里快速迭代，越过用户已授权的范围时集中确认。[Canva](https://www.canva.com/help/get-approval/) · [Buffer](https://support.buffer.com/en-us/articles/managing-and-approving-draft-posts-57li7M8tDA) · [Gemini](https://support.google.com/gemini/answer/18766567?hl=en)

### 本地流程验证

用一个独立状态模拟走了 8 种情况。示例任务包含收链接、收图、萃取、写稿、选图、改标题、渲染和打包 8 个本地步骤。在逐步确认的对照模型中会产生 8 次弹问，候选稿模式是 0 次。目标明确的外部草稿交接直接记录一次，含糊目标集中询问一次。旧预览、错账号、转发他人的确认和重复回调都按预期拦截或去重；公开发布转到平台操作。

同时用现有 Aimake CLI 实际把候选稿渲染成 PNG 并生成公众号本地交付包，逐字节比较后原稿保持原样。确认策略的结果来自本地流程模型，IM 真机体验和用户用时仍在试点验收。

## 依次验证与上线

1. **共用作品流程。** 在无账号的本地测试里走完一组素材、两个封面、一次撤销和一次重复确认。复用 [Aimake MCP](../../src/mcp/mcp-server.ts) 的素材摄入、知识上下文和渲染。参照[改稿保护 #41](https://github.com/chicogong/aimake-studio/issues/41)、[快照 #103](https://github.com/chicogong/aimake-studio/issues/103)及[导出隔离 #39](https://github.com/chicogong/aimake-studio/issues/39)加上回归验收。
2. **个人微信与飞书试点。** 用户只用手机发两个来源和一张图，确认封面，收到一份公众号富文本和一组小红书图卡。再用同一测试稿验收 Telegram。微信优先验证重启、游标续接及媒体文件。
3. **接 RSSHub 和两种已有宿主。** 选一个新闻源、一个项目更新源，验证定时拉取、断网恢复、重复条目与更新保留。用 OpenClaw、AstrBot 各验证一次相同任务，宿主版本和授权写入验收结果。
4. **接 Postiz 和原生草稿。** 对一组测试账号保存并回读 LinkedIn 与 YouTube 的 Postiz 草稿，再单独验证公众号原生草稿。小红书在平台能力确认前验收图组、顺序和配文交付。每个渠道升级前，重新验证非发布测试账号上的回执。

截至 2026 年 11 月 30 日，Aimake 本地已通过 MCP stdio 发现采集、渲染和交付工具，也已实际导出 PNG。本地 RSS 样例验证了首次拉取和重复去重；同一 URL 更改标题时，目前沿用旧缓存。上表的 IM、真实 RSSHub 路由、Postiz 和原生草稿仍需逐项验收。

## 交付到社交平台

Studio 的「交付」从当前作品版本生成可编辑的平台稿。每个账号一行，显示平台、目标账号、版本、媒体顺序和一次操作。已有匹配授权时，用户点击「存到草稿」即确认该份稿件。成功后显示该次交接的状态和可以打开的位置。用户在目标应用里检查、补充并点击发布。

| 平台 | 首选接入 | 回执与用户动作 |
| --- | --- | --- |
| 微信公众号 | 官方 `draft/add` 保存图文或图片消息，`draft/get` 用返回的媒体 ID 回读。先上传正文图片和封面，支持该能力的账号再开展试点。 | 回读成功后标为「公众号草稿」。能验证直达地址时打开该稿，其余账号打开公众号后台草稿列表并显示标题。 [新建草稿](https://developers.weixin.qq.com/doc/subscription/api/draftbox/draftmanage/api_draft_add.html) · [获取草稿](https://developers.weixin.qq.com/doc/service/api/draftbox/draftmanage/api_getdraft.html) |
| 小红书 | 先交付图组、视频与可复制文案。具备合作资质时，使用官方分享 SDK 把媒体移交给手机 App。 | 显示「已准备图组」或实测对应的「已交给小红书」。JS SDK 的标题、文案和话题填充受限，公开授权列表的写笔记权限仍为规划中。 [分享 SDK](https://agora.xiaohongshu.com/doc/js) · [公开授权范围](https://openaccount.xiaohongshu.com/docs/scope) |
| X | 先用官方 Web Intent 打开填好标题的发帖页。多账号编辑排程可用 Postiz。 | 显示「在 X 撰写」或「Postiz 草稿」。Web Intent 由用户在浏览器决定编辑和发送，图像须由用户上传。 [X Publish](https://publish.x.com/) · [Postiz 草稿](https://docs.postiz.com/public-api/posts/create) |
| TikTok | 申请官方 Content Posting 的上传能力，测试账号授权后上传。 | 回执可显示「已上传」或「请在 TikTok 收件箱继续」。按官方流程由用户点通知编辑发布。 [上传到 TikTok](https://developers.tiktok.com/doc/content-posting-api-get-started-upload-content) |
| 抖音 | 桌面端交付视频和文案。官方创建视频是发布能力，单独评估授权、审核和发布流程。 | 打开创作者入口，由用户在抖音完成。 [抖音创建视频接口](https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/video-management/douyin/create-video/video-create) |
| LinkedIn、YouTube、Instagram | 已启用的账号复用 Postiz 接入、媒体上传与 `type: draft`，按平台填写各自字段。 | 在 Postiz 回读草稿 ID、账号、文本和媒体后再显示入口。发布结果由 Postiz 回执确认。 [创建稿件](https://docs.postiz.com/public-api/posts/create) · [回读稿件](https://docs.postiz.com/public-api/posts/list) |

交付按版本、平台和账号去重。网络超时后先读回识别是否已经写入。验证优先级为公众号原生草稿、Postiz 的 LinkedIn 和 YouTube 草稿、TikTok 收件箱。每条用测试账号验收用户到底能打开哪里、是否能看到原稿、是否能继续编辑、再次提交是否重复。公开发布由用户操作。接口能力来自官方文档，已授权账号上的实际草稿写入与直达链接需要试点验收。

## 中文热点和 X 来源

打开雷达、手动刷新及面板可见时每 5 分钟检查一次。默认中文优先，先接有原始发布日期的 RSS 和公开来源。时间窗为近三天，按原文发布日期过滤，展示出处、发布日期和本次检查时间。示例作品始终留在独立入口。现有订阅和外部聚合器后续接入同一日期与去重规则。

- **优先复用 RSS。** 用 IT 之家等原生 RSS 验收近期新闻，补充 RSSHub 路由。DailyHotApi 可补中文热榜，榜单采集时间单列，只有原文时间可核验时才进入近期新闻。已自托管的 FreshRSS 用户可沿用既有订阅。 [IT 之家 RSS](https://www.ithome.com/rss/) · [RSSHub](https://github.com/DIYgod/RSSHub) · [DailyHotApi](https://github.com/imsyy/DailyHotApi) · [FreshRSS](https://github.com/FreshRSS/FreshRSS)
- **X 用官方检索和系统浏览器。** 第一阶段从 Studio 打开 X，用户把原帖链接作为素材交回。授权接入使用 Recent Search、语言过滤与选定账号列表，保存原帖 ID、作者、原帖时间和链接。摘要、评论和改写保留引用。转发原文或媒体依据来源授权。 [X Recent Search](https://github.com/xdevplatform/docs/blob/main/x-api/posts/search/introduction.mdx)
- **先做阅读面板。** 复用 Mozilla Readability 抽取公开文章正文，保留标题、原文链接和时间，让用户选择保留的段落。对 X 等动态或需登录页面使用系统浏览器，避免再维护一个登录环境。确需在 Studio 并排看片时，用单独的 WKWebView 配置和数据存储加载来源页，其页面不接触 Studio 文件、令牌或原生桥接。 [Mozilla Readability](https://github.com/mozilla/readability) · [Apple WKWebView](https://developer.apple.com/documentation/webkit/wkwebviewconfiguration)
- **编辑器先复用平台历史。** 文本区 IME、粘贴、重做、撤回由 WebKit 原生实现，后台刷新避开正在编辑的内容。需要语法高亮、段落导航和多选时，评估 CodeMirror 6 的 Markdown、history 和 keymap，验收中文输入、撤回、切稿和桌面打包。 [CodeMirror 6](https://codemirror.net/docs/ref/)
