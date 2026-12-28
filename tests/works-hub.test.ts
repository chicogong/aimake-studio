import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  parseMarkdownWorkPack,
  runWorkPreflight,
  scanCreatorWorks,
  buildByoCuaPublishPrompt,
  buildByoCuaInspectPrompt,
  defaultSocialWorksDir,
  resolveCreatorContentDirs,
  resolveCreatorLedgerPath,
  saveStudioUserConfig,
  seedStarterWorkPack,
  getCreatorGitStatus,
  createCreatorGitSnapshot,
  invalidateWorksScanCache,
} from '../src/studio/works-hub.js';
import { appendLedgerEvent, readLedgerEvents } from '../src/studio/creator-ledger.js';
import { initWorkspace } from '../src/workspace/workspace-manager.js';
import { loadV3Brands } from '../src/studio/v3-media-hub.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('works-hub (Creator Control Plane Phase 1)', () => {
  let tmpRoot: string;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-works-hub-'));
  });

  afterEach(async () => {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('parses multi-platform POST-PACK.md into structured channels and tags', () => {
    const md = [
      '# AI 订阅到底值不值',
      '',
      '**封面图**: `slide-01.png`',
      '',
      '## 小红书（图文）',
      '**标题**：每月 200 刀 AI 订阅，我停掉了 3 个',
      '**正文**：',
      '实测一个月，把重复能力的工具全砍掉了，只留下真正每天高频用的两个。',
      '#AI工具 #效率提升 #独立开发',
      '',
      '## 即刻（动态）',
      '算了一笔账，真正值回票价的不是最贵的模型，而是能接进工作流的那个。',
      '',
      '## X / Twitter',
      'Cut 3 overlapping AI subscriptions this month. Workflow fit beats benchmark charts every time.',
    ].join('\n');

    const parsed = parseMarkdownWorkPack(
      md,
      '/tmp/demo-pack',
      ['slide-01.png', 'slide-02.png'],
      'POST-PACK.md'
    );

    expect(parsed.title).toBe('AI 订阅到底值不值');
    expect(parsed.coverImage).toBe('slide-01.png');
    expect(parsed.channels.xhs?.title).toBe('每月 200 刀 AI 订阅，我停掉了 3 个');
    expect(parsed.channels.xhs?.tags).toEqual(['#AI工具', '#效率提升', '#独立开发']);
    expect(parsed.channels.jike?.body).toContain('算了一笔账');
    expect(parsed.channels.x?.body).toContain('Workflow fit beats benchmark charts');
  });

  it('catches forbidden terms, placeholders, over-length XHS title, and missing assets in preflight', async () => {
    const packDir = path.join(tmpRoot, 'bad-pack');
    await fs.mkdir(packDir, { recursive: true });

    const summary = await runWorkPreflight(
      {
        workId: 'bad-pack',
        title: 'Bad Pack',
        dirPath: packDir,
        assets: [{ name: 'missing-cover.png', absPath: path.join(packDir, 'missing-cover.png'), kind: 'image' }],
        channels: {
          xhs: {
            platform: 'xhs',
            label: '小红书',
            title: '这是一个故意超过二十个汉字长度限制的小红书标题测试样例',
            body: '包含占位符 [TBD] 和敏感词 SecretCorpInternal 的正文。',
            tags: [],
            assets: ['missing-cover.png'],
          },
        },
      },
      {
        forbiddenTerms: ['SecretCorpInternal'],
        checkFilesExist: true,
      }
    );

    expect(summary.ok).toBe(false);
    expect(summary.errorCount).toBeGreaterThanOrEqual(3);
    const codes = summary.issues.map((i) => i.code);
    expect(codes).toContain('FORBIDDEN_TERM_MATCH');
    expect(codes).toContain('UNRESOLVED_PLACEHOLDER');
    expect(codes).toContain('XHS_TITLE_TOO_LONG');
    expect(codes).toContain('MEDIA_FILE_MISSING');
  });

  it('scans social-works and jobs directories while skipping _experiments and dotfiles', async () => {
    const socialDir = path.join(tmpRoot, 'social-works');
    const jobsDir = path.join(tmpRoot, 'jobs');
    await fs.mkdir(path.join(socialDir, 'flagship-01'), { recursive: true });
    await fs.mkdir(path.join(socialDir, '_experiments'), { recursive: true });
    await fs.mkdir(path.join(socialDir, '.hidden'), { recursive: true });
    await fs.mkdir(path.join(jobsDir, 'job-2026-demo'), { recursive: true });

    await fs.writeFile(path.join(socialDir, 'flagship-01', 'slide-01.png'), Buffer.from('png'));
    await fs.writeFile(
      path.join(socialDir, 'flagship-01', 'POST-PACK.md'),
      '# Flagship Demo\n\n## 小红书\n**标题**：测试标题\n**正文**：正常正文内容 #AI\n',
      'utf8'
    );
    await fs.writeFile(
      path.join(socialDir, '_experiments', 'POST-PACK.md'),
      '# Should Skip\n',
      'utf8'
    );
    await fs.writeFile(
      path.join(jobsDir, 'job-2026-demo', 'cover.png'),
      Buffer.from('png')
    );

    const res = await scanCreatorWorks({
      workspaceDir: tmpRoot,
      socialWorksDir: socialDir,
      jobsDir,
    });

    const ids = res.works.map((w) => w.workId);
    expect(ids).toContain('flagship-01');
    expect(ids).toContain('job-2026-demo');
    expect(ids).not.toContain('_experiments');
    expect(ids).not.toContain('.hidden');

    const flagship = res.works.find((w) => w.workId === 'flagship-01')!;
    expect(flagship.preflight.ok).toBe(true);

    const publishPrompt = buildByoCuaPublishPrompt(flagship, 'xhs', { mode: 'draft-first' });
    expect(publishPrompt).toContain('【小红书】');
    expect(publishPrompt).toContain('Draft-First');
    expect(publishPrompt).toContain('aimake receipt record');
    expect(publishPrompt).toContain('slide-01.png');

    const inspectPrompt = buildByoCuaInspectPrompt(flagship, 'xhs', '<post_url>', 'T+24h');
    expect(inspectPrompt).toContain('T+24h');
    expect(inspectPrompt).toContain('<post_url>');
    expect(inspectPrompt).toContain('aimake metrics record');
  });

  it('renders /v3 Studio HTML with Works preview tab and syntactically valid client script', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="works"');
    expect(html).toContain('作品原稿');
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    expect(() => new Function(match![1])).not.toThrow();
  });

  it('stays open-source clean with zero personal paths, supports multi-root contentSources, and seeds QA-passing starter pack', async () => {
    const ossRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-oss-ws-'));
    const cfgPath = path.join(ossRoot, 'studio-config.json');
    const prevCfgEnv = process.env.AIMAKE_STUDIO_CONFIG_PATH;
    const prevWorksEnv = process.env.AIMAKE_SOCIAL_WORKS_DIR;
    process.env.AIMAKE_STUDIO_CONFIG_PATH = cfgPath;
    delete process.env.AIMAKE_SOCIAL_WORKS_DIR;
    try {
      const defDir = defaultSocialWorksDir();
      expect(defDir).not.toContain('creator-ops');
      expect(defDir).not.toContain('Chico');

      const wsDir = path.join(ossRoot, 'ws');
      const brands = await loadV3Brands(wsDir);
      expect(brands.creator.name).toBe('Creator');
      expect(brands.creator.handle).toBe('@creator');
      expect(brands.products).toEqual([]);
      expect(brands.socialWorksDir).toBeUndefined();

      const repoA = path.join(ossRoot, 'repo-a');
      const repoB = path.join(ossRoot, 'repo-b');
      await fs.mkdir(repoA, { recursive: true });
      await fs.mkdir(path.join(repoB, 'second-work'), { recursive: true });
      await fs.writeFile(
        path.join(repoB, 'second-work', 'POST-PACK.md'),
        '# Repo B Demo\n\n## 小红书\n**标题**：多目录扫描验证\n**正文**：验证来自第二个内容仓库的作品包。\n',
        'utf8'
      );
      await fs.writeFile(path.join(repoB, 'second-work', 'cover.png'), Buffer.from('png'));
      const repoBLedger = path.join(repoB, 'ledger.jsonl');
      await fs.writeFile(repoBLedger, '', 'utf8');

      const seeded = await seedStarterWorkPack(repoA);
      expect(seeded.workId).toBe('00-hello-aimake');

      await saveStudioUserConfig({ contentSources: [repoA, repoB] });
      const resolvedDirs = await resolveCreatorContentDirs({ workspaceDir: wsDir });
      expect(resolvedDirs).toContain(path.resolve(repoA));
      expect(resolvedDirs).toContain(path.resolve(repoB));

      const ledger = await resolveCreatorLedgerPath({
        workspaceDir: wsDir,
      });
      expect(ledger).toBe(path.resolve(repoBLedger));

      const scanned = await scanCreatorWorks({
        workspaceDir: wsDir,
      });
      const ids = scanned.works.map((w) => w.workId);
      expect(ids).toContain('00-hello-aimake');
      expect(ids).toContain('second-work');

      const starter = scanned.works.find((w) => w.workId === '00-hello-aimake')!;
      expect(starter.preflight.ok).toBe(true);
    } finally {
      if (prevCfgEnv === undefined) delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
      else process.env.AIMAKE_STUDIO_CONFIG_PATH = prevCfgEnv;
      if (prevWorksEnv === undefined) delete process.env.AIMAKE_SOCIAL_WORKS_DIR;
      else process.env.AIMAKE_SOCIAL_WORKS_DIR = prevWorksEnv;
      await fs.rm(ossRoot, { recursive: true, force: true });
    }
  });

  it('initializes a Git-backed creator workspace with .gitignore, starter work pack, and supports status/snapshot', async () => {
    const repoRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-git-ws-'));
    try {
      await initWorkspace(repoRoot, {
        name: 'Creator Repo',
        initGit: true,
        includeClaude: false,
        registerRecent: false,
      });

      const gitignore = await fs.readFile(path.join(repoRoot, '.gitignore'), 'utf8');
      expect(gitignore).toContain('exports/');
      expect(gitignore).toContain('imports/*.mp4');
      expect(gitignore).toContain('.aimake/v3-assets.json');
      expect(gitignore).toContain('.aimake/studio-runtime.json');
      expect(gitignore).toContain('.aimake/feed-history/');
      expect(gitignore).toContain('.aimake/works/');
      expect(gitignore).toContain('.aimake/workspace-manifest.json');
      expect(gitignore).toContain('.aimake/kb-index.json');

      const starterMd = await fs.readFile(
        path.join(repoRoot, 'works', '00-hello-aimake', 'POST-PACK.md'),
        'utf8'
      );
      expect(starterMd).toContain('示例作品包');

      const initialStatus = await getCreatorGitStatus(repoRoot);
      expect(initialStatus.isGitRepo).toBe(true);
      expect(initialStatus.clean).toBe(true);

      await fs.writeFile(path.join(repoRoot, 'works', '00-hello-aimake', 'notes.md'), 'draft update\n', 'utf8');
      const dirtyStatus = await getCreatorGitStatus(repoRoot, true);
      expect(dirtyStatus.clean).toBe(false);
      expect(dirtyStatus.changedCount).toBeGreaterThanOrEqual(1);
      expect(dirtyStatus.repoName).toBe(path.basename(repoRoot));
      expect(Array.isArray(dirtyStatus.changedFiles)).toBe(true);
      expect((dirtyStatus.changedFiles || []).some((f) => f.includes('notes.md'))).toBe(true);

      const snap = await createCreatorGitSnapshot(repoRoot, 'chore(works): test snapshot');
      expect(snap.ok).toBe(true);
      expect(snap.commitSha).toBeTruthy();

      const afterStatus = await getCreatorGitStatus(repoRoot);
      expect(afterStatus.clean).toBe(true);

      const html = renderV3StudioHtml();
      expect(html).toContain('btn-pick-content-dir');
      expect(html).toContain('v3-git-bar');
      expect(html).toContain('确认本地版本存档');
    expect(html).toContain('id="v3-nav-more"');
    expect(html).toContain('复盘与高级工具');
    } finally {
      await fs.rm(repoRoot, { recursive: true, force: true });
    }
  });

  it('accelerates concurrent/warm scans and ledger reads via singleflight + mtime caching and invalidates on writes', async () => {
    const perfRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-perf-'));
    const worksDir = path.join(perfRoot, 'works');
    await fs.mkdir(worksDir, { recursive: true });
    try {
      // Create 24 realistic work packs
      await Promise.all(
        Array.from({ length: 24 }, async (_, i) => {
          const slug = `work-${String(i).padStart(2, '0')}`;
          const d = path.join(worksDir, slug);
          await fs.mkdir(d, { recursive: true });
          await fs.writeFile(
            path.join(d, 'POST-PACK.md'),
            `# 作品 ${i}\n\n## 小红书\n**标题**：性能压测样本 ${i}\n**正文**：验证并行扫描、单飞去重与内存缓存。\n\n## X\nSample post ${i}\n`,
            'utf8'
          );
          await fs.writeFile(path.join(d, '01-cover.png'), Buffer.from('png'));
        })
      );

      invalidateWorksScanCache();
      const t0 = performance.now();
      const cold = await scanCreatorWorks({ workspaceDir: perfRoot, socialWorksDir: worksDir, bypassCache: true });
      const coldMs = performance.now() - t0;
      expect(cold.works.length).toBe(24);

      // 20 concurrent warm hits (simulating /v3 page load with media + tabs)
      const t1 = performance.now();
      const warmBatch = await Promise.all(
        Array.from({ length: 20 }, () => scanCreatorWorks({ workspaceDir: perfRoot, socialWorksDir: worksDir }))
      );
      const warmAvgMs = (performance.now() - t1) / 20;
      expect(warmBatch.every((r) => r.works.length === 24)).toBe(true);
      expect(warmAvgMs).toBeLessThan(coldMs);

      // Verify cache invalidates automatically when seeding a new starter work pack
      await seedStarterWorkPack(worksDir);
      const afterSeed = await scanCreatorWorks({ workspaceDir: perfRoot, socialWorksDir: worksDir });
      expect(afterSeed.works.length).toBe(25);

      // Verify ledger mtime+size cache & invalidation on append
      const ledgerFile = path.join(worksDir, 'ledger.jsonl');
      const lines = Array.from({ length: 200 }, (_, i) =>
        JSON.stringify({
          eventId: `evt_${i}`,
          ts: new Date(Date.now() - i * 1000).toISOString(),
          type: 'receipt',
          workId: `work-${String(i % 24).padStart(2, '0')}`,
          platform: 'xhs',
          channelType: 'domestic',
          status: 'published',
        })
      );
      await fs.writeFile(ledgerFile, lines.join('\n') + '\n', 'utf8');

      const tl0 = performance.now();
      const coldLedger = await readLedgerEvents(ledgerFile);
      const coldLedgerMs = performance.now() - tl0;
      expect(coldLedger.length).toBe(200);

      const tl1 = performance.now();
      for (let i = 0; i < 20; i++) {
        const hit = await readLedgerEvents(ledgerFile);
        expect(hit.length).toBe(200);
      }
      const warmLedgerAvgMs = (performance.now() - tl1) / 20;
      expect(warmLedgerAvgMs).toBeLessThan(coldLedgerMs);

      await appendLedgerEvent(ledgerFile, {
        type: 'receipt',
        workId: '00-hello-aimake',
        platform: 'xhs',
        status: 'published',
      });
      const afterAppend = await readLedgerEvents(ledgerFile);
      expect(afterAppend.length).toBe(201);

      console.log(
        `[PERF] works cold=${coldMs.toFixed(2)}ms warmAvg=${warmAvgMs.toFixed(4)}ms speedup=${(coldMs / Math.max(warmAvgMs, 0.001)).toFixed(1)}x | ledger cold=${coldLedgerMs.toFixed(2)}ms warmAvg=${warmLedgerAvgMs.toFixed(4)}ms speedup=${(coldLedgerMs / Math.max(warmLedgerAvgMs, 0.001)).toFixed(1)}x`
      );
    } finally {
      await fs.rm(perfRoot, { recursive: true, force: true });
    }
  });

  it('keeps concurrent user-config saves from colliding on the same temporary filename', async () => {
    const prevCfgEnv = process.env.AIMAKE_STUDIO_CONFIG_PATH;
    const cfgPath = path.join(tmpRoot, 'studio-config.json');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = cfgPath;
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    try {
      await Promise.all(
        Array.from({ length: 30 }, (_, i) => saveStudioUserConfig({ ledgerPath: path.join(tmpRoot, `ledger-${i}.jsonl`) }))
      );
      const saved = JSON.parse(await fs.readFile(cfgPath, 'utf8')) as { ledgerPath?: string };
      expect(saved.ledgerPath).toMatch(/ledger-\d+\.jsonl$/);
      const leftovers = (await fs.readdir(tmpRoot)).filter((name) => name.endsWith('.tmp'));
      expect(leftovers).toEqual([]);
    } finally {
      nowSpy.mockRestore();
      if (prevCfgEnv === undefined) delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
      else process.env.AIMAKE_STUDIO_CONFIG_PATH = prevCfgEnv;
    }
  });
});
