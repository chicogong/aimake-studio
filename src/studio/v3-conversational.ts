import { getEnvForbiddenTerms } from './works-hub.js';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  importExternalAsset,
  resolvePlatformMediaRouting,
  type CreatorProfile,
  type PlatformVariantSelection,
  type ProductBrand,
  type StudioAsset,
  type V3BrandStore,
} from './v3-media-hub.js';
import { V3_FLAGSHIP_TEMPLATES } from './v3-flagship.js';
import { registerWorkInManifest, type WorkRelationRecord } from './work-identity.js';

export const NEUTRAL_BRAND_ID = 'neutral';

export const NEUTRAL_DEFAULT_BRAND: ProductBrand = {
  id: NEUTRAL_BRAND_ID,
  name: '默认中性品牌',
  tagline: '无预设品牌 · 中性排版样式',
  tokens: {
    primary: '#18181b',
    accent: '#2563eb',
    surface: '#fafafa',
    fontZh: 'PingFang SC, Noto Sans SC, sans-serif',
    fontEn: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    fontMono: 'JetBrains Mono, ui-monospace, monospace',
  },
  watermarkText: '',
  projects: [],
  linkedDirs: {},
};

const NEUTRAL_DEFAULT_CREATOR: CreatorProfile = {
  name: '未命名创作者',
  handle: '',
  defaultLocale: 'zh-CN',
  socialAccounts: {},
};

export class BrandSelectionRequiredError extends Error {
  readonly code = 'BRAND_MISMATCH' as const;
  readonly requestedProductId: string;
  readonly availableProductIds: string[];

  constructor(requestedProductId: string, availableProductIds: string[]) {
    super(
      availableProductIds.length > 0
        ? `指定的品牌 "${requestedProductId}" 不在当前工作区品牌列表中（可选：${availableProductIds.join(', ')}），请显式选择品牌或使用默认中性品牌。`
        : `指定的品牌 "${requestedProductId}" 不存在，当前工作区未配置品牌；请改用默认中性品牌或先配置品牌。`
    );
    this.name = 'BrandSelectionRequiredError';
    this.requestedProductId = requestedProductId;
    this.availableProductIds = availableProductIds;
  }
}

export function resolveBrandForCreation(
  brands: V3BrandStore,
  requestedProductId?: string
): ProductBrand {
  const products = Array.isArray(brands?.products) ? brands.products : [];
  const reqId = (requestedProductId || '').trim();
  if (reqId && reqId !== 'all' && reqId !== NEUTRAL_BRAND_ID) {
    const matched = products.find((p) => p.id === reqId);
    if (!matched) {
      throw new BrandSelectionRequiredError(
        reqId,
        products.map((p) => p.id)
      );
    }
    return {
      ...NEUTRAL_DEFAULT_BRAND,
      ...matched,
      tokens: {
        ...NEUTRAL_DEFAULT_BRAND.tokens,
        ...(matched.tokens || {}),
      },
    };
  }
  // Never silently pick products[0] when no brand is explicitly selected
  return NEUTRAL_DEFAULT_BRAND;
}

function safeCreator(creator?: CreatorProfile): CreatorProfile {
  return {
    ...NEUTRAL_DEFAULT_CREATOR,
    ...(creator || {}),
    name: creator?.name?.trim() || NEUTRAL_DEFAULT_CREATOR.name,
    handle: creator?.handle?.trim() || '',
    socialAccounts: creator?.socialAccounts || {},
  };
}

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
  draftKind?: 'template-scaffold';
}

