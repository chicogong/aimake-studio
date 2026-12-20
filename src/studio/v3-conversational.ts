import fs from 'node:fs/promises';
import path from 'node:path';
import {
  importExternalAsset,
  type CreatorProfile,
  type ProductBrand,
  type StudioAsset,
  type V3BrandStore,
} from './v3-media-hub.js';
import { V3_FLAGSHIP_TEMPLATES } from './v3-flagship.js';

export interface SmartConfirmPlan {
  prompt: string;
  productId: string;
  productName: string;
  kind: 'deck' | 'video-cover';
  templateId: string;
  templateNameZh: string;
  aspectRatio: '3:4' | '4:5' | '16:9' | '9:16' | '1:1';
  locale: 'zh-CN' | 'en';
  pageCount: number;
  title: string;
}

export function planFromPrompt(
  prompt: string,
  brands: V3BrandStore,
  selectedProductId?: string
): SmartConfirmPlan {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();

  let matchedBrand: ProductBrand | undefined;
  for (const p of brands.products) {
    if (lower.includes(p.id.toLowerCase()) || lower.includes(p.name.toLowerCase())) {
      matchedBrand = p;
      break;
    }
  }
  if (!matchedBrand && selectedProductId && selectedProductId !== 'all') {
    matchedBrand = brands.products.find((p) => p.id === selectedProductId);
  }
  if (!matchedBrand) {
    matchedBrand = brands.products[0];
  }

  const isEn =
    /\b(en|english|twitter|linkedin|global|launch thread)\b/i.test(cleanPrompt) ||
    (!/[\u4e00-\u9fff]/.test(cleanPrompt) && cleanPrompt.length > 0);
  const locale: 'zh-CN' | 'en' = isEn ? 'en' : 'zh-CN';

  const isVideoCover = /封面|thumbnail|video cover|片头/.test(lower);
  const isVertical = /9:16|竖屏|reels|shorts|抖音/.test(lower);
  const isArch = /架构|白板|原理|系统|diagram|architecture|流程/.test(lower);
  const isDark = /暗黑|剧场|dark|keynote|开发者/.test(lower);
  const isBento = /bento|苹果|发布会|卖点|launch/.test(lower);
  const isExec = /汇报|简报|商业|季度|pptx|executive|数据/.test(lower);
  const isWechat = /公众号|长文|专栏|人文|暖纸|wechat/.test(lower);
  const isCarousel = /linkedin|滑动|x\s|推文|海外|欧美|carousel/.test(lower);

  let templateId = 'xhs-swiss-grid';
  if (isVideoCover) templateId = 'video-brand-cover';
  else if (isArch) templateId = 'ppt-tech-architecture';
  else if (isDark) templateId = 'apple-dark-keynote';
  else if (isBento) templateId = 'apple-bento-launch';
  else if (isExec) templateId = 'ppt-executive-16x9';
  else if (isWechat) templateId = 'wechat-editorial-article';
  else if (isCarousel || isEn) templateId = 'linkedin-exec-carousel';

  const tpl = V3_FLAGSHIP_TEMPLATES.find((t) => t.id === templateId) || V3_FLAGSHIP_TEMPLATES[0];
  let aspectRatio = tpl.defaultAspect;
  if (isVertical) aspectRatio = '9:16';
  else if (/16:9|横屏|宽屏/.test(lower)) aspectRatio = '16:9';
  else if (/3:4|小红书/.test(lower)) aspectRatio = '3:4';
  else if (/4:5/.test(lower)) aspectRatio = '4:5';
  else if (/1:1|方形/.test(lower)) aspectRatio = '1:1';

  const pageMatch = cleanPrompt.match(/(\d+)\s*[页张p]/i);
  const pageCount = isVideoCover
    ? 1
    : pageMatch
      ? Math.max(2, Math.min(8, Number(pageMatch[1])))
      : 4;

  const title = cleanPrompt
    .replace(/^(帮我|请|给|为|make|create)\s*/i, '')
    .slice(0, 44) || `${matchedBrand?.name || 'Aimake'} 宣发作品`;

  return {
    prompt: cleanPrompt,
    productId: matchedBrand?.id || 'aimake-studio',
    productName: matchedBrand?.name || 'Aimake Studio',
    kind: isVideoCover ? 'video-cover' : 'deck',
    templateId: tpl.id,
    templateNameZh: tpl.nameZh,
    aspectRatio,
    locale,
    pageCount,
    title,
  };
}

