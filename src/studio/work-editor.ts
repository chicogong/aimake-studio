import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  aimakeMetaDir,
  atomicWriteJson,
  loadDeviceSourceMap,
  loadWorkspaceIdentityManifest,
  manifestFilePath,
  resolveWorkIdentity,
  withWorkspaceLock,
  worksMetaDir,
  type BookChapterRef,
  type LinkedMediaPointer,
  type MediaRole,
  type SourceRef,
  type WorkRelationRecord,
} from './work-identity.js';
import {
  loadSourcesIndex,
  readMountedItemContent,
} from './content-source-scanner.js';
import { invalidateWorksScanCache, resolveCreatorContentDirs } from './works-hub.js';

export type EditorBlockKind =
  | 'frontmatter'
  | 'heading'
  | 'paragraph'
  | 'code'
  | 'math'
  | 'list'
  | 'blockquote'
  | 'table'
  | 'mdx_component';

export interface EditorParagraph {
  paragraphId: string;
  index: number;
  kind: EditorBlockKind;
  headingPath: string[];
  headingLevel?: number;
  startOffset: number;
  endOffset: number;
  startLine: number;
  endLine: number;
  rawText: string;
  mdxComponents?: string[];
}

export interface EditorOutlineItem {
  paragraphId: string;
  title: string;
  level: number;
  startLine: number;
  anchor: string;
}

export interface EditorFootnoteItem {
  id: string;
  label: string;
  startLine: number;
  paragraphId: string;
  text: string;
}

export interface EditorMdxPlaceholder {
  tagName: string;
  startLine: number;
  paragraphId: string;
  rawSnippet: string;
  executed: false;
}

export interface WorkParagraphSuggestion {
  id: string;
  paragraphId: string;
  baseHash: string;
  before: string;
  after: string;
  reason: string;
  author?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
}

export interface EditorUndoSnapshot {
  revId: string;
  contentHash: string;
  content: string;
  summary: string;
  createdAt: string;
}

export interface WorkLinkedMediaItem extends LinkedMediaPointer {
  sourceId?: string;
  label?: string;
  timecode?: string;
  scriptNote?: string;
  attachedAt: string;
}

export interface WorkEditorConflict {
  status: 409;
  message: string;
  baseHash: string;
  diskHash: string;
  baseContent: string;
  localContent: string;
  proposedContent: string;
  changedParagraphIds: string[];
}

export interface WorkEditorMetaFile {
  schemaVersion: 1;
  workId: string;
  filePathRel: string;
  lastSavedHash: string;
  lastSavedContent: string;
  suggestions: WorkParagraphSuggestion[];
  revisions: EditorUndoSnapshot[];
  linkedMedia: WorkLinkedMediaItem[];
  updatedAt: string;
}

export interface WorkEditorState {
  workId: string;
  slug: string;
  title: string;
  kind: string;
  filePath: string;
  relativePath: string;
  content: string;
  diskHash: string;
  lastSavedHash: string;
  externalModified: boolean;
  readOnly: false;
  mdxExecuted: false;
  derivedFrom?: SourceRef;
  licenseMeta?: WorkRelationRecord['licenseMeta'];
  chapters?: BookChapterRef[];
  missingChapters: BookChapterRef[];
  paragraphs: EditorParagraph[];
  outline: EditorOutlineItem[];
  footnotes: EditorFootnoteItem[];
  mdxPlaceholders: EditorMdxPlaceholder[];
  suggestions: WorkParagraphSuggestion[];
  undoDepth: number;
  linkedMedia: WorkLinkedMediaItem[];
  citations: SourceRef[];
  needsReviewParagraphs: string[];
  attributionMode?: 'personal' | 'product';
  brandId?: string;
  projectId?: string;
  productId?: string;
  releaseTag?: string;
}

export interface DeriveWorkFromSourceResult {
  workId: string;
  slug: string;
  title: string;
  workDir: string;
  filePath: string;
  derivedFrom: SourceRef;
  sourceReadOnlyPreserved: true;
  editorState: WorkEditorState;
}

function sha256Hex(input: string | Buffer, len?: number): string {
  const h = crypto.createHash('sha256').update(input).digest('hex');
  return len ? h.slice(0, len) : h;
}

function slugifyForDir(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/\.mdx?$/i, '')
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 48) || 'derived-work';
}

function editorMetaPath(workspaceDir: string, workId: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'editor', `${workId}.json`);
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function detectMdxTags(text: string): string[] {
  const found = new Set<string>();
  const re = /<([A-Z][A-Za-z0-9_.]*)\b[^>]*\/?>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    found.add(m[1]);
  }
  return Array.from(found);
}

