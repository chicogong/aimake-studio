# Aimake Studio 产品验收 · 2026-11-30

初测时，公开网站刷新后丢失改稿，PNG 导出没有文件，11 月 23 日发布的 v2.0.0 macOS ZIP 缺少启动依赖。下面保留初测条件、逐项修复与独立复测记录。[初测安装件](https://github.com/chicogong/aimake-studio/releases/tag/v2.0.0)

## 正式域名与独立创作体验

11 月 30 日，新首页上线后，从 `https://aimake.cc/` 打开《空间站的货单》，再通过作品页进入在线工坊。Chrome 的 1440、768、390 像素宽度和 WebKit 的 390 像素触屏模拟都打开了正确篇目，首页和工坊均无横向滚动。独立会话在正式域名改稿、下载 PNG 并离线打开 HTML。检查站点地图和公开下载共 162 个地址，全部返回 HTTP 200，示例 ZIP 通过完整性校验。[官网](https://aimake.cc/) · [图刊作品](https://aimake.cc/works/cygnus-xl/)

四位独立 AI 体验者分别从网页、手机浏览器模拟、本地 CLI 和原生桌面工作区自选题材做作品。网页作者从导出的《把二维码擦掉一块》重新扫码，复现了遮挡位置影响识别的实验。手机作者导出《断电，燕子还在》三张卡片，断网打开了含两幅图的完整读物。本地编辑导出《把像素洗个牌》五页图刊，指出独立安装后 PNG 驱动缺失，以及文章发布包漏带原图。原生桌面作者导出《同样像素，文件为何差了 723 倍？》，并在 390 像素宽度下离线阅读。四篇均完成可分享文件。

修复后，手机作者从第二页一次下载了三张 2160 × 2880 PNG，解压后逐页核对图片，当前页与原稿保留。本地编辑在已有 Chrome 的电脑上重新安装，无需额外命令即导出五张图。将知乎交付包搬至另一目录并移走原工作区后，读者稿和可编辑原稿中的两幅图均与原图字节一致。

## 正式安装与 2.1.1 修订

从正式下载入口取得 2.1.0 的五个发行附件，挂载 DMG、解压 ZIP、安装 CLI，并在隔离的 Codex 配置中安装插件。插件能列出 20 个工具和 36 套模板，生成两幅配图的四页作品，在新会话中找回编辑手记。[2.1.0 发行包](https://github.com/chicogong/aimake-studio/releases/tag/v2.1.0) · [macOS 发布流水线](https://github.com/chicogong/aimake-studio/actions/runs/46437912867)

桌面体验者从浏览器下载并按默认流程打开 Preview ZIP，Gatekeeper 拒绝启动。在开发环境从同一归档启动后，可以打开原稿，导出四张 2160 × 2880 PNG 和可离线阅读的 HTML。默认启动仍需通过 Developer ID 签名和 Apple 公证。[首次安装问题](https://github.com/chicogong/aimake-studio/issues/21#issuecomment-7281487764)

体验者发现，从默认草稿起步后，下载单页 PNG 仍带旧稿名。2.1.1 修正了下载响应，在 Chrome 和 WebKit 中打开同一稿件，第二页的实际下载名均为「同样像素，文件为何差了 723 倍？-slide-02.png」。同一轮还核对了四种语言的官网页脚和模板搜索，在手机与电脑宽度按显示名称搜索、清空和更换分类均可使用。

## 2.1.0 发布候选复测

- 第四轮体验者先在网页改《空间站的货单》第 2 页，再导入本地工作区，由 Codex 润色后审阅差异。第一次试用时工作台回到了封面，源码服务导出 PNG 也报错。第五轮在独立源码服务复测，交接后工作台和分镜助手都定位第 2 页，落盘原稿与下载文件仅相差传输页码注释。实际下载的 2160 × 2880 PNG 与工作区文件一致。断网后四页 HTML、两张原图、第二页标题和 NASA 来源均可读。
- 体验者从空目录实际执行中文首页的四条命令。示例工作区、HTML、平台交付包和本地 MCP 配置均可找到。四语页面共享同一组命令，剪贴板被拒绝时会选中原命令供手动复制。[网页复测](../../tests/e2e/playground-first-use.spec.ts)
- 关闭 Studio 后才添加 NASA 订阅，独立进程采集了当日的喜马拉雅山报道。本机 Ollama 整理了带日期、原文与摘录的知识卡。研读保留「待核对」标记；电脑重启后可再次启动后台任务。[后台研读](../guides/FEED_WATCH.zh-CN.md)
- 在 Studio 和独立 MCP 会话中安装 NASA 图片及 Mermaid 分流组件，改写图中节点，卸载资源后仍能导出含图片与图解的 HTML。目录为精选资源，自助投稿留待后续。[素材与组件](../guides/WORKSPACE_RESOURCES.zh-CN.md)
- 微信草稿保存与回读、Telegram 审核通知已通过受控 HTTP 服务验证。可回读的真实平台 ID 仍须在获授权的测试账号上核对。[渠道交付](../guides/CHANNEL_DRAFTS.zh-CN.md)
- 在独立知识库用正文短语「样品数量」执行 `aimake wiki context`，找回了含原句的实验笔记。标题与路径查询仍优先，多篇笔记都符合时会给出候选路径。[上下文指南](../guides/AI_COLLABORATION_CONTEXT.zh-CN.md)
- 以三页旁白稿实际编码 295 帧，按语音提示的中点解码成图，分别读到第 1、2、3 页。页面进入动画结束后复用静止画面，持续动画的模板仍可逐帧绘制。[视频导出回归](../../tests/e2e/desktop-and-marketplace.spec.ts)
- 在仓库外分别挂载 DMG、解压 ZIP，使用包内 Node.js 运行 CLI、渲染作品并生成本地 AI 配置。该检查覆盖 Apple Silicon 安装内容与本地签名，公开分发的 Developer ID、公证和 Gatekeeper 结果须核对对应的发行附件。

## v2.0.0 公开版与首轮候选记录

贯穿验收的作品是《空间站的货单》。作者根据 NASA 11 月 29 日发射通报做出四页图文，封面是本次发射，第三页是 Ohalo III 种植装置。分别核对了两张照片、出处、署名和飞船计划捕获时间。手机端使用 Chrome 的 390 × 844 触屏视口模拟，桌面浏览器使用 1440 × 900。原生窗口另外用实际的 AppKit 和 WKWebView 运行。[作品原稿](../../examples/news-cygnus-xl/xiaohongshu.deck.md) · [核验稿与图片来源](../../examples/news-cygnus-xl/sources/fact-check.md) · [首次体验原始记录](./2026-11-30-first-use.md)

## 创作者从哪个入口开始

| 入口 | 实际体验 | 下次怎样接续 |
| --- | --- | --- |
| 公开官网和 Playground | 从真实域名访问首页、打开工坊、改第一张标题、下载和刷新。两个页面均返回 HTTP 200。公开站未上线 NASA 作品地址，该地址返回 404。 | 当前公开版可通过桌面宽度下的工具栏下载 Markdown。刷新后的默认稿覆盖了界面中的改稿。公开模板详情传入的模板也可能被忽略。 |
| 候选官网和 Playground | 首页的四份近月作品都有独立阅读页、原文、讨论和核验稿。点击 NASA 的「做同款」保留四页、原版式、画幅和两张配图。两种宽度上都能改标题、刷新恢复、下载指定页 PNG、整份 HTML 和 Markdown。 | 打开本地工作台导入下载的原稿。两张 JPEG 都内嵌在稿件中，下载的 HTML 可离线浏览。若 AI 改好了 Markdown，也能从网页「打开原稿」带回来。 |
| 本地 Studio · 浏览器 | 通过回环地址打开真实工作区，在作品集新建或导入稿件。选择模板能保留原稿套用风格；修改磁盘上的稿件可刷新舞台。外部 AI 能读取本工作区里的资料、来源、简报和往期作品。 | 作品、素材、知识和交付记录写入项目目录。重新打开工作区可以找回稿件，同一目录也能在原生窗口继续编辑。 |
| macOS 正式版和 Dev | 从 GitHub 下载正式 v2.0.0 ZIP 并在仓库外解压。包内 CLI 在加载 gray-matter 时抛出 ERR_MODULE_NOT_FOUND。Dev 候选实测原生桥接、菜单、托盘、深链接、画布、设置和活动工作区标签。 | 候选修复了只指定工作区时错误打开 App 内示例的情况。以指定工作区重新启动，读取工作区稿件。Dev 安装演练使用 Apple Silicon、macOS 14 及以上的本地签名候选件。 |

网页和本地端共用作品原稿、模板与画幅。网页下载作品或原稿是明确的跨端交接点。本机浏览器和桌面窗口共用 Studio 服务，能直接读写工作区。[工坊浏览器回归](../../tests/e2e/playground-first-use.spec.ts) · [桌面原生回归](../../tests/e2e/desktop-and-marketplace.spec.ts) · [工作区草稿恢复](../../tests/e2e/studio-draft-recovery.spec.ts)

## 顶栏与灵感雷达

旧桌面窗口在工作区选择器和标签栏重复显示工作区名。打开雷达后，模板、新闻、样稿和行业套件共用一个弹窗，筛选、语言和刷新又分别占行。候选把工作区标签、编辑、预览、AI 协作、设置与导出放在一条 48 像素高的工具栏。单工作区只显示一个名称，多工作区可切换、关闭和恢复草稿。作品分类收在作品集标题旁。

从左侧灵感雷达进入新闻页，画布让位于选题列表。标题链接直达原文，每条内容旁可生成带出处的草稿。类型、语言和刷新在同一行；选择 X 类别且暂无结果时才显示前往 X 的入口。「返回作品」、Esc 和切换左侧作品均可离开雷达。[雷达和工作区交互回归](../../tests/e2e/studio-and-export.spec.ts)

| 本地 Studio 验收 | 实测 |
| --- | --- |
| 1440 × 900 与 1024 × 900 | 采集 16 条真实新闻。在两种窗口宽度下，首条内容距页面顶部约 162 像素，无横向溢出。 |
| 390 × 844 | 左栏默认收起，可展开选题或作品。首条内容距顶部约 142 像素，页面宽度为 390 像素。使用 Chrome 触屏视口模拟。 |
| 官网模板交接 | 候选的瑞士网格链接在网页版选中 xhs-swiss-grid、3:4。桌面深链接在风格库定位同一套模板，可预览再应用。 |
| 本机启动 | 从独立工作区启动优先恢复其中的稿件。纯本地默认入口与桌面版使用用户文稿目录中的 Aimake 工作区，示例保存为可编辑的工作副本。 |

## 实际发现的问题与复测

P0 表示公开版本的主入口无法启动，P1 表示主任务失败或作品数据丢失，P2 表示仍可继续操作但界面给出误导或明显受阻。

| 优先级 | 复现与影响 | 候选状态及证据 |
| --- | --- | --- |
| P0 | 公开 v2.0.0 ZIP 在仓库外启动包内 CLI，即报缺少 gray-matter，工作台无法进入。 | Dev 的包内 CLI 可独立渲染，挂载 DMG 与解压 ZIP 的签名、运行时、OpenCode 项目配置已验收。正式 Release 需用下一份公开安装件重测。[已关闭的 Issue #36](https://github.com/chicogong/aimake-studio/issues/36) · [打包验收实现](../../scripts/build-macos-dmg.mjs) |
| P1 | 公开版从热点第一条 Google DeepMind 进入试做，页面显示 Karpathy 的 Vibe Coding。瑞士网格详情点做同款，URL 正确，实际显示 Apple Bento 和 16:9。 | 候选从热点进入原作品，再点「做同款」得到准确样稿、模板和画幅。1440px 和 390px 均走通。[Issue #49](https://github.com/chicogong/aimake-studio/issues/49) · [网页回归](../../tests/e2e/playground-first-use.spec.ts) |
| P1 | 公开版卡片编辑器改完标题，画布已变。刷新后回到原模板，无恢复入口。 | 候选在两个宽度都保留了编辑和当前同款稿。已有本地 Studio 回归也覆盖换服务端口后的未保存 Markdown。[Issue #90](https://github.com/chicogong/aimake-studio/issues/90) |
| P1 | 公开工坊的导出抽屉点 PNG 或 Markdown，Chrome 均未收到文件。桌面工具栏点 PNG 提示成功，实际仍无下载。同一浏览器可从工具栏下载 Markdown。 | 候选实收 2160 × 2880 PNG，HTML 与 Markdown 含两张原图和修改后的标题。另用 390px 视口离线打开交付读物，再从页尾下载可编辑含图原稿。[网页导出回归](../../tests/e2e/playground-first-use.spec.ts) |
| P1 | 公开工坊在 390px 下，左侧工作区挤走画布，页面主体测得 944px。首页的文档宽度为 409px，右上角控件越出屏幕。 | 候选首页与工坊文档均为 390px，打开作品即见画面，可切换编辑和预览。[Issue #75](https://github.com/chicogong/aimake-studio/issues/75) · [Issue #88](https://github.com/chicogong/aimake-studio/issues/88) |
| P1 | 公开雷达把 Karpathy 旧帖标作 2026-11-27 的消息。该帖编号编码的 UTC 时间为 2025-02-02 23:17。采入日期不能代替原文日期。 | 候选精选按原始发布日期筛选，核验稿保留来源。NASA 作品在独立样稿、网页和工作区内可回到原通报。[公开雷达](https://aimake.cc/api/radar.json) · [原帖](https://x.com/karpathy/status/1886192184808149383) · [时间编码实现](https://github.com/twitter-archive/snowflake/blob/snowflake-2010/src/main/scala/com/twitter/service/snowflake/IdWorker.scala) |
| P1 | 候选初测导入带两段口播的稿子，仅缩短第一张标题，下载后该页旁白消失。 | 已按源文本位置写回选中的表单字段。重新导入、改标题、刷新、下载，逐字节只有标题改变。回归覆盖重复页面、引用、两张图、自定义批注、代码块、行尾空格和 Windows 换行。[口播样稿](../../examples/zh-creator-flywheel.deck.md) · [逐字回归](../../tests/e2e/playground-first-use.spec.ts) |
| P1 | 本地 Studio 首次只选 NASA Markdown 文件导入，作品集显示四页，两个相对路径的 JPG 均缺失。 | 候选支持选择原稿及配图目录。实测导入两张照片、重新打开同一工作区，仍能得到相同图文。[带素材导入回归](../../tests/e2e/studio-curated-samples.spec.ts) |
| P2 | 公开版在浏览器拒绝写剪贴板后仍显示复制成功，导出按钮的提示还列出抽屉未提供的 PPTX 和口播视频。 | 候选分别确认富文本写入、纯文本回退、权限拒绝和无剪贴板。富文本内含四张卡片。网页交付菜单按实际可用的格式展示。[剪贴板回归](../../tests/e2e/playground-first-use.spec.ts) |
| P2 | 本地作品集显示「自媒体」的普通标题卡片，点击相同分类却消失。资料有两个同名版本时，阅读器也不能直接打开各自的原始快照。 | 候选按同一分类计算卡片标签与筛选结果。用数字 100 与 120 的两份同标题资料复测，点两个快照链接分别读到正确版本。[作品集与知识库回归](../../tests/e2e/studio-and-export.spec.ts) · [Issue #89](https://github.com/chicogong/aimake-studio/issues/89) |

## 初测记录：从素材、外部 AI 到交付

本表记录首次测试时的行为。2.1.0 随后增加了独立订阅进程、可选的模型研读、公众号草稿回读与 Telegram 通知。复测条件和真实账号验证进度见文首的「2.1.0 发布候选复测」。

| 能力 | 跑通的路径 | 当前使用条件和边界 |
| --- | --- | --- |
| 热点与订阅 | 用同一组含当日、过期、未来和无日期条目的受控 RSS，逐条核对 CLI、MCP 和 Studio。相同 URL 从 v1 更正为 v2，最新条目得到修订，两个版本都有快照。实际读取 NASA 公开 RSS，得到 11 月 29–30 日的三条新闻。 | 订阅由正在运行的 Studio 检查，启动时补采到期来源。实等五分钟触发一次请求，生成下次采集时间。切换工作区后只采集新工作区的来源，关闭后请求计数保持不变，系统中未配置独立任务。定时取源、定时调用模型成稿、定时公开发布是三个不同的验收动作。[订阅回归](../../tests/feed-scheduler.test.ts) · [采集与分发讨论](https://github.com/chicogong/aimake-studio/discussions/58) |
| 离线萃取与知识库 | 分别用含数字 17 和 29 的素材萃取简报，核对摘录内容、原行号、不可变快照和 Wiki 卡。重复或并发入库时，同标题版本仍可单独回读。 | 离线萃取使用本地规则摘录，实测模型调用为零。知识包支持按标题、路径、节点和链接取上下文。正文关键词「样品数量」在本次 CLI 查询中找不到焦点页。项目内的任意全文搜索仍有缺口。[萃取回归](../../tests/workspace-distill.test.ts) · [协作与上下文](../guides/AI_COLLABORATION_CONTEXT.zh-CN.md) |
| 外部 AI 与栏目记忆 | 在隔离的 Codex 配置中真实安装本地插件，列出 20 个 MCP 工具和 36 套模板。从包内样稿渲染 NASA 双图 HTML，在新会话按记录编号找回来源、交付路径和编辑手记。另一次真实模型会话，按上期「含‘根’字、九个字以内」的约定给出「太空里怎么给根浇水？」。 | 插件经本机 stdio MCP 与工作区交换内容，作者可在宿主选择模型。OpenCode v2 的配置、编辑通知与生命周期已测。此前试过的免费模型推理请求遇到 429。Studio 分镜助手的提案、确认写入和撤回另用受控模型响应验证。ACP 的标准 IDE 客户端兼容性仍需单独验收。[插件验收脚本](../../scripts/verify-plugin.mjs) · [跨会话记录](./2026-11-30-first-use-follow-up.md) |
| 模型成稿 | 在未配置模型的临时工作区运行 create，修复前生成一张占位卡并返回成功。修复后命令退出码为 3，返回 needsAiSetup，目录没有新增作品，已有作品的内容也保留。 | 在工作区配置 API 提供者后可以生成正文。显式选择离线骨架也可继续。定时采集观察到的模型请求数为零，自动提炼与自动成稿仍须单独触发。[CLI 成稿回归](../../tests/cli-create.test.ts) |
| 渠道交付 | 用真实 MCP 调用打包公众号、知乎、掘金和小红书用稿。收到了四份渠道用稿、两张 PNG、HTML、可编辑原稿、清单与回执。回执有原稿哈希、作品风格和引文，状态为 packaged。通过原生菜单命令的分发路径测试公众号复制，剪贴板受限时可以打开真实 HTML；两个作品的 PNG 图组下载文件名均带各自作品名。[桌面交付回归](../../tests/e2e/market-and-delivery.spec.ts) | 打开受支持的平台编辑入口仅记录 editor_opened。作者进入自己的账号核对后保存或发布。此次没有平台草稿 ID、公开作品 ID 或已发布 URL。请求直接公开发布会收到明确的错误。本次 pipeline publish 显示的 11 是 exports 目录的文件数。平台排期、跨平台自动发稿和无人值守的端到端发布尚须接入账号并逐渠道验收。[交付回归](../../tests/publisher.test.ts) · [发布方案 Issue #4](https://github.com/chicogong/aimake-studio/issues/4) |
| 移动 IM 和跨平台协作 | 在标准 UI、CLI、MCP 工具列表和 PR 文件清单中核查了移动消息入口。 | 微信私聊、飞书聊天、Telegram 收发以及 Postiz 排期目前属于可选连接器设计。GitHub PR #104 只改文档，未提供可配置的消息入口。公众号排版导出不能作为微信私聊助手的验收。未进行真实账号收发。[连接器 PR #104](https://github.com/chicogong/aimake-studio/pull/104) |
| 模板、组件与素材 | 目录包含 36 套模板、7 个行业套件。搜索「瑞士」有两个结果，应用后保留原稿。安装一个套件实际登记八个模板。修订版把按钮更新为「已安装」，展开套件后可以直接应用成员。CLI 已可搜到套件、识别重复安装，并按登记记录移除单模板。 | 模板仍缺独立的已安装列表和图形卸载入口。修改安装副本的 HTML 后完整性检查能识别差异，常规 render 仍采用内置同名模板。本地 Studio 的「素材与组件」现已验证 NASA 科技摄影和 Mermaid 可编辑流程图两项，支持查看许可、安装、插入、卸载，离线导出保留图片和图形。字体商品与第三方自助投稿尚待实现。[资源用法与实测](../guides/WORKSPACE_RESOURCES.zh-CN.md) [市场回归](../../tests/marketplace-and-remix.test.ts) · [模板征集 Issue #2](https://github.com/chicogong/aimake-studio/issues/2) |

## GitHub 核对

2026-11-30 通过仓库 API 读完 82 条 Issue、19 个 PR、8 条 Discussion。Issue 有 49 条开放、33 条已关闭。PR 有 11 个开放、8 个已合并。8 条 Discussion 均开放。以下议题状态以 GitHub 为准，验收结果取自对应运行环境。例如 #36 与 #49 已关闭，公开安装件或网站依然能复现故障。[Issue 列表](https://github.com/chicogong/aimake-studio/issues) · [PR 列表](https://github.com/chicogong/aimake-studio/pulls) · [Discussion 列表](https://github.com/chicogong/aimake-studio/discussions)

| 开放 PR | 核对内容 |
| --- | --- |
| [#109](https://github.com/chicogong/aimake-studio/pull/109)、[#108](https://github.com/chicogong/aimake-studio/pull/108)、[#105](https://github.com/chicogong/aimake-studio/pull/105) | 桌面资料阅读、设置与工作区标签、macOS 构建运行器、Retina 托盘图标。新公开包的验收需从公开下载入口开始。 |
| [#107](https://github.com/chicogong/aimake-studio/pull/107)、[#106](https://github.com/chicogong/aimake-studio/pull/106)、[#91](https://github.com/chicogong/aimake-studio/pull/91) | 导出就绪探测、搜索空结果反馈、桌面与 Playground 竖屏体验。候选市场现已为没有命中的搜索词显示空结果提示。 |
| [#104](https://github.com/chicogong/aimake-studio/pull/104)、[#101](https://github.com/chicogong/aimake-studio/pull/101) | 移动 IM 和订阅分发设计，以及共享证据的 LinkedIn/Shorts 双稿示例。两者均未合并。 |
| [#102](https://github.com/chicogong/aimake-studio/pull/102)、[#100](https://github.com/chicogong/aimake-studio/pull/100)、[#99](https://github.com/chicogong/aimake-studio/pull/99) | 中文题材、科技插图和 Google AI Studio 导入的设计改动。示例、图稿和产品已上线功能分别验收。 |

近期已合入的视觉规范、海外分发策略、数据图表及证据示例、渠道命令校验、导出路径修复，分别由 [PR #92](https://github.com/chicogong/aimake-studio/pull/92)、[PR #78](https://github.com/chicogong/aimake-studio/pull/78)、[PR #86](https://github.com/chicogong/aimake-studio/pull/86)、[PR #85](https://github.com/chicogong/aimake-studio/pull/85) 和 [PR #84](https://github.com/chicogong/aimake-studio/pull/84) 跟踪。较早的创作资源图、科技样稿和工作台分发说明见 [PR #77](https://github.com/chicogong/aimake-studio/pull/77)、[PR #65](https://github.com/chicogong/aimake-studio/pull/65)、[PR #76](https://github.com/chicogong/aimake-studio/pull/76)。

### 开放 Issue 涉及哪些任务

| 任务 | 本轮关联与待办 | 已核对的开放 Issue |
| --- | --- | --- |
| 首用与工作台 | 本轮覆盖工坊改稿、窄屏、草稿恢复及原生窗口。命令可发现性、不同模式的面板和首次引导还有独立议题。 | [#20](https://github.com/chicogong/aimake-studio/issues/20)、[#29](https://github.com/chicogong/aimake-studio/issues/29)、[#34](https://github.com/chicogong/aimake-studio/issues/34)、[#62](https://github.com/chicogong/aimake-studio/issues/62)、[#66](https://github.com/chicogong/aimake-studio/issues/66)、[#67](https://github.com/chicogong/aimake-studio/issues/67)、[#74](https://github.com/chicogong/aimake-studio/issues/74)、[#88](https://github.com/chicogong/aimake-studio/issues/88)、[#90](https://github.com/chicogong/aimake-studio/issues/90)、[#95](https://github.com/chicogong/aimake-studio/issues/95)、[#98](https://github.com/chicogong/aimake-studio/issues/98) |
| 素材、订阅与来源 | 本轮覆盖定时取源、同 URL 修订与来源快照。长视频采集、Office 文档导入和互动热度排序有各自的验收条件。 | [#15](https://github.com/chicogong/aimake-studio/issues/15)、[#22](https://github.com/chicogong/aimake-studio/issues/22)、[#28](https://github.com/chicogong/aimake-studio/issues/28)、[#35](https://github.com/chicogong/aimake-studio/issues/35)、[#44](https://github.com/chicogong/aimake-studio/issues/44)、[#64](https://github.com/chicogong/aimake-studio/issues/64)、[#68](https://github.com/chicogong/aimake-studio/issues/68)、[#69](https://github.com/chicogong/aimake-studio/issues/69)、[#71](https://github.com/chicogong/aimake-studio/issues/71)、[#73](https://github.com/chicogong/aimake-studio/issues/73)、[#96](https://github.com/chicogong/aimake-studio/issues/96) |
| 知识、AI 与工作区 | 本轮覆盖无模型路径、跨会话记忆及同标题快照。目录移动、标准客户端和更多模型仍需专项覆盖。 | [#11](https://github.com/chicogong/aimake-studio/issues/11)、[#27](https://github.com/chicogong/aimake-studio/issues/27)、[#32](https://github.com/chicogong/aimake-studio/issues/32)、[#41](https://github.com/chicogong/aimake-studio/issues/41)、[#97](https://github.com/chicogong/aimake-studio/issues/97)、[#103](https://github.com/chicogong/aimake-studio/issues/103) |
| 模板、样稿与栏目 | 本轮覆盖 3:4 样稿、科技栏目和作品集分类。独立渠道版本、外部格式导入及更多版式另行跟踪。 | [#2](https://github.com/chicogong/aimake-studio/issues/2)、[#26](https://github.com/chicogong/aimake-studio/issues/26)、[#33](https://github.com/chicogong/aimake-studio/issues/33)、[#87](https://github.com/chicogong/aimake-studio/issues/87)、[#89](https://github.com/chicogong/aimake-studio/issues/89)、[#93](https://github.com/chicogong/aimake-studio/issues/93)、[#94](https://github.com/chicogong/aimake-studio/issues/94) |
| 导出、音视频与交付 | 本轮实收网页 PNG、离线 HTML、可编辑原稿及四渠道交付文件。音色、旁白、剪辑和真实平台草稿有独立议题。 | [#3](https://github.com/chicogong/aimake-studio/issues/3)、[#4](https://github.com/chicogong/aimake-studio/issues/4)、[#14](https://github.com/chicogong/aimake-studio/issues/14)、[#31](https://github.com/chicogong/aimake-studio/issues/31)、[#38](https://github.com/chicogong/aimake-studio/issues/38)、[#39](https://github.com/chicogong/aimake-studio/issues/39)、[#40](https://github.com/chicogong/aimake-studio/issues/40)、[#43](https://github.com/chicogong/aimake-studio/issues/43)、[#72](https://github.com/chicogong/aimake-studio/issues/72) |
| 安装、交付与项目 | 正式安装件与 Dev 候选分开实测。桌面签名、公证、跨平台包及官网发布需以公开产物验收。 | [#1](https://github.com/chicogong/aimake-studio/issues/1)、[#5](https://github.com/chicogong/aimake-studio/issues/5)、[#21](https://github.com/chicogong/aimake-studio/issues/21)、[#60](https://github.com/chicogong/aimake-studio/issues/60)、[#61](https://github.com/chicogong/aimake-studio/issues/61) |

33 条已关闭 Issue 中，桌面依赖、热点同款传参与本次公开版复现相关；并发采集、渠道命令和模板示例可对应到已合并的 PR。验证旧问题须记录所测安装件和网页版本。[桌面依赖 #36](https://github.com/chicogong/aimake-studio/issues/36) · [同款传参 #49](https://github.com/chicogong/aimake-studio/issues/49) · [相关合并 PR #85](https://github.com/chicogong/aimake-studio/pull/85) · [全部已关闭 Issue](https://github.com/chicogong/aimake-studio/issues?q=is%3Aissue%20is%3Aclosed)

### Discussion 跟踪

| 讨论 | 与本次验收的关系 |
| --- | --- |
| [#58 定时采集与多平台草稿交付](https://github.com/chicogong/aimake-studio/discussions/58)、[#7 热点采集 RFC](https://github.com/chicogong/aimake-studio/discussions/7) | 2.1.0 已验证关闭 Studio 后的定时采集与模型研读。受控端点验证了公众号草稿回读和 Telegram 通知，真实账号的草稿与消息仍待验收。 |
| [#47 桌面端体验](https://github.com/chicogong/aimake-studio/discussions/47)、[#57 端到端创作参考](https://github.com/chicogong/aimake-studio/discussions/57) | 为真实入口、来源检查、改稿及交付分别保留证据。其中跨端无损接续需要原稿能找到或内嵌实际配图。 |
| [#8 设计系统与多格式展示](https://github.com/chicogong/aimake-studio/discussions/8)、[#63 研发路线](https://github.com/chicogong/aimake-studio/discussions/63) | 体现模板与多格式创作的方向。实际验收已覆盖套件安装、作品导出，以及两项精选外部资源的安装、插入与卸载。字体和第三方自助投稿仍待实现。 |
| [#6 产品介绍](https://github.com/chicogong/aimake-studio/discussions/6)、[#46 招募贡献者](https://github.com/chicogong/aimake-studio/discussions/46) | 两项都面向社区。它们说明项目目标与参与方式，当前可交付的能力见上表。 |

## 候选构建验收

首轮候选的 `pnpm verify` 通过，含 225 项单元与集成测试、43 项浏览器端到端测试。验证器挂载了 Dev DMG 并解压 ZIP，在仓库外运行包内渲染器。Apple Silicon 实机上的 AppKit 窗口通过了原生菜单、深链接、桥接、设置和画布检查。另用同一个本地服务打开浏览器和桌面窗口，两端均显示「科技图刊」和独立雷达页。手机宽度使用浏览器模拟，正式网站与 GitHub 安装包仍需发布后复测。

## 复测时怎样确认修复

1. 用新的 Chrome 浏览器上下文，在 1440px 和 390px 宽度各从官网首页进入一次。选中作品后，对照作者、标题、画幅、图片及来源，修改第二页标题，再刷新。收到实际下载文件后，断网打开 HTML 和原稿核对图片，并逐字比对只改标题前后的源文件。[工坊回归](../../tests/e2e/playground-first-use.spec.ts)
2. 桌面包按新用户方式在仓库外解压或挂载。使用空工作区启动，导入带相对路径图片的项目文件夹，关闭后重新打开。记录包版本、工作区路径和启动日志，保留导入前后的来源与图片数量。[桌面工作区回归](../../tests/e2e/studio-curated-samples.spec.ts)
3. 验收发布时核对交付清单和回执，并从目的平台确认草稿 ID 或公开作品 URL。验收无人值守时关闭 Studio，单独观察是否仍然采集、是否有模型请求、是否有平台回执。[渠道回归](../../tests/publisher.test.ts) · [订阅回归](../../tests/feed-scheduler.test.ts)

## 从示例开始的独立复测

第一位独立体验者在 1440 × 900 与 390 × 844 的浏览器中保存工作区署名、刷新后恢复主题，从插件选择 Codex CLI 交接知识整理任务，并打开 NASA 四页图刊。实收四张 2160 × 2880 PNG，下载的第一张和本地成品逐字节一致。断网打开交付 HTML 后，四页正文和两张照片可读。体验中发现三个具体问题：侧栏被窄屏资料页盖住、知识整理任务显示「自定义任务」、PNG 下载时变成 file.png。候选已分别加入侧栏遮罩与焦点管理、具名知识任务和按作品取下载名的回归。[界面与按钮记录](./2026-11-30-studio-design.zh-CN.md) · [交付回归](../../tests/e2e/market-and-delivery.spec.ts)

预制「科技图刊」可以从官网候选首页下载，或在本机的新建工作区中直接使用。解压后的两期 HTML 能在断网环境打开，随稿保留三张不同的原图。示例留存两份编辑手记，可通过 MCP 为下一次创作取回当期版式与编辑决定。空白工作区提供来源核验、主题综述、持续跟踪三类笔记；同名创建和已有笔记外部更新都会保留原文件。复测还发现重新采集会覆盖人工编写的索引，现在重新生成只更新标记区，前后的说明继续保留。[示例入门](../guides/STARTER_WORKSPACE.zh-CN.md) · [知识笔记与引用回归](../../tests/e2e/author-and-knowledge.spec.ts) · [新建与离线验收](../../tests/e2e/workspace-starters.spec.ts)

第二轮独立体验核对了两篇笔记的十处本地文件与行号，实际点击其中两处，并从模板写、改、保存、刷新、重读了自己的持续跟踪笔记。首屏原先只引导新建作品，现已补上「从模板建笔记」直接入口。图片区提供三张有署名的素材；编辑者在自己的稿件第 2 页实际复用了 Ohalo 照片，示例原稿与图片原始字节保留。[图片素材回归](../../tests/e2e/workspace-images.spec.ts)

第三轮独立会话在 390 和 1440 像素宽度收起侧栏后，从左下进入作者资料及设置，修改署名并在刷新后核对。两种宽度都能从空白工作区中央直接打开三种笔记模板。体验者也从候选官网下载了示例 ZIP，24 个文件通过校验，解压后的两份 HTML 在断网浏览器各显示四页。

### 后续事项的验收顺序

| 顺序 | 跟踪事项 | 可验收的结果 |
| --- | --- | --- |
| 公开入口 | 桌面安装 #36、#53 与 PR #108、#109，在线同款 #49 | 从新的公开地址获取安装件并离开仓库启动；真实手机从官网进入指定稿，改一页、刷新、取得可打开的成品。 |
| 连续创作 | 竖版画布 #88、#90，知识来源 #103、局部改稿 #97、系列设计 #93、#94 | 同一份原稿在三个入口保留画幅和照片；新会话按来源行和上期手记回读；改稿回滚时其他页面保持原文。 |
| 渠道与市场 | 平台交接 #38、#43、定时采集讨论 #58、IM 提案 PR #104、剪辑集成 #14 | 用经授权的平台测试账号获取草稿或消息回执；以真实账号验证时区、重复发送和失败恢复。为第三方资源或组件优先验证一项可安装、可归属、可卸载的真实资源。 |
