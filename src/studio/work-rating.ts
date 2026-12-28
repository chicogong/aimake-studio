import fs from 'node:fs/promises';
import path from 'node:path';
import type { WorkPreflightIssue, WorkPreflightSummary } from './works-hub.js';

export type PublishTier = 'priority' | 'ready' | 'polish';

export interface WorkRatingDimensions {
  substance?: number;
  visual?: number;
  hook?: number;
}

export interface WorkQualityRatingSnapshot {
  workId: string;
  stars: number;
  userScore: number;
  dimensions?: WorkRatingDimensions;
  autoPreflightScore: number;
  publishWeight: number;
  publishTier: PublishTier;
  note?: string;
  readyToPublish?: boolean;
  redoRequested?: boolean;
  redoNote?: string;
  updatedAt: string;
}

export interface WorkQualityRating extends WorkQualityRatingSnapshot {
  previous?: WorkQualityRatingSnapshot | null;
}

export interface WorkRatingInput {
  stars?: number;
  userScore?: number;
  score?: number;
  dimensions?: WorkRatingDimensions;
  note?: string;
  readyToPublish?: boolean;
  redoRequested?: boolean;
  redoNote?: string;
}

export interface WorkRatingAdjustmentInput extends WorkRatingInput {
  delta?: number;
  tier?: PublishTier;
  aboveUserScore?: number;
  appendNote?: string;
}

export interface StudioViewContextItem {
  rank: number;
  workId: string;
  title?: string;
}

export interface StudioViewContext {
  activeView: string;
  focusedWorkId?: string | null;
  workSort?: string;
  workTierFilter?: string;
  workSearch?: string;
  visibleWorks: StudioViewContextItem[];
  updatedAt: string;
}

export const DEFAULT_UNRATED_BASE_SCORE = 70;

export const TIER_DEFAULT_USER_SCORE: Record<PublishTier, number> = {
  priority: 90,
  ready: 75,
  polish: 58,
};

export const PUBLISH_TIER_META: Record<
  PublishTier,
  { label: string; minWeight: number; recommendation: string }
> = {
  priority: {
    label: '优先发布',
    minWeight: 85,
    recommendation: '高权重作品，建议优先排期与多平台分发。',
  },
  ready: {
    label: '可发布',
    minWeight: 70,
    recommendation: '达到发布标准，可按常规节奏排期发布。',
  },
  polish: {
    label: '建议打磨',
    minWeight: 0,
    recommendation: '综合权重低于 70，建议先打磨文案/视觉再发，或确认手动发布。',
  },
};

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function clampStars(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(5, Math.round(value)));
}

export function safeRatingDirSegment(workId: string): string {
  const cleaned = String(workId || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error('Invalid workId for rating storage');
  }
  return cleaned;
}

export function getWorkRatingFilePath(workspaceDir: string, workId: string): string {
  return path.join(
    path.resolve(workspaceDir),
    '.aimake',
    'works',
    safeRatingDirSegment(workId),
    'rating.json'
  );
}

export function getStudioContextFilePath(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'studio-context.json');
}

export function stripRatingPrevious(rating: WorkQualityRating): WorkQualityRatingSnapshot {
  const { previous: _ignored, ...snapshot } = rating;
  return snapshot;
}

export function computeAutoPreflightScore(preflight?: WorkPreflightSummary | null): number {
  if (!preflight) return 100;
  const issues = Array.isArray(preflight.issues) ? preflight.issues : [];
  let errorCount = 0;
  let warnCount = 0;
  let extraPenalty = 0;
  if (issues.length > 0) {
    for (const issue of issues) {
      if (issue.code === 'LOW_PUBLISH_WEIGHT') continue;
      if (issue.severity === 'error') errorCount += 1;
      else if (issue.code === 'XHS_SINGLE_IMAGE') extraPenalty += 15;
      else warnCount += 1;
    }
  } else {
    errorCount = Math.max(0, Number(preflight.errorCount) || 0);
    warnCount = Math.max(0, Number(preflight.warnCount) || 0);
  }
  return clampScore(100 - errorCount * 30 - warnCount * 8 - extraPenalty);
}

export function computePublishWeight(userScore: number, autoPreflightScore: number): number {
  return clampScore(clampScore(userScore) * 0.7 + clampScore(autoPreflightScore) * 0.3);
}

