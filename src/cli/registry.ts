import type { Command } from 'commander';
import {
  CLI_EXIT_CODES,
  CLI_SCHEMA_VERSION,
  emitCliEnvelope,
  errEnvelope,
  okEnvelope,
  projectFields,
  type CliEnvelopeHelpers,
  type CliPermissionLevel,
} from './envelope.js';

export interface CliCommandSpec {
  command: string;
  summary: string;
  permission: CliPermissionLevel;
  supportsJson: boolean;
  supportsDryRun?: boolean;
  supportsFields?: boolean;
  legacyAliases?: string[];
  next?: string[];
}

export interface CliDomainSpec {
  domain: string;
  title: string;
  description: string;
  legacyTopLevelCommands: string[];
  commands: CliCommandSpec[];
}

/**
 * Canonical 9-domain CLI contract for Aimake Studio.
 * Serves as the single machine-readable catalog for `aimake schema` and external AI agents.
 */
export const AIMAKE_CLI_DOMAINS: CliDomainSpec[] = [
  {
    domain: 'workspace',
    title: '工作区与诊断',
    description: '初始化工作区、检查状态、环境诊断与引导配置。',
    legacyTopLevelCommands: ['init', 'status', 'doctor', 'wizard'],
    commands: [
      { command: 'onboard [dir]', summary: 'AI 零点击一键初始化：建工作区、单源软链、装核心 Skill 并产出离线首稿预览', permission: 'write-local', supportsJson: true, legacyAliases: ['setup'], next: ['studio --workspace <dir>', 'intake <file-or-url>'] },
      { command: 'workspace init <dir>', summary: '初始化本地 Aimake 工作区', permission: 'write-local', supportsJson: true },
      { command: 'workspace status [dir]', summary: '查看工作区结构与作品概览', permission: 'read', supportsJson: true },
      { command: 'workspace skills <dir>', summary: '列出工作区可用与已装技能（兼容入口，推荐 aimake skill）', permission: 'read', supportsJson: true },
      { command: 'workspace agents <dir>', summary: '检测本机可用外部 AI 助手宿主', permission: 'read', supportsJson: true },
      { command: 'doctor', summary: '检测 Node、渲染依赖与环境健康状态', permission: 'read', supportsJson: true },
    ],
  },
  {
    domain: 'source',
    title: '资料源与知识库',
    description: '只读挂载本地目录与 Git 仓、知识检索、证据简报与本地 Wiki。',
    legacyTopLevelCommands: ['intake', 'distill', 'wiki', 'knowledge', 'brief'],
    commands: [
      { command: 'source scan <dir>', summary: '只读预演扫描目录，发现作品、冲突与权限边界', permission: 'read', supportsJson: true, supportsDryRun: true, next: ['source.attach'] },
      { command: 'source attach <dir>', summary: '以只读权限挂载目录为工作区资料源', permission: 'write-local', supportsJson: true, next: ['knowledge.search', 'work.list'] },
      { command: 'knowledge search <query>', summary: '按品牌/项目/权限边界检索带行号出处的知识片段', permission: 'read', supportsJson: true, next: ['brief.pack'] },
      { command: 'brief pack <workId>', summary: '为指定作品打包最小获准证据与缺口清单', permission: 'read', supportsJson: true, supportsDryRun: true, next: ['job.handoff'] },
    ],
  },
  {
    domain: 'work',
    title: '作品与编译渲染',
    description: '管理原稿作品、列表筛选、查看详情、图文/PPTX/视频渲染与模板混编。',
    legacyTopLevelCommands: ['create', 'deck', 'render', 'persona', 'templates', 'market', 'remix'],
    commands: [
      { command: 'work list', summary: '列出工作区作品，支持状态/类型筛选与 --fields 字段裁剪', permission: 'read', supportsJson: true, supportsFields: true, next: ['work.inspect', 'job.handoff'] },
      { command: 'work new', summary: '新建作品原稿并写入持久化清单', permission: 'write-local', supportsJson: true, next: ['work.inspect'] },
      { command: 'work inspect <workId>', summary: '查看作品原稿、派生版本、来源与修订历史', permission: 'read', supportsJson: true, next: ['brief.pack', 'job.handoff'] },
      { command: 'render <deckPath>', summary: '将 .deck.md 编译为 HTML / PPTX / 公众号 / 朗读视频', permission: 'write-local', supportsJson: true },
      { command: 'deck lint <deckPath>', summary: '检查图文/演示文稿版面密度与引用完整性', permission: 'read', supportsJson: true },
    ],
  },
  {
    domain: 'edition',
    title: '多端版本与审稿',
    description: '对比原稿与渠道候选版本差异，逐项审阅接受或退回。',
    legacyTopLevelCommands: [],
    commands: [
      { command: 'edition diff <editionId>', summary: '对比派生版本与基准原稿修订的差异', permission: 'read', supportsJson: true, next: ['edition.accept'] },
      { command: 'edition accept <editionId>', summary: '校验基准版本哈希后接受待审候选稿', permission: 'write-local', supportsJson: true, next: ['release.plan'] },
    ],
  },
  {
    domain: 'publish',
    title: '排期、交接与回执',
    description: '生成发布排期预演、本地交付包、CUA/Postiz 交接与人工回执登记。',
    legacyTopLevelCommands: ['release', 'channel', 'postiz', 'cua', 'receipt', 'share'],
    commands: [
      { command: 'release plan <editionId>', summary: '预演发布计划并检查账号、时区与审核状态', permission: 'read', supportsJson: true, supportsDryRun: true },
      { command: 'publish <file>', summary: '生成多平台本地发布交付包', permission: 'write-local', supportsJson: true },
      { command: 'cua prompt <workId>', summary: '生成经审核的浏览器人工交接提示词', permission: 'read', supportsJson: true },
      { command: 'receipt record <workId>', summary: '登记已核实的外部发布回执与链接', permission: 'write-local', supportsJson: true },
      { command: 'channel wechat-draft <file>', summary: '创建微信公众号草稿（需显式授权凭据）', permission: 'external-side-effect', supportsJson: true },
    ],
  },
  {
    domain: 'analytics',
    title: '数据复盘与写作经验',
    description: '导入多窗口数据、同类基线对比、沉淀待确认写作经验并回流选题。',
    legacyTopLevelCommands: ['metrics', 'insights', 'review', 'lesson'],
    commands: [
      { command: 'analytics import <file>', summary: '导入平台导出 CSV/JSON 数据并自动去重', permission: 'write-local', supportsJson: true },
      { command: 'review cohort', summary: '按渠道与时间窗汇总同类基线与表现差异', permission: 'read', supportsJson: true, next: ['lesson.propose'] },
      { command: 'lesson propose', summary: '从复盘样本提炼带证据与反例的待确认经验卡', permission: 'write-local', supportsJson: true },
      { command: 'analytics report', summary: '输出创作者数据复盘报告', permission: 'read', supportsJson: true },
    ],
  },
  {
    domain: 'job',
    title: 'BYOA 任务交接与恢复',
    description: '统一任务包状态机：打包交接、外部助手心跳、断线续跑与结果核实。',
    legacyTopLevelCommands: [],
    commands: [
      { command: 'job handoff <workId>', summary: '按指定 Skill 与权限边界创建 BYOA 交接任务包', permission: 'write-local', supportsJson: true, next: ['job.heartbeat', 'job.resume'] },
      { command: 'job heartbeat <jobId>', summary: '外部执行器上报心跳，将任务推进为 running', permission: 'write-local', supportsJson: true },
      { command: 'job resume <jobId>', summary: '校验租约、原稿版本与产物哈希后安全续跑', permission: 'write-local', supportsJson: true },
      { command: 'job adapt <jobId>', summary: '将外部产出封装为待审渠道版本提案', permission: 'write-local', supportsJson: true, next: ['edition.diff'] },
      { command: 'job resolve <jobId>', summary: '人工核实 unknown_outcome 状态后解除阻塞', permission: 'write-local', supportsJson: true },
    ],
  },
  {
    domain: 'skill',
    title: 'Skill 技能包管理',
    description: '工作区隔离安装、SHA-256 锁文件校验、离线盲评包与安全回滚。',
    legacyTopLevelCommands: [],
    commands: [
      { command: 'skill list', summary: '列出全部内置与候选 Skill、安装态、锁状态及外部审计项', permission: 'read', supportsJson: true, supportsFields: true, next: ['skill.inspect', 'skill.install'] },
      { command: 'skill inspect <skillId>', summary: '查看单个 Skill 权限、SHA-256 摘要与 SKILL.md 内容', permission: 'read', supportsJson: true, next: ['skill.install'] },
      { command: 'skill install <skillId>', summary: '按需安装到当前工作区并原子更新 .aimake/skills.lock.json', permission: 'write-local', supportsJson: true, next: ['skill.verify'] },
      { command: 'skill verify', summary: '核对工作区已装 Skill 与锁文件哈希是否漂移或被改写', permission: 'read', supportsJson: true },
      { command: 'skill eval', summary: '生成离线盲评夹具与打分维度包', permission: 'write-local', supportsJson: true },
      { command: 'skill rollback <skillId>', summary: '从当前工作区安全卸载 Skill 并同步更新锁文件', permission: 'write-local', supportsJson: true },
    ],
  },
  {
    domain: 'studio',
    title: '工作台、静态站与协议服务',
    description: '启动本地 Studio 工作台、桌面端、静态展示站以及 MCP/ACP 协议桥接。',
    legacyTopLevelCommands: ['desktop', 'site', 'mcp', 'acp', 'watch'],
    commands: [
      { command: 'studio [deckPath]', summary: '启动本地 127.0.0.1 Aimake Studio 工作台', permission: 'read', supportsJson: false },
      { command: 'mcp', summary: '启动标准 MCP Server 供 Claude / Codex / Gemini 接入', permission: 'read', supportsJson: false },
      { command: 'acp', summary: '启动 ACP Bridge 协议服务', permission: 'read', supportsJson: false },
      { command: 'schema [target]', summary: '输出 CLI 9 大资源域、契约、权限与退出码自描述 Schema', permission: 'read', supportsJson: true, supportsFields: true },
    ],
  },
];

