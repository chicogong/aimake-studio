import fs from 'node:fs/promises';
import path from 'node:path';
import { loadStudioUserConfig } from './works-hub.js';

export type SocialChannelKey = 'x' | 'xhs' | 'wechat' | 'youtube' | 'bilibili';

export interface CreatorProfile {
  name: string;
  handle: string;
  avatarPath?: string;
  defaultLocale: 'zh-CN' | 'en';
  socialAccounts: Partial<Record<SocialChannelKey, string>>;
}

export interface ProductBrand {
  id: string;
  name: string;
  tagline: string;
  logoLightPath?: string;
  logoDarkPath?: string;
  tokens: {
    primary: string;
    accent: string;
    surface: string;
    fontZh: string;
    fontEn: string;
    fontMono: string;
  };
  watermarkText: string;
  projects: Array<{ id: string; name: string; status: 'active' | 'archived' }>;
  linkedDirs: {
    repoDir?: string;
    promoDir?: string;
    jobsDir?: string;
    socialWorksDir?: string;
    blogDir?: string;
  };
}

export type AssetSourcePlatform =
  | 'aimake'
  | 'promo-studio'
  | 'veo'
  | 'sora'
  | 'kling'
  | 'runway'
  | 'heygen'
  | 'cosyvoice'
  | 'local';

export interface StudioAsset {
  id: string;
  kind: 'deck' | 'video' | 'voiceover';
  title: string;
  productId: string;
  projectId?: string;
  sourcePlatform: AssetSourcePlatform;
  locale: 'zh-CN' | 'en' | 'bilingual';
  aspectRatio?: '16:9' | '9:16' | '3:4' | '4:5' | '1:1';
  templateId?: string;
  durationSec?: number;
  posterSec?: number;
  voicePersona?: string;
  filePath: string;
  coverPath?: string;
  linkedVoiceoverId?: string;
  scriptPath?: string;
  status: 'draft' | 'review' | 'published';
  publishCopies: Partial<Record<SocialChannelKey, { title?: string; body: string; tags?: string[] }>>;
  receipts: Array<{ channel: string; status: 'drafted' | 'published'; url?: string; publishedAt?: string }>;
  updatedAt: string;
}

export interface V3BrandStore {
  creator: CreatorProfile;
  products: ProductBrand[];
  contentSources?: string[];
  ledgerPath?: string;
  promoStudioDir?: string;
  socialWorksDir?: string;
  blogDir?: string;
  updatedAt: string;
}

export interface V3AssetStore {
  assets: StudioAsset[];
  lastPromoScanAt?: string;
}

const DEFAULT_PRODUCT_NAMES: Record<string, { name: string; tagline: string; primary: string; accent: string }> = {
  workdeck: {
    name: 'WorkDeck',
    tagline: '超级个体多 Agent 指挥台',
    primary: '#111827',
    accent: '#2563EB',
  },
  'aimake-studio': {
    name: 'Aimake Studio',
    tagline: '产品艺术宣发与增长引擎',
    primary: '#0F172A',
    accent: '#E11D48',
  },
  'photo-carry': {
    name: 'PhotoCarry',
    tagline: 'Mac & iPhone 极简图库随行',
    primary: '#18181B',
    accent: '#0EA5E9',
  },
  contextland: {
    name: 'ContextLand',
    tagline: '本地优先上下文资料库',
    primary: '#1C1917',
    accent: '#D97706',
  },
  'qingyan-vault': {
    name: '青砚 Qingyan Vault',
    tagline: 'Agent-Native 知识案台',
    primary: '#1E293B',
    accent: '#059669',
  },
  'llm-wiki-canvas': {
    name: 'LLM Wiki Canvas',
    tagline: 'Git 级知识审查台',
    primary: '#111827',
    accent: '#7C3AED',
  },
  'personal-intro': {
    name: 'Personal IP',
    tagline: '个人品牌与创作者名片',
    primary: '#111827',
    accent: '#DC2626',
  },
  'agent-systems': {
    name: '图解 Agent 系统',
    tagline: 'AI Agent 系统架构出版系列',
    primary: '#0F172A',
    accent: '#2563EB',
  },
  'grok-bot-team': {
    name: 'Grok Bot 实测栏目',
    tagline: '本地 AI 工程团队实测专栏',
    primary: '#18181B',
    accent: '#F59E0B',
  },
};

