import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import {
  CORE_10_PLATFORMS,
  normalizePlatformKey,
  parsePlatformList,
  resolveEffectiveCapabilities,
} from '../src/publisher/platform-registry.js';
import {
  compileMarkdownToInlineHtml,
  compileSinglePlatform,
  compileWorkForPlatforms,
  stripMarkdownForZhihu,
  writeCompiledPackToDisk,
} from '../src/publisher/platform-compiler.js';
import {
  listCreativeStylesAndSkills,
  recommendStylesForPlatform,
  resolveCreativeStyle,
} from '../src/publisher/style-registry.js';
import {
  listPendingDrafts,
  normalizeLedgerFile,
  readLedgerEvents,
} from '../src/studio/creator-ledger.js';
import { saveV3Assets, loadV3Assets } from '../src/studio/v3-media-hub.js';

const execFileAsync = promisify(execFile);
const CLI_BIN = path.resolve(process.cwd(), 'dist', 'cli.js');

async function runCliJson(args: string[]): Promise<Record<string, unknown>> {
  const { stdout } = await execFileAsync(process.execPath, [CLI_BIN, ...args], {
    env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
    timeout: 15000,
  });
  return JSON.parse(stdout) as Record<string, unknown>;
}

describe('platform-registry', () => {
  it('normalizes aliases across all 10+3 platforms', () => {
    expect(CORE_10_PLATFORMS).toHaveLength(10);
    expect(normalizePlatformKey('wechat_mp')).toBe('wechat');
    expect(normalizePlatformKey('微信公众号')).toBe('wechat');
    expect(normalizePlatformKey('bsky')).toBe('bluesky');
    expect(normalizePlatformKey('yt')).toBe('youtube');
    expect(normalizePlatformKey('xiaohongshu')).toBe('xhs');
    expect(normalizePlatformKey('抖音')).toBe('douyin');
    expect(normalizePlatformKey('B站')).toBe('bilibili');
    expect(normalizePlatformKey('dev.to')).toBe('devto');
    expect(normalizePlatformKey('twitter')).toBe('x');
    expect(parsePlatformList('wechat_mp,抖音,bsky,yt')).toEqual(['wechat', 'douyin', 'bluesky', 'youtube']);
  });

  it('resolves unverified YouTube account capabilities cleanly', () => {
    const caps = resolveEffectiveCapabilities('youtube', {
      platform: 'youtube',
      verified: false,
    });
    expect(caps.httpsLinksAllowed).toBe(false);
    expect(caps.customThumbnailAllowed).toBe(false);
  });
});

