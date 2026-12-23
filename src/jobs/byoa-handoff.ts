import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  loadWorkspaceIdentityManifest,
  listWorkRelations,
  type PortableSourceEntry,
  type SourceAccessTier,
  type SourceRef,
} from '../studio/work-identity.js';
import {
  mountContentSource,
  previewContentSource,
} from '../studio/content-source-scanner.js';
import {
  buildHandoffPack,
  isTierAllowed,
  readHandoffPack,
  searchKnowledgeBase,
  type KbContradictionPair,
  type KbSearchHit,
} from '../studio/knowledge-base.js';
import {
  proposeEditorialRule,
  validateAttribution,
} from '../studio/creator-handbooks.js';
import {
  deriveWorkFromSource,
  loadWorkEditorState,
  parseMarkdownSections,
} from '../studio/work-editor.js';
import { readLedgerEvents } from '../studio/creator-ledger.js';
import { getApplicableConfirmedLearnings, type LearningCard } from '../analytics/byoa-insights.js';
import { getJobStatus, readJobManifest } from './job-bus.js';

export const BYOA_SCHEMA_VERSION = 1 as const;

export const BYOA_EXIT_CODES = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  INVALID_ARGUMENTS: 2,
  PERMISSION_DENIED: 3,
  VERSION_OR_LOCK_CONFLICT: 4,
  RETRYABLE_ERROR: 5,
  UNKNOWN_OUTCOME: 6,
} as const;

export type ByoaExitCode = (typeof BYOA_EXIT_CODES)[keyof typeof BYOA_EXIT_CODES];

export type ByoaJobState =
  | 'pending_pickup'
  | 'running'
  | 'awaiting_human'
  | 'disconnected'
  | 'awaiting_review'
  | 'unknown_outcome'
  | 'completed'
  | 'failed';

export const BYOA_JOB_STATE_LABELS: Record<ByoaJobState, string> = {
  pending_pickup: '待领取',
  running: '执行中',
  awaiting_human: '待你确认',
  disconnected: '连接中断',
  awaiting_review: '待审阅',
  unknown_outcome: '结果待核对',
  completed: '已完成',
  failed: '已失败',
};

export type HandoffTargetMode = 'offline_file' | 'external_gemini';

export interface ByoaProposalOutput {
  editionId: string;
  channel: string;
  path: string;
  sha256: string;
  bytes: number;
  updatedAt: string;
}

export interface ByoaJobStepCheck {
  id: string;
  label: string;
  status: 'pending' | 'completed' | 'skipped' | 'failed';
  outputPath?: string;
  sha256?: string;
  updatedAt: string;
}

export interface ByoaJobLease {
  ownerId: string;
  pid: number;
  host: string;
  acquiredAt: string;
  lastHeartbeatAt: string;
  expiresAt: string;
  takeoverHistory: Array<{
    fromOwnerId: string;
    toOwnerId: string;
    reason: string;
    at: string;
  }>;
}

export interface ByoaPendingApproval {
  requestId: string;
  actionSummary: string;
  baseRev: string;
  targetAccount?: string;
  scheduledAt?: string;
  planHash: string;
  requestedAt: string;
  approvedAt?: string;
}

export interface ByoaUnknownOutcomeInfo {
  requestId: string;
  operation: string;
  reason: string;
  occurredAt: string;
  remoteCheckRequired: true;
  blindRetryBlocked: true;
  resolvedAt?: string;
  resolution?: 'confirmed_remote' | 'confirmed_not_sent' | 'aborted';
  resolutionNote?: string;
}

export interface EvidenceBriefFactItem {
  claimId: string;
  statement: string;
  sourceRef: SourceRef;
  evidenceLevel: string;
  publicAllowed: boolean;
  verifiedAt: string;
  matchReason: string;
}

export interface EvidenceBriefResult {
  schemaVersion: 1;
  requestId: string;
  workId: string;
  workTitle: string;
  baseRev: string;
  projectId?: string;
  brandId?: string;
  handoffMode: HandoffTargetMode;
  requiredTier: SourceAccessTier;
  readerQuestion: string;
  usableFacts: EvidenceBriefFactItem[];
  internalBackground: EvidenceBriefFactItem[];
  pendingVerification: Array<{ claimId: string; reason: string }>;
  missingAuthorization: Array<{
    sourceId: string;
    label: string;
    actualTier: SourceAccessTier;
    requiredTier: SourceAccessTier;
    reason: string;
  }>;
  contradictions: KbContradictionPair[];
  blockingConflicts: string[];
  confirmedLearnings: LearningCard[];
  canFinalize: boolean;
  packId?: string;
  grantEpochs: Record<string, number>;
  dryRun: boolean;
  planSummary: string;
  generatedAt: string;
}

export interface ChannelAdaptReviewItem {
  claimId: string;
  channel: string;
  sourceRef?: SourceRef;
  changeSummary: string;
  preservedInvariants: string[];
  risks: string[];
}

export interface ChannelAdaptReviewFile {
  schemaVersion: 1;
  jobId: string;
  workId: string;
  baseRev: string;
  projectId?: string;
  brandId?: string;
  requiredTier: SourceAccessTier;
  lockedInvariants: {
    numbers: string[];
    versions: string[];
    dates: string[];
    limitations: string[];
    attribution?: string;
  };
  items: ChannelAdaptReviewItem[];
  missingEvidence: string[];
  missingAuthorization: string[];
  warnings: string[];
  generatedAt: string;
}

export interface ByoaJobInputsFile {
  schemaVersion: 1;
  jobId: string;
  workId: string;
  workTitle: string;
  workKind: string;
  baseRev: string;
  baseHash: string;
  projectId?: string;
  brandId?: string;
  skillId: string;
  handoffMode: HandoffTargetMode;
  requiredTier: SourceAccessTier;
  channels: string[];
  requestId: string;
  createdAt: string;
  host: string;
  instructionText: string;
  targetAccount?: string;
}

export interface ByoaJobSourcesFile {
  schemaVersion: 1;
  packId?: string;
  requiredTier: SourceAccessTier;
  projectId?: string;
  brandId?: string;
  grantEpochs: Record<string, number>;
  sourceRefs: SourceRef[];
  evidenceBrief?: EvidenceBriefResult;
}

export interface ByoaJobChecksFile {
  schemaVersion: 1;
  state: ByoaJobState;
  stateLabel: string;
  lastCompletedStep?: string;
  host: string;
  recoveryCommand: string;
  outputs: ByoaProposalOutput[];
  steps: ByoaJobStepCheck[];
  pendingApproval?: ByoaPendingApproval;
  unknownOutcome?: ByoaUnknownOutcomeInfo;
  acceptedEditions: Array<{
    editionId: string;
    channel: string;
    acceptedAt: string;
    ifMatchRev: string;
    targetPath: string;
    sha256: string;
  }>;
  updatedAt: string;
}

export interface ByoaJobEvent {
  at: string;
  type: string;
  actor: string;
  state: ByoaJobState;
  summary: string;
  details?: Record<string, unknown>;
}

export interface ByoaCliEnvelope<T = unknown> {
  schemaVersion: 1;
  ok: boolean;
  exitCode: ByoaExitCode;
  command?: string;
  httpStatus?: number;
  jobId?: string;
  workId?: string;
  baseRev?: string;
  state?: ByoaJobState;
  stateLabel?: string;
  outputs?: ByoaProposalOutput[];
  warnings: string[];
  next: string[];
  data?: T;
  error?: {
    code: string;
    message: string;
    recoveryCommand?: string;
  };
}

export interface ByoaJobInspection {
  schemaVersion: 1;
  jobId: string;
  jobDir: string;
  legacyCompatible: boolean;
  title: string;
  workId?: string;
  baseRev?: string;
  projectId?: string;
  brandId?: string;
  skillId?: string;
  handoffMode?: HandoffTargetMode;
  requiredTier?: SourceAccessTier;
  state: ByoaJobState;
  stateLabel: string;
  lastCompletedStep?: string;
  recoveryCommand: string;
  outputs: ByoaProposalOutput[];
  steps: ByoaJobStepCheck[];
  lease?: ByoaJobLease | null;
  pendingApproval?: ByoaPendingApproval;
  unknownOutcome?: ByoaUnknownOutcomeInfo;
  grantValid: boolean;
  grantIssues: string[];
  legacyFiles: {
    hasJobJson: boolean;
    hasDraftDeck: boolean;
    hasAssetsDir: boolean;
    hasRendersDir: boolean;
    hasPublishHandoff: boolean;
  };
  eventsCount: number;
  updatedAt: string;
}

export interface EditionDiffResult {
  schemaVersion: 1;
  jobId: string;
  editionId: string;
  channel: string;
  workId: string;
  againstRev: string;
  jobBaseRev: string;
  currentBaseHash: string;
  baseRevMatch: boolean;
  grantValid: boolean;
  grantIssues: string[];
  canAccept: boolean;
  blockReasons: string[];
  proposalPath: string;
  proposalSha256: string;
  addedLines: number;
  removedLines: number;
  unchangedLines: number;
  previewLines: Array<{ kind: 'same' | 'add' | 'remove'; text: string }>;
  review?: ChannelAdaptReviewFile | null;
}

function sha256Text(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

export function shortRevFromHash(hash: string): string {
  return `rev-${hash.slice(0, 12)}`;
}

function makeRequestId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export function resolveRequiredTierForHandoff(mode: HandoffTargetMode): SourceAccessTier {
  // CRITICAL: External services (Gemini / remote API) MUST require external_service.
  // Never substitute local_agent for external services.
  return mode === 'external_gemini' ? 'external_service' : 'local_agent';
}

function jobsRootDir(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), 'jobs');
}

function jobDirForId(workspaceDir: string, jobId: string): string {
  const safe = jobId.replace(/[^a-zA-Z0-9._-]/g, '-');
  return path.join(jobsRootDir(workspaceDir), safe);
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, filePath);
}

async function appendEvent(jobDir: string, event: ByoaJobEvent): Promise<void> {
  const eventsPath = path.join(jobDir, 'events.jsonl');
  await fs.mkdir(jobDir, { recursive: true });
  await fs.appendFile(eventsPath, `${JSON.stringify(event)}\n`, 'utf8');
}

