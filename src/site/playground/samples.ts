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

export interface EvergreenSceneMeta {
  id: 'demo_xhs_cafe' | 'demo_ppt_review' | 'demo_edu_notes' | 'demo_tech_brief';
  skeletonKey: 'skeleton_xhs_cafe' | 'skeleton_ppt_review' | 'skeleton_edu_notes' | 'skeleton_tech_brief';
  template: string;
  aspect: '3:4' | '16:9';
  title: string;
  thumbnail: string;
  meta: string;
  topicExample: string;
}

export const EVERGREEN_SCENE_LIST: EvergreenSceneMeta[] = [
  {
    id: 'demo_xhs_cafe',
    skeletonKey: 'skeleton_xhs_cafe',
    template: 'xhs-warm-magazine',
    aspect: '3:4',
    title: '5000 元居家咖啡角 · 器物卡',
    thumbnail: '/samples/news-la-marzocco/la-marzocco.jpg',
    meta: '常青演示 · 3:4 · 4 页',
    topicExample: '拿出五千元搭一个居家咖啡角，算清磨豆机、机身和厨房台面的取舍。',
  },
  {
    id: 'demo_ppt_review',
    skeletonKey: 'skeleton_ppt_review',
    template: 'ppt-executive-16x9',
    aspect: '16:9',
    title: '改版上线十四天 · 产品复盘会',
    thumbnail: '/samples/news-ai-economy-2026/ai-economy-desk.jpg',
    meta: '常青演示 · 16:9 · 4 页',
    topicExample: '沿着三张用户工单复盘改版后的十四天，定下下周要修的地方和验收线。',
  },
  {
    id: 'demo_edu_notes',
    skeletonKey: 'skeleton_edu_notes',
    template: 'xhs-paper-editorial',
    aspect: '3:4',
    title: '荧光笔之外 · 非虚构阅读手记',
    thumbnail: '/samples/news-craft-economy-2026/craft-workshop.jpg',
    meta: '常青演示 · 3:4 · 4 页',
    topicExample: '带着三个切身问题读一本非虚构书，试试一周后合上书还能讲清多少。',
  },
  {
    id: 'demo_tech_brief',
    skeletonKey: 'skeleton_tech_brief',
    template: 'xhs-swiss-grid',
    aspect: '3:4',
    title: '原稿留在磁盘 · 本地优先架构',
    thumbnail: '/samples/news-virgil-turntable/virgil-turntable.jpg',
    meta: '常青演示 · 3:4 · 4 页',
    topicExample: '从一份未公开的财报讲起，看本地原稿如何跨工具接力、逐行审阅和重新编译。',
  },
];

export const EVERGREEN_LIVE_DEMO_WORKS: PlaygroundWorkEntry[] = EVERGREEN_SCENE_LIST.map((scene) => ({
  sampleKey: scene.id,
  title: scene.title,
  thumbnail: scene.thumbnail,
  meta: scene.meta,
  expiresAt: Number.MAX_SAFE_INTEGER,
}));

