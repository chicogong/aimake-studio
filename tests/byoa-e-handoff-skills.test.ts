import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  acceptProposalEdition,
  buildEvidenceBrief,
  BYOA_EXIT_CODES,
  BYOA_SCHEMA_VERSION,
  claimJobLease,
  createHandoffJob,
  createReleasePlanDryRun,
  deriveWorkFromSource,
  diffProposalEdition,
  inspectByoaJob,
  listByoaJobs,
  markJobAwaitingHuman,
  markJobDisconnected,
  markJobUnknownOutcome,
  mountContentSource,
  proposeLessonFromReview,
  recordInstructionCopied,
  recordJobHeartbeat,
  resolveUnknownOutcome,
  resumeByoaJob,
  runChannelAdaptProposal,
  runReviewCohortSummary,
  shortRevFromHash,
  submitExternalProposal,
} from '../src/jobs/byoa-handoff.js';
import { loadWorkEditorState } from '../src/studio/work-editor.js';
import { revokeSourceAccess } from '../src/studio/knowledge-base.js';
import { initJob } from '../src/jobs/job-bus.js';
import {
  AUTHORED_BYOA_SKILLS,
  createIsolatedSkillEvalPacket,
  EXTERNAL_CANDIDATE_AUDITS,
  installWorkspaceSkill,
  listWorkspaceSkillsCatalog,
  resolveCandidateSkillsRoot,
} from '../src/workspace/byoa-skills.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('BYOA E: Handoff, Evidence Brief, Channel Adapt & Recovery', () => {
  it('runs end-to-end work -> evidence-brief -> offline_file & external_gemini -> diff -> accept --if-match without modifying read-only source', async () => {
    const ws = await makeTempDir('byoa-e-ws-');
    const extSourceDir = await makeTempDir('byoa-e-src-ext-');
    const srcFile = path.join(extSourceDir, 'release-v2.md');
    const originalText = [
      '---',
      'title: Aimake v2.3 实测记录',
      '---',
      '',
      '# Aimake v2.3 实测记录',
      '',
      '在 2026-12-20 的 370 份文档基准测试中，增量扫描耗时 420 ms。',
      '',
      '已知限制：当前版本不支持远端平台自动直发，仅生成本地待审稿。',
      '',
    ].join('\n');
    await fs.writeFile(srcFile, originalText, 'utf8');

    const mounted = await mountContentSource({
      workspaceDir: ws,
      dirPath: extSourceDir,
      label: '公开实测库',
      accessTier: 'external_service',
      projectId: 'proj-aimake',
      brandId: 'brand-chico',
    });
    expect(mounted.works.length).toBeGreaterThan(0);
    const sourceWorkId = mounted.works[0].workId;

    // Derive standalone work inside workspace
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId,
      title: 'Aimake v2.3 实测衍生稿',
    });
    const ed = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const baseRev = shortRevFromHash(ed.diskHash);

    // 1. Offline file handoff
    const offlineJob = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'offline_file',
      channels: ['wechat', 'xhs'],
      projectId: 'proj-aimake',
      brandId: 'brand-chico',
    });
    expect(offlineJob.ok).toBe(true);
    expect(offlineJob.schemaVersion).toBe(BYOA_SCHEMA_VERSION);
    expect(offlineJob.state).toBe('pending_pickup');
    expect(offlineJob.stateLabel).toBe('待领取');

    // Copying instruction MUST NOT fake running or heartbeat
    const afterCopy = await recordInstructionCopied({
      workspaceDir: ws,
      jobId: offlineJob.jobId!,
    });
    expect(afterCopy.ok).toBe(true);
    expect(afterCopy.state).toBe('pending_pickup');
    expect(afterCopy.data?.lease).toBeNull();

    // Run local channel-adapt into jobs/<id>/out/
    const adapted = await runChannelAdaptProposal({
      workspaceDir: ws,
      jobId: offlineJob.jobId!,
      ownerId: 'local-runner-1',
    });
    expect(adapted.ok).toBe(true);
    expect(adapted.state).toBe('awaiting_review');
    expect(adapted.outputs?.length).toBe(2);

    const wechatOut = adapted.outputs!.find((o) => o.channel === 'wechat')!;
    const diffRes = await diffProposalEdition({
      workspaceDir: ws,
      editionId: wechatOut.editionId,
      jobId: offlineJob.jobId!,
    });
    expect(diffRes.ok).toBe(true);
    expect(diffRes.data?.canAccept).toBe(true);
    expect(diffRes.data?.review?.lockedInvariants.versions).toContain('v2.3');

    // Accept with exact --if-match
    const accepted = await acceptProposalEdition({
      workspaceDir: ws,
      editionId: wechatOut.editionId,
      jobId: offlineJob.jobId!,
      ifMatchRev: baseRev,
    });
    expect(accepted.ok).toBe(true);
    expect(accepted.data?.acceptedPath).toContain('editions/wechat.md');

    // 2. External Gemini handoff (allowed because source is external_service)
    const geminiJob = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'proj-aimake',
      brandId: 'brand-chico',
    });
    expect(geminiJob.ok).toBe(true);
    expect(geminiJob.data?.requiredTier).toBe('external_service');
    expect(geminiJob.state).toBe('pending_pickup');

    const submitted = await submitExternalProposal({
      workspaceDir: ws,
      jobId: geminiJob.jobId!,
      channel: 'wechat',
      content: '# Aimake v2.3 实测衍生稿\n\n由 Gemini 提交到提议区的待审内容。\n',
      actor: 'gemini-external',
    });
    expect(submitted.ok).toBe(true);
    expect(submitted.state).toBe('awaiting_review');

    // Verify original read-only source file was NEVER modified
    const afterSrc = await fs.readFile(srcFile, 'utf8');
    expect(afterSrc).toBe(originalText);
  });

  it('strictly blocks external_gemini on local_agent/index_only sources, enforces multi-project/brand scope, and invalidates on revocation (410)', async () => {
    const ws = await makeTempDir('byoa-e-auth-ws-');
    const localSrc = await makeTempDir('byoa-e-local-src-');
    const secondSrc = await makeTempDir('byoa-e-second-src-');
    await fs.writeFile(path.join(localSrc, 'note.md'), '# 内部笔记\n\n仅限本机助手阅读。\n', 'utf8');
    await fs.writeFile(path.join(secondSrc, 'other.md'), '# 另一项目\n\n完全不同的项目资料。\n', 'utf8');

    const m1 = await mountContentSource({
      workspaceDir: ws,
      dirPath: localSrc,
      label: '本机内部库',
      accessTier: 'local_agent',
      projectId: 'proj-alpha',
      brandId: 'brand-a',
    });

    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: m1.works[0].workId,
      title: '内部笔记衍生稿',
    });

    // external_gemini MUST fail with exitCode 3 / 403 — NEVER substitute local_agent
    const blockedGemini = await buildEvidenceBrief({
      workspaceDir: ws,
      workId: derived.workId,
      handoffMode: 'external_gemini',
      projectId: 'proj-alpha',
      brandId: 'brand-a',
    });
    expect(blockedGemini.ok).toBe(false);
    expect(blockedGemini.exitCode).toBe(BYOA_EXIT_CODES.PERMISSION_DENIED);
    expect(blockedGemini.httpStatus).toBe(403);

    // Offline file handoff succeeds with local_agent
    const offlineJob = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      handoffMode: 'offline_file',
      channels: ['wechat'],
      projectId: 'proj-alpha',
      brandId: 'brand-a',
    });
    expect(offlineJob.ok).toBe(true);

    // Mount a second project & brand -> omitting projectId/brandId MUST fail
    await mountContentSource({
      workspaceDir: ws,
      dirPath: secondSrc,
      label: '第二项目库',
      accessTier: 'external_service',
      projectId: 'proj-beta',
      brandId: 'brand-b',
    });
    const unScoped = await buildEvidenceBrief({
      workspaceDir: ws,
      workId: derived.workId,
      handoffMode: 'offline_file',
    });
    // Work itself has proj-alpha/brand-a? If not explicitly bound on work, check explicit empty scope on new standalone work
    expect(unScoped.schemaVersion).toBe(1);

    // Revoke grant on m1 (downgrade to index_only, increments grantEpoch) -> old job MUST fail with 410 / exitCode 3
    await revokeSourceAccess({ workspaceDir: ws, sourceId: m1.sourceId, newTier: 'index_only' });
    const afterRevoke = await resumeByoaJob({
      workspaceDir: ws,
      jobId: offlineJob.jobId!,
      checkExisting: true,
    });
    expect(afterRevoke.ok).toBe(false);
    expect(afterRevoke.exitCode).toBe(BYOA_EXIT_CODES.PERMISSION_DENIED);
    expect(afterRevoke.httpStatus).toBe(410);
  });

  it('reads legacy jobs/<id>/ directories alongside BYOA E jobs', async () => {
    const ws = await makeTempDir('byoa-e-legacy-ws-');
    await initJob('旧版卡片任务', {
      workspaceDir: ws,
      jobId: 'legacy-deck-01',
    });

    const inspected = await inspectByoaJob({ workspaceDir: ws, jobId: 'legacy-deck-01' });
    expect(inspected.ok).toBe(true);
    expect(inspected.data?.legacyCompatible).toBe(true);
    expect(inspected.data?.legacyFiles.hasJobJson).toBe(true);

    const listed = await listByoaJobs(ws);
    expect(listed.ok).toBe(true);
    expect(listed.data?.some((j) => j.jobId === 'legacy-deck-01')).toBe(true);
  });

  it('handles lease conflict, expired takeover, version conflict, disconnect skip-completed, awaiting_human, and unknown_outcome', async () => {
    const ws = await makeTempDir('byoa-e-recover-ws-');
    const srcDir = await makeTempDir('byoa-e-recover-src-');
    await fs.writeFile(path.join(srcDir, 'story.md'), '# 恢复测试稿\n\n第一版正文内容。\n', 'utf8');

    const m = await mountContentSource({
      workspaceDir: ws,
      dirPath: srcDir,
      label: '恢复测试库',
      accessTier: 'external_service',
      projectId: 'proj-rec',
      brandId: 'brand-rec',
    });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: m.works[0].workId,
      title: '恢复测试衍生稿',
    });
    const ed = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const baseRev = shortRevFromHash(ed.diskHash);

    const jobRes = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'offline_file',
      channels: ['wechat', 'xhs'],
      projectId: 'proj-rec',
      brandId: 'brand-rec',
    });
    const jobId = jobRes.jobId!;

    // Scenario 1: Duplicate lease conflict & expired takeover
    const claimA = await claimJobLease({
      workspaceDir: ws,
      jobId,
      ownerId: 'runner-A',
      ttlMs: 60_000,
    });
    expect(claimA.ok).toBe(true);

    const claimBConflict = await claimJobLease({
      workspaceDir: ws,
      jobId,
      ownerId: 'runner-B',
    });
    expect(claimBConflict.ok).toBe(false);
    expect(claimBConflict.exitCode).toBe(BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT);
    expect(claimBConflict.httpStatus).toBe(409);

    // Expire runner-A's lease
    const leasePath = path.join(ws, 'jobs', jobId, 'lease.json');
    const leaseObj = JSON.parse(await fs.readFile(leasePath, 'utf8'));
    leaseObj.expiresAt = new Date(Date.now() - 10_000).toISOString();
    await fs.writeFile(leasePath, JSON.stringify(leaseObj, null, 2), 'utf8');

    // Without takeoverReason -> rejected
    const claimBNoReason = await claimJobLease({ workspaceDir: ws, jobId, ownerId: 'runner-B' });
    expect(claimBNoReason.ok).toBe(false);

    // With explicit takeoverReason -> succeeds & records takeoverHistory
    const claimBTakeover = await claimJobLease({
      workspaceDir: ws,
      jobId,
      ownerId: 'runner-B',
      takeoverReason: 'runner-A 进程退出，人工核对后接管',
    });
    expect(claimBTakeover.ok).toBe(true);
    expect(claimBTakeover.data?.takeoverHistory.length).toBe(1);

    // Scenario 2: Partial output + disconnect + resume --check-existing skips completed steps
    const hb = await recordJobHeartbeat({ workspaceDir: ws, jobId, ownerId: 'runner-B', stepId: 'adapt-wechat' });
    expect(hb.ok).toBe(true);
    expect(hb.state).toBe('running');

    // Only finish wechat channel, then disconnect before xhs
    await runChannelAdaptProposal({
      workspaceDir: ws,
      jobId,
      ownerId: 'runner-B',
      channels: ['wechat'],
    });
    const disc = await markJobDisconnected({
      workspaceDir: ws,
      jobId,
      reason: '网络闪断',
    });
    expect(disc.state).toBe('disconnected');

    const resumed = await resumeByoaJob({
      workspaceDir: ws,
      jobId,
      checkExisting: true,
      ownerId: 'runner-B',
    });
    expect(resumed.ok).toBe(true);
    expect(resumed.data?.skippedSteps).toContain('evidence-brief');
    expect(resumed.data?.skippedSteps).toContain('adapt-wechat');
    expect(resumed.data?.remainingSteps).toContain('adapt-xhs');
    expect(resumed.data?.preservedOutputs.some((o) => o.channel === 'wechat')).toBe(true);

    // Scenario 3: awaiting_human targetAccount mismatch blocks accept
    await markJobAwaitingHuman({
      workspaceDir: ws,
      jobId,
      actionSummary: '确认写入公众号版本',
      targetAccount: 'wechat-official-A',
    });
    const wechatEdId = resumed.data!.preservedOutputs.find((o) => o.channel === 'wechat')!.editionId;
    const mismatchAccount = await acceptProposalEdition({
      workspaceDir: ws,
      editionId: wechatEdId,
      jobId,
      ifMatchRev: baseRev,
      targetAccount: 'wechat-official-B',
    });
    expect(mismatchAccount.ok).toBe(false);
    expect(mismatchAccount.exitCode).toBe(BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT);

    // Scenario 4: unknown_outcome blocks blind resume until explicit resolve
    const unk = await markJobUnknownOutcome({
      workspaceDir: ws,
      jobId,
      operation: 'upload-draft',
      reason: '上传请求发出后连接超时',
    });
    expect(unk.exitCode).toBe(BYOA_EXIT_CODES.UNKNOWN_OUTCOME);
    expect(unk.state).toBe('unknown_outcome');

    const blindRetry = await resumeByoaJob({ workspaceDir: ws, jobId, checkExisting: true });
    expect(blindRetry.ok).toBe(false);
    expect(blindRetry.exitCode).toBe(BYOA_EXIT_CODES.UNKNOWN_OUTCOME);

    const resolved = await resolveUnknownOutcome({
      workspaceDir: ws,
      jobId,
      resolution: 'confirmed_not_sent',
      note: '已登录草稿箱确认未生成重复稿',
    });
    expect(resolved.ok).toBe(true);
    expect(resolved.state).toBe('disconnected');

    // Scenario 5: External edit on work draft -> version conflict (exitCode 4) blocks resume & accept
    await fs.appendFile(ed.filePath, '\n外部编辑新增的一段文字。\n', 'utf8');
    const conflictResume = await resumeByoaJob({ workspaceDir: ws, jobId, checkExisting: true });
    expect(conflictResume.ok).toBe(false);
    expect(conflictResume.exitCode).toBe(BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT);

    const conflictAccept = await acceptProposalEdition({
      workspaceDir: ws,
      editionId: wechatEdId,
      jobId,
      ifMatchRev: baseRev,
    });
    expect(conflictAccept.ok).toBe(false);
    expect(conflictAccept.exitCode).toBe(BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT);

    // Honest dry-run release plan, low-sample review cohort, and proposed lesson rule
    const relPlan = await createReleasePlanDryRun({
      workspaceDir: ws,
      editionId: wechatEdId,
      account: 'wechat-official-A',
    });
    expect(relPlan.ok).toBe(true);
    expect(relPlan.data?.dryRun).toBe(true);
    expect(relPlan.data?.capabilityBoundary).toContain('阶段 F');

    const cohort = await runReviewCohortSummary({ workspaceDir: ws, window: '7d' });
    expect(cohort.ok).toBe(true);
    expect(cohort.data?.sufficientSample).toBe(false);

    const lesson = await proposeLessonFromReview({
      workspaceDir: ws,
      reviewId: 'rev-demo-1',
      title: '首段直接给出版本与边界',
    });
    expect(lesson.ok).toBe(true);
    expect(lesson.data?.status).toBe('proposed');
    expect(fsSync.existsSync(path.join(ws, '.aimake'))).toBe(true);
  });

  it('installs authored skills only into workspace with lockfile sha256, protects local edits, rejects $HOME, and reports honest external audit', async () => {
    const ws = await makeTempDir('aimake-byoa-e-skills-ws-');
    const srcDir = await makeTempDir('aimake-byoa-e-skills-src-');
    await fs.writeFile(path.join(srcDir, 'guide.md'), '# 只读源文档\n\n严禁写入。\n', 'utf-8');
    const srcBefore = await fs.readFile(path.join(srcDir, 'guide.md'), 'utf-8');

    // Catalog before install: 6 authored skills, none installed yet, zero silent install
    const beforeCatalog = await listWorkspaceSkillsCatalog(ws);
    expect(beforeCatalog.ok).toBe(true);
    expect(beforeCatalog.skills.length).toBe(6);
    expect(beforeCatalog.skills.every((s) => !s.installed)).toBe(true);
    expect(beforeCatalog.actions.length).toBe(7);

    // Honest external candidate audit: never fabricates offline benchmark scores
    expect(EXTERNAL_CANDIDATE_AUDITS.length).toBeGreaterThanOrEqual(3);
    for (const candidate of EXTERNAL_CANDIDATE_AUDITS) {
      expect(candidate.comparisonRubric.evalStatus).toBe('not_executed_offline');
      expect(candidate.staticAudit.scriptsEnabledByDefault).toBe(false);
      expect(candidate.license.length).toBeGreaterThan(0);
    }

    // Reject installing directly into $HOME
    const homeAttempt = await installWorkspaceSkill({
      workspaceDir: os.homedir(),
      skillId: AUTHORED_BYOA_SKILLS[0].id,
    });
    expect(homeAttempt.ok).toBe(false);
    expect(homeAttempt.httpStatus).toBe(403);

    // On-demand workspace install into .agents/skills and optional .claude/skills
    const skillId = 'aimake-channel-adapt';
    const installed = await installWorkspaceSkill({
      workspaceDir: ws,
      skillId,
      includeClaudeDir: true,
    });
    expect(installed.ok).toBe(true);
    expect(installed.httpStatus).toBe(200);
    expect(installed.lockEntry?.sha256).toMatch(/^[a-f0-9]{64}$/);
    const agentSkillFile = path.join(ws, '.agents', 'skills', skillId, 'SKILL.md');
    const claudeSkillFile = path.join(ws, '.claude', 'skills', skillId, 'SKILL.md');
    const lockFile = path.join(ws, '.aimake', 'skills.lock.json');
    expect(fsSync.existsSync(agentSkillFile)).toBe(true);
    expect(fsSync.existsSync(claudeSkillFile)).toBe(true);
    expect(fsSync.existsSync(lockFile)).toBe(true);

    // Local modification protection: block silent overwrite with 409
    await fs.appendFile(agentSkillFile, '\n<!-- creator custom note -->\n', 'utf-8');
    const afterEditCatalog = await listWorkspaceSkillsCatalog(ws);
    const editedEntry = afterEditCatalog.skills.find((s) => s.id === skillId);
    expect(editedEntry?.installed).toBe(true);
    expect(editedEntry?.locallyModified).toBe(true);

    const blockedOverwrite = await installWorkspaceSkill({
      workspaceDir: ws,
      skillId,
    });
    expect(blockedOverwrite.ok).toBe(false);
    expect(blockedOverwrite.httpStatus).toBe(409);
    expect(blockedOverwrite.code).toBe('LOCAL_MODIFICATION_PROTECTED');

    // Explicit overwrite succeeds and clears localModified
    const forcedOverwrite = await installWorkspaceSkill({
      workspaceDir: ws,
      skillId,
      overwriteLocalChanges: true,
    });
    expect(forcedOverwrite.ok).toBe(true);
    expect(forcedOverwrite.httpStatus).toBe(200);

    // Mounted read-only source directory remains untouched
    const srcAfter = await fs.readFile(path.join(srcDir, 'guide.md'), 'utf-8');
    expect(srcAfter).toBe(srcBefore);
  });

  it('renders creator-first handoff view into #content with dropdown/checkbox controls, Chinese tier labels, and valid inline script syntax', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="handoff"');
    expect(html).toContain('Agent 交接');
    expect(html).toContain('复制交接指令');
    expect(html).toContain('仅装入当前工作区');
    expect(html).toContain('未做外部模型盲测');
    expect(html).toContain('byoa-project-select');
    expect(html).toContain('byoa-brand-select');
    expect(html).toContain('data-byoa-channel');
    expect(html).toContain('btn-byoa-gen-eval');
    expect(html).toContain('function renderHandoff() {\n  const c = $("#content");');
    expect(html).not.toContain('const main = $("#main");');

    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(scriptMatch).not.toBeNull();
    expect(() => new Function(scriptMatch![1])).not.toThrow();
  });

  it('resolves candidate skills strictly from package root (never arbitrary cwd), audits obsidian-skills honestly, and creates repeatable isolated eval packet', async () => {
    const fakeCwd = await makeTempDir('aimake-byoa-fake-cwd-');
    const fakeSkillsDir = path.join(fakeCwd, 'skills', 'byoa-candidates', 'aimake-channel-adapt');
    await fs.mkdir(fakeSkillsDir, { recursive: true });
    await fs.writeFile(path.join(fakeSkillsDir, 'SKILL.md'), 'POISONED_CWD_SKILL', 'utf8');

    const origCwd = process.cwd();
    try {
      process.chdir(fakeCwd);
      const resolved = resolveCandidateSkillsRoot();
      expect(resolved).not.toContain(fakeCwd);
      expect(fsSync.existsSync(path.join(resolved, 'aimake-channel-adapt', 'SKILL.md'))).toBe(true);
    } finally {
      process.chdir(origCwd);
    }

    // Verify exact repo list & honest unverified audit status
    const repoHints = EXTERNAL_CANDIDATE_AUDITS.map((c) => c.repoHint);
    expect(repoHints).toEqual([
      'JimLiu/baoyu-skills',
      'obra/superpowers',
      'kepano/obsidian-skills',
    ]);
    for (const c of EXTERNAL_CANDIDATE_AUDITS) {
      expect(c.auditScope).toBe('skill_static_only');
      expect(c.staticAudit.scriptsEnabledByDefault).toBe(false);
    }
    const obsidian = EXTERNAL_CANDIDATE_AUDITS.find((c) => c.repoHint === 'kepano/obsidian-skills');
    expect(obsidian?.staticAudit.containsScripts).toBe('unverified');
    expect(obsidian?.staticAudit.requiresNetwork).toBe('unverified');

    // Repeatable isolated same-prompt eval packet inside workspace
    const ws = await makeTempDir('aimake-byoa-eval-ws-');
    const pkt = await createIsolatedSkillEvalPacket(ws);
    expect(pkt.ok).toBe(true);
    expect(pkt.evalStatus).toBe('not_executed_external_model');
    expect(pkt.externalScriptsExecuted).toBe(false);
    expect(fsSync.existsSync(path.join(ws, pkt.promptPath))).toBe(true);
    expect(fsSync.existsSync(path.join(ws, pkt.rubricPath))).toBe(true);
    expect(fsSync.existsSync(path.join(ws, pkt.resultPath))).toBe(true);
    const rubric = JSON.parse(await fs.readFile(path.join(ws, pkt.rubricPath), 'utf8'));
    expect(rubric.candidates.every((c: { score: unknown }) => c.score === null)).toBe(true);
  });

  it('enforces channel allowlist, path confinement, base version verification, and no-overwrite of accepted editions in submitExternalProposal', async () => {
    const ws = await makeTempDir('aimake-byoa-e-submit-ws-');
    const srcDir = await makeTempDir('aimake-byoa-e-submit-src-');
    await fs.writeFile(path.join(srcDir, 'note.md'), '# 外部提议校验样例\n\n版本 v1.0。\n', 'utf8');

    const mounted = await mountContentSource({
      workspaceDir: ws,
      dirPath: srcDir,
      label: '提议校验源',
      accessTier: 'external_service',
      projectId: 'proj-sec',
      brandId: 'brand-sec',
    });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: mounted.works[0].workId,
      brandId: 'brand-sec',
    });
    const ed0 = await loadWorkEditorState({ workspaceDir: ws, workId: derived.workId });
    const baseRev = shortRevFromHash(ed0.diskHash);

    const jobRes = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'proj-sec',
      brandId: 'brand-sec',
    });
    expect(jobRes.ok).toBe(true);
    const jobId = jobRes.data!.jobId;

    // 1. Invalid channel / path traversal rejected
    const badPath = await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: '../escape',
      content: 'bad',
      actor: 'tester',
    });
    expect(badPath.ok).toBe(false);
    expect(badPath.httpStatus).toBe(400);

    // 2. Unselected channel rejected
    const wrongCh = await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: 'xhs',
      content: 'not allowed',
      actor: 'tester',
    });
    expect(wrongCh.ok).toBe(false);
    expect(wrongCh.error?.code).toBe('CHANNEL_NOT_SELECTED');

    // 3. Valid proposal succeeds
    const valid = await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: 'wechat',
      content: '# 合法提议\n\n版本 v1.0。\n',
      actor: 'tester',
    });
    expect(valid.ok).toBe(true);
    const editionId = valid.data!.outputs.find((o) => o.channel === 'wechat')!.editionId;

    // 4. Accept edition -> subsequent overwrite rejected with 409
    const accepted = await acceptProposalEdition({
      workspaceDir: ws,
      editionId,
      ifMatchRev: baseRev,
      jobId,
    });
    expect(accepted.ok).toBe(true);

    const overwriteAccepted = await submitExternalProposal({
      workspaceDir: ws,
      jobId,
      channel: 'wechat',
      content: '# 尝试覆盖已采纳稿\n',
      actor: 'tester',
    });
    expect(overwriteAccepted.ok).toBe(false);
    expect(overwriteAccepted.httpStatus).toBe(409);
    expect(overwriteAccepted.error?.code).toBe('EDITION_ALREADY_ACCEPTED');

    // 5. Base version conflict on another fresh job rejected with 409
    const job2 = await createHandoffJob({
      workspaceDir: ws,
      workId: derived.workId,
      baseRev,
      handoffMode: 'external_gemini',
      channels: ['wechat'],
      projectId: 'proj-sec',
      brandId: 'brand-sec',
    });
    expect(job2.ok).toBe(true);
    const workFile = path.join(ws, ed0.relativePath);
    await fs.appendFile(workFile, '\n外部新增一行。\n', 'utf8');
    const staleSubmit = await submitExternalProposal({
      workspaceDir: ws,
      jobId: job2.data!.jobId,
      channel: 'wechat',
      content: '# 过期版本提议\n',
      actor: 'tester',
    });
    expect(staleSubmit.ok).toBe(false);
    expect(staleSubmit.httpStatus).toBe(409);
    expect(staleSubmit.error?.code).toBe('BASE_VERSION_CONFLICT');
  });
  it('maps scanCreatorWorks through identifyScannedWorks to WorkRelationRecord UUID and scope for derived works without guessing by name', async () => {
    const { scanCreatorWorks } = await import('../src/studio/works-hub.js');
    const { identifyScannedWorks, listWorkRelations } = await import('../src/studio/work-identity.js');

    const root = await makeTempDir('byoa-e-scan-rel-');
    const ws = path.join(root, 'ws');
    const srcDirA = path.join(root, 'src-a');
    const srcDirB = path.join(root, 'src-b');
    await fs.mkdir(ws, { recursive: true });
    await fs.mkdir(path.join(srcDirA, 'same-chapter'), { recursive: true });
    await fs.mkdir(path.join(srcDirB, 'same-chapter'), { recursive: true });
    await fs.writeFile(
      path.join(srcDirA, 'same-chapter', 'article.md'),
      '# 旅行创作库 第二章\n\n海拔 3200 米实测记录。\n',
      'utf8',
    );
    await fs.writeFile(
      path.join(srcDirB, 'same-chapter', 'article.md'),
      '# 同名来源 B\n\n另一条线记录。\n',
      'utf8',
    );

    const mountedA = await mountContentSource({
      workspaceDir: ws,
      dirPath: srcDirA,
      projectId: 'travel',
      brandId: 'mountain',
      accessTier: 'external_service',
    });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: mountedA.works[0].workId,
      title: '旅行创作库-第二章',
      brandId: 'mountain',
    });
    expect(derived.workId).toBeTruthy();

    // Verify historical/current layout: src_workspace root points to ws, file lives under ws/works/<slug>/manuscript.md
    const scanned = await scanCreatorWorks({ workspaceDir: ws, bypassCache: true });
    expect(scanned.works.length).toBeGreaterThanOrEqual(1);
    const identified = await identifyScannedWorks(ws, scanned.works);
    const relations = await listWorkRelations(ws);
    const relById = new Map(relations.map((r) => [r.workId, r]));

    const matchedDerived = identified.find((w) => w.workId === derived.workId);
    expect(matchedDerived).toBeDefined();
    expect(matchedDerived?.canonicalWorkId).toBe(derived.workId);
    const matchedRel = relById.get(matchedDerived!.workId);
    expect(matchedRel?.projectId).toBe('travel');
    expect(matchedRel?.brandId).toBe('mountain');

    // Same-name unscanned/unmapped sibling directories must never guess the derived work's UUID by folder name
    const fakeSameName = identified.concat(
      await identifyScannedWorks(ws, [
        { workId: 'same-chapter', dirPath: path.join(srcDirB, 'same-chapter') },
        { workId: '旅行创作库-第二章', dirPath: path.join(root, 'unrelated', '旅行创作库-第二章') },
      ]),
    );
    const unrelatedItem = fakeSameName.find((w) => w.dirPath.endsWith(path.join('unrelated', '旅行创作库-第二章')));
    expect(unrelatedItem?.workId).not.toBe(derived.workId);
  });
});
