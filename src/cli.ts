#!/usr/bin/env node
import { releaseVersion } from './version.js';
import { registerFeedWorkerCommand } from './radar/feed-worker-cli.js';
import { distillWorkspace } from './wiki/distill.js';
import { listCreativeMemories, readCreativeMemory } from './wiki/creative-memory.js';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Command } from 'commander';
import { registerChannelCommands } from './publisher/channel-cli.js';
import { registerJobCommands } from './jobs/job-cli.js';
import { registerByoaCommands } from './jobs/byoa-cli.js';
import { registerAnalyticsCommands } from './analytics/analytics-cli.js';
import { registerSchemaCommand } from './cli/registry.js';
import { registerSkillCommands } from './cli/skill-cli.js';
import { emitCliEnvelope, errEnvelope, okEnvelope } from './cli/envelope.js';
import * as p from '@clack/prompts';
import pc from 'picocolors';
import type { AspectRatio, DeckDocument, ExportFormat, RadarItem, SupportedLocale } from './schema/types.js';
import { parseDeckMarkdown, serializeDeckMarkdown } from './renderer/deck-parser.js';
import { importExternalMarkdownDeck } from './renderer/importers.js';
import { listTemplates } from './renderer/html-compiler.js';
import {
  detectSparseSlideDensityWarnings,
  formatDeckLayoutWarnings,
  lintDeckLayout,
} from './renderer/layout-density.js';
import {
  auditAiSlop,
  extractStyleDNAFromSamples,
  formatStyleDNAMarkdown,
  humanizeText,
} from './wiki/humanizer.js';
import {
  compileVaultGraph,
  compoundOutputToWiki,
  exportVaultVisuals,
  getVaultContextBundle,
  getVaultGovernanceStatus,
  ingestSource,
  ingestSourcesBatch,
  initWikiVault,
  lintWiki,
  rebuildWikiIndex,
  slugify,
  verifyDeckCitationsAgainstVault,
} from './wiki/wiki-engine.js';
import {
  anonymizeDeckToSyntheticMock,
  sanitizeContentForPR,
} from './sanitizer/pr-sanitizer.js';
import { detectLocalHosts, installAimakeSkill } from './installer/host-installer.js';
import { identifyScannedWorks } from './studio/work-identity.js';
import {
  defaultSocialWorksDir,
  buildByoCuaInspectPrompt,
  buildByoCuaPublishPrompt,
  scanCreatorWorks,
  WORK_PLATFORM_META,
  type WorkPlatformKey,
  resolveCreatorLedgerPath,
} from './studio/works-hub.js';
import {
  applyRatingToPreflight,
  PUBLISH_TIER_META,
  readAllWorkRatings,
  adjustWorkRating,
  DEFAULT_UNRATED_BASE_SCORE,
  readStudioViewContext,
  migrateLegacyWorkRating,
  readWorkRatingPreferCanonical,
  refreshRatingWithPreflight,
  resolveWorkTarget,
  undoWorkRating,
  type PublishTier,
  type WorkRatingAdjustmentInput,
} from './studio/work-rating.js';
import {
  appendLedgerEvent,
  buildPublishedTimeline,
  defaultLedgerPath,
  importPublishingLedgerFile,
  listPendingDrafts,
  normalizeExtendedPlatform,
  normalizeLedgerFile,
  readLedgerEvents,
  type ReceiptStatus,
} from './studio/creator-ledger.js';
import { loadV3Brands, recordV3Receipt } from './studio/v3-media-hub.js';
import {
  compileWorkForPlatforms,
  writeCompiledPackToDisk,
  type CompileWorkInput,
  type PlatformChannelOverride,
} from './publisher/platform-compiler.js';
import {
  normalizePlatformKey,
  parsePlatformList,
  type CanonicalPlatformKey,
  type PlatformAccountProfile,
} from './publisher/platform-registry.js';
import { listCreativeStylesAndSkills, resolveCreativeStyle } from './publisher/style-registry.js';
import { buildPostizCliPlan, isPostizSupportedPlatform } from './publisher/adapters/postiz-adapter.js';
import { buildCreatorInsightsReport, pushIdeaToWorkDeck } from './analytics/creator-insights.js';
import {
  normalizeAuthorName,
  readAllWorkAuthors,
  removeLegacyWorkAuthor,
  resolveEffectiveWorkAuthor,
  writeWorkAuthor,
} from './studio/author-attribution.js';
import type { ChatBackendId, ChatIntent } from './studio/chat-engine.js';
import { detectOpenCodeStatus } from './desktop/opencode-bridge.js';
import {
  BEGINNER_TASK_RECIPES,
  configureWorkspaceAgents,
  detectInstalledAgents,
  ingestWorkspaceSource,
  initWorkspace,
  inspectWorkspaceSkills,
  launchAgentInWorkspace,
  onboardWorkspace,
  readWorkspaceState,
} from './workspace/index.js';
import type { AgentHostId, WorkspaceScenarioPreset } from './workspace/index.js';
import { normalizeSource } from './intake/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = __dirname.endsWith('dist')
  ? path.resolve(__dirname, '..')
  : path.resolve(__dirname, '..');

export const EXIT_CODES = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  INVALID_ARGUMENTS: 2,
  ENV_OR_AUTH_ERROR: 3,
  NOT_FOUND: 4,
  VERSION_OR_LOCK_CONFLICT: 4,
  RETRYABLE_ERROR: 5,
  UNKNOWN_OUTCOME: 6,
} as const;

export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];

export class CliError extends Error {
  readonly exitCode: ExitCode;
  readonly details?: unknown;

  constructor(message: string, exitCode: ExitCode = EXIT_CODES.GENERAL_ERROR, details?: unknown) {
    super(message);
    this.name = 'CliError';
    this.exitCode = exitCode;
    this.details = details;
  }
}

export function isJsonRequested(opts?: { json?: boolean }): boolean {
  return Boolean(opts?.json || program.opts()?.json || process.argv.includes('--json'));
}