export function generateMultiPlatformCopies(
  asset: Pick<StudioAsset, 'title' | 'kind' | 'locale' | 'aspectRatio' | 'durationSec' | 'projectId'>,
  brand: ProductBrand,
  creator: CreatorProfile
): NonNullable<StudioAsset['publishCopies']> {
  const tag = brand.name.replace(/\s+/g, '');
  const durationHint = asset.durationSec ? ` (${asset.durationSec}s)` : '';
  const projectHint = asset.projectId ? ` · ${asset.projectId}` : '';

  const xBody =
    asset.locale === 'en'
      ? `Just shipped: ${asset.title}${durationHint}\n\nBuilt for ${brand.name} — ${brand.tagline}.\n\nTry it & let me know what you think.\n\n#${tag} #BuildInPublic #AI`
      : `刚做好一条 ${brand.name}${projectHint} 新宣发：${asset.title}${durationHint}\n\n${brand.tagline}。\n\n欢迎看效果提建议 👇\n#${tag} #IndieHacker #AI`;

  const xhsBody = [
    `${asset.title}`,
    '',
    `这次围绕 ${brand.name}（${brand.tagline}）做了一套可直接发布的视觉资产${durationHint}：`,
    `1. 视觉风格统一注入 ${brand.name} 品牌色与字阶规范`,
    `2. 信息密度克制，首屏 3 秒讲清核心价值`,
    `3. 支持同步复用为 X / 公众号 / B站多端素材`,
    '',
    `作者：${creator.name} (${creator.handle})`,
    `#${tag} #独立开发 #AI工作流 #产品设计`,
  ].join('\n');

  const wechatBody = [
    `【${brand.name}】${asset.title}`,
    '',
    `定位：${brand.tagline}`,
    `摘要：本篇/本片聚焦 ${asset.title}，完整呈现从核心痛点、架构方案到实测效果的一手拆解。`,
  ].join('\n');

  const youtubeBody = [
    `${asset.title} | ${brand.name}`,
    '',
    `${brand.tagline}`,
    `Creator: ${creator.name} (${creator.handle})`,
    `Watermark: ${brand.watermarkText}`,
  ].join('\n');

  return {
    x: { title: asset.title, body: xBody, tags: [tag, 'BuildInPublic', 'AI'] },
    xhs: { title: asset.title, body: xhsBody, tags: [tag, '独立开发', 'AI工作流'] },
    wechat: { title: asset.title, body: wechatBody, tags: [tag] },
    youtube: { title: `${asset.title} | ${brand.name}`, body: youtubeBody, tags: [tag, 'AI'] },
  };
}

