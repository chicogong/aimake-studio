import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { adaptContentForPlatforms } from '../src/publisher/markdown-adapter.js';
import { wrapSubtitleLines } from '../src/speech/srt.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';

const execFileAsync = promisify(execFile);
const cliPath = path.resolve(__dirname, '../src/cli.ts');
const tsxLoader = createRequire(import.meta.url).resolve('tsx');

function runCli(cwd: string, ...args: string[]) {
  return execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, ...args], {
    cwd,
    env: { PATH: process.env.PATH, AIMAKE_CLI_DIRECT_RUN: '1', LANG: 'en_US.UTF-8' },
  });
}

describe('Wave 4 UX & parity fixes', () => {
  it('dedupes XHS slide title when a bullet already starts with the slide title', () => {
    const raw = `---
title: Release Notes
template: xhs-swiss-grid
aspect: 3:4
---

# Release Notes

---

## 新增字幕保护

- 新增字幕保护：避免中英文专有名词被拆断
- 支持一键剪映草稿导出
`;
    const adapted = adaptContentForPlatforms(raw, 'release.deck.md');
    const caption = adapted.xiaohongshu.content;
    expect(caption).not.toContain('▸ 新增字幕保护');
    expect(caption).toContain('• 新增字幕保护：避免中英文专有名词被拆断');
  });

  it('keeps CJK 2-char words intact when wrapping subtitles', () => {
    const lines = wrapSubtitleLines('运行内存占用过高导致栏目加载缓慢的问题已经修复');
    expect(lines.length).toBeGreaterThanOrEqual(2);
    // Neither 内存 nor 栏目 should be split across lines
    const joined = lines.join('|');
    expect(joined).not.toContain('内|存');
    expect(joined).not.toContain('栏|目');
  });

  it('renders speech caption on 3:4 quote/cover slides and hides when suppressSpeechCaption is true', async () => {
    const deck = parseDeckMarkdown(`---
title: 金句卡片
template: xhs-swiss-grid
aspect: 3:4
---

---
layout: quote
---

# 最后一句

::: speech
这是 3:4 卡片里的口播金句内容。
:::
`);
    const { html: normalHtml } = await compileDeckToHtml(deck);
    expect(normalHtml).toContain("manifest.aspect === '3:4'");
    expect(normalHtml).toContain("slide.layout === 'quote'");
    expect(normalHtml).not.toContain('.aimake-slide .speech-caption {');

    const { html: suppressedHtml } = await compileDeckToHtml(deck, { suppressSpeechCaption: true });
    expect(suppressedHtml).toContain('.aimake-slide .speech-caption {');
    expect(suppressedHtml).toContain('display: none !important;');
  });

  it('rejects non-numeric --seconds-per-slide and --fps with exit code 2', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-w4-args-'));
    const deckFile = path.join(tmp, 'sample.deck.md');
    await fs.writeFile(deckFile, '---\ntitle: Test\n---\n# Slide 1\n', 'utf8');
    try {
      const err1 = await runCli(tmp, 'render', deckFile, '-f', 'storyboard', '--seconds-per-slide', 'abc').catch(e => e);
      expect(err1.code).toBe(2);
      expect(String(err1.stderr || err1.stdout)).toContain('--seconds-per-slide');

      const err2 = await runCli(tmp, 'render', deckFile, '-f', 'storyboard', '--fps', '0').catch(e => e);
      expect(err2.code).toBe(2);
      expect(String(err2.stderr || err2.stdout)).toContain('--fps');
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('scaffolds an editable offline deck with --scaffold and hints --scaffold when offline fails', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-w4-scaffold-'));
    const out = path.join(tmp, 'scaffold.deck.md');
    try {
      const fail = await runCli(tmp, 'create', '如何做好产品发布', '-b', 'offline', '-o', out, '--json').catch(e => e);
      expect(fail.code).toBe(3);
      expect(String(fail.stdout || fail.stderr)).toContain('--scaffold');

      const ok = await runCli(tmp, 'create', '如何做好产品发布', '-b', 'offline', '--scaffold', '-o', out, '--json');
      const parsed = JSON.parse(ok.stdout);
      expect(parsed.ok).toBe(true);
      expect(parsed.slideCount).toBe(3);
      expect(parsed.engineUsed).toContain('离线结构骨架');
      const content = await fs.readFile(out, 'utf8');
      expect(content).toContain('如何做好产品发布');
      expect(content).toContain('核心要点拆解');
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('prints next-step clipboard guidance on render -f wechat', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-w4-wechat-'));
    const deckFile = path.join(tmp, 'sample.deck.md');
    const outHtml = path.join(tmp, 'out.wechat.html');
    await fs.writeFile(deckFile, '---\ntitle: 公众号测试\ntemplate: wechat-minimal-brief\n---\n# 标题\n\n正文段落。\n', 'utf8');
    try {
      const res = await runCli(tmp, 'render', deckFile, '-f', 'wechat', '-o', outHtml);
      expect(res.stdout).toContain('--copy');
      expect(res.stdout).toContain('一键复制微信公众号富文本');
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
