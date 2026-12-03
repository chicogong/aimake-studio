import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { applyEdits, modify, parse as parseJsonc, type ParseError } from 'jsonc-parser';
import { parse as parseToml } from 'smol-toml';
import { ensureChildDirectory, writeExclusive } from '../speech/foundation.js';
import { promisify } from 'node:util';
import { materializeWorkspaceSkills, resolvePackageRoot } from './preset-skills.js';
import type {
  AgentConfigureResult,
  AgentHostId,
  AgentLaunchInfo,
  AgentLaunchMode,
  AgentLaunchResult,
  BeginnerTaskRecipe,
  ConfigureWorkspaceAgentsOptions,
  DetectedAgentHost,
  DetectedTerminalApp,
  LaunchAgentOptions,
  TerminalAppId,
} from './types.js';

const execFileAsync = promisify(execFile);

export const AGENT_HOST_PRIORITY: readonly AgentHostId[] = [
  'opencode',
  'workbuddy',
  'codex',
  'agy',
  'claude',
  'cursor',
  'claude-desktop',
] as const;

export const TERMINAL_APP_PRIORITY: readonly TerminalAppId[] = [
  'ghostty',
  'warp',
  'iterm',
  'cmux',
  'wezterm',
  'kitty',
  'terminal',
] as const;

export const BEGINNER_TASK_RECIPES: BeginnerTaskRecipe[] = [
  {
    id: 'xhs-viral',
    titleZh: '做一期科技热点图刊',
    subtitleZh: '选一个近月科技话题，用三张竖版图卡讲清变化、证据和仍待回答的问题',
    badgeZh: '小红书 3:4',
    recommendedTemplate: 'xhs-warm-magazine',
    promptZh:
      '先用 aimake_creative_memory 读取本工作区往期作品的版式和编辑手记。用 aimake_radar_topics 找最近 30 天的科技选题，打开原始来源核对日期和事实。选一个对读者有具体影响的问题，将原始记录交给 aimake_radar_draft 生成 3:4 草稿。优先沿用本系列的竖版模板，新系列用 xhs-warm-magazine。把稿存入 decks/，做三张图卡：封面点出变化，第二张用有来源的证据解释原因，第三张写出影响或尚待验证的问题。保留原文和讨论链接，用适合题材的图片或图解，预览手机尺寸。用 aimake_publish_content 打包小红书图卡，把本期沿用的风格和下期可复用的做法写入 editorNote。交回 HTML、图卡和回执路径，并按回执说明交付状态。',
  },
  {
    id: 'apple-bento-ppt',
    titleZh: '一键改写成 16:9 苹果便当盒 PPT',
    subtitleZh: '把零散笔记重排成汇报级宽屏演示，保留高对比核心数字与模块化卡片',
    badgeZh: '宽屏 PPT',
    recommendedTemplate: 'ppt-executive-16x9',
    promptZh:
      '请读取本工作区的素材与当前作品，帮我一键改写成一套高视觉密度的 16:9 苹果便当盒风格演示 PPT（使用 ppt-executive-16x9 模板）：按「核心结论 → 关键数据对比 → 方案拆解 → 行动路线图」组织 6~8 页，每页精简文字、突出关键指标，并实时同步到 Aimake 舞台方便导出 PPTX 与 PDF。',
  },
  {
    id: 'short-video-polish',
    titleZh: '去 AI 味精修 + 生成 60 秒口播短视频',
    subtitleZh: '删掉生硬书面腔，改成自然口播人话并切分动态字幕分镜，准备导出 MP4',
    badgeZh: '60 秒口播',
    recommendedTemplate: 'video-kinetic-reel',
    promptZh:
      '请先对本工作区当前作品做深度去 AI 味精修（删掉空洞套话、改用自然口语和真实细节），再改编成一份 60 秒 9:16 节奏明快的口播短视频分镜（使用 video-kinetic-reel 模板）：前 3 秒给出强钩子，每页配醒目大字字幕与口播台词，同步到 Aimake 舞台以便直接导出 MP4。',
  },
  {
    id: 'trending-wechat',
    titleZh: '结合时事热点写一篇深度公众号拆解',
    subtitleZh: '把近期行业热点与你的私有素材结合，生成适合微信阅读的深度长文',
    badgeZh: '公众号拆解',
    recommendedTemplate: 'wechat-editorial-article',
    promptZh:
      '请结合本工作区的知识库素材与当前行业热点，先梳理独特切入点与逻辑主线，再写成一篇扎实有温度的公众号深度拆解（使用 wechat-editorial-article 模板）：包含引人入胜的开篇案例、3 个递进式拆解小节与可落地建议，全程去 AI 味精修并同步到 Aimake 舞台。',
  },
  {
    id: 'operations-recap',
    titleZh: '项目复盘 · 证据与行动',
    subtitleZh: '面向周报、活动回顾与小型试点，输出 16:9 汇报与 3:4 读者卡，数据与行动可溯源',
    badgeZh: '项目复盘',
    recommendedTemplate: 'ppt-consulting-matrix',
    promptZh:
      '请根据本工作区提供的活动与运营纪要，编写一套「项目复盘 · 证据与行动」演示稿（使用 ppt-consulting-matrix 模板，适配 16:9 汇报与 3:4 读者卡）：首屏呈现长中文标题与 3 项关键数据指标，中间页呈现「观察到的反馈 → 下月动作」对应关系，尾页集中具体行动、负责人与截止日，严格标注数据口径与来源引用。',
  },
];