function sanitizePublicPath(rawPath: string): string {
  if (!rawPath) return '';
  if (path.isAbsolute(rawPath)) {
    return path.basename(rawPath);
  }
  return rawPath.replace(/^(\.\.[/\\])+/, '');
}

function sanitizeSourceRef(ref: SourceRef): SourceRef {
  return {
    ...ref,
    relativePath: sanitizePublicPath(ref.relativePath),
  };
}

function extractInvariantsFromText(text: string): {
  numbers: string[];
  versions: string[];
  dates: string[];
  limitations: string[];
} {
  const versions = Array.from(new Set(text.match(/\bv\d+\.\d+(?:\.\d+)?(?:-[a-zA-Z0-9.]+)?\b/g) || [])).slice(0, 12);
  const dates = Array.from(new Set(text.match(/\b20\d{2}-\d{2}-\d{2}\b/g) || [])).slice(0, 12);
  const numbers = Array.from(
    new Set(text.match(/\b\d+(?:\.\d+)?(?:\s?(?:%|ms|s|MB|GB|KB|px|篇|章|条|次|项|字|小时|分钟))?\b/g) || [])
  ).slice(0, 20);
  const limitations: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/(局限|限制|不支持|尚未|仅限|注意|边界|已知问题|limitation|unsupported|caveat)/i.test(trimmed)) {
      limitations.push(trimmed.replace(/^[-*#>\s]+/, '').slice(0, 160));
    }
  }
  return {
    numbers,
    versions,
    dates,
    limitations: Array.from(new Set(limitations)).slice(0, 10),
  };
}

async function validateScopeAndGrants(options: {
  workspaceDir: string;
  projectId?: string;
  brandId?: string;
  requiredTier: SourceAccessTier;
  expectedGrantEpochs?: Record<string, number>;
}): Promise<{
  ok: boolean;
  exitCode: ByoaExitCode;
  httpStatus: number;
  issues: string[];
  eligibleSources: PortableSourceEntry[];
  excludedSources: Array<{
    sourceId: string;
    label: string;
    actualTier: SourceAccessTier;
    requiredTier: SourceAccessTier;
    reason: string;
  }>;
  grantEpochs: Record<string, number>;
}> {
  const manifest = await loadWorkspaceIdentityManifest(options.workspaceDir);
  const activeSources = manifest.sources.filter((s: PortableSourceEntry) => s.status !== 'detached');

  // Enforce strict multi-project and multi-brand isolation
  const distinctProjects = Array.from(
    new Set(activeSources.map((s) => s.projectId).filter((v): v is string => Boolean(v)))
  );
  const distinctBrands = Array.from(
    new Set(activeSources.map((s) => s.brandId).filter((v): v is string => Boolean(v)))
  );
  if (distinctProjects.length > 1 && !options.projectId) {
    return {
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      issues: [
        `当前工作区包含多个项目（${distinctProjects.join('、')}），请明确指定 projectId，禁止跨项目混装资料。`,
      ],
      eligibleSources: [],
      excludedSources: [],
      grantEpochs: {},
    };
  }
  if (distinctBrands.length > 1 && !options.brandId) {
    return {
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      issues: [
        `当前工作区包含多个品牌（${distinctBrands.join('、')}），请明确指定 brandId，禁止跨品牌混装资料。`,
      ],
      eligibleSources: [],
      excludedSources: [],
      grantEpochs: {},
    };
  }

  // Re-verify any previously bound grantEpochs (revocation check -> 410 / exitCode 3)
  if (options.expectedGrantEpochs) {
    const revIssues: string[] = [];
    for (const [sourceId, expectedEpoch] of Object.entries(options.expectedGrantEpochs)) {
      const src = manifest.sources.find((s: PortableSourceEntry) => s.sourceId === sourceId);
      if (!src || src.status === 'detached') {
        revIssues.push(`来源 ${sourceId} 已被移除或撤权，旧交接包与提议已失效。`);
        continue;
      }
      const actualEpoch = src.grantEpoch ?? 1;
      if (actualEpoch !== expectedEpoch) {
        revIssues.push(
          `来源「${src.label}」授权版本已变更（原 epoch=${expectedEpoch}，现 epoch=${actualEpoch}），旧交接包已失效。`
        );
      }
      const tier = src.accessTier || 'local_agent';
      if (!isTierAllowed(tier, options.requiredTier)) {
        revIssues.push(
          `来源「${src.label}」当前授权为 ${tier}，不满足目标所需 ${options.requiredTier} 授权级别。`
        );
      }
    }
    if (revIssues.length > 0) {
      return {
        ok: false,
        exitCode: BYOA_EXIT_CODES.PERMISSION_DENIED,
        httpStatus: 410,
        issues: revIssues,
        eligibleSources: [],
        excludedSources: [],
        grantEpochs: {},
      };
    }
  }

  const scopedSources = activeSources.filter((s) => {
    if (options.projectId && s.projectId && s.projectId !== options.projectId) return false;
    if (options.brandId && s.brandId && s.brandId !== options.brandId) return false;
    return true;
  });

  const eligibleSources: PortableSourceEntry[] = [];
  const excludedSources: Array<{
    sourceId: string;
    label: string;
    actualTier: SourceAccessTier;
    requiredTier: SourceAccessTier;
    reason: string;
  }> = [];
  const grantEpochs: Record<string, number> = {};

  for (const src of scopedSources) {
    const tier: SourceAccessTier = src.accessTier || 'local_agent';
    if (tier === 'index_only' || !isTierAllowed(tier, options.requiredTier)) {
      excludedSources.push({
        sourceId: src.sourceId,
        label: src.label,
        actualTier: tier,
        requiredTier: options.requiredTier,
        reason:
          tier === 'index_only'
            ? '仅索引来源严禁进入交接包或外发'
            : `当前授权为 ${tier}，外部服务必须具备 ${options.requiredTier} 及以上授权（不可用 local_agent 代替）`,
      });
    } else {
      eligibleSources.push(src);
      grantEpochs[src.sourceId] = src.grantEpoch ?? 1;
    }
  }

  return {
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    issues: [],
    eligibleSources,
    excludedSources,
    grantEpochs,
  };
}

export async function buildEvidenceBrief(options: {
  workspaceDir: string;
  workId: string;
  query?: string;
  projectId?: string;
  brandId?: string;
  handoffMode?: HandoffTargetMode;
  dryRun?: boolean;
  limit?: number;
}): Promise<ByoaCliEnvelope<EvidenceBriefResult>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const handoffMode: HandoffTargetMode = options.handoffMode || 'offline_file';
  const requiredTier = resolveRequiredTierForHandoff(handoffMode);
  const requestId = makeRequestId('brief');

  let ed: Awaited<ReturnType<typeof loadWorkEditorState>>;
  try {
    ed = await loadWorkEditorState({ workspaceDir, workId: options.workId });
  } catch (err) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      workId: options.workId,
      warnings: [],
      next: ['work.inspect'],
      error: {
        code: 'WORK_NOT_FOUND',
        message: err instanceof Error ? err.message : `未找到作品 ${options.workId}`,
      },
    };
  }

  const projectId = options.projectId || ed.projectId;
  const brandId = options.brandId || ed.brandId;
  const baseRev = shortRevFromHash(ed.diskHash);

  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId,
    brandId,
    requiredTier,
  });
  if (!grantCheck.ok) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: grantCheck.exitCode,
      httpStatus: grantCheck.httpStatus,
      workId: ed.workId,
      baseRev,
      warnings: grantCheck.issues,
      next: ['source.attach'],
      error: {
        code: grantCheck.exitCode === BYOA_EXIT_CODES.PERMISSION_DENIED ? 'UNAUTHORIZED_SCOPE' : 'SCOPE_REQUIRED',
        message: grantCheck.issues.join('；'),
      },
    };
  }

  // CRITICAL: If the work itself was derived from a mounted source, enforce its current accessTier.
  if (ed.derivedFrom) {
    const manifest = await loadWorkspaceIdentityManifest(workspaceDir);
    const derivedSrc = manifest.sources.find((s) => s.sourceId === ed.derivedFrom?.sourceId);
    const effectiveDerivedTier: SourceAccessTier =
      derivedSrc?.accessTier || ed.derivedFrom.accessTier || 'index_only';
    if (
      derivedSrc?.status === 'detached' ||
      effectiveDerivedTier === 'index_only' ||
      !isTierAllowed(effectiveDerivedTier, requiredTier)
    ) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: BYOA_EXIT_CODES.PERMISSION_DENIED,
        httpStatus: derivedSrc?.status === 'detached' ? 410 : 403,
        workId: ed.workId,
        baseRev,
        warnings: [
          `作品源自来源 ${ed.derivedFrom.sourceId}（当前授权 ${effectiveDerivedTier}），不满足 ${requiredTier} 要求。`,
        ],
        next: ['source.attach'],
        error: {
          code: 'DERIVED_SOURCE_UNAUTHORIZED',
          message:
            handoffMode === 'external_gemini'
              ? `该作品源自 ${effectiveDerivedTier} 授权来源，严禁交给外部服务（Gemini 需要 external_service 或 public_quote，不能用 local_agent 代替）。`
              : `该作品源自 ${effectiveDerivedTier} 授权来源，不满足当前交接授权门槛（${requiredTier}）。`,
        },
      };
    }
  }

  // CRITICAL: External service (Gemini) MUST have external_service / public_quote authorization;
  // never silently substitute local_agent.
  if (
    handoffMode === 'external_gemini' &&
    grantCheck.eligibleSources.length === 0 &&
    grantCheck.excludedSources.length > 0
  ) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.PERMISSION_DENIED,
      httpStatus: 403,
      workId: ed.workId,
      baseRev,
      warnings: grantCheck.excludedSources.map((s) => `${s.label}: ${s.reason}`),
      next: ['source.attach'],
      error: {
        code: 'EXTERNAL_SERVICE_TIER_REQUIRED',
        message:
          '交给 Gemini（外部服务）需要至少一个 external_service 或 public_quote 授权来源，当前范围内仅有较低级别授权（不能用 local_agent 代替）。',
      },
    };
  }

  const queryText = (options.query || ed.title || '').trim();
  const kbRes = await searchKnowledgeBase({
    workspaceDir,
    query: queryText,
    requiredTier,
    projectId,
    brandId,
    limit: options.limit ?? 8,
  });

  const usableFacts: EvidenceBriefFactItem[] = [];
  const internalBackground: EvidenceBriefFactItem[] = [];
  const pendingVerification: Array<{ claimId: string; reason: string }> = [];

  kbRes.hits.forEach((hit: KbSearchHit, idx: number) => {
    const claimId = `C${idx + 1}`;
    const item: EvidenceBriefFactItem = {
      claimId,
      statement: hit.chunk.text.replace(/\s+/g, ' ').trim().slice(0, 260),
      sourceRef: sanitizeSourceRef(hit.sourceRef),
      evidenceLevel: 'verified_source',
      publicAllowed: hit.sourceRef.accessTier === 'public_quote',
      verifiedAt: hit.sourceRef.capturedAt || new Date().toISOString(),
      matchReason: hit.hitReasons.join('；') || '关键词命中',
    };
    if (hit.sourceRef.accessTier === 'public_quote' || handoffMode === 'offline_file') {
      usableFacts.push(item);
    } else {
      internalBackground.push(item);
    }
  });

  if (kbRes.missingEvidence) {
    const reason =
      kbRes.evidenceGaps.join('；') || '当前范围内未检索到足够的一手证据片段，需补充核实来源。';
    pendingVerification.push({
      claimId: `GAP-${pendingVerification.length + 1}`,
      reason,
    });
  }

  const blockingConflicts: string[] = [];
  for (const c of kbRes.contradictions) {
    blockingConflicts.push(`材料冲突（${c.topic}）：${c.reason}`);
  }

  if (brandId) {
    const attrCheck = await validateAttribution(workspaceDir, {
      brandId,
      attributionMode: ed.attributionMode || 'personal',
      text: ed.content,
    });
    for (const issue of attrCheck.issues) {
      if (issue.severity === 'error' && issue.code !== 'brand_not_found') {
        blockingConflicts.push(issue.message);
      }
    }
  }

  let packId: string | undefined;
  if (!options.dryRun && grantCheck.eligibleSources.length > 0 && kbRes.hits.length > 0) {
    const pack = await buildHandoffPack({
      workspaceDir,
      query: queryText,
      requiredTier,
      projectId,
      brandId,
      targetRecipient: handoffMode === 'external_gemini' ? 'gemini-external' : 'offline-file-handoff',
      allowedPurpose: `BYOA E 证据简报 (${ed.title})`,
      maxSnippets: options.limit ?? 8,
    });
    packId = pack.packId;
  }

  const confirmedLearnings = await getApplicableConfirmedLearnings({
    workspaceDir,
    brandId,
    projectId,
  });

  const brief: EvidenceBriefResult = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    requestId,
    workId: ed.workId,
    workTitle: ed.title,
    baseRev,
    projectId,
    brandId,
    handoffMode,
    requiredTier,
    readerQuestion: `读者想确认「${ed.title}」中的核心事实、版本边界与可复现结论`,
    usableFacts,
    internalBackground,
    pendingVerification,
    missingAuthorization: grantCheck.excludedSources,
    contradictions: kbRes.contradictions,
    blockingConflicts,
    confirmedLearnings,
    canFinalize: blockingConflicts.length === 0,
    packId,
    grantEpochs: grantCheck.grantEpochs,
    dryRun: Boolean(options.dryRun),
    planSummary: options.dryRun
      ? `预演打包：检索 ${kbRes.hits.length} 条获准证据（授权门槛 ${requiredTier}），关联 ${confirmedLearnings.length} 条已确认复用经验，未写入任何文件。`
      : `已生成证据简报：${usableFacts.length} 条可用事实、${internalBackground.length} 条内部背景、${confirmedLearnings.length} 条已确认复用经验、${grantCheck.excludedSources.length} 个因授权不足被排除来源。`,
    generatedAt: new Date().toISOString(),
  };

  const warnings: string[] = [];
  if (blockingConflicts.length > 0) {
    warnings.push(...blockingConflicts);
  }
  if (grantCheck.excludedSources.length > 0) {
    warnings.push(`已按授权边界排除 ${grantCheck.excludedSources.length} 个权限不足来源`);
  }

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    workId: ed.workId,
    baseRev,
    warnings,
    next: brief.canFinalize ? ['job.handoff'] : ['knowledge.search'],
    data: brief,
  };
}