export function printResult(data: unknown, asJson?: boolean, humanSummary?: string): void {
  const isJson = isJsonRequested(typeof asJson === 'boolean' ? { json: asJson } : undefined);
  if (isJson) {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
  } else if (humanSummary) {
    process.stdout.write(`${humanSummary}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
  }
}

export function handleCliError(err: unknown): void {
  const asJson = isJsonRequested();
  let message = 'An unexpected error occurred';
  let exitCode: ExitCode = EXIT_CODES.GENERAL_ERROR;
  let details: unknown = undefined;

  if (err instanceof CliError) {
    message = err.message;
    exitCode = err.exitCode;
    details = err.details;
  } else if (err instanceof Error) {
    message = err.message;
    const anyErr = err as any;
    if (anyErr.code === 'ENOENT') {
      exitCode = EXIT_CODES.NOT_FOUND;
    } else if (
      anyErr.code === 'commander.missingArgument' ||
      anyErr.code === 'commander.missingMandatoryOptionValue' ||
      anyErr.code === 'commander.invalidOptionArgument' ||
      anyErr.code === 'commander.unknownOption' ||
      anyErr.code === 'commander.unknownCommand' ||
      anyErr.code === 'commander.excessArguments' ||
      anyErr.code === 'INVALID_ARGUMENTS'
    ) {
      exitCode = EXIT_CODES.INVALID_ARGUMENTS;
    } else if (
      anyErr.code === 'ENV_OR_AUTH_ERROR' ||
      anyErr.code === 'PROVIDER_CALL_FAILED' ||
      anyErr.code === 'EACCES' ||
      anyErr.code === 'EPERM'
    ) {
      exitCode = EXIT_CODES.ENV_OR_AUTH_ERROR;
    }
  } else {
    message = String(err);
  }

  if (asJson) {
    if (
      details &&
      typeof details === 'object' &&
      !Array.isArray(details) &&
      (details as Record<string, unknown>).schemaVersion === 1 &&
      typeof (details as Record<string, unknown>).ok === 'boolean' &&
      'error' in (details as Record<string, unknown>)
    ) {
      process.stdout.write(`${JSON.stringify(details, null, 2)}\n`);
    } else {
      const payload: { ok: false; error: string; code: number; details?: unknown } = {
        ok: false,
        error: message,
        code: exitCode,
      };
      if (details !== undefined) {
        payload.details = details;
      }
      process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    }
  } else {
    const isCommanderErr =
      err instanceof Error &&
      typeof (err as any).code === 'string' &&
      (err as any).code.startsWith('commander.');
    if (!isCommanderErr) {
      process.stderr.write(`${pc.red(`Error: ${message}`)}\n`);
    }
  }

  process.exit(exitCode);
}

const program = new Command();
program
  .name('aimake')
  .description('Aimake — Local-first multimodal content creation, Marketplace & Karpathy LLM Wiki studio')
  .version(releaseVersion)
  .option('--json', 'Emit machine-readable JSON');

program.configureOutput({
  writeErr: (str) => {
    if (!process.argv.includes('--json')) {
      process.stderr.write(str);
    }
  },
  writeOut: (str) => {
    process.stdout.write(str);
  },
});

program.exitOverride((err) => {
  if (err.code === 'commander.helpDisplayed' || err.code === 'commander.version') {
    process.exit(EXIT_CODES.SUCCESS);
  }
  if (process.argv.includes('--json')) {
    const positionals = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
    const v2Cmd = positionals[0];
    if (v2Cmd === 'schema' || v2Cmd === 'skill' || v2Cmd === 'work') {
      const sub = v2Cmd !== 'schema' && positionals[1] ? `${v2Cmd}.${positionals[1]}` : v2Cmd;
      const envelope = {
        schemaVersion: 1,
        ok: false,
        exitCode: EXIT_CODES.INVALID_ARGUMENTS,
        command: sub,
        warnings: [],
        next: [`${v2Cmd} --help`],
        error: {
          code: 'INVALID_ARGUMENTS',
          message: err.message.trim(),
        },
      };
      process.stdout.write(`${JSON.stringify(envelope, null, 2)}\n`);
      process.exit(EXIT_CODES.INVALID_ARGUMENTS);
    }
    const payload = {
      ok: false,
      error: err.message.trim(),
      code: EXIT_CODES.INVALID_ARGUMENTS,
    };
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    process.exit(EXIT_CODES.INVALID_ARGUMENTS);
  }
  throw err;
});

registerFeedWorkerCommand(program);
const jobCmd = registerJobCommands(program, { printResult, CliError, EXIT_CODES });
registerByoaCommands(program, jobCmd, { printResult, CliError });
registerAnalyticsCommands(program, { printResult, CliError, EXIT_CODES });
registerSchemaCommand(program, { printResult, CliError });
registerSkillCommands(program, { printResult, CliError });

program
  .command('doctor')
  .description('Verify local runtime, optional FFmpeg/Playwright, templates, OpenCode, and detected AI hosts')
  .option('--home <dir>', 'Custom home directory root for isolated sandbox testing')
  .option('--fix', 'Automatically install or repair missing Playwright Chromium and FFmpeg export dependencies')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { home?: string; fix?: boolean; json?: boolean }) => {
    const homeDir = opts.home ? path.resolve(opts.home) : undefined;
    const { checkExportBrowser, repairExportDependencies, resolveWorkingFfmpegBinary } = await import('./renderer/exporter-media.js');
    const repair = opts.fix ? await repairExportDependencies('all', { homeDir }) : undefined;
    let ffmpegPath = 'not installed (optional: aimake doctor --fix or brew install ffmpeg for MP4)';
    const [resolvedFfmpeg, hosts, templates, aiStatus, browser] = await Promise.all([
      resolveWorkingFfmpegBinary({ homeDir }).catch(() => null),
      detectLocalHosts(homeDir),
      listTemplates(),
      detectOpenCodeStatus({ sandboxHomeDir: homeDir }),
      checkExportBrowser(),
    ]);
    if (resolvedFfmpeg) {
      ffmpegPath = resolvedFfmpeg;
    }
    const detectedHosts = hosts.filter((h) => h.detected);
    const checks = {
      node: Number(process.versions.node.split('.')[0]) >= 22,
      templates: templates.length > 0,
      hosts: true,
      browser: browser.ready,
      ffmpeg: !ffmpegPath.startsWith('not installed'),
    };
    const report = {
      ok: repair ? repair.ok : true,
      repair,
      browser,
      nodeVersion: process.version,
      ffmpegPath,
      homeDir: homeDir || 'default-user-home (read-only scan)',
      templateCount: templates.length,
      opencode: aiStatus.opencode,
      detectedHostCount: detectedHosts.length,
      detectedHosts: detectedHosts.map((h) => ({ id: h.id, name: h.name, path: h.targetSkillPath })),
      checks,
      allPassed: Object.values(checks).every(Boolean),
    };

    const lines = [
      `Aimake v${releaseVersion} Doctor`,
      ...(repair ? [`  Auto Repair   : ${repair.ok ? 'OK' : 'PARTIAL'} — ${repair.summary}`] : []),
      `  Node.js       : ${report.nodeVersion}`,
      `  Export Browser: ${browser.ready ? 'ready' : browser.installHint}`,
      `  FFmpeg Engine : ${report.ffmpegPath}`,
      `  OpenCode CLI  : ${report.opencode.available ? report.opencode.version : 'not detected'}`,
      `  Host Root     : ${report.homeDir}`,
      `  Templates     : ${report.templateCount} ready`,
      `  AI Hosts Found: ${report.detectedHostCount} (${detectedHosts.map((h) => h.id).join(', ') || 'none'})`,
    ];
    printResult(report, opts.json, lines.join('\n'));
  });

program
  .command('onboard [dir]')
  .alias('setup')
  .description('Zero-click AI bootstrap: initialize an isolated workspace, link single-source skills, install core BYOA skills, and render an instant offline preview')
  .option('--name <name>', 'Display name for the workspace')
  .option('--scenario <preset>', 'Scenario preset (creator-growth | product-launch | executive-ppt | educator-course)', 'creator-growth')
  .option('--locale <locale>', 'Default locale (zh-CN | en | ja | ko)', 'zh-CN')
  .option('--no-preview', 'Skip rendering exports/first-preview.html')
  .option('--no-byoa-skills', 'Skip installing the 3 core BYOA skills')
  .option('--json', 'Emit machine-readable CLI v2 JSON envelope')
  .action(
    async (
      dir: string | undefined,
      opts: {
        name?: string;
        scenario: WorkspaceScenarioPreset;
        locale: SupportedLocale;
        preview?: boolean;
        byoaSkills?: boolean;
        json?: boolean;
      }
    ) => {
      try {
        const res = await onboardWorkspace({
          workspaceDir: dir,
          name: opts.name,
          scenario: opts.scenario,
          locale: opts.locale,
          cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
          renderPreview: opts.preview !== false,
          installCoreByoaSkills: opts.byoaSkills !== false,
        });
        const humanLines = [
          `Aimake v${releaseVersion} Onboard Complete`,
          `  Workspace    : ${res.workspaceDir}`,
          `  Preset Skills: ${res.presetSkillsSynced} synced (.agents/skills/)`,
          `  Claude Bridge: ${res.claudeBridgeSymlink} (.claude/skills -> ../.agents/skills)`,
          `  BYOA Skills  : ${res.byoaSkillsInstalled.join(', ') || 'none'} (verified=${res.byoaSkillsVerified})`,
          ...(res.previewHtmlPath ? [`  First Preview: ${res.previewHtmlPath}`] : []),
          `  Studio Cmd   : ${res.studioCommand}`,
          '',
          'How to use with your AI:',
          ...res.humanGuide.map((line, i) => `  ${i + 1}. ${line}`),
        ];
        emitCliEnvelope(
          okEnvelope(res, {
            command: 'onboard',
            warnings: res.warnings,
            next: res.next,
          }),
          opts.json,
          humanLines.join('\n'),
          { printResult, CliError }
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        emitCliEnvelope(
          errEnvelope('ONBOARD_FAILED', message, EXIT_CODES.INVALID_ARGUMENTS, {
            command: 'onboard',
            next: ['aimake onboard ~/aimake-workspace --json'],
          }),
          opts.json,
          '',
          { printResult, CliError }
        );
      }
    }
  );

program
  .command('init')
  .description('Detect local AI coding/assistant hosts and link universal Aimake Skill (legacy global symlink; prefer "aimake workspace init")')
  .option('--apply', 'Create symlinks (defaults to safe dry-run preview unless --apply is set)')
  .option('--home <dir>', 'Custom home directory root for isolated testing')
  .option('--only <ids>', 'Comma-separated host IDs (e.g. antigravity,codex,workbuddy)')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { apply?: boolean; home?: string; only?: string; json?: boolean }) => {
    const onlyHosts = opts.only ? opts.only.split(',').map((s) => s.trim()) : undefined;
    const actions = await installAimakeSkill({
      homeDir: opts.home ? path.resolve(opts.home) : undefined,
      onlyHosts,
      dryRun: !opts.apply,
    });
    const summary = actions
      .map((a) => `[${a.status.toUpperCase()}] ${a.hostName} -> ${a.targetPath}`)
      .join('\n');
    printResult(
      { dryRun: !opts.apply, actions },
      opts.json,
      summary || 'No matching AI host directories detected.'
    );
  });

program
  .command('templates')
  .description('List all parametric multi-language HTML templates')
  .option('--category <cat>', 'Filter by category')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { category?: string; json?: boolean }) => {
    const all = await listTemplates();
    const list = opts.category ? all.filter((t) => t.category === opts.category) : all;
    const human = list
      .map(
        (t) =>
          `• ${t.id.padEnd(26)} [${t.aspect.padEnd(5)}] (${t.supportedFormats.join(',')}) — ${t.name.zh} / ${t.name.en}`
      )
      .join('\n');
    printResult(list, opts.json, human);
  });

// ---- Marketplace commands ----
const marketCmd = program
  .command('market')
  .alias('marketplace')
  .description('Browse and install templates, industry packs, photographs and editable components');

marketCmd
  .command('list')
  .description('List all templates and versioned industry packs in the Aimake Marketplace')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { json?: boolean }) => {
    const { listMarketplaceCatalog, searchMarketResources } = await import('./marketplace/index.js');
    const catalog = { ...await listMarketplaceCatalog(), resources: searchMarketResources() };
    const human = [
      `Aimake Template Marketplace — ${catalog.templates.length} Templates · ${catalog.packs.length} Packs`,
      '',
      'Versioned Industry Packs:',
      ...catalog.packs.map(
        (p) => `  • ${p.id}@${p.version} (${p.templateIds.length} templates) — ${p.name.zh} / ${p.name.en}`
      ),
      '',
      'Third-party resources:',
      ...catalog.resources.map(item => `  • ${item.id}@${item.version} [${item.kind}] — ${item.title} · ${item.license}`),
      '',
      'Built-in Preset Templates:',
      ...catalog.templates.map(
        (t) => `  • ${t.id}@${t.version} [${t.defaultLocale} · ${t.aspect} · ${t.styleFamily}] — ${t.name.zh}`
      ),
    ].join('\n');
    printResult(catalog, opts.json, human);
  });

marketCmd
  .command('search [query]')
  .description('Search templates by keyword, locale, category, style family, or aspect ratio')
  .option('--locale <loc>', 'Filter by locale (zh-CN, en, ja, ko)')
  .option('--category <cat>', 'Filter by category')
  .option('--style <style>', 'Filter by style family')
  .option('--aspect <aspect>', 'Filter by aspect ratio (3:4, 4:5, 16:9, 9:16)')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      query: string | undefined,
      opts: {
        locale?: SupportedLocale;
        category?: string;
        style?: string;
        aspect?: string;
        json?: boolean;
      }
    ) => {
      const { searchMarketplace, searchMarketResources } = await import('./marketplace/index.js');
      const results = await searchMarketplace({
        q: query,
        locale: opts.locale,
        category: opts.category as never,
        styleFamily: opts.style,
        aspect: opts.aspect as never,
      });
      const resources = opts.category || opts.style || opts.aspect || (opts.locale && opts.locale !== 'zh-CN') ? [] : searchMarketResources(query);
      const human = [
        ...resources.map(item => `• ${item.id}@${item.version} [${item.kind}] — ${item.title} · ${item.license}`),
        ...results.templates.map(
          (t) => `• ${t.id}@${t.version} [${t.defaultLocale} · ${t.aspect}] (${t.styleFamily}) — ${t.name.zh} / ${t.name.en}`
        ),
        ...results.packs.map(
          (p) => `• ${p.spec} [pack · ${p.templateIds.length} templates] — ${p.name.zh} / ${p.name.en}`
        ),
      ].join('\n');
      printResult({ ...results, resources }, opts.json, human || 'No matching marketplace items.');
    }
  );

marketCmd
  .command('install <itemSpec>')
  .description('Install a resource, template or industry pack into the workspace')
  .option('--workspace <dir>', 'Workspace root directory', process.cwd())
  .option('--json', 'Emit machine-readable JSON')
  .action(async (itemSpec: string, opts: { workspace: string; json?: boolean }) => {
    const { installMarketSelection } = await import('./marketplace/index.js');
    const res = await installMarketSelection(itemSpec, path.resolve(opts.workspace));
    printResult(
      res,
      opts.json,
      'relativePath' in res ? `Installed ${res.title} -> ${res.relativePath}` :
        `Installed ${res.installedRecords.length} template(s) from ${itemSpec} -> ${res.installedRootDir}`
    );
  });

marketCmd
  .command('installed')
  .description('List installed templates and resources with integrity status')
  .option('--workspace <dir>', 'Workspace root directory', process.cwd())
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { workspace: string; json?: boolean }) => {
    const root = path.resolve(opts.workspace);
    const { listInstalledTemplates, listMarketResources } = await import('./marketplace/index.js');
    const list = await listInstalledTemplates(root);
    const resources = (await listMarketResources(root)).filter(item => item.status !== 'available');
    const human = list
      .map(
        (it) =>
          `• ${it.id}@${it.version} [${it.integrityOk ? 'SHA256 OK' : 'TAMPERED'}] -> ${it.resolvedDir}`
      )
      .concat(resources.map(item => `• ${item.id}@${item.version} [${item.status}] -> ${item.relativePath}`))
      .join('\n');
    printResult([...list, ...resources], opts.json, human || 'No marketplace items installed in workspace yet.');
  });

marketCmd
  .command('remove <templateId>')
  .description('Remove an installed resource or single template. For a pack, choose a member template.')
  .option('--workspace <dir>', 'Workspace root directory', process.cwd())
  .option('--json', 'Emit machine-readable JSON')
  .action(async (templateId: string, opts: { workspace: string; json?: boolean }) => {
    const root = path.resolve(opts.workspace);
    const { findMarketResourceSpec, removeInstalledTemplate, removeMarketResource } = await import('./marketplace/index.js');
    const resource = findMarketResourceSpec(templateId);
    const res = resource ? { removed: await removeMarketResource(root, resource) } : await removeInstalledTemplate(templateId, root);
    printResult(res, opts.json, res.removed ? `Removed ${templateId}` : `${templateId} was not installed`);
  });

// ---- One-Click Remix (「一键做同款」) ----
program
  .command('remix <sourceTemplateOrDeck>')
  .description('One-Click Remix (一键做同款): clone style & rhythm from any template or finished .deck.md onto your deck')
  .requiredOption('--deck <targetDeck>', 'Path to your .deck.md storyboard')
  .option('-o, --output <outDeck>', 'Output .deck.md path (defaults to overwriting --deck)')
  .option('-l, --locale <loc>', 'Optional target locale override (zh-CN, en, ja, ko)')
  .option('--humanize', 'Apply 4-locale Anti-AI-Slop Humanizer to slide copy')
  .option('--export <formats>', 'Comma-separated export formats to compile immediately (png,wechat,pdf,pptx,mp4)')
  .option('--export-dir <dir>', 'Directory for immediate remix exports')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      sourceTemplateOrDeck: string,
      opts: {
        deck: string;
        output?: string;
        locale?: SupportedLocale;
        humanize?: boolean;
        export?: string;
        exportDir?: string;
        json?: boolean;
      }
    ) => {
      const isDeckFile =
        sourceTemplateOrDeck.endsWith('.md') ||
        (await fs
          .stat(path.resolve(sourceTemplateOrDeck))
          .then((st) => st.isFile())
          .catch(() => false));

      const targetAbs = path.resolve(opts.deck);
      const outAbs = opts.output ? path.resolve(opts.output) : targetAbs;

      const { remixDeckWithStyle } = await import('./marketplace/index.js');
      const remixResult = await remixDeckWithStyle({
        sourceTemplateId: isDeckFile ? undefined : sourceTemplateOrDeck,
        sourceDeckPath: isDeckFile ? path.resolve(sourceTemplateOrDeck) : undefined,
        targetDeckPath: targetAbs,
        outDeckPath: outAbs,
        locale: opts.locale,
        humanize: Boolean(opts.humanize),
      });

      const exportedArtifacts: Record<string, string[]> = {};
      if (opts.export) {
        const exportBase = path.resolve(
          opts.exportDir || path.join(path.dirname(outAbs), 'remixed-exports')
        );
        const formats = opts.export
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean) as ExportFormat[];
        for (const fmt of formats) {
          const target =
            fmt === 'png'
              ? path.join(exportBase, 'png')
              : path.join(exportBase, `remixed.${fmt === 'wechat' ? 'wechat.html' : fmt}`);
          const { exportDeckBundle } = await import('./renderer/exporter-media.js');
          exportedArtifacts[fmt] = await exportDeckBundle(remixResult.deck, fmt, target);
        }
      }

      printResult(
        { ok: true, ...remixResult, exportedArtifacts },
        opts.json,
        `Remixed ${targetAbs} -> ${outAbs} using template=${remixResult.templateId} (${remixResult.aspect})`
      );
    }
  );

// ---- Wiki commands (backed by @lwc/core + qingyan-vault contracts) ----
const wikiCmd = program.command('wiki').description('Manage local Karpathy LLM Wiki backed by llm-wiki-canvas & qingyan-vault');

wikiCmd
  .command('init <vaultDir>')
  .description('Initialize local LLM Wiki directory structure with Overview.base & AGENTS.md')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (vaultDir: string, opts: { json?: boolean }) => {
    const abs = path.resolve(vaultDir);
    await initWikiVault(abs);
    printResult({ ok: true, vaultDir: abs }, opts.json, `Initialized Aimake LLM Wiki at ${abs}`);
  });

wikiCmd
  .command('ingest <sources...>')
  .description('Ingest URLs, Markdown files, globs, directories, HTML, or Office files into local Wiki')
  .requiredOption('--vault <dir>', 'Path to Wiki vault directory')
  .option('--title <title>', 'Explicit source title (only applied if single file)')
  .option('--tags <tags>', 'Comma-separated tags')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      sources: string[],
      opts: { vault: string; title?: string; tags?: string; json?: boolean }
    ) => {
      const tags = opts.tags ? opts.tags.split(',').map((s) => s.trim()) : undefined;
      const vaultPath = path.resolve(opts.vault);

      if (sources.length === 1 && !sources[0].includes('*') && !sources[0].includes('?')) {
        let isDir = false;
        try {
          const st = await fs.stat(path.resolve(sources[0]));
          isDir = st.isDirectory();
        } catch {
          // URL or non-directory
        }

        if (!isDir) {
          const res = await ingestSource(vaultPath, sources[0], {
            title: opts.title,
            tags,
          });
          printResult(
            res,
            opts.json,
            `Ingested "${res.title}" -> ${res.wikiPath} (sha256: ${res.sha256.slice(0, 12)})`
          );
          return;
        }
      }

      // Batch ingestion
      const batchRes = await ingestSourcesBatch(vaultPath, sources, { tags });
      const summaryLines = [
        `Batch Ingested ${batchRes.length} source(s) into ${vaultPath}:`,
        ...batchRes.map((r) => `  • [[${path.basename(r.wikiPath, '.md')}]] "${r.title}" (sha256: ${r.sha256.slice(0, 8)})`),
      ];
      printResult(batchRes, opts.json, summaryLines.join('\n'));
    }
  );

wikiCmd
  .command('lint <vaultDir>')
  .description('Audit Wiki token budget (<=3000 tokens), @lwc/core graph links, and persona sizes')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (vaultDir: string, opts: { json?: boolean }) => {
    const abs = path.resolve(vaultDir);
    if (!fsSync.existsSync(abs)) {
      throw new CliError(`Vault directory not found: ${abs}`, EXIT_CODES.NOT_FOUND);
    }
    await rebuildWikiIndex(abs);
    const report = await lintWiki(abs);
    const summary = `Wiki Lint: ${report.valid ? 'PASS' : 'FAIL'} | index=${report.indexTokens}/${report.indexBudget} tokens | pages=${report.totalWikiPages} | brokenLinks=${report.brokenLinks.length}`;
    if (!report.valid) {
      if (isJsonRequested(opts)) {
        throw new CliError(
          `Wiki lint failed with ${report.brokenLinks.length} broken link(s) or budget violations`,
          EXIT_CODES.GENERAL_ERROR,
          report
        );
      }
      printResult(report, opts.json, summary);
      process.exitCode = EXIT_CODES.GENERAL_ERROR;
    } else {
      printResult(report, opts.json, summary);
    }
  });

wikiCmd
  .command('context <vaultDir>')
  .description('Extract topology-bounded (0-2 hop) Agent context bundle via @lwc/core')
  .requiredOption('--focus <query>', 'Node ID, relative path, basename, title, or a phrase unique to one wiki note')
  .option('--depth <n>', 'Graph hop depth (0, 1, or 2)', '1')
  .option('--max-words <n>', 'Word budget', '2000')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      vaultDir: string,
      opts: { focus: string; depth: string; maxWords: string; json?: boolean }
    ) => {
      const depthNum = Number(opts.depth);
      const depth = depthNum === 0 || depthNum === 2 ? depthNum : 1;
      const res = await getVaultContextBundle(path.resolve(vaultDir), opts.focus, {
        depth,
        maxWords: Number(opts.maxWords) || 2000,
      });
      printResult({ bundle: res.bundle, markdown: res.markdown, estimatedTokens: res.estimatedTokens }, opts.json, res.markdown);
    }
  );

wikiCmd
  .command('memories <vaultDir>')
  .description('List saved creative work or read one editorial record')
  .option('--record <path>', 'Relative outputs/...md path returned by the list')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (vaultDir: string, opts: { record?: string; json?: boolean }) => {
    const root = path.resolve(vaultDir);
    if (opts.record) {
      const item = await readCreativeMemory(root, opts.record);
      printResult(item, opts.json, item.markdown);
    } else {
      const items = await listCreativeMemories(root);
      printResult(items, opts.json, items.map(item => item.title + ' · ' + item.record).join('\n'));
    }
  });

wikiCmd
  .command('report <vaultDir>')
  .description('Compile @lwc/core graph topology, OKF trust report, and governance inbox status')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (vaultDir: string, opts: { json?: boolean }) => {
    const abs = path.resolve(vaultDir);
    const compiled = await compileVaultGraph(abs);
    const governance = await getVaultGovernanceStatus(abs);
    printResult({ ...compiled, governance }, opts.json, compiled.reportMarkdown);
  });

wikiCmd
  .command('visuals <vaultDir>')
  .description('Export position-preserving Obsidian .canvas, .excalidraw, Mermaid & Overview.base')
  .option('--focus <query>', 'Optional focus node for focused diagram')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (vaultDir: string, opts: { focus?: string; json?: boolean }) => {
    const res = await exportVaultVisuals(path.resolve(vaultDir), { focusQuery: opts.focus });
    printResult(
      res,
      opts.json,
      `Exported vault visuals -> canvas=${res.canvasPath}, excalidraw=${res.excalidrawPath}, base=${res.overviewBasePath}`
    );
  });

wikiCmd
  .command('verify-citations <deckPath>')
  .description('Verify every slide cite: pointer in a .deck.md against vault graph & OKF trust')
  .requiredOption('--vault <dir>', 'Path to Wiki vault directory')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (deckPath: string, opts: { vault: string; json?: boolean }) => {
    const raw = await fs.readFile(path.resolve(deckPath), 'utf8');
    const doc = parseDeckMarkdown(raw, path.resolve(deckPath));
    const report = await verifyDeckCitationsAgainstVault(doc, path.resolve(opts.vault));
    printResult(
      report,
      opts.json,
      `Citations: ${report.counts.verified} verified, ${report.counts.stale} stale, ${report.counts.unresolved} unresolved, ${report.counts.uncited} uncited`
    );
  });

// ---- Deck helpers (from Release / Markdown Facts) ----
const deckCmd = program.command('deck').description('Generate grounded .deck.md storyboards from traceable facts');

deckCmd
  .command('from-release <sourceFile>')
  .description('Extract traceable facts from a GitHub Release JSON or Markdown file into a cited .deck.md')
  .requiredOption('-o, --output <outDeck>', 'Output .deck.md path')
  .option('-t, --template <id>', 'Template ID', 'xhs-neon-tech')
  .option('-l, --locale <loc>', 'Target locale', 'zh-CN')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      sourceFile: string,
      opts: { output: string; template: string; locale: SupportedLocale; json?: boolean }
    ) => {
      const absSource = path.resolve(sourceFile);
      const raw = await fs.readFile(absSource, 'utf8');
      const { buildDeckFromFacts, extractFactsFromReleaseOrMarkdown } = await import('./speech/index.js');
      const facts = extractFactsFromReleaseOrMarkdown(raw, path.basename(absSource));
      const deck = buildDeckFromFacts(facts, {
        template: opts.template,
        locale: opts.locale,
      });
      const outAbs = path.resolve(opts.output);
      await fs.mkdir(path.dirname(outAbs), { recursive: true });
      await fs.writeFile(outAbs, serializeDeckMarkdown(deck), 'utf8');
      printResult(
        { ok: true, outputPath: outAbs, factCount: facts.facts.length, slideCount: deck.slides.length },
        opts.json,
        `Generated grounded deck (${deck.slides.length} slides from ${facts.facts.length} facts) -> ${outAbs}`
      );
    }
  );

async function handleDeckCreate(
  topicOrPrompt: string | undefined,
  opts: {
    output?: string;
    workspace?: string;
    template: string;
    aspect: AspectRatio;
    locale: SupportedLocale;
    recipe?: string;
    backend: ChatBackendId;
    scaffold?: boolean;
    json?: boolean;
  }
) {
  const recipe = opts.recipe
    ? BEGINNER_TASK_RECIPES.find((r) => r.id === opts.recipe)
    : undefined;
  const tpl = (opts.recipe && recipe?.recommendedTemplate) || opts.template || 'xhs-swiss-grid';
  const promptText = topicOrPrompt || (recipe ? recipe.promptZh : '基于现代多模态排版生成创作幻灯片');
  const cleanTitle = (topicOrPrompt || recipe?.titleZh || '新创作作品')
    .replace(/请帮我|生成|写一篇|创作/g, '')
    .trim()
    .slice(0, 30);

  const initialDeck: DeckDocument = {
    frontmatter: {
      title: cleanTitle || '新创作作品',
      template: tpl as any,
      aspect: opts.aspect || (tpl.includes('16x9') ? '16:9' : '3:4'),
      locale: opts.locale || 'zh-CN',
      tags: ['aimake', 'copilot'],
      watermark: false,
      fps: 30,
      secondsPerSlide: 4,
    },
    slides: [
      {
        index: 0,
        id: 'slide-1',
        layout: 'bullets',
        title: cleanTitle || '新创作作品',
        bullets: [],
        bodyParagraphs: [],
        metrics: [],
      },
    ],
  };

  let recipeIntent: ChatIntent | undefined;
  if (opts.recipe === 'quote-extract') recipeIntent = 'extract_quote';
  else if (opts.recipe === 'bento-style') recipeIntent = 'bento_style';
  else if (opts.recipe === 'presentation-outline') recipeIntent = 'presentation_outline';
  else if (opts.recipe === 'bilingual-translate') recipeIntent = 'bilingual_translate';

  const wsDir = opts.workspace ? path.resolve(opts.workspace) : undefined;
  let finalDeck: DeckDocument | undefined;
  let engineUsed = '离线结构骨架 · 无 AI 编造';
  let changeSummary = '已生成可编辑的离线规则骨架 .deck.md（未调用 AI）';
  let suggestedActions: string[] = [
    '编辑骨架中的待填入要点与指标',
    '运行 aimake studio 打开可视化精修台',
    '运行 aimake render -f png 或 -f wechat 导出成品',
  ];

  if (opts.scaffold) {
    finalDeck = {
      frontmatter: {
        ...initialDeck.frontmatter,
        title: cleanTitle || '新创作作品',
      },
      slides: [
        {
          index: 0,
          id: 'slide-1',
          layout: 'cover',
          title: cleanTitle || '新创作作品',
          subtitle: promptText !== cleanTitle ? promptText.slice(0, 80) : '离线结构骨架 · 请替换为你的核心观点',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
        {
          index: 1,
          id: 'slide-2',
          layout: 'bullets',
          title: '核心要点拆解',
          bullets: [
            '要点 1：待填入具体事实或结论',
            '要点 2：待填入关键对比或案例',
            '要点 3：待填入可执行建议或下一步',
          ],
          bodyParagraphs: [],
          metrics: [],
        },
        {
          index: 2,
          id: 'slide-3',
          layout: 'quote',
          title: '一句话总结',
          subtitle: '待填入给读者的收尾金句或行动号召',
          bullets: [],
          bodyParagraphs: [],
          metrics: [],
        },
      ],
    };
  } else {
    const { processChatMessage } = await import('./studio/chat-engine.js');
    const chatRes = await processChatMessage({
      workspaceDir: wsDir ?? process.cwd(),
      message: promptText,
      intent: recipeIntent,
      activeSlideIndex: 0,
      deck: initialDeck,
      backend: opts.backend,
      targetLocale: opts.locale,
    });

    finalDeck = chatRes.updatedDeck;
    engineUsed = chatRes.engineUsed;
    changeSummary = chatRes.changeSummary || '已生成作品';
    suggestedActions = chatRes.suggestedActions;

    if (chatRes.needsAiSetup || !finalDeck) {
      const scaffoldHint = '提示：若只想先离线生成可编辑骨架，可追加 --scaffold 参数（如 aimake create "选题" --backend offline --scaffold）。';
      const msg = chatRes.message.includes('--scaffold') ? chatRes.message : `${chatRes.message}
${scaffoldHint}`;
      const details = { engineUsed: chatRes.engineUsed, needsAiSetup: Boolean(chatRes.needsAiSetup), suggestedActions: chatRes.suggestedActions };
      throw new CliError(msg, chatRes.needsAiSetup ? EXIT_CODES.ENV_OR_AUTH_ERROR : EXIT_CODES.GENERAL_ERROR, details);
    }
  }
  const slug = (cleanTitle || 'created')
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'created';
  const defaultOut = wsDir ? path.join(wsDir, 'decks', `${slug}.deck.md`) : './decks/created.deck.md';
  const outAbs = path.resolve(opts.output || defaultOut);
  await fs.mkdir(path.dirname(outAbs), { recursive: true });
  await fs.writeFile(outAbs, serializeDeckMarkdown(finalDeck), 'utf8');

  printResult(
    {
      ok: true,
      outputPath: outAbs,
      slideCount: finalDeck.slides.length,
      engineUsed,
      changeSummary,
      suggestedActions,
    },
    opts.json,
    `✨ Stage ③ [创作 Create] Creation Complete!\n  Output: ${outAbs}\n  Slides: ${finalDeck.slides.length} pages\n  Engine: ${engineUsed}\n  Summary: ${changeSummary}\n  Suggested Next: ${suggestedActions.join(' | ')}`
  );
}

function registerCreateCommand(parent: Command, description: string): void {
  parent
    .command('create [topicOrPrompt]')
    .alias('new')
    .description(description)
    .option('-w, --workspace <dir>', 'Target workspace directory')
    .option('-o, --output <outDeck>', 'Output .deck.md path')
    .option('-t, --template <id>', 'Template ID', 'xhs-swiss-grid')
    .option('-a, --aspect <ratio>', 'Aspect ratio (16:9, 3:4, 1:1, 9:16, 4:5)', '3:4')
    .option('-l, --locale <loc>', 'Target locale (zh-CN, en, ja, ko)', 'zh-CN')
    .option('--recipe <recipeId>', 'Recipe ID (quote-extract, bento-style, presentation-outline, bilingual-translate, xhs-viral, apple-bento-ppt)')
    .option('-b, --backend <backend>', 'AI backend (auto, offline, api, cli:<id>)', 'auto')
    .option('--scaffold', 'Generate an editable rule-based offline .deck.md skeleton without requiring an AI backend')
    .option('--json', 'Emit machine-readable JSON')
    .action(handleDeckCreate);
}

registerCreateCommand(deckCmd, 'Conversationally create a new multimodal .deck.md from a natural language topic or recipe');

deckCmd
  .command('edit <deckPath>')
  .description('Multi-turn conversational slide editing and rewriting with diff preview and rollback')
  .option('-m, --message <instruction>', 'Instruction to edit slide (e.g. 提炼金句卡片, 转为 Bento 风格, 生成演讲大纲, 翻译为双语)')
  .option('-s, --slide <index>', 'Slide number (1-based, default: 1)', '1')
  .option('-i, --intent <intent>', 'Explicit intent')
  .option('-b, --backend <backend>', 'AI backend (auto, offline, api, cli:<id>)', 'auto')
  .option('--revert', 'Rollback to previous revision')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      deckPath: string,
      opts: {
        message?: string;
        slide: string;
        intent?: string;
        backend: ChatBackendId;
        revert?: boolean;
        json?: boolean;
      }
    ) => {
      const absDeck = path.resolve(deckPath);
      if (!fsSync.existsSync(absDeck)) {
        throw new CliError(`Deck file not found: ${absDeck}`, EXIT_CODES.NOT_FOUND);
      }
      if (opts.revert) {
        const { rollbackChatSnapshot } = await import('./studio/chat-engine.js');
        const rollbackRes = await rollbackChatSnapshot(absDeck);
        if (rollbackRes.success && rollbackRes.restoredDeck) {
          await fs.writeFile(absDeck, serializeDeckMarkdown(rollbackRes.restoredDeck), 'utf8');
        }
        printResult(
          { ok: rollbackRes.success, message: rollbackRes.message },
          opts.json,
          rollbackRes.message
        );
        return;
      }

      const raw = await fs.readFile(absDeck, 'utf8');
      const deck = parseDeckMarkdown(raw, absDeck);
      const slideIdx = Math.max(0, parseInt(opts.slide || '1', 10) - 1);
      const msg = opts.message || '去 AI 味精修并提升表达力度';

      const { processChatMessage } = await import('./studio/chat-engine.js');
      const res = await processChatMessage({
        message: msg,
        intent: opts.intent as ChatIntent | undefined,
        activeSlideIndex: slideIdx,
        deck,
        deckPath: absDeck,
        backend: opts.backend,
      });

      if (res.updatedDeck) {
        await fs.writeFile(absDeck, serializeDeckMarkdown(res.updatedDeck), 'utf8');
      }

      printResult(
        {
          ok: true,
          deckPath: absDeck,
          engineUsed: res.engineUsed,
          changeSummary: res.changeSummary,
          diffLines: res.diffLines,
          revisionId: res.revisionId,
          suggestedActions: res.suggestedActions,
        },
        opts.json,
        `✨ Slide ${slideIdx + 1} edited!\n  Engine: ${res.engineUsed}\n  Summary: ${res.changeSummary || '完成修改'}\n  Diff:\n    ${(res.diffLines || []).join('\n    ')}\n  Revision: ${res.revisionId || 'none'} (run with --revert to rollback)\n  Next Actions: ${res.suggestedActions.join(' | ')}`
      );
    }
  );

deckCmd
  .command('lint <deckPath>')
  .alias('check')
  .description('Check a .deck.md storyboard for sparse interior slide density and layout quality warnings')
  .option('--strict', 'Exit with non-zero status when layout warnings are present')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (deckPath: string, opts: { strict?: boolean; json?: boolean }) => {
    const absDeck = path.resolve(deckPath);
    if (!fsSync.existsSync(absDeck)) {
      throw new CliError(`Deck file not found: ${absDeck}`, EXIT_CODES.NOT_FOUND);
    }
    const raw = await fs.readFile(absDeck, 'utf8');
    const doc = parseDeckMarkdown(raw, absDeck);
    const report = lintDeckLayout(doc);
    const humanSummary =
      report.warningCount === 0
        ? `Layout density check passed (${report.slideCount} slides, aspect=${report.aspect}, 0 warnings).`
        : `Found ${report.warningCount} layout warning(s) across ${report.slideCount} slide(s):\n${formatDeckLayoutWarnings(report.warnings)}`;

    printResult(
      { ok: !opts.strict || report.valid, deckPath: absDeck, ...report },
      opts.json,
      humanSummary
    );

    if (opts.strict && report.warningCount > 0) {
      process.exitCode = EXIT_CODES.GENERAL_ERROR;
    }
  });

// ---- Persona & Humanizer ----
const personaCmd = program.command('persona').description('Extract Personal Style DNA & run 4-locale Anti-AI Humanizer');

personaCmd
  .command('extract <id>')
  .description('Extract Style DNA profile from writing sample files')
  .requiredOption('--vault <dir>', 'Path to Wiki vault directory')
  .requiredOption('--samples <files...>', 'One or more sample markdown/text files')
  .option('--name <name>', 'Display name', 'Creator')
  .option('--locale <locale>', 'Target locale (zh-CN, en, ja, ko)', 'zh-CN')
  .option('--handle <handle>', 'Social handle')
  .option('--color <hex>', 'Brand accent hex color', '#2B6BE6')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      id: string,
      opts: {
        vault: string;
        samples: string[];
        name: string;
        locale: SupportedLocale;
        handle?: string;
        color: string;
        json?: boolean;
      }
    ) => {
      const texts = await Promise.all(opts.samples.map((f) => fs.readFile(path.resolve(f), 'utf8')));
      const dna = extractStyleDNAFromSamples({
        id,
        name: opts.name,
        samples: texts,
        locale: opts.locale,
        authorName: opts.name,
        authorHandle: opts.handle,
        primaryColor: opts.color,
      });
      const vaultAbs = path.resolve(opts.vault);
      await initWikiVault(vaultAbs);
      const mdPath = path.join(vaultAbs, 'personas', `${id}.md`);
      const jsonPath = path.join(vaultAbs, 'personas', `${id}.json`);
      await fs.writeFile(mdPath, formatStyleDNAMarkdown(dna), 'utf8');
      await fs.writeFile(jsonPath, JSON.stringify(dna, null, 2), 'utf8');
      printResult({ dna, mdPath, jsonPath }, opts.json, `Saved Style DNA -> ${mdPath}`);
    }
  );

personaCmd
  .command('humanize <file>')
  .description('Audit and strip typical AI writing clichés across zh-CN, en, ja, ko')
  .option('--locale <locale>', 'Locale (zh-CN, en, ja, ko)', 'zh-CN')
  .option('-o, --output <out>', 'Optional output file path')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (file: string, opts: { locale: SupportedLocale; output?: string; json?: boolean }) => {
    const raw = await fs.readFile(path.resolve(file), 'utf8');
    const audit = auditAiSlop(raw, opts.locale);
    const cleaned = humanizeText(raw, opts.locale);
    if (opts.output) {
      await fs.writeFile(path.resolve(opts.output), cleaned, 'utf8');
    }
    printResult(
      { audit, cleaned, outputPath: opts.output ? path.resolve(opts.output) : undefined },
      opts.json,
      `Humanizer score: ${audit.score}/100 (removed ${audit.hits.length} slop pattern types)`
    );
  });

program
  .command('radar [idOrIndex]')
  .description('Collect dated news and discussions from the last 30 UTC calendar days and draft a cited manuscript')
  .option('-c, --category <cat>', 'Filter category (all, real-discussion, prediction, x, ai-tech, social, creative, dev)', 'all')
  .option('--sources <list>', 'Comma-separated sources: rss, hackernews, github, reddit, dailyhot, polymarket (x requires an external feed)')
  .option('--from <file>', 'Use a saved radar --json shortlist to select the same topic without a network refresh')
  .option('--rss <urls>', 'Comma-separated RSS/Atom feed URLs')
  .option('--keywords <words>', 'Comma-separated filter keywords')
  .option('--min-authenticity <score>', 'Minimum source-ranking heuristic (0-100)', '0')
  .option('--limit <n>', 'Max items', '10')
  .option('--channel <channel>', 'Remote radar channel (all, aimake, workdeck, voice-ai)', 'all')
  .option('--live', 'Bypass remote radar.aimake.cc cache and fetch upstream sources live')
  .option('-m, --make', 'Generate deck from the specified item')
  .option('-t, --template <name>', 'Override design template (e.g. apple-bento-launch)')
  .option('-a, --aspect <ratio>', 'Target aspect ratio (3:4, 16:9, 4:5, 9:16)')
  .option('-o, --out <path>', 'Output path for generated .deck.md')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      idOrIndex: string | undefined,
      opts: {
        category?: string;
        sources?: string;
        from?: string;
        rss?: string;
        keywords?: string;
        minAuthenticity?: string;
        limit: string;
        channel?: 'all' | 'aimake' | 'workdeck' | 'voice-ai';
        live?: boolean;
        make?: boolean;
        template?: string;
        aspect?: string;
        out?: string;
        json?: boolean;
      }
    ) => {
      if (opts.minAuthenticity && (isNaN(Number(opts.minAuthenticity)) || Number(opts.minAuthenticity) < 0 || Number(opts.minAuthenticity) > 100)) {
        throw new CliError('Invalid min-authenticity score: must be a number between 0 and 100', EXIT_CODES.INVALID_ARGUMENTS);
      }
      const limit = Number(opts.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new CliError('limit must be an integer between 1 and 100', EXIT_CODES.INVALID_ARGUMENTS);
      }
      const { RADAR_SOURCES, rankRecentNews, generateDeckFromRadarItem, runTrendRadar } = await import('./radar/radar-engine.js');
      const sources = opts.sources?.split(',').map((s) => s.trim()) || (opts.rss ? ['rss'] : undefined);
      if (sources?.some(source => !RADAR_SOURCES.some(known => known === source))) {
        throw new CliError('Unknown radar source', EXIT_CODES.INVALID_ARGUMENTS);
      }
      let items: RadarItem[];
      if (opts.from) {
        const saved = JSON.parse(await fs.readFile(path.resolve(opts.from), 'utf8'));
        if (!Array.isArray(saved) || saved.some(item => !item || typeof item !== 'object' || typeof item.title !== 'string')) {
          throw new CliError('Expected a radar --json shortlist', EXIT_CODES.INVALID_ARGUMENTS);
        }
        items = idOrIndex || opts.make ? saved : saved.filter(item => rankRecentNews([item], 'all').length).slice(0, limit);
      } else {
        items = await runTrendRadar({
          category: opts.category,
          sources: sources as Array<typeof RADAR_SOURCES[number]> | undefined,
          rssUrls: opts.rss?.split(',').map((s) => s.trim()),
          keywords: opts.keywords?.split(',').map((s) => s.trim()),
          limit,
          minAuthenticity: Number(opts.minAuthenticity || 0),
          channel: opts.channel,
          liveOnly: Boolean(opts.live),
        });
      }

      // If user passed an ID or 1-based index to generate:
      if (idOrIndex || opts.make) {
        let targetItem: (typeof items)[number] | undefined;
        if (idOrIndex && /^\d+$/.test(idOrIndex)) {
          const idx = parseInt(idOrIndex, 10) - 1;
          targetItem = items[idx];
        } else if (idOrIndex) {
          targetItem = items.find((it) => it.id === idOrIndex || it.url === idOrIndex);
        }
        if (idOrIndex && !targetItem) {
          throw new CliError(`No matching radar items found for id or index: "${idOrIndex}"`, EXIT_CODES.NOT_FOUND);
        }
        if (!targetItem) {
          targetItem = items[0];
        }
        if (!targetItem) {
          throw new CliError('No radar items available to generate deck from.', EXIT_CODES.NOT_FOUND);
        }

        if (opts.from && !rankRecentNews([targetItem], 'all').length) {
          throw new CliError('The selected record has no valid source and date within the last 30 days.', EXIT_CODES.INVALID_ARGUMENTS);
        }

        const { deckMarkdown, template, aspectRatio, title } = generateDeckFromRadarItem(targetItem, {
          template: opts.template,
          aspectRatio: opts.aspect as '3:4' | '16:9' | undefined,
        });

        const slug = slugify(title).slice(0, 36) || 'radar-deck';
        const defaultOut = path.join(process.cwd(), `${slug}.deck.md`);
        const outPath = path.resolve(process.cwd(), opts.out || defaultOut);
        await fs.mkdir(path.dirname(outPath), { recursive: true });
        await fs.writeFile(outPath, deckMarkdown, { encoding: 'utf8', flag: opts.out ? 'w' : 'wx' });

        const rel = path.relative(process.cwd(), outPath);
        const result = {
          ok: true,
          generated: true,
          title,
          source: targetItem.source,
          url: targetItem.url,
          template,
          aspectRatio,
          path: rel,
        };

        const human = [
          `⚡ [Aimake Radar] Generated deck from [${targetItem.source}]: ${title}`,
          `   File: ${rel}`,
          `   Template: ${template} (${aspectRatio})`,
          ``,
          `👉 Next steps:`,
          `   aimake studio ${rel}         # Open in Calm Studio Canvas`,
          `   aimake render ${rel} -f png   # Export 3x retina social image cards`,
          `   aimake render ${rel} -f pptx  # Export editable Keynote/PowerPoint`,
        ].join('\n');

        printResult(result, opts.json, human);
        process.exit(EXIT_CODES.SUCCESS);
      }

      const human = [
        `Aimake Radar · 近 30 天的选题（${items.length} 条）`,
        ``,
        ...items.map((it, i) => {
          const hot = it.hotness ? ` (${it.hotness})` : '';
          const tpl = it.suggestedTemplate ? ` [建议模板: ${it.suggestedTemplate}]` : '';
          const discussion = it.discussionUrl && it.discussionUrl !== it.url ? `\n   讨论 ${it.discussionUrl}` : '';
          return `${i + 1}. ${it.publishedAt.slice(0, 10)} · ${it.source} · ${it.title}${hot}${tpl}\n   ${it.url}${discussion}`;
        }),
        ``,
        `💡 极速生成作品:`,
        `   aimake radar 1                # 一键将第 1 条热点生成为 .deck.md`,
        `   aimake radar <id> -t apple-bento-launch # 指定模板生成`,
      ].join('\n');

      printResult(items, opts.json, human);
      process.exit(EXIT_CODES.SUCCESS);
    }
  );