export function resolvePublishTier(publishWeight: number): PublishTier {
  const w = clampScore(publishWeight);
  if (w >= 85) return 'priority';
  if (w >= 70) return 'ready';
  return 'polish';
}

export function normalizeWorkRatingInput(input: WorkRatingInput): {
  stars: number;
  userScore: number;
  dimensions?: WorkRatingDimensions;
  note?: string;
} {
  let dimensions: WorkRatingDimensions | undefined;
  const dimValues: number[] = [];
  if (input.dimensions && typeof input.dimensions === 'object') {
    const nextDim: WorkRatingDimensions = {};
    for (const key of ['substance', 'visual', 'hook'] as const) {
      const raw = input.dimensions[key];
      if (raw !== undefined && raw !== null && Number.isFinite(Number(raw))) {
        const clamped = clampScore(Number(raw));
        nextDim[key] = clamped;
        dimValues.push(clamped);
      }
    }
    if (dimValues.length > 0) {
      dimensions = nextDim;
    }
  }

  let userScore: number | undefined;
  let stars: number | undefined;

  const explicitScore = input.userScore !== undefined && input.userScore !== null ? input.userScore : input.score;
  if (explicitScore !== undefined && explicitScore !== null && Number.isFinite(Number(explicitScore))) {
    userScore = clampScore(Number(explicitScore));
  } else if (dimValues.length > 0) {
    const avg = dimValues.reduce((sum, v) => sum + v, 0) / dimValues.length;
    userScore = clampScore(avg);
  } else if (input.stars !== undefined && input.stars !== null && Number.isFinite(Number(input.stars))) {
    stars = clampStars(Number(input.stars));
    userScore = stars * 20;
  }

  if (userScore === undefined) {
    throw new Error('Rating requires stars (1-5), userScore (0-100), or dimensions (substance/visual/hook).');
  }

  if (input.stars !== undefined && input.stars !== null && Number.isFinite(Number(input.stars))) {
    stars = clampStars(Number(input.stars));
  } else {
    stars = clampStars(Math.max(1, Math.round(userScore / 20)));
  }

  const note = typeof input.note === 'string' && input.note.trim() ? input.note.trim().slice(0, 500) : undefined;
  return { stars, userScore, dimensions, note };
}

export function buildWorkQualityRating(
  workId: string,
  input: WorkRatingInput,
  preflight?: WorkPreflightSummary | null,
  previous?: WorkQualityRatingSnapshot | null
): WorkQualityRating {
  const normalized = normalizeWorkRatingInput(input);
  const autoPreflightScore = computeAutoPreflightScore(preflight);
  const publishWeight = computePublishWeight(normalized.userScore, autoPreflightScore);
  const publishTier = resolvePublishTier(publishWeight);
  return {
    workId,
    stars: normalized.stars,
    userScore: normalized.userScore,
    ...(normalized.dimensions ? { dimensions: normalized.dimensions } : {}),
    autoPreflightScore,
    publishWeight,
    publishTier,
    ...(normalized.note ? { note: normalized.note } : {}),
    ...(typeof input.readyToPublish === 'boolean' ? { readyToPublish: input.readyToPublish } : {}),
    ...(typeof input.redoRequested === 'boolean' ? { redoRequested: input.redoRequested } : {}),
    ...(typeof input.redoNote === 'string' && input.redoNote.trim() ? { redoNote: input.redoNote.trim().slice(0, 500) } : {}),
    updatedAt: new Date().toISOString(),
    ...(previous !== undefined ? { previous } : {}),
  };
}

export function evaluateRatingPreflightIssue(rating?: WorkQualityRating | null): WorkPreflightIssue | null {
  if (!rating || rating.publishTier !== 'polish') return null;
  return {
    severity: 'warn',
    code: 'LOW_PUBLISH_WEIGHT',
    message: `综合发布权重 ${rating.publishWeight}/100（低于 70），建议继续打磨后再发布，或确认手动发布。`,
  };
}

export function applyRatingToPreflight(
  preflight: WorkPreflightSummary,
  rating?: WorkQualityRating | null
): WorkPreflightSummary {
  const baseIssues = (preflight.issues || []).filter((i) => i.code !== 'LOW_PUBLISH_WEIGHT');
  const weightWarn = evaluateRatingPreflightIssue(rating);
  const issues = weightWarn ? [...baseIssues, weightWarn] : baseIssues;
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warn').length;
  return {
    ok: errorCount === 0,
    errorCount,
    warnCount,
    issues,
  };
}

