import { describe, expect, it } from 'vitest';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { lintDeckLayout } from '../src/renderer/layout-density.js';
import {
  shouldSuggestPlainTextSplit,
  splitPlainTextToDeck,
} from '../src/site/playground/plain-text-splitter.js';
import {
  EVERGREEN_LIVE_DEMOS,
  EVERGREEN_LIVE_DEMO_WORKS,
  EVERGREEN_SKELETONS,
} from '../src/site/playground/samples.js';

describe('shouldSuggestPlainTextSplit', () => {
  it('returns false for empty or short plain text', () => {
    expect(shouldSuggestPlainTextSplit('')).toBe(false);
    expect(shouldSuggestPlainTextSplit('   \n  ')).toBe(false);
    expect(shouldSuggestPlainTextSplit('这是一段不到一百二十字的简短笔记。\n只有两行内容。')).toBe(false);
  });

  it('returns false for decks that already contain YAML frontmatter or slide separators', () => {
    const withFrontmatter = [
      '---',
      'title: 已有原稿',
      'template: xhs-swiss-grid',
      '---',
      '',
      '# 第一页',
      '这是一段很长但已经带有标准 frontmatter 的卡片原稿内容，包含多条要点和详细说明，用来验证不会误触发纯文本拆分轻提示条。'.repeat(2),
    ].join('\n');
    expect(shouldSuggestPlainTextSplit(withFrontmatter)).toBe(false);

    const withDivider = [
      '# 第一页卡片',
      '第一页的说明文字非常详细，字数超过一百二十个字符，而且已经手动使用了横线分页符。'.repeat(2),
      '',
      '---',
      '',
      '# 第二页卡片',
      '- 要点一',
      '- 要点二',
    ].join('\n');
    expect(shouldSuggestPlainTextSplit(withDivider)).toBe(false);
  });

  it('returns true for long pasted plain text (>= 120 non-whitespace chars)', () => {
    const longEssay =
      '现代创作者每天都要面对跨平台排版的重复劳动。同一篇深度笔记需要分别改写成小红书卡片、公众号图文以及宽屏演示稿，手工调整字号和边距往往消耗掉大半下午的时间。当内容以结构化纯文本沉淀在本地时，设计系统可以确定性地接管版面密度、留白比例与字号层次，让创作者把全部精力放回观点本身。';
    expect(shouldSuggestPlainTextSplit(longEssay)).toBe(true);
  });

  it('returns true for >= 4 meaningful paragraphs or list items even when concise', () => {
    const fourItems = [
      '周末咖啡冲煮清单',
      '1. 准备 15g 浅烘豆',
      '2. 水温控制在 92 度',
      '3. 分三段注水萃取',
      '4. 摇匀后趁热品尝',
    ].join('\n');
    expect(shouldSuggestPlainTextSplit(fourItems)).toBe(true);
  });
});