program
  .command('render <deckPath>')
  .alias('export')
  .description('Compile a .deck.md storyboard into PNG cards, 3-ratio cover matrix, WeChat HTML, PDF, Editable PPTX, MP4, CapCut draft, or Promo Studio storyboard.v1 JSON')
  .requiredOption('-f, --format <fmt>', 'Output format: png | cover | wechat | pdf | pptx | mp4 | html | capcut | storyboard')
  .option('-o, --output <target>', 'Output directory (for png/cover/capcut) or output file path (defaults to same folder as deck)')
  .option('-t, --template <id>', 'Override template ID')
  .option('-l, --locale <loc>', 'Override locale (zh-CN, zh-TW, en, ja, ko, es)')
  .option('--vault <dir>', 'Optional Wiki vault directory for automatic compound write-back')
  .option('--editor-note <text>', 'Editorial decision or follow-up to save with --vault')
  .option('--fps <n>', 'Frames per second for mp4 export')
  .option('--seconds-per-slide <n>', 'Seconds per slide for mp4 export')
  .option('--narrate <provider>', 'Synthesize audio narration & SRT for mp4/capcut/storyboard: offline-fixture | tencent-tccli')
  .option('--bgm <path>', 'Optional background music audio file for mp4/capcut export (auto sidechain-ducked under narration)')
  .option('--bgm-volume <n>', 'Background music base volume (0.02–0.8, default: 0.18)')
  .option('--no-burn-subtitles', 'Disable frosted-pill burned-in subtitles on mp4 export (keeps soft mov_text track)')
  .option('--safe-zone-guide', 'Overlay 9:16 social HUD safe-zone guide frame during mp4 export')
  .option('--preview-at <sec>', 'Capture a single video-stage PNG frame at <sec> seconds instead of encoding a full MP4')
  .option('--install-local', 'Auto-install CapCut project directly into local CapCut/JianYing application library')
  .option('--target-app <app>', 'Target application for local install: capcut | jianying | auto')
  .option('--copy', 'Copy rendered WeChat HTML to system clipboard on macOS (rich-text one-click copy is also available in Studio GUI)')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      deckPath: string,
      opts: {
        format: ExportFormat;
        output?: string;
        template?: string;
        locale?: SupportedLocale;
        vault?: string;
        editorNote?: string;
        fps?: string;
        secondsPerSlide?: string;
        narrate?: 'offline-fixture' | 'tencent-tccli';
        bgm?: string;
        bgmVolume?: string;
        burnSubtitles?: boolean;
        safeZoneGuide?: boolean;
        previewAt?: string;
        installLocal?: boolean;
        targetApp?: 'capcut' | 'jianying' | 'auto';
        copy?: boolean;
        json?: boolean;
      }
    ) => {
      const validFormats: ExportFormat[] = ['png', 'cover', 'wechat', 'pdf', 'pptx', 'mp4', 'html', 'capcut', 'storyboard'];
      if (!validFormats.includes(opts.format)) {
        throw new CliError(
          `Invalid format "${opts.format}". Supported formats: ${validFormats.join(', ')}`,
          EXIT_CODES.INVALID_ARGUMENTS
        );
      }
      const absDeck = path.resolve(deckPath);
      if (!fsSync.existsSync(absDeck)) {
        throw new CliError(`Deck file not found: ${absDeck}`, EXIT_CODES.NOT_FOUND);
      }
      if (opts.narrate && !['offline-fixture', 'tencent-tccli'].includes(opts.narrate)) {
        throw new CliError(
          `Invalid narrate provider "${opts.narrate}". Supported: offline-fixture, tencent-tccli`,
          EXIT_CODES.INVALID_ARGUMENTS
        );
      }
      let bgmTrackPath: string | undefined;
      if (opts.bgm) {
        bgmTrackPath = path.resolve(opts.bgm);
        if (!fsSync.existsSync(bgmTrackPath)) {
          throw new CliError(`BGM file not found: ${bgmTrackPath}`, EXIT_CODES.NOT_FOUND);
        }
      }
      let parsedFps: number | undefined;
      if (opts.fps !== undefined) {
        const n = Number(opts.fps);
        if (!Number.isFinite(n) || n <= 0) {
          throw new CliError(
            `Invalid --fps "${opts.fps}". Must be a positive number.`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        parsedFps = n;
      }
      let parsedSecondsPerSlide: number | undefined;
      if (opts.secondsPerSlide !== undefined) {
        const n = Number(opts.secondsPerSlide);
        if (!Number.isFinite(n) || n <= 0) {
          throw new CliError(
            `Invalid --seconds-per-slide "${opts.secondsPerSlide}". Must be a positive number.`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        parsedSecondsPerSlide = n;
      }
      let bgmVolume: number | undefined;
      if (opts.bgmVolume !== undefined) {
        const parsedVol = Number(opts.bgmVolume);
        if (!Number.isFinite(parsedVol) || parsedVol <= 0 || parsedVol > 1) {
          throw new CliError(
            `Invalid --bgm-volume "${opts.bgmVolume}". Must be a number between 0.02 and 0.8.`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        bgmVolume = parsedVol;
      }
      const raw = await fs.readFile(absDeck, 'utf8');
      const doc = parseDeckMarkdown(raw, absDeck);
      if (opts.template) doc.frontmatter.template = opts.template;
      if (opts.locale) doc.frontmatter.locale = opts.locale;

      const baseName = path.basename(absDeck, path.extname(absDeck)).replace(/\.deck$/, '');
      const defaultOut =
        opts.format === 'png'
          ? path.join(path.dirname(absDeck), `${baseName}.png`)
          : opts.format === 'cover'
          ? path.join(path.dirname(absDeck), `${baseName}-covers`)
          : opts.format === 'wechat'
          ? path.join(path.dirname(absDeck), `${baseName}.wechat.html`)
          : opts.format === 'capcut'
          ? path.join(path.dirname(absDeck), `${baseName}-capcut`)
          : opts.format === 'storyboard'
          ? path.join(path.dirname(absDeck), `${baseName}.storyboard.v1.json`)
          : path.join(path.dirname(absDeck), `${baseName}.${opts.format}`);
      const outAbs = path.resolve(opts.output || defaultOut);
      let audioTrackPath: string | undefined;
      let subtitlesSrtPath: string | undefined;
      let slideDurationsMs: number[] | undefined;

      const hasSpeech = doc.slides.some((s) => s.speech && s.speech.trim().length > 0);
      const shouldNarrate = opts.narrate || ((opts.format === 'mp4' || opts.format === 'capcut') && hasSpeech);

      if ((opts.format === 'mp4' || opts.format === 'capcut' || (opts.format === 'storyboard' && Boolean(opts.narrate))) && shouldNarrate) {
        const speechRunDir = path.join(path.dirname(outAbs), `${path.basename(outAbs, path.extname(outAbs))}-speech`);
        const { createTencentTccliSpeechProvider, offlineFixtureSpeechProvider, synthesizeDeckSpeech } = await import('./speech/index.js');
        const provider =
          opts.narrate === 'tencent-tccli'
            ? createTencentTccliSpeechProvider()
            : offlineFixtureSpeechProvider();
        const speech = await synthesizeDeckSpeech(doc, speechRunDir, { provider });
        audioTrackPath = speech.audioPath;
        subtitlesSrtPath = speech.srtPath;
        slideDurationsMs = doc.slides.map((s) => speech.slideDurationsMs[s.id] ?? 2000);
      }

      if (opts.previewAt !== undefined) {
        const atSec = Number(opts.previewAt);
        if (!Number.isFinite(atSec) || atSec < 0) {
          throw new CliError(
            `Invalid --preview-at "${opts.previewAt}". Must be a non-negative number of seconds.`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        const defaultPreviewOut = path.join(
          path.dirname(absDeck),
          `${baseName}-preview-${atSec.toFixed(1)}s.png`
        );
        const previewOutAbs = path.resolve(opts.output || defaultPreviewOut);
        const { exportDeckVideoPreviewFrame } = await import('./renderer/exporter-media.js');
        const preview = await exportDeckVideoPreviewFrame(doc, previewOutAbs, {
          atSec,
          fps: opts.fps ? Number(opts.fps) : undefined,
          secondsPerSlide: opts.secondsPerSlide ? Number(opts.secondsPerSlide) : undefined,
          slideDurationsMs,
          subtitlesSrtPath,
          burnSubtitles: opts.burnSubtitles,
          showSafeZoneGuide: Boolean(opts.safeZoneGuide),
        });
        printResult(
          { ok: true, format: 'preview-png', template: doc.frontmatter.template, ...preview },
          opts.json,
          `Captured video preview frame #${preview.frame} (t=${preview.timeSec}s, slide ${preview.slideIndex + 1}) -> ${preview.outputPath}`
        );
        return;
      }

      const localePrefix = (doc.frontmatter.locale || 'zh-CN').toLowerCase();
      const subtitleLanguage = localePrefix.startsWith('en')
        ? 'eng'
        : localePrefix.startsWith('ja')
        ? 'jpn'
        : localePrefix.startsWith('ko')
        ? 'kor'
        : localePrefix.startsWith('es')
        ? 'spa'
        : 'zho';

      const { exportDeckBundle } = await import('./renderer/exporter-media.js');
      const artifacts = await exportDeckBundle(doc, opts.format, outAbs, {
        fps: parsedFps,
        secondsPerSlide: parsedSecondsPerSlide,
        audioTrackPath,
        bgmTrackPath,
        bgmVolume,
        subtitlesSrtPath,
        subtitleLanguage,
        burnSubtitles: opts.burnSubtitles,
        showSafeZoneGuide: Boolean(opts.safeZoneGuide),
        slideDurationsMs,
        installLocal: opts.installLocal,
        targetApp: opts.targetApp,
      });

      if (subtitlesSrtPath) artifacts.push(subtitlesSrtPath);

      let compoundedPath: string | undefined;
      if (opts.vault) {
        compoundedPath = await compoundOutputToWiki(path.resolve(opts.vault), doc, artifacts, opts.editorNote);
      }

      let copiedToClipboard: boolean | undefined;
      let clipboardNote: string | undefined;
      if (opts.format === 'wechat' && opts.copy && artifacts[0]) {
        const htmlContent = await fs.readFile(artifacts[0], 'utf8');
        if (process.platform === 'darwin') {
          const hexHtml = Buffer.from(htmlContent, 'utf8').toString('hex');
          const res = spawnSync('osascript', ['-e', `set the clipboard to {«class HTML»:«data HTML${hexHtml}», string:"${artifacts[0].replace(/["\\]/g, '\\$&')}"}`], {
            stdio: 'ignore',
            timeout: 5000,
          });
          if (res.status === 0) {
            copiedToClipboard = true;
            clipboardNote = '已写入 macOS 富文本剪贴板，可直接到微信公众号后台粘贴。';
          } else {
            copiedToClipboard = false;
            clipboardNote = '当前无界面或沙箱环境无法写入系统剪贴板；请在 Aimake Studio 中点击「一键复制微信公众号富文本」或用浏览器打开 HTML 复制。';
          }
        } else {
          copiedToClipboard = false;
          clipboardNote = '当前平台暂不支持 CLI 富文本剪贴板写入；请在 Aimake Studio 中点击「一键复制微信公众号富文本」。';
        }
      }

      const wechatNextStep =
        opts.format === 'wechat'
          ? (clipboardNote
              ? `\n  Clipboard: ${clipboardNote}`
              : '\n  Next: 可追加 --copy 写入 macOS 富文本剪贴板，或在 Aimake Studio 中点击「一键复制微信公众号富文本」直接粘贴到公众号后台。')
          : '';

      const layoutWarnings = detectSparseSlideDensityWarnings(doc);
      const warningBlock =
        layoutWarnings.length > 0 ? `\n${formatDeckLayoutWarnings(layoutWarnings)}` : '';

      printResult(
        {
          ok: true,
          format: opts.format,
          template: doc.frontmatter.template,
          artifacts,
          compoundedPath,
          warnings: layoutWarnings,
          ...(opts.format === 'capcut' ? { draftDir: outAbs } : {}),
          ...(copiedToClipboard !== undefined ? { copiedToClipboard, clipboardNote } : {}),
        },
        opts.json,
        `Rendered ${artifacts.length} ${opts.format.toUpperCase()} artifact(s) -> ${artifacts.join(', ')}${wechatNextStep}${warningBlock}`
      );
    }
  );

program
  .command('studio [deckPath]')
  .description('Launch local zero-backend Aimake Studio Workbench')
  .option('-p, --port <port>', 'Port to listen on (127.0.0.1)', '4310')
  .option('--workspace <dir>', 'Workspace root directory')
  .option('--vault <dir>', 'Wiki vault directory')
  .option('--demo', 'Open a writable copy of a featured work in the workspace')
  .option('--no-open', 'Do not attempt to open a browser automatically')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      deckPath: string | undefined,
      opts: { port: string; workspace?: string; vault?: string; demo?: boolean; json?: boolean }
    ) => {
      const explicitWorkspace = opts.workspace || process.env.AIMAKE_WORKSPACE;
      let resolvedWorkspace = explicitWorkspace ? path.resolve(explicitWorkspace) : undefined;
      let resolvedDeck = deckPath ? path.resolve(deckPath) : undefined;
      if (resolvedDeck && fsSync.existsSync(resolvedDeck) && fsSync.statSync(resolvedDeck).isDirectory()) {
        resolvedWorkspace ??= resolvedDeck;
        resolvedDeck = undefined;
      }
      if (!resolvedDeck) {
        resolvedWorkspace ??= fsSync.existsSync(path.resolve('.aimake', 'workspace.json'))
          ? process.cwd() : path.join(os.homedir(), 'Documents', 'Aimake');
        await initWorkspace(resolvedWorkspace, {
          name: path.basename(resolvedWorkspace),
          cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
          registerRecent: false,
          seedStarterDeck: false,
        });
        const { openStudioWorkspace } = await import('./studio/studio-server.js');
        resolvedDeck = await openStudioWorkspace(resolvedWorkspace, { showcase: opts.demo });
      } else if (!resolvedWorkspace) {
        const { findNearestWorkspaceRoot } = await import('./studio/studio-server.js');
        resolvedWorkspace = findNearestWorkspaceRoot(path.dirname(resolvedDeck)) || path.dirname(resolvedDeck);
      }

      const { startStudioServer } = await import('./studio/studio-server.js');
      const handle = await startStudioServer({
        deckPath: resolvedDeck,
        port: Number(opts.port) || 4310,
        workspaceDir: resolvedWorkspace,
        vaultDir: opts.vault ? path.resolve(opts.vault) : undefined,
      });
      printResult(
        {
          ok: true,
          url: handle.url,
          port: handle.port,
          deckPath: resolvedDeck,
          workspaceDir: resolvedWorkspace,
        },
        opts.json,
        `Aimake Studio listening on ${handle.url}\nPress Ctrl+C to stop.`
      );
    }
  );

program
  .command('status [dir]')
  .alias('st')
  .description('Inspect workspace pipeline status and preset skill state (defaults to current directory)')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (dir?: string, opts?: { json?: boolean }) => {
    const targetDir = path.resolve(dir || '.');
    if (!fsSync.existsSync(targetDir)) {
      throw new CliError(`Workspace directory not found: ${targetDir}`, EXIT_CODES.NOT_FOUND);
    }
    const summary = await readWorkspaceState(targetDir);
    printResult(
      { ok: true, ...summary },
      opts?.json,
      `Workspace "${summary.config.name}" · stage=${summary.pipeline.currentStage} · sources=${summary.sources.length} · decks=${summary.decks.length} · exports=${summary.exports.length} · skills=${summary.skillsStatus.totalPresetSkills} (zeroSymlinks=${summary.skillsStatus.zeroSymlinks})`
    );
  });

const workspaceCmd = program
  .command('workspace')
  .description('Manage end-to-end creator workspaces with materialized preset skills (zero symlinks, zero global pollution)');

workspaceCmd
  .command('init <dir>')
  .description('Initialize a creator workspace with 7 materialized closed-loop preset skills and 5-agent local MCP configs')
  .option('--name <name>', 'Display name for the workspace')
  .option(
    '--scenario <preset>',
    'Scenario preset (creator-growth | product-launch | executive-ppt | educator-course)',
    'creator-growth'
  )
  .option('--locale <locale>', 'Default locale (zh-CN | en | ja | ko)', 'zh-CN')
  .option('--starter <type>', 'Starter pack: blank | tech-journal | course-notes | lifestyle-guide | brand-launch | reading-notes')
  .option('--git', 'Initialize a Git repository with creator .gitignore, starter work pack, and initial commit')
  .option('--starter-work', 'Seed works/00-hello-aimake/ sample creator work pack')
  .option('--no-claude', 'Skip writing .claude/skills/ mirror')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      dir: string,
      opts: {
        name?: string;
        starter?: 'blank' | 'tech-journal' | 'course-notes' | 'lifestyle-guide' | 'brand-launch' | 'reading-notes';
        git?: boolean;
        starterWork?: boolean;
        scenario: WorkspaceScenarioPreset;
        locale: SupportedLocale;
        claude?: boolean;
        json?: boolean;
      }
    ) => {
      const targetDir = path.resolve(dir);
      const res = await initWorkspace(targetDir, {
        name: opts.name,
        starter: opts.starter,
        scenario: opts.scenario,
        locale: opts.locale,
        includeClaude: opts.claude !== false,
        initGit: Boolean(opts.git),
        seedStarterWork: Boolean(opts.starterWork || opts.git),
        cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
        registerRecent: false,
      });
      printResult(
        { ok: true, ...res },
        opts.json,
        `Initialized workspace "${res.config.name}" at ${targetDir} (${res.skillsStatus.totalPresetSkills} preset skills materialized, zeroSymlinks=${res.skillsStatus.zeroSymlinks}).`
      );
    }
  );

workspaceCmd
  .command('status [dir]')
  .description('Inspect end-to-end closed-loop pipeline progress and preset skill status of a workspace')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (dir: string | undefined, opts: { json?: boolean }) => {
    const targetDir = path.resolve(dir || '.');
    if (!fsSync.existsSync(targetDir)) {
      throw new CliError(`Workspace directory not found: ${targetDir}`, EXIT_CODES.NOT_FOUND);
    }
    const summary = await readWorkspaceState(targetDir);
    printResult(
      { ok: true, ...summary },
      opts.json,
      `Workspace "${summary.config.name}" · stage=${summary.pipeline.currentStage} · sources=${summary.sources.length} · decks=${summary.decks.length} · exports=${summary.exports.length} · skills=${summary.skillsStatus.totalPresetSkills} (zeroSymlinks=${summary.skillsStatus.zeroSymlinks})`
    );
  });

workspaceCmd
  .command('skills <dir>')
  .description('Inspect or safely sync materialized preset skills inside a workspace (preserves manual edits)')
  .option('--sync', 'Materialize/update preset skills inside workspace')
  .option('--force', 'Overwrite customized preset skills')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (dir: string, opts: { sync?: boolean; force?: boolean; json?: boolean }) => {
    const targetDir = path.resolve(dir);
    if (opts.sync) {
      const configured = await configureWorkspaceAgents(targetDir, {
        cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
        force: Boolean(opts.force),
      });
      printResult(
        { ok: true, ...configured },
        opts.json,
        `Synced ${configured.materializedSkills.skillNames.length} workspace preset skills (preserved ${configured.materializedSkills.preservedCustomFiles.length} custom file(s), 0 symlinks).`
      );
      return;
    }
    const report = await inspectWorkspaceSkills(targetDir);
    printResult(
      { ok: true, ...report },
      opts.json,
      `Workspace skills: ${report.totalPresetSkills} preset(s), allSynced=${report.allSynced}, zeroSymlinks=${report.zeroSymlinks}`
    );
  });

