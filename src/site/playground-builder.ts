import { readHandoffPage, writeHandoffPage } from '../workspace/draft-handoff.js';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { MarketplaceTemplateEntry } from '../marketplace/index.js';
import { WORKSPACE_INTERACTION_CSS, WORKSPACE_THEME_CSS } from '../studio/calm-ui/theme.js';
import { lucideIcon } from '../studio/calm-ui/icons.js';
import { embeddedCoverPattern, maxEmbeddedCoverLength } from '../renderer/embedded-cover.js';
import { readerCss, readerScript, readerViewport } from '../renderer/html-reader.js';
import { readerCitation, readerCitationElement } from '../renderer/reader-citation.js';
import { composePhotoEssayPage, isPhotoEssay, photoEssayCss } from '../renderer/photo-essay.js';
import type { FeaturedWork } from './featured-works.js';
import { newsExpiresAt, recentNews } from '../samples/catalog.js';

declare const __JSZIP_BROWSER_SOURCE__: string;

export interface PlaygroundBundleData {
  templates: Array<{
    id: string;
    name: Record<string, string>;
    aspect: string;
    width: number;
    height: number;
    category: string;
    styleFamily: string;
    description: Record<string, string>;
    palette: { bg: string; surface: string; ink: string; accent: string };
    css: string;
  }>;
}

export function extractTemplatePaletteFromCss(css: string): {
  bg: string;
  surface: string;
  ink: string;
  accent: string;
} {
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  const block = rootMatch ? rootMatch[1] : css;
  const pick = (varName: string, fallback: string) => {
    const m = block.match(new RegExp(`--${varName}\\s*:\\s*([^;\\n]+)`));
    return m ? m[1].trim() : fallback;
  };
  return {
    bg: pick('bg', '#121216'),
    surface: pick('surface', '#1c1e26'),
    ink: pick('ink', '#f4f4f6'),
    accent: pick('accent', '#18181b'),
  };
}

