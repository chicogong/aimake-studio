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

test('BYOA F channels UI: direct /v3?view=channels load, real E separation, draft preservation, date integrity, snapshot & 4-width mobile workflow', async ({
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
  const deckPath = path.join(ws, 'starter.deck.md');
  await fs.writeFile(deckPath, '---\ntitle: "Starter"\n---\n\n# Starter\n', 'utf8');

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
    content: [
      '# 公众号：海拔 3200 米实测',
      '',
      '**读者问题**：这份原稿能不能安全改成双平台待审稿？',
      '**下一步行动**：发布前核对 `publicAllowed: false` 与版本 `rev-fe01667f9c5d`。',
      '',
      '### 二、实测结论',
      '**关键结论**：共测试 12 项功能，v2.1.0，耗电 18%。',
      '',
      '### 四、插图建议与图注',
      '**图 1 建议**：路线对比图',
      '*图注*：仅供作者参考',
      '',
      '### 五、出处与待人工判断差异',
      '- sourceId: src_7b46edefa3, external_service, publicAllowed: false',
      '仍需人工判断：是否公开引用。',
    ].join('\n'),
  });
  await submitExternalProposal({
    workspaceDir: ws,
    jobId: job.data!.jobId,
    channel: 'xhs',
    actor: 'e2e',
    content: [
      '# 小红书：耗电 18% 清单',
      '',
      '### 封面（具体结果）',
      '- 主标题：**1份原稿 → 2套待审稿**',
      '- 副标题：实测 12 项功能，v2.1.0。',
      '- 角标：原稿只读｜不含自动发布',
      '',
      '### 第 3 页：授权门禁怎么生效',
      '- 放行 `release.md`（第 1 行、第 4–6 行）进入简报',
      '',
      '### 第 5 页：发布前人工核对清单',
      '- [ ] 确认 `publicAllowed: false` 不外发',
      '',
      '### 正文与标签',
      '营地海拔 3200 米，共测试 12 项功能。',
      '出处：`release.md`（`src_7b46edefa3`）。',
      '',
      '#旅行实测 #本地优先',
    ].join('\n'),
  });

  const server = await startStudioServer({
    deckPath,
    workspaceDir: ws,
  });
  try {
    // Enter directly via /v3?view=channels — must load immediately without manual refresh
    await page.goto(`${server.url}/v3?view=channels`, { waitUntil: 'networkidle' });
    await expect(page.locator('.v3-ch-banner')).toContainText('本机模拟环境');
    await expect(page.locator('#ch-import-job option')).toHaveCount(1);
    await expect(page.locator('#ch-import-job option').first()).not.toContainText(job.data!.jobId);

    await page.locator('#btn-ch-import-wechat').click();
    await expect(page.locator('#btn-ch-accept')).toBeVisible();
    // Reader preview must isolate internal metadata and mark restricted publicAllowed: false
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('图 1 建议');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('sourceId');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('publicAllowed');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('rev-fe01667f9c5d');
    await expect(page.locator('#content')).toContainText('受限 · 禁公开导出');
    // WeChat safe Markdown rendering: no raw ### or ** in reader preview
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('###');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('**');
    await expect(page.locator('.v3-ch-preview-box h3')).toContainText('二、实测结论');

    // Import XHS and assert no storyboard control tokens, role codes, or source/line numbers leak
    await page.locator('#btn-ch-import-xhs').click();
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('放行');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('第 1 行');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('授权门禁');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('主标题');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('角标');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('[cover]');
    await expect(page.locator('.v3-ch-preview-box')).not.toContainText('[process]');
    await expect(page.locator('.v3-ch-preview-box')).toContainText('#旅行实测');
    // Switch back to wechat tab for schedule/deliver flow
    await page.locator('[data-ch-select]').first().click();

    await page.locator('#ch-byline').fill('林舟（模拟）');
    await page.locator('#btn-ch-save').click();
    await page.locator('#btn-ch-accept').click();

    // Schedule for 2027-02-09T10:30:00+08:00 and ensure draft value survives re-render & date is preserved after draft delivery
    await page.locator('#ch-sched-at').fill('2027-02-09T10:30:00+08:00');
    await page.locator('#btn-ch-schedule').click();
    await expect(page.locator('#ch-sched-at')).toHaveValue('2027-02-09T10:30:00+08:00');
    await expect(page.locator('#content')).toContainText('2027-02-09');
    await expect(page.locator('#nav-count-calendar')).toHaveText('1');

    await page.locator('#btn-ch-deliver-sandbox').click();
    await expect(page.locator('#content')).toContainText('2027-02-09');
    await expect(page.locator('#content')).toContainText('模拟草稿（不计入上线）');

    // Open source snapshot modal directly
    await page.locator('[data-ch-snapshot]').first().click();
    await expect(page.locator('#content')).toContainText('当时原稿快照');
    await page.locator('#btn-ch-close-snapshot').click();

    // Check 4 widths no horizontal overflow + mobile tab switching & active reschedule/cancel buttons BEFORE cancelling
    for (const width of [1440, 1024, 680, 390]) {
      await page.setViewportSize({ width, height: 844 });
      if (width === 390) {
        await page.locator('[data-ch-mtab="preview"]').click();
        await page.locator('[data-ch-mtab="ledger"]').click();
        await expect(page.locator('[data-ch-reschedule-slot]').first()).toBeVisible();
        await expect(page.locator('[data-ch-cancel-slot]').first()).toBeVisible();
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
      );
      expect(overflow, `horizontal overflow at width ${width}`).toBe(false);
    }

    // Mobile theme toggle must keep #btn-toggle-rail visible (F7 regression)
    await expect(page.locator('#btn-toggle-rail')).toBeVisible();
    await page.locator('#btn-theme-toggle').click();
    await expect(page.locator('#btn-toggle-rail')).toBeVisible();

    // Cancel active slot and wait for cancel to complete (buttons disappear, active calendar & topbar counts drop to 0)
    await page.locator('[data-ch-cancel-slot]').first().click();
    await expect(page.locator('[data-ch-cancel-slot]')).toHaveCount(0);
    await expect(page.locator('#nav-count-calendar')).toHaveText('0');
    await expect(page.locator('#topbar .v3-meta-inline')).toContainText('2 份渠道稿 · 0 条排期');

    // On 390px mobile viewport, open the rail before clicking navigation — NO page.reload() (F8 regression)
    await page.locator('#btn-toggle-rail').click();
    await expect(page.locator('[data-view="calendar"]')).toBeVisible();
    await page.locator('[data-view="calendar"]').click();
    await expect(page.locator('#cal-work-select option').first()).not.toContainText(derived.workId);
    await expect(page.locator('#content')).toContainText('当前没有待发布的排期');
    await expect(page.locator('#content')).not.toContainText('ledger.jsonl 还没有排期');

    // Expand history and scope assertions strictly to the archived simulated slot item
    await expect(page.locator('#content details summary')).toContainText('历史与已撤销排期');
    await page.locator('#content details summary').first().click();
    const archivedSlot = page.locator('#content details .v3-cal-slot').first();
    await expect(archivedSlot).toBeVisible();
    await expect(archivedSlot).toContainText('本机模拟');
    await expect(archivedSlot).toContainText('已撤销');
    await expect(archivedSlot).toContainText('模拟回执（非线上）');
    await expect(archivedSlot).not.toContainText('BYO-CUA');
    await expect(archivedSlot).not.toContainText('查看原文');
    await expect(archivedSlot).not.toContainText('localhost');

    // Clicking jump button returns directly to the corresponding channel edition
    await archivedSlot.locator('[data-jump-channel-edition]').click();
    await expect(page.locator('.v3-ch-banner')).toBeVisible();
  } finally {
    await server.close();
    await fs.rm(root, { recursive: true, force: true }).catch(() => {});
  }
});