export function planFromPrompt(
  prompt: string,
  brands: V3BrandStore,
  selectedProductId?: string
): SmartConfirmPlan {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();
  const products = Array.isArray(brands?.products) ? brands.products : [];

  const explicitSelected = (selectedProductId || '').trim();
  let matchedBrand: ProductBrand | undefined;

  if (explicitSelected && explicitSelected !== 'all') {
    // Explicit selection must validate strictly — never silently fall back to products[0]
    matchedBrand = resolveBrandForCreation(brands, explicitSelected);
  } else {
    for (const p of products) {
      if (lower.includes(p.id.toLowerCase()) || lower.includes(p.name.toLowerCase())) {
        matchedBrand = resolveBrandForCreation(brands, p.id);
        break;
      }
    }
    if (!matchedBrand) {
      matchedBrand = resolveBrandForCreation(brands, undefined);
    }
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

  const title =
    cleanPrompt
      .replace(/^(帮我|请|给|为|make|create)\s*/i, '')
      .slice(0, 44) || `${matchedBrand.name} 草稿`;

  return {
    prompt: cleanPrompt,
    productId: matchedBrand.id,
    productName: matchedBrand.name,
    kind: isVideoCover ? 'video-cover' : 'deck',
    templateId: tpl.id,
    templateNameZh: tpl.nameZh,
    aspectRatio,
    locale,
    pageCount,
    title,
    draftKind: 'template-scaffold',
  };
}

export function generateMultiPlatformCopies(
  asset: Pick<StudioAsset, 'title' | 'kind' | 'locale' | 'aspectRatio' | 'durationSec' | 'projectId'>,
  brandInput: ProductBrand | undefined,
  creatorInput: CreatorProfile | undefined
): NonNullable<StudioAsset['publishCopies']> {
  const brand = brandInput || NEUTRAL_DEFAULT_BRAND;
  const creator = safeCreator(creatorInput);
  const tag = (brand.name || 'Work').replace(/\s+/g, '');
  const durationHint = asset.durationSec ? ` (${asset.durationSec}s)` : '';
  const projectHint = asset.projectId ? ` · ${asset.projectId}` : '';
  const creatorLine = creator.handle ? `${creator.name} (${creator.handle})` : creator.name;

  const xBody =
    asset.locale === 'en'
      ? `[Draft Scaffold] ${asset.title}${durationHint}\n\n[Add key takeaway for ${brand.name} here]\n\n#${tag}`
      : `[模板草稿] ${asset.title}${durationHint}${projectHint}\n\n[待补充：核心观点与事实细节]\n\n#${tag}`;

  const xhsBody = [
    `${asset.title}`,
    '',
    `[模板草稿 · 请补充正文] 围绕 ${brand.name} 整理的图文草稿${durationHint}：`,
    `1. [待补充：核心痛点或背景]`,
    `2. [待补充：关键做法或实测数据]`,
    `3. [待补充：总结与行动建议]`,
    '',
    `作者：${creatorLine}`,
    `#${tag}`,
  ].join('\n');

  const wechatBody = [
    `【${brand.name}】${asset.title}`,
    '',
    `[模板草稿 · 待补充摘要]`,
  ].join('\n');

  const youtubeBody = [
    `${asset.title} | ${brand.name}`,
    '',
    `[Draft Scaffold · Add description and timestamps]`,
    `Creator: ${creatorLine}`,
    brand.watermarkText ? `Watermark: ${brand.watermarkText}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    x: { title: asset.title, body: xBody, tags: [tag] },
    xhs: { title: asset.title, body: xhsBody, tags: [tag] },
    wechat: { title: asset.title, body: wechatBody, tags: [tag] },
    youtube: { title: `${asset.title} | ${brand.name}`, body: youtubeBody, tags: [tag] },
  };
}

function buildBrandedDeckMarkdown(
  plan: SmartConfirmPlan,
  brand: ProductBrand,
  creatorInput: CreatorProfile
): string {
  const creator = safeCreator(creatorInput);
  const tokens = { ...NEUTRAL_DEFAULT_BRAND.tokens, ...(brand.tokens || {}) };
  const fm = [
    '---',
    `title: ${JSON.stringify(plan.title)}`,
    `template: ${plan.templateId}`,
    `aspect: ${plan.aspectRatio}`,
    `locale: ${plan.locale}`,
    `accentColor: ${JSON.stringify(tokens.accent)}`,
    `author: ${JSON.stringify(creator.name)}`,
    `handle: ${JSON.stringify(brand.watermarkText || creator.handle || '')}`,
    `brand: ${JSON.stringify(brand.name)}`,
    `draftKind: "template-scaffold"`,
    '---',
  ].join('\n');

  if (plan.kind === 'video-cover' || plan.pageCount <= 1) {
    return [
      fm,
      '',
      `<!-- eyebrow: ${brand.name.toUpperCase()} · DRAFT -->`,
      `# ${plan.title}`,
      `> ${plan.locale === 'en' ? '[Template scaffold — edit subtitle]' : '[模板骨架 · 请补充副标题]'}`,
      '',
      '```metric',
      `- ${plan.locale === 'en' ? 'Brand' : '归属品牌'}: ${brand.name} (${plan.aspectRatio})`,
      `- ${plan.locale === 'en' ? 'Creator' : '创作者'}: ${creator.name}`,
      '```',
      '',
    ].join('\n');
  }

  const isEn = plan.locale === 'en';
  const slides: string[] = [
    [
      `<!-- eyebrow: ${brand.name.toUpperCase()} · TEMPLATE SCAFFOLD -->`,
      `# ${plan.title}`,
      isEn
        ? '[Template scaffold — replace with your verified thesis and facts.]'
        : '[模板骨架 · 请替换为你的真实观点与事实内容]',
      '',
      '```metric',
      `- ${isEn ? 'Brand' : '品牌体系'}: ${brand.name} (${plan.aspectRatio})`,
      `- ${isEn ? 'Status' : '文稿状态'}: ${isEn ? 'Draft Scaffold' : '待补充草稿'}`,
      '```',
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'SECTION 01' : '章节 01 · 核心问题'} -->`,
      `# ${isEn ? '[Replace with key problem]' : '[待补充：核心问题或背景]'}`,
      '',
      `- ${isEn ? '[Point 1 — add real observation]' : '[要点 1 · 补充真实观察]'}`,
      `- ${isEn ? '[Point 2 — add real evidence]' : '[要点 2 · 补充关键证据]'}`,
      `- ${isEn ? '[Point 3 — add concrete impact]' : '[要点 3 · 补充实际影响]'}`,
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'SECTION 02' : '章节 02 · 方案对比'} -->`,
      `# ${isEn ? '[Replace with comparison]' : '[待补充：方案与取舍对比]'}`,
      '',
      `:::compare`,
      `leftTitle: ${isEn ? 'Before' : '现状 / 旧做法'}`,
      `- ${isEn ? '[Old limitation 1]' : '[旧做法痛点 1]'}`,
      `- ${isEn ? '[Old limitation 2]' : '[旧做法痛点 2]'}`,
      `rightTitle: ${brand.name}`,
      `- ${isEn ? '[New approach 1]' : '[新方案要点 1]'}`,
      `- ${isEn ? '[New approach 2]' : '[新方案要点 2]'}`,
      `:::`,
    ].join('\n'),
    [
      `<!-- eyebrow: ${isEn ? 'NEXT STEP' : '章节 03 · 行动项'} -->`,
      `# ${isEn ? '[Replace with call to action]' : '[待补充：总结与下一步]'}`,
      '',
      plan.prompt ? `> "${plan.prompt}"` : `> ${isEn ? '[Add key quote]' : '[待补充核心引用]'}`,
      '',
      `- ${isEn ? 'Double-click any text on stage to edit inline' : '在预览区双击文字或切到编辑器继续撰写正文'}`,
    ].join('\n'),
  ];

  return `${fm}\n\n${slides.slice(0, plan.pageCount).join('\n\n---\n\n')}\n`;
}

