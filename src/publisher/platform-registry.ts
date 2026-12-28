export type CorePublishPlatformKey =
  | 'xhs'
  | 'douyin'
  | 'bilibili'
  | 'wechat'
  | 'zhihu'
  | 'juejin'
  | 'devto'
  | 'x'
  | 'youtube'
  | 'bluesky';

export type CanonicalPlatformKey =
  | CorePublishPlatformKey
  | 'jike'
  | 'linkedin'
  | 'reddit';

export const CORE_10_PLATFORMS: readonly CorePublishPlatformKey[] = [
  'xhs',
  'douyin',
  'bilibili',
  'wechat',
  'zhihu',
  'juejin',
  'devto',
  'x',
  'youtube',
  'bluesky',
] as const;

export type PlatformDeliveryMode = 'byo_cua' | 'postiz_api' | 'mcp_direct' | 'manual';

export type PlatformContentKind = 'carousel' | 'video' | 'article' | 'microblog';

export interface PlatformAccountCapabilities {
  /** Whether clickable protocol URLs (http/https) are allowed in body/description without verification block. */
  httpsLinksAllowed: boolean;
  /** Whether custom thumbnail/cover uploads are unlocked on this account. */
  customThumbnailAllowed: boolean;
  /** Whether long-form video (>15 min) is unlocked. */
  longVideoAllowed: boolean;
  /** Maximum image count for carousel/gallery posts. */
  maxImageCount?: number;
  /** Whether embedded images must be publicly hosted URLs rather than local paths. */
  requiresPublicImageUrls?: boolean;
  /** Whether main post should avoid external URLs and move them to first reply. */
  disallowsMainPostLinks?: boolean;
}

export interface PlatformAccountProfile {
  platform: CanonicalPlatformKey;
  handle?: string;
  verified?: boolean;
  capabilities?: Partial<PlatformAccountCapabilities>;
  defaultCategory?: string;
  notes?: string;
}

export interface PlatformSpec {
  key: CanonicalPlatformKey;
  label: string;
  shortLabel: string;
  locale: 'zh-CN' | 'en';
  contentKinds: PlatformContentKind[];
  defaultDelivery: PlatformDeliveryMode;
  channelBadge: string;
  aspectHints: string[];
  titleMax?: number;
  bodyMax?: number;
  summaryMax?: number;
  tagMax?: number;
  singleSessionLock?: boolean;
  defaultCategory?: string;
  defaultCapabilities: PlatformAccountCapabilities;
}

