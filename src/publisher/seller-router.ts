import fs from 'node:fs/promises';
import path from 'node:path';
import {
  defaultPublishModeForChannel,
  normalizePublishHandoff,
  parseJobChannels,
  renderJob,
  type JobChannel,
  type PublishHandoffItemV2,
  type PublishHandoffV2,
  type PublishMode,
} from '../jobs/job-bus.js';
import matter from 'gray-matter';
import { buildPlgPinnedComment, buildUtmParams, injectUtmParams } from '../analytics/utm.js';
import type { SupportedLocale } from '../schema/types.js';
import { getSellerPublishAdapter, listSupportedSellerChannels } from './adapters/index.js';
import type { PublishExecutionOutcome } from './adapters/types.js';

export interface SellerPublishRouterOptions {
  jobDir: string;
  workspaceDir?: string;
  channels?: JobChannel[] | string;
  mode?: PublishMode;
  dryRun?: boolean;
  confirm?: boolean;
  chromePort?: number;
  account?: string;
  thumbMediaId?: string;
  recoverMediaId?: string;
  env?: NodeJS.ProcessEnv;
}

export interface SellerPublishRouterResult {
  ok: boolean;
  jobDir: string;
  workspaceDir: string;
  jobId: string;
  handoffPath: string;
  outcomes: PublishExecutionOutcome[];
}

function defaultWorkBaseUrl(jobId: string): string {
  const host = ['aimake', 'cc'].join('.');
  return `${['https:', '', host, 'works', encodeURIComponent(jobId)].join('/')}/`;
}

function inferWorkspaceDir(jobDir: string, explicit?: string): string {
  if (explicit) return path.resolve(explicit);
  const abs = path.resolve(jobDir);
  if (path.basename(path.dirname(abs)) === 'jobs') {
    return path.dirname(path.dirname(abs));
  }
  return path.dirname(abs);
}

async function resolveJobLocale(jobDir: string): Promise<SupportedLocale | undefined> {
  try {
    const deckRaw = await fs.readFile(path.join(jobDir, 'draft.deck.md'), 'utf8');
    const parsed = matter(deckRaw);
    const rawLocale = typeof parsed.data?.locale === 'string' ? parsed.data.locale.trim() : '';
    if (rawLocale) return rawLocale as SupportedLocale;
  } catch {
    // ignore missing or unparseable draft
  }
  try {
    const manifest = JSON.parse(await fs.readFile(path.join(jobDir, 'job.json'), 'utf8')) as { locale?: SupportedLocale };
    if (manifest.locale) return manifest.locale;
  } catch {
    // ignore missing manifest
  }
  return undefined;
}

async function loadOrBuildHandoff(jobDir: string): Promise<{ handoffPath: string; handoff: PublishHandoffV2 }> {
  const handoffPath = path.join(jobDir, 'publish', 'handoff.json');
  try {
    const raw = JSON.parse(await fs.readFile(handoffPath, 'utf8'));
    const normalized = normalizePublishHandoff(raw, { jobId: path.basename(jobDir) });
    if (normalized) return { handoffPath, handoff: normalized };
  } catch {
    // Fall through to renderJob
  }
  const rendered = await renderJob(jobDir, { formats: ['html', 'wechat'] });
  const raw = JSON.parse(await fs.readFile(rendered.handoffPath, 'utf8'));
  const normalized = normalizePublishHandoff(raw, { jobId: path.basename(jobDir) });
  if (!normalized) throw new Error(`Failed to build PublishHandoff v2 at ${rendered.handoffPath}`);
  return { handoffPath: rendered.handoffPath, handoff: normalized };
}

async function atomicWriteJson(targetPath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tmp = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, targetPath);
}

export interface AttachPromoMediaOptions {
  videoFiles?: string[];
  coverImage?: string;
  channels?: JobChannel[] | string;
  campaign?: string;
  targetBaseUrl?: string;
  copyIntoJob?: boolean;
}

export interface AttachPromoMediaResult {
  jobDir: string;
  handoffPath: string;
  mountedVideos: string[];
  mountedCover?: string;
  handoff: PublishHandoffV2;
}