export async function generateBrandedDeckFromPrompt(
  workspaceDir: string,
  plan: SmartConfirmPlan,
  brands: V3BrandStore
): Promise<StudioAsset> {
  const brand = resolveBrandForCreation(brands, plan.productId);
  const creator = safeCreator(brands?.creator);
  const markdown = buildBrandedDeckMarkdown(plan, brand, creator);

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

  const copies = generateMultiPlatformCopies(asset, brand, creator);
  const { patchV3Asset } = await import('./v3-media-hub.js');
  const enriched = await patchV3Asset(workspaceDir, asset.id, { publishCopies: copies });

  // Register unified work identity inside management root .aimake/
  await registerWorkInManifest(workspaceDir, {
    title: plan.title,
    kind: 'deck',
    sourceDir: decksDir,
    sourceKind: 'workspace',
    relativePath: fileName,
    legacySlug: path.basename(fileName, '.deck.md'),
    contentHash: crypto.createHash('sha256').update(markdown).digest('hex'),
    linkedAssetId: asset.id,
    projectId: plan.templateId,
    author: creator.name,
  }).catch(() => undefined);

  return enriched || asset;
}

export interface CreatePlainMarkdownWorkOptions {
  title: string;
  body?: string;
  kind?: 'article' | 'work-pack';
  locale?: 'zh-CN' | 'en';
  sourceFilePath?: string;
  author?: string;
}

export interface CreatePlainMarkdownWorkResult {
  workId: string;
  legacySlug: string;
  title: string;
  author?: string;
  dirPath: string;
  filePath: string;
  manuscriptState: 'draft';
  identity: WorkRelationRecord;
}

/**
 * Create a plain Markdown long-form work directly inside `<workspaceDir>/works/<slug>/POST-PACK.md`.
 * Works with zero brand, zero account, and zero AI configuration.
 * Never fabricates body prose when `body` is empty.
 */
