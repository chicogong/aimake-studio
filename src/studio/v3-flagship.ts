import type { CreatorProfile, ProductBrand } from './v3-media-hub.js';

export interface FlagshipTemplateSpec {
  id: string;
  nameZh: string;
  nameEn: string;
  roleZh: string;
  defaultAspect: '3:4' | '4:5' | '16:9' | '9:16' | '1:1';
  supportedAspects: Array<'3:4' | '4:5' | '16:9' | '9:16' | '1:1'>;
  theme: 'light' | 'dark' | 'paper';
  tags: string[];
}

export const V3_FLAGSHIP_TEMPLATES: FlagshipTemplateSpec[] = [
  {
    id: 'xhs-swiss-grid',
    nameZh: '瑞士编辑杂志卡',
    nameEn: 'Swiss Editorial Magazine Card',
    roleZh: '小红书 / 社媒干货主力（3:4）',
    defaultAspect: '3:4',
    supportedAspects: ['3:4', '4:5', '1:1'],
    theme: 'light',
    tags: ['xiaohongshu', 'editorial', 'swiss', 'card'],
  },
  {
    id: 'ppt-tech-architecture',
    nameZh: '极客白板架构图',
    nameEn: 'Geek Whiteboard Architecture',
    roleZh: '硬核技术拆解与系统架构（16:9 / 4:5）',
    defaultAspect: '16:9',
    supportedAspects: ['16:9', '4:5', '3:4'],
    theme: 'light',
    tags: ['architecture', 'diagram', 'tech', 'whiteboard'],
  },
  {
    id: 'apple-bento-launch',
    nameZh: '苹果风 Bento 发布会',
    nameEn: 'Apple Bento Launch Keynote',
    roleZh: '产品核心卖点与发布演示（16:9）',
    defaultAspect: '16:9',
    supportedAspects: ['16:9', '3:4'],
    theme: 'light',
    tags: ['apple', 'bento', 'launch', 'product'],
  },
  {
    id: 'apple-dark-keynote',
    nameZh: '暗黑剧场产品发布',
    nameEn: 'Dark Cinema Product Keynote',
    roleZh: 'AI 工具 / 开发者硬核发布（16:9）',
    defaultAspect: '16:9',
    supportedAspects: ['16:9', '9:16'],
    theme: 'dark',
    tags: ['dark', 'cinema', 'ai', 'developer'],
  },
  {
    id: 'linkedin-exec-carousel',
    nameZh: '欧美创人滑动卡',
    nameEn: 'Founder Carousel Deck',
    roleZh: 'X / LinkedIn 英文与双语传播（4:5）',
    defaultAspect: '4:5',
    supportedAspects: ['4:5', '3:4', '1:1'],
    theme: 'light',
    tags: ['linkedin', 'x', 'carousel', 'en'],
  },
  {
    id: 'ppt-executive-16x9',
    nameZh: '高密度商业简报 PPT',
    nameEn: 'Executive Consulting Brief',
    roleZh: '可编辑 PPTX 与季度数据汇报（16:9）',
    defaultAspect: '16:9',
    supportedAspects: ['16:9'],
    theme: 'light',
    tags: ['executive', 'ppt', 'kpi', 'report'],
  },
  {
    id: 'wechat-editorial-article',
    nameZh: '暖纸人文长图文',
    nameEn: 'Warm Paper Editorial',
    roleZh: '公众号专栏与深度叙事（3:4）',
    defaultAspect: '3:4',
    supportedAspects: ['3:4', '4:5'],
    theme: 'paper',
    tags: ['wechat', 'editorial', 'paper', 'longform'],
  },
  {
    id: 'video-brand-cover',
    nameZh: '品牌视频统一封面',
    nameEn: 'Unified Brand Video Cover',
    roleZh: 'AI 视频一键套品牌封面（16:9 / 9:16）',
    defaultAspect: '16:9',
    supportedAspects: ['16:9', '9:16'],
    theme: 'dark',
    tags: ['video', 'cover', 'thumbnail', 'brand'],
  },
];

/**
 * Shared Base Typography & Adaptive Grid guardrails injected across all compiled decks.
 * Prevents KPI value/delta inline collision, enforces 2x2 grid for 4 KPI cards,
 * enforces CJK line-break rules, and applies tabular numerals.
 */
export const V3_BASE_TYPOGRAPHY_CSS = `
  .aimake-slide {
    line-break: strict;
    text-rendering: optimizeLegibility;
  }
  .aimake-slide .metric-val,
  .aimake-slide .page-index {
    font-variant-numeric: tabular-nums;
  }
  .aimake-slide .metric-val {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    line-height: 1.08;
  }
  .aimake-slide .metric-val > span {
    display: block;
  }
  .aimake-slide .metrics-grid:has(> :nth-child(2):last-child) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .aimake-slide .metrics-grid:has(> :nth-child(3):last-child) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .aimake-slide .metrics-grid:has(> :nth-child(4):last-child) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export function buildBrandInjectionCss(brand?: ProductBrand, creator?: CreatorProfile): string {
  const accent = brand?.tokens?.accent || '#2563EB';
  const primary = brand?.tokens?.primary || '#111827';
  const brandName = brand?.name || 'Aimake';
  const watermark = brand?.watermarkText || (creator?.handle ? `${brandName} · ${creator.handle}` : brandName);
  const safeWatermark = watermark.replace(/["\\]/g, '');
  return `
  :root {
    --brand-primary: ${primary};
    --brand-accent: ${accent};
    --accent: ${accent};
  }
  .aimake-slide[data-brand-injected="true"] .footer-bar > span:last-child::before {
    content: "${safeWatermark} · ";
    opacity: 0.82;
  }
`;
}
