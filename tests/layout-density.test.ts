import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import {
  detectSparseSlideDensityWarnings,
  lintDeckLayout,
} from '../src/renderer/layout-density.js';
import type { DeckLayoutWarning } from '../src/schema/types.js';

const execFileAsync = promisify(execFile);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Sparse Slide Layout Density Warning Gate', () => {
  it('flags sparse non-cover 3:4 interior slides with exact 1-based slide number, aspect/layout, and suggestions', async () => {
    const markdown = `---
title: 3:4 稀疏页检测测试
template: xhs-warm-magazine
locale: zh-CN
aspect: "3:4"
---

<!-- scene: cover | layout: cover -->
# 封面标题
## 简短副标题

---

<!-- scene: sparse-zh | layout: bullets -->
# 核心结论

- 效率明显提升
- 成本大幅下降

---

<!-- scene: title-only | layout: bullets -->
# 只有标题的内页

::: speech
这段隐藏旁白很长，用来验证不会掩盖画布本身的空白密度问题，确保只有可见正文计入版面密度检测。
:::
`;

    const doc = parseDeckMarkdown(markdown);
    const received: DeckLayoutWarning[] = [];
    const compiled = await compileDeckToHtml(doc, {
      onWarning: (w) => received.push(w),
    });

    expect(compiled.html).toContain('<!DOCTYPE html>');
    expect(compiled.warnings).toHaveLength(2);
    expect(received).toEqual(compiled.warnings);

    const [first, second] = compiled.warnings;
    expect(first.code).toBe('sparse-slide-density');
    expect(first.severity).toBe('warning');
    expect(first.slideNumber).toBe(2);
    expect(first.slideIndex).toBe(1);
    expect(first.aspect).toBe('3:4');
    expect(first.layout).toBe('bullets');
    expect(first.message).toContain('Slide 2');
    expect(first.message).toContain('3:4');
    expect(first.message).toContain('bullets');
    expect(first.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(first.suggestions.join(' ')).toContain('editorial lead sentence');
    expect(first.suggestions.join(' ')).toContain('grid');

    expect(second.slideNumber).toBe(3);
    expect(second.slideIndex).toBe(2);
    expect(second.bodyCharCount).toBe(0);
    expect(second.bodyVisualUnits).toBe(0);
    expect(second.message).toContain('Slide 3');
  });

  it('flags sparse non-cover 16:9 interior slides in English and supports singleSlideIndex filtering', async () => {
    const markdown = `---
title: Sparse 16:9 Briefing
template: ppt-executive-16x9
locale: en
aspect: "16:9"
---

<!-- scene: cover | layout: cover -->
# Quarterly Update
## Q4 Overview

---

<!-- scene: dense-slide | layout: bullets -->
# Architecture Principles

## Deterministic rendering keeps every export channel aligned without manual touch-ups.

- Compile a single Markdown source into PNG cards, WeChat inline HTML, PDF, and editable PPTX.
- Store drafts, revisions, and source citations as plain local files on disk for full auditability.

---

<!-- scene: sparse-en | layout: bullets -->
# Next Steps

- Ship beta
- Review notes
`;

    const doc = parseDeckMarkdown(markdown);
    const warnings = detectSparseSlideDensityWarnings(doc);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].slideNumber).toBe(3);
    expect(warnings[0].aspect).toBe('16:9');
    expect(warnings[0].layout).toBe('bullets');
    expect(warnings[0].message).toContain('Slide 3');
    expect(warnings[0].message).toContain('16:9');

    const singleDense = await compileDeckToHtml(doc, { singleSlideIndex: 1 });
    expect(singleDense.warnings).toHaveLength(0);

    const singleSparse = await compileDeckToHtml(doc, { singleSlideIndex: 2 });
    expect(singleSparse.warnings).toHaveLength(1);
    expect(singleSparse.warnings[0].slideNumber).toBe(3);
  });

  it('does NOT trigger false warnings on cover, quote, outro, flashcard, or section-divider slides', () => {
    const markdown = `---
title: Minimalist Intentional Layouts
template: xhs-paper-editorial
locale: zh-CN
aspect: "3:4"
---

<!-- scene: cover | layout: cover -->
# 封面
## 一句话

---

<!-- scene: section-2 | layout: bullets -->
# 第二章：结构设计

---

<!-- scene: divider | layout: bullets -->
# 中场过渡

---

<!-- scene: pullquote | layout: quote -->
# 核心金句

> 少即是多。

---

<!-- scene: card | layout: flashcard -->
# 词条卡片

## 概念速记

---

<!-- scene: end | layout: outro -->
# 感谢阅读

- 关注后续更新
`;

    const doc = parseDeckMarkdown(markdown);
    const report = lintDeckLayout(doc);
    expect(report.valid).toBe(true);
    expect(report.warningCount).toBe(0);
    expect(report.warnings).toEqual([]);
  });

  it('does NOT trigger false warnings when an interior slide includes rich visual or structured components', () => {
    const markdown = `---
title: Rich Components Coverage
template: apple-bento-launch
locale: en
aspect: "16:9"
---

<!-- scene: cover | layout: cover -->
# Rich Deck

---

<!-- scene: s-img | layout: bullets -->
# Local Photo

![Warm studio lighting](./assets/photo.jpg)

---

<!-- scene: s-gen-img | layout: bullets -->
# Prompted Visual

![Minimal ceramic workshop](gen://minimal%20ceramic%20workshop)

---

<!-- scene: s-chart | layout: bullets -->
# Revenue Chart

\`\`\`chart {type: bar, title: "Growth"}
- Q1: 12
- Q2: 28
\`\`\`

---

<!-- scene: s-grid | layout: bullets -->
# Bento Grid

\`\`\`grid
Fast :: Local compile :: Core
Clean :: Zero cloud :: Privacy
\`\`\`

---

<!-- scene: s-steps | layout: bullets -->
# Workflow Steps

\`\`\`steps
1. Draft :: Write markdown
2. Render :: Export assets
\`\`\`

---

<!-- scene: s-table | layout: bullets -->
# Comparison Table

| Option | Speed |
| :--- | :--- |
| Local | 40ms |

---

<!-- scene: s-timeline | layout: bullets -->
# Milestones

\`\`\`timeline
2025 :: Launch :: Initial release
2026 :: Scale :: 36 templates
\`\`\`

---

<!-- scene: s-metrics | layout: metrics -->
# Key Metrics

\`\`\`metric
- Latency: 38ms (-60%)
\`\`\`

---

<!-- scene: s-compare | layout: comparison -->
# Before vs After

\`\`\`compare
Before :: Manual layout | Drift
After :: Deterministic IR | Consistent
\`\`\`

---

<!-- scene: s-code | layout: code -->
# CLI Usage

\`\`\`bash
aimake render deck.md -f png
\`\`\`

---

<!-- scene: s-mermaid | layout: diagram -->
# Pipeline

\`\`\`mermaid
flowchart LR
  A[Markdown] --> B[HTML]
\`\`\`
`;

    const doc = parseDeckMarkdown(markdown);
    const warnings = detectSparseSlideDensityWarnings(doc);
    expect(warnings).toEqual([]);
  });

  it('does NOT trigger false warnings on text-sufficient interior slides or article aspect', () => {
    const zhDeck = parseDeckMarkdown(`---
title: 高密度中文内容页
template: xhs-swiss-grid
locale: zh-CN
aspect: "3:4"
---

<!-- scene: cover | layout: cover -->
# 封面

---

<!-- scene: detail | layout: bullets -->
# 为什么确定性排版比随机生成更省时间

## 固定版式网格加上清晰字阶，让每一页在改字后仍然稳定对齐。

- 标题与导语先建立阅读锚点，避免手机竖屏出现上下大片留白。
- 三条要点控制在两行以内，读者扫一眼就能抓住核心结论与行动建议。
- 导出 PNG、公众号富文本和可编辑 PPTX 共用同一份纯文本源稿。
`);

    expect(detectSparseSlideDensityWarnings(zhDeck)).toEqual([]);

    const articleDeck = parseDeckMarkdown(`---
title: Flowing Article
template: wechat-editorial-article
locale: en
aspect: article
---

<!-- scene: s1 | layout: bullets -->
# Intro

- Short note
`);

    expect(detectSparseSlideDensityWarnings(articleDeck)).toEqual([]);
  });

  it('produces zero false positives on flagship benchmark decks', async () => {
    const flagshipPaths = [
      'examples/news-craft-economy-2026/xiaohongshu.deck.md',
      'examples/news-glowing-robot-skin/xiaohongshu.deck.md',
      'examples/news-virgil-turntable/xiaohongshu.deck.md',
    ];

    for (const relPath of flagshipPaths) {
      const absPath = path.join(REPO_ROOT, relPath);
      const raw = await fs.readFile(absPath, 'utf8');
      const doc = parseDeckMarkdown(raw, absPath);
      const report = lintDeckLayout(doc);
      expect(report.warnings, `Expected zero warnings for ${relPath}`).toEqual([]);
      expect(report.valid).toBe(true);
    }
  });

  it('exposes non-breaking "aimake deck lint --json" and "--strict" CLI command', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-density-cli-'));
    try {
      const sparseDeckPath = path.join(tmpDir, 'sparse.deck.md');
      await fs.writeFile(
        sparseDeckPath,
        `---
title: Sparse CLI Check
template: xhs-warm-magazine
locale: zh-CN
aspect: "3:4"
---

<!-- scene: cover | layout: cover -->
# 封面标题

---

<!-- scene: s2 | layout: bullets -->
# 稀疏内页

- 只有五个字
`,
        'utf8'
      );

      const cliEnv = { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' };
      const { stdout } = await execFileAsync(
        process.execPath,
        ['--import', 'tsx', path.join(REPO_ROOT, 'src/cli.ts'), 'deck', 'lint', sparseDeckPath, '--json'],
        { cwd: REPO_ROOT, env: cliEnv }
      );
      const parsed = JSON.parse(stdout) as {
        ok: boolean;
        valid: boolean;
        warningCount: number;
        warnings: DeckLayoutWarning[];
      };
      expect(parsed.ok).toBe(true);
      expect(parsed.valid).toBe(false);
      expect(parsed.warningCount).toBe(1);
      expect(parsed.warnings[0].code).toBe('sparse-slide-density');
      expect(parsed.warnings[0].slideNumber).toBe(2);

      // Non-breaking render surfaces warnings without failing export
      const renderOut = path.join(tmpDir, 'sparse.wechat.html');
      const { stdout: renderStdout } = await execFileAsync(
        process.execPath,
        ['--import', 'tsx', path.join(REPO_ROOT, 'src/cli.ts'), 'render', sparseDeckPath, '-f', 'wechat', '-o', renderOut, '--json'],
        { cwd: REPO_ROOT, env: cliEnv }
      );
      const renderParsed = JSON.parse(renderStdout) as {
        ok: boolean;
        warnings: DeckLayoutWarning[];
      };
      expect(renderParsed.ok).toBe(true);
      expect(renderParsed.warnings).toHaveLength(1);
      expect(renderParsed.warnings[0].slideNumber).toBe(2);

      let strictExitCode = 0;
      try {
        await execFileAsync(
          process.execPath,
          ['--import', 'tsx', path.join(REPO_ROOT, 'src/cli.ts'), 'deck', 'lint', sparseDeckPath, '--strict', '--json'],
          { cwd: REPO_ROOT, env: cliEnv }
        );
      } catch (err: any) {
        strictExitCode = err.code ?? 1;
      }
      expect(strictExitCode).not.toBe(0);

      // MCP aimake_deck_inspect surfaces warnings directly for BYOA agents
      const mcpResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 42,
        method: 'tools/call',
        params: {
          name: 'aimake_deck_inspect',
          arguments: { deckPath: sparseDeckPath },
        },
      });
      const mcpText = (mcpResp?.result as { content?: Array<{ text?: string }> })?.content?.[0]?.text ?? '{}';
      const mcpPayload = JSON.parse(mcpText) as { warnings: DeckLayoutWarning[] };
      expect(mcpPayload.warnings).toHaveLength(1);
      expect(mcpPayload.warnings[0].code).toBe('sparse-slide-density');
      expect(mcpPayload.warnings[0].slideNumber).toBe(2);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  }, 20000);
});
