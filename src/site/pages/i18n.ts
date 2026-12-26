import type { SupportedLocale } from '../../schema/types.js';
import type { MarketplaceTemplateEntry } from '../../marketplace/index.js';

export type SiteLang = 'zh' | 'en' | 'ja' | 'ko';

export const languages: Record<SiteLang, string> = {
  zh: '简体中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
};

export type TemplateScenario = 'education' | 'lifestyle' | 'brand' | 'business' | 'news';

export const scenarioNames: Record<TemplateScenario, Record<SiteLang, string>> = {
  education: { zh: '教育', en: 'Education', ja: '教育', ko: '교육' },
  lifestyle: { zh: '生活方式', en: 'Lifestyle', ja: 'ライフスタイル', ko: '라이프스타일' },
  brand: { zh: '商业品牌', en: 'Brand & Retail', ja: 'ブランド', ko: '브랜드' },
  business: { zh: '职场汇报', en: 'Work & Decks', ja: 'ビジネス', ko: '비즈니스' },
  news: { zh: '资讯', en: 'News & Digests', ja: 'ニュース', ko: '뉴스' },
};

export const allScenariosLabel: Record<SiteLang, string> = {
  zh: '全部场景',
  en: 'All scenarios',
  ja: 'すべての用途',
  ko: '전체 용도',
};

export function getTemplateScenario(tpl: Pick<MarketplaceTemplateEntry, 'id' | 'category'>): TemplateScenario {
  if (tpl.id.startsWith('edu-')) return 'education';
  if (
    tpl.id === 'ko-brand-lookbook' ||
    tpl.id.startsWith('apple-') ||
    tpl.id === 'poster-risograph' ||
    tpl.id === 'video-brand-cover' ||
    tpl.id === 'video-kinetic-reel' ||
    tpl.id === 'xhs-liquid-glass' ||
    tpl.id === 'xhs-bold-headline' ||
    tpl.id === 'xhs-swiss-grid' ||
    tpl.id === 'xhs-neon-tech'
  ) return 'brand';
  if (tpl.id === 'en-substack-digest' || tpl.id === 'wechat-frontpage-news' || tpl.id === 'wechat-editorial-article' || tpl.id === 'xhs-pro-vs-con') return 'news';
  if (tpl.id.startsWith('ppt-') || tpl.id === 'en-founder-whiteboard' || tpl.id === 'wechat-deep-report' || tpl.id === 'wechat-minimal-brief') return 'business';
  if (tpl.category === 'education' || tpl.category === 'zukai') return 'education';
  if (tpl.category === 'presentation' || tpl.category === 'linkedin') return 'business';
  if (tpl.category === 'cardnews') return 'news';
  return 'lifestyle';
}

export const categoryNames: Record<MarketplaceTemplateEntry['category'], Record<SiteLang, string>> = {
  xiaohongshu: { zh: '小红书', en: 'RedNote', ja: '小紅書', ko: '샤오홍슈' },
  presentation: { zh: '演示文稿', en: 'Presentations', ja: 'プレゼンテーション', ko: '프레젠테이션' },
  wechat: { zh: '微信公众号', en: 'WeChat', ja: 'WeChat', ko: '위챗' },
  linkedin: { zh: 'LinkedIn', en: 'LinkedIn', ja: 'LinkedIn', ko: 'LinkedIn' },
  'short-video': { zh: '短视频', en: 'Short videos', ja: 'ショート動画', ko: '숏폼 영상' },
  zukai: { zh: '图解', en: 'Visual explainers', ja: '図解', ko: '도해' },
  cardnews: { zh: '新闻卡片', en: 'News cards', ja: 'ニュースカード', ko: '카드뉴스' },
  education: { zh: '教学', en: 'Education', ja: '教育', ko: '교육' },
};

export interface BentoItem {
  stage: string;
  title: string;
  desc: string;
  tag: string;
  badge: string;
  type: 'wide' | 'tall' | 'normal';
  details: string[];
  illustration?: string;
}

export interface TerminalScenario {
  id: string;
  label: string;
  cmd: string;
  desc: string;
  output: string;
}

export interface AiPromptScenario {
  id: string;
  label: string;
  prompt: string;
  bestFor: string;
  autoSteps: string;
}

export interface AiToolGuideItem {
  name: string;
  badge: string;
  bestFor: string;
  workflow: string;
}

export interface LangCopy {
  htmlLang: string;
  deckLocale: SupportedLocale;
  siteTitle: string;
  seoDescription: string;
  navPlayground: string;
  navWorks: string;
  navRadar: string;
  navTemplates: string;
  navCli: string;
  language: string;
  resources: string;
  searchTemplates: string;
  allTemplates: string;
  noTemplates: string;

  heroTitleMain: string;
  heroTitleAccent: string;
  heroSub: [lead: string, details: string];
  primaryCta: string;
  downloadCta: string;
  cliCopyNotice: string;
  cliCopyButton: string;
  cliCopyFallback: string;
  aiPromptCopyButton: string;
  aiPromptCopiedLabel: string;
  aiPromptCopyNotice: string;
  aiPromptScenarios: AiPromptScenario[];
  aiToolGuideHeading: string;
  aiToolGuideSub: string;
  aiToolGuide: AiToolGuideItem[];
  aiToolCompatLine: string;
  cliRefLabel: string;
  heroSample: {
    title: string;
    details: string;
    action: string;
    coverAlt: string;
    checklistAlt: string;
  };
  flywheelHeading: string;
  flywheelSub: string;
  bentoItems: BentoItem[];
  terminalHeading: string;
  terminalSub: string;
  terminalScenarios: TerminalScenario[];
  pillarsHeading: string;
  pillars: Array<{ code: string; title: string; desc: string }>;
  galleryHeading: string;
  gallerySub: string;
  familyHeading: string;
  familySub: string;
  designerLabel: string;
  specLabel: string;
  deliverablesLabel: string;
  footerLine: string;
  tplCtaRemix: string;
  tplCtaDetail: string;
  tplCtaDesktop: string;
  detailCtaPlayground: string;
  detailCtaDesktop: string;
  tplExpandAll: string;
  tplCollapse: string;
  ecosystemCards: Array<{ badge: string; title: string; desc: string; cta: string; href: string; isExternal?: boolean }>;
  workdeckBridge: {
    badge: string;
    text: string;
    cta: string;
    href: string;
  };
  makerSection: {
    eyebrow: string;
    heading: string;
    workdeckBadge: string;
    workdeckTitle: string;
    workdeckDesc: string;
    workdeckTags: string[];
    workdeckCta: string;
    workdeckHref: string;
    authorBadge: string;
    authorName: string;
    authorRole: string;
    authorBio: string;
    authorLinks: Array<{ label: string; href: string }>;
  };
  footerEcosystemHeading: string;
}

export const terminalExamples = {
  init: {
    cmd: 'aimake workspace init journal --starter tech-journal',
    output: 'journal/\n  decks/cygnus/xiaohongshu.deck.md\n  sources/\n  wiki/index.md\n  exports/',
  },
  compose: {
    cmd: 'aimake render journal/decks/cygnus/xiaohongshu.deck.md -f html -o journal/exports/cygnus.html',
    output: 'journal/exports/cygnus.html',
  },
  publish: {
    cmd: 'aimake publish decks/cygnus/xiaohongshu.deck.md -w journal --target all --out exports/issue-01',
    output: 'journal/exports/issue-01/\n  work.html\n  wechat.html\n  xiaohongshu.txt\n  zhihu.md\n  juejin.md\n  receipt.json',
  },
  mcp: {
    cmd: 'aimake workspace agents journal --configure',
    output: 'journal/\n  .codex/config.toml\n  .mcp.json\n  opencode.json',
  },
} as const;

export const NEWS_LABELS: Record<
  SiteLang,
  { heading: string; source: string; discussion: string; json: string; empty: string }
> = {
  zh: { heading: '近 30 天的精选选题', source: '发布原文', discussion: '延伸阅读', json: '选题 JSON', empty: '近 30 天暂无已核验的选题。' },
  en: { heading: 'Curated stories from the past 30 days', source: 'Source', discussion: 'Further reading', json: 'Topics JSON', empty: 'No verified stories in the past 30 days.' },
  ja: { heading: '直近30日間の注目トピック', source: '出典記事', discussion: '関連リンク', json: 'トピック JSON', empty: '直近30日間に確認済みの記事はありません。' },
  ko: { heading: '최근 30일의 큐레이션 주제', source: '원문 출처', discussion: '관련 기사', json: '주제 JSON', empty: '최근 30일간 확인된 기사가 없습니다.' },
};

export const SAMPLE_DOWNLOAD_LABELS: Record<SiteLang, string> = {
  zh: '下载科技图刊示例工作区（ZIP）',
  en: 'Download the science journal workspace (ZIP)',
  ja: '科学誌のサンプルワークスペース（ZIP）',
  ko: '과학 저널 예제 작업공간 다운로드 (ZIP)',
};

export const PROMO_VIDEO_LABELS: Record<
  SiteLang,
  { eyebrow: string; heading: string; sub: string; aria: string }
