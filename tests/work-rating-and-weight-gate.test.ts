import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyRatingToPreflight,
  buildWorkQualityRating,
  computeAutoPreflightScore,
  computePublishWeight,
  normalizeWorkRatingInput,
  readAllWorkRatings,
  readWorkRating,
  resolvePublishTier,
  writeWorkRating,
} from '../src/studio/work-rating.js';
import { startStudioServer } from '../src/studio/studio-server.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';
import { invalidateWorksScanCache } from '../src/studio/works-hub.js';

const execFileRaw = promisify(execFile);
function runCli(cliPath: string, args: string[]) {
  const env = { ...process.env };
  delete env.VITEST;
  delete env.VITEST_WORKER_ID;
  return execFileRaw(process.execPath, [cliPath, ...args], { env });
}
const tmpDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

async function createSampleWork(socialWorksDir: string, workId: string, title: string): Promise<void> {
  const dir = path.join(socialWorksDir, workId);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'cover.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await fs.writeFile(
    path.join(dir, 'POST-PACK.md'),
    `# ${title}\n\n## 小红书\n\n### 标题\n${title.slice(0, 18)}\n\n### 正文\n这是一篇用于测试作品打分与发布权重门禁的示例内容，结构清晰、无红线词。\n\n### 标签\n#Aimake #效率\n`,
    'utf-8'
  );
}

async function canBindLoopback(): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.listen(0, '127.0.0.1', () => {
      srv.close(() => resolve(true));
    });
  });
}

afterEach(async () => {
  invalidateWorksScanCache();
  while (tmpDirs.length > 0) {
    const d = tmpDirs.pop()!;
    await fs.rm(d, { recursive: true, force: true }).catch(() => {});
  }
});

describe('work-rating unit logic', () => {
  it('computes auto preflight score excluding LOW_PUBLISH_WEIGHT and clamps to 0-100', () => {
    expect(computeAutoPreflightScore({ ok: true, errorCount: 0, warnCount: 0, issues: [] })).toBe(100);
    expect(
      computeAutoPreflightScore({
        ok: true,
        errorCount: 0,
        warnCount: 2,
        issues: [
          { severity: 'warn', code: 'X_LONG', message: 'long' },
          { severity: 'warn', code: 'LOW_PUBLISH_WEIGHT', message: 'low weight' },
        ],
      })
    ).toBe(92);
    expect(
      computeAutoPreflightScore({
        ok: false,
        errorCount: 4,
        warnCount: 1,
        issues: [
          { severity: 'error', code: 'E1', message: 'e1' },
          { severity: 'error', code: 'E2', message: 'e2' },
          { severity: 'error', code: 'E3', message: 'e3' },
          { severity: 'error', code: 'E4', message: 'e4' },
          { severity: 'warn', code: 'W1', message: 'w1' },
        ],
      })
    ).toBe(0);
  });

  it('computes weighted score (70% user + 30% preflight) and resolves tiers', () => {
    expect(computePublishWeight(100, 100)).toBe(100);
    expect(computePublishWeight(80, 100)).toBe(86);
    expect(computePublishWeight(60, 100)).toBe(72);
    expect(computePublishWeight(40, 100)).toBe(58);

    expect(resolvePublishTier(85)).toBe('priority');
    expect(resolvePublishTier(84)).toBe('ready');
    expect(resolvePublishTier(70)).toBe('ready');
    expect(resolvePublishTier(69)).toBe('polish');
  });

  it('normalizes stars, explicit score, and 3-dimension averages consistently', () => {
    const fromStars = normalizeWorkRatingInput({ stars: 4 });
    expect(fromStars.stars).toBe(4);
    expect(fromStars.userScore).toBe(80);

    const fromScore = normalizeWorkRatingInput({ score: 78 });
    expect(fromScore.userScore).toBe(78);
    expect(fromScore.stars).toBe(4);

    const fromDims = normalizeWorkRatingInput({
      dimensions: { substance: 90, visual: 80, hook: 100 },
    });
    expect(fromDims.userScore).toBe(90);
    expect(fromDims.stars).toBe(5);
  });

  it('applies LOW_PUBLISH_WEIGHT as non-blocking soft warning without flipping preflight.ok', () => {
    const cleanPreflight = { ok: true, errorCount: 0, warnCount: 0, issues: [] };
    const lowRating = buildWorkQualityRating('work-low', { stars: 2 }, cleanPreflight);
    expect(lowRating.publishWeight).toBe(58);
    expect(lowRating.publishTier).toBe('polish');

    const gated = applyRatingToPreflight(cleanPreflight, lowRating);
    expect(gated.ok).toBe(true);
    expect(gated.errorCount).toBe(0);
    expect(gated.warnCount).toBe(1);
    expect(gated.issues.some((i) => i.code === 'LOW_PUBLISH_WEIGHT' && i.severity === 'warn')).toBe(true);
  });

  it('persists and reads ratings under .aimake/works/<workId>/rating.json', async () => {
    const ws = await makeTempDir('aimake-rating-unit-');
    const saved = await writeWorkRating(
      ws,
      'demo-work-1',
      { stars: 5, dimensions: { substance: 95, visual: 90, hook: 92 }, note: '旗舰作品' },
      { ok: true, errorCount: 0, warnCount: 0, issues: [] }
    );
    expect(saved.publishTier).toBe('priority');
    expect(saved.publishWeight).toBeGreaterThanOrEqual(85);

    const single = await readWorkRating(ws, 'demo-work-1');
    expect(single?.note).toBe('旗舰作品');
    expect(single?.publishWeight).toBe(saved.publishWeight);

    const all = await readAllWorkRatings(ws);
    expect(all.get('demo-work-1')?.publishTier).toBe('priority');
  });
});

