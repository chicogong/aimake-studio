import { describe, expect, it } from 'vitest';
import {
  VERTICAL_SAFE_ZONE,
  VIDEO_DELIVERY_GATE,
  deriveAudioFirstTimeline,
  validateVideoStoryboard,
} from '../src/schema/video-storyboard.js';
import {
  getVideoTemplate,
  listVideoTemplates,
  scaffoldDiagramExplainerDraft,
} from '../src/templates/video-templates.js';

describe('Aimake Studio video templates & audio-first timeline', () => {
  it('exposes all 6 curated video & cover templates', () => {
    const all = listVideoTemplates();
    expect(all).toHaveLength(6);
    expect(getVideoTemplate('diagram-explainer-30s').defaultTheme).toBe('swiss_editorial');
    expect(getVideoTemplate('global-launch-en-30s').defaultTheme).toBe('studio_dark');
  });

  it('derives contiguous, non-overlapping scene & subtitle timestamps from per-scene audio durations', () => {
    const draft = scaffoldDiagramExplainerDraft({
      title: 'Prompt Cache 前缀匹配机制',
      hookHeadline: 'Prompt Cache',
      hookHeadline2: '为何总是归零？',
      diagramPath: './figures/prefix-cache.png',
      ctaUrl: 'books.aimake.cc',
      hookNarration: '写 Agent 时，Prompt Cache 为什么总归零？',
      diagramNarration: '只要头部塞了动态时间戳，整条 KV Cache 瞬间失效。静态指令锁死在头部，动态内容追加到尾部。',
      ctaNarration: '更多手绘架构图都在 books.aimake.cc 免费读。',
      aspectRatio: '9:16',
    });

    draft.scenes[0].audio_duration_sec = 5.0;
    draft.scenes[1].audio_duration_sec = 14.0;
    draft.scenes[2].audio_duration_sec = 6.0;

    const { storyboard, subtitles } = deriveAudioFirstTimeline(draft);
    const check = validateVideoStoryboard(storyboard);

    expect(check.valid).toBe(true);
    expect(check.errors).toEqual([]);
    expect(storyboard.scenes).toHaveLength(3);
    expect(storyboard.scenes[0].start).toBe(0);
    expect(storyboard.scenes[1].start).toBe(storyboard.scenes[0].end);
    expect(storyboard.scenes[2].start).toBe(storyboard.scenes[1].end);
    expect(storyboard.duration_sec).toBe(storyboard.scenes[2].end);
    expect(subtitles.cues.length).toBe(4);
    expect(subtitles.cues[0].start).toBeGreaterThanOrEqual(0.5);
    expect(subtitles.cues[subtitles.cues.length - 1].end).toBeLessThan(storyboard.duration_sec);
  });

  it('derives proportional scene timing from a single master VO duration', () => {
    const draft = scaffoldDiagramExplainerDraft({
      title: 'Aimake Studio Global Launch',
      hookHeadline: 'Tired of generic',
      hookHeadline2: 'AI slides?',
      diagramPath: './canvas.png',
      ctaUrl: 'aimake.cc',
      hookNarration: 'Tired of generic, cluttered AI slides?',
      diagramNarration: 'One Markdown doc renders Swiss cards, Bento decks, and promo videos locally.',
      ctaNarration: 'Try Aimake Studio free at aimake.cc.',
      aspectRatio: '16:9',
    });
    draft.master_vo_duration_sec = 30.0;

    const { storyboard } = deriveAudioFirstTimeline(draft);
    expect(validateVideoStoryboard(storyboard).valid).toBe(true);
    expect(storyboard.duration_sec).toBeGreaterThanOrEqual(31.0);
  });

  it('catches overlapping scenes and preserves vertical safe-zone / delivery contracts', () => {
    const bad = validateVideoStoryboard({
      product: 'Broken',
      brand_wordmark: 'AIMAKE',
      theme: 'swiss_editorial',
      duration_sec: 10,
      scenes: [
        { start: 0, end: 6, kind: 'hook_cards' },
        { start: 5, end: 12, kind: 'cta_close' },
      ],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(2);
    expect(VERTICAL_SAFE_ZONE.topClearPx).toBe(210);
    expect(VERTICAL_SAFE_ZONE.bottomClearPx).toBe(450);
    expect(VIDEO_DELIVERY_GATE.colorSpace).toBe('bt709');
  });
});
