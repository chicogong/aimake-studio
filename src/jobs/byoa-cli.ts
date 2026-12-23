import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Command } from 'commander';
import {
  listWorkRelations,
  registerWorkInManifest,
  type SourceAccessTier,
} from '../studio/work-identity.js';
import {
  acceptProposalEdition,
  buildEvidenceBrief,
  BYOA_EXIT_CODES,
  BYOA_SCHEMA_VERSION,
  createHandoffJob,
  createReleasePlanDryRun,
  diffProposalEdition,
  listByoaJobs,
  mountContentSource,
  previewContentSource,
  proposeLessonFromReview,
  recordJobHeartbeat,
  resolveUnknownOutcome,
  resumeByoaJob,
  runChannelAdaptProposal,
  runReviewCohortSummary,
  searchKnowledgeBase,
  shortRevFromHash,
  type ByoaCliEnvelope,
  type HandoffTargetMode,
} from './byoa-handoff.js';
import { loadWorkEditorState } from '../studio/work-editor.js';
import { slugifyJobTitle } from './job-bus.js';
import { projectFields } from '../cli/envelope.js';

export interface ByoaCliHelpers {
  printResult: (data: unknown, asJson?: boolean, humanSummary?: string) => void;
  CliError: new (message: string, exitCode?: any, details?: unknown) => Error;
}

function emitEnvelope<T>(
  envelope: ByoaCliEnvelope<T>,
  asJson: boolean | undefined,
  humanSummary: string,
  helpers: ByoaCliHelpers
): void {
  if (!envelope.ok) {
    if (asJson) {
      process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
      process.exit(envelope.exitCode);
    }
    throw new helpers.CliError(
      envelope.error?.message || 'BYOA operation failed',
      envelope.exitCode,
      envelope
    );
  }
  helpers.printResult(envelope, asJson, humanSummary);
  if (envelope.exitCode !== BYOA_EXIT_CODES.SUCCESS) {
    process.exit(envelope.exitCode);
  }
}

