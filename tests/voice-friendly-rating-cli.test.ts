import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  adjustWorkRating,
  readStudioViewContext,
  readWorkRating,
  resolveWorkTarget,
  undoWorkRating,
  writeStudioViewContext,
} from '../src/studio/work-rating.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

const execFileAsync = promisify(execFile);

async function makeWorkDir(baseDir: string, slug: string, title: string) {
  const dir = path.join(baseDir, slug);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'cover.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await fs.writeFile(
    path.join(dir, 'POST-PACK.md'),
    `# ${title}\n\n## 小红书\n\n### 标题\n${title.slice(0, 18)}\n\n### 正文\n这是一篇测试图文正文，用于验证语音/CLI 相对调分与撤销闭环。\n\n### 标签\n#Aimake\n`,
    'utf-8'
  );
  return dir;
}

describe('Phase 1: voice-friendly rating CLI, context sync & undo', () => {
  it('supports relative delta, tier preset, appendNote, and undo snapshots', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-voice-rating-'));
    try {
      // Unrated + delta (-10) starts from 70 -> 60
      const r1 = await adjustWorkRating(tmp, 'work-alpha', { delta: -10, appendNote: '钩子偏弱' });
      expect(r1.before).toBeNull();
      expect(r1.rating.userScore).toBe(60);
      expect(r1.rating.note).toBe('钩子偏弱');

      // Tier preset priority -> 90, appendNote preserves prior note
      const r2 = await adjustWorkRating(tmp, 'work-alpha', { tier: 'priority', appendNote: '封面很抓人' });
      expect(r2.before?.userScore).toBe(60);
      expect(r2.rating.userScore).toBe(90);
      expect(r2.rating.publishTier).toBe('priority');
      expect(r2.rating.note).toBe('钩子偏弱；封面很抓人');

      // Undo restores 60
      const undone = await undoWorkRating(tmp, 'work-alpha');
      expect(undone.undone).toBe(true);
      expect(undone.before.userScore).toBe(90);
      expect(undone.rating?.userScore).toBe(60);

      // First-time rating undo removes rating.json cleanly
      await adjustWorkRating(tmp, 'work-fresh', { tier: 'ready' });
      const undoneFresh = await undoWorkRating(tmp, 'work-fresh');
      expect(undoneFresh.rating).toBeNull();
      expect(await readWorkRating(tmp, 'work-fresh')).toBeNull();
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('persists studio-context.json and resolves #N, @current, and direct workId', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-ctx-'));
    try {
      await writeStudioViewContext(tmp, {
        activeView: 'works',
        focusedWorkId: 'work-a',
        workSort: 'weight',
        visibleWorks: [
          { rank: 1, workId: 'work-b', title: '作品 B' },
          { rank: 2, workId: 'work-a', title: '作品 A' },
        ],
      });
      const ctx = await readStudioViewContext(tmp);
      expect(ctx?.focusedWorkId).toBe('work-a');
      const works = [{ workId: 'work-a' }, { workId: 'work-b' }];

      const rRank1 = resolveWorkTarget('#1', works, ctx);
      expect(rRank1?.work.workId).toBe('work-b');
      expect(rRank1?.resolvedFrom).toBe('rank');
      expect(rRank1?.rank).toBe(1);

      const rCurrent = resolveWorkTarget('@current', works, ctx);
      expect(rCurrent?.work.workId).toBe('work-a');
      expect(rCurrent?.resolvedFrom).toBe('current');
      expect(rCurrent?.rank).toBe(2);

      const rDirect = resolveWorkTarget('work-b', works, ctx);
      expect(rDirect?.work.workId).toBe('work-b');
      expect(rDirect?.resolvedFrom).toBe('id');
      expect(rDirect?.rank).toBe(1);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('renders valid V3 Studio UI JS with #N rank badges, context sync, and live pulse poller', () => {
    const html = renderV3StudioHtml();
    const matches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(() => new Function(m[1])).not.toThrow();
    }
    expect(html).toContain('v3-work-rank');
    expect(html).toContain('v3PulseGlow');
    expect(html).toContain('/api/v3/studio-context');
    expect(html).toContain('pollExternalWorkRatingUpdates');
  });

  it('runs CLI cua list --view-order and cua rate #1 / @current / --delta / --above / --undo end-to-end', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cli-voice-'));
    const worksDir = path.join(tmp, 'social-works');
    try {
      await makeWorkDir(worksDir, 'work-a', '作品A：架构复盘');
      await makeWorkDir(worksDir, 'work-b', '作品B：语音实测');

      await writeStudioViewContext(tmp, {
        activeView: 'works',
        focusedWorkId: 'work-a',
        workSort: 'weight',
        visibleWorks: [
          { rank: 1, workId: 'work-b', title: '作品B：语音实测' },
          { rank: 2, workId: 'work-a', title: '作品A：语音实测' },
        ],
      });

      const cliBin = path.resolve(process.cwd(), 'dist/cli.js');
      const runCli = async (args: string[]) => {
        const env = { ...process.env };
        delete env.VITEST;
        delete env.VITEST_WORKER_ID;
        const { stdout } = await execFileAsync(process.execPath, [cliBin, ...args], { env });
        return JSON.parse(stdout);
      };

      const listed = await runCli(['cua', 'list', '-w', tmp, '-d', worksDir, '--view-order', '--json']);
      expect(listed.ok).toBe(true);
      expect(listed.works[0].rank).toBe(1);
      expect(listed.works[0].workId).toBe('work-b');
      expect(listed.works[1].rank).toBe(2);
      expect(listed.works[1].workId).toBe('work-a');

      const r1 = await runCli(['cua', 'rate', '#1', '--tier', 'priority', '-w', tmp, '-d', worksDir, '--json']);
      expect(r1.ok).toBe(true);
      expect(r1.workId).toBe('work-b');
      expect(r1.rank).toBe(1);
      expect(r1.rating.userScore).toBe(90);

      const r2 = await runCli([
        'cua', 'rate', '#1', '--delta', '-15', '--append-note', '封面字放大',
        '-w', tmp, '-d', worksDir, '--json',
      ]);
      expect(r2.before.userScore).toBe(90);
      expect(r2.rating.userScore).toBe(75);
      expect(r2.rating.note).toBe('封面字放大');

      const r3 = await runCli([
        'cua', 'rate', '@current', '--above', '#1',
        '-w', tmp, '-d', worksDir, '--json',
      ]);
      expect(r3.workId).toBe('work-a');
      expect(r3.resolvedFrom).toBe('current');
      expect(r3.rating.userScore).toBe(80);

      const rUndo = await runCli(['cua', 'rate', '#1', '--undo', '-w', tmp, '-d', worksDir, '--json']);
      expect(rUndo.undone).toBe(true);
      expect(rUndo.rating.userScore).toBe(90);
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('bypasses 15s works cache on freshRatings=1 so 2.5s CLI->UI polling sees external ratings immediately', async () => {
    const serverSrc = await fs.readFile(path.resolve('src/studio/studio-server.ts'), 'utf-8');
    const { renderV3StudioHtml } = await import('../src/studio/v3-ui/index.js');
    const uiSrc = renderV3StudioHtml();
    expect(serverSrc).toContain("const freshRatings = url.searchParams.get('freshRatings') === '1';");
    expect(serverSrc).toContain("}, 'v3wk', bypass || freshRatings);");
    expect(uiSrc).toContain('fetch("/api/v3/works?freshRatings=1", { cache: "no-store" })');
  });
});