export const COPILOT_TASK_RECIPES: BeginnerTaskRecipe[] = [
  {
    id: 'quote-extract',
    titleZh: '提炼金句卡片',
    subtitleZh: '深度提炼最具穿透力的核心论点与金句，排版为高质感独立金句卡片',
    badgeZh: '金句卡片',
    recommendedTemplate: 'xhs-swiss-grid',
    promptZh:
      '请阅读本工作区素材与当前作品，提炼最具穿透力的 1~2 句核心洞察金句，排版为独立金句卡片（layout: quote，含 > 引用与 — 作者），配上精炼上下文背景，去 AI 味精修并同步至 Aimake 舞台。',
  },
  {
    id: 'bento-style',
    titleZh: '转为 Bento 便当盒风格',
    subtitleZh: '重构为苹果 Bento 风格多栏模块化卡片网格，突出核心指标与数据对比',
    badgeZh: 'Bento 网格',
    recommendedTemplate: 'ppt-executive-16x9',
    promptZh:
      '请将当前作品改写或重排为高视觉密度的苹果 Bento 便当盒多栏卡片网格风格（使用 ppt-executive-16x9 或 bento 模板）：采用 metrics / comparison 模块化卡片，突出高对比数字与事实依据，同步到 Aimake 舞台。',
  },
  {
    id: 'presentation-outline',
    titleZh: '生成演讲大纲',
    subtitleZh: '自动梳理严谨起承转合的演说议程、各节用时与核心结论大纲',
    badgeZh: '演讲大纲',
    recommendedTemplate: 'ppt-executive-16x9',
    promptZh:
      '请基于当前工作区素材与作品，生成一份专业严密的演说演讲大纲（包含分段议程、预估用时、每一部分的核心主张与转折点），去 AI 味精修并同步至 Aimake 舞台。',
  },
  {
    id: 'bilingual-translate',
    titleZh: '翻译为中英双语',
    subtitleZh: '保持专业术语地道性，保留原格式排版，生成中英文双语对照版本',
    badgeZh: '双语对照',
    recommendedTemplate: 'xhs-swiss-grid',
    promptZh:
      '请将当前作品逐页转化为地道的中英双语对照版本：保留标题、副标题与每条核心要点的中英双语对照（中文 / English），术语地道自然，去除套话并同步至 Aimake 舞台。',
  },
];

export const ALL_TASK_RECIPES: BeginnerTaskRecipe[] = [
  ...BEGINNER_TASK_RECIPES,
  ...COPILOT_TASK_RECIPES,
];

interface AgentHostSpec {
  id: AgentHostId;
  name: string;
  displayName: string;
  cliBins: string[];
  macApps: string[];
  skillDir: string;
  mcpConfigFile: string;
  launchCliCommand: string;
  macOpenAppName?: string;
  launchMode: AgentLaunchMode;
  beginnerHintZh: string;
}

const AGENT_SPECS: Record<AgentHostId, AgentHostSpec> = {
  opencode: {
    id: 'opencode',
    name: 'OpenCode',
    displayName: 'OpenCode CLI',
    cliBins: ['opencode'],
    macApps: ['OpenCode.app'],
    skillDir: '.agents/skills',
    mcpConfigFile: 'opencode.json',
    launchCliCommand: 'opencode',
    launchMode: 'terminal-cli',
    beginnerHintZh: '自动在你选的终端里启动会话并加载创作技能，改稿实时同步上屏',
  },
  workbuddy: {
    id: 'workbuddy',
    name: 'WorkBuddy',
    displayName: 'Tencent WorkBuddy',
    cliBins: ['workbuddy'],
    macApps: ['WorkBuddy.app'],
    skillDir: '.agents/skills',
    mcpConfigFile: '.workbuddy/mcp.json',
    launchCliCommand: 'workbuddy',
    macOpenAppName: 'WorkBuddy',
    launchMode: 'gui-app',
    beginnerHintZh: '图形窗口直接打开本工作区，无需敲命令，粘贴指令即可开聊',
  },
  codebuddy: {
    id: 'codebuddy',
    name: 'CodeBuddy',
    displayName: 'Tencent CodeBuddy CLI',
    cliBins: ['codebuddy'],
    macApps: [],
    skillDir: '.agents/skills',
    mcpConfigFile: '.codebuddy/mcp.json',
    launchCliCommand: 'codebuddy',
    launchMode: 'terminal-cli',
    beginnerHintZh: '在终端启动 CodeBuddy 对话，自动读取工作区创作技能并执行任务',
  },
  codex: {
    id: 'codex',
    name: 'Codex',
    displayName: 'OpenAI Codex CLI',
    cliBins: ['codex'],
    macApps: ['Codex.app'],
    skillDir: '.agents/skills',
    mcpConfigFile: '.codex/config.toml',
    launchCliCommand: 'codex',
    launchMode: 'terminal-cli',
    beginnerHintZh: '自动在你选的终端里启动 Codex 会话，直接读素材写作品',
  },
  agy: {
    id: 'agy',
    name: 'Antigravity',
    displayName: 'Google Antigravity (AGY)',
    cliBins: ['agy', 'antigravity'],
    macApps: ['Antigravity.app'],
    skillDir: '.agents/skills',
    mcpConfigFile: '.agents/mcp_config.json',
    launchCliCommand: 'agy',
    macOpenAppName: 'Antigravity',
    launchMode: 'gui-app',
    beginnerHintZh: '图形窗口直接打开本工作区，免终端一键协同创作',
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    displayName: 'Claude Code',
    cliBins: ['claude'],
    macApps: [],
    skillDir: '.claude/skills',
    mcpConfigFile: '.mcp.json',
    launchCliCommand: 'claude',
    launchMode: 'terminal-cli',
    beginnerHintZh: '自动在你选的终端里启动 Claude Code 会话并加载创作技能',
  },
  cursor: {
    id: 'cursor',
    name: 'Cursor',
    displayName: 'Cursor IDE',
    cliBins: ['cursor'],
    macApps: ['Cursor.app'],
    skillDir: '.agents/skills',
    mcpConfigFile: '.cursor/mcp.json',
    launchCliCommand: 'cursor .',
    macOpenAppName: 'Cursor',
    launchMode: 'gui-app',
    beginnerHintZh: '图形窗口直接打开本工作区，无需敲命令，直接粘贴指令创作',
  },
  'claude-desktop': {
    id: 'claude-desktop',
    name: 'Claude Desktop',
    displayName: 'Claude 桌面版',
    cliBins: [],
    macApps: ['Claude.app'],
    skillDir: '.claude/skills',
    mcpConfigFile: '.mcp.json',
    launchCliCommand: 'open -a "Claude"',
    macOpenAppName: 'Claude',
    launchMode: 'gui-app',
    beginnerHintZh: '直接打开 Claude 桌面窗口，创作指令已自动复制，粘贴发送即可',
  },
};

