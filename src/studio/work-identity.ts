import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { scanCreatorWorks, type CreatorWorkPack } from './works-hub.js';
import { loadV3Assets, type StudioAsset } from './v3-media-hub.js';
import { readLedgerEvents, type CreatorLedgerEvent } from './creator-ledger.js';

export type ManuscriptState = 'idea' | 'draft' | 'review' | 'final' | 'archived';
export type EditionReviewState = 'generating' | 'review' | 'approved' | 'rejected' | 'needs_recheck';
export type PublicationState =
  | 'planned'
  | 'platform_draft'
  | 'awaiting_confirm'
  | 'sending'
  | 'verified'
  | 'unknown'
  | 'failed';

export type WorkKind = 'article' | 'deck' | 'book' | 'work-pack' | 'media' | 'source-doc' | 'code-evidence';
export type SourceAccessTier = 'index_only' | 'local_agent' | 'external_service' | 'public_quote';
export type SourceAvailability = 'active' | 'missing' | 'detached' | 'offline';
export type MediaRole = 'raw' | 'subtitle' | 'preview' | 'final';
export type EvidenceLevel = 'proposal' | 'code_exists' | 'tested' | 'released' | 'user_verified';

export interface SourceSubpathRule {
  subpath: string;
  projectId?: string;
  brandId?: string;
  kindHint?: WorkKind;
}

export interface SourceGitMeta {
  isGitRepo: boolean;
  remoteId?: string;
  branch?: string;
  dirty?: boolean;
  headCommit?: string;
}

export interface BookChapterRef {
  id: string;
  title: string;
  section: 'front' | 'part' | 'chapter';
  relativePath: string;
  headingAnchor?: string;
  missing?: boolean;
}

export interface LinkedMediaPointer {
  id: string;
  role: MediaRole;
  relativePath: string;
  sizeBytes?: number;
  lfsPointer?: boolean;
  lfsOid?: string;
  lfsSize?: number;
  missing?: boolean;
}

export interface WorkLicenseMeta {
  licenseFile?: string;
  attribution?: string;
  codeLicense?: string;
}

export interface WorkLocalePair {
  locale: string;
  pairedWorkId?: string;
  pairedRelativePath?: string;
  confirmed: boolean;
}

export interface SourceRef {
  sourceId: string;
  sourceWorkId?: string;
  relativePath: string;
  chapterPath?: string;
  baseHash: string;
  commit?: string;
  lineRange?: [number, number];
  timeRange?: [number, number];
  author?: string;
  accessTier: SourceAccessTier;
  visibility?: 'local_only' | 'shared' | 'public';
  capturedAt: string;
  reviewDueAt?: string;
  usedByParagraphIds?: string[];
}

export interface PortableSourceEntry {
  sourceId: string;
  label: string;
  kind: 'workspace' | 'content_dir' | 'legacy_assets';
  readOnly: boolean;
  addedAt: string;
  accessTier?: SourceAccessTier;
  grantEpoch?: number;
  status?: 'active' | 'detached' | 'offline';
  projectId?: string;
  brandId?: string;
  gitMeta?: SourceGitMeta;
  subpathRules?: SourceSubpathRule[];
  lastScannedAt?: string;
}

export interface WorkRevisionRecord {
  revId: string;
  contentHash: string;
  createdAt: string;
  author?: string;
}

export interface WorkEditionRecord {
  editionId: string;
  baseRev: string;
  channel: string;
  locale: string;
  reviewState: EditionReviewState;
  publicationState: PublicationState;
}

