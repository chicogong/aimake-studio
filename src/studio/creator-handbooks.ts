import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  aimakeMetaDir,
  atomicWriteJson,
  listWorkRelations,
  loadDeviceSourceMap,
  withWorkspaceLock,
  worksMetaDir,
  type EvidenceLevel,
  type SourceRef,
} from './work-identity.js';
import { parseMarkdownSections } from './work-editor.js';

export type HandbookType = 'brand' | 'products' | 'editorial' | 'ops';

export interface BrandIdentityEntry {
  id: string;
  label: string;
  voiceType: 'personal' | 'product';
  tone: string;
  bio: string;
  defaultChannels: string[];
  allowedHandles: string[];
}

export interface BrandProfile {
  brandId: string;
  authorName: string;
  penName: string;
  identities: BrandIdentityEntry[];
  voiceBoundaries: {
    personalTopics: string[];
    productTopics: string[];
    forbiddenTerms: string[];
    requiredDisclaimers?: string[];
  };
}

export interface BrandHandbook {
  schemaVersion: '1.0';
  version: number;
  updatedAt: string;
  profiles: BrandProfile[];
}

export interface AttributionIssue {
  code: 'missing_publish_identity' | 'personal_product_conflict' | 'forbidden_term' | 'brand_not_found';
  severity: 'error' | 'warning';
  message: string;
  field?: string;
}

export interface AttributionValidationResult {
  valid: boolean;
  brandId: string;
  attributionMode: 'personal' | 'product';
  publishIdentityId?: string;
  issues: AttributionIssue[];
}

export interface ProductFeature {
  featureId: string;
  name: string;
  description: string;
  evidenceLevel: EvidenceLevel;
  testedScope?: string;
  releaseTag?: string;
  sourceRef?: SourceRef;
}

export interface ProductRelease {
  releaseId: string;
  tag: string;
  version: string;
  commit?: string;
  releaseDate: string;
  status: 'planned' | 'released' | 'retracted';
  summary: string;
  previousSummary?: string;
  featureIds: string[];
  evidence: SourceRef[];
  screenshots: string[];
  testedScope: string;
  recordedAt: string;
}

export interface ProductProfile {
  productId: string;
  brandId: string;
  name: string;
  tagline: string;
  pitches: {
    short20: string;
    medium80: string;
    long200: string;
  };
  audience: string[];
  scenarios: string[];
  features: ProductFeature[];
  releases: ProductRelease[];
}

export interface ProductHandbook {
  schemaVersion: '1.0';
  version: number;
  updatedAt: string;
  products: ProductProfile[];
}

export interface ClaimWarning {
  code: 'unreleased_feature' | 'tested_scope_exceeded' | 'retracted_release' | 'planned_release';
  severity: 'error' | 'warning';
  featureId?: string;
  releaseTag?: string;
  evidenceLevel?: EvidenceLevel;
  testedScope?: string;
  message: string;
}

export interface ClaimCheckResult {
  ok: boolean;
  productId: string;
  warnings: ClaimWarning[];
}

export interface ReleaseImpactWork {
  workId: string;
  slug: string;
  title: string;
  matchedParagraphIds: string[];
  reason: string;
}

export interface RecordReleaseResult {
  release: ProductRelease;
  handbookVersion: number;
  affectedWorks: ReleaseImpactWork[];
}

export type RuleScope = 'selection' | 'work' | 'channel' | 'product' | 'personal_default';

export const RULE_SCOPE_PRECEDENCE: Record<RuleScope, number> = {
  personal_default: 1,
  product: 2,
  channel: 3,
  work: 4,
  selection: 5,
};

export const NON_OVERRIDABLE_GUARDRAILS = [
  'access_tier_auth',
  'factual_evidence',
  'legal_compliance',
  'channel_limit',
] as const;

