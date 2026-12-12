import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getAimakeBinDir,
  repairExportDependencies,
  resolveWorkingFfmpegBinary,
} from '../src/renderer/exporter-media.js';
import { buildStudioShellHtml } from '../src/studio/studio-ui.js';

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Export dependency self-healing & Co-Pilot resilience (#53, #56, #44)', () => {
  it('prefers managed ~/.aimake/bin/ffmpeg when executable is present', async () => {
    const fakeHome = await makeTempDir('aimake-home-');
    const binDir = getAimakeBinDir(fakeHome);
    expect(binDir).toBe(path.join(fakeHome, '.aimake', 'bin'));

    await fs.mkdir(binDir, { recursive: true });
    const fakeFfmpeg = path.join(binDir, 'ffmpeg');
    await fs.writeFile(fakeFfmpeg, '#!/bin/sh\necho "ffmpeg version 7.0-aimake-test"\n', 'utf8');
    await fs.chmod(fakeFfmpeg, 0o755);

    const resolved = await resolveWorkingFfmpegBinary({ homeDir: fakeHome });
    expect(resolved).toBe(fakeFfmpeg);

    const repair = await repairExportDependencies('ffmpeg', { homeDir: fakeHome });
    expect(repair.ok).toBe(true);
    expect(repair.ffmpeg?.ready).toBe(true);
    expect(repair.ffmpeg?.skipped).toBe(true);
    expect(repair.ffmpeg?.binaryPath).toBe(fakeFfmpeg);
  });

  it('skips broken managed ~/.aimake/bin/ffmpeg binary and falls back safely', async () => {
    const fakeHome = await makeTempDir('aimake-home-broken-');
    const binDir = getAimakeBinDir(fakeHome);
    await fs.mkdir(binDir, { recursive: true });
    const brokenFfmpeg = path.join(binDir, 'ffmpeg');
    await fs.writeFile(brokenFfmpeg, '#!/bin/sh\nexit 1\n', 'utf8');
    await fs.chmod(brokenFfmpeg, 0o755);

    const resolved = await resolveWorkingFfmpegBinary({ homeDir: fakeHome }).catch(() => null);
    expect(resolved).not.toBe(brokenFfmpeg);
  });

  it('exposes repair controls, 45s Co-Pilot timeout/cancel, draft persistence, and intake-to-deck fix in Studio UI', () => {
    const html = buildStudioShellHtml();
    // #53 Delivery drawer repair bar
    expect(html).toContain('id="export-doctor-repair-bar"');
    expect(html).toContain('id="btn-export-repair"');
    expect(html).toContain('/api/export/repair');
    // #56 Co-Pilot 45s timeout, cancel button, and localStorage prompt draft persistence
    expect(html).toContain('const CHAT_TIMEOUT_MS = 45000');
    expect(html).toContain('btn-chat-cancel');
    expect(html).toContain('aimake-chat-draft:');
    // #44 Intake one-click deck response handling
    expect(html).toContain('res.rel || res.deckPath');
  });

  it('wires /api/export/repair in studio server and --fix in CLI doctor command', async () => {
    const [serverSrc, cliSrc] = await Promise.all([
      fs.readFile(path.resolve('src/studio/studio-server.ts'), 'utf8'),
      fs.readFile(path.resolve('src/cli.ts'), 'utf8'),
    ]);
    expect(serverSrc).toContain("url.pathname === '/api/export/repair'");
    expect(serverSrc).toContain('canAutoRepair');
    expect(cliSrc).toContain("'--fix'");
    expect(cliSrc).toContain('repairExportDependencies');
  });
});