export interface WorkRelationRecord {
  schemaVersion: 1;
  workId: string; // Stable UUID
  legacySlug: string;
  partitionedSlug: string; // `${sourceId}:${legacySlug}`
  sourceId: string;
  relativePath: string; // POSIX relative path inside source root
  title: string;
  kind: WorkKind;
  projectId?: string;
  manuscriptState: ManuscriptState;
  revisions: WorkRevisionRecord[];
  editions: WorkEditionRecord[];
  linkedAssetIds: string[];
  linkedSlotIds: string[];
  linkedPublicationIds: string[];
  availability?: SourceAvailability;
  contentFingerprint?: string;
  baselineHash?: string;
  externalModified?: boolean;
  licenseMeta?: WorkLicenseMeta;
  localePair?: WorkLocalePair;
  siteRoute?: string;
  customComponents?: string[];
  evidenceLevel?: EvidenceLevel;
  chapters?: BookChapterRef[];
  linkedMedia?: LinkedMediaPointer[];
  internalOnly?: boolean;
  brandId?: string;
  productId?: string;
  attributionMode?: 'personal' | 'product';
  releaseTag?: string;
  derivedFrom?: SourceRef;
  citations?: SourceRef[];
  needsReviewParagraphs?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ImportedEventRecord {
  importKey: string;
  originalEventId?: string;
  source: string;
  workId: string;
  legacySlug: string;
  timezone?: string;
  raw: Record<string, unknown>;
  importedAt: string;
}

export interface MigrationCheckpoint {
  status: 'idle' | 'in_progress' | 'completed';
  processedWorkKeys: string[];
  processedEventKeys: string[];
  updatedAt: string;
}

export interface WorkspaceIdentityManifest {
  schemaVersion: 1;
  readModelEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  rolledBackAt?: string;
  sources: PortableSourceEntry[];
  slugToWorkId: Record<string, string>; // `${sourceId}:${legacySlug}` -> workId
  assetToWorkId: Record<string, string>; // assetId -> workId
  legacySlugIndex: Record<string, string[]>; // legacySlug -> [workId, ...]
  checkpoint?: MigrationCheckpoint;
}

export interface DeviceSourceMap {
  schemaVersion: 1;
  roots: Record<string, string>; // sourceId -> absolute local path
  updatedAt: string;
}

export interface MigrationConflict {
  kind: 'slug_collision' | 'unmatched_event_work' | 'missing_event_id';
  key: string;
  detail: string;
}

export interface MigrationPlanCounts {
  sources: number;
  worksTotal: number;
  newWorks: number;
  existingWorks: number;
  assetsTotal: number;
  eventsTotal: number;
  newEvents: number;
  duplicateEvents: number;
  conflicts: number;
}

export interface MigrationPlanResult {
  ok: true;
  dryRun: boolean;
  managementRoot: string;
  counts: MigrationPlanCounts;
  mappings: Array<{
    workId: string;
    legacySlug: string;
    sourceId: string;
    relativePath: string;
    title: string;
    action: 'create' | 'reuse';
  }>;
  conflicts: MigrationConflict[];
  resumedFromCheckpoint?: boolean;
}

function toPosixRel(fromDir: string, targetPath: string): string {
  const rel = path.relative(fromDir, targetPath);
  return rel.split(path.sep).join('/');
}

function sha256Short(input: string, len = 12): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, len);
}

export function computeSourceId(absDir: string, kind: PortableSourceEntry['kind']): string {
  if (kind === 'legacy_assets') return 'src_legacy_assets';
  const normalized = path.resolve(absDir);
  return `src_${sha256Short(normalized, 10)}`;
}

export function computeEventImportKey(event: Record<string, unknown>, source: string): string {
  const explicitId =
    (typeof event.eventId === 'string' && event.eventId.trim()) ||
    (typeof event.id === 'string' && event.id.trim()) ||
    '';
  if (explicitId) {
    return `ev_${sha256Short(`${source}:id:${explicitId}`, 16)}`;
  }
  const rawKey = [
    source,
    String(event.kind || event.type || ''),
    String(event.workId || ''),
    String(event.platform || ''),
    String(event.status || ''),
    String(event.ts || event.scheduledDate || event.scheduledAt || event.publishedAt || event.recordedAt || event.createdAt || ''),
    String(event.window || ''),
    String(event.postUrl || event.url || ''),
    String(event.postId || ''),
    String(event.account || event.accountId || ''),
    String(event.title || ''),
    JSON.stringify(Object.entries((event.metrics || {}) as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))),
  ].join('|');
  return `ev_${sha256Short(rawKey, 16)}`;
}

export function aimakeMetaDir(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake');
}

export function manifestFilePath(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'workspace-manifest.json');
}

export function deviceMapFilePath(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'device-source-map.json');
}

export function worksMetaDir(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'works');
}

function importedEventsFilePath(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'imported-events.jsonl');
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

const workspaceWriteLocks = new Map<string, Promise<void>>();

export async function withWorkspaceLock<T>(workspaceDir: string, fn: () => Promise<T>): Promise<T> {
  const key = path.resolve(workspaceDir);
  const prev = workspaceWriteLocks.get(key) || Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const queued = prev.then(() => next);
  workspaceWriteLocks.set(key, queued);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (workspaceWriteLocks.get(key) === queued) {
      workspaceWriteLocks.delete(key);
    }
  }
}

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  await fs.rename(tmp, filePath);
}

export async function loadWorkspaceIdentityManifest(
  workspaceDir: string
): Promise<WorkspaceIdentityManifest> {
  const existing = await readJsonSafe<WorkspaceIdentityManifest>(manifestFilePath(workspaceDir));
  if (existing && existing.schemaVersion === 1) {
    return {
      ...existing,
      sources: Array.isArray(existing.sources) ? existing.sources : [],
      slugToWorkId: existing.slugToWorkId || {},
      assetToWorkId: existing.assetToWorkId || {},
      legacySlugIndex: existing.legacySlugIndex || {},
    };
  }
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    readModelEnabled: true,
    createdAt: now,
    updatedAt: now,
    sources: [],
    slugToWorkId: {},
    assetToWorkId: {},
    legacySlugIndex: {},
  };
}

export async function loadDeviceSourceMap(workspaceDir: string): Promise<DeviceSourceMap> {
  const existing = await readJsonSafe<DeviceSourceMap>(deviceMapFilePath(workspaceDir));
  if (existing && existing.schemaVersion === 1) {
    return existing;
  }
  return {
    schemaVersion: 1,
    roots: {},
    updatedAt: new Date().toISOString(),
  };
}

