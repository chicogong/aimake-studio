import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { mountContentSource } from '../../src/studio/content-source-scanner.js';
import { deriveWorkFromSource } from '../../src/studio/work-editor.js';

test('BYOA E handoff view renders cleanly in #content, auto-selects single work, uses Chinese scope controls, and runs workspace-only handoff/skill flow', async ({ page }) => {
  const ws = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-byoa-e-e2e-ws-'));
  const srcDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-byoa-e-e2e-src-'));
  const sourceFile = path.join(srcDir, 'guide.md');
  const sourceText = '# 本地优先创作流程\n\n支持 1 份 Markdown 原稿派生两套待审稿（v2.3）。\n';
  await fs.writeFile(sourceFile, sourceText, 'utf8');

  const mounted = await mountContentSource({
    workspaceDir: ws,
    dirPath: srcDir,
    label: '合成测试书稿',
    accessTier: 'local_agent',
    projectId: 'travel',
    brandId: 'mountain',
  });

  expect(mounted.works.length).toBeGreaterThan(0);
  await deriveWorkFromSource({
    workspaceDir: ws,
    sourceWorkId: mounted.works[0].workId,
    brandId: 'mountain',
    productId: 'travel',
  });

  const deckPath = path.join(ws, 'starter.deck.md');
  await fs.writeFile(deckPath, '---\ntitle: "Starter"\n---\n\n# Starter\n', 'utf8');

  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const studio = await startStudioServer({ deckPath, workspaceDir: ws });
  try {
    // 1. Navigate to sources first, then switch to handoff tab (catches #main vs #content regression)
    await page.goto(`${studio.url}/v3?view=sources`);
    await page.locator('.v3-nav-btn[data-view="handoff"]').click();
    await expect(page.getByRole('heading', { name: 'Agent 交接' })).toBeVisible();
    await expect(page.locator('#byoa-work-select')).toBeVisible();

    // 2. Reload directly on ?view=handoff and verify no page errors
    await page.reload();
    await expect(page.getByRole('heading', { name: '常用创作动作' })).toBeVisible();
    expect(pageErrors).toEqual([]);

    // 3. Single work is auto-selected; clicking 生成证据简报 succeeds without manually re-selecting
    await page.locator('#btn-byoa-build-brief').click();
    await expect(page.locator('#content')).toContainText('证据简报已生成');

    // 4. Creator-friendly controls replace raw travel:mountain / wechat,xhs text inputs and follow work scope
    await expect(page.locator('#byoa-project-select')).toBeVisible();
    await expect(page.locator('#byoa-brand-select')).toBeVisible();
    await expect(page.locator('#byoa-project-select')).toHaveValue('travel');
    await expect(page.locator('#byoa-brand-select')).toHaveValue('mountain');
    await expect(page.locator('input[data-byoa-channel="wechat"]')).toBeChecked();
    await expect(page.locator('input[data-byoa-channel="xhs"]')).toBeChecked();
    await expect(page.locator('#byoa-scope-input')).toHaveCount(0);
    await expect(page.locator('#byoa-channels-input')).toHaveCount(0);

    // 5. Create offline handoff job -> copy instruction stays 待领取 -> generate proposal -> view diff
    await page.locator('#btn-byoa-create-handoff').click();
    await expect(page.locator('.v3-handoff-job-item').first()).toContainText('待领取');
    await page.locator('[data-byoa-copy]').first().click();
    await expect(page.locator('.v3-handoff-job-item').first()).toContainText('待领取');
    await page.locator('[data-byoa-adapt]').first().click();
    await expect(page.locator('[data-byoa-diff]').first()).toBeVisible();
    await page.locator('[data-byoa-diff]').first().click();
    await expect(page.locator('.v3-handoff-diff-box')).toBeVisible();

    // 6. On-demand workspace skill install & repeatable isolated eval packet
    await page.locator('[data-byoa-install="aimake-channel-adapt"]').click();
    await expect(page.locator('#toast')).toContainText('已装入当前工作区');
    await page.locator('#btn-byoa-gen-eval').click();
    await expect(page.locator('#content')).toContainText('未做外部模型盲测');

    // 7. No horizontal overflow at 390px and 1440px
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(2);
    }

    // 8. Source directory remains untouched
    expect(await fs.readFile(sourceFile, 'utf8')).toBe(sourceText);
    expect(pageErrors).toEqual([]);
  } finally {
    await studio.close();
    await fs.rm(ws, { recursive: true, force: true });
    await fs.rm(srcDir, { recursive: true, force: true });
  }
});
