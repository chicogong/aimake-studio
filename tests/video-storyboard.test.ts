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
import {
  BT709_COLOR_VUI_ARGS,
  COVER_MATRIX_SPECS,
  buildAudioMixArgs,
  buildCoverMatrixDocs,
  findSubtitleAtTime,
  parseSrtCues,
  resolveOptimalVideoEncoder,
  resolveVideoFrameState,
} from '../src/renderer/exporter-media.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import type { DeckDocument } from '../src/schema/types.js';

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

  it('attaches full BT.709 VUI color metadata to resolved video encoder args', async () => {
    const libx264 = await resolveOptimalVideoEncoder('ffmpeg', 'libx264');
    expect(libx264.encoder).toBe('libx264');
    for (const flag of BT709_COLOR_VUI_ARGS) {
      expect(libx264.args).toContain(flag);
    }

    const fallback = await resolveOptimalVideoEncoder('nonexistent_ffmpeg_bin', 'h264_videotoolbox');
    expect(fallback.encoder).toBe('libx264');
    expect(fallback.args).toContain('-colorspace');
    expect(fallback.args).toContain('bt709');
    expect(fallback.args).toContain('-color_range');
    expect(fallback.args).toContain('tv');
  });

  it('builds deterministic FFmpeg audio mix args for VO-only, BGM-only, VO+BGM sidechain ducking, and silent', () => {
    // 1. Silent (no audio inputs)
    expect(buildAudioMixArgs({ audioInputIdx: null, bgmInputIdx: null })).toEqual([]);

    // 2. VO only -> loudnorm -14 LUFS @ 48kHz 192k AAC
    const voOnly = buildAudioMixArgs({ audioInputIdx: 1, bgmInputIdx: null });
    expect(voOnly).toContain('-map');
    expect(voOnly).toContain('1:a:0');
    expect(voOnly.join(' ')).toContain('loudnorm=I=-14');
    expect(voOnly).toContain('48000');
    expect(voOnly).toContain('192k');

    // 3. BGM only -> volume + loudnorm -15 LUFS
    const bgmOnly = buildAudioMixArgs({ audioInputIdx: null, bgmInputIdx: 1, bgmVolume: 0.25 });
    expect(bgmOnly).toContain('1:a:0');
    expect(bgmOnly.join(' ')).toContain('volume=0.25,loudnorm=I=-15');

    // 4. VO + BGM -> sidechaincompress ducking + amix + loudnorm -14 LUFS
    const mixed = buildAudioMixArgs({ audioInputIdx: 1, bgmInputIdx: 2, bgmVolume: 0.18 });
    const filterIdx = mixed.indexOf('-filter_complex');
    expect(filterIdx).toBeGreaterThanOrEqual(0);
    const filterGraph = mixed[filterIdx + 1];
    expect(filterGraph).toContain('[1:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vo_sc][vo_mix]');
    expect(filterGraph).toContain('[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.18[bgm_low]');
    expect(filterGraph).toContain('sidechaincompress=threshold=0.025:ratio=6:attack=25:release=320');
    expect(filterGraph).toContain('loudnorm=I=-14:TP=-1.2:LRA=11[aout]');
    expect(mixed).toContain('[aout]');
    expect(mixed).toContain('-shortest');
  });

  it('parses SRT cues accurately and resolves active subtitle text by timestamp', () => {
    const srt = [
      '1',
      '00:00:00,500 --> 00:00:03,200',
      '写 Agent 时，Prompt Cache 为什么总归零？',
      '',
      '2',
      '00:00:04,000 --> 00:00:07,500',
      '静态指令锁死头部',
      '动态上下文追加尾部',
    ].join('\n');

    const cues = parseSrtCues(srt);
    expect(cues).toHaveLength(2);
    expect(cues[0].startSec).toBeCloseTo(0.5, 3);
    expect(cues[0].endSec).toBeCloseTo(3.2, 3);
    expect(cues[1].text).toBe('静态指令锁死头部\n动态上下文追加尾部');

    expect(findSubtitleAtTime(cues, 0.2)).toBeNull();
    expect(findSubtitleAtTime(cues, 1.0)).toBe('写 Agent 时，Prompt Cache 为什么总归零？');
    expect(findSubtitleAtTime(cues, 3.5)).toBeNull();
    expect(findSubtitleAtTime(cues, 5.0)).toBe('静态指令锁死头部\n动态上下文追加尾部');
  });

  it('injects frosted-pill burned-in subtitles and 9:16 safe-zone guards in HTML video stage without polluting static mode', async () => {
    const baseDeck: DeckDocument = {
      frontmatter: {
        title: 'Prompt Cache 机制',
        template: 'xhs-swiss-grid',
        aspect: '9:16',
        locale: 'zh-CN',
        tags: ['ai'],
        watermark: false,
      },
      slides: [
        {
          index: 0,
          id: 'slide-1',
          layout: 'hero',
          title: 'Prompt Cache 为何归零？',
          bullets: ['静态前缀必须冻结'],
          bodyParagraphs: [],
          metrics: [],
        },
      ],
    };

    // Static compile (default) must stay clean
    const staticOut = await compileDeckToHtml(baseDeck);
    expect(staticOut.html).not.toContain('aimake-subtitle-pill');
    expect(staticOut.html).not.toContain('--aimake-safe-top');
    expect(staticOut.html).not.toContain('aimake-safe-zone-guide');

    // 9:16 video stage compile with burned-in subtitles + safe-zone guide
    const verticalVideoOut = await compileDeckToHtml(baseDeck, {
      videoMode: true,
      burnSubtitles: true,
      showSafeZoneGuide: true,
    });
    expect(verticalVideoOut.manifest.width).toBe(1080);
    expect(verticalVideoOut.manifest.height).toBe(1920);
    expect(verticalVideoOut.html).toContain('--aimake-safe-top: 210px');
    expect(verticalVideoOut.html).toContain('--aimake-safe-bottom: 450px');
    expect(verticalVideoOut.html).toContain('--aimake-safe-right: 100px');
    expect(verticalVideoOut.html).toContain('bottom: 472px;');
    expect(verticalVideoOut.html).toContain('backdrop-filter: blur(14px)');
    expect(verticalVideoOut.html).toContain('window.aimakeSetSubtitle');
    expect(verticalVideoOut.html).toContain('aimake-safe-zone-guide');

    // 16:9 landscape video stage keeps standard bottom subtitle position and omits 9:16 safe-zone guide
    const landscapeDeck: DeckDocument = {
      ...baseDeck,
      frontmatter: { ...baseDeck.frontmatter, aspect: '16:9' },
    };
    const landscapeVideoOut = await compileDeckToHtml(landscapeDeck, {
      videoMode: true,
      burnSubtitles: true,
      showSafeZoneGuide: true,
    });
    expect(landscapeVideoOut.manifest.width).toBe(1920);
    expect(landscapeVideoOut.manifest.height).toBe(1080);
    expect(landscapeVideoOut.html).toContain('bottom: 48px;');
    expect(landscapeVideoOut.html).not.toContain('--aimake-safe-top');
    expect(landscapeVideoOut.html).not.toContain('aimake-safe-zone-guide');
  });

  it('resolves exact slide, local frame, and timestamp with clamping for single-frame video preview', () => {
    const offsets = [0, 60, 150];
    const totalFrames = 210;
    const fps = 30;

    // Mid-slide 2 (frame 90 -> t=3.0s, slide 1, localFrame 30)
    const mid = resolveVideoFrameState(90, fps, offsets, totalFrames);
    expect(mid).toEqual({ clampedFrame: 90, activeSlideIdx: 1, localSlideFrame: 30, timeSec: 3 });

    // Negative frame clamps to 0
    const under = resolveVideoFrameState(-10, fps, offsets, totalFrames);
    expect(under).toEqual({ clampedFrame: 0, activeSlideIdx: 0, localSlideFrame: 0, timeSec: 0 });

    // Out-of-bounds frame clamps to last frame
    const over = resolveVideoFrameState(999, fps, offsets, totalFrames);
    expect(over.clampedFrame).toBe(209);
    expect(over.activeSlideIdx).toBe(2);
    expect(over.localSlideFrame).toBe(59);
    expect(over.timeSec).toBeCloseTo(209 / 30, 5);
  });

  it('builds a 3-ratio designer cover matrix (16:9, 3:4, 9:16) with 9:16 safe-zone protection', async () => {
    expect(COVER_MATRIX_SPECS.map((s) => s.fileName)).toEqual([
      'cover-16x9.png',
      'cover-3x4.png',
      'cover-9x16.png',
    ]);

    const deck: DeckDocument = {
      frontmatter: {
        title: 'Aimake Studio',
        template: 'xhs-swiss-grid',
        aspect: '3:4',
        locale: 'zh-CN',
        tags: ['aimake'],
        watermark: false,
        fps: 30,
        secondsPerSlide: 3,
      },
      slides: [
        {
          index: 0,
          id: 'slide-1',
          layout: 'bullets',
          title: '正文页',
          bullets: ['第一条'],
          bodyParagraphs: [],
          metrics: [],
        },
        {
          index: 1,
          id: 'slide-cover',
          layout: 'cover',
          title: '一稿多出，本地掌控',
          subtitle: 'Aimake Studio',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
      ],
    };

    const matrix = buildCoverMatrixDocs(deck);
    expect(matrix).toHaveLength(3);
    // Input deck must not be mutated
    expect(deck.frontmatter.aspect).toBe('3:4');
    expect(deck.slides).toHaveLength(2);

    for (const { spec, doc: ratioDoc } of matrix) {
      expect(ratioDoc.slides).toHaveLength(1);
      expect(ratioDoc.slides[0].id).toBe('slide-cover');
      expect(ratioDoc.frontmatter.aspect).toBe(spec.ratio);
      const compiled = await compileDeckToHtml(ratioDoc, {
        editable: false,
        singleSlideIndex: 0,
        videoMode: spec.ratio === '9:16',
      });
      expect(compiled.manifest.width).toBe(spec.width);
      expect(compiled.manifest.height).toBe(spec.height);
      if (spec.ratio === '9:16') {
        expect(compiled.html).toContain('--aimake-safe-top: 210px');
      } else {
        expect(compiled.html).not.toContain('--aimake-safe-top');
      }
    }
  });
});
