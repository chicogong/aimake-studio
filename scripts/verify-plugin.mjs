import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
const zip = path.join(root, 'dist-exports/plugin', 'aimake-local-marketplace-' + version + '.zip');
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-plugin-test-'));

async function testInstalledTools(env, workspace, installedPath) {
  const host = spawn('codex', ['app-server', '--listen', 'stdio://'], {
    cwd: workspace, env, stdio: ['pipe', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: host.stdout });
  const pending = new Map();
  let nextId = 0;
  lines.on('line', line => {
    const message = JSON.parse(line);
    const job = pending.get(message.id);
    if (!job) return;
    pending.delete(message.id);
    if (message.error) job.reject(new Error(JSON.stringify(message.error)));
    else job.resolve(message.result);
  });
  const closed = new Promise(resolve => host.once('close', resolve));
  function rejectPending(error) {
    for (const job of pending.values()) job.reject(error);
    pending.clear();
  }
  host.on('error', rejectPending);
  host.on('close', code => rejectPending(new Error('Codex app-server exited: ' + code)));
  const send = message => host.stdin.write(JSON.stringify(message) + '\n');
  function request(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Timed out waiting for ' + method));
      }, 30_000);
      pending.set(id, {
        resolve(value) { clearTimeout(timer); resolve(value); },
        reject(error) { clearTimeout(timer); reject(error); },
      });
      send({ jsonrpc: '2.0', id, method, params });
    });
  }
  async function startThread() {
    const { thread } = await request('thread/start', { cwd: workspace, ephemeral: true, approvalPolicy: 'never' });
    return thread.id;
  }
  async function callTool(threadId, tool, args) {
    const reply = await request('mcpServer/tool/call', { threadId, server: 'aimake', tool, arguments: args });
    assert.ok(!reply.isError, JSON.stringify(reply.content));
    return JSON.parse(reply.content.find(part => part.type === 'text').text);
  }
  try {
    await request('initialize', { clientInfo: { name: 'aimake_plugin_test', version: '1' }, capabilities: { experimentalApi: true } });
    send({ method: 'initialized' });
    const first = await startThread();
    const status = await request('mcpServerStatus/list', { threadId: first, serverName: 'aimake', detail: 'toolsAndAuthOnly' });
    const server = status.data.find(entry => entry.name === 'aimake');
    for (const tool of ['aimake_radar_topics', 'aimake_radar_draft', 'aimake_render_deck', 'aimake_publish_content', 'aimake_creative_memory']) {
      assert.ok(server?.tools[tool], 'Installed plugin missing ' + tool);
    }
    const templates = await callTool(first, 'aimake_list_templates', {});
    assert.equal(templates.length, 36);
    const example = 'news-cygnus-xl';
    const workDir = path.join(workspace, 'decks', example);
    await fs.cp(path.join(installedPath, 'examples', example), workDir, { recursive: true });
    const deckPath = path.join(workDir, 'xiaohongshu.deck.md');
    const output = path.join(workspace, 'exports', 'story.html');
    const editorNote = '第三张保留 Ohalo III 实验装置实拍与 NASA 署名。';
    await callTool(first, 'aimake_render_deck', { deckPath, format: 'html', output, vaultDir: workspace, editorNote });
    const html = await fs.readFile(output, 'utf8');
    assert.ok(html.includes('空间站的货单'));
    for (const photo of ['launch.jpg', 'ohalo.jpg']) {
      const image = await fs.readFile(path.join(workDir, 'assets', photo));
      assert.ok(html.includes('data:image/jpeg;base64,' + image.toString('base64')), 'Offline HTML missing ' + photo);
    }
    const second = await startThread();
    const records = await callTool(second, 'aimake_creative_memory', { vaultDir: workspace });
    const record = records.find(item => item.title === '空间站的货单');
    assert.ok(record?.record, 'A fresh session must find the previous work');
    const edition = await callTool(second, 'aimake_creative_memory', { vaultDir: workspace, record: record.record });
    assert.ok(edition.markdown.includes(editorNote));
    assert.ok(edition.markdown.includes('https://www.nasa.gov/') && edition.markdown.includes('exports/story.html'));
    console.log('Codex advertised ' + Object.keys(server.tools).length + ' tools, listed 36 templates, rendered a four-page HTML story with both NASA photos, and recalled the editorial decision in a fresh session.');
  } finally {
    lines.close();
    host.stdin.end();
    host.kill();
    await closed;
  }
}

try {
  const home = path.join(tmp, 'home');
  const codex = path.join(tmp, 'codex');
  const workspace = path.join(tmp, 'test workspace');
  await Promise.all([home, codex, workspace].map(dir => fs.mkdir(dir)));
  const env = { HOME: home, CODEX_HOME: codex, PATH: process.env.PATH, LANG: 'en_US.UTF-8' };
  const run = (...args) => JSON.parse(execFileSync('codex', args, { env, cwd: tmp, encoding: 'utf8', timeout: 30_000 }));
  execFileSync('unzip', ['-q', zip, '-d', tmp]);
  run('plugin', 'marketplace', 'add', path.join(tmp, 'aimake-local'), '--json');
  const installed = run('plugin', 'add', 'aimake@aimake-local', '--json');
  const listing = run('plugin', 'list', '--marketplace', 'aimake-local', '--json');
  assert.ok(listing.installed.some(item => item.pluginId === installed.pluginId && item.installed && item.enabled));
  assert.equal(installed.version, version);
  assert.ok(installed.installedPath.startsWith(await fs.realpath(codex) + path.sep));
  for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
    const original = await fs.readFile(path.join(root, file));
    assert.ok((await fs.readFile(path.join(installed.installedPath, file))).equals(original), 'Plugin license differs from source: ' + file);
  }
  console.log('Installed and enabled ' + installed.pluginId + ' ' + installed.version + ' in an isolated Codex home.');
  await testInstalledTools(env, workspace, installed.installedPath);
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}