workspaceCmd
  .command('agents <dir>')
  .description('Detect local AI tools and configure/launch them inside a workspace (auto-loads workspace skills)')
  .option('--configure', 'Write workspace-local MCP & plugin configs for OpenCode/WorkBuddy/Codex/AGY/Claude')
  .option('--launch <host>', 'Launch AI tool directly in workspace (opencode | workbuddy | codex | agy | claude | cursor)')
  .option('--dry-run', 'Print launch command and starter prompt without spawning a terminal')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      dir: string,
      opts: { configure?: boolean; launch?: AgentHostId; dryRun?: boolean; json?: boolean }
    ) => {
      const targetDir = path.resolve(dir);
      if (opts.configure) {
        const configured = await configureWorkspaceAgents(targetDir, {
          cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
        });
        let summary = `Workspace AI configuration is up to date in ${targetDir}.`;
        if (configured.writtenConfigs.length) {
          summary = `Configured workspace-local AI tools in ${targetDir}: ${configured.writtenConfigs.join(', ')}`;
        }
        if (configured.preservedConfigs.length) {
          const preserved = 'Preserved existing settings: ' + configured.preservedConfigs.join(', ');
          summary = configured.writtenConfigs.length ? summary + '\n' + preserved : preserved;
        }
        printResult({ ok: true, ...configured }, opts.json, summary);
        return;
      }
      if (opts.launch) {
        const res = await launchAgentInWorkspace(targetDir, opts.launch, {
          dryRun: Boolean(opts.dryRun),
        });
        printResult({ ok: true, ...res }, opts.json, `${res.message}\nCommand: ${res.info.command}`);
        return;
      }
      const hosts = await detectInstalledAgents();
      printResult(
        { ok: true, hosts },
        opts.json,
        hosts.map((h) => `${h.installed ? '[installed]' : '[missing]  '} ${h.displayName} (${h.skillDir})`).join('\n')
      );
    }
  );