function buildBrandedDeckMarkdown(
  plan: SmartConfirmPlan,
  brand: ProductBrand,
  creator: CreatorProfile
): string {
  const fm = [
    '---',
    `title: ${JSON.stringify(plan.title)}`,
    `template: ${plan.templateId}`,
    `aspect: ${plan.aspectRatio}`,
    `locale: ${plan.locale}`,
    `accentColor: ${JSON.stringify(brand.tokens.accent)}`,
    `author: ${JSON.stringify(creator.name)}`,
    `handle: ${JSON.stringify(brand.watermarkText || creator.handle)}`,
    `brand: ${JSON.stringify(brand.name)}`,
    '---',
  ].join('\n');

  if (plan.kind === 'video-cover' || plan.pageCount <= 1) {
    return [
      fm,
      '',
      `<!-- eyebrow: ${brand.name.toUpperCase()} · OFFICIAL VIDEO -->`,
      `# ${plan.title}`,
      `> ${brand.tagline}`,
      '',
            '```metric',
      `- ${plan.locale === 'en' ? 'Product' : '归属产品'}: ${brand.name} (${plan.aspectRatio})`,
      `- ${plan.locale === 'en' ? 'Creator' : '创作者'}: ${creator.name} (${creator.handle})`,
      '```',
      '',
    ].join('\n');
  }

  const isEn = plan.locale === 'en';
  const slides: string[] = [
    [
      `<!-- eyebrow: ${brand.name.toUpperCase()} · LAUNCH -->`,
      `# ${plan.title}`,
      isEn ? `${brand.tagline} — distilled into a clear visual narrative.` : `${brand.tagline}——用清晰克制的艺术排版讲清产品价值。`,
      '',
      '```metric',
      `- ${isEn ? 'Brand System' : '品牌体系'}: ${brand.name} (${plan.aspectRatio})`,
      `- ${isEn ? 'Visual Gate' : '排版门禁'}: 100% (${isEn ? 'Zero overflow' : '零溢出校验'})`,
      `- ${isEn ? 'Channels' : '多端分发'}: 4 (X / XHS / WeChat / YT)`,
      `- ${isEn ? 'Workflow' : '创作流'}: 1-Click (BYOA Ready)`,
      '```',
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'WHY IT MATTERS' : '核心痛点与破局'} -->`,
      `# ${isEn ? 'What changes when the workflow clicks' : '为什么传统宣发方式不再够用'}`,
      '',
      `- ${isEn ? 'Scattered tools break visual consistency across decks and videos' : '图文、视频、配音分散在多个工具，品牌视觉难以统一'}`,
      `- ${isEn ? 'Generic templates bury product taste under noisy chrome' : '泛化模板缺少呼吸感与字阶约束，硬核产品看起来不够高级'}`,
      `- ${isEn ? `${brand.name} unifies brand tokens, media assets, and multi-platform copy` : `${brand.name} 将品牌色标、视频配音与多端文案收拢在同一条流水线`}`,
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'BEFORE VS AFTER' : '方案对比'} -->`,
      `# ${isEn ? `How ${brand.name} elevates every release` : `${brand.name} 如何重构发布体验`}`,
      '',
      `:::compare`,
      `leftTitle: ${isEn ? 'Fragmented Stack' : '传统拼凑流'}`,
      `- ${isEn ? 'Manual resizing per channel' : '每个平台重复调排版与封面'}`,
      `- ${isEn ? 'Videos & voiceovers lost in folders' : '视频与配音散落目录难以复用'}`,
      `rightTitle: ${brand.name}`,
      `- ${isEn ? 'Single source of truth with brand tokens' : '品牌套件自动注入，8 套旗舰模板统一质感'}`,
      `- ${isEn ? 'Video, voiceover, cover & copy bundled' : '视频、配音、封面与四端文案同源打包'}`,
      `:::`,
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'NEXT STEP' : '立即体验'} -->`,
      `# ${isEn ? `Ship your next story with ${brand.name}` : `用 ${brand.name} 发布你的下一件作品`}`,
      '',
      `> "${plan.prompt}"`,
      '',
      `- ${isEn ? 'Double-click any text on stage to refine wording inline' : '在舞台双击任意文字即可就地精修文案'}`,
      `- ${isEn ? 'Switch between 8 flagship templates & aspect ratios in one click' : '顶栏一键切换 8 套旗舰模板与 3:4 / 4:5 / 16:9 画幅'}`,
      `- ${isEn ? 'Open Publish view to copy X, XHS, WeChat & YouTube packages' : '切到发布台即可一键复制 X / 小红书 / 公众号 / YouTube 全套文案'}`,
    ].join('\n'),
  ];

  return `${fm}\n\n${slides.slice(0, plan.pageCount).join('\n\n---\n\n')}\n`;
}