interface TerminalAppSpec {
  id: TerminalAppId;
  name: string;
  displayName: string;
  macAppName: string;
  appBundleName: string;
  isSystemUtility?: boolean;
  descriptionZh: string;
}

const TERMINAL_SPECS: Record<TerminalAppId, TerminalAppSpec> = {
  ghostty: {
    id: 'ghostty',
    name: 'Ghostty',
    displayName: 'Ghostty',
    macAppName: 'Ghostty',
    appBundleName: 'Ghostty.app',
    descriptionZh: '轻量原生 GPU 加速终端，直接在新窗口启动 AI 会话',
  },
  warp: {
    id: 'warp',
    name: 'Warp',
    displayName: 'Warp',
    macAppName: 'Warp',
    appBundleName: 'Warp.app',
    descriptionZh: '现代化智能终端，打开工作区目录并自动复制指令到剪贴板',
  },
  iterm: {
    id: 'iterm',
    name: 'iTerm2',
    displayName: 'iTerm2',
    macAppName: 'iTerm',
    appBundleName: 'iTerm.app',
    descriptionZh: '经典专业终端，自动新开窗口定位工作区并启动 AI 会话',
  },
  cmux: {
    id: 'cmux',
    name: 'cmux',
    displayName: 'cmux',
    macAppName: 'cmux',
    appBundleName: 'cmux.app',
    descriptionZh: '多会话原生终端工作区，打开当前目录并复制创作指令',
  },
  wezterm: {
    id: 'wezterm',
    name: 'WezTerm',
    displayName: 'WezTerm',
    macAppName: 'WezTerm',
    appBundleName: 'WezTerm.app',
    descriptionZh: '跨平台高性能终端，直接以工作区目录启动 AI 会话',
  },
  kitty: {
    id: 'kitty',
    name: 'kitty',
    displayName: 'kitty',
    macAppName: 'kitty',
    appBundleName: 'kitty.app',
    descriptionZh: '快速 GPU 终端，自动切入工作区目录启动 AI 会话',
  },
  terminal: {
    id: 'terminal',
    name: 'Terminal',
    displayName: 'macOS 终端 (Terminal)',
    macAppName: 'Terminal',
    appBundleName: 'Terminal.app',
    isSystemUtility: true,
    descriptionZh: 'macOS 系统自带终端，开箱即用，自动定位目录并启动 AI 会话',
  },
};

function getSearchBinDirs(envPath?: string): string[] {
  const raw = envPath ?? process.env.PATH ?? '';
  const parts = raw.split(path.delimiter).filter(Boolean);
  const extras = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin'];
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const dir of [...parts, ...extras]) {
    if (!seen.has(dir)) {
      seen.add(dir);
      ordered.push(dir);
    }
  }
  return ordered;
}

async function findExecutableInDirs(binNames: string[], dirs: string[]): Promise<string | undefined> {
  for (const bin of binNames) {
    for (const dir of dirs) {
      const candidate = path.join(dir, bin);
      try {
        await fs.access(candidate, fsSync.constants.X_OK);
        const st = await fs.stat(candidate);
        if (st.isFile()) return candidate;
      } catch {
        // continue
      }
    }
  }
  return undefined;
}

async function findMacApp(appNames: string[], applicationsDir = '/Applications'): Promise<string | undefined> {
  if (process.platform !== 'darwin') return undefined;
  for (const appName of appNames) {
    const candidate = path.join(applicationsDir, appName);
    try {
      const st = await fs.stat(candidate);
      if (st.isDirectory()) return candidate;
    } catch {
      // continue
    }
  }
  return undefined;
}

/**
 * Fast, non-hanging detection of installed AI agent hosts on the local machine.
 * Checks PATH + /opt/homebrew/bin + /usr/local/bin + macOS /Applications/*.app.
 * Returns hosts in canonical priority order.
 */
export async function detectInstalledAgents(options?: {
  envPath?: string;
  applicationsDir?: string;
}): Promise<DetectedAgentHost[]> {
  const binDirs = getSearchBinDirs(options?.envPath);
  const appsDir = options?.applicationsDir ?? '/Applications';

  const checks = AGENT_HOST_PRIORITY.map(async (id, priority): Promise<DetectedAgentHost> => {
    const spec = AGENT_SPECS[id];
    const [binaryPath, appPath] = await Promise.all([
      findExecutableInDirs(spec.cliBins, binDirs),
      findMacApp(spec.macApps, appsDir),
    ]);

    return {
      id: spec.id,
      name: spec.name,
      displayName: spec.displayName,
      installed: Boolean(binaryPath || appPath),
      binaryPath,
      appPath,
      skillDir: spec.skillDir,
      mcpConfigFile: spec.mcpConfigFile,
      priority,
      launchMode: spec.launchMode,
      beginnerHintZh: spec.beginnerHintZh,
    };
  });

  return Promise.all(checks);
}

/**
 * Fast, non-hanging detection of installed macOS terminal applications.
 * Probes Ghostty, Warp, iTerm2, cmux, WezTerm, kitty, and macOS Terminal.app.
 */
export async function detectInstalledTerminals(options?: {
  applicationsDir?: string;
  systemUtilitiesDir?: string;
}): Promise<DetectedTerminalApp[]> {
  const appsDir = options?.applicationsDir ?? '/Applications';
  const sysUtilDir = options?.systemUtilitiesDir ?? '/System/Applications/Utilities';

  const checks = TERMINAL_APP_PRIORITY.map(async (id): Promise<DetectedTerminalApp> => {
    const spec = TERMINAL_SPECS[id];
    if (spec.isSystemUtility) {
      const detected = await findMacApp([spec.appBundleName], sysUtilDir);
      const isDarwin = process.platform === 'darwin';
      const appPath = detected ?? (isDarwin ? path.join(sysUtilDir, spec.appBundleName) : undefined);
      return {
        id: spec.id,
        name: spec.name,
        displayName: spec.displayName,
        installed: isDarwin ? true : Boolean(detected),
        appPath,
        descriptionZh: spec.descriptionZh,
      };
    }

    const appPath = await findMacApp([spec.appBundleName], appsDir);
    return {
      id: spec.id,
      name: spec.name,
      displayName: spec.displayName,
      installed: Boolean(appPath),
      appPath,
      descriptionZh: spec.descriptionZh,
    };
  });

  return Promise.all(checks);
}

