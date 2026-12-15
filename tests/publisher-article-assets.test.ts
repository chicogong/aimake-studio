import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { publishContent } from '../src/publisher/index.js';

const run = promisify(execFile);
let temporary: string, workspace: string;
const source = 'decks/article.md';
beforeEach(async () => {
  temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-article-media-'));
  workspace = path.join(temporary, 'workspace');
  await fs.mkdir(path.join(workspace, 'decks/assets'), { recursive: true });
});
afterEach(() => fs.rm(temporary, { recursive: true, force: true }));

async function asset(relative: string, bytes: Buffer) {
  const target = path.join(workspace, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, bytes);
}

function markdownImages(markdown: string) {
  const found: string[] = [];
  marked.walkTokens(marked.lexer(markdown), token => {
    if (token.type === 'image' && !/^(?:https?:|data:)/i.test(token.href)) found.push(token.href);
  });
  return found;
}

it('keeps the author’s source and every channel image readable after moving the bundle away', async () => {
  const photos = await Promise.all(['launch.jpg', 'ohalo.jpg'].map(name => fs.readFile('examples/news-cygnus-xl/assets/' + name)));
  await asset('decks/assets/samples.jpg', photos[0]);
  await asset('shared/folder (2)/samples.jpg', photos[1]);
  const raw = [
    '---', 'title: 工作区配图', '---', '', '# 工作区配图', '',
    '示例代码：`![发射](./assets/samples.jpg)`', '',
    '```md', '![发射](./assets/samples.jpg)', '```', '',
    '![发射](./assets/samples.jpg)', '', '另一张 ![署名][experiment] 放在段落中。', '',
    '![发射](./assets/samples.jpg)', '', '![外部](https://example.org/no-network.jpg)', '',
    '[experiment]: <../shared/folder%20(2)/samples.jpg> "NASA"',
  ].join('\r\n');
  await fs.writeFile(path.join(workspace, source), raw);
  const { stdout } = await run(process.execPath, ['--import', 'tsx', 'src/cli.ts', 'publish', source,
    '--target', 'zhihu,juejin,wechat,pack', '-w', workspace, '--out', 'exports/zhihu-kit', '--json'],
    { env: { PATH: process.env.PATH } });
  const receipt = JSON.parse(stdout);
  expect(receipt.results.every((result: {status: string}) => result.status === 'packaged')).toBe(true);
  const kit = path.join(temporary, 'moved-kit');
  await fs.rename(path.join(workspace, receipt.bundleDir), kit);
  await fs.rm(workspace, { recursive: true, force: true });
  const manifest = JSON.parse(await fs.readFile(path.join(kit, 'manifest.json'), 'utf8'));
  const sourceCopy = manifest.sourcePath;
  expect(await fs.readFile(path.join(kit, sourceCopy), 'utf8')).toBe(raw);
  expect(manifest.artifacts.filter((file: string) => file.endsWith('.jpg'))).toHaveLength(2);
  for (const artifact of receipt.artifacts) expect((await fs.stat(path.join(kit, artifact))).isFile()).toBe(true);
  for (const filename of [sourceCopy, 'zhihu.md', 'juejin.md', 'wechat.html']) {
    const content = await fs.readFile(path.join(kit, filename), 'utf8');
    const urls = filename.endsWith('.html')
      ? [...content.matchAll(/<img src="([^"]+)"/g)].map(match => match[1]).filter(url => !url.startsWith('https://'))
      : markdownImages(content);
    expect(urls, filename).toHaveLength(3);
    for (const [index, url] of urls.entries()) {
      const relativeImage = new URL(url, pathToFileURL(path.join(kit, filename)));
      expect(await fs.readFile(fileURLToPath(relativeImage))).toEqual(photos[index === 1 ? 1 : 0]);
    }
    if (filename.endsWith('.md')) {
      expect(content).toContain('`![发射](./assets/samples.jpg)`');
      expect(content).toContain('https://example.org/no-network.jpg');
    }
  }
}, 30_000);

it('keeps the simple source filename and handles repeated basenames without fetching remote images', async () => {
  await asset('decks/assets/samples.png', Buffer.from('first'));
  await asset('decks/elsewhere/samples.png', Buffer.from('second'));
  await fs.writeFile(path.join(workspace, source), '# Issue\n\n![a](./assets/samples.png)\n\n![b](elsewhere/samples.png)');
  const result = await publishContent(source, { workspaceDir: workspace, outDir: 'exports/zhihu-kit', targets: ['zhihu'] });
  const target = path.join(workspace, result.bundleDir!);
  expect(result.artifacts).toEqual(['source/article.md', 'source/assets/samples.png', 'source/elsewhere/samples.png', 'zhihu.md']);
  const urls = markdownImages(await fs.readFile(path.join(target, 'zhihu.md'), 'utf8'));
  expect(await Promise.all(urls.map(url => fs.readFile(path.resolve(target, url), 'utf8')))).toEqual(['first', 'second']);
});

it.each(['../../private.png', './assets/outside.png', './assets/missing.png', '/etc/passwd', 'file:///tmp/img.png', './%2e%2e/%2e%2e/private.png'])(
  'fails before reporting a packaged article with an unsafe or missing image (%s)', async image => {
    await fs.writeFile(path.join(temporary, 'private.png'), 'private');
    await fs.symlink(path.join(temporary, 'private.png'), path.join(workspace, 'decks/assets/outside.png'));
    await fs.writeFile(path.join(workspace, source), '# Issue\n\n![a](' + image + ')');
    await expect(publishContent(source, { workspaceDir: workspace, outDir: 'exports/failed', targets: ['zhihu'] })).rejects.toThrow();
    await expect(fs.stat(path.join(workspace, 'exports/failed'))).rejects.toMatchObject({code:'ENOENT'});
    await expect(fs.stat(path.join(workspace, 'wiki/published.md'))).rejects.toMatchObject({code:'ENOENT'});
  });

it('rejects a manuscript outside the selected workspace, including a symlink pointing back from another directory', async () => {
  await fs.writeFile(path.join(workspace, source), '# Article');
  const outsider = path.join(temporary, 'outside.md');
  await fs.writeFile(outsider, '# Private');
  const inward = path.join(temporary, 'alias.md');
  await fs.symlink(path.join(workspace, source), inward);
  const inwardDeck = path.join(temporary, 'alias.deck.md');
  await fs.symlink(path.join(workspace, source), inwardDeck);
  for (const file of [outsider, inward, inwardDeck]) {
    await expect(publishContent(file, { workspaceDir: workspace, targets: ['zhihu'] })).rejects.toThrow();
  }
  await expect(fs.stat(path.join(workspace, 'exports'))).rejects.toMatchObject({code:'ENOENT'});
});
