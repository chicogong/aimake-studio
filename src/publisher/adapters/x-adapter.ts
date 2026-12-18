import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublishHandoffItemV2 } from '../../jobs/job-bus.js';
import { receiptId, runChannelOperation } from '../channel-receipt.js';
import { runPublishPreflight } from './preflight.js';
import type { PublishExecutionContext, PublishExecutionOutcome, SellerPublishAdapter, ValidationIssue } from './types.js';

const X_MAX_POST_LEN = 280;

function defaultXApiOrigin(): string {
  return ['https:', '', 'api.x.com'].join('/');
}

function defaultXWebOrigin(): string {
  return ['https:', '', 'x.com'].join('/');
}

export function buildXThreadPosts(item: PublishHandoffItemV2): string[] {
  if (item.copy.threadPosts && item.copy.threadPosts.length > 0) {
    return item.copy.threadPosts.map((p) => p.trim()).filter(Boolean);
  }

  const tags = (item.copy.tags || [])
    .slice(0, 3)
    .map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`))
    .join(' ');
  const rawLead = [item.copy.title.trim(), item.copy.body.trim()].filter(Boolean).join('\n\n');
  const leadBudget = tags ? X_MAX_POST_LEN - tags.length - 2 : X_MAX_POST_LEN;
  const trimmedLead =
    rawLead.length > leadBudget
      ? `${rawLead.slice(0, Math.max(20, leadBudget - 1)).trimEnd()}…`
      : rawLead;
  const firstPost = [trimmedLead, tags].filter(Boolean).join('\n\n').slice(0, X_MAX_POST_LEN);

  const posts = [firstPost];
  const followUp = (item.copy.pinnedComment || item.targetUrl || '').trim();
  if (followUp) {
    const trimmedFollowUp =
      followUp.length > X_MAX_POST_LEN
        ? `${followUp.slice(0, X_MAX_POST_LEN - 1).trimEnd()}…`
        : followUp;
    posts.push(trimmedFollowUp);
  }
  return posts;
}

async function writeXManualPack(
  ctx: PublishExecutionContext,
  item: PublishHandoffItemV2,
  posts: string[],
  resolvedFiles: string[],
  resolvedVideoFiles: string[]
): Promise<string> {
  const packDir = path.join(ctx.jobDir, 'publish', 'x');
  await fs.mkdir(packDir, { recursive: true });
  const textOut = posts.map((p, idx) => `--- Post ${idx + 1}/${posts.length} ---\n${p}`).join('\n\n');
  await fs.writeFile(path.join(packDir, 'thread.txt'), `${textOut}\n`, 'utf8');
  await fs.writeFile(
    path.join(packDir, 'pack.json'),
    `${JSON.stringify(
      {
        channel: 'x',
        jobId: ctx.handoff.jobId,
        posts,
        targetUrl: item.targetUrl,
        utm: item.utm,
        files: resolvedFiles,
        videoFiles: resolvedVideoFiles,
      },
      null,
      2
    )}\n`,
    'utf8'
  );
  return packDir;
}

export const xPublishAdapter: SellerPublishAdapter = {
  channel: 'x',
  supportedModes: ['api_auto', 'manual_pack'],

  async validate(item: PublishHandoffItemV2): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    const posts = buildXThreadPosts(item);
    if (posts.length === 0) {
      issues.push({ severity: 'error', code: 'X_EMPTY_THREAD', message: 'No X thread posts generated.' });
    }
    return issues;
  },

  async execute(ctx: PublishExecutionContext, item: PublishHandoffItemV2): Promise<PublishExecutionOutcome> {
    const preflight = await runPublishPreflight(item, {
      jobDir: ctx.jobDir,
      workspaceDir: ctx.workspaceDir,
      mode: ctx.mode,
      confirm: ctx.confirm,
    });
    const posts = buildXThreadPosts(item);
    const preview = {
      title: item.copy.title,
      body: item.copy.body,
      threadPosts: posts,
      pinnedComment: item.copy.pinnedComment,
      targetUrl: item.targetUrl,
      files: preflight.resolvedFiles,
      videoFiles: preflight.resolvedVideoFiles,
    };

    if (!preflight.ok) {
      return {
        channel: 'x',
        requestedMode: ctx.mode,
        effectiveMode: ctx.mode,
        status: 'blocked',
        message: preflight.issues.map((i) => i.message).join('; '),
        preflight,
        preview,
      };
    }

    if (ctx.dryRun) {
      return {
        channel: 'x',
        requestedMode: ctx.mode,
        effectiveMode: ctx.mode,
        status: 'dry_run',
        message: `Dry-run ready for X (${posts.length} post(s)). Pass --confirm to publish via API.`,
        preflight,
        preview,
      };
    }

    const token =
      ctx.env.AIMAKE_X_BEARER_TOKEN ||
      ctx.env.X_API_BEARER_TOKEN ||
      ctx.env.TWITTER_BEARER_TOKEN ||
      '';
    const testOrigin = ctx.env.AIMAKE_CHANNEL_TEST_ORIGIN?.trim();

    if (ctx.mode === 'manual_pack' || (!token && !testOrigin)) {
      const packDir = await writeXManualPack(
        ctx,
        item,
        posts,
        preflight.resolvedFiles,
        preflight.resolvedVideoFiles
      );
      return {
        channel: 'x',
        requestedMode: ctx.mode,
        effectiveMode: 'manual_pack',
        status: 'packaged',
        message: token
          ? `Manual X thread pack written to ${packDir}.`
          : `X API token not configured (set AIMAKE_X_BEARER_TOKEN); degraded safely to manual pack at ${packDir}.`,
        preflight,
        packDir,
        preview,
      };
    }

    if (preflight.requiresConfirmation) {
      return {
        channel: 'x',
        requestedMode: ctx.mode,
        effectiveMode: 'api_auto',
        status: 'awaiting_confirmation',
        message: `Human confirmation required before live posting ${posts.length} tweet(s) to X. Re-run with --confirm (or confirm: true) after reviewing preview.`,
        preflight,
        preview,
      };
    }

    const apiOrigin = (testOrigin || defaultXApiOrigin()).replace(/\/+$/, '');
    const envLabel: 'platform' | 'local-test' = testOrigin ? 'local-test' : 'platform';
    const opId = receiptId(['x', ctx.handoff.jobId, ctx.handoff.sourceSha256, ctx.account || 'default']);

    const receipt = await runChannelOperation(
      ctx.workspaceDir,
      {
        id: opId,
        channel: 'x',
        environment: envLabel,
        recipient: ctx.account || '@default',
        title: item.copy.title || ctx.handoff.title,
        source: path.relative(ctx.workspaceDir, path.join(ctx.jobDir, 'publish', 'handoff.json')),
        sourceHash: ctx.handoff.sourceSha256 || opId,
      },
      async (r, save) => {
        r.state = 'unknown';
        r.step = 'post_tweet_thread';
        await save();

        let rootTweetId = '';
        let prevTweetId = '';

        for (let idx = 0; idx < posts.length; idx++) {
          const payload: Record<string, unknown> = { text: posts[idx] };
          if (prevTweetId) {
            payload.reply = { in_reply_to_tweet_id: prevTweetId };
          }
          const res = await fetch(`${apiOrigin}/2/tweets`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              ...(token && !testOrigin ? { authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            r.state = 'rejected';
            r.code = `HTTP_${res.status}`;
            throw new Error(`X API rejected post ${idx + 1} with HTTP ${res.status}`);
          }
          const data = (await res.json()) as { data?: { id?: string } };
          const id = data?.data?.id;
          if (!id) {
            r.state = 'unknown';
            r.code = 'MISSING_TWEET_ID';
            throw new Error('X API response missing data.id');
          }
          if (!rootTweetId) rootTweetId = id;
          prevTweetId = id;
        }

        // Read-back verification on root tweet
        const verifyRes = await fetch(`${apiOrigin}/2/tweets/${encodeURIComponent(rootTweetId)}`, {
          method: 'GET',
          headers: token && !testOrigin ? { authorization: `Bearer ${token}` } : {},
        });
        if (!verifyRes.ok) {
          r.state = 'draft_unverified';
          r.externalPostId = rootTweetId;
          r.code = `VERIFY_HTTP_${verifyRes.status}`;
          return;
        }

        const handleSlug = (ctx.account || 'i').replace(/^@/, '');
        r.state = 'published';
        r.step = 'post_verified';
        r.externalPostId = rootTweetId;
        r.externalUrl = `${defaultXWebOrigin()}/${handleSlug}/status/${rootTweetId}`;
      }
    );

    return {
      channel: 'x',
      requestedMode: ctx.mode,
      effectiveMode: 'api_auto',
      status: receipt.state === 'published' ? 'published' : 'failed',
      message:
        receipt.state === 'published'
          ? `Published ${posts.length} tweet(s) to X and verified read-back (${receipt.externalPostId}).`
          : `X publish ended in state "${receipt.state}" (${receipt.code || 'unknown'}).`,
      preflight,
      receipt,
      receiptId: receipt.id,
      externalPostId: receipt.externalPostId,
      externalUrl: receipt.externalUrl,
      preview,
    };
  },
};
