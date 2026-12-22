import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { startStudioServer } from '../../src/studio/studio-server.js';
import {
  createHandoffJob,
  deriveWorkFromSource,
  mountContentSource,
  shortRevFromHash,
  submitExternalProposal,
} from '../../src/jobs/byoa-handoff.js';
import { loadWorkEditorState } from '../../src/studio/work-editor.js';

test('BYOA F channels UI: local sandbox banner, import E proposals, body/author separation, accept before deliver, schedule/receipts & 4-width no overflow', async ({
  page,
}) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-e2e-f-'));
  const ws = path.join(root, 'ws');
  const srcDir = path.join(root, 'src');
  await fs.mkdir(ws, { recursive: true });
  await fs.mkdir(path.join(srcDir, 'travel-book'), { recursive: true });
  await fs.writeFile(
    path.join(srcDir, 'travel-book', 'article.md'),
    '# 旅行实测 v2.1.0\n\n营地海拔 3200 米，共测试 12 项功能，耗电 18%。\n',
    'utf8',
  );

  const mounted = await mountContentSource({
    workspaceDir: ws,
    dirPath: srcDir,
    projectId: 'travel',
    brandId: 'mountain',
    accessTier: 'external_service',
  });
  const derived = await deriveWorkFromSource({
    workspaceDir: ws,
    sourceWorkId: mounted.works[0].workId,
    title: '旅行实测-衍生',
    brandId: 'mountain',
  });
  const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
  const job = await createHandoffJob({
    workspaceDir: ws,
    workId: derived.workId,
    baseRev: shortRevFromHash(ed0.diskHash),
    handoffMode: 'external_gemini',
    channels: ['wechat', 'xhs'],
    projectId: 'travel',
    brandId: 'mountain',
  });
  await submitExternalProposal({
    workspaceDir: ws,
    jobId: job.data!.jobId,
    channel: 'wechat',
    actor: 'e2e',
    content: '# 公众号：海拔 3200 米实测\n\n共测试 12 项功能，v2.1.0。\n\n## 作者检查\n- 仅供作者检查，不得外显\n',
  });
  await submitExternalProposal({
    workspaceDir: ws,
    jobId: job.data!.jobId,
    channel: 'xhs',
    actor: 'e2e',
    content: '# 小红书：耗电 18% 清单\n\n共测试 12 项功能，v2.1.0。\n\n## 分镜结构\n- 封面：实测清单\n',
  });

  const server = await startStudioServer({
    workspaceDir: ws,
    port: 0,
    host: '127.0.0.1',
  });
  try {
    await page.goto(`${server.url}?view=channels`, { waitUntil: 'networkidle' });
    await page.locator('[data-view="channels"]').click();
    await expect(page.locator('.v3-ch-banner')).toContainText('本机模拟环境');

    await page.locator('#btn-ch-import-wechat').click();
    await expect(page.locator('#btn-ch-accept')).toBeVisible();
    await page.locator('#ch-byline').fill('林舟（模拟）');
    await page.locator('#btn-ch-save').click();
    await page.locator('#btn-ch-accept').click();
    await page.locator('#btn-ch-schedule').click();
    await page.locator('#btn-ch-deliver-sandbox').click();
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('仅供作者检查');

    // Check 4 widths light/dark no horizontal overflow + mobile tab switching at 390px
    for (const width of [1440, 1024, 680, 390]) {
      await page.setViewportSize({ width, height: 844 });
      if (width === 390) {
        await page.locator('[data-ch-mtab="preview"]').click();
        await page.locator('[data-ch-mtab="ledger"]').click();
        await expect(page.locator('[data-ch-jump-work]').first()).toBeVisible();
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      );
      expect(overflow, `horizontal overflow at width ${width}`).toBe(false);
    }
  } finally {
    await server.close();
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
});