export function resolveAimakeCliPath(customCliPath?: string): string {
  if (customCliPath && customCliPath.trim()) {
    return path.resolve(customCliPath.trim());
  }
  const pkgRoot = resolvePackageRoot();
  const distCli = path.join(pkgRoot, 'dist', 'cli.js');
  if (fsSync.existsSync(distCli)) {
    return distCli;
  }
  return distCli;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// An existing working entry can belong to a fork or a wrapper around Aimake.
function canRefreshCli(previous: unknown, cliPath: string): boolean {
  return typeof previous === 'string' && (previous === cliPath ||
    (path.isAbsolute(previous) && /aimake/i.test(previous) && !fsSync.existsSync(previous)));
}

function packagedNode(cliPath: string): string | undefined {
  const contents = path.resolve(path.dirname(cliPath), '../..');
  return contents.endsWith('.app/Contents') ? path.join(contents, 'MacOS', 'node') : undefined;
}

function nodeCommand(cliPath: string): string {
  const node = packagedNode(cliPath);
  return node && fsSync.existsSync(node) ? node : 'node';
}

function isManagedNode(command: unknown, cli: unknown): boolean {
  return command === 'node' || (typeof cli === 'string' && typeof command === 'string' && command === packagedNode(cli));
}

function codexMcpBlock(node: string, cli: string): string {
  return '[mcp_servers.aimake]\ncommand = ' + JSON.stringify(node) + '\nargs = [' + JSON.stringify(cli) + ', "mcp"]\n';
}

function editJsonc(input: string, keys: string[], value: unknown): string {
  return applyEdits(input, modify(input, keys, value, {
    formattingOptions: { insertSpaces: true, tabSize: 2, eol: input.includes('\r\n') ? '\r\n' : '\n' },
  }));
}

/** Only edit the workspace's Aimake entry. Return undefined for user-owned or invalid shapes. */
function mergeMcpJson(input: string | undefined, cliPath: string, openCode: boolean): string | undefined {
  const node = nodeCommand(cliPath);
  const server = openCode ? { type: 'local', command: [node, cliPath, 'mcp'] } : { command: node, args: [cliPath, 'mcp'] };
  const keys = openCode ? ['mcp', 'servers', 'aimake'] : ['mcpServers', 'aimake'];
  if (input === undefined) {
    const config = openCode ? { mcp: { servers: { aimake: server } } } : { mcpServers: { aimake: server } };
    return JSON.stringify(config, null, 2) + '\n';
  }
  const errors: ParseError[] = [];
  const doc: unknown = parseJsonc(input, errors, { allowTrailingComma: true });
  if (errors.length || !isRecord(doc)) return undefined;
  // A single legacy Aimake entry can migrate without changing any other host settings.
  // For shared V1 MCP maps keep their shape, so the host can migrate all servers together.
  let text = input;
  if (openCode && isRecord(doc.mcp) && !('servers' in doc.mcp) &&
      Object.keys(doc.mcp).some(key => key !== 'timeout')) {
    if (Object.keys(doc.mcp).length === 1 && isRecord(doc.mcp.aimake)) {
      const legacy = doc.mcp.aimake;
      if (legacy.type !== 'local' || !Array.isArray(legacy.command) || legacy.command.length !== 3 ||
          !isManagedNode(legacy.command[0], legacy.command[1]) || legacy.command[2] !== 'mcp' || !canRefreshCli(legacy.command[1], cliPath) ||
          Object.keys(legacy).some(key => !['type', 'command', 'enabled'].includes(key))) return undefined;
      text = editJsonc(text, ['mcp', 'aimake'], undefined);
      const migrated = legacy.enabled === false ? { ...server, disabled: true } : server;
      text = editJsonc(text, keys, migrated);
      if (Array.isArray(doc.skills) && doc.skills.length === 1 && doc.skills[0] === '.agents/skills') {
        text = editJsonc(text, ['skills'], undefined);
      }
      return text;
    }
    keys.splice(1, 1);
  }
  let parent = doc;
  for (const key of keys.slice(0, -1)) {
    if (!(key in parent)) return editJsonc(text, keys, server);
    if (!isRecord(parent[key])) return undefined;
    parent = parent[key];
  }
  if (!('aimake' in parent)) return editJsonc(text, keys, server);
  const existing = parent.aimake;
  if (!isRecord(existing) || (openCode && existing.type !== 'local')) return undefined;
  const field = openCode ? 'command' : 'args';
  const args = existing[field];
  const wanted = openCode ? [node, cliPath, 'mcp'] : [cliPath, 'mcp'];
  if (!Array.isArray(args) || args.length !== wanted.length ||
      args.at(-1) !== 'mcp' || !canRefreshCli(args.at(-2), cliPath)) return undefined;
  if (!isManagedNode(openCode ? args[0] : existing.command, args.at(-2))) return undefined;
  if (!openCode && existing.command !== node) text = editJsonc(text, [...keys, 'command'], node);
  return args.every((val, idx) => val === wanted[idx]) ? text : editJsonc(text, [...keys, field], wanted);
}

function mergeCodexConfig(input: string | undefined, cliPath: string): string | undefined {
  const node = nodeCommand(cliPath);
  const block = codexMcpBlock(node, cliPath);
  if (input === undefined) return block;
  try {
    const servers = parseToml(input).mcp_servers;
    if (servers !== undefined && !isRecord(servers)) return undefined;
    if (servers && 'aimake' in servers) {
      const current = servers.aimake;
      if (isRecord(current) && typeof current.command === 'string' && Array.isArray(current.args) &&
          current.args.length === 2 && current.args[1] === 'mcp' && isManagedNode(current.command, current.args[0]) && canRefreshCli(current.args[0], cliPath)) {
        if (current.args[0] === cliPath && current.command === node) return input;
        // Update paths only in the exact block generated by Aimake; keep hand-edited TOML intact.
        const old = codexMcpBlock(current.command, current.args[0] as string);
        const start = input.indexOf(old);
        if (start !== -1 && (!start || input[start - 1] === '\n')) {
          const updated = input.slice(0, start) + block + input.slice(start + old.length);
          const changed = parseToml(updated).mcp_servers;
          if (isRecord(changed) && isRecord(changed.aimake) && Array.isArray(changed.aimake.args) &&
              changed.aimake.args[0] === cliPath) return updated;
        }
      }
      return undefined;
    }
    const merged = input + (input.endsWith('\n') ? '\n' : '\n\n') + block;
    parseToml(merged);
    return merged;
  } catch {
    return undefined;
  }
}

function workspaceHostConfigPath(workspace: string, host: AgentHostId): string {
  if (host !== 'opencode') return AGENT_SPECS[host].mcpConfigFile;
  const candidates = ['.opencode/opencode.jsonc', '.opencode/opencode.json', 'opencode.jsonc', 'opencode.json'];
  return candidates.find(file => fsSync.existsSync(path.join(workspace, file))) || 'opencode.json';
}

/** Inspect the registration on disk. A host must still trust and load its workspace. */
export async function inspectWorkspaceHost(workspace: string, host: AgentHostId, cliPath: string) {
  const file = workspaceHostConfigPath(workspace, host);
  if (host === 'claude-desktop') return { status: 'manual', file: null } as const;
  try {
    const input = await fs.readFile(path.join(workspace, file), 'utf8');
    let entry: unknown;
    if (host === 'codex') {
      const servers = parseToml(input).mcp_servers;
      if (isRecord(servers)) entry = servers.aimake;
    } else {
      const errors: ParseError[] = [];
      const doc = parseJsonc(input, errors, { allowTrailingComma: true });
      if (errors.length || !isRecord(doc)) return { status: 'invalid', file } as const;
      if (host === 'opencode' && isRecord(doc.mcp)) {
        entry = isRecord(doc.mcp.servers) ? doc.mcp.servers.aimake : doc.mcp.aimake;
      } else if (isRecord(doc.mcpServers)) {
        entry = doc.mcpServers.aimake;
      }
    }
    if (entry === undefined) return { status: 'missing', file } as const;
    if (!isRecord(entry)) return { status: 'custom', file } as const;
    if (entry.disabled === true || entry.enabled === false) return { status: 'disabled', file } as const;
    const matches = host === 'opencode'
      ? entry.type === 'local' && Array.isArray(entry.command) && entry.command.length === 3 &&
        entry.command[0] === nodeCommand(cliPath) && entry.command[1] === cliPath && entry.command[2] === 'mcp'
      : entry.command === nodeCommand(cliPath) && Array.isArray(entry.args) && entry.args.length === 2 &&
        entry.args[0] === cliPath && entry.args[1] === 'mcp';
    return { status: matches ? 'configured' : 'custom', file } as const;
  } catch (error) {
    return { status: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missing' : 'invalid', file } as const;
  }
}

export async function configureWorkspaceAgents(
  workspaceDir: string,
  options: ConfigureWorkspaceAgentsOptions = {}
): Promise<AgentConfigureResult> {
  const absWorkspace = path.resolve(workspaceDir);
  await fs.mkdir(absWorkspace, { recursive: true });
  const cliPath = resolveAimakeCliPath(options.cliPath);
  const hosts = new Set<AgentHostId>(
    options.hosts ?? (options.cleanRoot ? ['agy', 'cursor'] : AGENT_HOST_PRIORITY)
  );
  const materializedSkills = await materializeWorkspaceSkills(absWorkspace, {
    includeClaude: options.includeClaude ?? (!options.cleanRoot && (hosts.has('claude') || hosts.has('claude-desktop'))),
    force: options.force, scenario: options.scenario, workspaceName: options.workspaceName,
  });
  const writtenConfigs: string[] = [];
  const preservedConfigs: string[] = [];
  let opencodePluginPath: string | undefined;

  async function configure(rel: string, merge: (input?: string) => string | undefined): Promise<boolean> {
    const parts = rel.split('/');
    const target = path.join(absWorkspace, rel);
    const keep = () => { preservedConfigs.push(rel); return false; };
    try {
      await ensureChildDirectory(absWorkspace, ...parts.slice(0, -1));
    } catch (err) {
      if (['PATH_ESCAPE', 'PROJECT_PATH_UNSAFE'].includes((err as {code?: string}).code || '')) return keep();
      throw err;
    }
    const stat = await fs.lstat(target).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err;
      return undefined;
    });
    if (stat && !stat.isFile()) return keep();
    const input = stat ? await fs.readFile(target, 'utf8') : undefined;
    const next = merge(input);
    if (next === undefined) return keep();
    if (next === input) return true;
    if (!stat) {
      try { await writeExclusive(target, next); }
      catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'EEXIST') return keep();
        throw err;
      }
    } else {
      const temporary = target + '.' + randomUUID() + '.tmp';
      try {
        await fs.writeFile(temporary, next, { flag: 'wx', mode: stat.mode });
        if (await fs.readFile(target, 'utf8') !== input) return keep();
        await fs.rename(temporary, target);
      } finally {
        await fs.rm(temporary, { force: true });
      }
    }
    writtenConfigs.push(rel);
    return true;
  }

  if (hosts.has('opencode')) {
    const rel = workspaceHostConfigPath(absWorkspace, 'opencode');
    await configure(rel, input => mergeMcpJson(input, cliPath, true));
    const oldPlugin = '.opencode/plugin/aimake-live-sync.js';
    const pluginRel = fsSync.existsSync(path.join(absWorkspace, oldPlugin)) ? oldPlugin : '.opencode/plugins/aimake-live-sync.js';
    const pluginSource = path.join(resolvePackageRoot(), 'integrations', 'opencode-plugin', 'aimake-live-sync.js');
    if (fsSync.existsSync(pluginSource)) {
      const code = await fs.readFile(pluginSource, 'utf8');
      // The previously shipped V1 entry is safe to upgrade in place. Keep users' own hooks intact.
      const legacyHash = '8e2b11cdf4813d5e4f8320e9e6d93323ce8adb86774d5b1aa3b6b0d91fa74321';
      if (await configure(pluginRel, input => input === undefined || input === code ||
          createHash('sha256').update(input).digest('hex') === legacyHash ? code : undefined)) {
        opencodePluginPath = path.join(absWorkspace, pluginRel);
      }
    }
  }
  const jsonFiles = new Set([...hosts].filter(host => host !== 'opencode' && host !== 'codex').map(host => AGENT_SPECS[host].mcpConfigFile));
  for (const file of jsonFiles) await configure(file, input => mergeMcpJson(input, cliPath, false));
  if (hosts.has('codex')) await configure(AGENT_SPECS.codex.mcpConfigFile, input => mergeCodexConfig(input, cliPath));
  return { workspaceDir: absWorkspace, cliPath, writtenConfigs, preservedConfigs, materializedSkills, opencodePluginPath };
}

