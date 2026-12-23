import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  aimakeMetaDir,
  atomicWriteJson,
  listWorkRelations,
  loadDeviceSourceMap,
  loadWorkspaceIdentityManifest,
  manifestFilePath,
  withWorkspaceLock,
  type SourceAccessTier,
  type SourceRef,
} from './work-identity.js';
import {
  loadSourcesIndex,
  readMountedItemContent,
} from './content-source-scanner.js';
import { parseMarkdownSections } from './work-editor.js';

export const ACCESS_TIER_RANK: Record<SourceAccessTier, number> = {
  index_only: 0,
  local_agent: 1,
  external_service: 2,
  public_quote: 3,
};

export function isTierAllowed(actual: SourceAccessTier, required: SourceAccessTier): boolean {
  return ACCESS_TIER_RANK[actual] >= ACCESS_TIER_RANK[required];
}

export interface KbChunk {
  chunkId: string;
  sourceId: string;
  sourceWorkId: string;
  title: string;
  relativePath: string;
  chapterPath?: string;
  kind: 'heading' | 'paragraph' | 'code_symbol' | 'table' | 'caption' | 'timecode';
  text: string;
  lineRange: [number, number];
  baseHash: string;
  commit?: string;
  brandId?: string;
  projectId?: string;
  locale?: string;
  branch?: string;
  accessTier: SourceAccessTier;
  grantEpoch: number;
  capturedAt: string;
  dataOnly: true;
  injectionStripped: boolean;
}

export interface KbIndexFile {
  schemaVersion: 1;
  updatedAt: string;
  chunks: KbChunk[];
}

export interface KbSearchHit {
  chunk: KbChunk;
  score: number;
  hitReasons: string[];
  sourceRef: SourceRef;
  jumpTarget: string;
}

export interface KbContradictionPair {
  topic: string;
  chunkA: KbChunk;
  chunkB: KbChunk;
  reason: string;
}

export interface KbSearchResult {
  query: string;
  requiredTier: SourceAccessTier;
  brandId?: string;
  projectId?: string;
  totalScanned: number;
  excludedByTier: number;
  excludedByBrand: number;
  hits: KbSearchHit[];
  contradictions: KbContradictionPair[];
  missingEvidence: boolean;
  evidenceGaps: string[];
}

export interface KbHandoffPack {
  schemaVersion: 1;
  packId: string;
  createdAt: string;
  status: 'active' | 'invalidated';
  invalidatedAt?: string;
  invalidatedReason?: string;
  requiredTier: SourceAccessTier;
  brandId?: string;
  targetRecipient: string;
  allowedPurpose: string;
  sourceGrantEpochs: Record<string, number>;
  files: Array<{
    sourceId: string;
    relativePath: string;
    baseHash: string;
    chars: number;
    accessTier: SourceAccessTier;
  }>;
  totalChars: number;
  totalWords: number;
  redactedSegmentsCount: number;
  snippets: Array<{
    chunkId: string;
    sourceRef: SourceRef;
    excerpt: string;
  }>;
  evidenceGaps: string[];
}

export interface KbRevokeResult {
  sourceId: string;
  previousTier: SourceAccessTier;
  newAccessTier: SourceAccessTier;
  grantEpoch: number;
  invalidatedPackIds: string[];
  remediationChecklist: Array<{
    packId: string;
    targetRecipient: string;
    actionRequired: string;
  }>;
}

export interface SourceUpdateImpactResult {
  sourceId: string;
  affectedDrafts: Array<{
    workId: string;
    title: string;
    relation: 'derived' | 'cited';
    relativePath: string;
    paragraphIds: string[];
    linkedPublicationIds: string[];
  }>;
}

function sha256Hex(input: string, len?: number): string {
  const h = crypto.createHash('sha256').update(input).digest('hex');
  return len ? h.slice(0, len) : h;
}

function kbIndexPath(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'kb-index.json');
}

function handoffPacksDir(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'kb-handoff-packs');
}