describe('splitPlainTextToDeck', () => {
  it('splits a tutorial checklist (教程清单) into valid multi-slide .deck.md', () => {
    const tutorial = [
      '新手 15 分钟上手手冲咖啡清单',
      '从磨豆到注水的稳定萃取流程',
      '',
      '1. 称量 15 克浅烘埃塞俄比亚咖啡豆，使用中细研磨度保证均匀萃取。',
      '2. 滤杯放好滤纸后用热水充分润湿，同时温热分享壶并倒掉废水。',
      '3. 控制水温在 92 摄氏度，第一段注入 30 克热水焖蒸 30 秒释放二氧化碳。',
      '4. 第二段绕圈注水至 150 克，保持水流平稳细长避免冲刷滤壁。',
      '5. 第三段补水至 225 克，待液面完全流尽后摇匀咖啡液即可出杯。',
      '6. 记录本次总耗时与风味体感，下次微调研磨度即可持续稳定复现。',
    ].join('\n');

    expect(shouldSuggestPlainTextSplit(tutorial)).toBe(true);
    const result = splitPlainTextToDeck(tutorial, {
      template: 'xhs-swiss-grid',
      aspect: '3:4',
      locale: 'zh-CN',
    });

    expect(result.title).toContain('手冲咖啡');
    expect(result.slideCount).toBeGreaterThanOrEqual(4);

    const parsed = parseDeckMarkdown(result.markdown);
    expect(parsed.frontmatter.template).toBe('xhs-swiss-grid');
    expect(parsed.frontmatter.aspect).toBe('3:4');
    expect(parsed.slides).toHaveLength(result.slideCount);
    expect(parsed.slides[0]!.layout).toBe('cover');
    expect(parsed.slides.at(-1)!.layout).toBe('outro');
  });

  it('splits a multi-paragraph opinion essay (观点长文) into valid multi-slide .deck.md', () => {
    const essay = [
      '为什么本地优先的工具正在赢回严肃创作者',
      '',
      '过去十年里，无数创作者把自己的笔记、草稿和图片全部托管在云端编辑器中。随着订阅费用不断上涨以及格式封闭，迁移和复用历史积累变得越来越困难。',
      '',
      '本地优先的纯文本工作流改变了这种被动局面。每一篇文章、每一张卡片都以标准 Markdown 保存在自己的硬盘上，随时可以借助 Git 追溯修改记录，也可以直接喂给任意本地或云端 AI 助手进行深度改写。',
      '',
      '当排版引擎与内容原稿解耦之后，设计规范变成可版本化、可共享的参数化模板。作者只需专注于逻辑结构与事实证据，就能在几秒内生成高清图卡、演示文稿与离线长文。',
      '',
      '> 真正持久的创作资产，永远以可读、可控、可迁移的开放格式保存在创作者手中。',
    ].join('\n');

    expect(shouldSuggestPlainTextSplit(essay)).toBe(true);
    const result = splitPlainTextToDeck(essay, {
      template: 'xhs-paper-editorial',
      aspect: '3:4',
      locale: 'zh-CN',
    });

    expect(result.slideCount).toBeGreaterThanOrEqual(3);
    const parsed = parseDeckMarkdown(result.markdown);
    expect(parsed.slides).toHaveLength(result.slideCount);
    expect(parsed.slides[0]!.title).toContain('本地优先');
    expect(parsed.slides.some((s) => Boolean(s.quote))).toBe(true);
    expect(parsed.slides.at(-1)!.layout).toBe('outro');
  });

  it('splits a product or cafe store intro (产品或店铺介绍) into valid multi-slide .deck.md', () => {
    const storeIntro = [
      '梧桐巷角·慢烤酸种咖啡馆',
      '坚持每日现烤天然鲁邦种与单产地浅烘手冲的社区空间',
      '',
      '【核心亮点】',
      '主打招牌：无花果核桃酸种欧包，24 小时低温慢酵外脆内软。',
      '特调饮品：鲜切西柚冷萃气泡，选用肯尼亚水洗豆清爽解腻。',
      '空间氛围：朝南大玻璃窗配原木长桌，上午自然光充足适合安静阅读。',
      '',
      '【实用信息】',
      '营业时间：周二至周日 08:30 - 19:00',
      '人均消费：45 元左右',
      '门店位置：静安区梧桐路 108 号转角红砖门头',
    ].join('\n');

    expect(shouldSuggestPlainTextSplit(storeIntro)).toBe(true);
    const result = splitPlainTextToDeck(storeIntro, {
      template: 'xhs-warm-magazine',
      aspect: '3:4',
      locale: 'zh-CN',
    });

    expect(result.slideCount).toBeGreaterThanOrEqual(4);
    const parsed = parseDeckMarkdown(result.markdown);
    expect(parsed.frontmatter.template).toBe('xhs-warm-magazine');
    expect(parsed.slides).toHaveLength(result.slideCount);
    expect(parsed.slides.some((s) => s.title.includes('核心亮点'))).toBe(true);
    expect(parsed.slides.some((s) => s.title.includes('实用信息'))).toBe(true);
  });
});

describe('Evergreen live demos and skeletons', () => {
  it('provides 4 non-expiring demos and 4 matching skeletons that parse cleanly', () => {
    expect(EVERGREEN_LIVE_DEMO_WORKS).toHaveLength(4);
    for (const work of EVERGREEN_LIVE_DEMO_WORKS) {
      expect(work.expiresAt).toBe(Number.MAX_SAFE_INTEGER);
    }

    for (const [key, markdown] of Object.entries(EVERGREEN_LIVE_DEMOS)) {
      const parsed = parseDeckMarkdown(markdown);
      expect(parsed.slides.length, key).toBe(4);
      const lint = lintDeckLayout(parsed);
      expect(lint.warningCount, `${key}: ${lint.warnings.map((w) => w.message).join('; ')}`).toBe(0);
    }

    for (const [key, markdown] of Object.entries(EVERGREEN_SKELETONS)) {
      const parsed = parseDeckMarkdown(markdown);
      expect(parsed.slides.length, key).toBe(4);
    }
  });
});