function shellDoubleQuote(value: string): string {
  return `"${value.replace(/(["\\$`])/g, '\\$1')}"`;
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function escapeAppleScriptString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function findBeginnerRecipe(recipeId?: string): BeginnerTaskRecipe | undefined {
  if (!recipeId) return undefined;
  return ALL_TASK_RECIPES.find((recipe) => recipe.id === recipeId);
}

function formatTerminalLaunchHint(
  spec: AgentHostSpec,
  absWorkspace: string,
  command: string,
  terminal?: TerminalAppId
): string {
  const quotedDir = shellDoubleQuote(absWorkspace);
  if (spec.launchMode === 'gui-app' && spec.macOpenAppName) {
    return `open -a ${shellDoubleQuote(spec.macOpenAppName)} ${quotedDir}`;
  }
  const termId = terminal ?? 'terminal';
  const termSpec = TERMINAL_SPECS[termId] ?? TERMINAL_SPECS.terminal;
  switch (termId) {
    case 'ghostty':
      return `/usr/bin/open -na Ghostty --args --working-directory=${quotedDir} -e /bin/zsh -lc ${shellDoubleQuote(command)}`;
    case 'warp':
      return `open -a Warp ${quotedDir} (then run: ${spec.launchCliCommand})`;
    case 'iterm':
      return `Open iTerm2 at ${absWorkspace} and run: ${spec.launchCliCommand}`;
    case 'cmux':
      return `open -a cmux ${quotedDir} (then run: ${spec.launchCliCommand})`;
    case 'wezterm':
      return `wezterm start --cwd ${quotedDir} -- /bin/zsh -lc ${shellDoubleQuote(command)}`;
    case 'kitty':
      return `open -na kitty --args --directory ${quotedDir} /bin/zsh -lc ${shellDoubleQuote(command)}`;
    default:
      return `Open ${termSpec.displayName} at ${absWorkspace} and run: ${spec.launchCliCommand}`;
  }
}