export function buildCliSchemaPayload(target?: string): {
  found: boolean;
  payload: Record<string, unknown>;
} {
  const exitCodes = {
    SUCCESS: CLI_EXIT_CODES.SUCCESS,
    GENERAL_ERROR: CLI_EXIT_CODES.GENERAL_ERROR,
    INVALID_ARGUMENTS: CLI_EXIT_CODES.INVALID_ARGUMENTS,
    PERMISSION_DENIED: CLI_EXIT_CODES.PERMISSION_DENIED,
    NOT_FOUND_OR_CONFLICT: CLI_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
    RETRYABLE_ERROR: CLI_EXIT_CODES.RETRYABLE_ERROR,
    UNKNOWN_OUTCOME: CLI_EXIT_CODES.UNKNOWN_OUTCOME,
  };

  if (!target || !target.trim()) {
    return {
      found: true,
      payload: {
        schemaVersion: CLI_SCHEMA_VERSION,
        cliName: 'aimake',
        domainCount: AIMAKE_CLI_DOMAINS.length,
        exitCodes,
        envelopeContract: {
          fields: ['schemaVersion', 'ok', 'exitCode', 'command', 'data', 'warnings', 'next', 'error'],
          globalConventions: ['--json', '--workspace / -w', '--dry-run', '--fields'],
        },
        domains: AIMAKE_CLI_DOMAINS,
      },
    };
  }

  const q = target.trim().toLowerCase();
  const byDomain = AIMAKE_CLI_DOMAINS.find(
    (d) =>
      d.domain === q ||
      d.legacyTopLevelCommands.some((alias) => alias.toLowerCase() === q)
  );
  if (byDomain) {
    return {
      found: true,
      payload: {
        schemaVersion: CLI_SCHEMA_VERSION,
        matchedBy: byDomain.domain === q ? 'domain' : 'legacy_alias',
        exitCodes,
        domain: byDomain,
      },
    };
  }

  for (const d of AIMAKE_CLI_DOMAINS) {
    const cmd = d.commands.find(
      (c) =>
        c.command.toLowerCase() === q ||
        c.command.toLowerCase().startsWith(`${q} `)
    );
    if (cmd) {
      return {
        found: true,
        payload: {
          schemaVersion: CLI_SCHEMA_VERSION,
          matchedBy: 'command',
          domain: d.domain,
          exitCodes,
          command: cmd,
        },
      };
    }
  }

  return {
    found: false,
    payload: {
      availableDomains: AIMAKE_CLI_DOMAINS.map((d) => d.domain),
    },
  };
}