/**
 * Lossless Markdown section & paragraph parser.
 * Every returned EditorParagraph carries exact [startOffset, endOffset) in the original string.
 * Splicing any single paragraph preserves all untouched bytes verbatim.
 */
export function parseMarkdownSections(raw: string): {
  paragraphs: EditorParagraph[];
  outline: EditorOutlineItem[];
  footnotes: EditorFootnoteItem[];
  mdxPlaceholders: EditorMdxPlaceholder[];
} {
  const paragraphs: EditorParagraph[] = [];
  const outline: EditorOutlineItem[] = [];
  const footnotes: EditorFootnoteItem[] = [];
  const mdxPlaceholders: EditorMdxPlaceholder[] = [];

  if (!raw) {
    return { paragraphs, outline, footnotes, mdxPlaceholders };
  }

  // Split into lines while tracking exact character offsets and line endings (\n or \r\n)
  interface LineSpan {
    text: string;
    rawWithEol: string;
    startOffset: number;
    endOffset: number; // excludes EOL for block end, or exact span
    endOffsetWithEol: number;
    lineNum: number; // 1-based
  }

  const lines: LineSpan[] = [];
  let cursor = 0;
  let lineNum = 1;
  while (cursor < raw.length) {
    const nlIdx = raw.indexOf('\n', cursor);
    if (nlIdx === -1) {
      const seg = raw.slice(cursor);
      lines.push({
        text: seg.replace(/\r$/, ''),
        rawWithEol: seg,
        startOffset: cursor,
        endOffset: raw.length,
        endOffsetWithEol: raw.length,
        lineNum,
      });
      cursor = raw.length;
    } else {
      const segWithEol = raw.slice(cursor, nlIdx + 1);
      const segNoNl = raw.slice(cursor, nlIdx).replace(/\r$/, '');
      lines.push({
        text: segNoNl,
        rawWithEol: segWithEol,
        startOffset: cursor,
        endOffset: nlIdx - (raw[nlIdx - 1] === '\r' ? 1 : 0),
        endOffsetWithEol: nlIdx + 1,
        lineNum,
      });
      cursor = nlIdx + 1;
      lineNum += 1;
    }
  }

  const headingStack: Array<{ level: number; title: string }> = [];
  const seenIds = new Map<string, number>();

  const makeParagraphId = (kind: EditorBlockKind, headingPath: string[], ordinal: number): string => {
    const key = `${kind}:${headingPath.join('/')}:${ordinal}`;
    const base = `p_${sha256Hex(key, 8)}`;
    const count = seenIds.get(base) || 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}_${count}`;
  };

  let i = 0;
  let ordinal = 0;

  // 1) Frontmatter block at very start
  if (lines.length > 0 && lines[0].text.trim() === '---') {
    let endIdx = -1;
    for (let j = 1; j < lines.length; j++) {
      if (lines[j].text.trim() === '---' || lines[j].text.trim() === '...') {
        endIdx = j;
        break;
      }
    }
    if (endIdx !== -1) {
      const startOffset = lines[0].startOffset;
      const endOffset = lines[endIdx].endOffset;
      const rawText = raw.slice(startOffset, endOffset);
      paragraphs.push({
        paragraphId: 'p_frontmatter',
        index: paragraphs.length,
        kind: 'frontmatter',
        headingPath: [],
        startOffset,
        endOffset,
        startLine: 1,
        endLine: lines[endIdx].lineNum,
        rawText,
      });
      i = endIdx + 1;
    }
  }

  while (i < lines.length) {
    // Skip blank separator lines
    if (lines[i].text.trim() === '') {
      i += 1;
      continue;
    }

    const startLineIdx = i;
    const first = lines[i].text;
    const trimmed = first.trim();
    let kind: EditorBlockKind = 'paragraph';
    let endLineIdx = i;
    let headingLevel: number | undefined;

    // Fenced code block
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      kind = 'code';
      const fenceChar = fenceMatch[1][0];
      const fenceLen = fenceMatch[1].length;
      const closeRe = new RegExp(`^\\s*${fenceChar === '`' ? '`' : '~'}{${fenceLen},}\\s*$`);
      i += 1;
      while (i < lines.length && !closeRe.test(lines[i].text)) {
        i += 1;
      }
      endLineIdx = Math.min(i, lines.length - 1);
      i = endLineIdx + 1;
    } else if (trimmed.startsWith('$$')) {
      // Display math block
      kind = 'math';
      if (trimmed.length > 2 && trimmed.endsWith('$$')) {
        endLineIdx = i;
        i += 1;
      } else {
        i += 1;
        while (i < lines.length && !lines[i].text.trim().endsWith('$$')) {
          i += 1;
        }
        endLineIdx = Math.min(i, lines.length - 1);
        i = endLineIdx + 1;
      }
    } else if (/^#{1,6}\s+/.test(trimmed)) {
      // ATX Heading
      kind = 'heading';
      const hm = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
      headingLevel = hm ? hm[1].length : 1;
      const title = hm ? hm[2].trim() : trimmed;
      while (headingStack.length > 0 && headingStack[headingStack.length - 1].level >= headingLevel) {
        headingStack.pop();
      }
      headingStack.push({ level: headingLevel, title });
      endLineIdx = i;
      i += 1;
    } else {
      // Collect contiguous non-blank lines, stopping before next fence/heading/math
      if (/^>\s?/.test(trimmed)) kind = 'blockquote';
      else if (/^(\s*[-*+]\s+|\s*\d+\.\s+)/.test(first)) kind = 'list';
      else if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1].text)) {
        kind = 'table';
      }
      i += 1;
      while (i < lines.length && lines[i].text.trim() !== '') {
        const nextTrim = lines[i].text.trim();
        if (/^#{1,6}\s+/.test(nextTrim) || /^(`{3,}|~{3,})/.test(nextTrim) || nextTrim.startsWith('$$')) {
          break;
        }
        endLineIdx = i;
        i += 1;
      }
    }

    const startOffset = lines[startLineIdx].startOffset;
    const endOffset = lines[endLineIdx].endOffset;
    const rawText = raw.slice(startOffset, endOffset);
    const mdxTags = kind === 'code' ? [] : detectMdxTags(rawText);
    if (mdxTags.length > 0 && kind === 'paragraph') {
      kind = 'mdx_component';
    }

    const headingPath = headingStack.map((h) => h.title);
    ordinal += 1;
    const paragraphId = makeParagraphId(kind, headingPath, ordinal);

    const block: EditorParagraph = {
      paragraphId,
      index: paragraphs.length,
      kind,
      headingPath,
      ...(headingLevel ? { headingLevel } : {}),
      startOffset,
      endOffset,
      startLine: lines[startLineIdx].lineNum,
      endLine: lines[endLineIdx].lineNum,
      rawText,
      ...(mdxTags.length > 0 ? { mdxComponents: mdxTags } : {}),
    };
    paragraphs.push(block);

    if (kind === 'heading' && headingLevel) {
      const title = headingStack[headingStack.length - 1]?.title || rawText.replace(/^#+\s*/, '');
      outline.push({
        paragraphId,
        title,
        level: headingLevel,
        startLine: block.startLine,
        anchor: slugifyForDir(title),
      });
    }

    if (mdxTags.length > 0) {
      for (const tagName of mdxTags) {
        mdxPlaceholders.push({
          tagName,
          startLine: block.startLine,
          paragraphId,
          rawSnippet: rawText.slice(0, 240),
          executed: false,
        });
      }
    }

    // Footnote definitions [^id]: text
    const fnMatch = rawText.match(/^\[\^([^\]]+)\]:\s*([\s\S]+)$/);
    if (fnMatch) {
      footnotes.push({
        id: fnMatch[1].trim(),
        label: `[^${fnMatch[1].trim()}]`,
        startLine: block.startLine,
        paragraphId,
        text: fnMatch[2].trim(),
      });
    }
  }

  return { paragraphs, outline, footnotes, mdxPlaceholders };
}