export async function createPlainMarkdownWork(
  workspaceDir: string,
  options: CreatePlainMarkdownWorkOptions
): Promise<CreatePlainMarkdownWorkResult> {
  const cleanTitle = (options.title || '').trim() || '未命名文章';
  const rawBody = typeof options.body === 'string' ? options.body : '';
  const worksRoot = path.join(workspaceDir, 'works');
  await fs.mkdir(worksRoot, { recursive: true });

  const baseSlug =
    cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'article';
  const legacySlug = `${baseSlug}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const dirPath = path.join(worksRoot, legacySlug);
  await fs.mkdir(dirPath, { recursive: true });

  const locale = options.locale === 'en' ? 'en' : 'zh-CN';
  const cleanAuthor = typeof options.author === 'string' ? options.author.replace(/\s+/g, ' ').trim().slice(0, 64) : '';
  const filePath = path.join(dirPath, 'POST-PACK.md');

  // Preserve user body verbatim; if empty, leave body section empty instead of fabricating prose.
  const sections = [
    '---',
    `title: ${JSON.stringify(cleanTitle)}`,
    `kind: ${JSON.stringify(options.kind || 'article')}`,
    `locale: ${JSON.stringify(locale)}`,
    `manuscriptState: "draft"`,
    cleanAuthor ? `author: ${JSON.stringify(cleanAuthor)}` : '',
    options.sourceFilePath ? `importedFrom: ${JSON.stringify(path.basename(options.sourceFilePath))}` : '',
    '---',
    '',
    `# ${cleanTitle}`,
    '',
    '## 微信公众号',
    '',
    rawBody.trim() ? rawBody.trim() : '',
    '',
  ].filter((line, idx, arr) => !(line === '' && idx > 0 && arr[idx - 1] === ''));

  await fs.writeFile(filePath, sections.join('\n') + '\n', 'utf-8');

  const bodyText = sections.join('\n') + '\n';
  const identity = await registerWorkInManifest(workspaceDir, {
    title: cleanTitle,
    kind: options.kind || 'article',
    sourceDir: worksRoot,
    sourceKind: 'workspace',
    relativePath: legacySlug,
    legacySlug,
    contentHash: crypto.createHash('sha256').update(bodyText).digest('hex'),
    ...(cleanAuthor ? { author: cleanAuthor } : {}),
  });

  return {
    workId: identity.workId,
    legacySlug,
    title: cleanTitle,
    ...(cleanAuthor ? { author: cleanAuthor } : {}),
    dirPath,
    filePath,
    manuscriptState: 'draft',
    identity,
  };
}

export class BundlePreflightError extends Error {}

export async function buildV3PublishBundle(
  workspaceDir: string,
  asset: StudioAsset,
  brands: V3BrandStore,
  forbiddenTerms: string[] = []
): Promise<{ bundleDir: string; files: string[]; publishCopies: NonNullable<StudioAsset['publishCopies']>; platformRouting: Record<string, PlatformVariantSelection> }> {
  const brand = resolveBrandForCreation(brands, asset.productId);
  const creator = safeCreator(brands?.creator);
  const copies =
    asset.publishCopies && (asset.publishCopies.x?.body || asset.publishCopies.xhs?.body)
      ? asset.publishCopies
      : generateMultiPlatformCopies(asset, brand, creator);

  const terms = [...getEnvForbiddenTerms(), ...forbiddenTerms].map(t => t.trim().toLowerCase()).filter(Boolean);
  if (terms.length) {
    const draft = asset.kind === 'deck' ? await fs.readFile(asset.filePath, 'utf8') : '';
    const payload = [asset.title, JSON.stringify(copies), JSON.stringify(creator), draft].join('\n').toLowerCase();
    if (terms.some(t => payload.includes(t))) throw new BundlePreflightError('作品含隐私词，已停止生成发布包。');
  }
  const safeId = asset.id.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64) || 'asset';
  const bundleDir = path.join(workspaceDir, 'publish-bundles', safeId);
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
  const platformRouting = resolvePlatformMediaRouting(asset);
  const routingLines = Object.values(platformRouting).map(
    (r) => `- **${r.platform}** → \`${r.variantKey}\` (\`${r.filePath}\`) — ${r.note}`
  );
  await write(
    'manifest.json',
    JSON.stringify(
      {
        assetId: asset.id,
        title: asset.title,
        kind: asset.kind,
        productId: asset.productId,
        productName: brand.name,
        projectId: asset.projectId || '',
        creator,
        sourceFile: asset.filePath,
        coverPath: asset.coverPath || '',
        variants: asset.variants || {},
        platformRouting,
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
      `- 归属产品：${brand.name} (${brand.id})`,
      `- 资产类型：${asset.kind}`,
      `- 预览源文件：\`${asset.filePath}\``,
      asset.coverPath ? `- 封面图：\`${asset.coverPath}\`` : '',
      asset.variants?.srt ? `- SRT 字幕：\`${asset.variants.srt}\`` : '',
      asset.variants?.vtt ? `- VTT 字幕：\`${asset.variants.vtt}\`` : '',
      '',
      '## 分平台高清选档路由',
      ...routingLines,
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

  return { bundleDir, files, publishCopies: copies, platformRouting };
}
