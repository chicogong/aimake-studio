import {
  importCreatorMetrics,
  pullAllWorkspaceMetrics,
  pullJobMetrics,
} from './collectors.js';
import {
  generateAnalyticsReport,
  type ReportGroupDimension,
} from './report.js';
import { ingestFeedbackToWorkDeck } from './workdeck-feedback.js';
import fsSync from 'node:fs';
import path from 'node:path';
import type { Command } from 'commander';
import type { JobCliHelpers } from '../jobs/job-cli.js';
import { isValidJobChannel, type JobChannel } from '../jobs/job-bus.js';
import {
  analyticsLedgerPath,
  logJobMetrics,
  readAnalyticsLedger,
  VALID_METRIC_SOURCES,
  VALID_METRIC_WINDOWS,
  type MetricSource,
  type MetricWindow,
} from './ledger.js';

function parseOptionalNumber(raw: string | undefined, label: string, CliError: JobCliHelpers['CliError'], invalidCode: 2): number | undefined {
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) {
    throw new CliError(`Invalid ${label} "${raw}". Must be a non-negative number.`, invalidCode);
  }
  return n;
}

export function registerAnalyticsCommands(program: Command, helpers: JobCliHelpers): void {
  const { printResult, CliError, EXIT_CODES } = helpers;

  const analyticsCmd = program
    .command('analytics')
    .description('Record post-publish channel metrics and query the cross-work .aimake/analytics/ledger.jsonl');

  analyticsCmd
    .command('log [jobDir]')
    .alias('record')
    .description('Append a channel metrics snapshot to jobs/<id>/analytics/metrics.json (v2) and upsert .aimake/analytics/ledger.jsonl')
    .option('-c, --channel <channel>', 'Target channel (xhs, wechat, x, youtube, reddit, linkedin, zhihu, juejin, web, ...)')
    .option('--window <window>', `Measurement window (${VALID_METRIC_WINDOWS.join(' | ')})`, 'manual')
    .option('--source <source>', `Data source (${VALID_METRIC_SOURCES.join(' | ')})`, 'manual')
    .option('--views <n>', 'Views / impressions / plays', '0')
    .option('--likes <n>', 'Likes / upvotes', '0')
    .option('--saves <n>', 'Saves / bookmarks', '0')
    .option('--comments <n>', 'Comments / replies')
    .option('--shares <n>', 'Shares / retweets')
    .option('--clicks <n>', 'Card or outbound link clicks')
    .option('--completion-rate <rate>', 'Video completion rate (0 to 1)')
    .option('--site-visits <n>', 'UTM-attributed visits to landing page')
    .option('--copy-prompt-clicks <n>', 'Clicks on "Copy AI Prompt" CTA')
    .option('--cli-installs <n>', 'Attributed npm / CLI installs')
    .option('--github-stars <n>', 'Attributed GitHub stars')
    .option('--hook-style <style>', 'Content hook style tag (e.g. data-contrast, editorial-cover)')
    .option('--notes <text>', 'Qualitative observation or post-mortem note')
    .option('-w, --workspace <dir>', 'Explicit workspace root directory for .aimake/analytics/ledger.jsonl')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobDir: string | undefined,
        opts: {
          channel?: string;
          window: string;
          source: string;
          views: string;
          likes: string;
          saves: string;
          comments?: string;
          shares?: string;
          clicks?: string;
          completionRate?: string;
          siteVisits?: string;
          copyPromptClicks?: string;
          cliInstalls?: string;
          githubStars?: string;
          hookStyle?: string;
          notes?: string;
          workspace?: string;
          json?: boolean;
        }
      ) => {
        const target = path.resolve(jobDir || '.');
        if (!fsSync.existsSync(path.join(target, 'job.json'))) {
          throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
        }

        let channel: JobChannel | undefined;
        if (opts.channel) {
          const norm = opts.channel.trim().toLowerCase();
          if (!isValidJobChannel(norm)) {
            throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
          }
          channel = norm;
        }

        if (!(VALID_METRIC_WINDOWS as readonly string[]).includes(opts.window)) {
          throw new CliError(
            `Invalid --window "${opts.window}". Supported: ${VALID_METRIC_WINDOWS.join(', ')}`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        if (!(VALID_METRIC_SOURCES as readonly string[]).includes(opts.source)) {
          throw new CliError(
            `Invalid --source "${opts.source}". Supported: ${VALID_METRIC_SOURCES.join(', ')}`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }

        const completionRate = parseOptionalNumber(opts.completionRate, '--completion-rate', CliError, EXIT_CODES.INVALID_ARGUMENTS);
        if (completionRate !== undefined && completionRate > 1) {
          throw new CliError('--completion-rate must be between 0 and 1.', EXIT_CODES.INVALID_ARGUMENTS);
        }

        const conversions = {
          siteVisits: parseOptionalNumber(opts.siteVisits, '--site-visits', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          copyPromptClicks: parseOptionalNumber(opts.copyPromptClicks, '--copy-prompt-clicks', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          cliInstalls: parseOptionalNumber(opts.cliInstalls, '--cli-installs', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          githubStars: parseOptionalNumber(opts.githubStars, '--github-stars', CliError, EXIT_CODES.INVALID_ARGUMENTS),
        };

        const res = await logJobMetrics(target, {
          channel,
          window: opts.window as MetricWindow,
          source: opts.source as MetricSource,
          views: parseOptionalNumber(opts.views, '--views', CliError, EXIT_CODES.INVALID_ARGUMENTS) ?? 0,
          likes: parseOptionalNumber(opts.likes, '--likes', CliError, EXIT_CODES.INVALID_ARGUMENTS) ?? 0,
          saves: parseOptionalNumber(opts.saves, '--saves', CliError, EXIT_CODES.INVALID_ARGUMENTS) ?? 0,
          comments: parseOptionalNumber(opts.comments, '--comments', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          shares: parseOptionalNumber(opts.shares, '--shares', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          clicks: parseOptionalNumber(opts.clicks, '--clicks', CliError, EXIT_CODES.INVALID_ARGUMENTS),
          completionRate,
          conversions,
          hookStyle: opts.hookStyle,
          notes: opts.notes,
          workspaceDir: opts.workspace ? path.resolve(opts.workspace) : undefined,
        });

        const human = [
          `Logged analytics snapshot for ${res.entry.jobId} [${res.entry.channel} · ${res.entry.window}]`,
          `  Views/Likes/Saves : ${res.entry.views} / ${res.entry.likes} / ${res.entry.saves}`,
          `  Metrics File      : ${path.relative(process.cwd(), res.metricsPath) || res.metricsPath}`,
          `  Workspace Ledger  : ${path.relative(process.cwd(), res.ledgerPath) || res.ledgerPath} (${res.ledgerTotalEntries} total, ${res.ledgerReplaced ? 'updated' : 'appended'})`,
        ].join('\n');

        printResult({ ok: true, ...res }, opts.json, human);
      }
    );

  analyticsCmd
    .command('ledger')
    .description('Query the workspace-level .aimake/analytics/ledger.jsonl across all jobs')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('-c, --channel <channel>', 'Filter by channel')
    .option('--job <jobId>', 'Filter by job ID')
    .option('-t, --template <id>', 'Filter by template ID')
    .option('--since <windowOrIso>', 'Filter by relative window (e.g. 30d, 72h) or ISO date')
    .option('--limit <n>', 'Maximum number of entries to return')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (opts: {
        workspace: string;
        channel?: string;
        job?: string;
        template?: string;
        since?: string;
        limit?: string;
        json?: boolean;
      }) => {
        const wsDir = path.resolve(opts.workspace);
        let channel: JobChannel | undefined;
        if (opts.channel) {
          const norm = opts.channel.trim().toLowerCase();
          if (!isValidJobChannel(norm)) {
            throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
          }
          channel = norm;
        }
        const limit = parseOptionalNumber(opts.limit, '--limit', CliError, EXIT_CODES.INVALID_ARGUMENTS);

        const entries = await readAnalyticsLedger(wsDir, {
          channel,
          jobId: opts.job,
          template: opts.template,
          since: opts.since,
          limit,
        });

        const totals = entries.reduce(
          (acc, e) => {
            acc.views += e.views;
            acc.likes += e.likes;
            acc.saves += e.saves;
            return acc;
          },
          { views: 0, likes: 0, saves: 0 }
        );

        const ledgerPath = analyticsLedgerPath(wsDir);
        const human =
          entries.length === 0
            ? `No analytics ledger entries found at ${ledgerPath}.`
            : [
                `Aimake Analytics Ledger (${entries.length} entries | views=${totals.views} likes=${totals.likes} saves=${totals.saves})`,
                ...entries.map(
                  (e) =>
                    `• [${e.channel.padEnd(7)} | ${e.window.padEnd(6)}] ${e.jobId} (${e.template}) — views:${e.views} likes:${e.likes} saves:${e.saves}`
                ),
              ].join('\n');

        printResult({ ok: true, ledgerPath, count: entries.length, totals, entries }, opts.json, human);
      }
    );

  analyticsCmd
    .command('pull [jobDir]')
    .description('Pull live platform metrics (e.g. X API public_metrics) into metrics.json v2 and ledger.jsonl')
    .option('-w, --workspace <dir>', 'Workspace root directory (required with --all)', '.')
    .option('--all', 'Pull metrics for all jobs in the workspace')
    .option('-c, --channel <channels>', 'Comma-separated channels to pull (default: x)', 'x')
    .option('--window <window>', 'Metric window: T+24h | T+72h | T+7d | T+30d | manual', 'T+24h')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (jobDir: string | undefined, opts: {
      workspace: string;
      all?: boolean;
      channel: string;
      window: string;
      json?: boolean;
    }) => {
      const channels = opts.channel
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s): s is JobChannel => isValidJobChannel(s));
      if (channels.length === 0) {
        throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
      }
      const win = opts.window as MetricWindow;
      const summary = opts.all
        ? await pullAllWorkspaceMetrics(path.resolve(opts.workspace), { window: win, channels })
        : await pullJobMetrics(path.resolve(jobDir || '.'), {
            workspaceDir: opts.workspace ? path.resolve(opts.workspace) : undefined,
            window: win,
            channels,
          });

      const human = [
        `Analytics Pull (${summary.window}): pulled=${summary.pulledCount}, skipped=${summary.skippedCount}, failed=${summary.failedCount}`,
        ...summary.results.map((r) => `• [${r.channel}] ${r.jobId} (${r.status}): ${r.message}`),
      ].join('\n');
      printResult(summary, opts.json, human);
      if (!summary.ok) process.exitCode = 1;
    });

  analyticsCmd
    .command('import <file>')
    .description('Import Xiaohongshu/WeChat Creator Studio CSV, TSV, or JSON metrics into metrics.json v2 and ledger.jsonl')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('-c, --channel <channel>', 'Default channel when omitted in file (e.g. xhs, wechat)', 'xhs')
    .option('--window <window>', 'Default metric window: T+24h | T+72h | T+7d | T+30d | manual', 'T+24h')
    .option('--job <jobDir>', 'Explicit job directory to bind all imported rows')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (file: string, opts: {
      workspace: string;
      channel: string;
      window: string;
      job?: string;
      json?: boolean;
    }) => {
      const chNorm = opts.channel.trim().toLowerCase();
      if (!isValidJobChannel(chNorm)) {
        throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
      }
      const res = await importCreatorMetrics({
        workspaceDir: path.resolve(opts.workspace),
        filePath: path.resolve(file),
        defaultChannel: chNorm,
        defaultWindow: opts.window as MetricWindow,
        explicitJobDir: opts.job ? path.resolve(opts.job) : undefined,
      });
      const human = [
        `Imported ${res.importedCount} metric row(s) (unmatched=${res.unmatchedCount})`,
        ...res.imported.map((r) => `• [${r.channel}/${r.window}] ${r.jobId}: views=${r.views} likes=${r.likes} saves=${r.saves}`),
      ].join('\n');
      printResult(res, opts.json, human);
    });

  analyticsCmd
    .command('report')
    .description('Aggregate ledger.jsonl by channel, template, and hookStyle to guide the next creation cycle')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--since <window>', 'Lookback window (e.g. 7d, 30d, or ISO date)', '30d')
    .option('-c, --channel <channel>', 'Filter by channel')
    .option('--by <dims>', 'Comma-separated grouping dimensions: channel,template,hook,aspect', 'channel,template,hook')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (opts: {
      workspace: string;
      since?: string;
      channel?: string;
      by?: string;
      json?: boolean;
    }) => {
      let channel: JobChannel | undefined;
      if (opts.channel) {
        const norm = opts.channel.trim().toLowerCase();
        if (!isValidJobChannel(norm)) {
          throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
        }
        channel = norm;
      }
      const validDims = new Set<ReportGroupDimension>(['channel', 'template', 'aspect', 'hook']);
      const groupBy = (opts.by || 'channel,template,hook')
        .split(',')
        .map((s) => s.trim().toLowerCase() as ReportGroupDimension)
        .filter((d) => validDims.has(d));

      const report = await generateAnalyticsReport(path.resolve(opts.workspace), {
        since: opts.since,
        channel,
        groupBy,
      });
      const human =
        report.entryCount === 0
          ? `No analytics ledger entries matched (workspace=${report.workspaceDir}).`
          : [
              `Aimake Analytics Report (${report.entryCount} entries | views=${report.totals.views} likes=${report.totals.likes} saves=${report.totals.saves} visits=${report.totals.siteVisits} copyClicks=${report.totals.copyPromptClicks})`,
              'Top Combinations:',
              ...report.topCombinations.map(
                (b, i) =>
                  `  ${i + 1}. ${b.key} — score=${b.compositeScore} (saveRate=${(b.avgSaveRate * 100).toFixed(1)}%, views=${b.totalViews}, n=${b.count})`
              ),
              ...(report.recommendations.length > 0
                ? ['Recommendations:', ...report.recommendations.map((r) => `  • ${r}`)]
                : []),
            ].join('\n');
      printResult(report, opts.json, human);
    });

  analyticsCmd
    .command('feedback')
    .description('Reverse-ingest high-signal Seller analytics insights into WorkDeck (idea/notice) via workdeck CLI')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--since <window>', 'Lookback window (e.g. 30d)', '30d')
    .option('-c, --channel <channel>', 'Filter by channel')
    .option('--workdeck-dir <dir>', 'Target WorkDeck directory (defaults to WORKDECK_DIR or .workdeck)')
    .option('--workdeck-bin <bin>', 'Path to workdeck CLI binary')
    .option('--product <slug>', 'WorkDeck product slug', 'aimake-studio')
    .option('--actor <name>', 'WorkDeck actor name', 'aimake-analytics')
    .option('--kind <kind>', 'Force WorkDeck record kind: idea | notice')
    .option('--apply', 'Execute workdeck CLI commands (default is dry-run preview)')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (opts: {
      workspace: string;
      since?: string;
      channel?: string;
      workdeckDir?: string;
      workdeckBin?: string;
      product?: string;
      actor?: string;
      kind?: 'idea' | 'notice';
      apply?: boolean;
      json?: boolean;
    }) => {
      let channel: JobChannel | undefined;
      if (opts.channel) {
        const norm = opts.channel.trim().toLowerCase();
        if (!isValidJobChannel(norm)) {
          throw new CliError(`Invalid --channel "${opts.channel}".`, EXIT_CODES.INVALID_ARGUMENTS);
        }
        channel = norm;
      }
      const report = await generateAnalyticsReport(path.resolve(opts.workspace), {
        since: opts.since,
        channel,
      });
      const res = await ingestFeedbackToWorkDeck(report, {
        workdeckDir: opts.workdeckDir,
        workdeckBin: opts.workdeckBin,
        product: opts.product,
        actor: opts.actor,
        kind: opts.kind,
        dryRun: !opts.apply,
      });
      const human = [
        `WorkDeck Reverse Feedback (${res.dryRun ? 'dry-run' : 'applied'}): ${res.itemCount} signal(s)`,
        ...res.items.map((it) => `• [${it.kind}/${it.status}] ${it.title}`),
      ].join('\n');
      printResult(res, opts.json, human);
      if (!res.ok) process.exitCode = 1;
    });
}