export const EVERGREEN_LIVE_DEMOS: Record<string, string> = {
  demo_xhs_cafe: `---
title: "五千元的咖啡角，别三个月就落灰"
template: xhs-warm-magazine
locale: zh-CN
aspect: 3:4
author: 居家器物实测笔记
accentColor: "#9a4a2a"
---

<!-- scene: cover | layout: cover | eyebrow: 居家器物 · 3:4 | image-placement: background -->
# 五千元的咖啡角，别三个月就落灰
## 从早上赶着出门的那杯拿铁，倒推机器和台面的尺寸

![晨光中洞石台面上的奶油白复古意式咖啡机与浓缩咖啡杯](/samples/news-la-marzocco/la-marzocco.jpg)

---

<!-- scene: budget | layout: table | eyebrow: 预算拆解 · 02 -->
# 五千元，先给磨豆机留两千
## 三档预算，按早上最常喝的那杯来配

| 预算档 | 磨豆机与机身 | 杯子里的差别 |
| --- | --- | --- |
| 2500元 | 千元锥刀磨，搭配单加热块机身 | 深烘豆做拿铁顺手，打奶要等升温 |
| 4500元 | 低残粉单剂量磨，搭配 PID 控温机身 | 早晚换两支豆，少倒掉一把旧粉 |
| 8000元 | 64mm 平刀磨，搭配双锅炉机身 | 连做两杯热拿铁，萃取打奶能同时开工 |

- **四成给磨**：粉磨粗一格就流得太快，细一格又堵住。调节够细，才找得到中间那一格。
- **换豆看残粉，拉花看蒸汽**：常换豆就挑粉道短的磨，爱做奶咖就试试蒸汽能撑多久。

---

<!-- scene: pitfalls | layout: comparison | eyebrow: 避坑对照 · 03 -->
# 机器落灰，往往始于一个赶时间的早晨
## 把详情页上的参数，放回上班前的厨房

\`\`\`compare
下单时容易心动 :: 泵压标到 20 Bar | 大锅炉配厚重冲煮头 | 客厅边柜正好摆得下
每天用才会在意 :: 萃取时能否稳在约 9 Bar | 加热块约 3 分钟，大锅炉可能要等 20 分钟 | 端着滴水盘到水槽要走几步
\`\`\`

> 我肯花时间慢慢打奶，也想一转身就能把奶缸冲干净。 — 厨房手记

---

<!-- scene: checklist | layout: bullets | eyebrow: 量尺清单 · 04 -->
# 下单前，拿卷尺去厨房站一会儿
## 留出手能伸进去、东西能拿出来的余地

- **台面净深留 50cm**：从墙砖量到台沿，扣掉插头和走线的位置。再比划一下，手柄拧紧后会不会顶到腰。
- **量到吊柜底板**：把机身高度和水箱提起的行程加起来。上方余量紧，就看侧拉水箱，顺手量一下旁边的空当。
- **找一个独立 10A 插座**：核对机身铭牌和插头规格，确认额定电流适配。电线绕开水槽，给烧水壶另留插座。

> 一个好用的咖啡角，连最后那点湿漉漉的咖啡渣都有去处。 — 居家器物实测笔记
`,

  demo_ppt_review: `---
title: "改版上线 14 天，先把丢掉的草稿找回来"
template: ppt-executive-16x9
locale: zh-CN
aspect: 16:9
author: 产品与设计双周例会
---

<!-- scene: cover | layout: cover | eyebrow: POST-LAUNCH REVIEW · 16:9 -->
# 改版上线 14 天，先把丢掉的草稿找回来
## 三张工单暴露了从新建到保存的断点。下周暂停加功能，逐项验收。

![自然光书桌上的设计与评审手稿](/samples/news-ai-economy-2026/ai-economy-desk.jpg)

---

<!-- scene: findings | layout: table | eyebrow: 真实工单 · 02 -->
# 用户卡在第一步，也卡在最后一次刷新
## 按照工单里的操作顺序，把新建、编辑、刷新走一遍

| 卡点环节 | 用户原话 | 排查根因 | 下周解法 |
| --- | --- | --- | --- |
| 首次新建 | “这里空空的，我要先导入文件吗？” | 空状态只写了暂无项目，新建入口藏在顶栏 | 把「新建空白稿」放到首屏中央 |
| 窄屏编辑 | “改了个长标题，保存跑哪儿去了？” | 390px 下标题占满横向空间，把保存挤出屏幕 | 标题截断，保存常驻，次要操作收进菜单 |
| 草稿恢复 | “刚写完最后一段，刷新就剩个标题。” | 正文只在失焦时写入，直接刷新漏掉末次输入 | 输入时写本地草稿，重开时提示恢复 |

- **优先级**：草稿丢失会抹掉已经付出的劳动，先修这一项。

> 验收时，请在光标还停在最后一个字后面的时候按刷新。

---

<!-- scene: tradeoffs | layout: comparison | eyebrow: 范围取舍 · 03 -->
# 下周只改三处，给回归测试留出整天
## 新需求先记进排期表，周五逐张核销原工单

\`\`\`compare
下周死磕的三件事 :: 空白首屏直接新建 | 390px 下始终看得见保存 | 刷新后能找回最后一段
这轮明确先砍掉 :: 首次使用引导动画 | 顶栏自定义排序 | 跨设备草稿同步
\`\`\`

> 每项改动都要能回答一个问题，照着原工单再做一次，用户这回能走到哪一步？

---

<!-- scene: next-steps | layout: bullets | eyebrow: 验收节点 · 04 -->
# 周五发不发版，看这四次验收
## 每次验收留一段录屏，连同复现步骤贴回原工单

- **周一 · 首屏原型**：设计交付可点击原型。新账号打开就能点进空白稿，仍需口头指路就退回重画。
- **周二 · 窄屏构建**：前端交付 390px 测试版。填满长标题，保存仍可见、可点。挤出屏幕就沿用旧顶栏。
- **周三 · 草稿恢复**：编辑器交付恢复版本。连续输入中文，选字后立即刷新。末句缺一个字就暂停合入。
- **周五 · 发布清单**：测试逐张重放工单，附录屏和版本号。任一阻断问题复现，保留线上版本，延后发布。
`,

  demo_edu_notes: `---
title: "满书的荧光，一周后却讲不出一句话"
template: xhs-paper-editorial
locale: zh-CN
aspect: 3:4
author: 阅读与写作手记
---

<!-- scene: cover | layout: cover | eyebrow: 阅读方法 · 3:4 -->
# 满书的荧光，一周后却讲不出一句话
## 读非虚构书，先把眼下最想弄明白的三个问题写在扉页

![窗光下摊开的纸质手稿、粗陶与工作台笔记](/samples/news-craft-economy-2026/craft-workshop.jpg)

---

<!-- scene: contrast | layout: table | eyebrow: 习惯对照 · 02 -->
# 那一页很眼熟，意思却说不上来
## 拿一本讲开会的书，试试两种读法

| 环节 | 从头划到尾 | 带着问题读 |
| --- | --- | --- |
| 翻开前 | 拧开荧光笔，打算把好句子都留下 | 写下疑问，周会为什么总拖到午饭后？ |
| 读到中段 | 整段都精彩，索性沿着页边划一道线 | 追问一句，谁有权当场拍板？ |
| 合书后 | 把划线抄进笔记，连标点也照搬 | 记下第三问，哪些进度可以会前发？ |
| 一周之后 | 记得那段在左页下方，翻了半天 | 搜到「周会拖堂」，顺着页码找回原文 |

- **划线的错觉**：笔尖跟着句子走，作者替你把话说完了。合上书，才轮到你自己组织那句话。
- **给记忆留索引**：用自己会搜的词做标题，旁边记上章节和页码。下次着急时，你会搜「拖堂」。

---

<!-- scene: workflow | layout: bullets | eyebrow: 四步操作 · 03 -->
# 每读完一章，留十分钟给自己
## 合上书，拿一张便签，正好写完这四件事

- **3 分钟，讲给人听**：假想同事问你这章讲了什么。用 3 句话讲清作者的主张、理由和例子。
- **2 分钟，找个反例**：作者劝人缩短会议。想想上回那场事故复盘，多花的半小时究竟解决了什么？
- **3 分钟，改一件小事**：打开下周一的日历，在周会邀请里添一行「请提前写下需要当场决定的事」。
- **2 分钟，挑下一章**：扫一遍小标题。已经能用自己的例子讲清的章节，折个页角，直接跳过去。

---

<!-- scene: template | layout: quote | eyebrow: 读书卡模版 · 04 -->
# 一张留给下周的读书卡
## 书名和页码写在背面，正面只留四行

- **我碰到的难题**：最近一次让我想起这本书的事是＿＿＿＿。
- **我读懂的一句**：用我平时说话的口气讲，作者的意思是＿＿＿＿。
- **我保留的疑问**：碰到＿＿＿＿这种情形，这个办法还管用吗？
- **我准备试的事**：下周＿＿＿＿时，我会先试着＿＿＿＿。

> 日后想起一本书，常常是从想起自己改过的一个小习惯开始的。 — 阅读与写作手记
`,

  demo_tech_brief: `---
title: "原稿留在磁盘，工具就可以随时换"
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: 工具与软件架构笔记
---

<!-- scene: cover | layout: cover | eyebrow: 工程架构 · 3:4 -->
# 原稿留在磁盘，工具就可以随时换
## 一份纯文本，管住财报的去向，也留住每一次修改的证据

![工业设计工作台与精密硬件结构实拍](/samples/news-virgil-turntable/virgil-turntable.jpg)

---

<!-- scene: pipeline | layout: diagram | eyebrow: 数据流向 · 02 -->
# 三种交付格式，共用一份原稿
## 编辑器负责改字，编译器负责排版

\`\`\`mermaid
flowchart LR
  File[本地 .deck.md] --> Agent[AI 助手]
  Agent --> Compiler{确定性编译器}
  Compiler --> Out([PNG · PPTX · HTML])
\`\`\`

- **排版可复现**：固定编译器版本、模板、字体和素材。同一份原稿重跑，标题仍在同一行换行。
- **助手可接替**：一个助手起草，另一个校对。两边读写同一份文件，交接时用 Git Diff 对照改动。
- **原稿零迁移**：换编辑器，直接打开原目录。图片沿用相对路径，省掉整库导出、转换和重新上传。

---

<!-- scene: comparison | layout: table | eyebrow: 架构账本 · 03 -->
# 十年后，谁还能打开这份稿子？
## 从财报定稿前的一处错字，算到归档后的重印

| 检查项 | 本地纯文本 + 编译器 | 云端专有画布 |
| --- | --- | --- |
| 数据边界 | 未公开财报可全程断网编辑和编译 | 上传前需核对服务商权限与留存条款 |
| 长期归档 | 十年后，普通文本编辑器仍能读原文 | 重开工程依赖账号、服务和格式兼容性 |
| 批量改字 | 跨页替换错别字，逐行审阅 Git Diff | 查找替换范围取决于画布提供的功能 |
| 工具切换 | 换个助手打开原文件，接着改下一段 | 换平台前先查导出格式能保留哪些图层 |

- **隐私边界在发送那一刻**：接入云端助手前，先看它准备读取哪些文件、发往哪里。
- **归档要带齐依赖**：正文能读，版面还要靠字体、模板和图片。交付时把它们一起清点。

---

<!-- scene: rules | layout: code | eyebrow: 工程铁律 · 04 -->
# 交付前，做一次干净的重编译
## 从一份新检出的原稿开始，检查三件事

- **原稿可 Diff**：正文按段落分行，改字和换模板分开提交。审稿人能一眼找到财报里改动的那个小数点。
- **产物可重算**：锁定编译器和模板版本，补齐字体与图片。在空输出目录重跑，核对页数、换行和图位。
- **外联显式确认**：默认走本地编译。调用云端助手前，列出目标服务和待发送的内容，确认后再发。

\`\`\`bash
aimake deck lint deck.deck.md
aimake render deck.deck.md -f png -o dist/
\`\`\`
`,
};