program
  .command('desktop [deckPath]')
  .description('Launch native macOS Aimake.app Desktop Workbench')
  .option('--workspace <dir>', 'Workspace directory')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (deckPath: string | undefined, opts: { workspace?: string; json?: boolean }) => {
    const desktopCandidates = [
      path.join(REPO_ROOT, 'dist-desktop', 'Aimake.app', 'Contents', 'MacOS', 'Aimake'),
      '/Applications/Aimake.app/Contents/MacOS/Aimake',
      path.join(os.homedir(), 'Applications', 'Aimake.app', 'Contents', 'MacOS', 'Aimake'),
    ];
    const appBin = desktopCandidates.find((p) => fsSync.existsSync(p));
    if (!appBin) {
      printResult(
        { ok: false, error: 'Aimake.app not found', searched: desktopCandidates },
        opts.json,
        `Aimake.app not found. Install it into /Applications/Aimake.app or run \`pnpm desktop:dmg\` first.`
      );
      process.exitCode = 1;
      return;
    }
    const cliPath = path.join(REPO_ROOT, 'dist', 'cli.js');
    const targetDeck = path.resolve(deckPath || path.join(REPO_ROOT, 'examples', 'zh-creator-flywheel.deck.md'));
    const workspaceDir = path.resolve(opts.workspace || path.dirname(targetDeck));
    const child = spawn(
      appBin,
      ['--cli', cliPath, '--deck', targetDeck, '--workspace', workspaceDir],
      { stdio: 'inherit', detached: true }
    );
    child.unref();
    printResult(
      { ok: true, appBin, targetDeck, workspaceDir },
      opts.json,
      `Launched Aimake Desktop (${appBin}) for ${targetDeck}`
    );
  });

program
  .command('share <targetFile>')
  .description('Sanitize a template or .deck.md for safe team sharing (pr-sanitizer)')
  .option('--mock-deck', 'Replace all slide prose with structural synthetic mock copy')
  .option('-o, --output <outFile>', 'Write sanitized output to file')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      targetFile: string,
      opts: { mockDeck?: boolean; output?: string; json?: boolean }
    ) => {
      const abs = path.resolve(targetFile);
      if (!fsSync.existsSync(abs)) {
        throw new CliError(`Target file not found: ${abs}`, EXIT_CODES.NOT_FOUND);
      }
      let content = await fs.readFile(abs, 'utf8');
      if (opts.mockDeck && abs.endsWith('.md')) {
        const parsed = parseDeckMarkdown(content, abs);
        content = serializeDeckMarkdown(anonymizeDeckToSyntheticMock(parsed));
      }
      const report = sanitizeContentForPR(content);
      if (opts.output) {
        await fs.mkdir(path.dirname(path.resolve(opts.output)), { recursive: true });
        await fs.writeFile(path.resolve(opts.output), report.sanitizedContent, 'utf8');
      }
      printResult(
        {
          ok: true,
          clean: report.clean,
          redactedCount: report.redactedCount,
          findings: report.findings,
          outputPath: opts.output ? path.resolve(opts.output) : undefined,
        },
        opts.json,
        `Privacy Sanitizer complete: redacted ${report.redactedCount} sensitive item(s).`
      );
    }
  );

registerChannelCommands(program);

program
  .command('publish <file>')
  .description('Prepare a local publication kit from a manuscript, preserving sources, artwork and a delivery receipt')
  .option('-t, --target <targets>', 'Comma-separated target platforms: wechat | zhihu | juejin | xiaohongshu | pack | all', 'all')
  .option('--channel <channels>', 'Unified Seller Publish Router channels (x | xhs | wechat | all) targeting a job directory')
  .option('--mode <mode>', 'Publish mode override: api_auto | api_draft | cdp_draft | manual_pack')
  .option('--dry-run', 'Preview pre-flight check & payload without sending to external platforms')
  .option('-y, --confirm', 'Explicitly confirm live public posting (required for api_auto channels like X)')
  .option('--account <id>', 'Target channel account handle or Official Account AppID')
  .option('--thumb-media-id <id>', 'Existing WeChat permanent cover media ID')
  .option('--recover-media-id <id>', 'Verify an uncertain WeChat draft media ID without creating another')
  .option('--draft', 'Prepare local channel drafts (default)', true)
  .option('--no-draft', 'Request direct platform publishing (currently unsupported)')
  .option('--browser', 'Open supported platform editors for handoff using a local Chrome session')
  .option('--port <n>', 'Local Chrome remote debugging port', '9222')
  .option('-w, --workspace <dir>', 'Workspace for the manuscript, delivery files and journal')
  .option('--out <dir>', 'Output directory, relative to the workspace when specified')
  .option('--no-journal', 'Skip appending to wiki/published.md and creative memory')
  .option('--editor-note <text>', 'Remember an editorial decision for the next deck in this workspace')
  .option('--tags <tags>', 'Comma-separated tags for Juejin/XHS')
  .option('--category <category>', 'Article category')
  .option('--topics <topics>', 'Comma-separated topics for Zhihu')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (file: string, opts: {
    target: string;
    channel?: string;
    mode?: 'api_auto' | 'api_draft' | 'cdp_draft' | 'manual_pack';
    dryRun?: boolean;
    confirm?: boolean;
    account?: string;
    thumbMediaId?: string;
    recoverMediaId?: string;
    draft: boolean;
    browser?: boolean;
    port?: string;
    out?: string;
    workspace?: string;
    journal?: boolean;
    editorNote?: string;
    tags?: string;
    category?: string;
    topics?: string;
    json?: boolean;
  }) => {
    if (opts.channel) {
      const chromePort = opts.port ? parseInt(opts.port, 10) : 9222;
      const { runSellerPublish } = await import('./publisher/index.js');
      const routerRes = await runSellerPublish({
        jobDir: file,
        workspaceDir: opts.workspace,
        channels: opts.channel,
        mode: opts.mode,
        dryRun: opts.dryRun,
        confirm: opts.confirm,
        chromePort,
        account: opts.account,
        thumbMediaId: opts.thumbMediaId,
        recoverMediaId: opts.recoverMediaId,
      });
      const lines = [
        `Seller Publish Router (${routerRes.jobId}):`,
        `  Handoff: ${routerRes.handoffPath}`,
        ...routerRes.outcomes.map(
          (o) =>
            `  • [${o.channel}/${o.effectiveMode}] ${o.status}: ${o.message}` +
            (o.receiptId ? ` (receipt=${o.receiptId})` : '') +
            (o.externalUrl ? ` -> ${o.externalUrl}` : '')
        ),
      ];
      printResult(routerRes, opts.json || program.opts().json, lines.join('\n'));
      if (!routerRes.ok) process.exitCode = 1;
      return;
    }
    const targets = opts.target.split(',').map((s) => s.trim().toLowerCase()) as any;
    const tags = opts.tags ? opts.tags.split(',').map((s) => s.trim()) : undefined;
    const topics = opts.topics ? opts.topics.split(',').map((s) => s.trim()) : undefined;
    const chromePort = opts.port ? parseInt(opts.port, 10) : 9222;

    const { publishContent } = await import('./publisher/index.js');
    const res = await publishContent(file, {
      targets,
      workspaceDir: opts.workspace,
      noJournal: opts.journal === false,
      editorNote: opts.editorNote,
      draft: opts.draft,
      browser: opts.browser,
      chromePort,
      outDir: opts.out,
      tags,
      category: opts.category,
      topics,
      asJson: opts.json,
    });

    const lines = [
      `Multi-Platform Publishing Bundle Generated:`,
      `  Title: ${res.title}`,
      `  Source: ${res.sourceFile}`,
      `  Bundle: ${res.bundleDir}`,
      `  Delivery receipt: ${res.receiptPath}`,
      ...(res.memoryRecord ? [`  Creative memory: ${res.memoryRecord}`] : []),
      ...[res.memoryError, res.journalError].filter(Boolean),
      `  Channels:`,
      ...res.results.map((r) => `    • [${r.platform}] ${r.status}: ${r.message || r.filePath || r.url || 'OK'}`),
    ];
    printResult(res, opts.json, lines.join('\n'));
  });

program
  .command('intake <sources...>')
  .description('Stage ① [抓取 Intake]: Ingest raw notes, URLs, PDFs, or docs into workspace sources/ & local wiki')
  .option('-w, --workspace <dir>', 'Target workspace directory', '.')
  .option('-t, --title <title>', 'Optional title for the ingested material')
  .option('--tags <tags>', 'Comma-separated tags')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (sources: string[], opts: { workspace: string; title?: string; tags?: string; json?: boolean }) => {
    const wsDir = path.resolve(opts.workspace);
    const tags = opts.tags ? opts.tags.split(',').map((s) => s.trim()) : undefined;
    const results: Array<{ source: string; status: string; path?: string; message?: string }> = [];

    const sourcesDir = path.join(wsDir, 'sources');
    await fs.mkdir(sourcesDir, { recursive: true });

    for (const src of sources) {
      try {
        const normalized = await normalizeSource(src, {
          title: opts.title,
          tags,
        });

        const ingested = await ingestWorkspaceSource(wsDir, {
          title: normalized.title,
          content: normalized.markdown,
          sourceUrl: normalized.sourceUrl,
          tags: normalized.tags,
        });

        results.push({
          source: src,
          status: 'ingested',
          path: ingested.relativeSourcePath,
        });
      } catch (err: any) {
        results.push({
          source: src,
          status: 'error',
          message: err.message,
        });
      }
    }

    const outputLines = [
      `📥 Stage ① [抓取 Intake] Ingestion Complete (${results.filter((r) => r.status === 'ingested').length}/${sources.length} sources):`,
      ...results.map((r) => `  ${r.status === 'ingested' ? '✓' : '✗'} ${r.source} -> ${r.path || r.message}`),
      `\n💡 Next recommended step: Run \`aimake distill\` to synthesize knowledge cards and outline a brief.`,
    ];
    printResult({ workspace: wsDir, ingested: results }, opts.json, outputLines.join('\n'));
    if (results.some((r) => r.status === 'error')) {
      process.exitCode = 1;
    }
  });

program
  .command('distill [sourceOrTopic]')
  .description('Build a source-cited brief and local wiki cards using extractive rules')
  .option('-w, --workspace <dir>', 'Target workspace directory', '.')
  .option('-t, --template <id>', 'Target template for the brief', 'xhs-swiss-grid')
  .option('-l, --locale <loc>', 'Target locale (zh-CN, en, ja, ko)', 'zh-CN')
  .option('-o, --output <briefPath>', 'Custom output brief path')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (sourceOrTopic: string | undefined, opts: {
    workspace: string; template: string; locale: SupportedLocale; output?: string; json?: boolean;
  }) => {
    const result = await distillWorkspace(sourceOrTopic, opts);
    printResult(result, opts.json,
      `本地规则整理了 ${result.sourceCount} 份素材、${result.excerptCount} 条摘录。大纲已保存到 ${result.briefPath}。`);
  });

registerCreateCommand(program, 'Stage ③ [创作 Create]: Conversationally create a new multimodal .deck.md from a natural language topic or brief');

program
  .command('pipeline [stage]')
  .description('Inspect or advance the 4-stage creative flywheel: ① Intake -> ② Distill -> ③ Create -> ④ Publish')
  .option('-w, --workspace <dir>', 'Target workspace directory', '.')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (_stage: string | undefined, opts: { workspace: string; json?: boolean }) => {
    const wsDir = path.resolve(opts.workspace);
    const summary = await readWorkspaceState(wsDir);

    const f = summary.pipeline;
    const lines = [
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🔄 Aimake 4-Stage Creative Flywheel Pipeline`,
      `   Workspace: "${summary.config.name}" (${wsDir})`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `① 抓取 Intake  : [${f.intake.status}] ${summary.sources.length} sources (sources/ & raw materials)`,
      `② 萃取 Distill : [${f.distill?.status || (summary.wikiPages.length > 0 ? 'ready' : 'empty')}] ${summary.wikiPages.length} wiki cards · ${summary.briefs.length} briefs`,
      `③ 创作 Create  : [${f.stage.status}] ${summary.decks.length} active deck(s) (decks/ & studio stage)`,
      `④ 发布 Publish : [${f.deliver.status}] ${summary.exports.length} exported deliverables (exports/ & wiki/published.md)`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `Current Active Stage: ${
        f.currentStage === 'deliver'
          ? '④ 发布 Publish'
          : f.currentStage === 'stage'
            ? '③ 创作 Create'
            : f.currentStage === 'author'
              ? '② 萃取 Distill'
              : '① 抓取 Intake'
      }`,
    ];

    let nextStep = 'aimake intake <url-or-file>';
    if (f.currentStage === 'deliver') {
      nextStep = 'All stages complete! Run `aimake publish <file>` to prepare a delivery kit or `aimake studio` to refine.';
    } else if (f.currentStage === 'stage') {
      nextStep = `Run \`aimake publish ${summary.decks[0]?.relativePath || 'decks/*.deck.md'}\` or \`aimake studio\``;
    } else if (f.currentStage === 'author') {
      nextStep = 'Run `aimake create` to generate visual storyboard slides';
    } else {
      nextStep = 'Run `aimake intake <source>` to ingest raw notes or URLs';
    }

    lines.push(`Recommended Next Step: ${nextStep}`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

    printResult(
      {
        workspace: wsDir,
        workspaceName: summary.config.name,
        currentStage: f.currentStage,
        flywheelStage: f.flywheelStage,
        stages: f.flywheel,
        counts: {
          sources: summary.sources.length,
          wikiPages: summary.wikiPages.length,
          briefs: summary.briefs.length,
          decks: summary.decks.length,
          exports: summary.exports.length,
        },
        recommendedNextStep: nextStep,
      },
      opts.json,
      lines.join('\n')
    );
  });

const siteCmd = program.command('site').description('Build zero-backend 4-language static showcase & SEO pages');

siteCmd
  .command('build')
  .option('--out <dir>', 'Output directory', 'dist-site')
  .option('--json', 'Emit machine-readable JSON')
  .action(async (opts: { out: string; json?: boolean }) => {
    const outAbs = path.resolve(opts.out);
    const { buildStaticSite } = await import('./site/site-builder.js');
    const res = await buildStaticSite(outAbs);
    printResult(
      { ok: true, outDir: outAbs, ...res },
      opts.json,
      `Built 4-language static site (${res.pagesWritten} HTML files, ${res.sitemapUrlCount} sitemap URLs) -> ${outAbs}`
    );
  });