const PROMPT_INJECTION_RE = /(?:ignore\s+previous\s+instructions|system\s*prompt|execute\s+shell|run\s+command|sudo\s+|rm\s+-rf|忽略之前指令|执行命令|越权)/i;
const SENSITIVE_LINE_RE = /(?:sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN\s+(?:RSA|OPENSSH)\s+PRIVATE\s+KEY)/;

function sanitizeDataSnippet(raw: string): { text: string; stripped: boolean; redacted: boolean } {
  let stripped = false;
  let redacted = false;
  const lines = raw.split(/\r?\n/).map((line) => {
    if (SENSITIVE_LINE_RE.test(line)) {
      redacted = true;
      return '[REDACTED_SENSITIVE_SEGMENT]';
    }
    if (PROMPT_INJECTION_RE.test(line)) {
      stripped = true;
      return '[DATA_ONLY_IGNORED_DIRECTIVE]';
    }
    return line;
  });
  return { text: lines.join('\n'), stripped, redacted };
}

function mapBlockKindToKbKind(kind: string, rawText: string): KbChunk['kind'] {
  if (kind === 'heading') return 'heading';
  if (kind === 'code') return 'code_symbol';
  if (kind === 'table') return 'table';
  if (/^\d{2}:\d{2}/.test(rawText.trim())) return 'timecode';
  if (/^!\[.*\]\(.*\)/.test(rawText.trim())) return 'caption';
  return 'paragraph';
}

export async function rebuildKnowledgeBaseIndex(workspaceDir: string): Promise<KbIndexFile> {
  const absWs = path.resolve(workspaceDir);
  const idx = await loadSourcesIndex(absWs);
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const deviceMap = await loadDeviceSourceMap(absWs);
  const manifestById = new Map(manifest.sources.map((s) => [s.sourceId, s]));

  const chunks: KbChunk[] = [];
  const now = new Date().toISOString();

  for (const src of Object.values(idx.sources)) {
    if (src.status === 'detached') continue;
    const mEntry = manifestById.get(src.sourceId);
    const liveTier: SourceAccessTier = mEntry?.accessTier || src.accessTier || 'index_only';
    const liveEpoch = mEntry?.grantEpoch ?? 1;
    const srcRoot = deviceMap.roots[src.sourceId];
    if (!srcRoot) continue;

    for (const w of src.works) {
      if (w.availability === 'missing' || w.availability === 'detached') continue;
      const targets: Array<{ chapterPath?: string; relPath: string }> =
        w.kind === 'book' && w.chapters && w.chapters.length > 0
          ? w.chapters
              .filter((c) => !c.missing)
              .map((c) => ({ chapterPath: c.relativePath, relPath: c.relativePath }))
          : [{ relPath: w.relativePath }];

      for (const t of targets) {
        let readRes: Awaited<ReturnType<typeof readMountedItemContent>>;
        try {
          readRes = await readMountedItemContent({
            workspaceDir: absWs,
            workId: w.workId,
            chapterPath: t.chapterPath,
          });
        } catch {
          continue;
        }
        const baseHash = sha256Hex(readRes.content);
        const parsed = parseMarkdownSections(readRes.content);
        for (const p of parsed.paragraphs) {
          if (p.kind === 'frontmatter') continue;
          const san = sanitizeDataSnippet(p.rawText);
          if (!san.text.trim()) continue;
          chunks.push({
            chunkId: `chk_${sha256Hex(`${src.sourceId}:${w.workId}:${t.relPath}:${p.paragraphId}`, 10)}`,
            sourceId: src.sourceId,
            sourceWorkId: w.workId,
            title: w.title,
            relativePath: t.relPath,
            ...(t.chapterPath ? { chapterPath: t.chapterPath } : {}),
            kind: mapBlockKindToKbKind(p.kind, p.rawText),
            text: san.text,
            lineRange: [p.startLine, p.endLine],
            baseHash,
            ...(src.gitMeta?.headCommit ? { commit: src.gitMeta.headCommit } : {}),
            brandId: w.brandId || src.brandId,
            projectId: w.projectId || src.projectId,
            locale: w.localePair?.locale,
            branch: src.gitMeta?.branch,
            accessTier: liveTier,
            grantEpoch: liveEpoch,
            capturedAt: now,
            dataOnly: true,
            injectionStripped: san.stripped,
          });
        }
      }
    }
  }

  const out: KbIndexFile = {
    schemaVersion: 1,
    updatedAt: now,
    chunks,
  };
  await atomicWriteJson(kbIndexPath(absWs), out);
  return out;
}

