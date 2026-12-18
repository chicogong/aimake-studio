import type { JobChannel, PublishHandoffItemV2, PublishHandoffV2, PublishMode } from '../../jobs/job-bus.js';
import type { ChannelReceipt } from '../channel-receipt.js';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

export interface PreflightReport {
  ok: boolean;
  requiresConfirmation: boolean;
  issues: ValidationIssue[];
  redactedCount: number;
  resolvedFiles: string[];
  resolvedVideoFiles: string[];
}

export interface PublishExecutionContext {
  workspaceDir: string;
  jobDir: string;
  handoff: PublishHandoffV2;
  mode: PublishMode;
  dryRun: boolean;
  confirm: boolean;
  chromePort: number;
  account?: string;
  thumbMediaId?: string;
  recoverMediaId?: string;
  env: NodeJS.ProcessEnv;
}

export type PublishOutcomeStatus =
  | 'dry_run'
  | 'awaiting_confirmation'
  | 'draft_saved'
  | 'published'
  | 'packaged'
  | 'blocked'
  | 'failed';

export interface PublishExecutionOutcome {
  channel: JobChannel;
  requestedMode: PublishMode;
  effectiveMode: PublishMode;
  status: PublishOutcomeStatus;
  message: string;
  preflight: PreflightReport;
  receipt?: ChannelReceipt;
  receiptId?: string;
  externalPostId?: string;
  externalUrl?: string;
  packDir?: string;
  preview?: {
    title: string;
    body: string;
    threadPosts?: string[];
    pinnedComment?: string;
    targetUrl?: string;
    files: string[];
    videoFiles: string[];
  };
}

export interface SellerPublishAdapter {
  readonly channel: JobChannel;
  readonly supportedModes: readonly PublishMode[];
  validate(item: PublishHandoffItemV2, ctx: PublishExecutionContext): Promise<ValidationIssue[]>;
  execute(ctx: PublishExecutionContext, item: PublishHandoffItemV2): Promise<PublishExecutionOutcome>;
}
