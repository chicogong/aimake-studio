import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { remixDeckWithStyle } from '../src/marketplace/registry.js';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { listCreativeMemories, readCreativeMemory } from '../src/wiki/creative-memory.js';
import { compoundOutputToWiki, initWikiVault } from '../src/wiki/wiki-engine.js';

describe('a second issue in a creative workspace', () => {
  let workspace: string;
  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-series-'));
    await initWikiVault(workspace);
  });
  afterEach(async () => { await fs.rm(workspace, { recursive: true, force: true }); });

  it('recalls each editorial decision once in its own vault and keeps unrelated evidence out of an AI request', async () => {
    await fs.cp('examples/news-cygnus-xl/assets', path.join(workspace, 'assets'), { recursive: true });
    const source = path.join(workspace, 'issue.deck.md');
    const text = await fs.readFile('examples/news-cygnus-xl/xiaohongshu.deck.md', 'utf8');
    const deck = parseDeckMarkdown(text, source);
    const exportPath = path.join(workspace, 'exports', 'issue.html');
    const write = (note: string) => compoundOutputToWiki(workspace, deck, [exportPath], note);
    const saved = await Promise.all([write('记录发射时的计划'), write('记录发射时的计划')]);
    expect(saved[0]).toBe(saved[1]);
    await write('下期单独核实抵达时间');
    const editions = await listCreativeMemories(workspace);
    expect(editions).toHaveLength(2);
    const previous = await readCreativeMemory(workspace, 'outputs/' + path.basename(saved[0]));
    expect(previous.markdown).toContain('记录发射时的计划');
    expect(previous.markdown).toContain('photo-essay');
    expect(previous.markdown).toContain('exports/issue.html');
    expect(previous.markdown).toContain('nasa.gov');
    expect(previous.markdown).not.toContain(workspace);
    await fs.writeFile(source, '# A new issue with another layout');
    await fs.unlink(path.join(workspace, 'assets', 'launch.jpg'));
    const snapshot = path.join(workspace, previous.snapshot!);
    const preserved = parseDeckMarkdown(await fs.readFile(snapshot, 'utf8'));
    expect(preserved.frontmatter.edition).toBe('photo-essay');
    expect(preserved.slides[0].imageUrl).toMatch(/^\.\/assets\/[a-f0-9]{64}\.jpg$/);
    expect(await fs.readFile(path.resolve(path.dirname(snapshot), preserved.slides[0].imageUrl!)))
      .toEqual(await fs.readFile('examples/news-cygnus-xl/assets/launch.jpg'));
    const other = path.join(workspace, 'other');
    await initWikiVault(other);
    expect(await listCreativeMemories(other)).toEqual([]);
    await expect(readCreativeMemory(other, previous.record)).rejects.toThrow();
    await fs.writeFile(path.join(workspace, 'wiki', 'focus.md'), '# Orbit\nConfirmed facts.');
    await fs.writeFile(path.join(workspace, 'wiki', 'unrelated.md'), '# Unrelated private work\nOther material.');
    const response = await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'aimake_wiki_context', arguments: { vaultDir: workspace, focus: 'wiki/focus.md', depth: 0 } } });
    expect(JSON.stringify(response)).toContain('Confirmed facts.');
    expect(JSON.stringify(response)).not.toContain('Unrelated private work');
  });

  it('remixes a new issue into another folder with its own photography, author, and sources', async () => {
    const targetDeckPath = path.resolve('examples/news-cygnus-xl/xiaohongshu.deck.md');
    const raw = await fs.readFile(targetDeckPath, 'utf8');
    const outDeckPath = path.join(workspace, 'next.deck.md');
    await remixDeckWithStyle({ sourceDeckPath: path.resolve('examples/news-genie-4/xiaohongshu.deck.md'), targetDeckPath, outDeckPath });
    const result = parseDeckMarkdown(await fs.readFile(outDeckPath, 'utf8'));
    expect(result.frontmatter.edition).toBe('photo-essay');
    expect(result.frontmatter.author).toContain('轨道来信');
    expect(result.slides[0].imagePlacement).toBe('background');
    const original = parseDeckMarkdown(raw);
    expect(result.slides.map(slide => slide.cite)).toEqual(original.slides.map(slide => slide.cite));
    for (const index of [0, 2]) {
      const photo = await fs.readFile(path.resolve(path.dirname(targetDeckPath), original.slides[index].imageUrl!));
      expect(result.slides[index].imageUrl).toBe('data:image/jpeg;base64,' + photo.toString('base64'));
    }
    expect(await fs.readFile(targetDeckPath, 'utf8')).toBe(raw);
  });
});
