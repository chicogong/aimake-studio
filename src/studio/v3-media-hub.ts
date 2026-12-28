import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { normalizeAuthorName } from './author-attribution.js';

function makeStableKitId(prefix: string, rawName: string, filePath: string): string {
  const asciiSlug = rawName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  const hash = createHash('sha1').update(path.resolve(filePath)).digest('hex').slice(0, 10);
  return asciiSlug ? `${prefix}:${asciiSlug}_${hash}` : `${prefix}:${hash}`;
}
import { expandHomePath, loadStudioUserConfig } from './works-hub.js';
import {
  normalizePlatformKey,
  type CanonicalPlatformKey,
  type PlatformAccountProfile,
} from '../publisher/platform-registry.js';

const ensuredBrandDirs = new Set<string>();
const brandsFileCache = new Map<string, { sig: string; store: V3BrandStore }>();
const assetsFileCache = new Map<string, { sig: string; store: V3AssetStore; byId: Map<string, StudioAsset> }>();
const kitAssetsCache = new Map<string, { expiresAt: number; items: KitAsset[]; byId: Map<string, KitAsset> }>();

function fileStatSig(filePath: string): string | null {
  try {
    const st = fsSync.statSync(filePath, { bigint: true });
    return `${st.ino}:${st.size}:${st.mtimeNs}:${st.ctimeNs}`;
  } catch {
    return null;
  }
}

export function invalidateV3MediaCaches(workspaceDir?: string): void {
  if (!workspaceDir) {
    ensuredBrandDirs.clear();
    brandsFileCache.clear();
    assetsFileCache.clear();
    kitAssetsCache.clear();
    return;
  }
  const abs = path.resolve(workspaceDir);
  ensuredBrandDirs.delete(abs);
  const { brandsFile, assetsFile } = storePaths(abs);
  brandsFileCache.delete(brandsFile);
  brandsFileCache.delete(path.join(abs, '.aimake', 'brand-kit.json'));
  assetsFileCache.delete(assetsFile);
}

export type SocialChannelKey = CanonicalPlatformKey;

