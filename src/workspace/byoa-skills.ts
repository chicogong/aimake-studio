import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface ByoaSkillMetadata {
  id: string;
  creatorAction: string;
  title: string;
  summary: string;
  version: string;
  source: 'local-authored';
  license: string;
  network: boolean;
  permissions: string[];
  defaultOutput: 'proposal';
  capabilityNote?: string;
}

export interface ByoaSkillLockEntry {
  id: string;
  version: string;
  source: string;
  sha256: string;
  license: string;
  network: boolean;
  permissions: string[];
  defaultOutput: string;
  installedAt: string;
  targets: string[];
}

export interface ByoaSkillsLockfile {
  schemaVersion: 1;
  updatedAt: string;
  skills: Record<string, ByoaSkillLockEntry>;
}

export interface ExternalSkillCandidateAudit {
  id: string;
  name: string;
  repoHint: string;
  license: string;
  licenseVerified: boolean;
  staticAudit: {
    requiresNetwork: boolean;
    containsScripts: boolean;
    scriptsEnabledByDefault: false;
    promptInjectionRisk: 'low' | 'medium';
    allowedInstallScope: 'workspace_opt_in_only';
    findings: string[];
  };
  comparisonRubric: {
    evalStatus: 'not_executed_offline';
    honestNote: string;
    dimensions: string[];
    recommendedDecision: 'keep_as_reference' | 'opt_in_after_host_eval';
  };
}

export interface WorkspaceSkillStatus extends ByoaSkillMetadata {
  candidateAvailable: boolean;
  candidateSha256: string;
  installed: boolean;
  installedSha256?: string;
  locallyModified: boolean;
  installedTargets: string[];
}

export interface CreatorActionItem {
  actionId: string;
  label: string;
  description: string;
  skillId: string;
  stageBoundary?: string;
}

export const CREATOR_ACTIONS_CATALOG: CreatorActionItem[] = [
  {
    actionId: 'organize-sources',
    label: '整理来源',
    description: '只从获准来源提取带出处的证据简报，冲突或缺失会先提醒。',
    skillId: 'aimake-evidence-brief',
  },
  {
    actionId: 'draft-outline',
    label: '拟提纲',
    description: '按书籍目录或文章主线梳理章节衔接与核心论点，不改动原件。',
    skillId: 'aimake-book-continuity',
  },
  {
    actionId: 'brand-rewrite',
    label: '按品牌改写',
    description: '生成公众号等渠道待审稿，锁定数字、版本号、日期与已知限制。',
    skillId: 'aimake-channel-adapt',
  },
  {
    actionId: 'split-six-pages',
    label: '拆成六页',
    description: '将长文按创作者节奏拆成 6 页图文卡片提议，保留出处与边界。',
    skillId: 'aimake-channel-adapt',
  },
  {
    actionId: 'cross-review',
    label: '对照审校',
    description: '核对事实、品牌署名、禁用词与未证实断言，输出逐条审校清单。',
    skillId: 'aimake-editorial-review',
  },
  {
    actionId: 'prepare-delivery',
    label: '准备交付',
    description: '基于版本发布记录整理本地发布故事与交付包（远端自动直发归属阶段 F）。',
    skillId: 'aimake-release-story',
    stageBoundary: '当前仅生成本地交付包与预演计划，不执行外部平台自动投稿（阶段 F）。',
  },
  {
    actionId: 'review-retro',
    label: '复盘',
    description: '基于本地台账沉淀待确认写作经验卡，低样本不推导流量结论（远端拉取归属阶段 G）。',
    skillId: 'aimake-lesson-review',
    stageBoundary: '当前仅基于本地台账统计，远端平台实时数据同步归属阶段 G。',
  },
];

