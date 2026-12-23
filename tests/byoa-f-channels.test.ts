import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createHandoffJob,
  deriveWorkFromSource,
  mountContentSource,
  shortRevFromHash,
  submitExternalProposal,
} from '../src/jobs/byoa-handoff.js';
import { loadWorkEditorState } from '../src/studio/work-editor.js';
import {
  acceptChannelEdition,
  cancelChannelSlot,
  classifyUncertainBlock,
  deliverChannelEdition,
  getEditionSourceSnapshot,
  getChannelCapabilityMatrix,
  getUnifiedChannelWorkspace,
  importChannelEditionFromE,
  previewChannelEdition,
  reconcileChannelReceipt,
  reconcileSourceChangesForWork,
  rescheduleChannelSlot,
  saveChannelEdition,
  formatLocalDateTime,
  parseScheduledDateTime,
  scheduleChannelEdition,
  separateBodyAndAuthorNotes,
  validateExternalLinks,
} from '../src/publisher/channel-editions.js';
import { defaultLedgerPath } from '../src/studio/creator-ledger.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

const tmpDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tmpDirs.length > 0) {
    const dir = tmpDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

describe('BYOA F: Independent Channel Editions, Preview Separation, Schedule & Persistent Receipts', () => {
  it('separates reader body from author checks and storyboard notes and validates external links strictly', () => {
    const md = [
      '# 一份稿，两份成品',
      '',
      '从一次 v2.3.0 改稿开始，我们对比了 3 项指标与 98% 一致率。',
      '',
      '详见 [官方文档](https://example.com/docs/v2) 与 [不安全链接](javascript:alert(1))。',
      '',
      '## 作者检查',
      '- [ ] 内部检查：不要把这段发给读者',
      '- 核对版本号 v2.3.0',
      '',
      '## 分镜结构',
      '- 封面：对比结果图卡',
      '- 第2张：修改前后差异',
      '',
      '<!-- author-notes 仅作者可见内部备注 -->',
    ].join('\n');

    const parsed = separateBodyAndAuthorNotes(md, 'xhs');
    expect(parsed.title).toBe('一份稿，两份成品');
    expect(parsed.body).not.toContain('内部检查');
    expect(parsed.body).not.toContain('仅作者可见内部备注');
    expect(parsed.authorChecks.length).toBeGreaterThanOrEqual(2);
    expect(parsed.storyboardNotes).toHaveLength(2);
    expect(parsed.cards.length).toBe(2);

    const links = validateExternalLinks([
      { url: 'https://example.com/a', label: 'A' },
      { url: 'http://localhost:3000/b', label: 'B' },
      { url: 'javascript:void(0)', label: 'bad' },
      { url: 'data:text/html,hi', label: 'bad2' },
    ]);
    expect(links.filter((l) => l.valid).map((l) => l.domain)).toEqual(['example.com', 'localhost']);
    expect(links.filter((l) => !l.valid)).toHaveLength(2);
  });

  it('imports E proposals for wechat/xhs, edits independently, blocks delivery until accepted & byline set, and selectively flags affected source paragraphs', async () => {
    const root = await makeTempDir('byoa-f-e2e-');
    const ws = path.join(root, 'ws');
    const srcDir = path.join(root, 'src');
    await fs.mkdir(ws, { recursive: true });
    await fs.mkdir(path.join(srcDir, 'demo-article'), { recursive: true });
    await fs.writeFile(
      path.join(srcDir, 'demo-article', 'article.md'),
      [
        '# 实测笔记 v2.3.0',
        '',
        '第一段：海拔 3200 米营地记录，仅用于公众号开场。',
        '',
        '第二段：本次测试 12 项功能，耗电 18%。',
        '',
        '第三段：结语保持不变，欢迎收藏。',
      ].join('\n\n'),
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
      title: '实测笔记-衍生',
      brandId: 'mountain',
    });
    const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const baseRev = shortRevFromHash(ed0.diskHash);

    const job = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'external_gemini',
      channels: ['wechat', 'xhs'],
      projectId: 'travel',
      brandId: 'mountain',
    });
    expect(job.ok).toBe(true);
    const jobId = job.data!.jobId;

    await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: 'wechat',
      actor: 'tester',
      content: [
        '# 公众号：海拔 3200 米怎么测',
        '',
        '第一段：海拔 3200 米营地记录，从真实经历说起。',
        '',
        '版本号 v2.3.0，完整过程见 [说明](https://example.org/guide)。',
        '',
        '## 作者检查',
        '- 仅供公众号作者核对，禁止外显',
      ].join('\n'),
    });
    await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: 'xhs',
      actor: 'tester',
      content: [
        '# 小红书：12 项功能耗电 18% 清单',
        '',
        '第二段：本次测试 12 项功能，耗电 18%，适合收藏。',
        '',
        '## 分镜结构',
        '- 封面：实测结论',
        '- 第2张：耗电 18% 清单',
      ].join('\n'),
    });

    const wechat = await importChannelEditionFromE({ workspaceDir: ws, jobId, channel: 'wechat' });
    const xhs = await importChannelEditionFromE({ workspaceDir: ws, jobId, channel: 'xhs' });
    expect(wechat.reviewState).toBe('pending_review');
    expect(xhs.reviewState).toBe('pending_review');

    // Pending review cannot be delivered
    const blockedPending = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      slotId: 'slot_1',
      mode: 'local_sandbox_draft',
    });
    expect(blockedPending.ok).toBe(false);
    expect(blockedPending.httpStatus).toBe(409);
    expect(blockedPending.code).toBe('EDITION_NOT_ACCEPTED');

    // Real platform hard-blocked even before acceptance
    const blockedReal = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      slotId: 'slot_1',
      mode: 'real_platform',
    });
    expect(blockedReal.ok).toBe(false);
    expect(blockedReal.httpStatus).toBe(403);
    expect(blockedReal.code).toBe('REAL_CHANNEL_UNAUTHORIZED');

    // Reader preview strictly excludes author checks
    const prevW = await previewChannelEdition(ws, wechat.editionId);
    expect(prevW.readerHtml).not.toContain('仅供公众号作者核对');
    expect(prevW.readerLinks[0]?.domain).toBe('example.org');

    // Accept without byline -> blocked on preflight 422
    const accW = await acceptChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      ifMatchRev: wechat.editionRev,
    });
    expect(accW.ok).toBe(true);
    const blockedByline = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      slotId: 'slot_1',
      mode: 'local_sandbox_draft',
    });
    expect(blockedByline.ok).toBe(false);
    expect(blockedByline.httpStatus).toBe(422);
    expect(blockedByline.code).toBe('PREFLIGHT_BLOCKED');

    // Add byline, accept, then changing accountId must revoke approval
    const withByline = await saveChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      patch: { byline: '林舟（合成作者）' },
    });
    const accW2 = await acceptChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      ifMatchRev: withByline.editionRev,
    });
    expect(accW2.ok).toBe(true);

    const switchedAcct = await saveChannelEdition({
      workspaceDir: ws,
      editionId: wechat.editionId,
      patch: { accountId: 'sandbox_wechat_other' },
    });
    expect(switchedAcct.reviewState).toBe('pending_review');
    expect(switchedAcct.approvalRevoked).toBe(true);

    // Re-accept xhs and modify ONLY paragraph 2 in source work
    const xhsWithByline = await saveChannelEdition({
      workspaceDir: ws,
      editionId: xhs.editionId,
      patch: { byline: '林舟（合成作者）' },
    });
    await acceptChannelEdition({
      workspaceDir: ws,
      editionId: xhs.editionId,
      ifMatchRev: xhsWithByline.editionRev,
    });

    const sourceFile = path.join(ws, ed0.relativePath);
    const updatedSource = ed0.content.replace('耗电 18%', '耗电 21%');
    await fs.writeFile(sourceFile, updatedSource, 'utf8');

    const reconciled = await reconcileSourceChangesForWork(ws, derived.workId);
    const wState = reconciled.updatedEditions.find((e) => e.channel === 'wechat');
    const xState = reconciled.updatedEditions.find((e) => e.channel === 'xhs');
    expect(xState?.reviewState).toBe('needs_recheck');
    expect(xState?.affectedParagraphs.length).toBeGreaterThanOrEqual(1);
    expect(wState?.reviewState).toBe('pending_review');
    expect(wState?.affectedParagraphs).toHaveLength(0);
  });

  it('persists schedule, double-click idempotency, unknown_outcome lock, timezone & unified ledger navigation across restarts', async () => {
    const root = await makeTempDir('byoa-f-ledger-');
    const ws = path.join(root, 'ws');
    const srcDir = path.join(root, 'src');
    const ledgerPath = defaultLedgerPath(ws);
    await fs.mkdir(ws, { recursive: true });
    await fs.mkdir(path.join(srcDir, 'note'), { recursive: true });
    await fs.writeFile(path.join(srcDir, 'note', 'article.md'), '# 排期测试 v1.0.0\n\n正文 42 条数据。\n', 'utf8');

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
      title: '排期测试-衍生',
      brandId: 'mountain',
    });
    const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const job = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev: shortRevFromHash(ed0.diskHash),
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'travel',
      brandId: 'mountain',
    });
    await submitExternalProposal({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      actor: 'tester',
      content: '# 排期测试稿 v1.0.0\n\n正文 42 条数据。\n',
    });

    const imported = await importChannelEditionFromE({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      byline: '测试作者',
    });
    await acceptChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      ifMatchRev: imported.editionRev,
    });

    // Schedule across timezone
    const sched = await scheduleChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      scheduledAt: '2027-01-06T18:00:00+08:00',
      timezone: 'America/Los_Angeles',
      ledgerPath,
    });
    expect(sched.ok).toBe(true);
    expect(sched.schedule?.displayLocalTime).toContain('America/Los_Angeles');

    // Reschedule requires explicit confirmed: true
    const unconfirmed = await rescheduleChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: sched.schedule!.slotId,
      newScheduledAt: '2027-01-07T18:00:00+08:00',
      confirmed: false,
      ledgerPath,
    });
    expect(unconfirmed.ok).toBe(false);
    expect(unconfirmed.code).toBe('CONFIRMATION_REQUIRED');

    const confirmed = await rescheduleChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: sched.schedule!.slotId,
      newScheduledAt: '2027-01-07T18:00:00+08:00',
      confirmed: true,
      ledgerPath,
    });
    expect(confirmed.ok).toBe(true);

    // Timeout -> persisted unknown_outcome blocks duplicate auto-retry
    const timeoutRes = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_timeout_case',
      mode: 'local_sandbox_draft',
      simulateTimeout: true,
      ledgerPath,
    });
    expect(timeoutRes.ok).toBe(false);
    expect(timeoutRes.code).toBe('UNKNOWN_OUTCOME');

    const replayBlocked = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_timeout_case',
      mode: 'local_sandbox_draft',
      ledgerPath,
    });
    expect(replayBlocked.ok).toBe(false);
    expect(replayBlocked.code).toBe('UNKNOWN_OUTCOME_NO_AUTO_RETRY');
    expect(replayBlocked.idempotentReplay).toBe(true);

    // Reconcile unknown receipt explicitly
    const recRes = await reconcileChannelReceipt({
      workspaceDir: ws,
      idempotencyKey: timeoutRes.idempotencyKey,
      resolution: 'mark_draft_saved',
      ledgerPath,
    });
    expect(recRes.ok).toBe(true);
    expect(recRes.receipt?.state).toBe('draft_saved');

    // Normal double-click idempotency returns same receipt
    const d1 = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: sched.schedule!.slotId,
      mode: 'local_bundle',
      ledgerPath,
    });
    const d2 = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: sched.schedule!.slotId,
      mode: 'local_bundle',
      ledgerPath,
    });
    expect(d1.ok).toBe(true);
    expect(d2.ok).toBe(true);
    expect(d2.idempotentReplay).toBe(true);
    expect(d2.receipt?.id).toBe(d1.receipt?.id);

    // Cancel slot
    const canceled = await cancelChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: sched.schedule!.slotId,
      ledgerPath,
    });
    expect(canceled.ok).toBe(true);

    // Unified workspace reads everything from the same ledger source
    const unified = await getUnifiedChannelWorkspace({ workspaceDir: ws, ledgerPath });
    expect(unified.simulationMode).toBe('local_sandbox');
    expect(unified.calendarSlots.length).toBeGreaterThanOrEqual(1);
    // Simulated drafts/receipts must stay in sandboxReceipts and NEVER pollute real published timeline
    expect(unified.timeline.length).toBe(0);
    expect(unified.sandboxReceipts.length).toBeGreaterThanOrEqual(1);
    expect(unified.sandboxReceipts.some((t) => t.editionMeta?.sourceWorkId === derived.workId)).toBe(true);
    expect(unified.calendarSlots.some((s) => s.status === 'archived')).toBe(true);
    expect(getChannelCapabilityMatrix().every((c) => c.simulated)).toBe(true);
  });

  it('renders channels tab in v3 UI HTML with valid inline JavaScript syntax and local simulation notice', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="channels"');
    expect(html).toContain('本机模拟环境');
    const scriptMatches = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi));
    expect(scriptMatches.length).toBeGreaterThan(0);
    for (const m of scriptMatches) {
      expect(() => new Function(m[1])).not.toThrow();
    }
    expect(html).toContain('"channels"');
    expect(html).toContain('refreshByoaChannels()');
    expect(html).toContain('data-ch-reschedule-slot');
    expect(html).toContain('data-ch-cancel-slot');
    expect(html).toContain('data-ch-snapshot');
    expect(html).toContain('mark_rejected');
  });

  it('separates real A-group wechat/xhs internal metadata, flags uncertain blocks and enforces publicAllowed: false', async () => {
    const wechatSample = [
      '# 本地优先的多格式创作工作台 v2.3 实测记录',
      '',
      '**读者问题**：手头有一份 Markdown 原稿时，v2.3 能不能安全拆成双平台待审稿？',
      '**下一步行动**：发布前核对 `publicAllowed` 与 `rev-fe01667f9c5d`。',
      '',
      '### 一、一个可核实的日常场景',
      '创作者在一份本地 Markdown 文档里维护主稿。',
      '',
      '### 二、v2.3 实测已确认的能力',
      '只有取得 `external_service` 授权后才能外发给模型。',
      '',
      '### 四、插图建议与图注',
      '**图 1 建议**：本地工作台流程示意图。',
      '*图注*：仅供内部排版参考。',
      '',
      '### 五、出处与待人工判断差异',
      '- sourceId: src_7b46edefa3, external_service, publicAllowed: false',
      '仍需人工判断：是否适合对外发布。',
    ].join('\n');

    const wechatParsed = separateBodyAndAuthorNotes(wechatSample, 'wechat');
    const wechatReader = `${wechatParsed.title}\n${wechatParsed.opening}\n${wechatParsed.body}`;
    expect(wechatReader).not.toContain('图 1 建议');
    expect(wechatReader).not.toContain('图注');
    expect(wechatReader).not.toContain('sourceId');
    expect(wechatReader).not.toContain('publicAllowed');
    expect(wechatReader).not.toContain('rev-fe01667f9c5d');
    expect(wechatReader).not.toContain('仍需人工判断');
    expect(wechatParsed.publicAllowed).toBe(false);
    expect(wechatParsed.storyboardNotes.length).toBeGreaterThanOrEqual(2);
    expect(wechatParsed.evidenceRefs.length).toBeGreaterThanOrEqual(1);
    // Line mentioning external_service inside reader section is held in uncertainBlocks for author classification
    expect(wechatParsed.uncertainBlocks.some((b) => b.includes('external_service'))).toBe(true);

    const xhsSample = [
      '# 1份Markdown原稿，派2套待审稿｜v2.3实测',
      '',
      '### 封面（具体结果）',
      '- 主标题：**1份原稿 → 2套待审稿**',
      '- 副标题：本地优先多格式创作工作台 v2.3 实测记录',
      '- 角标：原稿只读｜不含自动发布',
      '',
      '### 第 2 页：本次测了什么',
      '- 输入是 **1 份 Markdown 原稿**',
      '',
      '### 第 3 页：授权门禁怎么生效',
      '- 外部交接门槛：`external_service`',
      '- 放行 `release.md`（第 1 行、第 4–6 行）进入简报',
      '',
      '### 第 5 页：发布前人工核对清单',
      '- [ ] 核对 `publicAllowed: false` 不得公开导出',
      '',
      '### 正文与标签',
      '本机整理主稿再分发。',
      '出处：`release.md`（`src_7b46edefa3`）。',
      '',
      '#本地优先 #内容工作流 #Markdown',
    ].join('\n');
    const xhsParsed = separateBodyAndAuthorNotes(xhsSample, 'xhs');
    const xhsCardText = xhsParsed.cards.map((c) => `${c.title || ''} ${c.body || ''}`).join('\n');
    const xhsAllReader = `${xhsParsed.opening}\n${xhsParsed.body}\n${xhsCardText}`;
    expect(xhsParsed.publicAllowed).toBe(false);
    expect(xhsAllReader).not.toContain('人工核对清单');
    expect(xhsAllReader).not.toContain('出处：');
    expect(xhsAllReader).not.toContain('放行');
    expect(xhsAllReader).not.toContain('第 1 行');
    expect(xhsAllReader).not.toContain('授权门禁');
    expect(xhsAllReader).not.toContain('主标题：');
    expect(xhsAllReader).not.toContain('角标：');
    expect(xhsParsed.cards.length).toBeGreaterThanOrEqual(2);
    expect(xhsParsed.cards[0].title).toBe('1份原稿 → 2套待审稿');
    expect(xhsParsed.tags).toEqual(['本地优先', '内容工作流', 'Markdown']);
    expect(xhsParsed.authorChecks.some((c) => c.includes('publicAllowed'))).toBe(true);
    expect(xhsParsed.evidenceRefs.some((c) => c.includes('release.md'))).toBe(true);
  });

  it('deduplicates concurrent double-clicks, preserves distinct slotId dates, blocks publicAllowed:false publish, keeps snapshot & handles unknown/revoked states', async () => {
    const root = await makeTempDir('aimake-byoa-f-adv-');
    const ws = path.join(root, 'ws');
    const srcDir = path.join(root, 'src');
    const ledgerPath = defaultLedgerPath(ws);
    await fs.mkdir(ws, { recursive: true });
    await fs.mkdir(path.join(srcDir, 'proj'), { recursive: true });
    await fs.writeFile(
      path.join(srcDir, 'proj', 'doc.md'),
      '# 并发与日期测试 v2.3\n\n第一段原始内容，共 5 项指标。\n\n第二段结论。\n',
      'utf8',
    );
    const mounted = await mountContentSource({
      workspaceDir: ws,
      dirPath: srcDir,
      projectId: 'p1',
      brandId: 'b1',
      accessTier: 'external_service',
    });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: mounted.works[0].workId,
      title: '并发测试',
      brandId: 'b1',
    });
    const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const job = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev: shortRevFromHash(ed0.diskHash),
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'p1',
      brandId: 'b1',
    });
    await submitExternalProposal({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      actor: 'test',
      content: [
        '# 并发与日期测试 v2.3',
        '',
        '这里引用了 `external_service` 待作者归类。',
        '',
        '第一段原始内容，共 5 项指标。',
        '',
        '### 五、出处与待人工判断差异',
        '- publicAllowed: false',
      ].join('\n'),
    });

    let imported = await importChannelEditionFromE({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      byline: '林舟（模拟）',
    });
    expect(imported.publicAllowed).toBe(false);
    expect(imported.uncertainBlocks.length).toBeGreaterThanOrEqual(1);

    // Uncertain block must block preview validation until classified
    const prevBlocked = await previewChannelEdition(ws, imported.editionId);
    expect(prevBlocked.validation.ok).toBe(false);
    expect(prevBlocked.validation.checks.some((c) => c.key === 'uncertain_blocks_resolved' && !c.ok)).toBe(true);
    expect(prevBlocked.readerHtml).not.toContain('###');
    expect(prevBlocked.readerHtml).not.toContain('**');

    // Classify uncertain block to author_check
    imported = await classifyUncertainBlock({
      workspaceDir: ws,
      editionId: imported.editionId,
      blockIndex: 0,
      target: 'author_check',
    });
    expect(imported.uncertainBlocks.length).toBe(0);

    // Accept edition
    const acc = await acceptChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      ifMatchRev: imported.editionRev,
    });
    expect(acc.ok).toBe(true);

    // Hard block public publish when publicAllowed is false (even with external_service grant!)
    const pubBlocked = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_pub_test',
      mode: 'local_bundle',
      intent: 'publish',
      ledgerPath,
    });
    expect(pubBlocked.ok).toBe(false);
    expect(pubBlocked.code).toBe('PUBLIC_NOT_ALLOWED');

    // Schedule two distinct slotIds on 2027-02-09 and 2027-02-15
    const s1 = await scheduleChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_feb_09',
      scheduledAt: '2027-02-09T10:30:00+08:00',
      timezone: 'Asia/Shanghai',
      ledgerPath,
    });
    const s2 = await scheduleChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_feb_15',
      scheduledAt: '2027-02-15T10:30:00+08:00',
      timezone: 'Asia/Shanghai',
      ledgerPath,
    });
    expect(s1.ok && s2.ok).toBe(true);

    // Concurrent double-click via Promise.all must deduplicate and return the same idempotencyKey
    const [d1, d2] = await Promise.all([
      deliverChannelEdition({
        workspaceDir: ws,
        editionId: imported.editionId,
        slotId: 'slot_feb_09',
        mode: 'local_sandbox_draft',
        ledgerPath,
      }),
      deliverChannelEdition({
        workspaceDir: ws,
        editionId: imported.editionId,
        slotId: 'slot_feb_09',
        mode: 'local_sandbox_draft',
        ledgerPath,
      }),
    ]);
    expect(d1.ok && d2.ok).toBe(true);
    expect(d1.idempotencyKey).toBe(d2.idempotencyKey);
    expect(d1.idempotentReplay || d2.idempotentReplay).toBe(true);

    // Draft delivery MUST preserve 2027-02-09 date (NOT jump to today) and keep both slotIds distinct
    const unified = await getUnifiedChannelWorkspace({ workspaceDir: ws, ledgerPath });
    const feb09 = unified.calendarSlots.find((s) => s.editionMeta?.slotId === 'slot_feb_09');
    const feb15 = unified.calendarSlots.find((s) => s.editionMeta?.slotId === 'slot_feb_15');
    expect(feb09?.date).toBe('2027-02-09');
    expect(feb09?.publishedAt).toBeUndefined();
    expect(feb15?.date).toBe('2027-02-15');
    expect(unified.timeline.length).toBe(0);

    // Unknown outcome locks retry & supports mark_rejected resolution
    const unk = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_feb_15',
      mode: 'local_sandbox_draft',
      simulateTimeout: true,
      ledgerPath,
    });
    expect(unk.ok).toBe(false);
    expect(unk.code).toBe('UNKNOWN_OUTCOME');
    const blockedRetry = await deliverChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId: 'slot_feb_15',
      mode: 'local_sandbox_draft',
      ledgerPath,
    });
    expect(blockedRetry.ok).toBe(false);
    expect(blockedRetry.code).toBe('UNKNOWN_OUTCOME_NO_AUTO_RETRY');
    const rej = await reconcileChannelReceipt({
      workspaceDir: ws,
      idempotencyKey: unk.idempotencyKey,
      resolution: 'mark_rejected',
      ledgerPath,
    });
    expect(rej.ok).toBe(true);
    expect(rej.receipt?.state).toBe('rejected');

    // Source snapshot retains base paragraphs even if source work is edited later
    await fs.writeFile(
      path.join(ws, 'works', path.basename(path.dirname(ed0.filePath)), 'manuscript.md'),
      '# 并发与日期测试 v2.4\n\n修改后的第一段。\n',
      'utf8',
    ).catch(() => {});
    const snap = await getEditionSourceSnapshot(ws, imported.editionId);
    expect(snap.sourceBaseRev).toBe(imported.sourceBaseRev);
    expect(snap.paragraphs.some((pg) => pg.text.includes('第一段原始内容'))).toBe(true);

    // Account change revokes approval
    const revoked = await saveChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      patch: { accountId: 'sandbox_wechat_other' },
    });
    expect(revoked.reviewState).toBe('pending_review');
    expect(revoked.approvalRevoked).toBe(true);
  });

  it('parses cross-timezone winter/summer/cross-day datetimes accurately and rejects invalid/DST gap/ambiguous naive times (F10)', async () => {
    // 1. Winter PST (-08:00): naive LA time must NOT shift to previous day on Asia/Shanghai server
    const winter = parseScheduledDateTime('2027-02-09T10:30:00', 'America/Los_Angeles');
    expect(winter.ok).toBe(true);
    if (winter.ok) {
      expect(winter.mode).toBe('target_local');
      expect(winter.utcIso).toBe('2027-02-09T18:30:00.000Z');
      expect(winter.local.dateYmd).toBe('2027-02-09');
      expect(winter.local.display).toBe('2027-02-09 10:30 (America/Los_Angeles)');
      expect(winter.local.localIso).toBe('2027-02-09T10:30:00-08:00');
      expect(winter.confirmationNotice).toContain('本地时间');
    }

    // 2. Summer PDT (-07:00)
    const summer = parseScheduledDateTime('2027-07-15T10:30:00', 'America/Los_Angeles');
    expect(summer.ok).toBe(true);
    if (summer.ok) {
      expect(summer.mode).toBe('target_local');
      expect(summer.utcIso).toBe('2027-07-15T17:30:00.000Z');
      expect(summer.local.dateYmd).toBe('2027-07-15');
      expect(summer.local.display).toBe('2027-07-15 10:30 (America/Los_Angeles)');
      expect(summer.local.localIso).toBe('2027-07-15T10:30:00-07:00');
    }

    // 3. Explicit offset preserves absolute instant across date boundary
    const explicit = parseScheduledDateTime('2027-02-09T10:30:00+08:00', 'America/Los_Angeles');
    expect(explicit.ok).toBe(true);
    if (explicit.ok) {
      expect(explicit.mode).toBe('explicit_offset');
      expect(explicit.utcIso).toBe('2027-02-09T02:30:00.000Z');
      expect(explicit.local.dateYmd).toBe('2027-02-08');
      expect(explicit.local.display).toBe('2027-02-08 18:30 (America/Los_Angeles)');
      expect(explicit.confirmationNotice).toContain('显式偏移');
    }

    // 4. Explicit Z preserves absolute instant
    const explicitZ = parseScheduledDateTime('2027-02-09T02:30:00Z', 'Asia/Shanghai');
    expect(explicitZ.ok).toBe(true);
    if (explicitZ.ok) {
      expect(explicitZ.utcIso).toBe('2027-02-09T02:30:00.000Z');
      expect(explicitZ.local.display).toBe('2027-02-09 10:30 (Asia/Shanghai)');
      expect(explicitZ.local.dateYmd).toBe('2027-02-09');
    }

    // 5. DST nonexistent (spring-forward gap) & ambiguous (fall-back overlap) rejected without guessing
    const dstGap = parseScheduledDateTime('2027-03-14T02:30:00', 'America/Los_Angeles');
    expect(dstGap.ok).toBe(false);
    if (!dstGap.ok) expect(dstGap.code).toBe('DST_NONEXISTENT_TIME');

    const dstOverlap = parseScheduledDateTime('2027-11-07T01:30:00', 'America/Los_Angeles');
    expect(dstOverlap.ok).toBe(false);
    if (!dstOverlap.ok) {
      expect(dstOverlap.code).toBe('DST_AMBIGUOUS_TIME');
      expect(dstOverlap.message).toContain('显式偏移');
    }

    // Disambiguated overlap with explicit offsets succeeds cleanly
    const overlapPdt = parseScheduledDateTime('2027-11-07T01:30:00-07:00', 'America/Los_Angeles');
    const overlapPst = parseScheduledDateTime('2027-11-07T01:30:00-08:00', 'America/Los_Angeles');
    expect(overlapPdt.ok && overlapPdt.utcIso).toBe('2027-11-07T08:30:00.000Z');
    expect(overlapPst.ok && overlapPst.utcIso).toBe('2027-11-07T09:30:00.000Z');

    // 6. Invalid timezone / date / format rejected
    const badTz = parseScheduledDateTime('2027-02-09T10:30:00', 'Mars/Olympus_Mons');
    expect(badTz.ok).toBe(false);
    if (!badTz.ok) expect(badTz.code).toBe('INVALID_TIMEZONE');

    const badDate = parseScheduledDateTime('2027-02-30T10:30:00', 'America/Los_Angeles');
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) expect(badDate.code).toBe('INVALID_DATETIME');

    // 7. End-to-end schedule -> reschedule -> cancel preserves exact LA date & UTC instant
    const midnight = formatLocalDateTime('2027-02-09T08:00:00.000Z', 'America/Los_Angeles');
    expect(midnight.display).toBe('2027-02-09 00:00 (America/Los_Angeles)');
    expect(midnight.dateYmd).toBe('2027-02-09');

    const root = await makeTempDir('byoa-f-tz-');
    const ws = path.join(root, 'ws');
    const srcDir = path.join(root, 'src');
    const ledgerPath = path.join(ws, 'ledger.jsonl');
    await fs.mkdir(srcDir, { recursive: true });
    await fs.mkdir(ws, { recursive: true });
    await fs.writeFile(path.join(srcDir, 'note.md'), '# 跨时区排期测试\n\n冬夏与跨日转换验证，共 3 组。\n', 'utf8');
    const mounted = await mountContentSource({
      workspaceDir: ws,
      dirPath: srcDir,
      projectId: 'p1',
      brandId: 'b1',
      accessTier: 'external_service',
    });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: mounted.works[0].workId,
      title: '跨时区测试',
      brandId: 'b1',
    });
    const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const job = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev: shortRevFromHash(ed0.diskHash),
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'p1',
      brandId: 'b1',
    });
    await submitExternalProposal({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      actor: 'test',
      content: '# 跨时区排期测试\n\n冬夏与跨日转换验证，共 3 组。\n',
    });
    const imported = await importChannelEditionFromE({
      workspaceDir: ws,
      jobId: job.data!.jobId,
      channel: 'wechat',
      byline: '林舟（模拟）',
    });
    const accepted = await acceptChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      ifMatchRev: imported.editionRev,
    });
    expect(accepted.ok).toBe(true);

    const sched = await scheduleChannelEdition({
      workspaceDir: ws,
      editionId: imported.editionId,
      scheduledAt: '2027-02-09T10:30:00',
      timezone: 'America/Los_Angeles',
      ledgerPath,
    });
    expect(sched.ok).toBe(true);
    expect(sched.schedule?.scheduledAtUtc).toBe('2027-02-09T18:30:00.000Z');
    expect(sched.schedule?.displayLocalTime).toBe('2027-02-09 10:30 (America/Los_Angeles)');
    expect(sched.schedule?.localIso).toBe('2027-02-09T10:30:00-08:00');
    expect(sched.schedule?.intentWeek).toBe('2027-02-09');

    const slotId = sched.schedule!.slotId;
    const wsState1 = await getUnifiedChannelWorkspace({ workspaceDir: ws, ledgerPath });
    const activeSlot = wsState1.calendarSlots.find((s) => s.editionMeta?.slotId === slotId);
    expect(activeSlot?.date).toBe('2027-02-09');
    expect(activeSlot?.displayLocalTime).toBe('2027-02-09 10:30 (America/Los_Angeles)');
    expect(activeSlot?.localIso).toBe('2027-02-09T10:30:00-08:00');

    // Reschedule into DST gap fails with 400
    const badResched = await rescheduleChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId,
      newScheduledAt: '2027-03-14T02:30:00',
      timezone: 'America/Los_Angeles',
      confirmed: true,
      ledgerPath,
    });
    expect(badResched.ok).toBe(false);
    expect(badResched.httpStatus).toBe(400);
    expect(badResched.code).toBe('DST_NONEXISTENT_TIME');

    // Reschedule to summer PDT naive time
    const resched = await rescheduleChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId,
      newScheduledAt: '2027-07-15T10:30:00',
      timezone: 'America/Los_Angeles',
      confirmed: true,
      ledgerPath,
    });
    expect(resched.ok).toBe(true);
    expect(resched.schedule?.scheduledAtUtc).toBe('2027-07-15T17:30:00.000Z');
    expect(resched.schedule?.displayLocalTime).toBe('2027-07-15 10:30 (America/Los_Angeles)');
    expect(resched.schedule?.localIso).toBe('2027-07-15T10:30:00-07:00');

    // Cancel and verify archived calendar slot preserves target-timezone date & display
    await cancelChannelSlot({
      workspaceDir: ws,
      editionId: imported.editionId,
      slotId,
      reason: 'tz_test_done',
      ledgerPath,
    });
    const wsState2 = await getUnifiedChannelWorkspace({ workspaceDir: ws, ledgerPath });
    const archivedSlot = wsState2.calendarSlots.find((s) => s.editionMeta?.slotId === slotId);
    expect(archivedSlot?.status).toBe('archived');
    expect(archivedSlot?.date).toBe('2027-07-15');
    expect(archivedSlot?.displayLocalTime).toBe('2027-07-15 10:30 (America/Los_Angeles)');
  });

});