export async function createHandoffJob(options: {
  workspaceDir: string;
  workId: string;
  baseRev?: string;
  skillId?: string;
  handoffMode?: HandoffTargetMode;
  channels?: string[];
  projectId?: string;
  brandId?: string;
  targetAccount?: string;
  dryRun?: boolean;
  jobId?: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const handoffMode: HandoffTargetMode = options.handoffMode || 'offline_file';
  const requiredTier = resolveRequiredTierForHandoff(handoffMode);
  const skillId = options.skillId || 'aimake-channel-adapt';
  const channels = (options.channels && options.channels.length > 0 ? options.channels : ['wechat', 'xhs']).map((c) =>
    c.trim().toLowerCase()
  );

  let ed: Awaited<ReturnType<typeof loadWorkEditorState>>;
  try {
    ed = await loadWorkEditorState({ workspaceDir, workId: options.workId });
  } catch (err) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      workId: options.workId,
      warnings: [],
      next: ['work.inspect'],
      error: {
        code: 'WORK_NOT_FOUND',
        message: err instanceof Error ? err.message : `未找到作品 ${options.workId}`,
      },
    };
  }

  const currentRev = shortRevFromHash(ed.diskHash);
  if (options.baseRev && options.baseRev !== currentRev && options.baseRev !== ed.diskHash) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      workId: ed.workId,
      baseRev: currentRev,
      warnings: [],
      next: ['work.inspect'],
      error: {
        code: 'VERSION_CONFLICT',
        message: `原稿版本已变更（请求 ${options.baseRev}，当前 ${currentRev}），请刷新后再创建交接任务。`,
      },
    };
  }

  const briefRes = await buildEvidenceBrief({
    workspaceDir,
    workId: ed.workId,
    projectId: options.projectId || ed.projectId,
    brandId: options.brandId || ed.brandId,
    handoffMode,
    dryRun: options.dryRun,
  });

  if (!briefRes.ok || !briefRes.data) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: briefRes.exitCode,
      httpStatus: briefRes.httpStatus,
      workId: ed.workId,
      baseRev: currentRev,
      warnings: briefRes.warnings,
      next: briefRes.next,
      error: briefRes.error,
    };
  }

  const brief = briefRes.data;
  const now = new Date().toISOString();
  const jobId =
    options.jobId ||
    `byoa-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex')}`;
  const jobDir = jobDirForId(workspaceDir, jobId);
  const recoveryCommand = `aimake job resume ${jobId} --workspace "${workspaceDir}" --check-existing --json`;

  const steps: ByoaJobStepCheck[] = [
    {
      id: 'evidence-brief',
      label: '整理获准证据简报',
      status: 'completed',
      outputPath: 'out/brief.json',
      sha256: sha256Text(JSON.stringify(brief)),
      updatedAt: now,
    },
    ...channels.map((ch) => ({
      id: `adapt-${ch}`,
      label: `生成 ${ch} 渠道待审稿`,
      status: 'pending' as const,
      updatedAt: now,
    })),
    {
      id: 'review-report',
      label: '生成差异与风险审校清单',
      status: 'pending',
      updatedAt: now,
    },
  ];

  const instructionLines = [
    `# Aimake BYOA 交接任务（${handoffMode === 'external_gemini' ? 'Gemini 外部交接' : '离线文件交接'}）`,
    `- 作品：${ed.title}（版本 ${currentRev}）`,
    `- 技能：${skillId}`,
    `- 授权门槛：${requiredTier}（严禁越权读取或修改只读原件）`,
    `- 范围：项目=${brief.projectId || '默认'} / 品牌=${brief.brandId || '中性'}`,
    `- 目标渠道：${channels.join(', ')}`,
    `- 输出目录：jobs/${jobId}/out/（仅写入待审提议区，原件只读）`,
    `- 恢复命令：${recoveryCommand}`,
  ];
  const instructionText = instructionLines.join('\n');

  if (options.dryRun) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: true,
      exitCode: BYOA_EXIT_CODES.SUCCESS,
      httpStatus: 200,
      jobId,
      workId: ed.workId,
      baseRev: currentRev,
      state: 'pending_pickup',
      stateLabel: BYOA_JOB_STATE_LABELS.pending_pickup,
      outputs: [],
      warnings: briefRes.warnings,
      next: ['job.handoff'],
      data: {
        schemaVersion: BYOA_SCHEMA_VERSION,
        jobId,
        jobDir,
        legacyCompatible: false,
        title: `${ed.title} · ${skillId}`,
        workId: ed.workId,
        baseRev: currentRev,
        projectId: brief.projectId,
        brandId: brief.brandId,
        skillId,
        handoffMode,
        requiredTier,
        state: 'pending_pickup',
        stateLabel: BYOA_JOB_STATE_LABELS.pending_pickup,
        lastCompletedStep: 'evidence-brief',
        recoveryCommand,
        outputs: [],
        steps,
        lease: null,
        grantValid: true,
        grantIssues: [],
        legacyFiles: {
          hasJobJson: false,
          hasDraftDeck: false,
          hasAssetsDir: false,
          hasRendersDir: false,
          hasPublishHandoff: false,
        },
        eventsCount: 0,
        updatedAt: now,
      },
    };
  }

  await fs.mkdir(path.join(jobDir, 'out'), { recursive: true });

  const inputsFile: ByoaJobInputsFile = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    jobId,
    workId: ed.workId,
    workTitle: ed.title,
    workKind: ed.kind,
    baseRev: currentRev,
    baseHash: ed.diskHash,
    projectId: brief.projectId,
    brandId: brief.brandId,
    skillId,
    handoffMode,
    requiredTier,
    channels,
    requestId: brief.requestId,
    createdAt: now,
    host: os.hostname(),
    instructionText,
    targetAccount: options.targetAccount,
  };

  const sourcesFile: ByoaJobSourcesFile = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    packId: brief.packId,
    requiredTier,
    projectId: brief.projectId,
    brandId: brief.brandId,
    grantEpochs: brief.grantEpochs,
    sourceRefs: [...brief.usableFacts, ...brief.internalBackground].map((f) => f.sourceRef),
    evidenceBrief: brief,
  };

  const briefJsonStr = `${JSON.stringify(brief, null, 2)}\n`;
  await fs.writeFile(path.join(jobDir, 'out', 'brief.json'), briefJsonStr, 'utf8');
  steps[0].sha256 = sha256Text(briefJsonStr);

  // IMPORTANT: Always start in pending_pickup (待领取). NEVER fake running or heartbeat.
  const checksFile: ByoaJobChecksFile = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    state: 'pending_pickup',
    stateLabel: BYOA_JOB_STATE_LABELS.pending_pickup,
    lastCompletedStep: 'evidence-brief',
    host: os.hostname(),
    recoveryCommand,
    outputs: [],
    steps,
    acceptedEditions: [],
    updatedAt: now,
  };

  await writeJsonAtomic(path.join(jobDir, 'inputs.json'), inputsFile);
  await writeJsonAtomic(path.join(jobDir, 'sources.json'), sourcesFile);
  await writeJsonAtomic(path.join(jobDir, 'checks.json'), checksFile);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.created',
    actor: 'aimake-studio',
    state: 'pending_pickup',
    summary: `已创建${handoffMode === 'external_gemini' ? ' Gemini 交接' : '离线文件交接'}任务（待领取）`,
    details: { workId: ed.workId, baseRev: currentRev, requiredTier, channels },
  });

  const inspected = await inspectByoaJob({ workspaceDir, jobId });
  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId,
    workId: ed.workId,
    baseRev: currentRev,
    state: 'pending_pickup',
    stateLabel: BYOA_JOB_STATE_LABELS.pending_pickup,
    outputs: [],
    warnings: briefRes.warnings,
    next: ['job.heartbeat', 'job.resume'],
    data: inspected.data,
  };
}

