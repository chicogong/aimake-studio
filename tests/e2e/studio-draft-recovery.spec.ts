import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';

test('Studio keeps unsaved Markdown through reload and a fresh local server origin', async ({ page }) => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-draft-browser-'));
  const deckPath = path.join(workspace, 'first.deck.md');
  const original = ['---', 'title: "Starter"', '---', '', '# Original title', ''].join('\r\n');
  const edited = original.replace('Original title', 'Restored draft');
  await fs.writeFile(deckPath, original);
  let studio = await startStudioServer({ deckPath, workspaceDir: workspace });

  const editor = page.getByRole('textbox', { name: 'Markdown 源码' });
  const openEditor = async () => {
    await expect(page.frameLocator('#preview-frame').getByRole('heading').first()).toBeVisible();
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+e' : 'Control+e');
    await expect(editor).toBeVisible();
  };

  try {
    await page.goto(studio.url);
    await openEditor();
    // A restart must keep the editor open if its draft has only reached session storage.
    const prepareToQuit = () => page.evaluate(() =>
      (window as Window & { __aimakePrepareToQuit(): Promise<{ ready?: boolean; deck?: string }> }).__aimakePrepareToQuit()
    );
    await page.route('**/api/markdown/draft', route => route.fulfill({ status: 503, json: { error: '暂时无法写入' } }));
    await editor.fill(edited);
    expect((await prepareToQuit()).ready).not.toBe(true);
    await page.unroute('**/api/markdown/draft');
    expect(await prepareToQuit()).toMatchObject({ ready: true, deck: 'first.deck.md' });
    await expect(page.locator('#markdown-draft-status')).toHaveText('草稿已保存在此工作区');
    expect(await fs.readFile(deckPath, 'utf8')).toBe(original);

    await page.reload();
    await openEditor();
    await expect(editor).toHaveValue(edited.replace(/\r\n/g, '\n'));

    await studio.close();
    studio = await startStudioServer({ deckPath, workspaceDir: workspace });
    await page.goto(studio.url);
    await openEditor();
    await expect(editor).toHaveValue(edited.replace(/\r\n/g, '\n'));
    await expect(page.locator('#markdown-draft-status')).toHaveText('已恢复 Markdown 草稿');
    await page.getByRole('button', { name: '保存源码' }).click();
    await expect(page.locator('#toast')).toContainText('已保存');
    expect(await fs.readFile(deckPath, 'utf8')).toBe(edited);
    const state = await page.request.get(studio.url + '/api/state').then((response) => response.json());
    expect(state.editorDraft).toBeNull();
  } finally {
    await studio.close();
    await fs.rm(workspace, { recursive: true, force: true });
  }
});
