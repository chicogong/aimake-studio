import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const version = '2.10.1';
const sha256 = '1a856d2a9edb8e628de88121d7be04cf0e2167f8641650b78fca00b14244cf27';
const archive = 'Sparkle-' + version + '.tar.xz';
const source = 'https://github.com/sparkle-project/Sparkle/releases/download/' + version + '/' + archive;

// Builders and appcast generation share the identical, checksum-pinned upstream SDK.
export async function ensureSparkle() {
  const cache = path.join(os.homedir(), 'Library', 'Caches', 'cc.aimake.build', 'Sparkle');
  const sdk = path.join(cache, version + '-' + sha256.slice(0, 12));
  try {
    await fs.access(path.join(sdk, 'bin', 'generate_appcast'));
    return sdk;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await fs.mkdir(cache, { recursive: true });
  const tmp = await fs.mkdtemp(path.join(cache, '.fetch-'));
  try {
    const tarball = path.join(tmp, archive);
    execFileSync('/usr/bin/curl', ['--fail', '--silent', '--show-error', '--location', '--retry', '3', '--max-time', '180', '--proto', '=https', '--proto-redir', '=https', source, '-o', tarball], { stdio: ['ignore', 'ignore', 'inherit'] });
    if (createHash('sha256').update(await fs.readFile(tarball)).digest('hex') !== sha256) {
      throw new Error('Sparkle ' + version + ' SDK checksum mismatch.');
    }
    const extracted = path.join(tmp, 'sdk');
    await fs.mkdir(extracted);
    execFileSync('/usr/bin/tar', ['-xf', tarball, '-C', extracted, 'Sparkle.framework', 'bin', 'LICENSE']);
    try {
      await fs.rename(extracted, sdk);
    } catch (error) {
      if (!['EEXIST', 'ENOTEMPTY'].includes(error.code)) throw error;
      await fs.access(path.join(sdk, 'bin', 'generate_appcast'));
    }
    return sdk;
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(await ensureSparkle());
}