export async function recordInstructionCopied(options: {
  workspaceDir: string;
  jobId: string;
  actor?: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(jobDir, 'checks.json'));
  if (!checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }
  // Copying instructions MUST keep state as pending_pickup (never fake running)
  await appendEvent(jobDir, {
    at: new Date().toISOString(),
    type: 'job.instruction_copied',
    actor: options.actor || 'creator',
    state: checks.state,
    summary: '已复制交接指令，等待外部助手实际领取并回传心跳',
  });
  return inspectByoaJob({ workspaceDir, jobId: options.jobId });
}

export async function claimJobLease(options: {
  workspaceDir: string;
  jobId: string;
  ownerId: string;
  pid?: number;
  host?: string;
  ttlMs?: number;
  takeoverReason?: string;
}): Promise<ByoaCliEnvelope<ByoaJobLease>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checksPath = path.join(jobDir, 'checks.json');
  const leasePath = path.join(jobDir, 'lease.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const ttlMs = options.ttlMs ?? 5 * 60 * 1000;
  const existing = await readJsonSafe<ByoaJobLease>(leasePath);

  if (existing && existing.ownerId !== options.ownerId) {
    const expiresMs = Date.parse(existing.expiresAt);
    const isExpired = Number.isFinite(expiresMs) && expiresMs <= nowMs;
    if (!isExpired) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
        httpStatus: 409,
        jobId: options.jobId,
        state: checks.state,
        stateLabel: BYOA_JOB_STATE_LABELS[checks.state],
        warnings: [],
        next: ['job.resume'],
        error: {
          code: 'LEASE_CONFLICT',
          message: `任务正由 ${existing.ownerId}（主机 ${existing.host}）持有有效租约至 ${existing.expiresAt}，禁止重复领取。`,
          recoveryCommand: checks.recoveryCommand,
        },
      };
    }
    if (!options.takeoverReason) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
        httpStatus: 409,
        jobId: options.jobId,
        state: checks.state,
        stateLabel: BYOA_JOB_STATE_LABELS[checks.state],
        warnings: [],
        next: ['job.resume'],
        error: {
          code: 'EXPIRED_LEASE_NEEDS_TAKEOVER_REASON',
          message: `旧租约（${existing.ownerId}）已过期，请审查状态后提供 takeoverReason 显式接管。`,
          recoveryCommand: checks.recoveryCommand,
        },
      };
    }
  }

  const takeoverHistory = existing?.takeoverHistory ? [...existing.takeoverHistory] : [];
  if (existing && existing.ownerId !== options.ownerId && options.takeoverReason) {
    takeoverHistory.push({
      fromOwnerId: existing.ownerId,
      toOwnerId: options.ownerId,
      reason: options.takeoverReason,
      at: nowIso,
    });
  }

  const lease: ByoaJobLease = {
    ownerId: options.ownerId,
    pid: options.pid ?? process.pid,
    host: options.host || os.hostname(),
    acquiredAt: existing && existing.ownerId === options.ownerId ? existing.acquiredAt : nowIso,
    lastHeartbeatAt: nowIso,
    expiresAt: new Date(nowMs + ttlMs).toISOString(),
    takeoverHistory,
  };

  await writeJsonAtomic(leasePath, lease);
  await appendEvent(jobDir, {
    at: nowIso,
    type: takeoverHistory.length > (existing?.takeoverHistory.length ?? 0) ? 'job.lease_takeover' : 'job.claimed',
    actor: options.ownerId,
    state: checks.state,
    summary: `执行器 ${options.ownerId} 已获取租约`,
    details: { pid: lease.pid, host: lease.host, expiresAt: lease.expiresAt },
  });

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: options.jobId,
    state: checks.state,
    stateLabel: BYOA_JOB_STATE_LABELS[checks.state],
    warnings: [],
    next: ['job.heartbeat'],
    data: lease,
  };
}

export async function recordJobHeartbeat(options: {
  workspaceDir: string;
  jobId: string;
  ownerId: string;
  pid?: number;
  host?: string;
  stepId?: string;
  ttlMs?: number;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checksPath = path.join(jobDir, 'checks.json');
  const leasePath = path.join(jobDir, 'lease.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }

  let lease = await readJsonSafe<ByoaJobLease>(leasePath);
  if (!lease) {
    const claimRes = await claimJobLease({
      workspaceDir,
      jobId: options.jobId,
      ownerId: options.ownerId,
      pid: options.pid,
      host: options.host,
      ttlMs: options.ttlMs,
    });
    if (!claimRes.ok || !claimRes.data) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: claimRes.exitCode,
        httpStatus: claimRes.httpStatus,
        jobId: options.jobId,
        warnings: claimRes.warnings,
        next: claimRes.next,
        error: claimRes.error,
      };
    }
    lease = claimRes.data;
  } else if (lease.ownerId !== options.ownerId) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: options.jobId,
      state: checks.state,
      stateLabel: BYOA_JOB_STATE_LABELS[checks.state],
      warnings: [],
      next: ['job.resume'],
      error: {
        code: 'LEASE_OWNER_MISMATCH',
        message: `心跳被拒绝：当前租约属于 ${lease.ownerId}，而非 ${options.ownerId}。`,
      },
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  lease.lastHeartbeatAt = nowIso;
  lease.expiresAt = new Date(nowMs + (options.ttlMs ?? 5 * 60 * 1000)).toISOString();
  lease.pid = options.pid ?? lease.pid;
  lease.host = options.host || lease.host;

  checks.state = 'running';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.running;
  checks.host = lease.host;
  checks.updatedAt = nowIso;

  await writeJsonAtomic(leasePath, lease);
  await writeJsonAtomic(checksPath, checks);
  await appendEvent(jobDir, {
    at: nowIso,
    type: 'job.heartbeat',
    actor: options.ownerId,
    state: 'running',
    summary: `收到执行器 ${options.ownerId} 心跳${options.stepId ? `（步骤 ${options.stepId}）` : ''}`,
    details: { pid: lease.pid, host: lease.host, stepId: options.stepId },
  });

  return inspectByoaJob({ workspaceDir, jobId: options.jobId });
}