> = {
  zh: {
    eyebrow: 'PRODUCT FILM · 42S',
    heading: '42 秒看完整工作流',
    sub: '从一份本地 .deck.md 原稿出发，直接产出图文、演示稿与旁白短视频。',
    aria: 'Aimake Studio 产品演示视频',
  },
  en: {
    eyebrow: 'PRODUCT FILM · 42S',
    heading: 'See the workflow in 42 seconds',
    sub: 'Start from one local .deck.md file and export social cards, newsletter HTML, editable PPTX, and video.',
    aria: 'Aimake Studio product film',
  },
  ja: {
    eyebrow: 'PRODUCT FILM · 42S',
    heading: '42秒で見る制作ワークフロー',
    sub: 'ローカルの .deck.md 原稿から、SNSカード・記事HTML・編集可能PPTX・ショート動画まで一括出力。',
    aria: 'Aimake Studio プロダクト紹介動画',
  },
  ko: {
    eyebrow: 'PRODUCT FILM · 42S',
    heading: '42초로 보는 전체 워크플로우',
    sub: '로컬 .deck.md 원고 하나로 소셜 카드, 인라인 HTML, 편집 가능한 PPTX, 숏폼 영상까지 한 번에 출력합니다.',
    aria: 'Aimake Studio 제품 소개 영상',
  },
};

export const WORKS_LABELS: Record<
  SiteLang,
  { heading: string; cards: string; presentation: string }
> = {
  zh: { heading: '精选作品', cards: '社交图文', presentation: '演示文稿' },
  en: { heading: 'Featured work', cards: 'Social cards', presentation: 'Presentation' },
  ja: { heading: '作品例', cards: 'SNSカード', presentation: 'プレゼンテーション' },
  ko: { heading: '추천 작품', cards: '소셜 카드', presentation: '프레젠테이션' },
};

