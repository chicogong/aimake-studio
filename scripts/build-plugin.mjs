import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyPlaywrightRuntime } from './copy-playwright-runtime.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDir = path.join(root, 'dist-exports', 'plugin');
const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
const plugin = JSON.parse(await fs.readFile(path.join(root, 'plugin.json'), 'utf8'));
if (plugin.version !== pkg.version) throw new Error('Match the plugin and package versions before packaging.');
await fs.mkdir(outputDir, { recursive: true });
const staging = await fs.mkdtemp(path.join(outputDir, '.build-'));
try {
  const marketplaceName = 'aimake-local';
  const market = path.join(staging, marketplaceName);
  const bundled = path.join(market, 'plugins', plugin.name);
  await fs.mkdir(bundled, { recursive: true });
  const entries = ['plugin.json', 'mcp.json', '.claude-plugin', 'dist', 'skills', 'templates', 'assets/brand',
    'integrations', 'package.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', ...pkg.files.filter(entry => entry.startsWith('examples/'))];
  for (const name of entries) {
    await fs.cp(path.join(root, name), path.join(bundled, name), { recursive: true });
  }
  await copyPlaywrightRuntime(bundled);
  await fs.copyFile(path.join(root, 'docs/guides/LOCAL_AI_PLUGIN.zh-CN.md'), path.join(market, 'README.md'));
  const codexCatalog = {
    name: marketplaceName,
    interface: { displayName: 'Aimake Studio' },
    plugins: [{
      name: plugin.name,
      source: { source: 'local', path: './plugins/' + plugin.name },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Productivity',
    }],
  };
  const claudeCatalog = {
    name: marketplaceName, owner: plugin.author,
    plugins: [{ name: plugin.name, source: './plugins/' + plugin.name }],
  };
  for (const [directory, catalog] of [['.agents/plugins', codexCatalog], ['.claude-plugin', claudeCatalog]]) {
    const target = path.join(market, directory);
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, 'marketplace.json'), JSON.stringify(catalog, null, 2) + '\n');
  }
  const zipName = 'aimake-local-marketplace-' + pkg.version + '.zip';
  execFileSync('zip', ['-qr', zipName, marketplaceName], { cwd: staging });
  await fs.rename(path.join(staging, zipName), path.join(outputDir, zipName));
  process.stdout.write(path.join(outputDir, zipName) + '\n');
} finally {
  await fs.rm(staging, { recursive: true, force: true });
}
