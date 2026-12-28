import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';
import { getV3KitAssetById, listV3KitAssets } from '../src/studio/v3-media-hub.js';
import { adjustWorkRating, migrateLegacyWorkRating, readWorkRating, resolveWorkTarget } from '../src/studio/work-rating.js';
import { createPlainMarkdownWork } from '../src/studio/v3-conversational.js';
import { scanCreatorWorks } from '../src/studio/works-hub.js';
import { identifyScannedWorks } from '../src/studio/work-identity.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const tempDirs: string[] = [];

async function makeTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-p1-regression-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
});

describe('P1 Studio V3 Kit, Cache, Rating & WorkId Regressions (#206/#205/#200/#199/#192)', () => {
  it('#206: Production Kit copy button uses navigator.clipboard with fallback instead of undefined copyText()', () => {
    const html = renderV3StudioHtml();
    expect(html).not.toContain('copyText(snippet)');
    expect(html).toContain('navigator.clipboard.writeText(snippet)');
    expect(html).toContain('toast("已复制素材引用指令")');
    expect(html).toContain('toast("复制失败，请手动复制", true)');
  });

  it('#205: create-markdown and derive-from-source invalidate works scan and V3 read caches', async () => {
    const serverSrc = await fs.readFile(path.resolve('src/studio/studio-server.ts'), 'utf-8');
    const createIdx = serverSrc.indexOf("url.pathname === '/api/v3/works/create-markdown'");
    const deriveIdx = serverSrc.indexOf("url.pathname === '/api/v3/works/derive-from-source'");
    expect(createIdx).toBeGreaterThan(-1);
    expect(deriveIdx).toBeGreaterThan(createIdx);
    const createBlock = serverSrc.slice(createIdx, deriveIdx);
    expect(createBlock).toContain('invalidateWorksScanCache();');
    expect(createBlock).toContain('invalidateV3ReadCache(workspaceDir);');
  });

  it('#200: generates unique, stable kitIds for Chinese filenames in the same Production Kit category', async () => {
    const ws = await makeTempWorkspace();
    const brandDir = path.join(ws, '.aimake', 'kit', 'brand_visual');
    await fs.mkdir(brandDir, { recursive: true });
    const fileA = path.join(brandDir, '品牌主视觉封面.png');
    const fileB = path.join(brandDir, '产品宣传横幅.png');
    await fs.writeFile(fileA, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]));
    await fs.writeFile(fileB, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 4, 5, 6]));

    const items = (await listV3KitAssets(ws, true)).filter((it) => it.filePath === fileA || it.filePath === fileB);
    expect(items).toHaveLength(2);
    expect(items[0].id).not.toBe(items[1].id);

    const foundA = await getV3KitAssetById(ws, items.find((i) => i.filePath === fileA)!.id);
    const foundB = await getV3KitAssetById(ws, items.find((i) => i.filePath === fileB)!.id);
    expect(foundA?.filePath).toBe(fileA);
    expect(foundB?.filePath).toBe(fileB);
  });

  it('#199: preserves readyToPublish and redoRequested across standalone updates and subsequent score edits', async () => {
    const ws = await makeTempWorkspace();
    const workId = 'work-ready-199';

    // Standalone readyToPublish toggle without score/stars
    const first = await adjustWorkRating(ws, workId, { readyToPublish: true });
    expect(first.rating.readyToPublish).toBe(true);

    // Reload from disk via readWorkRating (parseRatingSnapshot)
    const loaded1 = await readWorkRating(ws, workId);
    expect(loaded1?.readyToPublish).toBe(true);

    // Subsequent star rating update must NOT wipe readyToPublish
    const second = await adjustWorkRating(ws, workId, { stars: 5 });
    expect(second.rating.stars).toBe(5);
    expect(second.rating.readyToPublish).toBe(true);

    // Standalone redoRequested toggle
    const third = await adjustWorkRating(ws, workId, { redoRequested: true, redoNote: '换封面配图' });
    expect(third.rating.redoRequested).toBe(true);
    expect(third.rating.redoNote).toBe('换封面配图');
    const loaded3 = await readWorkRating(ws, workId);
    expect(loaded3?.redoRequested).toBe(true);
    expect(loaded3?.redoNote).toBe('换封面配图');
    expect(loaded3?.readyToPublish).toBe(true);
  });

  it('#192: resolves both canonical UUID and directory slug to the same workId for CLI and Studio', async () => {
    const ws = await makeTempWorkspace();
    const created = await createPlainMarkdownWork(ws, {
      title: '统一身份测试文章',
      body: '# 统一身份测试文章\n\n正文内容。',
      kind: 'article',
      locale: 'zh-CN',
    });

    const scanned = await scanCreatorWorks({ workspaceDir: ws, bypassCache: true });
    const identified = await identifyScannedWorks(ws, scanned.works);
    const targetByUuid = resolveWorkTarget(created.workId, identified, null);
    expect(targetByUuid).not.toBeNull();
    expect(targetByUuid!.work.workId).toBe(created.workId);

    if (targetByUuid!.work.legacySlug) {
      const targetBySlug = resolveWorkTarget(targetByUuid!.work.legacySlug, identified, null);
      expect(targetBySlug).not.toBeNull();
      expect(targetBySlug!.work.workId).toBe(created.workId);
    }
  });

  it('#192: --above resolves a reference work by UUID or legacy slug and reads its canonical rating', async () => {
    const ws = await makeTempWorkspace();
    const a = await createPlainMarkdownWork(ws, { title: '相对评分甲', body: '# 甲\n\n正文', kind: 'article', locale: 'zh-CN' });
    const b = await createPlainMarkdownWork(ws, { title: '相对评分乙', body: '# 乙\n\n正文', kind: 'article', locale: 'zh-CN' });
    const cliBin = path.resolve(process.cwd(), 'dist/cli.js');
    const runCli = async (args: string[]) => {
      const env = { ...process.env };
      delete env.VITEST;
      delete env.VITEST_WORKER_ID;
      const { stdout } = await execFileAsync(process.execPath, [cliBin, ...args], { env });
      return JSON.parse(stdout);
    };
    const ratedB = await runCli(['cua', 'rate', b.workId, '--score', '85', '-w', ws, '--json']);
    expect(ratedB.rating.userScore).toBe(85);
    const bySlug = await runCli(['cua', 'rate', a.workId, '--above', b.legacySlug, '-w', ws, '--json']);
    expect(bySlug.ok).toBe(true);
    expect(bySlug.rating.userScore).toBeGreaterThan(85);
    const byUuid = await runCli(['cua', 'rate', a.workId, '--above', b.workId, '-w', ws, '--json']);
    expect(byUuid.ok).toBe(true);
    expect(byUuid.rating.userScore).toBeGreaterThan(85);
  });

  it('#192: delta uses a legacy slug rating when the canonical UUID rating is absent', async () => {
    const ws = await makeTempWorkspace();
    const created = await createPlainMarkdownWork(ws, { title: '旧评分迁移', body: '# 旧\n\n正文', kind: 'article', locale: 'zh-CN' });
    const legacyDir = path.join(ws, '.aimake', 'works', created.legacySlug);
    await fs.mkdir(legacyDir, { recursive: true });
    await fs.writeFile(
      path.join(legacyDir, 'rating.json'),
      JSON.stringify({
        workId: created.legacySlug,
        stars: 4,
        userScore: 85,
        autoPreflightScore: 70,
        publishWeight: 80,
        publishTier: 'ready',
        updatedAt: '2026-12-28T00:00:00.000Z',
      }, null, 2) + '\n',
      'utf-8'
    );
    const migrated = await migrateLegacyWorkRating(ws, created.workId, created.legacySlug);
    expect(migrated).toBe(true);
    const copied = await readWorkRating(ws, created.workId);
    expect(copied?.userScore).toBe(85);

    await fs.rm(path.join(ws, '.aimake', 'works', created.workId), { recursive: true, force: true });
    const cliBin = path.resolve(process.cwd(), 'dist/cli.js');
    const env = { ...process.env };
    delete env.VITEST;
    delete env.VITEST_WORKER_ID;
    const { stdout } = await execFileAsync(process.execPath, [cliBin, 'cua', 'rate', created.workId, '--delta', '5', '-w', ws, '--json'], { env });
    const delta = JSON.parse(stdout);
    expect(delta.before.userScore).toBe(85);
    expect(delta.rating.userScore).toBe(90);
  });
});