/**
 * Mounts promo-studio rendered MP4 videos and/or cover image into a job's PublishHandoff v2.
 * Copies assets into jobs/<id>/assets/ by default so the handoff remains self-contained & portable.
 */
export async function attachPromoMediaToHandoff(
  jobDirInput: string,
  options: AttachPromoMediaOptions = {}
): Promise<AttachPromoMediaResult> {
  const jobDir = path.resolve(jobDirInput);
  const { handoffPath, handoff } = await loadOrBuildHandoff(jobDir);
  const jobLocale = await resolveJobLocale(jobDir);
  const copyIntoJob = options.copyIntoJob !== false;
  const assetsDir = path.join(jobDir, 'assets');
  if (copyIntoJob) await fs.mkdir(assetsDir, { recursive: true });

  const mountedVideos: string[] = [];
  for (const rawVideo of options.videoFiles || []) {
    const abs = path.resolve(rawVideo);
    const stat = await fs.stat(abs);
    if (!stat.isFile()) throw new Error(`Promo video file not found: ${rawVideo}`);
    if (copyIntoJob) {
      const destName = path.basename(abs);
      const destPath = path.join(assetsDir, destName);
      if (path.resolve(destPath) !== abs) {
        await fs.copyFile(abs, destPath);
      }
      mountedVideos.push(`assets/${destName}`);
    } else {
      mountedVideos.push(abs);
    }
  }

  let mountedCover: string | undefined;
  if (options.coverImage) {
    const absCover = path.resolve(options.coverImage);
    const stat = await fs.stat(absCover);
    if (!stat.isFile()) throw new Error(`Promo cover image not found: ${options.coverImage}`);
    if (copyIntoJob) {
      const destName = path.basename(absCover);
      const destPath = path.join(assetsDir, destName);
      if (path.resolve(destPath) !== absCover) {
        await fs.copyFile(absCover, destPath);
      }
      mountedCover = `assets/${destName}`;
    } else {
      mountedCover = absCover;
    }
  }

  const targetChannels: JobChannel[] =
    typeof options.channels === 'string'
      ? parseJobChannels(options.channels)
      : Array.isArray(options.channels) && options.channels.length > 0
        ? options.channels
        : handoff.items.map((i) => i.channel);

  for (const ch of targetChannels) {
    let item = handoff.items.find((i) => i.channel === ch);
    if (!item) {
      const utm = buildUtmParams({
        channel: ch,
        jobId: handoff.jobId,
        template: handoff.template,
        campaign: options.campaign,
      });
      const base = options.targetBaseUrl || defaultWorkBaseUrl(handoff.jobId);
      const targetUrl = injectUtmParams(base, utm);
      item = {
        channel: ch,
        publishMode: defaultPublishModeForChannel(ch),
        status: 'pending',
        title: handoff.title,
        summary: '',
        tags: [],
        copy: {
          title: handoff.title,
          body: '',
          tags: [],
          pinnedComment: buildPlgPinnedComment({ targetUrl, template: handoff.template, locale: jobLocale }),
        },
        files: [],
        targetUrl,
        utm,
      };
      handoff.items.push(item);
    }

    if (mountedVideos.length > 0) {
      const existing = new Set(item.videoFiles || []);
      for (const v of mountedVideos) existing.add(v);
      item.videoFiles = Array.from(existing);
    }
    if (mountedCover) {
      const existingFiles = new Set(item.files || []);
      existingFiles.add(mountedCover);
      item.files = [mountedCover, ...Array.from(existingFiles).filter((f) => f !== mountedCover)];
    }
    if (options.campaign || options.targetBaseUrl) {
      const utm = buildUtmParams({
        channel: ch,
        jobId: handoff.jobId,
        template: handoff.template,
        campaign: options.campaign || item.utm?.utm_campaign,
      });
      const base = options.targetBaseUrl || item.targetUrl || defaultWorkBaseUrl(handoff.jobId);
      const nextTargetUrl = injectUtmParams(base, utm);
      item.utm = utm;
      item.targetUrl = nextTargetUrl;
      if (item.copy?.pinnedComment) {
        item.copy.pinnedComment = buildPlgPinnedComment({
          targetUrl: nextTargetUrl,
          template: handoff.template,
          locale: jobLocale,
        });
      }
    }
  }

  handoff.updatedAt = new Date().toISOString();
  await atomicWriteJson(handoffPath, handoff);

  return {
    jobDir,
    handoffPath,
    mountedVideos,
    mountedCover,
    handoff,
  };
}

