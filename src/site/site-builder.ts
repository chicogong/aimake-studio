import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DeckDocument, SupportedLocale, TemplateManifest } from '../schema/types.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import { listMarketplaceCatalog, marketplaceTemplateSearchText, type MarketplaceTemplateEntry, type TemplatePack } from '../marketplace/index.js';
import { buildWebPlaygroundHtml, extractTemplatePaletteFromCss } from './playground-builder.js';
import { buildFeaturedWorks, featuredWorkPagePath, featuredWorkUrl, type FeaturedNewsWork } from './featured-works.js';
import { journalDownloadPath, writeJournalDownload } from './workspace-download.js';
import { writeFeaturedWorkPage } from './work-page.js';
import { newsExpiresAt, recentNews } from '../samples/catalog.js';

export const paletteCache = new Map<string, { bg: string; surface: string; ink: string; accent: string }>();
export function getTemplatePalette(tplId: string): { bg: string; surface: string; ink: string; accent: string } {
  const cached = paletteCache.get(tplId);
  if (cached) return cached;
  let css = '';
  try {
    const html = fsSync.readFileSync(path.join(PACKAGE_ROOT, 'templates', tplId, 'template.html'), 'utf8');
    const m = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    if (m) css = m[1];
  } catch {
    css = '';
  }
  const pal = extractTemplatePaletteFromCss(css);
  paletteCache.set(tplId, pal);
  return pal;
}

