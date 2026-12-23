import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { mountContentSource } from '../src/studio/content-source-scanner.js';
import { scanCreatorWorks } from '../src/studio/works-hub.js';
import {
  applyParagraphReplacement,
  applyParagraphSuggestion,
  createParagraphSuggestion,
  deriveWorkFromSource,
  linkWorkMedia,
  loadWorkEditorState,
  parseMarkdownSections,
  rejectParagraphSuggestion,
  saveWorkEditorContent,
  undoWorkEditor,
  unlinkWorkMedia,
} from '../src/studio/work-editor.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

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
      const rel = path.relative(rootDir, full).split(path.sep).join('/');
      if (e.isDirectory()) await walk(full);
      else if (e.isFile()) {
        const buf = await fs.readFile(full);
        out[rel] = crypto.createHash('sha256').update(buf).digest('hex');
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

describe('Aimake BYOA C: Unified editor, read-only source derivation, lossless Markdown & conflict guard', () => {
  it('derives an independent workspace draft from a read-only mounted book chapter with zero writes to source dir', async () => {
    const ws = await makeTempDir('byoa-c-ws-');
    const src = await makeTempDir('byoa-c-src-');

    const ch2Raw = [
      '---',
      'title: 第二章 系统边界',
      'author: Synthetic Author',
      '---',
      '',
      '# 第二章 系统边界',
      '',
      '原稿第一段保持原样[^1]。',
      '',
      '```ts',
      'const untouched = 42;',
      '```',
      '',
      '$$',
      'E = mc^2',
      '$$',
      '',
      '<CustomDiagram mode="safe" />',
      '',
      '[^1]: 脚注说明：原始来源边界。',
    ].join('\n');

    await writeFileEnsured(path.join(src, 'book', 'README.md'), '# 合成架构书\n');
    await writeFileEnsured(path.join(src, 'book', 'ch01.md'), '# 第一章 引言\n引言内容。\n');
    await writeFileEnsured(path.join(src, 'book', 'ch02.md'), ch2Raw);
    await writeFileEnsured(path.join(src, 'book', 'manifest.txt'), '# Shared reading order\nch01.md\nch02.md\n');

    const beforeHashes = await hashTree(src);
    const mounted = await mountContentSource({ workspaceDir: ws, dirPath: src, label: '合成书库', accessTier: 'local_agent' });
    const book = mounted.works.find((w) => w.kind === 'book');
    expect(book).toBeTruthy();

    // Direct edit of mounted read-only source must be blocked
    await expect(loadWorkEditorState({ workspaceDir: ws, workId: book!.workId })).rejects.toThrow(/strictly read-only/i);

    // Derive chapter 2 into independent workspace draft
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: book!.workId,
      chapterPath: 'book/ch02.md',
    });

    expect(derived.sourceReadOnlyPreserved).toBe(true);
    expect(derived.derivedFrom.sourceId).toBe(mounted.sourceId);
    expect(derived.derivedFrom.chapterPath).toBe('book/ch02.md');
    expect(derived.derivedFrom.accessTier).toBe('local_agent');
    expect(derived.editorState.content).toBe(ch2Raw);
    expect(derived.editorState.mdxExecuted).toBe(false);
    expect(derived.editorState.mdxPlaceholders.map((m) => m.tagName)).toContain('CustomDiagram');
    expect(derived.editorState.footnotes.length).toBe(1);
    expect(derived.editorState.footnotes[0].id).toBe('1');
    expect(derived.editorState.outline.some((o) => o.title === '第二章 系统边界')).toBe(true);

    // Bridge check: workspace works scanner immediately sees the derived draft (solving 143 sources vs 0 works)
    const scanned = await scanCreatorWorks({ workspaceDir: ws, bypassCache: true });
    expect(scanned.works.length).toBe(1);
    expect(scanned.works[0].workId).toBe(derived.slug);

    // Original source directory must have ZERO writes
    const afterHashes = await hashTree(src);
    expect(afterHashes).toEqual(beforeHashes);
  });

  it('supports lossless single-paragraph suggestion accept/reject, multi-step undo, 409 external conflict, and media linking', async () => {
    const ws = await makeTempDir('byoa-c-ws-edit-');
    const src = await makeTempDir('byoa-c-src-edit-');

    const originalMd = [
      '---',
      'slug: lossless-demo',
      '---',
      '',
      '# 标题一',
      '',
      '第一段原文，需要润色。',
      '',
      '```python',
      'print("keep verbatim")',
      '```',
      '',
      '第二段原文，保持不变。',
    ].join('\n');

    await writeFileEnsured(path.join(src, 'article.md'), originalMd);
    const beforeHashes = await hashTree(src);

    const mounted = await mountContentSource({ workspaceDir: ws, dirPath: src, label: '文章源' });
    const derived = await deriveWorkFromSource({
      workspaceDir: ws,
      sourceWorkId: mounted.works[0].workId,
    });

    const parsed = parseMarkdownSections(originalMd);
    const p1 = parsed.paragraphs.find((p) => p.rawText.includes('第一段原文'));
    expect(p1).toBeTruthy();

    // Lossless splice preserves untouched blocks verbatim
    const spliced = applyParagraphReplacement(originalMd, p1!.paragraphId, '第一段润色后版本。');
    expect(spliced.updated).toContain('slug: lossless-demo');
    expect(spliced.updated).toContain('print("keep verbatim")');
    expect(spliced.updated).toContain('第二段原文，保持不变。');

    // Create two suggestions: accept one, reject one
    const sug1 = await createParagraphSuggestion({
      workspaceDir: ws,
      workId: derived.workId,
      paragraphId: p1!.paragraphId,
      proposedText: '第一段：经过实测验证后的精确描述。',
      reason: '补充实测口径',
    });
    const sug2 = await createParagraphSuggestion({
      workspaceDir: ws,
      workId: derived.workId,
      paragraphId: p1!.paragraphId,
      proposedText: '不需要的夸张口号。',
      reason: '口号化改写',
    });

    const rejectedState = await rejectParagraphSuggestion({
      workspaceDir: ws,
      workId: derived.workId,
      suggestionId: sug2.id,
    });
    expect(rejectedState.suggestions.find((s) => s.id === sug2.id)?.status).toBe('rejected');

    const applied = await applyParagraphSuggestion({
      workspaceDir: ws,
      workId: derived.workId,
      suggestionId: sug1.id,
      expectedBaseHash: derived.editorState.diskHash,
    });
    expect(applied.ok).toBe(true);
    if (applied.ok) {
      expect(applied.state.content).toContain('第一段：经过实测验证后的精确描述。');
      expect(applied.state.content).toContain('print("keep verbatim")');
      expect(applied.state.undoDepth).toBe(1);
    }

    // Undo restores exact original bytes
    const undone = await undoWorkEditor({ workspaceDir: ws, workId: derived.workId });
    expect(undone.undone).toBe(true);
    expect(undone.state.content).toBe(originalMd);

    // Simulate external disk edit on workspace derivative draft -> save with stale hash returns 409 conflict
    const staleHash = undone.state.diskHash;
    await fs.writeFile(derived.filePath, originalMd + '\n\n外部编辑器新增段落。', 'utf-8');
    const conflictRes = await saveWorkEditorContent({
      workspaceDir: ws,
      workId: derived.workId,
      content: originalMd + '\n\n浏览器拟保存段落。',
      expectedBaseHash: staleHash,
    });
    expect(conflictRes.ok).toBe(false);
    if (!conflictRes.ok) {
      expect(conflictRes.conflict.status).toBe(409);
      expect(conflictRes.conflict.localContent).toContain('外部编辑器新增段落');
      expect(conflictRes.conflict.proposedContent).toContain('浏览器拟保存段落');
    }

    // Media pointer link & unlink
    const linked = await linkWorkMedia({
      workspaceDir: ws,
      workId: derived.workId,
      role: 'final',
      relativePath: 'media/final-demo.mp4',
      timecode: '00:12-00:45',
      scriptNote: '开场演示片段',
    });
    expect(linked.linkedMedia.length).toBe(1);
    expect(linked.linkedMedia[0].timecode).toBe('00:12-00:45');

    const unlinked = await unlinkWorkMedia({
      workspaceDir: ws,
      workId: derived.workId,
      mediaId: linked.linkedMedia[0].id,
    });
    expect(unlinked.linkedMedia.length).toBe(0);

    // Original source dir still completely untouched
    expect(await hashTree(src)).toEqual(beforeHashes);
  });

  it('renders V3 Hub HTML with valid JS syntax, 基于此稿创作 action, dark theme & responsive editor rules', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('基于此稿创作');
    expect(html).toContain('btn-derive-from-source');
    expect(html).toContain('btn-theme-toggle');
    expect(html).toContain('editor-raw-textarea');
    expect(html).toContain('[data-theme="dark"]');
    expect(html).toContain('@media (max-width: 1199px)');
    expect(html).toContain('@media (max-width: 799px)');
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(scriptMatch).toBeTruthy();
    expect(() => new Function(scriptMatch![1])).not.toThrow();
  });
});