export function refreshRatingWithPreflight(
  rating: WorkQualityRating,
  preflight?: WorkPreflightSummary | null
): WorkQualityRating {
  const autoPreflightScore = computeAutoPreflightScore(preflight);
  const publishWeight = computePublishWeight(rating.userScore, autoPreflightScore);
  const publishTier = resolvePublishTier(publishWeight);
  return {
    ...rating,
    autoPreflightScore,
    publishWeight,
    publishTier,
  };
}

function parseRatingSnapshot(parsed: Partial<WorkQualityRatingSnapshot>, fallbackWorkId: string): WorkQualityRatingSnapshot | null {
  if (!parsed || typeof parsed.userScore !== 'number' || !Number.isFinite(parsed.userScore)) {
    return null;
  }
  const autoPreflightScore =
    typeof parsed.autoPreflightScore === 'number' && Number.isFinite(parsed.autoPreflightScore)
      ? clampScore(parsed.autoPreflightScore)
      : 100;
  const userScore = clampScore(parsed.userScore);
  const publishWeight = computePublishWeight(userScore, autoPreflightScore);
  const publishTier = resolvePublishTier(publishWeight);
  return {
    workId: typeof parsed.workId === 'string' && parsed.workId.trim() ? parsed.workId : fallbackWorkId,
    stars:
      typeof parsed.stars === 'number' && Number.isFinite(parsed.stars)
        ? clampStars(parsed.stars)
        : clampStars(Math.max(1, Math.round(userScore / 20))),
    userScore,
    ...(parsed.dimensions && typeof parsed.dimensions === 'object' ? { dimensions: parsed.dimensions } : {}),
    autoPreflightScore,
    publishWeight,
    publishTier,
    ...(typeof parsed.note === 'string' && parsed.note.trim() ? { note: parsed.note.trim() } : {}),
    ...(typeof parsed.readyToPublish === 'boolean' ? { readyToPublish: parsed.readyToPublish } : {}),
    ...(typeof parsed.redoRequested === 'boolean' ? { redoRequested: parsed.redoRequested } : {}),
    ...(typeof parsed.redoNote === 'string' && parsed.redoNote.trim() ? { redoNote: parsed.redoNote.trim() } : {}),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
  };
}

export async function readWorkRating(
  workspaceDir: string,
  workId: string
): Promise<WorkQualityRating | null> {
  const filePath = getWorkRatingFilePath(workspaceDir, workId);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkQualityRating>;
    const base = parseRatingSnapshot(parsed, workId);
    if (!base) return null;
    const prev =
      parsed.previous === null
        ? null
        : parsed.previous && typeof parsed.previous === 'object'
          ? parseRatingSnapshot(parsed.previous, base.workId)
          : undefined;
    return {
      ...base,
      ...(prev !== undefined ? { previous: prev } : {}),
    };
  } catch {
    return null;
  }
}

async function ratingFileExists(filePath: string): Promise<boolean> {
  try {
    const st = await fs.stat(filePath);
    return st.isFile();
  } catch {
    return false;
  }
}

function legacyRatingCandidates(workspaceDir: string, legacySlug: string): string[] {
  const root = path.join(path.resolve(workspaceDir), '.aimake', 'works');
  const candidates = new Set<string>();
  try {
    candidates.add(getWorkRatingFilePath(workspaceDir, legacySlug));
  } catch {
    // Ignore slugs that cannot be sanitized into a rating directory.
  }
  if (!legacySlug.includes('/') && !legacySlug.includes('\\') && legacySlug !== '.' && legacySlug !== '..') {
    candidates.add(path.join(root, legacySlug, 'rating.json'));
  }
  return [...candidates];
}

/** Copy a legacy slug rating onto the canonical UUID path when the canonical file is absent. */
export async function migrateLegacyWorkRating(
  workspaceDir: string,
  workId: string,
  legacySlug?: string | null
): Promise<boolean> {
  if (!legacySlug || legacySlug === workId) return false;
  const canonicalPath = getWorkRatingFilePath(workspaceDir, workId);
  if (await ratingFileExists(canonicalPath)) return false;
  for (const legacyPath of legacyRatingCandidates(workspaceDir, legacySlug)) {
    if (legacyPath === canonicalPath) continue;
    if (!(await ratingFileExists(legacyPath))) continue;
    const raw = await fs.readFile(legacyPath, 'utf-8');
    await fs.mkdir(path.dirname(canonicalPath), { recursive: true });
    await fs.writeFile(canonicalPath, raw, 'utf-8');
    return true;
  }
  return false;
}