export function stripDecorEmoji(text: string): string {
  return text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim();
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findPackageRoot(): string {
  let cur = __dirname;
  for (let i = 0; i < 5; i++) {
    if (fsSync.existsSync(path.join(cur, 'templates')) && fsSync.existsSync(path.join(cur, 'package.json'))) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  const cwd = process.cwd();
  if (fsSync.existsSync(path.join(cwd, 'templates')) && fsSync.existsSync(path.join(cwd, 'package.json'))) {
    return cwd;
  }
  return path.resolve(__dirname, '..', '..');
}

const PACKAGE_ROOT = findPackageRoot();

type SiteLang = 'zh' | 'en' | 'ja' | 'ko';

const languages: Record<SiteLang, string> = { zh: '简体中文', en: 'English', ja: '日本語', ko: '한국어' };
const categoryNames: Record<MarketplaceTemplateEntry['category'], Record<SiteLang, string>> = {
  xiaohongshu: { zh: '小红书', en: 'RedNote', ja: '小紅書', ko: '샤오홍슈' },
  presentation: { zh: '演示文稿', en: 'Presentations', ja: 'プレゼンテーション', ko: '프레젠테이션' },
  wechat: { zh: '微信公众号', en: 'WeChat', ja: 'WeChat', ko: '위챗' },
  linkedin: { zh: 'LinkedIn', en: 'LinkedIn', ja: 'LinkedIn', ko: 'LinkedIn' },
  'short-video': { zh: '短视频', en: 'Short videos', ja: 'ショート動画', ko: '숏폼 영상' },
  zukai: { zh: '图解', en: 'Visual explainers', ja: '図解', ko: '도해' },
  cardnews: { zh: '新闻卡片', en: 'News cards', ja: 'ニュースカード', ko: '카드뉴스' },
  education: { zh: '教学', en: 'Education', ja: '教育', ko: '교육' },
};

const MACOS_RELEASE_URL = 'https://github.com/chicogong/aimake-studio/releases/latest';
const MEDIA_CDN_BASE = 'https://media.aimake.cc';

const GSC_VERIFICATION = {
  google: 'uJ83um8k9_iom9DdkHRY_hTQwZE2QDjupfhvXQTyHGE',
  yandex: 'd12a2b1924f54936',
  baidu: 'codeva-dNFmwA2bNN',
  bing: 'B543FF67D291AA27F8D470ADEA45F876',
} as const;

interface BentoItem {
  stage: string;
  title: string;
  desc: string;
  tag: string;
  badge: string;
  type: 'wide' | 'tall' | 'normal';
  details: string[];
  illustration?: string;
}

interface TerminalScenario {
  id: string;
  label: string;
  cmd: string;
  desc: string;
  output: string;
}

interface LangCopy {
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
}

const terminalExamples = {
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

const UI_COPY: Record<SiteLang, LangCopy> = {
  zh: {
    htmlLang: 'zh-CN',
    deckLocale: 'zh-CN',
    siteTitle: 'Aimake Studio 爱创工坊 · 本地 Markdown 编译 PPT、图文与短视频',
    seoDescription: '本地优先的多模态内容创作工坊与 LLM Wiki 工作台。写一份 Markdown 原稿（.deck.md），直接编译输出 3x 小红书图文、公众号纯内联 HTML、可编辑 PPTX 与 60fps 旁白短视频，内置 36 套设计模板与 MCP 协议支持。',
    navPlayground: '在线工坊',
    navWorks: '精选作品',
    navRadar: '灵感雷达',
    navTemplates: '设计模板',
    navCli: '本地 AI',

    heroTitleMain: '尽管想象，',
    heroTitleAccent: '自由创作',
    heroSub: [
      '从构思到交付，在一个工坊完成。',
      'AI 协助起稿、自动排版，做成图文、演示或短视频。',
    ],
    primaryCta: '开始创作',
    downloadCta: '下载 macOS 预览版 (v2.1.2 · Apple Silicon)',
    language: '语言',
    resources: '资源',
    searchTemplates: '搜索模板',
    allTemplates: '全部',
    noTemplates: '没有找到匹配的模板。试试其他关键词或分类。',
    cliCopyNotice: '已复制终端命令至剪贴板',
    heroSample: {
      title: '27B 只占 5.9 GB？',
      details: '4 张 3:4 社交卡片',
      action: '用这个样例试做',
      coverAlt: '科技图文封面，钴蓝色叠层玻璃表现模型压缩，标题为「27B 只占 5.9 GB？」',
      checklistAlt: '评测卡，以发布方 SWE-bench Verified 结果比较三种模型',
    },
    flywheelHeading: '四步工作流 · 从本地素材到多端成品',
    flywheelSub:
      '不用在排版软件和格式转换里来回折腾，原稿与成品全部留在本机目录。',
    bentoItems: [
      {
        stage: 'STAGE 01 · 本地素材摄入',
        title: 'X 推文、微信长文、表格与音视频字幕，直接转成纯净 Markdown',
        desc: '支持零凭证提取 X (Twitter) 推文与互动指标、清洗微信公众号防盗链文章、解析 CSV/Excel 表格提炼 Bento 卡片指标，以及聚类带时间戳的音视频字幕，原汁原味留存事实论据至 sources/。',
        tag: 'UNIVERSAL INTAKE',
        badge: '0 凭证 · 格式全保真',
        type: 'wide',
        illustration: '/brand/illustrations/feature-visual-layout.svg',
        details: [
          'X (Twitter) 零凭证指标提取',
          '微信 / 知乎 / 网页深度清洗',
          'CSV 表格提取 Bento 卡片指标',
          '音视频字幕 (VTT/SRT) 智能聚类',
        ],
      },
      {
        stage: 'STAGE 02 · 知识复利',
        title: '把资料、简报和创作风格留在工作区',
        desc: '把出处存入 Markdown 知识库。外部 AI 可通过 CLI 或 MCP 按任务读取相关页面，再带着原文链接继续创作。',
        tag: 'WIKI COMPLIANCE',
        badge: '知识按需读取',
        type: 'tall',
        illustration: '/brand/illustrations/feature-ai-copilot.svg',
        details: ['index.md <= 3,000 Tokens 预算', '概念卡与实体关系图谱', '严格标注事实来源坐标 cite'],
      },
      {
        stage: 'STAGE 03 · 确定性编译',
        title: '写一份 .deck.md，同步导出五种原生格式',
        desc: '减少重复搬运排版：PPTX 导出为原生可双击编辑的微软 OOXML 文本框，公众号导出为无外部样式依赖的纯内联 HTML，视频按逐帧时间戳对齐语音与字幕。',
        tag: 'PARAMETRIC COMPILER',
        badge: '1 原稿 · 5 原生介质',
        type: 'wide',
        illustration: '/brand/illustrations/feature-one-source-many-formats.svg',
        details: [
          '3x 高清小红书社交套图',
          '公众号 100% 内联富文本',
          '微软 Office 双击可编辑 PPTX',
          '60fps H.264 逐帧语音视频',
        ],
      },
      {
        stage: 'STAGE 04 · 发布准备',
        title: '为各个平台准备可发布的稿件',
        desc: '一次生成公众号 HTML、小红书文案以及知乎、掘金 Markdown。在平台编辑器里检查排版，确认后发布。',
        tag: 'PLATFORM DELIVERY',
        badge: '多端协同',
        type: 'normal',
        details: ['微信公众号 HTML', '小红书文案', '知乎 / 掘金 Markdown'],
      },
      {
        stage: '本地工作区',
        title: '作品和知识库存放在电脑上',
        desc: '编辑与排版在本机完成。可以接本机模型，也可以用选定的云模型处理当前请求中的材料。',
        tag: 'LOCAL WORKSPACE',
        badge: '本地优先',
        type: 'normal',
        details: ['本机保存原稿与素材', '离线排版与编译', '可选 Ollama / LM Studio'],
      },
    ],
    cliCopyButton: '复制命令',
    cliCopyFallback: '请选中命令手动复制。',
    terminalHeading: '用终端或 AI 助手创作',
    terminalSub: '安装 Aimake CLI 后，在同一个目录里依次运行下面的命令。每一步都使用同一份科技图刊。',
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
        title: '36 套预置模板 · 直接套用 · 原生桌面端',
        desc: '内置 36 套中英日韩系统模板与 7 套版本化行业模板包，看到任意成品可直接套用到自己的 .deck.md，并配合 macOS 客户端与 16+ AI 宿主使用。',
      },
    ],
    galleryHeading: '模板市场 · 36 套系统预置模板与 7 套行业包',
    gallerySub: '按语种、平台与视觉风格实时筛选，支持版本化安装与直接套用同款版式',
    familyHeading: 'Aimake 技术架构与工具链',
    familySub: '本地优先的内容创作工作台、无头渲染引擎与 Agent 协议栈',
    designerLabel: '设计维护',
    specLabel: '画布规格与导出介质',
    deliverablesLabel: '支持原生导出',
    footerLine: 'Aimake 爱创 · 本地优先的创作工作台',
    tplCtaRemix: '在线做同款 →',
    tplCtaDetail: '详情',
    tplCtaDesktop: '在 Aimake 桌面端打开做同款',
    detailCtaPlayground: '在在线工坊做同款 →',
    detailCtaDesktop: '在 Aimake 桌面端打开',
    tplExpandAll: '展开全部 {total} 套设计系统 (剩余 {rem} 套)',
    tplCollapse: '收起部分设计系统 (保留精选 {count} 套)',
    ecosystemCards: [
      {
        badge: 'WEB STUDIO · aimake.cc',
        title: 'Aimake Web Studio · 在线工坊',
        desc: '零安装、纯前端沙盒运行。内置 36 套设计模板、实时参数化排版舞台与四语种排版清洗器，打开浏览器即可导出成品或套用模板。',
        cta: '打开在线工坊 →',
        href: '/playground/',
      },
      {
        badge: 'CORE ENGINE · aimake-studio',
        title: 'Aimake Engine · 确定性排版内核',
        desc: '底层无头多模态渲染内核与 CLI 编译器。支持纯本地端到端编译、多介质直出、工作区 Wiki 和本地多平台交付包。',
        cta: '浏览 Engine 源码 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
      {
        badge: 'AGENT PROTOCOLS · ACP & MCP',
        title: 'Aimake Agent Protocols · 智能体协议栈',
        desc: '外部 AI 通过本机 Model Context Protocol (MCP) 读取知识和调用导出。Agent Client Protocol (ACP) 提供实验性 IDE 会话接入。',
        cta: '探索 Agent 协议规范 ↗',
        href: 'https://github.com/chicogong/aimake-studio',
        isExternal: true,
      },
    ],
  },
  en: {
    htmlLang: 'en',
    deckLocale: 'en',
    siteTitle: 'Aimake Studio · Local-First Markdown to PPTX, Social Cards & Short Video',
    seoDescription: 'MIT-licensed, local-first multimodal studio and LLM Wiki workspace. Write one Markdown deck (.deck.md) and compile natively to 3x social cards, inline newsletter HTML, editable OOXML PPTX, vector PDF, and 60fps narrated MP4 with 36 design templates and MCP.',
    navPlayground: 'Web Playground',
    navWorks: 'Selected work',
    navRadar: 'Trend Radar',
    navTemplates: 'Templates',
    navCli: 'Local AI',

    heroTitleMain: 'Imagine freely.',
    heroTitleAccent: 'Make it real.',
    heroSub: [
      'From first idea to finished work, all in one studio.',
      'Draft with AI and use automatic layouts to create social cards, presentations, or short videos.',
    ],
    primaryCta: 'Start creating',
    downloadCta: 'Download macOS preview (v2.1.2 · Apple Silicon)',
    language: 'Language',
    resources: 'Resources',
    searchTemplates: 'Search templates',
    allTemplates: 'All',
    noTemplates: 'No matching templates. Try another keyword or category.',
    cliCopyNotice: 'Command copied to clipboard',
    heroSample: {
      title: 'Can a 27B model fit in 5.9 GB?',
      details: 'Four 3:4 social cards',
      action: 'Try this sample',
      coverAlt: 'Chinese-language cover with blue layered glass illustrating model compression',
      checklistAlt: 'Chinese-language benchmark card comparing three models',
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
    cliCopyFallback: 'Select the command and copy it manually.',
    terminalHeading: 'Create with the CLI or an AI assistant',
    terminalSub: 'After installing the Aimake CLI, run these commands in order from the same directory. Each step uses the same technology journal.',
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
        title: '36 Preset Styles + One-Click Remix',
        desc: 'Browse 36 built-in presets & 7 versioned packs, clone any winning deck style onto your .deck.md in one click, and run inside Aimake Desktop or 16+ AI hosts.',
      },
    ],
    galleryHeading: 'Template Marketplace · 36 Built-in Design Systems & 7 Packs',
    gallerySub: 'Filter by market, aspect ratio, or visual style — install versioned packs or launch One-Click Remix',
    familyHeading: 'Aimake Technical Architecture & Toolchain',
    familySub: 'Local-first visual studio, interactive CLI, headless media runtime, and native IDE agent protocols',
    designerLabel: 'Crafted by',
    specLabel: 'Canvas & Output Specs',
    deliverablesLabel: 'Native Deliverables',
    footerLine: 'Aimake.cc · Local-First Multimodal Creator & LLM Wiki Studio · All Rights Reserved',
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
        desc: 'Zero installation, client-side sandbox. 36 built-in design templates, real-time parametric stage, multi-language anti-slop refiner, and one-click export.',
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
    seoDescription: 'ローカルファーストのマルチモーダル制作スタジオ＆LLM Wiki ワークスペース。1つの Markdown 原稿（.deck.md）から高解像度 SNS 図解、インライン記事 HTML、編集可能な PPTX、60fps 動画を一括生成。36種のテンプレートと MCP 連携に対応。',
    navPlayground: 'Web プレイグラウンド',
    navWorks: '作品',
    navRadar: 'トレンドレーダー',
    navTemplates: 'テンプレート',
    navCli: 'ローカル AI',

    heroTitleMain: '自由に想像して、',
    heroTitleAccent: '作品にしよう',
    heroSub: [
      '構想から完成まで、ひとつの工房で。',
      'AIで下書きを作り、自動レイアウトでSNSカード、スライド、短い動画に仕上げます。',
    ],
    primaryCta: '制作を始める',
    downloadCta: 'macOS プレビュー版 (v2.1.2 · Apple Silicon)',
    language: '言語',
    resources: 'リソース',
    searchTemplates: 'テンプレートを検索',
    allTemplates: 'すべて',
    noTemplates: '該当するテンプレートがありません。検索語またはカテゴリーを変更してください。',
    cliCopyNotice: 'コマンドをクリップボードにコピーしました',
    heroSample: {
      title: '27Bモデルが5.9 GBに収まる？',
      details: '3:4のSNSカード4枚',
      action: 'このサンプルで試す',
      coverAlt: '青い積層ガラスでモデル圧縮を表現した中国語の表紙',
      checklistAlt: '3モデルのベンチマークを比較する中国語カード',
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
    cliCopyFallback: 'コマンドを選択してコピーしてください。',
    terminalHeading: 'CLI や AI ツールで制作する',
    terminalSub: 'Aimake CLI のインストール後、同じディレクトリで順に実行してください。すべて同じ技術誌を使います。',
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
    galleryHeading: '36種類の多言語パラメトリック・テンプレート',
    gallerySub: 'X（旧Twitter）図解、LinkedInスライド、経営報告PPTX、ショート動画まで網羅',
    familyHeading: 'Aimake 技術アーキテクチャ & ツールチェーン',
    familySub: 'ローカルファーストのビジュアルスタジオ、ヘッドレスメディアエンジン、ネイティブAgentプロトコル群',
    designerLabel: 'デザイン',
    specLabel: 'キャンバス仕様',
    deliverablesLabel: '対応出力フォーマット',
    footerLine: 'Aimake.cc · ローカルファースト・マルチモーダル制作スタジオ · All Rights Reserved',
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
        desc: 'インストール不要、ブラウザ完結のセキュアサンドボックス。36種のデザインテンプレート、リアルタイム組版ステージ、ワンクリック出力に対応。',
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
    seoDescription: '로컬 퍼스트 멀티모달 제작 스튜디오 & LLM 위키 워크스페이스. 하나의 마크다운 원고(.deck.md)로 3x 카드뉴스, 인라인 뉴스레터 HTML, 편집 가능한 PPTX, 60fps 내레이션 영상을 한 번에 컴파일하며 36가지 템플릿과 MCP를 지원합니다.',
    navPlayground: '웹 플레이그라운드',
    navWorks: '작품',
    navRadar: '트렌드 레이더',
    navTemplates: '템플릿',
    navCli: '로컬 AI',

    heroTitleMain: '자유롭게 상상하고,',
    heroTitleAccent: '작품으로',
    heroSub: [
      '아이디어부터 완성까지 한곳에서.',
      'AI로 초안을 만들고 자동 레이아웃으로 소셜 카드, 프레젠테이션, 짧은 영상을 완성하세요.',
    ],
    primaryCta: '창작 시작하기',
    downloadCta: 'macOS 프리뷰 다운로드 (v2.1.2 · Apple Silicon)',
    language: '언어',
    resources: '리소스',
    searchTemplates: '템플릿 검색',
    allTemplates: '전체',
    noTemplates: '일치하는 템플릿이 없습니다. 검색어나 카테고리를 바꿔 보세요.',
    cliCopyNotice: '명령어가 클립보드에 복사되었습니다',
    heroSample: {
      title: '27B 모델이 5.9 GB에 들어갈까?',
      details: '3:4 소셜 카드 4장',
      action: '이 예제로 시작하기',
      coverAlt: '파란 적층 유리로 모델 압축을 표현한 중국어 표지',
      checklistAlt: '세 모델의 벤치마크를 비교하는 중국어 카드',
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
    cliCopyFallback: '명령어를 선택해 직접 복사하세요.',
    terminalHeading: 'CLI 또는 AI 도구로 창작하기',
    terminalSub: 'Aimake CLI를 설치한 후 같은 디렉터리에서 순서대로 실행하세요. 모든 단계에서 같은 과학기술 잡지를 사용합니다.',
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
    galleryHeading: '36가지 파라미터 디자인 템플릿 시스템',
    gallerySub: '인스타그램 카드뉴스, 링크드인 캐러셀, 임원 보고용 PPTX, 숏폼 릴스 완벽 대응',
    familyHeading: 'Aimake 기술 아키텍처 & 툴체인',
    familySub: '로컬 퍼스트 비주얼 스튜디오, 헤드리스 미디어 런타임 및 네이티브 Agent 프로토콜',
    designerLabel: '디자인',
    specLabel: '캔버스 규격',
    deliverablesLabel: '네이티브 출력 포맷',
    footerLine: 'Aimake.cc · 로컬 퍼스트 멀티모달 제작 & LLM 위키 스튜디오 · All Rights Reserved',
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
        desc: '설치 불필요, 브라우저에서 실행되는 샌드박스. 36가지 디자인 템플릿, 실시간 파라메트릭 스테이지, 원클릭 내보내기 지원.',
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

function createSampleDeckForTemplate(tpl: TemplateManifest, lang: SiteLang): DeckDocument {
  const locale = UI_COPY[lang].deckLocale;
  const titles: Record<SiteLang, [string, string]> = {
    zh: ['为什么把 LLM Wiki 留在本机更利于长期复用', '一套原稿同时导出五种常用格式'],
    en: ['Why Local-First LLM Wikis Compound Over Time', 'One Parametric Deck, Five Native Deliverables'],
    ja: ['ローカル LLM Wiki が個人の発信力を複利で伸ばす理由', '1つの原稿から図解・スライド・動画を同時出力'],
    ko: ['로컬 퍼스트 LLM 위키가 크리에이터의 무기가 되는 이유', '하나의 원고로 카드뉴스·PPTX·영상 동시 완성'],
  };

  const bulletsByLang: Record<SiteLang, string[]> = {
    zh: [
      '自动摄入网页、飞书周报与 Office 文档，索引严控 <= 3,000 tokens',
      '四语种排版清洗器 + 个人常用句式风格配置',
      '直接导出 3x 高清套图、公众号纯内联 HTML、矢量 PDF、可编辑 PPTX 与 60fps MP4',
    ],
    en: [
      'Ingest URLs, Office docs, and live feeds into raw/ & wiki/',
      'Apply 4-locale Humanizer & personal Style DNA fingerprint',
      'Export Retina PNG, inline HTML, vector PDF, editable PPTX & 60fps MP4',
    ],
    ja: [
      'URL・Office文書をローカルMarkdown知識庫へ自動構造化',
      '厳格な日本語禁則処理と個人文体DNAで不自然なAI表現を排除',
      '高解像度PNG・記事HTML・PDF・編集可能PPTX・60fps動画を一括生成',
    ],
    ko: [
      '웹 문서와 오피스 파일을 로컬 마크다운 위키로 자동 구조화',
      '4개 국어 상투어 정돈 및 Pretendard 어절 단위 줄바꿈 완벽 적용',
      '고해상도 PNG·인라인 HTML·벡터 PDF·편집형 PPTX·60fps 영상 동시 출력',
    ],
  };

  return {
    frontmatter: {
      title: titles[lang][0],
      template: tpl.id,
      locale,
      aspect: tpl.aspect,
      author: tpl.contributor.name,
      handle: tpl.contributor.handle || '@aimake',
      watermark: true,
      fps: 30,
      secondsPerSlide: 3,
      tags: tpl.tags,
    },
    slides: [
      {
        index: 0,
        id: 'sample-cover',
        layout: 'metrics',
        eyebrow: tpl.category.toUpperCase(),
        title: titles[lang][0],
        subtitle: tpl.description[lang],
        bullets: [],
        bodyParagraphs: [],
        metrics: [
          { label: 'Token 压缩', value: '95%', delta: 'index.md <= 3000t' },
          { label: '端侧隐私', value: '100%', delta: '0 KB 云端上传' },
          { label: '编译延迟', value: '< 80ms', delta: '多端原生直出' },
        ],
        cite: 'wiki/index.md#L1',
      },
      {
        index: 1,
        id: 'sample-points',
        layout: 'bullets',
        eyebrow: 'DELIVERABLES',
        title: titles[lang][1],
        bullets: bulletsByLang[lang],
        bodyParagraphs: [],
        metrics: [],
        cite: 'wiki/architecture.md#L18',
      },
      {
        index: 2,
        id: 'sample-quote',
        layout: 'quote',
        eyebrow: 'STYLE DNA & TYPOGRAPHY',
        title:
          lang === 'zh'
            ? '在内容过载的当下，清晰的排版与真实判断更稀缺'
            : lang === 'ja'
            ? 'AIの定型句があふれる時代に、真のタイポグラフィと美意識こそが最強の差別化'
            : lang === 'ko'
            ? 'AI 상투어가 넘쳐나는 시대, 진짜 타이포그래피와 고유 문체가 유일한 차별점'
            : 'In the age of AI noise, authentic taste and deterministic typography are the moat',
        quote: {
          text:
            lang === 'zh'
              ? '“写一份纯文本 Markdown 原稿，同步直出小红书 3:4 社交图文、微信公众号 100% 内联富文本、微软原生双击可编辑 PPTX 与 60fps 动态视频。”'
              : lang === 'ja'
              ? '「1つのMarkdown原稿から、X図解・インライン記事・編集可能PPTX・フレーム同期動画を同時出力。」'
              : lang === 'ko'
              ? '「하나의 마크다운 원고로 카드뉴스, 뉴스레터 HTML, 편집형 PPTX, 60fps 영상을 완벽 컴파일.」'
              : '"Author one plain-Markdown storyboard and output 3x Retina social cards, inline newsletter HTML, editable PPTX and 60fps MP4."',
          author: '@aimake-creator',
        },
        bullets: [],
        bodyParagraphs: [],
        metrics: [],
        cite: 'wiki/manifesto.md#L42',
      },
    ],
  };
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function verificationMetaTags(): string {
  return [
    `<meta name="google-site-verification" content="${GSC_VERIFICATION.google}" />`,
    `<meta name="yandex-verification" content="${GSC_VERIFICATION.yandex}" />`,
    `<meta name="baidu-site-verification" content="${GSC_VERIFICATION.baidu}" />`,
    `<meta name="msvalidate.01" content="${GSC_VERIFICATION.bing}" />`,
    `<meta name="color-scheme" content="dark light" />`,
    `<link rel="icon" href="/brand/icons/favicon.ico" sizes="any" />`,
    `<link rel="icon" href="/brand/icons/icon-192.png" sizes="192x192" type="image/png" />`,
    `<link rel="icon" href="/brand/icon-192.png" sizes="192x192" type="image/png" />`,
    `<link rel="apple-touch-icon" href="/brand/icons/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/brand/icons/site.webmanifest" />`,
    `<meta property="og:image" content="https://aimake.cc/brand/social/og-cover-1200x630.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="https://aimake.cc/brand/social/og-cover-1200x630.png" />`,
    `<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>`,
    `<script defer src="/_vercel/insights/script.js"></script>`,
  ].join('\n  ');
}

function sharedSiteCss(): string {
  return `
    :root {
      /* ==========================================================================
         1. Brand & Core Accent Tokens (Calm Studio Apple / Linear Hierarchy)
         ========================================================================== */
      --am-blue: #0071e3;
      --am-blue-hover: #0077ed;
      --am-blue-active: #0062c4;
      --am-blue-glow: rgba(0, 113, 227, 0.25);
      --am-blue-soft: rgba(0, 113, 227, 0.08);
      --am-blue-hairline: rgba(0, 113, 227, 0.35);

      --am-emerald: #10b981;
      --am-emerald-soft: rgba(16, 185, 129, 0.12);
      --am-amber: #f59e0b;
      --am-amber-soft: rgba(245, 158, 11, 0.12);
      --am-coral: #f43f5e;
      --am-yellow: #f59e0b;
      --am-sky: #38bdf8;
      --indigo: #2563eb;
      --violet: #0284c7;
      --amber: #f59e0b;
      --emerald: #10b981;
      --rose: #f43f5e;
      --code-ink: #93c5fd;

      /* ==========================================================================
         2. Typography & Micro-Features (Geist & Apple Aligned)
         ========================================================================== */
      --sans: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text',
                   'Inter', 'PingFang SC', 'Hiragino Sans', 'Pretendard', sans-serif;
      --mono: 'JetBrains Mono', 'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

      --font-sans: var(--sans);
      --font-mono: var(--mono);

      /* High-End OpenType Flags */
      --font-features-base: "cv02", "cv03", "cv04", "cv11", "ss01";
      --font-features-numbers: "tnum", "cv02", "cv03", "cv04", "cv11";

      --tracking-tighter: -0.035em;
      --tracking-tight: -0.02em;
      --tracking-normal: 0em;
      --tracking-wide: 0.04em;

      /* ==========================================================================
         3. Hairline Borders & Inset Lighting (Linear Micro-Refraction)
         ========================================================================== */
      --hairline-dark: 1px solid rgba(255, 255, 255, 0.08);
      --hairline-dark-strong: 1px solid rgba(255, 255, 255, 0.14);
      --hairline-dark-hover: 1px solid rgba(255, 255, 255, 0.22);
      --hairline-accent: 1px solid rgba(0, 113, 227, 0.40);

      --inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06);
      --inset-highlight-strong: inset 0 1px 0 rgba(255, 255, 255, 0.12);
      --inset-highlight-button: inset 0 1px 0 rgba(255, 255, 255, 0.20), inset 0 -1px 0 rgba(0, 0, 0, 0.20);

      /* ==========================================================================
         4. Physics Spring & Micro-Interactions (Raycast 240ms Damping)
         ========================================================================== */
      --ease-spring: cubic-bezier(0.16, 1, 0.3, 1);
      --ease-spring-snappy: cubic-bezier(0.2, 0.9, 0.2, 1);
      --duration-fast: 140ms;
      --duration-normal: 240ms;
      --duration-smooth: 320ms;

      --press-scale: scale(0.975);

      /* ==========================================================================
         5. Deep Obsidian Grayscale (Dark Mode / Showcase / Optical Darkroom)
         ========================================================================== */
      --bg-obsidian-deep: #07080c;       /* Stage & page canvas base */
      --bg-obsidian-surface: #0e1017;    /* Topbar, sidebar, secondary cards */
      --bg-obsidian-elevated: #151821;   /* Flyout drawers, modals, floating pills */
      --bg-obsidian-subtle: #1c202c;     /* Active pill, hover states */

      --bg: #07080c;
      --bg-alt: #0e1017;
      --surface: rgba(14, 16, 23, 0.76);
      --surface-elevated: rgba(21, 24, 33, 0.88);
      --border: rgba(255, 255, 255, 0.08);
      --border-strong: rgba(255, 255, 255, 0.14);
      --border-hover: rgba(255, 255, 255, 0.22);
      --cobalt: var(--am-blue);
      --cobalt-glow: var(--am-blue-glow);

      --ink: #f4f5f8;
      --muted: #9da1b2;
      --dim: #65697b;

      --pill-bg: rgba(0, 113, 227, 0.10);
      --pill-ink: #38bdf8;
      --pill-border: rgba(0, 113, 227, 0.28);

      --shadow-obsidian-card: 0 16px 36px -8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      --shadow-obsidian-hover: 0 24px 48px -10px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(0, 113, 227, 0.25) inset;
      --shadow-obsidian-dock: 0 16px 40px -6px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1);
      --shadow-stage: 0 24px 64px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }

    [data-theme="light"] {
      --bg-obsidian-deep: #eceae4;       /* Warm architectural paper */
      --bg-obsidian-surface: #f5f4ef;    /* Vellum panel background */
      --bg-obsidian-elevated: #ffffff;   /* Pure white card surface */
      --bg-obsidian-subtle: #e3e1da;     /* Subtle divider / hover */

      --bg: #eceae4;
      --bg-alt: #f5f4ef;
      --surface: rgba(255, 255, 255, 0.92);
      --surface-elevated: #ffffff;

      --hairline-dark: 1px solid rgba(20, 20, 19, 0.08);
      --hairline-dark-strong: 1px solid rgba(20, 20, 19, 0.15);
      --hairline-dark-hover: 1px solid rgba(20, 20, 19, 0.26);

      --inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.85);
      --inset-highlight-strong: inset 0 1px 0 #ffffff;

      --border: rgba(20, 20, 19, 0.08);
      --border-strong: rgba(20, 20, 19, 0.15);
      --border-hover: rgba(0, 113, 227, 0.45);

      --ink: #141413;
      --muted: #57554f;
      --dim: #8c887f;

      --cobalt: #0071e3;
      --cobalt-glow: rgba(0, 113, 227, 0.2);
      --code-ink: #0284c7;

      --pill-bg: #eff6ff;
      --pill-ink: #0284c7;
      --pill-border: #bfdbfe;

      --shadow-obsidian-card: 0 8px 24px -4px rgba(20, 20, 19, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      --shadow-obsidian-hover: 0 16px 36px -6px rgba(20, 20, 19, 0.12), 0 0 0 1px rgba(0, 113, 227, 0.2) inset;
      --shadow-stage: 0 20px 48px rgba(20, 20, 19, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8);
    }

    /* Light mode specific element styling */
    [data-theme="light"] body {
      background-color: var(--bg);
      background-image:
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(0, 113, 227, 0.03), transparent 70%),
        radial-gradient(circle 600px at 90% 20%, rgba(20, 20, 19, 0.03), transparent 60%);
      color: var(--ink);
    }
    [data-theme="light"] nav.topbar {
      background: rgba(247, 245, 240, 0.88);
      border-bottom-color: var(--border);
    }
    [data-theme="light"] .btn-secondary {
      background: #ffffff;
      color: #141413;
      border-color: var(--border-strong);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05), var(--inset-highlight);
    }
    [data-theme="light"] .btn-secondary:hover {
      background: #fdfdfc;
      border-color: var(--cobalt);
    }
    [data-theme="light"] .bento-card,
    [data-theme="light"] .feature-card,
    [data-theme="light"] .pillar-card,
    [data-theme="light"] .scenario-box,
    [data-theme="light"] .preset-card {
      background: #ffffff;
      box-shadow: var(--shadow-obsidian-card);
      border-color: var(--border);
    }
    [data-theme="light"] .bento-detail-item {
      color: #334155;
    }
    [data-theme="light"] .bento-art {
      background: #eceae4;
    }
    [data-theme="light"] .nav-pill-highlight {
      color: #0071e3 !important;
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    [data-theme="light"] .nav-pill-highlight:hover {
      background: #0071e3;
      border-color: #0071e3;
      color: #ffffff !important;
    }
    [data-theme="light"] .mobile-nav-pill-highlight {
      color: #0071e3 !important;
      background: #eff6ff;
      border-color: #bfdbfe;
    }
    [data-theme="light"] .tpl-card,
    [data-theme="light"] .family-card,
    [data-theme="light"] .info-panel {
      background: #ffffff;
      border-color: var(--border);
      box-shadow: var(--shadow-obsidian-card);
    }
    [data-theme="light"] .family-badge,
    [data-theme="light"] .radar-method-badge,
    [data-theme="light"] .flywheel-vault-pill {
      background: #ecfdf5;
      color: #047857;
      border-color: #a7f3d0;
    }
    [data-theme="light"] .stage-foot-badge { color: #047857; }
    [data-theme="light"] .fmt-tag {
      background: #f5f4ef;
      border-color: rgba(20, 20, 19, 0.1);
      color: #334155;
    }
    [data-theme="light"] .fmt-tag-family {
      background: #fffbeb;
      color: #b45309;
      border-color: #fde68a;
    }
    [data-theme="light"] .aspect-16-9 { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    [data-theme="light"] .aspect-3-4 { background: #fffbeb; color: #b45309; border-color: #fde68a; }
    [data-theme="light"] .aspect-4-5 { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
    [data-theme="light"] .aspect-9-16 { background: #eff6ff; color: #0284c7; border-color: #bae6fd; }
    [data-theme="light"] .aspect-1-1 { background: #f0f9ff; color: #0369a1; border-color: #bae6fd; }
    [data-theme="light"] .aspect-flow { background: #fdf2f8; color: #be185d; border-color: #fbcfe8; }
    [data-theme="light"] .bento-badge {
      background: #eff6ff;
      color: #0284c7;
      border-color: #bae6fd;
    }
    [data-theme="light"] .radar-hotness {
      color: #b45309;
    }
    [data-theme="light"] .eyebrow {
      color: #b45309;
    }
    [data-theme="light"] footer {
      background: #f5f4ef;
      border-top-color: var(--border);
    }

    /* Dedicated Section Filter Chips (Dark & Light High Contrast) */
    .market-controls { display: grid; gap: 12px; margin-bottom: 22px; }
    #site-market-search {
      width: min(100%, 28rem); padding: 10px 14px; font: inherit; color: var(--ink);
      background: var(--surface); border: 1px solid var(--border-strong); border-radius: 8px;
    }
    #site-market-filters { display: flex; gap: 7px; flex-wrap: wrap; }
    #site-market-empty { color: var(--muted); }
    .filter-chip {
      background: var(--surface);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      color: var(--muted);
      font-size: 12.5px;
      font-weight: 500;
      padding: 6px 13px;
      border-radius: 999px;
      cursor: pointer;
      font-family: var(--sans);
      white-space: nowrap;
      transition: all var(--duration-fast) var(--ease-spring);
    }
    .filter-chip:hover {
      color: var(--ink);
      border-color: var(--hairline-dark-hover);
      background: var(--surface-elevated);
      transform: translateY(-1px);
    }
    .filter-chip[aria-pressed="true"] {
      background: #18181b;
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.28);
      font-weight: 600;
      box-shadow: var(--inset-highlight-button), 0 2px 8px rgba(0, 0, 0, 0.35);
    }
    [data-theme="light"] .filter-chip {
      background: #ffffff;
      color: #57554f;
      border-color: rgba(20, 20, 19, 0.12);
      box-shadow: var(--inset-highlight);
    }
    [data-theme="light"] .filter-chip:hover {
      color: #141413;
      border-color: rgba(20, 20, 19, 0.28);
    }
    [data-theme="light"] .filter-chip[aria-pressed="true"] {
      background: #141413;
      color: #ffffff;
      border-color: #141413;
      box-shadow: 0 2px 8px rgba(20, 20, 19, 0.18);
    }
    .is-collapsed-extra { display: none !important; }
    .section-expand-wrap {
      display: flex;
      justify-content: center;
      margin-top: 26px;
    }
    .btn-expand-more {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 22px;
      border-radius: 999px;
      background: var(--surface);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      color: var(--ink);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all var(--duration-fast) var(--ease-spring);
    }
    .btn-expand-more:hover {
      border-color: var(--hairline-dark-hover);
      color: var(--am-blue);
      transform: translateY(-1px);
    }
    * { box-sizing: border-box; }
    html {
      scroll-behavior: smooth;
      background-color: var(--bg-obsidian-deep);
      color-scheme: dark light;
    }
    html[data-theme="light"] {
      background-color: #eceae4;
    }
    body.is-loading * {
      transition: none !important;
      animation: none !important;
    }
    body {
      margin: 0;
      background-color: var(--bg);
      background-image:
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(105, 81, 255, 0.07), transparent 70%),
        radial-gradient(circle 600px at 90% 20%, rgba(59, 130, 246, 0.035), transparent 60%),
        radial-gradient(circle 500px at 10% 50%, rgba(16, 185, 129, 0.025), transparent 60%);
      color: var(--ink);
      font-family: var(--sans);
      font-feature-settings: var(--font-features-base);
      letter-spacing: var(--tracking-normal);
      line-height: 1.62;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      overflow-x: hidden;
    }
    a { color: inherit; text-decoration: none; }
    a:focus-visible, button:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }
    .container { max-width: 1240px; margin: 0 auto; padding: 0 24px; }

    /* Topbar - Obsidian & Vellum Glassmorphism */
    nav.topbar {
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      padding: 10px 0;
      background: rgba(14, 16, 23, 0.82);
      position: sticky;
      top: 0;
      z-index: 50;
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      box-shadow: 0 1px 0 rgba(255, 255, 255, 0.04);
      transition: background var(--duration-fast), border-color var(--duration-fast);
    }
    .nav-inner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: nowrap;
      min-width: 0;
    }
    .nav-brand-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .logo {
      font-weight: 700;
      font-size: 16.5px;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      letter-spacing: var(--tracking-tight);
      color: var(--ink);
      white-space: nowrap;
    }
    .logo-badge {
      display: none;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 20px;
      font-size: 13.5px;
      color: var(--muted);
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 1;
    }
    .nav-links a { transition: color var(--duration-fast); }
    .nav-links a:hover { color: var(--ink); }
    .nav-pill-highlight {
      color: #38bdf8 !important;
      background: rgba(0, 113, 227, 0.12);
      border: 1px solid rgba(0, 113, 227, 0.35);
      padding: 4px 12px;
      border-radius: 999px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring) !important;
    }
    .nav-pill-highlight:hover {
      background: rgba(0, 113, 227, 0.24);
      border-color: var(--am-blue);
      color: #fff !important;
      transform: translateY(-0.5px);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .nav-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 32px;
      padding: 0 14px;
      background: #18181b;
      color: #ffffff !important;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      text-decoration: none;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
      transition: all var(--duration-fast) var(--ease-spring);
      white-space: nowrap;
    }
    .nav-cta-btn:hover {
      background: #27272a;
      border-color: rgba(255, 255, 255, 0.32);
      transform: translateY(-1px);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
    }
    [data-theme="light"] .nav-cta-btn {
      background: #18181b;
      border-color: #18181b;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(24, 24, 27, 0.18);
    }
    [data-theme="light"] .nav-cta-btn:hover {
      background: #27272a;
      border-color: #27272a;
    }
    .theme-toggle-btn {
      background: var(--surface);
      border: var(--hairline-dark);
      color: var(--muted);
      border-radius: 8px;
      width: 32px;
      height: 32px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring);
      flex-shrink: 0;
    }
    .theme-toggle-btn:hover {
      border-color: var(--hairline-dark-hover);
      color: var(--ink);
      background: var(--surface-elevated);
      transform: translateY(-0.5px);
    }
    .theme-toggle-btn svg {
      transition: transform var(--duration-normal) var(--ease-spring);
    }
    .theme-toggle-btn:hover svg {
      transform: rotate(15deg);
    }
    .theme-toggle-btn .icon-moon { display: none; }
    .theme-toggle-btn .icon-sun { display: block; }
    [data-theme="light"] .theme-toggle-btn .icon-sun { display: none; }
    [data-theme="light"] .theme-toggle-btn .icon-moon { display: block; }

    /* Language Switcher Dropdown */
    .lang-dropdown {
      position: relative;
    }
    .lang-trigger {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--surface);
      border: var(--hairline-dark);
      color: var(--muted);
      border-radius: 8px;
      padding: 0 10px;
      height: 32px;
      font-size: 12.5px;
      font-family: var(--sans);
      font-weight: 500;
      cursor: pointer;
      box-shadow: var(--inset-highlight);
      transition: all var(--duration-fast) var(--ease-spring);
      line-height: 1;
    }
    .lang-trigger:hover,
    .lang-dropdown:hover .lang-trigger,
    .lang-dropdown.open .lang-trigger,
    .lang-dropdown:focus-within .lang-trigger {
      border-color: var(--hairline-dark-hover);
      color: var(--ink);
      background: var(--surface-elevated);
    }
    .lang-chevron {
      transition: transform var(--duration-fast) ease;
      opacity: 0.6;
    }
    .lang-dropdown:hover .lang-chevron,
    .lang-dropdown.open .lang-chevron,
    .lang-dropdown:focus-within .lang-chevron {
      transform: rotate(180deg);
      opacity: 1;
    }
    .lang-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 140px;
      background: rgba(14, 16, 23, 0.96);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border: var(--hairline-dark);
      border-radius: 10px;
      padding: 5px;
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.5), var(--inset-highlight);
      opacity: 0;
      pointer-events: none;
      transform: translateY(-4px) scale(0.98);
      transition: opacity var(--duration-fast) ease, transform var(--duration-fast) ease;
      z-index: 100;
    }
    [data-theme="light"] .lang-menu {
      background: rgba(255, 255, 255, 0.98);
      box-shadow: 0 16px 36px rgba(20, 20, 19, 0.1), var(--inset-highlight);
    }
    .lang-dropdown:hover .lang-menu,
    .lang-dropdown.open .lang-menu,
    .lang-dropdown:focus-within .lang-menu {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    .lang-menu-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 10px;
      border-radius: 6px;
      font-size: 12.5px;
      font-family: var(--sans);
      color: var(--muted);
      text-decoration: none;
      transition: all 0.12s ease;
    }
    .lang-menu-item:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--ink);
    }
    [data-theme="light"] .lang-menu-item:hover {
      background: rgba(20, 20, 19, 0.05);
    }
    .lang-menu-item.active {
      color: #fff;
      font-weight: 600;
      background: var(--am-blue-soft);
    }
    [data-theme="light"] .lang-menu-item.active {
      color: var(--cobalt);
      background: rgba(0, 113, 227, 0.08);
    }

    /* Hero */
    .hero {
      --hero-accent: #aec8ff;
      padding: clamp(47px, 6vw, 88px) 0 clamp(43px, 5vw, 76px);
      border-bottom: var(--hairline-dark);
      background: var(--bg);
    }
    [data-theme="light"] .hero { --hero-accent: #284a9f; }
    .hero-split {
      display: grid;
      grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
      gap: clamp(32px, 5.5vw, 86px);
      align-items: center;
    }
    .hero-split > :only-child { grid-column: 1 / -1; }
    .hero-split:has(.hero-sample[hidden]) { grid-template-columns: minmax(0, 1fr); }
    [data-news-expires][hidden], #works[hidden] { display: none !important; }
    @media (max-width: 860px) {
      .hero-split { grid-template-columns: minmax(0, 1fr); }
    }
    .pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--am-emerald);
      box-shadow: 0 0 6px var(--am-emerald);
      animation: am-breathe 2.4s ease-in-out infinite;
    }
    @keyframes am-breathe {
      0%, 100% { opacity: 0.6; transform: scale(0.95); }
      50% { opacity: 1; transform: scale(1.05); }
    }
    .hero-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 12px;
      margin-bottom: 18px;
      border-radius: 999px;
      background: var(--pill-bg);
      border: 1px solid var(--pill-border);
      color: var(--pill-ink);
      font-family: var(--mono);
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.01em;
      max-width: 100%;
    }
    .hero-headline {
      margin: 0 0 20px;
      font-family: var(--font-sans);
      font-size: clamp(42px, 4.65vw, 66px);
      line-height: 1.1;
      letter-spacing: -0.045em;
      font-weight: 770;
      color: var(--ink);
      overflow-wrap: anywhere;
    }
    .hero-headline span { display: block; text-wrap: balance; }
    .hero-headline-accent { color: var(--hero-accent); }
    .hero p.lead {
      font-size: clamp(15px, 1.28vw, 17px);
      color: var(--muted);
      margin: 0 0 26px;
      max-width: 31em;
      line-height: 1.72;
      text-wrap: pretty;
    }
    .hero p.lead span { display: block; }
    .hero-cta-group { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .hero-cta-group .btn-primary {
      min-width: 0;
      background: var(--ink);
      border-color: var(--ink);
      color: var(--bg) !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
    }
    .hero-cta-group .btn-primary:hover { opacity: 0.88; background: var(--ink); border-color: var(--ink); }
    .hero-cta-group .btn-secondary { box-shadow: none; }
    .hero-workspace-link { display: inline-block; margin-top: 14px; color: var(--muted); font-size: 13.5px; text-underline-offset: 3px; }
    .hero-workspace-link:hover { color: var(--ink); }
    .hero-proof-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 22px;
      padding-top: 18px;
      border-top: var(--hairline-dark);
    }
    .hero-proof-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 7px;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      color: var(--muted);
      font-family: var(--mono);
      font-size: 11.5px;
      font-weight: 500;
    }
    [data-theme="light"] .hero-proof-chip {
      background: #ffffff;
      border-color: rgba(20, 20, 19, 0.1);
      color: #475569;
    }
    .hero-sample { min-width: 0; margin: 0; }
    .hero-sample-art {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1.16fr) minmax(0, 0.84fr);
      align-items: center;
      padding: clamp(28px, 3.2vw, 48px) clamp(26px, 4.4vw, 68px);
      border-radius: 22px;
      border: 1px solid rgba(148, 163, 184, 0.2);
      background: radial-gradient(ellipse at 65% 18%, rgba(56, 189, 248, 0.2), rgba(30, 41, 59, 0.88) 54%, rgba(15, 23, 42, 0.98));
      box-shadow: var(--shadow-stage);
      overflow: hidden;
    }
    [data-theme="light"] .hero-sample-art {
      border-color: rgba(67, 95, 146, 0.18);
      background: radial-gradient(ellipse at 65% 24%, #dde8fc, #ccd9f1 60%, #b6c7e5);
      box-shadow: 0 18px 42px rgba(29, 42, 72, 0.12);
    }
    .hero-sample-badge {
      position: absolute;
      top: 14px;
      right: 16px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(7, 8, 12, 0.68);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #e2e8f0;
      font-family: var(--mono);
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.02em;
      z-index: 2;
    }
    [data-theme="light"] .hero-sample-badge {
      background: rgba(255, 255, 255, 0.82);
      border-color: rgba(20, 20, 19, 0.1);
      color: #1e293b;
    }
    .hero-sample-art img {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 7px;
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.36), 0 2px 6px rgba(0, 0, 0, 0.18);
      transition: transform 0.35s var(--ease-spring), box-shadow 0.35s ease;
    }
    .hero-sample-cover { z-index: 1; transform: rotate(-4.5deg); }
    .hero-sample-checklist { transform: translate(-5%, 5%) rotate(6.5deg); }
    .hero-sample-art:hover .hero-sample-cover { transform: rotate(-2deg) translateY(-4px); }
    .hero-sample-art:hover .hero-sample-checklist { transform: translate(-3%, 2%) rotate(3.5deg); }
    .hero-sample figcaption {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 18px;
      align-items: baseline;
      justify-content: space-between;
      padding: 14px 0 0;
      color: var(--muted);
      font-size: 13px;
    }
    .hero-sample figcaption strong { color: var(--ink); font-size: 14px; }
    .hero-sample-details { display: inline-flex; gap: 4px 10px; flex-wrap: wrap; align-items: baseline; }
    .hero-sample-link { color: var(--hero-accent); text-decoration: underline; text-underline-offset: 4px; font-weight: 650; }
    .hero-sample-link:hover { text-decoration-thickness: 2px; }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 42px;
      background: #0071e3;
      color: #fff !important;
      font-weight: 600;
      font-size: 13.5px;
      padding: 0 20px;
      border-radius: 9px;
      border: 1px solid rgba(56, 189, 248, 0.35);
      box-shadow: var(--inset-highlight-button), 0 4px 14px rgba(0, 113, 227, 0.32);
      transition: transform var(--duration-fast) var(--ease-spring),
                  background var(--duration-fast) ease,
                  box-shadow var(--duration-fast) ease;
      white-space: nowrap;
      text-decoration: none;
      box-sizing: border-box;
      cursor: pointer;
    }
    .btn-primary:hover {
      background: #0077ed;
      border-color: rgba(125, 211, 252, 0.55);
      transform: translateY(-1px);
      box-shadow: var(--inset-highlight-button), 0 6px 20px rgba(0, 113, 227, 0.44);
    }
    .btn-primary:active { transform: var(--press-scale); }
    [data-theme="light"] .btn-primary {
      background: #18181b;
      border-color: #18181b;
      color: #fff !important;
      box-shadow: 0 2px 8px rgba(24, 24, 27, 0.16);
    }
    [data-theme="light"] .btn-primary:hover {
      background: #27272a;
      border-color: #27272a;
    }
    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 42px;
      background: var(--surface);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      color: var(--ink);
      font-weight: 600;
      font-size: 13.5px;
      padding: 0 16px;
      border-radius: 9px;
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      transition: transform var(--duration-fast) var(--ease-spring),
                  border-color var(--duration-fast) ease,
                  background var(--duration-fast) ease,
                  box-shadow var(--duration-fast) ease;
      white-space: nowrap;
      text-decoration: none;
      box-sizing: border-box;
      cursor: pointer;
    }
    .btn-secondary:hover {
      border-color: var(--hairline-dark-hover);
      background: var(--surface-elevated);
      transform: translateY(-1px);
      box-shadow: var(--inset-highlight-strong), 0 6px 20px rgba(0, 0, 0, 0.25);
    }
    .btn-secondary:active { transform: var(--press-scale); }
    .stage-foot-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--am-emerald);
      font-size: 10.5px;
      flex-shrink: 0;
    }

    /* Sections */
    .section-block { padding: clamp(52px, 5.5vw, 68px) 0; border-bottom: var(--hairline-dark); position: relative; }
    .section-head { margin-bottom: 32px; }
    .eyebrow { font-family: var(--mono); font-size: 11.5px; color: var(--am-amber); letter-spacing: 0.08em; text-transform: uppercase; font-weight: 600; margin-bottom: 8px; }
    .section-head h2 { font-size: clamp(24px, 3.2vw, 36px); margin: 0 0 10px; letter-spacing: var(--tracking-tight); font-weight: 700; line-height: 1.25; }
    .section-head p { margin: 0; color: var(--muted); font-size: 15px; max-width: 780px; line-height: 1.65; }

    /* Promo Video Showcase */
    .promo-video-shell {
      position: relative;
      max-width: 980px;
      border-radius: 18px;
      overflow: hidden;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark-strong);
      box-shadow: var(--shadow-stage);
    }
    .promo-video-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px;
      background: var(--bg-obsidian-surface);
      border-bottom: var(--hairline-dark);
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--muted);
    }
    .promo-video-dots {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .promo-video-dots span {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: rgba(148, 163, 184, 0.35);
    }
    .promo-video-dots span:nth-child(1) { background: rgba(248, 113, 113, 0.72); }
    .promo-video-dots span:nth-child(2) { background: rgba(251, 191, 36, 0.72); }
    .promo-video-dots span:nth-child(3) { background: rgba(52, 211, 153, 0.72); }
    .promo-video-spec {
      padding: 2px 8px;
      border-radius: 999px;
      border: var(--hairline-dark);
      background: var(--bg-obsidian-deep);
      font-size: 10.5px;
      color: var(--dim);
    }
    .promo-video-shell video {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: var(--bg-obsidian-deep);
      object-fit: cover;
    }
    [data-theme="light"] .promo-video-shell {
      background: #ffffff;
      border-color: rgba(20, 20, 19, 0.14);
      box-shadow: 0 20px 48px rgba(20, 20, 19, 0.14);
    }
    [data-theme="light"] .promo-video-bar {
      background: #f5f4ef;
      border-bottom-color: rgba(20, 20, 19, 0.08);
    }

    /* Symmetrical 2x2 Architectural Flywheel Bento Grid */
    .bento-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
    }
    @media (max-width: 860px) { .bento-grid { grid-template-columns: 1fr; } }
    .bento-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(24px) saturate(160%);
      -webkit-backdrop-filter: blur(24px) saturate(160%);
      border: var(--hairline-dark);
      border-radius: 16px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      position: relative;
      overflow: hidden;
      box-shadow: var(--shadow-obsidian-card);
      transition: transform var(--duration-normal) var(--ease-spring),
                  border-color var(--duration-normal) ease,
                  box-shadow var(--duration-normal) ease;
    }
    .bento-card:hover {
      transform: translateY(-2.5px);
      border-color: var(--hairline-dark-hover);
      box-shadow: var(--shadow-obsidian-hover);
    }
    .bento-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
    }
    .bento-stage-tag { font-family: var(--mono); font-size: 11px; color: var(--am-amber); font-weight: 700; letter-spacing: 0.06em; }
    [data-theme="light"] .bento-stage-tag { color: #b45309; }
    .bento-card h3 { margin: 0 0 8px; font-size: 18px; line-height: 1.35; font-weight: 700; letter-spacing: var(--tracking-tight); color: var(--ink); }
    .bento-card p { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.6; }
    .bento-badge {
      display: inline-flex;
      align-items: center;
      font-family: var(--mono);
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 5px;
      background: var(--pill-bg);
      color: var(--pill-ink);
      border: 1px solid var(--pill-border);
      white-space: nowrap;
      flex-shrink: 0;
    }
    .flywheel-micro-ui {
      background: rgba(7, 8, 12, 0.75);
      border: var(--hairline-dark);
      border-radius: 10px;
      padding: 13px 15px;
      font-family: var(--mono);
      font-feature-settings: var(--font-features-numbers);
      font-size: 11.5px;
      color: #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 9px;
      box-shadow: var(--inset-highlight);
    }
    [data-theme="light"] .flywheel-micro-ui {
      background: #fdfdfc;
      border-color: rgba(20, 20, 19, 0.1);
      color: #334155;
    }
    .micro-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .micro-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.05);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      font-size: 11px;
      color: #e2e8f0;
    }
    [data-theme="light"] .micro-pill {
      background: #ffffff;
      border-color: rgba(20, 20, 19, 0.12);
      color: #1e293b;
    }
    .micro-pill-ok {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.34);
      color: #6ee7b7;
    }
    [data-theme="light"] .micro-pill-ok {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #047857;
    }
    .micro-pill-accent {
      background: rgba(0, 113, 227, 0.14);
      border-color: rgba(56, 189, 248, 0.34);
      color: #7dd3fc;
    }
    [data-theme="light"] .micro-pill-accent {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: #1d4ed8;
    }
    .micro-meter-track {
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: rgba(127, 127, 127, 0.18);
      overflow: hidden;
    }
    .micro-meter-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #10b981, #0d9488);
    }
    .bento-details {
      padding-top: 12px;
      border-top: var(--hairline-dark);
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px 12px;
    }
    @media (max-width: 560px) { .bento-details { grid-template-columns: 1fr; } }
    .bento-detail-item {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      color: #cbd5e1;
      font-family: var(--mono);
    }
    .bento-detail-check { color: var(--am-emerald); font-weight: 700; font-size: 11px; flex-shrink: 0; }
    .flywheel-vault-banner {
      margin-top: 22px;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      border-radius: 14px;
      padding: 18px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      flex-wrap: wrap;
      box-shadow: var(--shadow-obsidian-card);
    }
    [data-theme="light"] .flywheel-vault-banner {
      background: #ffffff;
      box-shadow: 0 4px 18px rgba(20, 20, 19, 0.04);
    }
    .flywheel-vault-pills {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--muted);
    }
    .flywheel-vault-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 6px;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.24);
      color: var(--am-emerald);
      font-weight: 600;
    }

    .terminal-shell {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    .terminal-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      padding: 6px 20px 0;
      border-bottom: 1px solid var(--border);
    }
    .terminal-tab-btn {
      font: inherit;
      font-size: 14px;
      background: none;
      border: 0;
      border-bottom: 2px solid transparent;
      padding: 10px 0;
      color: var(--muted);
      cursor: pointer;
    }
    .terminal-tab-btn:hover, .terminal-tab-btn.active { color: var(--ink); }
    .terminal-tab-btn.active { border-bottom-color: currentColor; }
    .terminal-prompt-bar {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding: 18px 20px 8px;
    }
    .terminal-prompt-cmd { flex: 1 1 32ch; min-width: 0; overflow-wrap: anywhere; font: 14px/1.6 var(--mono); color: var(--code-ink); }
    .btn-copy-cmd {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: transparent;
      border: 0;
      color: var(--ink);
      font: inherit;
      font-size: 13px;
      padding: 6px 0;
      cursor: pointer;
    }
    .btn-copy-cmd:hover { text-decoration: underline; }
    .terminal-output {
      font: 13px/1.6 var(--mono);
      color: var(--muted);
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: 0;
      padding: 6px 20px 16px;
    }
    .terminal-desc-foot { padding: 12px 20px; border-top: 1px solid var(--border); color: var(--ink); font-size: 14px; }

    /* Template Cards & Gallery */
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 20px; }
    .tpl-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: var(--hairline-dark);
      border-radius: 14px;
      padding: 22px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: transform var(--duration-normal) var(--ease-spring),
                  border-color var(--duration-normal) ease,
                  box-shadow var(--duration-normal) ease;
      box-shadow: var(--shadow-obsidian-card);
    }
    .tpl-card:hover {
      transform: translateY(-2.5px);
      border-color: var(--hairline-dark-hover);
      box-shadow: var(--shadow-obsidian-hover);
    }
    .meta-row { display: flex; justify-content: space-between; align-items: center; font-family: var(--mono); font-feature-settings: var(--font-features-numbers); font-size: 11px; color: var(--muted); margin-bottom: 10px; }
    .aspect-badge {
      font-family: var(--mono);
      font-feature-settings: var(--font-features-numbers);
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      letter-spacing: 0.04em;
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
    }
    .aspect-16-9 { background: rgba(59, 130, 246, 0.12); color: #93c5fd; border: 1px solid rgba(59, 130, 246, 0.3); }
    .aspect-3-4 { background: rgba(245, 158, 11, 0.12); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.3); }
    .aspect-4-5 { background: rgba(16, 185, 129, 0.12); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.3); }
    .aspect-9-16 { background: rgba(0, 113, 227, 0.12); color: #38bdf8; border: 1px solid rgba(0, 113, 227, 0.3); }
    .aspect-1-1 { background: rgba(14, 165, 233, 0.12); color: #7dd3fc; border: 1px solid rgba(14, 165, 233, 0.3); }
    .aspect-flow { background: rgba(236, 72, 153, 0.12); color: #f472b6; border: 1px solid rgba(236, 72, 153, 0.3); }
    .tpl-card h3 { margin: 0 0 8px; font-size: 16.5px; font-weight: 700; letter-spacing: var(--tracking-tight); line-height: 1.35; }
    .tpl-card p { margin: 0 0 14px; font-size: 13px; color: var(--muted); line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .tpl-swatch {
      height: 64px;
      border-radius: 9px;
      padding: 10px 12px;
      margin-bottom: 14px;
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(127, 127, 127, 0.2);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .tpl-swatch-bar { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
    .tpl-swatch-lines { display: flex; flex-direction: column; gap: 4px; }
    .tpl-swatch-h { height: 7px; width: 62%; border-radius: 3px; opacity: 0.85; }
    .tpl-swatch-s { height: 4px; width: 42%; border-radius: 2px; opacity: 0.35; }
    .tpl-swatch-cards { display: flex; gap: 6px; }
    .tpl-swatch-card { flex: 1; height: 18px; border-radius: 4px; border: 1px solid rgba(127, 127, 127, 0.2); }
    .tpl-thumb-box {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      aspect-ratio: 16 / 10;
      padding: 12px;
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 14px;
      background: radial-gradient(circle at 50% 0%, rgba(148, 163, 184, 0.12), rgba(7, 8, 12, 0.65));
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
    }
    [data-theme="light"] .tpl-thumb-box {
      background: radial-gradient(circle at 50% 0%, #f8f7f3, #eae7df);
    }
    .tpl-thumb-img {
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 6px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);
      display: block;
      transition: transform var(--duration-normal) var(--ease-spring);
    }
    [data-theme="light"] .tpl-thumb-img {
      box-shadow: 0 6px 16px rgba(20, 20, 19, 0.14);
    }
    .tpl-card:hover .tpl-thumb-img { transform: scale(1.03); }
    .tpl-palette-pill {
      position: absolute;
      bottom: 8px;
      right: 8px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 6px;
      border-radius: 999px;
      background: rgba(9, 10, 15, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      z-index: 2;
    }
    .tpl-palette-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.35);
    }
    .fmt-tag-family { color: var(--am-amber); border-color: rgba(245, 158, 11, 0.35); }
    .tpl-cta-row { display: flex; gap: 7px; align-items: center; margin-top: 14px; }
    .tpl-cta-main { flex: 1; height: 34px; padding: 0 12px; font-size: 12px; justify-content: center; }
    .tpl-cta-sub { height: 34px; padding: 0 11px; font-size: 12px; justify-content: center; }
    .tpl-cta-icon { width: 34px; height: 34px; padding: 0; justify-content: center; flex-shrink: 0; }
    .formats { display: flex; flex-wrap: nowrap; overflow: hidden; gap: 6px; margin-top: auto; }
    .fmt-tag { font-family: var(--mono); font-size: 10.5px; padding: 2px 7px; border-radius: 4px; background: var(--bg); border: var(--hairline-dark); color: #cbd5e1; white-space: nowrap; flex-shrink: 0; }

    /* Industry Packs */
    .pillars-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); gap: 18px; }
    .pillar-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(16px);
      border: var(--hairline-dark);
      border-radius: 12px;
      padding: 22px;
      box-shadow: var(--shadow-obsidian-card);
      transition: all var(--duration-fast) var(--ease-spring);
    }
    .pillar-card:hover { border-color: var(--hairline-dark-hover); transform: translateY(-2px); box-shadow: var(--shadow-obsidian-hover); }
    .pillar-code { font-family: var(--mono); font-size: 11px; color: var(--am-amber); margin-bottom: 8px; letter-spacing: 0.05em; font-weight: 600; }
    [data-theme="light"] .pillar-code { color: #b45309; }
    .pillar-card h3 { margin: 0 0 8px; font-size: 17px; font-weight: 700; letter-spacing: var(--tracking-tight); }
    .pillar-card p { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.6; }
    .pack-cmd-box {
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--code-ink);
      background: var(--bg);
      padding: 8px 10px;
      border-radius: 6px;
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      overflow-x: auto;
      white-space: nowrap;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      transition: border-color var(--duration-fast) ease;
    }
    .pack-cmd-box:hover { border-color: var(--am-blue-hairline); }

    /* Family */
    .family-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 20px; }
    .family-card {
      background: var(--bg-obsidian-surface);
      backdrop-filter: blur(20px);
      border: var(--hairline-dark);
      border-radius: 16px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 16px;
      box-shadow: var(--shadow-obsidian-card);
      transition: all var(--duration-normal) var(--ease-spring);
    }
    .family-card:hover { border-color: var(--hairline-dark-hover); transform: translateY(-2px); box-shadow: var(--shadow-obsidian-hover); }
    .family-badge {
      display: inline-block;
      font-family: var(--mono);
      font-size: 11px;
      padding: 3px 9px;
      border-radius: 5px;
      background: var(--am-emerald-soft);
      color: var(--am-emerald);
      border: 1px solid rgba(16, 185, 129, 0.3);
      box-shadow: var(--inset-highlight);
      width: fit-content;
      font-weight: 600;
    }

    /* Featured works */
    .works-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: clamp(18px, 2.2vw, 26px);
    }
    @media (max-width: 1080px) { .works-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .works-grid { grid-template-columns: minmax(0, 1fr); } }
    .featured-work {
      display: flex;
      flex-direction: column;
      color: var(--ink);
      text-decoration: none;
    }
    .featured-work-media {
      aspect-ratio: 4 / 3;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      margin-bottom: 14px;
      border-radius: 14px;
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      box-shadow: var(--inset-highlight);
      overflow: hidden;
      transition: transform var(--duration-normal) var(--ease-spring),
                  border-color var(--duration-fast) ease,
                  box-shadow var(--duration-normal) ease;
    }
    [data-theme="light"] .featured-work-media {
      background: #ffffff;
      border-color: var(--border);
      box-shadow: var(--shadow-obsidian-card);
    }
    .featured-work:hover .featured-work-media {
      transform: translateY(-3px);
      border-color: var(--border-hover);
      box-shadow: var(--shadow-obsidian-hover);
    }
    .featured-work-media img {
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: 100%;
      display: block;
      object-fit: contain;
      border-radius: 6px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.24);
    }
    .featured-work h3 { margin: 5px 0 7px; font-size: clamp(16px, 1.5vw, 18.5px); line-height: 1.38; text-wrap: balance; }
    .featured-work:hover h3 { text-decoration: underline; text-underline-offset: 4px; }
    .featured-work-meta { color: var(--muted); font-size: 12px; font-family: var(--mono); }
    .featured-work p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.58; }

    /* Modern 4-Column Software Footer */
    footer {
      background: var(--bg-alt);
      border-top: var(--hairline-dark);
      padding: 56px 0 32px;
      margin-top: 60px;
    }
    .footer-cols {
      display: grid;
      grid-template-columns: 1.6fr 1fr 1fr 1fr;
      gap: 36px;
      margin-bottom: 40px;
    }
    @media (max-width: 860px) {
      .footer-cols { grid-template-columns: repeat(2, 1fr); gap: 28px; }
    }
    @media (max-width: 520px) {
      .footer-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 16px; }
      .footer-col:first-child, .footer-col:last-child { grid-column: 1 / -1; }
      .footer-col:last-child ul { flex-flow: row wrap; gap: 8px 16px; }
    }
    .footer-col h4 {
      font-size: 12.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ink);
      margin: 0 0 14px;
    }
    .footer-col ul {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .footer-col a {
      color: var(--muted);
      text-decoration: none;
      font-size: 13px;
      transition: color var(--duration-fast) ease;
    }
    .footer-col a:hover {
      color: var(--ink);
    }
    .footer-bottom-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 22px;
      border-top: var(--hairline-dark);
      font-size: 12px;
      color: var(--dim);
      flex-wrap: wrap;
      gap: 12px;
    }

    /* Radar Section Styling */
    .radar-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      margin-top: 20px;
    }
    @media (max-width: 760px) { .radar-grid { grid-template-columns: 1fr; } }
    .radar-card {
      background: var(--bg-obsidian-surface);
      border: var(--hairline-dark);
      border-radius: 14px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      box-shadow: var(--inset-highlight);
      transition: border-color var(--duration-fast) ease, transform var(--duration-fast) var(--ease-spring);
    }
    [data-theme="light"] .radar-card {
      background: #ffffff;
      border-color: var(--border);
      box-shadow: var(--shadow-obsidian-card);
    }
    .radar-card:hover {
      border-color: var(--border-hover);
      transform: translateY(-2px);
    }
    .radar-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: nowrap;
    }
    .radar-card-head time {
      font-family: var(--mono);
      font-size: 11px;
      font-weight: 600;
      color: var(--pill-ink);
      background: var(--pill-bg);
      border: 1px solid var(--pill-border);
      padding: 2px 8px;
      border-radius: 999px;
    }
    .radar-card-head > span { color: var(--muted); font-size: 12px; font-family: var(--mono); }
    .radar-title {
      padding-top: 8px;
      font-size: 16px;
      font-weight: 700;
      line-height: 1.42;
      margin: 0 0 6px;
      color: var(--ink);
      letter-spacing: var(--tracking-tight);
    }
    .radar-title a { color: inherit; text-decoration: none; }
    .radar-title a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .radar-foot > a, #radar .section-head > a { color: var(--ink); text-underline-offset: 3px; }
    .radar-summary {
      font-size: 13.5px;
      color: var(--muted);
      line-height: 1.6;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .radar-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding-top: 12px;
      border-top: var(--hairline-dark);
      font-size: 12.5px;
      flex-wrap: nowrap;
    }
    /* Mobile Nav Strip */
    .mobile-nav-strip {
      display: none;
      border-top: var(--hairline-dark);
      background: rgba(7, 8, 12, 0.95);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
    }
    [data-theme="light"] .mobile-nav-strip {
      background: rgba(245, 244, 239, 0.96);
    }
    .mobile-nav-scroll {
      display: flex;
      align-items: center;
      gap: 10px;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      padding: 8px 16px;
      white-space: nowrap;
    }
    .mobile-nav-scroll::-webkit-scrollbar { display: none; }
    .mobile-nav-scroll a {
      font-size: 13px;
      color: var(--muted);
      padding: 4px 8px;
      border-radius: 6px;
      flex-shrink: 0;
      transition: color var(--duration-fast);
    }
    .mobile-nav-scroll a:hover {
      color: var(--ink);
    }
    .mobile-nav-pill-highlight {
      color: #38bdf8 !important;
      background: rgba(0, 113, 227, 0.14);
      border: 1px solid rgba(0, 113, 227, 0.35);
      font-weight: 600;
    }

    /* Responsive Overhaul */
    @media (max-width: 860px) {
      .nav-links, .nav-actions .nav-cta-btn { display: none; }
      .mobile-nav-strip { display: block; }
      .hero-headline { font-size: clamp(36px, 7.2vw, 58px); }
      .hero-sample { width: 100%; max-width: 600px; }
    }
    .grid > *, .radar-grid > *, .pillars-grid > *, .family-grid > *, .works-grid > *, .bento-grid > * {
      min-width: 0;
      max-width: 100%;
    }
    .pack-cmd-box > span {
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .pack-cmd-box > span::-webkit-scrollbar { display: none; }
    @media (max-width: 640px) {
      .container { padding: 0 16px; }
      .grid { grid-template-columns: minmax(0, 1fr); }
      .radar-grid { grid-template-columns: minmax(0, 1fr); }
      .pillars-grid { grid-template-columns: minmax(0, 1fr); }
      .family-grid { grid-template-columns: minmax(0, 1fr); }
      .works-grid { grid-template-columns: minmax(0, 1fr); }
      .bento-grid { grid-template-columns: minmax(0, 1fr); }
    }

    /* Toast */
    #site-toast {
      position: fixed;
      bottom: 28px;
      right: 28px;
      background: rgba(14, 16, 23, 0.96);
      backdrop-filter: blur(20px);
      border: 1px solid var(--pill-border);
      color: #fff;
      padding: 10px 18px;
      border-radius: 9px;
      font-size: 12.5px;
      font-family: var(--mono);
      box-shadow: 0 16px 40px rgba(0,0,0,0.6), 0 0 16px var(--cobalt-glow);
      z-index: 100;
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px);
      transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #site-toast.show {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }

    @media (prefers-reduced-motion: reduce) {
      * { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
    }
  `;
}

function themeHeadScript(): string {
  return `<script>
(function() {
  try {
    var saved = localStorage.getItem('aimake-theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch(e) {}
})();
function toggleAimakeTheme() {
  var cur = document.documentElement.getAttribute('data-theme') || 'dark';
  var next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  document.documentElement.style.colorScheme = next;
  try { localStorage.setItem('aimake-theme', next); } catch(e) {}
}
</script>`;
}

export function renderBrandTokenSvg(size = 28, withTile = true): string {
  const radius = Math.round(size * 0.23);
  return `<svg class="brand-token" width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Aimake Studio Logo" style="vertical-align:middle;display:inline-block;flex-shrink:0;">
    ${withTile ? `<rect width="28" height="28" rx="${radius}" fill="#18181b" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>` : ''}
    <path d="M7 7.5L14.5 5.5C16.3 5 16 6.8 15.6 8.5L12.8 21.5C12.5 22.8 11.5 22.8 10.3 22.8H7C5.8 22.8 5.8 21.5 5.8 20.3V8.8C5.8 7.8 6.1 7.5 7 7.5Z" fill="#0071e3"/>
    <rect x="16.5" y="6.5" width="8" height="8" rx="2" fill="#10b981"/>
    <path d="M15.8 16H18.7C19.7 16 19.5 17.2 19.2 18.4L18.4 22.5C18.2 23.3 17.1 23.3 16 23.3H14.7C13.8 23.3 14 22.4 14.3 21.4L15.2 17.2C15.4 16 15.8 16 15.8 16Z" fill="#38bdf8"/>
    <path d="M24.8 16.5V21.5C24.8 23 23.2 23 20.5 23H19.5C19.3 22.4 19.4 21.8 19.8 18C20.3 17 22 16.5 24.8 16.5Z" fill="#eceae4"/>
  </svg>`;
}

function renderTopNav(lang: SiteLang, activeSuffix = ''): string {
  const copy = UI_COPY[lang];
  const currentLangLabel: Record<SiteLang, string> = {
    zh: '中文',
    en: 'EN',
    ja: '日本語',
    ko: '한국어',
  };
  const langs = Object.keys(languages) as SiteLang[];
  const sectionLinks = [
    ['works', copy.navWorks], ['radar', copy.navRadar], ['templates', copy.navTemplates], ['cli', copy.navCli],
  ].map(([section, label]) => `<a href="/${lang}/#${section}">${esc(label)}</a>`).join('');
  return `
  <nav class="topbar">
    <div class="container nav-inner">
      <div class="nav-brand-group">
        <a class="logo" href="/${lang}/">
          ${renderBrandTokenSvg(28)}
          <span>Aimake Studio</span>
        </a>
      </div>
      <div class="nav-links">${sectionLinks}</div>
      <div class="nav-actions">
        <a href="/playground/" class="nav-cta-btn">
          <span>${esc(copy.navPlayground)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </a>
        <div class="lang-dropdown">
          <button type="button" class="lang-trigger" id="lang-trigger-btn" aria-haspopup="true" aria-expanded="false" aria-label="${esc(copy.language)}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"></path>
            </svg>
            <span>${currentLangLabel[lang]}</span>
            <svg class="lang-chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6"></path>
            </svg>
          </button>
          <div class="lang-menu" role="menu">
            ${langs
              .map(
                (l) => `
              <a href="/${l}/${activeSuffix}" class="lang-menu-item ${l === lang ? 'active' : ''}" role="menuitem">
                <span>${languages[l]}</span>
                ${l === lang ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>` : ''}
              </a>`
              )
              .join('')}
          </div>
        </div>
        <button type="button" id="theme-toggle-btn" class="theme-toggle-btn" onclick="toggleAimakeTheme()" aria-label="Toggle color theme" title="切换浅色 / 深色模式">
          <svg class="icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"></circle>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
          </svg>
          <svg class="icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
          </svg>
        </button>
      </div>
    </div>
    <div class="mobile-nav-strip">
      <div class="container mobile-nav-scroll">
        <a href="/playground/" class="mobile-nav-pill-highlight">${esc(copy.navPlayground)}</a>
        ${sectionLinks}
      </div>
    </div>
  </nav>
  <script>
    (function() {
      var trigger = document.getElementById('lang-trigger-btn');
      if (!trigger) return;
      var dropdown = trigger.closest('.lang-dropdown');
      if (!dropdown) return;
      trigger.addEventListener('click', function(e) {
        e.stopPropagation();
        var isOpen = dropdown.classList.toggle('open');
        trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      document.addEventListener('click', function(e) {
        if (!dropdown.contains(e.target)) {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
    })();
  </script>`;
}

function commandCopyControls(copy: LangCopy): string {
  return `<div id="site-toast" role="status" aria-live="polite"></div>
  <script>
    (function () {
      var toast = document.getElementById('site-toast');
      var timer;
      async function copyCommand(text) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch (_) {
          var field = document.createElement('textarea');
          field.value = text;
          field.style.position = 'fixed';
          field.style.opacity = '0';
          document.body.appendChild(field);
          field.select();
          try { return document.execCommand('copy'); }
          catch (_) { return false; }
          finally { field.remove(); }
        }
      }
      document.addEventListener('click', async function (event) {
        var button = event.target.closest('button[data-copy]');
        if (!button) return;
        var copied = await copyCommand(button.dataset.copy);
        button.focus({ preventScroll: true });
        if (!copied) {
          var code = button.querySelector('[data-command-text]') || document.getElementById('terminal-active-cmd');
          var selection = window.getSelection();
          if (selection && code) {
            var range = document.createRange();
            range.selectNodeContents(code);
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
        toast.textContent = copied ? ${JSON.stringify(copy.cliCopyNotice)} : ${JSON.stringify(copy.cliCopyFallback)};
        toast.classList.add('show');
        clearTimeout(timer);
        timer = setTimeout(function () { toast.classList.remove('show'); }, 4000);
      });
    })();
  </script>`;
}

function renderLandingHtml(
  lang: SiteLang,
  templates: MarketplaceTemplateEntry[],
  packs: TemplatePack[],
  canonicalUrl: string,
  featuredWorks: FeaturedNewsWork[],
  heroWork?: FeaturedNewsWork
): string {
  const copy = UI_COPY[lang];
  const langs = Object.keys(languages) as SiteLang[];

  const packsHtml = packs
    .map((p) => {
      const installCmd = `aimake market install ${p.id}@${p.version}`;
      return `
      <div class="pillar-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div class="pillar-code">${esc(p.id)} · v${esc(p.version)} · ${p.templateIds.length} templates</div>
          <h3>${esc(p.name[lang])}</h3>
          <p>${esc(p.description[lang])}</p>
        </div>
        <button type="button" class="pack-cmd-box" data-copy="${esc(installCmd)}" title="${esc(copy.cliCopyButton)}">
          <span data-command-text>${esc(installCmd)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;opacity:0.65;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
      </div>`;
    })
    .join('\n');

  const INITIAL_VISIBLE_TEMPLATES = 9;
  const tplCategoryCounts: Record<string, number> = {};
  for (const t of templates) {
    tplCategoryCounts[t.category] = (tplCategoryCounts[t.category] || 0) + 1;
  }

  const filterOptions = Object.entries(categoryNames)
    .filter(([id]) => tplCategoryCounts[id])
    .map(([id, names]) => ({ id, label: names[lang], count: tplCategoryCounts[id] }));
  const filterButtons = [{ id: 'all', label: copy.allTemplates, count: templates.length }, ...filterOptions]
    .map(({ id, label, count }) => `<button type="button" class="filter-chip" data-filter-cat="${esc(id)}" aria-pressed="${id === 'all'}">${esc(label)} (${count})</button>`)
    .join('');

  const cardsHtml = templates
    .map((tpl, idx) => {
      const aspectClass =
        tpl.aspect === '16:9'
          ? 'aspect-16-9'
          : tpl.aspect === '3:4'
          ? 'aspect-3-4'
          : tpl.aspect === '4:5'
          ? 'aspect-4-5'
          : tpl.aspect === '9:16'
          ? 'aspect-9-16'
          : 'aspect-1-1';

      const pal = getTemplatePalette(tpl.id);
      const isExtra = idx >= INITIAL_VISIBLE_TEMPLATES;
      const hasPreviewImg = fsSync.existsSync(path.join(PACKAGE_ROOT, 'templates', tpl.id, 'preview.png'));
      const visualHeaderHtml = hasPreviewImg
        ? `<a href="/playground/?template=${esc(tpl.id)}" class="tpl-thumb-box" style="background:${esc(pal.bg)};" aria-label="${esc(tpl.name[lang])} · ${esc(copy.tplCtaRemix)}">
            <img src="/templates/${esc(tpl.id)}/preview.png" alt="${esc(tpl.name[lang])} visual preview" class="tpl-thumb-img" loading="lazy" />
            <span class="tpl-palette-pill" aria-hidden="true">
              <span class="tpl-palette-dot" style="background:${esc(pal.bg)};"></span>
              <span class="tpl-palette-dot" style="background:${esc(pal.surface)};"></span>
              <span class="tpl-palette-dot" style="background:${esc(pal.accent)};"></span>
            </span>
          </a>`
        : `<a href="/playground/?template=${esc(tpl.id)}" class="tpl-swatch" style="background:${esc(pal.bg)};color:${esc(pal.ink)};" aria-label="${esc(tpl.name[lang])} · ${esc(copy.tplCtaRemix)}">
            <span class="tpl-swatch-bar" style="background:${esc(pal.accent)};"></span>
            <div class="tpl-swatch-lines">
              <div class="tpl-swatch-h" style="background:${esc(pal.ink)};"></div>
              <div class="tpl-swatch-s" style="background:${esc(pal.ink)};"></div>
            </div>
            <div class="tpl-swatch-cards">
              <div class="tpl-swatch-card" style="background:${esc(pal.surface)};"></div>
              <div class="tpl-swatch-card" style="background:${esc(pal.surface)};"></div>
              <div class="tpl-swatch-card" style="background:${esc(pal.accent)};opacity:0.35;"></div>
            </div>
          </a>`;

      return `
      <div class="tpl-card${isExtra ? ' is-collapsed-extra' : ''}" data-market-card="true"${isExtra ? ' data-extra-tpl="true"' : ''} data-cat="${esc(tpl.category)}" data-aspect="${esc(tpl.aspect)}" data-loc="${esc(tpl.defaultLocale)}" data-search="${esc(marketplaceTemplateSearchText(tpl) + ' ' + categoryNames[tpl.category][lang].toLowerCase())}">
        <div>
          ${visualHeaderHtml}
          <div class="meta-row">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">#${esc(tpl.id)} · v${esc(tpl.version)}</span>
            <span class="aspect-badge ${aspectClass}">${esc(tpl.aspect)}</span>
          </div>
          <h3><a href="/${lang}/templates/${tpl.id}/">${esc(tpl.name[lang])}</a></h3>
          <p>${esc(tpl.description[lang])}</p>
        </div>
        <div>
          <div class="formats">
            <span class="fmt-tag fmt-tag-family">${esc(tpl.styleFamily)}</span>
            ${tpl.supportedFormats.slice(0, 3).map((f) => `<span class="fmt-tag">${esc(f.toUpperCase())}</span>`).join('')}
          </div>
          <div class="tpl-cta-row">
            <a class="btn-primary tpl-cta-main" href="/playground/?template=${esc(tpl.id)}">${esc(copy.tplCtaRemix)}</a>
            <a class="btn-secondary tpl-cta-sub" href="/${lang}/templates/${tpl.id}/">${esc(copy.tplCtaDetail)}</a>
            <a class="btn-secondary tpl-cta-icon" href="aimake://remix?template=${esc(tpl.id)}" title="${esc(copy.tplCtaDesktop)}" aria-label="${esc(copy.tplCtaDesktop)}">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            </a>
          </div>
        </div>
      </div>`;
    })
    .join('\n');

  const newsLabels = {
    zh: { heading: '近 30 天的科技讨论', source: '发布原文', discussion: '讨论原帖', json: '新闻 JSON', empty: '近 30 天暂无已核验的选题。' },
    en: { heading: 'Tech discussions from the past 30 days', source: 'Announcement', discussion: 'Discussion', json: 'News JSON', empty: 'No verified stories in the past 30 days.' },
    ja: { heading: '直近30日間の技術トピック', source: '発表記事', discussion: '議論', json: 'ニュース JSON', empty: '直近30日間に確認済みの記事はありません。' },
    ko: { heading: '최근 30일의 기술 토론', source: '공식 발표', discussion: '토론 원문', json: '뉴스 JSON', empty: '최근 30일간 확인된 기사가 없습니다.' },
  }[lang];
  const radarCardsHtml = featuredWorks.map(work => `
    <article class="radar-card" data-news-expires="${newsExpiresAt(work.news)}">
      <div>
        <div class="radar-card-head">
          <time datetime="${work.news.publishedAt}">${work.news.publishedAt.slice(5).replace('-', '.')}</time>
          <span>${esc(work.news.publisher)}</span>
        </div>
        <h3 class="radar-title"><a href="${esc(featuredWorkPagePath(work))}">${esc(work.title)}</a></h3>
        <p class="radar-summary">${esc(work.description[lang])}</p>
      </div>
      <div class="radar-foot">
        <a href="${esc(work.news.sourceUrl)}">${esc(newsLabels.source)} ↗</a>
        <a href="${esc(work.news.discussionUrl)}">${esc(newsLabels.discussion)} ↗</a>
      </div>
    </article>`).join('\n');

  const flywheelMicroLabels = {
    zh: { ingestMeta: '0 凭证提取 · 防盗链清洗 · 事实坐标留存', compileSpeed: '74ms 编译直出' },
    en: { ingestMeta: 'Zero-auth ingest · Asset wash · Line citations', compileSpeed: '74ms compile' },
    ja: { ingestMeta: '認証不要抽出 · 画像クリーニング · 出典座標保持', compileSpeed: '74ms コンパイル' },
    ko: { ingestMeta: '무인증 추출 · 이미지 정제 · 출처 좌표 보존', compileSpeed: '74ms 컴파일' },
  }[lang];

  const flywheelMicroUiList = [
    `<div class="flywheel-micro-ui">
      <div class="micro-row">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="micro-pill">X Thread</span>
          <span class="micro-pill">WeChat</span>
          <span class="micro-pill">CSV</span>
          <span class="micro-pill">SRT/VTT</span>
        </div>
        <span class="micro-pill micro-pill-ok">→ sources/raw.md</span>
      </div>
      <div class="micro-row" style="font-size:10.5px;color:var(--dim);">
        <span>${esc(flywheelMicroLabels.ingestMeta)}</span>
        <span style="color:var(--emerald);font-weight:600;">100% Lossless</span>
      </div>
    </div>`,
    `<div class="flywheel-micro-ui">
      <div class="micro-row">
        <span>wiki/index.md</span>
        <span class="micro-pill micro-pill-ok">≤ 3,000 tokens</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <span class="micro-pill micro-pill-accent">[[style-dna]]</span>
        <span class="micro-pill">[[llm-wiki]]</span>
        <span class="micro-pill">cite:L18</span>
      </div>
    </div>`,
    `<div class="flywheel-micro-ui">
      <div class="micro-row">
        <span class="micro-pill micro-pill-accent">storyboard.deck.md</span>
        <span style="color:var(--emerald);font-weight:600;">${esc(flywheelMicroLabels.compileSpeed)}</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <span class="micro-pill">3x PNG</span>
        <span class="micro-pill">WeChat HTML</span>
        <span class="micro-pill">PDF</span>
        <span class="micro-pill">OOXML PPTX</span>
        <span class="micro-pill">60fps MP4</span>
      </div>
    </div>`,
    `<div class="flywheel-micro-ui">
      <div class="micro-row">
        <span>wechat.html · zhihu.md · juejin.md</span>
        <span class="micro-pill micro-pill-ok">packaged</span>
      </div>
      <div class="micro-row" style="font-size:10.5px;">
        <span style="color:var(--dim);">wiki/published.md</span>
        <span class="micro-pill micro-pill-accent">xiaohongshu.txt</span>
      </div>
    </div>`,
  ];

  const flywheelStages = copy.bentoItems.slice(0, 4);
  const privacyItem = copy.bentoItems[4];

  const bentoHtml = flywheelStages
    .map((item, idx) => {
      return `
      <div class="bento-card">
        <div>
          <div class="bento-card-head">
            <div class="bento-stage-tag">${esc(item.stage)}</div>
            <span class="bento-badge">${esc(item.badge)}</span>
          </div>
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.desc)}</p>
        </div>
        ${flywheelMicroUiList[idx] || ''}
        <div class="bento-details">
          ${item.details
            .map(
              (d) =>
                `<div class="bento-detail-item"><span class="bento-detail-check">✓</span><span>${esc(d)}</span></div>`
            )
            .join('')}
        </div>
      </div>`;
    })
    .join('\n');

  const vaultBannerHtml = privacyItem
    ? `
      <div class="flywheel-vault-banner">
        <div style="display:flex;align-items:flex-start;gap:14px;flex:1 1 400px;min-width:0;">
          <div style="width:38px;height:38px;border-radius:10px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:var(--emerald);display:flex;align-items:center;justify-content:center;flex-shrink:0;" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          </div>
          <div>
            <div class="bento-stage-tag" style="margin-bottom:4px;">${esc(privacyItem.stage)}</div>
            <h3 style="margin:0 0 5px;font-size:17px;font-weight:700;letter-spacing:-0.02em;color:var(--ink);">${esc(privacyItem.title)}</h3>
            <p style="margin:0;font-size:13px;color:var(--muted);line-height:1.58;">${esc(privacyItem.desc)}</p>
          </div>
        </div>
        <div class="flywheel-vault-pills">
          ${privacyItem.details
            .map((d) => `<span class="flywheel-vault-pill">✓ ${esc(d)}</span>`)
            .join('')}
        </div>
      </div>`
    : '';

  const firstScenario = copy.terminalScenarios[0];
  const sampleDownload = {
    zh: '下载科技图刊示例工作区（ZIP）', en: 'Download the science journal workspace (ZIP)',
    ja: '科学誌のサンプルワークスペース（ZIP）', ko: '과학 저널 예제 작업공간 다운로드 (ZIP)',
  }[lang];
  const promoVideoLabels = {
    zh: {
      eyebrow: 'PRODUCT FILM · 42S',
      heading: '42 秒看懂 Aimake Studio',
      sub: '从一份 Markdown 原稿出发，在本地工作台直接导出社交图卡、公众号排版、可编辑 PPTX 与短视频。',
      aria: 'Aimake Studio 产品宣传视频',
    },
    en: {
      eyebrow: 'PRODUCT FILM · 42S',
      heading: 'Aimake Studio in 42 seconds',
      sub: 'Write one local Markdown deck and compile native social cards, inline newsletter HTML, editable PPTX, and short video.',
      aria: 'Aimake Studio product film',
    },
    ja: {
      eyebrow: 'PRODUCT FILM · 42S',
      heading: '42秒でわかる Aimake Studio',
      sub: '1つのローカル Markdown 原稿から、SNSカード・記事HTML・編集可能PPTX・ショート動画まで一括出力。',
      aria: 'Aimake Studio プロダクト紹介動画',
    },
    ko: {
      eyebrow: 'PRODUCT FILM · 42S',
      heading: '42초로 보는 Aimake Studio',
      sub: '로컬 마크다운 원고 하나로 소셜 카드, 인라인 HTML, 편집 가능한 PPTX, 숏폼 영상까지 한 번에 완성합니다.',
      aria: 'Aimake Studio 제품 소개 영상',
    },
  }[lang];
  const heroMetaLabels = {
    zh: {
      eyebrow: '本地 Markdown · 一稿直出图卡 / 公众号 / PPTX / 短视频',
      proofs: [`${templates.length} 套模板`, '100% 本地离线', '可编辑 OOXML PPTX', 'CLI & MCP'],
    },
    en: {
      eyebrow: 'Local-First Markdown · Social Cards, HTML, PPTX & Video',
      proofs: [`${templates.length} Templates`, '100% Local & Offline', 'Editable OOXML PPTX', 'CLI & MCP'],
    },
    ja: {
      eyebrow: 'ローカル Markdown · 図解・記事・PPTX・動画を一括出力',
      proofs: [`${templates.length} テンプレート`, '100% ローカル処理', '編集可能 OOXML PPTX', 'CLI & MCP'],
    },
    ko: {
      eyebrow: '로컬 마크다운 · 카드뉴스·HTML·PPTX·영상 원클릭 컴파일',
      proofs: [`${templates.length}종 템플릿`, '100% 로컬 오프라인', '편집 가능 OOXML PPTX', 'CLI & MCP'],
    },
  }[lang];
  const worksLabels = {
    zh: { heading: '精选作品', cards: '社交图文', presentation: '演示文稿' },
    en: { heading: 'Featured work', cards: 'Social cards', presentation: 'Presentation' },
    ja: { heading: '作品例', cards: 'SNSカード', presentation: 'プレゼンテーション' },
    ko: { heading: '추천 작품', cards: '소셜 카드', presentation: '프레젠테이션' },
  }[lang];
  const featuredWorksHtml = featuredWorks.map((work) => `
    <a class="featured-work" data-news-expires="${newsExpiresAt(work.news)}" href="${esc(featuredWorkPagePath(work))}">
      <div class="featured-work-media">
        <img src="${esc(work.coverUrl)}" alt="" loading="lazy" decoding="async">
      </div>
      <div class="featured-work-meta"><time datetime="${work.news.publishedAt}">${work.news.publishedAt.slice(5).replace('-', '.')}</time> · ${esc(worksLabels[work.format])} · ${esc(work.aspect)}</div>
      <h3>${esc(work.title)}</h3>
      <p>${esc(work.description[lang])}</p>
    </a>`).join('\n');

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(copy.siteTitle)}</title>
  <meta name="description" content="${esc(copy.seoDescription)}" />
  ${verificationMetaTags()}
  ${themeHeadScript()}
  <link rel="canonical" href="${canonicalUrl}" />
  <link rel="alternate" hreflang="x-default" href="https://aimake.cc/" />
  ${langs.map((l) => `<link rel="alternate" hreflang="${UI_COPY[l].htmlLang}" href="https://aimake.cc/${l}/" />`).join('\n  ')}
  <meta property="og:title" content="${esc(copy.siteTitle)}" />
  <meta property="og:description" content="${esc(copy.seoDescription)}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:site_name" content="Aimake" />
  <meta property="og:type" content="website" />
  <meta name="twitter:title" content="${esc(copy.siteTitle)}" />
  <meta name="twitter:description" content="${esc(copy.seoDescription)}" />
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://aimake.cc/' + '#organization',
        name: 'Aimake',
        url: 'https://aimake.cc/',
        logo: 'https://aimake.cc/' + 'brand/icons/icon-192.png',
        founder: { '@id': 'https://chico.aimake.cc/#person' },
        sameAs: ['https://github.com/chicogong/aimake-studio'],
      },
      {
        '@type': 'SoftwareApplication',
        name: 'Aimake Studio',
        url: 'https://aimake.cc/',
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'macOS, Web',
        softwareVersion: '2.1.2',
        license: 'https://opensource.org/licenses/MIT',
        isBasedOn: { '@id': 'https://aimake.cc/#source' },
        description: copy.seoDescription,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@id': 'https://chico.aimake.cc/#person' },
        publisher: { '@id': 'https://aimake.cc/' + '#organization' },
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': 'https://aimake.cc/#source',
        name: 'Aimake Studio',
        codeRepository: 'https://github.com/chicogong/aimake-studio',
        license: 'https://opensource.org/licenses/MIT',
        programmingLanguage: 'TypeScript',
        author: { '@id': 'https://chico.aimake.cc/#person' },
      },
      {
        '@type': 'Person',
        '@id': 'https://chico.aimake.cc/#person',
        name: 'Chico Gong',
        alternateName: 'chicogong',
        url: 'https://chico.aimake.cc/',
        sameAs: [
          'https://github.com/chicogong',
          'https://blog.aimake.cc/',
          'https://products.aimake.cc/',
          'https://books.aimake.cc/',
        ],
      },
      {
        '@type': 'WebSite',
        name: 'Aimake Studio',
        url: canonicalUrl,
        inLanguage: copy.htmlLang,
        description: copy.seoDescription,
        publisher: { '@id': 'https://aimake.cc/' + '#organization' },
      },
    ],
  }).replace(/</g, '\\u003c')}</script>
  <style>${sharedSiteCss()}</style>
</head>
<body class="is-loading">
  ${renderTopNav(lang)}

  <!-- HERO -->
  <header class="hero">
    <div class="container hero-split">
      <div>
        <div class="hero-eyebrow"><span class="pulse-dot" aria-hidden="true"></span><span>${esc(heroMetaLabels.eyebrow)}</span></div>
        <h1 class="hero-headline">
          <span>${esc(copy.heroTitleMain)}</span>
          <span class="hero-headline-accent">${esc(copy.heroTitleAccent)}</span>
        </h1>
        <p class="lead">${copy.heroSub.map(line => `<span>${esc(line)}</span>`).join(' ')}</p>
        <div class="hero-cta-group">
          <a class="btn-primary" href="/playground/">
            ${esc(copy.primaryCta)} <span aria-hidden="true">→</span>
          </a>
          <a class="btn-secondary" href="${MACOS_RELEASE_URL}">${esc(copy.downloadCta)}</a>
        </div>
        <a class="hero-workspace-link" href="${journalDownloadPath}" download>${esc(sampleDownload)}</a>
        <div class="hero-proof-row">
          ${heroMetaLabels.proofs.map((item) => `<span class="hero-proof-chip">${esc(item)}</span>`).join('')}
        </div>
      </div>
      ${heroWork ? `
      <figure class="hero-sample"${featuredWorks.length ? '' : ' id="works"'}>
        <a class="hero-sample-art" href="${esc(featuredWorkPagePath(heroWork))}" aria-label="${esc(heroWork.title)}">
          <span class="hero-sample-badge" aria-hidden="true">deck.md → 3:4 PNG</span>
          <img class="hero-sample-cover" src="${esc(heroWork.coverUrl)}" width="768" height="1024" fetchpriority="high" alt="${esc(copy.heroSample.coverAlt)}">
          <img class="hero-sample-checklist" src="${esc(heroWork.secondaryCoverUrl || '')}" width="690" height="920" alt="${esc(copy.heroSample.checklistAlt)}">
        </a>
        <figcaption>
          <span class="hero-sample-details"><strong>${esc(copy.heroSample.title)}</strong> ${esc(copy.heroSample.details)} · <time datetime="${esc(heroWork.news.publishedAt)}">${esc(heroWork.news.publishedAt)}</time></span>
          <a class="hero-sample-link" href="${esc(featuredWorkUrl(heroWork))}">${esc(copy.heroSample.action)} <span aria-hidden="true">↗</span></a>
        </figcaption>
      </figure>` : ''}
    </div>
  </header>

  <!-- PRODUCT PROMO VIDEO -->
  <section id="promo-video" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">${esc(promoVideoLabels.eyebrow)}</div>
        <h2>${esc(promoVideoLabels.heading)}</h2>
        <p>${esc(promoVideoLabels.sub)}</p>
      </div>
      <div class="promo-video-shell">
        <div class="promo-video-bar" aria-hidden="true">
          <span class="promo-video-dots"><span></span><span></span><span></span></span>
          <span>Aimake Studio · Product Film</span>
          <span class="promo-video-spec">16:9 · 1080p</span>
        </div>
        <video
          controls
          playsinline
          preload="metadata"
          crossorigin="anonymous"
          poster="${MEDIA_CDN_BASE}/covers/aimake-studio/cover-16x9.png"
          src="${MEDIA_CDN_BASE}/videos/aimake-studio/v5-light-narrated/promo.mp4"
          aria-label="${esc(promoVideoLabels.aria)}"
        >
          <track kind="subtitles" src="${MEDIA_CDN_BASE}/videos/aimake-studio/v5-light-narrated/subtitles.vtt" srclang="zh" label="中文字幕" />
        </video>
      </div>
    </div>
  </section>

  ${featuredWorks.length ? `
  <section id="works" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(worksLabels.heading)}</h2>
      </div>
      <div class="works-grid">
        ${featuredWorksHtml}
      </div>
    </div>
  </section>` : ''}

  <!-- SYMMETRICAL 2x2 FLYWHEEL + PRIVACY VAULT -->
  <section id="flywheel" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">THE 4-STAGE CREATIVE FLYWHEEL</div>
        <h2>${esc(copy.flywheelHeading)}</h2>
        <p>${esc(copy.flywheelSub)}</p>
      </div>
      <div class="bento-grid">${bentoHtml}</div>
      ${vaultBannerHtml}
    </div>
  </section>

  <section id="radar" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(newsLabels.heading)}</h2>
        <a href="/api/radar.json">${esc(newsLabels.json)} ↗</a>
      </div>
      <div class="radar-grid" id="landing-radar-grid">
        ${radarCardsHtml}
      </div>
      <p id="news-empty"${featuredWorks.length ? ' hidden' : ''}>${esc(newsLabels.empty)}</p>
    </div>
  </section>

  <!-- INTERACTIVE CLI & MCP TERMINAL PREVIEW -->
  <section id="cli" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(copy.terminalHeading)}</h2>
        <p>${esc(copy.terminalSub)}</p>
      </div>

      <div class="terminal-shell">
        <div class="terminal-tabs">
          ${copy.terminalScenarios
            .map(
              (sc, idx) =>
                `<button type="button" class="terminal-tab-btn ${idx === 0 ? 'active' : ''}" aria-pressed="${idx === 0}" data-scenario-id="${esc(sc.id)}">${esc(sc.label)}</button>`
            )
            .join('')}
        </div>

        <div class="terminal-prompt-bar">
          <div class="terminal-prompt-cmd">
            <span id="terminal-active-cmd" data-command-text>${esc(firstScenario.cmd)}</span>
          </div>
          <button type="button" class="btn-copy-cmd" id="btn-copy-terminal" data-copy="${esc(firstScenario.cmd)}">
            <svg id="copy-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>${esc(copy.cliCopyButton)}</span>
          </button>
        </div>

        <pre class="terminal-output" id="terminal-active-output">${esc(firstScenario.output)}</pre>
        <div class="terminal-desc-foot" id="terminal-active-desc">${esc(firstScenario.desc)}</div>
      </div>
    </div>
  </section>

  <!-- TEMPLATE MARKETPLACE & ONE-CLICK REMIX -->
  <section id="templates" class="section-block">
    <div class="container">
      <div class="section-head">
        <h2>${esc(copy.galleryHeading)}</h2>
        <p>${esc(copy.gallerySub)}</p>
      </div>

      <div class="market-controls">
        <input id="site-market-search" type="search" placeholder="${esc(copy.searchTemplates)}" aria-label="${esc(copy.searchTemplates)}" aria-controls="site-market-grid" />
        <div id="site-market-filters">${filterButtons}</div>
      </div>
      <p id="site-market-empty" role="status" hidden>${esc(copy.noTemplates)}</p>
      <div class="grid" id="site-market-grid">${cardsHtml}</div>
      ${
        templates.length > INITIAL_VISIBLE_TEMPLATES
          ? `<div class="section-expand-wrap" id="templates-expand-wrap">
        <button type="button" class="btn-expand-more" id="btn-expand-templates" aria-expanded="false" aria-controls="site-market-grid" data-txt-open="${esc(copy.tplExpandAll.replace('{total}', String(templates.length)).replace('{rem}', String(templates.length - INITIAL_VISIBLE_TEMPLATES)))}" data-txt-close="${esc(copy.tplCollapse.replace('{count}', String(INITIAL_VISIBLE_TEMPLATES)))}">
          <span>${esc(copy.tplExpandAll.replace('{total}', String(templates.length)).replace('{rem}', String(templates.length - INITIAL_VISIBLE_TEMPLATES)))}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>`
          : ''
      }

      <div style="margin-top:46px;">
        <div class="eyebrow" style="margin-bottom:12px;">VERSIONED INDUSTRY PACKS (SHA-256 VERIFIED)</div>
        <div class="pillars-grid">${packsHtml}</div>
      </div>
    </div>
  </section>

  <!-- AIMAKE PRODUCT FAMILY -->
  <section id="ecosystem" class="section-block">
    <div class="container">
      <div class="section-head">
        <div class="eyebrow">AIMAKE ECOSYSTEM</div>
        <h2>${esc(copy.familyHeading)}</h2>
        <p>${esc(copy.familySub)}</p>
      </div>
      <div class="family-grid">
        ${copy.ecosystemCards
          .map(
            (card) => `
        <div class="family-card">
          <div>
            <span class="family-badge">${esc(card.badge)}</span>
            <h3 style="margin:12px 0 8px;font-size:18px;">${esc(card.title)}</h3>
            <p style="margin:0;color:var(--muted);font-size:13.5px;line-height:1.6;">${esc(card.desc)}</p>
          </div>
          <a class="btn-secondary" style="width:fit-content;height:36px;" href="${esc(card.href)}"${card.isExternal ? ' target="_blank" rel="noopener"' : ''}>${esc(card.cta)}</a>
        </div>`
          )
          .join('\n')}
      </div>
    </div>
  </section>

  <!-- FOOTER -->
  <footer>
    <div class="container">
      <div class="footer-cols">
        <div class="footer-col">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
            ${renderBrandTokenSvg(24)}
            <strong style="font-size:15px;color:var(--ink);">Aimake Studio</strong>
          </div>
          <p style="font-size:13px;line-height:1.6;color:var(--muted);margin:0 0 16px;">
            ${esc(copy.heroSub[0])}
          </p>
        </div>

        <div class="footer-col">
          <h4>${esc(copy.navPlayground)}</h4>
          <ul>
            <li><a href="/playground/">${esc(copy.primaryCta)}</a></li>
            <li><a href="#works">${esc(copy.navWorks)}</a></li>
            <li><a href="#templates">${esc(copy.navTemplates)}</a></li>
            <li><a href="${MACOS_RELEASE_URL}">${esc(copy.downloadCta)}</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>${esc(copy.resources)}</h4>
          <ul>
            <li><a href="#radar">${esc(copy.navRadar)}</a></li>
            <li><a href="#cli">${esc(copy.navCli)}</a></li>
            <li><a href="#ecosystem">${esc(copy.familyHeading)}</a></li>
            <li><a href="https://github.com/chicogong/aimake-studio">GitHub</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>${esc(copy.language)}</h4>
          <ul>${langs.map(code => `<li><a href="/${code}/" lang="${UI_COPY[code].htmlLang}"${code === lang ? ' aria-current="page"' : ''}>${languages[code]}</a></li>`).join('')}</ul>
        </div>
      </div>
      <div class="footer-bottom-bar">
        <div>© 2026 Aimake Studio</div>
      </div>
    </div>
  </footer>

  <!-- TOAST -->
  ${commandCopyControls(copy)}

  <script>
    (function () {
      requestAnimationFrame(function () {
        document.body.classList.remove('is-loading');
      });

      // Toast notification helper
      // Terminal scenarios interactive tabs
      var scenarios = ${JSON.stringify(copy.terminalScenarios)};
      var scenarioTabBtns = document.querySelectorAll('.terminal-tab-btn');
      var termCmdEl = document.getElementById('terminal-active-cmd');
      var termOutputEl = document.getElementById('terminal-active-output');
      var termDescEl = document.getElementById('terminal-active-desc');
      var btnCopyTerminal = document.getElementById('btn-copy-terminal');

      scenarioTabBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          scenarioTabBtns.forEach(function (b) {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
          });
          var scId = btn.getAttribute('data-scenario-id');
          var activeSc = scenarios.find(function (s) { return s.id === scId; }) || scenarios[0];
          if (termCmdEl) termCmdEl.textContent = activeSc.cmd;
          if (termOutputEl) termOutputEl.textContent = activeSc.output;
          if (termDescEl) termDescEl.textContent = activeSc.desc;
          if (btnCopyTerminal) btnCopyTerminal.setAttribute('data-copy', activeSc.cmd);
        });
      });

      // Template Marketplace search, category filter & expand/collapse
      var searchEl = document.getElementById('site-market-search');
      var filterBtns = document.querySelectorAll('#site-market-filters [data-filter-cat]');
      var cards = document.querySelectorAll('[data-market-card]');
      var btnExpandTpl = document.getElementById('btn-expand-templates');
      var tplExpandWrap = document.getElementById('templates-expand-wrap');
      var emptyResult = document.getElementById('site-market-empty');
      var activeCat = 'all';
      var tplExpanded = false;

      function applyMarketFilter() {
        var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
        var tokens = q.split(/\\s+/).filter(Boolean);
        var isFiltering = activeCat !== 'all' || tokens.length > 0;
        var matchingCards = 0;
        cards.forEach(function (card) {
          var cat = card.getAttribute('data-cat') || '';
          var hay = card.getAttribute('data-search') || '';
          var okCat = activeCat === 'all' || cat === activeCat;
          var okQ = tokens.every(function (term) { return hay.includes(term); });
          var isExtra = card.getAttribute('data-extra-tpl') === 'true';
          if (okCat && okQ) {
            matchingCards++;
            card.style.display = 'flex';
            if (isExtra) {
              if (isFiltering || tplExpanded) {
                card.classList.remove('is-collapsed-extra');
              } else {
                card.classList.add('is-collapsed-extra');
              }
            }
          } else {
            card.style.display = 'none';
          }
        });
        if (emptyResult) emptyResult.hidden = matchingCards > 0;
        if (tplExpandWrap) {
          tplExpandWrap.style.display = isFiltering ? 'none' : 'flex';
        }
      }

      if (searchEl) searchEl.addEventListener('input', applyMarketFilter);
      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          filterBtns.forEach(function (option) { option.setAttribute('aria-pressed', String(option === btn)); });
          activeCat = btn.getAttribute('data-filter-cat') || 'all';
          applyMarketFilter();
        });
      });
      if (btnExpandTpl) {
        btnExpandTpl.addEventListener('click', function () {
          tplExpanded = !tplExpanded;
          btnExpandTpl.setAttribute('aria-expanded', String(tplExpanded));
          var labelSpan = btnExpandTpl.querySelector('span');
          var iconSvg = btnExpandTpl.querySelector('svg');
          if (labelSpan) labelSpan.textContent = btnExpandTpl.getAttribute(tplExpanded ? 'data-txt-close' : 'data-txt-open');
          if (iconSvg) iconSvg.style.transform = tplExpanded ? 'rotate(180deg)' : '';
          applyMarketFilter();
        });
      }

      var now = Date.now();
      document.querySelectorAll('[data-news-expires]').forEach(function(item) {
        item.hidden = Number(item.dataset.newsExpires) <= now;
      });
      var newsEmpty = document.getElementById('news-empty');
      if (newsEmpty) newsEmpty.hidden = Boolean(document.querySelector('#radar .radar-card:not([hidden])'));
      var works = document.querySelector('section#works');
      if (works && !works.querySelector('.featured-work:not([hidden])')) {
        works.hidden = true;
        var showcase = document.querySelector('.hero-sample');
        if (showcase) {
          works.removeAttribute('id');
          showcase.id = 'works';
        }
      }
    })();
  </script>
</body>
</html>`;
}

export async function buildStaticSite(outDir: string, { asOf = new Date() }: { asOf?: Date } = {}): Promise<{
  pagesWritten: number;
  sitemapUrlCount: number;
}> {
  const catalog = await listMarketplaceCatalog();
  const templates = catalog.templates;
  const packs = catalog.packs;
  const langs = Object.keys(languages) as SiteLang[];
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(path.join(outDir, 'brand'), { recursive: true });

  // Copy comprehensive official brand assets from assets/brand
  const brandSrc = path.resolve(PACKAGE_ROOT, 'assets/brand');
  try {
    await fs.cp(brandSrc, path.join(outDir, 'brand'), { recursive: true });
    // Also copy icons/icon-192.png to brand/icon-192.png for backwards compatibility
    await fs.copyFile(
      path.join(brandSrc, 'icons/icon-192.png'),
      path.join(outDir, 'brand/icon-192.png')
    );
  } catch {
    // Fallback minimal valid 1x1 PNG if built outside full workspace
    const minimalPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    await fs.writeFile(path.join(outDir, 'brand', 'icon-192.png'), minimalPng);
  }

  const [featuredWorks] = await Promise.all([buildFeaturedWorks(PACKAGE_ROOT, outDir), writeJournalDownload(outDir)]);
  const currentWorks = recentNews(featuredWorks, asOf);
  // The showcase is a dated example. Only the radar and the recent-work shelf expire.
  const heroWork = featuredWorks.find((work): work is FeaturedNewsWork => work.key === 'bonsai_27b'
    && Boolean(work.secondaryCoverUrl) && !!work.news && work.news.publishedAt <= asOf.toISOString().slice(0, 10));

  const urls: string[] = [
    'https://aimake.cc/',
    'https://aimake.cc/playground/',
    'https://aimake.cc/studio/',
  ];
  let pagesWritten = 0;

  // A shared work remains readable after its topic leaves the rolling news list.
  for (const work of featuredWorks) {
    if (!work.news || work.news.publishedAt > asOf.toISOString().slice(0, 10)) continue;
    await writeFeaturedWorkPage(outDir, { ...work, news: work.news });
    urls.push('https://aimake.cc' + featuredWorkPagePath(work));
    pagesWritten++;
    if (work.notes) {
      urls.push('https://aimake.cc' + work.notes.url);
      pagesWritten++;
    }
  }

  // Generate interactive Web Studio & Playground
  const playgroundHtml = await buildWebPlaygroundHtml(templates, PACKAGE_ROOT, {
    brandMark: renderBrandTokenSvg(23, false),
    featuredWorks,
    asOf,
  });
  const playgroundDir = path.join(outDir, 'playground');
  await fs.mkdir(playgroundDir, { recursive: true });
  await fs.writeFile(path.join(playgroundDir, 'index.html'), playgroundHtml, 'utf8');
  pagesWritten++;

  // Copy template preview thumbnails for Playground 36-template drawer
  for (const tpl of templates) {
    const srcPreview = path.join(PACKAGE_ROOT, 'templates', tpl.id, 'preview.png');
    if (fsSync.existsSync(srcPreview)) {
      const destSiteDir = path.join(outDir, 'templates', tpl.id);
      await fs.mkdir(destSiteDir, { recursive: true });
      await fs.copyFile(srcPreview, path.join(destSiteDir, 'preview.png'));
      const destPgDir = path.join(playgroundDir, 'templates', tpl.id);
      await fs.mkdir(destPgDir, { recursive: true });
      await fs.copyFile(srcPreview, path.join(destPgDir, 'preview.png'));
    }
  }

  const studioDir = path.join(outDir, 'studio');
  await fs.mkdir(studioDir, { recursive: true });
  await fs.writeFile(path.join(studioDir, 'index.html'), playgroundHtml, 'utf8');
  pagesWritten++;

  for (const lang of langs) {
    const copy = UI_COPY[lang];
    const langDir = path.join(outDir, lang);
    await fs.mkdir(path.join(langDir, 'templates'), { recursive: true });

    const indexHtml = renderLandingHtml(lang, templates, packs, `https://aimake.cc/${lang}/`, currentWorks, heroWork);
    await fs.writeFile(path.join(langDir, 'index.html'), indexHtml, 'utf8');
    urls.push(`https://aimake.cc/${lang}/`);
    pagesWritten++;

    if (lang === 'zh') {
      const rootHtml = renderLandingHtml('zh', templates, packs, 'https://aimake.cc/', currentWorks, heroWork);
      await fs.writeFile(path.join(outDir, 'index.html'), rootHtml, 'utf8');
      pagesWritten++;
    }

    for (const tpl of templates) {
      const tplSlugDir = path.join(langDir, 'templates', tpl.id);
      await fs.mkdir(tplSlugDir, { recursive: true });

      const sampleDeck = createSampleDeckForTemplate(tpl, lang);
      const { html: previewDoc } = await compileDeckToHtml(sampleDeck, { editable: false });
      await fs.writeFile(path.join(tplSlugDir, 'preview.html'), previewDoc, 'utf8');

      const detailCliCmd = `aimake remix ${tpl.id} --deck my.deck.md`;
      const seoPage = `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}</title>
  <meta name="description" content="${esc(tpl.description[lang])}" />
  ${verificationMetaTags()}
  ${themeHeadScript()}
  <link rel="canonical" href="https://aimake.cc/${lang}/templates/${tpl.id}/" />
  ${langs.map((l) => `<link rel="alternate" hreflang="${UI_COPY[l].htmlLang}" href="https://aimake.cc/${l}/templates/${tpl.id}/" />`).join('\n  ')}
  <meta property="og:title" content="${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}" />
  <meta property="og:description" content="${esc(tpl.description[lang])}" />
  <meta property="og:url" content="https://aimake.cc/${lang}/templates/${tpl.id}/" />
  <meta property="og:site_name" content="Aimake" />
  <meta property="og:type" content="website" />
  <meta name="twitter:title" content="${esc(tpl.name[lang])} — Aimake #${esc(tpl.id)}" />
  <meta name="twitter:description" content="${esc(tpl.description[lang])}" />
  <style>${sharedSiteCss()}
    .detail-layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 28px; padding: 36px 0 72px; }
    .detail-layout > * { min-width: 0; max-width: 100%; }
    @media (max-width: 900px) {
      .detail-layout { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 20px 0 48px; }
      .preview-box { height: 460px; }
    }
    .preview-box { background: var(--bg-obsidian-deep); border: var(--hairline-dark); border-radius: 14px; overflow: hidden; height: 680px; box-shadow: var(--shadow-stage); width: 100%; }
    .preview-box iframe { width: 100%; height: 100%; border: none; display: block; }
    .info-panel { background: var(--surface); backdrop-filter: blur(20px); border: 1px solid var(--border); border-radius: 14px; padding: 24px; height: fit-content; box-shadow: 0 16px 40px rgba(0,0,0,0.35); width: 100%; }
    .detail-cli-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin: 0;
      background: var(--bg);
      padding: 9px 11px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      font-family: var(--mono);
      font-size: 11.5px;
      color: var(--code-ink);
      cursor: pointer;
      width: 100%;
      text-align: left;
      transition: border-color 0.15s ease;
    }
    .detail-cli-row:hover { border-color: var(--cobalt); }
    .detail-cli-code { min-width: 0; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
    .detail-cli-code::-webkit-scrollbar { display: none; }
    .detail-formats { display: flex; flex-wrap: wrap; gap: 6px; }
  </style>
</head>
<body>
  ${renderTopNav(lang, `templates/${tpl.id}/`)}
  <main class="container detail-layout">
    <div class="preview-box">
      <iframe src="./preview.html" title="${esc(tpl.name[lang])}" style="background-color:#07090e;" allowtransparency="true"></iframe>
    </div>
    <aside class="info-panel">
      <div class="eyebrow">#${esc(tpl.id)} · ${esc(tpl.aspect)}</div>
      <h1 style="font-size:23px;margin:10px 0 12px;font-weight:700;line-height:1.3;">${esc(tpl.name[lang])}</h1>
      <p style="color:var(--muted);font-size:14px;line-height:1.65;margin:0;">${esc(tpl.description[lang])}</p>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
        <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">${esc(copy.specLabel)}</div>
        <div style="font-family:var(--mono);font-size:13px;font-weight:600;color:var(--code-ink);">${tpl.width} × ${tpl.height}px (${esc(tpl.aspect)})</div>
      </div>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">${esc(copy.deliverablesLabel)}</div>
        <div class="detail-formats">
          ${tpl.supportedFormats.map((f) => `<span class="fmt-tag">${esc(f.toUpperCase())}</span>`).join('')}
        </div>
      </div>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);font-size:13px;">
        <span style="color:var(--muted);">${esc(copy.designerLabel)}:</span>
        <strong> ${esc(tpl.contributor.name)}</strong>
        <span style="color:var(--muted);font-family:var(--mono);font-size:11px;"> · v${esc(tpl.version)}</span>
      </div>
      <div style="margin-top:20px;display:flex;flex-direction:column;gap:9px;">
        <a class="btn-primary" style="width:100%;justify-content:center;" href="/playground/?template=${esc(tpl.id)}">${esc(copy.detailCtaPlayground)}</a>
        <a class="btn-secondary" style="width:100%;justify-content:center;" href="aimake://remix?template=${esc(tpl.id)}">${esc(copy.detailCtaDesktop)}</a>
        <button type="button" class="detail-cli-row" id="detail-cli-copy" data-copy="${esc(detailCliCmd)}" title="${esc(copy.cliCopyButton)}">
          <span class="detail-cli-code" data-command-text>${esc(detailCliCmd)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;opacity:0.7;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <a class="btn-secondary" style="width:100%;justify-content:center;" href="/${lang}/#templates">← ${esc(copy.navTemplates)}</a>
      </div>
    </aside>
  </main>
  ${commandCopyControls(copy)}

</body>
</html>`;

      await fs.writeFile(path.join(tplSlugDir, 'index.html'), seoPage, 'utf8');
      urls.push(`https://aimake.cc/${lang}/templates/${tpl.id}/`);
      pagesWritten += 2;
    }
  }

  // Generate public static remote radar API (https://aimake.cc/api/radar.json)
  const apiDir = path.join(outDir, 'api');
  await fs.mkdir(apiDir, { recursive: true });
  const radarApiDir = path.join(apiDir, 'radar');
  await fs.mkdir(radarApiDir, { recursive: true });

  const radarItems = currentWorks.map((work) => ({
    id: work.key,
    title: work.title,
    source: work.news.publisher,
    url: work.news.sourceUrl,
    discussionUrl: work.news.discussionUrl,
    workUrl: 'https://aimake.cc' + featuredWorkPagePath(work),
    publishedAt: work.news.publishedAt,
    summary: work.description.zh,
    category: 'ai-tech',
    suggestedTemplate: work.template,
    suggestedAspectRatio: work.aspect,
  }));
  const radarPayload = {
    status: 'ok',
    updatedAt: asOf.toISOString(),
    source: 'Aimake editorial selections',
    homepage: 'https://aimake.cc',
    endpoints: {
      radar: 'https://aimake.cc/api/radar.json',
      health: 'https://aimake.cc/api/health.json',
    },
    total: radarItems.length,
    items: radarItems,
  };
  const radarJson = JSON.stringify(radarPayload, null, 2);
  await fs.writeFile(path.join(apiDir, 'radar.json'), radarJson, 'utf8');
  await fs.writeFile(path.join(radarApiDir, 'index.json'), radarJson, 'utf8');
  const revision = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  await fs.writeFile(
    path.join(apiDir, 'health.json'),
    JSON.stringify({ status: 'ok', service: 'aimake-radar-api', timestamp: Date.now(), revision: /^[0-9a-f]{40}$/i.test(revision || '') ? revision : undefined }, null, 2),
    'utf8'
  );
  urls.push('https://aimake.cc/api/radar.json');

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  await fs.writeFile(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(outDir, 'CNAME'), 'aimake.cc\n', 'utf8');
  await fs.writeFile(
    path.join(outDir, 'robots.txt'),
    'User-agent: *\nAllow: /\nSitemap: https://aimake.cc/sitemap.xml\n',
    'utf8'
  );
  const llmsTxt = [
    '# Aimake Studio (aimake.cc)',
    '',
    '> MIT-licensed, local-first multimodal creative studio & LLM Wiki workspace by Chico Gong.',
    '> Author one plain-Markdown storyboard (.deck.md) and compile natively to 3x social cards (PNG), 100% inline WeChat HTML, vector PDF, editable OOXML PPTX, and 60fps narrated MP4.',
    '',
    '## Core Entrypoints',
    '- Homepage (ZH): https://aimake.cc/zh/',
    '- Homepage (EN): https://aimake.cc/en/',
    '- Homepage (JA): https://aimake.cc/ja/',
    '- Homepage (KO): https://aimake.cc/ko/',
    '- Web Playground (Zero-install): https://aimake.cc/playground/',
    '- Sitemap: https://aimake.cc/sitemap.xml',
    '- Radar JSON API: https://aimake.cc/api/radar.json',
    '',
    '## Open Source & Desktop',
    `- Built-in Marketplace: ${templates.length} parametric design templates & ${packs.length} versioned industry packs`,
    '- GitHub Repository (MIT): https://github.com/chicogong/aimake-studio',
    '- macOS Preview Releases: https://github.com/chicogong/aimake-studio/releases/latest',
    '- Agent Protocols: CLI (--json), MCP (stdio), and experimental ACP',
    '',
    '## Author & Ecosystem',
    '- Author: Chico Gong (https://chico.aimake.cc/)',
    '- Engineering Blog: https://blog.aimake.cc/',
    '- Products Hub: https://products.aimake.cc/',
    '- Open-Source Book (Illustrated Agent Systems): https://books.aimake.cc/',
    '',
  ].join('\n');
  await fs.writeFile(path.join(outDir, 'llms.txt'), llmsTxt, 'utf8');
  await fs.writeFile(
    path.join(outDir, '8d470adea45f876b543ff67d291aa27f.txt'),
    '8d470adea45f876b543ff67d291aa27f',
    'utf8'
  );
  await fs.writeFile(
    path.join(outDir, 'vercel.json'),
    JSON.stringify(
      {
        cleanUrls: true,
        trailingSlash: true,
        headers: [
          {
            source: '/(.*)',
            headers: [
              { key: 'X-Content-Type-Options', value: 'nosniff' },
              { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            ],
          },
        ],
      },
      null,
      2
    ),
    'utf8'
  );

  return { pagesWritten, sitemapUrlCount: urls.length };
}