async function readImportedEvents(workspaceDir: string): Promise<ImportedEventRecord[]> {
  try {
    const raw = await fs.readFile(importedEventsFilePath(workspaceDir), 'utf-8');
    const out: ImportedEventRecord[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        out.push(JSON.parse(trimmed) as ImportedEventRecord);
      } catch {
        // skip malformed line
      }
    }
    return out;
  } catch {
    return [];
  }
}

interface WorkRelationsCacheEntry {
  dirMtimeMs: number;
  dirCtimeMs: number;
  manifestUpdatedAt: string;
  fileCount: number;
  records: WorkRelationRecord[];
}

const workRelationsCache = new Map<string, WorkRelationsCacheEntry>();
const workRelationsInflight = new Map<string, Promise<WorkRelationRecord[]>>();

export function invalidateWorkRelationsCache(workspaceDir?: string): void {
  if (!workspaceDir) {
    workRelationsCache.clear();
    return;
  }
  workRelationsCache.delete(path.resolve(workspaceDir));
}

export async function listWorkRelations(workspaceDir: string): Promise<WorkRelationRecord[]> {
  const absWs = path.resolve(workspaceDir);
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  if (manifest.readModelEnabled === false) return [];
  const dir = worksMetaDir(absWs);
  let dirStat: { mtimeMs: number; ctimeMs: number };
  try {
    dirStat = await fs.stat(dir);
  } catch {
    workRelationsCache.delete(absWs);
    return [];
  }
  const cached = workRelationsCache.get(absWs);
  if (
    cached &&
    cached.dirMtimeMs === dirStat.mtimeMs &&
    cached.dirCtimeMs === dirStat.ctimeMs &&
    cached.manifestUpdatedAt === manifest.updatedAt
  ) {
    return cached.records;
  }
  const inflight = workRelationsInflight.get(absWs);
  if (inflight) return inflight;

  const task = (async (): Promise<WorkRelationRecord[]> => {
    try {
      const entries = (await fs.readdir(dir)).filter((name) => name.endsWith('.json'));
      const out: WorkRelationRecord[] = [];
      const BATCH_SIZE = 64;
      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const chunk = entries.slice(i, i + BATCH_SIZE);
        const recs = await Promise.all(
          chunk.map((name) => readJsonSafe<WorkRelationRecord>(path.join(dir, name)))
        );
        for (const rec of recs) {
          if (rec && rec.workId) out.push(rec);
        }
      }
      out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      workRelationsCache.set(absWs, {
        dirMtimeMs: dirStat.mtimeMs,
        dirCtimeMs: dirStat.ctimeMs,
        manifestUpdatedAt: manifest.updatedAt,
        fileCount: entries.length,
        records: out,
      });
      return out;
    } catch {
      return [];
    } finally {
      workRelationsInflight.delete(absWs);
    }
  })();

  workRelationsInflight.set(absWs, task);
  return task;
}

export async function resolveWorkIdentity(
  workspaceDir: string,
  idOrSlug: string
): Promise<WorkRelationRecord | null> {
  const key = idOrSlug.trim();
  if (!key || key.includes('/') || key.includes('\\')) return null;
  const manifest = await loadWorkspaceIdentityManifest(workspaceDir);
  if (manifest.readModelEnabled === false) return null;

  const directPath = path.join(worksMetaDir(workspaceDir), `${key}.json`);
  const direct = await readJsonSafe<WorkRelationRecord>(directPath);
  if (direct) return direct;

  const mappedId =
    manifest.slugToWorkId[key] ||
    manifest.assetToWorkId[key] ||
    (manifest.legacySlugIndex[key]?.length === 1 ? manifest.legacySlugIndex[key][0] : undefined);
  if (mappedId) {
    return readJsonSafe<WorkRelationRecord>(path.join(worksMetaDir(workspaceDir), `${mappedId}.json`));
  }

  return null;
}