export interface CreatorProfile {
  name: string;
  handle: string;
  avatarPath?: string;
  defaultLocale: 'zh-CN' | 'en';
  socialAccounts: Partial<Record<SocialChannelKey, string>>;
  accountProfiles?: Partial<Record<CanonicalPlatformKey, PlatformAccountProfile>>;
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

export type MediaVariantKey = '4k' | '2k' | '1080p' | 'srt' | 'vtt';
export type StudioAssetVariants = Partial<Record<MediaVariantKey, string>>;

export interface MediaManifestItemV1 {
  id?: string;
  kind?: 'video' | 'voiceover' | 'deck';
  productId?: string;
  version?: string;
  projectId?: string;
  title: string;
  locale?: 'zh-CN' | 'en' | 'bilingual';
  aspectRatio?: '16:9' | '9:16' | '3:4' | '4:5' | '1:1';
  durationSec?: number;
  posterSec?: number;
  voicePersona?: string;
  author?: string;
  previewPath: string;
  coverPath?: string;
  variants?: StudioAssetVariants;
  notes?: string;
  status?: 'draft' | 'review' | 'published';
}

export interface MediaManifestV1 {
  schemaVersion?: string;
  source?: string;
  generatedAt?: string;
  items: MediaManifestItemV1[];
}

export interface PlatformVariantSelection {
  platform: string;
  variantKey: MediaVariantKey | 'source';
  filePath: string;
  subtitles: { srt?: string; vtt?: string };
  note: string;
}

export interface AssetReviewComment {
  id: string;
  text: string;
  createdAt: string;
  resolved?: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
}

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
  author?: string;
  filePath: string;
  coverPath?: string;
  variants?: StudioAssetVariants;
  notes?: string;
  linkedVoiceoverId?: string;
  favorite?: boolean;
  rating?: number;
  readyToPublish?: boolean;
  linkedWorkId?: string;
  redoRequested?: boolean;
  redoNote?: string;
  hasAudio?: boolean;
  audioNote?: string;
  comments?: AssetReviewComment[];
  scriptPath?: string;
  status: 'draft' | 'review' | 'published';
  publishCopies: Partial<Record<SocialChannelKey, { title?: string; body: string; tags?: string[] }>>;
  receipts: Array<{
    channel: string;
    status: 'drafted' | 'published' | 'failed' | 'archived';
    url?: string;
    draftId?: string;
    draftEditUrl?: string;
    draftPreviewUrl?: string;
    firstReplyCopy?: string;
    publishedAt?: string;
    notes?: string;
  }>;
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
  'aimake-studio': {
    name: 'Aimake Studio',
    tagline: 'Local-First Creator Studio',
    primary: '#0F172A',
    accent: '#E11D48',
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

const HD_FIRST_PLATFORMS = new Set(['youtube', 'bilibili']);

export function selectAssetVariantForPlatform(
  asset: StudioAsset,
  platform: string
): PlatformVariantSelection {
  const normPlatform = String(platform || '').trim().toLowerCase();
  const variants = asset.variants || {};
  const subtitles: { srt?: string; vtt?: string } = {};
  if (variants.srt) subtitles.srt = variants.srt;
  if (variants.vtt) subtitles.vtt = variants.vtt;

  if (HD_FIRST_PLATFORMS.has(normPlatform)) {
    if (variants['4k']) {
      return {
        platform: normPlatform,
        variantKey: '4k',
        filePath: variants['4k'],
        subtitles,
        note: '优先 4K 母版（高码率抗二压）',
      };
    }
    if (variants['2k']) {
      return {
        platform: normPlatform,
        variantKey: '2k',
        filePath: variants['2k'],
        subtitles,
        note: '优先 2K 母版（高码率抗二压）',
      };
    }
    if (variants['1080p']) {
      return {
        platform: normPlatform,
        variantKey: '1080p',
        filePath: variants['1080p'],
        subtitles,
        note: '回退 1080p 网播版',
      };
    }
  } else {
    if (variants['1080p']) {
      return {
        platform: normPlatform,
        variantKey: '1080p',
        filePath: variants['1080p'],
        subtitles,
        note: '1080p H.264 轻量防二压档',
      };
    }
    if (asset.filePath) {
      return {
        platform: normPlatform,
        variantKey: 'source',
        filePath: asset.filePath,
        subtitles,
        note: '默认预览/源文件',
      };
    }
    if (variants['2k']) {
      return {
        platform: normPlatform,
        variantKey: '2k',
        filePath: variants['2k'],
        subtitles,
        note: '回退 2K 变体',
      };
    }
    if (variants['4k']) {
      return {
        platform: normPlatform,
        variantKey: '4k',
        filePath: variants['4k'],
        subtitles,
        note: '回退 4K 变体',
      };
    }
  }

  return {
    platform: normPlatform,
    variantKey: 'source',
    filePath: asset.filePath,
    subtitles,
    note: '默认源文件',
  };
}

export function resolvePlatformMediaRouting(
  asset: StudioAsset,
  platforms: string[] = ['youtube', 'bilibili', 'x', 'xhs', 'wechat', 'douyin']
): Record<string, PlatformVariantSelection> {
  const routing: Record<string, PlatformVariantSelection> = {};
  for (const p of platforms) {
    routing[p] = selectAssetVariantForPlatform(asset, p);
  }
  return routing;
}

function resolveRelativeToBase(baseDir: string, rawPath?: string): string | undefined {
  const trimmed = String(rawPath || '').trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('~')) {
    const expanded = expandHomePath(trimmed);
    return expanded ? path.resolve(expanded) : undefined;
  }
  return path.isAbsolute(trimmed) ? path.resolve(trimmed) : path.resolve(baseDir, trimmed);
}

function normalizeSourcePlatform(raw?: string): AssetSourcePlatform {
  const known: AssetSourcePlatform[] = [
    'aimake', 'promo-studio', 'veo', 'sora', 'kling', 'runway', 'heygen', 'cosyvoice', 'local',
  ];
  const lower = String(raw || '').trim().toLowerCase() as AssetSourcePlatform;
  return known.includes(lower) ? lower : 'local';
}

export async function scanMediaManifest(manifestOrDir: string): Promise<{
  assets: StudioAsset[];
  discoveredProductIds: string[];
  manifestPath: string | null;
  source: string;
}> {
  const resolvedInput = expandHomePath(manifestOrDir);
  if (!resolvedInput) {
    return { assets: [], discoveredProductIds: [], manifestPath: null, source: 'local' };
  }
  let manifestPath = resolvedInput;
  const st = await fs.stat(resolvedInput).catch(() => null);
  if (st?.isDirectory()) {
    manifestPath = path.join(resolvedInput, 'media-manifest.json');
  }
  if (!(await exists(manifestPath))) {
    return { assets: [], discoveredProductIds: [], manifestPath: null, source: 'local' };
  }

  let parsed: MediaManifestV1;
  try {
    parsed = JSON.parse(await fs.readFile(manifestPath, 'utf-8')) as MediaManifestV1;
  } catch {
    return { assets: [], discoveredProductIds: [], manifestPath: null, source: 'local' };
  }
  if (!parsed || !Array.isArray(parsed.items)) {
    return { assets: [], discoveredProductIds: [], manifestPath: null, source: 'local' };
  }

  const baseDir = path.dirname(manifestPath);
  const source = String(parsed.source || 'local').trim() || 'local';
  const sourcePlatform = normalizeSourcePlatform(source);
  const now = new Date().toISOString();
  const assets: StudioAsset[] = [];
  const productIds = new Set<string>();

  for (let idx = 0; idx < parsed.items.length; idx++) {
    const item = parsed.items[idx];
    if (!item || typeof item !== 'object') continue;
    const previewPath = resolveRelativeToBase(baseDir, item.previewPath);
    if (!previewPath) continue;

    const rawProduct = String(item.productId || 'default').trim();
    const productId = normalizeProductId(rawProduct);
    productIds.add(productId);

    const coverPath = resolveRelativeToBase(baseDir, item.coverPath);
    const variants: StudioAssetVariants = {};
    if (item.variants && typeof item.variants === 'object') {
      const keys: MediaVariantKey[] = ['4k', '2k', '1080p', 'srt', 'vtt'];
      for (const k of keys) {
        const resolved = resolveRelativeToBase(baseDir, item.variants[k]);
        if (resolved) variants[k] = resolved;
      }
    }
    if (!variants['1080p'] && (item.kind || 'video') === 'video') {
      variants['1080p'] = previewPath;
    }

    const version = String(item.version || item.projectId || `item-${idx + 1}`).trim();
    const id = String(item.id || `media:${productId}:${version}`).trim();
    const kind: StudioAsset['kind'] =
      item.kind === 'deck' || item.kind === 'voiceover' ? item.kind : 'video';
    const locale: StudioAsset['locale'] =
      item.locale === 'en' || item.locale === 'bilingual' ? item.locale : 'zh-CN';
    const aspectRatio = item.aspectRatio || (kind === 'video' ? '16:9' : undefined);
    const stat = await fs.stat(previewPath).catch(() => null);

    assets.push({
      id,
      kind,
      title: String(item.title || `${productId} ${version}`).trim(),
      productId,
      projectId: version || undefined,
      sourcePlatform,
      locale,
      aspectRatio,
      durationSec: typeof item.durationSec === 'number' && Number.isFinite(item.durationSec) ? item.durationSec : undefined,
      posterSec: typeof item.posterSec === 'number' && Number.isFinite(item.posterSec) ? item.posterSec : undefined,
      voicePersona: item.voicePersona ? String(item.voicePersona).trim() : undefined,
      author: normalizeAuthorName((item as { author?: unknown; actor?: unknown }).author ?? (item as { actor?: unknown }).actor),
      filePath: previewPath,
      coverPath,
      variants: Object.keys(variants).length ? variants : undefined,
      notes: item.notes ? String(item.notes).trim() : undefined,
      status: item.status === 'draft' || item.status === 'published' ? item.status : 'review',
      publishCopies: {},
      receipts: [],
      updatedAt: stat ? stat.mtime.toISOString() : now,
    });
  }

  return { assets, discoveredProductIds: Array.from(productIds), manifestPath, source };
}

export async function scanPromoStudio(promoDir: string): Promise<{
  assets: StudioAsset[];
  discoveredProductIds: string[];
}> {
  const resolvedDir = expandHomePath(promoDir);
  if (!resolvedDir) {
    return { assets: [], discoveredProductIds: [] };
  }
  const manifestRes = await scanMediaManifest(resolvedDir);
  if (manifestRes.manifestPath) {
    return { assets: manifestRes.assets, discoveredProductIds: manifestRes.discoveredProductIds };
  }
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
      const prefixSlug = lower.split(/[_-]+/)[0] || 'default';
      const productId = lower.includes('explainer_') ? 'explainer-series' : normalizeProductId(prefixSlug);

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

      // Resolve actual rendered video path if present in products/<slug>/renders/<ver>/ or dist-cdn/
      const renderDir = path.join(resolvedDir, 'products', slug, 'renders', ver);
      const candidatePaths = [
        path.join(renderDir, 'promo-web.mp4'),
        path.join(renderDir, 'promo.mp4'),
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
        path.join(resolvedDir, 'products', slug, 'renders', ver, 'poster.jpg'),
        path.join(resolvedDir, 'products', slug, 'renders', ver, 'poster.png'),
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

      const variants: StudioAssetVariants = {};
      if (await exists(filePath)) variants['1080p'] = filePath;
      const hd4k = path.join(renderDir, 'promo-4k.mp4');
      const hd2k = path.join(renderDir, 'promo-2k.mp4');
      const srtPath = path.join(renderDir, `${slug}-${ver}.srt`);
      const vttPath = path.join(renderDir, `${slug}-${ver}.vtt`);
      if (await exists(hd4k)) variants['4k'] = hd4k;
      if (await exists(hd2k)) variants['2k'] = hd2k;
      if (await exists(srtPath)) variants['srt'] = srtPath;
      if (await exists(vttPath)) variants['vtt'] = vttPath;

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
        variants: Object.keys(variants).length ? variants : undefined,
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

export async function loadV3Brands(
  workspaceDir: string,
  opts?: { readOnly?: boolean }
): Promise<V3BrandStore> {
  const absWs = path.resolve(workspaceDir);
  if (!opts?.readOnly && !ensuredBrandDirs.has(absWs)) {
    await Promise.all([
      fs.mkdir(path.join(absWs, 'decks'), { recursive: true }),
      fs.mkdir(path.join(absWs, 'imports'), { recursive: true }),
      fs.mkdir(path.join(absWs, 'covers'), { recursive: true }),
      fs.mkdir(path.join(absWs, 'exports'), { recursive: true }),
      fs.mkdir(path.join(absWs, 'publish-bundles'), { recursive: true }),
      fs.mkdir(path.join(absWs, 'knowledge'), { recursive: true }),
    ]);
    ensuredBrandDirs.add(absWs);
  }
  const { brandsFile } = storePaths(absWs);
  const userCfg = await loadStudioUserConfig();
  let store: V3BrandStore | null = null;
  const brandsSig = fileStatSig(brandsFile);
  if (brandsSig) {
    const cached = brandsFileCache.get(brandsFile);
    if (cached && cached.sig === brandsSig) {
      store = cached.store;
    } else {
      try {
        const raw = await fs.readFile(brandsFile, 'utf-8');
        const parsed = JSON.parse(raw) as V3BrandStore;
        if (parsed && parsed.creator && Array.isArray(parsed.products)) {
          store = parsed;
          brandsFileCache.set(brandsFile, { sig: brandsSig, store: parsed });
        }
      } catch {
        brandsFileCache.delete(brandsFile);
      }
    }
  } else {
    brandsFileCache.delete(brandsFile);
  }
  if (!store) {
    // Fall back to .aimake/brand-kit.json written by `aimake workspace init`
    const brandKitFile = path.join(absWs, '.aimake', 'brand-kit.json');
    const bkSig = fileStatSig(brandKitFile);
    if (bkSig) {
      const cachedBk = brandsFileCache.get(brandKitFile);
      if (cachedBk && cachedBk.sig === bkSig) {
        store = cachedBk.store;
      } else {
        const fallback = defaultBrands();
        try {
          const bkRaw = await fs.readFile(brandKitFile, 'utf-8');
          const bk = JSON.parse(bkRaw) as { brandName?: string; author?: string; handle?: string };
          const name = String(bk.brandName || bk.author || '').trim();
          const handle = String(bk.handle || '').trim();
          if (name) fallback.creator.name = name;
          if (handle) fallback.creator.handle = handle;
          brandsFileCache.set(brandKitFile, { sig: bkSig, store: fallback });
        } catch {
          brandsFileCache.delete(brandKitFile);
        }
        store = fallback;
      }
    } else {
      brandsFileCache.delete(brandKitFile);
      store = defaultBrands();
    }
  }
  const mergedSources = Array.from(
    new Set([
      ...(Array.isArray(store.contentSources) ? store.contentSources : []),
      ...(Array.isArray(userCfg.contentSources) ? userCfg.contentSources : []),
    ].map((s) => String(s || '').trim()).filter(Boolean))
  );
  return {
    ...store,
    creator: { ...store.creator, socialAccounts: { ...(store.creator.socialAccounts || {}) } },
    products: store.products.slice(),
    contentSources: mergedSources,
    ledgerPath: store.ledgerPath || userCfg.ledgerPath,
  };
}

export async function saveV3Brands(workspaceDir: string, store: V3BrandStore): Promise<V3BrandStore> {
  const absWs = path.resolve(workspaceDir);
  const { dir, brandsFile } = storePaths(absWs);
  await fs.mkdir(dir, { recursive: true });
  const next: V3BrandStore = { ...store, updatedAt: new Date().toISOString() };
  const tmpBrands = `${brandsFile}.${process.pid}.${Date.now()}.${randomUUID()}.tmp`;
  await fs.writeFile(tmpBrands, JSON.stringify(next, null, 2) + '\n', 'utf-8');
  await fs.rename(tmpBrands, brandsFile);
  brandsFileCache.delete(brandsFile);
  return next;
}

export async function loadV3Assets(workspaceDir: string): Promise<V3AssetStore> {
  const { assetsFile } = storePaths(path.resolve(workspaceDir));
  const sig = fileStatSig(assetsFile);
  if (!sig) {
    assetsFileCache.delete(assetsFile);
    return { assets: [] };
  }
  const cached = assetsFileCache.get(assetsFile);
  if (cached && cached.sig === sig) {
    return { ...cached.store, assets: cached.store.assets.slice() };
  }
  try {
    const raw = await fs.readFile(assetsFile, 'utf-8');
    const parsed = JSON.parse(raw) as V3AssetStore;
    if (parsed && Array.isArray(parsed.assets)) {
      const byId = new Map<string, StudioAsset>();
      for (const a of parsed.assets) byId.set(a.id, a);
      assetsFileCache.set(assetsFile, { sig, store: parsed, byId });
      return { ...parsed, assets: parsed.assets.slice() };
    }
  } catch {
    assetsFileCache.delete(assetsFile);
  }
  return { assets: [] };
}

export async function saveV3Assets(workspaceDir: string, store: V3AssetStore): Promise<V3AssetStore> {
  const { dir, assetsFile } = storePaths(path.resolve(workspaceDir));
  await fs.mkdir(dir, { recursive: true });
  const tmpAssets = `${assetsFile}.${process.pid}.${Date.now()}.${randomUUID()}.tmp`;
  await fs.writeFile(tmpAssets, JSON.stringify(store, null, 2) + '\n', 'utf-8');
  await fs.rename(tmpAssets, assetsFile);
  assetsFileCache.delete(assetsFile);
  return store;
}

export async function scanAndMergePromoStudio(
  workspaceDir: string,
  explicitPromoDir?: string
): Promise<{
  brands: V3BrandStore;
  assets: V3AssetStore;
  scannedCount: number;
  addedCount: number;
  configured: boolean;
  mediaDir: string;
}> {
  const brands = await loadV3Brands(workspaceDir);
  let promoDir = (explicitPromoDir || brands.promoStudioDir || '').trim();

  // Auto-discover media-manifest.json or promo.registry.tsv from mounted contentSources when promoStudioDir is unset
  const candidateDirs: string[] = [];
  if (promoDir) {
    candidateDirs.push(promoDir);
  } else {
    for (const src of brands.contentSources || []) {
      const expanded = expandHomePath(src);
      if (!expanded) continue;
      if (
        (await exists(path.join(expanded, 'media-manifest.json'))) ||
        (await exists(path.join(expanded, 'promo.registry.tsv')))
      ) {
        candidateDirs.push(src);
      }
    }
    if (candidateDirs.length > 0) {
      promoDir = candidateDirs[0];
    }
  }

  const configured = candidateDirs.length > 0;
  const scanned: StudioAsset[] = [];
  const discoveredProductIds = new Set<string>();
  const seenIds = new Set<string>();
  for (const dir of candidateDirs) {
    const res = await scanPromoStudio(dir);
    for (const pid of res.discoveredProductIds) discoveredProductIds.add(pid);
    for (const asset of res.assets) {
      if (!seenIds.has(asset.id)) {
        seenIds.add(asset.id);
        scanned.push(asset);
      }
    }
  }

  const existingBrandIds = new Set(brands.products.map((p) => p.id));
  for (const pid of discoveredProductIds) {
    if (!existingBrandIds.has(pid)) {
      brands.products.push(buildDefaultProductBrand(pid));
      existingBrandIds.add(pid);
    }
  }
  if (promoDir) {
    brands.promoStudioDir = promoDir;
  }
  const savedBrands = await saveV3Brands(workspaceDir, brands);

  const currentAssets = await loadV3Assets(workspaceDir);
  const byId = new Map<string, StudioAsset>(currentAssets.assets.map((a) => [a.id, a]));
  let addedCount = 0;
  for (const item of scanned) {
    const prev = byId.get(item.id);
    if (prev) {
      byId.set(item.id, {
        ...item,
        title: prev.title || item.title,
        productId: prev.productId || item.productId,
        projectId: prev.projectId || item.projectId,
        author: prev.author || item.author,
        variants: item.variants || prev.variants,
        notes: item.notes ?? prev.notes,
        status: prev.status,
        publishCopies: prev.publishCopies,
        receipts: prev.receipts,
      });
    } else {
      byId.set(item.id, item);
      addedCount += 1;
    }
  }
  const savedAssets = await saveV3Assets(workspaceDir, {
    assets: Array.from(byId.values()),
    lastPromoScanAt: new Date().toISOString(),
  });

  return {
    brands: savedBrands,
    assets: savedAssets,
    scannedCount: scanned.length,
    addedCount,
    configured,
    mediaDir: promoDir,
  };
}

export async function patchV3Asset(
  workspaceDir: string,
  assetId: string,
  patch: Partial<Pick<StudioAsset, 'title' | 'productId' | 'projectId' | 'sourcePlatform' | 'status' | 'coverPath' | 'variants' | 'notes' | 'linkedVoiceoverId' | 'publishCopies' | 'aspectRatio' | 'templateId' | 'receipts' | 'favorite' | 'rating' | 'readyToPublish' | 'linkedWorkId' | 'redoRequested' | 'redoNote' | 'hasAudio' | 'audioNote' | 'comments' | 'author'>>
): Promise<StudioAsset | null> {
  const store = await loadV3Assets(workspaceDir);
  const idx = store.assets.findIndex((a) => a.id === assetId);
  if (idx < 0) return null;
  const updated: StudioAsset = {
    ...store.assets[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if ('author' in patch) {
    updated.author = normalizeAuthorName(patch.author);
  }
  store.assets[idx] = updated;
  await saveV3Assets(workspaceDir, store);
  return updated;
}

export async function getV3AssetById(workspaceDir: string, assetId: string): Promise<StudioAsset | null> {
  const { assetsFile } = storePaths(path.resolve(workspaceDir));
  const sig = fileStatSig(assetsFile);
  if (sig) {
    const cached = assetsFileCache.get(assetsFile);
    if (cached && cached.sig === sig) {
      return cached.byId.get(assetId) || null;
    }
  }
  const store = await loadV3Assets(workspaceDir);
  const cachedAfter = assetsFileCache.get(assetsFile);
  if (cachedAfter) return cachedAfter.byId.get(assetId) || null;
  return store.assets.find((a) => a.id === assetId) || null;
}

export async function deleteV3Asset(
  workspaceDir: string,
  assetId: string,
): Promise<{ deleted: StudioAsset; trashedFile: string | null } | null> {
  const store = await loadV3Assets(workspaceDir);
  const idx = store.assets.findIndex((a) => a.id === assetId);
  if (idx < 0) return null;
  const [deleted] = store.assets.splice(idx, 1);
  await saveV3Assets(workspaceDir, store);
  let trashedFile: string | null = null;
  if (deleted.filePath && /\.md$/i.test(deleted.filePath)) {
    const absWorkspace = path.resolve(workspaceDir);
    const absDecksDir = path.join(absWorkspace, 'decks');
    const absTarget = path.resolve(deleted.filePath);
    if (absTarget.startsWith(absDecksDir + path.sep) && fsSync.existsSync(absTarget)) {
      const trashDir = path.join(absWorkspace, '.aimake', 'trash');
      await fs.mkdir(trashDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const trashPath = path.join(trashDir, `${stamp}-${path.basename(absTarget)}`);
      await fs.rename(absTarget, trashPath);
      trashedFile = path.relative(absWorkspace, trashPath).split(path.sep).join('/');
    }
  }
  invalidateV3MediaCaches(workspaceDir);
  return { deleted, trashedFile };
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
    author?: string;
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
    author: normalizeAuthorName(input.author),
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
  receipt: {
    channel: string;
    status: 'drafted' | 'published' | 'failed' | 'archived';
    url?: string;
    draftId?: string;
    draftEditUrl?: string;
    draftPreviewUrl?: string;
    firstReplyCopy?: string;
    publishedAt?: string;
    notes?: string;
  }
): Promise<StudioAsset | null> {
  const asset = await getV3AssetById(workspaceDir, assetId);
  if (!asset) return null;
  const now = new Date().toISOString();
  const normalizedChannel = normalizePlatformKey(receipt.channel) || receipt.channel.trim().toLowerCase();
  const existing = Array.isArray(asset.receipts) ? [...asset.receipts] : [];
  const nextPatch: StudioAsset['receipts'][number] = {
    channel: normalizedChannel,
    status: receipt.status,
  };
  if (receipt.url?.trim()) nextPatch.url = receipt.url.trim();
  if (receipt.draftId?.trim()) nextPatch.draftId = receipt.draftId.trim();
  if (receipt.draftEditUrl?.trim()) nextPatch.draftEditUrl = receipt.draftEditUrl.trim();
  if (receipt.draftPreviewUrl?.trim()) nextPatch.draftPreviewUrl = receipt.draftPreviewUrl.trim();
  if (receipt.firstReplyCopy?.trim()) nextPatch.firstReplyCopy = receipt.firstReplyCopy.trim();
  if (receipt.status === 'published') {
    nextPatch.publishedAt = receipt.publishedAt || now;
  } else if (receipt.publishedAt?.trim()) {
    nextPatch.publishedAt = receipt.publishedAt.trim();
  }
  if (receipt.notes?.trim()) nextPatch.notes = receipt.notes.trim();

  const idx = existing.findIndex((r) => (normalizePlatformKey(r.channel) || r.channel) === normalizedChannel);
  if (idx >= 0) existing[idx] = { ...existing[idx], ...nextPatch };
  else existing.push(nextPatch);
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

export type KitAssetCategory = 'bgm' | 'voice' | 'intro_outro' | 'motion_sfx' | 'brand_visual';

export interface KitAsset {
  id: string;
  category: KitAssetCategory;
  title: string;
  subtitle: string;
  filePath: string;
  mimeKind: 'audio' | 'video' | 'image';
  sizeBytes: number;
  productId?: string;
  tags: string[];
  recommendedGainDb?: number;
  engine?: string;
  language?: string;
}

function walkFilesShallow(dir: string, maxDepth: number, exts: Set<string>, out: string[], depth = 0): void {
  if (depth > maxDepth || !fsSync.existsSync(dir)) return;
  let entries: fsSync.Dirent[];
  try {
    entries = fsSync.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    if (ent.name.startsWith('.') || ent.name === 'node_modules' || ent.name === 'dist-cdn') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkFilesShallow(full, maxDepth, exts, out, depth + 1);
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      if (exts.has(ext)) out.push(full);
    }
  }
}

export async function listV3KitAssets(workspaceDir: string, forceRefresh = false): Promise<KitAsset[]> {
  const absWs = path.resolve(workspaceDir);
  const now = Date.now();
  const cached = kitAssetsCache.get(absWs);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.items.slice();
  }

  const items: KitAsset[] = [];
  const seenPaths = new Set<string>();
  const seenBgmSizes = new Set<number>();
  const brands = await loadV3Brands(absWs);
  const rawPromo = (brands.promoStudioDir || '').trim()
    ? expandHomePath(brands.promoStudioDir!.trim())
    : path.resolve(absWs, '../promo-studio');
  const promoDir = fsSync.existsSync(path.join(rawPromo, 'products'))
    ? rawPromo
    : fsSync.existsSync(path.join(path.dirname(rawPromo), 'products'))
      ? path.dirname(rawPromo)
      : path.resolve(absWs, '../promo-studio');

  const pushItem = (item: KitAsset) => {
    const norm = path.resolve(item.filePath);
    if (seenPaths.has(norm)) return;
    seenPaths.add(norm);
    items.push({ ...item, filePath: norm });
  };

  // 1. Optional user-curated .aimake/brand-kit.json
  const customKitFile = path.join(absWs, '.aimake', 'brand-kit.json');
  if (fsSync.existsSync(customKitFile)) {
    try {
      const parsed = JSON.parse(await fs.readFile(customKitFile, 'utf-8')) as { items?: KitAsset[] };
      for (const it of parsed.items || []) {
        if (it?.id && it?.filePath && fsSync.existsSync(it.filePath)) {
          const st = fsSync.statSync(it.filePath);
          pushItem({ ...it, sizeBytes: st.size });
        }
      }
    } catch {
      // ignore malformed custom kit file
    }
  }

  // 2. BGM & SFX from promo-studio/products/*/renders/*/bgm*.wav
  const promoProductsDir = path.join(promoDir, 'products');
  if (fsSync.existsSync(promoProductsDir)) {
    const audioFiles: string[] = [];
    walkFilesShallow(promoProductsDir, 4, new Set(['.wav', '.mp3', '.m4a']), audioFiles);
    for (const fp of audioFiles) {
      const base = path.basename(fp).toLowerCase();
      if (!base.includes('bgm') && !base.includes('sfx') && !base.includes('music')) continue;
      let st: fsSync.Stats;
      try { st = fsSync.statSync(fp); } catch { continue; }
      if (st.size < 20_000) continue;
      const rel = path.relative(promoProductsDir, fp);
      const parts = rel.split(path.sep);
      const prod = parts[0] || 'general';
      const variant = parts[2] || '';
      const isSfx = base.includes('sfx');
      if (!isSfx && seenBgmSizes.has(st.size)) continue;
      if (!isSfx) seenBgmSizes.add(st.size);
      const id = makeStableKitId(`kit:${isSfx ? 'sfx' : 'bgm'}:${prod.replace(/[^a-zA-Z0-9_-]+/g, '_')}`, variant || base, fp);
      pushItem({
        id,
        category: isSfx ? 'motion_sfx' : 'bgm',
        title: isSfx ? `${prod} 动效微音效 (${variant || base})` : `${prod} 专属背景音 (${variant || 'default'})`,
        subtitle: isSfx ? '转场 / 点击 / 提示微音效混轨' : '宣传片级衬底 BGM · 建议压低至 -22 dB',
        filePath: fp,
        mimeKind: 'audio',
        sizeBytes: st.size,
        productId: normalizeProductId(prod),
        tags: isSfx ? ['SFX', '微音效', prod] : ['BGM', '可循环', prod],
        recommendedGainDb: isSfx ? -14 : -22,
      });
    }
  }

  // 3. TTS Voice samples from creator-ops/social-works/*/*-vo.wav & promo-studio/inbox-vo/*.wav
  const voCandidates: Array<{ fp: string; source: string }> = [];
  const socialDir = path.join(absWs, 'social-works');
  if (fsSync.existsSync(socialDir)) {
    const swAudio: string[] = [];
    walkFilesShallow(socialDir, 2, new Set(['.wav', '.mp3']), swAudio);
    for (const fp of swAudio) voCandidates.push({ fp, source: 'creator-ops' });
  }
  const inboxVoDir = path.join(promoDir, 'inbox-vo');
  if (fsSync.existsSync(inboxVoDir)) {
    const ivAudio: string[] = [];
    walkFilesShallow(inboxVoDir, 1, new Set(['.wav', '.mp3']), ivAudio);
    for (const fp of ivAudio) voCandidates.push({ fp, source: 'promo-studio' });
  }
  for (const { fp, source } of voCandidates) {
    let st: fsSync.Stats;
    try { st = fsSync.statSync(fp); } catch { continue; }
    if (st.size < 10_000) continue;
    const base = path.basename(fp, path.extname(fp));
    const lower = base.toLowerCase();
    const isEn = lower.includes('_en') || lower.includes('-en') || lower.includes('orus');
    const engine = lower.includes('cosy') ? 'CosyVoice' : 'Gemini TTS';
    const voiceLabel = lower.includes('aidone')
      ? 'Puck · 中文科技男声'
      : lower.includes('xiao-o')
        ? 'Zephyr · 中文清亮女声'
        : lower.includes('orus')
          ? 'Orus · 英文稳重男声'
          : isEn
            ? 'EN Narrator · 英文旁白'
            : 'ZH Narrator · 中文旁白';
    pushItem({
      id: makeStableKitId('kit:voice', base, fp),
      category: 'voice',
      title: `${voiceLabel} (${base})`,
      subtitle: `${engine} · ${isEn ? 'English' : '简体中文'} · 来源 ${source}`,
      filePath: fp,
      mimeKind: 'audio',
      sizeBytes: st.size,
      tags: [engine, isEn ? 'EN' : 'ZH', '可试听'],
      engine,
      language: isEn ? 'en-US' : 'zh-CN',
    });
  }

  // 4. Custom workspace + contentSource repo .aimake/kit/{intro_outro,motion_sfx,brand_visual,bgm,voice}
  const sourcePaths = (brands.contentSources || []).map((src: string | { path?: string }) =>
    expandHomePath(typeof src === 'string' ? src : (src?.path || ''))
  ).filter(Boolean);
  const kitRoots = Array.from(new Set([
    path.join(absWs, '.aimake', 'kit'),
    ...sourcePaths.map((sp: string) => path.join(path.resolve(sp, '..'), '.aimake', 'kit')),
  ]));
  const folderCategories: Array<{ folder: string; cat: KitAssetCategory }> = [
    { folder: 'intro_outro', cat: 'intro_outro' },
    { folder: 'motion_sfx', cat: 'motion_sfx' },
    { folder: 'brand_visual', cat: 'brand_visual' },
    { folder: 'bgm', cat: 'bgm' },
    { folder: 'voice', cat: 'voice' },
  ];
  for (const rootDir of kitRoots) {
  for (const { folder, cat } of folderCategories) {
    const dir = path.join(rootDir, folder);
    if (!fsSync.existsSync(dir)) continue;
    const files: string[] = [];
    walkFilesShallow(dir, 2, new Set(['.mp4', '.mov', '.webm', '.wav', '.mp3', '.png', '.jpg', '.jpeg', '.svg', '.webp']), files);
    for (const fp of files) {
      let st: fsSync.Stats;
      try { st = fsSync.statSync(fp); } catch { continue; }
      const ext = path.extname(fp).toLowerCase();
      const mimeKind: 'audio' | 'video' | 'image' = ['.mp4', '.mov', '.webm'].includes(ext)
        ? 'video'
        : ['.wav', '.mp3'].includes(ext)
          ? 'audio'
          : 'image';
      const base = path.basename(fp, ext);
      pushItem({
        id: makeStableKitId(`kit:${cat}`, base, fp),
        category: cat,
        title: base,
        subtitle: `工作区自定义素材 · ${folder}`,
        filePath: fp,
        mimeKind,
        sizeBytes: st.size,
        tags: [cat, ext.replace('.', '').toUpperCase()],
      });
    }
  }

  }

  // 5. Brand visuals (logos / icons from workspace, promoDir & sibling products)
  const brandBases = Array.from(new Set([
    absWs,
    ...(promoDir ? [promoDir] : []),
    ...sourcePaths.map((sp: string) => path.resolve(sp, '..')),
  ]));
  const brandVisualCandidates: Array<{ fp: string; title: string; subtitle: string; tags: string[] }> = [
    {
      fp: brandBases.map((b) => path.resolve(b, '../../products/aimake-studio/desktop/macos/aimake-logo-mark.svg')).find((p) => fsSync.existsSync(p)) || path.resolve(absWs, '../../products/aimake-studio/desktop/macos/aimake-logo-mark.svg'),
      title: 'Aimake Studio 矢量 Logo Mark',
      subtitle: 'SVG 矢量透明底 · 适用于封面水印与片头角标',
      tags: ['Brand Kit', 'SVG', 'Aimake'],
    },
    {
      fp: brandBases.map((b) => path.resolve(b, '../../products/aimake-studio/desktop/macos/AppIconMaster.png')).find((p) => fsSync.existsSync(p)) || path.resolve(absWs, '../../products/aimake-studio/desktop/macos/AppIconMaster.png'),
      title: 'Aimake Studio 应用图标母版 (1024px)',
      subtitle: '高清 PNG · 适用于产品介绍卡与片尾角标',
      tags: ['Brand Kit', 'PNG', 'Aimake'],
    },
  ];
  for (const c of brandVisualCandidates) {
    if (fsSync.existsSync(c.fp)) {
      const st = fsSync.statSync(c.fp);
      pushItem({
        id: makeStableKitId('kit:brand', path.basename(c.fp), c.fp),
        category: 'brand_visual',
        title: c.title,
        subtitle: c.subtitle,
        filePath: c.fp,
        mimeKind: 'image',
        sizeBytes: st.size,
        tags: c.tags,
      });
    }
  }

  const byId = new Map<string, KitAsset>();
  for (const it of items) byId.set(it.id, it);
  kitAssetsCache.set(absWs, { expiresAt: now + 15_000, items, byId });
  return items.slice();
}

export async function getV3KitAssetById(workspaceDir: string, kitId: string): Promise<KitAsset | null> {
  const absWs = path.resolve(workspaceDir);
  const cached = kitAssetsCache.get(absWs);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.byId.get(kitId) || null;
  }
  await listV3KitAssets(absWs);
  return kitAssetsCache.get(absWs)?.byId.get(kitId) || null;
}
