import type { PublishHandoffItemV2, PublishMode } from '../../jobs/job-bus.js';
import { runPublishPreflight } from './preflight.js';
import type {
  PublishExecutionContext,
  PublishExecutionOutcome,
  SellerPublishAdapter,
  ValidationIssue,
} from './types.js';

export const POSTIZ_SUPPORTED_PLATFORMS = [
  'x',
  'devto',
  'bluesky',
  'linkedin',
  'youtube',
  'reddit',
  'threads',
  'mastodon',
  'medium',
  'hashnode',
] as const;

export type PostizPlatform = (typeof POSTIZ_SUPPORTED_PLATFORMS)[number];

export interface PostizCliPlan {
  platform: string;
  mode: 'draft' | 'schedule' | 'now';
  scheduledAt?: string;
  command: string;
  args: string[];
  payload: {
    type: 'draft' | 'schedule' | 'now';
    date: string;
    shortLink: boolean;
    tags: string[];
    posts: Array<{
      integration: { id: string };
      value: Array<{ content: string; image: Array<{ path: string }> }>;
    }>;
  };
  envConfigured: boolean;
}

export function isPostizSupportedPlatform(platform: string): boolean {
  return (POSTIZ_SUPPORTED_PLATFORMS as readonly string[]).includes(platform.toLowerCase());
}

export function buildPostizCliPlan(opts: {
  platform: string;
  content: string;
  mediaFiles?: string[];
  tags?: string[];
  mode?: 'draft' | 'schedule' | 'now';
  scheduledAt?: string;
  integrationId?: string;
  env?: NodeJS.ProcessEnv;
}): PostizCliPlan {
  const mode = opts.mode || (opts.scheduledAt ? 'schedule' : 'draft');
  const date = opts.scheduledAt || new Date().toISOString();
  const env = opts.env || process.env;
  const integrationId =
    opts.integrationId ||
    env[`POSTIZ_INTEGRATION_${opts.platform.toUpperCase()}`] ||
    `<postiz-${opts.platform}-integration-id>`;
  const envConfigured = Boolean(env.POSTIZ_API_KEY && env.POSTIZ_API_KEY.trim().length > 0);
  const media = (opts.mediaFiles || []).map((p) => ({ path: p }));

  const args = [
    'posts:create',
    '-c',
    opts.content,
    '-t',
    mode,
    '-d',
    date,
    '-i',
    integrationId,
  ];
  for (const f of opts.mediaFiles || []) {
    args.push('-m', f);
  }

  return {
    platform: opts.platform,
    mode,
    scheduledAt: opts.scheduledAt,
    command: 'postiz',
    args,
    payload: {
      type: mode,
      date,
      shortLink: false,
      tags: opts.tags || [],
      posts: [
        {
          integration: { id: integrationId },
          value: [{ content: opts.content, image: media }],
        },
      ],
    },
    envConfigured,
  };
}

export const postizPublishAdapter: SellerPublishAdapter = {
  channel: 'x',
  supportedModes: ['postiz_draft', 'api_auto'] as readonly PublishMode[],

  async validate(item: PublishHandoffItemV2, ctx: PublishExecutionContext): Promise<ValidationIssue[]> {
    const issues: ValidationIssue[] = [];
    if (!item.copy.body || !item.copy.body.trim()) {
      issues.push({
        severity: 'error',
        code: 'POSTIZ_EMPTY_CONTENT',
        message: 'Postiz 发布内容不能为空。',
      });
    }
    if (!ctx.dryRun && !(ctx.env.POSTIZ_API_KEY || '').trim()) {
      issues.push({
        severity: 'warning',
        code: 'POSTIZ_API_KEY_MISSING',
        message: '未配置 POSTIZ_API_KEY，将以 dry-run / CLI 计划模式输出草稿命令。',
      });
    }
    return issues;
  },

  async execute(ctx: PublishExecutionContext, item: PublishHandoffItemV2): Promise<PublishExecutionOutcome> {
    const extraIssues = await this.validate(item, ctx);
    const basePreflight = await runPublishPreflight(item, { jobDir: ctx.jobDir, workspaceDir: ctx.workspaceDir, mode: ctx.mode, confirm: ctx.confirm });
    const preflight = { ...basePreflight, issues: [...basePreflight.issues, ...extraIssues], ok: basePreflight.ok && !extraIssues.some((i) => i.severity === 'error') };

    const effectiveMode: PublishMode = ctx.mode;
    const plan = buildPostizCliPlan({
      platform: item.channel,
      content: [item.copy.title, item.copy.body].filter(Boolean).join('\n\n'),
      mediaFiles: preflight.resolvedFiles,
      mode: effectiveMode === 'api_auto' ? 'now' : 'draft',
      env: ctx.env,
    });

    if (!preflight.ok) {
      return {
        channel: item.channel,
        requestedMode: ctx.mode,
        effectiveMode,
        status: 'blocked',
        message: 'Postiz preflight 未通过，已阻断发布。',
        preflight,
      };
    }

    if (ctx.dryRun || !plan.envConfigured) {
      return {
        channel: item.channel,
        requestedMode: ctx.mode,
        effectiveMode,
        status: 'dry_run',
        message: plan.envConfigured
          ? `[Postiz dry-run] 已生成 ${item.channel} 草稿/排期计划（${plan.command} ${plan.args[0]}）。`
          : `[Postiz 未配置 API Key] 已生成离线 CLI 计划，配置 POSTIZ_API_KEY 后可直接推草稿/排期。`,
        preflight,
        preview: {
          title: item.copy.title,
          body: item.copy.body,
          targetUrl: item.targetUrl,
          files: preflight.resolvedFiles,
          videoFiles: preflight.resolvedVideoFiles,
        },
      };
    }

    if (effectiveMode === 'api_auto' && !ctx.confirm) {
      return {
        channel: item.channel,
        requestedMode: ctx.mode,
        effectiveMode,
        status: 'awaiting_confirmation',
        message: 'Postiz 直接发布需要显式传入 --confirm（Draft-First 安全门禁）。',
        preflight,
      };
    }

    const baseUrl = (ctx.env.POSTIZ_API_URL || 'https://api.postiz.com/public/v1').replace(/\/$/, '');
    const resp = await fetch(`${baseUrl}/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: ctx.env.POSTIZ_API_KEY || '',
      },
      body: JSON.stringify(plan.payload),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => resp.statusText);
      return {
        channel: item.channel,
        requestedMode: ctx.mode,
        effectiveMode,
        status: 'failed',
        message: `Postiz API 调用失败 (${resp.status}): ${errText.slice(0, 200)}`,
        preflight,
      };
    }

    const data = (await resp.json().catch(() => ({}))) as { id?: string; postId?: string; url?: string };
    return {
      channel: item.channel,
      requestedMode: ctx.mode,
      effectiveMode,
      status: effectiveMode === 'api_auto' ? 'published' : 'draft_saved',
      message: `已通过 Postiz 写入 ${item.channel}（${effectiveMode === 'api_auto' ? '已发布' : '已存草稿'}）。`,
      preflight,
      externalPostId: data.id || data.postId,
      externalUrl: data.url,
    };
  },
};
