import fsSync from 'node:fs';
import path from 'node:path';
import type { Command } from 'commander';
import type { AspectRatio, ExportFormat, SupportedLocale } from '../schema/types.js';

export interface JobCliHelpers {
  printResult: (data: unknown, asJson?: boolean, humanSummary?: string) => void;
  CliError: new (message: string, exitCode?: 0 | 1 | 2 | 3 | 4, details?: unknown) => Error;
  EXIT_CODES: {
    readonly SUCCESS: 0;
    readonly GENERAL_ERROR: 1;
    readonly INVALID_ARGUMENTS: 2;
    readonly ENV_OR_AUTH_ERROR: 3;
    readonly NOT_FOUND: 4;
  };
}

function resolveJobDir(jobDirArg?: string): string {
  const candidate = path.resolve(jobDirArg || '.');
  if (fsSync.existsSync(path.join(candidate, 'job.json'))) {
    return candidate;
  }
  return candidate;
}

export function registerJobCommands(program: Command, helpers: JobCliHelpers): Command {
  const { printResult, CliError, EXIT_CODES } = helpers;

  const jobCmd = program
    .command('job')
    .description('Multi-Agent BYOA local job bus (jobs/<id>/): init, status, assets sync, and render');

  jobCmd
    .command('init <ideaOrTitle>')
    .description('Initialize a self-contained local job folder under jobs/<date>-<slug>/ for multi-agent collaboration')
    .option('-w, --workspace <dir>', 'Workspace root directory (defaults to current directory)', '.')
    .option('--id <jobId>', 'Optional explicit job ID')
    .option('-t, --template <id>', 'Initial design template ID', 'xhs-warm-magazine')
    .option('-a, --aspect <ratio>', 'Aspect ratio (3:4, 16:9, 4:5, 9:16, 1:1)')
    .option('-l, --locale <loc>', 'Target locale (zh-CN, en, ja, ko)', 'zh-CN')
    .option('--channels <list>', 'Comma-separated target channels (xhs,wechat,x,youtube,reddit,linkedin,zhihu,juejin,web,pptx,html,pdf,video)', 'xhs,wechat')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        ideaOrTitle: string,
        opts: {
          workspace: string;
          id?: string;
          template: string;
          aspect?: AspectRatio;
          locale: SupportedLocale;
          channels: string;
          json?: boolean;
        }
      ) => {
        const { initJob, parseJobChannels } = await import('./job-bus.js');
        const res = await initJob(ideaOrTitle, {
          workspaceDir: path.resolve(opts.workspace),
          jobId: opts.id,
          template: opts.template,
          aspect: opts.aspect,
          locale: opts.locale,
          channels: parseJobChannels(opts.channels),
        });
        const rel = path.relative(process.cwd(), res.jobDir) || '.';
        printResult(
          { ok: true, ...res },
          opts.json,
          [
            `Initialized Aimake Job "${res.manifest.title}" -> ${rel}`,
            `  Template : ${res.manifest.template} (${res.manifest.aspect})`,
            `  Channels : ${res.manifest.channels.join(', ')}`,
            `  Files    : ${res.files.join(', ')}`,
            `  Next     : Drop research into ${rel}/sources/ or run \`aimake job watch ${rel}\``,
          ].join('\n')
        );
      }
    );

  jobCmd
    .command('list')
    .description('List all local jobs under <workspace>/jobs/ with live stage & asset counts')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (opts: { workspace: string; json?: boolean }) => {
      const { listJobs } = await import('./job-bus.js');
      const jobs = await listJobs(path.resolve(opts.workspace));
      const human =
        jobs.length === 0
          ? 'No jobs found. Run `aimake job init "<your idea>"` to create one.'
          : jobs
              .map(
                (j) =>
                  `• [${j.stage.padEnd(14)}] ${j.manifest.id} — ${j.manifest.title} (sources:${j.counts.sources} assets:${j.counts.assetsReady}/${j.counts.assetsRequested} renders:${j.counts.renders})`
              )
              .join('\n');
      printResult({ ok: true, jobs }, opts.json, human);
    });

  jobCmd
    .command('status [jobDir]')
    .description('Inspect live file-bus status, pending assets, and recommended next agent step for a job')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (jobDir: string | undefined, opts: { json?: boolean }) => {
      const target = resolveJobDir(jobDir);
      if (!fsSync.existsSync(path.join(target, 'job.json'))) {
        throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
      }
      const { getJobStatus } = await import('./job-bus.js');
      const status = await getJobStatus(target);
      const human = [
        `Job: ${status.manifest.title} (${status.manifest.id})`,
        `  Stage   : ${status.stage}`,
        `  Sources : ${status.counts.sources} file(s)`,
        `  Assets  : ${status.counts.assetsReady}/${status.counts.assetsRequested} ready (${status.counts.assetsPending} pending)`,
        `  Slides  : ${status.counts.slides}`,
        `  Renders : ${status.counts.renders} file(s)`,
        `  Next    : [${status.nextAction.role}] ${status.nextAction.summary}`,
      ].join('\n');
      printResult({ ok: true, ...status }, opts.json, human);
    });

  jobCmd
    .command('assets [jobDir]')
    .description('Declare visual asset requests or sync generated images from assets/ into draft.deck.md')
    .option('--add', 'Add a new asset request to asset-requests.json')
    .option('--slide <n>', 'Target 1-based slide index when adding an asset request', '1')
    .option('--placement <mode>', 'Image placement: background | inset', 'inset')
    .option('--filename <name>', 'Expected output filename inside assets/ (e.g. cover.png)')
    .option('--alt <text>', 'Alt text / caption for the asset')
    .option('--prompt <text>', 'Generation prompt for the external image agent')
    .option('--style <text>', 'Optional visual style hint')
    .option('--sync', 'Scan assets/ and inject ready images into draft.deck.md')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobDir: string | undefined,
        opts: {
          add?: boolean;
          slide: string;
          placement: 'background' | 'inset';
          filename?: string;
          alt?: string;
          prompt?: string;
          style?: string;
          sync?: boolean;
          json?: boolean;
        }
      ) => {
        const target = resolveJobDir(jobDir);
        if (!fsSync.existsSync(path.join(target, 'job.json'))) {
          throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
        }

        if (opts.add) {
          if (!opts.prompt || !opts.prompt.trim()) {
            throw new CliError('--prompt is required when using --add', EXIT_CODES.INVALID_ARGUMENTS);
          }
          const { addAssetRequest } = await import('./job-bus.js');
          const added = await addAssetRequest(target, {
            slideIndex: Number(opts.slide) || 1,
            placement: opts.placement === 'background' ? 'background' : 'inset',
            filename: opts.filename,
            alt: opts.alt,
            prompt: opts.prompt,
            styleHint: opts.style,
          });
          printResult(
            { ok: true, added: added.item, total: added.manifest.requests.length },
            opts.json,
            `Added asset request ${added.item.id} (${added.item.width}x${added.item.height} ${added.item.placement}) -> assets/${added.item.filename} [${added.item.status}]`
          );
          return;
        }

        if (opts.sync) {
          const { syncJobAssets } = await import('./job-bus.js');
          const synced = await syncJobAssets(target);
          printResult(
            { ok: true, ...synced },
            opts.json,
            `Synced job assets: ${synced.readyCount} ready, ${synced.pendingCount} pending, deckUpdated=${synced.deckUpdated}`
          );
          return;
        }

        const { getJobStatus } = await import('./job-bus.js');
      const status = await getJobStatus(target);
        const all = [...status.readyAssets, ...status.pendingAssets];
        const human =
          all.length === 0
            ? 'No asset requests yet. Use `--add --slide 1 --prompt "..."` to declare one.'
            : all
                .map(
                  (a) =>
                    `• [${a.status.toUpperCase().padEnd(7)}] slide ${a.slideIndex} (${a.width}x${a.height} ${a.placement}) -> assets/${a.filename} :: ${a.prompt}`
                )
                .join('\n');
        printResult({ ok: true, ready: status.readyAssets, pending: status.pendingAssets }, opts.json, human);
      }
    );

  jobCmd
    .command('render [jobDir]')
    .description('Sync ready assets, compile draft.deck.md into renders/, and write publish/handoff.json')
    .option('-f, --formats <list>', 'Comma-separated formats (html,wechat,png,pdf,pptx)', 'html,wechat')
    .option('--campaign <name>', 'Optional UTM campaign tag for publish/handoff.json')
    .option('--target-url <url>', 'Optional canonical landing URL for automatic UTM injection')
    .option('--hook-style <style>', 'Optional hook style label for analytics attribution')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (jobDir: string | undefined, opts: { formats: string; campaign?: string; targetUrl?: string; hookStyle?: string; json?: boolean }) => {
      const target = resolveJobDir(jobDir);
      if (!fsSync.existsSync(path.join(target, 'job.json'))) {
        throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
      }
      const validFormats = new Set<ExportFormat>(['html', 'wechat', 'png', 'pdf', 'pptx']);
      const formats = opts.formats
        .split(',')
        .map((s) => s.trim().toLowerCase() as ExportFormat)
        .filter((f) => validFormats.has(f));
      if (formats.length === 0) {
        throw new CliError(`Invalid --formats "${opts.formats}". Supported: html, wechat, png, pdf, pptx`, EXIT_CODES.INVALID_ARGUMENTS);
      }

      const { renderJob } = await import('./job-bus.js');
      const res = await renderJob(target, { formats, campaign: opts.campaign, targetBaseUrl: opts.targetUrl, hookStyle: opts.hookStyle });
      const flatCount = Object.values(res.artifacts).flat().length;
      printResult(
        { ok: true, ...res },
        opts.json,
        `Rendered ${flatCount} artifact(s) into ${path.relative(process.cwd(), path.join(target, 'renders'))} & wrote publish/handoff.json (stage=${res.stage})`
      );
    });

  jobCmd
    .command('watch [jobDir]')
    .description('Watch a job directory for external agent edits (draft.deck.md / assets/) and auto-sync + re-render')
    .option('-f, --formats <list>', 'Comma-separated formats to auto-render', 'html,wechat')
    .option('--debounce <ms>', 'Debounce interval in milliseconds', '250')
    .action(async (jobDir: string | undefined, opts: { formats: string; debounce: string }) => {
      const target = resolveJobDir(jobDir);
      if (!fsSync.existsSync(path.join(target, 'job.json'))) {
        throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
      }
      const formats = opts.formats
        .split(',')
        .map((s) => s.trim().toLowerCase() as ExportFormat)
        .filter(Boolean);

      process.stdout.write(`Watching Aimake job at ${target} (formats: ${formats.join(', ')})...\nPress Ctrl+C to stop.\n`);
      const { watchJob } = await import('./job-bus.js');
      const handle = await watchJob(target, {
        formats,
        debounceMs: Number(opts.debounce) || 250,
        keepAlive: true,
        onBuild: (res, trigger) => {
          const count = Object.values(res.artifacts).flat().length;
          process.stdout.write(
            `[${new Date().toISOString().slice(11, 19)}] Rebuilt (${trigger}) -> ${count} file(s), assets ready=${res.synced.readyCount}, stage=${res.stage}\n`
          );
        },
        onError: (err) => {
          process.stderr.write(`[watch error] ${err.message}\n`);
        },
      });

      await new Promise<void>((resolve) => {
        const stop = () => {
          process.off('SIGINT', stop);
          process.off('SIGTERM', stop);
          handle.close();
          resolve();
        };
        process.on('SIGINT', stop);
        process.on('SIGTERM', stop);
      });
    });

  jobCmd
    .command('bundle [jobDir]')
    .description('Attach promo-studio MP4 video(s) and/or cover image into PublishHandoff v2 with UTM attribution')
    .option('-c, --channels <list>', 'Comma-separated target channels (e.g. xhs,x,wechat,youtube)')
    .option('--video <paths>', 'Comma-separated promo-studio MP4 video path(s) to mount')
    .option('--cover <path>', 'Cover image path to mount into channel assets')
    .option('--campaign <name>', 'UTM campaign slug override')
    .option('--target-url <url>', 'Target landing URL base before UTM injection')
    .option('--no-copy', 'Reference source video/cover paths directly without copying into job assets/')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (jobDir: string | undefined, opts: {
      channels?: string;
      video?: string;
      cover?: string;
      campaign?: string;
      targetUrl?: string;
      copy?: boolean;
      json?: boolean;
    }) => {
      const target = resolveJobDir(jobDir);
      if (!fsSync.existsSync(path.join(target, 'job.json'))) {
        throw new CliError(`Job manifest not found at ${target}/job.json`, EXIT_CODES.NOT_FOUND);
      }
      const videoFiles = opts.video ? opts.video.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const { attachPromoMediaToHandoff } = await import('../publisher/seller-router.js');
      const res = await attachPromoMediaToHandoff(target, {
        channels: opts.channels,
        videoFiles,
        coverImage: opts.cover,
        campaign: opts.campaign,
        targetBaseUrl: opts.targetUrl,
        copyIntoJob: opts.copy !== false,
      });
      printResult(
        { ok: true, ...res },
        opts.json,
        `Updated PublishHandoff v2 at ${res.handoffPath} (videos=${res.mountedVideos.length}, cover=${res.mountedCover || 'none'})`
      );
    });
  return jobCmd;
}
