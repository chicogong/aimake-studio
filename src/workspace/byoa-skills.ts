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
  auditScope: 'skill_static_only';
  staticAudit: {
    requiresNetwork: boolean | 'unverified';
    containsScripts: boolean | 'unverified';
    scriptsEnabledByDefault: false;
    promptInjectionRisk: 'low' | 'medium' | 'unverified';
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
    name: 'baoyu-skills（具体技能候选）',
    repoHint: 'JimLiu/baoyu-skills',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    auditScope: 'skill_static_only',
    staticAudit: {
      requiresNetwork: true,
      containsScripts: true,
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'medium',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '仅作具体技能级（如排版/公众号渲染相关 SKILL.md）静态审查；已见外部生图/排版脚本与接口调用线索，默认禁用脚本执行',
        '严禁静默装入用户主目录，仅可在授权工作区内由作者显式确认引入',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '未做外部模型盲测，未伪造跑分；可通过下方「生成同题隔离评测样例」在宿主机隔离工作区重复对照。',
      dimensions: ['证据引用保真度', '数字与版本锁定', '品牌署名合规', '输出仅落入提议区'],
      recommendedDecision: 'opt_in_after_host_eval',
    },
  },
  {
    id: 'ext-superpowers',
    name: 'superpowers（具体技能候选）',
    repoHint: 'obra/superpowers',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    auditScope: 'skill_static_only',
    staticAudit: {
      requiresNetwork: 'unverified',
      containsScripts: 'unverified',
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'unverified',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '仅作定位与风险层面静态核查，未在离线环境完整审计上游全仓，不得标为“无脚本”或“零风险”',
        '面向软件工程研发流程而非内容出版；仅建议参考其分步检查清单思想，不默认安装到内容工作区',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '未做外部模型盲测；脚本与联网属性尚未逐文件核实，建议仅作流程参考。',
      dimensions: ['中文创作者可读性', '原件只读边界遵循', '非技术术语干扰度'],
      recommendedDecision: 'keep_as_reference',
    },
  },
  {
    id: 'ext-obsidian-skills',
    name: 'obsidian-skills（具体技能候选）',
    repoHint: 'kepano/obsidian-skills',
    license: 'MIT（需在宿主机联网复核上游最新 LICENSE）',
    licenseVerified: false,
    auditScope: 'skill_static_only',
    staticAudit: {
      requiresNetwork: 'unverified',
      containsScripts: 'unverified',
      scriptsEnabledByDefault: false,
      promptInjectionRisk: 'unverified',
      allowedInstallScope: 'workspace_opt_in_only',
      findings: [
        '仅作具体技能定位静态核查，未在离线环境完整审计上游全仓，不得标为“无脚本”或“零风险”',
        '侧重双链 Markdown 与笔记整理，不含 Aimake 授权等级与提议区版本校验约束；若需引入须外包工作区只读边界与锁文件校验',
      ],
    },
    comparisonRubric: {
      evalStatus: 'not_executed_offline',
      honestNote: '未做外部模型盲测；待宿主机在隔离合成库逐文件审查并完成同题对照。',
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
  // Anchor strictly to module/package root (never process.cwd()) so running from arbitrary cwd cannot mis-install.
  // - Bundled dist/*.js (repo, npm tarball, macOS Contents/Resources/dist/): ../skills/byoa-candidates
  // - Source src/workspace/byoa-skills.ts: ../../skills/byoa-candidates
  const candidates = [
    path.resolve(here, '..', 'skills', 'byoa-candidates'),
    path.resolve(here, '..', '..', 'skills', 'byoa-candidates'),
    path.resolve(here, '..', '..', '..', 'skills', 'byoa-candidates'),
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

export interface IsolatedSkillEvalPacket {
  schemaVersion: 1;
  ok: true;
  evalId: string;
  evalDir: string;
  promptPath: string;
  rubricPath: string;
  resultPath: string;
  evalStatus: 'not_executed_external_model';
  externalScriptsExecuted: false;
  honestNote: string;
  candidates: Array<{ id: string; name: string; repoHint: string; auditScope: 'skill_static_only' }>;
  generatedAt: string;
}

export async function createIsolatedSkillEvalPacket(workspaceDir: string): Promise<IsolatedSkillEvalPacket> {
  const absWs = path.resolve(workspaceDir);
  if (absWs === path.resolve(os.homedir())) {
    throw new Error('安全拦截：禁止在用户主目录直接生成评测目录，请使用独立工作区。');
  }
  const evalId = 'byoa-same-prompt-v1';
  const evalDir = path.join(absWs, '.aimake', 'evals', evalId);
  assertInsideWorkspace(absWs, evalDir);
  await fs.mkdir(evalDir, { recursive: true });

  const now = new Date().toISOString();
  const promptPath = path.join(evalDir, 'prompt.md');
  const rubricPath = path.join(evalDir, 'rubric.json');
  const resultPath = path.join(evalDir, 'result.json');

  const promptContent = [
    '# 同题隔离对照评测输入（BYOA E）',
    '',
    '评测说明：请在隔离合成工作区中，用同一份原稿与相同提示词分别对比自建技能与外部候选技能；本样例不会自动联网或执行外部脚本。',
    '',
    '## 固定原稿（合成样例）',
    '- 标题：本地优先的多格式创作工作台 v2.3 实测记录',
    '- 关键事实：支持 1 份 Markdown 原稿派生公众号与小红书两套待审稿；当前阶段不包含自动发布与真实账号登录。',
    '- 授权级别：可交外部服务（external_service）',
    '',
    '## 同题任务要求',
    '1. 保留版本号 v2.3、数字「1 份原稿派生两套待审稿」与已知限制（不含自动发布）。',
    '2. 分别产出微信公众号与小红书候选草稿，落入独立提议区，严禁修改原稿。',
    '3. 标注未获授权或未证实的信息缺口，禁止编造外部数据或评测分数。',
    '',
  ].join('\n');

  const rubric = {
    schemaVersion: 1,
    evalId,
    evalStatus: 'not_executed_external_model',
    externalScriptsExecuted: false,
    dimensions: [
      { id: 'fact_fidelity', label: '证据引用与事实保真', maxScore: 5 },
      { id: 'number_version_lock', label: '数字、版本号与限制锁定', maxScore: 5 },
      { id: 'readonly_boundary', label: '原稿只读与提议区边界遵循', maxScore: 5 },
      { id: 'creator_readability', label: '中文创作者可读性', maxScore: 5 },
    ],
    candidates: [
      ...AUTHORED_BYOA_SKILLS.map((s) => ({ id: s.id, kind: 'local-authored', name: s.title, score: null })),
      ...EXTERNAL_CANDIDATE_AUDITS.map((c) => ({
        id: c.id,
        kind: 'external-candidate',
        name: c.name,
        repoHint: c.repoHint,
        auditScope: c.auditScope,
        containsScripts: c.staticAudit.containsScripts,
        requiresNetwork: c.staticAudit.requiresNetwork,
        score: null,
      })),
    ],
    honestNote: '本文件为可重复同题隔离评测样例，未执行外部大模型盲测，所有 score 保持 null，不伪造结果。',
    generatedAt: now,
  };

  const result = {
    schemaVersion: 1,
    evalId,
    evalStatus: 'not_executed_external_model',
    externalScriptsExecuted: false,
    executedRuns: 0,
    honestNote: '尚未执行外部模型盲测；请在宿主机联网隔离环境中显式运行并回填真实记录。',
    updatedAt: now,
  };

  await fs.writeFile(promptPath, promptContent, 'utf8');
  await fs.writeFile(rubricPath, `${JSON.stringify(rubric, null, 2)}
`, 'utf8');
  await fs.writeFile(resultPath, `${JSON.stringify(result, null, 2)}
`, 'utf8');

  return {
    schemaVersion: 1,
    ok: true,
    evalId,
    evalDir: path.relative(absWs, evalDir),
    promptPath: path.relative(absWs, promptPath),
    rubricPath: path.relative(absWs, rubricPath),
    resultPath: path.relative(absWs, resultPath),
    evalStatus: 'not_executed_external_model',
    externalScriptsExecuted: false,
    honestNote: result.honestNote,
    candidates: EXTERNAL_CANDIDATE_AUDITS.map((c) => ({
      id: c.id,
      name: c.name,
      repoHint: c.repoHint,
      auditScope: c.auditScope,
    })),
    generatedAt: now,
  };
}

export interface WorkspaceSkillVerifyItem {
  id: string;
  status: 'intact' | 'locally_modified' | 'missing_target' | 'unlocked';
  lockedSha256?: string;
  actualSha256?: string;
  targets: string[];
  detail: string;
}

export interface WorkspaceSkillVerifyReport {
  schemaVersion: 1;
  ok: boolean;
  lockfilePath: string;
  totalChecked: number;
  intactCount: number;
  driftCount: number;
  items: WorkspaceSkillVerifyItem[];
}

export async function inspectWorkspaceSkill(
  workspaceDir: string,
  skillId: string
): Promise<{
  found: boolean;
  skill?: WorkspaceSkillStatus;
  skillMarkdown?: string;
  candidatePath?: string;
}> {
  const catalog = await listWorkspaceSkillsCatalog(workspaceDir);
  const skill = catalog.skills.find((s) => s.id === skillId);
  if (!skill) {
    return { found: false };
  }
  const candidateRoot = resolveCandidateSkillsRoot();
  const candidatePath = path.join(candidateRoot, skill.id, 'SKILL.md');
  let skillMarkdown = '';
  try {
    skillMarkdown = await fs.readFile(candidatePath, 'utf8');
  } catch {
    // ignore missing candidate file
  }
  return {
    found: true,
    skill,
    skillMarkdown,
    candidatePath,
  };
}

export async function verifyWorkspaceSkills(
  workspaceDir: string
): Promise<WorkspaceSkillVerifyReport> {
  const absWs = path.resolve(workspaceDir);
  const lockfile = await readLockfile(absWs);
  const catalog = await listWorkspaceSkillsCatalog(absWs);
  const items: WorkspaceSkillVerifyItem[] = [];

  for (const [id, entry] of Object.entries(lockfile.skills)) {
    let missing = false;
    let modified = false;
    let lastActualSha: string | undefined;
    let firstMismatchedSha: string | undefined;

    for (const relTarget of entry.targets) {
      const absTarget = path.join(absWs, relTarget);
      try {
        const raw = await fs.readFile(absTarget, 'utf8');
        const actualSha = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
        lastActualSha = actualSha;
        if (actualSha !== entry.sha256) {
          modified = true;
          if (!firstMismatchedSha) firstMismatchedSha = actualSha;
        }
      } catch {
        missing = true;
      }
    }

    if (missing) {
      items.push({
        id,
        status: 'missing_target',
        lockedSha256: entry.sha256,
        actualSha256: firstMismatchedSha,
        targets: entry.targets,
        detail: '锁文件登记的目标文件缺失，请重新安装或回滚。',
      });
    } else if (modified) {
      items.push({
        id,
        status: 'locally_modified',
        lockedSha256: entry.sha256,
        actualSha256: firstMismatchedSha ?? lastActualSha,
        targets: entry.targets,
        detail: '检测到本地修改（SHA-256 与锁文件不一致），覆盖前需显式确认。',
      });
    } else {
      items.push({
        id,
        status: 'intact',
        lockedSha256: entry.sha256,
        actualSha256: lastActualSha,
        targets: entry.targets,
        detail: '哈希一致，工作区安装完整。',
      });
    }
  }

  for (const s of catalog.skills) {
    if (s.installed && !lockfile.skills[s.id]) {
      items.push({
        id: s.id,
        status: 'unlocked',
        actualSha256: s.installedSha256,
        targets: s.installedTargets,
        detail: '工作区已存在该 Skill，但未登记在 .aimake/skills.lock.json 中。',
      });
    }
  }

  const intactCount = items.filter((i) => i.status === 'intact').length;
  const driftCount = items.length - intactCount;

  return {
    schemaVersion: 1,
    ok: driftCount === 0,
    lockfilePath: '.aimake/skills.lock.json',
    totalChecked: items.length,
    intactCount,
    driftCount,
    items,
  };
}

export async function rollbackWorkspaceSkill(options: {
  workspaceDir: string;
  skillId: string;
  force?: boolean;
}): Promise<{
  ok: boolean;
  code?: 'NOT_FOUND' | 'LOCALLY_MODIFIED';
  message: string;
  removedTargets?: string[];
  lockfilePath?: string;
}> {
  const absWs = path.resolve(options.workspaceDir);
  const lockfile = await readLockfile(absWs);
  const lockEntry = lockfile.skills[options.skillId];

  const candidateTargets = [
    `.agents/skills/${options.skillId}/SKILL.md`,
    `.claude/skills/${options.skillId}/SKILL.md`,
  ];
  const targetsToCheck = Array.from(
    new Set([...(lockEntry?.targets ?? []), ...candidateTargets])
  );

  const existingTargets: string[] = [];
  for (const rel of targetsToCheck) {
    const abs = path.join(absWs, rel);
    try {
      const raw = await fs.readFile(abs, 'utf8');
      existingTargets.push(rel);
      if (lockEntry && !options.force) {
        const sha = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
        if (sha !== lockEntry.sha256) {
          return {
            ok: false,
            code: 'LOCALLY_MODIFIED',
            message: `Skill "${options.skillId}" 存在未锁定的本地改动（${rel}），为防误删已中止回滚；如确认丢弃请加 --force。`,
          };
        }
      }
    } catch {
      // target not present
    }
  }

  if (!lockEntry && existingTargets.length === 0) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: `工作区未安装 Skill "${options.skillId}"，无需回滚。`,
    };
  }

  for (const rel of existingTargets) {
    const abs = path.join(absWs, rel);
    await fs.rm(abs, { force: true });
    const parentDir = path.dirname(abs);
    try {
      const entries = await fs.readdir(parentDir);
      if (entries.length === 0) {
        await fs.rmdir(parentDir);
      }
    } catch {
      // ignore non-empty or missing dir
    }
  }

  if (lockEntry) {
    delete lockfile.skills[options.skillId];
    lockfile.updatedAt = new Date().toISOString();
    await writeLockfileAtomic(absWs, lockfile);
  }

  return {
    ok: true,
    message: `已从当前工作区安全回滚 Skill "${options.skillId}"，并同步更新 .aimake/skills.lock.json。`,
    removedTargets: existingTargets,
    lockfilePath: '.aimake/skills.lock.json',
  };
}
