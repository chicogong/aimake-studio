import type {
  AudioFirstVideoDraft,
  BgmPresetId,
  VideoAspectRatio,
  VideoSceneKind,
  VideoThemeId,
} from '../schema/video-storyboard.js';

export type VideoTemplateId =
  | 'product-launch-16x9'
  | 'product-reel-9x16'
  | 'diagram-explainer-30s'
  | 'personal-card-48s'
  | 'global-launch-en-30s'
  | 'multi-platform-covers';

export interface VideoTemplateSpec {
  id: VideoTemplateId;
  name: string;
  description: string;
  aspectRatios: VideoAspectRatio[];
  defaultTheme: VideoThemeId;
  supportedThemes: VideoThemeId[];
  defaultBgm: BgmPresetId;
  recommendedVoice: string;
  sceneKinds: VideoSceneKind[];
  typicalDurationSec: [number, number];
  targetChannels: string[];
}

export const VIDEO_TEMPLATES: readonly VideoTemplateSpec[] = [
  {
    id: 'product-launch-16x9',
    name: 'Product Launch Film (16:9)',
    description: 'Flagship horizontal launch film with Swiss/Apple/Noir typography, real UI frames & metrics.',
    aspectRatios: ['16:9'],
    defaultTheme: 'editorial_ivory',
    supportedThemes: ['editorial_ivory', 'apple_light', 'studio_dark', 'warm_indigo'],
    defaultBgm: 'editorial_piano',
    recommendedVoice: 'Charon',
    sceneKinds: ['hook_cards', 'hero_split', 'screenshot_stage', 'dual_device', 'metrics_evidence', 'cta_close'],
    typicalDurationSec: [25, 55],
    targetChannels: ['Website Hero', 'Bilibili', 'YouTube', 'X', 'V2EX'],
  },
  {
    id: 'product-reel-9x16',
    name: 'Social Vertical Reel (9:16)',
    description: 'Native 9:16 portrait motion layout enforcing universal safe zones for Xiaohongshu, Channels & Shorts.',
    aspectRatios: ['9:16'],
    defaultTheme: 'apple_bento',
    supportedThemes: ['swiss_editorial', 'apple_bento', 'linear_noir'],
    defaultBgm: 'apple_pulse',
    recommendedVoice: 'Puck',
    sceneKinds: ['v_editorial_hook', 'v_hero_object', 'v_bento_grid', 'v_diagram_pan', 'v_cta_poster'],
    typicalDurationSec: [20, 48],
    targetChannels: ['Xiaohongshu', 'WeChat Channels', 'Douyin', 'YouTube Shorts', 'Reels'],
  },
  {
    id: 'diagram-explainer-30s',
    name: 'Single-Diagram 30s Tech Explainer',
    description: '3s gotcha hook -> 4K diagram pan breakdown -> golden engineering rule -> open-book/blog CTA.',
    aspectRatios: ['16:9', '9:16'],
    defaultTheme: 'swiss_editorial',
    supportedThemes: ['editorial_ivory', 'swiss_editorial'],
    defaultBgm: 'editorial_piano',
    recommendedVoice: 'Charon',
    sceneKinds: ['hook_cards', 'screenshot_stage', 'v_editorial_hook', 'v_diagram_pan', 'v_bento_grid', 'cta_close', 'v_cta_poster'],
    typicalDurationSec: [28, 40],
    targetChannels: ['Xiaohongshu', 'Bilibili', 'WeChat Channels', 'YouTube Shorts', 'X'],
  },
  {
    id: 'personal-card-48s',
    name: 'Founder / Creator Editorial Card',
    description: 'Warm Swiss editorial personal intro card covering identity, 4 pillars, open knowledge & product matrix.',
    aspectRatios: ['16:9', '9:16'],
    defaultTheme: 'swiss_editorial',
    supportedThemes: ['editorial_ivory', 'swiss_editorial'],
    defaultBgm: 'editorial_piano',
    recommendedVoice: 'Charon',
    sceneKinds: ['hero_split', 'hook_cards', 'screenshot_stage', 'dual_device', 'cta_close', 'v_hero_object', 'v_bento_grid', 'v_diagram_pan', 'v_cta_poster'],
    typicalDurationSec: [40, 50],
    targetChannels: ['Portfolio Hero', 'Bilibili Pinned', 'YouTube Trailer', 'Xiaohongshu Pinned', 'X Pinned'],
  },
  {
    id: 'global-launch-en-30s',
    name: 'Global English Launch Teaser (PH / X)',
    description: 'Punchy 30s Linear Noir English launch video tailored for Product Hunt, X & GitHub README.',
    aspectRatios: ['16:9'],
    defaultTheme: 'studio_dark',
    supportedThemes: ['studio_dark', 'apple_light'],
    defaultBgm: 'apple_pulse',
    recommendedVoice: 'Puck',
    sceneKinds: ['hook_cards', 'screenshot_stage', 'cta_close'],
    typicalDurationSec: [25, 35],
    targetChannels: ['Product Hunt', 'X', 'GitHub README', 'YouTube'],
  },
  {
    id: 'multi-platform-covers',
    name: '3-Ratio Designer Cover Pack',
    description: 'Simultaneous 16:9 (1920x1080), 3:4 (1242x1660) & WeChat 2.35:1 (1800x766) cover generator.',
    aspectRatios: ['16:9', '9:16'],
    defaultTheme: 'swiss_editorial',
    supportedThemes: ['swiss_editorial', 'apple_bento', 'linear_noir', 'warm_indigo'],
    defaultBgm: 'editorial_piano',
    recommendedVoice: 'Charon',
    sceneKinds: ['hero_split', 'v_hero_object'],
    typicalDurationSec: [0, 0],
    targetChannels: ['Bilibili/YouTube (16:9)', 'Xiaohongshu/Channels (3:4)', 'WeChat Official Account (2.35:1)'],
  },
];

export function listVideoTemplates(): readonly VideoTemplateSpec[] {
  return VIDEO_TEMPLATES;
}

export function getVideoTemplate(id: VideoTemplateId): VideoTemplateSpec {
  const found = VIDEO_TEMPLATES.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Unknown video template: ${id}`);
  }
  return found;
}

export function scaffoldDiagramExplainerDraft(input: {
  title: string;
  hookHeadline: string;
  hookHeadline2: string;
  diagramPath: string;
  ctaUrl: string;
  hookNarration: string;
  diagramNarration: string;
  ctaNarration: string;
  aspectRatio?: VideoAspectRatio;
}): AudioFirstVideoDraft {
  const vertical = input.aspectRatio === '9:16';
  return {
    product: input.title,
    brand_wordmark: 'AIMAKE · EXPLAINER',
    theme: vertical ? 'swiss_editorial' : 'editorial_ivory',
    aspect_ratio: input.aspectRatio ?? '16:9',
    scenes: [
      {
        kind: vertical ? 'v_editorial_hook' : 'hook_cards',
        dark: true,
        headline: input.hookHeadline,
        headline2: input.hookHeadline2,
        narration: input.hookNarration,
      },
      {
        kind: vertical ? 'v_diagram_pan' : 'screenshot_stage',
        dark: false,
        headline: input.title,
        image: input.diagramPath,
        narration: input.diagramNarration,
      },
      {
        kind: vertical ? 'v_cta_poster' : 'cta_close',
        dark: true,
        headline: input.title,
        url: input.ctaUrl,
        narration: input.ctaNarration,
      },
    ],
  };
}