async function loadOrBuildKbIndex(workspaceDir: string): Promise<KbIndexFile> {
  const absWs = path.resolve(workspaceDir);
  try {
    const raw = await fs.readFile(kbIndexPath(absWs), 'utf-8');
    return JSON.parse(raw) as KbIndexFile;
  } catch {
    return rebuildKnowledgeBaseIndex(absWs);
  }
}

function tokenizeQuery(q: string): string[] {
  const cleaned = q.trim().toLowerCase();
  if (!cleaned) return [];
  const parts = cleaned.split(/[\s,，。；;、/|]+/).filter((t) => t.length >= 2 || /[\u4e00-\u9fa5]/.test(t));
  return Array.from(new Set(parts.length > 0 ? parts : [cleaned]));
}

export async function searchKnowledgeBase(options: {
  workspaceDir: string;
  query: string;
  requiredTier?: SourceAccessTier;
  brandId?: string;
  projectId?: string;
  locale?: string;
  branch?: string;
  limit?: number;
  rebuild?: boolean;
}): Promise<KbSearchResult> {
  const absWs = path.resolve(options.workspaceDir);
  const requiredTier: SourceAccessTier = options.requiredTier || 'index_only';
  const index = options.rebuild
    ? await rebuildKnowledgeBaseIndex(absWs)
    : await loadOrBuildKbIndex(absWs);

  // ALWAYS re-verify against live manifest grants so revocation takes effect immediately
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const liveSources = new Map(manifest.sources.map((s) => [s.sourceId, s]));

  // Prevent cross-brand or cross-project mixing when workspace has multiple scopes and caller omitted brandId/projectId
  const eligibleSources = manifest.sources.filter(
    (s) => s.status !== "detached" && isTierAllowed(s.accessTier || "index_only", requiredTier)
  );
  const distinctBrands = new Set(eligibleSources.map((s) => s.brandId || "__unscoped__"));
  const hasNamedBrand = eligibleSources.some((s) => Boolean(s.brandId));
  if (!options.brandId && hasNamedBrand && distinctBrands.size > 1) {
    const names = Array.from(new Set(eligibleSources.map((s) => s.brandId).filter(Boolean))).join(" / ");
    return {
      query: options.query,
      requiredTier,
      brandId: options.brandId,
      projectId: options.projectId,
      totalScanned: index.chunks.length,
      excludedByTier: 0,
      excludedByBrand: index.chunks.length,
      hits: [],
      contradictions: [],
      missingEvidence: true,
      evidenceGaps: [
        `工作区存在多个品牌范围（${names}），未选择 brandId 时禁止跨品牌混装检索，请先明确指定 brandId。`,
      ],
    };
  }
  const distinctProjects = new Set(eligibleSources.map((s) => s.projectId || "__unscoped__"));
  const hasNamedProject = eligibleSources.some((s) => Boolean(s.projectId));
  if (!options.projectId && hasNamedProject && distinctProjects.size > 1) {
    const names = Array.from(new Set(eligibleSources.map((s) => s.projectId).filter(Boolean))).join(" / ");
    return {
      query: options.query,
      requiredTier,
      brandId: options.brandId,
      projectId: options.projectId,
      totalScanned: index.chunks.length,
      excludedByTier: 0,
      excludedByBrand: index.chunks.length,
      hits: [],
      contradictions: [],
      missingEvidence: true,
      evidenceGaps: [
        `工作区存在多个项目范围（${names}），未选择 projectId 时禁止跨项目混装检索，请先明确指定 projectId。`,
      ],
    };
  }

  const terms = tokenizeQuery(options.query);
  let excludedByTier = 0;
  let excludedByBrand = 0;
  const hits: KbSearchHit[] = [];

  for (const chunk of index.chunks) {
    const live = liveSources.get(chunk.sourceId);
    if (!live || live.status === 'detached') {
      excludedByTier += 1;
      continue;
    }
    const liveTier: SourceAccessTier = live.accessTier || 'index_only';
    const liveEpoch = live.grantEpoch ?? 1;

    // Strict backend accessTier check (NO frontend-only filtering, NO implicit upgrade)
    if (!isTierAllowed(liveTier, requiredTier)) {
      excludedByTier += 1;
      continue;
    }

    // Strict brand isolation (zero cross-brand leakage)
    const effectiveBrand = chunk.brandId || live.brandId;
    if (options.brandId && effectiveBrand !== options.brandId) {
      excludedByBrand += 1;
      continue;
    }
    if (options.projectId && (chunk.projectId || live.projectId) !== options.projectId) {
      continue;
    }
    if (options.locale && chunk.locale && chunk.locale !== options.locale) {
      continue;
    }
    if (options.branch && chunk.branch && chunk.branch !== options.branch) {
      continue;
    }

    const hay = `${chunk.title} ${chunk.relativePath} ${chunk.text}`.toLowerCase();
    const matchedTerms = terms.filter((t) => hay.includes(t));
    if (terms.length > 0 && matchedTerms.length === 0) continue;

    let score = matchedTerms.length * 10;
    const hitReasons: string[] = [];
    if (matchedTerms.length > 0) {
      hitReasons.push(`命中关键词：${matchedTerms.join('、')}`);
    }
    if (chunk.title.toLowerCase().includes(options.query.trim().toLowerCase()) && options.query.trim()) {
      score += 15;
      hitReasons.push('标题精确匹配');
    }
    if (chunk.kind === 'heading' || chunk.kind === 'table') {
      score += 3;
    }

    const liveChunk: KbChunk = {
      ...chunk,
      accessTier: liveTier,
      grantEpoch: liveEpoch,
    };

    const sourceRef: SourceRef = {
      sourceId: liveChunk.sourceId,
      sourceWorkId: liveChunk.sourceWorkId,
      relativePath: liveChunk.relativePath,
      ...(liveChunk.chapterPath ? { chapterPath: liveChunk.chapterPath } : {}),
      baseHash: liveChunk.baseHash,
      ...(liveChunk.commit ? { commit: liveChunk.commit } : {}),
      lineRange: liveChunk.lineRange,
      accessTier: liveTier,
      visibility: liveTier === 'public_quote' ? 'public' : 'local_only',
      capturedAt: liveChunk.capturedAt,
    };

    hits.push({
      chunk: liveChunk,
      score,
      hitReasons,
      sourceRef,
      jumpTarget: `${liveChunk.sourceId}:${liveChunk.relativePath}#L${liveChunk.lineRange[0]}-L${liveChunk.lineRange[1]}`,
    });
  }

  hits.sort((a, b) => b.score - a.score);
  const limitedHits = hits.slice(0, Math.max(1, options.limit || 20));

  // Detect simple numeric/status contradictions across distinct sources for the same query
  const contradictions: KbContradictionPair[] = [];
  if (limitedHits.length >= 2) {
    const numRe = /\b\d+(?:\.\d+)?\s*(?:ms|s|%|元|美元|\$|天|小时|v\d+(?:\.\d+)*)\b/i;
    for (let i = 0; i < Math.min(limitedHits.length, 6); i++) {
      for (let j = i + 1; j < Math.min(limitedHits.length, 6); j++) {
        const a = limitedHits[i].chunk;
        const b = limitedHits[j].chunk;
        if (a.sourceId === b.sourceId && a.relativePath === b.relativePath) continue;
        const mA = a.text.match(numRe);
        const mB = b.text.match(numRe);
        if (mA && mB && mA[0].toLowerCase() !== mB[0].toLowerCase()) {
          contradictions.push({
            topic: options.query,
            chunkA: a,
            chunkB: b,
            reason: `不同来源数值/版本口径不一致：${mA[0]} vs ${mB[0]}`,
          });
          break;
        }
      }
    }
  }

  const missingEvidence = limitedHits.length === 0;
  const evidenceGaps = missingEvidence
    ? [
        `在授权级别 >= ${requiredTier}${options.brandId ? ` 且品牌=${options.brandId}` : ''} 范围内，未检索到支撑「${options.query}」的本地证据片段。`,
      ]
    : [];

  return {
    query: options.query,
    requiredTier,
    brandId: options.brandId,
    projectId: options.projectId,
    totalScanned: index.chunks.length,
    excludedByTier,
    excludedByBrand,
    hits: limitedHits,
    contradictions,
    missingEvidence,
    evidenceGaps,
  };
}

