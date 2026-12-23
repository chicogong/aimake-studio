import path from 'node:path';
import type { Command } from 'commander';
import { readChannelReceipt, type ChannelReceipt } from './channel-receipt.js';

const stateLabels: Record<ChannelReceipt['state'], string> = {
  preparing: '正在准备渠道素材', draft_saved: '公众号草稿已回读', notified: 'Telegram 已返回消息回执', published: '已确认发布并记录外部回执',
  rejected: '请求失败，可在处理原因后重试', draft_unverified: '已取得草稿 ID，重试将只回读',
  unknown: '平台结果未知，请先在目标账号人工核对，重复命令不会重发',
};

function output(receipt: ChannelReceipt, json: boolean, inspect = false) {
  if (json) console.log(JSON.stringify(receipt, null, 2));
  else console.log([
    (receipt.environment === 'local-test' ? '本地协议测试 · ' : '') + stateLabels[receipt.state],
    receipt.title, `回执 ${receipt.id}`, receipt.code, receipt.retryAt && `可重试时间 ${receipt.retryAt}`,
  ].filter(Boolean).join('\n'));
  if (!inspect && !['draft_saved', 'notified'].includes(receipt.state)) process.exitCode = 1;
}

export function registerChannelCommands(program: Command) {
  const channel = program.command('channel').description('Create a native WeChat draft and notify a chosen Telegram chat');
  channel.command('wechat-draft <file>')
    .description('Upload local illustrations, create one WeChat Official Account draft, then read it back')
    .option('-w, --workspace <dir>', 'Workspace containing the manuscript and channel receipts', '.')
    .option('--account <app-id>', 'Check the selected official account against the runtime AppID before any request')
    .option('--recover-media-id <id>', 'Verify a manually identified draft after an uncertain create without creating another')
    .option('--thumb-media-id <id>', 'Existing permanent WeChat cover media ID (defaults to uploading the first illustration)')
    .option('--json', 'Emit a machine-readable receipt')
    .action(async (file, opts) => output(await (await import('./channel-delivery.js')).deliverWeChatDraft({
      workspace: path.resolve(opts.workspace), file, account: opts.account, thumbMediaId: opts.thumbMediaId, recoverMediaId: opts.recoverMediaId,
    }), opts.json || program.opts().json));
  channel.command('telegram-notify <draft-receipt-id>')
    .description('Send one confirmed draft receipt to a specific Telegram chat')
    .requiredOption('--chat-id <id>', 'Numeric Telegram chat ID')
    .option('-w, --workspace <dir>', 'Workspace containing the verified draft receipt', '.')
    .option('--json', 'Emit a machine-readable receipt')
    .action(async (draft, opts) => output(await (await import('./channel-delivery.js')).notifyTelegram({
      workspace: path.resolve(opts.workspace), draft, chatId: opts.chatId,
    }), opts.json || program.opts().json));
  channel.command('status <receipt-id>')
    .description('Read a local channel receipt without connecting to a platform')
    .option('-w, --workspace <dir>', 'Workspace containing the receipt', '.')
    .option('--json', 'Emit a machine-readable receipt')
    .action(async (id, opts) => output(await readChannelReceipt(path.resolve(opts.workspace), id), opts.json || program.opts().json, true));
}