program
  .command('import <file>')
  .description('Convert a Marp, Slidev, or plain Markdown slide file into canonical Aimake .deck.md')
  .option('-t, --template <id>', 'Target Aimake template ID', 'apple-bento-launch')
  .option('--locale <loc>', 'Output locale (zh-CN | en | ja | ko)')
  .option('--title <title>', 'Override presentation title')
  .option('-o, --output <outFile>', 'Write converted .deck.md to file (defaults to <name>.deck.md)')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      file: string,
      opts: {
        template?: string;
        locale?: SupportedLocale;
        title?: string;
        output?: string;
        json?: boolean;
      }
    ) => {
      const absInput = path.resolve(file);
      const raw = await fs.readFile(absInput, 'utf8');
      const result = importExternalMarkdownDeck(raw, {
        template: opts.template,
        locale: opts.locale,
        title: opts.title,
      });
      const outPath = path.resolve(
        opts.output || absInput.replace(/\.(deck\.)?md$/i, '') + '.deck.md'
      );
      await fs.mkdir(path.dirname(outPath), { recursive: true });
      await fs.writeFile(outPath, result.markdown, 'utf8');
      printResult(
        { ok: true, outPath, ...result },
        opts.json,
        `Imported ${result.sourceFormat.toUpperCase()} (${result.slideCount} slides) -> ${outPath}`
      );
    }
  );

async function runInteractiveWizard(): Promise<void> {
  p.intro(`${pc.bgBlack(pc.white(' Aimake '))} ${pc.bold('Local-First Multimodal Creator Studio')}`);

  const action = await p.select({
    message: '你想做什么？',
    options: [
      { value: 'workspace', label: '初始化创作工作区', hint: '自动实体写入 7 套闭环 Skill，零全局污染' },
      { value: 'studio', label: '打开本地 Studio 视觉舞台', hint: '实时分镜编辑 + 对话改稿 + 一稿五出' },
      { value: 'import', label: '从 Marp / Slidev Markdown 导入', hint: '迁移现有幻灯片为 .deck.md' },
      { value: 'doctor', label: '环境体检 (doctor)', hint: '检查模板、可选 Chrome / FFmpeg 与 AI CLI' },
    ],
  });

  if (p.isCancel(action)) {
    p.cancel('已取消操作。');
    process.exit(0);
  }

  if (action === 'workspace') {
    const dirInput = await p.text({
      message: '工作区目录路径',
      placeholder: './my-aimake-studio',
      defaultValue: './my-aimake-studio',
    });
    if (p.isCancel(dirInput)) {
      p.cancel('已取消');
      process.exit(0);
    }

    const nameInput = await p.text({
      message: '工作区名称',
      placeholder: '我的创作工作区',
      defaultValue: '我的创作工作区',
    });
    if (p.isCancel(nameInput)) {
      p.cancel('已取消');
      process.exit(0);
    }

    const scenario = await p.select({
      message: '选择创作场景预设',
      options: [
        { value: 'creator-growth', label: '超级个体自媒体飞轮', hint: '小红书 / 公众号 / 短视频' },
        { value: 'product-launch', label: '产品发布会与演示', hint: '16:9 宽屏 Bento / Keynote' },
        { value: 'executive-ppt', label: '高管汇报与架构评审', hint: '可编辑 PPTX / PDF' },
        { value: 'educator-course', label: '课程讲义与知识闪卡', hint: '结构化教学与闪卡' },
      ],
    });
    if (p.isCancel(scenario)) {
      p.cancel('已取消');
      process.exit(0);
    }

    const spin = p.spinner();
    spin.start('正在初始化工作区并写入 7 大闭环 Skill…');
    const targetDir = path.resolve(String(dirInput));
    const ws = await initWorkspace(targetDir, {
      name: String(nameInput),
      scenario: scenario as WorkspaceScenarioPreset,
      cliPath: path.join(REPO_ROOT, 'dist', 'cli.js'),
    });
    spin.stop(pc.green(`工作区已就绪：${targetDir}`));

    const launchNow = await p.confirm({
      message: '是否立即启动本地 Studio 视觉舞台？',
      initialValue: true,
    });
    if (!p.isCancel(launchNow) && launchNow) {
      const { startStudioServer } = await import('./studio/studio-server.js');
      const studio = await startStudioServer({
        deckPath: ws.decks[0]?.absolutePath || path.join(targetDir, 'decks', 'deck.deck.md'),
        port: 4310,
        workspaceDir: targetDir,
      });
      p.outro(`Studio 已启动：${pc.cyan(studio.url)}`);
      return;
    }
    p.outro(`下一步可运行：${pc.cyan(`aimake studio --workspace ${targetDir}`)}`);
    return;
  }

  if (action === 'studio') {
    const spin = p.spinner();
    spin.start('正在启动本地 Studio 舞台…');
    const demoDeck = path.join(REPO_ROOT, 'examples', 'zh-creator-flywheel.deck.md');
    const { startStudioServer } = await import('./studio/studio-server.js');
    const studio = await startStudioServer({ deckPath: demoDeck, port: 4310 });
    spin.stop(pc.green(`Studio 正在运行：${pc.cyan(studio.url)}`));
    p.outro('按 Ctrl+C 停止服务。');
    return;
  }

  if (action === 'import') {
    const fileInput = await p.text({
      message: '输入 Marp / Slidev Markdown 文件路径',
      placeholder: './slides.md',
    });
    if (p.isCancel(fileInput) || !String(fileInput).trim()) {
      p.cancel('未提供文件路径。');
      process.exit(0);
    }
    const absIn = path.resolve(String(fileInput).trim());
    const raw = await fs.readFile(absIn, 'utf8');
    const converted = importExternalMarkdownDeck(raw);
    const outPath = absIn.replace(/\.(deck\.)?md$/i, '') + '.deck.md';
    await fs.writeFile(outPath, converted.markdown, 'utf8');
    p.outro(
      pc.green(
        `已识别为 ${converted.sourceFormat.toUpperCase()}（${converted.slideCount} 页），转换保存至 ${outPath}`
      )
    );
    return;
  }

  const templates = await listTemplates();
  const hosts = await detectLocalHosts();
  let ffmpegState = 'not installed (optional)';
  try {
    const { resolveWorkingFfmpegBinary } = await import('./renderer/exporter-media.js');
    ffmpegState = await resolveWorkingFfmpegBinary();
  } catch {
    // optional
  }
  p.note(
    [
      `Node.js     : ${process.version}`,
      `Templates   : ${templates.length} ready`,
      `FFmpeg      : ${ffmpegState}`,
      `AI Hosts    : ${hosts.filter((h) => h.detected).map((h) => h.id).join(', ') || 'none'}`,
    ].join('\n'),
    'Aimake Doctor'
  );
  p.outro('一切就绪。');
}

program
  .command('wizard')
  .description('Launch the interactive Aimake onboarding wizard (@clack/prompts)')
  .action(async () => {
    await runInteractiveWizard();
  });

program
  .command('mcp')
  .description('Start standard JSON-RPC 2.0 stdio MCP server for OpenCode, Codex, WorkBuddy, Claude Code & AGY')
  .action(async () => {
    const { startStdioMcpServer } = await import('./mcp/mcp-server.js');
    await startStdioMcpServer();
  });

program
  .command('acp')
  .description('Start Agent Client Protocol (ACP) JSON-RPC 2.0 stdio server for Zed, JetBrains, Cursor & IDE agents')
  .option('-w, --workspace <path>', 'Bind explicitly to workspace directory')
  .option('--debug', 'Emit verbose JSON-RPC protocol trace to stderr')
  .action(async (opts: { workspace?: string; debug?: boolean }) => {
    const { startStdioAcpServer } = await import('./acp/index.js');
    await startStdioAcpServer(opts);
  });

const cuaCmd = program
  .command('cua')
  .description('BYO-CUA publishing & inspection prompt generator for Gemini / OpenAI / Claude Computer Use');

cuaCmd
  .command('list')
  .description('List scanned creator works with rank (#1..#N), preflight redline status, and publish weights')
  .option('-d, --dir <socialWorksDir>', 'Social works root directory')
  .option('-w, --workspace <dir>', 'Workspace root directory (for jobs/ scan)', process.cwd())
  .option('--sort <mode>', 'Sort order: updated | weight', 'updated')
  .option('--tier <tier>', 'Filter by publish tier: priority | ready | polish | publishable')
  .option('--author <name>', 'Filter by work author / actor (e.g. gemini, codex, human, or __none__)')
  .option('--view-order', 'Match the exact #1..#N order currently displayed in Aimake Studio')
  .option('--forbidden <terms>', 'Comma-separated custom forbidden privacy terms')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (opts: {
      dir?: string;
      workspace: string;
      sort?: string;
      tier?: string;
      author?: string;
      viewOrder?: boolean;
      forbidden?: string;
      json?: boolean;
    }) => {
      const workspaceDir = path.resolve(opts.workspace);
      const forbiddenTerms = opts.forbidden
        ? opts.forbidden.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
        : undefined;
      const [scanned, ratingsMap, authorsMap, studioCtx] = await Promise.all([
        scanCreatorWorks({
          workspaceDir,
          socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
          forbiddenTerms,
        }),
        readAllWorkRatings(workspaceDir),
        readAllWorkAuthors(workspaceDir),
        opts.viewOrder ? readStudioViewContext(workspaceDir) : Promise.resolve(null),
      ]);
      const identifiedWorks = await identifyScannedWorks(workspaceDir, scanned.works);
      let works = identifiedWorks.map((w) => {
        const rawRating = ratingsMap.get(w.workId) || (w.legacySlug ? ratingsMap.get(w.legacySlug) : null) || null;
        const rating = rawRating ? refreshRatingWithPreflight(rawRating, w.preflight) : undefined;
        const preflight = rating ? applyRatingToPreflight(w.preflight, rating) : w.preflight;
        const author = resolveEffectiveWorkAuthor([
          authorsMap.get(w.workId),
          w.legacySlug ? authorsMap.get(w.legacySlug) : undefined,
          w.author,
        ]);
        return {
          ...w,
          ...(author ? { author } : {}),
          preflight,
          ...(rating
            ? { rating, publishWeight: rating.publishWeight, publishTier: rating.publishTier }
            : {}),
        };
      });
      const tierFilter = (opts.tier || '').trim().toLowerCase();
      if (tierFilter === 'priority' || tierFilter === 'ready' || tierFilter === 'polish') {
        works = works.filter((w) => w.publishTier === tierFilter);
      } else if (tierFilter === 'publishable') {
        works = works.filter((w) => w.publishTier === 'priority' || w.publishTier === 'ready');
      }
      const authorFilter = normalizeAuthorName(opts.author);
      if (authorFilter && authorFilter !== 'all') {
        works = works.filter((w) => {
          const wa = normalizeAuthorName(w.author);
          if (authorFilter === '__none__') return !wa;
          return Boolean(wa && wa.toLowerCase() === authorFilter.toLowerCase());
        });
      }
      if (opts.viewOrder && studioCtx && studioCtx.visibleWorks.length > 0) {
        const rankMap = new Map<string, number>();
        for (const item of studioCtx.visibleWorks) {
          rankMap.set(item.workId, item.rank);
        }
        works = [...works].sort((a, b) => {
          const ra = rankMap.get(a.workId) ?? Number.MAX_SAFE_INTEGER;
          const rb = rankMap.get(b.workId) ?? Number.MAX_SAFE_INTEGER;
          if (ra !== rb) return ra - rb;
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
      } else if ((opts.sort || '').trim().toLowerCase() === 'weight') {
        works = [...works].sort((a, b) => {
          const wa = typeof a.publishWeight === 'number' ? a.publishWeight : -1;
          const wb = typeof b.publishWeight === 'number' ? b.publishWeight : -1;
          if (wb !== wa) return wb - wa;
          return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
        });
      }
      const rankedWorks = works.map((w, idx) => ({
        rank: idx + 1,
        ...w,
      }));
      const lines = rankedWorks.map((w) => {
        const plats = Object.keys(w.channels).join(',') || 'none';
        const qa = w.preflight.ok
          ? `QA PASS (${w.preflight.warnCount} warn)`
          : `BLOCKED (${w.preflight.errorCount} err, ${w.preflight.warnCount} warn)`;
        const weightText =
          typeof w.publishWeight === 'number' && w.publishTier
            ? ` | ★${w.rating?.stars ?? 0} W:${w.publishWeight} (${PUBLISH_TIER_META[w.publishTier].label})`
            : '';
        const authorText = w.author ? ` | @${w.author}` : '';
        return `• #${w.rank} ${w.workId} [${w.sourceKind}]${authorText} | ${qa}${weightText} | platforms: ${plats} — ${w.title}`;
      });
      printResult(
        {
          ok: true,
          socialWorksDir: scanned.socialWorksDir,
          jobsDir: scanned.jobsDir,
          ...(studioCtx?.focusedWorkId ? { focusedWorkId: studioCtx.focusedWorkId } : {}),
          count: rankedWorks.length,
          works: rankedWorks,
        },
        opts.json,
        lines.length ? lines.join('\n') : `No creator works found in ${scanned.socialWorksDir}`
      );
    }
  );

cuaCmd
  .command('rate <target>')
  .description('Rate or relatively adjust a work by workId, #rank (#1..#N), or @current (supports --delta, --tier, --above, --append-note, --undo)')
  .option('--stars <n>', 'Star rating from 1 to 5')
  .option('--score <n>', 'Overall user score from 0 to 100')
  .option('--delta <n>', 'Relative score adjustment (e.g. -10 or +10)')
  .option('--tier <tier>', 'Quick tier preset: priority | ready | polish')
  .option('--above <refTarget>', 'Score this work higher than another workId, #rank, or @current')
  .option('--substance <n>', 'Content substance score (0-100)')
  .option('--visual <n>', 'Visual quality score (0-100)')
  .option('--hook <n>', 'Hook / shareability score (0-100)')
  .option('--note <text>', 'Set/replace rating note')
  .option('--append-note <text>', 'Append to existing rating note without overwriting')
  .option('--undo', 'Revert the last rating change for this work')
  .option('-d, --dir <socialWorksDir>', 'Social works root directory')
  .option('-w, --workspace <dir>', 'Workspace root directory', process.cwd())
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      target: string,
      opts: {
        stars?: string;
        score?: string;
        delta?: string;
        tier?: string;
        above?: string;
        substance?: string;
        visual?: string;
        hook?: string;
        note?: string;
        appendNote?: string;
        undo?: boolean;
        dir?: string;
        workspace: string;
        json?: boolean;
      }
    ) => {
      const workspaceDir = path.resolve(opts.workspace);
      const parseOptNum = (raw?: string): number | undefined => {
        if (raw === undefined) return undefined;
        const n = Number(raw);
        if (!Number.isFinite(n)) throw new CliError(`Invalid numeric value: ${raw}`, 2);
        return n;
      };
      const [scanned, studioCtx] = await Promise.all([
        scanCreatorWorks({
          workspaceDir,
          socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
        }),
        readStudioViewContext(workspaceDir),
      ]);
      const identifiedWorks = await identifyScannedWorks(workspaceDir, scanned.works);
      const resolved = resolveWorkTarget(target, identifiedWorks, studioCtx);
      if (!resolved) {
        throw new CliError(`Work target "${target}" not found`, 1);
      }
      const { work, resolvedFrom, rank } = resolved;

      if (opts.undo) {
        await migrateLegacyWorkRating(workspaceDir, work.workId, work.legacySlug);
        let undoneResult;
        try {
          undoneResult = await undoWorkRating(workspaceDir, work.workId, work.preflight);
        } catch (err) {
          throw new CliError(err instanceof Error ? err.message : String(err), 1);
        }
        const preflight = applyRatingToPreflight(work.preflight, undoneResult.rating);
        const rankPrefix = rank ? `#${rank} ` : '';
        const afterText = undoneResult.rating
          ? `${undoneResult.rating.publishWeight}/100 [${PUBLISH_TIER_META[undoneResult.rating.publishTier].label}]`
          : '未评分';
        printResult(
          {
            ok: true,
            undone: true,
            workId: work.workId,
            title: work.title,
            ...(rank ? { rank } : {}),
            resolvedFrom,
            before: undoneResult.before,
            rating: undoneResult.rating,
            publishWeight: undoneResult.rating ? undoneResult.rating.publishWeight : null,
            publishTier: undoneResult.rating ? undoneResult.rating.publishTier : null,
            preflight,
          },
          opts.json,
          `Undid ${rankPrefix}${work.workId}: publishWeight ${undoneResult.before.publishWeight}/100 -> ${afterText}`
        );
        return;
      }

      const stars = parseOptNum(opts.stars);
      const score = parseOptNum(opts.score);
      const delta = parseOptNum(opts.delta);
      const substance = parseOptNum(opts.substance);
      const visual = parseOptNum(opts.visual);
      const hook = parseOptNum(opts.hook);
      const rawTier = (opts.tier || '').trim().toLowerCase();
      if (rawTier && rawTier !== 'priority' && rawTier !== 'ready' && rawTier !== 'polish') {
        throw new CliError(`Invalid --tier "${opts.tier}". Use priority | ready | polish.`, 2);
      }
      const tier = rawTier ? (rawTier as PublishTier) : undefined;
      let aboveUserScore: number | undefined;
      if (opts.above) {
        const refResolved = resolveWorkTarget(opts.above, identifiedWorks, studioCtx);
        if (!refResolved) {
          throw new CliError(`Reference work "${opts.above}" for --above not found`, 1);
        }
        const refRating = await readWorkRatingPreferCanonical(
          workspaceDir,
          refResolved.work.workId,
          refResolved.work.legacySlug
        );
        aboveUserScore = refRating ? refRating.userScore : DEFAULT_UNRATED_BASE_SCORE;
      }
      const hasDims = substance !== undefined || visual !== undefined || hook !== undefined;
      const hasAppendNote = Boolean(opts.appendNote && opts.appendNote.trim());
      if (
        stars === undefined &&
        score === undefined &&
        delta === undefined &&
        tier === undefined &&
        aboveUserScore === undefined &&
        !hasDims &&
        !hasAppendNote
      ) {
        throw new CliError(
          'Provide at least one of --stars, --score, --delta, --tier, --above, --substance, --visual, --hook, --append-note, or --undo',
          2
        );
      }
      const adjInput: WorkRatingAdjustmentInput = {
        ...(stars !== undefined ? { stars } : {}),
        ...(score !== undefined ? { score } : {}),
        ...(delta !== undefined ? { delta } : {}),
        ...(tier !== undefined ? { tier } : {}),
        ...(aboveUserScore !== undefined ? { aboveUserScore } : {}),
        ...(hasDims
          ? {
              dimensions: {
                ...(substance !== undefined ? { substance } : {}),
                ...(visual !== undefined ? { visual } : {}),
                ...(hook !== undefined ? { hook } : {}),
              },
            }
          : {}),
        ...(opts.note !== undefined ? { note: opts.note } : {}),
        ...(hasAppendNote ? { appendNote: opts.appendNote } : {}),
      };
      await migrateLegacyWorkRating(workspaceDir, work.workId, work.legacySlug);
      const { before, rating } = await adjustWorkRating(workspaceDir, work.workId, adjInput, work.preflight);
      const preflight = applyRatingToPreflight(work.preflight, rating);
      const meta = PUBLISH_TIER_META[rating.publishTier];
      const rankPrefix = rank ? `#${rank} ` : '';
      const beforeText = before ? `${before.publishWeight} -> ` : '';
      printResult(
        {
          ok: true,
          workId: work.workId,
          title: work.title,
          ...(rank ? { rank } : {}),
          resolvedFrom,
          before,
          rating,
          publishWeight: rating.publishWeight,
          publishTier: rating.publishTier,
          preflight,
        },
        opts.json,
        `Rated ${rankPrefix}${work.workId}: ★${rating.stars} (user ${rating.userScore}, preflight ${rating.autoPreflightScore}) -> publishWeight ${beforeText}${rating.publishWeight}/100 [${meta.label}]`
      );
    }
  );