describe('work-rating V3 UI & CLI integration', () => {
  it('renders V3 Studio HTML with rating card, weight sort/tier filters, and syntactically valid JS', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('card-work-rating');
    expect(html).toContain('btn-save-work-rating');
    expect(html).toContain('按权重排序');
    expect(html).toContain('可发布 ≥70');
    expect(html).toContain('优先 ≥85');
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(scriptMatch).toBeTruthy();
    expect(() => new Function(scriptMatch![1])).not.toThrow();
  });

  it('supports CLI cua rate and cua list --sort weight --tier filtering end-to-end', async () => {
    const ws = await makeTempDir('aimake-rating-cli-');
    const socialWorksDir = path.join(ws, 'social-works');
    await createSampleWork(socialWorksDir, 'work-alpha', 'Alpha 高分旗舰作品');
    await createSampleWork(socialWorksDir, 'work-beta', 'Beta 待打磨草稿');

    const cliPath = path.resolve('dist/cli.js');

    const { stdout: rateAlphaOut } = await runCli(cliPath, [
      'cua',
      'rate',
      'work-alpha',
      '--stars',
      '5',
      '--substance',
      '95',
      '--visual',
      '92',
      '--hook',
      '90',
      '--note',
      '旗舰作品',
      '--dir',
      socialWorksDir,
      '--workspace',
      ws,
      '--json',
    ]);
    const alphaRes = JSON.parse(rateAlphaOut);
    expect(alphaRes.ok).toBe(true);
    expect(alphaRes.publishTier).toBe('priority');
    expect(alphaRes.publishWeight).toBeGreaterThanOrEqual(85);
    expect(alphaRes.preflight.issues.some((i: any) => i.code === 'LOW_PUBLISH_WEIGHT')).toBe(false);

    const { stdout: rateBetaOut } = await runCli(cliPath, [
      'cua',
      'rate',
      'work-beta',
      '--stars',
      '2',
      '--note',
      '钩子偏弱',
      '--dir',
      socialWorksDir,
      '--workspace',
      ws,
      '--json',
    ]);
    const betaRes = JSON.parse(rateBetaOut);
    expect(betaRes.ok).toBe(true);
    expect(betaRes.publishTier).toBe('polish');
    expect(betaRes.publishWeight).toBeLessThan(70);
    expect(betaRes.preflight.ok).toBe(true);
    expect(betaRes.preflight.errorCount).toBe(0);
    expect(betaRes.preflight.issues.some((i: any) => i.code === 'LOW_PUBLISH_WEIGHT')).toBe(true);

    const { stdout: listSortedOut } = await runCli(cliPath, [
      'cua',
      'list',
      '--sort',
      'weight',
      '--dir',
      socialWorksDir,
      '--workspace',
      ws,
      '--json',
    ]);
    const listSorted = JSON.parse(listSortedOut);
    expect(listSorted.works.map((w: any) => w.workId)).toEqual(['work-alpha', 'work-beta']);

    const { stdout: rateScoreOut } = await runCli(cliPath, [
      'cua',
      'rate',
      'work-beta',
      '--score',
      '72',
      '--dir',
      socialWorksDir,
      '--workspace',
      ws,
      '--json',
    ]);
    const scoreRes = JSON.parse(rateScoreOut);
    expect(scoreRes.ok).toBe(true);
    expect(scoreRes.rating.userScore).toBe(72);
    expect(scoreRes.publishTier).toBe('ready');

    const { stdout: listPrioOut } = await runCli(cliPath, [
      'cua',
      'list',
      '--tier',
      'priority',
      '--dir',
      socialWorksDir,
      '--workspace',
      ws,
      '--json',
    ]);
    const listPrio = JSON.parse(listPrioOut);
    expect(listPrio.works.map((w: any) => w.workId)).toEqual(['work-alpha']);
  });

  it('supports Studio V3 HTTP GET/POST rating, weight sorting, tier filtering, and preflight soft gate', async () => {
    if (!(await canBindLoopback())) {
      return;
    }
    const ws = await makeTempDir('aimake-rating-server-');
    const socialWorksDir = path.join(ws, 'social-works');
    await createSampleWork(socialWorksDir, 'work-alpha', 'Alpha 高分旗舰作品');
    await createSampleWork(socialWorksDir, 'work-beta', 'Beta 待打磨草稿');

    const deckPath = path.join(ws, 'sample.deck.md');
    await fs.writeFile(deckPath, '# Sample Deck\n', 'utf-8');

    const server = await startStudioServer({ deckPath, workspaceDir: ws, port: 0, open: false });
    try {
      const qDir = `socialWorksDir=${encodeURIComponent(socialWorksDir)}`;

      const initRes = await fetch(`${server.url}/api/v3/works/work-alpha/rating?${qDir}`);
      expect(initRes.status).toBe(200);
      expect(((await initRes.json()) as any).rating).toBeNull();

      const badRes = await fetch(`${server.url}/api/v3/works/work-alpha/rating`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ socialWorksDir, note: 'missing score' }),
      });
      expect(badRes.status).toBe(400);

      const highData = (await (
        await fetch(`${server.url}/api/v3/works/work-alpha/rating`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ socialWorksDir, stars: 5, dimensions: { substance: 95, visual: 92, hook: 90 } }),
        })
      ).json()) as any;
      expect(highData.publishTier).toBe('priority');

      const lowData = (await (
        await fetch(`${server.url}/api/v3/works/work-beta/rating`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ socialWorksDir, stars: 2 }),
        })
      ).json()) as any;
      expect(lowData.publishTier).toBe('polish');
      expect(lowData.preflight.ok).toBe(true);
      expect(lowData.preflight.issues.some((i: any) => i.code === 'LOW_PUBLISH_WEIGHT')).toBe(true);

      const sortedData = (await (await fetch(`${server.url}/api/v3/works?${qDir}&sort=weight&refresh=1`)).json()) as any;
      expect(sortedData.works.map((w: any) => w.workId)).toEqual(['work-alpha', 'work-beta']);
    } finally {
      await server.close();
    }
  });
});
