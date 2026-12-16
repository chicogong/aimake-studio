#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { releaseSigningIdentity, signMacArtifact } from './build-macos-app.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function notaryCredentials() {
  const profile = process.env.AIMAKE_MACOS_NOTARY_PROFILE;
  if (!profile) throw new Error('A release DMG requires AIMAKE_MACOS_NOTARY_PROFILE from notarytool store-credentials.');
  const keychain = process.env.AIMAKE_MACOS_KEYCHAIN;
  return ['--keychain-profile', profile, ...(keychain ? ['--keychain', keychain] : [])];
}

function notarize(file, credentials) {
  let output;
  let submitFailed = false;
  try {
    output = execFileSync('/usr/bin/xcrun', ['notarytool', 'submit', file, ...credentials, '--wait',
      '--timeout', '60m', '--output-format', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  } catch (error) {
    if (!error.stdout?.trim()) throw error;
    submitFailed = true;
    output = error.stdout;
  }
  const result = JSON.parse(output);
  if (submitFailed || result.status !== 'Accepted' || !result.id) {
    throw new Error('Apple notarization ' + (result.status || 'incomplete') + ' for ' + path.basename(file) +
      ' (submission ' + (result.id || 'unknown') + '). Use xcrun notarytool log with this ID and your keychain profile.');
  }
  console.log('Apple accepted ' + path.basename(file) + ' (submission ' + result.id + ').');
}

function staple(target) {
  execFileSync('/usr/bin/xcrun', ['stapler', 'staple', target], { stdio: 'inherit' });
  execFileSync('/usr/bin/xcrun', ['stapler', 'validate', target], { stdio: 'inherit' });
}

function archiveApp(appPath, zipFile) {
  execFileSync('/usr/bin/ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', appPath, zipFile]);
}

async function verifyInstalledApp(appPath, workspace, release) {
  const resources = path.join(appPath, 'Contents', 'Resources');
  const cli = path.join(resources, 'dist', 'cli.js');
  for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
    const original = await fs.readFile(path.join(repoRoot, file));
    if (!(await fs.readFile(path.join(resources, file))).equals(original)) {
      throw new Error('Installer license file differs from the source: ' + file);
    }
  }
  const localModules = path.join(await fs.realpath(resources), 'node_modules') + path.sep;
  const playwright = createRequire(cli).resolve('playwright/package.json');
  const playwrightCore = createRequire(playwright).resolve('playwright-core/package.json');
  for (const dependency of [playwright, playwrightCore]) {
    if (!(await fs.realpath(dependency)).startsWith(localModules)) {
      throw new Error('The installed app must resolve Playwright from its own bundle.');
    }
  }

  await fs.mkdir(workspace);
  const displayTitle = 'Aimake installer verification';
  const deck = path.join(workspace, 'installer-check.deck.md');
  const output = path.join(workspace, 'installer-check.html');
  await fs.writeFile(
    deck,
    [
      '---',
      'title: Installer check',
      'template: xhs-swiss-grid',
      '---',
      '',
      '# ' + displayTitle,
      '',
      '- Rendered with the packaged CLI.',
      '',
    ].join('\n'),
    'utf8'
  );

  const testHome = path.join(workspace, 'home');
  await fs.mkdir(testHome);
  const env = { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: testHome, XDG_CONFIG_HOME: path.join(testHome, '.config') };
  const opts = { cwd: workspace, env, encoding: 'utf8', timeout: 20_000 };
  const node = path.join(appPath, 'Contents/MacOS/node');
  const manifest = JSON.parse(await fs.readFile(path.join(appPath, 'Contents/Resources/package.json'), 'utf8'));
  if (execFileSync(node, [cli, '--version'], opts).trim() !== manifest.version) {
    throw new Error('Installed CLI and application versions differ.');
  }
  execFileSync(node, [cli, 'render', deck, '-f', 'html', '-o', output], opts);
  if (!(await fs.readFile(output, 'utf8')).includes(displayTitle)) {
    throw new Error('The installed CLI did not render the verification deck.');
  }
  const agentDir = path.join(workspace, 'creator');
  execFileSync(node, [cli, 'workspace', 'agents', agentDir, '--configure', '--json'], opts);
  const config = JSON.parse(await fs.readFile(path.join(agentDir, 'opencode.json'), 'utf8'));
  const command = config.mcp.servers.aimake.command;
  if (await fs.realpath(command[0]) !== await fs.realpath(node) || await fs.realpath(command[1]) !== await fs.realpath(cli) || command[2] !== 'mcp') {
    throw new Error('OpenCode must use the CLI from the installed app.');
  }
  const pluginFile = path.join(agentDir, '.opencode', 'plugins', 'aimake-live-sync.js');
  const { default: plugin } = await import(pathToFileURL(pluginFile).href);
  let hookName;
  let disposed = false;
  const cleanup = await plugin.setup({
    location: { directory: agentDir },
    tool: { hook(name) { hookName = name; return { dispose() { disposed = true; } }; } },
  });
  cleanup();
  if (plugin.id !== 'aimake.live-sync' || hookName !== 'execute.after' || !disposed) {
    throw new Error('The installed app did not materialize a working OpenCode v2 hook.');
  }
  execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]);
  if (release) {
    execFileSync('/usr/bin/xcrun', ['stapler', 'validate', appPath], { stdio: 'inherit' });
    execFileSync('/usr/sbin/spctl', ['--assess', '--type', 'execute', '--verbose=2', appPath], { stdio: 'inherit' });
    execFileSync('/usr/bin/syspolicy_check', ['distribution', appPath], { stdio: 'inherit' });
  }
  process.stdout.write(`Verified ${path.basename(appPath)}: bundled renderer, OpenCode v2 hook and package-local MCP command.\n`);
}