export function applyParagraphReplacement(
  raw: string,
  paragraphId: string,
  replacement: string
): { updated: string; paragraph: EditorParagraph } {
  const parsed = parseMarkdownSections(raw);
  const target = parsed.paragraphs.find((p) => p.paragraphId === paragraphId);
  if (!target) {
    throw new Error(`Paragraph not found: ${paragraphId}`);
  }
  const updated = raw.slice(0, target.startOffset) + replacement + raw.slice(target.endOffset);
  return { updated, paragraph: target };
}

async function resolveEditableWorkFile(
  workspaceDir: string,
  workIdOrSlug: string
): Promise<{
  workId: string;
  slug: string;
  title: string;
  kind: string;
  absFilePath: string;
  relativePath: string;
  relation?: WorkRelationRecord;
}> {
  const absWs = path.resolve(workspaceDir);

  // 1) Try canonical work-identity record first
  if (!workIdOrSlug || path.basename(workIdOrSlug) !== workIdOrSlug || ['.', '..'].includes(workIdOrSlug)) {
    throw new Error('无效作品标识');
  }
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const resolvedRel = await resolveWorkIdentity(absWs, workIdOrSlug);
  if (resolvedRel) {
    const rel = resolvedRel;
    if (manifest.sources.some((s) => s.sourceId === rel.sourceId && s.readOnly)) throw new Error('Source is strictly read-only');
    const deviceMap = await loadDeviceSourceMap(absWs);
    const srcRoot = deviceMap.roots[rel.sourceId];
    if (srcRoot) {
      const candidate = path.resolve(srcRoot, rel.relativePath);
      const realWs = await fs.realpath(absWs).catch(() => absWs);
      const realCand = await fs.realpath(candidate).catch(() => candidate);
      const isInsideWs = realCand === realWs || realCand.startsWith(realWs + path.sep);
      if (!isInsideWs) {
        throw new Error(
          `Source work "${rel.title}" is strictly read-only. Use "基于此稿创作" (deriveWorkFromSource) to create an independent workspace draft first.`
        );
      }
      if (await pathExists(candidate)) {
        const stat = await fs.stat(candidate);
        if (stat.isFile()) {
          return {
            workId: rel.workId,
            slug: rel.legacySlug,
            title: rel.title,
            kind: rel.kind,
            absFilePath: candidate,
            relativePath: path.relative(absWs, candidate).split(path.sep).join('/'),
            relation: rel,
          };
        }
        if (stat.isDirectory()) {
          const entries = await fs.readdir(candidate, { withFileTypes: true });
          const mdFiles = entries
            .filter((e) => e.isFile() && /\.md$/i.test(e.name))
            .map((e) => e.name)
            .sort();
          const preferred =
            mdFiles.find((n) => n.toLowerCase() === 'manuscript.md') ||
            mdFiles.find((n) => n.toLowerCase() === 'post-pack.md') ||
            mdFiles.find((n) => n.toLowerCase() === 'article.md') ||
            mdFiles[0];
          if (preferred) {
            const absFile = path.join(candidate, preferred);
            const realFile = await fs.realpath(absFile).catch(() => absFile);
            if (!realFile.startsWith(realWs + path.sep)) {
              throw new Error('Source is strictly read-only');
            }
            return {
              workId: rel.workId,
              slug: rel.legacySlug,
              title: rel.title,
              kind: rel.kind,
              absFilePath: absFile,
              relativePath: path.relative(absWs, absFile).split(path.sep).join('/'),
              relation: rel,
            };
          }
        }
      }
    }
  }

  // 2) Fallback: check workspace works/<slug>/ or social-works/<slug>/ directories
  const contentDirs = await resolveCreatorContentDirs({ workspaceDir: absWs });
  const slugCandidates = Array.from(
    new Set(
      [workIdOrSlug, resolvedRel?.legacySlug]
        .filter((s): s is string => Boolean(s && path.basename(s) === s && !['.', '..'].includes(s)))
    )
  );
  const candidateDirs = slugCandidates.flatMap((slug) => [
    path.join(absWs, 'works', slug),
    ...contentDirs.map((d) => path.join(d, slug)),
  ]);

  for (const dir of candidateDirs) {
    if (!(await pathExists(dir))) continue;
    const stat = await fs.stat(dir).catch(() => null);
    if (!stat || !stat.isDirectory()) continue;
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const mdFiles = entries
      .filter((e) => e.isFile() && /\.md$/i.test(e.name))
      .map((e) => e.name)
      .sort();
    const preferred =
      mdFiles.find((n) => n.toLowerCase() === 'manuscript.md') ||
      mdFiles.find((n) => n.toLowerCase() === 'post-pack.md') ||
      mdFiles.find((n) => n.toLowerCase() === 'article.md') ||
      mdFiles[0];
    if (preferred) {
      const absFile = path.join(dir, preferred);
      const root = await fs.realpath(absWs);
      if (!(await fs.realpath(absFile)).startsWith(root + path.sep)) throw new Error('Source is strictly read-only');
      const raw = await fs.readFile(absFile, 'utf-8');
      const heading = raw.match(/^#\s+(.+)$/m)?.[1]?.trim() || workIdOrSlug;
      return {
        workId: resolvedRel?.workId || workIdOrSlug,
        slug: workIdOrSlug,
        title: resolvedRel?.title || heading,
        kind: resolvedRel?.kind || 'article',
        absFilePath: absFile,
        relativePath: path.relative(absWs, absFile).split(path.sep).join('/'),
        relation: resolvedRel || undefined,
      };
    }
  }

  throw new Error(`Editable workspace draft not found for "${workIdOrSlug}"`);
}

async function loadOrInitEditorMeta(
  workspaceDir: string,
  workId: string,
  relativePath: string,
  diskContent: string,
  diskHash: string
): Promise<WorkEditorMetaFile> {
  const metaFile = editorMetaPath(workspaceDir, workId);
  try {
    const raw = await fs.readFile(metaFile, 'utf-8');
    return JSON.parse(raw) as WorkEditorMetaFile;
  } catch {
    const now = new Date().toISOString();
    const initial: WorkEditorMetaFile = {
      schemaVersion: 1,
      workId,
      filePathRel: relativePath,
      lastSavedHash: diskHash,
      lastSavedContent: diskContent,
      suggestions: [],
      revisions: [],
      linkedMedia: [],
      updatedAt: now,
    };
    await atomicWriteJson(metaFile, initial);
    return initial;
  }
}

export async function deriveWorkFromSource(options: {
  workspaceDir: string;
  sourceWorkId: string;
  chapterPath?: string;
  title?: string;
  brandId?: string;
  productId?: string;
  attributionMode?: 'personal' | 'product';
}): Promise<DeriveWorkFromSourceResult> {
  const absWs = path.resolve(options.workspaceDir);
  // 1) Read mounted source strictly read-only
  const readRes = await readMountedItemContent({
    workspaceDir: absWs,
    workId: options.sourceWorkId,
    chapterPath: options.chapterPath,
    fullText: true,
  });
  if (readRes.offlineSnapshot || readRes.truncated) throw new Error('请重新连接原件后再创建完整稿件');

  const idx = await loadSourcesIndex(absWs);
  const srcWork = readRes.work;
  const srcEntry = idx.sources[srcWork.sourceId];
  const srcRel = await resolveWorkIdentity(absWs, options.sourceWorkId);

  const chapterTitle =
    options.chapterPath && srcWork.chapters
      ? srcWork.chapters.find((c) => c.relativePath === options.chapterPath)?.title
      : undefined;

  const derivedTitle =
    options.title?.trim() ||
    (chapterTitle ? `${srcWork.title} · ${chapterTitle}` : srcWork.title);

  const baseSlug = slugifyForDir(derivedTitle);
  const now = new Date().toISOString();
  const baseHash = sha256Hex(readRes.content);

  const derivedRef: SourceRef = {
    sourceId: srcWork.sourceId,
    sourceWorkId: options.sourceWorkId,
    relativePath: srcWork.relativePath,
    ...(options.chapterPath ? { chapterPath: options.chapterPath } : {}),
    baseHash,
    ...(srcEntry?.gitMeta?.headCommit ? { commit: srcEntry.gitMeta.headCommit } : {}),
    accessTier: readRes.accessTier || srcEntry?.accessTier || 'index_only',
    visibility: 'local_only',
    capturedAt: now,
  };

  const result = await withWorkspaceLock(absWs, async () => {
    const worksRoot = path.join(absWs, 'works');
    await fs.mkdir(worksRoot, { recursive: true });
    if ((await fs.realpath(worksRoot)) !== path.join(await fs.realpath(absWs), 'works')) {
      throw new Error('工作区作品目录不可重定向');
    }

    let slug = baseSlug;
    let suffix = 2;
    while (await pathExists(path.join(worksRoot, slug))) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const workDir = path.join(worksRoot, slug);
    await fs.mkdir(workDir, { recursive: true });
    const filePath = path.join(workDir, 'manuscript.md');
    // Write raw source text verbatim (zero mutation, zero write to mounted source dir)
    await fs.writeFile(filePath, readRes.content, 'utf-8');

    const workId = crypto.randomUUID();
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const deviceMap = await loadDeviceSourceMap(absWs);

    // Ensure workspace root source exists in manifest + deviceMap
    const wsSourceId = 'src_workspace';
    if (!manifest.sources.some((s) => s.sourceId === wsSourceId)) {
      manifest.sources.push({
        sourceId: wsSourceId,
        label: path.basename(absWs) || 'workspace',
        kind: 'workspace',
        readOnly: false,
        addedAt: now,
        accessTier: 'local_agent',
        grantEpoch: 1,
        status: 'active',
      });
    }
    deviceMap.roots[wsSourceId] = absWs;
    deviceMap.updatedAt = now;

    const relPosix = path.relative(absWs, filePath).split(path.sep).join('/');
    const partitionedSlug = `${wsSourceId}:${slug}`;
    const relation: WorkRelationRecord = {
      schemaVersion: 1,
      workId,
      legacySlug: slug,
      partitionedSlug,
      sourceId: wsSourceId,
      relativePath: relPosix,
      title: derivedTitle,
      kind: srcWork?.kind === 'book' && !options.chapterPath ? 'book' : 'article',
      projectId: srcWork?.projectId || srcEntry?.projectId,
      brandId: options.brandId || srcWork?.brandId || srcEntry?.brandId,
      productId: options.productId,
      attributionMode: options.attributionMode,
      manuscriptState: 'draft',
      revisions: [
        {
          revId: `rev_${sha256Hex(baseHash + now, 8)}`,
          contentHash: baseHash,
          createdAt: now,
        },
      ],
      editions: [],
      linkedAssetIds: [],
      linkedSlotIds: [],
      linkedPublicationIds: [],
      availability: 'active',
      contentFingerprint: baseHash,
      baselineHash: baseHash,
      licenseMeta: srcWork.licenseMeta,
      chapters: options.chapterPath ? undefined : srcWork?.chapters,
      linkedMedia: srcRel?.linkedMedia,
      derivedFrom: derivedRef,
      citations: [derivedRef],
      needsReviewParagraphs: [],
      createdAt: now,
      updatedAt: now,
    };

    manifest.slugToWorkId[partitionedSlug] = workId;
    if (!manifest.slugToWorkId[slug]) {
      manifest.slugToWorkId[slug] = workId;
    }
    manifest.updatedAt = now;

    await fs.mkdir(worksMetaDir(absWs), { recursive: true });
    await atomicWriteJson(path.join(worksMetaDir(absWs), `${workId}.json`), relation);
    await atomicWriteJson(manifestFilePath(absWs), manifest);
    await atomicWriteJson(path.join(aimakeMetaDir(absWs), 'device-source-map.json'), deviceMap);

    const initialMeta: WorkEditorMetaFile = {
      schemaVersion: 1,
      workId,
      filePathRel: relPosix,
      lastSavedHash: baseHash,
      lastSavedContent: readRes.content,
      suggestions: [],
      revisions: [],
      linkedMedia: (srcRel?.linkedMedia || []).map((m) => ({
        ...m,
        sourceId: srcWork.sourceId,
        attachedAt: now,
      })),
      updatedAt: now,
    };
    await atomicWriteJson(editorMetaPath(absWs, workId), initialMeta);
    invalidateWorksScanCache();

    return { workId, slug, workDir, filePath };
  });

  const editorState = await loadWorkEditorState({
    workspaceDir: absWs,
    workId: result.workId,
  });

  return {
    workId: result.workId,
    slug: result.slug,
    title: derivedTitle,
    workDir: result.workDir,
    filePath: result.filePath,
    derivedFrom: derivedRef,
    sourceReadOnlyPreserved: true,
    editorState,
  };
}

export async function loadWorkEditorState(options: {
  workspaceDir: string;
  workId: string;
}): Promise<WorkEditorState> {
  const absWs = path.resolve(options.workspaceDir);
  const resolved = await resolveEditableWorkFile(absWs, options.workId);
  const content = await fs.readFile(resolved.absFilePath, 'utf-8');
  const diskHash = sha256Hex(content);
  const meta = await loadOrInitEditorMeta(
    absWs,
    resolved.workId,
    resolved.relativePath,
    content,
    diskHash
  );

  const parsed = parseMarkdownSections(content);
  const chapters = resolved.relation?.chapters;
  const missingChapters = (chapters || []).filter((c) => Boolean(c.missing));

  return {
    workId: resolved.workId,
    slug: resolved.slug,
    title: resolved.title,
    kind: resolved.kind,
    filePath: resolved.absFilePath,
    relativePath: resolved.relativePath,
    content,
    diskHash,
    lastSavedHash: meta.lastSavedHash,
    externalModified: diskHash !== meta.lastSavedHash,
    readOnly: false,
    mdxExecuted: false,
    derivedFrom: resolved.relation?.derivedFrom,
    licenseMeta: resolved.relation?.licenseMeta,
    chapters,
    missingChapters,
    paragraphs: parsed.paragraphs,
    outline: parsed.outline,
    footnotes: parsed.footnotes,
    mdxPlaceholders: parsed.mdxPlaceholders,
    suggestions: meta.suggestions,
    undoDepth: meta.revisions.length,
    linkedMedia: meta.linkedMedia,
    citations: resolved.relation?.citations || [],
    needsReviewParagraphs: resolved.relation?.needsReviewParagraphs || [],
    attributionMode: resolved.relation?.attributionMode,
    brandId: resolved.relation?.brandId,
    projectId: resolved.relation?.projectId,
    productId: resolved.relation?.productId,
    releaseTag: resolved.relation?.releaseTag,
  };
}

function findChangedParagraphIds(baseContent: string, otherContent: string): string[] {
  const baseParsed = parseMarkdownSections(baseContent);
  const otherParsed = parseMarkdownSections(otherContent);
  const otherById = new Map(otherParsed.paragraphs.map((p) => [p.paragraphId, p.rawText]));
  const changed: string[] = [];
  for (const bp of baseParsed.paragraphs) {
    if (otherById.get(bp.paragraphId) !== bp.rawText) {
      changed.push(bp.paragraphId);
    }
  }
  for (const op of otherParsed.paragraphs) {
    if (!baseParsed.paragraphs.some((bp) => bp.paragraphId === op.paragraphId)) {
      changed.push(op.paragraphId);
    }
  }
  return Array.from(new Set(changed));
}

export async function saveWorkEditorContent(options: {
  workspaceDir: string;
  workId: string;
  content: string;
  expectedBaseHash?: string;
  forceOverwrite?: boolean;
  summary?: string;
}): Promise<{ ok: true; state: WorkEditorState } | { ok: false; conflict: WorkEditorConflict }> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );

    if (
      options.expectedBaseHash &&
      options.expectedBaseHash !== diskHash
    ) {
      const changedParagraphIds = findChangedParagraphIds(meta.lastSavedContent, currentDisk);
      return {
        ok: false as const,
        conflict: {
          status: 409 as const,
          message: '检测到外部已修改工作区原稿，已阻止静默覆盖；请查看三方差异后选择载入最新或覆盖保存。',
          baseHash: options.expectedBaseHash,
          diskHash,
          baseContent: meta.lastSavedContent,
          localContent: currentDisk,
          proposedContent: options.content,
          changedParagraphIds,
        },
      };
    }

    const now = new Date().toISOString();
    const newHash = sha256Hex(options.content);
    if (newHash !== diskHash) {
      meta.revisions.push({
        revId: `rev_${sha256Hex(diskHash + now, 8)}`,
        contentHash: diskHash,
        content: currentDisk,
        summary: options.summary || '手动保存前快照',
        createdAt: now,
      });
      if (meta.revisions.length > 50) {
        meta.revisions = meta.revisions.slice(-50);
      }
      const tmpPath = `${resolved.absFilePath}.tmp.${process.pid}`;
      await fs.writeFile(tmpPath, options.content, 'utf-8');
      await fs.rename(tmpPath, resolved.absFilePath);
    }

    meta.lastSavedHash = newHash;
    meta.lastSavedContent = options.content;
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    invalidateWorksScanCache();

    const state = await loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
    return { ok: true as const, state };
  });
}

