import fs from 'node:fs/promises';
import path from 'node:path';
import type { MarketplaceTemplateEntry } from '../../marketplace/index.js';
import type { FeaturedWork } from '../featured-works.js';
import { newsExpiresAt, recentNews } from '../../samples/catalog.js';
import { extractTemplatePaletteFromCss, type TemplatePalette } from './palette.js';

export interface PlaygroundTemplatePayload {
  id: string;
  name: MarketplaceTemplateEntry['name'];
  aspect: MarketplaceTemplateEntry['aspect'];
  width: number;
  height: number;
  category: MarketplaceTemplateEntry['category'];
  styleFamily: string;
  description: MarketplaceTemplateEntry['description'];
  palette: TemplatePalette;
  css: string;
}

export interface PlaygroundWorkEntry {
  sampleKey: string;
  title: string;
  thumbnail: string;
  meta: string;
  expiresAt: number;
}

export const DEFAULT_STARTER_DECK = [
  '---',
  'title: 我的第一张卡片',
  'template: xhs-swiss-grid',
  'aspect: 3:4',
  '---',
  '',
  '# 我的第一张卡片',
  '',
  '- 写下你想分享的一件事。',
].join('\n');

export const STARTER_SAMPLES: Record<string, string> = {
  agent: `---
title: "Next Craft: 2026 工业美学与极简触觉交互"
template: apple-bento-launch
locale: zh-CN
aspect: 16:9
author: Aimake Studio
handle: "@aimake"
---

<!-- scene: intro | layout: metrics | eyebrow: INDUSTRIAL DESIGN 2026 | cite: Next Craft Keynote -->
# Next Craft: 2026 工业美学与极简触觉交互
## 少，但更好：重构数字硬件与物理世界的触感连接

\`\`\`metric
- 极窄机身轮廓: 0.8 mm (航空铝精密 CNC 切削)
- 微米触觉回馈: 120 Hz (超低延迟微震引擎)
- 黄金分割比例: 1:1.618 (永恒留白视觉呼吸)
- 沉浸阅读续航: 36 小时 (超低功耗端侧常驻)
\`\`\`

---

<!-- scene: compare | layout: comparison | eyebrow: DESIGN PHILOSOPHY -->
# 繁杂冗余的塑料外壳 vs 纯粹克制的金属一体成型

\`\`\`compare
繁杂冗余的过去 :: 无意义的炫技式参数拼凑 | 繁重杂乱的视觉装饰 | 违背直觉的学习门槛
纯粹克制的未来 :: 专注核心功能的本质提炼 | 沉稳内敛的触觉微交互 | 零门槛的自然使用体验
\`\`\`

---

<!-- scene: code | layout: code | eyebrow: ONE-CLICK EXPORT -->
# 原生交付物一键直出

- 微软原生可编辑 OOXML .pptx
- 微信公众号纯内联富文本，样式零丢失
- 3x 超清无损视网膜图卡与 60fps 动效短视频

\`\`\`bash
aimake render decks/next-craft.deck.md -f pptx -o NextCraft.pptx
aimake render decks/next-craft.deck.md -f png -o dist/
\`\`\`
`,

  next_craft: `---
title: "Next Craft: 2026 工业美学与极简触觉交互"
template: apple-bento-launch
locale: zh-CN
aspect: 16:9
author: Aimake Studio
handle: "@aimake"
---

<!-- scene: intro | layout: metrics | eyebrow: INDUSTRIAL DESIGN 2026 | cite: Next Craft Keynote -->
# Next Craft: 2026 工业美学与极简触觉交互
## 少，但更好：重构数字硬件与物理世界的触感连接

\`\`\`metric
- 极窄机身轮廓: 0.8 mm (航空铝精密 CNC 切削)
- 微米触觉回馈: 120 Hz (超低延迟微震引擎)
- 黄金分割比例: 1:1.618 (永恒留白视觉呼吸)
- 沉浸阅读续航: 36 小时 (超低功耗端侧常驻)
\`\`\`

---

<!-- scene: compare | layout: comparison | eyebrow: DESIGN PHILOSOPHY -->
# 繁杂冗余的塑料外壳 vs 纯粹克制的金属一体成型

\`\`\`compare
繁杂冗余的过去 :: 无意义的炫技式参数拼凑 | 繁重杂乱的视觉装饰 | 违背直觉的学习门槛
纯粹克制的未来 :: 专注核心功能的本质提炼 | 沉稳内敛的触觉微交互 | 零门槛的自然使用体验
\`\`\`
`,

  bauhaus: `---
title: "无印之物：包豪斯百年回响与触感设计哲学"
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: Aimake Design Lab
handle: "@aimake"
---

<!-- scene: intro | layout: metrics | eyebrow: SWISS GRID · 3:4 | cite: Bauhaus Centenary -->
# 无印之物：包豪斯百年回响与触感设计哲学
## 形式追随功能，触觉重返物理世界：写给严肃创作者的静心读本

\`\`\`metric
- 经典网格比例: 1958 (严谨版面数学)
- 纯质纸张肌理: 120g (天然书写触感)
- 裸脊锁线装订: 180° (完全平摊阅读)
- 视觉减法法则: 100% (剔除浮夸多余修饰)
\`\`\`

- **形式追随功能**：一件作品的优美，取决于它是否诚实地服务于其核心功能，而非繁复空洞的修辞。
- **物理世界的触觉重塑**：在像素闪烁的时代，墨香与纸纤维的温润触感，依然是人类深层专注的锚点。

---

<!-- scene: quote | layout: quote | eyebrow: DIETER RAMS -->
# 少，但更好 (Weniger, aber besser)

> “好的设计是创新的，好的设计是实用的，好的设计是美学的，好的设计是使产品易于理解的，好的设计是克制的。”
> —— 迪特·拉姆斯 (Dieter Rams)
`,

  digital_declutter: `---
title: "数字断联指南：在过度互联的时代重获深度专注"
template: wechat-editorial-article
locale: zh-CN
aspect: 16:9
author: Aimake Studio
handle: "@aimake"
---

<!-- scene: hook | layout: metrics | eyebrow: CULTURE & ESSAY | cite: Deep Focus -->
# 数字断联指南：在过度互联的时代重获深度专注
## 关闭无休止的信息轰炸，在纸页与晨光间重新安放内心的秩序

\`\`\`metric
- 每日弹窗轰炸: 120+ 次 (深度注意力粉碎)
- 晨间无屏幕实践: 2 小时 (重获掌控感)
- 深度专注提升: 3.5 倍 (心流状态回归)
\`\`\`

- **信息肥胖症的反思**：我们被海量的推送、群聊和碎片热点包围，大脑习惯了即时刺激，却失去了深入思考的能力。
- **建立物理边界**：将手机置于视线之外，准备一本实体纸质笔记本，给自己的晨间与入睡前留出完整的静默时光。

---

<!-- scene: guide | layout: comparison | eyebrow: THREE RULES -->
# 深度断联的三个实用法则

\`\`\`compare
规则一：物理隔离 :: 工作台只保留单一任务书与笔 | 手机与社交软件常态静音
规则二：批量处理 :: 每日仅固定两次查阅邮件与通讯 | 告别随叫随到的焦虑反射
规则三：纸质输出 :: 在开始敲击键盘前，先用纸笔手绘思维骨架与逻辑流
\`\`\`
`,

  mental_models: `---
title: "高维思考：5 个终身受用的物理学决策模型"
template: x-zukai-quad
locale: zh-CN
aspect: 1:1
author: Aimake Thinking Lab
handle: "@aimake"
---

<!-- scene: intro | layout: metrics | eyebrow: MENTAL MODELS 2026 | cite: Physics of Thinking -->
# 高维思考：5 个终身受用的物理学决策模型
## 从第一性原理到负熵架构，用客观世界的本质规律指导关键抉择

\`\`\`metric
- 底层公理化: 0 假设 (从物理原点推导)
- 负熵注入率: +85% (持续建立系统秩序)
- 反脆弱增益: 3.2x (在不确定性中获益)
\`\`\`

- **第一性原理**：打破类比与从众心理，把问题剥离到最基础的物理事实，再从底层往上推演解法。
- **系统的负熵流**：任何封闭系统都会自发走向混乱（熵增），只有持续引入外部高质量输入，才能维持秩序与生命力。

---

<!-- scene: matrix | layout: comparison | eyebrow: DECISION FRAMEWORK -->
# 传统盲从思维 vs 物理学决策模型

\`\`\`compare
传统经验主义 :: 别人怎么做我就怎么做 | 停留在表面现象的修修补补 | 害怕波动与变化
底层本质思维 :: 追问底层物理规律与因果链 | 建立抗脆弱与自我进化的负熵闭环 | 在波动中持续受益
\`\`\`
`,

  solopreneur: `---
title: "单人独角兽：极简主义者的商业增长飞轮"
template: linkedin-exec-carousel
locale: zh-CN
aspect: 4:5
author: Aimake Growth
handle: "@aimake"
---

<!-- scene: intro | layout: metrics | eyebrow: SOLOPRENEUR FLYWHEEL | cite: Modern Business -->
# 单人独角兽：极简主义者的商业增长飞轮
## 现金流第一、深度知识资产沉淀、确定性交付：单人业务的长期主义法则

\`\`\`metric
- 团队规模约束: 仅限 1 人 (零管理内耗)
- 净利润率维持: 85%+ (极轻资产架构)
- 资产复利周期: 10 年+ (本地私有知识沉淀)
\`\`\`

- **极简即力量**：不追求盲目的团队扩张与融资烧钱，保持轻资产与高自由度，将精力倾注在不可替代的个人作品中。
- **作品驱动增长**：每一个高质量交付物都是自动化运转的品牌大使，带来持续且自发的口碑裂变。

---

<!-- scene: steps | layout: comparison | eyebrow: 3 MILESTONES -->
# 单人独角兽的三个跃升阶段

\`\`\`compare
阶段 01：打磨锐利单品 :: 解决 1 个真实痛点 | 验证用户付费意愿与极高满意度
阶段 02：搭建知识资产库 :: 沉淀标准化工作流与设计系统 | 实现端到端自动化直出
阶段 03：被动现金流闭环 :: 持续复利生长 | 拥有完整的个人时间掌控权
\`\`\`
`,

  gemini: `---
title: "Google DeepMind Antigravity (AGY) & Gemini 4 架构演进"
template: apple-bento-launch
locale: zh-CN
aspect: 16:9
author: Google DeepMind & Aimake
handle: "@deepmind"
---

<!-- scene: intro | layout: metrics | eyebrow: DEEPMIND 2026 INFLECTION -->
# Google DeepMind Antigravity (AGY) & Gemini 4: 架构演进与自主 Agentic 时代
## 从被动聊天问答到全自主 Agentic 操作系统 · 纯本地物理沙盒与集群编排

\`\`\`metric
- 全量推理上下文: 100M+ Token (全生命周期沉淀)
- 本地执行权限: 100% 物理隔离安全沙盒 (Zero-Cloud)
- 自主协作体系: 24h 异步自愈 Swarm 编排
- 软件交付范式: 纯声明式意图直达交付物
\`\`\`

---

<!-- scene: compare | layout: comparison | eyebrow: PARADIGM SHIFT -->
# 传统被动聊天 vs AGY 全自主 Agentic 操作系统

\`\`\`compare
传统聊天问答 :: 单次问答记忆丢失 | 用户频繁充当人肉剪贴板 | 无法触达操作系统真实环境
AGY 操作系统 :: 持续运行后台工作流 | 自主探索、调试与闭环验证 | 实体工具与本地知识库深度结合
\`\`\`

---

<!-- scene: code | layout: code | eyebrow: ONE COMMAND -->
# 终端一行命令启动 Antigravity 自主编排

\`\`\`bash
# 激活本地 AGY Agentic 运行时与知识外脑
agy session start --workspace ~/Documents/Aimake

# 自动挂载 36 套设计系统并执行多模态实时渲染
aimake render decks/gemini-agy-deepmind-inflection.deck.md -f png -o dist/
\`\`\`
`,

  blackfriday: `---
title: "2026 黑五 AI 算力与订阅终极省钱指南"
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: Aimake Studio
handle: "@aimake.cc"
---

<!-- scene: intro | layout: metrics | eyebrow: BLACK FRIDAY 2026 -->
# 2026 黑五 AI 算力与订阅终极省钱指南
## 算力平权下的超级个体采购清单 · 告别云端月租杀熟，拥抱纯本地资产

\`\`\`metric
- 算力成本降幅: 82% (API 通缩大洗牌)
- 离线硬件折扣: M4 Max / RTX 5090 黑五直降
- 终身会员红利: 纯本地工具 0 月租复利
- 规避云端杀熟: 100% 避坑一次性黑盒订阅
\`\`\`

- **算力通缩大变局**：前沿模型 API 价格一年内下跌超过 80%，盲目续费云端月租已成最大浪费。
- **投资端侧算力与本地数据**：与其每年支付几千美元租借云端黑盒，不如置办本地高显存主机。

---

<!-- scene: compare | layout: comparison | eyebrow: SPENDING STRATEGY -->
# 黑五避坑消费策略：租借算力 vs 沉淀资产

\`\`\`compare
盲目跟风租借 :: 订阅数十个包装壳产品 | 聊天记录四处散落 | 次月停付数据立即失效
精明超级个体 :: 一次性置办端侧大内存主机 | 核心资料留存纯本地 Markdown | 配合按量结算前沿 API
\`\`\`
`,

  gemini_en: `---
title: "Google DeepMind Antigravity: The Agentic OS Inflection"
template: apple-bento-launch
locale: en-US
aspect: 16:9
author: Google DeepMind
handle: "@deepmind"
---

<!-- scene: intro | layout: metrics | eyebrow: DEEPMIND 2026 -->
# Google DeepMind Antigravity: The Next Frontier in Agentic Systems
## Moving beyond prompt-response loops into 24/7 autonomous engineering agents

\`\`\`metric
- Context Capacity: 100M+ Tokens (Zero Context Loss)
- Local Sandbox Security: 100% Air-Gapped Physical Isolation
- Subagent Collaboration: 24/7 Self-Healing Swarm Tasks
- Workflow Speedup: 12x Faster from Idea to Production
\`\`\`

- **Continuous Cognitive Memory**: Retain your entire repository lifecycle without lossy sliding windows.
- **Local-First Safety Invariants**: Sandboxed tool evaluation eliminates data exfiltration risks.
`,

  token: `---
title: 跑完超 1000 亿 Token 后：超级个体的纯本地创作飞轮
template: apple-dark-keynote
locale: zh-CN
aspect: 16:9
author: Chico Gong
handle: "@chicogong"
---

<!-- scene: hook | layout: metrics | eyebrow: BENCHMARK 2026 -->
# 为什么纯本地 LLM Wiki 是超级个体最深的护城河？
## 告别一次性聊天消耗，让每一篇笔记产生复利

\`\`\`metric
- 处理 Token: 1000 亿+ (大规模实战)
- 沉淀知识卡片: 1,840 篇 (本地 Markdown)
- 一稿多出介质: 5 种 (图文+长文+PPT+视频)
\`\`\`

- **知识蒸馏与复利累加**：灵感不再随聊天窗口关闭而蒸发，Markdown 知识库成为自主生长的个人资产。
- **微信排版零折腾**：一键生成纯净内联 CSS，无需借助任何第三方编辑器，杜绝防盗链与格式错乱。

---

<!-- scene: matrix | layout: comparison | eyebrow: CREATOR WORKFLOW -->
# 创作者的两种工作流对比

\`\`\`compare
传统搬运工模式 :: 在各个社交平台手动排版 | 复制粘贴格式错乱 | 素材分散在不同网盘
超级个体飞轮 :: 统一在 Aimake 工作区沉淀笔记 | 确定性排版内核秒级编译 | 资产回流形成知识图谱
\`\`\`
`,

  podcast: `---
title: 午夜播客 · 告别 AI 废话的四语种 Style DNA
template: video-cinema-talk
locale: zh-CN
aspect: 9:16
author: Aimake Studio
handle: "@aimake.cc"
fps: 30
secondsPerSlide: 5
---

<!-- scene: hook-cover | layout: metrics | eyebrow: VIDEO AS CODE 2026 -->
# 为什么 2026 年视频创作者必须告别“黑盒生成”？
## 拥抱剪映 / CapCut 6 轨白盒化二次创作自由

\`\`\`metric
- 6 轨时间轴: 100% (画面·字幕·人声·BGM)
- 时间标尺精度: 1 μs (微秒级对齐)
- 二次剪辑自由: 无损可调 (白盒交付)
\`\`\`

- **痛点不是无法生成，而是生成后无法局部修改**：错一个字只能重新消耗算力重烤 MP4。
- **确定性白盒交付**：声明式 Markdown 秒级编译为剪映与 CapCut 原生 6 轨工程。

::: speech
用纯文本写脚本，一键编译出剪映与 CapCut 的原生多轨工程文件，让创作者重掌时间轴主权。
:::

---

<!-- scene: six-tracks | layout: comparison | eyebrow: 工业级时间轴体系 -->
# 标准 6 轨音画对齐矩阵

\`\`\`compare
传统黑盒视频 :: 音画混缩为单一轨道 | 字幕烧录在像素内无法修改 | 音量配乐无法独立混音
Aimake 6轨工程 :: 视觉与音频独立分层 | 词级时间戳矢量字幕 | 智能 Ducking 旁白动态避让
\`\`\`

::: speech
底板轨承载高清卡片，花字与词级字幕轨精准同步，下方是纯净旁白轨与智能降鸭 BGM。
:::
`,

  mcp: `---
title: Anthropic MCP 协议与开放外脑架构白皮书
template: linkedin-exec-carousel
locale: zh-CN
aspect: 4:5
author: Chico Gong
handle: "@chicogong"
---

<!-- scene: intro | layout: metrics | eyebrow: MCP PROTOCOL 2026 -->
# 为什么 MCP 是连接 AI 与本地资产的终极接口？
## 从封闭孤岛到开放互联 · 打造属于自己的数字大脑

\`\`\`metric
- 互联数据源: 48+ (本地工具与知识库)
- 协议延迟: < 5ms (本地 IPC 通信)
- 权限控制: 100% (颗粒化本地授权)
\`\`\`

- **消除上下文碎片**：统一通过标准化 JSON-RPC 暴露本地文件、Git 仓库与排版引擎。
- **保护核心数据主权**：所有交互均在本地沙箱完成验证，无敏感信息泄露至第三方云端。

---

<!-- scene: comp | layout: comparison | eyebrow: ENTERPRISE ARCHITECTURE -->
# 传统插件体系 vs 标准 MCP 协议

\`\`\`compare
传统专属插件 :: 各家 LLM 生态各自为政 | 无法跨模型迁移 | 调试运维成本居高不下
Anthropic MCP :: 开放标准一套代码多端适配 | 兼容 Claude、OpenCode 与 Codex | 原生可组合与热插拔
\`\`\`
`,

  embodied: `---
title: 具身智能的世界模型演进：空间感知与动作决策
template: poster-risograph
locale: zh-CN
aspect: 1:1
author: Chico Gong
handle: "@chicogong"
---

<!-- scene: physical | layout: metrics | eyebrow: ROBOTICS 2026 -->
# 物理世界大模型与具身智能突破
## 空间感知、触觉反馈与动作决策统一编译

\`\`\`metric
- 推理帧率: 120 FPS (闭环控制)
- 控制精度: 0.1 mm (灵巧操作)
- 零样本泛化: 94.2% (跨实体架构)
\`\`\`

- **统一世界表征**：从像素空间到连续物理动作轨迹的端到端可微分预测。
- **模拟到现实零间隙**：基于高保真物理仿真器完成百亿步强化学习训练。
`,

  architecture: `---
title: Aimake v1.0 多端编译引擎架构
template: ppt-linear-dark
locale: zh-CN
aspect: 16:9
author: Chico Gong
---

<!-- scene: arch-flow | layout: diagram | eyebrow: MERMAID PIPELINE -->
# 单一 Markdown 驱动全渠道视觉分发
## Mermaid 流程图 + 代码高亮 + 结构化指标在浏览器零后端直出

\`\`\`mermaid
flowchart LR
  MD[Markdown 原稿] --> Parser{AST 解析器}
  Parser -->|36 套皮肤| Slide[HTML5 舞台]
  Parser -->|离线向量| SVG[Mermaid 图表]
  Slide --> Output([PPTX · PDF · PNG · 公众号])
\`\`\`

---

<!-- scene: arch-code | layout: code | eyebrow: TYPESCRIPT SDK -->
# 开放模块化 API，三行接入工作流
## 支持 Mermaid 图表、Highlight.js 高亮与 Marp / Slidev 一键导入

\`\`\`typescript
import { importExternalMarkdownDeck, compileDeckToHtml } from 'aimake-studio';

const converted = importExternalMarkdownDeck(rawMarpOrSlidevMarkdown);
const html = await compileDeckToHtml(converted.markdown, { template: 'ppt-linear-dark' });
\`\`\`
`,

  launch: `---
title: Aimake 2.2 全新发布：本地优先的多模态创作工作台
template: apple-dark-keynote
locale: zh-CN
aspect: 16:9
author: Aimake Team
---

<!-- scene: keynote | layout: quote | eyebrow: PRODUCT LAUNCH -->
# 为超级个体与高产团队打造的终极创作底座
## 零后端依赖 · 16+ AI 助手兼容 · 一稿五出

> 真正的效率，是让每一次深度思考都自带多模态传播力。 — Aimake Manifesto
`,

  'agent-en': `---
title: 2026 AI Agent Architecture: Monoliths to Closed Loops
template: apple-bento-launch
locale: en-US
aspect: 16:9
author: Chico Gong
handle: "@chicogong"
---

<!-- scene: intro | layout: metrics | eyebrow: ARCHITECTURE 2026 -->
# Why Chatbot Wrappers Are Disappearing Fast
## From one-off Q&A consumption to deterministic multimodal assets

\`\`\`metric
- Delivery Latency: < 1.2s (-75%)
- Local Data Privacy: 100% (Zero-Cloud)
- Multimodal Outputs: 5 Media (Native Layout)
\`\`\`

---

<!-- scene: compare | layout: comparison | eyebrow: PARADIGM SHIFT -->
# Generic LLM Chatbots vs Aimake Studio

\`\`\`compare
Generic Chatbot :: Ephemeral tabs, lost inspiration | Rigid format, non-editable outputs | Cloud privacy leaks
Aimake Closed-Loop :: Local Karpathy LLM Wiki compound interest | One draft to WeChat, XHS, PDF & Video | 100% On-Device Sovereignty
\`\`\`

---

<!-- scene: code | layout: code | eyebrow: ONE COMMAND -->
# Single Command Driving All AI Coding Assistants

- Native support for Claude Code, OpenCode, Codex & AGY
- 7 modular production skills directly saved to workspace

\`\`\`bash
aimake new my-launch --template apple-bento-launch
aimake render deck.md -f pptx -o launch.pptx
\`\`\`
`,

  'deepseek-en': `---
title: DeepSeek-R1 Local Distillation & Private Knowledge Base
template: xhs-swiss-grid
locale: en-US
aspect: 3:4
author: Aimake Studio
handle: "@aimake.cc"
---

<!-- scene: intro | layout: metrics | eyebrow: DEEPSEEK R1 2026 -->
# Why Every Creator Needs On-Device LLM Distillation
## Zero cloud dependency · 100% Local data retention · Millisecond latency

\`\`\`metric
- Distillation Ratio: 92% (Edge Runnable)
- Single Turn Latency: < 120ms (M4 Max)
- Privacy Risk: 0% (Fully Offline)
\`\`\`

- **Eliminate API compute anxiety**: Run quantized DeepSeek-R1 locally via Ollama with 98% reduced costs.
- **Inject private style DNA**: Transform raw Markdown study notes into personalized visual cards instantly.
`,

  'podcast-ja': `---
title: ミッドナイト・ポッドキャスト · AI特有の常套句を脱却する4言語 Style DNA
template: video-cinema-talk
locale: ja-JP
aspect: 9:16
author: Aimake Studio
handle: "@aimake.cc"
fps: 30
secondsPerSlide: 5
---

<!-- scene: hook-cover | layout: metrics | eyebrow: VIDEO AS CODE 2026 -->
# なぜ2026年の動画クリエイターは「ブラックボックス生成」から脱却すべきなのか？
## CapCut / 剪映 6トラック完全ホワイトボックス編集の自由度

\`\`\`metric
- 6トラック構成: 100% (映像・字幕・ナレーション・BGM)
- タイムライン精度: 1 μs (マイクロ秒同期)
- 再編集の自由度: ロスレス完全調整 (ホワイトボックス)
\`\`\`

::: speech
テキストから CapCut のマルチトラックプロジェクトを瞬時にコンパイルし、クリエイターが時間軸の主権を取り戻します。
:::
`,

  'flywheel-ko': `---
title: 1000억 토큰 실전 검증: 슈퍼 인디비주얼을 위한 온디바이스 창작 플라이휠
template: apple-dark-keynote
locale: ko-KR
aspect: 16:9
author: Chico Gong
handle: "@chicogong"
---

<!-- scene: hook | layout: metrics | eyebrow: BENCHMARK 2026 -->
# 왜 로컬 LLM 위키가 슈퍼 인디비주얼의 가장 강력한 해자일까요?
## 일회성 대화 소비를 끝내고, 모든 노트를 복리 자산으로 전환

\`\`\`metric
- 누적 토큰 처리: 1000억+ (대규모 실전 검증)
- 축적된 지식 카드: 1,840편 (로컬 마크다운)
- 1회 작성 다채널 출력: 5종 매체 (카드뉴스·PDF·PPT·비디오)
\`\`\`

- **지식 증류와 복리 효과**: 챗 창을 닫아도 영감이 증발하지 않고 마크다운 지식 그래프로 성장합니다.
- **클라우드 종속 제로**: 100% 로컬 샌드박스에서 즉각 렌더링되어 프라이버시가 완벽히 보장됩니다.
`,
  karpathy_wiki: `---
title: "Andrej Karpathy: 为什么纯本地 LLM Wiki 是超级个体第二大脑？"
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: Andrej Karpathy (@karpathy)
handle: "@karpathy"
---

<!-- scene: intro | layout: metrics | eyebrow: 知识护城河 2026 -->
# 为什么纯本地 LLM Wiki 是超级个体最深的护城河？
## 告别一次性聊天消耗，让每一篇笔记在本地产生永久复利

\`\`\`metric
- 上下文沉淀: 100% (终生记忆无遗忘)
- 知识检索延迟: 0 ms (零网络物理端侧)
- 云端订阅月费: $0.00 (纯本地物理私有)
- 一稿多渠道分发: 5 种 (图文·PPT·视频·长文)
\`\`\`

- **告别云端黑盒租赁**：将知识、灵感与上下文固化在纯本地 Markdown，形成自主可控的资产飞轮。
- **端侧模型即时唤醒**：配合本地 Agent 与参数化设计引擎，秒级编译全渠道交付物料。

---

<!-- scene: compare | layout: comparison | eyebrow: PARADIGM SHIFT -->
# 传统云端聊天 vs 纯本地 LLM Wiki

\`\`\`compare
传统云端聊天 :: 聊天记录随窗口关闭蒸发 | 频繁遭遇月租与限额 | 数据留存云端存在隐私隐患
本地 LLM Wiki :: 每一轮思考自动沉淀为卡片 | 纯本地端侧零等待 | 实体化 Skill 伴随终生
\`\`\`
`,
};