export async function readWorkRatingPreferCanonical(
  workspaceDir: string,
  workId: string,
  legacySlug?: string | null
): Promise<WorkQualityRating | null> {
  const canonical = await readWorkRating(workspaceDir, workId);
  if (canonical) return canonical;
  if (!legacySlug || legacySlug === workId) return null;
  for (const legacyPath of legacyRatingCandidates(workspaceDir, legacySlug)) {
    try {
      const raw = await fs.readFile(legacyPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<WorkQualityRating>;
      const base = parseRatingSnapshot(parsed, legacySlug);
      if (!base) continue;
      const prev =
        parsed.previous === null
          ? null
          : parsed.previous && typeof parsed.previous === 'object'
            ? parseRatingSnapshot(parsed.previous, base.workId)
            : undefined;
      return {
        ...base,
        ...(prev !== undefined ? { previous: prev } : {}),
      };
    } catch {
      // Try the next legacy location.
    }
  }
  return null;
}

export async function writeWorkRating(
  workspaceDir: string,
  workId: string,
  input: WorkRatingInput,
  preflight?: WorkPreflightSummary | null
): Promise<WorkQualityRating> {
  const existing = await readWorkRating(workspaceDir, workId);
  const previous = existing ? stripRatingPrevious(existing) : null;
  const rating = buildWorkQualityRating(workId, input, preflight, previous);
  const filePath = getWorkRatingFilePath(workspaceDir, workId);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(rating, null, 2) + '\n', 'utf-8');
  return rating;
}

export async function adjustWorkRating(
  workspaceDir: string,
  workId: string,
  adjustment: WorkRatingAdjustmentInput,
  preflight?: WorkPreflightSummary | null
): Promise<{ before: WorkQualityRatingSnapshot | null; rating: WorkQualityRating }> {
  const existing = await readWorkRating(workspaceDir, workId);
  const before = existing ? stripRatingPrevious(existing) : null;

  const hasExplicitAbsolute =
    adjustment.stars !== undefined ||
    adjustment.userScore !== undefined ||
    adjustment.score !== undefined ||
    Boolean(adjustment.dimensions);
  const hasDelta = typeof adjustment.delta === 'number' && Number.isFinite(adjustment.delta);
  const hasTier =
    adjustment.tier === 'priority' || adjustment.tier === 'ready' || adjustment.tier === 'polish';
  const hasAbove =
    typeof adjustment.aboveUserScore === 'number' && Number.isFinite(adjustment.aboveUserScore);
  const hasAppendNote = typeof adjustment.appendNote === 'string' && adjustment.appendNote.trim().length > 0;
  const hasReady = typeof adjustment.readyToPublish === 'boolean';
  const hasRedo = typeof adjustment.redoRequested === 'boolean';
  const hasRedoNote = typeof adjustment.redoNote === 'string';

  if (!hasExplicitAbsolute && !hasDelta && !hasTier && !hasAbove && !hasAppendNote && !hasReady && !hasRedo && !hasRedoNote) {
    throw new Error('Adjustment requires delta, tier, aboveUserScore, appendNote, readyToPublish, redoRequested, or absolute rating fields.');
  }

  let nextNote = adjustment.note !== undefined ? adjustment.note : existing?.note;
  const nextReady = hasReady ? adjustment.readyToPublish : existing?.readyToPublish;
  const nextRedo = hasRedo ? adjustment.redoRequested : existing?.redoRequested;
  const nextRedoNote = adjustment.redoNote !== undefined ? adjustment.redoNote : existing?.redoNote;
  if (hasAppendNote) {
    const addition = adjustment.appendNote!.trim();
    nextNote = nextNote && nextNote.trim() ? `${nextNote.trim()}；${addition}` : addition;
  }

  let nextInput: WorkRatingInput;
  if (hasExplicitAbsolute) {
    nextInput = {
      ...(adjustment.stars !== undefined ? { stars: adjustment.stars } : {}),
      ...(adjustment.userScore !== undefined ? { userScore: adjustment.userScore } : {}),
      ...(adjustment.score !== undefined ? { score: adjustment.score } : {}),
      ...(adjustment.dimensions ? { dimensions: adjustment.dimensions } : {}),
      ...(nextNote !== undefined ? { note: nextNote } : {}),
      ...(typeof nextReady === 'boolean' ? { readyToPublish: nextReady } : {}),
      ...(typeof nextRedo === 'boolean' ? { redoRequested: nextRedo } : {}),
      ...(nextRedoNote !== undefined ? { redoNote: nextRedoNote } : {}),
    };
  } else {
    let targetUserScore = existing ? existing.userScore : DEFAULT_UNRATED_BASE_SCORE;
    if (hasTier && adjustment.tier) {
      targetUserScore = TIER_DEFAULT_USER_SCORE[adjustment.tier];
    }
    if (hasAbove && adjustment.aboveUserScore !== undefined) {
      targetUserScore = clampScore(adjustment.aboveUserScore + 5);
    }
    if (hasDelta && adjustment.delta !== undefined) {
      targetUserScore = clampScore(targetUserScore + adjustment.delta);
    }
    nextInput = {
      userScore: targetUserScore,
      ...(existing?.dimensions && !hasDelta && !hasTier && !hasAbove ? { dimensions: existing.dimensions } : {}),
      ...(nextNote !== undefined ? { note: nextNote } : {}),
      ...(typeof nextReady === 'boolean' ? { readyToPublish: nextReady } : {}),
      ...(typeof nextRedo === 'boolean' ? { redoRequested: nextRedo } : {}),
      ...(nextRedoNote !== undefined ? { redoNote: nextRedoNote } : {}),
    };
  }

  const rating = await writeWorkRating(workspaceDir, workId, nextInput, preflight);
  return { before, rating };
}