export async function createParagraphSuggestion(options: {
  workspaceDir: string;
  workId: string;
  paragraphId: string;
  proposedText: string;
  reason: string;
  author?: string;
}): Promise<WorkParagraphSuggestion> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    const parsed = parseMarkdownSections(currentDisk);
    const target = parsed.paragraphs.find((p) => p.paragraphId === options.paragraphId);
    if (!target) {
      throw new Error(`Paragraph not found: ${options.paragraphId}`);
    }
    const now = new Date().toISOString();
    const suggestion: WorkParagraphSuggestion = {
      id: `sug_${sha256Hex(options.paragraphId + now + Math.random(), 8)}`,
      paragraphId: options.paragraphId,
      baseHash: diskHash,
      before: target.rawText,
      after: options.proposedText,
      reason: options.reason || '段落润色建议',
      author: options.author || 'ai-assistant',
      status: 'pending',
      createdAt: now,
    };
    meta.suggestions.push(suggestion);
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    return suggestion;
  });
}

export async function applyParagraphSuggestion(options: {
  workspaceDir: string;
  workId: string;
  suggestionId: string;
  expectedBaseHash?: string;
}): Promise<{ ok: true; state: WorkEditorState } | { ok: false; conflict: WorkEditorConflict }> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    const sug = meta.suggestions.find((s) => s.id === options.suggestionId);
    if (!sug) {
      throw new Error(`Suggestion not found: ${options.suggestionId}`);
    }
    const checkHash = options.expectedBaseHash || sug.baseHash;
    if (sug.status !== 'pending') throw new Error('此建议已处理');
    if (checkHash !== diskHash || sug.baseHash !== diskHash) {
      return {
        ok: false as const,
        conflict: {
          status: 409 as const,
          message: '原稿自建议生成后已发生外部变更，无法直接套用该段建议；请先刷新并查看三方差异。',
          baseHash: checkHash,
          diskHash,
          baseContent: meta.lastSavedContent,
          localContent: currentDisk,
          proposedContent: sug.after,
          changedParagraphIds: findChangedParagraphIds(meta.lastSavedContent, currentDisk),
        },
      };
    }

    const { updated } = applyParagraphReplacement(currentDisk, sug.paragraphId, sug.after);
    const now = new Date().toISOString();
    meta.revisions.push({
      revId: `rev_${sha256Hex(diskHash + now, 8)}`,
      contentHash: diskHash,
      content: currentDisk,
      summary: `按段接受建议 (${sug.paragraphId}): ${sug.reason}`,
      createdAt: now,
    });

    const tmpPath = `${resolved.absFilePath}.tmp.${process.pid}`;
    await fs.writeFile(tmpPath, updated, 'utf-8');
    await fs.rename(tmpPath, resolved.absFilePath);

    sug.status = 'accepted';
    sug.resolvedAt = now;
    const newHash = sha256Hex(updated);
    meta.lastSavedHash = newHash;
    meta.lastSavedContent = updated;
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    invalidateWorksScanCache();

    const state = await loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
    return { ok: true as const, state };
  });
}

