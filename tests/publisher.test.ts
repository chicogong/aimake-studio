import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { adaptContentForPlatforms, attemptBrowserPublish, publishContent } from '../src/publisher/index.js';

describe('Multi-Platform Omni-Channel Publisher', () => {
  const sampleMarkdown = [
    '---',
    'title: 2026 Multimodal Agent Playbook',
    'category: 人工智能',
    'tags: [Agent, LLM, Markdown]',
    '---',
    '',
    '# 2026 Multimodal Agent Playbook',
    '',
    '## The Shifting Landscape',
    '',
    'Modern agentic workflows require unified knowledge intake and multi-channel delivery.',
    '',
    '### Core Metrics',
    '- **10x** Content reuse across channels',
    '- **100%** Local-first execution',
    '- **0** Cloud privacy leaks',
    '',
    '```python',
    'def create_deliverable():',
    '    return "High impact"',
    '```',
  ].join('\n');

  it('adapts raw markdown for WeChat, Zhihu, Juejin, and Xiaohongshu', () => {
    const adapted = adaptContentForPlatforms(sampleMarkdown, 'playbook.md', {
      tags: ['AI', 'Tech'],
      category: '前端与架构',
    });

    expect(adapted.all.title).toBe('2026 Multimodal Agent Playbook');
    expect(adapted.wechat.content).toContain('<section');
    expect(adapted.wechat.content).toContain('100%');
    expect(adapted.zhihu.content).toContain('2026 Multimodal Agent Playbook');
    expect(adapted.juejin.content).toContain('---');
    expect(adapted.juejin.content).toContain('theme: juejin');
    expect(adapted.xiaohongshu.content).toContain('Content reuse across channels');
    expect(adapted.xiaohongshu.content).toContain('#AI #Tech');
    expect(adapted.xiaohongshu.content).not.toContain('已开源');
    expect(adapted.pack.content).toContain('wechat.html');
  });

  it('runs publishContent to bundle files and compound to published.md', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-pub-test-'));
    const testFile = path.join(tempDir, 'test-article.md');
    await fs.writeFile(testFile, sampleMarkdown, 'utf-8');

    const outDir = path.join(tempDir, 'out-bundle');
    const summary = await publishContent(testFile, {
      outDir,
      targets: ['wechat', 'zhihu', 'juejin', 'xiaohongshu', 'pack'],
      workspaceDir: tempDir,
    });

    expect(summary.title).toBe('2026 Multimodal Agent Playbook');
    expect(summary.results.length).toBe(5);

    // Verify written bundle files
    const wechatExists = await fs.stat(path.join(outDir, 'wechat.html'));
    expect(wechatExists.isFile()).toBe(true);

    const manifestExists = await fs.stat(path.join(outDir, 'manifest.json'));
    expect(manifestExists.isFile()).toBe(true);

    const readmeExists = await fs.stat(path.join(outDir, 'README.md'));
    expect(readmeExists.isFile()).toBe(true);

    // Verify compounding wiki entry
    const publishedLog = await fs.readFile(path.join(tempDir, 'wiki', 'published.md'), 'utf-8');
    expect(publishedLog).toContain('2026 Multimodal Agent Playbook');
    expect(publishedLog).toContain('wechat');

    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('keeps article sources clickable in the WeChat rich text export', () => {
    const article = '# Article\n\n- [Official source](https://example.com/release?a=1&b=2)';
    const { wechat } = adaptContentForPlatforms(article, 'article.md');

    expect(wechat.content).toContain(
      '<a href="https://example.com/release?a=1&amp;b=2" style="color:#2B6BE6;text-decoration:underline;">Official source</a>'
    );
  });

  it('Issue #82: throws INVALID_ARGUMENTS on unsupported targets without writing bundle or journal', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-pub-unsupported-'));
    const testFile = path.join(tempDir, 'test.md');
    await fs.writeFile(testFile, '# Test\nHello world.', 'utf-8');
    const outDir = path.join(tempDir, 'out-bundle');

    await expect(
      publishContent(testFile, {
        outDir,
        targets: ['linkedin', 'medium'] as any,
        workspaceDir: tempDir,
      })
    ).rejects.toThrow(/Unsupported publish target\(s\): "linkedin", "medium"/);

    await expect(fs.access(outDir)).rejects.toThrow();
    await expect(fs.access(path.join(tempDir, 'wiki', 'published.md'))).rejects.toThrow();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('Issue #82: creates only requested subset and generates accurate README.md', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-pub-subset-'));
    const testFile = path.join(tempDir, 'test.md');
    await fs.writeFile(testFile, '# Test Article\nHello subset.', 'utf-8');
    const outDir = path.join(tempDir, 'out-bundle');

    const summary = await publishContent(testFile, {
      outDir,
      targets: ['wechat', 'zhihu'],
      workspaceDir: tempDir,
    });

    expect(summary.results.length).toBe(2);
    expect(summary.results.map((r) => r.platform)).toEqual(['wechat', 'zhihu']);

    const readme = await fs.readFile(path.join(outDir, 'README.md'), 'utf-8');
    expect(readme).toContain('wechat.html');
    expect(readme).toContain('zhihu.md');
    expect(readme).not.toContain('juejin.md');
    expect(readme).not.toContain('xiaohongshu.txt');
    expect(readme).not.toContain('manifest.json');

    await fs.rm(tempDir, { recursive: true, force: true });
  });
  it('keeps the editable art, actual selected files, sources and style together in a portable receipt', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-edition-'));
    try {
      await fs.cp('examples/news-genie-4', path.join(workspace, 'decks', 'genie'), { recursive: true });
      const source = 'decks/genie/xiaohongshu.deck.md';
      const raw = await fs.readFile(path.join(workspace, source));
      const result = await publishContent(source, { workspaceDir: workspace, targets: ['zhihu', 'pack'], outDir: 'exports/issue', editorNote: '保留照片封面，下一期核对环境声。' });
      expect(result.sourceFile).toBe(source);
      const memory = await fs.readFile(path.join(workspace, result.memoryRecord!), 'utf8');
      expect(memory).toContain('保留照片封面，下一期核对环境声。');
      expect(memory).toContain(result.receiptPath);
      const kit = path.join(workspace, result.bundleDir!);
      const receipt = JSON.parse(await fs.readFile(path.join(workspace, result.receiptPath), 'utf8'));
      expect(receipt.sourceSha256).toBe(createHash('sha256').update(raw).digest('hex'));
      expect(receipt.style).toMatchObject({ edition: 'photo-essay', template: 'xhs-warm-magazine', aspect: '3:4' });
      expect(receipt.citations).toHaveLength(3);
      expect(receipt.citations[0]).toMatchObject({ slide: 2, label: 'Google DeepMind · 发布公告' });
      expect(receipt.results.map((r: { status: string }) => r.status)).toEqual(['packaged', 'packaged']);
      for (const file of receipt.artifacts) expect((await fs.stat(path.join(kit, file))).isFile()).toBe(true);
      const manifest = JSON.parse(await fs.readFile(path.join(kit, 'manifest.json'), 'utf8'));
      expect(manifest.files).toEqual({ zhihu: 'zhihu.md' });
      const article = await fs.readFile(path.join(kit, 'zhihu.md'), 'utf8');
      expect(article).toContain('720p');
      expect(article).toContain(receipt.citations[0].url);
      expect(await fs.readFile(path.join(kit, 'source', 'xiaohongshu.deck.md'))).toEqual(raw);
      expect(await fs.readFile(path.join(kit, 'source/assets/weather-shift.jpg'))).toEqual(
        await fs.readFile(path.join(workspace, 'decks/genie/assets/weather-shift.jpg'))
      );
      const reader = await fs.readFile(path.join(kit, 'work.html'), 'utf8');
      expect(reader).toContain('data:image/jpeg;base64,');
      expect(reader).not.toContain(workspace);
      expect(await fs.readFile(path.join(workspace, 'wiki/published.md'), 'utf8')).toContain('receipt.json');
    } finally { await fs.rm(workspace, { recursive: true, force: true }); }
  });

  it('lets an offline reader download the original editable manuscript with both photographs embedded', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-offline-edition-'));
    try {
      await fs.cp('examples/news-cygnus-xl', path.join(workspace, 'decks/flight'), { recursive: true });
      const source = 'decks/flight/xiaohongshu.deck.md';
      const literalCode = '\n\n```markdown\n![literal](./assets/launch.jpg)\n</script> & $&\n```\n';
      const raw = (await fs.readFile(path.join(workspace, source), 'utf8'))
        .replace('![2026', literalCode + '\n![2026');
      await fs.writeFile(path.join(workspace, source), raw);
      const kit = await publishContent(source, { targets: ['pack'], workspaceDir: workspace });
      const html = await fs.readFile(path.join(workspace, kit.bundleDir!, 'work.html'), 'utf8');
      const download = html.match(/href="data:text\/markdown;charset=utf-8;base64,([^"]+)" download="xiaohongshu.deck.md">下载可编辑稿/);
      expect(download).toBeTruthy();
      const editable = Buffer.from(download![1], 'base64').toString('utf8');
      const images = parseDeckMarkdown(editable).slides.map(slide => slide.imageUrl).filter(Boolean);
      const paths = ['./assets/launch.jpg', './assets/ohalo.jpg'];
      expect(images).toHaveLength(2);
      let reconstructed = editable;
      for (const [i, relative] of paths.entries()) {
        const image = await fs.readFile(path.join(workspace, 'decks/flight', relative));
        expect(images[i]).toBe('data:image/jpeg;base64,' + image.toString('base64'));
        reconstructed = reconstructed.replace(images[i]!, relative);
      }
      expect(reconstructed).toBe(raw);
      expect(html).not.toContain(workspace);
    } finally { await fs.rm(workspace, { recursive: true, force: true }); }
  });

  it('bundles cited local evidence once with its original slide and line references', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-local-evidence-'));
    try {
      const source = 'decks/bonsai/xiaohongshu.deck.md';
      await fs.cp('examples/news-bonsai-27b', path.join(workspace, 'decks/bonsai'), { recursive: true });
      const original = await fs.readFile(path.join(workspace, 'decks/bonsai/sources/fact-check.md'));
      const deliver = () => publishContent(source, { workspaceDir: workspace, targets: ['pack'] });
      const result = await deliver();
      const evidence = 'source/sources/fact-check.md';
      expect(result.artifacts.filter(file => file === evidence)).toEqual([evidence]);
      expect(result.citations.filter(item => item.bundledPath === evidence)).toHaveLength(3);
      expect(result.citations.some(item => item.url.endsWith('#L5-L8'))).toBe(true);
      expect(await fs.readFile(path.join(workspace, result.bundleDir!, evidence))).toEqual(original);

      await fs.rename(path.join(workspace, 'decks/bonsai/sources'), path.join(workspace, 'sources'));
      expect((await deliver()).artifacts).toContain(evidence);
      await fs.rename(path.join(workspace, 'sources/fact-check.md'), path.join(workspace, 'private.md'));
      await fs.symlink('../private.md', path.join(workspace, 'sources/fact-check.md'));
      const privateFile = await deliver();
      expect(privateFile.artifacts).not.toContain(evidence);
      expect(privateFile.citations.some(item => item.bundledPath)).toBe(false);
    } finally { await fs.rm(workspace, { recursive: true, force: true }); }
  });

  it('retains independent receipts and journal entries for concurrent runs', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-receipts-'));
    try {
      await fs.writeFile(path.join(workspace, 'article.md'), '# Title\n[Evidence](https://example.org/source)');
      const deliver = () => publishContent('article.md', { workspaceDir: workspace, targets: ['wechat'] });
      const receipts = await Promise.all([deliver(), deliver(), deliver()]);
      expect(new Set(receipts.map(r => r.receiptPath)).size).toBe(3);
      const journal = await fs.readFile(path.join(workspace, 'wiki/published.md'), 'utf8');
      for (const r of receipts) {
        expect(journal).toContain(r.receiptPath);
        expect(JSON.parse(await fs.readFile(path.join(workspace, r.receiptPath), 'utf8')).citations)
          .toEqual([{ url: 'https://example.org/source', label: 'Evidence' }]);
      }
    } finally { await fs.rm(workspace, { recursive: true, force: true }); }
  });

  it('reports an opened platform editor with no remote draft or public URL', async () => {
    const debug = createServer((_req, res) => { res.writeHead(200).end('{}'); });
    await new Promise<void>(resolve => debug.listen(0, '127.0.0.1', resolve));
    const port = (debug.address() as { port: number }).port;
    const page = {
      goto: vi.fn(), url: () => 'https://zhuanlan.zhihu.com/write',
      locator: () => ({ first: () => ({ isVisible: async () => false }) }),
    };
    const close = vi.fn();
    const connect = vi.spyOn(chromium, 'connectOverCDP').mockResolvedValue({
      contexts: () => [{ newPage: async () => page }], close,
    } as unknown as Awaited<ReturnType<typeof chromium.connectOverCDP>>);
    try {
      const result = await attemptBrowserPublish('zhihu', 'Title', 'Body', { chromePort: port });
      expect(result.status).toBe('editor_opened');
      expect(result.editorUrl).toBe('https://zhuanlan.zhihu.com/write');
      expect(result.url).toBeUndefined();
      expect(close).toHaveBeenCalled();
    } finally {
      connect.mockRestore();
      await new Promise<void>(resolve => debug.close(() => resolve()));
    }
  });

});