export async function runSellerPublish(
  options: SellerPublishRouterOptions
): Promise<SellerPublishRouterResult> {
  const jobDir = path.resolve(options.jobDir);
  const workspaceDir = inferWorkspaceDir(jobDir, options.workspaceDir);
  const { handoffPath, handoff } = await loadOrBuildHandoff(jobDir);
  const jobLocale = await resolveJobLocale(jobDir);

  const requestedChannels: JobChannel[] = (() => {
    if (!options.channels) {
      return handoff.items
        .map((i) => i.channel)
        .filter((ch) => getSellerPublishAdapter(ch) !== null);
    }
    if (typeof options.channels === 'string') {
      if (options.channels.trim().toLowerCase() === 'all') {
        return handoff.items
          .map((i) => i.channel)
          .filter((ch) => getSellerPublishAdapter(ch) !== null);
      }
      return parseJobChannels(options.channels);
    }
    return options.channels;
  })();

  if (requestedChannels.length === 0) {
    throw new Error(
      `No supported seller channels matched. Supported channels: ${listSupportedSellerChannels().join(', ')}`
    );
  }

  const outcomes: PublishExecutionOutcome[] = [];
  let handoffDirty = false;
  const nowIso = new Date().toISOString();

  for (const ch of requestedChannels) {
    const adapter = getSellerPublishAdapter(ch);
    if (!adapter) {
      throw new Error(
        `Channel "${ch}" does not have an active publisher adapter yet. Supported: ${listSupportedSellerChannels().join(', ')}`
      );
    }

    let item: PublishHandoffItemV2 | undefined = handoff.items.find((i) => i.channel === ch);
    if (!item) {
      const utm = buildUtmParams({
        channel: ch,
        jobId: handoff.jobId,
        template: handoff.template,
      });
      const targetUrl = injectUtmParams(defaultWorkBaseUrl(handoff.jobId), utm);
      item = {
        channel: ch,
        publishMode: defaultPublishModeForChannel(ch),
        status: 'pending',
        title: handoff.title,
        summary: '',
        tags: [],
        copy: {
          title: handoff.title,
          body: '',
          tags: [],
          pinnedComment: buildPlgPinnedComment({ targetUrl, template: handoff.template, locale: jobLocale }),
        },
        files: [],
        targetUrl,
        utm,
      };
      handoff.items.push(item);
      handoffDirty = true;
    }

    const mode: PublishMode = options.mode || item.publishMode || defaultPublishModeForChannel(ch);
    const outcome = await adapter.execute(
      {
        workspaceDir,
        jobDir,
        handoff,
        mode,
        dryRun: Boolean(options.dryRun),
        confirm: options.confirm === true,
        chromePort: options.chromePort || 9222,
        account: options.account,
        thumbMediaId: options.thumbMediaId,
        recoverMediaId: options.recoverMediaId,
        env: options.env || process.env,
      },
      item
    );

    outcomes.push(outcome);

    if (outcome.status === 'published' || outcome.status === 'draft_saved') {
      item.status = outcome.status === 'published' ? 'published' : 'draft_saved';
      if (outcome.receiptId) item.receiptId = outcome.receiptId;
      if (outcome.externalPostId) item.externalPostId = outcome.externalPostId;
      if (outcome.externalUrl) item.publishedUrl = outcome.externalUrl;
      if (outcome.status === 'published') item.publishedAt = nowIso;
      handoffDirty = true;
    } else if (outcome.status === 'failed' || outcome.status === 'blocked') {
      item.status = 'failed';
      handoffDirty = true;
    }
  }

  if (handoffDirty) {
    handoff.updatedAt = nowIso;
    await atomicWriteJson(handoffPath, handoff);
  }

  const ok = outcomes.every((o) => o.status !== 'failed' && o.status !== 'blocked');
  return {
    ok,
    jobDir,
    workspaceDir,
    jobId: handoff.jobId,
    handoffPath,
    outcomes,
  };
}