export async function generateBrandedDeckFromPrompt(
  workspaceDir: string,
  plan: SmartConfirmPlan,
  brands: V3BrandStore
): Promise<StudioAsset> {
  const brand =
    brands.products.find((p) => p.id === plan.productId) ||
    brands.products[0];
  const markdown = buildBrandedDeckMarkdown(plan, brand, brands.creator);

  const decksDir = path.join(workspaceDir, 'decks');
  await fs.mkdir(decksDir, { recursive: true });
  const slug =
    plan.title
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'v3-deck';
  const fileName = `${slug}-${Date.now().toString(36)}.deck.md`;
  const filePath = path.join(decksDir, fileName);
  await fs.writeFile(filePath, markdown, 'utf-8');

  const asset = await importExternalAsset(workspaceDir, {
    kind: 'deck',
    title: plan.title,
    productId: brand.id,
    projectId: plan.templateId,
    sourcePlatform: 'aimake',
    locale: plan.locale,
    aspectRatio: plan.aspectRatio,
    filePath,
  });

  // Pre-populate multi-platform copies right away so the user gets immediate value
  const copies = generateMultiPlatformCopies(asset, brand, brands.creator);
  const { patchV3Asset } = await import('./v3-media-hub.js');
  const enriched = await patchV3Asset(workspaceDir, asset.id, { publishCopies: copies });
  return enriched || asset;
}


export async function buildV3PublishBundle(
  workspaceDir: string,
  asset: StudioAsset,
  brands: V3BrandStore
): Promise<{ bundleDir: string; files: string[]; publishCopies: NonNullable<StudioAsset['publishCopies']> }> {
  const brand = brands.products.find((p) => p.id === asset.productId) || brands.products[0];
  const copies =
    asset.publishCopies && (asset.publishCopies.x?.body || asset.publishCopies.xhs?.body)
      ? asset.publishCopies
      : generateMultiPlatformCopies(asset, brand, brands.creator);

  const safeId = asset.id.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64) || 'asset';
  const bundleDir = path.join(workspaceDir, '.aimake', 'publish-bundles', safeId);
  await fs.mkdir(bundleDir, { recursive: true });

  const files: string[] = [];
  const write = async (name: string, content: string) => {
    const p = path.join(bundleDir, name);
    await fs.writeFile(p, content, 'utf8');
    files.push(p);
  };

  await write('copy-x.txt', copies.x?.body || '');
  await write('copy-xhs.txt', copies.xhs?.body || '');
  await write('copy-wechat.txt', copies.wechat?.body || '');
  await write('copy-youtube.txt', copies.youtube?.body || '');
  await write(
    'manifest.json',
    JSON.stringify(
      {
        assetId: asset.id,
        title: asset.title,
        kind: asset.kind,
        productId: asset.productId,
        productName: brand?.name || asset.productId,
        projectId: asset.projectId || '',
        creator: brands.creator,
        sourceFile: asset.filePath,
        coverPath: asset.coverPath || '',
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
  await write(
    'README.md',
    [
      `# ${asset.title} · 多平台发布包`,
      '',
      `- 归属产品：${brand?.name || asset.productId} (${asset.productId})`,
      `- 资产类型：${asset.kind}`,
      `- 源文件：\`${asset.filePath}\``,
      asset.coverPath ? `- 封面图：\`${asset.coverPath}\`` : '',
      '',
      '## 四端发布文案文件',
      '- `copy-x.txt` (X / Twitter)',
      '- `copy-xhs.txt` (小红书)',
      '- `copy-wechat.txt` (公众号)',
      '- `copy-youtube.txt` (YouTube)',
    ]
      .filter(Boolean)
      .join('\n')
  );

  return { bundleDir, files, publishCopies: copies };
}
