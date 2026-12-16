import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

// The Node.js release SHASUMS256.txt pins the redistributable, including its license.
const version = '22.23.5';
const sha256 = {
  arm64: 'e7131995759b61a0170b646010d2ad35a5d37b4cb0d471f3e8317eac6f742f3d',
  x64: 'c53383238206b9ae4db23c5d8a63645e2e753bec8ab51a49cc81939aa64e9422',
};

async function matches(file, digest) {
  try {
    return createHash('sha256').update(await fs.readFile(file)).digest('hex') === digest;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export async function bundleMacNode(contentsDir) {
  const digest = sha256[process.arch];
  if (!digest) throw new Error('Unsupported macOS architecture: ' + process.arch);
  const name = 'node-v' + version + '-darwin-' + process.arch;
  const cache = path.join(os.tmpdir(), 'aimake-node-distributions');
  await fs.mkdir(cache, { recursive: true });
  const archive = path.join(cache, name + '.tar.gz');
  const stage = await fs.mkdtemp(path.join(cache, 'build-'));
  try {
    if (!await matches(archive, digest)) {
      const download = path.join(stage, 'node.tar.gz');
      execFileSync('/usr/bin/curl', ['--fail', '--location', '--silent', '--show-error', '--retry', '3',
        '--max-time', '180', '--output', download, 'https://nodejs.org/dist/v' + version + '/' + name + '.tar.gz']);
      if (!await matches(download, digest)) throw new Error('Node.js distribution checksum mismatch');
      await fs.rename(download, archive);
    }
    execFileSync('/usr/bin/tar', ['-xzf', archive, '-C', stage, name + '/bin/node', name + '/LICENSE']);
    const node = path.join(contentsDir, 'MacOS/node');
    await fs.copyFile(path.join(stage, name, 'bin/node'), node);
    await fs.chmod(node, 0o755);
    await fs.copyFile(path.join(stage, name, 'LICENSE'), path.join(contentsDir, 'Resources/Node-LICENSE.txt'));
    if (execFileSync(node, ['--version'], { encoding: 'utf8' }).trim() !== 'v' + version) {
      throw new Error('Bundled Node.js failed its version check');
    }
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}