const STARTER_SAMPLES: Record<string, string> = {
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





export async function buildWebPlaygroundHtml(
  templates: MarketplaceTemplateEntry[],
  packageRoot: string,
  options: { brandMark?: string; featuredWorks?: FeaturedWork[]; asOf?: Date } = {}
): Promise<string> {
  const templatePayloads = await Promise.all(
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

  const jsonTemplates = JSON.stringify(templatePayloads).replace(/<\/script>/gi, '<\\/script>');
  const featuredWorks = options.featuredWorks ?? [];
  const works = recentNews(featuredWorks, options.asOf).map((work) => ({
    sampleKey: work.key,
    title: work.title,
    thumbnail: work.thumbnailUrl,
    meta: work.news.publishedAt.slice(5).replace('-', '.') + ' · ' + (work.format === 'cards' ? '图文' : '演示') + ' · ' + work.pages + ' 页',
    expiresAt: newsExpiresAt(work.news),
  }));
  const jsonWorks = JSON.stringify(works).replace(/<\/script>/gi, '<\\/script>');
  const samples = {
    starter: ['---', 'title: 我的第一张卡片', 'template: xhs-swiss-grid', 'aspect: 3:4', '---', '', '# 我的第一张卡片', '', '- 写下你想分享的一件事。'].join('\n'),
    ...STARTER_SAMPLES,
    ...Object.fromEntries(featuredWorks.map((work) => [work.key, work.markdown])),
  };
  const jsonSamples = JSON.stringify(samples).replace(/<\/script>/gi, '<\\/script>');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aimake 在线工坊 · 零安装交互式体验 (Live Web Playground)</title>
  <meta name="description" content="无需下载安装，在浏览器中直接体验 Aimake（爱创）36 套高颜值设计系统与多模态编译排版。写 Markdown，实时编译幻灯片，一键复制微信公众号富文本或导出作品。" />
  ${options.brandMark ? `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(options.brandMark)}" />` : ''}
  <script>
    (function () {
      var appearance = 'system';
      try {
        var saved = localStorage.getItem('aimake-playground-appearance') || localStorage.getItem('aimake-theme');
        if (['system', 'light', 'paper', 'dark'].includes(saved)) appearance = saved;
      } catch (_) {}
      document.documentElement.dataset.theme = appearance;
    })();
  </script>
  <style>
    ${WORKSPACE_THEME_CSS}
    :root {
      --topbar-height: 52px;
      --workbar-height: 44px;
      --stage-bg: #f4f4f1;
      --chrome-bg: #fafaf9;
      --sidebar-bg: #ffffff;
      --surface: #ffffff;
      --surface-subtle: #f1f1ee;
      --surface-hover: rgba(24, 24, 27, 0.05);
      --border: rgba(24, 24, 27, 0.08);
      --border-strong: rgba(24, 24, 27, 0.16);
      --ink: #18181b;
      --ink-secondary: #52525b;
      --ink-muted: #71717a;
      --accent: #18181b;
      --accent-hover: #27272a;
    }
    :root[data-theme="dark"] {
      --stage-bg: #141416;
      --chrome-bg: #18181b;
      --sidebar-bg: #1c1c20;
      --surface: #222226;
      --surface-subtle: #27272c;
      --surface-hover: rgba(255, 255, 255, 0.07);
      --border: rgba(255, 255, 255, 0.09);
      --border-strong: rgba(255, 255, 255, 0.18);
      --ink: #f4f4f5;
      --ink-secondary: #a1a1aa;
      --ink-muted: #71717a;
      --accent: #fafaf9;
      --accent-hover: #ffffff;
    }
    @media (prefers-color-scheme: dark) {
      :root[data-theme="system"] {
        --stage-bg: #141416;
        --chrome-bg: #18181b;
        --sidebar-bg: #1c1c20;
        --surface: #222226;
        --surface-subtle: #27272c;
        --surface-hover: rgba(255, 255, 255, 0.07);
        --border: rgba(255, 255, 255, 0.09);
        --border-strong: rgba(255, 255, 255, 0.18);
        --ink: #f4f4f5;
        --ink-secondary: #a1a1aa;
        --ink-muted: #71717a;
        --accent: #fafaf9;
        --accent-hover: #ffffff;
      }
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; height: 100%;
      background: var(--stage-bg); color: var(--ink);
      font-family: var(--font-sans); font-size: var(--text-body); line-height: 1.45;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    button, input, select, textarea {
      font-family: inherit; color: inherit;
    }
    .ic, .lucide-icon {
      width: 14px; height: 14px;
      display: inline-block; vertical-align: middle; flex-shrink: 0;
    }
    .ic-sm { width: 12px; height: 12px; }
    .ic-lg { width: 16px; height: 16px; }

    /* Chrome and shared actions */
    header.pg-topbar {
      height: var(--topbar-height);
      background: var(--chrome-bg);
      border-bottom: 1px solid var(--border);
      display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center;
      gap: 10px;
      padding: 0 16px;
      z-index: 60;
      position: relative;
      user-select: none;
    }

    .topbar-left {
      display: flex; align-items: center; gap: 8px; min-width: 0;
    }
    .plain-action, .icon-btn, .cat-pill, .loop-step {
      min-height: var(--control-size); padding: 0 10px; border: 0;
      background: transparent; border-radius: var(--radius-sm); color: var(--ink-secondary);
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      flex-shrink: 0; cursor: pointer; font-size: var(--text-ui); font-weight: var(--weight-control); white-space: nowrap;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .plain-action:hover, .icon-btn:hover, .cat-pill:hover, .loop-step:hover {
      background: var(--surface-hover); color: var(--ink);
    }
    .plain-action:disabled { opacity: 0.45; cursor: not-allowed; }
    .plain-action[hidden] { display: none; }
    .card-image-actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; }
    .card-image-actions .plain-action { min-height:36px; }
    @media (pointer: coarse) { .card-image-actions .plain-action { min-height:44px; } }
    #btn-open-draft { margin-inline-start: auto; }
    .pg-dialog {
      width: min(440px, calc(100% - 32px)); padding: 22px;
      background: var(--surface); color: var(--ink); border: 1px solid var(--border);
      border-radius: var(--radius-md); font: inherit; box-shadow: var(--shadow-lg);
    }
    .pg-dialog::backdrop { background: rgba(0, 0, 0, 0.36); backdrop-filter: blur(4px); }
    .pg-dialog form, .pg-dialog-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .pg-dialog form { justify-content: space-between; }
    .pg-dialog h2 { margin: 0; font-size: 16px; }
    .pg-dialog p { color: var(--ink-muted); line-height: 1.65; font-size: 13px; }
    .pg-dialog a { text-decoration: none; }
    .icon-btn { width: var(--control-size); padding: 0; }
    .pg-brand {
      display: flex; align-items: center; gap: 8px;
      text-decoration: none; color: var(--ink);
      white-space: nowrap; min-width: 0;
    }
    .pg-brand .brand-token { flex: none; }
    .pg-brand strong {
      font-size: 13.5px; line-height: 1.2; font-weight: 650; letter-spacing: -0.02em;
      overflow: hidden; text-overflow: ellipsis;
    }

    .loop-stepper {
      display: inline-flex; align-items: center; justify-content: center; gap: 2px;
      background: var(--surface-subtle); padding: 2px; border-radius: 8px;
      border: 1px solid var(--border);
    }
    .loop-step {
      min-height: 28px; padding-inline: 12px; border-radius: var(--radius-sm); font-size: 12.5px;
    }
    .loop-step.active {
      color: var(--ink); font-weight: 600; background: var(--surface); box-shadow: var(--shadow-sm);
    }
    .editor-tab-btn.active, .cat-pill.active, .card-slide-pill.active {
      color: var(--ink); font-weight: 650; background: var(--surface-hover);
    }

    /* Right Controls */
    .topbar-right {
      display: flex; align-items: center; gap: 6px; justify-self: end; min-width: 0;
    }
    .topbar-aspect-select {
      appearance: none; -webkit-appearance: none;
      height: var(--control-size); padding: 0 26px 0 10px; border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background-color: var(--surface);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2352525b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat; background-position: right 8px center;
      color: var(--ink-secondary); font-size: 12.5px; font-weight: 500; cursor: pointer;
      transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
    }
    .topbar-aspect-select:hover { border-color: var(--border-strong); color: var(--ink); background-color: var(--surface-subtle); }

    .btn {
      height: var(--control-size); padding: 0 var(--space-3); border-radius: var(--radius-sm);
      border: 1px solid var(--border); background: var(--surface);
      color: var(--ink); font-size: var(--text-ui); font-weight: var(--weight-control);
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      white-space: nowrap; transition: all 0.15s ease;
    }
    .btn:hover {
      background: var(--surface-subtle); border-color: var(--border-strong);
    }
    .btn-primary, #btn-open-export {
      background: var(--accent); color: var(--accent-ink); font-weight: var(--weight-strong);
      border-radius: var(--radius-sm); padding-inline: 12px;
    }
    .btn-primary:hover, #btn-open-export:hover {
      background: var(--accent-hover); color: var(--accent-ink);
    }
    .pg-select-compat {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      border: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    @media (max-width: 980px) {
      .topbar-right > .plain-action:not(#btn-open-export) .btn-text { display: none; }
    }
    .pg-workbar {
      display: grid; grid-template-columns: 1fr minmax(0, auto) 1fr; align-items: center;
      height: var(--workbar-height); padding-inline: 16px;
      background: var(--chrome-bg); border-top: 1px solid var(--border);
    }
    .pg-workbar .pg-stage-dock { grid-column: 2; }
    .pg-workbar .workbar-left { grid-column: 1; justify-self: start; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .pg-workbar .workbar-right { grid-column: 3; justify-self: end; display: flex; align-items: center; gap: 6px; }
    .workbar-hint { font-size: 11.5px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 920px) { .workbar-hint { display: none; } }
    .pg-appearance { position: relative; display: inline-grid; place-items: center; }
    .pg-appearance select {
      position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;
    }
    .pg-appearance:has(select:focus-visible) { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
    /* 2. Main Studio Shell */
    .shell-body {
      display: flex;
      height: calc(100% - var(--topbar-height) - var(--workbar-height));
      width: 100%; position: relative; overflow: hidden;
    }

    /* 2.1 Left Collapsible Sidebar */
    .sidebar {
      width: 256px; flex-shrink: 0;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border);
      display: flex; flex-direction: column; height: 100%;
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1), margin-left 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative; z-index: 40; user-select: none;
    }
    .sidebar.collapsed:not(.mobile-open) { visibility: hidden; }
    .sidebar.collapsed {
      width: 0 !important; margin-left: -256px !important;
      overflow: hidden; border-right: none;
    }
    .sidebar-scroll {
      flex: 1; overflow-y: auto; overflow-x: hidden;
      padding: 10px 10px 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .sidebar-scroll::-webkit-scrollbar { width: 4px; }
    .sidebar-scroll::-webkit-scrollbar-thumb {
      background: rgba(127, 127, 127, 0.2); border-radius: 2px;
    }
    .category-pills {
      display: flex; align-items: center; gap: 4px; flex-shrink: 0;
      overflow-x: auto; scrollbar-width: none; padding: 2px 0;
    }
    .category-pills::-webkit-scrollbar { display: none; }
    .cat-pill { padding-inline: 6px; }

    .nav-group { display: flex; flex-direction: column; gap: 4px; }
    .nav-group-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 4px 6px; font-size: 11px; font-weight: 600; color: var(--ink-muted);
      text-transform: uppercase; letter-spacing: 0.05em;
    }
    .nav-list { display: flex; flex-direction: column; gap: 3px; }
    .plain-action.sample-row {
      width: 100%;
      min-height: 59px;
      padding: 7px 5px;
      justify-content: flex-start;
      align-items: center;
      gap: 10px;
      text-align: left;
    }
    .sample-row .nav-item-main { min-width: 0; }
    .sample-row .nav-item-title { white-space: normal; line-height: 1.35; }
    .sample-row .nav-item-sub { padding-top: 3px; font-size: 11.5px; }
    .sample-row[aria-current="true"] .nav-item-title { font-weight: 700; }
    .work-thumbnail {
      display: block;
      width: 50px;
      height: 42px;
      flex: 0 0 auto;
      object-fit: cover;
      border-radius: 4px;
    }

    .nav-item-title {
      display: block;
      font-size: 13px; font-weight: 550; color: var(--ink);
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .nav-item-badge {
      font-size: 9.5px; font-family: var(--font-mono); padding: 1px 5px;
      border-radius: 4px; background: rgba(127, 127, 127, 0.14); color: var(--ink-muted); flex-shrink: 0;
    }
    .nav-item-sub {
      display: block;
      font-size: 11px; color: var(--ink-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .sidebar-footer {
      padding: 10px 12px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; background: var(--sidebar-bg);
    }
    .skill-badge-btn {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 11px; color: var(--ink-muted); border: none; background: transparent;
      cursor: pointer; padding: 2px 4px; border-radius: 4px;
    }
    .skill-badge-btn:hover { color: var(--ink); }

    /* 2.2 Editor Pane: Card Form First (Zero Intimidation) */
    .editor-pane {
      width: 420px; flex-shrink: 0;
      background: var(--sidebar-bg); border-right: 1px solid var(--border);
      display: flex; flex-direction: column; height: 100%; min-width: 0;
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 30;
    }
    .editor-tabs-bar {
      min-height: 42px; padding: 0 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      border-bottom: 1px solid var(--border);
    }
    .editor-segmented { display: inline-flex; gap: 3px; }

    /* Card Mode Form View */
    #card-editor-pane {
      flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px;
    }
    #card-editor-pane.hidden { display: none !important; }
    .card-pills-row {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px;
    }
    .card-slide-pills {
      display: flex; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none;
    }
    .card-slide-pills::-webkit-scrollbar { display: none; }
    .card-slide-pill { min-width: 30px; }
    .card-field {
      display: flex; flex-direction: column; gap: 4px;
    }
    .card-field label {
      font-size: 11px; font-weight: 600; color: var(--ink-secondary); letter-spacing: 0.02em;
    }
    .card-input, .card-textarea {
      width: 100%; border-radius: var(--radius-sm); border: 1px solid var(--border);
      background: var(--surface); color: var(--ink); padding: 7px 10px; font-size: 12.5px;
      transition: border-color 0.14s ease; box-sizing: border-box;
    }
    .card-input:focus, .card-textarea:focus {
      border-color: var(--border-strong); background: var(--surface-elev);
    }
    .card-textarea { resize: vertical; line-height: 1.5; font-family: inherit; }

    /* Source Mode Editor View (Advanced) */
    #source-editor-wrap {
      flex: 1; display: flex; flex-direction: column; min-height: 0;
    }
    #source-editor-wrap.hidden { display: none !important; }
    .editor-head {
      height: 36px; padding: 0 12px;
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      border-bottom: 1px solid var(--border); font-size: 11px; color: var(--ink-muted);
      background: var(--sidebar-bg);
    }
    .editor-head-left { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .editor-head-title { font-weight: 600; color: var(--ink); font-size: 11.5px; }
    .snippet-chips {
      display: flex; align-items: center; gap: 3px; overflow-x: auto; scrollbar-width: none;
    }
    .snippet-chips::-webkit-scrollbar { display: none; }
    .chip-btn { min-height: 26px; padding-inline: 6px; font-size: 11px; }
    .editor-code-container {
      flex: 1; display: flex; min-height: 0; position: relative; background: var(--sidebar-bg);
    }
    .editor-gutter {
      width: 40px; padding: 12px 6px 12px 0; text-align: right;
      font-family: var(--font-mono); font-size: 11.5px; line-height: 1.6;
      color: var(--ink-muted); user-select: none; border-right: 1px solid var(--border);
      background: var(--sidebar-bg); overflow: hidden;
    }
    .editor-textarea-wrapper { flex: 1; display: flex; min-height: 0; position: relative; }
    #md-input {
      width: 100%; height: 100%; padding: 12px 14px; margin: 0; border: none;
      background: transparent; color: var(--ink); font-family: var(--font-mono);
      font-size: 12.5px; line-height: 1.6; resize: none; white-space: pre; overflow: auto;
    }
    .editor-footer {
      height: 28px; padding: 0 12px; border-top: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between;
      font-size: 11px; color: var(--ink-muted); background: var(--sidebar-bg);
    }

    /* Preview layout */
    .stage-pane {
      flex: 1; min-width: 0; min-height: 0;
      display: grid; grid-template-rows: 42px minmax(0, 1fr);
      background: var(--stage-bg); overflow: hidden; padding: 0 20px;
    }
    .stage-status-bar {
      display: flex; align-items: center; gap: 6px; min-width: 0;
      font-size: 12px; color: var(--ink-secondary);
    }
    #status-deck-name {
      flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;
      white-space: nowrap; color: var(--ink);
    }
    .stage-tools {
      display: flex; align-items: center; gap: 4px; margin-left: auto; flex: none;
    }
    .status-tactile-select { font: inherit; padding-inline: 4px; }

    .stage-viewport { width: 100%; height: 100%; min-height: 0; }
    #preview-frame { display: block; width: 100%; height: 100%; border: 0; }

    .pg-stage-dock {
      justify-self: center; align-self: center;
      display: flex; align-items: center; justify-content: center; gap: 4px;
      user-select: none;
    }
    .pg-slide-indicator {
      padding: 0 4px; color: var(--ink-secondary); font-size: 11px;
      font-variant-numeric: tabular-nums; white-space: nowrap;
    }
    .pg-quick-actions, .pg-zoom-actions {
      display: flex; align-items: center; flex: none;
    }
    .pg-dock-divider { height: 14px; border-left: 1px solid var(--border-strong); }
    .pg-dock-icon-btn { width: 26px; padding: 0; }
    .pg-dock-icon-btn-danger:hover { color: var(--hot); }

    /* 3. Drawers & Modals (Radar, Templates, Export, Context) */
    .drawer-backdrop {
      position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      z-index: 9000; opacity: 0; pointer-events: none; transition: opacity 220ms ease;
    }
    .drawer-backdrop.show { opacity: 1; pointer-events: auto; }

    .side-drawer {
      position: fixed; top: 0; right: -560px; width: 540px; max-width: 94vw; height: 100%;
      background: var(--sidebar-bg); border-left: 1px solid var(--border);
      box-shadow: -16px 0 48px -8px rgba(0, 0, 0, 0.65);
      display: flex; flex-direction: column; z-index: 9001;
      transition: right 240ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .side-drawer[inert] { visibility: hidden; }
    .side-drawer.show { right: 0; }
    .drawer-header {
      height: 48px; padding: 0 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-shrink: 0;
    }
    .drawer-title-group { display: flex; align-items: center; gap: 8px; }
    .drawer-title { margin: 0; font-size: 13.5px; font-weight: 650; color: var(--ink); }
    .drawer-body {
      flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px;
    }
    .source-list { margin: 0; padding-top: 4px; list-style: none; gap: 0; }
    .source-list li { display: grid; gap: 4px; padding: 14px 0; overflow-wrap: anywhere; }
    .source-list li + li { border-top: 1px solid var(--border); }
    .source-list strong { font-size: 12px; font-weight: 650; }
    .source-list span, .source-list a { font-size: 12px; color: var(--ink-secondary); }
    .source-list a { text-underline-offset: 3px; }
    .source-list a:hover { color: var(--ink); }
    .drawer-search-box {
      position: relative; width: 100%; margin-bottom: 4px; flex-shrink: 0;
    }
    .drawer-search-input {
      width: 100%; height: 32px; padding: 0 10px 0 32px; border-radius: var(--radius-sm);
      border: 1px solid var(--border); background: var(--surface); color: var(--ink);
      font-size: 12px; box-sizing: border-box;
    }
    .drawer-search-icon {
      position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
      color: var(--ink-muted); pointer-events: none;
    }

    /* Template Cards in Drawer */
    .template-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;
    }
    .drawer-card {
      border: 0; border-radius: 5px; background: transparent; padding: 5px;
      text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 6px;
    }
    .drawer-card:hover, .drawer-card.active { background: var(--surface-hover); }
    .drawer-card.active .drawer-card-title { text-decoration: underline; text-underline-offset: 3px; }
    .drawer-thumb-box {
      height: 110px; border-radius: 8px; overflow: hidden; position: relative;
      display: flex; align-items: center; justify-content: center;
    }
    .drawer-thumb-img {
      width: 100%; height: 100%; object-fit: cover;
    }
    .drawer-card-top {
      display: flex; align-items: center; justify-content: space-between; gap: 4px;
    }
    .drawer-card-title { font-size: 12px; font-weight: 600; color: var(--ink); }
    .drawer-card-aspect {
      font-size: 10px; font-variant-numeric: tabular-nums; color: var(--ink-secondary);
    }
    .drawer-card-desc { font-size: 11px; color: var(--ink-muted); line-height: 1.4; }

    /* Export Drawer Option Cards */
    .export-option-card {
      padding: 6px 0 14px; display: flex; align-items: center; justify-content: space-between;
      gap: 12px; border-bottom: 1px solid var(--border);
    }
    .export-option-left {
      display: flex; align-items: center; gap: 10px;
    }
    .export-option-title { font-size: 12.5px; font-weight: 600; color: var(--ink); }
    .export-option-desc { font-size: 11px; color: var(--ink-muted); }
    #png-download-link, #png-zip-link { color: var(--ink); font-size: 11px; text-decoration: underline; }

    /* 4. Global Toast Notification */
    #toast {
      position: fixed; bottom: 56px; left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: #18181b; color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 999px; padding: 8px 18px; font-size: 12px; font-weight: 550;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5);
      opacity: 0; transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none; z-index: 10002; white-space: nowrap;
    }
    #toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

    .fullscreen-mode #preview-frame {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      border: none; border-radius: 0; z-index: 9999;
    }
    .fullscreen-mode .pg-stage-dock {
      position: fixed; z-index: 10001; bottom: 12px; left: 50%;
      transform: translateX(-50%); padding: 0 6px; background: var(--sidebar-bg);
    }
    .spin { animation: spin 0.8s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .playground-note { color: var(--ink-secondary); font-size: 11px; }
    #shell-body[data-pane="preview"] .editor-pane { display: none; }
    @media (max-width: 1040px) {
      .toolbar-shortcuts { display: none; }
    }
    @media (max-width: 760px) {
      :root { --topbar-height: 92px; }
      header.pg-topbar {
        display: grid; grid-template: 45px 38px / minmax(0, 1fr) auto;
        gap: 2px 6px; padding: 0 8px;
      }
      .topbar-left { gap: 5px; }
      .pg-brand { min-width: 0; flex-shrink: 1; }
      .pg-brand strong { overflow: hidden; text-overflow: ellipsis; }
      .topbar-right { grid-column: 2; grid-row: 1; gap: 4px; }
      .loop-stepper { grid-column: 1 / -1; grid-row: 2; justify-self: center; }
      .loop-step { min-height: 29px; }
      .playground-note { display: none; }
      .sidebar {
        position: absolute; left: 0; top: 0; width: min(280px, 88vw);
        display: none; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
      }
      .sidebar.mobile-open { display: flex; }
      .sidebar.mobile-open.collapsed { width: min(280px, 88vw) !important; margin-left: 0 !important; }
      .editor-pane { width: 100%; border-right: 0; }
      #shell-body[data-pane="editor"] .stage-pane { display: none; }
      .stage-pane { grid-template-rows: 38px minmax(0, 1fr); padding: 0 8px; }
      .stage-status-bar { gap: 4px; }
      .stage-tools { gap: 1px; }
      .pg-workbar { grid-template-columns: auto minmax(0, 1fr); column-gap: var(--space-2); }
      .pg-workbar .pg-stage-dock { gap: 2px; }

      .pg-quick-actions, .pg-zoom-actions, .pg-dock-divider { display: none; }
      #card-editor-pane { padding: 10px; }
      .card-pills-row > div { min-width: 0; }
      .editor-footer { min-height: 28px; height: auto; gap: 6px; }
      #toast { max-width: calc(100% - 16px); white-space: normal; }
    }

    @media (max-width: 360px) {
      #pg-view-mode .pg-dock-label { display: none; }
    }
    @media (pointer: coarse) {
      .pg-workbar .pg-appearance, .pg-topbar :is(.icon-btn,.plain-action,.loop-step), .pg-stage-dock .plain-action,
      .side-drawer .btn, .pg-dialog .btn { min-height: var(--touch-size); min-width: var(--touch-size); }
      .card-input, .card-textarea { font-size: 16px; }
    }
    @media (max-width: 760px) and (pointer: coarse) {
      :root { --topbar-height: 96px; --workbar-height: 48px; }
      header.pg-topbar { grid-template-rows: 46px 46px; }
      .stage-pane { grid-template-rows: 40px minmax(0, 1fr); }
    }
    ${WORKSPACE_INTERACTION_CSS}
  </style>
</head>
<body>
  <!-- 1. Top Chrome (46px Frosted Translucent Studio Header) -->
  <header class="pg-topbar">
    <div class="topbar-left">
      <button class="icon-btn" id="btn-toggle-sidebar" title="收起/展开样稿栏 (⌘\)" aria-label="切换样稿栏" aria-controls="pg-sidebar">
        ${lucideIcon('panelLeft', 'ic ic-lg')}
      </button>

      <a href="/" class="pg-brand" aria-label="Aimake 爱创工坊首页">
        ${options.brandMark ?? ''}
        <strong>Aimake 爱创工坊</strong>
      </a>

      <span class="playground-note" style="padding:2px 7px;border-radius:5px;background:var(--surface-subtle);border:1px solid var(--border);">体验馆</span>
      <button type="button" class="plain-action" id="btn-restore-draft" data-testid="pg-restore-draft" hidden>恢复上次草稿</button>
    </div>

    <!-- Center: Minimal 2-Mode Switcher (Preview First) -->
    <nav class="loop-stepper" aria-label="视图切换">
      <button class="loop-step active" id="step-stage" data-testid="pg-mode-preview" title="沉浸大画布预览">预览</button>
      <button class="loop-step" id="step-author" data-testid="pg-mode-edit" title="编辑文字、原稿或配图">编辑</button>
    </nav>

    <!-- Right: 4 Crisp Controls -->
    <div class="topbar-right">
      <button class="plain-action" id="btn-open-templates" data-testid="pg-open-templates" aria-label="选择模板">
        ${lucideIcon('layoutGrid')}
        <span class="btn-text">模板</span>
      </button>

      <select class="topbar-aspect-select" id="aspect-select" aria-label="画幅比例">
        <option value="auto" selected>自动画幅</option>
        <option value="3:4">3:4 小红书</option>
        <option value="4:5">4:5 长图</option>
        <option value="16:9">16:9 宽屏</option>
        <option value="9:16">9:16 竖屏</option>
        <option value="1:1">1:1 方图</option>
      </select>

      <button type="button" class="plain-action" id="btn-local-ai" aria-haspopup="dialog" title="转交本地工坊与多 Agent 协作">
        ${lucideIcon('wand')}
        <span class="btn-text">本地工坊</span>
      </button>

      <button class="plain-action" id="btn-open-export" title="导出公众号富文本、PNG、PDF 或原稿">
        ${lucideIcon('upload')}
        <span>导出</span>
      </button>

      <select class="pg-select-compat" id="sample-select" title="载入示范原稿"></select>
      <select class="pg-select-compat" id="template-select" title="切换 36 套设计模板">
        ${templates
          .map(
            (t) =>
              `<option value="${t.id}">${t.name.zh || t.id} · ${t.aspect}</option>`
          )
          .join('')}
      </select>
    </div>
  </header>

  <!-- 2. Main Studio Shell Body -->
  <main class="shell-body" id="shell-body" data-pane="preview">
    <!-- Left Collapsible Workspace Rail -->
    <aside class="sidebar" id="pg-sidebar" aria-label="工作区导航">
      <div class="sidebar-scroll">
        <div class="nav-group">
          <div class="nav-group-head">近 30 天新闻
            <button type="button" class="plain-action" id="btn-open-draft">打开原稿</button>
          </div>
          <div class="nav-list" id="pg-deck-list"></div>
          <input type="file" id="pg-draft-file" accept=".md,.markdown" hidden>
        </div>
      </div>
    </aside>

    <!-- Collapsible Side Editor (Opened on Demand) -->
    <section class="editor-pane" id="editor-pane">
      <div class="editor-tabs-bar">
        <div class="editor-segmented" role="tablist" aria-label="编辑模式">
          <button class="plain-action editor-tab-btn active" id="tab-mode-card" role="tab" aria-selected="true">单页微调</button>
          <button class="plain-action editor-tab-btn" id="tab-mode-source" role="tab" aria-selected="false">Markdown 原稿</button>
        </div>
        <button type="button" class="plain-action chip-btn" id="btn-humanize" title="一键清理常见 AI 套话">${lucideIcon('wand')} 去套话</button>
      </div>

      <div id="card-editor-pane" aria-label="卡片可视化编辑">
        <div class="card-pills-row">
          <div class="card-slide-pills" id="card-slide-pills"></div>
          <div style="display:inline-flex;gap:4px;flex-shrink:0;">
            <button class="plain-action chip-btn" id="btn-card-add-slide" type="button" title="新增一页卡片">+ 新增页</button>
            <button class="plain-action chip-btn" id="btn-card-dup-slide" type="button" title="复制当前卡片">复制</button>
            <button class="plain-action chip-btn" id="btn-card-del-slide" type="button" title="删除当前卡片">删除</button>
          </div>
        </div>
        <div class="card-field">
          <label for="card-eyebrow">章节标签</label>
          <input class="card-input" id="card-eyebrow" type="text" placeholder="例如：NEXT CRAFT · 01" />
        </div>
        <div class="card-field">
          <label for="card-title">标题</label>
          <input class="card-input" id="card-title" type="text" placeholder="输入核心标题..." />
        </div>
        <div class="card-field">
          <label for="card-subtitle">副标题</label>
          <input class="card-input" id="card-subtitle" type="text" placeholder="补充一句阐述观点..." />
        </div>
        <div class="card-field">
          <label for="card-bullets">正文（每行一条）</label>
          <textarea class="card-textarea" id="card-bullets" rows="4" placeholder="- 第一条论据&#10;- 第二条数据支撑"></textarea>
        </div>
        <div class="card-image-actions" role="group" aria-label="本页图片">
          <button type="button" class="plain-action" id="btn-page-image" data-testid="pg-page-image">${lucideIcon('image')} <span>添加本页插图</span></button>
          <button type="button" class="plain-action" id="btn-cover-background" data-testid="pg-cover-background" hidden>用作封面背景</button>
          <input type="file" id="cover-background-file" accept="image/jpeg,image/png" hidden>
        </div>
        <div class="card-field">
          <label for="card-extra">图表与引文</label>
          <textarea class="card-textarea" id="card-extra" rows="6" placeholder="保留或编辑本页的图表、指标、对比或金句模块..."></textarea>
        </div>
      </div>

      <!-- 2. Source Code Editor (Hidden by Default, for Advanced Users Only) -->
      <div id="source-editor-wrap" class="hidden">
        <div class="editor-head">
          <div class="editor-head-left">
            <span class="editor-head-title">${lucideIcon('code')} 原稿 (.deck.md)</span>
            <span class="editor-line-indicator" id="cursor-pos-indicator">Ln 1, Col 1</span>
          </div>
          <div class="snippet-chips">
            <button class="plain-action chip-btn" data-insert="metric">+指标</button>
            <button class="plain-action chip-btn" data-insert="mermaid">+流程图</button>
            <button class="plain-action chip-btn" data-insert="compare">+对比</button>
            <button class="plain-action chip-btn" data-insert="code">+代码</button>
            <button class="plain-action chip-btn" data-insert="quote">+金句</button>
            <button class="plain-action chip-btn" data-insert="slide">+加页</button>
            <button class="plain-action chip-btn" id="btn-source-humanize" title="清理常见套话">${lucideIcon('wand')} 去套话</button>
          </div>
        </div>
        <div class="editor-code-container">
          <div class="editor-gutter" id="editor-gutter" aria-hidden="true"></div>
          <div class="editor-textarea-wrapper">
            <textarea id="md-input" wrap="off" spellcheck="false" placeholder="在此编写或粘贴 Markdown 原稿…"></textarea>
          </div>
        </div>
      </div>

      <div class="editor-footer">
        <span id="char-count">0 字符 · 0 页</span>
        <span id="draft-storage-status">草稿保存在此浏览器</span>
      </div>
    </section>

    <!-- Live Preview Stage (Primary Gallery Canvas) -->
    <section class="stage-pane" id="stage-pane">
      <div class="stage-status-bar" id="stage-status-bar" aria-label="作品信息">
        <span class="status-label" id="status-deck-name">作品加载中</span>
        <div class="stage-tools">
          <select class="plain-action status-tactile-select" id="locale-select" aria-label="语种">
            <option value="zh-CN" selected>中文</option>
            <option value="en-US">English</option>
            <option value="ja-JP">日本語</option>
            <option value="ko-KR">한국어</option>
          </select>
          <button type="button" class="plain-action" id="btn-toggle-context-drawer"
            aria-controls="context-drawer" aria-expanded="false" hidden>来源</button>
        </div>
      </div>

      <div class="stage-viewport">
        <iframe id="preview-frame" title="作品预览"></iframe>
      </div>

    </section>
  </main>
  <footer class="pg-workbar" aria-label="工坊工具栏">
      <div class="workbar-left">
        <label class="icon-btn pg-appearance" title="工坊外观">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>
          <select id="pg-appearance" aria-label="工坊外观">
            <option value="system">跟随系统</option>
            <option value="light">浅色</option>
            <option value="paper">暖纸色</option>
            <option value="dark">深色</option>
          </select>
        </label>
        <span class="workbar-hint">双击画布标题可直接改字</span>
      </div>
      <div class="pg-stage-dock" role="toolbar" aria-label="翻页与预览">
        <button class="plain-action pg-dock-icon-btn" id="pg-prev-slide" title="上一页 (← / PageUp)">
          ${lucideIcon('chevronLeft')}
        </button>

        <span class="pg-slide-indicator" id="pg-slide-indicator">01 / 03</span>

        <button class="plain-action pg-dock-icon-btn" id="pg-next-slide" title="下一页 (→ / PageDown)">
          ${lucideIcon('chevronRight')}
        </button>

        <span class="pg-dock-divider" aria-hidden="true"></span>

        <!-- Zoom Controls -->
        <div class="pg-zoom-actions">
          <button class="plain-action pg-dock-icon-btn" id="pg-zoom-out" title="缩小视图" aria-label="缩小视图"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
          <button class="plain-action" id="pg-zoom-level" title="点击重置自适应比例" aria-label="自适应缩放">自适应</button>
          <button class="plain-action pg-dock-icon-btn" id="pg-zoom-in" title="放大视图" aria-label="放大视图">${lucideIcon('plus')}</button>
        </div>

        <span class="pg-dock-divider" aria-hidden="true"></span>

        <!-- View Mode Switcher -->
        <button class="plain-action" id="pg-view-mode" aria-label="平铺全部页面" aria-pressed="false" title="切换单页与全部页面">
          ${lucideIcon('layoutGrid')}
          <span class="pg-dock-label">单页视图</span>
        </button>

        <button class="plain-action pg-dock-icon-btn" id="btn-dock-fullscreen" title="全屏预览 (F)">
          ${lucideIcon('maximize')}
        </button>
      </div>
      <div class="workbar-right"></div>
  </footer>

  <dialog class="pg-dialog" id="local-ai-dialog" aria-labelledby="local-ai-title">
    <form method="dialog">
      <h2 id="local-ai-title">在本地工坊继续创作</h2>
      <button type="submit" class="icon-btn" aria-label="关闭">${lucideIcon('x')}</button>
    </form>
    <p>把当前原稿带到本地 Aimake 工坊，配合你的 Gemini App、Codex、Claude Code 或 Grok Bot，在本机完成全网调研、原生生图、批量渲染与多端发布。</p>
    <div class="pg-dialog-actions">
      <button type="button" class="btn btn-primary" id="btn-download-for-ai">下载 .deck.md 原稿</button>
      <a class="plain-action" data-testid="pg-local-ai-desktop-link" href="aimake://pane/import-draft">在桌面端导入 ↗</a>
    </div>
    <p>在终端运行 <code>npx aimake-studio</code> 启动本地工坊，或直接拖入已下载的原稿继续协作。</p>
  </dialog>

  <!-- Drawers & Modals -->
  <div class="drawer-backdrop" id="drawer-backdrop"></div>

  <!-- 36-Template Visual Drawer -->
  <aside class="side-drawer" id="template-drawer" role="dialog" aria-modal="true" inert aria-label="设计系统与模版画廊">
    <div class="drawer-header">
      <div class="drawer-title-group">
        ${lucideIcon('layoutGrid')}
        <span class="drawer-title">36 套设计模板</span>
      </div>
      <button class="icon-btn" id="btn-close-template-drawer" title="关闭">${lucideIcon('x')}</button>
    </div>
    <div class="drawer-body">
      <div class="drawer-search-box">
        <span class="drawer-search-icon"><svg class="ic ic-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span>
        <input class="drawer-search-input" id="drawer-search" placeholder="搜索 36 套设计系统与模板..." />
      </div>
      <div class="category-pills" id="drawer-cat-pills" style="margin-bottom:8px;">
        <button class="cat-pill active" data-drawer-cat="all">全部 (36)</button>
        <button class="cat-pill" data-drawer-cat="16:9">16:9 宽屏</button>
        <button class="cat-pill" data-drawer-cat="3:4">3:4 小红书</button>
        <button class="cat-pill" data-drawer-cat="4:5">4:5 长图</button>
        <button class="cat-pill" data-drawer-cat="9:16">9:16 竖屏</button>
        <button class="cat-pill" data-drawer-cat="1:1">1:1 方图</button>
      </div>
      <div class="template-grid" id="drawer-grid"></div>
    </div>
  </aside>

  <!-- Export Drawer -->
  <aside class="side-drawer" id="export-drawer" role="dialog" aria-modal="true" inert aria-label="导出与交付">
    <div class="drawer-header">
      <div class="drawer-title-group">
        ${lucideIcon('upload')}
        <span class="drawer-title">交付</span>
      </div>
      <button class="icon-btn" id="btn-close-export" title="关闭">${lucideIcon('x')}</button>
    </div>
    <div class="drawer-body">
      <div class="export-option-card" id="btn-drawer-copy-wechat">
        <div class="export-option-left">
          ${lucideIcon('copy', 'ic ic-lg')}
          <div>
            <div class="export-option-title">一键复制微信公众号富文本</div>
            <div class="export-option-desc">完整携带内联视觉与排版样式，支持直粘微信公众号后台</div>
          </div>
        </div>
        <button class="btn btn-primary">复制</button>
      </div>

      <div class="export-option-card" id="btn-drawer-export-png">
        <div class="export-option-left">
          ${lucideIcon('image', 'ic ic-lg')}
          <div>
            <div class="export-option-title">导出当前页 PNG</div>
            <div class="export-option-desc">按画稿尺寸生成 2 倍分辨率图片</div>
            <a id="png-download-link" data-testid="pg-png-download-link" hidden>下载已生成的 PNG</a>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-png" aria-label="导出当前页 PNG">导出</button>
      </div>

      <div class="export-option-card" id="btn-drawer-png-zip">
        <div class="export-option-left">
          ${lucideIcon('download', 'ic ic-lg')}
          <div>
            <div class="export-option-title">下载整套 PNG</div>
            <div class="export-option-desc" id="png-zip-status" aria-live="polite" aria-atomic="true">所有页面按顺序打包为 ZIP</div>
            <a id="png-zip-link" data-testid="pg-png-zip-link" hidden>下载已生成的 ZIP</a>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-zip" aria-label="下载整套 PNG（ZIP）">下载 ZIP</button>
      </div>

      <div class="export-option-card" id="btn-drawer-html">
        <div class="export-option-left">
          ${lucideIcon('code', 'ic ic-lg')}
          <div>
            <div class="export-option-title">下载 HTML 作品</div>
            <div class="export-option-desc">一个文件包含全部页面和配图，可离线阅读</div>
          </div>
        </div>
        <button type="button" class="btn" data-testid="pg-export-html" aria-label="下载 HTML 作品">下载</button>
      </div>

      <div class="export-option-card" id="btn-drawer-print-pdf">
        <div class="export-option-left">
          ${lucideIcon('printer', 'ic ic-lg')}
          <div>
            <div class="export-option-title">打印 / 另存为 PDF 演示文稿</div>
            <div class="export-option-desc">矢量排版无损矢量输出，适合邮件简报与线下交付</div>
          </div>
        </div>
        <button class="btn">打印</button>
      </div>

      <div class="export-option-card" id="btn-drawer-download-md">
        <div class="export-option-left">
          ${lucideIcon('download', 'ic ic-lg')}
          <div>
            <div class="export-option-title">下载 .deck.md 原稿</div>
            <div class="export-option-desc">纯本地存储，可在任何终端使用 CLI 批量编译</div>
          </div>
        </div>
        <button class="btn">下载</button>
      </div>
    </div>
  </aside>

  <aside class="side-drawer" id="context-drawer" role="dialog" aria-modal="true" aria-labelledby="sources-title" inert>
    <div class="drawer-header">
      <h2 class="drawer-title" id="sources-title">作品来源</h2>
      <button type="button" class="icon-btn" id="btn-close-context-drawer" aria-label="关闭作品来源">${lucideIcon('x')}</button>
    </div>
    <ol class="drawer-body source-list" id="source-list"></ol>
  </aside>

  <!-- Toast Element -->
  <div id="toast" role="status" aria-live="polite"></div>


  <script>
    const TEMPLATES_DATA = ${jsonTemplates};
    const TEMPLATE_MAP = new Map(TEMPLATES_DATA.map(t => [t.id, t]));
    const SAMPLES = ${jsonSamples};
    const readerCitation = ${readerCitation.toString()};
    const readerCitationElement = ${readerCitationElement.toString()};
    const isPhotoEssay = ${isPhotoEssay.toString()};
    const composePhotoEssayPage = ${composePhotoEssayPage.toString()};
    const PHOTO_ESSAY_CSS = ${JSON.stringify(photoEssayCss)};
    const SAMPLE_NOTES = new Set(${JSON.stringify(featuredWorks.flatMap(work => work.notes ? [work.notes.url] : []))});
    const SAMPLE_PHOTOS = new Set(${JSON.stringify(featuredWorks.flatMap(work => work.photoUrls))});
    const COVER_DATA = new RegExp(${JSON.stringify(embeddedCoverPattern.source)});
    const MAX_COVER_SIZE = ${maxEmbeddedCoverLength};
    const WORKS_LIST = ${jsonWorks}.filter(work => Date.now() < work.expiresAt);
    const DEFAULT_SAMPLE = WORKS_LIST[0]?.sampleKey ?? 'starter';

    // DOM Elements
    const elFrame = document.getElementById('preview-frame');
    const elInput = document.getElementById('md-input');
    const elTemplate = document.getElementById('template-select');
    const elAspect = document.getElementById('aspect-select');
    const elLocale = document.getElementById('locale-select');
    const elSample = document.getElementById('sample-select');
    const elGutter = document.getElementById('editor-gutter');
    const elCharCount = document.getElementById('char-count');
    const elCursorPos = document.getElementById('cursor-pos-indicator');
    const elToast = document.getElementById('toast');
    const elZoomLevel = document.getElementById('pg-zoom-level');
    const elStageStatusName = document.getElementById('status-deck-name');
    const sourceToggle = document.getElementById('btn-toggle-context-drawer');
    const draftStatus = document.getElementById('draft-storage-status');
    const restoreDraftButton = document.getElementById('btn-restore-draft');
    const draftKey = 'aimake_playground_draft';
    const allowedAspects = ['16:9', '3:4', '9:16', '1:1', '4:5'];

    let currentSlideIdx = 0;
    let imageSelectionVersion = 0;
    let totalSlides = 1;
    let viewMode = 'single';
    let userZoomScale = 'auto';
    let isApplyingFromCard = false;
    let activeSampleKey = DEFAULT_SAMPLE;
    let draftContext = '';
    let lastDraftText = '';
    let manuscriptLineEnding = '\\n';
    let recoveryDraft = null;
    let toastTimeout;

    function showToast(msg) {
      if (!elToast) return;
      clearTimeout(toastTimeout);
      elToast.textContent = msg;
      elToast.classList.add('show');
      toastTimeout = setTimeout(() => elToast.classList.remove('show'), 3600);
    }
    window.showToast = showToast;

    function esc(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function formatInline(str) {
      return esc(str)
        .replace(/\\*\\*([^*]+)\\*\\*/g, '<strong style="color:var(--accent);">$1</strong>')
        .replace(/\`([^\`]+)\`/g, '<code style="font-family:var(--mono);background:rgba(127,127,127,0.16);padding:2px 8px;border-radius:5px;">$1</code>');
    }

    // The iframe covers the canvas, so paint its surround with the workspace palette.
    // The exported styles and the colors on the slides still come from the manuscript.
    function syncPreviewSurround() {
      const root = elFrame.contentDocument?.documentElement;
      const color = getComputedStyle(document.documentElement).getPropertyValue('--stage-bg');
      root?.style.setProperty('background-color', color, 'important');
    }
    elFrame.addEventListener('load', syncPreviewSurround);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncPreviewSurround);
    const appearanceSelect = document.getElementById('pg-appearance');
    appearanceSelect.value = document.documentElement.dataset.theme;
    appearanceSelect.addEventListener('change', () => {
      document.documentElement.dataset.theme = appearanceSelect.value;
      syncPreviewSurround();
      try { localStorage.setItem('aimake-playground-appearance', appearanceSelect.value); } catch (_) {}
    });

    function readDraft() {
      try {
        const stored = JSON.parse(localStorage.getItem(draftKey) || 'null');
        if (stored && typeof stored.markdown === 'string') return stored;
        const previous = localStorage.getItem('aimake_playground_md');
        if (previous && !Object.values(SAMPLES).includes(previous)) {
          return { markdown: previous, sample: 'agent', page: 0 };
        }
      } catch (_) {
        draftStatus.textContent = '草稿无法保存在此浏览器，请下载原稿';
      }
      return null;
    }

    function storeDraft(draft) {
      try {
        localStorage.setItem(draftKey, JSON.stringify(draft));
      } catch (_) {
        draftStatus.textContent = '草稿无法保存在此浏览器，请下载原稿';
      }
    }

    function withOriginalLineEndings(markdown) {
      return manuscriptLineEnding === '\\n' ? markdown : markdown.replaceAll('\\n', manuscriptLineEnding);
    }

    function rememberDraft() {
      const markdown = elInput.value;
      if (markdown === lastDraftText) return;
      lastDraftText = markdown;
      storeDraft({ markdown: withOriginalLineEndings(markdown), sample: activeSampleKey, page: currentSlideIdx, context: draftContext });
    }

    function setManuscript(markdown, sample, page) {
      imageSelectionVersion++;
      activeSampleKey = sample === 'imported' || Object.hasOwn(SAMPLES, sample) ? sample : DEFAULT_SAMPLE;
      currentSlideIdx = Number.isInteger(page) ? Math.max(0, page) : 0;
      manuscriptLineEnding = markdown.match(/\\r\\n|\\r|\\n/)?.[0] || '\\n';
      elInput.value = markdown;
      lastDraftText = elInput.value;
      if (!Array.from(elSample.options).some(option => option.value === activeSampleKey)) {
        const title = parseClientMarkdown(markdown).fm.title || '导入作品';
        elSample.add(new Option(title, activeSampleKey));
      }
      elSample.value = activeSampleKey;
      renderSidebarWorks();
      compileNow(true);
    }

    function offerDraft(draft) {
      recoveryDraft = draft && draft.markdown !== withOriginalLineEndings(elInput.value) ? draft : null;
      restoreDraftButton.hidden = !recoveryDraft;
    }

    restoreDraftButton.addEventListener('click', () => {
      if (!recoveryDraft) return;
      setManuscript(recoveryDraft.markdown, recoveryDraft.sample, recoveryDraft.page);
      storeDraft({ ...recoveryDraft, context: draftContext });
      offerDraft(null);
      showToast('已恢复上次草稿');
    });

    // Gutter Line Numbers
    function updateGutter() {
      if (!elGutter || !elInput) return;
      const linesCount = elInput.value.split('\\n').length;
      let html = '';
      for (let i = 1; i <= linesCount; i++) {
        html += '<div>' + i + '</div>';
      }
      elGutter.innerHTML = html;
    }

    if (elInput && elGutter) {
      elInput.addEventListener('scroll', () => {
        elGutter.scrollTop = elInput.scrollTop;
      });
      elInput.addEventListener('input', () => {
        updateGutter();
        rememberDraft();
        scheduleCompile();
      });
      elInput.addEventListener('keyup', updateCursorPos);
      elInput.addEventListener('click', updateCursorPos);
    }

    function updateCursorPos() {
      if (!elInput || !elCursorPos) return;
      const text = elInput.value.slice(0, elInput.selectionStart);
      const lines = text.split('\\n');
      const ln = lines.length;
      const col = lines[lines.length - 1].length + 1;
      elCursorPos.textContent = 'Ln ' + ln + ', Col ' + col;
    }

    // Sidebar Toggle
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const sidebarEl = document.getElementById('pg-sidebar');
    const narrowViewport = window.matchMedia('(max-width: 760px)');
    const shellBody = document.getElementById('shell-body');

    function toggleSidebar() {
      if (narrowViewport.matches) {
        sidebarEl.classList.toggle('mobile-open');
      } else {
        sidebarEl.classList.toggle('collapsed');
      }
    }

    btnToggleSidebar.addEventListener('click', toggleSidebar);
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.code === 'Backslash') {
        e.preventDefault();
        toggleSidebar();
      }
    });

    // The rail presents the same editorial samples as the public gallery.
    const deckListEl = document.getElementById('pg-deck-list');
    const sampleEntries = [...WORKS_LIST,
      { sampleKey: 'starter', title: '从空白卡片开始', meta: '瑞士网格 · 3:4' }
    ];
    sampleEntries.forEach(work => elSample.add(new Option(work.title, work.sampleKey)));

    function renderSidebarWorks() {
      deckListEl.innerHTML = sampleEntries.map(work => {
        const current = work.sampleKey === activeSampleKey;
        const thumbnail = work.thumbnail
          ? '<img class="work-thumbnail" src="' + esc(work.thumbnail) + '" alt="" width="50" height="42" loading="lazy">'
          : '';
        return '<button type="button" class="plain-action sample-row' +
          '" data-sample-key="' + esc(work.sampleKey) + '" aria-current="' + current + '">' + thumbnail +
          '<span class="nav-item-main"><span class="nav-item-title">' + esc(work.title) +
          '</span><span class="nav-item-sub">' + esc(work.meta) + '</span></span></button>';
      }).join('');
    }
    deckListEl.addEventListener('click', (event) => {
      const key = event.target.closest('[data-sample-key]')?.dataset.sampleKey;
      if (key) loadSampleKey(key);
    });

    const readTransfer = ${readHandoffPage.toString()};
    const writeTransfer = ${writeHandoffPage.toString()};
    const draftFileInput = document.getElementById('pg-draft-file');
    document.getElementById('btn-open-draft').addEventListener('click', () => draftFileInput.click());
    draftFileInput.addEventListener('change', async () => {
      const file = draftFileInput.files[0];
      draftFileInput.value = '';
      if (!file) return;
      if (!/\\.(?:md|markdown)$/i.test(file.name) || file.size > 8 * 1024 * 1024) {
        showToast('请选择 8 MB 以内的 Markdown 原稿');
        return;
      }
      try {
        const { markdown, index } = readTransfer(await file.text());
        if (!markdown.trim() || markdown.includes(String.fromCharCode(0))) throw new Error();
        const previousDraft = readDraft();
        setManuscript(markdown, 'imported', index);
        storeDraft({ markdown, sample: 'imported', page: currentSlideIdx, context: draftContext });
        offerDraft(previousDraft);
        sidebarEl.classList.remove('mobile-open');
        showToast('已打开原稿');
      } catch (_) {
        showToast('原稿无法读取');
      }
    });

    const stepIntake = document.getElementById('step-intake');
    const stepAuthor = document.getElementById('step-author');
    const stepStage = document.getElementById('step-stage');
    const stepDeliver = document.getElementById('step-deliver');

    function triggerStageResize() {
      requestAnimationFrame(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      });
      setTimeout(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      }, 50);
      setTimeout(() => {
        try {
          if (elFrame && elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        } catch (_) {}
      }, 200);
    }
    window.addEventListener('resize', triggerStageResize);

    function setLoopStep(step) {
      [stepIntake, stepAuthor, stepStage, stepDeliver].forEach(el => {
        if (!el) return;
        el.classList.remove('active');
        if (el.id === 'step-' + step) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      sidebarEl.classList.remove('mobile-open');
      if (step === 'intake') {
        stepIntake && stepIntake.classList.add('active');
        if (narrowViewport.matches) sidebarEl.classList.add('mobile-open');
        else sidebarEl.classList.remove('collapsed');
      } else if (step === 'author') {
        stepAuthor && stepAuthor.classList.add('active');
        shellBody.dataset.pane = 'editor';
        triggerStageResize();
      } else if (step === 'stage') {
        stepStage && stepStage.classList.add('active');
        shellBody.dataset.pane = 'preview';
        triggerStageResize();
      } else if (step === 'deliver') {
        stepDeliver && stepDeliver.classList.add('active');
        openExportDrawer();
      }
    }

    if (stepIntake) stepIntake.addEventListener('click', () => setLoopStep('intake'));
    if (stepAuthor) stepAuthor.addEventListener('click', () => setLoopStep('author'));
    if (stepStage) stepStage.addEventListener('click', () => setLoopStep('stage'));
    if (stepDeliver) stepDeliver.addEventListener('click', () => setLoopStep('deliver'));

    // Dual-Mode Editor Tabs
    const tabSourceBtn = document.getElementById('tab-mode-source');
    const tabCardBtn = document.getElementById('tab-mode-card');
    const sourceEditorWrap = document.getElementById('source-editor-wrap');
    const cardEditorPane = document.getElementById('card-editor-pane');

    function switchEditorTab(mode) {
      if (mode === 'card') {
        tabCardBtn && tabCardBtn.classList.add('active');
        tabCardBtn && tabCardBtn.setAttribute('aria-selected', 'true');
        tabSourceBtn && tabSourceBtn.classList.remove('active');
        tabSourceBtn && tabSourceBtn.setAttribute('aria-selected', 'false');
        cardEditorPane && cardEditorPane.classList.remove('hidden');
        sourceEditorWrap && sourceEditorWrap.classList.add('hidden');
        syncCardFormFromMarkdown();
      } else {
        tabSourceBtn && tabSourceBtn.classList.add('active');
        tabSourceBtn && tabSourceBtn.setAttribute('aria-selected', 'true');
        tabCardBtn && tabCardBtn.classList.remove('active');
        tabCardBtn && tabCardBtn.setAttribute('aria-selected', 'false');
        sourceEditorWrap && sourceEditorWrap.classList.remove('hidden');
        cardEditorPane && cardEditorPane.classList.add('hidden');
        updateGutter();
      }
    }

    if (tabSourceBtn) tabSourceBtn.addEventListener('click', () => switchEditorTab('source'));
    if (tabCardBtn) tabCardBtn.addEventListener('click', () => switchEditorTab('card'));

    // Load Sample Key
    function loadSampleKey(key) {
      if (!Object.hasOwn(SAMPLES, key)) return;
      const draft = readDraft();
      if (draftContext && draft?.context === draftContext) {
        storeDraft({ ...draft, context: '' });
      }
      draftContext = '';
      setManuscript(SAMPLES[key], key, 0);
      offerDraft(draft);
      sidebarEl.classList.remove('mobile-open');
    }
    window.loadSampleKey = loadSampleKey;

    if (elSample) {
      elSample.addEventListener('change', () => {
        loadSampleKey(elSample.value);
      });
    }

    const btnResetSample = document.getElementById('btn-reset-sample');
    if (btnResetSample) {
      btnResetSample.addEventListener('click', () => {
        loadSampleKey(elSample.value || DEFAULT_SAMPLE);
        showToast('已重置当前示范原稿');
      });
    }

    function setFrontmatter(markdown, key, value) {
      const line = key + ': ' + value;
      const field = new RegExp('^' + key + ':[^\\n]*$', 'm');
      const header = markdown.match(/^---\\n([\\s\\S]*?)\\n---(?:\\n|$)/);
      if (!header) return '---\\n' + line + '\\n---\\n\\n' + markdown;
      const fields = field.test(header[1])
        ? header[1].replace(field, () => line) : header[1] + '\\n' + line;
      return '---\\n' + fields + '\\n---\\n' + markdown.slice(header[0].length);
    }

    // Markdown Parser
    function parseClientMarkdown(mdText) {
      const fm = { title: '', template: '', locale: 'zh-CN', aspect: '', edition: '', author: 'Aimake Studio', handle: '@aimake.cc' };
      mdText = mdText.replace(/\\r\\n/g, '\\n');
      let bodyText = mdText;

      const fmMatch = mdText.match(/^---\\n([\\s\\S]*?)\\n---\\n?([\\s\\S]*)$/);
      if (fmMatch) {
        bodyText = fmMatch[2];
        const lines = fmMatch[1].split('\\n');
        for (const line of lines) {
          const m = line.match(/^([a-zA-Z0-9_-]+):\\s*(.*)$/);
          if (m) {
            const k = m[1].trim();
          const v = m[2].trim();
          let value = v.replace(/^['"]|['"]$/g, '');
          if (v.startsWith('"') && v.endsWith('"')) {
            try { value = JSON.parse(v); } catch (_) {}
          }
          if (Object.hasOwn(fm, k) || k === 'theme' || k === 'watermark') fm[k] = value;
          }
        }
      }

      const rawSlides = [];
      let curSlideLines = [];
      let splitFence = '';
      for (const ln of bodyText.split('\\n')) {
        const trim = ln.trim();
        const fence = trim.match(/^([~\\x60]{3,})/);
        if (fence && (!splitFence || trim === splitFence)) {
          splitFence = splitFence ? '' : fence[1];
          curSlideLines.push(ln);
          continue;
        }
        if (!splitFence && /^---+\\s*$/.test(trim)) {
          if (curSlideLines.join('\\n').trim()) rawSlides.push(curSlideLines.join('\\n').trim());
          curSlideLines = [];
          continue;
        }
        curSlideLines.push(ln);
      }
      if (curSlideLines.join('\\n').trim()) rawSlides.push(curSlideLines.join('\\n').trim());

      let sourceCursor = mdText.length - bodyText.length;
      const slides = rawSlides.map((raw, idx) => {
        const sourceStart = mdText.indexOf(raw, sourceCursor);
        sourceCursor = sourceStart + raw.length;
        const fields = { title: [], subtitle: [], bullets: [], extra: [] };
        let eyebrow = '';
        let layout = 'bullets';
        let cite = '';
        let citeLabel = '';
        let title = '';
        let subtitle = '';
        let bullets = [];
        const bodyParagraphs = [];
        let metrics = [];
        let comparison = null;
        let diagram = null;
        let code = null;
        let quote = null;
        let speech = '';
        let image = null;
        let imageSlot = null;
        let imagePlacement = '';
        let table = null;


        const commentMatch = [...raw.matchAll(/<!--\\s*([\\s\\S]*?)\\s*-->/g)]
          .find(match => /(?:^|\\|)\\s*(?:scene|layout|cite|eyebrow|image-placement)\\s*:/i.test(match[1]));
        if (commentMatch) {
          const parts = commentMatch[1].split('|');
          for (const p of parts) {
            const kv = p.split(':');
            if (kv.length >= 2) {
              const k = kv[0].trim();
              const v = kv.slice(1).join(':').trim();
              if (k === 'eyebrow') eyebrow = v;
              if (k === 'layout') layout = v;
              if (k === 'cite') cite = v;
              if (k === 'cite-label') citeLabel = v;
              if (k === 'image-placement') imagePlacement = v;
            }
          }
        }

        const speechMatch = raw.match(/:::\\s*speech\\s*\\n([\\s\\S]*?)\\n:::/);
        if (speechMatch) speech = speechMatch[1].trim();

        // Mask hidden metadata without shifting the source offsets used by the card form.
        const masked = text => text.replace(/[^\\n]/g, ' ');
        const cleanedRaw = raw
          .replace(/<!--\\s*[\\s\\S]*?\\s*-->/g, masked)
          .replace(/:::\\s*speech\\s*\\n[\\s\\S]*?\\n:::/g, masked);

        const plainLines = [];
        const slideLines = cleanedRaw.split('\\n');
        let fenceMarker = '';
        let blockStart = 0;
        let blockLang = '';
        let blockBuf = [];
        let offset = 0;

        for (const ln of slideLines) {
          const start = offset;
          const end = start + ln.length;
          offset = end + 1;
          const trim = ln.trim();
          const fence = trim.match(/^([~\\x60]{3,})/);
          if (fence && (!fenceMarker || trim === fenceMarker)) {
            if (!fenceMarker) {
              fenceMarker = fence[1];
              blockStart = start;
              blockLang = trim.slice(fenceMarker.length).trim().toLowerCase().split(/\\s+/)[0] || '';
              blockBuf = [];
            } else {
              if (blockLang === 'metric' || blockLang === 'metrics') {
                for (const ml of blockBuf) {
                  const mm = ml.replace(/^[*-]\\s*/, '').match(/^([^:]+):\\s*([^(]+)(?:\\((.*)\\))?/);
                  if (mm) {
                    metrics.push({ label: mm[1].trim(), value: mm[2].trim(), delta: (mm[3] || '').trim() });
                  }
                }
              } else if (blockLang === 'compare' || blockLang === 'comparison') {
                const cLines = blockBuf.map(s => s.trim()).filter(Boolean);
                if (cLines.length >= 2) {
                  const leftParts = cLines[0].split('::');
                  const rightParts = cLines[1].split('::');
                  comparison = {
                    leftTitle: leftParts[0].trim(),
                    leftItems: (leftParts[1] || '').split('|').map(s => s.trim()).filter(Boolean),
                    rightTitle: rightParts[0].trim(),
                    rightItems: (rightParts[1] || '').split('|').map(s => s.trim()).filter(Boolean)
                  };
                }
              } else if (blockLang === 'mermaid') {
                diagram = { engine: 'mermaid', code: blockBuf.join('\\n').trim() };
              } else {
                code = { lang: blockLang || 'bash', code: blockBuf.join('\\n').trim() };
              }
              fields.extra.push({ start: blockStart, end });
              fenceMarker = '';
              blockLang = '';
              blockBuf = [];
            }
            continue;
          }
          if (fenceMarker) {
            blockBuf.push(raw.slice(start, end));
          } else {
            plainLines.push({ text: ln, start, end });
          }
        }

        for (let lineIndex = 0; lineIndex < plainLines.length; lineIndex++) {
          const line = plainLines[lineIndex];
          const trim = line.text.trim();
          if (!trim) continue;
          const illustration = trim.match(/^!\\[([^\\]]*)\\]\\(([^\\s)]+)\\)$/);
          if (illustration) {
            const src = illustration[2];
            const builtIn = SAMPLE_PHOTOS.has(src) ? new URL(src, window.location.href).href : '';
            const embedded = src.length <= MAX_COVER_SIZE && COVER_DATA.test(src) ? src : '';
            const safeImage = builtIn || embedded;
            const start = line.start + line.text.indexOf(trim);
            const slot = { start, end: start + trim.length };
            if (safeImage) image = { url: safeImage, alt: illustration[1], slot };
            imageSlot = slot;
            continue;
          }
          const separator = plainLines[lineIndex + 1]?.text.trim() || '';
          if (trim.startsWith('|') && trim.endsWith('|') && /^\\|(?:\\s*:?-{3,}:?\\s*\\|)+$/.test(separator)) {
            const cells = row => row.trim().slice(1, -1).split('|').map(value => value.trim());
            const head = cells(trim);
            const rows = [];
            const start = lineIndex++;
            while (plainLines[lineIndex + 1]?.text.trim().startsWith('|') && plainLines[lineIndex + 1].text.trim().endsWith('|')) {
              rows.push(cells(plainLines[++lineIndex].text));
            }
            table = { head, rows };
            fields.extra.push({ start: plainLines[start].start, end: plainLines[lineIndex].end });
            continue;
          }
          const valueRange = value => {
            const start = line.start + line.text.lastIndexOf(value);
            return { start, end: start + value.length };
          };
          const heading = /^([ \\t]*)(#{1,2})(?:([ \\t]+)(.*?)[ \\t]*|$)$/.exec(line.text);
          if (heading) {
            const key = heading[2] === '#' ? 'title' : 'subtitle';
            if (!fields[key].length) {
              const value = heading[4] || '';
              const start = line.start + heading[1].length + heading[2].length + (heading[3] || '').length;
              fields[key].push({ start, end: start + value.length, bare: !heading[3] });
              if (key === 'title') title = value;
              else subtitle = value;
            }
          } else if (trim.startsWith('> ')) {
            if (!quote) {
              const qRaw = trim.slice(2).trim();
              const parts = qRaw.split(/\\s+[—–-]\\s+/);
              quote = { text: parts[0].trim(), author: parts[1] ? parts[1].trim() : '' };
              fields.extra.push(valueRange(trim));
            }
          } else if (trim.startsWith('- ') || trim.startsWith('* ')) {
            const value = trim.slice(2).trim();
            bullets.push(value);
            fields.bullets.push({ ...valueRange(value), marker: line.start + line.text.indexOf(trim) });
          } else {
            bodyParagraphs.push(trim);
            fields.extra.push(valueRange(trim));
          }
        }

        // Keep source order and authored whitespace inside adjacent editable blocks.
        const extra = [];
        for (const part of fields.extra.sort((a, b) => a.start - b.start)) {
          const previous = extra.at(-1);
          if (previous && !raw.slice(previous.end, part.start).trim()) previous.end = part.end;
          else extra.push(part);
        }
        fields.extra = extra;
        return {
          index: idx,
          raw,
          commentStart: commentMatch?.index,
          commentRaw: commentMatch ? commentMatch[0] : '',
          eyebrow,
          layout,
          cite,
          citeLabel,
          title: title || fm.title || ('第 ' + (idx + 1) + ' 页'),
          subtitle,
          bullets,
          bodyParagraphs,
          metrics,
          comparison,
          diagram,
          code,
          quote,
          speech,
          image,
          imagePlacement,
          imageSlot: image?.slot || imageSlot,
          table,
          sourceStart, fields
        };
      });

      return { fm, slides, rawSlides };
    }

    // Dynamic Client-Side Mermaid Flowchart Renderer
    function parseClientNodeToken(tok) {
      const t = String(tok || '').trim();
      const roundPill = t.match(/^([A-Za-z0-9_-]+)\\(\\[([^\\]]+)\\]\\)$/);
      if (roundPill) return { id: roundPill[1], label: roundPill[2].trim(), shape: 'round' };
      const paren = t.match(/^([A-Za-z0-9_-]+)\\(([^)]+)\\)$/);
      if (paren) return { id: paren[1], label: paren[2].trim(), shape: 'round' };
      const brace = t.match(/^([A-Za-z0-9_-]+)\\{([^}]+)\\}$/);
      if (brace) return { id: brace[1], label: brace[2].trim(), shape: 'diamond' };
      const bracket = t.match(/^([A-Za-z0-9_-]+)\\[([^\\]]+)\\]$/);
      if (bracket) return { id: bracket[1], label: bracket[2].trim(), shape: 'rect' };
      const bare = t.match(/^([A-Za-z0-9_-]+)/);
      const id = bare ? bare[1] : t.replace(/\\W+/g, '_') || 'node';
      return { id, label: t, shape: 'rect' };
    }

    function renderClientMermaidSvg(rawCode) {
      const code = String(rawCode || '').trim();
      const lines = code.split(/[\\n;]+/).map(l => l.trim()).filter(Boolean);
      const isLR = /\\b(LR|RL)\\b/i.test(lines[0] || '');
      const nodes = new Map();
      const edges = [];

      const upsert = (spec) => {
        if (!spec || !spec.id) return;
        const prev = nodes.get(spec.id);
        if (!prev || (prev.label === prev.id && spec.label !== spec.id)) {
          nodes.set(spec.id, spec);
        }
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (i === 0 && /^(flowchart|graph)\\b/i.test(line)) continue;
        if (/^(subgraph|end|classDef|style|linkStyle)\\b/i.test(line)) continue;

        const mEdge = line.match(/^(.+?)\\s*(?:--\\s*([^->]+?)\\s*-->|-->\\\\|([^|]+)\\\\||-->|-.->|==>)\\s*(.+)$/);
        if (mEdge) {
          const from = parseClientNodeToken(mEdge[1]);
          const label = (mEdge[2] || mEdge[3] || '').trim();
          const to = parseClientNodeToken(mEdge[4]);
          upsert(from);
          upsert(to);
          edges.push({ from: from.id, to: to.id, label });
        } else if (/^([A-Za-z0-9_-]+)[\\[({]/.test(line)) {
          upsert(parseClientNodeToken(line));
        }
      }

      if (nodes.size === 0) {
        const previewLines = lines.slice(0, 5);
        const h = Math.max(180, 64 + previewLines.length * 30);
        const body = previewLines.map((l, idx) =>
          '<text x="36" y="' + (68 + idx * 30) + '" fill="#cbd5e1" font-family="monospace" font-size="18">' + esc(l) + '</text>'
        ).join('');
        return '<svg class="aimake-mermaid-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ' + h + '" style="width:100%;max-height:360px;height:auto;display:block;border-radius:16px;background:#0f172a;border:1px solid rgba(148,163,184,0.22);">' +
          '<text x="36" y="34" fill="#94a3b8" font-family="sans-serif" font-size="16" font-weight="700">MERMAID DIAGRAM</text>' + body + '</svg>';
      }

      const ids = Array.from(nodes.keys());
      const depth = new Map(ids.map(id => [id, 0]));
      for (let pass = 0; pass < ids.length; pass++) {
        for (const e of edges) {
          const next = (depth.get(e.from) || 0) + 1;
          if (next > (depth.get(e.to) || 0)) depth.set(e.to, Math.min(next, ids.length));
        }
      }

      const layers = new Map();
      for (const id of ids) {
        const d = depth.get(id) || 0;
        if (!layers.has(d)) layers.set(d, []);
        layers.get(d).push(nodes.get(id));
      }

      const layerKeys = Array.from(layers.keys()).sort((a, b) => a - b);
      const maxPerLayer = Math.max(1, ...layerKeys.map(k => layers.get(k).length));
      const nodeW = 240;
      const nodeH = 72;
      const gapX = 96;
      const gapY = 64;
      const pad = 40;

      const svgW = isLR
        ? Math.max(840, pad * 2 + layerKeys.length * nodeW + Math.max(0, layerKeys.length - 1) * gapX)
        : Math.max(840, pad * 2 + maxPerLayer * nodeW + Math.max(0, maxPerLayer - 1) * gapX);
      const svgH = isLR
        ? Math.max(260, pad * 2 + maxPerLayer * nodeH + Math.max(0, maxPerLayer - 1) * gapY)
        : Math.max(300, pad * 2 + layerKeys.length * nodeH + Math.max(0, layerKeys.length - 1) * gapY);

      const pos = new Map();
      layerKeys.forEach((lk, lIdx) => {
        const group = layers.get(lk);
        group.forEach((n, i) => {
          if (isLR) {
            const totalH = group.length * nodeH + (group.length - 1) * gapY;
            const startY = (svgH - totalH) / 2;
            pos.set(n.id, { x: pad + lIdx * (nodeW + gapX), y: startY + i * (nodeH + gapY) });
          } else {
            const totalW = group.length * nodeW + (group.length - 1) * gapX;
            const startX = (svgW - totalW) / 2;
            pos.set(n.id, { x: startX + i * (nodeW + gapX), y: pad + lIdx * (nodeH + gapY) });
          }
        });
      });

      let edgeSvg = '';
      for (const e of edges) {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) continue;
        const x1 = isLR ? a.x + nodeW : a.x + nodeW / 2;
        const y1 = isLR ? a.y + nodeH / 2 : a.y + nodeH;
        const x2 = isLR ? b.x - 6 : b.x + nodeW / 2;
        const y2 = isLR ? b.y + nodeH / 2 : b.y - 6;
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        const dPath = isLR
          ? 'M ' + x1 + ' ' + y1 + ' C ' + cx + ' ' + y1 + ', ' + cx + ' ' + y2 + ', ' + x2 + ' ' + y2
          : 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + cy + ', ' + x2 + ' ' + cy + ', ' + x2 + ' ' + y2;
        edgeSvg += '<path d="' + dPath + '" fill="none" stroke="rgba(148,163,184,0.78)" stroke-width="2.5" marker-end="url(#pg-mermaid-arrow)"/>';
        if (e.label) {
          edgeSvg += '<rect x="' + (cx - 56) + '" y="' + (cy - 15) + '" width="112" height="28" rx="8" fill="#1e293b" stroke="rgba(148,163,184,0.4)"/>' +
            '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="15">' + esc(e.label.slice(0, 14)) + '</text>';
        }
      }

      let nodeSvg = '';
      for (const n of nodes.values()) {
        const p = pos.get(n.id);
        if (!p) continue;
        const label = esc(n.label.length > 18 ? n.label.slice(0, 17) + '…' : n.label);
        if (n.shape === 'diamond') {
          const mx = p.x + nodeW / 2;
          const my = p.y + nodeH / 2;
          nodeSvg += '<polygon points="' + mx + ',' + p.y + ' ' + (p.x + nodeW) + ',' + my + ' ' + mx + ',' + (p.y + nodeH) + ' ' + p.x + ',' + my + '" fill="rgba(99,102,241,0.18)" stroke="#818cf8" stroke-width="2.2"/>';
        } else {
          const rx = n.shape === 'round' ? '36' : '14';
          nodeSvg += '<rect x="' + p.x + '" y="' + p.y + '" width="' + nodeW + '" height="' + nodeH + '" rx="' + rx + '" fill="#1e293b" stroke="rgba(245,244,240,0.35)" stroke-width="2"/>';
        }
        nodeSvg += '<text x="' + (p.x + nodeW / 2) + '" y="' + (p.y + nodeH / 2 + 6) + '" text-anchor="middle" fill="#f8fafc" font-family="sans-serif" font-size="18" font-weight="600">' + label + '</text>';
      }

      return '<svg class="aimake-mermaid-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + svgW + ' ' + svgH + '" style="width:100%;max-height:380px;height:auto;display:block;border-radius:16px;background:#0f172a;border:1px solid rgba(148,163,184,0.22);">' +
        '<defs><marker id="pg-mermaid-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 8 5 L 0 9 z" fill="#94a3b8"/></marker></defs>' +
        edgeSvg + nodeSvg + '</svg>';
    }

    // Syntax Highlighter
    // Syntax Highlighter
    function highlightClientCode(rawCode) {
      const code = String(rawCode || '');
      const tokenRe = new RegExp('(\\\\\\/\\\\\\/.*$|#.*$|"(?:\\\\\\\\.|[^"])*"|\\'(?:\\\\\\\\.|[^\\'])*\\'|\\\\b(?:import|from|export|const|let|var|function|async|await|return|if|else|type|interface|class|new|npx|pnpm|aimake|ollama)\\\\b|\\\\b\\\\d+(?:\\\\.\\\\d+)?\\\\b)', 'gm');
      let out = '';
      let last = 0;
      let m;
      while ((m = tokenRe.exec(code)) !== null) {
        if (m.index > last) out += esc(code.slice(last, m.index));
        const tok = m[0];
        let cls = 'hljs-keyword';
        if (tok.startsWith('//') || tok.startsWith('#')) cls = 'hljs-comment';
        else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'hljs-string';
        else if (/^\\d/.test(tok)) cls = 'hljs-number';
        out += '<span class="' + cls + '">' + esc(tok) + '</span>';
        last = tokenRe.lastIndex;
      }
      if (last < code.length) out += esc(code.slice(last));
      return out;
    }

    function autoTitleFontSize(text, isCover, isWide) {
      const len = (text || '').length;
      if (isCover) {
        if (len > 70) return isWide ? 42 : 38;
        if (len > 42) return isWide ? 52 : 46;
        return isWide ? 60 : 54;
      }
      if (len > 70) return 34;
      if (len > 42) return 40;
      return isWide ? 46 : 42;
    }

    function renderNativeSlideHtml(slide, idx, total, tpl, aspect, fm, animate, photoEssay) {
      const isWide = aspect === '16:9';
      const isCover = idx === 0 || slide.layout === 'cover';
      const titlePx = autoTitleFontSize(slide.title, isCover, isWide);
      const hiddenStyle = (viewMode === 'single' && idx !== currentSlideIdx) ? ' style="display:none;"' : '';
      const photoBackground = tpl.id === 'xhs-warm-magazine' && isCover && slide.image && slide.imagePlacement === 'background';
      const intro = animate && viewMode === 'single' && idx === currentSlideIdx;
      const photo = slide.image ? '<img src="' + esc(slide.image.url) + '" alt="' + esc(slide.image.alt) +
        '"' + (photoBackground ? ' class="cover-backdrop"' : '') + '>' : '';

      let bodyHtml = slide.bodyParagraphs.map(text =>
        '<p class="slide-subtitle anim-item">' + formatInline(text) + '</p>').join('');

      if (slide.diagram) {
        bodyHtml += '<div class="aimake-diagram-box">' + renderClientMermaidSvg(slide.diagram.code) + '</div>';
      }

      if (photo && !photoBackground) {
        bodyHtml += '<figure class="pg-slide-figure">' + photo + '</figure>';
      }

      if (slide.table) {
        const header = slide.table.head.map(cell => '<th scope="col">' + formatInline(cell) + '</th>').join('');
        const rows = slide.table.rows.map(row => '<tr>' + slide.table.head.map((_, col) =>
          '<td>' + formatInline(row[col]) + '</td>').join('') + '</tr>').join('');
        bodyHtml += '<table class="pg-slide-table"><thead><tr>' + header + '</tr></thead><tbody>' + rows + '</tbody></table>';
      }

      if (slide.metrics && slide.metrics.length > 0) {
        bodyHtml += '<div class="metrics-grid aimake-metrics-grid">' +
          slide.metrics.map(m =>
            '<div class="metric-card anim-item">' +
              '<div class="metric-label">' + esc(m.label) + '</div>' +
              '<div class="metric-val"><span>' + esc(m.value) + '</span>' +
              (m.delta ? '<span class="metric-delta">' + esc(m.delta) + '</span>' : '') +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>';
      }

      if (slide.comparison) {
        bodyHtml += '<div class="compare-grid">' +
          '<div class="compare-col anim-item"><h3>' + esc(slide.comparison.leftTitle) + '</h3>' +
            slide.comparison.leftItems.map(it => '<p>• ' + formatInline(it) + '</p>').join('') +
          '</div>' +
          '<div class="compare-col highlight anim-item"><h3>' + esc(slide.comparison.rightTitle) + '</h3>' +
            slide.comparison.rightItems.map(it => '<p>✓ ' + formatInline(it) + '</p>').join('') +
          '</div>' +
        '</div>';
      }

      if (slide.bullets && slide.bullets.length > 0) {
        const useGrid = (isWide && slide.bullets.length >= 4) || slide.layout === 'quad';
        bodyHtml += '<ul class="bullet-list aimake-bullets' + (useGrid ? ' grid-2col' : '') + '">' +
          slide.bullets.map((b, bIdx) =>
            '<li class="anim-item"><span class="bullet-dot">' + String(bIdx + 1).padStart(2, '0') + '</span>' +
            '<span>' + formatInline(b) + '</span></li>'
          ).join('') +
        '</ul>';
      }

      if (slide.code) {
        bodyHtml += '<pre class="code-box anim-item" style="background:rgba(0,0,0,0.3);padding:14px;border-radius:12px;overflow:auto;"><code>' + esc(slide.code.code) + '</code></pre>';
      }

      if (slide.quote) {
        bodyHtml += '<div class="quote-box anim-item" style="font-size:24px;line-height:1.6;font-style:italic;"><div>“' + formatInline(slide.quote.text) + '”</div></div>';
      }

      const citation = readerCitation(slide.cite, slide.citeLabel, fm.locale);
      const citeLabel = citation ? readerCitationElement(citation).outerHTML : esc(fm.author || 'Aimake Studio');
      const wmLabel = 'Made with Aimake.cc · #' + esc(tpl.id);
      const slideNum = String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      const progressScale = ((idx + 1) / Math.max(1, total)).toFixed(3);

      const markup = '<section class="aimake-slide layout-' + esc(slide.layout || 'bullets') +
        (photoBackground ? ' photo-background' : '') + (intro ? ' pg-enter' : '') +
        '" id="slide-' + idx + '" data-slide-idx="' + idx + '"' + hiddenStyle + '>' +
        (photoBackground ? photo : '') +
        '<div class="progress-track" style="transform:scaleX(' + progressScale + ');"></div>' +
        '<div class="top-bar">' +
          '<span class="eyebrow">' + esc(slide.eyebrow || (tpl.category || 'DECK').toUpperCase()) + '</span>' +
          '<span class="page-index">' + slideNum + '</span>' +
        '</div>' +
        '<div class="content-zone">' +
          '<h1 class="slide-title aimake-title anim-item" data-base-px="' + titlePx + '" style="font-size:' + titlePx + 'px;">' + formatInline(slide.title) + '</h1>' +
          (slide.subtitle ? '<p class="slide-subtitle anim-item">' + formatInline(slide.subtitle) + '</p>' : '') +
          bodyHtml +
        '</div>' +
        '<div class="footer-bar">' +
          '<span>' + citeLabel + '</span>' +
          (fm.watermark === 'false' ? '' : '<span>' + wmLabel + '</span>') +
        '</div>' +
      '</section>';
      if (!photoEssay) return markup;
      const fragment = document.createElement('template');
      fragment.innerHTML = markup;
      const section = fragment.content.firstElementChild;
      composePhotoEssayPage(section, slide.image?.url, slide.image?.alt, slide.imagePlacement);
      return section.outerHTML;
    }

    let compileTimeout = null;
    let previewOutput;
    function scheduleCompile() {
      if (compileTimeout) clearTimeout(compileTimeout);
      compileTimeout = setTimeout(compileNow, 80);
    }

    function compileNow(animate = false) {
      const raw = elInput.value;
      updateGutter();

      const parsed = parseClientMarkdown(raw);
      totalSlides = Math.max(1, parsed.slides.length);
      currentSlideIdx = Math.max(0, Math.min(totalSlides - 1, currentSlideIdx));
      syncPageActions();
      rememberDraft();

      const tplId = TEMPLATE_MAP.has(parsed.fm.template) ? parsed.fm.template : 'apple-bento-launch';
      const tpl = TEMPLATE_MAP.get(tplId);
      elTemplate.value = tplId;

      const sourceAspect = allowedAspects.includes(parsed.fm.aspect) ? parsed.fm.aspect : 'auto';
      const aspect = sourceAspect === 'auto' ? tpl.aspect : sourceAspect;
      elAspect.value = sourceAspect;
      const locale = Array.from(elLocale.options).some(option => option.value === parsed.fm.locale)
        ? parsed.fm.locale : 'zh-CN';
      elLocale.value = locale;

      const curTitle = parsed.fm.title || parsed.slides[0]?.title || '未命名作品';
      if (elStageStatusName) elStageStatusName.textContent = curTitle;

      const sourceCount = parsed.slides.filter(slide => slide.cite).length;
      sourceToggle.hidden = sourceCount === 0;
      sourceToggle.textContent = '来源 (' + sourceCount + ')';

      const isWide = aspect === '16:9';
      const nativeDims = {
        '16:9': { w: 1920, h: 1080 },
        '3:4': { w: 1080, h: 1440 },
        '9:16': { w: 1080, h: 1920 },
        '4:5': { w: 1080, h: 1350 },
        '1:1': { w: 1080, h: 1080 }
      };
      const dim = nativeDims[aspect] || { w: 1920, h: 1080 };

      const photoEssay = isPhotoEssay(parsed.fm.edition, tpl.id, aspect);
      const slides = parsed.slides.map((s, idx) => renderNativeSlideHtml(s, idx, totalSlides, tpl, aspect, parsed.fm, animate, photoEssay));
      const slidesHtml = slides.join('') ||
        '<section class="aimake-slide"><div class="content-zone"><h1 class="slide-title">写下第一张卡片的标题</h1></div></section>';

      const slideTheme = ['light', 'dark'].includes(parsed.fm.theme) ? parsed.fm.theme : 'template';

      const stageScript = '<script>' +
        'var NATIVE_W = ' + dim.w + '; var NATIVE_H = ' + dim.h + '; var VIEW_MODE = "' + viewMode + '"; var USER_ZOOM = ' + (typeof userZoomScale === 'number' ? userZoomScale : '"auto"') + ';' +
        'function fitPgStage() {' +
        '  var root = document.getElementById("aimake-deck-root");' +
        '  if (!root) return;' +
        '  var vw = document.documentElement.clientWidth || window.innerWidth;' +
        '  var vh = document.documentElement.clientHeight || window.innerHeight;' +
        '  if (vw < 40 || vh < 40) return;' +
        '  var padX = vw < 520 ? 20 : 40;' +
        '  var padY = vw < 520 ? 20 : 36;' +
        '  var autoScale = VIEW_MODE === "single"' +
        '    ? Math.min(1, (vw - padX) / NATIVE_W, (vh - padY) / NATIVE_H)' +
        '    : Math.min(0.68, (vw - padX) / NATIVE_W);' +
        '  var appliedScale = USER_ZOOM === "auto" ? autoScale : USER_ZOOM;' +
        '  root.style.zoom = String(Math.max(0.05, appliedScale).toFixed(4));' +
        '}' +
        'window.fitPgStage = fitPgStage;' +
        'window.addEventListener("resize", fitPgStage);' +
        'window.addEventListener("DOMContentLoaded", fitPgStage);' +
        'window.addEventListener("message", function(ev) {' +
        '  if (ev.data && ev.data.type === "aimake:pg-zoom") {' +
        '    USER_ZOOM = ev.data.zoom; fitPgStage();' +
        '  }' +
        '});' +
        'fitPgStage(); setTimeout(fitPgStage, 40);' +
        '<' + '/script>';

      const frameStyles = tpl.css +
        '\\nhtml { width:100%; height:100%; margin:0; padding:0; }\\n' +
        'body { width:100%; margin:0; padding:' + (viewMode === 'single' ? '0' : '24px 0 48px') + '; min-height:100vh; height:' + (viewMode === 'single' ? '100vh' : 'auto') + '; background:transparent !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:' + (viewMode === 'single' ? 'center' : 'flex-start') + ' !important; box-sizing:border-box; overflow:' + (viewMode === 'single' ? 'hidden' : 'auto') + '; }\\n' +
        '#aimake-deck-root { display:flex !important; flex-direction:column !important; gap:40px !important; align-items:center !important; }\\n' +
        '.aimake-slide { width:' + dim.w + 'px !important; height:' + dim.h + 'px !important; flex-shrink:0; }\\n' +
        '@media screen and (prefers-reduced-motion: no-preference) { .pg-preview .pg-enter .slide-title { animation: pg-heading-in 240ms ease-out; } .pg-preview .pg-enter .cover-backdrop { animation: pg-photo-settle 650ms ease-out; } }\\n' +
        '@keyframes pg-heading-in { from { transform:translateY(12px); opacity:0.65; } } @keyframes pg-photo-settle { from { transform:scale(1.035); } }\\n' +
        (photoEssay ? PHOTO_ESSAY_CSS :
        '/* Metric KPI cards nowrap, fluid clamp, and balance formatting */\\n' +
        '.content-zone { flex: 1 !important; display: flex !important; flex-direction: column !important; justify-content: flex-start !important; gap: 28px !important; min-height: 0 !important; overflow: hidden !important; margin-top: 16px !important; }\\n' +
        '.pg-slide-figure { margin:0; width:100%; min-height:0; flex:1; overflow:hidden; }\\n' +
        '.pg-slide-figure img { display:block; width:100%; height:100%; object-fit:contain; }\\n' +
        '.pg-slide-table { width:100%; border-collapse:collapse; font-size:' + (isWide ? '26px' : '29px') + '; line-height:1.5; color:var(--ink); background:var(--surface); }\\n' +
        '.pg-slide-table th, .pg-slide-table td { border-bottom:1px solid var(--border); padding:20px 24px; text-align:start; }\\n' +
        '.pg-slide-table th { font-weight:700; color:var(--accent); }\\n' +
        '.aimake-metrics-grid { display: grid !important; gap: 24px !important; margin-top: 12px !important; }\\n' +
        '.aimake-metrics-grid:has(.metric-card:nth-child(4)) { grid-template-columns: 1fr 1fr !important; }\\n' +
        '.aimake-metrics-grid:has(.metric-card:nth-child(3)):not(:has(.metric-card:nth-child(4))) { grid-template-columns: repeat(3, 1fr) !important; }\\n' +
        '.aimake-metrics-grid:not(:has(.metric-card:nth-child(3))) { grid-template-columns: 1fr 1fr !important; }\\n' +
        '.metric-card { min-width: 0 !important; overflow: hidden !important; display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 16px !important; padding: ' + (isWide ? '36px 44px' : '28px 32px') + ' !important; border-radius: var(--radius, 28px) !important; background: var(--surface) !important; border: var(--bw, 1px) solid var(--border) !important; box-shadow: var(--card-shadow, 0 8px 24px rgba(0,0,0,0.06)) !important; }\\n' +
        '.metric-label { font-size: ' + (isWide ? '22px' : '18px') + ' !important; font-weight: 600 !important; color: var(--muted) !important; white-space: nowrap !important; text-wrap: balance !important; word-break: keep-all !important; overflow: hidden !important; text-overflow: ellipsis !important; margin: 0 !important; }\\n' +
        '.metric-val { font-family: var(--mono) !important; white-space: nowrap !important; flex-wrap: nowrap !important; display: flex !important; align-items: baseline !important; gap: 12px !important; font-size: ' + (isWide ? '58px' : '46px') + ' !important; font-weight: 800 !important; color: var(--accent) !important; font-variant-numeric: tabular-nums !important; margin: 0 !important; }\\n' +
        '.metric-val > span { white-space: nowrap !important; }\\n' +
        '.metric-delta { font-family: var(--mono) !important; white-space: nowrap !important; font-size: ' + (isWide ? '18px' : '15px') + ' !important; font-weight: 600 !important; padding: 4px 12px !important; border-radius: 999px !important; background: var(--accent-soft, rgba(0, 113, 227, 0.12)) !important; color: var(--accent) !important; flex-shrink: 0 !important; }\\n' +
        '.compare-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 20px !important; margin-top: 12px !important; }\\n' +
        '.compare-col { padding: 24px 28px !important; border-radius: var(--radius, 20px) !important; border: var(--bw, 1px) solid var(--border) !important; background: var(--surface) !important; display: flex !important; flex-direction: column !important; gap: 12px !important; }\\n' +
        '.compare-col h3 { margin: 0 !important; font-size: 20px !important; font-weight: 700 !important; }\\n' +
        '.compare-col p { margin: 0 !important; font-size: 16px !important; line-height: 1.5 !important; color: var(--muted) !important; }\\n' +
        '.compare-col.highlight { border-color: var(--accent) !important; background: var(--accent-soft, rgba(0, 113, 227, 0.06)) !important; }\\n' +
        '.compare-col.highlight p { color: var(--ink) !important; }\\n') +
        '@media print { @page { size:' + (dim.w / 96) + 'in ' + (dim.h / 96) + 'in; margin:0; } body { background:#fff !important; padding:0 !important; height:auto !important; overflow:visible !important; } #aimake-deck-root { zoom:1 !important; gap:0 !important; } .aimake-slide { display:flex !important; break-after:page; box-shadow:none !important; print-color-adjust:exact; } }\\n';
      previewOutput = { dim, frameStyles, slides, locale, slideTheme };
      const frameKey = [tpl.id, locale, slideTheme, aspect, viewMode, photoEssay ? '1' : '0', typeof userZoomScale === 'number' ? userZoomScale : 'auto'].join('|');
      const existingDoc = elFrame.contentDocument;
      const existingRoot = existingDoc && existingDoc.getElementById('aimake-deck-root');
      if (existingRoot && existingRoot.dataset.frameKey === frameKey) {
        const prevImgs = new Map();
        existingRoot.querySelectorAll('img[src]').forEach(img => {
          const src = img.getAttribute('src');
          if (src && img.complete && img.naturalWidth > 0 && !prevImgs.has(src)) {
            prevImgs.set(src, img);
          }
        });
        const temp = existingDoc.createElement('div');
        temp.innerHTML = slidesHtml;
        temp.querySelectorAll('img[src]').forEach(newImg => {
          const src = newImg.getAttribute('src');
          const cached = src && prevImgs.get(src);
          if (cached && cached.className === newImg.className && cached.getAttribute('style') === newImg.getAttribute('style')) {
            const nextAlt = newImg.getAttribute('alt');
            if (nextAlt === null) cached.removeAttribute('alt');
            else cached.setAttribute('alt', nextAlt);
            prevImgs.delete(src);
            newImg.replaceWith(cached);
          }
        });
        existingRoot.replaceChildren(...Array.from(temp.childNodes));
        if (typeof elFrame.contentWindow?.fitPgStage === 'function') {
          elFrame.contentWindow.fitPgStage();
        }
      } else {
        const fullHtml = '<!DOCTYPE html><html lang="' + locale + '" data-theme="' + slideTheme + '"><head><meta charset="utf-8"/><style>' + frameStyles +
          'html { background: transparent !important; color-scheme: normal; }</style></head><body class="pg-preview" data-width="' + dim.w + '" data-height="' + dim.h + '"><div id="aimake-deck-root" data-frame-key="' + esc(frameKey) + '">' + slidesHtml + '</div>' + stageScript + '</body></html>';
        elFrame.srcdoc = fullHtml;
      }
      elCharCount.textContent = raw.length + ' 字符 · ' + totalSlides + ' 页 · 模板: ' + tpl.id;
      const ind = document.getElementById('pg-slide-indicator');
      if (ind) {
        ind.textContent = String(currentSlideIdx + 1).padStart(2, '0') + ' / ' + String(totalSlides).padStart(2, '0');
      }
      renderCardSlidePills();
      if (!isApplyingFromCard) {
        syncCardFormFromMarkdown();
      }
    }

    // Card Form Bi-directional Sync
    const cardEyebrow = document.getElementById('card-eyebrow');
    const cardTitle = document.getElementById('card-title');
    const imageInput = document.getElementById('cover-background-file');
    const imageButton = document.getElementById('btn-page-image');
    const placementButton = document.getElementById('btn-cover-background');
    let pickerSelection;
    const cardSubtitle = document.getElementById('card-subtitle');
    const cardBullets = document.getElementById('card-bullets');
    const cardExtra = document.getElementById('card-extra');

    function syncCardFormFromMarkdown() {
      const parsed = parseClientMarkdown(elInput.value);
      const slide = parsed.slides[currentSlideIdx] || parsed.slides[0];
      const cover = parsed.fm.template === 'xhs-warm-magazine' && (currentSlideIdx === 0 || slide?.layout === 'cover');
      const background = cover && slide?.imagePlacement === 'background';
      imageButton.dataset.placement = background ? 'background' : 'inset';
      imageButton.querySelector('span').textContent = background ? '替换封面背景图' : slide?.imageSlot ? '替换本页插图' : '添加本页插图';
      placementButton.hidden = !cover;
      placementButton.textContent = background ? '改为本页插图' : slide?.image ? '用作封面背景' : '选择封面背景图';
      if (!slide) return;
      if (document.activeElement !== cardEyebrow) cardEyebrow.value = slide.eyebrow || '';
      if (document.activeElement !== cardTitle) cardTitle.value = slide.title || '';
      if (document.activeElement !== cardSubtitle) cardSubtitle.value = slide.subtitle || '';
      if (document.activeElement !== cardBullets) cardBullets.value = (slide.bullets || []).join('\\n');
      if (document.activeElement !== cardExtra) {
        cardExtra.value = slide.fields.extra.map(part => slide.raw.slice(part.start, part.end)).join('\\n\\n');
      }
    }

    function patchExtraField(slide, value) {
      const ranges = slide.fields.extra;
      const previous = ranges.map(part => slide.raw.slice(part.start, part.end)).join('\\n\\n');
      if (value === previous) return [];
      if (!ranges.length) return [{ start: slide.raw.length, end: slide.raw.length, text: '\\n\\n' + value }];

      let left = 0;
      while (left < previous.length && left < value.length && previous[left] === value[left]) left++;
      let right = previous.length;
      let nextRight = value.length;
      while (right > left && nextRight > left && previous[right - 1] === value[nextRight - 1]) {
        right--;
        nextRight--;
      }
      // The form joins editable blocks with blank lines. Keep intervening images, speech and metadata in place.
      const edits = [];
      let position = 0;
      let inserted = false;
      for (const part of ranges) {
        const size = part.end - part.start;
        const start = Math.max(0, Math.min(left - position, size));
        const end = Math.max(0, Math.min(right - position, size));
        const insertHere = !inserted && left <= position + size;
        const text = insertHere ? value.slice(left, nextRight) : '';
        if (end > start || text) edits.push({ start: part.start + start, end: part.start + end, text });
        if (insertHere) inserted = true;
        position += size + 2;
      }
      return edits;
    }

    function patchBulletField(slide, value) {
      const parts = slide.fields.bullets;
      const before = parts.map(part => slide.raw.slice(part.start, part.end));
      const after = value.split('\\n').map(line => line.trim().replace(/^[-*]\\s+/, '')).filter(Boolean);
      let first = 0;
      while (first < before.length && first < after.length && before[first] === after[first]) first++;
      let oldEnd = before.length;
      let newEnd = after.length;
      while (oldEnd > first && newEnd > first && before[oldEnd - 1] === after[newEnd - 1]) {
        oldEnd--; newEnd--;
      }
      const edits = [];
      const shared = Math.min(oldEnd, newEnd);
      for (let i = first; i < shared; i++) edits.push({ ...parts[i], text: after[i] });
      for (let i = shared; i < oldEnd; i++) edits.push({ start: parts[i].marker, end: parts[i].end, text: '' });
      if (newEnd > shared) {
        const rows = after.slice(shared, newEnd).map(line => '- ' + line).join('\\n');
        const next = parts[oldEnd];
        const at = next ? next.marker : parts.at(-1)?.end ?? slide.raw.length;
        edits.push({ start: at, end: at, text: next ? rows + '\\n' : '\\n' + rows });
      }
      return edits;
    }

    function patchCardField(slide, field, value) {
      if (field === 'extra') return patchExtraField(slide, value);
      if (field === 'bullets') return patchBulletField(slide, value);
      if (field === 'eyebrow') {
        const comment = slide.commentRaw;
        const pair = /(?:<!--|\\|)(\\s*eyebrow\\s*:\\s*)([^|]*?)(?=\\s*(?:\\||-->))/.exec(comment);
        if (pair) {
          const start = slide.commentStart + pair.index + pair[0].length - pair[2].length;
          return [{ start, end: start + pair[2].length, text: value }];
        }
        if (!value) return [];
        if (comment) {
          const at = slide.commentStart + comment.lastIndexOf('-->');
          return [{ start: at, end: at, text: '| eyebrow: ' + value + ' ' }];
        }
        return [{ start: 0, end: 0, text: '<!-- eyebrow: ' + value + ' -->\\n\\n' }];
      }
      const part = slide.fields[field][0];
      if (part) return [{ ...part, text: part.bare && value ? ' ' + value : value }];
      if (!value) return [];
      const after = field === 'subtitle' ? slide.fields.title[0]?.end : undefined;
      const at = after ?? (slide.commentRaw ? slide.commentStart + slide.commentRaw.length : 0);
      return [{ start: at, end: at, text: (at ? '\\n' : '') + (field === 'subtitle' ? '## ' : '# ') + value + '\\n' }];
    }

    function applySlideEdits(manuscript, slide, edits) {
      let updated = slide.raw;
      for (const edit of edits.sort((a, b) => b.start - a.start)) {
        updated = updated.slice(0, edit.start) + edit.text + updated.slice(edit.end);
      }
      const separator = !slide.raw && manuscript && !manuscript.endsWith('\\n') ? '\\n\\n' : '';
      elInput.value = manuscript.slice(0, slide.sourceStart) + separator + updated + manuscript.slice(slide.sourceStart + slide.raw.length);
    }

    function applyCardFormToMarkdown(event) {
      const manuscript = elInput.value;
      const slide = parseClientMarkdown(manuscript).slides[currentSlideIdx]
        || { raw: '', sourceStart: manuscript.length, commentRaw: '', fields: { title: [], subtitle: [], bullets: [], extra: [] } };
      const field = event.target.id.slice('card-'.length);
      const edits = patchCardField(slide, field, event.target.value);
      if (!edits.length) return;
      applySlideEdits(manuscript, slide, edits);
      isApplyingFromCard = true;
      try { compileNow(); } finally { isApplyingFromCard = false; }
    }

    for (const control of [cardEyebrow, cardTitle, cardSubtitle, cardBullets, cardExtra]) {
      control.addEventListener('input', applyCardFormToMarkdown);
    }

    function writePageImage(mode, data, alt) {
      const manuscript = elInput.value;
      const { slides } = parseClientMarkdown(manuscript);
      const slide = slides[currentSlideIdx] || { raw: '', sourceStart: manuscript.length };
      const edits = [];
      if (data) {
        const markdown = '![' + alt + '](' + data + ')';
        const slot = slide.imageSlot;
        edits.push(slot ? { ...slot, text: markdown } : {
          start: slide.raw.length, end: slide.raw.length, text: (slide.raw ? '\\n\\n' : '') + markdown
        });
      }
      // Magazine photography fills its spread. A chosen inset preserves the illustration's edges.
      const before = slide.commentRaw;
      const placement = mode === 'background' ? 'background' : 'inset';
      if (!before) {
        edits.push({ start: 0, end: 0, text: '<!-- image-placement: ' + placement + ' -->\\n\\n' });
      } else {
        const field = /((?:<!--|\\|)\\s*image-placement\\s*:\\s*)[^|]*?(?=\\s*(?:\\||-->))/i;
        const after = field.test(before)
          ? before.replace(field, (_, prefix) => prefix + placement)
          : before.replace(/(\\s*-->)$/, ' | image-placement: ' + placement + '$1');
        edits.push({ start: slide.commentStart, end: slide.commentStart + before.length, text: after });
      }
      applySlideEdits(manuscript, slide, edits);
      compileNow(true);
    }

    function selectPageImage(mode) {
      pickerSelection = { mode, manuscript: elInput.value, page: currentSlideIdx, version: ++imageSelectionVersion };
      imageInput.click();
    }
    imageButton.addEventListener('click', () => selectPageImage(imageButton.dataset.placement));
    placementButton.addEventListener('click', () => {
      const slide = parseClientMarkdown(elInput.value).slides[currentSlideIdx];
      if (!slide?.image) return selectPageImage('background');
      writePageImage(slide.imagePlacement === 'background' ? 'inset' : 'background');
    });

    // Preserve transparency and the original bytes of small diagrams. Bound larger images for portable drafts.
    async function readPageImage(file) {
      const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      const signature = file.type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
      if (!signature.every((byte, i) => header[i] === byte)) throw new Error();
      const bitmap = await createImageBitmap(file);
      try {
        let scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size * 4 / 3 + 32 <= MAX_COVER_SIZE) {
          const data = await asDataUrl(file);
          if (COVER_DATA.test(data)) return data;
        }
        const canvas = document.createElement('canvas');
        do {
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const data = canvas.toDataURL(file.type, 0.87);
          if (data.length <= MAX_COVER_SIZE && COVER_DATA.test(data)) return data;
          scale *= 0.75;
        } while (Math.max(canvas.width, canvas.height) > 1);
        throw new Error();
      } finally { bitmap.close(); }
    }
    imageInput.addEventListener('cancel', () => { pickerSelection = null; });
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files[0];
      const target = pickerSelection || {
        mode: imageButton.dataset.placement, manuscript: elInput.value,
        page: currentSlideIdx, version: ++imageSelectionVersion
      };
      pickerSelection = null;
      imageInput.value = '';
      if (!file) return;
      if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 16 * 1024 * 1024) {
        showToast('请选择 16 MB 以内的 JPG 或 PNG');
        return;
      }
      try {
        const data = await readPageImage(file);
        if (target.version !== imageSelectionVersion || target.manuscript !== elInput.value || target.page !== currentSlideIdx) {
          showToast('页面或原稿已改变，请在目标页重新选图');
          return;
        }
        const alt = target.mode === 'background' ? '封面背景图' :
          file.name.replace(/\\.(?:png|jpe?g)$/i, '').replace(/[\\[\\]\\x00-\\x1f]/g, '').trim().slice(0, 120) || '本页插图';
        writePageImage(target.mode, data, alt);
      } catch (_) { showToast('图片无法读取，请换一张 JPG 或 PNG'); }
    });

    function editSlideSequence(action) {
      const manuscript = elInput.value;
      const { slides } = parseClientMarkdown(manuscript);
      const slide = slides[currentSlideIdx];
      if (action === 'delete' && slides.length <= 1) {
        showToast('至少保留一页卡片');
        return;
      }
      imageSelectionVersion++;
      if (action === 'delete') {
        const next = slides[currentSlideIdx + 1];
        const start = next ? slide.sourceStart : slides[currentSlideIdx - 1].sourceStart + slides[currentSlideIdx - 1].raw.length;
        const end = next ? next.sourceStart : slide.sourceStart + slide.raw.length;
        elInput.value = manuscript.slice(0, start) + manuscript.slice(end);
        currentSlideIdx = Math.min(currentSlideIdx, slides.length - 2);
      } else {
        const text = action === 'copy' && slide ? slide.raw : '# 新卡片';
        const end = slide ? slide.sourceStart + slide.raw.length : manuscript.length;
        elInput.value = manuscript.slice(0, end) + (slide ? '\\n\\n---\\n\\n' : '\\n') + text + manuscript.slice(end);
        currentSlideIdx = slide ? currentSlideIdx + 1 : 0;
      }
      compileNow();
      showToast({ add: '已新增一页', copy: '已复制当前页', delete: '已删除当前页' }[action]);
    }
    [
      ['add', 'btn-card-add-slide', 'pg-add-slide'],
      ['copy', 'btn-card-dup-slide', 'pg-copy-slide'],
      ['delete', 'btn-card-del-slide', 'pg-del-slide'],
    ].forEach(([action, ...ids]) => {
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => editSlideSequence(action));
      });
    });

    function renderCardSlidePills() {
      const container = document.getElementById('card-slide-pills');
      if (!container) return;
      let html = '';
      for (let i = 0; i < totalSlides; i++) {
        const isCur = i === currentSlideIdx;
        html += '<button type="button" class="plain-action card-slide-pill' + (isCur ? ' active' : '') + '" onclick="goToSlide(' + i + ')">' +
          String(i + 1).padStart(2, '0') +
        '</button>';
      }
      container.innerHTML = html;
    }

    function syncPageActions() {
      const prevBtn = document.getElementById('pg-prev-slide');
      const nextBtn = document.getElementById('pg-next-slide');
      const dockDel = document.getElementById('pg-del-slide');
      const cardDel = document.getElementById('btn-card-del-slide');
      if (prevBtn) prevBtn.disabled = currentSlideIdx === 0;
      if (nextBtn) nextBtn.disabled = currentSlideIdx >= totalSlides - 1;
      if (dockDel) dockDel.disabled = totalSlides < 2;
      if (cardDel) cardDel.disabled = totalSlides < 2;
    }

    function goToSlide(idx) {
      const previous = currentSlideIdx;
      currentSlideIdx = Math.max(0, Math.min(totalSlides - 1, idx));
      if (previous !== currentSlideIdx) imageSelectionVersion++;
      syncPageActions();
      rememberDraft();
      const ind = document.getElementById('pg-slide-indicator');
      if (ind) ind.textContent = String(currentSlideIdx + 1).padStart(2, '0') + ' / ' + String(totalSlides).padStart(2, '0');

      try {
        const fDoc = elFrame.contentDocument || elFrame.contentWindow.document;
        if (fDoc && viewMode === 'single') {
          fDoc.querySelectorAll('.aimake-slide').forEach((sl, sIdx) => {
            sl.style.display = sIdx === currentSlideIdx ? '' : 'none';
            if (previous !== currentSlideIdx) sl.classList.toggle('pg-enter', sIdx === currentSlideIdx);
          });
          if (elFrame.contentWindow && elFrame.contentWindow.fitPgStage) {
            elFrame.contentWindow.fitPgStage();
          }
        }
      } catch (_) {}

      renderCardSlidePills();
      syncCardFormFromMarkdown();
    }
    window.goToSlide = goToSlide;

    const btnPrev = document.getElementById('pg-prev-slide');
    const btnNext = document.getElementById('pg-next-slide');
    if (btnPrev) btnPrev.addEventListener('click', () => goToSlide(currentSlideIdx - 1));
    if (btnNext) btnNext.addEventListener('click', () => goToSlide(currentSlideIdx + 1));

    // Snippet Inserters (+mermaid, +metric, etc.)
    document.querySelectorAll('[data-insert]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-insert');
        let snippet = '';
        if (kind === 'metric') {
          snippet = '\\n\\n\`\`\`metric\\n- 核心指标: 99.8% (同比提升 +42%)\\n- 响应时延: 120ms (-88%)\\n\`\`\`\\n';
        } else if (kind === 'mermaid') {
          snippet = '\\n\\n\`\`\`mermaid\\nflowchart LR\\n  Input[Markdown 原稿] --> Engine{Aimake AST}\\n  Engine --> Output([Slide · Diagram · SVG])\\n\`\`\`\\n';
        } else if (kind === 'compare') {
          snippet = '\\n\\n\`\`\`compare\\n传统方案 :: 流程漫长 | 维护高昂 | 数据上云\\n爱创方案 :: 纯本地优先 | 零云端依赖 | 终身私有留存\\n\`\`\`\\n';
        } else if (kind === 'code') {
          snippet = '\\n\\n\`\`\`bash\\naimake render deck.md -f pptx -o output/\\n\`\`\`\\n';
        } else if (kind === 'quote') {
          snippet = '\\n\\n> 敲击代码行数归零，每个人都成为专属软件造物主。\\n';
        } else if (kind === 'slide') {
          snippet = '\\n\\n---\\n\\n<!-- scene: new-scene | layout: bullets | eyebrow: CHAPTER -->\\n# 新增幻灯片标题\\n## 补充副标题阐述\\n\\n- 核心论据要点一\\n- 核心数据论据二\\n';
        }
        if (snippet && elInput) {
          const hasCursor = document.activeElement === elInput && typeof elInput.selectionStart === 'number' && elInput.selectionStart > 0 && elInput.selectionStart < elInput.value.length;
          if (kind !== 'slide' && !hasCursor) {
            const fmMatch = elInput.value.match(/^(---\\n[\\s\\S]*?\\n---\\n?)([\\s\\S]*)$/);
            const fmHeader = fmMatch ? fmMatch[1] : '';
            const parsed = parseClientMarkdown(elInput.value);
            const slidesArr = parsed.rawSlides.slice();
            const targetIdx = Math.min(Math.max(0, currentSlideIdx), Math.max(0, slidesArr.length - 1));
            if (slidesArr[targetIdx] !== undefined) {
              slidesArr[targetIdx] = slidesArr[targetIdx].trimEnd() + '\\n\\n' + snippet.trim();
              elInput.value = (fmHeader ? fmHeader.trimEnd() + '\\n\\n' : '') + slidesArr.join('\\n\\n---\\n\\n') + '\\n';
            } else {
              elInput.value = elInput.value.trimEnd() + '\\n' + snippet;
            }
          } else {
            const pos = elInput.selectionStart || elInput.value.length;
            elInput.value = elInput.value.slice(0, pos) + snippet + elInput.value.slice(pos);
          }
          compileNow();
          syncCardFormFromMarkdown();
          showToast('已插入 ' + (btn.textContent || kind) + ' 模块');
        }
      });
    });

    // Humanize Cleaner
    function runHumanizer() {
      const raw = elInput.value;
      const cleaned = raw
        .replace(/毫无疑问|毋庸置疑|众所周知/g, "关键突破")
        .replace(/颠覆性创新/g, "效能跃升")
        .replace(/底层逻辑/g, "核心机制")
        .replace(/赋能/g, "驱动")
        .replace(/打通闭环/g, "交付产出");
      elInput.value = cleaned;
      showToast("已完成去 AI 味套话清洗");
      scheduleCompile();
    }
    const btnHumanize = document.getElementById("btn-humanize");
    if (btnHumanize) btnHumanize.addEventListener("click", runHumanizer);
    const btnSrcHumanize = document.getElementById("btn-source-humanize");
    if (btnSrcHumanize) btnSrcHumanize.addEventListener("click", runHumanizer);

    // Template Selector
    if (elTemplate) {
      elTemplate.addEventListener('change', () => applyTemplateFromDrawer(elTemplate.value));
    }

    if (elAspect) {
      elAspect.addEventListener('change', () => {
        elInput.value = setFrontmatter(elInput.value, 'aspect', elAspect.value);
        compileNow();
      });
    }
    if (elLocale) {
      elLocale.addEventListener('change', () => {
        elInput.value = setFrontmatter(elInput.value, 'locale', elLocale.value);
        compileNow();
      });
    }

    const btnCopyWechat = document.getElementById('btn-copy-wechat');
    async function copyWechatRichText() {
      const clipboard = navigator.clipboard;
      if (!clipboard?.write || !window.ClipboardItem) {
        if (!clipboard?.writeText) {
          showToast('当前浏览器无法访问剪贴板，可在导出菜单下载原稿');
          return;
        }
        try {
          await clipboard.writeText(elInput.value);
          showToast('已复制 Markdown 原稿，当前浏览器仅支持纯文本');
        } catch {
          showToast('复制失败，请检查浏览器的剪贴板权限或下载原稿');
        }
        return;
      }
      showToast('正在生成公众号排版…');
      let deckRoot = null;
      for (let retry = 0; retry < 12; retry++) {
        try {
          const fDoc = elFrame.contentDocument || elFrame.contentWindow.document;
          deckRoot = fDoc && fDoc.getElementById('aimake-deck-root');
          if (deckRoot) break;
        } catch (_) {}
        await new Promise(r => setTimeout(r, 60));
      }

      if (!deckRoot) {
        showToast('画布还在渲染，请稍后再复制');
        return;
      }

      try {
        const cloned = deckRoot.cloneNode(true);
        const origNodes = [deckRoot, ...deckRoot.querySelectorAll('*')];
        const cloneNodes = [cloned, ...cloned.querySelectorAll('*')];
        const importantProps = [
          'color', 'background-color', 'font-size', 'font-family', 'font-weight',
          'line-height', 'letter-spacing', 'padding', 'margin', 'border', 'border-radius', 'display'
        ];
        const win = elFrame.contentWindow;
        for (let i = 0; i < origNodes.length && i < cloneNodes.length; i++) {
          const o = origNodes[i];
          const c = cloneNodes[i];
          if (o && c && c.style && win) {
            const cs = win.getComputedStyle(o);
            importantProps.forEach(p => {
              const v = cs.getPropertyValue(p);
              if (v) c.style.setProperty(p, v);
            });
          }
        }

        // The single-slide preview hides the other pages. Include all pages in the pasted article.
        const slides = [...cloned.querySelectorAll('.aimake-slide')];
        const layout = slides.find(slide => slide.style.display !== 'none')?.style.display || 'block';
        for (const slide of slides) {
          if (slide.style.display === 'none') slide.style.display = layout;
        }
        const htmlStr = '<section data-tool="aimake-studio">' + cloned.innerHTML + '</section>';
        await clipboard.write([new ClipboardItem({
          'text/html': new Blob([htmlStr], { type: 'text/html' }),
          'text/plain': new Blob([elInput.value], { type: 'text/plain' }),
        })]);
        showToast('已复制微信公众号富文本，可粘贴到编辑器预览');
      } catch {
        showToast('复制失败，请检查浏览器的剪贴板权限或下载原稿');
      }
    }

    if (btnCopyWechat) {
      btnCopyWechat.addEventListener('click', copyWechatRichText);
    }
    const drawerCopyWechat = document.getElementById('btn-drawer-copy-wechat');
    if (drawerCopyWechat) {
      drawerCopyWechat.addEventListener('click', () => {
        closeAllDrawers();
        copyWechatRichText();
      });
    }

    // Export PNG, PDF, MD Download
    const btnExportPng = document.getElementById('btn-export-png');
    const btnDrawerPng = document.querySelector('#btn-drawer-export-png button');
    const pngDownloadLink = document.getElementById('png-download-link');
    let lastPngUrl;

    function asDataUrl(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }

    async function embedArtworkImages(root) {
      const sources = new Map();
      async function fetchDataUrl(src) {
        const response = await fetch(src);
        if (!response.ok) throw new Error('作品配图无法读取');
        return asDataUrl(await response.blob());
      }
      await Promise.all(Array.from(root.querySelectorAll('img'), async image => {
        const src = image.src;
        if (src.startsWith('data:')) return;
        if (!sources.has(src)) sources.set(src, fetchDataUrl(src));
        image.src = await sources.get(src);
      }));
    }

    const htmlButton = document.querySelector('#btn-drawer-html button');
    htmlButton.addEventListener('click', async () => {
      htmlButton.disabled = true;
      try {
        compileNow();
        const { frameStyles, slides, locale, slideTheme } = previewOutput;
        const title = parseClientMarkdown(elInput.value).fm.title || 'Aimake';
        const reader = document.implementation.createHTMLDocument(title);
        reader.documentElement.lang = locale;
        reader.documentElement.dataset.theme = slideTheme;
        reader.head.insertAdjacentHTML('afterbegin', '<meta charset="utf-8">' + ${JSON.stringify(readerViewport)});
        const style = reader.createElement('style');
        style.textContent = frameStyles + ${JSON.stringify(readerCss)};
        reader.head.append(style);
        const root = reader.createElement('main');
        root.id = 'aimake-deck-root';
        root.innerHTML = slides.join('');
        for (const slide of root.children) slide.style.removeProperty('display');
        await embedArtworkImages(root);
        const fit = reader.createElement('script');
        fit.textContent = ${JSON.stringify(readerScript)};
        reader.body.append(root, fit);
        const blob = new Blob(['<!doctype html>', reader.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.download = downloadBasename(title) + '.html';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('已下载 HTML 作品');
      } catch (error) {
        showToast(error.message || 'HTML 导出失败');
      } finally {
        htmlButton.disabled = false;
      }
    });

    async function renderSlidePng(preview, page) {
      const { dim, frameStyles, slides, locale, slideTheme } = preview;
      const slideHtml = slides[page];
      if (!slideHtml) throw new Error('请先添加卡片');
      const svgNs = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNs, 'svg');
      const foreignObject = document.createElementNS(svgNs, 'foreignObject');
      svg.setAttribute('width', dim.w * 2);
      svg.setAttribute('height', dim.h * 2);
      svg.setAttribute('viewBox', '0 0 ' + dim.w + ' ' + dim.h);
      svg.setAttribute('data-theme', slideTheme);
      foreignObject.setAttribute('width', dim.w);
      foreignObject.setAttribute('height', dim.h);

      const artboard = document.createElement('div');
      artboard.lang = locale;
      artboard.dataset.theme = slideTheme;
      artboard.style.cssText = 'margin:0;font-family:var(--font),sans-serif;color:var(--ink);';
      artboard.innerHTML = slideHtml;
      const slide = artboard.firstElementChild;
      slide.style.removeProperty('display');
      const styles = document.createElement('style');
      styles.textContent = frameStyles + '\\n.aimake-slide { margin:0 !important; box-shadow:none !important; }';
      artboard.prepend(styles);
      await embedArtworkImages(artboard);
      foreignObject.append(artboard);
      svg.append(foreignObject);

      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await image.decode();

      const canvas = document.createElement('canvas');
      canvas.width = dim.w * 2;
      canvas.height = dim.h * 2;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('浏览器画布不可用');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法编码图片')), 'image/png');
        });
        return { blob, title: slide.querySelector('h1')?.textContent };
      } finally {
        canvas.width = canvas.height = 0;
      }
    }

    async function exportCurrentPng() {
      if (btnExportPng) btnExportPng.disabled = true;
      btnDrawerPng.disabled = true;
      showToast('正在生成当前页 PNG…');
      try {
        clearTimeout(compileTimeout);
        compileNow();
        const page = currentSlideIdx;
        const { blob, title } = await renderSlidePng(previewOutput, page);
        const number = String(page + 1).padStart(2, '0');
        const name = '第' + number + '页-' + downloadBasename(title || '卡片', 50) + '.png';
        if (lastPngUrl) URL.revokeObjectURL(lastPngUrl);
        lastPngUrl = URL.createObjectURL(blob);
        pngDownloadLink.href = lastPngUrl;
        pngDownloadLink.download = name;
        pngDownloadLink.textContent = '下载 ' + name;
        pngDownloadLink.hidden = false;
        pngDownloadLink.click();
        showToast('已生成 ' + name + '，可在「导出」中再次下载');
      } catch (error) {
        if (error.message === '请先添加卡片') {
          showToast(error.message);
        } else {
          showToast('未能生成 PNG，可在「导出」中另存为 PDF');
        }
      } finally {
        if (btnExportPng) btnExportPng.disabled = false;
        btnDrawerPng.disabled = false;
      }
    }

    if (btnExportPng) btnExportPng.addEventListener('click', exportCurrentPng);
    btnDrawerPng.addEventListener('click', exportCurrentPng);

    function createPngArchive() {
      // The packaged CLI includes this browser build. Initialize it on the first ZIP export.
      if (!window.JSZip) {
        ${typeof __JSZIP_BROWSER_SOURCE__ === 'string' ? __JSZIP_BROWSER_SOURCE__ : await fs.readFile(createRequire(import.meta.url).resolve('jszip/dist/jszip.min.js'), 'utf8')}
      }
      return new window.JSZip();
    }

    const zipButton = document.querySelector('#btn-drawer-png-zip button');
    const zipStatus = document.getElementById('png-zip-status');
    const zipLink = document.getElementById('png-zip-link');
    zipButton.addEventListener('click', async () => {
      if (zipButton.disabled) return;
      zipButton.disabled = true;
      zipLink.hidden = true;
      if (zipLink.hasAttribute('href')) {
        URL.revokeObjectURL(zipLink.href);
        zipLink.removeAttribute('href');
      }
      let pageNumber = 0;
      try {
        clearTimeout(compileTimeout);
        compileNow();
        const preview = previewOutput;
        const count = preview.slides.length;
        if (!count) throw new Error('请先添加卡片');
        const archive = createPngArchive();
        const archiveName = downloadBasename(elStageStatusName.textContent, 50) + '-PNG图集.zip';
        const digits = Math.max(2, String(count).length);
        for (let page = 0; page < count; page++) {
          pageNumber = page + 1;
          zipStatus.textContent = '正在生成第 ' + pageNumber + ' / ' + count + ' 页…';
          const { blob, title } = await renderSlidePng(preview, page);
          const number = String(pageNumber).padStart(digits, '0');
          const name = '第' + number + '页-' + downloadBasename(title || '卡片', 50) + '.png';
          archive.file(name, await blob.arrayBuffer());
        }
        pageNumber = 0;
        zipStatus.textContent = '正在打包 ' + count + ' 张 PNG…';
        const zip = await archive.generateAsync({ type: 'blob', compression: 'STORE' });
        zipLink.href = URL.createObjectURL(zip);
        zipLink.download = archiveName;
        zipLink.hidden = false;
        zipLink.click();
        zipStatus.textContent = '已生成 ' + count + ' 张 PNG，可再次下载';
        showToast('已生成 ' + archiveName);
      } catch (error) {
        zipStatus.textContent = (pageNumber ? '第 ' + pageNumber + ' 页导出失败。' : '图集导出失败。') + (error.message || '请重试');
        showToast(zipStatus.textContent);
      } finally {
        zipButton.disabled = false;
      }
    });

    function printDeck() {
      elFrame.contentWindow.print();
    }
    const btnPrintPdf = document.getElementById('btn-print-pdf');
    if (btnPrintPdf) btnPrintPdf.addEventListener('click', printDeck);
    document.querySelector('#btn-drawer-print-pdf button').addEventListener('click', printDeck);

    const btnDownloadMd = document.getElementById('btn-download-md');
    function downloadBasename(title, maxLength = 90) {
      const clean = title.replace(/[<>:"/\\\\|?*\\x00-\\x1F]/g, '-').trim();
      return Array.from(clean).slice(0, maxLength).join('') || 'deck';
    }
    async function downloadMarkdown(handoff = false) {
      const index = currentSlideIdx;
      const original = elInput.value;
      let markdown = original;
      for (const url of SAMPLE_NOTES) {
        markdown = markdown.replaceAll('cite: ' + url, 'cite: ' + new URL(url, location.href).href);
      }
      let photoUnavailable = false;
      const photos = [...SAMPLE_PHOTOS].filter(src => original.includes('](' + src + ')'));
      for (const src of photos) {
        try {
          const response = await fetch(src);
          if (!response.ok) throw new Error('样稿图片无法读取');
          const data = await asDataUrl(await response.blob());
          if (data.length > MAX_COVER_SIZE || !COVER_DATA.test(data)) throw new Error('无法内嵌样稿图片');
          markdown = markdown.replaceAll('](' + src + ')', '](' + data + ')');
        } catch (_) {
          photoUnavailable = true;
        }
      }

      if (handoff === true) markdown = writeTransfer(markdown, index);
      const blob = new Blob([withOriginalLineEndings(markdown)], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadBasename(parseClientMarkdown(original).fm.title) + '.deck.md';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(photoUnavailable ? '已下载原稿，样稿图片需要另存' : '已请求下载 ' + a.download);
    }
    if (btnDownloadMd) btnDownloadMd.addEventListener('click', downloadMarkdown);
    document.querySelector('#btn-drawer-download-md button').addEventListener('click', downloadMarkdown);
    const localAiDialog = document.getElementById('local-ai-dialog');
    document.getElementById('btn-local-ai').addEventListener('click', () => localAiDialog.showModal());
    document.getElementById('btn-download-for-ai').addEventListener('click', () => downloadMarkdown(true));

    // Fullscreen Toggle
    function toggleFullscreen() {
      const active = document.body.classList.toggle('fullscreen-mode');
      if (active) setLoopStep('stage');
      ['btn-fullscreen','btn-dock-fullscreen'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('aria-pressed', String(active));
      });
    }
    function stageShortcut(event) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog, .side-drawer')) return;
      if (document.querySelector('dialog[open], .side-drawer.show')) return;
      if (event.key === 'Escape' && document.body.classList.contains('fullscreen-mode')) toggleFullscreen();
      else if (event.key === 'f' || event.key === 'F') toggleFullscreen();
      else if (event.key === 'ArrowLeft' || event.key === 'PageUp') goToSlide(currentSlideIdx - 1);
      else if (event.key === 'ArrowRight' || event.key === 'PageDown') goToSlide(currentSlideIdx + 1);
      else return;
      event.preventDefault();
    }
    function attachInlineCanvasEdit() {
      const fDoc = elFrame.contentDocument;
      if (!fDoc || fDoc.body.dataset.inlineEditBound) return;
      fDoc.body.dataset.inlineEditBound = '1';
      fDoc.addEventListener('dblclick', (ev) => {
        const target = ev.target.closest?.('.slide-title, .slide-subtitle');
        if (!target) return;
        const slideEl = target.closest('.aimake-slide');
        const sIdx = Number(slideEl?.dataset.slideIdx);
        if (!Number.isInteger(sIdx)) return;
        currentSlideIdx = sIdx;
        const field = target.classList.contains('slide-title') ? 'title' : 'subtitle';
        const before = target.textContent || '';
        target.contentEditable = 'true';
        target.style.outline = '2px solid #215eab';
        target.style.outlineOffset = '6px';
        target.style.borderRadius = '6px';
        target.focus();
        const commit = () => {
          target.contentEditable = 'false';
          target.style.outline = '';
          target.style.outlineOffset = '';
          const next = (target.textContent || '').replace(/[\\r\\n]+/g, ' ').trim();
          if (next && next !== before.trim()) {
            const manuscript = elInput.value;
            const slide = parseClientMarkdown(manuscript).slides[sIdx];
            if (slide) {
              const edits = patchCardField(slide, field, next);
              if (edits.length) {
                applySlideEdits(manuscript, slide, edits);
                compileNow();
                showToast('已更新画布文字');
              }
            }
          }
        };
        const onKey = (ke) => {
          if (ke.key === 'Enter' && !ke.shiftKey) {
            ke.preventDefault();
            target.blur();
          } else if (ke.key === 'Escape') {
            target.textContent = before;
            target.blur();
          }
        };
        target.addEventListener('keydown', onKey);
        target.addEventListener('blur', () => {
          target.removeEventListener('keydown', onKey);
          commit();
        }, { once: true });
      });
    }
    document.addEventListener('keydown', stageShortcut);
    elFrame.addEventListener('load', () => {
      elFrame.contentDocument?.addEventListener('keydown', stageShortcut);
      attachInlineCanvasEdit();
    });
    const btnFullscreen = document.getElementById('btn-fullscreen');
    if (btnFullscreen) btnFullscreen.addEventListener('click', toggleFullscreen);
    const btnDockFullscreen = document.getElementById('btn-dock-fullscreen');
    if (btnDockFullscreen) btnDockFullscreen.addEventListener('click', toggleFullscreen);

    // Zoom Actions
    const btnZoomOut = document.getElementById('pg-zoom-out');
    const btnZoomIn = document.getElementById('pg-zoom-in');
    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => {
        userZoomScale = typeof userZoomScale === 'number' ? Math.max(0.2, userZoomScale - 0.1) : 0.6;
        elZoomLevel.textContent = Math.round(userZoomScale * 100) + '%';
        applyZoom();
      });
    }
    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => {
        userZoomScale = typeof userZoomScale === 'number' ? Math.min(1.8, userZoomScale + 0.1) : 0.9;
        elZoomLevel.textContent = Math.round(userZoomScale * 100) + '%';
        applyZoom();
      });
    }
    if (elZoomLevel) {
      elZoomLevel.addEventListener('click', () => {
        userZoomScale = 'auto';
        elZoomLevel.textContent = '自适应';
        applyZoom();
        showToast('已重置为自适应大小');
      });
    }
    function applyZoom() {
      try {
        if (elFrame.contentWindow) {
          elFrame.contentWindow.postMessage({ type: 'aimake:pg-zoom', zoom: userZoomScale }, '*');
        }
      } catch (_) {}
    }

    // View Mode Toggle (Single vs Grid)
    const btnViewMode = document.getElementById('pg-view-mode');
    if (btnViewMode) {
      btnViewMode.addEventListener('click', () => {
        viewMode = viewMode === 'single' ? 'grid' : 'single';
        btnViewMode.setAttribute('aria-pressed', String(viewMode !== 'single'));
        const label = btnViewMode.querySelector('.pg-dock-label');
        if (label) label.textContent = viewMode === 'single' ? '单页视图' : '全部平铺';
        compileNow();
      });
    }

    // Drawer Management
    const backdrop = document.getElementById('drawer-backdrop');
    const templateDrawer = document.getElementById('template-drawer');
    const exportDrawer = document.getElementById('export-drawer');
    const contextDrawer = document.getElementById('context-drawer');

    const drawerBackground = [document.querySelector('.pg-topbar'), shellBody, document.querySelector('.pg-workbar')];
    let activeDrawer;
    let drawerTrigger;

    function closeAllDrawers() {
      if (!activeDrawer) return;
      activeDrawer.classList.remove('show');
      activeDrawer.inert = true;
      activeDrawer = null;
      backdrop.classList.remove('show');
      drawerBackground.forEach(el => { el.inert = false; });
      sourceToggle.setAttribute('aria-expanded', 'false');
      drawerTrigger?.focus({ preventScroll: true });
      drawerTrigger = null;
    }

    function openDrawer(drawer) {
      closeAllDrawers();
      drawerTrigger = document.activeElement;
      activeDrawer = drawer;
      drawer.inert = false;
      drawer.classList.add('show');
      backdrop.classList.add('show');
      drawerBackground.forEach(el => { el.inert = true; });
      drawer.querySelector('button').focus({ preventScroll: true });
    }

    backdrop.addEventListener('click', closeAllDrawers);
    function openTemplateDrawer() {
      renderTemplateDrawer();
      openDrawer(templateDrawer);
    }
    function openExportDrawer() { openDrawer(exportDrawer); }
    function createSourceLink(citation, label) {
      if (SAMPLE_NOTES.has(citation.split('#')[0])) {
        const url = new URL(citation, location.href);
        const range = url.hash.slice(1).replace('-L', '–');
        return readerCitationElement({ href: url.href, text: label || '编辑核验稿' + (range ? ' · ' + range : '') });
      }
      return readerCitationElement(readerCitation(citation, label));
    }

    function openSourcesDrawer() {
      const items = parseClientMarkdown(elInput.value).slides.flatMap((slide, index) => {
        if (!slide.cite) return [];
        const item = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = '第 ' + (index + 1) + ' 页 · ' + slide.title;
        item.append(title, createSourceLink(slide.cite, slide.citeLabel));
        return [item];
      });
      if (!items.length) return;
      document.getElementById('source-list').replaceChildren(...items);
      openDrawer(contextDrawer);
      sourceToggle.setAttribute('aria-expanded', 'true');
    }

    const btnOpenTemplates = document.getElementById('btn-open-templates');
    if (btnOpenTemplates) btnOpenTemplates.addEventListener('click', openTemplateDrawer);
    const btnCloseTemplate = document.getElementById('btn-close-template-drawer');
    if (btnCloseTemplate) btnCloseTemplate.addEventListener('click', closeAllDrawers);

    const btnOpenExport = document.getElementById('btn-open-export');
    if (btnOpenExport) btnOpenExport.addEventListener('click', openExportDrawer);
    const btnCloseExport = document.getElementById('btn-close-export');
    if (btnCloseExport) btnCloseExport.addEventListener('click', closeAllDrawers);

    sourceToggle.addEventListener('click', openSourcesDrawer);
    document.getElementById('btn-close-context-drawer').addEventListener('click', closeAllDrawers);
    document.addEventListener('keydown', event => {
      if (!activeDrawer) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAllDrawers();
      } else if (event.key === 'Tab') {
        const targets = Array.from(activeDrawer.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled)'))
          .filter(el => el.getClientRects().length);
        const edge = event.shiftKey ? targets[0] : targets.at(-1);
        if (document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? targets.at(-1) : targets[0]).focus();
        }
      }
    });

    // Render Template Drawer
    let drawerCategory = 'all';
    function renderTemplateDrawer() {
      const grid = document.getElementById('drawer-grid');
      if (!grid) return;
      const searchInput = document.getElementById('drawer-search');
      const searchVal = (searchInput?.value || '').toLowerCase().trim();

      const filtered = TEMPLATES_DATA.filter(t => {
        if (drawerCategory !== 'all' && t.aspect !== drawerCategory) return false;
        if (!searchVal) return true;
        return ((t.name.zh || '') + ' ' + (t.name.en || '') + ' ' + t.id).toLowerCase().includes(searchVal);
      });

      grid.innerHTML = filtered.map(t => {
        const isCur = t.id === elTemplate.value;
        const zh = t.name.zh || t.id;
        const pal = t.palette || { bg: '#17171c', surface: '#22222a', ink: '#fff', accent: '#18181b' };
        return '<button type="button" class="drawer-card' + (isCur ? ' active' : '') + '" data-drawer-apply="' + esc(t.id) + '">' +
          '<div class="drawer-thumb-box" style="background:' + esc(pal.bg) + ';">' +
            '<img class="drawer-thumb-img" src="../templates/' + esc(t.id) + '/preview.png" loading="lazy" alt="" />' +
          '</div>' +
          '<div class="drawer-card-top">' +
            '<span class="drawer-card-title">' + esc(zh) + '</span>' +
            '<span class="drawer-card-aspect">' + esc(t.aspect) + '</span>' +
          '</div>' +
        '</button>';
      }).join('');
    }

    document.getElementById('drawer-grid').addEventListener('click', event => {
      const option = event.target.closest('[data-drawer-apply]');
      if (option) applyTemplateFromDrawer(option.dataset.drawerApply);
    });
    const drawerSearch = document.getElementById('drawer-search');
    if (drawerSearch) drawerSearch.addEventListener('input', renderTemplateDrawer);

    const drawerCatPills = document.querySelectorAll('#drawer-cat-pills .cat-pill');
    drawerCatPills.forEach(pill => {
      pill.addEventListener('click', () => {
        drawerCatPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        drawerCategory = pill.getAttribute('data-drawer-cat') || 'all';
        renderTemplateDrawer();
      });
    });

    function applyTemplateFromDrawer(tplId) {
      if (!TEMPLATE_MAP.has(tplId)) return;
      elInput.value = setFrontmatter(elInput.value, 'template', tplId);
      closeAllDrawers();
      compileNow();
      showToast('已切换设计模板: ' + tplId);
    }
    window.applyTemplateFromDrawer = applyTemplateFromDrawer;

    const params = new URLSearchParams(window.location.search);
    const sample = params.get('sample');
    const template = params.get('template');
    const linkedAspect = params.get('aspect');
    const linkedTitle = (params.get('title') || '').replace(/[\\r\\n]+/g, ' ').trim().slice(0, 180);
    const linkedPreview = params.get('mode') === 'play';
    const savedDraft = readDraft();

    if (sample || template || linkedAspect || linkedTitle || linkedPreview) {
      const key = Object.hasOwn(SAMPLES, sample) ? sample : DEFAULT_SAMPLE;
      draftContext = JSON.stringify([key, template, linkedAspect, linkedTitle]);
      const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
      if (isReload && savedDraft?.context === draftContext) {
        setManuscript(savedDraft.markdown, savedDraft.sample, savedDraft.page);
        showToast('已恢复此链接的草稿');
      } else {
        let markdown = SAMPLES[key];
        if (TEMPLATE_MAP.has(template)) {
          markdown = setFrontmatter(markdown, 'template', template);
          const templateAspect = TEMPLATE_MAP.get(template).aspect;
          if (allowedAspects.includes(templateAspect)) {
            markdown = setFrontmatter(markdown, 'aspect', templateAspect);
          }
        }
        if (allowedAspects.includes(linkedAspect)) {
          markdown = setFrontmatter(markdown, 'aspect', linkedAspect);
        }
        if (linkedTitle && (!sample || sample === key)) {
          markdown = setFrontmatter(markdown, 'title', JSON.stringify(linkedTitle));
        }
        setManuscript(markdown, key, 0);
        offerDraft(savedDraft);
        if (sample && sample !== key) showToast('找不到链接中的样稿，已打开入门样稿');
      }
    } else if (savedDraft) {
      setManuscript(savedDraft.markdown, savedDraft.sample, savedDraft.page);
      showToast('已恢复此浏览器中的草稿');
    } else {
      setManuscript(SAMPLES[DEFAULT_SAMPLE], DEFAULT_SAMPLE, 0);
    }
    setLoopStep('stage');

  </script>
</body>
</html>`;
}