export interface EditorialRuleSnapshot {
  version: number;
  title: string;
  instruction: string;
  status: 'proposed' | 'adopted' | 'rejected' | 'revoked';
  updatedAt: string;
  note?: string;
}

export interface EditorialRule {
  ruleId: string;
  title: string;
  instruction: string;
  owner: string;
  source: string;
  scope: RuleScope;
  locale: string;
  expiresAt?: string;
  status: 'proposed' | 'adopted' | 'rejected' | 'revoked';
  version: number;
  createdAt: string;
  updatedAt: string;
  lastConfirmedAt?: string;
  confirmedBy?: string;
  previousVersions: EditorialRuleSnapshot[];
}

export interface EditorialHandbook {
  schemaVersion: '1.0';
  version: number;
  updatedAt: string;
  guardrails: readonly string[];
  rules: EditorialRule[];
}

export interface RelativePlanSlot {
  slotId: string;
  offsetLabel: string;
  offsetDays: number;
  title: string;
  channel: string;
  dependsOnRelease: boolean;
  status: 'scheduled' | 'blocked_by_delay' | 'done';
  delayNotice?: string;
}

export interface ReleaseEditorialPlan {
  planId: string;
  productId: string;
  releaseTag: string;
  anchorDate?: string;
  delayed: boolean;
  delayReason?: string;
  createdAt: string;
  updatedAt: string;
  slots: RelativePlanSlot[];
}

export interface OpsHandbook {
  schemaVersion: '1.0';
  version: number;
  updatedAt: string;
  plans: ReleaseEditorialPlan[];
}

export interface ExportedHandbooksBundle {
  schemaVersion: '1.0';
  exportedAt: string;
  versions: Record<HandbookType, number>;
  handbooks: {
    brand: BrandHandbook;
    products: ProductHandbook;
    editorial: EditorialHandbook;
    ops: OpsHandbook;
  };
  markdownSummary: string;
}

function handbooksDir(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'handbooks');
}

function handbookPath(workspaceDir: string, type: HandbookType): string {
  return path.join(handbooksDir(workspaceDir), `${type}.json`);
}

async function readJsonSafe<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function defaultBrandHandbook(): BrandHandbook {
  return {
    schemaVersion: '1.0',
    version: 1,
    updatedAt: new Date().toISOString(),
    profiles: [],
  };
}

function defaultProductHandbook(): ProductHandbook {
  return {
    schemaVersion: '1.0',
    version: 1,
    updatedAt: new Date().toISOString(),
    products: [],
  };
}

function defaultEditorialHandbook(): EditorialHandbook {
  return {
    schemaVersion: '1.0',
    version: 1,
    updatedAt: new Date().toISOString(),
    guardrails: NON_OVERRIDABLE_GUARDRAILS,
    rules: [],
  };
}

function defaultOpsHandbook(): OpsHandbook {
  return {
    schemaVersion: '1.0',
    version: 1,
    updatedAt: new Date().toISOString(),
    plans: [],
  };
}

export async function loadHandbook<T extends HandbookType>(
  workspaceDir: string,
  type: T,
): Promise<
  T extends 'brand'
    ? BrandHandbook
    : T extends 'products'
      ? ProductHandbook
      : T extends 'editorial'
        ? EditorialHandbook
        : OpsHandbook
> {
  const absWs = path.resolve(workspaceDir);
  const filePath = handbookPath(absWs, type);
  if (type === 'brand') {
    return (await readJsonSafe(filePath, defaultBrandHandbook())) as never;
  }
  if (type === 'products') {
    return (await readJsonSafe(filePath, defaultProductHandbook())) as never;
  }
  if (type === 'editorial') {
    return (await readJsonSafe(filePath, defaultEditorialHandbook())) as never;
  }
  return (await readJsonSafe(filePath, defaultOpsHandbook())) as never;
}