async function verifyInstallers(dmgFile, zipFile, appName, release) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-installer-check-'));
  const mount = path.join(temp, 'mount');
  const expanded = path.join(temp, 'zip');
  let mounted = false;
  try {
    await fs.mkdir(mount);
    execFileSync('/usr/bin/hdiutil', ['verify', dmgFile]);
    execFileSync('/usr/bin/hdiutil', ['attach', '-readonly', '-nobrowse', '-mountpoint', mount, dmgFile]);
    mounted = true;
    await verifyInstalledApp(path.join(mount, appName + '.app'), path.join(temp, 'dmg-workspace'), release);

    execFileSync('/usr/bin/ditto', ['-x', '-k', zipFile, expanded]);
    await verifyInstalledApp(path.join(expanded, appName + '.app'), path.join(temp, 'zip-workspace'), release);
  } finally {
    if (mounted) execFileSync('/usr/bin/hdiutil', ['detach', mount]);
    await fs.rm(temp, { recursive: true, force: true });
  }
}

async function main() {
  if (process.platform !== 'darwin') {
    throw new Error(`Aimake DMG installer build requires macOS (current platform: ${process.platform})`);
  }

  const pkgJsonPath = path.join(repoRoot, 'package.json');
  const pkg = JSON.parse(await fs.readFile(pkgJsonPath, 'utf8'));
  const version = pkg.version;

  const { values } = parseArgs({ options: { out: { type: 'string' }, dev: { type: 'boolean' }, release: { type: 'boolean' } } });
  const identity = values.release ? releaseSigningIdentity() : null;
  const credentials = values.release ? notaryCredentials() : null;
  const appName = values.dev ? 'Aimake Dev' : 'Aimake';
  const fileStem = appName.replaceAll(' ', '-') + '-v' + version + '-macOS' + (identity ? '' : '-Preview');
  const outDir = path.resolve(values.out ?? path.join(repoRoot, 'dist-desktop'));
  const appPath = path.join(outDir, appName + '.app');
  await fs.mkdir(outDir, { recursive: true });
  const stage = await fs.mkdtemp(path.join(outDir, '.installer-'));
  const dmgRoot = path.join(stage, 'root');
  const dmgFile = path.join(stage, fileStem + '.dmg');
  const zipFile = path.join(stage, fileStem + '.zip');

  try {
    execFileSync(process.execPath, [path.join(__dirname, 'build-macos-app.mjs'), '--out', outDir, '--bundle-node',
      ...(values.dev ? ['--dev'] : []), ...(identity ? ['--release'] : [])], { stdio: 'inherit', cwd: repoRoot });
    if (identity) {
      const submission = path.join(stage, 'app-for-notarization.zip');
      archiveApp(appPath, submission);
      notarize(submission, credentials);
      staple(appPath);
    }
    // ZIPs cannot hold a ticket of their own. Package the already-stapled app for both installer formats.
    archiveApp(appPath, zipFile);
    await fs.mkdir(dmgRoot);
    execFileSync('/usr/bin/ditto', [appPath, path.join(dmgRoot, appName + '.app')]);
    await fs.symlink('/Applications', path.join(dmgRoot, 'Applications'));
    execFileSync('/usr/bin/hdiutil', ['create', '-volname', appName + ' v' + version + (identity ? '' : ' Preview'),
      '-srcfolder', dmgRoot, '-format', 'UDZO', dmgFile], { stdio: 'inherit' });

    if (identity) {
      signMacArtifact(dmgFile, identity, ['--identifier', values.dev ? 'cc.aimake.desktop.dev.dmg' : 'cc.aimake.desktop.dmg']);
      execFileSync('/usr/bin/codesign', ['--verify', '--strict', dmgFile]);
      notarize(dmgFile, credentials);
      staple(dmgFile);
      execFileSync('/usr/sbin/spctl', ['--assess', '--type', 'open', '--context', 'context:primary-signature', '--verbose=2', dmgFile], { stdio: 'inherit' });
    }
    await verifyInstallers(dmgFile, zipFile, appName, Boolean(identity));
    for (const file of [dmgFile, zipFile]) {
      const dest = path.join(outDir, path.basename(file));
      await fs.rename(file, dest);
      console.log(dest);
    }
    console.log(identity ? 'Developer ID signed, Apple-notarized distribution verified.' :
      'Local preview: ad-hoc signed, not Apple-notarized. Direct download may be blocked by Gatekeeper.');
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}

main().catch((err) => {
  process.stderr.write(`DMG build failed: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