export async function registerWorkInManifest(
  workspaceDir: string,
  input: {
    sourceDir: string;
    sourceKind: PortableSourceEntry['kind'];
    legacySlug: string;
    relativePath: string;
    title: string;
    kind: WorkKind;
    projectId?: string;
    contentHash: string;
    linkedAssetId?: string;
    author?: string;
  }
): Promise<WorkRelationRecord> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
  const absSource = path.resolve(input.sourceDir);
  const sourceId = computeSourceId(absSource, input.sourceKind);
  const normRel = input.relativePath.split(path.sep).join('/');
  const partitionedSlug = `${sourceId}:${normRel}`;
  const now = new Date().toISOString();

  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const deviceMap = await loadDeviceSourceMap(absWs);

  if (!manifest.sources.some((s) => s.sourceId === sourceId)) {
    manifest.sources.push({
      sourceId,
      label: path.basename(absSource) || sourceId,
      kind: input.sourceKind,
      readOnly: input.sourceKind !== 'workspace',
      addedAt: now,
    });
  }
  deviceMap.roots[sourceId] = absSource;
  deviceMap.updatedAt = now;

  let workId = manifest.slugToWorkId[partitionedSlug];
  let existing: WorkRelationRecord | null = null;
  if (workId) {
    existing = await readJsonSafe<WorkRelationRecord>(path.join(worksMetaDir(absWs), `${workId}.json`));
  }
  if (!workId) {
    workId = crypto.randomUUID();
  }

  const latestRev = existing?.revisions[existing.revisions.length - 1];
  const revisions: WorkRevisionRecord[] = existing ? [...existing.revisions] : [];
  if (!latestRev || latestRev.contentHash !== input.contentHash) {
    revisions.push({
      revId: `rev_${sha256Short(`${workId}:${input.contentHash}:${revisions.length}`, 10)}`,
      contentHash: input.contentHash,
      createdAt: now,
      author: input.author,
    });
  }

  const linkedAssetIds = new Set(existing?.linkedAssetIds || []);
  if (input.linkedAssetId) {
    linkedAssetIds.add(input.linkedAssetId);
    manifest.assetToWorkId[input.linkedAssetId] = workId;
  }

  const record: WorkRelationRecord = {
    schemaVersion: 1,
    workId,
    legacySlug: input.legacySlug,
    partitionedSlug,
    sourceId,
    relativePath: input.relativePath,
    title: input.title,
    kind: input.kind,
    projectId: input.projectId || existing?.projectId,
    manuscriptState: existing?.manuscriptState || 'draft',
    revisions,
    editions: existing?.editions || [],
    linkedAssetIds: Array.from(linkedAssetIds),
    linkedSlotIds: existing?.linkedSlotIds || [],
    linkedPublicationIds: existing?.linkedPublicationIds || [],
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  manifest.slugToWorkId[partitionedSlug] = workId;
  const legacyList = new Set(manifest.legacySlugIndex[input.legacySlug] || []);
  legacyList.add(workId);
  manifest.legacySlugIndex[input.legacySlug] = Array.from(legacyList);
  manifest.readModelEnabled = true;
  manifest.updatedAt = now;

  await atomicWriteJson(path.join(worksMetaDir(absWs), `${workId}.json`), record);
  await atomicWriteJson(manifestFilePath(absWs), manifest);
  await atomicWriteJson(deviceMapFilePath(absWs), deviceMap);
  invalidateWorkRelationsCache(absWs);
  return record;
  });
}

interface DiscoveredWorkCandidate {
  sourceDir: string;
  sourceId: string;
  sourceKind: PortableSourceEntry['kind'];
  legacySlug: string;
  collisionKey?: string;
  partitionedSlug: string;
  relativePath: string;
  title: string;
  kind: WorkKind;
  projectId?: string;
  contentHash: string;
  linkedAssetId?: string;
}

async function discoverCandidates(options: {
  workspaceDir: string;
  contentSources?: string[];
  ledgerPath?: string;
}): Promise<{
  candidates: DiscoveredWorkCandidate[];
  assets: StudioAsset[];
  events: CreatorLedgerEvent[];
  sourceDirs: Array<{ sourceId: string; absDir: string; kind: PortableSourceEntry['kind'] }>;
}> {
  const absWs = path.resolve(options.workspaceDir);
  const scanned = await scanCreatorWorks({
    workspaceDir: absWs,
    contentSources: options.contentSources,
    bypassCache: true,
  });
  const assets = (await loadV3Assets(absWs)).assets || [];
  const events = options.ledgerPath ? await readLedgerEvents(options.ledgerPath) : [];

  const sourceDirs: Array<{ sourceId: string; absDir: string; kind: PortableSourceEntry['kind'] }> = [];
  const seenSources = new Set<string>();
  const addSource = (absDir: string, kind: PortableSourceEntry['kind']) => {
    const resolved = path.resolve(absDir);
    const sid = computeSourceId(resolved, kind);
    if (!seenSources.has(sid)) {
      seenSources.add(sid);
      sourceDirs.push({ sourceId: sid, absDir: resolved, kind });
    }
    return sid;
  };

  addSource(absWs, 'workspace');
  addSource(path.join(absWs, 'works'), 'workspace');
  addSource(path.join(absWs, 'decks'), 'workspace');
  for (const s of [...scanned.contentDirs, ...(options.contentSources || [])]) {
    if (s && s.trim()) addSource(s.trim(), 'content_dir');
  }

  const candidates: DiscoveredWorkCandidate[] = [];
  const seenPartitioned = new Set<string>();

  const findOwningSource = (
    targetDir: string
  ): { sourceId: string; absDir: string; kind: PortableSourceEntry['kind'] } => {
    const absTarget = path.resolve(targetDir);
    let best = sourceDirs[0];
    let bestLen = -1;
    for (const s of sourceDirs) {
      if (
        (absTarget === s.absDir || absTarget.startsWith(s.absDir + path.sep)) &&
        s.absDir.length > bestLen
      ) {
        best = s;
        bestLen = s.absDir.length;
      }
    }
    return best;
  };

  for (const w of scanned.works as CreatorWorkPack[]) {
    const owner = findOwningSource(w.dirPath);
    const relDir = toPosixRel(owner.absDir, w.dirPath);
    const rawFolderName = path.basename(w.dirPath);
    const partitionedSlug = `${owner.sourceId}:${relDir}`;
    if (seenPartitioned.has(partitionedSlug)) continue;
    seenPartitioned.add(partitionedSlug);
    const hashInput = JSON.stringify({
      title: w.title,
      channels: Object.keys(w.channels || {}).sort(),
      updatedAt: w.updatedAt,
      rel: relDir,
    });
    candidates.push({
      sourceDir: owner.absDir,
      sourceId: owner.sourceId,
      sourceKind: owner.kind,
      legacySlug: rawFolderName,
      collisionKey: rawFolderName,
      partitionedSlug,
      relativePath: relDir,
      title: w.title,
      kind: 'work-pack',
      contentHash: sha256Short(hashInput, 16),
    });
  }

  for (const asset of assets) {
    const owner = findOwningSource(path.dirname(asset.filePath || absWs));
    const legacySlug = asset.filePath ? path.basename(asset.filePath, '.deck.md') : asset.id;
    const rel = asset.filePath ? toPosixRel(owner.absDir, asset.filePath) : asset.id;
    const partitionedSlug = `${owner.sourceId}:${rel}`;
    if (seenPartitioned.has(partitionedSlug)) continue;
    seenPartitioned.add(partitionedSlug);
    candidates.push({
      sourceDir: owner.absDir,
      sourceId: owner.sourceId,
      sourceKind: owner.kind,
      legacySlug,
      partitionedSlug,
      relativePath: rel,
      title: asset.title,
      kind: asset.kind === 'deck' ? 'deck' : 'media',
      projectId: asset.productId,
      contentHash: sha256Short(`${asset.id}:${asset.title}:${asset.updatedAt}`, 16),
      linkedAssetId: asset.id,
    });
  }

  return { candidates, assets, events, sourceDirs };
}