STARTER_SAMPLES.creator = STARTER_SAMPLES.token;
STARTER_SAMPLES.poster = STARTER_SAMPLES.embodied;
STARTER_SAMPLES.deepseek = STARTER_SAMPLES.karpathy_wiki;
STARTER_SAMPLES['deepseek-en'] = STARTER_SAMPLES.gemini_en;
STARTER_SAMPLES['gemini-agy'] = STARTER_SAMPLES.gemini;
STARTER_SAMPLES['black-friday'] = STARTER_SAMPLES.blackfriday;

export function escapeJsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/<\/script>/gi, '<\\/script>');
}

export async function loadPlaygroundTemplatePayloads(
  templates: MarketplaceTemplateEntry[],
  packageRoot: string
): Promise<PlaygroundTemplatePayload[]> {
  return Promise.all(
    templates.map(async (tpl) => {
      const tplDir = path.join(packageRoot, 'templates', tpl.id);
      let css = '';
      try {
        css = await fs.readFile(path.join(tplDir, 'styles.css'), 'utf8');
      } catch {
        css = '';
      }
      if (!css) {
        try {
          const html = await fs.readFile(path.join(tplDir, 'template.html'), 'utf8');
          const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
          if (styleMatch) css = styleMatch[1];
        } catch {
          css = '';
        }
      }
      return {
        id: tpl.id,
        name: tpl.name,
        aspect: tpl.aspect,
        width: tpl.width || 1920,
        height: tpl.height || 1080,
        category: tpl.category,
        styleFamily: tpl.styleFamily,
        description: tpl.description,
        palette: extractTemplatePaletteFromCss(css),
        css,
      };
    })
  );
}

export function serializePlaygroundWorks(
  featuredWorks: FeaturedWork[],
  asOf?: Date
): PlaygroundWorkEntry[] {
  return recentNews(featuredWorks, asOf).map((work) => ({
    sampleKey: work.key,
    title: work.title,
    thumbnail: work.thumbnailUrl,
    meta:
      work.news.publishedAt.slice(5).replace('-', '.') +
      ' · ' +
      (work.format === 'cards' ? '图文' : '演示') +
      ' · ' +
      work.pages +
      ' 页',
    expiresAt: newsExpiresAt(work.news),
  }));
}

export function buildPlaygroundSamples(featuredWorks: FeaturedWork[]): Record<string, string> {
  return {
    starter: DEFAULT_STARTER_DECK,
    ...STARTER_SAMPLES,
    ...Object.fromEntries(featuredWorks.map((work) => [work.key, work.markdown])),
  };
}