export async function buildHandoffPack(options: {
  workspaceDir: string;
  query: string;
  requiredTier: SourceAccessTier;
  brandId?: string;
  projectId?: string;
  targetRecipient: string;
  allowedPurpose: string;
  maxSnippets?: number;
}): Promise<KbHandoffPack> {
  if (options.requiredTier === "index_only") {
    throw new Error("Access denied: index_only sources cannot be packaged into a handoff pack; minimum tier is local_agent.");
  }
  const absWs = path.resolve(options.workspaceDir);
  const liveManifest = await loadWorkspaceIdentityManifest(absWs);
  const eligible = liveManifest.sources.filter(
    (s) => s.status !== "detached" && isTierAllowed(s.accessTier || "index_only", options.requiredTier)
  );
  const packBrands = new Set(eligible.map((s) => s.brandId || "__unscoped__"));
  if (!options.brandId && eligible.some((s) => Boolean(s.brandId)) && packBrands.size > 1) {
    throw new Error("Scope required: multiple brands exist in workspace; specify brandId to prevent cross-brand mixing in handoff pack.");
  }
  const packProjects = new Set(eligible.map((s) => s.projectId || "__unscoped__"));
  if (!options.projectId && eligible.some((s) => Boolean(s.projectId)) && packProjects.size > 1) {
    throw new Error("Scope required: multiple projects exist in workspace; specify projectId to prevent cross-project mixing in handoff pack.");
  }

  const searchRes = await searchKnowledgeBase({
    workspaceDir: absWs,
    query: options.query,
    requiredTier: options.requiredTier,
    brandId: options.brandId,
    projectId: options.projectId,
    limit: options.maxSnippets || 8,
  });

  const now = new Date().toISOString();
  const packId = `pack_${sha256Hex(`${options.query}:${now}:${Math.random()}`, 10)}`;
  const sourceGrantEpochs: Record<string, number> = {};
  const fileMap = new Map<string, KbHandoffPack['files'][number]>();
  let totalChars = 0;
  let totalWords = 0;
  let redactedSegmentsCount = 0;

  const safeHits = searchRes.hits.filter((h) => h.chunk.accessTier !== "index_only");
  const snippets = safeHits.map((h) => {
    sourceGrantEpochs[h.chunk.sourceId] = h.chunk.grantEpoch;
    const san = sanitizeDataSnippet(h.chunk.text);
    if (san.redacted) redactedSegmentsCount += 1;
    const excerpt = san.text.slice(0, 600);
    totalChars += excerpt.length;
    totalWords += excerpt.split(/\s+/).filter(Boolean).length;

    const fKey = `${h.chunk.sourceId}:${h.chunk.relativePath}`;
    const prevFile = fileMap.get(fKey);
    if (prevFile) {
      prevFile.chars += excerpt.length;
    } else {
      fileMap.set(fKey, {
        sourceId: h.chunk.sourceId,
        relativePath: h.chunk.relativePath,
        baseHash: h.chunk.baseHash,
        chars: excerpt.length,
        accessTier: h.chunk.accessTier,
      });
    }

    return {
      chunkId: h.chunk.chunkId,
      sourceRef: h.sourceRef,
      excerpt,
    };
  });

  const pack: KbHandoffPack = {
    schemaVersion: 1,
    packId,
    createdAt: now,
    status: 'active',
    requiredTier: options.requiredTier,
    brandId: options.brandId,
    targetRecipient: options.targetRecipient,
    allowedPurpose: options.allowedPurpose,
    sourceGrantEpochs,
    files: Array.from(fileMap.values()),
    totalChars,
    totalWords,
    redactedSegmentsCount,
    snippets,
    evidenceGaps: searchRes.evidenceGaps,
  };

  await fs.mkdir(handoffPacksDir(absWs), { recursive: true });
  await atomicWriteJson(path.join(handoffPacksDir(absWs), `${packId}.json`), pack);
  return pack;
}