export async function planWorkspaceMigration(options: {
  workspaceDir: string;
  contentSources?: string[];
  ledgerPath?: string;
}): Promise<MigrationPlanResult> {
  const absWs = path.resolve(options.workspaceDir);
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const existingEvents = await readImportedEvents(absWs);
  const existingEventKeys = new Set(existingEvents.map((e) => e.importKey));

  const { candidates, assets, events, sourceDirs } = await discoverCandidates(options);

  const conflicts: MigrationConflict[] = [];
  const slugOwners = new Map<string, string[]>();
  const mappings: MigrationPlanResult['mappings'] = [];

  let newWorks = 0;
  let existingWorks = 0;

  for (const c of candidates) {
    const baseSlug = c.collisionKey || (c.legacySlug.includes('/') ? c.legacySlug.split('/').pop()! : c.legacySlug);
    const owners = slugOwners.get(baseSlug) || [];
    owners.push(c.sourceId);
    slugOwners.set(baseSlug, owners);

    const existingId = manifest.slugToWorkId[c.partitionedSlug] || (c.linkedAssetId ? manifest.assetToWorkId[c.linkedAssetId] : undefined);
    if (existingId) {
      existingWorks++;
      mappings.push({
        workId: existingId,
        legacySlug: c.legacySlug,
        sourceId: c.sourceId,
        relativePath: c.relativePath,
        title: c.title,
        action: 'reuse',
      });
    } else {
      newWorks++;
      mappings.push({
        workId: `pending:${sha256Short(c.partitionedSlug, 10)}`,
        legacySlug: c.legacySlug,
        sourceId: c.sourceId,
        relativePath: c.relativePath,
        title: c.title,
        action: 'create',
      });
    }
  }

  for (const [slug, owners] of slugOwners.entries()) {
    if (owners.length > 1) {
      conflicts.push({
        kind: 'slug_collision',
        key: slug,
        detail: `Legacy slug "${slug}" appears in ${owners.length} sources (${owners.join(', ')}); partitioned by sourceId.`,
      });
    }
  }

  let newEvents = 0;
  let duplicateEvents = 0;
  const seenInBatch = new Set<string>();
  const ledgerSource = options.ledgerPath ? `ledger:${computeSourceId(path.dirname(options.ledgerPath), "content_dir")}:${path.basename(options.ledgerPath)}` : 'ledger:default';

  for (const ev of events) {
    const raw = ev as unknown as Record<string, unknown>;
    if ((!raw.eventId || typeof raw.eventId !== 'string' || !raw.eventId.trim()) && (!raw.id || typeof raw.id !== 'string' || !raw.id.trim())) {
      conflicts.push({
        kind: 'missing_event_id',
        key: `${String(raw.workId || '')}:${String(raw.platform || '')}`,
        detail: 'Historical event has no eventId; deterministic importKey will be derived from source + raw fields.',
      });
    }
    const importKey = computeEventImportKey(raw, ledgerSource);
    if (existingEventKeys.has(importKey) || seenInBatch.has(importKey)) {
      duplicateEvents++;
    } else {
      seenInBatch.add(importKey);
      newEvents++;
    }
  }

  return {
    ok: true,
    dryRun: true,
    managementRoot: aimakeMetaDir(absWs),
    counts: {
      sources: sourceDirs.length,
      worksTotal: candidates.length,
      newWorks,
      existingWorks,
      assetsTotal: assets.length,
      eventsTotal: events.length,
      newEvents,
      duplicateEvents,
      conflicts: conflicts.length,
    },
    mappings,
    conflicts,
  };
}

