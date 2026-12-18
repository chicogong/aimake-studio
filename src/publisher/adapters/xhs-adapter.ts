import fs from 'node:fs/promises';
import path from 'node:path';
import type { PublishHandoffItemV2 } from '../../jobs/job-bus.js';
import { checkLocalChromeDebugPort, editorUrls } from '../browser-publisher.js';
import { receiptId, runChannelOperation } from '../channel-receipt.js';
import { runPublishPreflight } from './preflight.js';
import type { PublishExecutionContext, PublishExecutionOutcome, SellerPublishAdapter, ValidationIssue } from './types.js';

function defaultXhsPublishUrl(): string {
  return `${editorUrls.xiaohongshu.replace(/\/+$/, '')}/publish/publish`;
}

function localCdpEndpoint(port: number): string {
  return ['http:', '', `127.0.0.1:${port}`].join('/');
}

function buildXhsNoteBody(item: PublishHandoffItemV2): string {
  const tags = (item.copy.tags || [])
    .map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`))
    .join(' ');
  return [item.copy.body.trim(), tags].filter(Boolean).join('\n\n');
}

async function writeXhsManualPack(
  ctx: PublishExecutionContext,
  item: PublishHandoffItemV2,
  resolvedFiles: string[],
  resolvedVideoFiles: string[]
): Promise<string> {
  const packDir = path.join(ctx.jobDir, 'publish', 'xhs');
  await fs.mkdir(packDir, { recursive: true });
  const body = buildXhsNoteBody(item);
  await fs.writeFile(
    path.join(packDir, 'note.txt'),
    `标题：\n${item.copy.title}\n\n正文：\n${body}\n`,
    'utf8'
  );
  if (item.copy.pinnedComment) {
    await fs.writeFile(path.join(packDir, 'pinned-comment.txt'), `${item.copy.pinnedComment}\n`, 'utf8');
  }
  await fs.writeFile(
    path.join(packDir, 'pack.json'),
    `${JSON.stringify(
      {
        channel: 'xhs',
        jobId: ctx.handoff.jobId,
        title: item.copy.title,
        body,
        pinnedComment: item.copy.pinnedComment,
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

export const xhsPublishAdapter: SellerPublishAdapter = {
  channel: 'xhs',
  supportedModes: ['cdp_draft', 'manual_pack'],

  async validate(item: PublishHandoffItemV2): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    if (item.copy.title.trim().length > 20) {
      issues.push({
        severity: 'warning',
        code: 'XHS_TITLE_OVER_20_CHARS',
        message: 'Xiaohongshu title exceeds 20 characters and will be truncated to 20 chars in draft.',
      });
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
    const noteBody = buildXhsNoteBody(item);
    const title20 = item.copy.title.trim().slice(0, 20);
    const preview = {
      title: title20,
      body: noteBody,
      pinnedComment: item.copy.pinnedComment,
      targetUrl: item.targetUrl,
      files: preflight.resolvedFiles,
      videoFiles: preflight.resolvedVideoFiles,
    };

    if (!preflight.ok) {
      return {
        channel: 'xhs',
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
        channel: 'xhs',
        requestedMode: ctx.mode,
        effectiveMode: ctx.mode,
        status: 'dry_run',
        message: `Dry-run ready for Xiaohongshu CDP draft (port ${ctx.chromePort}, ${preflight.resolvedFiles.length} image(s), ${preflight.resolvedVideoFiles.length} video(s)). Final publish stays manual.`,
        preflight,
        preview,
      };
    }

    const mediaToUpload =
      preflight.resolvedVideoFiles.length > 0
        ? [preflight.resolvedVideoFiles[0]!]
        : preflight.resolvedFiles.filter((f) => /\.(png|jpe?g|webp)$/i.test(f));

    if (ctx.mode === 'manual_pack') {
      const packDir = await writeXhsManualPack(
        ctx,
        item,
        preflight.resolvedFiles,
        preflight.resolvedVideoFiles
      );
      return {
        channel: 'xhs',
        requestedMode: ctx.mode,
        effectiveMode: 'manual_pack',
        status: 'packaged',
        message: `Xiaohongshu manual pack written to ${packDir}.`,
        preflight,
        packDir,
        preview,
      };
    }

    const chromeReady = await checkLocalChromeDebugPort(ctx.chromePort);
    if (!chromeReady) {
      const packDir = await writeXhsManualPack(
        ctx,
        item,
        preflight.resolvedFiles,
        preflight.resolvedVideoFiles
      );
      return {
        channel: 'xhs',
        requestedMode: ctx.mode,
        effectiveMode: 'manual_pack',
        status: 'packaged',
        message: `Local Chrome CDP port ${ctx.chromePort} not reachable (launch Chrome with --remote-debugging-port=${ctx.chromePort} to reuse your logged-in session). Degraded safely to manual pack at ${packDir}.`,
        preflight,
        packDir,
        preview,
      };
    }

    const targetEditorUrl = ctx.env.AIMAKE_XHS_CREATOR_URL?.trim() || defaultXhsPublishUrl();
    const envLabel: 'platform' | 'local-test' = ctx.env.AIMAKE_XHS_CREATOR_URL?.trim()
      ? 'local-test'
      : 'platform';
    const opId = receiptId(['xhs', ctx.handoff.jobId, ctx.handoff.sourceSha256, `cdp:${ctx.chromePort}`]);

    const receipt = await runChannelOperation(
      ctx.workspaceDir,
      {
        id: opId,
        channel: 'xhs',
        environment: envLabel,
        recipient: `chrome-cdp:${ctx.chromePort}`,
        title: title20 || ctx.handoff.title,
        source: path.relative(ctx.workspaceDir, path.join(ctx.jobDir, 'publish', 'handoff.json')),
        sourceHash: ctx.handoff.sourceSha256 || opId,
      },
      async (r, save) => {
        r.state = 'unknown';
        r.step = 'cdp_attach';
        await save();

        const { chromium } = await import('playwright');
        const browser = await chromium.connectOverCDP(localCdpEndpoint(ctx.chromePort), {
          timeout: 5000,
        });
        try {
          const context = browser.contexts()[0] || (await browser.newContext());
          const page = await context.newPage();
          await page.goto(targetEditorUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });

          // Tier 1-3 semantic file upload
          if (mediaToUpload.length > 0) {
            const fileInput = page.locator('input[type="file"]').first();
            if ((await fileInput.count()) > 0) {
              await fileInput.setInputFiles(mediaToUpload);
            }
          }

          // Tier 1-3 semantic title fill
          const titleInput = page
            .locator('[data-testid="xhs-title"], input[placeholder*="标题"], textarea[placeholder*="标题"]')
            .first();
          if (await titleInput.isVisible().catch(() => false)) {
            await titleInput.fill(title20);
          }

          // Tier 1-3 semantic body fill
          const bodyInput = page
            .locator(
              '[data-testid="xhs-body"], .ql-editor[contenteditable="true"], [contenteditable="true"], textarea[placeholder*="正文"]'
            )
            .first();
          if (await bodyInput.isVisible().catch(() => false)) {
            await bodyInput.click();
            await bodyInput.fill(noteBody).catch(async () => {
              await page.keyboard.insertText(noteBody);
            });
          }

          // Optional save-draft button (NEVER clicks final "发布" button!)
          const draftBtn = page
            .locator('[data-testid="xhs-save-draft"], button:has-text("暂存离开"), button:has-text("存草稿")')
            .first();
          if (await draftBtn.isVisible().catch(() => false)) {
            await draftBtn.click();
          }

          r.state = 'draft_saved';
          r.step = 'cdp_draft_filled_awaiting_human_publish';
          r.externalUrl = page.url();
        } finally {
          // Disconnect CDP transport only; keeps user's Chrome tab open for human review & publish
          await browser.close();
        }
      }
    );

    return {
      channel: 'xhs',
      requestedMode: ctx.mode,
      effectiveMode: 'cdp_draft',
      status: receipt.state === 'draft_saved' ? 'draft_saved' : 'failed',
      message:
        receipt.state === 'draft_saved'
          ? 'Xiaohongshu draft filled in local Chrome session (human review & final publish required).'
          : `Xiaohongshu CDP draft ended in state "${receipt.state}".`,
      preflight,
      receipt,
      receiptId: receipt.id,
      externalUrl: receipt.externalUrl,
      preview,
    };
  },
};
