import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { AnalyticsHighSignal, AnalyticsReport } from './report.js';

const execFileAsync = promisify(execFile);

export interface WorkDeckFeedbackItem {
  kind: 'idea' | 'notice';
  signalType: AnalyticsHighSignal['type'];
  title: string;
  body: string;
  product: string;
  args: string[];
}

export interface IngestWorkDeckFeedbackOptions {
  workdeckDir?: string;
  workdeckBin?: string;
  product?: string;
  actor?: string;
  kind?: 'idea' | 'notice';
  dryRun?: boolean;
  execRunner?: (bin: string, args: string[]) => Promise<{ stdout: string; stderr: string }>;
}

export interface IngestWorkDeckFeedbackResult {
  ok: boolean;
  dryRun: boolean;
  workdeckDir: string;
  itemCount: number;
  items: Array<
    WorkDeckFeedbackItem & {
      status: 'dry_run' | 'ingested' | 'failed';
      output?: string;
      error?: string;
    }
  >;
}

export function buildWorkDeckFeedbackItems(
  report: AnalyticsReport,
  opts: {
    workdeckDir: string;
    product?: string;
    actor?: string;
    kind?: 'idea' | 'notice';
  }
): WorkDeckFeedbackItem[] {
  const product = opts.product || 'aimake-studio';
  const actor = opts.actor || 'aimake-analytics';
  const defaultKind = opts.kind || 'idea';

  return report.highSignals.map((sig) => {
    const kind: 'idea' | 'notice' =
      opts.kind || (sig.type === 'underperformer' ? 'notice' : defaultKind);
    const prefix =
      sig.type === 'conversion_breakout'
        ? '[Seller PLG 转化突破]'
        : sig.type === 'winner'
          ? '[Seller 高效组合]'
          : '[Seller 低效组合待优化]';
    const title = `${prefix} ${sig.key}`;
    const body = [
      sig.summary,
      `建议动作：${sig.suggestedAction}`,
      `样本任务：${sig.evidence.sampleJobIds.join(', ') || 'none'}`,
      `数据依据：views=${sig.evidence.totalViews}, saveRate=${(sig.evidence.avgSaveRate * 100).toFixed(1)}%, engagement=${sig.evidence.avgEngagementScore}, conversion=${sig.evidence.avgConversionScore}`,
    ].join('\n');

    const key = createHash('sha256').update(JSON.stringify([product, sig.type, sig.key])).digest('hex').slice(0, 24);
    const common = ['--product', product, '--body', body, '--actor', actor];
    const args = [
      '--dir', opts.workdeckDir,
      ...(kind === 'notice'
        ? ['notice', 'report', '--key', `aimake-${key}`, '--status', 'fail', '--severity', 'info',
            '--threshold', '1', '--title', title]
        : ['inbox', 'add', '--title', `[P2][${product}] ${title}`]),
      ...common,
    ];

    return {
      kind,
      signalType: sig.type,
      title,
      body,
      product,
      args,
    };
  });
}

/**
 * Reverse-ingests high-signal Seller analytics insights into WorkDeck (Builder hub) via CLI.
 * Never hand-edits WorkDeck files directly; always calls the `workdeck` CLI.
 */
export async function ingestFeedbackToWorkDeck(
  report: AnalyticsReport,
  opts: IngestWorkDeckFeedbackOptions = {}
): Promise<IngestWorkDeckFeedbackResult> {
  const workdeckDir = opts.workdeckDir || process.env.WORKDECK_DIR || '.workdeck';
  const workdeckBin = opts.workdeckBin || process.env.WORKDECK_BIN || 'workdeck';
  const dryRun = opts.dryRun !== false;
  const runner =
    opts.execRunner ||
    (async (bin: string, args: string[]) => execFileAsync(bin, args, { timeout: 15000 }));

  const built = buildWorkDeckFeedbackItems(report, {
    workdeckDir,
    product: opts.product,
    actor: opts.actor,
    kind: opts.kind,
  });

  const results: IngestWorkDeckFeedbackResult['items'] = [];
  for (const item of built) {
    if (dryRun) {
      results.push({ ...item, status: 'dry_run' });
      continue;
    }
    try {
      const { stdout } = await runner(workdeckBin, item.args);
      results.push({ ...item, status: 'ingested', output: stdout.trim() });
    } catch (err) {
      results.push({
        ...item,
        status: 'failed',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    ok: results.every((r) => r.status !== 'failed'),
    dryRun,
    workdeckDir,
    itemCount: results.length,
    items: results,
  };
}