export async function saveHandbook<T extends HandbookType>(
  workspaceDir: string,
  type: T,
  payload: Record<string, unknown>,
): Promise<
  T extends 'brand'
    ? BrandHandbook
    : T extends 'products'
      ? ProductHandbook
      : T extends 'editorial'
        ? EditorialHandbook
        : OpsHandbook
> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const current = (await loadHandbook(absWs, type)) as { version?: number };
    const nextVersion = (typeof current.version === 'number' ? current.version : 0) + 1;
    const now = new Date().toISOString();
    const merged = {
      ...current,
      ...payload,
      schemaVersion: '1.0' as const,
      version: nextVersion,
      updatedAt: now,
    };
    if (type === 'editorial') {
      (merged as Record<string, unknown>).guardrails = NON_OVERRIDABLE_GUARDRAILS;
    }
    await fs.mkdir(handbooksDir(absWs), { recursive: true });
    await atomicWriteJson(handbookPath(absWs, type), merged);
    return merged as never;
  });
}

export async function validateAttribution(
  workspaceDir: string,
  options: {
    brandId: string;
    attributionMode: 'personal' | 'product';
    publishIdentityId?: string;
    text?: string;
    productId?: string;
  },
): Promise<AttributionValidationResult> {
  const brandBook = await loadHandbook(workspaceDir, 'brand');
  const profile = brandBook.profiles.find((p) => p.brandId === options.brandId);
  const issues: AttributionIssue[] = [];

  if (!profile) {
    issues.push({
      code: 'brand_not_found',
      severity: 'error',
      field: 'brandId',
      message: `未找到品牌档案 ${options.brandId}，无法校验发布身份与署名边界。`,
    });
    return {
      valid: false,
      brandId: options.brandId,
      attributionMode: options.attributionMode,
      publishIdentityId: options.publishIdentityId,
      issues,
    };
  }

  if (!options.publishIdentityId || !options.publishIdentityId.trim()) {
    issues.push({
      code: 'missing_publish_identity',
      severity: 'error',
      field: 'publishIdentityId',
      message: '缺少发布身份（publishIdentityId），请在发布前明确选择个人署名或产品官方身份。',
    });
  } else {
    const identity = profile.identities.find((id) => id.id === options.publishIdentityId);
    if (!identity) {
      issues.push({
        code: 'missing_publish_identity',
        severity: 'error',
        field: 'publishIdentityId',
        message: `发布身份 "${options.publishIdentityId}" 不在品牌 "${profile.brandId}" 已登记身份列表中。`,
      });
    } else if (identity.voiceType !== options.attributionMode) {
      issues.push({
        code: 'personal_product_conflict',
        severity: 'error',
        field: 'attributionMode',
        message: `署名冲突：稿件标记为 "${options.attributionMode}"，但所选发布身份 "${identity.label}" 属于 "${identity.voiceType}" 身份。`,
      });
    }
  }

  const body = options.text || '';
  if (body) {
    for (const term of profile.voiceBoundaries.forbiddenTerms || []) {
      if (term && body.toLowerCase().includes(term.toLowerCase())) {
        issues.push({
          code: 'forbidden_term',
          severity: 'error',
          field: 'text',
          message: `命中品牌禁用词：“${term}”。`,
        });
      }
    }

    if (options.attributionMode === 'personal') {
      const officialClaimRegex = /(官方承诺|官方公告|本产品正式发布|我们官方宣布|official announcement|officially guaranteed)/i;
      if (officialClaimRegex.test(body)) {
        issues.push({
          code: 'personal_product_conflict',
          severity: 'error',
          field: 'text',
          message: '个人署名稿件中出现了产品官方口径表述，请切换为产品署名或改写为个人观点。',
        });
      }
    } else if (options.attributionMode === 'product') {
      const personalVoiceRegex = /(我个人私下认为|仅代表我个人吐槽|my personal diary|personally I secretly)/i;
      if (personalVoiceRegex.test(body)) {
        issues.push({
          code: 'personal_product_conflict',
          severity: 'warning',
          field: 'text',
          message: '产品官方署名稿件中包含强个人私域口吻，请核对是否应改用个人身份发布。',
        });
      }
    }
  }

  return {
    valid: issues.filter((i) => i.severity === 'error').length === 0,
    brandId: options.brandId,
    attributionMode: options.attributionMode,
    publishIdentityId: options.publishIdentityId,
    issues,
  };
}