describe('platform-compiler & 10-platform preflight linter', () => {
  const sampleUrl = ['https:', '', 'aimake.cc', 'demo'].join('/');

  it('compiles all 10 platforms with clean preflight defaults', () => {
    const bundle = compileWorkForPlatforms({
      workId: 'demo-work',
      title: '本地创作者控制面发布',
      body: `**Aimake Studio** 让本地创作者一处写稿、十端发布。\n\n- 支持多风格创作\n- 自动规避各平台踩坑\n\n查看详情：${sampleUrl}`,
      tags: ['AI工具', '开源', '效率', 'indiehacker'],
      canonicalUrl: sampleUrl,
      coverImage: ['https:', '', 'aimake.cc', 'cover.png'].join('/'),
      images: [
        ['https:', '', 'aimake.cc', '1.png'].join('/'),
        ['https:', '', 'aimake.cc', '2.png'].join('/'),
        ['https:', '', 'aimake.cc', '3.png'].join('/'),
      ],
      styleId: 'pastel-perspective-carousel',
    });

    expect(Object.keys(bundle.packages)).toHaveLength(10);
    expect(bundle.ok).toBe(true);
    expect(bundle.totalErrors).toBe(0);

    // Zhihu strips raw Markdown
    expect(bundle.packages.zhihu.body).not.toContain('**');
    expect(bundle.packages.zhihu.richHtml).toContain('<strong');

    // WeChat generates inline HTML + summary
    expect(bundle.packages.wechat.richHtml).toContain('<section');
    expect((bundle.packages.wechat.summary || '').length).toBeGreaterThan(10);

    // X splits URL out of mainPost into firstReplyCopy
    expect(bundle.packages.x.mainPost).not.toMatch(/https?:\/\//);
    expect(bundle.packages.x.firstReplyCopy).toContain(sampleUrl);

    // Dev.to generates YAML frontmatter with published: false
    expect(bundle.packages.devto.frontmatterMarkdown).toContain('published: false');

    // Bilibili defaults category to 科技数码
    expect(bundle.packages.bilibili.category).toBe('科技数码');

    // YouTube sets COPPA flag
    expect(bundle.packages.youtube.metadata.coppaNotMadeForKids).toBe(true);
  });

  it('enforces strict platform errors on real-world pitfalls', () => {
    // 1. XHS title > 20
    const xhs = compileSinglePlatform(
      { workId: 'w1', title: '这是一个超过二十个字的小红书测试标题一定会报错的', body: '正文内容' },
      'xhs'
    );
    expect(xhs.preflight.ok).toBe(false);
    expect(xhs.preflight.issues.some((i) => i.code === 'XHS_TITLE_OVER_20')).toBe(true);

    // 2. Bilibili default 音乐 category error
    const bili = compileSinglePlatform(
      { workId: 'w2', title: '测试视频', body: '简介', category: '音乐' },
      'bilibili'
    );
    expect(bili.preflight.issues.some((i) => i.code === 'BILIBILI_INVALID_CATEGORY')).toBe(true);

    // 3. Dev.to local image path error
    const devto = compileSinglePlatform(
      { workId: 'w3', title: 'Local Img Test', body: 'Check ![demo](/Users/alice/screenshot.png)' },
      'devto'
    );
    expect(devto.preflight.ok).toBe(false);
    expect(devto.preflight.issues.some((i) => i.code === 'DEVTO_LOCAL_IMAGE_PATH')).toBe(true);

    // 4. X mainPost override containing URL error
    const xPkg = compileSinglePlatform(
      {
        workId: 'w4',
        title: 'Launch',
        body: 'Default',
        channelOverrides: { x: { body: `Try it now at ${sampleUrl}` } },
      },
      'x'
    );
    expect(xPkg.preflight.ok).toBe(false);
    expect(xPkg.preflight.issues.some((i) => i.code === 'X_MAIN_POST_CONTAINS_URL')).toBe(true);

    // 5. YouTube unverified account strips https:// automatically, and errors if override forces https://
    const ytAuto = compileSinglePlatform(
      {
        workId: 'w5',
        title: 'Demo Video',
        body: `Download at ${sampleUrl}`,
        accountProfiles: { youtube: { platform: 'youtube', verified: false } },
      },
      'youtube'
    );
    expect(ytAuto.preflight.ok).toBe(true);
    expect(ytAuto.body).not.toMatch(/https?:\/\//);
    expect(ytAuto.body).toContain('aimake.cc/demo');
    expect(ytAuto.metadata.useVideoFrameThumbnail).toBe(true);

    const ytForced = compileSinglePlatform(
      {
        workId: 'w5b',
        title: 'Demo Video',
        body: 'Default',
        accountProfiles: { youtube: { platform: 'youtube', verified: false } },
        channelOverrides: { youtube: { body: `Forced link ${sampleUrl}` } },
      },
      'youtube'
    );
    expect(ytForced.preflight.ok).toBe(false);
    expect(ytForced.preflight.issues.some((i) => i.code === 'YOUTUBE_UNVERIFIED_HTTPS_LINK')).toBe(true);

    // 6. Douyin bright screenshot cover warning
    const dy = compileSinglePlatform(
      { workId: 'w6', title: '抖音测试', body: '简介', coverImage: '/tmp/white-screenshot.png' },
      'douyin'
    );
    expect(dy.preflight.issues.some((i) => i.code === 'DOUYIN_BRIGHT_COVER_RISK')).toBe(true);

    // 7. Zhihu Markdown stripper sanity
    expect(stripMarkdownForZhihu('## 标题\n\n**加粗** 和 `code`')).toBe('标题\n\n加粗 和 code');
  });

  it('writes compiled pack artifacts to disk', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-pack-out-'));
    try {
      const bundle = compileWorkForPlatforms({
        workId: 'disk-test',
        title: '测试落盘',
        body: '正文内容',
        platforms: ['wechat', 'devto', 'x'],
      });
      const res = await writeCompiledPackToDisk(bundle, tmpDir);
      expect(res.files.length).toBeGreaterThanOrEqual(5);
      const manifestRaw = await fs.readFile(res.manifestPath, 'utf8');
      expect(JSON.parse(manifestRaw).workId).toBe('disk-test');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('style-registry (open multi-style & external skill discovery)', () => {
  it('combines curated aesthetics, Aimake flagship templates, and custom external SKILL.md', async () => {
    const tmpSkillsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ext-skills-'));
    try {
      const customSkillDir = path.join(tmpSkillsDir, 'my-comic-zine');
      await fs.mkdir(customSkillDir, { recursive: true });
      await fs.writeFile(
        path.join(customSkillDir, 'SKILL.md'),
        '---\nname: my-comic-zine\ndescription: Hand-drawn comic zine posters for Xiaohongshu and X.\n---\n# Comic Zine\n',
        'utf8'
      );

      const catalog = await listCreativeStylesAndSkills({
        extraSkillsDirs: [tmpSkillsDir],
        includeHomeSkills: false,
      });
      expect(catalog.bySource['curated-aesthetic']).toBeGreaterThanOrEqual(10);
      expect(catalog.bySource['aimake-template']).toBeGreaterThan(0);
      expect(catalog.bySource['external-skill']).toBeGreaterThanOrEqual(1);
      expect(catalog.items.some((i) => i.id === 'skill:my-comic-zine')).toBe(true);

      const resolved = await resolveCreativeStyle('my-comic-zine', {
        extraSkillsDirs: [tmpSkillsDir],
        includeHomeSkills: false,
      });
      expect(resolved?.source).toBe('external-skill');

      const douyinRecs = await recommendStylesForPlatform('douyin', { includeHomeSkills: false });
      expect(douyinRecs.some((r) => r.id === 'apple-dark-keynote')).toBe(true);
    } finally {
      await fs.rm(tmpSkillsDir, { recursive: true, force: true });
    }
  });
});

describe('creator-ledger normalization, pending drafts & studio-server dual-write', () => {
  it('normalizes legacy work_id/wechat_mp rows and lists pending drafts', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ledger-norm-'));
    try {
      const ledgerPath = path.join(tmpDir, 'ledger.jsonl');
      const legacyLines = [
        JSON.stringify({
          work_id: 'legacy-work',
          platform: 'wechat_mp',
          status: 'drafted',
          draft_id: 'mp_draft_01',
          draft_edit_url: ['https:', '', 'mp.weixin.qq.com', 'edit', '1'].join('/'),
        }),
        JSON.stringify({
          work_id: 'legacy-work',
          platform: 'bsky',
          status: 'published',
          post_url: ['https:', '', 'bsky.app', 'profile', 'demo'].join('/'),
        }),
      ];
      await fs.writeFile(ledgerPath, legacyLines.join('\n') + '\n', 'utf8');

      const eventsBefore = await readLedgerEvents(ledgerPath);
      expect(eventsBefore).toHaveLength(2);
      expect(eventsBefore[0].workId).toBe('legacy-work');
      expect(eventsBefore[0].platform).toBe('wechat');
      expect(eventsBefore[0].status).toBe('draft');
      expect(eventsBefore[0].draftId).toBe('mp_draft_01');

      const pending = listPendingDrafts(eventsBefore);
      expect(pending).toHaveLength(1);
      expect(pending[0].platform).toBe('wechat');

      const dry = await normalizeLedgerFile(ledgerPath, { dryRun: true });
      expect(dry.normalizedCount).toBe(2);

      const applied = await normalizeLedgerFile(ledgerPath, { dryRun: false });
      expect(applied.normalizedCount).toBe(2);

      const secondPass = await normalizeLedgerFile(ledgerPath, { dryRun: true });
      expect(secondPass.normalizedCount).toBe(0);
      expect(secondPass.unchangedCount).toBe(2);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('runs CLI pack compile/lint, style list, and receipt record dual-write + pending end-to-end', async () => {
    const tmpWs = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cli-e2e-'));
    const socialDir = path.join(tmpWs, 'social-works');
    const outDir = path.join(tmpWs, 'compiled-out');
    const mdFile = path.join(tmpWs, 'launch-note.md');
    const sampleUrl = ['https:', '', 'aimake.cc', 'cli-test'].join('/');

    try {
      await fs.mkdir(socialDir, { recursive: true });
      await fs.writeFile(
        mdFile,
        `# 本地发布工作流\n\n**Aimake CLI** 支持 10 平台自动编译与预检。详情：${sampleUrl}\n`,
        'utf8'
      );
      await saveV3Assets(tmpWs, {
        assets: [
          {
            id: 'asset-cli-1',
            kind: 'video',
            title: 'CLI Demo Video',
            productId: 'aimake-studio',
            sourcePlatform: 'local',
            locale: 'zh-CN',
            filePath: path.join(tmpWs, 'demo.mp4'),
            linkedWorkId: 'work-cli-1',
            status: 'review',
            publishCopies: {},
            receipts: [],
            updatedAt: new Date().toISOString(),
          },
        ],
      });

      // 1. aimake style list --json
      const styleRes = await runCliJson(['style', 'list', '--workspace', tmpWs, '--json']);
      expect(styleRes.ok).toBe(true);
      expect(Number(styleRes.total)).toBeGreaterThanOrEqual(18);

      // 2. aimake pack compile --unverified-youtube --out <outDir> --json
      const compileRes = await runCliJson([
        'pack', 'compile', mdFile,
        '--platforms', 'wechat,zhihu,x,youtube,bluesky',
        '--style', 'apple-dark-keynote',
        '--unverified-youtube',
        '--out', outDir,
        '--json',
      ]);
      expect(compileRes.ok).toBe(true);
      const bundle = compileRes.bundle as { packages: Record<string, { body: string; mainPost?: string }> };
      expect(bundle.packages.zhihu.body).not.toContain('**');
      expect(bundle.packages.youtube.body).not.toMatch(/https?:\/\//);
      expect(bundle.packages.x.mainPost).not.toMatch(/https?:\/\//);

      // 3. aimake receipt record with --asset-id & --workspace dual-write
      const editUrl = ['https:', '', 'creator.douyin.com', 'draft', '77'].join('/');
      const recRes = await runCliJson([
        'receipt', 'record', 'work-cli-1',
        '--platform', '抖音',
        '--status', 'draft',
        '--draft-id', 'dy-77',
        '--edit-url', editUrl,
        '--asset-id', 'asset-cli-1',
        '--workspace', tmpWs,
        '--dir', socialDir,
        '--json',
      ]);
      expect(recRes.ok).toBe(true);
      expect(recRes.syncedAssetId).toBe('asset-cli-1');

      // 4. aimake receipt pending --json
      const pendingRes = await runCliJson(['receipt', 'pending', '--dir', socialDir, '--json']);
      expect(pendingRes.ok).toBe(true);
      expect(pendingRes.count).toBe(1);

      // 5. Verify v3-assets.json dual-write preserved human reviewer-owned fields untouched
      const updatedStore = await loadV3Assets(tmpWs);
      const asset = updatedStore.assets.find((a) => a.id === 'asset-cli-1');
      expect(asset?.receipts).toHaveLength(1);
      expect(asset?.receipts[0].channel).toBe('douyin');
      expect(asset?.receipts[0].draftId).toBe('dy-77');
      expect(asset?.rating).toBeUndefined();
      expect(asset?.favorite).toBeUndefined();
      expect(asset?.readyToPublish).toBeUndefined();
    } finally {
      await fs.rm(tmpWs, { recursive: true, force: true });
    }
  });

  it('escapes WeChat fenced code blocks/quotes and Dev.to YAML backslashes/newlines cleanly', () => {
    const html = compileMarkdownToInlineHtml("It's a test\n\n```ts\nconst x = '<a>';\n```");
    expect(html).toContain('&#39;');
    expect(html).toContain('<pre ');
    expect(html).toContain('&lt;a&gt;');
    expect(html).not.toContain('```');

    const devto = compileSinglePlatform(
      {
        workId: 'test-yaml-escape',
        title: 'WorkDeck \\ "CLI"\nPipeline',
        body: 'Ship faster with WorkDeck and Aimake CLI.',
        tags: ['dev', 'ai'],
        coverPaths: ['https://example.com/cover.png'],
      },
      'devto'
    );
    expect(devto.frontmatterMarkdown).toContain('title: "WorkDeck \\\\ \\"CLI\\" Pipeline"');
    expect(devto.preflight.ok).toBe(true);
  });
});

describe('codex review regressions for publish compiler', () => {
  it('keeps placeholder and URL preflight stable across repeated lint calls', () => {
    const input = {
      workId: 'repeat-lint',
      title: 'Repeat lint',
      body: 'Draft still has [TODO] and see https://example.com/demo',
      accountProfiles: { youtube: { platform: 'youtube', verified: false } },
      channelOverrides: { x: { body: 'Launch https://example.com/demo' } },
    };
    const firstDevto = compileSinglePlatform({ ...input, body: 'Draft still has [TODO]' }, 'devto');
    const secondDevto = compileSinglePlatform({ ...input, body: 'Draft still has [TODO]' }, 'devto');
    expect(firstDevto.preflight.issues.some((i) => i.code === 'UNRESOLVED_PLACEHOLDER')).toBe(true);
    expect(secondDevto.preflight.issues.some((i) => i.code === 'UNRESOLVED_PLACEHOLDER')).toBe(true);

    const firstX = compileSinglePlatform(input, 'x');
    const secondX = compileSinglePlatform(input, 'x');
    expect(firstX.preflight.issues.some((i) => i.code === 'X_MAIN_POST_CONTAINS_URL')).toBe(true);
    expect(secondX.preflight.issues.some((i) => i.code === 'X_MAIN_POST_CONTAINS_URL')).toBe(true);

    const firstYt = compileSinglePlatform({
      ...input,
      channelOverrides: { youtube: { body: 'Forced link https://example.com/demo' } },
    }, 'youtube');
    const secondYt = compileSinglePlatform({
      ...input,
      channelOverrides: { youtube: { body: 'Forced link https://example.com/demo' } },
    }, 'youtube');
    expect(firstYt.preflight.issues.some((i) => i.code === 'YOUTUBE_UNVERIFIED_HTTPS_LINK')).toBe(true);
    expect(secondYt.preflight.issues.some((i) => i.code === 'YOUTUBE_UNVERIFIED_HTTPS_LINK')).toBe(true);
  });

  it('keeps the scanned video when channel overrides only carry cover images', () => {
    for (const platform of ['youtube', 'bilibili', 'douyin'] as const) {
      const pkg = compileSinglePlatform({
        workId: 'video-override',
        title: 'Video work',
        body: 'Video description',
        coverImage: 'cover.png',
        videoPath: 'demo.mp4',
        channelOverrides: {
          [platform]: { mediaPaths: ['cover.png'], coverPaths: ['cover.png'] },
        },
      }, platform);
      expect(pkg.mediaPaths).toEqual(['demo.mp4']);
    }
  });

  it('renders Markdown images before converting ordinary links', () => {
    const html = compileMarkdownToInlineHtml('See ![chart](https://example.org/chart.png) and [docs](https://example.org/docs).');
    expect(html).toContain('<img src="https://example.org/chart.png" alt="chart"');
    expect(html).not.toContain('!chart');
    expect(html).toContain('docs (https://example.org/docs)');
  });

  it('flags bare relative Dev.to image paths', () => {
    for (const body of ['![chart](images/chart.png)', '![chart](chart.png)']) {
      const pkg = compileSinglePlatform({ workId: 'devto-rel', title: 'Relative image', body }, 'devto');
      expect(pkg.preflight.issues.some((i) => i.code === 'DEVTO_LOCAL_IMAGE_PATH')).toBe(true);
    }
    const remote = compileSinglePlatform({
      workId: 'devto-remote',
      title: 'Remote image',
      body: '![chart](https://example.org/chart.png)',
    }, 'devto');
    expect(remote.preflight.issues.some((i) => i.code === 'DEVTO_LOCAL_IMAGE_PATH')).toBe(false);
  });
});