/**
 * Builds the exact shell command, macOS launch instruction, and bilingual starter prompts
 * tailored to the current workspace's sources/, wiki/, active deck, recipe, and terminal.
 */
export function buildAgentLaunchInfo(
  workspaceDir: string,
  host: AgentHostId,
  options?: LaunchAgentOptions
): AgentLaunchInfo {
  const absWorkspace = path.resolve(workspaceDir);
  const spec = AGENT_SPECS[host];
  const quotedDir = shellDoubleQuote(absWorkspace);
  const command = `cd ${quotedDir} && ${spec.launchCliCommand}`;
  const recipe = findBeginnerRecipe(options?.recipeId);
  const terminal = spec.launchMode === 'terminal-cli' ? options?.terminal : undefined;

  const terminalLaunchHint = formatTerminalLaunchHint(spec, absWorkspace, command, terminal);

  const deckRefZh = options?.activeDeckRel
    ? `当前聚焦作品为 \`${options.activeDeckRel}\``
    : '可基于 `decks/` 中的作品或新建 `.deck.md`';
  const deckRefEn = options?.activeDeckRel
    ? `Current active deck: \`${options.activeDeckRel}\``
    : 'Work with decks in `decks/` or create a new `.deck.md`';

  const customGoal = options?.goal?.trim();
  const goalZh = recipe
    ? customGoal
      ? `${recipe.promptZh} 补充要求：${customGoal}`
      : recipe.promptZh
    : customGoal ||
      '先用 aimake_workspace_status 读取当前工作区，按 aimake-workspace-pilot 的指引查看素材与创作记忆，给我两个带出处的选题。等我选定后再写稿。';

  const goalEn =
    customGoal ||
    (recipe
      ? `Execute recipe "${recipe.id}" (${recipe.recommendedTemplate}): ${recipe.titleZh}`
      : 'Start with aimake-workspace-pilot to scan sources/ and wiki/, write a brief in briefs/, compose and humanize the deck in decks/ for live Aimake stage sync.');

  const workspaceTask = Boolean(customGoal && !recipe && !options?.activeDeckRel);
  let starterPromptZh = `我已进入 Aimake 工作区（${path.basename(absWorkspace)}）。${deckRefZh}。请读取工作区预设 Skill（.agents/skills/）与 AGENTS.md：${goalZh}`;
  if (workspaceTask) starterPromptZh = `工作区：${absWorkspace}。阅读 AGENTS.md，使用本工作区的 Aimake 工具完成以下任务：\n${customGoal}`;
  if (recipe) starterPromptZh = `我已进入 Aimake 创作工作区（${path.basename(absWorkspace)}）。${deckRefZh}。任务目标（${recipe.titleZh}）：${goalZh}`;
  let starterPromptEn = workspaceTask
    ? `Read AGENTS.md and use Aimake in workspace ${absWorkspace} for this task:\n${goalEn}`
    : `I am inside the Aimake workspace (${path.basename(absWorkspace)}). ${deckRefEn}. Follow AGENTS.md and the workspace preset skills: ${goalEn}`;

  if (options?.scope === 'creative' && customGoal) {
    starterPromptZh = [
      `工作区：${absWorkspace}`,
      '阅读 AGENTS.md，查看 sources/ 和 wiki/，从 assets/ 或作品的 assets/ 取用配图，从 raw/video/ 找导入的视频，已生成的粗剪在 exports/video-cuts/。按创作意图选择作品形式，使用当前可用的工具。保留可编辑原件；交回成品路径与用到的来源。',
      '创作者的想法：',
      customGoal,
    ].join('\n');
    starterPromptEn = [
      `Workspace: ${absWorkspace}`,
      'Read AGENTS.md. Check sources/ and wiki/. Find artwork in assets/ or an existing work’s assets/ folder, imported video in raw/video/, and rough cuts in exports/video-cuts/. Choose the form and tools that suit the idea. Preserve editable originals and return the output paths and sources.',
      'Creator’s idea:',
      customGoal,
    ].join('\n');
  }
  const richPromptContext = workspaceTask || options?.scope === 'creative' ? starterPromptZh : [
    `【工作区】${path.basename(absWorkspace)} (${absWorkspace})`,
    deckRefZh,
    `【任务目标】${recipe ? `${recipe.titleZh} (${recipe.recommendedTemplate})` : 'AI 协同创作'}`,
    `【执行指令】${goalZh}`,
    '【创作规范】保留原稿出处，遵循 .deck.md 语法。',
  ].join('\n');

  const escapedPrompt = `'${starterPromptZh.replace(/'/g, `'\\''`)}'`;
  let readyToRunCommand = command;
  switch (host) {
    case 'claude':
      readyToRunCommand = `cd ${quotedDir} && claude -p ${escapedPrompt}`;
      break;
    case 'codex':
      readyToRunCommand = options?.scope === 'video'
        ? `cd ${quotedDir} && codex ${escapedPrompt}`
        : `cd ${quotedDir} && codex exec --skip-git-repo-check ${escapedPrompt}`;
      break;
    case 'agy':
      readyToRunCommand = `cd ${quotedDir} && agy -p ${escapedPrompt}`;
      break;
    case 'codebuddy':
      readyToRunCommand = `cd ${quotedDir} && codebuddy -p ${escapedPrompt}`;
      break;
    case 'opencode':
      readyToRunCommand = `cd ${quotedDir} && opencode run ${escapedPrompt}`;
      break;
    case 'workbuddy':
      readyToRunCommand = `cd ${quotedDir} && workbuddy ${escapedPrompt}`;
      break;
    case 'cursor':
      readyToRunCommand = `cd ${quotedDir} && cursor .`;
      break;
    case 'claude-desktop':
      readyToRunCommand = `open -a "Claude"`;
      break;
  }

  return {
    host,
    hostName: spec.displayName,
    workspaceDir: absWorkspace,
    command,
    readyToRunCommand,
    terminalLaunchHint,
    starterPromptZh,
    starterPromptEn,
    richPromptContext,
    launchMode: spec.launchMode,
    terminal,
    recipeId: recipe?.id,
  };
}

async function copyToMacClipboard(text: string): Promise<boolean> {
  if (process.platform !== 'darwin' || !text) return false;
  return new Promise((resolve) => {
    try {
      const child = spawn('/usr/bin/pbcopy', [], { stdio: ['pipe', 'ignore', 'ignore'] });
      let settled = false;
      const finish = (ok: boolean) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };
      const timer = setTimeout(() => {
        try {
          child.kill();
        } catch {
          // ignore
        }
        finish(false);
      }, 2000);
      child.on('error', () => {
        clearTimeout(timer);
        finish(false);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        finish(code === 0);
      });
      child.stdin.end(text, 'utf8');
    } catch {
      resolve(false);
    }
  });
}

async function resolvePreferredTerminal(
  requested?: TerminalAppId,
  dryRun = false
): Promise<{ terminalId: TerminalAppId; appPath?: string }> {
  const terminals = await detectInstalledTerminals();
  if (requested && TERMINAL_SPECS[requested]) {
    const matched = terminals.find((t) => t.id === requested);
    if (dryRun || matched?.installed) {
      return { terminalId: requested, appPath: matched?.appPath };
    }
  }
  const firstInstalled = terminals.find((t) => t.installed);
  if (firstInstalled) {
    return { terminalId: firstInstalled.id, appPath: firstInstalled.appPath };
  }
  return { terminalId: 'terminal', appPath: '/System/Applications/Utilities/Terminal.app' };
}

async function runTerminalAppleScript(appName: 'Terminal' | 'iTerm', shellCommand: string): Promise<void> {
  const escaped = escapeAppleScriptString(shellCommand);
  const scriptLines =
    appName === 'iTerm'
      ? [
          'tell application "iTerm"',
          'activate',
          `create window with default profile command "${escaped}"`,
          'end tell',
        ]
      : [
          'tell application "Terminal"',
          'activate',
          `do script "${escaped}"`,
          'end tell',
        ];

  const args: string[] = [];
  for (const line of scriptLines) {
    args.push('-e', line);
  }
  await execFileAsync('/usr/bin/osascript', args, { timeout: 5000 });
}

async function launchTerminalSession(
  terminalId: TerminalAppId,
  appPath: string | undefined,
  workspaceDir: string,
  cliCommand: string
): Promise<TerminalAppId> {
  const shellCommand = `cd ${shellSingleQuote(workspaceDir)} && ${cliCommand}`;
  const shellInteractive = `${shellCommand}; exec /bin/zsh -l`;

  try {
    switch (terminalId) {
      case 'terminal':
        await runTerminalAppleScript('Terminal', shellCommand);
        return 'terminal';

      case 'iterm':
        await runTerminalAppleScript('iTerm', shellCommand);
        return 'iterm';

      case 'ghostty': {
        const target = appPath ?? 'Ghostty';
        await execFileAsync(
          '/usr/bin/open',
          [
            '-na',
            target,
            '--args',
            `--working-directory=${workspaceDir}`,
            '-e',
            '/bin/zsh',
            '-lc',
            shellInteractive,
          ],
          { timeout: 5000 }
        );
        return 'ghostty';
      }

      case 'warp': {
        const target = appPath ?? 'Warp';
        await execFileAsync('/usr/bin/open', ['-a', target, workspaceDir], { timeout: 5000 });
        return 'warp';
      }

      case 'cmux': {
        const target = appPath ?? 'cmux';
        await execFileAsync('/usr/bin/open', ['-a', target, workspaceDir], { timeout: 5000 });
        return 'cmux';
      }

      case 'wezterm': {
        const weztermBin = appPath ? path.join(appPath, 'Contents', 'MacOS', 'wezterm') : '';
        if (weztermBin && fsSync.existsSync(weztermBin)) {
          const child = spawn(
            weztermBin,
            ['start', '--cwd', workspaceDir, '--', '/bin/zsh', '-lc', shellInteractive],
            { cwd: workspaceDir, detached: true, stdio: 'ignore' }
          );
          child.unref();
        } else {
          await runTerminalAppleScript('Terminal', shellCommand);
          return 'terminal';
        }
        return 'wezterm';
      }

      case 'kitty': {
        const target = appPath ?? 'kitty';
        await execFileAsync(
          '/usr/bin/open',
          ['-na', target, '--args', '--directory', workspaceDir, '/bin/zsh', '-lc', shellInteractive],
          { timeout: 5000 }
        );
        return 'kitty';
      }
    }
  } catch {
    if (terminalId !== 'terminal') {
      await runTerminalAppleScript('Terminal', shellCommand);
      return 'terminal';
    }
    throw new Error(`Failed to launch ${terminalId} for ${workspaceDir}`);
  }
}

/**
 * Opens the selected AI agent host directly inside workspaceDir on macOS,
 * supporting both beginner-friendly GUI AI apps and multi-terminal CLI sessions,
 * with automatic clipboard prompt copy (skipped on dryRun).
 */
export async function launchAgentInWorkspace(
  workspaceDir: string,
  host: AgentHostId,
  options?: LaunchAgentOptions
): Promise<AgentLaunchResult> {
  const spec = AGENT_SPECS[host];
  const resolvedTerminal =
    spec.launchMode === 'terminal-cli'
      ? await resolvePreferredTerminal(options?.terminal, Boolean(options?.dryRun))
      : undefined;

  const info = buildAgentLaunchInfo(workspaceDir, host, {
    activeDeckRel: options?.activeDeckRel,
    goal: options?.goal,
    recipeId: options?.recipeId,
    terminal: resolvedTerminal?.terminalId,
    scope: options?.scope,
  });

  if (options?.dryRun) {
    const termLabel = resolvedTerminal ? TERMINAL_SPECS[resolvedTerminal.terminalId].displayName : '';
    const message =
      spec.launchMode === 'gui-app'
        ? `演练模式：将直接打开 ${spec.displayName} 窗口定位到工作区并复制创作指令（${info.terminalLaunchHint}）`
        : `演练模式：将在 ${termLabel} 启动 ${spec.displayName}（命令：${info.command}）`;
    return {
      launched: false,
      dryRun: true,
      info,
      launchMode: spec.launchMode,
      terminalUsed: resolvedTerminal?.terminalId,
      copiedPrompt: false,
      message,
    };
  }

  if (process.platform !== 'darwin') {
    return {
      launched: false,
      dryRun: false,
      info,
      launchMode: spec.launchMode,
      terminalUsed: resolvedTerminal?.terminalId,
      copiedPrompt: false,
      message: `请在终端手动执行：${info.command}`,
    };
  }

  const detected = (await detectInstalledAgents()).find(agent => agent.id === host);
  const target = spec.launchMode === 'terminal-cli' ? detected?.binaryPath : detected?.appPath;
  if (!target) {
    throw new Error('未检测到可启动的 ' + spec.displayName + '。可复制任务到已有会话。');
  }
  const copiedPrompt = await copyToMacClipboard(info.starterPromptZh);

  // 1. GUI Desktop AI Apps (WorkBuddy / Antigravity / Cursor / Claude Desktop)
  if (spec.launchMode === 'gui-app' && spec.macOpenAppName) {
    await execFileAsync('/usr/bin/open', ['-a', target, info.workspaceDir], { timeout: 5000 });
    return {
      launched: true,
      dryRun: false,
      info,
      launchMode: 'gui-app',
      copiedPrompt,
      message: copiedPrompt
        ? `已向 ${spec.displayName} 发送打开工作区请求，创作指令已复制到剪贴板，直接 ⌘V 粘贴发送即可`
        : `已向 ${spec.displayName} 发送打开工作区请求`,
    };
  }

  // 2. Terminal CLI AI Agents (OpenCode / Claude Code / Codex)
  const chosenTerminal = resolvedTerminal?.terminalId ?? 'terminal';
  const actualTerminal = await launchTerminalSession(
    chosenTerminal,
    resolvedTerminal?.appPath,
    info.workspaceDir,
    shellSingleQuote(target)
  );
  const actualSpec = TERMINAL_SPECS[actualTerminal];
  const needsManualCli = actualTerminal === 'warp' || actualTerminal === 'cmux';

  const message = needsManualCli
    ? copiedPrompt
      ? `已在 ${actualSpec.displayName} 打开工作区，输入 ${spec.launchCliCommand} 启动后直接 ⌘V 粘贴已复制的创作指令即可`
      : `已在 ${actualSpec.displayName} 打开工作区，请输入 ${spec.launchCliCommand} 启动会话`
    : copiedPrompt
      ? `已向 ${actualSpec.displayName} 发送 ${spec.displayName} 启动命令，创作指令已复制到剪贴板，直接 ⌘V 粘贴发送即可`
      : `已向 ${actualSpec.displayName} 发送 ${spec.displayName} 启动命令`;

  return {
    launched: true,
    dryRun: false,
    info: {
      ...info,
      terminal: actualTerminal,
    },
    launchMode: 'terminal-cli',
    terminalUsed: actualTerminal,
    copiedPrompt,
    message,
  };
}
