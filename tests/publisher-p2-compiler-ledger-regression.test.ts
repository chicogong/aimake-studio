import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { describe, it, expect } from 'vitest';
import {
  normalizePlatformKey,
  parsePlatformList,
} from '../src/publisher/platform-registry.js';
import {
  compileSinglePlatform,
  measureXWeightedLength,
  splitXPostAndReply,
  stripMarkdownForZhihu,
} from '../src/publisher/platform-compiler.js';
import {
  normalizeLedgerFile,
  normalizeRawLedgerRecord,
} from '../src/studio/creator-ledger.js';
import {
  loadV3Brands,
  recordV3Receipt,
  saveV3Assets,
} from '../src/studio/v3-media-hub.js';

const execFileAsync = promisify(execFile);
const CLI_ENTRY = path.resolve(process.cwd(), 'dist/cli.js');
const PROTO = 'https://';

describe('Publisher compiler & CLI & receipt ledger P2 regressions (#224 / #223 / #222)', () => {
  // #224
  it('#224: URL extraction stops before Chinese punctuation and CJK characters', () => {
    const u1 = PROTO + 'example.com';
    const u2 = PROTO + 'example.com/guide';
    const res = splitXPostAndReply('发布通知', `欢迎体验 ${u1}，详细文档见 ${u2}！`);
    expect(res.firstReplyCopy).toContain(u1);
    expect(res.firstReplyCopy).toContain(u2);
    expect(res.firstReplyCopy).not.toContain(u1 + '，');
    expect(res.firstReplyCopy).not.toContain('guide！');
    expect(res.mainPost).toContain('欢迎体验');
    expect(res.mainPost).not.toContain(PROTO);
  });

  it('#224: X weighted length counts CJK & emoji as weight 2 and truncates without splitting surrogate pairs', () => {
    const longCjk = '中'.repeat(145);
    expect(measureXWeightedLength(longCjk)).toBe(290);
    const split = splitXPostAndReply('标题', longCjk);
    expect(measureXWeightedLength(split.mainPost)).toBeLessThanOrEqual(280);
    expect(split.mainPost).not.toContain('\uFFFD');

    const emojiPost = '🚀'.repeat(150);
    const emojiSplit = splitXPostAndReply('Launch', emojiPost);
    expect(measureXWeightedLength(emojiSplit.mainPost)).toBeLessThanOrEqual(280);
    expect(emojiSplit.mainPost).not.toContain('\uFFFD');
    expect(encodeURIComponent(emojiSplit.mainPost)).toBeTruthy();

    const pkg = compileSinglePlatform(
      {
        workId: 'x-cjk-test',
        title: 'Test',
        body: 'short',
        channelOverrides: { x: { body: '字'.repeat(150) } },
      },
      'x'
    );
    expect(pkg.preflight.ok).toBe(false);
    expect(pkg.preflight.issues.some((i) => i.code === 'X_MAIN_POST_OVER_280')).toBe(true);
  });

  it('#224: stripMarkdownForZhihu preserves fenced code block comments and operators verbatim', () => {
    const md = [
      '# 标题',
      '',
      '这里有 **加粗** 与 `inline`。',
      '',
      '```python',
      '# comment should stay intact',
      'x = 2**3**2',
      'y = __init__',
      '```',
    ].join('\n');
    const out = stripMarkdownForZhihu(md);
    expect(out).toContain('# comment should stay intact');
    expect(out).toContain('x = 2**3**2');
    expect(out).toContain('y = __init__');
    expect(out).not.toContain('**加粗**');
    expect(out).toContain('加粗');
  });

  it('#224: unverified YouTube strips protocol even when channelOverrides.youtube.body is populated', () => {
    const pkg = compileSinglePlatform(
      {
        workId: 'yt-unverified',
        title: 'Demo Video',
        body: 'Default body',
        accountProfiles: {
          youtube: {
            platform: 'youtube',
            verified: false,
            capabilities: { httpsLinksAllowed: false, customThumbnailAllowed: false },
          },
        },
        stripUnverifiedYoutubeLinks: true,
        channelOverrides: {
          youtube: {
            body: 'Watch full repo at ' + PROTO + 'example.com/repo',
          },
        },
      },
      'youtube'
    );
    expect(pkg.body).not.toMatch(/https?:\/\//i);
    expect(pkg.body).toContain('example.com/repo');
    expect(pkg.preflight.issues.some((i) => i.code === 'YOUTUBE_UNVERIFIED_HTTPS_LINK')).toBe(false);
  });

  it('#224: lintCompiledPackage enforces registry titleMax/bodyMax on douyin and youtube body', () => {
    const douyinPkg = compileSinglePlatform(
      {
        workId: 'dy-long',
        title: '标'.repeat(40),
        body: '正'.repeat(1100),
      },
      'douyin'
    );
    expect(douyinPkg.preflight.ok).toBe(false);
    expect(douyinPkg.preflight.issues.some((i) => i.code === 'DOUYIN_TITLE_OVER_30')).toBe(true);
    expect(douyinPkg.preflight.issues.some((i) => i.code === 'DOUYIN_BODY_OVER_1000')).toBe(true);

    const ytPkg = compileSinglePlatform(
      {
        workId: 'yt-long-body',
        title: 'Valid title',
        body: 'a'.repeat(5100),
      },
      'youtube'
    );
    expect(ytPkg.preflight.ok).toBe(false);
    expect(ytPkg.preflight.issues.some((i) => i.code === 'YOUTUBE_BODY_OVER_5000')).toBe(true);
  });

  // #223
  it('#223: normalizePlatformKey rejects Object.prototype keys and parsePlatformList throws on unknown platforms', () => {
    expect(normalizePlatformKey('constructor')).toBeNull();
    expect(normalizePlatformKey('toString')).toBeNull();
    expect(normalizePlatformKey('__proto__')).toBeNull();
    expect(() => parsePlatformList('foobar')).toThrow(/Unsupported platform/i);
    expect(() => parsePlatformList('xhs,foobar')).toThrow(/foobar/);
  });

  it('#223: loadV3Brands({ readOnly: true }) does not create workspace subdirectories', async () => {
    const tmpWs = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ro-brands-'));
    try {
      await loadV3Brands(tmpWs, { readOnly: true });
      const entries = await fs.readdir(tmpWs);
      expect(entries).toEqual([]);
    } finally {
      await fs.rm(tmpWs, { recursive: true, force: true });
    }
  });

  it('#223: CLI pack lint rejects unknown platforms, validates JSON input, and honors --platforms all override', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cli-p2-'));
    try {
      const jsonPath = path.join(tmpDir, 'work.json');
      await fs.writeFile(
        jsonPath,
        JSON.stringify({
          workId: 'json-work',
          title: 'Hello World',
          body: 'Simple clean body.',
          platforms: ['xhs', 'wechat'],
          images: ['/tmp/a.png', '/tmp/b.png', '/tmp/c.png'],
        }),
        'utf8'
      );

      let unknownFailed = false;
      try {
        await execFileAsync(process.execPath, [CLI_ENTRY, 'pack', 'lint', jsonPath, '-p', 'xhs,foobar', '-w', tmpDir], { env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' } });
      } catch (err: any) {
        unknownFailed = true;
        expect(err.code).toBe(2);
      }
      expect(unknownFailed).toBe(true);

      const { stdout } = await execFileAsync(
        process.execPath,
        [CLI_ENTRY, 'pack', 'compile', jsonPath, '--platforms', 'all', '-w', tmpDir, '--json'],
        { env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' } }
      );
      const parsed = JSON.parse(stdout);
      expect(Object.keys(parsed.bundle.packages).length).toBe(10);

      const entries = await fs.readdir(tmpDir);
      expect(entries).not.toContain('decks');
      expect(entries).not.toContain('covers');

      const badJsonPath = path.join(tmpDir, 'bad.json');
      await fs.writeFile(badJsonPath, '[1,2,3]', 'utf8');
      let badFailed = false;
      try {
        await execFileAsync(process.execPath, [CLI_ENTRY, 'pack', 'lint', badJsonPath, '-w', tmpDir], { env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' } });
      } catch (err: any) {
        badFailed = true;
        expect(err.code).toBe(2);
      }
      expect(badFailed).toBe(true);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  // #222
  it('#222: normalizeRawLedgerRecord preserves extra fields & numeric postId, and normalizeLedgerFile keeps unrecognized lines', async () => {
    const { event } = normalizeRawLedgerRecord({
      work_id: 'w-1',
      platform: 'wechat_mp',
      status: 'published',
      post_id: 987654321,
      customMeta: { campaign: 'launch-v2' },
    });
    expect(event).not.toBeNull();
    expect(event!.postId).toBe('987654321');
    expect((event as any).customMeta).toEqual({ campaign: 'launch-v2' });

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-ledger-norm-'));
    try {
      const ledgerPath = path.join(tmpDir, 'ledger.jsonl');
      const rawLines = [
        JSON.stringify({ work_id: 'w-1', platform: 'wechat_mp', status: 'drafted', postId: 42, extraTag: 'keep-me' }),
        'not-valid-json-line',
        JSON.stringify({ foo: 'bar-without-work-or-platform' }),
      ];
      await fs.writeFile(ledgerPath, rawLines.join('\n') + '\n', 'utf8');
      const res = await normalizeLedgerFile(ledgerPath);
      expect(res.normalizedCount).toBe(1);
      expect(res.skippedCount).toBe(2);

      const afterLines = (await fs.readFile(ledgerPath, 'utf8')).trim().split('\n');
      expect(afterLines.length).toBe(3);
      const first = JSON.parse(afterLines[0]);
      expect(first.workId).toBe('w-1');
      expect(first.platform).toBe('wechat');
      expect(first.postId).toBe('42');
      expect(first.extraTag).toBe('keep-me');
      expect(afterLines[1]).toBe('not-valid-json-line');
      expect(afterLines[2]).toBe(rawLines[2]);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('#222: recordV3Receipt preserves existing draft fields on later publish and preserves failed/archived statuses', async () => {
    const tmpWs = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-receipt-merge-'));
    try {
      await saveV3Assets(tmpWs, {
        assets: [
          {
            id: 'asset-1',
            kind: 'deck',
            title: 'Test Deck',
            locale: 'zh-CN',
            sourcePath: '/tmp/deck.md',
            status: 'review',
            publishCopies: {},
            receipts: [],
            updatedAt: new Date().toISOString(),
          },
        ],
      });

      const editUrl = PROTO + 'example.com/edit/123';
      const postUrl = PROTO + 'example.com/post/999';

      await recordV3Receipt(tmpWs, 'asset-1', {
        channel: 'xhs',
        status: 'drafted',
        draftId: 'draft-123',
        draftEditUrl: editUrl,
        firstReplyCopy: 'First reply link',
      });

      const afterPub = await recordV3Receipt(tmpWs, 'asset-1', {
        channel: 'xhs',
        status: 'published',
        url: postUrl,
      });
      expect(afterPub).not.toBeNull();
      const xhs = afterPub!.receipts.find((r) => r.channel === 'xhs')!;
      expect(xhs.status).toBe('published');
      expect(xhs.url).toBe(postUrl);
      expect(xhs.draftId).toBe('draft-123');
      expect(xhs.draftEditUrl).toBe(editUrl);
      expect(xhs.firstReplyCopy).toBe('First reply link');

      const afterFail = await recordV3Receipt(tmpWs, 'asset-1', {
        channel: 'xhs',
        status: 'failed',
        notes: 'Rate limited',
      });
      const xhsFailed = afterFail!.receipts.find((r) => r.channel === 'xhs')!;
      expect(xhsFailed.status).toBe('failed');
      expect(xhsFailed.url).toBe(postUrl);
      expect(xhsFailed.notes).toBe('Rate limited');
    } finally {
      await fs.rm(tmpWs, { recursive: true, force: true });
    }
  });
});