cuaCmd
  .command('author <target> [name]')
  .description('Assign or clear author/actor attribution for a work by workId, #rank, or @current')
  .option('--clear', 'Clear existing author override')
  .option('-d, --dir <socialWorksDir>', 'Social works root directory')
  .option('-w, --workspace <dir>', 'Workspace root directory', process.cwd())
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      target: string,
      name: string | undefined,
      opts: { clear?: boolean; dir?: string; workspace: string; json?: boolean }
    ) => {
      const workspaceDir = path.resolve(opts.workspace);
      const [scanned, studioCtx] = await Promise.all([
        scanCreatorWorks({
          workspaceDir,
          socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
        }),
        readStudioViewContext(workspaceDir),
      ]);
      const identifiedWorks = await identifyScannedWorks(workspaceDir, scanned.works);
      const resolved = resolveWorkTarget(target, identifiedWorks, studioCtx);
      if (!resolved) {
        throw new CliError(`Work not found for target "${target}"`, EXIT_CODES.NOT_FOUND);
      }
      const nextAuthor = opts.clear ? undefined : normalizeAuthorName(name);
      if (!opts.clear && !nextAuthor) {
        throw new CliError('Provide an author/actor name (e.g. gemini, codex, human) or pass --clear', EXIT_CODES.INVALID_ARGUMENTS);
      }
      const saved = await writeWorkAuthor(workspaceDir, resolved.work.workId, nextAuthor);
      await removeLegacyWorkAuthor(workspaceDir, resolved.work.workId, resolved.work.legacySlug);
      printResult(
        {
          ok: true,
          workId: resolved.work.workId,
          ...(resolved.rank ? { rank: resolved.rank } : {}),
          resolvedFrom: resolved.resolvedFrom,
          author: saved.author || null,
          updatedAt: saved.updatedAt,
        },
        opts.json,
        saved.author
          ? `Assigned author "${saved.author}" to ${resolved.work.workId}`
          : `Cleared author override on ${resolved.work.workId}`
      );
    }
  );

cuaCmd
  .command('prompt <workId>')
  .description('Generate a copy-ready BYO-CUA publish (Draft-First) or metrics inspection prompt')
  .requiredOption('-p, --platform <platform>', 'Target platform: xhs | jike | wechat | x | zhihu | juejin | devto | bilibili')
  .option('-d, --dir <socialWorksDir>', 'Social works root directory')
  .option('-w, --workspace <dir>', 'Workspace root directory (for jobs/ scan)', process.cwd())
  .option('--mode <mode>', 'Safety mode: draft-first | direct', 'draft-first')
  .option('--inspect', 'Generate metrics & comments inspection prompt instead of publish prompt')
  .option('--url <postUrl>', 'Published post URL (required with --inspect)')
  .option('--window <window>', 'Inspection window: T+24h | T+7d | T+30d', 'T+24h')
  .option('--forbidden <terms>', 'Comma-separated custom forbidden privacy terms')
  .option('--json', 'Emit machine-readable JSON')
  .action(
    async (
      workId: string,
      opts: {
        platform: string;
        dir?: string;
        workspace: string;
        mode: string;
        inspect?: boolean;
        url?: string;
        window: string;
        forbidden?: string;
        json?: boolean;
      }
    ) => {
      const rawPlatform = opts.platform.trim().toLowerCase();
      if (!(rawPlatform in WORK_PLATFORM_META)) {
        throw new CliError(
          `Unsupported platform "${opts.platform}". Valid: ${Object.keys(WORK_PLATFORM_META).join(', ')}`,
          EXIT_CODES.INVALID_ARGUMENTS
        );
      }
      const platform = rawPlatform as WorkPlatformKey;
      const forbiddenTerms = opts.forbidden
        ? opts.forbidden.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
        : undefined;
      const scanned = await scanCreatorWorks({
        workspaceDir: path.resolve(opts.workspace),
        socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
        forbiddenTerms,
      });
      const work = scanned.works.find((w) => w.workId === workId);
      if (!work) {
        throw new CliError(
          `Work "${workId}" not found in ${scanned.socialWorksDir} or ${scanned.jobsDir}`,
          EXIT_CODES.NOT_FOUND
        );
      }
      if (opts.inspect && !opts.url?.trim()) {
        throw new CliError('--url <postUrl> is required when using --inspect', EXIT_CODES.INVALID_ARGUMENTS);
      }
      const win = opts.window === 'T+7d' || opts.window === 'T+30d' ? opts.window : 'T+24h';
      const mode = opts.mode === 'direct' ? 'direct' : 'draft-first';
      const prompt = opts.inspect
        ? buildByoCuaInspectPrompt(work, platform, opts.url!.trim(), win)
        : buildByoCuaPublishPrompt(work, platform, { mode });
      printResult(
        { ok: true, workId: work.workId, platform, mode: opts.inspect ? 'inspect' : mode, preflight: work.preflight, prompt },
        opts.json,
        prompt
      );
    }
  );


async function resolveCliLedgerPath(opts: { dir?: string; workspace?: string }): Promise<string> {
  if (opts.dir && opts.dir.trim()) {
    return defaultLedgerPath(opts.dir);
  }
  return resolveCreatorLedgerPath({
    workspaceDir: path.resolve(opts.workspace || '.'),
  });
}

async function loadCompileInputFromTarget(
  target: string,
  opts: {
    dir?: string;
    workspace?: string;
    platforms?: string;
    style?: string;
    unverifiedYoutube?: boolean;
  }
): Promise<CompileWorkInput> {
  const workspaceDir = path.resolve(opts.workspace || '.');
  let platforms: CanonicalPlatformKey[];
  try {
    platforms = parsePlatformList(opts.platforms);
  } catch (err) {
    throw new CliError(
      err instanceof Error ? err.message : `Unsupported platform list "${opts.platforms}"`,
      EXIT_CODES.INVALID_ARGUMENTS
    );
  }
  const brands = await loadV3Brands(workspaceDir, { readOnly: true }).catch(() => null);
  const accountProfiles: Partial<Record<CanonicalPlatformKey, PlatformAccountProfile>> = {
    ...(brands?.creator?.accountProfiles || {}),
  };
  if (opts.unverifiedYoutube) {
    accountProfiles.youtube = {
      ...(accountProfiles.youtube || { platform: 'youtube' }),
      platform: 'youtube',
      verified: false,
      capabilities: {
        ...(accountProfiles.youtube?.capabilities || {}),
        httpsLinksAllowed: false,
        customThumbnailAllowed: false,
      },
    };
  }

  const absMaybeFile = path.resolve(target);
  if (fsSync.existsSync(absMaybeFile) && fsSync.statSync(absMaybeFile).isFile()) {
    const raw = await fs.readFile(absMaybeFile, 'utf8');
    if (absMaybeFile.toLowerCase().endsWith('.json')) {
      let parsedRaw: unknown;
      try {
        parsedRaw = JSON.parse(raw);
      } catch (err) {
        throw new CliError(
          `Invalid JSON in ${absMaybeFile}: ${err instanceof Error ? err.message : String(err)}`,
          EXIT_CODES.INVALID_ARGUMENTS
        );
      }
      if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
        throw new CliError(
          `Expected a JSON object in ${absMaybeFile}`,
          EXIT_CODES.INVALID_ARGUMENTS
        );
      }
      const parsed = parsedRaw as Record<string, unknown>;
      if (parsed.title !== undefined && typeof parsed.title !== 'string') {
        throw new CliError('JSON field "title" must be a string', EXIT_CODES.INVALID_ARGUMENTS);
      }
      if (parsed.body !== undefined && typeof parsed.body !== 'string') {
        throw new CliError('JSON field "body" must be a string', EXIT_CODES.INVALID_ARGUMENTS);
      }
      if (parsed.tags !== undefined && (!Array.isArray(parsed.tags) || !parsed.tags.every((t) => typeof t === 'string'))) {
        throw new CliError('JSON field "tags" must be an array of strings', EXIT_CODES.INVALID_ARGUMENTS);
      }
      let jsonPlatforms: CanonicalPlatformKey[] | undefined;
      if (parsed.platforms !== undefined) {
        if (!Array.isArray(parsed.platforms)) {
          throw new CliError('JSON field "platforms" must be an array of platform names', EXIT_CODES.INVALID_ARGUMENTS);
        }
        const normalizedList: CanonicalPlatformKey[] = [];
        const invalidList: string[] = [];
        for (const item of parsed.platforms) {
          if (typeof item !== 'string') {
            invalidList.push(String(item));
            continue;
          }
          const norm = normalizePlatformKey(item);
          if (!norm) {
            invalidList.push(item);
          } else if (!normalizedList.includes(norm)) {
            normalizedList.push(norm);
          }
        }
        if (invalidList.length > 0) {
          throw new CliError(
            `Unsupported platform(s) in JSON: ${invalidList.join(', ')}`,
            EXIT_CODES.INVALID_ARGUMENTS
          );
        }
        jsonPlatforms = normalizedList.length > 0 ? normalizedList : undefined;
      }
      const typed = parsed as Partial<CompileWorkInput>;
      return {
        ...typed,
        workId: (typeof typed.workId === 'string' && typed.workId.trim()) ? typed.workId : path.basename(absMaybeFile, path.extname(absMaybeFile)),
        title: (typeof typed.title === 'string' && typed.title.trim()) ? typed.title : path.basename(absMaybeFile, path.extname(absMaybeFile)),
        body: typeof typed.body === 'string' ? typed.body : '',
        styleId: opts.style || typed.styleId,
        platforms: opts.platforms !== undefined ? platforms : (jsonPlatforms || platforms),
        accountProfiles: {
          ...(typed.accountProfiles || {}),
          ...accountProfiles,
        },
        stripUnverifiedYoutubeLinks: Boolean(opts.unverifiedYoutube),
      };
    }
    const h1 = raw.match(/^#\s+(.+)$/m)?.[1]?.trim();
    const title = h1 || path.basename(absMaybeFile, path.extname(absMaybeFile));
    return {
      workId: path.basename(absMaybeFile, path.extname(absMaybeFile)),
      title,
      body: raw,
      styleId: opts.style,
      platforms,
      accountProfiles,
      stripUnverifiedYoutubeLinks: Boolean(opts.unverifiedYoutube),
    };
  }

  const scanned = await scanCreatorWorks({
    workspaceDir,
    socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
  });
  const work = scanned.works.find((w) => w.workId === target || path.basename(w.dirPath) === target);
  if (!work) {
    throw new CliError(`Work or file "${target}" not found`, EXIT_CODES.NOT_FOUND);
  }

  const overrides: Partial<Record<CanonicalPlatformKey, PlatformChannelOverride>> = {};
  let fallbackBody = '';
  let fallbackTags: string[] = [];
  for (const [k, ch] of Object.entries(work.channels)) {
    if (!ch) continue;
    const norm = normalizePlatformKey(k);
    if (!norm) continue;
    if (!fallbackBody && ch.body) fallbackBody = ch.body;
    if (fallbackTags.length === 0 && ch.tags?.length) fallbackTags = ch.tags;
    overrides[norm] = {
      title: ch.title,
      body: ch.body,
      summary: ch.summary,
      tags: ch.tags,
      coverPaths: ch.assets?.length ? [ch.assets[0]] : undefined,
      mediaPaths: ch.assets?.length ? ch.assets : undefined,
      firstReplyCopy: ch.pinnedComment,
    };
  }

  return {
    workId: work.workId,
    title: work.title,
    body: fallbackBody || work.title,
    tags: fallbackTags,
    canonicalUrl: work.canonicalUrl,
    coverImage: work.coverImage,
    images: work.assets,
    videoPath: work.videos[0],
    styleId: opts.style || work.coverStyle,
    platforms,
    accountProfiles,
    channelOverrides: overrides,
    stripUnverifiedYoutubeLinks: Boolean(opts.unverifiedYoutube),
  };
}

const packCmd = program
  .command('pack')
  .description('CLI-first 10-platform publishing pack compiler & preflight linter');

packCmd
  .command('compile <workOrFile>')
  .description('Compile a creator work or Markdown file into 10-platform ready packages with preflight checks')
  .option('-p, --platforms <list>', 'Comma-separated platforms (default: all 10 core platforms)')
  .option('--style <styleId>', 'Creative style or external skill ID (see `aimake style list`)')
  .option('-o, --out <dir>', 'Optional output directory to write per-platform files')
  .option('--dir <dir>', 'Social works directory')
  .option('-w, --workspace <dir>', 'Aimake workspace directory', '.')
  .option('--unverified-youtube', 'Enforce unverified YouTube account rules (strip https:// links, use video frame thumbnail)')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (
      workOrFile: string,
      opts: {
        platforms?: string;
        style?: string;
        out?: string;
        dir?: string;
        workspace?: string;
        unverifiedYoutube?: boolean;
        json?: boolean;
      }
    ) => {
      let resolvedStyleId = opts.style;
      if (opts.style) {
        const matchedStyle = await resolveCreativeStyle(opts.style, {
          workspaceDir: opts.workspace ? path.resolve(opts.workspace) : process.cwd(),
          repoRoot: REPO_ROOT,
        });
        if (matchedStyle) resolvedStyleId = matchedStyle.id;
      }
      const input = await loadCompileInputFromTarget(workOrFile, {
        ...opts,
        style: resolvedStyleId,
      });
      const bundle = compileWorkForPlatforms(input);
      let written: { outDir: string; manifestPath: string; files: string[] } | undefined;
      if (opts.out) {
        written = await writeCompiledPackToDisk(bundle, opts.out);
      }
      const lines = [
        `Compiled ${Object.keys(bundle.packages).length} platform package(s) for ${bundle.workId}` +
          (bundle.styleId ? ` [style: ${bundle.styleId}]` : ''),
        `Preflight: ${bundle.ok ? 'PASS' : 'BLOCKED'} (${bundle.totalErrors} error(s), ${bundle.totalWarnings} warning(s))`,
        ...Object.values(bundle.packages).map(
          (pkg) =>
            `  • [${pkg.platform.padEnd(8)}] ${pkg.preflight.ok ? 'OK  ' : 'ERR '} | ${pkg.label} (${pkg.deliveryMode}) — title:${pkg.title.length} body:${pkg.body.length}` +
            (pkg.preflight.issues.length ? ` | ${pkg.preflight.issues.map((i) => i.code).join(', ')}` : '')
        ),
        ...(written ? [`Written to: ${written.outDir} (${written.files.length} files)`] : []),
      ];
      printResult({ ok: bundle.ok, bundle, written }, opts.json, lines.join('\n'));
    }
  );

packCmd
  .command('lint <workOrFile>')
  .description('Run 10-platform preflight linter on a work or Markdown file without writing outputs')
  .option('-p, --platforms <list>', 'Comma-separated platforms (default: all 10 core platforms)')
  .option('--dir <dir>', 'Social works directory')
  .option('-w, --workspace <dir>', 'Aimake workspace directory', '.')
  .option('--unverified-youtube', 'Enforce unverified YouTube account rules')
  .option('--strict', 'Exit with non-zero code if any preflight error exists')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (
      workOrFile: string,
      opts: {
        platforms?: string;
        dir?: string;
        workspace?: string;
        unverifiedYoutube?: boolean;
        strict?: boolean;
        json?: boolean;
      }
    ) => {
      const input = await loadCompileInputFromTarget(workOrFile, opts);
      const bundle = compileWorkForPlatforms(input);
      const issues = Object.values(bundle.packages).flatMap((p) => p.preflight.issues);
      const lines = [
        `Preflight Lint for ${bundle.workId}: ${bundle.ok ? 'PASS' : 'FAIL'} (${bundle.totalErrors} errors, ${bundle.totalWarnings} warnings)`,
        ...issues.map((i) => `  [${i.severity.toUpperCase()}] (${i.platform}) ${i.code}: ${i.message}`),
      ];
      printResult(
        { ok: bundle.ok, workId: bundle.workId, totalErrors: bundle.totalErrors, totalWarnings: bundle.totalWarnings, issues },
        opts.json,
        lines.join('\n')
      );
      if (opts.strict && !bundle.ok) {
        process.exitCode = EXIT_CODES.GENERAL_ERROR;
      }
    }
  );