export function registerSchemaCommand(
  program: Command,
  helpers: CliEnvelopeHelpers
): void {
  program
    .command('schema [target]')
    .description('Emit machine-readable CLI contract for the 9 canonical domains (or a specific domain/command)')
    .option('--fields <fields>', 'Comma-separated fields to project in JSON output')
    .option('--json', 'Emit machine-readable JSON envelope')
    .action((target: string | undefined, opts: { fields?: string; json?: boolean }) => {
      const res = buildCliSchemaPayload(target);
      if (!res.found) {
        emitCliEnvelope(
          errEnvelope(
            'SCHEMA_TARGET_NOT_FOUND',
            `Unknown schema target "${target}". Available domains: ${AIMAKE_CLI_DOMAINS.map((d) => d.domain).join(', ')}`,
            CLI_EXIT_CODES.INVALID_ARGUMENTS,
            { command: 'schema', details: res.payload }
          ),
          opts.json,
          '',
          helpers
        );
        return;
      }

      const data = opts.fields ? projectFields(res.payload, opts.fields) : res.payload;
      const summary = target
        ? `Aimake CLI Schema (${target}): 已定位契约定义，可加 --json 查看完整机器可读结构。`
        : [
            `Aimake CLI v2 — ${AIMAKE_CLI_DOMAINS.length} 大资源域契约 (schemaVersion=${CLI_SCHEMA_VERSION}):`,
            ...AIMAKE_CLI_DOMAINS.map(
              (d) => `  • ${d.domain.padEnd(10)} ${d.title} (${d.commands.length} 核心子命令)`
            ),
            '提示: 运行 `aimake schema <domain> --json` 获取单域完整参数与权限定义。',
          ].join('\n');

      emitCliEnvelope(
        okEnvelope(data, {
          command: 'schema',
          next: target ? [] : ['schema <domain> --json', 'skill list --json', 'work list --json'],
        }),
        opts.json,
        summary,
        helpers
      );
    });
}