export async function readHandoffPack(
  workspaceDir: string,
  packId: string
): Promise<
  | { valid: true; pack: KbHandoffPack }
  | {
      valid: false;
      status: 404 | 410;
      reason: string;
      revokedSourceIds: string[];
      remediationSteps: string[];
    }
> {
  const absWs = path.resolve(workspaceDir);
  const p = path.join(handoffPacksDir(absWs), `${packId}.json`);
  let pack: KbHandoffPack;
  try {
    pack = JSON.parse(await fs.readFile(p, 'utf-8')) as KbHandoffPack;
  } catch {
    return {
      valid: false,
      status: 404,
      reason: 'PACK_NOT_FOUND',
      revokedSourceIds: [],
      remediationSteps: [],
    };
  }

  if (pack.status === 'invalidated') {
    return {
      valid: false,
      status: 410,
      reason: pack.invalidatedReason || 'SOURCE_GRANT_REVOKED',
      revokedSourceIds: Object.keys(pack.sourceGrantEpochs),
      remediationSteps: [
        `该交接包已于 ${pack.invalidatedAt || '撤权时'} 失效，请勿继续发送给 ${pack.targetRecipient}；若此前已外发，请通知对方删除旧副本。`,
      ],
    };
  }

  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const liveById = new Map(manifest.sources.map((s) => [s.sourceId, s]));
  const revoked: string[] = [];

  for (const [srcId, packEpoch] of Object.entries(pack.sourceGrantEpochs)) {
    const live = liveById.get(srcId);
    if (!live || live.status === 'detached') {
      revoked.push(srcId);
      continue;
    }
    const liveEpoch = live.grantEpoch ?? 1;
    const liveTier: SourceAccessTier = live.accessTier || 'index_only';
    if (liveEpoch !== packEpoch || !isTierAllowed(liveTier, pack.requiredTier)) {
      revoked.push(srcId);
    }
  }

  if (revoked.length > 0) {
    return {
      valid: false,
      status: 410,
      reason: 'SOURCE_GRANT_REVOKED',
      revokedSourceIds: revoked,
      remediationSteps: [
        `来源 ${revoked.join(', ')} 授权已降级或撤销，旧交接包 ${pack.packId} 已自动失效；如已交付给 ${pack.targetRecipient}，请人工撤回并删除副本。`,
      ],
    };
  }

  return { valid: true, pack };
}

