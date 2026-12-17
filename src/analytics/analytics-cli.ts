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
}
