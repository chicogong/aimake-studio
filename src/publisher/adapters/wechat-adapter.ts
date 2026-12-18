import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublishHandoffItemV2 } from '../../jobs/job-bus.js';
import { deliverWeChatDraft } from '../channel-delivery.js';
import { runPublishPreflight } from './preflight.js';
import type { PublishExecutionContext, PublishExecutionOutcome, SellerPublishAdapter, ValidationIssue } from './types.js';

async function resolveWeChatManuscript(ctx: PublishExecutionContext): Promise<string> {
  const draftDeck = path.join(ctx.jobDir, 'draft.deck.md');
  try {
    await fs.access(draftDeck);
    return draftDeck;
  } catch {
    return path.join(ctx.jobDir, 'renders', 'article.wechat.html');
  }
}

async function writeWeChatManualPack(
  ctx: PublishExecutionContext,
  item: PublishHandoffItemV2,
  resolvedFiles: string[]
): Promise<string> {
  const packDir = path.join(ctx.jobDir, 'publish', 'wechat');
  await fs.mkdir(packDir, { recursive: true });
  await fs.writeFile(
    path.join(packDir, 'pack.json'),
    `${JSON.stringify(
      {
        channel: 'wechat',
        jobId: ctx.handoff.jobId,
        title: item.copy.title,
        summary: item.copy.body,
        targetUrl: item.targetUrl,
        utm: item.utm,
        files: resolvedFiles,
      },
      null,
      2
    )}\n`,
    'utf8'
  );
  return packDir;
}

export const wechatPublishAdapter: SellerPublishAdapter = {
  channel: 'wechat',
  supportedModes: ['api_draft', 'manual_pack'],

  async validate(): Promise<ValidationIssue[]> {
    return [];
  },

  async execute(ctx: PublishExecutionContext, item: PublishHandoffItemV2): Promise<PublishExecutionOutcome> {
    const preflight = await runPublishPreflight(item, {
      jobDir: ctx.jobDir,
      workspaceDir: ctx.workspaceDir,
      mode: ctx.mode,
      confirm: ctx.confirm,
    });
    const preview = {
      title: item.copy.title,
      body: item.copy.body,
      pinnedComment: item.copy.pinnedComment,
      targetUrl: item.targetUrl,
      files: preflight.resolvedFiles,
      videoFiles: preflight.resolvedVideoFiles,
    };

    if (!preflight.ok) {
      return {
        channel: 'wechat',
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
        channel: 'wechat',
        requestedMode: ctx.mode,
        effectiveMode: ctx.mode,
        status: 'dry_run',
        message: 'Dry-run ready for WeChat Official Account draft (draft/add + draft/get read-back).',
        preflight,
        preview,
      };
    }

    const hasCreds = Boolean(ctx.env.WECHAT_APP_ID && ctx.env.WECHAT_APP_SECRET);
    const hasMock = Boolean(ctx.env.AIMAKE_CHANNEL_TEST_ORIGIN?.trim());

    if (ctx.mode === 'manual_pack' || (!hasCreds && !hasMock)) {
      const packDir = await writeWeChatManualPack(ctx, item, preflight.resolvedFiles);
      return {
        channel: 'wechat',
        requestedMode: ctx.mode,
        effectiveMode: 'manual_pack',
        status: 'packaged',
        message: hasCreds
          ? `WeChat manual pack written to ${packDir}.`
          : `WECHAT_APP_ID/WECHAT_APP_SECRET not set; degraded safely to manual pack at ${packDir}.`,
        preflight,
        packDir,
        preview,
      };
    }

    const manuscript = await resolveWeChatManuscript(ctx);
    const receipt = await deliverWeChatDraft(
      {
        workspace: ctx.workspaceDir,
        file: manuscript,
        account: ctx.account,
        thumbMediaId: ctx.thumbMediaId,
        recoverMediaId: ctx.recoverMediaId,
      },
      ctx.env
    );

    return {
      channel: 'wechat',
      requestedMode: ctx.mode,
      effectiveMode: 'api_draft',
      status: receipt.state === 'draft_saved' ? 'draft_saved' : 'failed',
      message:
        receipt.state === 'draft_saved'
          ? `WeChat draft created and verified by read-back (${receipt.mediaId || receipt.id}).`
          : `WeChat draft delivery ended in state "${receipt.state}" (${receipt.code || 'unknown'}).`,
      preflight,
      receipt,
      receiptId: receipt.id,
      externalPostId: receipt.mediaId || receipt.externalPostId,
      externalUrl: receipt.externalUrl,
      preview,
    };
  },
};
