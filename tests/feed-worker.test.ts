import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { feedQueueStatus, runFeedCycle } from '../src/radar/feed-worker.js';
import { loadSchedulerState, removeFeedSubscription, saveSchedulerState } from '../src/radar/feed-scheduler.js';
import { saveWorkspaceAiConfig } from '../src/studio/chat-engine.js';

const exec = promisify(execFile);
const now = new Date().toUTCString();
let workspace: string;
let base: string;
let server: http.Server;
let endpoint: string;
let summary: string;
let feedStatus: number;
let modelStatus: number;
let modelCalls: number;
let prompts: string[];

const fixture = async (name: string) => {
  const dir = path.join(base, name);
  await fs.mkdir(path.join(dir, '.aimake'), { recursive: true });
  await fs.writeFile(path.join(dir, '.aimake', 'workspace.json'), JSON.stringify({ name }));
  await saveSchedulerState(dir, {
    version: '2.0.0', subscriptions: [{
      id: 'wire', name: 'Editor wire', type: 'rss', url: endpoint + '/feed', intervalMinutes: 5, itemCount: 0,
    }], items: [],
  });
  return dir;
};
const configureApi = () => saveWorkspaceAiConfig(workspace, { baseUrl: endpoint + '/v1', model: 'test-model', clearApiKey: true });
const reschedule = async () => {
  const state = await loadSchedulerState(workspace);
  delete state.subscriptions[0].nextCheckAt;
  await saveSchedulerState(workspace, state);
};

beforeEach(async () => {
  base = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-worker-test-'));
  feedStatus = modelStatus = 200;
  modelCalls = 0;
  prompts = [];
  summary = 'The first publicly reported measurements were recorded on Monday.';
  server = http.createServer(async (req, res) => {
    if (req.url === '/feed') {
      res.writeHead(feedStatus, { 'content-type': 'application/rss+xml' });
      res.end('<rss><channel><item><title>Sensor report</title><link>https://example.org/report</link><pubDate>' +
        now + '</pubDate><description>' + summary + '</description></item></channel></rss>');
    } else if (req.url === '/v1/chat/completions') {
      modelCalls++;
      let body = '';
      for await (const chunk of req) body += chunk;
      prompts.push(body);
      res.writeHead(modelStatus, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
        summary: '团队公布了首批公开测量数据。', question: '原始测量数据采用了哪些校准方法？',
      }) } }], detail: 'provider diagnostic omitted from user logs' }));
    } else { res.writeHead(404).end(); }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  endpoint = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
  workspace = await fixture('新闻工作区 A');
});

afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>(resolve => server.close(() => resolve()));
  await fs.rm(base, { recursive: true, force: true });
});

