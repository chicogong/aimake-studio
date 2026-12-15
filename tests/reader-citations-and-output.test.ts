import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDeckMarkdown, serializeDeckMarkdown } from '../src/renderer/deck-parser.js';
import { compileDeckToHtml } from '../src/renderer/html-compiler.js';
import { readerCitation } from '../src/renderer/reader-citation.js';
import { createWorkspaceDeck } from '../src/workspace/workspace-manager.js';
import { deckOutputName, mediaDownloadName } from '../src/workspace/deck-output-name.js';

describe('reader citations and titled exports', () => {
  it('uses author labels and only exposes shareable URLs as links', () => {
    expect(readerCitation('https://example.org/document', '原文发布')).toEqual({ text: '原文发布', href: 'https://example.org/document' });
    expect(readerCitation('../wiki/资料.md#L5', '本地实验记录')).toMatchObject({ text: '本地实验记录', hint: expect.any(String) });
    expect(readerCitation('/private/testing/research.md#L5')).toMatchObject({ text: '工作区资料' });
    expect(readerCitation('file:///private/testing/research.md')).not.toHaveProperty('href');
    expect(readerCitation('http://127.0.0.1:4310/wiki/notes', '本地资料')).not.toHaveProperty('href');
    expect(readerCitation('Library archive')).toEqual({ text: 'Library archive' });
  });

  it('keeps private references in the editable draft and omits paths from the reader payload', async () => {
    const raw = '---\ntitle: 测量实验\ntemplate: xhs-warm-magazine\n---\n\n<!-- scene: measure | cite: /private/testing/Workspace/wiki/experiment.md#L5 | cite-label: 本地实验记录 -->\n# 原始观察';
    const draft = parseDeckMarkdown(raw);
    const { html } = await compileDeckToHtml(draft, { standaloneReader: true });
    expect(html).toContain('本地实验记录');
    expect(html).not.toContain('/private/testing');
    expect(serializeDeckMarkdown(draft)).toContain('/private/testing/Workspace/wiki/experiment.md#L5');
  });

  it('names automatic drafts from the final title within separate folders and keeps chosen names', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-titled-artifact-'));
    try {
      const title = '同样像素，文件为何差了 723 倍？';
      const first = await createWorkspaceDeck(workspace, { title: '新创作分镜', automaticTitle: true });
      const second = await createWorkspaceDeck(workspace, { title: '新创作分镜', automaticTitle: true });
      expect(await deckOutputName(workspace, first.deckPath, title)).toEqual({ stem: title, folder: first.slug });
      expect(await deckOutputName(workspace, second.deckPath, title)).toEqual({ stem: title, folder: second.slug });
      expect(first.slug).not.toBe(second.slug);
      expect((await deckOutputName(workspace, first.deckPath, '../folder/sample')).stem).toBe('folder sample');
      const chosen = await createWorkspaceDeck(workspace, { title: '新创作分镜' });
      expect(await deckOutputName(workspace, chosen.deckPath, title)).toEqual({ stem: chosen.slug, folder: '' });
      const custom = await createWorkspaceDeck(workspace, { title: '另一个稿件', slug: 'measurement' });
      expect(await deckOutputName(workspace, custom.deckPath, title)).toEqual({ stem: 'measurement', folder: '' });
      expect(await mediaDownloadName(workspace, `${second.slug}/${title}-slides/slide-02.png`)).toBe(title + '-slide-02.png');
      expect(await mediaDownloadName(workspace, `${chosen.slug}-slides/slide-02.png`)).toBe(chosen.slug + '-slide-02.png');
      expect(await mediaDownloadName(workspace, first.slug + '/' + title + '.html')).toBe(title + '.html');
      const edition = path.join(workspace, 'decks', first.slug);
      await fs.mkdir(edition);
      await fs.writeFile(path.join(edition, 'custom.deck.md'), '# Custom');
      expect(await mediaDownloadName(workspace, first.slug + '/custom-slides/slide-02.png')).toBe(first.slug + '-custom-slide-02.png');
    } finally {
      await fs.rm(workspace, { recursive: true, force: true });
    }
  });
});
