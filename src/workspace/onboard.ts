import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import type { SupportedLocale } from '../schema/types.js';
import { installWorkspaceSkill, verifyWorkspaceSkills } from './byoa-skills.js';
import type { WorkspaceScenarioPreset } from './types.js';
import { initWorkspace } from './workspace-manager.js';

export const CORE_BYOA_ONBOARD_SKILLS = [
  'aimake-evidence-brief',
  'aimake-channel-adapt',
  'aimake-lesson-review',
] as const;

export interface OnboardWorkspaceOptions {
  workspaceDir?: string;
  name?: string;
  locale?: SupportedLocale;
  scenario?: WorkspaceScenarioPreset;
  cliPath?: string;
  renderPreview?: boolean;
  installCoreByoaSkills?: boolean;
}

export interface OnboardWorkspaceResult {
  workspaceDir: string;
  workspaceName: string;
  locale: SupportedLocale;
  scenario: WorkspaceScenarioPreset;
  presetSkillsSynced: number;
  claudeBridgeSymlink: 'created' | 'existing' | 'skipped';
  byoaSkillsInstalled: string[];
  byoaSkillsVerified: boolean;
  brandsConfigPath: string;
  brandsConfigCreated: boolean;
  starterDeckPath?: string;
  previewHtmlPath?: string;
  studioCommand: string;
  openPreviewCommand?: string;
  humanGuide: string[];
  warnings: string[];
  next: string[];
}

function toPortablePath(absPath: string): string {
  const home = os.homedir();
  const normalized = path.resolve(absPath);
  if (normalized === home) return '~';
  if (normalized.startsWith(home + path.sep)) {
    return `~/${normalized.slice(home.length + 1).split(path.sep).join('/')}`;
  }
  return normalized;
}