export const UI_COPY: Record<SiteLang, LangCopy> = {
  zh: {
    htmlLang: 'zh-CN',
    deckLocale: 'zh-CN',
    siteTitle: 'Aimake Studio 爱创工坊 · 本地 Markdown 编译 PPT、图文与短视频',
    seoDescription: '本地优先的多模态内容创作工坊与 LLM Wiki 工作台。写一份 Markdown 原稿（.deck.md），直接编译输出 3x 小红书图文、公众号纯内联 HTML、可编辑 PPTX 与 60fps 旁白短视频，内置 38 套设计模板与 MCP 协议支持。',
    navPlayground: '在线工坊',
    navWorks: '精选作品',
    navRadar: '灵感雷达',
    navTemplates: '设计模板',
    navCli: '本地 AI',

    heroTitleMain: '尽管想象，自由创作。',
    heroTitleAccent: '一稿落笔，全端成片。',
    heroSub: [
      '一份本地 Markdown 原稿，直出课程讲义、探店指南、品牌上新、职场汇报与科技图刊。',
      '从整理资料、按场景选模板到导出图文、演示稿与旁白短视频，全部在本机完成。',
    ],
    primaryCta: '开始创作',
    downloadCta: '下载 macOS 预览版 (v2.3.1 · Apple Silicon)',
    language: '语言',
    resources: '资源',
    searchTemplates: '搜索模板',
    allTemplates: '全部',
    noTemplates: '没有找到匹配的模板。试试其他关键词或分类。',
    cliCopyNotice: '已复制终端命令至剪贴板',
    heroSample: {
      title: '2027 年度色：水漾青',
      details: '4 张 3:4 社交卡片',
      action: '用这个样例试做',
      coverAlt: '设计趋势图文封面，阳光下的水漾青海玻璃砖与釉面砖静物，标题为「2027 年度色：水漾青」',
      checklistAlt: '色值参数卡，展示 PANTONE 14-4812 Aqua Splash 的 HEX、RGB 与 CMYK 参数',
    },
    flywheelHeading: '从素材到发布，四步都在本地完成',
    flywheelSub:
      '原稿、图片和知识库留在你自己的目录里，不锁云端，也不必在不同排版工具间反复搬运。',
    bentoItems: [
      {
        stage: '01 · 收素材',
        title: '网页、推文、表格与字幕，一键洗成干净原稿',
        desc: '把 X 推文、公众号长文、CSV 数据和音视频字幕整理进本地 sources/，自动保留原文出处与清晰结构。',
        tag: 'UNIVERSAL INTAKE',
        badge: '本地沉淀',
        type: 'wide',
        illustration: '/brand/illustrations/feature-visual-layout.svg',
        details: [
          'X 推文与互动数据提取',
          '公众号 / 知乎 / 网页正文清洗',
          'CSV 表格转结构化指标',
          'VTT / SRT 字幕按主题聚类',
        ],
      },
      {
        stage: '02 · 留知识',
        title: '把常用资料和个人风格沉淀在工作区',
        desc: '在本地 Markdown 知识库里维护参考资料与写作偏好，接入 Claude Code / Codex 等助手时按需读取，不跑偏。',
        tag: 'WIKI COMPLIANCE',
        badge: '按需读取',
        type: 'tall',
        illustration: '/brand/illustrations/feature-ai-copilot.svg',
        details: ['轻量索引按需加载', '概念卡与原文来源引用', '个人文风与版式偏好复用'],
      },
      {
        stage: '03 · 一稿编多端',
        title: '一份 .deck.md，同步输出五种原生成品',
        desc: '告别截图凑数：PPTX 可在 PowerPoint / Keynote 里直接双击编辑文字，公众号输出纯内联 HTML，视频自动对齐语音与字幕。',
        tag: 'PARAMETRIC COMPILER',
        badge: '1 原稿 · 5 介质',
        type: 'wide',
        illustration: '/brand/illustrations/feature-one-source-many-formats.svg',
        details: [
          '3x 高清小红书社交套图',
          '公众号纯内联富文本',
          '原生可编辑 OOXML PPTX',
          '60fps 旁白与字幕短视频',
        ],
      },
      {
        stage: '04 · 准备发布',
        title: '按平台规格打包好文稿与配图',
        desc: '一次生成公众号 HTML、小红书文案与配图、知乎 / 掘金 Markdown，进平台编辑器微调即可发布。',
        tag: 'PLATFORM DELIVERY',
        badge: '多端交付',
        type: 'normal',
        details: ['微信公众号 HTML', '小红书套图与文案', '知乎 / 掘金 Markdown'],
      },
      {
        stage: '本地优先',
        title: '原稿与素材始终留在你的电脑上',
        desc: '排版和编译全在本机完成，离线也能工作；模型可接本地 Ollama / LM Studio，也可按需使用云端模型。',
        tag: 'LOCAL WORKSPACE',
        badge: '离线可用',
        type: 'normal',
        details: ['本机保存原稿与素材', '离线排版与编译', '可选 Ollama / LM Studio'],
      },
    ],
    cliCopyButton: '复制命令',
    cliCopyFallback: '请选中指令或命令手动复制。',
    aiPromptCopyButton: '复制指令',
    aiPromptCopiedLabel: '已复制',
    aiPromptCopyNotice: 'AI 指令已复制，直接粘贴到 Claude Code、Codex、Grok Build 或 Antigravity 即可启动 Aimake。',
    terminalHeading: '复制一句指令，让你的 AI 工具直接开工',
    terminalSub: '不用背 CLI 参数。复制下面任意一句指令贴给 Claude Code、Codex、Grok Build 或 Antigravity，它会自动启动 Aimake 画布并完成排版导出。',
    aiPromptScenarios: [
      {
        id: 'onboard',
        label: '一句启动（零配置）',
        prompt: '帮我安装并初始化 Aimake Studio：先执行 npm install -g aimake-studio@latest，再在当前目录运行 aimake onboard --locale zh-CN --json。完成后帮我打开返回的 previewHtmlPath 预览示例作品，并用 3 条要点教我怎么用它开始创作。',
        bestFor: '首次上手（Claude Code / Codex / Grok Build / OpenCode / Antigravity），无需先装桌面端',
        autoSteps: 'AI 自动执行：全局安装 CLI → aimake onboard --json（初始化工作区 + 写入 MCP/SKILL.md + 编译首份预览）',
      },
      {
        id: 'create',
        label: '创建图刊',
        prompt: '用 Aimake 在当前目录围绕 [你的主题] 生成一份 6 页 3:4 杂志风格 .deck.md 图刊，并打开 Aimake Studio 画布让我实时审稿。',
        bestFor: '从零起稿：小红书图卡、深度科技周刊、视觉图文初版',
        autoSteps: 'AI 自动执行：检测并接入 Aimake MCP → 生成多版式 .deck.md → 打开 Calm Studio 实时画布',
      },
      {
        id: 'live-edit',
        label: '画布对话改稿',
        prompt: '连接当前 Aimake Studio 画布（MCP），检查现有 .deck.md，把第 2 页改成高密度信息图版式并写回磁盘，保留一键撤回。',
        bestFor: '边看画面边精修标题、数据卡片、配图与镜头焦点',
        autoSteps: 'AI 自动执行：aimake_studio_open → aimake_deck_inspect → aimake_slide_patch（毫秒级热更新）',
      },
      {
        id: 'export',
        label: '一稿多发导出',
        prompt: '把当前 .deck.md 一次编译为 3x 高清 PNG 图卡、公众号 HTML、可编辑 PPTX 与带镜头焦点的短视频工程，并附各平台标题标签。',
        bestFor: '一稿同步分发到小红书、公众号、X、演示汇报与短视频',
        autoSteps: 'AI 自动执行：aimake render 多格式编译 → aimake publish 生成发布包与校验回执',
      },
    ],
    aiToolGuideHeading: '用什么 AI 工具搭配 Aimake 最好？',
    aiToolGuideSub: 'Aimake 是开放的本地视觉编译器（BYOA），全面支持标准 MCP 与 SKILL.md。按工作流选最趁手的主力工具：',
    aiToolGuide: [
      {
        name: 'Claude Code',
        badge: '深度成稿与长程改稿主力',
        bestFor: '深度技术图刊、产品发布长文、多轮画布对话精修与自动打包',
        workflow: '原生支持 SKILL.md 与 MCP：直接交出笔记或代码仓，边写 .deck.md 边驱动 Calm Studio 实时热更新，一条龙交付校验通过的发布包。',
      },
      {
        name: 'OpenAI Codex',
        badge: '并行任务与桌面多工中心',
        bestFor: '批量专题图刊、多语言版本同步编译、定时视觉周刊流水线',
        workflow: '在 Codex App 或 CLI 里同时跑多个选题线程，通过标准 MCP 批量生成封面、内页图表与多平台发布素材，你只需在画布把关。',
      },
      {
        name: 'Grok Build (原 Cursor)',
        badge: 'IDE 内边写代码边出图',
        bestFor: '更新日志图卡、架构拆解图、技术分享 PPT 与交互演示',
        workflow: '写完新功能直接在侧边 Agent 窗口贴一句指令，把代码变更即时编译成图刊与演示稿，原稿和素材同仓 Git 版本化。',
      },
      {
        name: 'OpenCode · Antigravity',
        badge: '开源终端与零门槛免费上手',
        bestFor: '长篇论文精读、多模型自由切换、个人创作者零成本体验',
        workflow: 'OpenCode 支持 200+ 模型路由，Google Antigravity 开箱免费接管长上下文文档与 PDF，一键编译成带出处标注的杂志版图卡。',
      },
    ],
    aiToolCompatLine: '同样兼容：GitHub Copilot CLI · Cline · Devin Desktop · AWS Kiro · Goose（支持标准 MCP 与 SKILL.md）',
    cliRefLabel: '底层 CLI 命令参考（粘贴上方指令后 AI 会自动运行，也可在终端手动执行）',
    terminalScenarios: [
      {
        id: 'init',
        ...terminalExamples.init,
        label: '创建图刊',
        desc: '生成两期图刊的原稿、图片、来源和编辑手记。',
      },
      {
        id: 'compose',
        ...terminalExamples.compose,
        label: '导出作品',
        desc: '将第一期图刊的四页图文导出为 HTML，在浏览器里打开。',
      },
      {
        id: 'publish',
        ...terminalExamples.publish,
        label: '准备发布稿',
        desc: '保存各平台的文稿、图片和交付记录，可在对应编辑器中继续发布。',
      },
      {
        id: 'mcp',
        ...terminalExamples.mcp,
        label: '连接 AI 工具',
        desc: '将 MCP 配置写入这个工作区，用 Codex、Claude Code 或 OpenCode 打开 journal 文件夹继续编辑。',
      },
    ],
    pillarsHeading: '为什么独立创作者与工程团队选择 Aimake？',
    pillars: [
      {
        code: '01 · WIKI MEMORY',
        title: '本地 LLM Wiki 知识库',
        desc: '自动摄入网页、飞书周报与 Office 文档，严格控制 index.md <= 3,000 tokens 索引预算；支持 .canvas / .excalidraw 图谱与提案审核。',
      },
      {
        code: '02 · STYLE DNA',
        title: '四语种排版清洗与个人文风规则',
        desc: '从历史代表作提取 <= 800 tokens 常用句式与版式偏好，内置中/英/日禁则（kinsoku）/韩 Pretendard 词组断行清洗器，减少机械套话。',
      },
      {
        code: '03 · 1-TO-5 COMPILER',
        title: '一套原稿，五种原生可交付成品',
        desc: '拒绝截图凑数：PPTX 导出为真实可双击编辑的 OOXML 文本框，公众号导出为零外部样式表的纯内联 HTML，视频采用确定性逐帧步进与字幕编码。',
      },
      {
        code: '04 · MARKET & REMIX',
        title: '38 套预置模板 · 直接套用 · 原生桌面端',
        desc: '内置 38 套中英日韩系统模板与 7 套版本化行业模板包，看到任意成品可直接套用到自己的 .deck.md，并配合 macOS 客户端与 16+ AI 宿主使用。',
      },
    ],
    galleryHeading: '设计模板 · 38 套排版样式与 7 套场景包',
    gallerySub: '覆盖小红书图卡、演示文稿、公众号长文与短视频，点击即可在浏览器套用或本地安装。',
    familyHeading: '一套引擎，三种使用方式',
    familySub: '浏览器直接试手、本地命令行批处理，或接入你的 AI 编程助手协同创作。',
    designerLabel: '设计维护',
    specLabel: '画布规格与导出介质',
    deliverablesLabel: '支持原生导出',
    footerLine: 'Aimake Studio · 本地优先的 Markdown 排版与交付工坊',
    footerEcosystemHeading: 'Aimake 生态',
    workdeckBridge: {
      badge: 'BUILDER ⇄ SELLER',
      text: '同时跑多个 AI Agent 开发？搭配 WorkDeck 统一管理任务看板、Git Worktree 隔离与定时巡检，再交给 Aimake Studio 把成果编成图刊与视频。',
      cta: '了解 WorkDeck',
      href: 'https://products.aimake.cc/workdeck/',
    },
    makerSection: {
      eyebrow: 'COMPANION & MAKER',
      heading: '姐妹产品与作者',
      workdeckBadge: 'COMPANION · BUILDER HUB',
      workdeckTitle: 'WorkDeck',
      workdeckDesc: '本地优先的多 Agent 任务协作与开发调度台。把 Claude Code、Codex、Gemini 等 Agent 的任务认领、Git Worktree 隔离与定时巡检收进一套透明看板。',
      workdeckTags: ['任务看板', 'Git Worktree', '定时巡检'],
      workdeckCta: '了解 WorkDeck',
      workdeckHref: 'https://products.aimake.cc/workdeck/',
      authorBadge: 'MADE BY',
      authorName: 'Chico Gong · 宫浩然',
      authorRole: '实时语音与 AI 系统工程师 · 独立产品开发者',
      authorBio: '专注语音 AI、Agent 工程与本地优先的创作者工具，持续打造 Builder × Seller 独立产品矩阵。',
      authorLinks: [
        { label: '个人主页', href: 'https://chico.aimake.cc/' },
        { label: '技术博客', href: 'https://blog.aimake.cc/' },
        { label: '图解 Agent 系统', href: 'https://books.aimake.cc/' },
        { label: '全部产品', href: 'https://products.aimake.cc/' },
      ],
    },
    tplCtaRemix: '套用此模板',
    tplCtaDetail: '详情',
    tplCtaDesktop: '在 Aimake 桌面端打开',
    detailCtaPlayground: '在在线工坊套用 →',
    detailCtaDesktop: '在 Aimake 桌面端打开',
    tplExpandAll: '查看全部 {total} 套模板（还有 {rem} 套）',
    tplCollapse: '收起，仅看精选 {count} 套',
    ecosystemCards: [
      {
        badge: 'WEB STUDIO · aimake.cc',
        title: '在线工坊',
        desc: '打开浏览器就能用。内置全部 38 套模板、实时排版预览与中英日韩标点清洗，写完直接导出成品。',
        cta: '打开在线工坊 →',
        href: '/playground/',
      },
      {
        badge: 'CLI ENGINE · aimake-studio',
        title: '本地排版引擎与 CLI',
        desc: '在终端里批量编译 .deck.md，本机直出社交套图、公众号 HTML、可编辑 PPTX 与短视频。',
        cta: '查看源码 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
      {
        badge: 'MCP & ACP',
        title: '接入你的 AI 助手',
        desc: '通过本机 Model Context Protocol (MCP) 与实验性 Agent Client Protocol (ACP)，让 Claude Code / Codex 直接读写工作区并调用导出。',
        cta: '了解协议接入 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
    ],
  },
  en: {
    htmlLang: 'en',
    deckLocale: 'en',
    siteTitle: 'Aimake Studio · Local-First Markdown to PPTX, Social Cards & Short Video',
    seoDescription: 'MIT-licensed, local-first multimodal studio and LLM Wiki workspace. Write one Markdown deck (.deck.md) and compile natively to 3x social cards, inline newsletter HTML, editable OOXML PPTX, vector PDF, and 60fps narrated MP4 with 38 design templates and MCP.',
    navPlayground: 'Web Playground',
    navWorks: 'Selected work',
    navRadar: 'Trend Radar',
    navTemplates: 'Templates',
    navCli: 'Local AI',

    heroTitleMain: 'Imagine freely.',
    heroTitleAccent: 'Ship every format.',
    heroSub: [
      'Turn one local Markdown draft into course handouts, travel guides, brand launches, work decks, and tech journals.',
      'Pick a scenario template, edit locally, and export cards, slides, PDFs, HTML readers, and narrated video.',
    ],
    primaryCta: 'Start creating',
    downloadCta: 'Download macOS preview (v2.3.1 · Apple Silicon)',
    language: 'Language',
    resources: 'Resources',
    searchTemplates: 'Search templates',
    allTemplates: 'All',
    noTemplates: 'No matching templates. Try another keyword or category.',
    cliCopyNotice: 'Command copied to clipboard',
    heroSample: {
      title: '2027 Color of the Year: Aqua Splash',
      details: 'Four 3:4 social cards',
      action: 'Try this sample',
      coverAlt: 'Editorial cover featuring sunlit aqua sea-glass blocks and ceramic tiles on travertine stone',
      checklistAlt: 'Color specification card showing PANTONE 14-4812 HEX, RGB, and CMYK values',
    },
    flywheelHeading: 'From source material to a publishing bundle',
    flywheelSub:
      'Eliminate manual formatting and messy layout tools. 100% offline, private, and focused on pure thought.',
    bentoItems: [
      {
        stage: 'STAGE 01 · LOSSLESS INTAKE',
        title: 'Ingest X posts, articles, spreadsheets & transcripts into clean Markdown',
        desc: 'Zero-auth ingestion for X (Twitter) status and engagement metrics, WeChat anti-hotlink normalization, CSV/Excel Bento metric extraction, and timestamp-cleaned VTT/SRT transcripts directly into sources/.',
        tag: 'UNIVERSAL INTAKE',
        badge: 'Zero Clutter · Zero-Key',
        type: 'wide',
        illustration: '/brand/illustrations/feature-visual-layout.svg',
        details: [
          'X (Twitter) Zero-Auth Extraction',
          'WeChat & Web Article Cleaner',
          'CSV Spreadsheets to Bento Metrics',
          'VTT/SRT Transcript Clustering',
        ],
      },
      {
        stage: 'STAGE 02 · KNOWLEDGE LEVERAGE',
        title: 'Keep project sources, briefs, and style in the workspace',
        desc: 'Store evidence in a Markdown wiki. External assistants can retrieve relevant pages through the CLI or MCP and cite the source as they work.',
        tag: 'WIKI COMPLIANCE',
        badge: 'On-demand context',
        type: 'tall',
        illustration: '/brand/illustrations/feature-ai-copilot.svg',
        details: ['index.md <= 3,000 Token Cap', 'Concept & Entity Graph', 'Strict Source Citations (cite:)'],
      },
      {
        stage: 'STAGE 03 · DETERMINISTIC COMPILE',
        title: 'Write one .deck.md, generate five commercial native formats',
        desc: 'No blurry screenshots: PowerPoint exports are genuine editable OOXML text boxes, newsletters are 100% inline HTML, and video is synced per frame.',
        tag: 'PARAMETRIC COMPILER',
        badge: '1 Source · 5 Formats',
        type: 'wide',
        illustration: '/brand/illustrations/feature-one-source-many-formats.svg',
        details: [
          '3x Retina PNG Social Cards',
          '100% Inline CSS Newsletter HTML',
          'Native Editable PowerPoint (.pptx)',
          '60fps H.264 Narrated Video',
        ],
      },
      {
        stage: 'STAGE 04 · DELIVERY',
        title: 'Prepare drafts for each platform',
        desc: 'Export WeChat HTML, Xiaohongshu copy, and Markdown for Zhihu and Juejin. Review the draft in the platform editor and publish when ready.',
        tag: 'PLATFORM DELIVERY',
        badge: 'Multi-Target',
        type: 'normal',
        details: ['Xiaohongshu copy', 'WeChat HTML', 'Zhihu and Juejin Markdown'],
      },
      {
        stage: 'LOCAL WORKSPACE',
        title: 'Keep your work and wiki on your computer',
        desc: 'Editing and layout run locally. Choose a local model or send the current request to a cloud model you select.',
        tag: 'LOCAL WORKSPACE',
        badge: 'Local-first',
        type: 'normal',
        details: ['Local drafts and sources', 'Offline rendering', 'Optional Ollama or LM Studio'],
      },
    ],
    cliCopyButton: 'Copy command',
    cliCopyFallback: 'Select the prompt or command and copy it manually.',
    aiPromptCopyButton: 'Copy prompt',
    aiPromptCopiedLabel: 'Copied',
    aiPromptCopyNotice: 'AI prompt copied — paste it into Claude Code, Codex, Grok Build, or Antigravity to launch Aimake.',
    terminalHeading: 'Copy one prompt — let your AI tool drive Aimake',
    terminalSub: 'No CLI flags to memorize. Paste any prompt below into Claude Code, Codex, Grok Build, or Antigravity to launch the live canvas and export deliverables.',
    aiPromptScenarios: [
      {
        id: 'onboard',
        label: 'Zero-click start',
        prompt: 'Install and initialize Aimake Studio for me: run npm install -g aimake-studio@latest, then run aimake onboard --locale en --json in this directory. Open the returned previewHtmlPath so I can inspect the starter work, and explain how to create my first deck in 3 bullets.',
        bestFor: 'First-time setup in Claude Code, Codex, Grok Build, OpenCode, or Antigravity — no desktop app needed first',
        autoSteps: 'AI runs automatically: install CLI → aimake onboard --json (init workspace + configure MCP/SKILL.md + render preview)',
      },
      {
        id: 'create',
        label: 'Create a journal',
        prompt: 'Use Aimake here to draft a 6-slide 3:4 editorial .deck.md about [your topic], then open Aimake Studio so I can review it live.',
        bestFor: 'Starting a visual journal, social carousel, or launch brief from scratch',
        autoSteps: 'AI runs automatically: verify Aimake MCP → generate multi-layout .deck.md → open Calm Studio canvas',
      },
      {
        id: 'live-edit',
        label: 'Edit live on canvas',
        prompt: 'Connect to my running Aimake Studio canvas via MCP, inspect the .deck.md, redesign Slide 2 with higher visual density, and patch it with undo.',
        bestFor: 'Iterative visual polish, data cards, layout tuning, and director focus edits',
        autoSteps: 'AI runs automatically: aimake_studio_open → aimake_deck_inspect → aimake_slide_patch (live SSE reload)',
      },
      {
        id: 'export',
        label: 'Export & publish kit',
        prompt: 'Compile this .deck.md into 3x PNG social cards, inline blog HTML, editable PPTX slides, and a video draft, plus platform-ready titles and captions.',
        bestFor: 'Shipping one manuscript to X, newsletters, decks, and short video at once',
        autoSteps: 'AI runs automatically: aimake render multi-format build → aimake publish bundle & receipt',
      },
    ],
    aiToolGuideHeading: 'Which AI tool pairs best with Aimake?',
    aiToolGuideSub: 'Aimake is an open local visual compiler (BYOA) built on standard MCP and SKILL.md. Pick the agent that fits your workflow:',
    aiToolGuide: [
      {
        name: 'Claude Code',
        badge: 'Flagship writing & live polish',
        bestFor: 'Deep editorial editions, launch carousels, multi-pass canvas edits, and release kits',
        workflow: 'Native SKILL.md and MCP support: hand over a repo or notes, watch slides update live in Calm Studio, and ship a verified bundle.',
      },
      {
        name: 'OpenAI Codex',
        badge: 'Parallel multi-agent command center',
        bestFor: 'Batch visual editions, multi-language compilation, and recurring weekly issues',
        workflow: 'Run parallel threads in the Codex desktop app or CLI to compile covers, charts, and channel-ready assets while you review on canvas.',
      },
      {
        name: 'Grok Build (Cursor)',
        badge: 'In-IDE visual sidekick',
        bestFor: 'Release-note cards, architecture explainers, demo decks, and product docs',
        workflow: 'Paste a prompt right beside your code so manuscripts, covers, and decks stay versioned in the same Git repository.',
      },
      {
        name: 'OpenCode · Antigravity',
        badge: 'Open-source & zero-friction start',
        bestFor: 'Paper breakdowns, 200+ model routing, and free long-context visual research',
        workflow: 'Use OpenCode with any model provider or Google Antigravity for long PDFs and docs — compile cited magazine cards in one pass.',
      },
    ],
    aiToolCompatLine: 'Also works with: GitHub Copilot CLI · Cline · Devin Desktop · AWS Kiro · Goose (standard MCP & SKILL.md)',
    cliRefLabel: 'Underlying CLI reference (your AI runs these automatically, or run them manually in terminal)',
    terminalScenarios: [
      {
        id: 'init',
        ...terminalExamples.init,
        label: 'Create a journal',
        desc: 'Create two editions with manuscripts, images, sources and editorial notes.',
      },
      {
        id: 'compose',
        ...terminalExamples.compose,
        label: 'Export the story',
        desc: 'Render the first four-page issue as HTML and open it in your browser.',
      },
      {
        id: 'publish',
        ...terminalExamples.publish,
        label: 'Prepare channel files',
        desc: 'Save channel drafts, images and the delivery receipt for use in the platform editors.',
      },
      {
        id: 'mcp',
        ...terminalExamples.mcp,
        label: 'Connect an AI tool',
        desc: 'Write MCP configuration to this workspace. Open the journal folder in Codex, Claude Code or OpenCode to continue editing.',
      },
    ],
    pillarsHeading: 'Engineered for Solopreneurs & High-Output Teams',
    pillars: [
      {
        code: '01 · WIKI MEMORY',
        title: 'Karpathy LLM Wiki Compounding',
        desc: 'Ingest URLs, Markdown, and Office decks into raw/ and wiki/ with a strict <= 3,000-token index budget, graph visuals, and proposal review gates.',
      },
      {
        code: '02 · STYLE DNA',
        title: '4-Locale Anti-Slop Typography',
        desc: 'Extracts your cadence into an 800-token persona profile while enforcing CJK kinsoku rules, Korean keep-all word grouping, and cliché stripping.',
      },
      {
        code: '03 · 1-TO-5 COMPILER',
        title: 'True Native Exports, Never Flat Hacks',
        desc: 'Generates real OOXML text boxes in .pptx, 100% inline-CSS WeChat HTML, crisp vector PDFs, 3x Retina PNGs, and frame-stepped narrated MP4.',
      },
      {
        code: '04 · MARKET & REMIX',
        title: '38 Preset Styles + One-Click Remix',
        desc: 'Browse 38 built-in presets & 7 versioned packs, clone any winning deck style onto your .deck.md in one click, and run inside Aimake Desktop or 16+ AI hosts.',
      },
    ],
    galleryHeading: 'Template Marketplace · 38 Built-in Design Systems & 7 Packs',
    gallerySub: 'Filter by market, aspect ratio, or visual style — install versioned packs or launch One-Click Remix',
    familyHeading: 'Aimake Technical Architecture & Toolchain',
    familySub: 'Local-first visual studio, interactive CLI, headless media runtime, and native IDE agent protocols',
    designerLabel: 'Crafted by',
    specLabel: 'Canvas & Output Specs',
    deliverablesLabel: 'Native Deliverables',
    footerLine: 'Aimake.cc · Local-First Multimodal Creator & LLM Wiki Studio · All Rights Reserved',
    footerEcosystemHeading: 'Ecosystem',
    workdeckBridge: {
      badge: 'BUILDER ⇄ SELLER',
      text: 'Running multiple AI coding agents in parallel? Pair with WorkDeck for local-first task boards, Git Worktree isolation, and scheduled checks—then publish results with Aimake Studio.',
      cta: 'Explore WorkDeck',
      href: 'https://products.aimake.cc/workdeck/en.html',
    },
    makerSection: {
      eyebrow: 'COMPANION & MAKER',
      heading: 'Sister Product & Maker',
      workdeckBadge: 'COMPANION · BUILDER HUB',
      workdeckTitle: 'WorkDeck',
      workdeckDesc: 'A local-first multi-agent task network and engineering hub. Coordinate Claude Code, Codex, and Gemini across Kanban boards, isolated Git Worktrees, and recurring schedules.',
      workdeckTags: ['Kanban', 'Git Worktree', 'Schedules'],
      workdeckCta: 'Explore WorkDeck',
      workdeckHref: 'https://products.aimake.cc/workdeck/en.html',
      authorBadge: 'MADE BY',
      authorName: 'Chico Gong',
      authorRole: 'Realtime Voice & AI Systems Engineer · Indie Product Builder',
      authorBio: 'Building voice AI, agent systems, and local-first tools for creators and solo builders across the Aimake ecosystem.',
      authorLinks: [
        { label: 'Homepage', href: 'https://chico.aimake.cc/' },
        { label: 'Blog', href: 'https://blog.aimake.cc/' },
        { label: 'Agent Systems Book', href: 'https://books.aimake.cc/' },
        { label: 'All Products', href: 'https://products.aimake.cc/' },
      ],
    },
    tplCtaRemix: 'Use Template →',
    tplCtaDetail: 'Details',
    tplCtaDesktop: 'Open in Aimake Desktop',
    detailCtaPlayground: 'Open in Web Playground →',
    detailCtaDesktop: 'Open in Aimake Desktop',
    tplExpandAll: 'Show all {total} design templates ({rem} more)',
    tplCollapse: 'Collapse templates (keep {count} curated)',
    ecosystemCards: [
      {
        badge: 'WEB STUDIO · aimake.cc',
        title: 'Aimake Web Studio — Online Playground',
        desc: 'Zero installation, client-side sandbox. 38 built-in design templates, real-time parametric stage, multi-language anti-slop refiner, and one-click export.',
        cta: 'Launch Web Studio →',
        href: '/playground/',
      },
      {
        badge: 'CORE ENGINE · aimake-studio',
        title: 'Aimake Engine — Deterministic Layout Kernel',
        desc: 'Headless multimodal rendering core and CLI compiler. Supports local compilation, multi-format export, a workspace wiki, and local delivery bundles.',
        cta: 'View Engine Source ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
      {
        badge: 'AGENT PROTOCOLS · ACP & MCP',
        title: 'Aimake Agent Protocols — ACP & MCP Stack',
        desc: 'External assistants can query the local wiki and render work through Model Context Protocol (MCP). The Agent Client Protocol (ACP) adapter is experimental.',
        cta: 'Explore Agent Protocols ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
    ],
  },
  ja: {
    htmlLang: 'ja',
    deckLocale: 'ja',
    siteTitle: 'Aimake Studio · Markdown から図解・PPTX・ショート動画を一括生成',
    seoDescription: 'ローカルファーストのマルチモーダル制作スタジオ＆LLM Wiki ワークスペース。1つの Markdown 原稿（.deck.md）から高解像度 SNS 図解、インライン記事 HTML、編集可能な PPTX、60fps 動画を一括生成。38種のテンプレートと MCP 連携に対応。',
    navPlayground: 'Web プレイグラウンド',
    navWorks: '作品',
    navRadar: 'トレンドレーダー',
    navTemplates: 'テンプレート',
    navCli: 'ローカル AI',

    heroTitleMain: '自由に想像、自在に創作。',
    heroTitleAccent: '一稿から、全媒体へ。',
    heroSub: [
      '1本のローカル Markdown 原稿から、講義ノート・街歩きガイド・ブランド新作案内・業務資料・テック図刊まで直出力。',
      '用途別テンプレートを選んで編集し、図版・スライド・PDF・ナレーション動画までローカルで完結します。',
    ],
    primaryCta: '制作を始める',
    downloadCta: 'macOS プレビュー版 (v2.3.1 · Apple Silicon)',
    language: '言語',
    resources: 'リソース',
    searchTemplates: 'テンプレートを検索',
    allTemplates: 'すべて',
    noTemplates: '該当するテンプレートがありません。検索語またはカテゴリーを変更してください。',
    cliCopyNotice: 'コマンドをクリップボードにコピーしました',
    heroSample: {
      title: '2027年の色：Aqua Splash',
      details: '3:4のSNSカード4枚',
      action: 'このサンプルで試す',
      coverAlt: '自然光の下の水青色ガラスブロックとタイルを配したエディトリアル表紙',
      checklistAlt: 'PANTONE 14-4812 の HEX・RGB・CMYK 色値カード',
    },
    flywheelHeading: '素材の収集から公開用原稿までの4ステップ',
    flywheelSub:
      '素材をワークスペースの Wiki に整理し、作品を組版して各媒体向けの原稿を書き出します。',
    bentoItems: [
      {
        stage: 'STAGE 01 · 劣化なし素材摂取',
        title: '記事URL、PDF、Office文書をクリーンなMarkdownに構造化',
        desc: 'ドラッグ＆ドロップでPDFや文書を即座に取り込み。広告やノイズをローカルで除去し、生の根拠をsources/に保存。',
        tag: 'INTAKE & RESEARCH',
        badge: 'ノイズゼロ',
        type: 'wide',
        details: ['PDF / DOCX / PPTX 抽出', 'Web 記事クレンジング', 'sources/ 自動アーカイブ'],
      },
      {
        stage: 'STAGE 02 · 知識複利化',
        title: '資料、制作ブリーフ、スタイルをワークスペースに保存',
        desc: 'MarkdownのWikiに出典を保存し、外部AIはCLIやMCPで必要なページを読み、出典を確認しながら制作できます。',
        tag: 'WIKI COMPLIANCE',
        badge: '必要に応じて取得',
        type: 'tall',
        details: ['index.md <= 3,000 トークン', '概念・エンティティ図譜', '厳格な典拠タグ (cite:)'],
      },
      {
        stage: 'STAGE 03 · 確定性組版',
        title: '1つの原稿から、5形式のネイティブ成果物を同時生成',
        desc: '画像キャプチャの手抜きなし：PowerPointはダブルクリックで編集可能なOOXMLテキストボックス、記事は100%インラインCSS、動画はフレーム同期。',
        tag: 'PARAMETRIC COMPILER',
        badge: '1原稿 · 5形式出力',
        type: 'wide',
        details: [
          'Retina 3倍 X用図解カード',
          '100% インライン記事 HTML',
          '文字編集可能なネイティブ PPTX',
          '60fps H.264 音声同期動画',
        ],
      },
      {
        stage: 'STAGE 04 · 公開の準備',
        title: '媒体別の公開用原稿を作成',
        desc: 'WeChat 向けの HTML、小紅書向けのテキスト、知乎・掘金向けの Markdown を書き出し、各サービスのエディタで確認して公開します。',
        tag: 'PLATFORM DELIVERY',
        badge: '媒体別の原稿',
        type: 'normal',
        details: ['小紅書のテキスト', 'WeChat HTML', '知乎・掘金の Markdown'],
      },
      {
        stage: 'ローカルワークスペース',
        title: '作品とWikiを端末に保存',
        desc: '編集とレイアウトは端末上で実行。選択したローカルモデルやクラウドモデルでリクエストを処理できます。',
        tag: 'LOCAL WORKSPACE',
        badge: 'ローカル優先',
        type: 'normal',
        details: ['原稿と資料は端末上', 'オフラインのレイアウト', 'Ollama / LM Studio に対応'],
      },
    ],
    cliCopyButton: 'コマンドをコピー',
    cliCopyFallback: 'プロンプトまたはコマンドを選択してコピーしてください。',
    aiPromptCopyButton: 'プロンプトをコピー',
    aiPromptCopiedLabel: 'コピー済',
    aiPromptCopyNotice: 'AI プロンプトをコピーしました。Claude Code / Codex / Grok Build / Antigravity に貼り付けて起動できます。',
    terminalHeading: 'プロンプトを 1 行コピーして AI ツールで自動制作',
    terminalSub: 'コマンド暗記は不要です。下のプロンプトを Claude Code / Codex / Grok Build / Antigravity に貼るだけで、Aimake Studio が起動し編集から書き出しまで完了します。',
    aiPromptScenarios: [
      {
        id: 'onboard',
        label: '1行で自動導入',
        prompt: 'Aimake Studio を導入して初期化してください。まず npm install -g aimake-studio@latest を実行し、次に現在のフォルダで aimake onboard --locale ja --json を実行して、返された previewHtmlPath を開いてから使い方を3点にまとめて教えてください。',
        bestFor: 'Claude Code・Codex・Grok Build・OpenCode・Antigravity での初回導入（デスクトップ事前導入不要）',
        autoSteps: 'AI が自動実行：CLI 導入 → aimake onboard --json（ワークスペース初期化・MCP/SKILL.md 設定・初回プレビュー生成）',
      },
      {
        id: 'create',
        label: '技術誌を作成',
        prompt: 'Aimake を使って [テーマ] に関する 6 ページの 3:4 雑誌スタイル .deck.md を作成し、Aimake Studio を開いてライブ確認させてください。',
        bestFor: 'ゼロからの記事カード・技術ニュースレター・SNS 図解作成に最適',
        autoSteps: 'AI が自動実行：MCP 確認 → 多彩なレイアウトの .deck.md 生成 → Studio ライブ起動',
      },
      {
        id: 'live-edit',
        label: 'ライブ対話編集',
        prompt: '起動中の Aimake Studio に MCP で接続し、現在の .deck.md の 2 ページ目を高密度な情報デザインに更新して即時反映してください。',
        bestFor: '画面を見ながら見出し・データカード・カメラ焦点を磨く作業に最適',
        autoSteps: 'AI が自動実行：aimake_studio_open → aimake_deck_inspect → aimake_slide_patch',
      },
      {
        id: 'export',
        label: '一括書き出し',
        prompt: '現在の .deck.md を 3x PNG カード、編集可能な PPTX、記事用 HTML、動画プロジェクトに一括書き出しし、各 SNS 向け本文も整えてください。',
        bestFor: '1 つの原稿から複数メディア向け成果物を同時に生成する場面に最適',
        autoSteps: 'AI が自動実行：aimake render 一括ビルド → aimake publish 公開キット生成',
      },
    ],
    aiToolGuideHeading: 'どの AI ツールと Aimake を組み合わせるべきか',
    aiToolGuideSub: 'Aimake は標準 MCP と SKILL.md に対応したオープンなローカル視覚コンパイラです。用途に合うツールを選べます：',
    aiToolGuide: [
      {
        name: 'Claude Code',
        badge: '深い構成とライブ推敲の主力',
        bestFor: '本格的な技術解説、リリース図解、キャンバス上の反復編集と書き出し',
        workflow: 'SKILL.md と MCP にネイティブ対応。リポジトリやメモを渡すだけで .deck.md を執筆し、Calm Studio をリアルタイム更新します。',
      },
      {
        name: 'OpenAI Codex',
        badge: '並列マルチエージェント実行',
        bestFor: '複数テーマの同時制作、多言語版の一括コンパイル、定期ニュースレター',
        workflow: 'Codex アプリや CLI で複数スレッドを並列実行し、表紙・図表・SNS キットをまとめて生成します。',
      },
      {
        name: 'Grok Build (Cursor)',
        badge: 'IDE 内のリアルタイム相棒',
        bestFor: 'リリースノート図解、アーキテクチャ解説、発表用スライド',
        workflow: 'コードのすぐ横でプロンプトを貼り、原稿と素材を同じ Git リポジトリでバージョン管理できます。',
      },
      {
        name: 'OpenCode · Antigravity',
        badge: 'OSS 自由モデル & 無料スタート',
        bestFor: '論文・長文 PDF の要約図解、200+ モデルの柔軟な切り替え',
        workflow: 'OpenCode で好きなモデルを使い、Google Antigravity で長文資料から出典付きの雑誌カードを一括生成できます。',
      },
    ],
    aiToolCompatLine: '対応ツール：GitHub Copilot CLI · Cline · Devin Desktop · AWS Kiro · Goose（標準 MCP・SKILL.md 準拠）',
    cliRefLabel: 'CLI コマンド参照（上のプロンプトで AI が自動実行します。手動実行も可能）',
    terminalScenarios: [
      {
        id: 'init',
        ...terminalExamples.init,
        label: '技術誌を作成',
        desc: '原稿、画像、出典、編集メモを含む技術誌を2号分作成します。',
      },
      {
        id: 'compose',
        ...terminalExamples.compose,
        label: '作品を書き出す',
        desc: '第1号の4ページを HTML に書き出してブラウザで確認できます。',
      },
      {
        id: 'publish',
        ...terminalExamples.publish,
        label: '投稿原稿を準備',
        desc: '各媒体の原稿、画像、書き出し記録を保存します。媒体のエディタで公開できます。',
      },
      {
        id: 'mcp',
        ...terminalExamples.mcp,
        label: 'AI ツールを接続',
        desc: 'このワークスペースに MCP 設定を書き込みます。Codex、Claude Code、OpenCode で journal フォルダを開いて編集できます。',
      },
    ],
    pillarsHeading: '個人の発信力を複利で伸ばす4つのコア設計',
    pillars: [
      {
        code: '01 · WIKI MEMORY',
        title: 'Karpathy式 ローカル LLM Wiki',
        desc: '記事URLや社内資料をMarkdownとして構造化蓄積。index.mdを3,000トークン以下に保ち、発信するほど知識資産が積み上がります。',
      },
      {
        code: '02 · STYLE DNA',
        title: '日本語禁則処理＆文体DNA注入',
        desc: '不自然なAI定型句を自動検出し、あなた固有の語彙とリズムを反映。句読点や括弧の禁則処理も標準搭載しています。',
      },
      {
        code: '03 · 1-TO-5 COMPILER',
        title: '1つの原稿から5形式をネイティブ出力',
        desc: '3倍解像度PNG、インラインCSS記事、ベクターPDF、テキスト再編集可能なネイティブPPTX、フレーム同期MP4動画を即座に生成。',
      },
      {
        code: '04 · 16+ HOST BRIDGE',
        title: '普段使いのAIツール＆ローカルStudio連携',
        desc: 'Claude Code・Codex・Cursor・WorkBuddy等と連携。127.0.0.1で動くStudio上で文字をダブルクリックして即座に微修正できます。',
      },
    ],
    galleryHeading: '38種類の多言語パラメトリック・テンプレート',
    gallerySub: 'X（旧Twitter）図解、LinkedInスライド、経営報告PPTX、ショート動画まで網羅',
    familyHeading: 'Aimake 技術アーキテクチャ & ツールチェーン',
    familySub: 'ローカルファーストのビジュアルスタジオ、ヘッドレスメディアエンジン、ネイティブAgentプロトコル群',
    designerLabel: 'デザイン',
    specLabel: 'キャンバス仕様',
    deliverablesLabel: '対応出力フォーマット',
    footerLine: 'Aimake.cc · ローカルファースト・マルチモーダル制作スタジオ · All Rights Reserved',
    footerEcosystemHeading: 'エコシステム',
    workdeckBridge: {
      badge: 'BUILDER ⇄ SELLER',
      text: '複数の AI コーディングエージェントを並行運用するなら WorkDeck でタスク看板・Git Worktree 隔離・定期巡回を統括し、成果を Aimake Studio で図解や動画に仕上げられます。',
      cta: 'WorkDeck を見る',
      href: 'https://products.aimake.cc/workdeck/en.html',
    },
    makerSection: {
      eyebrow: 'COMPANION & MAKER',
      heading: '姉妹プロダクトと開発者',
      workdeckBadge: 'COMPANION · BUILDER HUB',
      workdeckTitle: 'WorkDeck',
      workdeckDesc: 'ローカルファーストのマルチエージェント開発ハブ。Claude Code・Codex・Gemini のタスク割当、Git Worktree 隔離、定期スケジュールを一元管理します。',
      workdeckTags: ['タスク看板', 'Git Worktree', '定期巡回'],
      workdeckCta: 'WorkDeck を見る',
      workdeckHref: 'https://products.aimake.cc/workdeck/en.html',
      authorBadge: 'MADE BY',
      authorName: 'Chico Gong',
      authorRole: 'リアルタイム音声 & AI システムエンジニア · 個人開発者',
      authorBio: '音声 AI・Agent エンジニアリング・ローカルファーストのクリエイター向けツールを継続的に開発しています。',
      authorLinks: [
        { label: 'プロフィール', href: 'https://chico.aimake.cc/' },
        { label: '技術ブログ', href: 'https://blog.aimake.cc/' },
        { label: '図解 Agent システム', href: 'https://books.aimake.cc/' },
        { label: 'プロダクト一覧', href: 'https://products.aimake.cc/' },
      ],
    },
    tplCtaRemix: 'この型で作る →',
    tplCtaDetail: '詳細',
    tplCtaDesktop: 'Aimake デスクトップで開く',
    detailCtaPlayground: 'オンライン工房で作る →',
    detailCtaDesktop: 'Aimake デスクトップで開く',
    tplExpandAll: '全 {total} 種のデザインを表示 (残り {rem} 種)',
    tplCollapse: '一部を折りたたむ (厳選 {count} 種を表示)',
    ecosystemCards: [
      {
        badge: 'WEB STUDIO · aimake.cc',
        title: 'Aimake Web Studio · オンライン工房',
        desc: 'インストール不要、ブラウザ完結のセキュアサンドボックス。38種のデザインテンプレート、リアルタイム組版ステージ、ワンクリック出力に対応。',
        cta: 'オンライン工房を開く →',
        href: '/playground/',
      },
      {
        badge: 'CORE ENGINE · aimake-studio',
        title: 'Aimake Engine · 決定的レイアウトエンジン',
        desc: 'ヘッドレス・マルチモーダルレンダリングコアとCLIコンパイラ。完全ローカルコンパイル、マルチメディア出力、媒体別の原稿の書き出しに対応。',
        cta: 'Engine ソースコードを見る ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
      {
        badge: 'AGENT PROTOCOLS · ACP & MCP',
        title: 'Aimake Agent Protocols · エージェントプロトコル群',
        desc: '外部AIはローカルのModel Context Protocol（MCP）でWiki検索と書き出しを実行。Agent Client Protocol（ACP）のアダプターは試験提供です。',
        cta: 'エージェントプロトコル仕様を見る ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
    ],
  },
  ko: {
    htmlLang: 'ko',
    deckLocale: 'ko',
    siteTitle: 'Aimake Studio · 마크다운으로 카드뉴스·PPTX·숏폼 영상 원클릭 생성',
    seoDescription: '로컬 퍼스트 멀티모달 제작 스튜디오 & LLM 위키 워크스페이스. 하나의 마크다운 원고(.deck.md)로 3x 카드뉴스, 인라인 뉴스레터 HTML, 편집 가능한 PPTX, 60fps 내레이션 영상을 한 번에 컴파일하며 38가지 템플릿과 MCP를 지원합니다.',
    navPlayground: '웹 플레이그라운드',
    navWorks: '작품',
    navRadar: '트렌드 레이더',
    navTemplates: '템플릿',
    navCli: '로컬 AI',

    heroTitleMain: '자유롭게 상상하고,',
    heroTitleAccent: '한 번에 모든 채널로.',
    heroSub: [
      '로컬 Markdown 초안 하나로 강의 노트, 여행·로컬 가이드, 브랜드 신상품, 업무 보고, 테크 저널까지 바로 완성합니다.',
      '시나리오별 템플릿을 고르고 편집해 카드, 슬라이드, PDF, 내레이션 영상까지 로컬에서 출력합니다.',
    ],
    primaryCta: '창작 시작하기',
    downloadCta: 'macOS 프리뷰 다운로드 (v2.3.1 · Apple Silicon)',
    language: '언어',
    resources: '리소스',
    searchTemplates: '템플릿 검색',
    allTemplates: '전체',
    noTemplates: '일치하는 템플릿이 없습니다. 검색어나 카테고리를 바꿔 보세요.',
    cliCopyNotice: '명령어가 클립보드에 복사되었습니다',
    heroSample: {
      title: '2027 올해의 컬러: Aqua Splash',
      details: '3:4 소셜 카드 4장',
      action: '이 예제로 시작하기',
      coverAlt: '자연광 아래 아쿠아 씨글라스 블록과 세라믹 타일을 담은 에디토리얼 표지',
      checklistAlt: 'PANTONE 14-4812 HEX·RGB·CMYK 컬러 스펙 카드',
    },
    flywheelHeading: '자료 수집부터 게시용 원고 준비까지 네 단계',
    flywheelSub:
      '원문을 작업 공간 위키에 정리한 뒤 작품을 편집하고 플랫폼별 게시용 원고를 내보냅니다.',
    bentoItems: [
      {
        stage: 'STAGE 01 · 손실 없는 원문 수집',
        title: '기사 URL, 리포트, 문서를 깔끔한 마크다운으로 변환',
        desc: 'PDF나 문서를 드래그 앤 드롭하면 로컬 파서가 불필요한 서식을 제거하고 핵심 사실을 sources/에 안전하게 저장합니다.',
        tag: 'INTAKE & RESEARCH',
        badge: '무손실 수집',
        type: 'wide',
        details: ['PDF / DOCX / PPTX 텍스트 추출', '웹 기사 클리너', 'sources/ 자동 아카이빙'],
      },
      {
        stage: 'STAGE 02 · 지식 복리화',
        title: '자료, 제작 계획, 스타일을 작업 공간에 저장',
        desc: 'Markdown 위키에 출처를 저장하세요. 외부 AI는 CLI나 MCP로 필요한 자료를 읽어 출처와 함께 활용합니다.',
        tag: 'WIKI COMPLIANCE',
        badge: '필요한 맥락만 읽기',
        type: 'tall',
        details: ['index.md <= 3,000 토큰 상한', '개념 및 개체 관계망', '명확한 출처 표기 (cite:)'],
      },
      {
        stage: 'STAGE 03 · 결정론적 컴파일',
        title: '원고 한 편으로 5종 네이티브 상업 포맷 동시 출력',
        desc: '단순 캡처가 아닌 진짜 파워포인트 OOXML 텍스트 상자, 100% 인라인 HTML, 프레임 단위 음성 동기화 영상을 생성합니다.',
        tag: 'PARAMETRIC COMPILER',
        badge: '1원고 · 5종 포맷',
        type: 'wide',
        details: [
          '3x 고해상도 카드뉴스 PNG',
          '100% 인라인 CSS 뉴스레터 HTML',
          '텍스트 수정 가능한 네이티브 PPTX',
          '60fps H.264 음성 합성 영상',
        ],
      },
      {
        stage: 'STAGE 04 · 게시 준비',
        title: '플랫폼별 게시용 원고 만들기',
        desc: '위챗 HTML, 샤오홍슈 문안, 즈후와 쥐진용 Markdown을 내보냅니다. 각 플랫폼 편집기에서 확인한 뒤 게시하세요.',
        tag: 'PLATFORM DELIVERY',
        badge: '게시 준비',
        type: 'normal',
        details: ['샤오홍슈 문안', '위챗 HTML', '즈후·쥐진 Markdown'],
      },
      {
        stage: '로컬 작업 공간',
        title: '작품과 위키를 내 컴퓨터에 보관',
        desc: '편집과 레이아웃은 로컬에서 실행됩니다. 선택한 로컬 또는 클라우드 모델로 현재 요청을 처리할 수 있습니다.',
        tag: 'LOCAL WORKSPACE',
        badge: '로컬 퍼스트',
        type: 'normal',
        details: ['원고와 자료 로컬 저장', '오프라인 레이아웃', 'Ollama / LM Studio 지원'],
      },
    ],
    cliCopyButton: '명령어 복사',
    cliCopyFallback: '프롬프트 또는 명령어를 선택해 직접 복사하세요.',
    aiPromptCopyButton: '프롬프트 복사',
    aiPromptCopiedLabel: '복사됨',
    aiPromptCopyNotice: 'AI 프롬프트가 복사되었습니다. Claude Code, Codex, Grok Build, Antigravity에 붙여 넣어 바로 시작하세요.',
    terminalHeading: '프롬프트 한 줄로 AI 도구에서 바로 제작 시작',
    terminalSub: '명령어를 외울 필요가 없습니다. 아래 프롬프트를 Claude Code, Codex, Grok Build, Antigravity에 붙여 넣으면 Aimake Studio가 자동 실행되고 실시간 편집부터 내보내기까지 완료됩니다.',
    aiPromptScenarios: [
      {
        id: 'onboard',
        label: '한 줄 자동 시작',
        prompt: 'Aimake Studio를 설치하고 초기화해줘: 먼저 npm install -g aimake-studio@latest를 실행하고, 현재 폴더에서 aimake onboard --locale ko --json을 실행한 뒤 반환된 previewHtmlPath를 열어 보여주고 사용법을 3가지 핵심으로 알려줘.',
        bestFor: 'Claude Code, Codex, Grok Build, OpenCode, Antigravity 최초 도입 (데스크톱 앱 사전 설치 불필요)',
        autoSteps: 'AI 자동 실행: CLI 설치 → aimake onboard --json (워크스페이스 초기화 · MCP/SKILL.md 설정 · 첫 미리보기 렌더)',
      },
      {
        id: 'create',
        label: '저널 만들기',
        prompt: 'Aimake로 [주제]에 대한 6페이지 3:4 매거진 스타일 .deck.md를 만들고, Aimake Studio 캔버스를 열어 실시간 검수하게 해줘.',
        bestFor: '처음부터 기술 저널·SNS 카드·제품 소개 자료를 만들 때 적합',
        autoSteps: 'AI 자동 실행: MCP 확인 → 다중 레이아웃 .deck.md 생성 → Studio 캔버스 실행',
      },
      {
        id: 'live-edit',
        label: '실시간 캔버스 수정',
        prompt: '실행 중인 Aimake Studio에 MCP로 연결해 현재 .deck.md의 2페이지를 고밀도 정보 카드 레이아웃으로 개선하고 즉시 반영해줘.',
        bestFor: '화면을 보며 제목·데이터 카드·레이아웃·카메라 포커스를 다듬을 때 적합',
        autoSteps: 'AI 자동 실행: aimake_studio_open → aimake_deck_inspect → aimake_slide_patch',
      },
      {
        id: 'export',
        label: '일괄 내보내기',
        prompt: '현재 .deck.md를 3x PNG 카드, 편집 가능한 PPTX, 블로그 HTML, 영상 프로젝트로 한 번에 내보내고 채널별 제목과 본문도 정리해줘.',
        bestFor: '원고 하나로 여러 채널용 결과물을 동시에 배포할 때 적합',
        autoSteps: 'AI 자동 실행: aimake render 일괄 컴파일 → aimake publish 배포 패키지 생성',
      },
    ],
    aiToolGuideHeading: '어떤 AI 도구와 Aimake를 함께 쓰면 좋을까요?',
    aiToolGuideSub: 'Aimake는 표준 MCP와 SKILL.md를 지원하는 오픈 로컬 비주얼 컴파일러입니다. 작업 흐름에 맞는 도구를 선택하세요:',
    aiToolGuide: [
      {
        name: 'Claude Code',
        badge: '깊이 있는 집필과 실시간 퇴고 주력',
        bestFor: '심층 기술 포스트, 런칭 카드, 다중 라운드 캔버스 편집 및 자동 패키징',
        workflow: 'SKILL.md와 MCP 네이티브 지원: 코드베이스나 노트를 넘기면 .deck.md 작성과 Calm Studio 실시간 갱신을 한 번에 끝냅니다.',
      },
      {
        name: 'OpenAI Codex',
        badge: '병렬 멀티 에이전트 데스크톱 허브',
        bestFor: '여러 이슈 동시 제작, 다국어 에디션 일괄 컴파일, 정기 주간 저널',
        workflow: 'Codex 앱 또는 CLI에서 여러 스레드를 병렬 실행해 표지·차트·배포 번들을 한꺼번에 생성합니다.',
      },
      {
        name: 'Grok Build (Cursor)',
        badge: 'IDE 내 실시간 시각 파트너',
        bestFor: '릴리즈 노트 카드, 아키텍처 도해, 기술 발표 슬라이드',
        workflow: '코드 옆 에이전트 창에 프롬프트를 붙여 넣어 원고와 리소스를 같은 Git 저장소에서 관리합니다.',
      },
      {
        name: 'OpenCode · Antigravity',
        badge: '오픈소스 모델 자유도 & 무료 시작',
        bestFor: '논문·긴 PDF 분석, 200+ 모델 라우팅, 부담 없는 개인 창작',
        workflow: 'OpenCode로 원하는 모델을 연결하거나 Google Antigravity로 긴 문서를 읽어 출처가 담긴 매거진 카드로 컴파일합니다.',
      },
    ],
    aiToolCompatLine: '추가 호환: GitHub Copilot CLI · Cline · Devin Desktop · AWS Kiro · Goose (표준 MCP · SKILL.md 지원)',
    cliRefLabel: '하위 CLI 명령어 참고 (위 프롬프트를 붙여 넣으면 AI가 자동 실행하며, 직접 실행도 가능)',
    terminalScenarios: [
      {
        id: 'init',
        ...terminalExamples.init,
        label: '잡지 만들기',
        desc: '원고, 이미지, 출처, 편집 메모를 포함한 두 호의 잡지를 만듭니다.',
      },
      {
        id: 'compose',
        ...terminalExamples.compose,
        label: '작품 내보내기',
        desc: '첫 호의 네 페이지를 HTML로 저장한 후 브라우저에서 열어 보세요.',
      },
      {
        id: 'publish',
        ...terminalExamples.publish,
        label: '게시 원고 준비',
        desc: '플랫폼별 원고, 이미지, 내보내기 기록을 저장합니다. 각 플랫폼의 편집기에서 게시할 수 있습니다.',
      },
      {
        id: 'mcp',
        ...terminalExamples.mcp,
        label: 'AI 도구 연결',
        desc: '이 작업 공간에 MCP 설정을 저장합니다. Codex, Claude Code 또는 OpenCode에서 journal 폴더를 열어 편집하세요.',
      },
    ],
    pillarsHeading: '1인 크리에이터와 실무 팀을 위한 4대 핵심 아키텍처',
    pillars: [
      {
        code: '01 · WIKI MEMORY',
        title: '지식이 복리로 쌓이는 LLM 위키',
        desc: '웹 문서와 업무 자료를 로컬 마크다운으로 수집하고 index.md를 3,000 토큰 이내로 유지해 빠르고 정확한 맥락을 제공합니다.',
      },
      {
        code: '02 · STYLE DNA',
        title: '4개 국어 AI 상투어 제거 & 문체 복제',
        desc: '기계적인 문장을 정돈하고 어절 단위 한글 타이포그래피(word-break: keep-all)와 개인 문체 프로파일을 자동 적용합니다.',
      },
      {
        code: '03 · 1-TO-5 COMPILER',
        title: '원고 하나로 5가지 네이티브 포맷 완성',
        desc: '고해상도 PNG, 인라인 HTML, 벡터 PDF, 텍스트 수정이 가능한 진짜 PPTX, 끊김 없는 60fps MP4 영상을 동시에 내보냅니다.',
      },
      {
        code: '04 · 16+ HOST BRIDGE',
        title: '익숙한 AI 도구 & 로컬 WYSIWYG 스튜디오',
        desc: 'Claude Code, Codex, Cursor 등과 즉시 연동되며 로컬 스튜디오에서 텍스트를 직접 클릭해 오탈자를 바로잡을 수 있습니다.',
      },
    ],
    galleryHeading: '38가지 파라미터 디자인 템플릿 시스템',
    gallerySub: '인스타그램 카드뉴스, 링크드인 캐러셀, 임원 보고용 PPTX, 숏폼 릴스 완벽 대응',
    familyHeading: 'Aimake 기술 아키텍처 & 툴체인',
    familySub: '로컬 퍼스트 비주얼 스튜디오, 헤드리스 미디어 런타임 및 네이티브 Agent 프로토콜',
    designerLabel: '디자인',
    specLabel: '캔버스 규격',
    deliverablesLabel: '네이티브 출력 포맷',
    footerLine: 'Aimake.cc · 로컬 퍼스트 멀티모달 제작 & LLM 위키 스튜디오 · All Rights Reserved',
    footerEcosystemHeading: '에코시스템',
    workdeckBridge: {
      badge: 'BUILDER ⇄ SELLER',
      text: '여러 AI 코딩 에이전트를 함께 돌린다면 WorkDeck으로 태스크 보드·Git Worktree 격리·정기 점검을 관리하고, 결과물은 Aimake Studio로 카드와 영상으로 발행하세요.',
      cta: 'WorkDeck 살펴보기',
      href: 'https://products.aimake.cc/workdeck/en.html',
    },
    makerSection: {
      eyebrow: 'COMPANION & MAKER',
      heading: '자매 제품 & 개발자',
      workdeckBadge: 'COMPANION · BUILDER HUB',
      workdeckTitle: 'WorkDeck',
      workdeckDesc: '로컬 퍼스트 멀티 에이전트 작업 허브. Claude Code·Codex·Gemini의 태스크 할당, Git Worktree 격리, 정기 스케줄을 투명한 보드에서 통합 운영합니다.',
      workdeckTags: ['태스크 보드', 'Git Worktree', '정기 점검'],
      workdeckCta: 'WorkDeck 살펴보기',
      workdeckHref: 'https://products.aimake.cc/workdeck/en.html',
      authorBadge: 'MADE BY',
      authorName: 'Chico Gong',
      authorRole: '실시간 음성 & AI 시스템 엔지니어 · 인디 프로덕트 빌더',
      authorBio: '음성 AI, 에이전트 엔지니어링, 로컬 퍼스트 크리에이터 도구를 중심으로 Aimake 생태계 제품을 만들고 있습니다.',
      authorLinks: [
        { label: '개인 홈페이지', href: 'https://chico.aimake.cc/' },
        { label: '기술 블로그', href: 'https://blog.aimake.cc/' },
        { label: '도해 Agent 시스템', href: 'https://books.aimake.cc/' },
        { label: '전체 제품', href: 'https://products.aimake.cc/' },
      ],
    },
    tplCtaRemix: '템플릿 사용 →',
    tplCtaDetail: '상세보기',
    tplCtaDesktop: 'Aimake 데스크톱에서 열기',
    detailCtaPlayground: '온라인 스튜디오에서 제작 →',
    detailCtaDesktop: 'Aimake 데스크톱에서 열기',
    tplExpandAll: '전체 {total}개 디자인 보기 ({rem}개 더보기)',
    tplCollapse: '템플릿 접기 (추천 {count}개 유지)',
    ecosystemCards: [
      {
        badge: 'WEB STUDIO · aimake.cc',
        title: 'Aimake Web Studio · 온라인 스튜디오',
        desc: '설치 불필요, 브라우저에서 실행되는 샌드박스. 38가지 디자인 템플릿, 실시간 파라메트릭 스테이지, 원클릭 내보내기 지원.',
        cta: '온라인 스튜디오 열기 →',
        href: '/playground/',
      },
      {
        badge: 'CORE ENGINE · aimake-studio',
        title: 'Aimake Engine · 결정론적 조판 엔진',
        desc: '헤드리스 멀티모달 렌더링 코어 및 CLI 컴파일러. 로컬 완결형 컴파일, 다중 포맷 출력, 플랫폼별 게시 파일 내보내기를 지원합니다.',
        cta: 'Engine 소스코드 보기 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
      {
        badge: 'AGENT PROTOCOLS · ACP & MCP',
        title: 'Aimake Agent Protocols · 에이전트 프로토콜 스택',
        desc: '외부 AI가 로컬 Model Context Protocol(MCP)로 위키를 읽고 결과물을 내보냅니다. Agent Client Protocol(ACP) 어댑터는 실험 단계입니다.',
        cta: '에이전트 프로토콜 규격 보기 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
    ],
  },
};