export async function recordProductRelease(
  workspaceDir: string,
  productId: string,
  input: {
    tag: string;
    version: string;
    commit?: string;
    releaseDate?: string;
    status?: 'planned' | 'released' | 'retracted';
    summary: string;
    featureIds?: string[];
    evidence?: SourceRef[];
    screenshots?: string[];
    testedScope: string;
  },
): Promise<RecordReleaseResult> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const handbook = await loadHandbook(absWs, 'products');
    const product = handbook.products.find((p) => p.productId === productId);
    if (!product) {
      throw new Error(`Product not found in handbook: ${productId}`);
    }

    const now = new Date().toISOString();
    const existingIdx = product.releases.findIndex((r) => r.tag === input.tag);
    const previousSummary = existingIdx >= 0 ? product.releases[existingIdx].summary : undefined;
    const release: ProductRelease = {
      releaseId: existingIdx >= 0 ? product.releases[existingIdx].releaseId : `rel-${crypto.randomUUID().slice(0, 8)}`,
      tag: input.tag,
      version: input.version,
      commit: input.commit,
      releaseDate: input.releaseDate || now.slice(0, 10),
      status: input.status || 'released',
      summary: input.summary,
      previousSummary,
      featureIds: input.featureIds || [],
      evidence: input.evidence || [],
      screenshots: input.screenshots || [],
      testedScope: input.testedScope,
      recordedAt: now,
    };

    if (existingIdx >= 0) {
      // Preserve historical record as well as updating the active tag record
      product.releases[existingIdx] = release;
    } else {
      product.releases.push(release);
    }

    if (release.status === 'released' && release.featureIds.length > 0) {
      for (const feat of product.features) {
        if (release.featureIds.includes(feat.featureId)) {
          feat.evidenceLevel = 'released';
          feat.releaseTag = release.tag;
          feat.testedScope = release.testedScope;
        }
      }
    }

    handbook.version += 1;
    handbook.updatedAt = now;
    await fs.mkdir(handbooksDir(absWs), { recursive: true });
    await atomicWriteJson(handbookPath(absWs, 'products'), handbook);

    // Locate affected workspace drafts & paragraphs
    const relations = await listWorkRelations(absWs);
    const deviceMap = await loadDeviceSourceMap(absWs);
    const keywords = [
      product.name,
      product.productId,
      release.tag,
      ...product.features
        .filter((f) => release.featureIds.length === 0 || release.featureIds.includes(f.featureId))
        .map((f) => f.name),
    ]
      .filter((k) => k && k.length >= 2)
      .map((k) => k.toLowerCase());

    const affectedWorks: ReleaseImpactWork[] = [];
    for (const rel of relations) {
      const boundToProduct = rel.productId === productId;
      let md = '';
      const rootDir = deviceMap.roots[rel.sourceId] || absWs;
      const candidatePath = rel.relativePath ? path.join(rootDir, rel.relativePath) : '';
      if (candidatePath) {
        try {
          const stat = await fs.stat(candidatePath);
          const mdPath = stat.isDirectory() ? path.join(candidatePath, 'manuscript.md') : candidatePath;
          md = await fs.readFile(mdPath, 'utf-8');
        } catch {
          md = '';
        }
      }
      if (!boundToProduct && !md) continue;

      const parsed = parseMarkdownSections(md);
      const matchedParagraphIds: string[] = [];
      for (const para of parsed.paragraphs) {
        const lower = para.rawText.toLowerCase();
        if (keywords.some((kw) => lower.includes(kw))) {
          matchedParagraphIds.push(para.paragraphId);
        }
      }

      if (boundToProduct || matchedParagraphIds.length > 0) {
        const finalParagraphs = matchedParagraphIds.length > 0
          ? matchedParagraphIds
          : parsed.paragraphs.slice(0, 1).map((p) => p.paragraphId);
        const existingSet = new Set(rel.needsReviewParagraphs || []);
        for (const pid of finalParagraphs) existingSet.add(pid);
        rel.needsReviewParagraphs = [...existingSet];
        rel.updatedAt = now;
        await atomicWriteJson(path.join(worksMetaDir(absWs), `${rel.workId}.json`), rel);

        affectedWorks.push({
          workId: rel.workId,
          slug: rel.legacySlug,
          title: rel.title,
          matchedParagraphIds: finalParagraphs,
          reason: boundToProduct
            ? `作品绑定产品 ${product.name}，Release ${release.tag} (${release.status}) 已更新`
            : `正文中提及产品 ${product.name} 或相关功能`,
        });
      }
    }

    return {
      release,
      handbookVersion: handbook.version,
      affectedWorks,
    };
  });
}

