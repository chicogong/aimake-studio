import { Command, InvalidArgumentError } from 'commander';
import { sha256Hex } from '../wiki/wiki-engine.js';
import { addFeedSubscription, removeFeedSubscription } from './feed-scheduler.js';
import { existingWorkspace, runFeedCycle } from './feed-worker.js';
import { feedWorkerStatus, serveFeedWorker, startFeedWorker, stopFeedWorker } from './feed-worker-service.js';

const integer = (value: string) => {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 86400) throw new InvalidArgumentError('请输入 1 到 86400 之间的整数');
  return parsed;
};

export function registerFeedWorkerCommand(program: Command): void {
  const watch = program.command('watch').description('关闭 Studio 后按工作区定时采集订阅、整理成知识卡');
  const sub = (name: string, description: string) => watch.command(name).description(description)
    .option('-w, --workspace <dir>', '工作区目录', '.');
  const emit = (value: unknown, message: string) => {
    console.log(program.opts().json ? JSON.stringify(value, null, 2) : message);
  };
  const modeOptions = (command: Command) => command
    .option('--ai', '将订阅标题和摘要交给工作区配置的模型 API，整理为知识卡')
    .option('--interval <seconds>', '后台检查间隔（每个订阅仍遵守自己的更新周期）', integer, 60);

  modeOptions(sub('start', '启动独立后台任务'))
    .action(async opts => {
      const workspace = await existingWorkspace(opts.workspace);
      const session = await startFeedWorker(workspace, Boolean(opts.ai), opts.interval);
      emit(session, '后台订阅已启动 · ' + workspace + (session.ai ? ' · 采集与 AI 整理' : ' · 仅采集'));
    });
  modeOptions(sub('serve', '在前台运行，可交给系统服务管理器托管'))
    .action(async opts => { await serveFeedWorker(await existingWorkspace(opts.workspace), Boolean(opts.ai), opts.interval); });
  sub('stop', '停止当前工作区的后台任务，保留采集结果和待办')
    .action(async opts => {
      const result = await stopFeedWorker(await existingWorkspace(opts.workspace));
      emit(result, result.wasRunning ? '后台订阅已停止' : '此工作区没有运行中的后台订阅');
    });
  sub('once', '立即检查到期订阅，处理一批待整理材料')
    .option('--ai', '使用工作区模型 API 整理已采集的材料')
    .option('--retry', '立即重试曾失败的 AI 整理')
    .action(async opts => {
      const result = await runFeedCycle(await existingWorkspace(opts.workspace), { ai: Boolean(opts.ai), retry: Boolean(opts.retry) });
      emit(result, ['新增素材 ' + result.captured, '新增知识卡 ' + result.organized, '整理失败 ' + result.failed,
        ...result.feeds.filter(feed => !feed.success).map(feed => feed.subscriptionId + '：' + feed.error),
        ...(result.waitingForModel ? ['请在工作区设置中配置模型 API，待整理素材已保留'] : []),
      ].join('\n'));
    });
  sub('status', '查看运行状态、订阅、错误、待整理材料和最新知识卡')
    .action(async opts => {
      const status = await feedWorkerStatus(await existingWorkspace(opts.workspace));
      const { session, queue } = status;
      emit(status, [
        status.workspace, status.running ? (session?.ai ? '运行中 · 采集与 AI 整理' : '运行中 · 仅采集') : '已停止',
        ...(status.interrupted ? ['上次任务意外中断，可运行 watch start 继续。'] : []),
        '模型 API：' + (status.model || '尚未配置'), '最近检查：' + (queue.lastCycleAt || '尚未运行'),
        ...(status.running && session?.ai && !status.model ? ['待整理素材已保留。请在工作区设置中启用模型 API。'] : []),
        '近期已采集 ' + queue.captured + ' · 已整理 ' + queue.organized + ' · 待整理 ' + queue.pending,
        ...status.subscriptions.map(feed => feed.name + ' [' + feed.id + '] · ' + (feed.lastError || feed.nextCheckAt || '等待首次检查')),
        ...queue.failures.map(failure => failure.title + ' · ' + failure.error + ' · 重试 ' + failure.retryAt),
        ...queue.latest.map(item => item.title + ' → ' + item.wiki),
        ...(session?.lastError ? ['后台错误：' + session.lastError] : []),
      ].join('\n'));
    });
  sub('subscribe <url>', '订阅一个 RSS 或 Atom 源')
    .option('--name <name>', '来源显示名称')
    .option('--minutes <minutes>', '来源的更新间隔（分钟）', integer, 30)
    .action(async (value, opts) => {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('请输入 HTTP(S) 订阅地址');
      const id = 'rss-' + sha256Hex(url.href).slice(0, 16);
      await addFeedSubscription(await existingWorkspace(opts.workspace), {
        id, type: 'rss', url: url.href, name: opts.name || url.hostname, intervalMinutes: opts.minutes, itemCount: 0,
      });
      emit({ id }, '已添加订阅：' + id);
    });
  sub('unsubscribe <id>', '停止检查该订阅，保留已采集材料')
    .action(async (id, opts) => {
      await removeFeedSubscription(await existingWorkspace(opts.workspace), id);
      emit({ id }, '已取消订阅：' + id);
    });
}