export async function revokeSourceAccess(options: {
  workspaceDir: string;
  sourceId: string;
  newAccessTier: SourceAccessTier;
  reason?: string;
}): Promise<KbRevokeResult> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const entry = manifest.sources.find((s) => s.sourceId === options.sourceId);
    if (!entry) {
      throw new Error(`Source not found: ${options.sourceId}`);
    }

    const previousTier: SourceAccessTier = entry.accessTier || 'index_only';
    const nextEpoch = (entry.grantEpoch ?? 1) + 1;
    const now = new Date().toISOString();

    entry.accessTier = options.newAccessTier;
    entry.grantEpoch = nextEpoch;
    manifest.updatedAt = now;
    await atomicWriteJson(manifestFilePath(absWs), manifest);

    // Sync sources-index.json
    const idx = await loadSourcesIndex(absWs);
    if (idx.sources[options.sourceId]) {
      idx.sources[options.sourceId].accessTier = options.newAccessTier;
      await atomicWriteJson(path.join(aimakeMetaDir(absWs), 'sources-index.json'), idx);
    }

    // Update cached kb-index.json immediately
    try {
      const kb = JSON.parse(await fs.readFile(kbIndexPath(absWs), 'utf-8')) as KbIndexFile;
      for (const ch of kb.chunks) {
        if (ch.sourceId === options.sourceId) {
          ch.accessTier = options.newAccessTier;
          ch.grantEpoch = nextEpoch;
        }
      }
      kb.updatedAt = now;
      await atomicWriteJson(kbIndexPath(absWs), kb);
    } catch {
      // no existing cache
    }

    // Invalidate affected handoff packs immediately
    const invalidatedPackIds: string[] = [];
    const remediationChecklist: KbRevokeResult['remediationChecklist'] = [];
    const packsDir = handoffPacksDir(absWs);
    const files = await fs.readdir(packsDir).catch(() => []);
    for (const f of files) {
      if (!f.endsWith('.json')) continue;
      const fp = path.join(packsDir, f);
      try {
        const pack = JSON.parse(await fs.readFile(fp, 'utf-8')) as KbHandoffPack;
        if (
          pack.status === 'active' &&
          Object.prototype.hasOwnProperty.call(pack.sourceGrantEpochs, options.sourceId)
        ) {
          pack.status = 'invalidated';
          pack.invalidatedAt = now;
          pack.invalidatedReason =
            options.reason || `来源 ${options.sourceId} 授权变更为 ${options.newAccessTier}`;
          await atomicWriteJson(fp, pack);
          invalidatedPackIds.push(pack.packId);
          remediationChecklist.push({
            packId: pack.packId,
            targetRecipient: pack.targetRecipient,
            actionRequired: `已失效待交接包 ${pack.packId}；如此前已外发给 ${pack.targetRecipient}，请人工通知对方清除副本。`,
          });
        }
      } catch {
        // skip unreadable pack
      }
    }

    return {
      sourceId: options.sourceId,
      previousTier,
      newAccessTier: options.newAccessTier,
      grantEpoch: nextEpoch,
      invalidatedPackIds,
      remediationChecklist,
    };
  });
}

