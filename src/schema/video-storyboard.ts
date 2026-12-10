export type VideoAspectRatio = '16:9' | '9:16';

export type VideoThemeId =
  | 'editorial_ivory'
  | 'swiss_editorial'
  | 'apple_light'
  | 'apple_bento'
  | 'studio_dark'
  | 'linear_noir'
  | 'warm_indigo';

export type BgmPresetId =
  | 'editorial_piano'
  | 'apple_pulse'
  | 'dark_cinema'
  | 'warm_acoustic';

export type SceneTransition =
  | 'ink_wipe'
  | 'paper_slide'
  | 'cross_dissolve'
  | 'snap_cut';

export type HorizontalSceneKind =
  | 'hook_cards'
  | 'hero_split'
  | 'screenshot_stage'
  | 'dual_device'
  | 'metrics_evidence'
  | 'cta_close';

export type VerticalSceneKind =
  | 'v_editorial_hook'
  | 'v_hero_object'
  | 'v_bento_grid'
  | 'v_diagram_pan'
  | 'v_cta_poster';

export type VideoSceneKind = HorizontalSceneKind | VerticalSceneKind;

export interface SpringPhysicsConfig {
  stiffness: number;
  damping: number;
  mass?: number;
}

export interface VideoCardItem {
  title: string;
  desc: string;
}

export interface VideoBentoTile {
  tag?: string;
  big?: string;
  title: string;
  desc: string;
}

export interface VideoMetricItem {
  target: number;
  unit: string;
  title: string;
  desc: string;
}

export interface VideoSceneSpec {
  start: number;
  end: number;
  kind: VideoSceneKind;
  dark?: boolean;
  eyebrow?: string;
  index_label?: string;
  chapter?: string;
  headline?: string;
  headline2?: string;
  subtitle?: string;
  image?: string;
  image2?: string;
  transition?: SceneTransition;
  cards?: VideoCardItem[];
  bullets?: string[];
  tiles?: VideoBentoTile[];
  metrics?: VideoMetricItem[];
  pills?: string[];
  url?: string;
  footer?: string;
}

export interface VideoStoryboard {
  product: string;
  brand_wordmark: string;
  theme: VideoThemeId;
  aspect_ratio?: VideoAspectRatio;
  duration_sec: number;
  spring?: SpringPhysicsConfig;
  scenes: VideoSceneSpec[];
}

export interface SubtitleCue {
  id: number;
  start: number;
  end: number;
  text: string;
}

export interface SubtitleTrack {
  cues: SubtitleCue[];
}

/** Audio-first authoring input: authors write per-scene narration instead of hand-calculating timestamps. */
export interface AudioFirstSceneDraft extends Omit<VideoSceneSpec, 'start' | 'end'> {
  narration: string;
  /** Exact measured spoken duration in seconds (from src/speech/ + ffprobe). */
  audio_duration_sec?: number;
  /** Minimum visual hold duration floor in seconds. */
  min_duration_sec?: number;
}

export interface AudioFirstVideoDraft {
  product: string;
  brand_wordmark: string;
  theme: VideoThemeId;
  aspect_ratio?: VideoAspectRatio;
  lead_in_sec?: number;
  tail_out_sec?: number;
  scene_gap_sec?: number;
  /** Optional single master VO duration when audio is not split per scene. */
  master_vo_duration_sec?: number;
  scenes: AudioFirstSceneDraft[];
}

/** Universal 9:16 social UI safe-zone contract (Xiaohongshu / Douyin / WeChat Channels / Reels / Shorts). */
export const VERTICAL_SAFE_ZONE = {
  width: 1080,
  height: 1920,
  topClearPx: 210,
  bottomClearPx: 450,
  rightClearPx: 100,
  subtitleBandTopPx: 1378,
  subtitleBandBottomPx: 1448,
} as const;

export const VIDEO_DELIVERY_GATE = {
  fps: 30,
  colorSpace: 'bt709',
  targetLufs: -14,
  maxAvDriftSec: 0.15,
  maxWebSizeBytes: 12 * 1024 * 1024,
} as const;

