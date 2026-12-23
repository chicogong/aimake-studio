import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CORE_BYOA_ONBOARD_SKILLS, onboardWorkspace } from '../src/workspace/onboard.js';

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

describe('aimake onboard (zero-click AI bootstrap)', () => {
  it('initializes an isolated workspace, single-source Claude bridge, core BYOA skills, brands config, and offline preview', async () => {
    const root = await makeTempDir('aimake-onboard-');
    const ws = path.join(root, 'my-creator-hub');

    const res = await onboardWorkspace({
      workspaceDir: ws,
      name: 'Demo Hub',
      locale: 'zh-CN',
    });

    expect(res.workspaceDir).toBe(path.resolve(ws));
    expect(res.presetSkillsSynced).toBeGreaterThanOrEqual(7);
    expect(res.claudeBridgeSymlink).toBe('created');
    expect(res.byoaSkillsInstalled).toEqual([...CORE_BYOA_ONBOARD_SKILLS]);
    expect(res.byoaSkillsVerified).toBe(true);
    expect(res.brandsConfigCreated).toBe(true);
    expect(res.humanGuide).toHaveLength(3);
    expect(res.previewHtmlPath).toBe(path.join(path.resolve(ws), 'exports', 'first-preview.html'));

    const claudeStat = await fs.lstat(path.join(ws, '.claude', 'skills'));
    expect(claudeStat.isSymbolicLink()).toBe(true);
    const linkTarget = await fs.readlink(path.join(ws, '.claude', 'skills'));
    expect(linkTarget).toBe(path.join('..', '.agents', 'skills'));

    const previewHtml = await fs.readFile(res.previewHtmlPath!, 'utf8');
    expect(previewHtml).toContain('<!DOCTYPE html>');
    expect(previewHtml).toContain('window.__AIMAKE_PAYLOAD__');

    const brandsJson = JSON.parse(await fs.readFile(res.brandsConfigPath, 'utf8'));
    expect(brandsJson.creator.name).toBe('Demo Hub');
    expect(brandsJson.socialWorksDir).toContain('social-works');
  });

  it('is idempotent on repeated runs and preserves existing v3-brands.json', async () => {
    const root = await makeTempDir('aimake-onboard-idem-');
    const ws = path.join(root, 'hub');

    const first = await onboardWorkspace({ workspaceDir: ws, name: 'First Name', locale: 'en' });
    expect(first.brandsConfigCreated).toBe(true);
    expect(first.claudeBridgeSymlink).toBe('created');

    const second = await onboardWorkspace({ workspaceDir: ws, name: 'Second Name', locale: 'en' });
    expect(second.brandsConfigCreated).toBe(false);
    expect(second.claudeBridgeSymlink).toBe('existing');
    expect(second.byoaSkillsVerified).toBe(true);

    const brandsJson = JSON.parse(await fs.readFile(second.brandsConfigPath, 'utf8'));
    expect(brandsJson.creator.name).toBe('First Name');
  });

  it('refuses to onboard directly inside the user home directory', async () => {
    await expect(onboardWorkspace({ workspaceDir: os.homedir() })).rejects.toThrow(
      /Refusing to onboard directly inside the user home directory/
    );
  });

  it('exposes CLI v2 JSON envelope via `aimake onboard <dir> --locale en --json`', async () => {
    const root = await makeTempDir('aimake-onboard-cli-');
    const ws = path.join(root, 'cli-hub');
    const cliEntry = path.resolve(process.cwd(), 'dist', 'cli.js');

    const stdout = execFileSync(process.execPath, [cliEntry, 'onboard', ws, '--locale', 'en', '--json'], {
      encoding: 'utf8',
      env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
    });

    const envelope = JSON.parse(stdout);
    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.ok).toBe(true);
    expect(envelope.command).toBe('onboard');
    expect(envelope.data.workspaceDir).toBe(path.resolve(ws));
    expect(envelope.data.byoaSkillsVerified).toBe(true);
    expect(envelope.data.humanGuide).toHaveLength(3);
    const previewStat = await fs.stat(envelope.data.previewHtmlPath);
    expect(previewStat.size).toBeGreaterThan(1000);
  });
});