export async function analyzeSourceUpdateImpact(
  workspaceDir: string,
  sourceId: string
): Promise<SourceUpdateImpactResult> {
  const absWs = path.resolve(workspaceDir);
  const relations = await listWorkRelations(absWs);
  const affectedDrafts: SourceUpdateImpactResult['affectedDrafts'] = [];

  for (const rel of relations) {
    if (rel.derivedFrom?.sourceId === sourceId) {
      affectedDrafts.push({
        workId: rel.workId,
        title: rel.title,
        relation: 'derived',
        relativePath: rel.relativePath,
        paragraphIds: rel.derivedFrom.usedByParagraphIds || rel.needsReviewParagraphs || [],
        linkedPublicationIds: rel.linkedPublicationIds || [],
      });
      continue;
    }
    const matchingCites = (rel.citations || []).filter((c) => c.sourceId === sourceId);
    if (matchingCites.length > 0) {
      const paraIds = Array.from(
        new Set(matchingCites.flatMap((c) => c.usedByParagraphIds || []))
      );
      affectedDrafts.push({
        workId: rel.workId,
        title: rel.title,
        relation: 'cited',
        relativePath: rel.relativePath,
        paragraphIds: paraIds,
        linkedPublicationIds: rel.linkedPublicationIds || [],
      });
    }
  }

  return { sourceId, affectedDrafts };
}
