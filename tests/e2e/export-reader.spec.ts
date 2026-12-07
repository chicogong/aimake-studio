import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('opens an interactive export, scopes its assets and retires its reader on workspace change', async ({ page, context }) => {
  const root = await fs.mkdtemp(path.join(os.homedir(), '.aimake-export-reader-test-'));
  const first = path.join(root, '创作室'), second = path.join(root, '其他工作区');
  const registryPath = path.join(root, 'recent.json');
  for (const workspace of [first, second]) {
    await initWorkspace(workspace, { starter: 'blank', registryPath, registerRecent: false });
  }
  const exports = path.join(first, 'exports');
  const work = path.join(exports, '配色尺');
  const other = path.join(exports, '色卡');
  const html = '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="assets/site.css">' +
    '<p id="result"></p><a download href="读者资料.txt">保存配色</a><script type="module" src="assets/start.mjs"></script>';
  const single = '<!doctype html><meta charset="utf-8"><p id="one"></p><script>document.querySelector("#one").textContent="单页已运行"</script>';
  await fs.mkdir(path.join(work, 'assets'), { recursive: true });
  await fs.mkdir(other, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(work, 'index.html'), html),
    fs.writeFile(path.join(work, 'assets/site.css'), '#result { color: rgb(12, 34, 56) }'),
    fs.writeFile(path.join(work, 'assets/start.mjs'),
      'const r=await fetch(new URL("./swatches.json",import.meta.url));document.querySelector("#result").textContent=(await r.json()).name;'),
    fs.writeFile(path.join(work, 'assets/swatches.json'), '{"name":"靛蓝"}'),
    fs.writeFile(path.join(work, '读者资料.txt'), '靛蓝 #123456'),
    fs.writeFile(path.join(other, 'index.html'), '<h1>独立色卡</h1>'),
    fs.writeFile(path.join(other, 'palette.txt'), '其他作品资料'),
    fs.writeFile(path.join(exports, '单页.htm'), single),
    fs.writeFile(path.join(work, '.draft.txt'), '草稿'),
  ]);
  await fs.symlink(path.join(other, 'palette.txt'), path.join(work, 'outside.txt'));
  const studio = await startStudioServer({ workspaceDir: first, deckPath: first, registryPath });
  try {
    await page.goto(studio.url);
    const openFromLibrary = async (rel: string) => {
      await page.locator('#export-list [data-preview-media="' + rel + '"]').click();
      const link = page.locator('#export-preview-stage').getByRole('link', { name: '打开文件' });
      const source = new URL((await link.getAttribute('href'))!, studio.url);
      const pending = context.waitForEvent('page');
      await link.click();
      const reader = await pending;
      await reader.waitForLoadState();
      return { reader, source };
    };
    const { reader, source } = await openFromLibrary('配色尺/index.html');
    const origin = new URL(reader.url()).origin;
    expect(origin).not.toBe(new URL(studio.url).origin);
    expect(source.searchParams.get('workspace')).toBeTruthy();
    await expect(reader.locator('#result')).toHaveText('靛蓝');
    await expect(reader.locator('#result')).toHaveCSS('color', 'rgb(12, 34, 56)');
    const [download] = await Promise.all([reader.waitForEvent('download'), reader.getByRole('link', { name: '保存配色' }).click()]);
    expect(download.suggestedFilename()).toBe('读者资料.txt');
    expect(await fs.readFile((await download.path())!, 'utf8')).toBe('靛蓝 #123456');

    // Raw clients, existing bookmarks and file downloads keep working.
    const old = new URL('/api/media/file', studio.url);
    old.searchParams.set('rel', '配色尺/index.html');
    const raw = await page.request.get(old.href);
    expect(await raw.text()).toBe(html);
    expect(raw.headers()['content-security-policy']).toContain('sandbox');
    expect(await page.evaluate(async url => {
      const r = await fetch(url, { headers: { Accept: 'text/html' } });
      return [r.redirected, await r.text()];
    }, old.href)).toEqual([false, html]);
    const bookmark = await context.newPage();
    await bookmark.goto(old.href);
    await expect(bookmark.locator('#result')).toHaveText('靛蓝');
    expect(new URL(bookmark.url()).origin).toBe(origin);
    old.searchParams.set('download', '1');
    const asFile = await page.request.get(old.href);
    expect(asFile.headers()['content-disposition']).toMatch(/^attachment;/);
    expect(await asFile.text()).toBe(html);
    const range = await page.request.head(old.href, { headers: { Range: 'bytes=0-3' } });
    expect(range.status()).toBe(206);
    expect(range.headers()['content-length']).toBe('4');

    const sibling = await openFromLibrary('色卡/index.html');
    const siblingOrigin = new URL(sibling.reader.url()).origin;
    expect(siblingOrigin).not.toBe(origin);
    await expect(sibling.reader.getByRole('heading')).toHaveText('独立色卡');
    for (const asset of ['/palette.txt', '/色卡/index.html', '/outside.txt', '/.draft.txt', '/api/state']) {
      expect(await reader.evaluate(async p => (await fetch(p)).status, asset), asset).toBe(404);
    }
    expect((await page.request.post(origin + '/index.html')).status()).toBe(405);
    expect((await page.request.get(siblingOrigin + '/palette.txt', { headers: { Origin: origin } })).status()).toBe(403);
    const standalone = await openFromLibrary('单页.htm');
    await expect(standalone.reader.locator('#one')).toHaveText('单页已运行');
    expect(new URL(standalone.reader.url()).origin).not.toBe(origin);
    expect(await standalone.reader.evaluate(async () => (await fetch('/配色尺/index.html')).status)).toBe(404);

    // A replacement work at the same path gets its own origin.
    await fs.rename(work, path.join(exports, '已归档'));
    await fs.mkdir(work);
    await fs.writeFile(path.join(work, 'index.html'), '<h1>新作品</h1>');
    expect(await reader.evaluate(async () => (await fetch('/index.html')).status)).toBe(410);
    const replacement = await openFromLibrary('配色尺/index.html');
    await expect(replacement.reader.getByRole('heading')).toHaveText('新作品');
    expect(new URL(replacement.reader.url()).origin).not.toBe(origin);
    const switched = await page.request.post(studio.url + '/api/workspace/switch', { data: { workspaceDir: second, initIfMissing: false } });
    expect(switched.status(), await switched.text()).toBe(200);
    expect(await sibling.reader.evaluate(async () => (await fetch('/palette.txt')).status)).toBe(403);
    expect((await page.request.get(source.href)).status()).toBe(409);
  } finally {
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