export async function undoWorkRating(
  workspaceDir: string,
  workId: string,
  preflight?: WorkPreflightSummary | null
): Promise<{ before: WorkQualityRatingSnapshot; rating: WorkQualityRating | null; undone: boolean }> {
  const existing = await readWorkRating(workspaceDir, workId);
  if (!existing) {
    throw new Error(`No rating exists for "${workId}" to undo`);
  }
  const before = stripRatingPrevious(existing);
  const filePath = getWorkRatingFilePath(workspaceDir, workId);
  if (existing.previous === undefined) {
    throw new Error(`No previous rating snapshot recorded for "${workId}"`);
  }
  if (existing.previous === null) {
    await fs.unlink(filePath).catch(() => undefined);
    return { before, rating: null, undone: true };
  }
  const restored = refreshRatingWithPreflight(
    {
      ...existing.previous,
      updatedAt: new Date().toISOString(),
      previous: before,
    },
    preflight
  );
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(restored, null, 2) + '\n', 'utf-8');
  return { before, rating: restored, undone: true };
}

export async function readStudioViewContext(workspaceDir: string): Promise<StudioViewContext | null> {
  const filePath = getStudioContextFilePath(workspaceDir);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StudioViewContext>;
    const visibleWorks: StudioViewContextItem[] = Array.isArray(parsed.visibleWorks)
      ? parsed.visibleWorks
          .filter((item) => item && typeof item.workId === 'string' && item.workId.trim())
          .map((item, idx) => ({
            rank: typeof item.rank === 'number' && Number.isFinite(item.rank) ? Math.max(1, Math.round(item.rank)) : idx + 1,
            workId: item.workId.trim(),
            ...(typeof item.title === 'string' && item.title.trim() ? { title: item.title.trim() } : {}),
          }))
      : [];
    return {
      activeView: typeof parsed.activeView === 'string' && parsed.activeView.trim() ? parsed.activeView.trim() : 'works',
      focusedWorkId: typeof parsed.focusedWorkId === 'string' && parsed.focusedWorkId.trim() ? parsed.focusedWorkId.trim() : null,
      ...(typeof parsed.workSort === 'string' ? { workSort: parsed.workSort } : {}),
      ...(typeof parsed.workTierFilter === 'string' ? { workTierFilter: parsed.workTierFilter } : {}),
      ...(typeof parsed.workSearch === 'string' ? { workSearch: parsed.workSearch } : {}),
      visibleWorks,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function writeStudioViewContext(
  workspaceDir: string,
  context: Omit<StudioViewContext, 'updatedAt'> & { updatedAt?: string }
): Promise<StudioViewContext> {
  const visibleWorks: StudioViewContextItem[] = Array.isArray(context.visibleWorks)
    ? context.visibleWorks
        .filter((item) => item && typeof item.workId === 'string' && item.workId.trim())
        .map((item, idx) => ({
          rank: typeof item.rank === 'number' && Number.isFinite(item.rank) ? Math.max(1, Math.round(item.rank)) : idx + 1,
          workId: item.workId.trim(),
          ...(typeof item.title === 'string' && item.title.trim() ? { title: item.title.trim() } : {}),
        }))
    : [];
  const next: StudioViewContext = {
    activeView: typeof context.activeView === 'string' && context.activeView.trim() ? context.activeView.trim() : 'works',
    focusedWorkId: typeof context.focusedWorkId === 'string' && context.focusedWorkId.trim() ? context.focusedWorkId.trim() : null,
    ...(typeof context.workSort === 'string' ? { workSort: context.workSort } : {}),
    ...(typeof context.workTierFilter === 'string' ? { workTierFilter: context.workTierFilter } : {}),
    ...(typeof context.workSearch === 'string' ? { workSearch: context.workSearch } : {}),
    visibleWorks,
    updatedAt: context.updatedAt || new Date().toISOString(),
  };
  const filePath = getStudioContextFilePath(workspaceDir);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(next, null, 2) + '\n', 'utf-8');
  return next;
}

export function resolveWorkTarget<T extends { workId: string; legacySlug?: string }>(
  target: string,
  works: T[],
  context?: StudioViewContext | null
): { work: T; resolvedFrom: 'id' | 'rank' | 'current'; rank?: number } | null {
  const raw = String(target || '').trim();
  if (!raw) return null;

  const findById = (id: string) =>
    works.find(
      (w) =>
        w.workId === id ||
        w.workId.endsWith(`/${id}`) ||
        w.legacySlug === id ||
        (typeof w.legacySlug === 'string' && w.legacySlug.endsWith(`/${id}`))
    );

  const rankOf = (workId: string): number | undefined => {
    if (context && context.visibleWorks.length > 0) {
      const hit = context.visibleWorks.find((item) => item.workId === workId);
      if (hit) return hit.rank;
    }
    const idx = works.findIndex((w) => w.workId === workId);
    return idx >= 0 ? idx + 1 : undefined;
  };

  if (raw === '@current' || raw === 'current' || raw === '当前') {
    const focused = context?.focusedWorkId;
    if (!focused) return null;
    const hit = findById(focused);
    if (!hit) return null;
    return { work: hit, resolvedFrom: 'current', rank: rankOf(hit.workId) };
  }

  const rankMatch = raw.match(/^#(\d+)$/);
  if (rankMatch) {
    const rank = Number(rankMatch[1]);
    if (!Number.isInteger(rank) || rank < 1) return null;
    if (context && context.visibleWorks.length > 0) {
      const ctxItem = context.visibleWorks.find((item) => item.rank === rank) || context.visibleWorks[rank - 1];
      if (ctxItem) {
        const hit = findById(ctxItem.workId);
        if (hit) return { work: hit, resolvedFrom: 'rank', rank };
      }
    }
    const fallback = works[rank - 1];
    if (!fallback) return null;
    return { work: fallback, resolvedFrom: 'rank', rank };
  }

  const direct = findById(raw);
  if (!direct) return null;
  return { work: direct, resolvedFrom: 'id', rank: rankOf(direct.workId) };
}

export async function readAllWorkRatings(
  workspaceDir: string
): Promise<Map<string, WorkQualityRating>> {
  const map = new Map<string, WorkQualityRating>();
  const worksMetaDir = path.join(path.resolve(workspaceDir), '.aimake', 'works');
  const entries = await fs.readdir(worksMetaDir, { withFileTypes: true }).catch(() => []);
  await Promise.all(
    entries
      .filter((e) => e.isDirectory())
      .map(async (entry) => {
        const ratingPath = path.join(worksMetaDir, entry.name, 'rating.json');
        try {
          const raw = await fs.readFile(ratingPath, 'utf-8');
          const parsed = JSON.parse(raw) as Partial<WorkQualityRating>;
          const base = parseRatingSnapshot(parsed, entry.name);
          if (!base) return;
          const prev =
            parsed.previous === null
              ? null
              : parsed.previous && typeof parsed.previous === 'object'
                ? parseRatingSnapshot(parsed.previous, base.workId)
                : undefined;
          const record: WorkQualityRating = {
            ...base,
            ...(prev !== undefined ? { previous: prev } : {}),
          };
          map.set(base.workId, record);
          map.set(entry.name, record);
        } catch {
          // ignore missing or malformed rating.json
        }
      })
  );
  return map;
}