export async function runChannelAdaptProposal(options: {
  workspaceDir: string;
  jobId: string;
  ownerId: string;
  channels?: string[];
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(jobDir, 'sources.json'));
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(jobDir, 'checks.json'));
  if (!inputs || !sources || !checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }

  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    expectedGrantEpochs: sources.grantEpochs,
  });
  if (!grantCheck.ok) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: grantCheck.exitCode,
      httpStatus: grantCheck.httpStatus,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      state: checks.state,
      warnings: grantCheck.issues,
      next: [],
      error: {
        code: 'SOURCE_REVOKED_OR_UNAUTHORIZED',
        message: grantCheck.issues.join('；'),
      },
    };
  }

  const hb = await recordJobHeartbeat({
    workspaceDir,
    jobId: inputs.jobId,
    ownerId: options.ownerId,
    stepId: 'channel-adapt',
  });
  if (!hb.ok) {
    return hb;
  }

  const ed = await loadWorkEditorState({ workspaceDir, workId: inputs.workId });
  const invariants = extractInvariantsFromText(ed.content);
  const sections = parseMarkdownSections(ed.content);
  const targetChannels = options.channels && options.channels.length > 0 ? options.channels : inputs.channels;
  const now = new Date().toISOString();

  const reviewItems: ChannelAdaptReviewItem[] = [];
  const outputs: ByoaProposalOutput[] = [...checks.outputs];

  for (const ch of targetChannels) {
    const stepId = `adapt-${ch}`;
    const existingStep = checks.steps.find((s) => s.id === stepId);
    const outRelPath = `out/${ch}.md`;
    const outAbsPath = path.join(jobDir, outRelPath);

    if (existingStep?.status === 'completed' && existingStep.sha256 && fsSync.existsSync(outAbsPath)) {
      const existingContent = await fs.readFile(outAbsPath, 'utf8');
      if (sha256Text(existingContent) === existingStep.sha256) {
        continue;
      }
    }

    const bodyParagraphs = sections.paragraphs
      .filter((p) => p.kind !== 'frontmatter')
      .map((p) => p.rawText.trim())
      .filter(Boolean);
    const firstEvidence = sources.evidenceBrief?.usableFacts[0];
    const sourceLine = firstEvidence
      ? `出处：${firstEvidence.sourceRef.relativePath}（${firstEvidence.claimId}）`
      : '出处：基于当前工作区衍生原稿（待补充一手引用）';

    let channelMarkdown = '';
    if (ch === 'wechat') {
      channelMarkdown = [
        `# ${ed.title}`,
        '',
        `> 摘要：基于版本 ${inputs.baseRev} 的公众号待审改编稿，保留核心数字、版本与已知限制。`,
        '',
        ...bodyParagraphs.map((p) => `${p}\n`),
        invariants.limitations.length > 0 ? `### 已知边界与限制\n${invariants.limitations.map((l) => `- ${l}`).join('\n')}\n` : '',
        `_${sourceLine} · 署名/品牌：${inputs.brandId || '中性默认'}_`,
        '',
      ]
        .filter((s) => s !== '')
        .join('\n');
    } else if (ch === 'xhs') {
      const slides = bodyParagraphs.slice(0, 6);
      channelMarkdown = [
        `# 封面：${ed.title}`,
        '',
        ...slides.map((p, idx) => `## 第 ${idx + 1} 页\n${p}\n`),
        invariants.limitations.length > 0 ? `## 实测边界提醒\n${invariants.limitations.map((l) => `- ${l}`).join('\n')}\n` : '',
        `## 标签与出处`,
        `#创作者工作流 #${inputs.projectId || '内容创作'}`,
        sourceLine,
        '',
      ]
        .filter((s) => s !== '')
        .join('\n');
    } else {
      channelMarkdown = [
        `# ${ed.title}（${ch} 待审版）`,
        '',
        ...bodyParagraphs.map((p) => `${p}\n`),
        sourceLine,
        '',
      ].join('\n');
    }

    await fs.writeFile(outAbsPath, channelMarkdown, 'utf8');
    const digest = sha256Text(channelMarkdown);
    const editionId = `ed-${inputs.jobId}-${ch}`;
    const outItem: ByoaProposalOutput = {
      editionId,
      channel: ch,
      path: outRelPath,
      sha256: digest,
      bytes: Buffer.byteLength(channelMarkdown, 'utf8'),
      updatedAt: now,
    };
    const existingIdx = outputs.findIndex((o) => o.channel === ch);
    if (existingIdx >= 0) outputs[existingIdx] = outItem;
    else outputs.push(outItem);

    if (existingStep) {
      existingStep.status = 'completed';
      existingStep.outputPath = outRelPath;
      existingStep.sha256 = digest;
      existingStep.updatedAt = now;
    } else {
      checks.steps.push({
        id: stepId,
        label: `生成 ${ch} 渠道待审稿`,
        status: 'completed',
        outputPath: outRelPath,
        sha256: digest,
        updatedAt: now,
      });
    }
    checks.lastCompletedStep = stepId;

    reviewItems.push({
      claimId: firstEvidence?.claimId || 'WORK-ORIGIN',
      channel: ch,
      sourceRef: firstEvidence?.sourceRef,
      changeSummary: `已按 ${ch} 结构改编，保留 ${invariants.numbers.length} 处数字、${invariants.versions.length} 个版本号与 ${invariants.limitations.length} 条限制`,
      preservedInvariants: [...invariants.versions, ...invariants.dates, ...invariants.numbers.slice(0, 5)],
      risks:
        sources.evidenceBrief && sources.evidenceBrief.blockingConflicts.length > 0
          ? sources.evidenceBrief.blockingConflicts
          : [],
    });

    await appendEvent(jobDir, {
      at: now,
      type: 'step.completed',
      actor: options.ownerId,
      state: 'running',
      summary: `已完成 ${ch} 渠道待审稿（写入提议区 ${outRelPath}）`,
      details: { stepId, editionId, sha256: digest },
    });
  }

  const reviewFile: ChannelAdaptReviewFile = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    jobId: inputs.jobId,
    workId: inputs.workId,
    baseRev: inputs.baseRev,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    lockedInvariants: {
      ...invariants,
      attribution: inputs.brandId,
    },
    items: reviewItems,
    missingEvidence: (sources.evidenceBrief?.pendingVerification || []).map((p) => p.reason),
    missingAuthorization: (sources.evidenceBrief?.missingAuthorization || []).map((m) => `${m.label}: ${m.reason}`),
    warnings: sources.evidenceBrief?.blockingConflicts || [],
    generatedAt: now,
  };

  const reviewJson = `${JSON.stringify(reviewFile, null, 2)}\n`;
  await fs.writeFile(path.join(jobDir, 'out', 'review.json'), reviewJson, 'utf8');
  const reviewStep = checks.steps.find((s) => s.id === 'review-report');
  if (reviewStep) {
    reviewStep.status = 'completed';
    reviewStep.outputPath = 'out/review.json';
    reviewStep.sha256 = sha256Text(reviewJson);
    reviewStep.updatedAt = now;
  }

  checks.outputs = outputs;
  checks.lastCompletedStep = 'review-report';
  checks.state = 'awaiting_review';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.awaiting_review;
  checks.updatedAt = now;

  await writeJsonAtomic(path.join(jobDir, 'checks.json'), checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'proposal.submitted',
    actor: options.ownerId,
    state: 'awaiting_review',
    summary: `已提交 ${outputs.length} 份待审渠道稿至提议区，等待审阅与版本校验采纳`,
  });

  return inspectByoaJob({ workspaceDir, jobId: inputs.jobId });
}

export async function submitExternalProposal(options: {
  workspaceDir: string;
  jobId: string;
  channel: string;
  content: string;
  actor: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(jobDir, 'sources.json'));
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(jobDir, 'checks.json'));
  if (!inputs || !sources || !checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }

  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    expectedGrantEpochs: sources.grantEpochs,
  });
  if (!grantCheck.ok) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: grantCheck.exitCode,
      httpStatus: grantCheck.httpStatus,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: grantCheck.issues,
      next: [],
      error: { code: 'SOURCE_REVOKED_OR_UNAUTHORIZED', message: grantCheck.issues.join('；') },
    };
  }

  const ch = String(options.channel || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(ch)) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [],
      next: [],
      error: { code: 'INVALID_CHANNEL', message: `非法的渠道标识：${options.channel}` },
    };
  }
  const allowedChannels = Array.isArray(inputs.channels)
    ? inputs.channels.map((x) => String(x).trim().toLowerCase()).filter(Boolean)
    : [];
  if (allowedChannels.length > 0 && !allowedChannels.includes(ch)) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [],
      next: [],
      error: { code: 'CHANNEL_NOT_SELECTED', message: `渠道 ${ch} 不在任务已选渠道列表中（允许：${allowedChannels.join(', ')}）` },
    };
  }

  // Re-verify source work baseHash/baseRev before accepting external proposal
  const ed = await loadWorkEditorState({ workspaceDir, workId: inputs.workId }).catch(() => null);
  if (!ed) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [],
      next: [],
      error: { code: 'WORK_NOT_FOUND', message: `未找到关联作品 ${inputs.workId}` },
    };
  }
  if (ed.diskHash !== inputs.baseHash) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [`原稿版本已变更（任务基准 ${inputs.baseRev}，当前 ${shortRevFromHash(ed.diskHash)}）`],
      next: ['job.handoff'],
      error: { code: 'BASE_VERSION_CONFLICT', message: '原稿版本已变化，请基于最新版本重新发起交接后再提交提议。' },
    };
  }

  const prevOut = checks.outputs.find((o) => o.channel === ch);
  const alreadyAccepted = Array.isArray(checks.acceptedEditions)
    ? checks.acceptedEditions.some(
        (item) =>
          String(item.channel || '').trim().toLowerCase() === ch ||
          Boolean(prevOut && item.editionId === prevOut.editionId),
      )
    : false;
  if (
    alreadyAccepted ||
    Boolean(
      prevOut &&
        ((prevOut as { acceptedAt?: string; status?: string }).acceptedAt ||
          (prevOut as { status?: string }).status === 'accepted'),
    )
  ) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [],
      next: [],
      error: { code: 'EDITION_ALREADY_ACCEPTED', message: `渠道 ${ch} 待审稿已采纳，禁止外部提议覆盖。` },
    };
  }

  const outDir = path.join(jobDir, 'out');
  await fs.mkdir(outDir, { recursive: true });
  const outRelPath = `out/${ch}.md`;
  const outAbsPath = path.resolve(jobDir, outRelPath);
  const relCheck = path.relative(outDir, outAbsPath);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: [],
      next: [],
      error: { code: 'OUTPUT_PATH_ESCAPED', message: `提议输出路径超出 job/out 目录边界：${outRelPath}` },
    };
  }
  const realOutDir = await fs.realpath(outDir);
  if (fsSync.existsSync(outAbsPath)) {
    const realTarget = await fs.realpath(outAbsPath);
    const realRel = path.relative(realOutDir, realTarget);
    if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
        httpStatus: 400,
        jobId: inputs.jobId,
        workId: inputs.workId,
        baseRev: inputs.baseRev,
        warnings: [],
        next: [],
        error: { code: 'OUTPUT_SYMLINK_ESCAPED', message: '检测到目标文件通过符号链接越出 job/out，已拒绝写入。' },
      };
    }
  }
  await fs.writeFile(outAbsPath, options.content, 'utf8');
  const digest = sha256Text(options.content);
  const now = new Date().toISOString();
  const editionId = `ed-${inputs.jobId}-${ch}`;

  const outItem: ByoaProposalOutput = {
    editionId,
    channel: ch,
    path: outRelPath,
    sha256: digest,
    bytes: Buffer.byteLength(options.content, 'utf8'),
    updatedAt: now,
  };
  const existingIdx = checks.outputs.findIndex((o) => o.channel === ch);
  if (existingIdx >= 0) checks.outputs[existingIdx] = outItem;
  else checks.outputs.push(outItem);

  const stepId = `adapt-${ch}`;
  const step = checks.steps.find((s) => s.id === stepId);
  if (step) {
    step.status = 'completed';
    step.outputPath = outRelPath;
    step.sha256 = digest;
    step.updatedAt = now;
  } else {
    checks.steps.push({
      id: stepId,
      label: `接收 ${ch} 渠道待审稿`,
      status: 'completed',
      outputPath: outRelPath,
      sha256: digest,
      updatedAt: now,
    });
  }

  checks.lastCompletedStep = stepId;
  checks.state = 'awaiting_review';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.awaiting_review;
  checks.updatedAt = now;
  await writeJsonAtomic(path.join(jobDir, 'checks.json'), checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'proposal.submitted',
    actor: options.actor,
    state: 'awaiting_review',
    summary: `收到 ${options.actor} 提交的 ${ch} 待审稿（${outRelPath}）`,
    details: { editionId, sha256: digest },
  });

  return inspectByoaJob({ workspaceDir, jobId: inputs.jobId });
}