const styleCmd = program
  .command('style')
  .description('Discover diverse creative aesthetics, Aimake flagship templates, and external SKILL.md creative skills');

styleCmd
  .command('list')
  .description('List all available creative styles, built-in templates, and discovered external skills')
  .option('-w, --workspace <dir>', 'Workspace directory to scan .agents/skills and .claude/skills', '.')
  .option('--skills-dir <dir>', 'Additional external skills directory (repeatable)', (v, prev: string[]) => [...prev, v], [])
  .option('--platform <platform>', 'Filter styles recommended for a specific platform')
  .option('--source <source>', 'Filter by source: curated-aesthetic | aimake-template | external-skill')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (opts: {
      workspace?: string;
      skillsDir?: string[];
      platform?: string;
      source?: string;
      json?: boolean;
    }) => {
      const catalog = await listCreativeStylesAndSkills({
        workspaceDir: opts.workspace ? path.resolve(opts.workspace) : process.cwd(),
        extraSkillsDirs: opts.skillsDir,
        repoRoot: REPO_ROOT,
      });
      const platformFilter = opts.platform ? normalizePlatformKey(opts.platform) : null;
      let items = catalog.items;
      if (platformFilter) {
        items = items.filter((i) => i.recommendedPlatforms.includes(platformFilter));
      }
      if (opts.source) {
        items = items.filter((i) => i.source === opts.source);
      }
      const lines = [
        `Creative Styles & Skills (${items.length} shown / ${catalog.total} total | curated=${catalog.bySource['curated-aesthetic']}, templates=${catalog.bySource['aimake-template']}, skills=${catalog.bySource['external-skill']})`,
        ...items.map(
          (it) =>
            `  • [${it.source.padEnd(17)}] ${it.id} — ${it.name} (${it.recommendedPlatforms.join(',')})`
        ),
      ];
      printResult({ ok: true, total: items.length, bySource: catalog.bySource, items }, opts.json, lines.join('\n'));
    }
  );

const receiptCmd = program
  .command('receipt')
  .description('Record and inspect append-only multi-platform publish receipts (ledger.jsonl)');

receiptCmd
  .command('record <workId>')
  .description('Append a publish or draft receipt event to ledger.jsonl (with optional v3-assets.json dual-write)')
  .requiredOption('--platform <platform>', 'Platform key (xhs, douyin, jike, wechat, zhihu, juejin, bilibili, x, devto, bluesky, linkedin, youtube, reddit)')
  .option('--url <postUrl>', 'Live published post URL')
  .option('--post-id <id>', 'Platform post ID or slug')
  .option('--draft-id <id>', 'Platform draft ID')
  .option('--edit-url <url>', 'Direct draft editor URL for human review')
  .option('--preview-url <url>', 'Direct draft preview URL')
  .option('--first-reply <text>', 'First reply copy (e.g. X link reply)')
  .option('--asset-id <id>', 'Aimake Studio asset ID for dual-write into v3-assets.json')
  .option('--wave <wave>', 'Release wave tag (e.g. wave-1)')
  .option('--status <status>', 'Receipt status: published | draft | scheduled | archived | failed', 'published')
  .option('--screenshot <path>', 'Local screenshot proof path')
  .option('--account <account>', 'Account handle or name')
  .option('--title <title>', 'Work title override')
  .option('--scheduled-at <iso>', 'Scheduled ISO timestamp or YYYY-MM-DD')
  .option('--published-at <iso>', 'Published ISO timestamp or YYYY-MM-DD')
  .option('--notes <text>', 'Optional notes')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('-w, --workspace <dir>', 'Aimake workspace directory for v3-assets.json dual-write')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (
      workId: string,
      opts: {
        platform: string;
        url?: string;
        postId?: string;
        draftId?: string;
        editUrl?: string;
        previewUrl?: string;
        firstReply?: string;
        assetId?: string;
        wave?: string;
        status?: string;
        screenshot?: string;
        account?: string;
        title?: string;
        scheduledAt?: string;
        publishedAt?: string;
        notes?: string;
        dir?: string;
        workspace?: string;
        json?: boolean;
      }
    ) => {
      const platform = normalizeExtendedPlatform(opts.platform);
      if (!platform) {
        throw new CliError(`Unsupported platform "${opts.platform}"`, EXIT_CODES.INVALID_ARGUMENTS);
      }
      const validStatuses: ReceiptStatus[] = ['draft', 'scheduled', 'published', 'archived', 'failed'];
      const status = validStatuses.includes(opts.status as ReceiptStatus)
        ? (opts.status as ReceiptStatus)
        : 'published';
      const ledgerPath = await resolveCliLedgerPath(opts);
      const event = await appendLedgerEvent(ledgerPath, {
        type: 'receipt',
        workId,
        workTitle: opts.title,
        assetId: opts.assetId,
        platform,
        status,
        postUrl: opts.url,
        postId: opts.postId,
        draftId: opts.draftId,
        draftEditUrl: opts.editUrl,
        draftPreviewUrl: opts.previewUrl,
        firstReplyCopy: opts.firstReply,
        account: opts.account,
        wave: opts.wave,
        scheduledAt: opts.scheduledAt,
        publishedAt: opts.publishedAt || (status === 'published' ? new Date().toISOString() : undefined),
        screenshotPath: opts.screenshot ? path.resolve(opts.screenshot) : undefined,
        notes: opts.notes,
      });
      let syncedAssetId: string | undefined;
      if (opts.assetId && opts.workspace) {
        const v3Status: 'drafted' | 'published' | 'failed' | 'archived' =
          status === 'published' || status === 'failed' || status === 'archived'
            ? status
            : 'drafted';
        const updated = await recordV3Receipt(path.resolve(opts.workspace), opts.assetId, {
          channel: platform,
          status: v3Status,
          url: opts.url || opts.editUrl || opts.previewUrl,
          draftId: opts.draftId,
          draftEditUrl: opts.editUrl,
          draftPreviewUrl: opts.previewUrl,
          firstReplyCopy: opts.firstReply,
          publishedAt: event.publishedAt,
          notes: opts.notes,
        }).catch(() => null);
        if (updated) syncedAssetId = updated.id;
      }
      printResult(
        { ok: true, ledgerPath, event, syncedAssetId },
        opts.json,
        `Recorded receipt ${event.eventId}: ${workId} [${platform}] -> ${status}${event.postUrl ? ` (${event.postUrl})` : event.draftEditUrl ? ` (draft: ${event.draftEditUrl})` : ''}`
      );
    }
  );

receiptCmd
  .command('pending')
  .description('List all pending draft/scheduled receipts awaiting human review and final publish')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('-w, --workspace <dir>', 'Aimake workspace directory', '.')
  .option('--work <workId>', 'Filter by workId')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts: { dir?: string; workspace?: string; work?: string; json?: boolean }) => {
    const ledgerPath = await resolveCliLedgerPath(opts);
    const events = await readLedgerEvents(ledgerPath);
    let drafts = listPendingDrafts(events);
    if (opts.work) {
      drafts = drafts.filter((d) => d.workId === opts.work);
    }
    const lines = drafts.map(
      (d) =>
        `• [${d.platformLabel}] ${d.workId} (${d.status})` +
        (d.draftEditUrl ? ` -> ${d.draftEditUrl}` : d.postUrl ? ` -> ${d.postUrl}` : '') +
        (d.notes ? ` | ${d.notes}` : '')
    );
    printResult(
      { ok: true, ledgerPath, count: drafts.length, drafts },
      opts.json,
      lines.length ? lines.join('\n') : `No pending drafts found in ${ledgerPath}`
    );
  });

receiptCmd
  .command('normalize')
  .description('Normalize legacy ledger.jsonl rows (work_id -> workId, wechat_mp -> wechat, missing eventId/type)')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('-w, --workspace <dir>', 'Aimake workspace directory', '.')
  .option('--dry-run', 'Preview normalization counts without modifying ledger.jsonl')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts: { dir?: string; workspace?: string; dryRun?: boolean; json?: boolean }) => {
    const ledgerPath = await resolveCliLedgerPath(opts);
    const res = await normalizeLedgerFile(ledgerPath, { dryRun: Boolean(opts.dryRun) });
    printResult(
      { ok: true, ...res },
      opts.json,
      `${res.dryRun ? '[DRY-RUN] ' : ''}Normalized ${res.normalizedCount}/${res.totalLines} row(s) (${res.unchangedCount} unchanged, ${res.skippedCount} skipped) in ${res.ledgerPath}`
    );
  });

receiptCmd
  .command('list')
  .description('List published timeline entries from ledger.jsonl')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('-w, --workspace <dir>', 'Aimake workspace directory', '.')
  .option('--work <workId>', 'Filter by workId')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts: { dir?: string; workspace?: string; work?: string; json?: boolean }) => {
    const ledgerPath = await resolveCliLedgerPath(opts);
    const events = await readLedgerEvents(ledgerPath);
    const timeline = buildPublishedTimeline(events);
    const filtered = opts.work
      ? timeline.chronological.filter((e) => e.workId === opts.work)
      : timeline.chronological;
    const lines = filtered.map(
      (e) =>
        `• ${e.publishedAt.slice(0, 10)} | [${e.platformLabel}/${e.channelBadge}] ${e.workId} (${e.status})${e.postUrl ? ` -> ${e.postUrl}` : ''}`
    );
    printResult(
      { ok: true, ledgerPath, count: filtered.length, entries: filtered, workStories: timeline.workStories },
      opts.json,
      lines.length ? lines.join('\n') : `No receipts found in ${ledgerPath}`
    );
  });

receiptCmd
  .command('import-md <markdownPath>')
  .description('Import historical publishing table rows from PUBLISHING-LEDGER.md into ledger.jsonl')
  .option('--work <workId>', 'Default workId for imported rows', 'hello-world-intro-card')
  .option('--title <title>', 'Default work title')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('--json', 'Output machine-readable JSON')
  .action(async (markdownPath: string, opts: { work?: string; title?: string; dir?: string; json?: boolean }) => {
    const absMd = path.resolve(markdownPath);
    const ledgerPath = defaultLedgerPath(opts.dir || path.dirname(absMd));
    const res = await importPublishingLedgerFile(absMd, ledgerPath, {
      defaultWorkId: opts.work,
      defaultWorkTitle: opts.title,
    });
    printResult(
      { ok: true, ledgerPath, ...res },
      opts.json,
      `Imported ${res.imported} receipts (${res.skippedDuplicates} duplicates skipped) into ${ledgerPath}`
    );
  });

const postizCmd = program
  .command('postiz')
  .description('Overseas multi-platform draft & schedule adapter via Postiz CLI/API');

postizCmd
  .command('plan <workId>')
  .description('Generate a Postiz draft or schedule payload for an overseas platform')
  .requiredOption('--platform <platform>', 'Overseas platform (x, devto, bluesky, linkedin, youtube, reddit, etc.)')
  .option('--mode <mode>', 'draft | schedule | now', 'draft')
  .option('--date <iso>', 'Scheduled ISO datetime')
  .option('--dir <dir>', 'Social works directory')
  .option('--workspace <dir>', 'Aimake workspace directory', '.')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (
      workId: string,
      opts: { platform: string; mode?: string; date?: string; dir?: string; workspace: string; json?: boolean }
    ) => {
      if (!isPostizSupportedPlatform(opts.platform)) {
        throw new CliError(`Platform "${opts.platform}" is not routed via Postiz overseas adapter`, EXIT_CODES.INVALID_ARGUMENTS);
      }
      const scanned = await scanCreatorWorks({
        workspaceDir: path.resolve(opts.workspace),
        socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
      });
      const work = scanned.works.find((w) => w.workId === workId);
      if (!work) {
        throw new CliError(`Work "${workId}" not found`, EXIT_CODES.NOT_FOUND);
      }
      const chKey = opts.platform === 'devto' || opts.platform === 'x' ? opts.platform : 'x';
      const ch = work.channels[chKey] || Object.values(work.channels)[0];
      const content = ch ? [ch.title, ch.body].filter(Boolean).join('\n\n') : work.title;
      const mode = opts.mode === 'schedule' || opts.mode === 'now' ? opts.mode : 'draft';
      const plan = buildPostizCliPlan({
        platform: opts.platform,
        content,
        mediaFiles: ch?.assets || [],
        tags: ch?.tags || [],
        mode,
        scheduledAt: opts.date,
      });
      printResult(
        { ok: true, workId, plan },
        opts.json,
        `${plan.command} ${plan.args.map((a) => (a.includes(' ') || a.includes('\n') ? JSON.stringify(a) : a)).join(' ')}`
      );
    }
  );


const metricsCmd = program
  .command('metrics')
  .description('Record T+24h/7d/30d performance snapshots and audience comments into ledger.jsonl');

metricsCmd
  .command('record <workId>')
  .description('Append a metrics & audience comment snapshot to ledger.jsonl')
  .requiredOption('--platform <platform>', 'Platform key')
  .option('--window <window>', 'Observation window: T+24h | T+7d | T+30d', 'T+24h')
  .option('--views <n>', 'Views / reads count')
  .option('--likes <n>', 'Likes count')
  .option('--saves <n>', 'Saves / bookmarks count')
  .option('--comments <n>', 'Comments count')
  .option('--shares <n>', 'Shares / retweets count')
  .option('--clicks <n>', 'UTM / link clicks count')
  .option('--comment <text>', 'High-value audience comment quote (repeatable)', (v, prev: string[]) => [...prev, v], [])
  .option('--notes <text>', 'Optional notes')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('--json', 'Output machine-readable JSON')
  .action(
    async (
      workId: string,
      opts: {
        platform: string;
        window?: string;
        views?: string;
        likes?: string;
        saves?: string;
        comments?: string;
        shares?: string;
        clicks?: string;
        comment?: string[];
        notes?: string;
        dir?: string;
        json?: boolean;
      }
    ) => {
      const platform = normalizeExtendedPlatform(opts.platform);
      if (!platform) {
        throw new CliError(`Unsupported platform "${opts.platform}"`, EXIT_CODES.INVALID_ARGUMENTS);
      }
      const win = opts.window === 'T+7d' || opts.window === 'T+30d' ? opts.window : 'T+24h';
      const num = (v?: string) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined);
      const ledgerPath = await resolveCliLedgerPath({ dir: opts.dir, workspace: process.cwd() });
      const event = await appendLedgerEvent(ledgerPath, {
        type: 'metrics',
        workId,
        platform,
        window: win,
        metrics: {
          views: num(opts.views),
          likes: num(opts.likes),
          saves: num(opts.saves),
          comments: num(opts.comments),
          shares: num(opts.shares),
          clicks: num(opts.clicks),
        },
        topComments: opts.comment && opts.comment.length > 0 ? opts.comment : undefined,
        notes: opts.notes,
      });
      printResult(
        { ok: true, ledgerPath, event },
        opts.json,
        `Recorded ${win} metrics ${event.eventId} for ${workId} [${platform}]`
      );
    }
  );

const insightsCmd = program
  .command('insights')
  .description('Decision-First Heat Score, Platform ROI Advisor & WorkDeck idea feedback loop');

insightsCmd
  .command('report')
  .description('Generate Decision-First Insights report from ledger.jsonl')
  .option('--dir <dir>', 'Social works directory containing ledger.jsonl')
  .option('--workspace <dir>', 'Aimake workspace directory', '.')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts: { dir?: string; workspace: string; json?: boolean }) => {
    const scanned = await scanCreatorWorks({
      workspaceDir: path.resolve(opts.workspace),
      socialWorksDir: opts.dir ? path.resolve(opts.dir) : undefined,
    });
    const ledgerPath = await resolveCliLedgerPath({ dir: opts.dir, workspace: opts.workspace });
    const events = await readLedgerEvents(ledgerPath);
    const report = buildCreatorInsightsReport(events, scanned.works);
    const lines = [
      `Heat Index: ${report.kpis.weightedHeatIndex}/100 | High-Intent: ${report.kpis.highIntentRatePct}% | Top ROI: ${report.kpis.topRoiPlatform} (${report.kpis.topRoiPlatformScore}) | Samples: ${report.sampleCount}${report.lowConfidence ? ' [Low Confidence]' : ''}`,
      ...report.recommendations.map((r) => `• [${r.categoryLabel}] ${r.title} -> ${r.action}`),
    ];
    printResult({ ok: true, ledgerPath, report }, opts.json, lines.join('\n'));
  });

insightsCmd
  .command('feedback')
  .description('Push a high-value comment or insight directly into WorkDeck Inbox')
  .requiredOption('--body <text>', 'Idea or audience pain point text')
  .option('--actor <name>', 'Reporter actor name', 'aimake')
  .option('--workdeck-dir <dir>', 'WorkDeck directory')
  .option('--dir <dir>', 'Social works directory for local fallback')
  .option('--json', 'Output machine-readable JSON')
  .action(async (opts: { body: string; actor?: string; workdeckDir?: string; dir?: string; json?: boolean }) => {
    const res = await pushIdeaToWorkDeck({
      body: opts.body,
      actor: opts.actor || 'aimake',
      workdeckDir: opts.workdeckDir,
      fallbackFile: path.join(path.resolve(opts.dir || defaultSocialWorksDir()), 'insights-ideas.md'),
    });
    printResult(res, opts.json, `Feedback recorded via ${res.via}: ${res.detail}`);
  });

function isDirectCliInvocation(): boolean {
  if (!process.argv[1]) return false;
  if (process.env.VITEST && !process.env.AIMAKE_CLI_DIRECT_RUN) {
    return false;
  }
  try {
    const scriptPath = fsSync.realpathSync(fileURLToPath(import.meta.url));
    const binPath = fsSync.realpathSync(path.resolve(process.argv[1]));
    return scriptPath === binPath;
  } catch {
    return false;
  }
}

if (isDirectCliInvocation()) {
  if (process.argv.length <= 2 && process.stdin.isTTY && process.stdout.isTTY) {
    runInteractiveWizard().catch(handleCliError);
  } else {
    program.parseAsync(process.argv).catch(handleCliError);
  }
}