export const EVERGREEN_SKELETONS: Record<string, string> = {
  skeleton_xhs_cafe: `---
title: "【店名/新品名】一句话种草标题"
template: xhs-warm-magazine
locale: zh-CN
aspect: 3:4
author: 你的署名
---

<!-- scene: cover | layout: cover | eyebrow: 探店上新 · 01 -->
# 【店名或新品名】最打动人的一句话卖点
## 补充地点、特色氛围或适合人群

- **人均 / 价格**：填写具体参考价位
- **核心亮点**：填写最值得推荐的特色

---

<!-- scene: highlight-1 | layout: bullets | eyebrow: 必点推荐 · 02 -->
# 必点清单 / 核心功能 3 件事
## 把最值得尝试的细节写具体

- **推荐项 01（¥价格）**：描述口感、材质或第一眼体验
- **推荐项 02（¥价格）**：补充搭配建议或差异化细节
- **推荐项 03（¥价格）**：写下让人愿意复购的理由

---

<!-- scene: highlight-2 | layout: bullets | eyebrow: 实测细节 · 03 -->
# 空间氛围与避峰小贴士
## 给读者的实用行动参考

- **最佳时段**：写下光线最好或不用排队的到店时间
- **拍照/体验位**：推荐一个出片机位或隐藏玩法

---

<!-- scene: outro | layout: outro | eyebrow: 实用信息 · 04 -->
# 地址、营业时间与总结
## 方便读者直接收藏转发

- **地址 / 购买入口**：填写位置或获取方式
- **一句话总结**：写下适合谁去、什么时候去最值
`,

  skeleton_ppt_review: `---
title: "【季度/项目名】阶段复盘与下一步计划"
template: ppt-executive-16x9
locale: zh-CN
aspect: 16:9
author: 汇报人姓名
---

<!-- scene: cover | layout: metrics | eyebrow: REVIEW · 01 -->
# 【Q4 / 项目名】核心成果与下阶段计划
## 用一句话交代本次汇报的核心结论

\`\`\`metric
- 核心指标一: 120% (同比 +25%)
- 核心指标二: 68.5% (达成目标)
- 关键效率项: 1.5 天 (-40%)
\`\`\`

---

<!-- scene: wins | layout: bullets | eyebrow: KEY WINS · 02 -->
# 本阶段做对了哪三件事
## 聚焦可复用的动作与结果证据

- **关键突破 01**：写清动作、对象与可量化结果
- **关键突破 02**：补充跨团队协作或效率提升亮点
- **关键突破 03**：沉淀下来的标准方法或资产

---

<!-- scene: challenges | layout: bullets | eyebrow: LESSONS · 03 -->
# 当前瓶颈与改进方案
## 直面问题并给出明确解法

- **瓶颈一与解法**：说明卡点原因及下一步调整动作
- **瓶颈二与解法**：明确资源需求与预期改善幅度

---

<!-- scene: outro | layout: bullets | eyebrow: NEXT PLAN · 04 -->
# 下阶段里程碑与负责人
## 锁定时间节点与交付标准

- **第 1 个月**：填写首个关键交付物与目标值
- **第 2 个月**：填写核心增长实验或版本上线节点
- **第 3 个月**：填写季度收官验收指标
`,

  skeleton_edu_notes: `---
title: "【书名/课程名】核心知识精读卡"
template: xhs-paper-editorial
locale: zh-CN
aspect: 3:4
author: 笔记作者
---

<!-- scene: cover | layout: cover | eyebrow: 知识笔记 · 01 -->
# 【书名或课程名】最值得带走的核心洞见
## 一句话说明这份笔记解决什么问题

- **适合读者**：填写最受益的人群与场景
- **阅读收获**：3 分钟掌握 3 个可迁移模型

---

<!-- scene: concept-1 | layout: bullets | eyebrow: 核心概念 · 02 -->
# 概念拆解：底层机制是什么
## 用自己的话讲清楚关键原理

- **核心定义**：用 1–2 句话直白解释概念本质
- **常见误区**：指出平时容易忽略的细节
- **生活案例**：举一个一看就懂的真实例子

---

<!-- scene: concept-2 | layout: bullets | eyebrow: 操作步骤 · 03 -->
# 落地方法：三步立刻用起来
## 把理论变成今天就能做的动作

- **第一步**：填写最轻量的启动动作
- **第二步**：填写每天/每周的固定执行节奏
- **第三步**：填写检验效果的反馈标准

---

<!-- scene: outro | layout: outro | eyebrow: 金句复盘 · 04 -->
# 今日实践与金句摘录
## 收藏这份卡片随时回看

- **马上尝试**：写下今天就能完成的 1 个小行动

> 在这里写下一句最启发你的原文金句或个人感悟。
`,

  skeleton_tech_brief: `---
title: "【技术主题/项目名】架构与实战速览"
template: xhs-swiss-grid
locale: zh-CN
aspect: 3:4
author: 你的 GitHub / 署名
---

<!-- scene: cover | layout: metrics | eyebrow: 科技图刊 · 01 -->
# 【项目或技术主题】核心原理与实测拆解
## 一句话概括它解决了什么工程难题

\`\`\`metric
- 性能表现: < 100ms (实测数据)
- 部署方式: 100% 本地 (零外部依赖)
- 上手成本: 3 分钟 (一行命令)
\`\`\`

---

<!-- scene: architecture | layout: bullets | eyebrow: 架构设计 · 02 -->
# 系统是如何运转的
## 按数据流拆解 3 个关键模块

- **输入层**：说明原始输入格式与预处理方式
- **核心引擎**：交代关键算法、协议或确定性规则
- **输出交付**：列出最终生成的产物或接口形态

---

<!-- scene: practice | layout: bullets | eyebrow: 实战命令 · 03 -->
# 三步快速跑通本地演示
## 给出可直接复制执行的步骤

- **环境准备**：填写依赖版本或安装命令
- **运行验证**：填写核心 CLI 命令与预期输出
- **踩坑提示**：分享一条最省时间的实战经验

---

<!-- scene: outro | layout: outro | eyebrow: 总结 · 04 -->
# 适用场景与后续延展
## 附上项目地址或学习参考

- **推荐使用场景**：写明最适合哪类项目或团队落地
- **延伸阅读**：填写官方文档或仓库链接说明
`,
};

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
  const newsEntries: PlaygroundWorkEntry[] = recentNews(featuredWorks, asOf)
    .slice(0, EVERGREEN_LIVE_DEMO_WORKS.length)
    .map((work) => ({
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
  // Evergreen multi-scenario works come first and never expire, guaranteeing >= 50% evergreen and non-empty list.
  return [...EVERGREEN_LIVE_DEMO_WORKS, ...newsEntries];
}

export function buildPlaygroundSamples(featuredWorks: FeaturedWork[]): Record<string, string> {
  return {
    starter: DEFAULT_STARTER_DECK,
    ...EVERGREEN_LIVE_DEMOS,
    ...EVERGREEN_SKELETONS,
    ...STARTER_SAMPLES,
    ...Object.fromEntries(featuredWorks.map((work) => [work.key, work.markdown])),
  };
}