export async function markJobDisconnected(options: {
  workspaceDir: string;
  jobId: string;
  reason: string;
  actor?: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checksPath = path.join(jobDir, 'checks.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }
  const now = new Date().toISOString();
  checks.state = 'disconnected';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.disconnected;
  checks.updatedAt = now;
  await writeJsonAtomic(checksPath, checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.disconnected',
    actor: options.actor || 'system',
    state: 'disconnected',
    summary: `任务连接中断：${options.reason}`,
    details: {
      lastCompletedStep: checks.lastCompletedStep,
      partialOutputs: checks.outputs.map((o) => ({ path: o.path, sha256: o.sha256 })),
      recoveryCommand: checks.recoveryCommand,
    },
  });
  return inspectByoaJob({ workspaceDir, jobId: options.jobId });
}

export async function markJobAwaitingHuman(options: {
  workspaceDir: string;
  jobId: string;
  actionSummary: string;
  targetAccount?: string;
  scheduledAt?: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(jobDir, 'inputs.json'));
  const checksPath = path.join(jobDir, 'checks.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!inputs || !checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }
  const now = new Date().toISOString();
  const planHash = sha256Text(
    JSON.stringify({
      baseRev: inputs.baseRev,
      targetAccount: options.targetAccount || inputs.targetAccount || '',
      scheduledAt: options.scheduledAt || '',
      actionSummary: options.actionSummary,
    })
  );
  checks.pendingApproval = {
    requestId: makeRequestId('approve'),
    actionSummary: options.actionSummary,
    baseRev: inputs.baseRev,
    targetAccount: options.targetAccount || inputs.targetAccount,
    scheduledAt: options.scheduledAt,
    planHash,
    requestedAt: now,
  };
  checks.state = 'awaiting_human';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.awaiting_human;
  checks.updatedAt = now;
  await writeJsonAtomic(checksPath, checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.awaiting_human',
    actor: 'system',
    state: 'awaiting_human',
    summary: `等待人工审批：${options.actionSummary}`,
    details: { planHash, targetAccount: checks.pendingApproval.targetAccount },
  });
  return inspectByoaJob({ workspaceDir, jobId: options.jobId });
}

export async function markJobUnknownOutcome(options: {
  workspaceDir: string;
  jobId: string;
  operation: string;
  reason: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checksPath = path.join(jobDir, 'checks.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }
  const now = new Date().toISOString();
  checks.unknownOutcome = {
    requestId: makeRequestId('unknown'),
    operation: options.operation,
    reason: options.reason,
    occurredAt: now,
    remoteCheckRequired: true,
    blindRetryBlocked: true,
  };
  checks.state = 'unknown_outcome';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.unknown_outcome;
  checks.updatedAt = now;
  await writeJsonAtomic(checksPath, checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.unknown_outcome',
    actor: 'system',
    state: 'unknown_outcome',
    summary: `发送或上传后断网，结果未知（禁止盲重试）：${options.reason}`,
    details: { operation: options.operation },
  });
  const inspected = await inspectByoaJob({ workspaceDir, jobId: options.jobId });
  return {
    ...inspected,
    exitCode: BYOA_EXIT_CODES.UNKNOWN_OUTCOME,
    warnings: ['结果未知：请先核对远端状态后再决定恢复或终止，禁止盲重试。'],
  };
}

export async function resolveUnknownOutcome(options: {
  workspaceDir: string;
  jobId: string;
  resolution: 'confirmed_remote' | 'confirmed_not_sent' | 'aborted';
  note: string;
  actor?: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const checksPath = path.join(jobDir, 'checks.json');
  const checks = await readJsonSafe<ByoaJobChecksFile>(checksPath);
  if (!checks || !checks.unknownOutcome) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'NOT_UNKNOWN_OUTCOME', message: '该任务不处于结果未知状态。' },
    };
  }
  const now = new Date().toISOString();
  checks.unknownOutcome.resolvedAt = now;
  checks.unknownOutcome.resolution = options.resolution;
  checks.unknownOutcome.resolutionNote = options.note;

  if (options.resolution === 'confirmed_remote') {
    checks.state = 'completed';
  } else if (options.resolution === 'confirmed_not_sent') {
    checks.state = 'disconnected';
  } else {
    checks.state = 'failed';
  }
  checks.stateLabel = BYOA_JOB_STATE_LABELS[checks.state];
  checks.updatedAt = now;

  await writeJsonAtomic(checksPath, checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.unknown_outcome_resolved',
    actor: options.actor || 'creator',
    state: checks.state,
    summary: `已核对远端结果（${options.resolution}）：${options.note}`,
  });
  return inspectByoaJob({ workspaceDir, jobId: options.jobId });
}

export async function resumeByoaJob(options: {
  workspaceDir: string;
  jobId: string;
  checkExisting?: boolean;
  ownerId?: string;
  takeoverReason?: string;
}): Promise<
  ByoaCliEnvelope<{
    job: ByoaJobInspection;
    skippedSteps: string[];
    remainingSteps: string[];
    preservedOutputs: ByoaProposalOutput[];
  }>
> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(jobDir, 'sources.json'));
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(jobDir, 'checks.json'));
  if (!inputs || !sources || !checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务 ${options.jobId}` },
    };
  }

  // 1. Block blind retry when state is unknown_outcome
  if (checks.state === 'unknown_outcome') {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.UNKNOWN_OUTCOME,
      httpStatus: 409,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      state: 'unknown_outcome',
      stateLabel: BYOA_JOB_STATE_LABELS.unknown_outcome,
      warnings: ['上传或发送后断网，必须先核对远端状态，禁止盲重试。'],
      next: ['job.resolve'],
      error: {
        code: 'UNKNOWN_OUTCOME_VERIFY_FIRST',
        message: '任务处于「结果待核对」状态，请先核对远端是否已接收，再执行 resolve 解除锁定。',
        recoveryCommand: `aimake job resolve ${inputs.jobId} --resolution confirmed_not_sent --note "已核对远端未收到" --json`,
      },
    };
  }

  // 2. Check grant epochs & authorization
  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    expectedGrantEpochs: sources.grantEpochs,
  });
  if (!grantCheck.ok) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: grantCheck.exitCode,
      httpStatus: grantCheck.httpStatus,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      state: checks.state,
      warnings: grantCheck.issues,
      next: [],
      error: {
        code: 'SOURCE_REVOKED_OR_UNAUTHORIZED',
        message: grantCheck.issues.join('；'),
      },
    };
  }

  // 3. Check work version (external edit conflict)
  const ed = await loadWorkEditorState({ workspaceDir, workId: inputs.workId });
  if (ed.diskHash !== inputs.baseHash) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: inputs.jobId,
      workId: inputs.workId,
      baseRev: shortRevFromHash(ed.diskHash),
      state: checks.state,
      warnings: [`原稿已由外部更新（任务基线 ${inputs.baseRev}，当前 ${shortRevFromHash(ed.diskHash)}）`],
      next: ['edition.diff', 'job.handoff'],
      error: {
        code: 'WORK_VERSION_CONFLICT',
        message: `原稿已被外部修改（任务基线 ${inputs.baseRev}，当前 ${shortRevFromHash(ed.diskHash)}），已阻止静默续跑，请先比对差异或按新版本重新交接。`,
      },
    };
  }

  // 4. Check lease if ownerId provided
  if (options.ownerId) {
    const leaseRes = await claimJobLease({
      workspaceDir,
      jobId: inputs.jobId,
      ownerId: options.ownerId,
      takeoverReason: options.takeoverReason,
    });
    if (!leaseRes.ok) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: leaseRes.exitCode,
        httpStatus: leaseRes.httpStatus,
        jobId: inputs.jobId,
        workId: inputs.workId,
        baseRev: inputs.baseRev,
        state: checks.state,
        warnings: leaseRes.warnings,
        next: leaseRes.next,
        error: leaseRes.error,
      };
    }
  }

  // 5. Verify completed steps & preserve intact partial outputs
  const skippedSteps: string[] = [];
  const remainingSteps: string[] = [];
  const preservedOutputs: ByoaProposalOutput[] = [];

  for (const step of checks.steps) {
    if (options.checkExisting && step.status === 'completed' && step.outputPath && step.sha256) {
      const absOut = path.join(jobDir, step.outputPath);
      if (fsSync.existsSync(absOut)) {
        const content = await fs.readFile(absOut, 'utf8');
        if (sha256Text(content) === step.sha256) {
          skippedSteps.push(step.id);
          const matchedOut = checks.outputs.find((o) => o.path === step.outputPath);
          if (matchedOut) preservedOutputs.push(matchedOut);
          continue;
        }
      }
      step.status = 'pending';
      remainingSteps.push(step.id);
    } else if (step.status !== 'completed') {
      remainingSteps.push(step.id);
    } else {
      skippedSteps.push(step.id);
    }
  }

  const now = new Date().toISOString();
  if (checks.state === 'disconnected' || checks.state === 'failed') {
    checks.state = remainingSteps.length === 0 ? 'awaiting_review' : 'pending_pickup';
    checks.stateLabel = BYOA_JOB_STATE_LABELS[checks.state];
  }
  checks.updatedAt = now;
  await writeJsonAtomic(path.join(jobDir, 'checks.json'), checks);
  await appendEvent(jobDir, {
    at: now,
    type: 'job.resumed',
    actor: options.ownerId || 'creator',
    state: checks.state,
    summary: `断点恢复校验完成：跳过已完成步骤 ${skippedSteps.length} 个，待执行 ${remainingSteps.length} 个`,
    details: { skippedSteps, remainingSteps },
  });

  const inspected = await inspectByoaJob({ workspaceDir, jobId: inputs.jobId });
  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: inputs.jobId,
    workId: inputs.workId,
    baseRev: inputs.baseRev,
    state: inspected.data?.state,
    stateLabel: inspected.data?.stateLabel,
    outputs: preservedOutputs,
    warnings: [],
    next: remainingSteps.length > 0 ? ['job.heartbeat'] : ['edition.diff'],
    data: {
      job: inspected.data!,
      skippedSteps,
      remainingSteps,
      preservedOutputs,
    },
  };
}

function findJobAndOutputForEdition(
  workspaceDir: string,
  editionId: string,
  explicitJobId?: string
): Promise<{ jobId: string; jobDir: string; output: ByoaProposalOutput } | null> {
  return (async () => {
    const root = jobsRootDir(workspaceDir);
    if (!fsSync.existsSync(root)) return null;
    const candidateIds = explicitJobId
      ? [explicitJobId]
      : (await fs.readdir(root, { withFileTypes: true }))
          .filter((d) => d.isDirectory())
          .map((d) => d.name);

    for (const id of candidateIds) {
      const dir = path.join(root, id);
      const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(dir, 'checks.json'));
      if (!checks) continue;
      const matched = checks.outputs.find((o) => o.editionId === editionId || o.channel === editionId);
      if (matched) {
        return { jobId: id, jobDir: dir, output: matched };
      }
    }
    return null;
  })();
}

export async function diffProposalEdition(options: {
  workspaceDir: string;
  editionId: string;
  jobId?: string;
  againstRev?: string;
}): Promise<ByoaCliEnvelope<EditionDiffResult>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const located = await findJobAndOutputForEdition(workspaceDir, options.editionId, options.jobId);
  if (!located) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      warnings: [],
      next: [],
      error: { code: 'EDITION_NOT_FOUND', message: `未在提议区找到候选版本 ${options.editionId}` },
    };
  }

  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(located.jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(located.jobDir, 'sources.json'));
  if (!inputs || !sources) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: located.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_METADATA_MISSING', message: `任务 ${located.jobId} 缺少 inputs.json 或 sources.json` },
    };
  }

  const ed = await loadWorkEditorState({ workspaceDir, workId: inputs.workId });
  const currentRev = shortRevFromHash(ed.diskHash);
  const againstRev = options.againstRev || currentRev;
  const baseRevMatch =
    (againstRev === inputs.baseRev || againstRev === inputs.baseHash) && ed.diskHash === inputs.baseHash;

  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    expectedGrantEpochs: sources.grantEpochs,
  });

  const proposalAbs = path.join(located.jobDir, located.output.path);
  const proposalText = await fs.readFile(proposalAbs, 'utf8');
  const baseLines = ed.content.split(/\r?\n/);
  const propLines = proposalText.split(/\r?\n/);
  const baseSet = new Set(baseLines);
  const propSet = new Set(propLines);

  let addedLines = 0;
  let removedLines = 0;
  let unchangedLines = 0;
  const previewLines: Array<{ kind: 'same' | 'add' | 'remove'; text: string }> = [];

  for (const line of baseLines) {
    if (propSet.has(line)) {
      unchangedLines += 1;
      if (previewLines.length < 40) previewLines.push({ kind: 'same', text: line });
    } else {
      removedLines += 1;
      if (previewLines.length < 40) previewLines.push({ kind: 'remove', text: line });
    }
  }
  for (const line of propLines) {
    if (!baseSet.has(line)) {
      addedLines += 1;
      if (previewLines.length < 40) previewLines.push({ kind: 'add', text: line });
    }
  }

  const review = await readJsonSafe<ChannelAdaptReviewFile>(path.join(located.jobDir, 'out', 'review.json'));
  const blockReasons: string[] = [];
  if (!baseRevMatch) {
    blockReasons.push(`版本不一致：提议基于 ${inputs.baseRev}，当前原稿为 ${currentRev}（对照 ${againstRev}）`);
  }
  if (!grantCheck.ok) {
    blockReasons.push(...grantCheck.issues);
  }

  const result: EditionDiffResult = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    jobId: located.jobId,
    editionId: located.output.editionId,
    channel: located.output.channel,
    workId: inputs.workId,
    againstRev,
    jobBaseRev: inputs.baseRev,
    currentBaseHash: ed.diskHash,
    baseRevMatch,
    grantValid: grantCheck.ok,
    grantIssues: grantCheck.issues,
    canAccept: blockReasons.length === 0,
    blockReasons,
    proposalPath: located.output.path,
    proposalSha256: sha256Text(proposalText),
    addedLines,
    removedLines,
    unchangedLines,
    previewLines,
    review,
  };

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: located.jobId,
    workId: inputs.workId,
    baseRev: currentRev,
    outputs: [located.output],
    warnings: blockReasons,
    next: result.canAccept ? ['edition.accept'] : ['job.handoff'],
    data: result,
  };
}

export async function acceptProposalEdition(options: {
  workspaceDir: string;
  editionId: string;
  ifMatchRev: string;
  jobId?: string;
  targetAccount?: string;
  actor?: string;
}): Promise<
  ByoaCliEnvelope<{
    editionId: string;
    channel: string;
    workId: string;
    acceptedPath: string;
    sha256: string;
    baseRev: string;
  }>
> {
  const workspaceDir = path.resolve(options.workspaceDir);
  if (!options.ifMatchRev) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.INVALID_ARGUMENTS,
      httpStatus: 400,
      warnings: [],
      next: ['edition.diff'],
      error: { code: 'IF_MATCH_REQUIRED', message: '采纳提议稿必须显式提供 --if-match <baseRev> 防止静默覆盖。' },
    };
  }

  const located = await findJobAndOutputForEdition(workspaceDir, options.editionId, options.jobId);
  if (!located) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      warnings: [],
      next: [],
      error: { code: 'EDITION_NOT_FOUND', message: `未找到待审版本 ${options.editionId}` },
    };
  }

  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(located.jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(located.jobDir, 'sources.json'));
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(located.jobDir, 'checks.json'));
  if (!inputs || !sources || !checks) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: located.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_METADATA_MISSING', message: `任务 ${located.jobId} 缺少元数据文件` },
    };
  }

  const grantCheck = await validateScopeAndGrants({
    workspaceDir,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    requiredTier: inputs.requiredTier,
    expectedGrantEpochs: sources.grantEpochs,
  });
  if (!grantCheck.ok) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: grantCheck.exitCode,
      httpStatus: grantCheck.httpStatus,
      jobId: located.jobId,
      workId: inputs.workId,
      baseRev: inputs.baseRev,
      warnings: grantCheck.issues,
      next: [],
      error: { code: 'SOURCE_REVOKED_OR_UNAUTHORIZED', message: grantCheck.issues.join('；') },
    };
  }

  const ed = await loadWorkEditorState({ workspaceDir, workId: inputs.workId });
  const currentRev = shortRevFromHash(ed.diskHash);
  const matchesJob = options.ifMatchRev === inputs.baseRev || options.ifMatchRev === inputs.baseHash;
  const matchesLive = options.ifMatchRev === currentRev || options.ifMatchRev === ed.diskHash;
  if (!matchesJob || !matchesLive) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: located.jobId,
      workId: inputs.workId,
      baseRev: currentRev,
      warnings: [],
      next: ['edition.diff'],
      error: {
        code: 'VERSION_CONFLICT',
        message: `版本校验失败（传入 ${options.ifMatchRev}，任务基线 ${inputs.baseRev}，当前原稿 ${currentRev}），已阻止采纳，请先查看差异。`,
      },
    };
  }

  if (
    checks.pendingApproval?.targetAccount &&
    options.targetAccount &&
    checks.pendingApproval.targetAccount !== options.targetAccount
  ) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 409,
      jobId: located.jobId,
      workId: inputs.workId,
      baseRev: currentRev,
      warnings: [],
      next: ['edition.diff'],
      error: {
        code: 'APPROVAL_INVALIDATED',
        message: `目标账号已变更（原审批 ${checks.pendingApproval.targetAccount}，当前 ${options.targetAccount}），旧批准已失效。`,
      },
    };
  }

  const proposalText = await fs.readFile(path.join(located.jobDir, located.output.path), 'utf8');
  const workDir = path.dirname(ed.filePath);
  const editionsDir = path.join(workDir, 'editions');
  await fs.mkdir(editionsDir, { recursive: true });
  const targetPath = path.join(editionsDir, `${located.output.channel}.md`);
  await fs.writeFile(targetPath, proposalText, 'utf8');
  const digest = sha256Text(proposalText);
  const now = new Date().toISOString();

  checks.acceptedEditions.push({
    editionId: located.output.editionId,
    channel: located.output.channel,
    acceptedAt: now,
    ifMatchRev: options.ifMatchRev,
    targetPath: path.relative(workspaceDir, targetPath),
    sha256: digest,
  });
  checks.state = 'completed';
  checks.stateLabel = BYOA_JOB_STATE_LABELS.completed;
  checks.updatedAt = now;
  await writeJsonAtomic(path.join(located.jobDir, 'checks.json'), checks);
  await appendEvent(located.jobDir, {
    at: now,
    type: 'edition.accepted',
    actor: options.actor || 'creator',
    state: 'completed',
    summary: `已通过版本校验采纳 ${located.output.channel} 版本并写入工作区衍生目录`,
    details: { editionId: located.output.editionId, ifMatchRev: options.ifMatchRev, sha256: digest },
  });

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: located.jobId,
    workId: inputs.workId,
    baseRev: currentRev,
    state: 'completed',
    stateLabel: BYOA_JOB_STATE_LABELS.completed,
    outputs: [located.output],
    warnings: [],
    next: ['release.plan'],
    data: {
      editionId: located.output.editionId,
      channel: located.output.channel,
      workId: inputs.workId,
      acceptedPath: path.relative(workspaceDir, targetPath),
      sha256: digest,
      baseRev: currentRev,
    },
  };
}

export async function inspectByoaJob(options: {
  workspaceDir: string;
  jobId: string;
}): Promise<ByoaCliEnvelope<ByoaJobInspection>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const jobDir = jobDirForId(workspaceDir, options.jobId);
  if (!fsSync.existsSync(jobDir)) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      jobId: options.jobId,
      warnings: [],
      next: [],
      error: { code: 'JOB_NOT_FOUND', message: `未找到任务目录 ${options.jobId}` },
    };
  }

  const legacyFiles = {
    hasJobJson: fsSync.existsSync(path.join(jobDir, 'job.json')),
    hasDraftDeck: fsSync.existsSync(path.join(jobDir, 'draft.deck.md')),
    hasAssetsDir: fsSync.existsSync(path.join(jobDir, 'assets')),
    hasRendersDir: fsSync.existsSync(path.join(jobDir, 'renders')),
    hasPublishHandoff: fsSync.existsSync(path.join(jobDir, 'publish', 'handoff.json')),
  };

  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(jobDir, 'inputs.json'));
  const sources = await readJsonSafe<ByoaJobSourcesFile>(path.join(jobDir, 'sources.json'));
  const checks = await readJsonSafe<ByoaJobChecksFile>(path.join(jobDir, 'checks.json'));
  const lease = await readJsonSafe<ByoaJobLease>(path.join(jobDir, 'lease.json'));

  let eventsCount = 0;
  try {
    const rawEvents = await fs.readFile(path.join(jobDir, 'events.jsonl'), 'utf8');
    eventsCount = rawEvents.split(/\r?\n/).filter(Boolean).length;
  } catch {
    eventsCount = 0;
  }

  // Legacy job fallback (old jobs/<id>/ created by `aimake job init`)
  if (!inputs || !checks) {
    if (!legacyFiles.hasJobJson) {
      return {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: false,
        exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
        httpStatus: 404,
        jobId: options.jobId,
        warnings: [],
        next: [],
        error: { code: 'INVALID_JOB_DIR', message: `目录 ${options.jobId} 既不是 BYOA 任务也不是旧版 Job` },
      };
    }
    const legacyManifest = await readJobManifest(jobDir);
    const legacyStatus = await getJobStatus(jobDir);
    const mappedState: ByoaJobState =
      legacyStatus.stage === 'rendered' || legacyStatus.stage === 'published'
        ? 'awaiting_review'
        : 'pending_pickup';
    const inspection: ByoaJobInspection = {
      schemaVersion: BYOA_SCHEMA_VERSION,
      jobId: legacyManifest.id || options.jobId,
      jobDir,
      legacyCompatible: true,
      title: legacyManifest.title,
      state: mappedState,
      stateLabel: BYOA_JOB_STATE_LABELS[mappedState],
      recoveryCommand: `aimake job status "${jobDir}" --json`,
      outputs: [],
      steps: [],
      lease: null,
      grantValid: true,
      grantIssues: [],
      legacyFiles,
      eventsCount,
      updatedAt: legacyManifest.updatedAt || legacyManifest.createdAt,
    };
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: true,
      exitCode: BYOA_EXIT_CODES.SUCCESS,
      httpStatus: 200,
      jobId: inspection.jobId,
      state: inspection.state,
      stateLabel: inspection.stateLabel,
      outputs: [],
      warnings: [],
      next: [],
      data: inspection,
    };
  }

  const grantCheck = sources
    ? await validateScopeAndGrants({
        workspaceDir,
        projectId: inputs.projectId,
        brandId: inputs.brandId,
        requiredTier: inputs.requiredTier,
        expectedGrantEpochs: sources.grantEpochs,
      })
    : { ok: true, issues: [] as string[] };

  const inspection: ByoaJobInspection = {
    schemaVersion: BYOA_SCHEMA_VERSION,
    jobId: inputs.jobId,
    jobDir,
    legacyCompatible: legacyFiles.hasJobJson,
    title: `${inputs.workTitle} · ${inputs.skillId}`,
    workId: inputs.workId,
    baseRev: inputs.baseRev,
    projectId: inputs.projectId,
    brandId: inputs.brandId,
    skillId: inputs.skillId,
    handoffMode: inputs.handoffMode,
    requiredTier: inputs.requiredTier,
    state: checks.state,
    stateLabel: BYOA_JOB_STATE_LABELS[checks.state],
    lastCompletedStep: checks.lastCompletedStep,
    recoveryCommand: checks.recoveryCommand,
    outputs: checks.outputs,
    steps: checks.steps,
    lease,
    pendingApproval: checks.pendingApproval,
    unknownOutcome: checks.unknownOutcome,
    grantValid: grantCheck.ok,
    grantIssues: grantCheck.issues,
    legacyFiles,
    eventsCount,
    updatedAt: checks.updatedAt,
  };

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: inspection.jobId,
    workId: inspection.workId,
    baseRev: inspection.baseRev,
    state: inspection.state,
    stateLabel: inspection.stateLabel,
    outputs: inspection.outputs,
    warnings: grantCheck.issues,
    next:
      inspection.state === 'awaiting_review'
        ? ['edition.diff', 'edition.accept']
        : inspection.state === 'unknown_outcome'
          ? ['job.resolve']
          : ['job.resume'],
    data: inspection,
  };
}

export async function listByoaJobs(workspaceDir: string): Promise<ByoaCliEnvelope<ByoaJobInspection[]>> {
  const root = jobsRootDir(workspaceDir);
  if (!fsSync.existsSync(root)) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: true,
      exitCode: BYOA_EXIT_CODES.SUCCESS,
      httpStatus: 200,
      warnings: [],
      next: [],
      data: [],
    };
  }

  const entries = await fs.readdir(root, { withFileTypes: true });
  const items: ByoaJobInspection[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const res = await inspectByoaJob({ workspaceDir, jobId: entry.name });
    if (res.ok && res.data) {
      items.push(res.data);
    }
  }
  items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    warnings: [],
    next: [],
    data: items,
  };
}

export async function createReleasePlanDryRun(options: {
  workspaceDir: string;
  editionId: string;
  account: string;
  at?: string;
  dryRun?: boolean;
}): Promise<
  ByoaCliEnvelope<{
    requestId: string;
    editionId: string;
    account: string;
    scheduledAt: string;
    dryRun: true;
    planHash: string;
    planSummary: string;
    capabilityBoundary: string;
  }>
> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const located = await findJobAndOutputForEdition(workspaceDir, options.editionId);
  if (!located) {
    return {
      schemaVersion: BYOA_SCHEMA_VERSION,
      ok: false,
      exitCode: BYOA_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
      httpStatus: 404,
      warnings: [],
      next: [],
      error: { code: 'EDITION_NOT_FOUND', message: `未找到候选或已采纳版本 ${options.editionId}` },
    };
  }
  const inputs = await readJsonSafe<ByoaJobInputsFile>(path.join(located.jobDir, 'inputs.json'));
  const scheduledAt = options.at || new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const requestId = makeRequestId('relplan');
  const planHash = sha256Text(
    JSON.stringify({
      editionId: located.output.editionId,
      baseRev: inputs?.baseRev || '',
      account: options.account,
      scheduledAt,
    })
  );

  const capabilityBoundary =
    '当前仅生成本地预演发布计划与审批摘要（不执行外部平台真实投稿或定时排期；真实平台排期与回执归属后续阶段 F）。';

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    jobId: located.jobId,
    workId: inputs?.workId,
    baseRev: inputs?.baseRev,
    warnings: [capabilityBoundary],
    next: [],
    data: {
      requestId,
      editionId: located.output.editionId,
      account: options.account,
      scheduledAt,
      dryRun: true,
      planHash,
      planSummary: `预演计划 ${requestId}：版本 ${located.output.editionId}（基线 ${inputs?.baseRev || 'unknown'}）→ 账号 ${options.account} @ ${scheduledAt}（零写入）`,
      capabilityBoundary,
    },
  };
}

export async function runReviewCohortSummary(options: {
  workspaceDir: string;
  window?: string;
  channel?: string;
}): Promise<
  ByoaCliEnvelope<{
    window: string;
    channel?: string;
    sampleCount: number;
    sufficientSample: boolean;
    capabilityBoundary: string;
    events: Array<{ workId: string; platform: string; status: string; at: string }>;
  }>
> {
  const ledgerPath = path.join(path.resolve(options.workspaceDir), '.aimake', 'publishing-ledger.jsonl');
  const allEvents = fsSync.existsSync(ledgerPath) ? await readLedgerEvents(ledgerPath) : [];
  const filtered = allEvents.filter((e) => {
    if (options.channel && e.platform !== options.channel) return false;
    return true;
  });
  const sufficientSample = filtered.length >= 5;
  const warnings: string[] = [];
  if (!sufficientSample) {
    warnings.push(`当前本地台账样本仅 ${filtered.length} 篇（不足 5 篇），仅作描述统计，不推导流量结论。`);
  }
  const capabilityBoundary =
    '基于本地台账只读统计；远端平台实时阅读/收藏拉取与自动化实验复盘归属后续阶段 G，未伪造外部数据。';
  warnings.push(capabilityBoundary);

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    warnings,
    next: sufficientSample ? ['lesson.propose'] : [],
    data: {
      window: options.window || '7d',
      channel: options.channel,
      sampleCount: filtered.length,
      sufficientSample,
      capabilityBoundary,
      events: filtered.slice(-20).map((e) => ({
        workId: e.workId,
        platform: String(e.platform),
        status: String(e.status || 'unknown'),
        at: String((e as any).timestamp || (e as any).publishedAt || ''),
      })),
    },
  };
}

export async function proposeLessonFromReview(options: {
  workspaceDir: string;
  reviewId: string;
  title?: string;
  statement?: string;
  channel?: string;
}): Promise<ByoaCliEnvelope<{ ruleId: string; status: string; reviewId: string }>> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const title = options.title || `复盘待审规则（${options.reviewId}）`;
  const instruction =
    options.statement || `来自复盘 ${options.reviewId} 的候选写作规则（默认待确认，不自动写入默认提示）`;
  const res = await proposeEditorialRule(workspaceDir, {
    owner: 'creator',
    source: `review:${options.reviewId}`,
    scope: options.channel ? 'channel' : 'work',
    title,
    instruction,
  });

  return {
    schemaVersion: BYOA_SCHEMA_VERSION,
    ok: true,
    exitCode: BYOA_EXIT_CODES.SUCCESS,
    httpStatus: 200,
    warnings: ['经验卡默认处于待确认状态（proposed），需作者显式采纳后才生效且支持随时撤销。'],
    next: [],
    data: {
      ruleId: res.rule.ruleId,
      status: res.rule.status,
      reviewId: options.reviewId,
    },
  };
}

export {
  deriveWorkFromSource,
  listWorkRelations,
  mountContentSource,
  previewContentSource,
  readHandoffPack,
  searchKnowledgeBase,
};