export const AUTHORED_BYOA_SKILLS: ByoaSkillMetadata[] = [
  {
    id: 'aimake-evidence-brief',
    creatorAction: '整理来源',
    title: '证据简报',
    summary: '从授权范围内检索一手证据，区分可用事实、内部背景与待核实缺口。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
  },
  {
    id: 'aimake-channel-adapt',
    creatorAction: '按品牌改写 / 拆成六页',
    title: '多渠道改编',
    summary: '将原稿改编为公众号、小红书六页等渠道待审稿，锁定关键数字与限制。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
  },
  {
    id: 'aimake-book-continuity',
    creatorAction: '拟提纲',
    title: '长书连贯性校验',
    summary: '检查多章节书稿的术语一致性、前后呼应与章节过渡，仅输出提议。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
  },
  {
    id: 'aimake-release-story',
    creatorAction: '准备交付',
    title: '版本发布故事',
    summary: '结合真实提交与变更说明整理版本发布叙事，严禁虚构未实现功能。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
    capabilityNote: '仅生成本地待审发布故事与预演计划；真实定时发布归属阶段 F。',
  },
  {
    id: 'aimake-editorial-review',
    creatorAction: '对照审校',
    title: '编辑部对照审校',
    summary: '逐段检查证据出处、品牌署名与夸大表述，生成可撤销的修改建议。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
  },
  {
    id: 'aimake-lesson-review',
    creatorAction: '复盘',
    title: '复盘经验提炼',
    summary: '根据本地台账样本沉淀待确认（proposed）写作规则，不自动改写默认提示。',
    version: '0.1.0',
    source: 'local-authored',
    license: 'MIT (Aimake workspace authored)',
    network: false,
    permissions: ['workspace:read', 'proposal:write'],
    defaultOutput: 'proposal',
    capabilityNote: '仅处理本地台账样本；远端平台数据拉取归属阶段 G。',
  },
];

export const EXTERNAL_CANDIDATE_AUDITS: ExternalSkillCandidateAudit[] = [
  {
    id: 'ext-baoyu-skills',
    name: 'baoyu-skills（外部候选）',
    repoHint: 'JimLiu/baoyu-skills',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    staticAudit: {
      requiresNetwork: true,
      containsScripts: true,
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'medium',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '包含外部生图/排版脚本与远端接口调用，默认禁用脚本执行',
        '严禁静默装入用户主目录，仅可在授权工作区内由作者显式确认引入',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '离线受限环境未运行外部模型对照评测，未伪造分数；需在宿主机隔离工作区实测后决定是否按需引入。',
      dimensions: ['证据引用保真度', '数字与版本锁定', '品牌署名合规', '输出仅落入提议区'],
      recommendedDecision: 'opt_in_after_host_eval',
    },
  },
  {
    id: 'ext-superpowers',
    name: 'superpowers（外部候选）',
    repoHint: 'obra/superpowers',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    staticAudit: {
      requiresNetwork: false,
      containsScripts: false,
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'low',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '面向软件工程研发流程而非内容出版，直接套用会引入开发术语干扰创作者体验',
        '仅建议借鉴其分步检查清单思想，不默认安装到内容工作区',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '离线受限环境未运行外部对照评测；按领域匹配度建议仅作流程参考。',
      dimensions: ['中文创作者可读性', '原件只读边界遵循', '非技术术语干扰度'],
      recommendedDecision: 'keep_as_reference',
    },
  },
  {
    id: 'ext-obsidian-skills',
    name: 'obsidian-skills（外部候选）',
    repoHint: 'kepano/obsidian-skills',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    staticAudit: {
      requiresNetwork: false,
      containsScripts: false,
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'low',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '擅长双链 Markdown 与笔记整理，但不含 Aimake 授权等级（accessTier）与提议区版本校验约束',
        '若需引入，必须外包工作区只读边界与锁文件校验',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '离线受限环境未运行外部对照评测；待宿主机在隔离合成库对比长书笔记整理效果。',
      dimensions: ['Markdown 结构保真', '只读原件零修改', '双语与引用保留'],
      recommendedDecision: 'opt_in_after_host_eval',
    },
  },
];