export function registerByoaCommands(
  program: Command,
  jobCmd: Command,
  helpers: ByoaCliHelpers
): void {
  // 1. source scan / attach
  const sourceCmd = program
    .command('source')
    .description('Read-only BYOA content source scanning and attachment (JSON schema v1)');

  sourceCmd
    .command('scan <dir>')
    .description('Scan a local directory in read-only mode (supports --dry-run --json)')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--dry-run', 'Preview scan results without modifying registry', true)
    .option('--json', 'Emit machine-readable JSON')
    .action(async (dir: string, opts: { workspace: string; dryRun?: boolean; json?: boolean }) => {
      const absDir = path.resolve(dir);
      const scanned = await previewContentSource({
        workspaceDir: path.resolve(opts.workspace),
        dirPath: absDir,
      });
      const env: ByoaCliEnvelope = {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: true,
        exitCode: BYOA_EXIT_CODES.SUCCESS,
        warnings: scanned.conflicts.map((c) => c.detail),
        next: ['source.attach'],
        data: {
          rootPath: absDir,
          dryRun: Boolean(opts.dryRun),
          counts: scanned.counts,
          items: scanned.works.slice(0, 50),
        },
      };
      emitEnvelope(
        env,
        opts.json,
        `Scanned ${absDir}: ${scanned.works.length} works found (dry-run=${Boolean(opts.dryRun)})`,
        helpers
      );
    });

  sourceCmd
    .command('attach <dir>')
    .description('Attach a local directory as a read-only content source')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--read-only', 'Mount strictly read-only', true)
    .option('--project <projectId>', 'Project ID scope')
    .option('--brand <brandId>', 'Brand ID scope')
    .option(
      '--access-tier <tier>',
      'Source access tier (index_only|local_agent|external_service|public_quote)',
      'local_agent'
    )
    .option('--label <label>', 'Human-readable label')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        dir: string,
        opts: {
          workspace: string;
          readOnly?: boolean;
          project?: string;
          brand?: string;
          accessTier?: SourceAccessTier;
          label?: string;
          json?: boolean;
        }
      ) => {
        const res = await mountContentSource({
          workspaceDir: path.resolve(opts.workspace),
          dirPath: path.resolve(dir),
          label: opts.label,
          projectId: opts.project,
          brandId: opts.brand,
          accessTier: opts.accessTier || 'local_agent',
        });
        const env: ByoaCliEnvelope = {
          schemaVersion: BYOA_SCHEMA_VERSION,
          ok: true,
          exitCode: BYOA_EXIT_CODES.SUCCESS,
          warnings: res.conflicts.map((c) => c.detail),
          next: ['knowledge.search', 'work.new'],
          data: res,
        };
        emitEnvelope(
          env,
          opts.json,
          `Attached read-only source "${res.label}" (${res.accessTier}, ${res.works.length} works)`,
          helpers
        );
      }
    );

  // 2. work new / inspect
  const workCmd = program
    .command('work')
    .description('Manage BYOA works inside the workspace (JSON schema v1)');

  workCmd
    .command('list')
    .description('List works in the managed workspace with optional filtering and --fields projection')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--status <state>', 'Filter by manuscriptState (idea|draft|review|final|archived)')
    .option('--kind <kind>', 'Filter by work kind (article|deck|book|work-pack)')
    .option('--project <projectId>', 'Filter by projectId')
    .option('--brand <brandId>', 'Filter by brandId')
    .option('--fields <fields>', 'Comma-separated fields to project on each work record')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (opts: {
        workspace: string;
        status?: string;
        kind?: string;
        project?: string;
        brand?: string;
        fields?: string;
        json?: boolean;
      }) => {
        const workspaceDir = path.resolve(opts.workspace);
        let works = await listWorkRelations(workspaceDir);
        if (opts.status) {
          works = works.filter((w) => w.manuscriptState === opts.status);
        }
        if (opts.kind) {
          works = works.filter((w) => w.kind === opts.kind);
        }
        if (opts.project) {
          works = works.filter((w) => w.projectId === opts.project);
        }
        if (opts.brand) {
          works = works.filter((w) => w.brandId === opts.brand);
        }
        const projected = opts.fields ? projectFields(works, opts.fields) : works;
        const env: ByoaCliEnvelope = {
          schemaVersion: BYOA_SCHEMA_VERSION,
          ok: true,
          exitCode: BYOA_EXIT_CODES.SUCCESS,
          command: 'work.list',
          warnings: [],
          next: works.length > 0 ? ['work.inspect', 'job.handoff'] : ['work.new'],
          data: {
            workspaceDir,
            total: works.length,
            works: projected,
          },
        };
        const summary =
          works.length === 0
            ? '当前工作区没有符合条件的作品（可用 aimake work new --title "..." 新建）。'
            : [
                `工作区作品列表 (${works.length} 项):`,
                ...works.map((w) => `  • ${w.workId} [${w.kind}/${w.manuscriptState}] ${w.title}`),
              ].join('\n');
        emitEnvelope(env, opts.json, summary, helpers);
      }
    );

  workCmd
    .command('new')
    .description('Create a new standalone work inside the managed workspace')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--kind <kind>', 'Work kind (article|deck|book|work-pack)', 'article')
    .requiredOption('--title <title>', 'Work title')
    .option('--project <projectId>', 'Project ID scope')
    .option('--brand <brandId>', 'Brand ID scope')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (opts: {
        workspace: string;
        kind: string;
        title: string;
        project?: string;
        brand?: string;
        json?: boolean;
      }) => {
        const workspaceDir = path.resolve(opts.workspace);
        const slug = slugifyJobTitle(opts.title);
        const workDir = path.join(workspaceDir, 'works', `${slug}-${Date.now().toString(36)}`);
        await fs.mkdir(workDir, { recursive: true });
        const mdPath = path.join(workDir, 'draft.md');
        const initialContent = `---\ntitle: ${opts.title}\nkind: ${opts.kind}${opts.project ? `\nprojectId: ${opts.project}` : ''}${opts.brand ? `\nbrandId: ${opts.brand}` : ''}\n---\n\n# ${opts.title}\n\n`;
        await fs.writeFile(mdPath, initialContent, 'utf8');
        const contentHash = crypto.createHash('sha256').update(initialContent, 'utf8').digest('hex');
        const rel = await registerWorkInManifest(workspaceDir, {
          sourceDir: workspaceDir,
          sourceKind: 'workspace',
          legacySlug: slug,
          relativePath: path.relative(workspaceDir, mdPath),
          title: opts.title,
          kind: (opts.kind as any) || 'article',
          projectId: opts.project,
          contentHash,
        });
        const ed = await loadWorkEditorState({ workspaceDir, workId: rel.workId });
        const baseRev = shortRevFromHash(ed.diskHash);
        const env: ByoaCliEnvelope = {
          schemaVersion: BYOA_SCHEMA_VERSION,
          ok: true,
          exitCode: BYOA_EXIT_CODES.SUCCESS,
          workId: rel.workId,
          baseRev,
          warnings: [],
          next: ['brief.pack', 'job.handoff'],
          data: {
            workId: rel.workId,
            title: ed.title,
            kind: ed.kind,
            projectId: ed.projectId,
            brandId: ed.brandId,
            baseRev,
            filePath: path.relative(workspaceDir, ed.filePath),
          },
        };
        emitEnvelope(env, opts.json, `Created work "${ed.title}" (${rel.workId})`, helpers);
      }
    );

  workCmd
    .command('inspect <workId>')
    .description('Inspect a work, its sources, history, and accepted editions')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--include <parts>', 'Comma-separated sections (editions,sources,history)', 'editions,sources,history')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (workId: string, opts: { workspace: string; include: string; json?: boolean }) => {
      const workspaceDir = path.resolve(opts.workspace);
      const ed = await loadWorkEditorState({ workspaceDir, workId });
      const relations = await listWorkRelations(workspaceDir);
      const rel = relations.find((r) => r.workId === workId);
      const jobsRes = await listByoaJobs(workspaceDir);
      const relatedJobs = (jobsRes.data || []).filter((j) => j.workId === workId);
      const baseRev = shortRevFromHash(ed.diskHash);
      const env: ByoaCliEnvelope = {
        schemaVersion: BYOA_SCHEMA_VERSION,
        ok: true,
        exitCode: BYOA_EXIT_CODES.SUCCESS,
        workId: ed.workId,
        baseRev,
        warnings: [],
        next: ['brief.pack', 'job.handoff'],
        data: {
          workId: ed.workId,
          title: ed.title,
          kind: ed.kind,
          projectId: ed.projectId,
          brandId: ed.brandId,
          baseRev,
          diskHash: ed.diskHash,
          derivedFrom: ed.derivedFrom,
          linkedMedia: ed.linkedMedia,
          relation: rel || null,
          relatedJobs,
        },
      };
      emitEnvelope(env, opts.json, `Work "${ed.title}" (${ed.workId}, ${baseRev})`, helpers);
    });

  // 3. knowledge search
  const kbCmd = program
    .command('knowledge')
    .description('Traceable local knowledge base search (JSON schema v1)');

  kbCmd
    .command('search <query>')
    .description('Search authorized knowledge base chunks within project/brand scope')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--project <projectId>', 'Project ID scope')
    .option('--brand <brandId>', 'Brand ID scope')
    .option(
      '--tier <tier>',
      'Required access tier (index_only|local_agent|external_service|public_quote)',
      'local_agent'
    )
    .option('--limit <n>', 'Maximum hits', '5')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        query: string,
        opts: {
          workspace: string;
          project?: string;
          brand?: string;
          tier: SourceAccessTier;
          limit: string;
          json?: boolean;
        }
      ) => {
        const res = await searchKnowledgeBase({
          workspaceDir: path.resolve(opts.workspace),
          query,
          projectId: opts.project,
          brandId: opts.brand,
          requiredTier: opts.tier || 'local_agent',
          limit: Math.max(1, Number.parseInt(opts.limit, 10) || 5),
        });
        const env: ByoaCliEnvelope = {
          schemaVersion: BYOA_SCHEMA_VERSION,
          ok: true,
          exitCode: BYOA_EXIT_CODES.SUCCESS,
          warnings: res.missingEvidence ? res.evidenceGaps : [],
          next: ['brief.pack'],
          data: res,
        };
        emitEnvelope(env, opts.json, `Knowledge search "${query}": ${res.hits.length} hits`, helpers);
      }
    );

  // 4. brief pack
  const briefCmd = program
    .command('brief')
    .description('Build traceable evidence briefs with authorization checks (JSON schema v1)');

  briefCmd
    .command('pack <workId>')
    .description('Pack an evidence brief for a work (supports --dry-run --json)')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--rev <rev>', 'Expected work revision')
    .option('--profile <brandId>', 'Brand profile ID')
    .option('--project <projectId>', 'Project ID scope')
    .option('--mode <mode>', 'Handoff mode (offline_file|external_gemini)', 'offline_file')
    .option('--to <channels>', 'Comma-separated target channels', 'wechat,xhs')
    .option('--dry-run', 'Preview without writing files')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        workId: string,
        opts: {
          workspace: string;
          rev?: string;
          profile?: string;
          project?: string;
          mode?: HandoffTargetMode;
          to?: string;
          dryRun?: boolean;
          json?: boolean;
        }
      ) => {
        const res = await buildEvidenceBrief({
          workspaceDir: path.resolve(opts.workspace),
          workId,
          projectId: opts.project,
          brandId: opts.profile,
          handoffMode: opts.mode || 'offline_file',
          dryRun: Boolean(opts.dryRun),
        });
        emitEnvelope(res, opts.json, res.data?.planSummary || 'Evidence brief complete', helpers);
      }
    );

  // 5. Extend `job` subcommands: handoff, resume, heartbeat, adapt, resolve
  jobCmd
    .command('handoff <workId>')
    .description('Create a BYOA handoff job (offline_file or external_gemini) into jobs/<id>/')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--rev <rev>', 'Expected work revision')
    .option('--skill <skillId>', 'Skill ID (e.g. aimake-channel-adapt, aimake-evidence-brief)', 'aimake-channel-adapt')
    .option('--mode <mode>', 'Handoff mode (offline_file|external_gemini)', 'offline_file')
    .option('--to <channels>', 'Comma-separated target channels', 'wechat,xhs')
    .option('--project <projectId>', 'Project ID scope')
    .option('--brand <brandId>', 'Brand ID scope')
    .option('--account <account>', 'Optional target account')
    .option('--dry-run', 'Preview without writing files')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        workId: string,
        opts: {
          workspace: string;
          rev?: string;
          skill?: string;
          mode?: HandoffTargetMode;
          to?: string;
          project?: string;
          brand?: string;
          account?: string;
          dryRun?: boolean;
          json?: boolean;
        }
      ) => {
        const channels = (opts.to || 'wechat,xhs')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const res = await createHandoffJob({
          workspaceDir: path.resolve(opts.workspace),
          workId,
          baseRev: opts.rev,
          skillId: opts.skill,
          handoffMode: opts.mode || 'offline_file',
          channels,
          projectId: opts.project,
          brandId: opts.brand,
          targetAccount: opts.account,
          dryRun: Boolean(opts.dryRun),
        });
        emitEnvelope(
          res,
          opts.json,
          `Created BYOA handoff job ${res.jobId} (${res.stateLabel || res.state})`,
          helpers
        );
      }
    );

  jobCmd
    .command('resume <jobId>')
    .description('Resume an interrupted BYOA job, skipping intact completed steps')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--check-existing', 'Verify existing step outputs by sha256 and skip completed steps', true)
    .option('--owner <ownerId>', 'Runner owner ID for lease check/acquisition')
    .option('--takeover-reason <reason>', 'Explicit reason to take over an expired lease')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobId: string,
        opts: {
          workspace: string;
          checkExisting?: boolean;
          owner?: string;
          takeoverReason?: string;
          json?: boolean;
        }
      ) => {
        const res = await resumeByoaJob({
          workspaceDir: path.resolve(opts.workspace),
          jobId,
          checkExisting: opts.checkExisting !== false,
          ownerId: opts.owner,
          takeoverReason: opts.takeoverReason,
        });
        emitEnvelope(
          res,
          opts.json,
          `Resumed job ${jobId}: skipped=${res.data?.skippedSteps.length ?? 0}, remaining=${res.data?.remainingSteps.length ?? 0}`,
          helpers
        );
      }
    );

  jobCmd
    .command('heartbeat <jobId>')
    .description('Record a real runner heartbeat and lease renewal for a BYOA job')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--owner <ownerId>', 'Runner owner ID')
    .option('--step <stepId>', 'Current step ID')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobId: string,
        opts: { workspace: string; owner: string; step?: string; json?: boolean }
      ) => {
        const res = await recordJobHeartbeat({
          workspaceDir: path.resolve(opts.workspace),
          jobId,
          ownerId: opts.owner,
          stepId: opts.step,
        });
        emitEnvelope(res, opts.json, `Heartbeat recorded for ${jobId} (${res.stateLabel || res.state})`, helpers);
      }
    );

  jobCmd
    .command('adapt <jobId>')
    .description('Execute local channel-adapt proposal generation into jobs/<id>/out/')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--owner <ownerId>', 'Runner owner ID')
    .option('--to <channels>', 'Optional channel override')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobId: string,
        opts: { workspace: string; owner: string; to?: string; json?: boolean }
      ) => {
        const channels = opts.to
          ? opts.to
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined;
        const res = await runChannelAdaptProposal({
          workspaceDir: path.resolve(opts.workspace),
          jobId,
          ownerId: opts.owner,
          channels,
        });
        emitEnvelope(
          res,
          opts.json,
          `Generated ${res.outputs?.length ?? 0} proposal outputs for ${jobId}`,
          helpers
        );
      }
    );

  jobCmd
    .command('resolve <jobId>')
    .description('Resolve an unknown_outcome job after verifying remote status')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--resolution <type>', 'confirmed_remote | confirmed_not_sent | aborted')
    .requiredOption('--note <note>', 'Audit note explaining remote verification')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        jobId: string,
        opts: {
          workspace: string;
          resolution: 'confirmed_remote' | 'confirmed_not_sent' | 'aborted';
          note: string;
          json?: boolean;
        }
      ) => {
        const res = await resolveUnknownOutcome({
          workspaceDir: path.resolve(opts.workspace),
          jobId,
          resolution: opts.resolution,
          note: opts.note,
        });
        emitEnvelope(res, opts.json, `Resolved ${jobId} -> ${res.stateLabel || res.state}`, helpers);
      }
    );

  // 6. edition diff / accept
  const editionCmd = program
    .command('edition')
    .description('Diff and version-checked accept of proposed channel editions (JSON schema v1)');

  editionCmd
    .command('diff <editionId>')
    .description('Compare a proposed edition against a work revision')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--against <rev>', 'Work revision to compare against')
    .option('--job <jobId>', 'Optional explicit job ID')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        editionId: string,
        opts: { workspace: string; against?: string; job?: string; json?: boolean }
      ) => {
        const res = await diffProposalEdition({
          workspaceDir: path.resolve(opts.workspace),
          editionId,
          jobId: opts.job,
          againstRev: opts.against,
        });
        emitEnvelope(
          res,
          opts.json,
          `Edition ${editionId} diff: +${res.data?.addedLines ?? 0}/-${res.data?.removedLines ?? 0}, canAccept=${res.data?.canAccept}`,
          helpers
        );
      }
    );

  editionCmd
    .command('accept <editionId>')
    .description('Accept a proposed edition with mandatory --if-match version guard')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--if-match <rev>', 'Expected base revision (prevents silent overwrite)')
    .option('--job <jobId>', 'Optional explicit job ID')
    .option('--account <account>', 'Target account for approval check')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        editionId: string,
        opts: {
          workspace: string;
          ifMatch: string;
          job?: string;
          account?: string;
          json?: boolean;
        }
      ) => {
        const res = await acceptProposalEdition({
          workspaceDir: path.resolve(opts.workspace),
          editionId,
          ifMatchRev: opts.ifMatch,
          jobId: opts.job,
          targetAccount: opts.account,
        });
        emitEnvelope(
          res,
          opts.json,
          `Accepted edition ${editionId} -> ${res.data?.acceptedPath || ''}`,
          helpers
        );
      }
    );

  // 7. release plan (dry-run local plan; explicit F boundary)
  const releaseCmd = program
    .command('release')
    .description('Local release planning dry-run (external scheduling deferred to stage F)');

  releaseCmd
    .command('plan <editionId>')
    .description('Build a dry-run release plan summary with requestId (zero external side effects)')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--account <account>', 'Target account label')
    .option('--at <iso>', 'Planned ISO timestamp')
    .option('--dry-run', 'Dry run (always zero external writes in E)', true)
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (
        editionId: string,
        opts: { workspace: string; account: string; at?: string; dryRun?: boolean; json?: boolean }
      ) => {
        const res = await createReleasePlanDryRun({
          workspaceDir: path.resolve(opts.workspace),
          editionId,
          account: opts.account,
          at: opts.at,
          dryRun: opts.dryRun !== false,
        });
        emitEnvelope(res, opts.json, res.data?.planSummary || 'Release plan dry-run ready', helpers);
      }
    );

  // 8. review cohort & lesson propose (honest local ledger / G boundary)
  const reviewCmd = program
    .command('review')
    .description('Local cohort review summary (remote platform sync deferred to stage G)');

  reviewCmd
    .command('cohort')
    .description('Summarize local publishing ledger cohort')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--window <window>', 'Lookback window (e.g. 7d, 30d)', '7d')
    .option('--channel <channel>', 'Filter by channel')
    .option('--json', 'Emit machine-readable JSON')
    .action(async (opts: { workspace: string; window: string; channel?: string; json?: boolean }) => {
      const res = await runReviewCohortSummary({
        workspaceDir: path.resolve(opts.workspace),
        window: opts.window,
        channel: opts.channel,
      });
      emitEnvelope(
        res,
        opts.json,
        `Cohort (${opts.window}): ${res.data?.sampleCount ?? 0} local records`,
        helpers
      );
    });

  const lessonCmd = program
    .command('lesson')
    .description('Propose review-backed editorial rules (proposed by default, never auto-applied)');

  lessonCmd
    .command('propose')
    .description('Create a proposed editorial rule from a review ID')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .requiredOption('--review <reviewId>', 'Review or cohort ID')
    .option('--title <title>', 'Rule title')
    .option('--statement <statement>', 'Rule statement')
    .option('--channel <channel>', 'Optional channel scope')
    .option('--json', 'Emit machine-readable JSON')
    .action(
      async (opts: {
        workspace: string;
        review: string;
        title?: string;
        statement?: string;
        channel?: string;
        json?: boolean;
      }) => {
        const res = await proposeLessonFromReview({
          workspaceDir: path.resolve(opts.workspace),
          reviewId: opts.review,
          title: opts.title,
          statement: opts.statement,
          channel: opts.channel,
        });
        emitEnvelope(
          res,
          opts.json,
          `Proposed rule ${res.data?.ruleId || ''} (status=${res.data?.status || 'proposed'})`,
          helpers
        );
      }
    );
}