export async function rejectParagraphSuggestion(options: {
  workspaceDir: string;
  workId: string;
  suggestionId: string;
}): Promise<WorkEditorState> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    const sug = meta.suggestions.find((s) => s.id === options.suggestionId);
    if (!sug) {
      throw new Error(`Suggestion not found: ${options.suggestionId}`);
    }
    const now = new Date().toISOString();
    sug.status = 'rejected';
    sug.resolvedAt = now;
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    return loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
  });
}

export async function undoWorkEditor(options: {
  workspaceDir: string;
  workId: string;
  expectedBaseHash?: string;
}): Promise<{ undone: boolean; restoredRevId?: string; state: WorkEditorState }> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    if (diskHash !== meta.lastSavedHash || (options.expectedBaseHash && options.expectedBaseHash !== diskHash)) {
      throw new Error('原稿已更新，撤销已取消。请重新载入后核对。');
    }
    const prev = meta.revisions.pop();
    if (!prev) {
      const state = await loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
      return { undone: false, state };
    }

    const tmpPath = `${resolved.absFilePath}.tmp.${process.pid}`;
    await fs.writeFile(tmpPath, prev.content, 'utf-8');
    await fs.rename(tmpPath, resolved.absFilePath);

    const now = new Date().toISOString();
    meta.lastSavedHash = prev.contentHash;
    meta.lastSavedContent = prev.content;
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    invalidateWorksScanCache();

    const state = await loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
    return { undone: true, restoredRevId: prev.revId, state };
  });
}

