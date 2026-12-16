import { describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { wrapSubtitleLines } from '../src/speech/srt.js';
import { VERTICAL_SAFE_ZONE } from '../src/schema/video-storyboard.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import { buildAudioMixArgs } from '../src/renderer/exporter-media.js';
import { compileDeckToStoryboardV1 } from '../src/renderer/storyboard-exporter.js';
import { buildCapCutDraft, probeAudioDurationUs } from '../src/renderer/capcut-draft-builder.js';
import { adaptContentForPlatforms } from '../src/publisher/markdown-adapter.js';
import { readSlideImage } from '../src/renderer/cover-image.js';
import { exportDeckToPptx } from '../src/renderer/exporter-pptx.js';

const ONE_PX_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Wave 3B: 9:16 subtitles, mov_text, storyboard speech alignment, CapCut BGM/SRT, and XHS caption dedupe', () => {
  it('wraps CJK+Latin subtitles without splitting Aimake Studio or ASCII words mid-token', () => {
    const lines = wrapSubtitleLines('用 Aimake Studio 做一条电影感口播短视频，直接进剪映精剪。');
    expect(lines.length).toBeGreaterThanOrEqual(2);
    const joined = lines.join('\n');
    expect(joined).toContain('Aimake Studio');
    expect(joined).not.toMatch(/Aimake\nStudio/);
  });

  it('positions 9:16 frosted-pill subtitle band with >=100px margin above safe-zone bottom', () => {
    const safeZoneBottomY = VERTICAL_SAFE_ZONE.height - VERTICAL_SAFE_ZONE.bottomClearPx;
    expect(safeZoneBottomY - VERTICAL_SAFE_ZONE.subtitleBandBottomPx).toBeGreaterThanOrEqual(100);
  });

  it('hides card .speech-caption when burnSubtitles is true to prevent double subtitles', async () => {
    const md = [
      '---',
      'title: Cinema Talk Test',
      'template: video-cinema-talk',
      'aspect: "9:16"',
      '---',
      '',
      '# 封面页',
      '',
      '::: speech',
      '这是一段竖屏口播字幕测试。',
      ':::',
    ].join('\n');
    const deck = parseDeckMarkdown(md, '/tmp/cinema.deck.md');

    const burned = await compileDeckToHtml(deck, { videoMode: true, burnSubtitles: true });
    expect(burned.html).toContain('.aimake-slide .speech-caption');
    expect(burned.html).toContain('display: none !important');

    const unburned = await compileDeckToHtml(deck, { videoMode: true, burnSubtitles: false });
    expect(unburned.html).not.toContain('.aimake-slide .speech-caption');
  });

  it('omits -shortest in buildAudioMixArgs when useShortest is false (preserves final mov_text cue)', () => {
    const withSubtitles = buildAudioMixArgs({
      audioInputIdx: 1,
      bgmInputIdx: 2,
      bgmVolume: 0.18,
      useShortest: false,
    });
    expect(withSubtitles).not.toContain('-shortest');

    const defaultArgs = buildAudioMixArgs({
      audioInputIdx: 1,
      bgmInputIdx: 2,
      bgmVolume: 0.18,
    });
    expect(defaultArgs).toContain('-shortest');
  });

  it('aligns storyboard.v1 scene durations to speech length when ::: speech is present', () => {
    const md = [
      '---',
      'title: Speech Storyboard',
      'template: video-cinema-talk',
      'aspect: "9:16"',
      'secondsPerSlide: 3',
      '---',
      '',
      '# 第一镜',
      '',
      '::: speech',
      '第一镜口播内容足够长，用来验证分镜协议时长不会死锁在三秒而是跟着口播字数走。',
      ':::',
      '',
      '---',
      '',
      '# 第二镜',
      '',
      '没有口播时回退默认秒数。',
    ].join('\n');
    const deck = parseDeckMarkdown(md, '/tmp/sb.deck.md');
    const sb = compileDeckToStoryboardV1(deck);
    expect(sb.scenes[0].end - sb.scenes[0].start).toBeGreaterThan(5);
    expect(sb.scenes[1].end - sb.scenes[1].start).toBe(3);
  });

  it('populates CapCut Track 5 BGM, Track 3 per-SRT-cue captions, and named tracks', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3b-capcut-'));
    try {
      const slide1 = path.join(tmpDir, 'slide-01.png');
      const bgmPath = path.join(tmpDir, 'bgm.wav');
      const srtPath = path.join(tmpDir, 'subtitles.srt');
      await fs.writeFile(slide1, ONE_PX_PNG);
      await fs.writeFile(bgmPath, Buffer.alloc(64));
      await fs.writeFile(
        srtPath,
        [
          '1',
          '00:00:00,000 --> 00:00:02,000',
          '第一句字幕',
          '',
          '2',
          '00:00:02,000 --> 00:00:04,500',
          '第二句字幕',
          '',
        ].join('\n'),
        'utf8'
      );

      const md = [
        '---',
        'title: CapCut Wave 3B',
        'template: video-cinema-talk',
        'aspect: "9:16"',
        '---',
        '',
        '# 第一镜',
        '',
        '::: speech',
        '第一句字幕。第二句字幕。',
        ':::',
      ].join('\n');
      const deck = parseDeckMarkdown(md, path.join(tmpDir, 'demo.deck.md'));

      const draft = await buildCapCutDraft(deck, {
        outputDir: path.join(tmpDir, 'draft'),
        slideImages: [slide1],
        slideDurationsMs: [5000],
        bgmTrackPath: bgmPath,
        bgmVolume: 0.2,
        subtitlesSrtPath: srtPath,
      });

      const trackNames = draft.content.tracks.map((t) => t.name);
      expect(trackNames).toEqual(['Video', 'PIP', 'Title', 'Caption', 'Narration', 'BGM']);

      const captionTrack = draft.content.tracks[3];
      expect(captionTrack.segments).toHaveLength(2);
      expect(captionTrack.segments[0].target_timerange.start).toBe(0);
      expect(captionTrack.segments[1].target_timerange.start).toBe(2_000_000);

      const bgmTrack = draft.content.tracks[5];
      expect(bgmTrack.segments.length).toBeGreaterThanOrEqual(1);
      expect(bgmTrack.segments[0].volume).toBeCloseTo(0.2, 2);
      expect(draft.content.materials.audios.some((a) => a.type === 'music')).toBe(true);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('deduplicates Xiaohongshu slide title when body paragraph begins with the same title', () => {
    const md = [
      '---',
      'title: Release Notes Deck',
      'template: xhs-neon-tech',
      'aspect: 3:4',
      '---',
      '',
      '# 封面标题',
      '',
      '---',
      '',
      '# 支持裸相对路径配图',
      '',
      '支持裸相对路径配图。现在可以直接写 sample-figure.png 而不用加 ./ 前缀。',
    ].join('\n');
    const deck = parseDeckMarkdown(md, '/tmp/release.deck.md');
    const adapted = adaptContentForPlatforms(md, '/tmp/release.deck.md', { targets: ['xiaohongshu'] }, deck);
    const occurrences = adapted.xiaohongshu.content.match(/支持裸相对路径配图/g) ?? [];
    expect(occurrences).toHaveLength(1);
  });

  it('suppresses .speech-caption when suppressSpeechCaption is true (CapCut PNG slide guard)', async () => {
    const md = [
      '---',
      'title: CapCut Guard',
      'template: video-cinema-talk',
      'aspect: "9:16"',
      '---',
      '',
      '# 封面页',
      '',
      '::: speech',
      '剪映草稿中口播文本应只保留在 Caption 轨。',
      ':::',
    ].join('\n');
    const deck = parseDeckMarkdown(md, '/tmp/capcut-guard.deck.md');
    const out = await compileDeckToHtml(deck, { suppressSpeechCaption: true });
    expect(out.html).toContain('.aimake-slide .speech-caption');
    expect(out.html).toContain('display: none !important');
  });

  it('decodes URL-encoded local image filenames, rejects fake PNG bytes, and guards PPTX image paths', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3c-img-'));
    const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3c-outside-'));
    try {
      const encodedTarget = path.join(tmpDir, 'fig a.png');
      const fakePng = path.join(tmpDir, 'fake.png');
      const outsidePng = path.join(outsideDir, 'secret.png');
      await fs.writeFile(encodedTarget, ONE_PX_PNG);
      await fs.writeFile(fakePng, Buffer.from('not a real png file', 'utf8'));
      await fs.writeFile(outsidePng, ONE_PX_PNG);

      const deckPath = path.join(tmpDir, 'deck.deck.md');
      const md = [
        '---',
        'title: Image Guards',
        'template: xhs-swiss-grid',
        'aspect: 16:9',
        '---',
        '',
        '# 正文配图测试',
        '',
        '![URL编码配图](fig%20a.png)',
        '',
        '---',
        '',
        '# 伪图片测试',
        '',
        '![伪PNG](fake.png)',
        '',
        '---',
        '',
        '# 绝对路径拒绝测试',
        '',
        `![绝密图](${outsidePng})`,
      ].join('\n');
      const deck = parseDeckMarkdown(md, deckPath);

      const img0 = await readSlideImage(deck, deck.slides[0]);
      expect(img0).toMatch(/^data:image\/png;base64,/);

      const img1 = await readSlideImage(deck, deck.slides[1]);
      expect(img1).toBeUndefined();

      const img2 = await readSlideImage(deck, deck.slides[2]);
      expect(img2).toBeUndefined();

      const pptxPath = path.join(tmpDir, 'out.pptx');
      await exportDeckToPptx(deck, pptxPath);
      const stat = await fs.stat(pptxPath);
      expect(stat.size).toBeGreaterThan(1000);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
      await fs.rm(outsideDir, { recursive: true, force: true });
    }
  });

  it('includes 4th+ slide bullets and Mermaid flowchart node labels in Xiaohongshu captions', () => {
    const md = [
      '---',
      'title: 内容复利流',
      'template: xhs-swiss-grid',
      'aspect: 3:4',
      '---',
      '',
      '# 四个动作',
      '',
      '- 第一条动作',
      '- 第二条动作',
      '- 第三条动作',
      '- 成稿可复盘',
      '',
      '---',
      '',
      '# 完整流程',
      '',
      '```mermaid',
      'flowchart LR',
      '  A[输入素材] --> B[卡片化整理] --> C[多端分发]',
      '```',
    ].join('\n');
    const deck = parseDeckMarkdown(md, '/tmp/flow.deck.md');
    const adapted = adaptContentForPlatforms(md, '/tmp/flow.deck.md', { targets: ['xiaohongshu'] }, deck);
    expect(adapted.xiaohongshu.content).toContain('成稿可复盘');
    expect(adapted.xiaohongshu.content).toContain('输入素材 → 卡片化整理 → 多端分发');
  });

  it('avoids overwriting narration when BGM shares the same basename and loops short BGM across timeline', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wave3b-bgm-collision-'));
    try {
      const voDir = path.join(tmpDir, 'vo');
      const bgmDir = path.join(tmpDir, 'bgm');
      await fs.mkdir(voDir, { recursive: true });
      await fs.mkdir(bgmDir, { recursive: true });

      const slide1 = path.join(tmpDir, 'slide-01.png');
      await fs.writeFile(slide1, ONE_PX_PNG);

      // Build minimal valid 16-bit mono 8kHz PCM WAV buffers with distinct durations & payloads
      const makeWav = (durationSec: number, fillByte: number) => {
        const sampleRate = 8000;
        const dataLen = Math.round(sampleRate * durationSec) * 2;
        const buf = Buffer.alloc(44 + dataLen);
        buf.write('RIFF', 0);
        buf.writeUInt32LE(36 + dataLen, 4);
        buf.write('WAVE', 8);
        buf.write('fmt ', 12);
        buf.writeUInt32LE(16, 16);
        buf.writeUInt16LE(1, 20);
        buf.writeUInt16LE(1, 22);
        buf.writeUInt32LE(sampleRate, 24);
        buf.writeUInt32LE(sampleRate * 2, 28);
        buf.writeUInt16LE(2, 32);
        buf.writeUInt16LE(16, 34);
        buf.write('data', 36);
        buf.writeUInt32LE(dataLen, 40);
        buf.fill(fillByte, 44);
        return buf;
      };

      const voPath = path.join(voDir, 'narration.wav');
      const bgmPath = path.join(bgmDir, 'narration.wav');
      const voBuf = makeWav(6, 0x11);
      const bgmBuf = makeWav(2, 0x22);
      await fs.writeFile(voPath, voBuf);
      await fs.writeFile(bgmPath, bgmBuf);

      expect(probeAudioDurationUs(bgmPath)).toBe(2_000_000);

      const deck = parseDeckMarkdown(
        '---\ntitle: BGM Collision Test\ntemplate: video-cinema-talk\naspect: "9:16"\n---\n\n# 第一镜\n',
        path.join(tmpDir, 'demo.deck.md')
      );
      const draft = await buildCapCutDraft(deck, {
        outputDir: path.join(tmpDir, 'draft'),
        slideImages: [slide1],
        slideDurationsMs: [6000],
        audioTrackPath: voPath,
        bgmTrackPath: bgmPath,
        bgmVolume: 0.18,
      });

      const voMat = draft.content.materials.audios.find((a) => a.id.startsWith('mat_aud_master_'));
      const bgmMat = draft.content.materials.audios.find((a) => a.id.startsWith('mat_aud_bgm_'));
      expect(voMat).toBeDefined();
      expect(bgmMat).toBeDefined();
      expect(voMat!.path).not.toBe(bgmMat!.path);
      expect(path.basename(bgmMat!.path)).toBe('bgm-narration.wav');

      const copiedVo = await fs.readFile(voMat!.path);
      const copiedBgm = await fs.readFile(bgmMat!.path);
      expect(copiedVo.equals(voBuf)).toBe(true);
      expect(copiedBgm.equals(bgmBuf)).toBe(true);

      // 2s BGM tiled across 6s timeline -> 3 loop segments
      const bgmTrack = draft.content.tracks[5];
      expect(bgmTrack.segments).toHaveLength(3);
      expect(bgmTrack.segments.map((s) => s.target_timerange.start)).toEqual([0, 2_000_000, 4_000_000]);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
