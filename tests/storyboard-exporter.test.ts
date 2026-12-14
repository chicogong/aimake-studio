import { describe, expect, it } from 'vitest';
import { compileDeckToStoryboardV1 } from '../src/renderer/storyboard-exporter.js';
import type { DeckDocument } from '../src/schema/types.js';

describe('compileDeckToStoryboardV1', () => {
  it('maps a multi-slide DeckDocument into a valid promo-storyboard/v1 contract', () => {
    const doc: DeckDocument = {
      frontmatter: {
        title: 'Aimake Studio Release',
        template: 'xhs-swiss-grid',
        locale: 'zh-CN',
        aspect: '16:9',
        author: 'Aimake',
        handle: 'aimake.cc',
        watermark: false,
        fps: 30,
        secondsPerSlide: 5,
        tags: ['aimake'],
      },
      slides: [
        {
          index: 0,
          id: 'slide-1',
          layout: 'cover',
          eyebrow: 'RELEASE',
          title: '一稿多出，直连视频管线',
          subtitle: '一份 Markdown 分镜同时输出幻灯片与宣传片',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
        {
          index: 1,
          id: 'slide-2',
          layout: 'metrics',
          title: '实测交付效率',
          bullets: ['结构化分镜', '自动镜头缩放'],
          bodyParagraphs: [],
          metrics: [
            { label: '端到端延迟', value: '420ms', delta: '稳定达标' },
            { label: '多端格式', value: '8+', delta: 'PNG/PDF/PPTX/MP4/Storyboard' },
          ],
        },
        {
          index: 2,
          id: 'slide-3',
          layout: 'outro',
          title: '立即体验 Aimake Studio',
          bullets: ['本地优先', 'MIT 开源'],
          bodyParagraphs: [],
          metrics: [],
        },
      ],
    };

    const sb = compileDeckToStoryboardV1(doc, { url: 'https://aimake.cc' });
    expect(sb.schema).toBe('promo-storyboard/v1');
    expect(sb.product).toBe('aimake-studio-release');
    expect(sb.theme).toBe('editorial_light');
    expect(sb.style).toBe('editorial');
    expect(sb.duration_sec).toBe(15);
    expect(sb.scenes).toHaveLength(3);

    expect(sb.scenes[0].kind).toBe('kinetic_hook');
    expect(sb.scenes[0].start).toBe(0);
    expect(sb.scenes[0].end).toBe(5);

    expect(sb.scenes[1].kind).toBe('metrics_evidence');
    expect(sb.scenes[1].metrics).toEqual([
      { target: 420, unit: 'ms', title: '端到端延迟', desc: '稳定达标' },
      { target: 8, unit: '+', title: '多端格式', desc: 'PNG/PDF/PPTX/MP4/Storyboard' },
    ]);

    expect(sb.scenes[2].kind).toBe('cta_close');
    expect(sb.scenes[2].url).toBe('https://aimake.cc');
    expect(sb.scenes[2].footer).toBe('aimake.cc');
  });

  it('supports linear_noir and editorial_ivory themes with promo-studio cubic camera easing', () => {
    const noirDoc: DeckDocument = {
      frontmatter: {
        title: 'Dark Ops Demo',
        template: 'linear-noir',
        locale: 'en-US',
        aspect: '16:9',
        author: 'Aimake',
        handle: 'aimake.cc',
        watermark: false,
        fps: 30,
        secondsPerSlide: 4,
        tags: ['ops'],
      },
      slides: [
        {
          index: 0,
          id: 'slide-1',
          layout: 'cover',
          title: 'Local Ops',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
        {
          index: 1,
          id: 'slide-2',
          layout: 'bullets',
          title: 'Screen Stage',
          imageUrl: '/tmp/sample.png',
          bullets: ['Real logs'],
          bodyParagraphs: [],
          metrics: [],
        },
      ],
    };

    const sb = compileDeckToStoryboardV1(noirDoc);
    expect(sb.theme).toBe('linear_noir');
    expect(sb.scenes[0].dark).toBe(true);
    expect(sb.scenes[0].transition).toBe('cross_dissolve');
    expect(sb.scenes[1].transition).toBe('paper_slide');
    expect(sb.scenes[1].camera?.[0].ease).toBe('cubic');
  });
});