function sha256Text(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export function resolveCandidateSkillsRoot(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, '..', '..', 'skills', 'byoa-candidates'),
    path.resolve(here, '..', '..', '..', 'skills', 'byoa-candidates'),
    path.resolve(process.cwd(), 'skills', 'byoa-candidates'),
  ];
  for (const dir of candidates) {
    if (fsSync.existsSync(dir)) return dir;
  }
  return candidates[0];
}

function lockfilePathForWorkspace(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'skills.lock.json');
}

async function readLockfile(workspaceDir: string): Promise<ByoaSkillsLockfile> {
  const lockPath = lockfilePathForWorkspace(workspaceDir);
  try {
    const raw = await fs.readFile(lockPath, 'utf8');
    const parsed = JSON.parse(raw) as ByoaSkillsLockfile;
    if (parsed && parsed.schemaVersion === 1 && parsed.skills && typeof parsed.skills === 'object') {
      return parsed;
    }
  } catch {
    // fresh lockfile
  }
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    skills: {},
  };
}

async function writeLockfileAtomic(workspaceDir: string, lockfile: ByoaSkillsLockfile): Promise<void> {
  const lockPath = lockfilePathForWorkspace(workspaceDir);
  await fs.mkdir(path.dirname(lockPath), { recursive: true });
  const tmp = `${lockPath}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(lockfile, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, lockPath);
}

function assertInsideWorkspace(workspaceDir: string, targetPath: string): void {
  const absWs = path.resolve(workspaceDir);
  const absTarget = path.resolve(targetPath);
  const homeDir = path.resolve(os.homedir());
  if (absWs === homeDir) {
    throw new Error('安全拦截：禁止将用户主目录直接作为技能安装目标，请在具体工作区内按需安装。');
  }
  if (absTarget !== absWs && !absTarget.startsWith(absWs + path.sep)) {
    throw new Error(`安全拦截：技能目标路径 ${targetPath} 超出工作区边界。`);
  }
}

export async function listWorkspaceSkillsCatalog(workspaceDir: string): Promise<{
  schemaVersion: 1;
  ok: true;
  workspaceDir: string;
  lockfilePath: string;
  actions: CreatorActionItem[];
  skills: WorkspaceSkillStatus[];
  externalCandidates: ExternalSkillCandidateAudit[];
}> {
  const absWs = path.resolve(workspaceDir);
  const candidateRoot = resolveCandidateSkillsRoot();
  const lockfile = await readLockfile(absWs);
  const skills: WorkspaceSkillStatus[] = [];

  for (const meta of AUTHORED_BYOA_SKILLS) {
    const candPath = path.join(candidateRoot, meta.id, 'SKILL.md');
    let candidateAvailable = false;
    let candidateSha256 = '';
    if (fsSync.existsSync(candPath)) {
      const content = await fs.readFile(candPath, 'utf8');
      candidateAvailable = true;
      candidateSha256 = sha256Text(content);
    }

    const agentsTarget = path.join(absWs, '.agents', 'skills', meta.id, 'SKILL.md');
    const claudeTarget = path.join(absWs, '.claude', 'skills', meta.id, 'SKILL.md');
    const installedTargets: string[] = [];
    let installedSha256: string | undefined;
    if (fsSync.existsSync(agentsTarget)) {
      installedTargets.push(`.agents/skills/${meta.id}/SKILL.md`);
      installedSha256 = sha256Text(await fs.readFile(agentsTarget, 'utf8'));
    }
    if (fsSync.existsSync(claudeTarget)) {
      installedTargets.push(`.claude/skills/${meta.id}/SKILL.md`);
      if (!installedSha256) {
        installedSha256 = sha256Text(await fs.readFile(claudeTarget, 'utf8'));
      }
    }

    const lockEntry = lockfile.skills[meta.id];
    const installed = installedTargets.length > 0;
    const locallyModified = Boolean(
      installed && lockEntry && installedSha256 && installedSha256 !== lockEntry.sha256
    );

    skills.push({
      ...meta,
      candidateAvailable,
      candidateSha256,
      installed,
      installedSha256,
      locallyModified,
      installedTargets,
    });
  }

  return {
    schemaVersion: 1,
    ok: true,
    workspaceDir: absWs,
    lockfilePath: '.aimake/skills.lock.json',
    actions: CREATOR_ACTIONS_CATALOG,
    skills,
    externalCandidates: EXTERNAL_CANDIDATE_AUDITS,
  };
}

export async function installWorkspaceSkill(options: {
  workspaceDir: string;
  skillId: string;
  includeClaudeDir?: boolean;
  overwriteLocalChanges?: boolean;
}): Promise<{
  schemaVersion: 1;
  ok: boolean;
  httpStatus: number;
  code?: string;
  message: string;
  lockEntry?: ByoaSkillLockEntry;
  targets?: string[];
}> {
  const absWs = path.resolve(options.workspaceDir);
  if (absWs === path.resolve(os.homedir())) {
    return {
      schemaVersion: 1,
      ok: false,
      httpStatus: 403,
      code: 'HOME_INSTALL_FORBIDDEN',
      message: '安全拦截：禁止将用户主目录直接作为技能安装目标，请在具体工作区内按需安装。',
    };
  }
  const meta = AUTHORED_BYOA_SKILLS.find((s) => s.id === options.skillId);
  if (!meta) {
    return {
      schemaVersion: 1,
      ok: false,
      httpStatus: 404,
      code: 'SKILL_NOT_FOUND',
      message: `未找到自建候选技能 ${options.skillId}`,
    };
  }

  const candPath = path.join(resolveCandidateSkillsRoot(), meta.id, 'SKILL.md');
  if (!fsSync.existsSync(candPath)) {
    return {
      schemaVersion: 1,
      ok: false,
      httpStatus: 404,
      code: 'CANDIDATE_FILE_MISSING',
      message: `候选技能文件不存在：skills/byoa-candidates/${meta.id}/SKILL.md`,
    };
  }

  const content = await fs.readFile(candPath, 'utf8');
  const digest = sha256Text(content);
  const lockfile = await readLockfile(absWs);
  const existingLock = lockfile.skills[meta.id];

  const targetPaths = [path.join(absWs, '.agents', 'skills', meta.id, 'SKILL.md')];
  if (options.includeClaudeDir) {
    targetPaths.push(path.join(absWs, '.claude', 'skills', meta.id, 'SKILL.md'));
  }

  for (const targetPath of targetPaths) {
    assertInsideWorkspace(absWs, targetPath);
    if (fsSync.existsSync(targetPath)) {
      const currentSha = sha256Text(await fs.readFile(targetPath, 'utf8'));
      const lockedSha = existingLock?.sha256;
      const isLocallyEdited = lockedSha ? currentSha !== lockedSha : currentSha !== digest;
      if (isLocallyEdited && !options.overwriteLocalChanges) {
        return {
          schemaVersion: 1,
          ok: false,
          httpStatus: 409,
          code: 'LOCAL_MODIFICATION_PROTECTED',
          message: `检测到工作区内的 ${meta.id} 已被手动修改，已阻止静默覆盖；如需覆盖请显式确认 overwriteLocalChanges。`,
        };
      }
    }
  }

  const relTargets: string[] = [];
  for (const targetPath of targetPaths) {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, content, 'utf8');
    relTargets.push(path.relative(absWs, targetPath).split(path.sep).join('/'));
  }

  const now = new Date().toISOString();
  const lockEntry: ByoaSkillLockEntry = {
    id: meta.id,
    version: meta.version,
    source: meta.source,
    sha256: digest,
    license: meta.license,
    network: meta.network,
    permissions: meta.permissions,
    defaultOutput: meta.defaultOutput,
    installedAt: now,
    targets: relTargets,
  };
  lockfile.skills[meta.id] = lockEntry;
  lockfile.updatedAt = now;
  await writeLockfileAtomic(absWs, lockfile);

  return {
    schemaVersion: 1,
    ok: true,
    httpStatus: 200,
    message: `已将「${meta.title}」按需安装到当前工作区（已记录 .aimake/skills.lock.json，未改动全局目录）。`,
    lockEntry,
    targets: relTargets,
  };
}
