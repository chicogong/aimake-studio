import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AIMAKE_CLI_DOMAINS,
  buildCliSchemaPayload,
} from '../src/cli/registry.js';
import { projectFields } from '../src/cli/envelope.js';
import {
  installWorkspaceSkill,
  inspectWorkspaceSkill,
  rollbackWorkspaceSkill,
  verifyWorkspaceSkills,
} from '../src/workspace/byoa-skills.js';
import { findNearestWorkspaceRoot } from '../src/studio/studio-server.js';

const CLI_BIN = path.resolve('dist/cli.js');

function runCli(args: string[]): { stdout: string; stderr: string; exitCode: number } {
  try {
    const stdout = execFileSync(process.execPath, [CLI_BIN, ...args], {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, VITEST: '', VITEST_WORKER_ID: '' },
    });
    return { stdout, stderr: '', exitCode: 0 };
  } catch (err: any) {
    return {
      stdout: String(err.stdout ?? ''),
      stderr: String(err.stderr ?? ''),
      exitCode: typeof err.status === 'number' ? err.status : 1,
    };
  }
}

async function makeTempWs(prefix: string): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

describe('Aimake CLI v2 — 9-domain schema, --fields projection & skill package manager', () => {
  it('exposes all 9 canonical domains and resolves legacy aliases in schema registry', () => {
    expect(AIMAKE_CLI_DOMAINS.length).toBe(9);
    const full = buildCliSchemaPayload();
    expect(full.found).toBe(true);
    expect(full.payload.domainCount).toBe(9);

    const aliasMatch = buildCliSchemaPayload('postiz');
    expect(aliasMatch.found).toBe(true);
    expect(aliasMatch.payload.matchedBy).toBe('legacy_alias');
    expect((aliasMatch.payload.domain as any).domain).toBe('publish');

    const missing = buildCliSchemaPayload('non-existent-domain');
    expect(missing.found).toBe(false);
  });

  it('projects nested and top-level fields cleanly via projectFields', () => {
    const out = projectFields(
      [
        { workId: 'w1', title: 'First', meta: { lang: 'zh' }, secret: 'drop' },
        { workId: 'w2', title: 'Second', meta: { lang: 'en' }, secret: 'drop' },
      ],
      'workId,meta.lang'
    );
    expect(out).toEqual([
      { workId: 'w1', 'meta.lang': 'zh' },
      { workId: 'w2', 'meta.lang': 'en' },
    ]);
  });

  it('supports full skill lifecycle: install -> inspect -> verify -> detect drift -> safe rollback', async () => {
    const ws = await makeTempWs('aimake-skill-lifecycle-');
    try {
      const inst = await installWorkspaceSkill({
        workspaceDir: ws,
        skillId: 'aimake-channel-adapt',
        includeClaudeDir: true,
      });
      expect(inst.ok).toBe(true);
      expect(inst.targets).toContain('.agents/skills/aimake-channel-adapt/SKILL.md');
      expect(inst.targets).toContain('.claude/skills/aimake-channel-adapt/SKILL.md');

      const insp = await inspectWorkspaceSkill(ws, 'aimake-channel-adapt');
      expect(insp.found).toBe(true);
      expect(insp.skill?.installed).toBe(true);
      expect(insp.skillMarkdown).toContain('aimake-channel-adapt');

      const v1 = await verifyWorkspaceSkills(ws);
      expect(v1.ok).toBe(true);
      expect(v1.intactCount).toBe(1);
      expect(v1.driftCount).toBe(0);

      const localSkill = path.join(ws, '.agents/skills/aimake-channel-adapt/SKILL.md');
      await fs.appendFile(localSkill, '\n# Local author edit\n', 'utf8');

      const v2 = await verifyWorkspaceSkills(ws);
      expect(v2.ok).toBe(false);
      expect(v2.driftCount).toBe(1);
      expect(v2.items[0].status).toBe('locally_modified');
      // Regression #166: actualSha256 must report the modified file's hash, not the intact sibling target's hash
      expect(v2.items[0].actualSha256).not.toBe(v2.items[0].lockedSha256);

      const rbBlocked = await rollbackWorkspaceSkill({
        workspaceDir: ws,
        skillId: 'aimake-channel-adapt',
        force: false,
      });
      expect(rbBlocked.ok).toBe(false);
      expect(rbBlocked.code).toBe('LOCALLY_MODIFIED');

      // Regression #166: missing first target must not report the intact sibling's hash
      await fs.unlink(localSkill);
      const vMissing = await verifyWorkspaceSkills(ws);
      expect(vMissing.ok).toBe(false);
      expect(vMissing.items[0].status).toBe('missing_target');
      expect(vMissing.items[0].actualSha256).toBeUndefined();
      await fs.writeFile(localSkill, insp.skillMarkdown, 'utf8');

      const rbForced = await rollbackWorkspaceSkill({
        workspaceDir: ws,
        skillId: 'aimake-channel-adapt',
        force: true,
      });
      expect(rbForced.ok).toBe(true);
      expect(rbForced.removedTargets?.length).toBe(2);

      const v3 = await verifyWorkspaceSkills(ws);
      expect(v3.ok).toBe(true);
      expect(v3.totalChecked).toBe(0);
    } finally {
      await fs.rm(ws, { recursive: true, force: true });
    }
  });

  it('runs built dist/cli.js end-to-end for schema, skill list/install/verify/eval/rollback and work list', async () => {
    const ws = await makeTempWs('aimake-cli-v2-e2e-');
    try {
      const schemaRes = runCli(['schema', '--fields', 'domainCount,cliName', '--json']);
      expect(schemaRes.exitCode).toBe(0);
      const schemaJson = JSON.parse(schemaRes.stdout);
      expect(schemaJson.ok).toBe(true);
      expect(schemaJson.data).toEqual({ domainCount: 9, cliName: 'aimake' });

      const installRes = runCli(['skill', 'install', 'aimake-evidence-brief', '-w', ws, '--json']);
      expect(installRes.exitCode).toBe(0);
      expect(JSON.parse(installRes.stdout).ok).toBe(true);

      const listRes = runCli(['skill', 'list', '-w', ws, '--fields', 'id,installed', '--json']);
      expect(listRes.exitCode).toBe(0);
      const listJson = JSON.parse(listRes.stdout);
      expect(listJson.data.installedCount).toBe(1);
      expect(listJson.data.presetSkills?.totalPresetSkills).toBeGreaterThanOrEqual(7);
      const brief = listJson.data.skills.find((s: any) => s.id === 'aimake-evidence-brief');
      expect(brief).toEqual({ id: 'aimake-evidence-brief', installed: true });

      const verifyRes = runCli(['skill', 'verify', '-w', ws, '--strict', '--json']);
      expect(verifyRes.exitCode).toBe(0);
      expect(JSON.parse(verifyRes.stdout).data.intactCount).toBe(1);

      const evalRes = runCli(['skill', 'eval', '-w', ws, '--json']);
      expect(evalRes.exitCode).toBe(0);
      expect(JSON.parse(evalRes.stdout).data.evalStatus).toBe('not_executed_external_model');

      const newWork = runCli(['work', 'new', '-w', ws, '--kind', 'article', '--title', 'CLI v2 架构验证', '--json']);
      expect(newWork.exitCode).toBe(0);

      const workList = runCli(['work', 'list', '-w', ws, '--kind', 'article', '--fields', 'title,kind', '--json']);
      expect(workList.exitCode).toBe(0);
      const workListJson = JSON.parse(workList.stdout);
      expect(workListJson.command).toBe('work.list');
      expect(workListJson.data.total).toBe(1);
      expect(workListJson.data.works[0]).toEqual({ title: 'CLI v2 架构验证', kind: 'article' });

      const badSchema = runCli(['schema', 'nonexistent', '--json']);
      expect(badSchema.exitCode).toBe(2);
      const badSchemaJson = JSON.parse(badSchema.stdout);
      expect(badSchemaJson.schemaVersion).toBe(1);
      expect(badSchemaJson.ok).toBe(false);
      expect(badSchemaJson.error?.code).toBe('SCHEMA_TARGET_NOT_FOUND');

      const badSkill = runCli(['skill', 'inspect', 'no-such-skill', '-w', ws, '--json']);
      expect(badSkill.exitCode).toBe(4);
      const badSkillJson = JSON.parse(badSkill.stdout);
      expect(badSkillJson.schemaVersion).toBe(1);
      expect(badSkillJson.ok).toBe(false);
      expect(badSkillJson.error?.code).toBe('SKILL_NOT_FOUND');

      const badEval = runCli(['skill', 'eval', 'unexpected-arg', '-w', ws, '--json']);
      expect(badEval.exitCode).toBe(2);
      expect(badEval.stderr).toBe('');
      const badEvalJson = JSON.parse(badEval.stdout);
      expect(badEvalJson.schemaVersion).toBe(1);
      expect(badEvalJson.ok).toBe(false);
      expect(badEvalJson.error?.code).toBe('INVALID_ARGUMENTS');

      // Regression #165: global --json placed BEFORE a CLI v2 subcommand must still emit Envelope v1
      const preFlagSkill = runCli(['--json', 'skill', 'inspect']);
      expect(preFlagSkill.exitCode).toBe(2);
      const preFlagJson = JSON.parse(preFlagSkill.stdout);
      expect(preFlagJson.schemaVersion).toBe(1);
      expect(preFlagJson.ok).toBe(false);
      expect(preFlagJson.command).toBe('skill.inspect');
      expect(preFlagJson.error?.code).toBe('INVALID_ARGUMENTS');

      const rbRes = runCli(['skill', 'rollback', 'aimake-evidence-brief', '-w', ws, '--json']);
      expect(rbRes.exitCode).toBe(0);
      expect(JSON.parse(rbRes.stdout).ok).toBe(true);
    } finally {
      await fs.rm(ws, { recursive: true, force: true });
    }
  });

  it('auto-detects nearest .aimake/workspace.json root from nested decks/ path', async () => {
    const ws = await makeTempWs('aimake-ws-root-detect-');
    try {
      const decksDir = path.join(ws, 'decks');
      await fs.mkdir(path.join(ws, '.aimake'), { recursive: true });
      await fs.mkdir(decksDir, { recursive: true });
      await fs.writeFile(path.join(ws, '.aimake', 'workspace.json'), '{"schemaVersion":"2.0"}\n', 'utf8');
      expect(findNearestWorkspaceRoot(decksDir)).toBe(path.resolve(ws));
      expect(findNearestWorkspaceRoot(ws)).toBe(path.resolve(ws));
    } finally {
      await fs.rm(ws, { recursive: true, force: true });
    }
  });
});