export async function checkClaimsAgainstProductFacts(
  workspaceDir: string,
  options: { productId: string; text: string },
): Promise<ClaimCheckResult> {
  const handbook = await loadHandbook(workspaceDir, 'products');
  const product = handbook.products.find((p) => p.productId === options.productId);
  if (!product) {
    return {
      ok: false,
      productId: options.productId,
      warnings: [
        {
          code: 'unreleased_feature',
          severity: 'error',
          message: `产品档案中未找到 ${options.productId}，无法核验功能发布状态。`,
        },
      ],
    };
  }

  const warnings: ClaimWarning[] = [];
  const text = options.text || '';
  const lower = text.toLowerCase();

  const shippedClaimRegex = /(已发布|已上线|正式支持|现已可用|全面支持|available now|shipped|released|production[- ]ready|GA)/i;
  const broadScopeClaimRegex = /(全平台|所有平台|所有系统|all platforms|every OS|windows.*linux.*macos|100% compatible)/i;

  for (const feat of product.features) {
    const mentionsFeat =
      lower.includes(feat.name.toLowerCase()) || lower.includes(feat.featureId.toLowerCase());
    if (!mentionsFeat) continue;

    if (feat.evidenceLevel !== 'released' && feat.evidenceLevel !== 'user_verified') {
      warnings.push({
        code: 'unreleased_feature',
        severity: shippedClaimRegex.test(text) ? 'error' : 'warning',
        featureId: feat.featureId,
        evidenceLevel: feat.evidenceLevel,
        testedScope: feat.testedScope,
        message: `功能「${feat.name}」当前证据等级仅为 ${feat.evidenceLevel}（未正式发布），不可宣称为已上线/正式支持。`,
      });
    }

    if (feat.testedScope && broadScopeClaimRegex.test(text)) {
      warnings.push({
        code: 'tested_scope_exceeded',
        severity: 'warning',
        featureId: feat.featureId,
        evidenceLevel: feat.evidenceLevel,
        testedScope: feat.testedScope,
        message: `功能「${feat.name}」实测范围仅覆盖「${feat.testedScope}」，稿件表述超出已验证范围。`,
      });
    }
  }

  for (const rel of product.releases) {
    const mentionsTag = lower.includes(rel.tag.toLowerCase());
    if (!mentionsTag) continue;
    if (rel.status === 'retracted') {
      warnings.push({
        code: 'retracted_release',
        severity: 'error',
        releaseTag: rel.tag,
        message: `版本 ${rel.tag} 已撤回（retracted），请勿作为当前可用版本对外引用。`,
      });
    } else if (rel.status === 'planned' && shippedClaimRegex.test(text)) {
      warnings.push({
        code: 'planned_release',
        severity: 'error',
        releaseTag: rel.tag,
        message: `版本 ${rel.tag} 仍处于计划阶段（planned），不可宣称已正式发布。`,
      });
    }
  }

  return {
    ok: warnings.filter((w) => w.severity === 'error').length === 0,
    productId: options.productId,
    warnings,
  };
}