async function ensureClaudeSkillBridge(
  absWorkspace: string
): Promise<'created' | 'existing' | 'skipped'> {
  const claudeDir = path.join(absWorkspace, '.claude');
  const claudeSkills = path.join(claudeDir, 'skills');
  try {
    const stat = await fs.lstat(claudeSkills);
    return stat.isSymbolicLink() ? 'existing' : 'skipped';
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
  await fs.mkdir(claudeDir, { recursive: true });
  await fs.symlink(path.join('..', '.agents', 'skills'), claudeSkills, 'dir');
  return 'created';
}

async function ensureBrandsConfig(
  absWorkspace: string,
  workspaceName: string,
  locale: SupportedLocale
): Promise<{ path: string; created: boolean }> {
  const brandsPath = path.join(absWorkspace, '.aimake', 'v3-brands.json');
  const socialWorksDir = path.join(absWorkspace, 'social-works');
  await fs.mkdir(socialWorksDir, { recursive: true });
  try {
    await fs.access(brandsPath);
    return { path: brandsPath, created: false };
  } catch {
    // create minimal portable config
  }
  const portableSocialDir = toPortablePath(socialWorksDir);
  const portableLedger = `${portableSocialDir}/ledger.jsonl`;
  const payload = {
    creator: {
      name: workspaceName,
      handle: '@creator',
      defaultLocale: locale,
      socialAccounts: {},
    },
    products: [],
    contentSources: [portableSocialDir],
    socialWorksDir: portableSocialDir,
    ledgerPath: portableLedger,
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(brandsPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return { path: brandsPath, created: true };
}

export async function onboardWorkspace(
  options: OnboardWorkspaceOptions = {}
): Promise<OnboardWorkspaceResult> {
  const locale: SupportedLocale = options.locale ?? 'zh-CN';
  const scenario: WorkspaceScenarioPreset = options.scenario ?? 'creator-growth';
  const defaultDir = path.join(os.homedir(), 'aimake-workspace');
  const absWorkspace = path.resolve(options.workspaceDir?.trim() || defaultDir);

  if (absWorkspace === path.resolve(os.homedir())) {
    throw new Error(
      'Refusing to onboard directly inside the user home directory; use a dedicated folder such as ~/aimake-workspace.'
    );
  }

  const workspaceName =
    options.name?.trim() ||
    path.basename(absWorkspace) ||
    (locale === 'en' ? 'Aimake Creator Hub' : '我的 Aimake 工作区');

  const summary = await initWorkspace(absWorkspace, {
    name: workspaceName,
    scenario,
    locale,
    includeClaude: false,
    seedStarterDeck: true,
    seedStarterWork: true,
    cliPath: options.cliPath,
    registerRecent: false,
  });

  const claudeBridgeSymlink = await ensureClaudeSkillBridge(absWorkspace);

  const warnings: string[] = [];
  const byoaSkillsInstalled: string[] = [];

  if (options.installCoreByoaSkills !== false) {
    for (const skillId of CORE_BYOA_ONBOARD_SKILLS) {
      const res = await installWorkspaceSkill({
        workspaceDir: absWorkspace,
        skillId,
        includeClaudeDir: false,
      });
      if (res.ok) {
        byoaSkillsInstalled.push(skillId);
      } else if (res.code === 'LOCAL_MODIFICATION_PROTECTED') {
        byoaSkillsInstalled.push(skillId);
        warnings.push(`${skillId}: preserved local workspace edits`);
      } else {
        warnings.push(`${skillId}: ${res.message}`);
      }
    }
  }

  const verifyReport = await verifyWorkspaceSkills(absWorkspace);
  if (!verifyReport.ok) {
    warnings.push(
      `skill verify detected ${verifyReport.driftCount} drift item(s); run \`aimake skill verify -w ${absWorkspace}\``
    );
  }

  const brands = await ensureBrandsConfig(absWorkspace, summary.config.name, locale);

  const starterDeckPath = summary.decks[0]?.absolutePath;
  let previewHtmlPath: string | undefined;

  if (options.renderPreview !== false && starterDeckPath) {
    const rawDeck = await fs.readFile(starterDeckPath, 'utf8');
    const parsed = parseDeckMarkdown(rawDeck, starterDeckPath);
    const compiled = await compileDeckToHtml(parsed, { standaloneReader: true });
    previewHtmlPath = path.join(absWorkspace, 'exports', 'first-preview.html');
    await fs.mkdir(path.dirname(previewHtmlPath), { recursive: true });
    await fs.writeFile(previewHtmlPath, compiled.html, 'utf8');
  }

  const studioCommand = `aimake studio --workspace "${absWorkspace}"`;
  const openPreviewCommand = previewHtmlPath
    ? process.platform === 'darwin'
      ? `open "${previewHtmlPath}"`
      : previewHtmlPath
    : undefined;

  const isEn = locale === 'en';
  const humanGuide = isEn
    ? [
        'Drop any Markdown, PDF, Word, Excel file, or URL into this chat and tell your AI what format you want (WeChat, Xiaohongshu cards, PPTX, PDF, or HTML).',
        'Your AI compiles and updates deliverables inside this workspace; you only open the preview link or Aimake Studio to review and approve.',
        'Ask your AI to tweak any slide, switch among 37 templates, or attach existing blog/doc folders read-only whenever you need.',
      ]
    : [
        '以后直接把 Markdown、PDF、Word、Excel 或网页链接发给 AI，说出目标格式（公众号、小红书图卡、PPTX、PDF 或 HTML）即可。',
        'AI 会在当前工作区自动完成整理、排版与导出，你只需要打开预览或拉起 Aimake Studio 审查定稿。',
        '随时对 AI 说“改第 N 页”“换模板”或“只读挂载我的博客/文档目录”，无需手动记命令。',
      ];

  const next = [
    ...(openPreviewCommand ? [openPreviewCommand] : []),
    studioCommand,
    `aimake intake <file-or-url> -w "${absWorkspace}" --json`,
  ];

  return {
    workspaceDir: absWorkspace,
    workspaceName: summary.config.name,
    locale,
    scenario,
    presetSkillsSynced: summary.skillsStatus.totalPresetSkills,
    claudeBridgeSymlink,
    byoaSkillsInstalled,
    byoaSkillsVerified: verifyReport.ok,
    brandsConfigPath: brands.path,
    brandsConfigCreated: brands.created,
    starterDeckPath,
    previewHtmlPath,
    studioCommand,
    openPreviewCommand,
    humanGuide,
    warnings,
    next,
  };
}