describe('workspace feed worker', () => {
  it('captures sources before model setup, backs off on errors, retries once and preserves revisions', async () => {
    const captured = await runFeedCycle(workspace, { ai: false });
    expect(captured.captured).toBe(1);
    expect(modelCalls).toBe(0);
    await saveWorkspaceAiConfig(workspace, { baseUrl: '', model: '', clearApiKey: true });
    expect((await runFeedCycle(workspace, { ai: true })).waitingForModel).toBe(true);
    await configureApi();
    modelStatus = 503;
    expect((await runFeedCycle(workspace, { ai: true })).failed).toBe(1);
    expect((await feedQueueStatus(workspace)).failures[0]).toMatchObject({ error: '模型 API 返回 HTTP 503', attempts: 1 });
    modelStatus = 200;
    expect((await runFeedCycle(workspace, { ai: true })).organized).toBe(0);
    expect(modelCalls).toBe(1);
    expect((await runFeedCycle(workspace, { ai: true, retry: true })).organized).toBe(1);
    const first = (await feedQueueStatus(workspace)).latest[0];
    const source = await fs.readFile(path.join(workspace, first.source), 'utf8');
    expect(source).toContain('https://example.org/report');
    expect(source).toContain(summary);
    expect(await fs.readFile(path.join(workspace, first.wiki!), 'utf8')).toContain('原始测量');
    expect(prompts[1]).toContain('The first publicly reported');
    expect(prompts[1]).not.toContain(workspace);
    await reschedule();
    expect(await runFeedCycle(workspace, { ai: true })).toMatchObject({ captured: 0, organized: 0 });
    expect(modelCalls).toBe(2);
    summary = 'The published version now includes the second series of observations.';
    await reschedule();
    expect(await runFeedCycle(workspace, { ai: true })).toMatchObject({ captured: 1, organized: 1 });
    expect(await fs.readFile(path.join(workspace, first.source), 'utf8')).toBe(source);
    expect(await fs.readdir(path.join(workspace, 'sources'))).toHaveLength(2);
    expect((await fs.readFile(path.join(workspace, first.wiki!), 'utf8')).match(/Source Snapshot/g)).toHaveLength(2);
  });

  it('resumes a saved response after a wiki write failure and uses the legacy vault that Studio opens', async () => {
    await configureApi();
    const legacy = path.join(workspace, 'vault');
    await fs.mkdir(path.join(legacy, 'wiki'), { recursive: true });
    await fs.writeFile(path.join(legacy, 'wiki', 'index.md'), '# Existing legacy index');
    await fs.writeFile(path.join(legacy, 'raw'), 'a file currently blocks creation of the raw directory');
    expect((await runFeedCycle(workspace, { ai: true })).failed).toBe(1);
    expect(modelCalls).toBe(1);
    await fs.unlink(path.join(legacy, 'raw'));
    expect((await runFeedCycle(workspace, { ai: true, retry: true })).organized).toBe(1);
    expect(modelCalls).toBe(1);
    expect((await feedQueueStatus(workspace)).latest[0].wiki).toMatch(/^vault[\\/]wiki[\\/]/);
  });

  it('reports source outages and retains an intentionally empty subscription list', async () => {
    feedStatus = 503;
    const cycle = await runFeedCycle(workspace, { ai: false });
    expect(cycle.feeds[0]).toMatchObject({ success: false });
    expect((await loadSchedulerState(workspace)).subscriptions[0].nextCheckAt).toBeTruthy();
    await removeFeedSubscription(workspace, 'wire');
    expect((await runFeedCycle(workspace, { ai: true })).feeds).toEqual([]);
    expect((await loadSchedulerState(workspace)).subscriptions).toEqual([]);
    expect(modelCalls).toBe(0);
  });

  it('starts a detached CLI process, stays live after the launcher exits, and stops only the selected workspace', async () => {
    const neighbor = await fixture('新闻工作区 B');
    await configureApi();
    const cli = async (command: string, ws = workspace, ...args: string[]) => {
      const result = await exec(process.execPath, ['--import', 'tsx', 'src/cli.ts', '--json', 'watch', command, '-w', ws, ...args], { env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' } });
      return JSON.parse(result.stdout);
    };
    const worker = await cli('start', workspace, '--ai', '--interval', '1');
    try {
      expect((await cli('start', workspace, '--ai', '--interval', '1')).id).toBe(worker.id);
      for (let i = 0; i < 40 && !(await feedQueueStatus(workspace)).organized; i++) await delay(100);
      expect((await cli('status')).queue.organized).toBe(1);
      expect((await cli('status', neighbor)).running).toBe(false);
      expect((await cli('stop', neighbor)).wasRunning).toBe(false);
      // Exercise the lease heartbeat while the same process repeatedly acquires and releases the queue lock.
      await delay(Math.max(0, Date.parse(worker.since) + 8_500 - Date.now()));
      expect((await cli('status')).running).toBe(true);
      expect((await feedQueueStatus(neighbor)).captured).toBe(0);
    } finally { await cli('stop'); }
    expect((await cli('status')).running).toBe(false);
    expect(modelCalls).toBe(1);
  }, 45_000);
});
