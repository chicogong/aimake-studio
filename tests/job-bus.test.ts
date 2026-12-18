import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import {
  addAssetRequest,
  getJobStatus,
  initJob,
  listJobs,
  renderJob,
  syncJobAssets,
  watchJob,
} from '../src/jobs/job-bus.js';

const execFileAsync = promisify(execFile);

// Minimal valid 1x1 PNG (67 bytes)
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=',
  'base64'
);

const tempDirs: string[] = [];

async function makeTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-job-bus-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Multi-Agent BYOA Local Job Bus (jobs/<id>/)', () => {
  it('runs the full multi-agent lifecycle: idea -> researching -> assets_pending -> drafted -> rendered', async () => {
    const ws = await makeTempWorkspace();

    // 1. User drops a rough idea
    const created = await initJob('2026 极简硬件与触觉交互', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      aspect: '3:4',
      channels: ['xhs', 'wechat'],
      now: new Date('2026-12-16T12:00:00Z'),
    });

    expect(created.manifest.id).toBe('2026-12-16-2026-极简硬件与触觉交互');
    expect(created.manifest.stage).toBe('idea');
    expect(created.files).toEqual(['job.json', 'brief.md', 'asset-requests.json', 'draft.deck.md']);

    const initialStatus = await getJobStatus(created.jobDir);
    expect(initialStatus.stage).toBe('idea');
    expect(initialStatus.nextAction.role).toBe('research-agent');

    // 2. Research Agent drops verified notes into sources/
    await fs.writeFile(
      path.join(created.jobDir, 'sources', 'hardware-notes.md'),
      '# Notes\n- Tactile dials return in 2026.\n',
      'utf8'
    );
    const researchingStatus = await getJobStatus(created.jobDir);
    expect(researchingStatus.stage).toBe('researching');
    expect(researchingStatus.counts.sources).toBe(1);
    expect(researchingStatus.nextAction.role).toBe('writer-agent');

    // 3. Director / Writer Agent declares a needed cover image
    const added = await addAssetRequest(created.jobDir, {
      slideIndex: 1,
      placement: 'background',
      filename: 'cover.png',
      alt: '极简铝制旋钮静物摄影',
      prompt: 'Minimal anodized aluminum dial on warm stone, editorial studio lighting',
    });
    expect(added.item.width).toBe(1080);
    expect(added.item.height).toBe(1440);
    expect(added.item.status).toBe('pending');

    const pendingStatus = await getJobStatus(created.jobDir);
    expect(pendingStatus.stage).toBe('assets_pending');
    expect(pendingStatus.counts.assetsPending).toBe(1);
    expect(pendingStatus.nextAction.role).toBe('image-agent');

    // 4. Image Agent (Gemini / Grok / local generator) writes the real PNG into assets/
    await fs.writeFile(path.join(created.jobDir, 'assets', 'cover.png'), TINY_PNG);
    const sync1 = await syncJobAssets(created.jobDir);
    expect(sync1.readyCount).toBe(1);
    expect(sync1.pendingCount).toBe(0);
    expect(sync1.deckUpdated).toBe(true);

    const draftAfterSync = await fs.readFile(path.join(created.jobDir, 'draft.deck.md'), 'utf8');
    expect(draftAfterSync).toContain('![极简铝制旋钮静物摄影](./assets/cover.png)');
    expect(draftAfterSync).toContain('image-placement: background');

    // Idempotent second sync should not rewrite draft.deck.md
    const sync2 = await syncJobAssets(created.jobDir);
    expect(sync2.deckUpdated).toBe(false);

    const draftedStatus = await getJobStatus(created.jobDir);
    expect(draftedStatus.stage).toBe('drafted');
    expect(draftedStatus.nextAction.role).toBe('aimake-engine');

    // 5. Aimake Engine renders HTML + WeChat and writes publish/handoff.json
    const rendered = await renderJob(created.jobDir, { formats: ['html', 'wechat'] });
    expect(rendered.stage).toBe('rendered');
    expect(rendered.artifacts.html).toHaveLength(1);
    expect(rendered.artifacts.wechat).toHaveLength(1);

    const handoff = JSON.parse(await fs.readFile(rendered.handoffPath, 'utf8'));
    expect(handoff.jobId).toBe(created.manifest.id);
    expect(handoff.items).toHaveLength(2);
    expect(handoff.items.map((i: { channel: string }) => i.channel)).toEqual(['xhs', 'wechat']);
    expect(handoff.items[1].files).toEqual(['renders/article.wechat.html']);
    expect(handoff.items[0].files.length).toBeGreaterThanOrEqual(2);

    // Nested renders/png/ outputs must also be detected by getJobStatus
    await fs.mkdir(path.join(created.jobDir, 'renders', 'png'), { recursive: true });
    await fs.writeFile(path.join(created.jobDir, 'renders', 'png', 'slide-01.png'), TINY_PNG);
    const nestedStatus = await getJobStatus(created.jobDir);
    expect(nestedStatus.renders).toContain('png/slide-01.png');

    // 6. listJobs surfaces the job in workspace
    const jobs = await listJobs(ws);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]!.stage).toBe('rendered');
  });

  it('watchJob auto-rebuilds when an external agent updates draft.deck.md', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('实时监听实验', {
      workspaceDir: ws,
      template: 'xhs-swiss-grid',
      aspect: '3:4',
    });

    let resolveBuild!: (trigger: string) => void;
    const builtPromise = new Promise<string>((resolve) => {
      resolveBuild = resolve;
    });

    const watcher = await watchJob(created.jobDir, {
      formats: ['html'],
      debounceMs: 60,
      onBuild: (res, trigger) => {
        if (res.stage === 'rendered') {
          resolveBuild(trigger);
        }
      },
    });

    try {
      const draftPath = path.join(created.jobDir, 'draft.deck.md');
      const existing = await fs.readFile(draftPath, 'utf8');
      await fs.writeFile(draftPath, existing.replace('实时监听实验', '外部 Agent 自动更新标题'), 'utf8');

      const trigger = await Promise.race([
        builtPromise,
        new Promise<string>((_, reject) => setTimeout(() => reject(new Error('watchJob timed out')), 5000)),
      ]);
      expect(trigger).toContain('draft.deck.md');

      const renderedHtml = await fs.readFile(path.join(created.jobDir, 'renders', 'deck.html'), 'utf8');
      expect(renderedHtml).toContain('外部 Agent 自动更新标题');
    } finally {
      watcher.close();
    }
  });

  it('exposes clean --json CLI contract for aimake job init/status/assets/render', async () => {
    const ws = await makeTempWorkspace();
    const cli = path.resolve('src/cli.ts');
    const runCli = async (args: string[]) => {
      const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx/esm', cli, ...args], {
        cwd: process.cwd(),
        env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
      });
      return JSON.parse(stdout);
    };

    const initOut = await runCli(['job', 'init', 'CLI 协议实测', '-w', ws, '--channels', 'xhs,html', '--json']);
    expect(initOut.ok).toBe(true);
    expect(initOut.jobDir).toContain('jobs');

    const addOut = await runCli([
      'job',
      'assets',
      initOut.jobDir,
      '--add',
      '--slide',
      '1',
      '--filename',
      'hero.png',
      '--prompt',
      'Clean architectural diagram',
      '--json',
    ]);
    expect(addOut.ok).toBe(true);
    expect(addOut.added.status).toBe('pending');

    await fs.writeFile(path.join(initOut.jobDir, 'assets', 'hero.png'), TINY_PNG);

    const syncOut = await runCli(['job', 'assets', initOut.jobDir, '--sync', '--json']);
    expect(syncOut.ok).toBe(true);
    expect(syncOut.readyCount).toBe(1);
    expect(syncOut.deckUpdated).toBe(true);

    const renderOut = await runCli(['job', 'render', initOut.jobDir, '-f', 'html,wechat', '--json']);
    expect(renderOut.ok).toBe(true);
    expect(renderOut.stage).toBe('rendered');

    const statusOut = await runCli(['job', 'status', initOut.jobDir, '--json']);
    expect(statusOut.ok).toBe(true);
    expect(statusOut.stage).toBe('rendered');
    expect(statusOut.counts.assetsReady).toBe(1);
  });

  it('CLI "aimake job watch" stays alive, rebuilds renders/ on edit, and exits cleanly on SIGTERM', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('CLI 持久监听测试', {
      workspaceDir: ws,
      template: 'xhs-swiss-grid',
      aspect: '3:4',
    });

    const brief = await fs.readFile(path.join(created.jobDir, 'brief.md'), 'utf8');
    expect(brief).toContain('aimake job watch');

    const cli = path.resolve('src/cli.ts');
    const child = spawn(
      process.execPath,
      ['--import', 'tsx/esm', cli, 'job', 'watch', created.jobDir, '-f', 'html', '--debounce', '60'],
      {
        cwd: process.cwd(),
        env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    let stdout = '';
    let exited = false;
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    const exitPromise = new Promise<number | null>((resolve) => {
      child.once('exit', (code) => {
        exited = true;
        resolve(code);
      });
    });

    try {
      // Wait for watcher banner
      const bannerDeadline = Date.now() + 8000;
      while (!stdout.includes('Press Ctrl+C to stop.') && !exited && Date.now() < bannerDeadline) {
        await new Promise((r) => setTimeout(r, 40));
      }
      expect(stdout).toContain('Press Ctrl+C to stop.');

      // Must NOT exit on its own after printing the banner
      await new Promise((r) => setTimeout(r, 700));
      expect(exited).toBe(false);

      // Edit draft.deck.md while CLI watcher is alive and verify auto-rebuild
      const draftPath = path.join(created.jobDir, 'draft.deck.md');
      const existing = await fs.readFile(draftPath, 'utf8');
      await fs.writeFile(draftPath, existing.replace('CLI 持久监听测试', 'CLI 监听热重建成功'), 'utf8');

      const rebuildDeadline = Date.now() + 8000;
      while (!stdout.includes('Rebuilt (') && !exited && Date.now() < rebuildDeadline) {
        await new Promise((r) => setTimeout(r, 50));
      }
      expect(stdout).toContain('Rebuilt (');
      const html = await fs.readFile(path.join(created.jobDir, 'renders', 'deck.html'), 'utf8');
      expect(html).toContain('CLI 监听热重建成功');

      child.kill('SIGTERM');
      const code = await Promise.race([
        exitPromise,
        new Promise<number | null>((_, reject) => setTimeout(() => reject(new Error('SIGTERM exit timed out')), 4000)),
      ]);
      expect(code).toBe(0);
    } finally {
      if (!exited) child.kill('SIGKILL');
    }
  });
});