export async function applyWorkspaceMigration(options: {
  workspaceDir: string;
  contentSources?: string[];
  ledgerPath?: string;
  /** Test hook to simulate an interrupted migration after N new works */
  failAfterNWorks?: number;
}): Promise<MigrationPlanResult> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const deviceMap = await loadDeviceSourceMap(absWs);
  const existingEvents = await readImportedEvents(absWs);
  const existingEventKeys = new Set(existingEvents.map((e) => e.importKey));
  const resumedFromCheckpoint = manifest.checkpoint?.status === 'in_progress';

  const { candidates, assets, events, sourceDirs } = await discoverCandidates(options);
  const now = new Date().toISOString();

  for (const src of sourceDirs) {
    if (!manifest.sources.some((s) => s.sourceId === src.sourceId)) {
      manifest.sources.push({
        sourceId: src.sourceId,
        label: path.basename(src.absDir) || src.sourceId,
        kind: src.kind,
        readOnly: src.kind !== 'workspace',
        addedAt: now,
      });
    }
    deviceMap.roots[src.sourceId] = src.absDir;
  }
  deviceMap.updatedAt = now;

  manifest.checkpoint = {
    status: 'in_progress',
    processedWorkKeys: [...(manifest.checkpoint?.processedWorkKeys || [])],
    processedEventKeys: [...(manifest.checkpoint?.processedEventKeys || [])],
    updatedAt: now,
  };
  manifest.readModelEnabled = true;
  await atomicWriteJson(manifestFilePath(absWs), manifest);
  await atomicWriteJson(deviceMapFilePath(absWs), deviceMap);

  const conflicts: MigrationConflict[] = [];
  const slugOwners = new Map<string, string[]>();
  const mappings: MigrationPlanResult['mappings'] = [];

  let newWorks = 0;
  let existingWorks = 0;
  let createdInThisRun = 0;

  for (const c of candidates) {
    const owners = slugOwners.get(c.legacySlug) || [];
    owners.push(c.sourceId);
    slugOwners.set(c.legacySlug, owners);

    let workId = manifest.slugToWorkId[c.partitionedSlug] || (c.linkedAssetId ? manifest.assetToWorkId[c.linkedAssetId] : undefined);
    if (workId) {
      const existingRec = await readJsonSafe<WorkRelationRecord>(
        path.join(worksMetaDir(absWs), `${workId}.json`)
      );
      if (existingRec) {
        existingWorks++;
        mappings.push({
          workId,
          legacySlug: c.legacySlug,
          sourceId: c.sourceId,
          relativePath: c.relativePath,
          title: c.title,
          action: 'reuse',
        });
        continue;
      }
    }

    if (typeof options.failAfterNWorks === 'number' && createdInThisRun >= options.failAfterNWorks) {
      manifest.checkpoint.updatedAt = new Date().toISOString();
      await atomicWriteJson(manifestFilePath(absWs), manifest);
      throw new Error(`Simulated migration interruption after ${createdInThisRun} works`);
    }

    workId = workId || crypto.randomUUID();
    const record: WorkRelationRecord = {
      schemaVersion: 1,
      workId,
      legacySlug: c.legacySlug,
      partitionedSlug: c.partitionedSlug,
      sourceId: c.sourceId,
      relativePath: c.relativePath,
      title: c.title,
      kind: c.kind,
      projectId: c.projectId,
      manuscriptState: 'draft',
      revisions: [
        {
          revId: `rev_${sha256Short(`${workId}:${c.contentHash}:0`, 10)}`,
          contentHash: c.contentHash,
          createdAt: now,
        },
      ],
      editions: [],
      linkedAssetIds: c.linkedAssetId ? [c.linkedAssetId] : [],
      linkedSlotIds: [],
      linkedPublicationIds: [],
      createdAt: now,
      updatedAt: now,
    };

    await atomicWriteJson(path.join(worksMetaDir(absWs), `${workId}.json`), record);
    invalidateWorkRelationsCache(absWs);
    manifest.slugToWorkId[c.partitionedSlug] = workId;
    if (c.linkedAssetId) manifest.assetToWorkId[c.linkedAssetId] = workId;
    const legacyList = new Set(manifest.legacySlugIndex[c.legacySlug] || []);
    legacyList.add(workId);
    manifest.legacySlugIndex[c.legacySlug] = Array.from(legacyList);
    if (!manifest.checkpoint.processedWorkKeys.includes(c.partitionedSlug)) {
      manifest.checkpoint.processedWorkKeys.push(c.partitionedSlug);
    }
    manifest.updatedAt = new Date().toISOString();
    await atomicWriteJson(manifestFilePath(absWs), manifest);

    newWorks++;
    createdInThisRun++;
    mappings.push({
      workId,
      legacySlug: c.legacySlug,
      sourceId: c.sourceId,
      relativePath: c.relativePath,
      title: c.title,
      action: 'create',
    });
  }

  for (const [slug, owners] of slugOwners.entries()) {
    if (owners.length > 1) {
      conflicts.push({
        kind: 'slug_collision',
        key: slug,
        detail: `Legacy slug "${slug}" appears in ${owners.length} sources (${owners.join(', ')}); partitioned by sourceId.`,
      });
    }
  }

  let newEvents = 0;
  let duplicateEvents = 0;
  const ledgerSource = options.ledgerPath ? `ledger:${computeSourceId(path.dirname(options.ledgerPath), "content_dir")}:${path.basename(options.ledgerPath)}` : 'ledger:default';
  const appendedLines: string[] = [];

  for (const ev of events) {
    const raw = ev as unknown as Record<string, unknown>;
    const importKey = computeEventImportKey(raw, ledgerSource);
    if (existingEventKeys.has(importKey)) {
      duplicateEvents++;
      continue;
    }
    existingEventKeys.add(importKey);
    const legacySlug = String(raw.workId || '');
    const matches = manifest.legacySlugIndex[legacySlug] || [];
    const resolvedWorkId = matches.length === 1 ? matches[0] :
      Object.values(manifest.slugToWorkId).includes(legacySlug) ? legacySlug : 'unlinked';
    if (resolvedWorkId === 'unlinked') {
      conflicts.push({
        kind: 'unmatched_event_work',
        key: importKey,
        detail: `Event references legacy work "${legacySlug}" not found in scanned sources; preserved raw record.`,
      });
    }
    const rec: ImportedEventRecord = {
      importKey,
      originalEventId: String(raw.eventId || raw.id || '').trim() || undefined,
      source: ledgerSource,
      workId: resolvedWorkId,
      legacySlug,
      timezone: typeof raw.timezone === 'string' ? raw.timezone : undefined,
      raw,
      importedAt: new Date().toISOString(),
    };
    appendedLines.push(JSON.stringify(rec));
    if (!manifest.checkpoint.processedEventKeys.includes(importKey)) {
      manifest.checkpoint.processedEventKeys.push(importKey);
    }
    newEvents++;
  }

  if (appendedLines.length > 0) {
    await fs.mkdir(aimakeMetaDir(absWs), { recursive: true });
    await fs.appendFile(importedEventsFilePath(absWs), appendedLines.join('\n') + '\n', 'utf-8');
  }

  manifest.checkpoint.status = 'completed';
  manifest.checkpoint.updatedAt = new Date().toISOString();
  manifest.updatedAt = manifest.checkpoint.updatedAt;
  await atomicWriteJson(manifestFilePath(absWs), manifest);

  return {
    ok: true,
    dryRun: false,
    managementRoot: aimakeMetaDir(absWs),
    counts: {
      sources: sourceDirs.length,
      worksTotal: candidates.length,
      newWorks,
      existingWorks,
      assetsTotal: assets.length,
      eventsTotal: events.length,
      newEvents,
      duplicateEvents,
      conflicts: conflicts.length,
    },
    mappings,
    conflicts,
    resumedFromCheckpoint,
  };
  });
}

