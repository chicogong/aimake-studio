import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { it, expect } from 'vitest';

it('returns a setup error before writing and creates real output using the selected local workspace configuration', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cli-create-'));
  let modelCalls = 0;
  const server = http.createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const payload = JSON.parse(Buffer.concat(chunks).toString());
    expect(payload.model).toBe('audit-edition');
    modelCalls++;
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ choices: [{ message: { content: '# 三次独立观测\n\n第三次记录下了双峰。' } }] }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const ws = path.join(root, 'fixture');
    const out = path.join(root, 'draft.deck.md');
    const cli = path.resolve(__dirname, '../src/cli.ts');
    const run = (...args: string[]) => promisify(execFile)(process.execPath, ['--import', createRequire(import.meta.url).resolve('tsx'), cli, ...args], {
      cwd: root,
      env: { PATH: process.env.PATH, AIMAKE_CLI_DIRECT_RUN: '1', LANG: 'en_US.UTF-8' },
    });
    await fs.mkdir(path.join(ws, '.aimake'), { recursive: true });
    await fs.writeFile(out, 'retain this draft');
    for (const backend of ['offline', 'api']) {
      const error = await run('create', '谱线里的双峰', '-w', ws, '-b', backend, '-o', out, '--json').catch(e => e);
      expect(error.code).toBe(3);
      expect(JSON.parse(error.stdout || error.stderr)).toMatchObject({ ok: false, details: { needsAiSetup: true } });
      expect(await fs.readFile(out, 'utf8')).toBe('retain this draft');
    }
    await fs.writeFile(path.join(ws, '.aimake/ai-config.json'), JSON.stringify({
      preferredBackend: 'api', api: { model: 'audit-edition', apiKey: 'local-fixture',
        baseUrl: 'http://127.0.0.1:' + (server.address() as { port: number }).port + '/v1' },
    }));
    const generated = await run('deck', 'create', '谱线里的双峰', '-w', ws, '-o', out, '--json');
    expect(JSON.parse(generated.stdout)).toMatchObject({ ok: true, engineUsed: 'API · audit-edition' });
    expect(await fs.readFile(out, 'utf8')).toContain('第三次记录下了双峰');
    const offline = await run('create', '插入指标骨架', '-w', ws, '-b', 'offline', '-o', out, '--json');
    expect(JSON.parse(offline.stdout)).toMatchObject({ ok: true, engineUsed: '离线快捷工具 · 区块骨架' });
    expect(await fs.readFile(out, 'utf8')).toContain('待填入');
    expect(modelCalls).toBe(1);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await fs.rm(root, { recursive: true, force: true });
  }
});
