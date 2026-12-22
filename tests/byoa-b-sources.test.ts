import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  detachContentSource,
  exportSourceRegistry,
  listMountedSources,
  mountContentSource,
  previewContentSource,
  queryMountedSourceItems,
  readMountedItemContent,
  remapSourceRegistry,
  rescanContentSource,
} from '../src/studio/content-source-scanner.js';
import { startStudioServer } from '../src/studio/studio-server.js';

const tmpDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

async function writeFileEnsured(filePath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf-8');
}

async function hashTree(rootDir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (dir: string) => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      const lst = await fs.lstat(full);
      if (lst.isSymbolicLink()) continue;
      if (lst.isDirectory()) {
        await walk(full);
      } else if (lst.isFile()) {
        const buf = await fs.readFile(full);
        out[path.relative(rootDir, full)] = crypto.createHash('sha256').update(buf).digest('hex');
      }
    }
  };
  await walk(rootDir);
  return out;
}

afterEach(async () => {
  while (tmpDirs.length > 0) {
    const d = tmpDirs.pop()!;
    await fs.rm(d, { recursive: true, force: true }).catch(() => {});
  }
});

describe('Aimake BYOA B: Read-only local & Git content sources', () => {
  it('excludes sensitive hidden dirs (.ssh/anything.md) and rejects direct mounting of sensitive roots', async () => {
    const ws = await makeTempDir('byoa-b-ws-sens-');
    const srcDir = await makeTempDir('byoa-b-src-sens-');

    // Synthetic sensitive hidden dir inside a normal source
    await writeFileEnsured(path.join(srcDir, '.ssh', 'anything.md'), '# Fake key note\nShould never be indexed');
    await writeFileEnsured(path.join(srcDir, '.aws', 'notes.md'), '# Fake aws note');
    await writeFileEnsured(path.join(srcDir, '.env'), 'SECRET_TOKEN=synthetic');
    await writeFileEnsured(path.join(srcDir, 'backup', 'old-draft.md'), '# Backup draft');
    await writeFileEnsured(path.join(srcDir, '普通随笔.md'), '# 普通随笔\n\n## 背景\n内容A\n\n## 总结\n内容B\n');
    await writeFileEnsured(
      path.join(srcDir, '一本旅行书.md'),
      '# 一本旅行书\n\n## 第一章 出发\n旅途开始。\n\n## 第二章 抵达\n到达目的地。\n'
    );
    await writeFileEnsured(
      path.join(srcDir, 'explicit-book.md'),
      '---\nkind: book\ntitle: 显式书稿\n---\n\n## 导言\n正文一\n'
    );

    const preview = await previewContentSource({ workspaceDir: ws, dirPath: srcDir });
    const relPaths = preview.works.map((w) => w.relativePath);
    expect(relPaths).not.toContain('.ssh/anything.md');
    expect(relPaths).not.toContain('.aws/notes.md');
    expect(relPaths).not.toContain('backup/old-draft.md');
    expect(preview.counts.ignoredCount).toBeGreaterThanOrEqual(4);

    // Chinese chapter single-file book vs regular article vs explicit kind: book
    const travelBook = preview.works.find((w) => w.relativePath === '一本旅行书.md');
    expect(travelBook?.kind).toBe('book');
    expect(travelBook?.chapterCount).toBe(2);

    const explicitBook = preview.works.find((w) => w.relativePath === 'explicit-book.md');
    expect(explicitBook?.kind).toBe('book');

    const regularArticle = preview.works.find((w) => w.relativePath === '普通随笔.md');
    expect(regularArticle?.kind).toBe('article');

    // Direct mount/preview of synthetic sensitive roots MUST be rejected
    const fakeSshRoot = path.join(srcDir, '.ssh');
    const fakeAwsRoot = path.join(srcDir, '.aws');
    await expect(previewContentSource({ workspaceDir: ws, dirPath: fakeSshRoot })).rejects.toThrow(/Access denied/i);
    await expect(mountContentSource({ workspaceDir: ws, dirPath: fakeAwsRoot })).rejects.toThrow(/Access denied/i);
  });

  it('mounts mixed monorepo with manifest book, 141 multilingual MDX, 200+ categorized media, LFS pointers, symlink rejection and zero source writes', async () => {
    const ws = await makeTempDir('byoa-b-ws-mono-');
    const mono = await makeTempDir('byoa-b-mono-');
    const outside = await makeTempDir('byoa-b-outside-');
    await writeFileEnsured(path.join(outside, 'leak.md'), '# Outside Secret');

    // 1) Manifest book with cross-dir docs & license
    await writeFileEnsured(
      path.join(mono, 'book', 'manifest.txt'),
      '# Agent Systems Book\n@front book/preface.md\n@part Part One\ndocs/ch01.md\ndocs/ch02.md\n'
    );
    await writeFileEnsured(path.join(mono, 'book', 'preface.md'), '# Preface\nFront matter.');
    await writeFileEnsured(path.join(mono, 'docs', 'ch01.md'), '# Chapter 1\nCore architecture.');
    await writeFileEnsured(path.join(mono, 'docs', 'ch02.md'), '# Chapter 2\nEvaluation.');
    await writeFileEnsured(path.join(mono, 'book', 'LICENSE-CONTENT.md'), 'CC-BY-4.0 Synthetic Author');

    // 2) 141 multilingual MDX + content/sources separation
    for (let i = 1; i <= 70; i++) {
      const slug = `post-${String(i).padStart(3, '0')}`;
      await writeFileEnsured(
        path.join(mono, 'content', 'docs', 'zh', `${slug}.mdx`),
        `---\ntitle: 中文文章 ${i}\n---\n<CalloutBox>Alert ${i}</CalloutBox>\n{(() => { throw new Error('MDX_MUST_NOT_EXECUTE'); })()}\n`
      );
      await writeFileEnsured(
        path.join(mono, 'content', 'docs', 'en', `${slug}.mdx`),
        `---\ntitle: English Post ${i}\n---\n<DemoCard id="${i}" />\nBody ${i}\n`
      );
    }
    await writeFileEnsured(
      path.join(mono, 'content', 'docs', 'zh', 'post-071.mdx'),
      '---\ntitle: 中文文章 71\n---\nExtra article 141\n'
    );
    await writeFileEnsured(
      path.join(mono, 'content', 'docs', 'guide.mdx'),
      '---\ntitle: 使用指南\n---\n中文指南正文\n'
    );
    await writeFileEnsured(
      path.join(mono, 'content', 'docs', 'guide-en.mdx'),
      '---\ntitle: Usage Guide\n---\nEnglish guide body\n'
    );
    await writeFileEnsured(
      path.join(mono, 'content', 'sources', 'raw-notes.md'),
      '# Source Evidence\nInternal reference only.'
    );

    // 3) 204 media files across raw/subtitle/preview/final + LFS pointer
    const lfsPayload =
      'version https://git-lfs.github.com/spec/v1\noid sha256:4d7a214614ab2935c943f9e0ff69d22eadbb8f32b1258daaa5e2ca24d17e2393\nsize 12345678\n';
    for (let i = 1; i <= 60; i++) {
      await writeFileEnsured(path.join(mono, 'media', 'raw', `clip-${i}.mp4`), i <= 10 ? lfsPayload : 'RAW');
      await writeFileEnsured(path.join(mono, 'media', 'subtitles', `clip-${i}.srt`), '1\n00:00:00,000 --> 00:00:01,000\nHi\n');
    }
    for (let i = 1; i <= 42; i++) {
      await writeFileEnsured(path.join(mono, 'media', 'previews', `prev-${i}.mp4`), 'PREV');
      await writeFileEnsured(path.join(mono, 'media', 'final', `final-${i}.mp4`), 'FINAL');
    }

    // 4) POST-PACK & escaping symlink
    await writeFileEnsured(path.join(mono, 'social-works', 'launch-pack', 'POST-PACK.md'), '# Launch Pack\n\n## 小红书\n正文');
    await fs.symlink(path.join(outside, 'leak.md'), path.join(mono, 'escape-link.md'));

    const beforeHashes = await hashTree(mono);

    const snap = await mountContentSource({
      workspaceDir: ws,
      dirPath: mono,
      label: 'Mixed Monorepo',
      subpathRules: [
        { subpath: 'book', projectId: 'proj-book' },
        { subpath: 'content/docs', projectId: 'proj-blog' },
      ],
    });

    // Chapters are NOT counted as independent works; media is NOT counted as works
    expect(snap.counts.books).toBe(1);
    expect(snap.counts.articles).toBe(143);
    expect(snap.counts.workPacks).toBe(1);
    expect(snap.counts.sourceDocs).toBe(1);
    expect(snap.counts.worksTotal).toBe(146);
    expect(snap.counts.mediaTotal).toBe(204);
    expect(snap.counts.mediaByRole).toEqual({ raw: 60, subtitle: 60, preview: 42, final: 42 });
    expect(snap.counts.lfsPointers).toBe(10);
    expect(snap.counts.rejectedSymlinks).toBe(1);

    const bookWork = snap.works.find((w) => w.kind === 'book')!;
    expect(bookWork.projectId).toBe('proj-book');
    expect(bookWork.licenseMeta?.licenseFile).toBe('book/LICENSE-CONTENT.md');
    expect(bookWork.chapters?.filter((c) => c.section !== 'part').length).toBe(3);

    // Read a specific chapter & read MDX statically without execution
    const chContent = await readMountedItemContent({
      workspaceDir: ws,
      workId: bookWork.workId,
      chapterPath: 'docs/ch02.md',
    });
    expect(chContent.content).toContain('Evaluation.');
    expect(chContent.readOnly).toBe(true);

    const mdxWork = snap.works.find((w) => w.relativePath === 'content/docs/zh/post-001.mdx')!;
    expect(mdxWork.customComponents).toContain('CalloutBox');
    expect(mdxWork.localePair?.locale).toBe('zh');
    expect(mdxWork.localePair?.confirmed).toBe(false);
    expect(mdxWork.localePair?.pairedRelativePath).toBe('content/docs/en/post-001.mdx');
    const guideZh = snap.works.find((w) => w.relativePath === 'content/docs/guide.mdx')!;
    const guideEn = snap.works.find((w) => w.relativePath === 'content/docs/guide-en.mdx')!;
    expect(guideZh.siteRoute).toBe('/content/docs/guide');
    expect(guideEn.siteRoute).toBe('/content/docs/guide-en');
    expect(guideZh.localePair?.pairedRelativePath).toBe('content/docs/guide-en.mdx');
    expect(guideZh.localePair?.confirmed).toBe(false);
    expect(guideEn.localePair?.locale).toBe('en');
    expect(guideEn.localePair?.pairedRelativePath).toBe('content/docs/guide.mdx');
    const mdxRead = await readMountedItemContent({ workspaceDir: ws, workId: mdxWork.workId });
    expect(mdxRead.mdxExecuted).toBe(false);
    expect(mdxRead.format).toBe('mdx-static');
    expect(mdxRead.content).toContain('MDX_MUST_NOT_EXECUTE');

    // Paginated media & works queries
    const page1Media = await queryMountedSourceItems({
      workspaceDir: ws,
      sourceId: snap.sourceId,
      kind: 'media',
      page: 1,
      pageSize: 25,
    });
    expect(page1Media.total).toBe(204);
    expect(page1Media.items.length).toBe(25);
    expect(page1Media.totalPages).toBe(9);

    // 10 consecutive rescans stay 100% idempotent
    const baselineIds = new Map(snap.works.map((w) => [w.relativePath, w.workId]));
    for (let r = 0; r < 10; r++) {
      const res = await rescanContentSource(ws, snap.sourceId);
      expect(res.sources[0].counts.worksTotal).toBe(146);
      for (const w of res.sources[0].works) {
        expect(w.workId).toBe(baselineIds.get(w.relativePath));
      }
    }

    // Source directory files are 100% byte-for-byte untouched
    const afterHashes = await hashTree(mono);
    expect(afterHashes).toEqual(beforeHashes);
  });

  it('handles identical-slug swap, disconnect/reconnect, move/rename, nested root dedup, external edit, offline snapshot & registry remap', async () => {
    const ws = await makeTempDir('byoa-b-ws-life-');
    const rootA = await makeTempDir('byoa-b-rootA-');
    const rootB = await makeTempDir('byoa-b-rootB-');
    const nestedChild = path.join(rootA, 'sub-mounted');

    await writeFileEnsured(path.join(rootA, 'same-slug', 'POST-PACK.md'), '# Pack From A\nUnique body A');
    await writeFileEnsured(path.join(nestedChild, 'child-note.md'), '# Child Note\nInside nested root');
    await writeFileEnsured(path.join(rootB, 'same-slug', 'POST-PACK.md'), '# Pack From B\nUnique body B');
    await writeFileEnsured(path.join(rootB, 'movable.md'), '# Movable Doc\nUnique fingerprint content 9911');

    const snapA = await mountContentSource({ workspaceDir: ws, dirPath: rootA, label: 'Root A' });
    const snapB = await mountContentSource({ workspaceDir: ws, dirPath: rootB, label: 'Root B' });
    const idA = snapA.works.find((w) => w.relativePath === 'same-slug')!.workId;
    const idB = snapB.works.find((w) => w.relativePath === 'same-slug')!.workId;
    const movableId = snapB.works.find((w) => w.relativePath === 'movable.md')!.workId;
    expect(idA).not.toBe(idB);

    // Mount nested child root -> parent rescans and deduplicates child-note.md
    const snapChild = await mountContentSource({ workspaceDir: ws, dirPath: nestedChild, label: 'Nested Child' });
    expect(snapChild.works.some((w) => w.relativePath === 'child-note.md')).toBe(true);
    const parentItems = await queryMountedSourceItems({ workspaceDir: ws, sourceId: snapA.sourceId, kind: 'all' });
    expect(parentItems.items.some((w: any) => w.relativePath.includes('child-note.md'))).toBe(false);
    const parentMissing = await queryMountedSourceItems({ workspaceDir: ws, sourceId: snapA.sourceId, kind: 'all', availability: 'missing' });
    expect(parentMissing.total).toBe(0);

    // Detach Root A -> Root B workId stays untouched; remount Root A -> reuses exact idA
    await detachContentSource(ws, snapA.sourceId);
    const rescanB = await rescanContentSource(ws, snapB.sourceId);
    expect(rescanB.sources[0].works.find((w) => w.relativePath === 'same-slug')!.workId).toBe(idB);

    const remountA = await mountContentSource({ workspaceDir: ws, dirPath: rootA, label: 'Root A' });
    expect(remountA.works.find((w) => w.relativePath === 'same-slug')!.workId).toBe(idA);

    // Move/rename movable.md inside Root B -> preserves movableId
    await fs.rename(path.join(rootB, 'movable.md'), path.join(rootB, 'moved-doc.md'));
    const afterMove = await rescanContentSource(ws, snapB.sourceId);
    const moved = afterMove.sources[0].works.find((w) => w.relativePath === 'moved-doc.md')!;
    expect(moved.workId).toBe(movableId);
    expect(moved.action).toBe('moved');
    expect(moved.movedFrom).toBe('movable.md');

    // External modification detection (never writes back)
    await writeFileEnsured(path.join(rootB, 'moved-doc.md'), '# Movable Doc\nEdited externally!');
    const afterEdit = await rescanContentSource(ws, snapB.sourceId);
    const edited = afterEdit.sources[0].works.find((w) => w.relativePath === 'moved-doc.md')!;
    expect(edited.externalModified).toBe(true);

    // Portable registry export contains zero absolute paths
    const exported = await exportSourceRegistry(ws);
    expect(JSON.stringify(exported)).not.toContain(rootA);
    expect(JSON.stringify(exported)).not.toContain(rootB);

    // Remap Root B to a relocated copy -> preserves workIds
    const relocatedB = await makeTempDir('byoa-b-relocatedB-');
    await fs.cp(rootB, relocatedB, { recursive: true });
    await fs.rm(rootB, { recursive: true, force: true });

    // First verify offline snapshot before remap
    const offlineCheck = await rescanContentSource(ws, snapB.sourceId);
    expect(offlineCheck.sources[0].status).toBe('offline');
    expect(offlineCheck.sources[0].snapshotAt).toBeTruthy();

    // Now remap to relocatedB -> back online with preserved workIds
    const remapped = await remapSourceRegistry(ws, { [snapB.sourceId]: relocatedB });
    expect(remapped.preservedWorkIds).toBeGreaterThanOrEqual(2);
    const listed = await listMountedSources(ws);
    expect(listed.sources.find((s) => s.sourceId === snapB.sourceId)?.status).toBe('active');
    const backRead = await readMountedItemContent({ workspaceDir: ws, workId: movableId });
    expect(backRead.content).toContain('Edited externally!');
  });

  it('serves HTTP /api/v3/sources/* endpoints with 403 sensitive-root guard and renders Sources UI without broken GitHub Projects button', async () => {
    const ws = await makeTempDir('byoa-b-ws-http-');
    const srcDir = await makeTempDir('byoa-b-src-http-');
    const fakeSsh = path.join(srcDir, '.ssh');
    await writeFileEnsured(path.join(fakeSsh, 'anything.md'), '# Hidden');
    await writeFileEnsured(
      path.join(srcDir, '一本旅行书.md'),
      '# 一本旅行书\n\n## 第一章 起点\n第一章正文。\n\n## 第二章 终点\n第二章正文。\n'
    );

    const deckPath = path.join(ws, 'sample.deck.md');
    await writeFileEnsured(deckPath, '# Sample Deck\n');
    const server = await startStudioServer({ deckPath, workspaceDir: ws, port: 0, open: false });
    try {
      // 403 on sensitive root
      const sensRes = await fetch(`${server.url}/api/v3/sources/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: fakeSsh }),
      });
      expect(sensRes.status).toBe(403);

      // Mount valid source
      const mountRes = await fetch(`${server.url}/api/v3/sources/mount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dirPath: srcDir, label: '旅行书目录' }),
      });
      expect(mountRes.status).toBe(200);
      const mounted = (await mountRes.json()) as any;
      const bookId = mounted.source.works[0].workId;

      // Read content via HTTP using canonical workId (never bare path)
      const contentRes = await fetch(`${server.url}/api/v3/sources/items/${encodeURIComponent(bookId)}/content`);
      expect(contentRes.status).toBe(200);
      const contentData = (await contentRes.json()) as any;
      expect(contentData.content).toContain('第一章正文');
      expect(contentData.mdxExecuted).toBe(false);

      // Verify /v3 HTML includes Sources nav + wizard modal and no broken GitHub Projects entry
      const html = await (await fetch(`${server.url}/v3`)).text();
      expect(html).toContain('data-view="sources"');
      expect(html).toContain('id="source-wizard-modal"');
      expect(html).not.toContain('GitHub Projects');
      const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
      expect(scriptMatch).toBeTruthy();
      expect(() => new Function(scriptMatch![1])).not.toThrow();
      expect(html).toContain('!state.insightsReport.lowConfidence ? state.insightsReport.kpis.pendingDecisionsCount : 0');
    } finally {
      await server.close();
    }
  });

  it('ignores manifest.txt instruction comments (# order / # Shared reading order) and prioritizes book/README.md or root label', async () => {
    const ws = await makeTempDir('byoa-b-ws-manifest-title-');
    const srcWithReadme = await makeTempDir('byoa-b-src-book-readme-');
    await writeFileEnsured(path.join(srcWithReadme, 'book', 'README.md'), '# 独立书稿：系统架构手记\n\n说明文本。\n');
    await writeFileEnsured(path.join(srcWithReadme, 'book', 'ch01.md'), '# 第一章 起源\n正文。\n');
    await writeFileEnsured(
      path.join(srcWithReadme, 'book', 'manifest.txt'),
      '# Shared reading order for EPUB & PDF\nch01.md\n'
    );

    const m1 = await mountContentSource({ workspaceDir: ws, dirPath: srcWithReadme, label: '架构书目录' });
    const book1 = m1.works.find((w) => w.kind === 'book');
    expect(book1).toBeTruthy();
    expect(book1?.title).toBe('独立书稿：系统架构手记');

    const srcWithoutReadme = await makeTempDir('byoa-b-src-book-noreadme-');
    await writeFileEnsured(path.join(srcWithoutReadme, 'book', 'ch01.md'), '# 第一章 序幕\n正文。\n');
    await writeFileEnsured(path.join(srcWithoutReadme, 'book', 'manifest.txt'), '# order\nch01.md\n');

    const m2 = await mountContentSource({ workspaceDir: ws, dirPath: srcWithoutReadme, label: '合成书稿根标签' });
    const book2 = m2.works.find((w) => w.kind === 'book');
    expect(book2).toBeTruthy();
    expect(book2?.title).toBe('合成书稿根标签');
  });
});