export async function rebuildWorkIdentityIndex(options: {
  workspaceDir: string;
  contentSources?: string[];
  ledgerPath?: string;
}): Promise<MigrationPlanResult> {
  const absWs = path.resolve(options.workspaceDir);
  // Preserve existing works/<uuid>.json so stable workIds never drift, rebuild manifest lookup maps from scratch
  const existingRelations = await listWorkRelations(absWs);
  const now = new Date().toISOString();
  const freshManifest: WorkspaceIdentityManifest = {
    schemaVersion: 1,
    readModelEnabled: true,
    createdAt: now,
    updatedAt: now,
    sources: [],
    slugToWorkId: {},
    assetToWorkId: {},
    legacySlugIndex: {},
  };
  for (const rec of existingRelations) {
    freshManifest.slugToWorkId[rec.partitionedSlug] = rec.workId;
    for (const aid of rec.linkedAssetIds) {
      freshManifest.assetToWorkId[aid] = rec.workId;
    }
    const list = new Set(freshManifest.legacySlugIndex[rec.legacySlug] || []);
    list.add(rec.workId);
    freshManifest.legacySlugIndex[rec.legacySlug] = Array.from(list);
  }
  await atomicWriteJson(manifestFilePath(absWs), freshManifest);
  return applyWorkspaceMigration(options);
}

export async function rollbackWorkIdentityReadModel(
  workspaceDir: string
): Promise<{ ok: true; readModelEnabled: false; rolledBackAt: string }> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const now = new Date().toISOString();
    manifest.readModelEnabled = false;
    manifest.rolledBackAt = now;
    manifest.updatedAt = now;
    await atomicWriteJson(manifestFilePath(absWs), manifest);
    return { ok: true, readModelEnabled: false, rolledBackAt: now };
  });
}

// Use the source and relative path recorded during migration. A display slug
// is an alias, never sufficient to identify a work in a multi-root workspace.
interface IdentifiedIndexCacheEntry {
  manifestUpdatedAt: string;
  deviceUpdatedAt: string;
  relationsRef: WorkRelationRecord[];
  byExactPath: Map<string, Set<string>>;
  byRelDir: Map<string, Set<string>>;
  rootRealCache: Map<string, string>;
}

