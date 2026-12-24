import { describe, expect, it } from 'vitest';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { processChatMessage } from '../src/studio/chat-engine.js';
import { buildChatSourcePreview, isTitleOnlyRequest } from '../src/studio/chat-source-preview.js';

const fixture = [
  '---',
  'title: "试用笔记" # 保留原格式',
  'aspect: "3:4"',
  '---',
  '',
  '<!-- scene: start | eyebrow: 试用手记 -->',
  '# 原题   ',
  '',
  '- 保留要点',
  '',
  '::: speech',
  '保留口播',
  ':::',
  '',
  '---',
  '',
  '<!-- scene: follow | cite: https://example.com/original -->',
  '# 后续原题',
  '',
  '一段不能被重新序列化的内容。 ',
  '',
  '~~~text',
  '---',
  '# 围栏里的标题',
  '~~~',
  '',
].join('\r\n');

describe('Studio source proposals and drafts', () => {
  it('changes one requested title without reformatting any other source bytes', async () => {
    const deck = parseDeckMarkdown(fixture);
    const message = '只把第二张的标题改短，保留原文链接';
    const result = await processChatMessage({
      message,
      activeSlideIndex: 1,
      deck,
      backend: 'cli:opencode',
      detectedClisOverride: [{ id: 'opencode', label: 'OpenCode CLI', binary: 'opencode', available: true }],
      cliRunner: async () => [
        'SUMMARY: 缩短第二张的标题',
        '<aimake-slide>',
        '<!-- scene: injected | eyebrow: 不应插入 -->',
        '# 新标题',
        '',
        '- 不应增加的要点',
        '</aimake-slide>',
      ].join('\n'),
    });
    const preview = buildChatSourcePreview(fixture, deck, result.updatedDeck!, 1, isTitleOnlyRequest(message));
    expect(preview.markdown).toBe(fixture.replace('# 后续原题', '# 新标题'));
    expect(preview.diffLines).toEqual(['- # 后续原题', '+ # 新标题']);
  });
});
