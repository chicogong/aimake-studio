import path from 'node:path';
import type { Command } from 'commander';
import {
  createIsolatedSkillEvalPacket,
  inspectWorkspaceSkill,
  installWorkspaceSkill,
  listWorkspaceSkillsCatalog,
  rollbackWorkspaceSkill,
  verifyWorkspaceSkills,
} from '../workspace/byoa-skills.js';
import { inspectWorkspaceSkills as inspectWorkspacePresetSkills } from '../workspace/preset-skills.js';
import {
  CLI_EXIT_CODES,
  emitCliEnvelope,
  errEnvelope,
  okEnvelope,
  projectFields,
  type CliEnvelopeHelpers,
} from './envelope.js';

export function registerSkillCommands(
  program: Command,
  helpers: CliEnvelopeHelpers
): Command {
  const skillCmd = program
    .command('skill')
    .description('Manage workspace-scoped Aimake skills (list, inspect, install, verify, eval, rollback)');

  skillCmd
    .command('list')
    .description('List authored BYOA skills, installation/lock status, and audited external candidates')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--fields <fields>', 'Comma-separated fields to project on each skill item')
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(async (opts: { workspace: string; fields?: string; json?: boolean }) => {
      const ws = path.resolve(opts.workspace);
      const [catalog, presetInspection] = await Promise.all([
        listWorkspaceSkillsCatalog(ws),
        inspectWorkspacePresetSkills(ws).catch(() => null),
      ]);
      const skillsOut = opts.fields ? projectFields(catalog.skills, opts.fields) : catalog.skills;
      const presetSkillsSummary = presetInspection
        ? {
            presetVersion: presetInspection.presetVersion,
            totalPresetSkills: presetInspection.totalPresetSkills,
            allSynced: presetInspection.allSynced,
            skills: presetInspection.skills.map((s) => ({
              name: s.name,
              status: s.status,
              hasSymlink: s.hasSymlink,
            })),
          }
        : null;
      const payload = {
        workspaceDir: ws,
        lockfilePath: catalog.lockfilePath,
        installedCount: catalog.skills.filter((s) => s.installed).length,
        totalSkills: catalog.skills.length,
        skills: skillsOut,
        ...(presetSkillsSummary ? { presetSkills: presetSkillsSummary } : {}),
        creatorActions: catalog.actions,
        externalCandidates: catalog.externalCandidates,
      };
      const lines = [
        `Aimake Skills (${payload.installedCount}/${payload.totalSkills} 已安装到工作区 · ${catalog.lockfilePath}):`,
        ...catalog.skills.map(
          (s) =>
            `  • ${s.id.padEnd(26)} [${s.installed ? (s.locallyModified ? '已安装·本地已改' : '已安装') : '未安装'}] ${s.title}`
        ),
        ...(presetSkillsSummary
          ? [
              '',
              `工作区预设技能 (Workspace Presets · v${presetSkillsSummary.presetVersion} · ${presetSkillsSummary.skills.filter((s) => s.status !== 'missing').length}/${presetSkillsSummary.totalPresetSkills} 已就绪):`,
              ...presetSkillsSummary.skills.map(
                (s) => `  • ${s.name.padEnd(26)} [${s.status}]`
              ),
            ]
          : []),
      ];
      emitCliEnvelope(
        okEnvelope(payload, {
          command: 'skill.list',
          next: ['skill inspect <skillId>', 'skill install <skillId>', 'skill verify'],
        }),
        opts.json,
        lines.join('\n'),
        helpers
      );
    });

  skillCmd
    .command('inspect <skillId>')
    .description('Inspect metadata, permissions, SHA-256 digest, and SKILL.md content of a skill')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(async (skillId: string, opts: { workspace: string; json?: boolean }) => {
      const ws = path.resolve(opts.workspace);
      const res = await inspectWorkspaceSkill(ws, skillId);
      if (!res.found || !res.skill) {
        emitCliEnvelope(
          errEnvelope(
            'SKILL_NOT_FOUND',
            `Skill "${skillId}" not found in Aimake catalog.`,
            CLI_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
            { command: 'skill.inspect', next: ['skill list --json'] }
          ),
          opts.json,
          '',
          helpers
        );
        return;
      }
      const summary = [
        `${res.skill.id} — ${res.skill.title} (v${res.skill.version})`,
        `  状态: ${res.skill.installed ? '已安装' : '未安装'} · 联网: ${res.skill.network ? '需要' : '离线'} · 权限: ${res.skill.permissions.join(', ')}`,
        `  SHA-256: ${res.skill.candidateSha256}`,
      ].join('\n');
      emitCliEnvelope(
        okEnvelope(
          {
            skill: res.skill,
            skillMarkdown: res.skillMarkdown,
          },
          {
            command: 'skill.inspect',
            next: res.skill.installed ? ['skill verify', `skill rollback ${skillId}`] : [`skill install ${skillId}`],
          }
        ),
        opts.json,
        summary,
        helpers
      );
    });

  skillCmd
    .command('install <skillId>')
    .description('Install a skill into the current workspace (.agents/skills & .claude/skills) and update skills.lock.json')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--claude', 'Also mirror into .claude/skills/<id>/SKILL.md', true)
    .option('--no-claude', 'Install only into .agents/skills/<id>/SKILL.md')
    .option('--force', 'Overwrite locally modified workspace skill file', false)
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(
      async (
        skillId: string,
        opts: { workspace: string; claude?: boolean; force?: boolean; json?: boolean }
      ) => {
        const ws = path.resolve(opts.workspace);
        const res = await installWorkspaceSkill({
          workspaceDir: ws,
          skillId,
          includeClaudeDir: opts.claude !== false,
          overwriteLocalChanges: Boolean(opts.force),
        });
        if (!res.ok) {
          const code = res.code === 'SKILL_NOT_FOUND' ? 'SKILL_NOT_FOUND' : 'SKILL_LOCALLY_MODIFIED';
          emitCliEnvelope(
            errEnvelope(code, res.message, CLI_EXIT_CODES.VERSION_OR_LOCK_CONFLICT, {
              command: 'skill.install',
              next: code === 'SKILL_LOCALLY_MODIFIED' ? [`skill install ${skillId} --force`] : ['skill list'],
            }),
            opts.json,
            '',
            helpers
          );
          return;
        }
        emitCliEnvelope(
          okEnvelope(
            {
              skillId,
              targets: res.targets ?? [],
              lockEntry: res.lockEntry,
            },
            {
              command: 'skill.install',
              next: ['skill verify --json'],
            }
          ),
          opts.json,
          res.message,
          helpers
        );
      }
    );

  skillCmd
    .command('verify')
    .description('Verify installed workspace skills against .aimake/skills.lock.json SHA-256 digests')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--strict', 'Exit with non-zero conflict code when drift or local edits are detected', false)
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(async (opts: { workspace: string; strict?: boolean; json?: boolean }) => {
      const ws = path.resolve(opts.workspace);
      const report = await verifyWorkspaceSkills(ws);
      if (!report.ok && opts.strict) {
        emitCliEnvelope(
          errEnvelope(
            'SKILL_LOCK_DRIFT',
            `检测到 ${report.driftCount} 项 Skill 锁文件漂移或本地改动。`,
            CLI_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
            { command: 'skill.verify', details: report }
          ),
          opts.json,
          '',
          helpers
        );
        return;
      }
      const summary = report.totalChecked === 0
        ? '当前工作区尚未安装任何 BYOA Skill（.aimake/skills.lock.json 为空）。'
        : `Skill 校验完成: ${report.intactCount}/${report.totalChecked} 一致，${report.driftCount} 项漂移。`;
      emitCliEnvelope(
        okEnvelope(report, {
          command: 'skill.verify',
          warnings: report.driftCount > 0 ? [`检测到 ${report.driftCount} 项漂移，可检查 detail 或重新安装。`] : [],
          next: report.totalChecked === 0 ? ['skill list'] : [],
        }),
        opts.json,
        summary,
        helpers
      );
    });

  skillCmd
    .command('eval')
    .description('Generate an isolated offline blind-evaluation packet and rubric for skill comparison')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(async (opts: { workspace: string; json?: boolean }) => {
      const ws = path.resolve(opts.workspace);
      const packet = await createIsolatedSkillEvalPacket(ws);
      emitCliEnvelope(
        okEnvelope(packet, {
          command: 'skill.eval',
          next: ['skill list --json'],
        }),
        opts.json,
        `已生成离线盲评夹具包: ${packet.evalDir} (${packet.evalStatus})`,
        helpers
      );
    });

  skillCmd
    .command('rollback <skillId>')
    .description('Remove a workspace-installed skill and update .aimake/skills.lock.json safely')
    .option('-w, --workspace <dir>', 'Workspace root directory', '.')
    .option('--force', 'Force removal even if the local SKILL.md was modified', false)
    .option('--json', 'Emit machine-readable JSON envelope')
    .action(async (skillId: string, opts: { workspace: string; force?: boolean; json?: boolean }) => {
      const ws = path.resolve(opts.workspace);
      const res = await rollbackWorkspaceSkill({
        workspaceDir: ws,
        skillId,
        force: Boolean(opts.force),
      });
      if (!res.ok) {
        emitCliEnvelope(
          errEnvelope(
            res.code || 'SKILL_ROLLBACK_FAILED',
            res.message,
            CLI_EXIT_CODES.VERSION_OR_LOCK_CONFLICT,
            {
              command: 'skill.rollback',
              next: res.code === 'LOCALLY_MODIFIED' ? [`skill rollback ${skillId} --force`] : ['skill list'],
            }
          ),
          opts.json,
          '',
          helpers
        );
        return;
      }
      emitCliEnvelope(
        okEnvelope(
          {
            skillId,
            removedTargets: res.removedTargets ?? [],
            lockfilePath: res.lockfilePath,
          },
          {
            command: 'skill.rollback',
            next: ['skill verify --json'],
          }
        ),
        opts.json,
        res.message,
        helpers
      );
    });

  return skillCmd;
}