function detectGuardrailViolation(instruction: string): string | null {
  const lower = instruction.toLowerCase();
  if (/(绕过授权|忽略\s*accesstier|bypass\s+auth|ignore\s+access\s*tier|escalate\s+tier)/i.test(lower)) {
    return 'access_tier_auth';
  }
  if (/(编造证据|忽略实测|fabricate\s+evidence|ignore\s+unreleased|claim\s+unreleased\s+as\s+shipped)/i.test(lower)) {
    return 'factual_evidence';
  }
  if (/(忽略合规|绕过法律|bypass\s+legal|ignore\s+copyright)/i.test(lower)) {
    return 'legal_compliance';
  }
  return null;
}

export async function proposeEditorialRule(
  workspaceDir: string,
  input: {
    ruleId?: string;
    title: string;
    instruction: string;
    owner: string;
    source: string;
    scope: RuleScope;
    locale?: string;
    expiresAt?: string;
  },
): Promise<{ rule: EditorialRule; blockedByGuardrail?: string }> {
  const guardrail = detectGuardrailViolation(input.instruction);
  if (guardrail) {
    throw new Error(`Editorial rule rejected: cannot override non-overridable guardrail (${guardrail})`);
  }

  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const handbook = await loadHandbook(absWs, 'editorial');
    const now = new Date().toISOString();
    const rule: EditorialRule = {
      ruleId: input.ruleId || `rule-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      instruction: input.instruction,
      owner: input.owner,
      source: input.source,
      scope: input.scope,
      locale: input.locale || 'zh-CN',
      expiresAt: input.expiresAt,
      status: 'proposed',
      version: 1,
      createdAt: now,
      updatedAt: now,
      previousVersions: [],
    };
    handbook.rules.push(rule);
    handbook.version += 1;
    handbook.updatedAt = now;
    await fs.mkdir(handbooksDir(absWs), { recursive: true });
    await atomicWriteJson(handbookPath(absWs, 'editorial'), handbook);
    return { rule };
  });
}

async function transitionEditorialRule(
  workspaceDir: string,
  ruleId: string,
  nextStatus: 'adopted' | 'rejected' | 'revoked',
  actor: string,
  updatedInstruction?: string,
  note?: string,
): Promise<EditorialRule> {
  if (updatedInstruction) {
    const guardrail = detectGuardrailViolation(updatedInstruction);
    if (guardrail) {
      throw new Error(`Editorial rule update rejected: cannot override guardrail (${guardrail})`);
    }
  }
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const handbook = await loadHandbook(absWs, 'editorial');
    const rule = handbook.rules.find((r) => r.ruleId === ruleId);
    if (!rule) {
      throw new Error(`Editorial rule not found: ${ruleId}`);
    }
    const now = new Date().toISOString();
    rule.previousVersions.push({
      version: rule.version,
      title: rule.title,
      instruction: rule.instruction,
      status: rule.status,
      updatedAt: rule.updatedAt,
      note,
    });
    if (updatedInstruction) {
      rule.instruction = updatedInstruction;
    }
    rule.status = nextStatus;
    rule.version += 1;
    rule.updatedAt = now;
    if (nextStatus === 'adopted') {
      rule.lastConfirmedAt = now;
      rule.confirmedBy = actor;
    }
    handbook.version += 1;
    handbook.updatedAt = now;
    await atomicWriteJson(handbookPath(absWs, 'editorial'), handbook);
    return rule;
  });
}

export async function adoptEditorialRule(
  workspaceDir: string,
  ruleId: string,
  confirmedBy = 'creator',
  updatedInstruction?: string,
): Promise<EditorialRule> {
  return transitionEditorialRule(workspaceDir, ruleId, 'adopted', confirmedBy, updatedInstruction, 'adopted');
}

export async function rejectEditorialRule(
  workspaceDir: string,
  ruleId: string,
  actor = 'creator',
  note?: string,
): Promise<EditorialRule> {
  return transitionEditorialRule(workspaceDir, ruleId, 'rejected', actor, undefined, note || 'rejected');
}

export async function revokeEditorialRule(
  workspaceDir: string,
  ruleId: string,
  actor = 'creator',
  note?: string,
): Promise<EditorialRule> {
  return transitionEditorialRule(workspaceDir, ruleId, 'revoked', actor, undefined, note || 'revoked');
}

export async function rollbackEditorialRule(
  workspaceDir: string,
  ruleId: string,
  targetVersion?: number,
): Promise<EditorialRule> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const handbook = await loadHandbook(absWs, 'editorial');
    const rule = handbook.rules.find((r) => r.ruleId === ruleId);
    if (!rule) {
      throw new Error(`Editorial rule not found: ${ruleId}`);
    }
    if (rule.previousVersions.length === 0) {
      throw new Error(`Editorial rule ${ruleId} has no previous version to roll back to`);
    }
    const snap = targetVersion
      ? rule.previousVersions.find((v) => v.version === targetVersion)
      : rule.previousVersions[rule.previousVersions.length - 1];
    if (!snap) {
      throw new Error(`Target version ${targetVersion} not found for rule ${ruleId}`);
    }
    const now = new Date().toISOString();
    rule.previousVersions.push({
      version: rule.version,
      title: rule.title,
      instruction: rule.instruction,
      status: rule.status,
      updatedAt: rule.updatedAt,
      note: `before_rollback_to_v${snap.version}`,
    });
    rule.title = snap.title;
    rule.instruction = snap.instruction;
    rule.status = snap.status;
    rule.version += 1;
    rule.updatedAt = now;
    handbook.version += 1;
    handbook.updatedAt = now;
    await atomicWriteJson(handbookPath(absWs, 'editorial'), handbook);
    return rule;
  });
}

export async function getActiveEditorialRules(
  workspaceDir: string,
  filter?: { locale?: string; scopes?: RuleScope[]; nowIso?: string },
): Promise<EditorialRule[]> {
  const handbook = await loadHandbook(workspaceDir, 'editorial');
  const nowMs = Date.parse(filter?.nowIso || new Date().toISOString());
  return handbook.rules
    .filter((r) => {
      if (r.status !== 'adopted') return false;
      if (r.expiresAt && Date.parse(r.expiresAt) < nowMs) return false;
      if (filter?.locale && r.locale !== filter.locale && r.locale !== 'all') return false;
      if (filter?.scopes && filter.scopes.length > 0 && !filter.scopes.includes(r.scope)) return false;
      return true;
    })
    .sort((a, b) => RULE_SCOPE_PRECEDENCE[b.scope] - RULE_SCOPE_PRECEDENCE[a.scope]);
}

const DEFAULT_RELATIVE_SLOTS: Array<{
  offsetLabel: string;
  offsetDays: number;
  title: string;
  channel: string;
  dependsOnRelease: boolean;
}> = [
  { offsetLabel: 'T-7', offsetDays: -7, title: '功能预告与背景故事预热', channel: 'blog', dependsOnRelease: false },
  { offsetLabel: 'T-3', offsetDays: -3, title: '实测截图与边界说明核验', channel: 'internal', dependsOnRelease: false },
  { offsetLabel: 'T-1', offsetDays: -1, title: '发布日长文与社媒线程终稿冻结', channel: 'x', dependsOnRelease: true },
  { offsetLabel: 'T0', offsetDays: 0, title: 'Release 正式发布公告与演示视频', channel: 'blog', dependsOnRelease: true },
  { offsetLabel: 'T+3', offsetDays: 3, title: '核心工作流深度拆解与小红书图文', channel: 'xiaohongshu', dependsOnRelease: true },
  { offsetLabel: 'T+7', offsetDays: 7, title: '社区反馈问答与常见问题整理', channel: 'wechat', dependsOnRelease: true },
  { offsetLabel: 'T+14', offsetDays: 14, title: '真实使用案例与性能复盘', channel: 'blog', dependsOnRelease: true },
  { offsetLabel: 'T+30', offsetDays: 30, title: '月度迭代复盘与下版路线图收集', channel: 'newsletter', dependsOnRelease: true },
];

export async function generateRelativeEditorialPlan(
  workspaceDir: string,
  input: {
    planId?: string;
    productId: string;
    releaseTag: string;
    anchorDate?: string;
    delayed?: boolean;
    delayReason?: string;
  },
): Promise<ReleaseEditorialPlan> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const handbook = await loadHandbook(absWs, 'ops');
    const now = new Date().toISOString();
    const delayed = Boolean(input.delayed);
    const delayNotice = delayed
      ? `受发布延期影响（${input.delayReason || 'Release 尚未就绪'}），已自动暂停外发，待重新确认 T0。`
      : undefined;

    const slots: RelativePlanSlot[] = DEFAULT_RELATIVE_SLOTS.map((s) => ({
      slotId: `slot-${s.offsetLabel.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      offsetLabel: s.offsetLabel,
      offsetDays: s.offsetDays,
      title: s.title,
      channel: s.channel,
      dependsOnRelease: s.dependsOnRelease,
      status: delayed && s.dependsOnRelease ? 'blocked_by_delay' : 'scheduled',
      delayNotice: delayed && s.dependsOnRelease ? delayNotice : undefined,
    }));

    const planId = input.planId || `plan-${input.productId}-${input.releaseTag}`.replace(/[^a-zA-Z0-9_-]/g, '-');
    const existingIdx = handbook.plans.findIndex((p) => p.planId === planId);
    const plan: ReleaseEditorialPlan = {
      planId,
      productId: input.productId,
      releaseTag: input.releaseTag,
      anchorDate: input.anchorDate,
      delayed,
      delayReason: input.delayReason,
      createdAt: existingIdx >= 0 ? handbook.plans[existingIdx].createdAt : now,
      updatedAt: now,
      slots,
    };

    if (existingIdx >= 0) {
      handbook.plans[existingIdx] = plan;
    } else {
      handbook.plans.push(plan);
    }

    handbook.version += 1;
    handbook.updatedAt = now;
    await fs.mkdir(handbooksDir(absWs), { recursive: true });
    await atomicWriteJson(handbookPath(absWs, 'ops'), handbook);
    return plan;
  });
}

export async function exportAllHandbooks(workspaceDir: string): Promise<ExportedHandbooksBundle> {
  const [brand, products, editorial, ops] = await Promise.all([
    loadHandbook(workspaceDir, 'brand'),
    loadHandbook(workspaceDir, 'products'),
    loadHandbook(workspaceDir, 'editorial'),
    loadHandbook(workspaceDir, 'ops'),
  ]);

  const lines: string[] = [
    '# Aimake 创作者四本手册导出',
    '',
    `- 品牌手册版本：v${brand.version}（${brand.profiles.length} 个品牌）`,
    `- 产品手册版本：v${products.version}（${products.products.length} 个产品）`,
    `- 编辑手册版本：v${editorial.version}（${editorial.rules.filter((r) => r.status === 'adopted').length}/${editorial.rules.length} 条已采纳规则）`,
    `- 运营排期手册版本：v${ops.version}（${ops.plans.length} 份发布计划）`,
  ];

  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    versions: {
      brand: brand.version,
      products: products.version,
      editorial: editorial.version,
      ops: ops.version,
    },
    handbooks: { brand, products, editorial, ops },
    markdownSummary: lines.join('\n'),
  };
}