export const DEFAULT_SPRING: SpringPhysicsConfig = {
  stiffness: 190,
  damping: 21,
  mass: 1,
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function estimateSpeechWeight(text: string): number {
  let weight = 0;
  for (const ch of text) {
    if (ch >= '\u4e00' && ch <= '\u9fff') {
      weight += 1.0;
    } else if (!/\s/.test(ch)) {
      weight += 0.45;
    }
  }
  return Math.max(1.0, weight);
}

export function splitNarrationIntoCues(narration: string): string[] {
  return narration
    .split(/[。！？!?；;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Audio-First Derived Timeline Compiler (Remotion calculateMetadata / Motion Canvas pattern).
 * Derives exact scene start/end timestamps, total duration_sec, and synced SubtitleTrack
 * directly from measured speech durations so editing copy never desyncs downstream scenes.
 */
export function deriveAudioFirstTimeline(draft: AudioFirstVideoDraft): {
  storyboard: VideoStoryboard;
  subtitles: SubtitleTrack;
} {
  if (!draft.scenes.length) {
    throw new Error('AudioFirstVideoDraft must contain at least one scene.');
  }

  const leadIn = draft.lead_in_sec ?? 0.5;
  const tailOut = draft.tail_out_sec ?? 1.2;
  const sceneGap = draft.scene_gap_sec ?? 0.35;

  const weights = draft.scenes.map((s) => estimateSpeechWeight(s.narration));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  const sceneDurations = draft.scenes.map((scene, idx) => {
    const floor = scene.min_duration_sec ?? 3.0;
    if (typeof scene.audio_duration_sec === 'number' && scene.audio_duration_sec > 0) {
      return round2(Math.max(floor, scene.audio_duration_sec + sceneGap));
    }
    if (typeof draft.master_vo_duration_sec === 'number' && draft.master_vo_duration_sec > 0) {
      const share = draft.master_vo_duration_sec * (weights[idx] / totalWeight);
      return round2(Math.max(floor, share));
    }
    // Fallback speaking-rate heuristic (~4.2 CJK units/sec)
    return round2(Math.max(floor, weights[idx] / 4.2 + 0.6));
  });

  const scenes: VideoSceneSpec[] = [];
  const cues: SubtitleCue[] = [];
  let cursor = 0;
  let cueId = 1;

  draft.scenes.forEach((sceneDraft, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === draft.scenes.length - 1;
    const start = round2(cursor);
    const totalSceneDur =
      sceneDurations[idx] + (isFirst ? leadIn : 0) + (isLast ? tailOut : 0);
    const end = round2(start + totalSceneDur);

    const { narration, audio_duration_sec: _a, min_duration_sec: _m, ...rest } = sceneDraft;
    scenes.push({
      ...rest,
      start,
      end,
    });

    const spokenStart = start + (isFirst ? leadIn : 0.1);
    const spokenEnd = end - (isLast ? tailOut : 0.15);
    const spokenSpan = Math.max(0.5, spokenEnd - spokenStart);
    const parts = splitNarrationIntoCues(narration);
    if (parts.length > 0) {
      const partWeights = parts.map((p) => estimateSpeechWeight(p));
      const pwSum = partWeights.reduce((a, b) => a + b, 0) || 1;
      let cCur = spokenStart;
      parts.forEach((text, pi) => {
        const cDur = spokenSpan * (partWeights[pi] / pwSum);
        cues.push({
          id: cueId++,
          start: round2(cCur),
          end: round2(cCur + cDur),
          text,
        });
        cCur += cDur;
      });
    }

    cursor = end;
  });

  return {
    storyboard: {
      product: draft.product,
      brand_wordmark: draft.brand_wordmark,
      theme: draft.theme,
      aspect_ratio: draft.aspect_ratio ?? '16:9',
      duration_sec: round2(cursor),
      spring: DEFAULT_SPRING,
      scenes,
    },
    subtitles: { cues },
  };
}

export interface StoryboardValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateVideoStoryboard(sb: VideoStoryboard): StoryboardValidationResult {
  const errors: string[] = [];

  if (!sb.product?.trim()) errors.push('Missing product name.');
  if (!sb.brand_wordmark?.trim()) errors.push('Missing brand_wordmark.');
  if (!Number.isFinite(sb.duration_sec) || sb.duration_sec <= 0) {
    errors.push(`Invalid duration_sec: ${sb.duration_sec}`);
  }
  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) {
    errors.push('Storyboard must have at least one scene.');
    return { valid: false, errors };
  }

  let prevEnd = 0;
  sb.scenes.forEach((sc, idx) => {
    if (sc.start < 0 || sc.end <= sc.start) {
      errors.push(`Scene #${idx + 1} has invalid range [${sc.start}, ${sc.end}].`);
    }
    if (idx > 0 && sc.start < prevEnd - 0.01) {
      errors.push(`Scene #${idx + 1} overlaps previous scene (${sc.start} < ${prevEnd}).`);
    }
    if (sc.end > sb.duration_sec + 0.05) {
      errors.push(`Scene #${idx + 1} end (${sc.end}s) exceeds duration_sec (${sb.duration_sec}s).`);
    }
    prevEnd = sc.end;
  });

  return { valid: errors.length === 0, errors };
}