function defaultBrands(): V3BrandStore {
  return {
    creator: {
      name: 'Creator',
      handle: '@creator',
      defaultLocale: 'zh-CN',
      socialAccounts: {},
    },
    products: [],
    contentSources: [],
    updatedAt: new Date().toISOString(),
  };
}

export * from './works-hub.js';
export * from './creator-ledger.js';
export * from '../analytics/creator-insights.js';

export function normalizeProductId(rawSlug: string): string {
  const cleaned = rawSlug.trim().toLowerCase().replace(/-en$/, '');
  if (cleaned.startsWith('explainer-')) return 'explainer-series';
  return cleaned || 'personal-intro';
}

export function buildDefaultProductBrand(productId: string): ProductBrand {
  const preset = DEFAULT_PRODUCT_NAMES[productId];
  const displayName =
    preset?.name ||
    (productId === 'explainer-series'
      ? '30秒单图拆解'
      : productId
          .split('-')
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
          .join(' '));
  return {
    id: productId,
    name: displayName,
    tagline: preset?.tagline || `${displayName} 产品宣发套件`,
    tokens: {
      primary: preset?.primary || '#111827',
      accent: preset?.accent || '#2563EB',
      surface: '#FAFAF9',
      fontZh: 'Noto Sans SC',
      fontEn: 'Inter',
      fontMono: 'JetBrains Mono',
    },
    watermarkText: `${displayName} · aimake.cc`,
    projects: [],
    linkedDirs: {},
  };
}

function parseDurationFromLabel(label: string): number | undefined {
  const m = label.match(/(\d+(?:\.\d+)?)\s*s\b/i);
  return m ? Number(m[1]) : undefined;
}

function inferVoicePersona(fileName: string): string | undefined {
  const lower = fileName.toLowerCase();
  if (lower.includes('christopher')) return 'Christopher (EN)';
  if (lower.includes('orus')) return 'Orus (EN)';
  if (lower.includes('cosyvoice')) return 'CosyVoice';
  if (lower.includes('_en')) return 'English VO';
  return '中文口播';
}