const identifiedIndexCache = new Map<string, IdentifiedIndexCacheEntry>();

export async function identifyScannedWorks<T extends { dirPath: string; workId: string }>(
  workspaceDir: string,
  works: T[],
) {
  const absWs = path.resolve(workspaceDir);
  const [manifest, device, relations] = await Promise.all([
    loadWorkspaceIdentityManifest(absWs),
    loadDeviceSourceMap(absWs),
    listWorkRelations(absWs),
  ]);

  let cachedIdx = identifiedIndexCache.get(absWs);
  if (
    !cachedIdx ||
    cachedIdx.manifestUpdatedAt !== manifest.updatedAt ||
    cachedIdx.deviceUpdatedAt !== device.updatedAt ||
    cachedIdx.relationsRef !== relations
  ) {
    const rootRealCache = new Map<string, string>();
    const normRoot = async (p: string): Promise<string> => {
      const resolved = path.resolve(p);
      const hit = rootRealCache.get(resolved);
      if (hit) return hit;
      const real = await fs.realpath(resolved).catch(() => resolved);
      rootRealCache.set(resolved, real);
      return real;
    };
    const register = (map: Map<string, Set<string>>, key: string, id: string) => {
      let set = map.get(key);
      if (!set) {
        set = new Set<string>();
        map.set(key, set);
      }
      set.add(id);
    };

    const byExactPath = new Map<string, Set<string>>();
    const byRelDir = new Map<string, Set<string>>();
    if (manifest.readModelEnabled !== false) {
      await Promise.all(
        Object.values(device.roots)
          .filter(Boolean)
          .map((root) => normRoot(root))
      );

      for (const rel of relations) {
        if (!rel.workId || !rel.sourceId || !rel.relativePath) continue;
        const root = device.roots[rel.sourceId];
        if (!root) continue;
        const resolvedRoot = path.resolve(root);
        const realRoot = rootRealCache.get(resolvedRoot) || resolvedRoot;
        const fullRel = path.resolve(resolvedRoot, rel.relativePath);
        const realRel = path.resolve(realRoot, rel.relativePath);
        register(byExactPath, fullRel, rel.workId);
        register(byExactPath, realRel, rel.workId);
        const relDir = path.dirname(fullRel);
        const realRelDir = path.dirname(realRel);
        if (relDir !== resolvedRoot) {
          register(byRelDir, relDir, rel.workId);
        }
        if (realRelDir !== realRoot) {
          register(byRelDir, realRelDir, rel.workId);
        }
      }
      for (const [key, id] of Object.entries(manifest.slugToWorkId)) {
        const sep = key.indexOf(':');
        if (sep <= 0) continue;
        const root = device.roots[key.slice(0, sep)];
        if (!root) continue;
        const resolvedRoot = path.resolve(root);
        const realRoot = rootRealCache.get(resolvedRoot) || resolvedRoot;
        const relPart = key.slice(sep + 1);
        register(byExactPath, path.resolve(resolvedRoot, relPart), id);
        register(byExactPath, path.resolve(realRoot, relPart), id);
      }
    }
    cachedIdx = {
      manifestUpdatedAt: manifest.updatedAt,
      deviceUpdatedAt: device.updatedAt,
      relationsRef: relations,
      byExactPath,
      byRelDir,
      rootRealCache,
    };
    identifiedIndexCache.set(absWs, cachedIdx);
  }

  const { byExactPath, byRelDir } = cachedIdx;
  const getUnique = (map: Map<string, Set<string>>, key: string): string | undefined => {
    const set = map.get(key);
    return set && set.size === 1 ? set.values().next().value : undefined;
  };
  const workRealCache = new Map<string, string>();
  const normWork = async (p: string): Promise<string> => {
    const resolved = path.resolve(p);
    const hit = workRealCache.get(resolved);
    if (hit) return hit;
    const real = await fs.realpath(resolved).catch(() => resolved);
    workRealCache.set(resolved, real);
    return real;
  };
  const names = new Map<string, number>();
  for (const work of works) {
    const name = path.basename(work.dirPath);
    names.set(name, (names.get(name) || 0) + 1);
  }
  const realFulls = await Promise.all(works.map((work) => normWork(work.dirPath)));
  const results = [];
  for (let i = 0; i < works.length; i++) {
    const work = works[i];
    const full = path.resolve(work.dirPath);
    const realFull = realFulls[i];
    const name = path.basename(full);
    const known = manifest.readModelEnabled !== false && manifest.legacySlugIndex[name]?.length;
    const ambiguous = names.get(name)! > 1 || (known && known > 1);
    const alias = ambiguous ? undefined : name;
    const matchedId =
      getUnique(byExactPath, full) ||
      getUnique(byExactPath, realFull) ||
      getUnique(byRelDir, full) ||
      getUnique(byRelDir, realFull);
    const workId = matchedId || (ambiguous ? 'source-' + sha256Short(full, 20) : name);
    results.push({ ...work, legacySlug: alias, workId, canonicalWorkId: workId });
  }
  return results;
}