export async function linkWorkMedia(options: {
  workspaceDir: string;
  workId: string;
  role: MediaRole;
  relativePath: string;
  sourceId?: string;
  label?: string;
  timecode?: string;
  scriptNote?: string;
  lfsPointer?: boolean;
  missing?: boolean;
}): Promise<WorkEditorState> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    const now = new Date().toISOString();
    const id = `med_${sha256Hex(`${options.sourceId || ''}:${options.relativePath}:${options.role}`, 8)}`;
    const existingIdx = meta.linkedMedia.findIndex((m) => m.id === id);
    const item: WorkLinkedMediaItem = {
      id,
      role: options.role,
      relativePath: options.relativePath,
      ...(options.sourceId ? { sourceId: options.sourceId } : {}),
      ...(options.label ? { label: options.label } : {}),
      ...(options.timecode ? { timecode: options.timecode } : {}),
      ...(options.scriptNote ? { scriptNote: options.scriptNote } : {}),
      ...(options.lfsPointer ? { lfsPointer: true } : {}),
      ...(options.missing ? { missing: true } : {}),
      attachedAt: now,
    };
    if (existingIdx >= 0) meta.linkedMedia[existingIdx] = item;
    else meta.linkedMedia.push(item);
    meta.updatedAt = now;
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    return loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
  });
}

export async function unlinkWorkMedia(options: {
  workspaceDir: string;
  workId: string;
  mediaId: string;
}): Promise<WorkEditorState> {
  const absWs = path.resolve(options.workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const resolved = await resolveEditableWorkFile(absWs, options.workId);
    const currentDisk = await fs.readFile(resolved.absFilePath, 'utf-8');
    const diskHash = sha256Hex(currentDisk);
    const meta = await loadOrInitEditorMeta(
      absWs,
      resolved.workId,
      resolved.relativePath,
      currentDisk,
      diskHash
    );
    meta.linkedMedia = meta.linkedMedia.filter((m) => m.id !== options.mediaId);
    meta.updatedAt = new Date().toISOString();
    await atomicWriteJson(editorMetaPath(absWs, resolved.workId), meta);
    return loadWorkEditorState({ workspaceDir: absWs, workId: resolved.workId });
  });
}