function globToRegex(glob: string): RegExp {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`, 'i');
}

async function exists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

export async function scanPromoStudio(promoDir: string): Promise<{
  assets: StudioAsset[];
  discoveredProductIds: string[];
}> {
  const resolvedDir = path.resolve(promoDir);
  const assets: StudioAsset[] = [];
  const productIds = new Set<string>();
  const now = new Date().toISOString();

  // 1. Scan inbox-vo/*.wav voiceovers
  const voDir = path.join(resolvedDir, 'inbox-vo');
  const voFiles: Array<{ name: string; fullPath: string; id: string }> = [];
  if (await exists(voDir)) {
    const entries = await fs.readdir(voDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !/\.(wav|mp3|m4a)$/i.test(entry.name)) continue;
      const fullPath = path.join(voDir, entry.name);
      const base = entry.name.replace(/\.[^.]+$/, '');
      const id = `vo:${base}`;
      const lower = base.toLowerCase();
      let productId = 'personal-intro';
      if (lower.includes('workdeck')) productId = 'workdeck';
      else if (lower.includes('aimake')) productId = 'aimake-studio';
      else if (lower.includes('photocarry')) productId = 'photo-carry';
      else if (lower.includes('contextland')) productId = 'contextland';
      else if (lower.includes('qingyan')) productId = 'qingyan-vault';
      else if (lower.includes('llm_wiki_canvas')) productId = 'llm-wiki-canvas';
      else if (lower.includes('agent_systems')) productId = 'agent-systems';
      else if (lower.includes('explainer_')) productId = 'explainer-series';
      else if (lower.includes('grok_bot_team')) productId = 'grok-bot-team';
      else if (lower.includes('personal_intro') || lower.includes('chico')) productId = 'personal-intro';

      productIds.add(productId);
      voFiles.push({ name: entry.name, fullPath, id });
      const stat = await fs.stat(fullPath).catch(() => null);
      assets.push({
        id,
        kind: 'voiceover',
        title: base.replace(/_/g, ' '),
        productId,
        sourcePlatform: 'promo-studio',
        locale: lower.includes('_en') ? 'en' : 'zh-CN',
        voicePersona: inferVoicePersona(entry.name),
        filePath: fullPath,
        status: 'review',
        publishCopies: {},
        receipts: [],
        updatedAt: stat ? stat.mtime.toISOString() : now,
      });
    }
  }

  // 2. Parse promo.registry.tsv videos
  const registryPath = path.join(resolvedDir, 'promo.registry.tsv');
  if (await exists(registryPath)) {
    const raw = await fs.readFile(registryPath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const parts = trimmed.split('|');
      if (parts.length < 5) continue;
      const [slug, ver, voGlob, posterSecRaw, label] = parts.map((p) => p.trim());
      if (!slug || !ver) continue;

      const productId = normalizeProductId(slug);
      productIds.add(productId);
      const isEn = slug.endsWith('-en') || /\bEN\b/.test(label);
      const isVertical = ver.includes('vertical') || label.includes('9:16');
      const voRegex = voGlob ? globToRegex(voGlob) : null;
      const matchedVo = voRegex ? voFiles.find((v) => voRegex.test(v.name)) : undefined;

      // Resolve actual rendered video path if present in dist-cdn/videos/<slug>/<ver>/promo.mp4 or products/<slug>/<ver>/
      const candidatePaths = [
        path.join(resolvedDir, 'dist-cdn', 'videos', slug, ver, 'promo.mp4'),
        path.join(resolvedDir, 'products', slug, ver, 'promo.mp4'),
        path.join(resolvedDir, 'products', slug, ver, `${slug}-${ver}.mp4`),
        path.join(resolvedDir, 'products', slug, ver, 'output.mp4'),
        path.join(resolvedDir, 'dist-cdn', `${slug}-${ver}.mp4`),
        path.join(resolvedDir, 'products', slug, `${ver}.mp4`),
      ];
      let filePath = candidatePaths[0];
      for (const candidate of candidatePaths) {
        if (await exists(candidate)) {
          filePath = candidate;
          break;
        }
      }

      const candidateCovers = [
        path.join(resolvedDir, 'dist-cdn', 'videos', slug, ver, 'poster.jpg'),
        path.join(resolvedDir, 'dist-cdn', 'videos', slug, ver, 'poster.png'),
        path.join(resolvedDir, 'dist-cdn', 'videos', slug, ver, 'poster.webp'),
        path.join(resolvedDir, 'products', slug, ver, 'poster.png'),
        path.join(resolvedDir, 'products', slug, ver, 'poster.jpg'),
        path.join(resolvedDir, 'dist-cdn', `${slug}-${ver}-poster.jpg`),
        path.join(resolvedDir, 'dist-cdn', `${slug}-${ver}-poster.png`),
      ];
      let coverPath: string | undefined;
      for (const c of candidateCovers) {
        if (await exists(c)) {
          coverPath = c;
          break;
        }
      }

      assets.push({
        id: `promo:${slug}:${ver}`,
        kind: 'video',
        title: label || `${slug} ${ver}`,
        productId,
        projectId: ver,
        sourcePlatform: 'promo-studio',
        locale: isEn ? 'en' : 'zh-CN',
        aspectRatio: isVertical ? '9:16' : '16:9',
        durationSec: parseDurationFromLabel(label),
        posterSec: Number.isFinite(Number(posterSecRaw)) ? Number(posterSecRaw) : undefined,
        filePath,
        coverPath,
        linkedVoiceoverId: matchedVo?.id,
        status: 'review',
        publishCopies: {},
        receipts: [],
        updatedAt: now,
      });
    }
  }

  return { assets, discoveredProductIds: Array.from(productIds) };
}

function storePaths(workspaceDir: string) {
  const dir = path.join(workspaceDir, '.aimake');
  return {
    dir,
    brandsFile: path.join(dir, 'v3-brands.json'),
    assetsFile: path.join(dir, 'v3-assets.json'),
  };
}


export interface WorkspaceDirectoryInfo {
  key: string;
  label: string;
  path: string;
  description: string;
}

export async function ensureV3WorkspaceLayout(workspaceDir: string): Promise<{
  workspaceDir: string;
  promoStudioDir: string;
  directories: WorkspaceDirectoryInfo[];
}> {
  const dirs: WorkspaceDirectoryInfo[] = [
    { key: 'decks', label: '图文源文件 (decks/)', path: path.join(workspaceDir, 'decks'), description: '新建或编辑的 .deck.md 图文与简报原稿' },
    { key: 'imports', label: '导入素材 (imports/)', path: path.join(workspaceDir, 'imports'), description: '手动导入的本地视频、图片与音频' },
    { key: 'covers', label: '封面图库 (covers/)', path: path.join(workspaceDir, 'covers'), description: '自动抽取与视频截帧保存的封面图' },
    { key: 'exports', label: '导出成品 (exports/)', path: path.join(workspaceDir, 'exports'), description: '导出的 HTML / PNG / PPTX 成品文件' },
    { key: 'publish-bundles', label: '四端发布包 (publish-bundles/)', path: path.join(workspaceDir, 'publish-bundles'), description: '一键打包的素材 + 封面 + X/小红书/公众号/YouTube 文案' },
    { key: 'knowledge', label: '产品知识 (knowledge/)', path: path.join(workspaceDir, 'knowledge'), description: '同步的产品卖点、文档与宣发参考资料' },
    { key: 'meta', label: '索引元数据 (.aimake/)', path: path.join(workspaceDir, '.aimake'), description: 'v3-brands.json 与 v3-assets.json（promo-studio 视频按路径引用不重复拷贝）' },
  ];
  for (const d of dirs) {
    await fs.mkdir(d.path, { recursive: true });
  }
  const brands = await loadV3Brands(workspaceDir);
  return {
    workspaceDir,
    promoStudioDir: brands.promoStudioDir || '',
    directories: dirs,
  };
}

export async function loadV3Brands(workspaceDir: string): Promise<V3BrandStore> {
  await fs.mkdir(path.join(workspaceDir, 'decks'), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, 'imports'), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, 'covers'), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, 'exports'), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, 'publish-bundles'), { recursive: true });
  await fs.mkdir(path.join(workspaceDir, 'knowledge'), { recursive: true });
  const { brandsFile } = storePaths(workspaceDir);
  const userCfg = await loadStudioUserConfig();
  let store: V3BrandStore = defaultBrands();
  try {
    const raw = await fs.readFile(brandsFile, 'utf-8');
    const parsed = JSON.parse(raw) as V3BrandStore;
    if (parsed && parsed.creator && Array.isArray(parsed.products)) {
      store = parsed;
    }
  } catch {
    // fall through to defaults
  }
  const mergedSources = Array.from(
    new Set([
      ...(Array.isArray(store.contentSources) ? store.contentSources : []),
      ...(Array.isArray(userCfg.contentSources) ? userCfg.contentSources : []),
    ].map((s) => String(s || '').trim()).filter(Boolean))
  );
  return {
    ...store,
    contentSources: mergedSources,
    ledgerPath: store.ledgerPath || userCfg.ledgerPath,
  };
}

export async function saveV3Brands(workspaceDir: string, store: V3BrandStore): Promise<V3BrandStore> {
  const { dir, brandsFile } = storePaths(workspaceDir);
  await fs.mkdir(dir, { recursive: true });
  const next: V3BrandStore = { ...store, updatedAt: new Date().toISOString() };
  await fs.writeFile(brandsFile, JSON.stringify(next, null, 2) + '\n', 'utf-8');
  return next;
}

export async function loadV3Assets(workspaceDir: string): Promise<V3AssetStore> {
  const { assetsFile } = storePaths(workspaceDir);
  try {
    const raw = await fs.readFile(assetsFile, 'utf-8');
    const parsed = JSON.parse(raw) as V3AssetStore;
    if (parsed && Array.isArray(parsed.assets)) {
      return parsed;
    }
  } catch {
    // empty store
  }
  return { assets: [] };
}

export async function saveV3Assets(workspaceDir: string, store: V3AssetStore): Promise<V3AssetStore> {
  const { dir, assetsFile } = storePaths(workspaceDir);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(assetsFile, JSON.stringify(store, null, 2) + '\n', 'utf-8');
  return store;
}

export async function scanAndMergePromoStudio(
  workspaceDir: string,
  explicitPromoDir?: string
): Promise<{ brands: V3BrandStore; assets: V3AssetStore; scannedCount: number }> {
  const brands = await loadV3Brands(workspaceDir);
  const promoDir = explicitPromoDir || brands.promoStudioDir || '';
  const { assets: scanned, discoveredProductIds } = await scanPromoStudio(promoDir);

  const existingBrandIds = new Set(brands.products.map((p) => p.id));
  for (const pid of discoveredProductIds) {
    if (!existingBrandIds.has(pid)) {
      brands.products.push(buildDefaultProductBrand(pid));
      existingBrandIds.add(pid);
    }
  }
  brands.promoStudioDir = promoDir;
  const savedBrands = await saveV3Brands(workspaceDir, brands);

  const currentAssets = await loadV3Assets(workspaceDir);
  const byId = new Map<string, StudioAsset>(currentAssets.assets.map((a) => [a.id, a]));
  for (const item of scanned) {
    const prev = byId.get(item.id);
    if (prev) {
      byId.set(item.id, {
        ...item,
        title: prev.title || item.title,
        productId: prev.productId || item.productId,
        projectId: prev.projectId || item.projectId,
        status: prev.status,
        publishCopies: prev.publishCopies,
        receipts: prev.receipts,
      });
    } else {
      byId.set(item.id, item);
    }
  }
  const savedAssets = await saveV3Assets(workspaceDir, {
    assets: Array.from(byId.values()),
    lastPromoScanAt: new Date().toISOString(),
  });

  return { brands: savedBrands, assets: savedAssets, scannedCount: scanned.length };
}

export async function patchV3Asset(
  workspaceDir: string,
  assetId: string,
  patch: Partial<Pick<StudioAsset, 'title' | 'productId' | 'projectId' | 'sourcePlatform' | 'status' | 'coverPath' | 'linkedVoiceoverId' | 'publishCopies' | 'aspectRatio' | 'templateId' | 'receipts'>>
): Promise<StudioAsset | null> {
  const store = await loadV3Assets(workspaceDir);
  const idx = store.assets.findIndex((a) => a.id === assetId);
  if (idx < 0) return null;
  const updated: StudioAsset = {
    ...store.assets[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  store.assets[idx] = updated;
  await saveV3Assets(workspaceDir, store);
  return updated;
}

export async function getV3AssetById(workspaceDir: string, assetId: string): Promise<StudioAsset | null> {
  const store = await loadV3Assets(workspaceDir);
  return store.assets.find((a) => a.id === assetId) || null;
}

export async function importExternalAsset(
  workspaceDir: string,
  input: {
    kind: 'video' | 'voiceover' | 'deck';
    title: string;
    productId: string;
    projectId?: string;
    sourcePlatform: AssetSourcePlatform;
    locale?: 'zh-CN' | 'en' | 'bilingual';
    aspectRatio?: '16:9' | '9:16' | '3:4' | '4:5' | '1:1';
  templateId?: string;
    filePath: string;
    coverPath?: string;
    voicePersona?: string;
  }
): Promise<StudioAsset> {
  const store = await loadV3Assets(workspaceDir);
  const now = new Date().toISOString();
  const safeSlug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'asset';
  const asset: StudioAsset = {
    id: `${input.kind}:${safeSlug}:${Date.now().toString(36)}`,
    kind: input.kind,
    title: input.title.trim(),
    productId: input.productId || 'personal-intro',
    projectId: input.projectId?.trim() || undefined,
    sourcePlatform: input.sourcePlatform || 'local',
    locale: input.locale || 'zh-CN',
    aspectRatio: input.aspectRatio || (input.kind === 'video' ? '16:9' : undefined),
    voicePersona: input.voicePersona?.trim() || undefined,
    filePath: path.resolve(input.filePath.trim()),
    coverPath: input.coverPath?.trim() ? path.resolve(input.coverPath.trim()) : undefined,
    status: 'draft',
    publishCopies: {},
    receipts: [],
    updatedAt: now,
  };
  store.assets.unshift(asset);
  await saveV3Assets(workspaceDir, store);
  return asset;
}


export async function recordV3Receipt(
  workspaceDir: string,
  assetId: string,
  receipt: { channel: string; status: 'drafted' | 'published'; url?: string; publishedAt?: string }
): Promise<StudioAsset | null> {
  const asset = await getV3AssetById(workspaceDir, assetId);
  if (!asset) return null;
  const now = new Date().toISOString();
  const existing = Array.isArray(asset.receipts) ? [...asset.receipts] : [];
  const nextEntry = {
    channel: receipt.channel,
    status: receipt.status,
    url: receipt.url?.trim() || undefined,
    publishedAt: receipt.status === 'published' ? receipt.publishedAt || now : undefined,
  };
  const idx = existing.findIndex((r) => r.channel === receipt.channel);
  if (idx >= 0) existing[idx] = nextEntry;
  else existing.push(nextEntry);
  const nextStatus = existing.some((r) => r.status === 'published') ? 'published' : asset.status;
  return patchV3Asset(workspaceDir, assetId, { receipts: existing, status: nextStatus });
}

export interface V3AnalyticsSummary {
  totalAssets: number;
  videos: number;
  voiceovers: number;
  decks: number;
  published: number;
  copyReady: number;
  productsCovered: number;
  byProduct: Array<{
    productId: string;
    total: number;
    videos: number;
    voiceovers: number;
    decks: number;
    published: number;
  }>;
}

export function computeV3Analytics(assets: StudioAsset[]): V3AnalyticsSummary {
  const map = new Map<string, { productId: string; total: number; videos: number; voiceovers: number; decks: number; published: number }>();
  let videos = 0;
  let voiceovers = 0;
  let decks = 0;
  let published = 0;
  let copyReady = 0;

  for (const a of assets) {
    if (a.kind === 'video') videos += 1;
    else if (a.kind === 'voiceover') voiceovers += 1;
    else if (a.kind === 'deck') decks += 1;
    if (a.status === 'published' || (a.receipts || []).some((r) => r.status === 'published')) published += 1;
    if (a.publishCopies && (a.publishCopies.x?.body || a.publishCopies.xhs?.body)) copyReady += 1;

    const row = map.get(a.productId) || { productId: a.productId, total: 0, videos: 0, voiceovers: 0, decks: 0, published: 0 };
    row.total += 1;
    if (a.kind === 'video') row.videos += 1;
    else if (a.kind === 'voiceover') row.voiceovers += 1;
    else if (a.kind === 'deck') row.decks += 1;
    if (a.status === 'published' || (a.receipts || []).some((r) => r.status === 'published')) row.published += 1;
    map.set(a.productId, row);
  }

  return {
    totalAssets: assets.length,
    videos,
    voiceovers,
    decks,
    published,
    copyReady,
    productsCovered: map.size,
    byProduct: Array.from(map.values()).sort((a, b) => b.total - a.total),
  };
}