export const PLATFORM_REGISTRY: Record<CanonicalPlatformKey, PlatformSpec> = {
  xhs: {
    key: 'xhs',
    label: '小红书',
    shortLabel: '小红书',
    locale: 'zh-CN',
    contentKinds: ['carousel', 'video'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['3:4', '9:16'],
    titleMax: 20,
    bodyMax: 1000,
    tagMax: 10,
    singleSessionLock: true,
    defaultCapabilities: {
      httpsLinksAllowed: false,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
      maxImageCount: 9,
    },
  },
  douyin: {
    key: 'douyin',
    label: '抖音',
    shortLabel: '抖音',
    locale: 'zh-CN',
    contentKinds: ['video', 'carousel'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['3:4', '4:3', '9:16'],
    titleMax: 30,
    bodyMax: 1000,
    tagMax: 5,
    defaultCapabilities: {
      httpsLinksAllowed: false,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
      maxImageCount: 12,
    },
  },
  bilibili: {
    key: 'bilibili',
    label: 'B 站',
    shortLabel: 'B站',
    locale: 'zh-CN',
    contentKinds: ['video', 'article'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['16:9', '4:3'],
    titleMax: 80,
    bodyMax: 2000,
    tagMax: 10,
    defaultCategory: '科技数码',
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  wechat: {
    key: 'wechat',
    label: '微信公众号',
    shortLabel: '公众号',
    locale: 'zh-CN',
    contentKinds: ['article'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['2.35:1', '1:1'],
    titleMax: 64,
    summaryMax: 120,
    defaultCapabilities: {
      httpsLinksAllowed: false,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  zhihu: {
    key: 'zhihu',
    label: '知乎',
    shortLabel: '知乎',
    locale: 'zh-CN',
    contentKinds: ['article', 'microblog'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['16:9'],
    titleMax: 100,
    tagMax: 5,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  juejin: {
    key: 'juejin',
    label: '稀土掘金',
    shortLabel: '掘金',
    locale: 'zh-CN',
    contentKinds: ['article'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['16:9'],
    titleMax: 100,
    summaryMax: 100,
    tagMax: 5,
    defaultCategory: '人工智能',
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  devto: {
    key: 'devto',
    label: 'Dev.to',
    shortLabel: 'Dev.to',
    locale: 'en',
    contentKinds: ['article'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['1000x420', '16:9'],
    titleMax: 128,
    tagMax: 4,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
      requiresPublicImageUrls: true,
    },
  },
  x: {
    key: 'x',
    label: 'X (Twitter)',
    shortLabel: 'X',
    locale: 'en',
    contentKinds: ['microblog', 'video'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['16:9', '1:1'],
    bodyMax: 280,
    tagMax: 3,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: false,
      maxImageCount: 4,
      disallowsMainPostLinks: true,
    },
  },
  youtube: {
    key: 'youtube',
    label: 'YouTube',
    shortLabel: 'YouTube',
    locale: 'en',
    contentKinds: ['video'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['16:9', '9:16'],
    titleMax: 100,
    bodyMax: 5000,
    tagMax: 15,
    defaultCategory: 'Science & Technology',
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  bluesky: {
    key: 'bluesky',
    label: 'Bluesky',
    shortLabel: 'Bluesky',
    locale: 'en',
    contentKinds: ['microblog'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['16:9', '1:1'],
    bodyMax: 300,
    tagMax: 4,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: false,
      maxImageCount: 4,
    },
  },
  jike: {
    key: 'jike',
    label: '即刻',
    shortLabel: '即刻',
    locale: 'zh-CN',
    contentKinds: ['microblog', 'carousel'],
    defaultDelivery: 'byo_cua',
    channelBadge: 'BYO-CUA',
    aspectHints: ['3:4', '1:1'],
    bodyMax: 2000,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: false,
      maxImageCount: 9,
    },
  },
  linkedin: {
    key: 'linkedin',
    label: 'LinkedIn',
    shortLabel: 'LinkedIn',
    locale: 'en',
    contentKinds: ['article', 'microblog', 'video'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['16:9', '4:5'],
    bodyMax: 3000,
    tagMax: 5,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
  reddit: {
    key: 'reddit',
    label: 'Reddit',
    shortLabel: 'Reddit',
    locale: 'en',
    contentKinds: ['article', 'microblog', 'video'],
    defaultDelivery: 'postiz_api',
    channelBadge: 'Postiz API',
    aspectHints: ['16:9'],
    titleMax: 300,
    defaultCapabilities: {
      httpsLinksAllowed: true,
      customThumbnailAllowed: true,
      longVideoAllowed: true,
    },
  },
};

const PLATFORM_ALIAS_MAP: Record<string, CanonicalPlatformKey> = {
  xhs: 'xhs',
  xiaohongshu: 'xhs',
  rednote: 'xhs',
  '小红书': 'xhs',
  douyin: 'douyin',
  dy: 'douyin',
  '抖音': 'douyin',
  bilibili: 'bilibili',
  bili: 'bilibili',
  'b站': 'bilibili',
  'b 站': 'bilibili',
  '哔哩哔哩': 'bilibili',
  wechat: 'wechat',
  wechat_mp: 'wechat',
  'wechat-mp': 'wechat',
  weixin: 'wechat',
  mp: 'wechat',
  '公众号': 'wechat',
  '微信公众号': 'wechat',
  '微信': 'wechat',
  zhihu: 'zhihu',
  '知乎': 'zhihu',
  juejin: 'juejin',
  '掘金': 'juejin',
  '稀土掘金': 'juejin',
  devto: 'devto',
  'dev.to': 'devto',
  'dev-to': 'devto',
  x: 'x',
  twitter: 'x',
  'x (twitter)': 'x',
  'x / twitter': 'x',
  'x/twitter': 'x',
  youtube: 'youtube',
  yt: 'youtube',
  '油管': 'youtube',
  bluesky: 'bluesky',
  bsky: 'bluesky',
  jike: 'jike',
  '即刻': 'jike',
  linkedin: 'linkedin',
  reddit: 'reddit',
};

export function normalizePlatformKey(raw: string): CanonicalPlatformKey | null {
  const cleaned = String(raw || '').trim().toLowerCase();
  if (!cleaned) return null;
  if (Object.prototype.hasOwnProperty.call(PLATFORM_ALIAS_MAP, cleaned)) {
    return PLATFORM_ALIAS_MAP[cleaned];
  }
  if (cleaned.includes('小红书') || cleaned.includes('xiaohongshu')) return 'xhs';
  if (cleaned.includes('抖音') || cleaned.includes('douyin')) return 'douyin';
  if (cleaned.includes('b站') || cleaned.includes('b 站') || cleaned.includes('bilibili') || cleaned.includes('哔哩')) return 'bilibili';
  if (cleaned.includes('公众号') || cleaned.includes('微信') || cleaned.includes('wechat')) return 'wechat';
  if (cleaned.includes('知乎') || cleaned.includes('zhihu')) return 'zhihu';
  if (cleaned.includes('掘金') || cleaned.includes('juejin')) return 'juejin';
  if (cleaned.includes('dev.to') || cleaned.includes('devto')) return 'devto';
  if (cleaned.includes('youtube') || cleaned === 'yt') return 'youtube';
  if (cleaned.includes('bluesky') || cleaned.includes('bsky')) return 'bluesky';
  if (cleaned.includes('即刻') || cleaned.includes('jike')) return 'jike';
  if (cleaned.includes('linkedin')) return 'linkedin';
  if (cleaned.includes('reddit')) return 'reddit';
  if (cleaned === 'x' || cleaned.includes('twitter')) return 'x';
  return null;
}

export function getPlatformSpec(platform: CanonicalPlatformKey): PlatformSpec {
  return PLATFORM_REGISTRY[platform];
}

export function resolveEffectiveCapabilities(
  platform: CanonicalPlatformKey,
  profile?: PlatformAccountProfile
): PlatformAccountCapabilities {
  const base = PLATFORM_REGISTRY[platform].defaultCapabilities;
  if (!profile) return { ...base };
  const merged: PlatformAccountCapabilities = {
    ...base,
    ...(profile.capabilities || {}),
  };
  if (platform === 'youtube' && profile.verified === false) {
    if (profile.capabilities?.httpsLinksAllowed === undefined) {
      merged.httpsLinksAllowed = false;
    }
    if (profile.capabilities?.customThumbnailAllowed === undefined) {
      merged.customThumbnailAllowed = false;
    }
  }
  return merged;
}

export function parsePlatformList(raw?: string): CanonicalPlatformKey[] {
  if (!raw || !raw.trim() || raw.trim().toLowerCase() === 'all') {
    return [...CORE_10_PLATFORMS];
  }
  const out: CanonicalPlatformKey[] = [];
  const invalid: string[] = [];
  for (const part of raw.split(/[,，\s]+/)) {
    const token = part.trim();
    if (!token) continue;
    const norm = normalizePlatformKey(token);
    if (!norm) {
      if (!invalid.includes(token)) invalid.push(token);
      continue;
    }
    if (!out.includes(norm)) {
      out.push(norm);
    }
  }
  if (invalid.length > 0) {
    throw new Error(`Unsupported platform(s): ${invalid.join(', ')}`);
  }
  return out.length > 0 ? out : [...CORE_10_PLATFORMS];
}