it('derives the entire text and protects other editors on undo', async () => {
  const workspaceDir = await makeTempDir('studio-review-');
  const dirPath = await makeTempDir('studio-long-');
  const text = '# 长文\n\n' + '一'.repeat(61000) + '\n尾声';
  await writeFileEnsured(path.join(dirPath, 'article.md'), text);
  const mount = await mountContentSource({ workspaceDir, dirPath, label: '书稿' });
  const d = await deriveWorkFromSource({ workspaceDir, sourceWorkId: mount.works[0].workId });
  expect(d.editorState.content.length).toBe(text.length);
  expect(d.editorState.content).toBe(text);
  const opts = { workspaceDir, workId: d.workId };
  await saveWorkEditorContent({ ...opts, content: '一稿', expectedBaseHash: d.editorState.diskHash });
  await expect(undoWorkEditor({ ...opts, expectedBaseHash: d.editorState.diskHash })).rejects.toThrow('已更新');
  await fs.appendFile(d.filePath, '外部修改');
  await expect(undoWorkEditor(opts)).rejects.toThrow('已更新');
  expect(await fs.readFile(d.filePath, 'utf8')).toBe('一稿外部修改');
  expect((await loadWorkEditorState(opts)).undoDepth).toBe(1);
});

it('keeps mounted sources inside the workspace read only', async () => {
  const workspaceDir = await makeTempDir('studio-nested-');
  const dirPath = path.join(workspaceDir, 'originals');
  await writeFileEnsured(path.join(dirPath, 'article.md'), '# 旧稿');
  const mount = await mountContentSource({ workspaceDir, dirPath, label: '书稿' });
  await expect(loadWorkEditorState({ workspaceDir, workId: mount.works[0].workId })).rejects.toThrow('read-only');
});
