import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  aimakeMetaDir,
  atomicWriteJson,
  computeSourceId,
  deviceMapFilePath,
  loadDeviceSourceMap,
  loadWorkspaceIdentityManifest,
  manifestFilePath,
  withWorkspaceLock,
  worksMetaDir,
  type BookChapterRef,
  type EvidenceLevel,
  type LinkedMediaPointer,
  type MediaRole,
  type PortableSourceEntry,
  type SourceAccessTier,
  type SourceAvailability,
  type SourceGitMeta,
  type SourceSubpathRule,
  type WorkKind,
  type WorkLicenseMeta,
  type WorkLocalePair,
  type WorkRelationRecord,
} from './work-identity.js';

const execFileAsync = promisify(execFile);

export interface SourceConflict {
  kind: 'slug_collision' | 'route_ambiguity' | 'rename_ambiguous' | 'symlink_rejected' | 'nested_root_dedup';
  key: string;
  detail: string;
  candidates?: string[];
}

export interface RejectedSymlink {
  relativePath: string;
  target: string;
  reason: 'escapes_root' | 'broken_symlink';
}

export interface LfsPointerEntry {
  sourceId: string;
  relativePath: string;
  oid: string;
  size: number;
  role: MediaRole;
}

export interface IndexedMediaItem {
  id: string;
  sourceId: string;
  relativePath: string;
  name: string;
  role: MediaRole;
  sizeBytes: number;
  lfsPointer: boolean;
  lfsOid?: string;
  lfsSize?: number;
  availability: SourceAvailability;
  projectId?: string;
  brandId?: string;
}

export interface SourceScanCounts {
  worksTotal: number;
  books: number;
  articles: number;
  workPacks: number;
  sourceDocs: number;
  codeEvidence: number;
  mediaTotal: number;
  mediaByRole: Record<MediaRole, number>;
  lfsPointers: number;
  ignoredCount: number;
  rejectedSymlinks: number;
  conflicts: number;
}

export interface SourceWorkPreviewItem {
  workId: string;
  sourceId: string;
  relativePath: string;
  legacySlug: string;
  title: string;
  kind: WorkKind;
  projectId?: string;
  brandId?: string;
  availability: SourceAvailability;
  externalModified?: boolean;
  baselineHash?: string;
  contentFingerprint: string;
  chapters?: BookChapterRef[];
  chapterCount: number;
  siteRoute?: string;
  localePair?: WorkLocalePair;
  customComponents?: string[];
  licenseMeta?: WorkLicenseMeta;
  evidenceLevel?: EvidenceLevel;
  internalOnly?: boolean;
  linkedMediaCount: number;
  action?: 'create' | 'reuse' | 'moved';
  movedFrom?: string;
}

export interface SourcePreviewResult {
  ok: true;
  dryRun: true;
  sourceId: string;
  label: string;
  accessTier: SourceAccessTier;
  gitMeta: SourceGitMeta;
  counts: SourceScanCounts;
  works: SourceWorkPreviewItem[];
  mediaSample: IndexedMediaItem[];
  lfsPointers: LfsPointerEntry[];
  ignoredSample: string[];
  rejectedSymlinks: RejectedSymlink[];
  conflicts: SourceConflict[];
  snapshotAt: string;
}

export interface MountedSourceSnapshot {
  sourceId: string;
  label: string;
  accessTier: SourceAccessTier;
  status: 'active' | 'detached' | 'offline';
  projectId?: string;
  brandId?: string;
  subpathRules?: SourceSubpathRule[];
  gitMeta: SourceGitMeta;
  counts: SourceScanCounts;
  works: SourceWorkPreviewItem[];
  media: IndexedMediaItem[];
  lfsPointers: LfsPointerEntry[];
  ignoredCount: number;
  rejectedSymlinks: RejectedSymlink[];
  conflicts: SourceConflict[];
  snapshotAt: string;
}

export interface SourcesIndexFile {
  schemaVersion: 1;
  updatedAt: string;
  sources: Record<string, MountedSourceSnapshot>;
}

const IGNORED_DIR_NAMES = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.output',
  'out',
  'coverage',
  '.cache',
  '.turbo',
  'tmp',
  'temp',
  'backup',
  'backups',
  '.backup',
  '.aimake',
  '.venv',
  '__pycache__',
]);

const MEDIA_EXTENSIONS = new Set([
  '.mp4',
  '.mov',
  '.mkv',
  '.webm',
  '.m4v',
  '.avi',
  '.srt',
  '.vtt',
  '.ass',
  '.mp3',
  '.wav',
  '.m4a',
  '.aac',
  '.flac',
]);

const SUBTITLE_EXTENSIONS = new Set(['.srt', '.vtt', '.ass']);

function sourcesIndexPath(workspaceDir: string): string {
  return path.join(aimakeMetaDir(workspaceDir), 'sources-index.json');
}

function sha256Hex(input: string | Buffer, len = 16): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, len);
}

function toPosix(rel: string): string {
  return rel.split(path.sep).join('/');
}

function isInsideRoot(targetReal: string, rootReal: string): boolean {
  const normTarget = path.resolve(targetReal);
  const normRoot = path.resolve(rootReal);
  return normTarget === normRoot || normTarget.startsWith(normRoot + path.sep);
}

const SENSITIVE_DIR_SEGMENTS = new Set([
  '.ssh',
  '.aws',
  '.gnupg',
  '.gpg',
  '.kube',
  '.docker',
  '.pki',
  '.certs',
  '.secrets',
  '.credentials',
  '.vault',
  '.password-store',
  '.azure',
  '.gcloud',
]);

function assertNotSensitiveRoot(absRoot: string): void {
  const segments = path.resolve(absRoot).split(path.sep).map((s) => s.toLowerCase()).filter(Boolean);
  for (const seg of segments) {
    if (SENSITIVE_DIR_SEGMENTS.has(seg)) {
      throw new Error(`Access denied: sensitive directory "${seg}" cannot be mounted as a content source`);
    }
  }
  const base = segments[segments.length - 1] || '';
  if (base.startsWith('.') && base !== '.' && base !== '..') {
    throw new Error(`Access denied: hidden directory "${base}" cannot be mounted as a content source`);
  }
}

function isIgnoredName(name: string, isDir: boolean): boolean {
  const lower = name.toLowerCase();
  if (isDir) {
    if (lower.startsWith('.')) return true;
    if (IGNORED_DIR_NAMES.has(lower)) return true;
    if (lower.includes('backup') || lower === 'secrets' || lower === 'credentials' || lower === 'private-keys') return true;
    return false;
  }
  if (lower === '.ds_store' || lower === '.env' || lower.startsWith('.env.')) return true;
  if (
    lower === '.netrc' ||
    lower === '.npmrc' ||
    lower === '.pypirc' ||
    lower === '.pgpass' ||
    lower === '.git-credentials' ||
    lower === '.htpasswd' ||
    lower === 'known_hosts' ||
    lower === 'authorized_keys'
  ) {
    return true;
  }
  if (
    lower.endsWith('.pem') ||
    lower.endsWith('.key') ||
    lower.endsWith('.p12') ||
    lower.endsWith('.pfx') ||
    lower.endsWith('.jks') ||
    lower.endsWith('.kdbx') ||
    lower.endsWith('.bak') ||
    lower.endsWith('.orig') ||
    lower.endsWith('.swp')
  ) {
    return true;
  }
  if (
    lower.includes('credentials') ||
    lower.includes('secret') ||
    lower.startsWith('id_rsa') ||
    lower.startsWith('id_ed25519') ||
    lower.startsWith('id_ecdsa')
  ) {
    return true;
  }
  return false;
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function loadSourcesIndex(workspaceDir: string): Promise<SourcesIndexFile> {
  const existing = await readJsonSafe<SourcesIndexFile>(sourcesIndexPath(workspaceDir));
  if (existing && existing.schemaVersion === 1 && existing.sources) {
    return existing;
  }
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    sources: {},
  };
}

async function detectGitMeta(absRoot: string): Promise<SourceGitMeta> {
  const gitPath = path.join(absRoot, '.git');
  try {
    const st = await fs.lstat(gitPath);
    let gitDir = gitPath;
    if (st.isFile()) {
      const content = await fs.readFile(gitPath, 'utf-8');
      const match = content.match(/^gitdir:\s*(.+)$/m);
      if (match) {
        gitDir = path.resolve(absRoot, match[1].trim());
      }
    }
    let branch: string | undefined;
    let headCommit: string | undefined;
    try {
      const headRaw = (await fs.readFile(path.join(gitDir, 'HEAD'), 'utf-8')).trim();
      if (headRaw.startsWith('ref: ')) {
        branch = headRaw.replace(/^ref:\s*refs\/heads\//, '').trim();
        const refPath = path.join(gitDir, headRaw.slice(5).trim());
        try {
          headCommit = (await fs.readFile(refPath, 'utf-8')).trim().slice(0, 12);
        } catch {
          // packed-refs fallback ignored for lightweight read
        }
      } else if (/^[0-9a-f]{7,40}$/i.test(headRaw)) {
        headCommit = headRaw.slice(0, 12);
        branch = 'HEAD';
      }
    } catch {
      // ignore missing HEAD
    }
    let remoteId: string | undefined;
    try {
      const configRaw = await fs.readFile(path.join(gitDir, 'config'), 'utf-8');
      const originMatch = configRaw.match(/\[remote "origin"\][\s\S]*?url\s*=\s*(.+)/);
      if (originMatch) {
        const url = originMatch[1].trim();
        const repoMatch = url.match(/[:/]([^/:]+\/[^/]+?)(?:\.git)?$/);
        remoteId = repoMatch ? repoMatch[1] : sha256Hex(url, 12);
      }
    } catch {
      // ignore missing config
    }
    let dirty: boolean | undefined;
    try {
      const { stdout } = await execFileAsync('git', ['-C', absRoot, 'status', '--porcelain'], {
        timeout: 1500,
      });
      dirty = stdout.trim().length > 0;
    } catch {
      dirty = undefined;
    }
    return { isGitRepo: true, remoteId, branch, headCommit, dirty };
  } catch {
    return { isGitRepo: false };
  }
}

async function detectLfsPointer(filePath: string, sizeBytes: number): Promise<{ isPointer: boolean; oid?: string; size?: number }> {
  if (sizeBytes === 0 || sizeBytes > 512) return { isPointer: false };
  try {
    const fd = await fs.open(filePath, 'r');
    try {
      const buf = Buffer.alloc(Math.min(sizeBytes, 256));
      await fd.read(buf, 0, buf.length, 0);
      const text = buf.toString('utf-8');
      if (!text.startsWith('version https://git-lfs.github.com/spec/v1')) {
        return { isPointer: false };
      }
      const oidMatch = text.match(/oid sha256:([0-9a-f]{16,64})/i);
      const sizeMatch = text.match(/size\s+(\d+)/i);
      return {
        isPointer: true,
        oid: oidMatch ? oidMatch[1] : undefined,
        size: sizeMatch ? Number(sizeMatch[1]) : sizeBytes,
      };
    } finally {
      await fd.close();
    }
  } catch {
    return { isPointer: false };
  }
}

function classifyMediaRole(relPosix: string): MediaRole {
  const lower = relPosix.toLowerCase();
  const ext = path.extname(lower);
  if (SUBTITLE_EXTENSIONS.has(ext) || /(^|\/)(subtitles?|captions?|srt|vtt)(\/|$)/.test(lower)) {
    return 'subtitle';
  }
  if (/(^|\/)(previews?|proxies|proxy|thumbs?|thumbnails?)(\/|$)/.test(lower) || /(preview|proxy|thumb|draft)\.[^/]+$/.test(lower)) {
    return 'preview';
  }
  if (/(^|\/)(finals?|renders?|exports?|masters?|deliverables?|output)(\/|$)/.test(lower) || /(final|master|export|render)\.[^/]+$/.test(lower)) {
    return 'final';
  }
  return 'raw';
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.+)$/);
    if (kv) {
      meta[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, '');
    }
  }
  return { meta, body: match[2] };
}

function extractTitleFromMarkdown(raw: string, fallback: string): string {
  const { meta, body } = parseFrontmatter(raw);
  if (meta.title) return meta.title;
  const h1 = body.match(/^#\s+(.+)$/m);
  if (h1) return h1[1].trim();
  return fallback;
}

function extractCustomJsxComponents(raw: string): string[] {
  const found = new Set<string>();
  const { body } = parseFrontmatter(raw);
  // Strip fenced code blocks before scanning for JSX component tags
  const withoutCode = body.replace(/```[\s\S]*?```/g, '');
  const re = /<([A-Z][A-Za-z0-9_]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(withoutCode)) !== null) {
    found.add(m[1]);
  }
  return Array.from(found).sort();
}

function detectLocaleFromPath(
  relPosix: string,
  meta: Record<string, string>
): { locale: string; siteRoute: string; normalizedRoute: string } {
  const explicit = (meta.locale || meta.lang || '').trim().toLowerCase();
  const siteRoute = ('/' + relPosix.replace(/\.(mdx|md)$/i, '').replace(/\/index$/i, '')) || '/';
  const segments = relPosix.split('/');
  let detected = explicit;
  const filtered: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const low = seg.toLowerCase();
    const isLast = i === segments.length - 1;
    if (!isLast && (low === 'zh' || low === 'zh-cn' || low === 'en' || low === 'en-us' || low === 'ja')) {
      if (!detected) detected = low.startsWith('zh') ? 'zh' : low.startsWith('en') ? 'en' : low;
      continue;
    }
    if (isLast) {
      const noExt = seg.replace(/\.(mdx|md)$/i, '');
      const suffixMatch = noExt.match(/^(.+?)[-.](en|en-us|zh|zh-cn|ja)$/i);
      if (suffixMatch) {
        const suf = suffixMatch[2].toLowerCase();
        if (!detected) detected = suf.startsWith('zh') ? 'zh' : suf.startsWith('en') ? 'en' : suf;
        filtered.push(suffixMatch[1]);
        continue;
      }
      filtered.push(noExt);
    } else {
      filtered.push(seg);
    }
  }
  const normalizedRoute = ('/' + filtered.join('/').replace(/\/index$/i, '')) || '/';
  return {
    locale: detected || 'default',
    siteRoute,
    normalizedRoute,
  };
}

function matchSubpathRule(
  relPosix: string,
  rules: SourceSubpathRule[] | undefined,
  defaultProjectId?: string,
  defaultBrandId?: string
): { projectId?: string; brandId?: string; kindHint?: WorkKind; ambiguous?: boolean } {
  if (!rules || rules.length === 0) {
    return { projectId: defaultProjectId, brandId: defaultBrandId };
  }
  const matched: Array<{ rule: SourceSubpathRule; len: number }> = [];
  for (const rule of rules) {
    const clean = toPosix(rule.subpath).replace(/^\/+|\/+$/g, '');
    if (!clean) {
      matched.push({ rule, len: 0 });
      continue;
    }
    if (relPosix === clean || relPosix.startsWith(clean + '/')) {
      matched.push({ rule, len: clean.length });
    }
  }
  if (matched.length === 0) {
    return { projectId: defaultProjectId, brandId: defaultBrandId };
  }
  matched.sort((a, b) => b.len - a.len);
  const topLen = matched[0].len;
  const tied = matched.filter((m) => m.len === topLen);
  const winner = matched[0].rule;
  return {
    projectId: winner.projectId || defaultProjectId,
    brandId: winner.brandId || defaultBrandId,
    kindHint: winner.kindHint,
    ambiguous: tied.length > 1,
  };
}

interface WalkedFile {
  absPath: string;
  relPosix: string;
  sizeBytes: number;
  mtimeMs: number;
}

async function safeWalkSource(
  absRoot: string,
  excludedNestedAbsRoots: string[]
): Promise<{
  realRoot: string;
  files: WalkedFile[];
  ignoredSample: string[];
  ignoredCount: number;
  rejectedSymlinks: RejectedSymlink[];
  nestedDedupCount: number;
}> {
  const realRoot = await fs.realpath(absRoot);
  const files: WalkedFile[] = [];
  const ignoredSample: string[] = [];
  let ignoredCount = 0;
  const rejectedSymlinks: RejectedSymlink[] = [];
  let nestedDedupCount = 0;
  const visitedDirs = new Set<string>([realRoot]);

  const realExcluded: string[] = [];
  for (const ex of excludedNestedAbsRoots) {
    try {
      const r = await fs.realpath(ex);
      if (r !== realRoot && isInsideRoot(r, realRoot)) {
        realExcluded.push(r);
      }
    } catch {
      // ignore unreachable nested root
    }
  }

  const walk = async (currentDir: string) => {
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relPosix = toPosix(path.relative(absRoot, fullPath));
      let lst;
      try {
        lst = await fs.lstat(fullPath);
      } catch {
        continue;
      }

      if (lst.isSymbolicLink()) {
        let linkTarget = '';
        try {
          linkTarget = await fs.readlink(fullPath);
        } catch {
          linkTarget = '(unreadable)';
        }
        try {
          const resolved = await fs.realpath(fullPath);
          if (!isInsideRoot(resolved, realRoot)) {
            rejectedSymlinks.push({
              relativePath: relPosix,
              target: linkTarget,
              reason: 'escapes_root',
            });
            continue;
          }
          // Even inside root, refuse symlinks pointing outside or cyclic dirs
          const targetStat = await fs.stat(resolved);
          if (targetStat.isDirectory()) {
            if (visitedDirs.has(resolved)) continue;
            visitedDirs.add(resolved);
            await walk(fullPath);
          } else if (targetStat.isFile()) {
            if (isIgnoredName(entry.name, false)) {
              ignoredCount++;
              if (ignoredSample.length < 30) ignoredSample.push(relPosix);
              continue;
            }
            files.push({ absPath: fullPath, relPosix, sizeBytes: targetStat.size, mtimeMs: targetStat.mtimeMs });
          }
        } catch {
          rejectedSymlinks.push({
            relativePath: relPosix,
            target: linkTarget,
            reason: 'broken_symlink',
          });
        }
        continue;
      }

      if (lst.isDirectory()) {
        if (isIgnoredName(entry.name, true)) {
          ignoredCount++;
          if (ignoredSample.length < 30) ignoredSample.push(relPosix + '/');
          continue;
        }
        let realSub = fullPath;
        try {
          realSub = await fs.realpath(fullPath);
        } catch {
          continue;
        }
        if (realExcluded.some((ex) => isInsideRoot(realSub, ex))) {
          nestedDedupCount++;
          continue;
        }
        if (visitedDirs.has(realSub)) continue;
        visitedDirs.add(realSub);
        await walk(fullPath);
      } else if (lst.isFile()) {
        if (isIgnoredName(entry.name, false)) {
          ignoredCount++;
          if (ignoredSample.length < 30) ignoredSample.push(relPosix);
          continue;
        }
        files.push({ absPath: fullPath, relPosix, sizeBytes: lst.size, mtimeMs: lst.mtimeMs });
      }
    }
  };

  await walk(absRoot);
  return { realRoot, files, ignoredSample, ignoredCount, rejectedSymlinks, nestedDedupCount };
}

async function detectLicenseMeta(_absRoot: string, filesByRel: Map<string, WalkedFile>, baseDirRel: string): Promise<WorkLicenseMeta | undefined> {
  const candidates = [
    baseDirRel ? `${baseDirRel}/LICENSE-CONTENT.md` : 'LICENSE-CONTENT.md',
    'LICENSE-CONTENT.md',
    baseDirRel ? `${baseDirRel}/LICENSE.md` : 'LICENSE.md',
    'LICENSE.md',
    'LICENSE',
  ];
  let licenseFile: string | undefined;
  let codeLicense: string | undefined;
  let attribution: string | undefined;
  for (const c of candidates) {
    const f = filesByRel.get(c);
    if (!f) continue;
    try {
      const txt = (await fs.readFile(f.absPath, 'utf-8')).slice(0, 600);
      const firstLine = txt.split(/\r?\n/).find((l) => l.trim().length > 0)?.trim();
      if (c.includes('LICENSE-CONTENT')) {
        licenseFile = c;
        attribution = firstLine;
      } else if (!codeLicense) {
        codeLicense = firstLine || c;
        if (!licenseFile) licenseFile = c;
      }
    } catch {
      // ignore
    }
  }
  if (!licenseFile && !codeLicense) return undefined;
  return { licenseFile, attribution, codeLicense };
}

interface RawDiscoveredWork {
  relativePath: string;
  legacySlug: string;
  title: string;
  kind: WorkKind;
  projectId?: string;
  brandId?: string;
  contentFingerprint: string;
  chapters?: BookChapterRef[];
  siteRoute?: string;
  localePair?: WorkLocalePair;
  customComponents?: string[];
  licenseMeta?: WorkLicenseMeta;
  evidenceLevel?: EvidenceLevel;
  internalOnly?: boolean;
  linkedMedia?: LinkedMediaPointer[];
}

async function analyzeSourceDirectory(options: {
  absRoot: string;
  sourceId: string;
  label: string;
  accessTier: SourceAccessTier;
  projectId?: string;
  brandId?: string;
  subpathRules?: SourceSubpathRule[];
  excludedNestedAbsRoots?: string[];
}): Promise<{
  gitMeta: SourceGitMeta;
  rawWorks: RawDiscoveredWork[];
  media: IndexedMediaItem[];
  lfsPointers: LfsPointerEntry[];
  ignoredSample: string[];
  ignoredCount: number;
  rejectedSymlinks: RejectedSymlink[];
  conflicts: SourceConflict[];
}> {
  const gitMeta = await detectGitMeta(options.absRoot);
  const walked = await safeWalkSource(options.absRoot, options.excludedNestedAbsRoots || []);
  const filesByRel = new Map<string, WalkedFile>();
  for (const f of walked.files) filesByRel.set(f.relPosix, f);

  const claimedPaths = new Set<string>();
  const rawWorks: RawDiscoveredWork[] = [];
  const media: IndexedMediaItem[] = [];
  const lfsPointers: LfsPointerEntry[] = [];
  const conflicts: SourceConflict[] = [];

  if (walked.nestedDedupCount > 0) {
    conflicts.push({
      kind: 'nested_root_dedup',
      key: options.sourceId,
      detail: `Skipped ${walked.nestedDedupCount} nested sub-root(s) owned by a more specific mounted source.`,
    });
  }
  for (const rej of walked.rejectedSymlinks) {
    conflicts.push({
      kind: 'symlink_rejected',
      key: rej.relativePath,
      detail: `Rejected symlink (${rej.reason}): ${rej.relativePath} -> ${rej.target}`,
    });
  }

  // 1) Collect Media & LFS pointers first (never counted as independent works)
  for (const f of walked.files) {
    const ext = path.extname(f.relPosix).toLowerCase();
    if (!MEDIA_EXTENSIONS.has(ext)) continue;
    const role = classifyMediaRole(f.relPosix);
    const lfs = await detectLfsPointer(f.absPath, f.sizeBytes);
    const rule = matchSubpathRule(f.relPosix, options.subpathRules, options.projectId, options.brandId);
    const item: IndexedMediaItem = {
      id: `media_${sha256Hex(`${options.sourceId}:${f.relPosix}`, 14)}`,
      sourceId: options.sourceId,
      relativePath: f.relPosix,
      name: path.basename(f.relPosix),
      role,
      sizeBytes: lfs.isPointer && lfs.size ? lfs.size : f.sizeBytes,
      lfsPointer: lfs.isPointer,
      lfsOid: lfs.oid,
      lfsSize: lfs.size,
      availability: 'active',
      projectId: rule.projectId,
      brandId: rule.brandId,
    };
    media.push(item);
    if (lfs.isPointer) {
      lfsPointers.push({
        sourceId: options.sourceId,
        relativePath: f.relPosix,
        oid: lfs.oid || 'unknown',
        size: lfs.size || f.sizeBytes,
        role,
      });
    }
    claimedPaths.add(f.relPosix);
  }

  // 2) Manifest Books (book/manifest.txt or manifest.txt)
  const manifestFiles = walked.files.filter((f) => path.basename(f.relPosix) === 'manifest.txt');
  for (const mf of manifestFiles) {
    const raw = await fs.readFile(mf.absPath, 'utf-8');
    const manifestDirRel = path.posix.dirname(mf.relPosix);
    const basePrefix = manifestDirRel === '.' ? '' : manifestDirRel;
    const chapters: BookChapterRef[] = [];
    let currentSection: 'front' | 'part' | 'chapter' = 'chapter';
    const GENERIC_BOOK_DIRS = new Set(['book', 'books', 'docs', 'manuscript', 'content', 'chapters', 'src']);
    const isManifestInstructionComment = (comment: string): boolean => {
      const normalized = comment.trim().toLowerCase();
      if (!normalized) return true;
      if (/^(order|shared\s+reading\s+order|reading\s+order|manifest|toc|table\s+of\s+contents|index|list|chapter\s+order|file\s+order)\b/i.test(normalized)) {
        return true;
      }
      if (normalized.includes('reading order') || normalized.includes('manifest') || normalized.includes('清单') || normalized.includes('目录顺序')) {
        return true;
      }
      return false;
    };
    const resolveReadmeBookTitle = async (): Promise<string | null> => {
      const candidates = basePrefix
        ? [
            `${basePrefix}/README.md`,
            `${basePrefix}/readme.md`,
            'README.md',
            'readme.md',
          ]
        : ['README.md', 'readme.md'];
      for (const rel of candidates) {
        const entry = filesByRel.get(rel);
        if (!entry) continue;
        try {
          const readmeRaw = await fs.readFile(entry.absPath, 'utf-8');
          const extracted = extractTitleFromMarkdown(readmeRaw, '').trim();
          if (extracted && !/^(readme|index|book|docs)$/i.test(extracted)) {
            return extracted;
          }
        } catch {
          // ignore unreadable readme
        }
      }
      return null;
    };

    const readmeTitle = await resolveReadmeBookTitle();
    const baseDirName = basePrefix ? path.posix.basename(basePrefix) : '';
    const fallbackTitle =
      baseDirName && !GENERIC_BOOK_DIRS.has(baseDirName.toLowerCase())
        ? baseDirName
        : options.label || baseDirName || 'Untitled Book';
    let bookTitle = readmeTitle || fallbackTitle;
    let pickedCommentTitle = false;
    const hashParts: string[] = [raw];

    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) {
        if (!readmeTitle && !pickedCommentTitle && line.startsWith('# ') && chapters.length === 0) {
          const candidate = line.slice(2).trim();
          if (candidate && !isManifestInstructionComment(candidate)) {
            bookTitle = candidate;
            pickedCommentTitle = true;
          }
        }
        continue;
      }
      if (line.startsWith('@front')) {
        currentSection = 'front';
        const rest = line.replace(/^@front\s*/, '').trim();
        if (!rest) continue;
        // falls through if path on same line
        const resolvedRel = filesByRel.has(rest)
          ? rest
          : basePrefix
            ? toPosix(path.posix.normalize(path.posix.join(basePrefix, rest)))
            : rest;
        const target = filesByRel.get(resolvedRel);
        if (target) {
          claimedPaths.add(resolvedRel);
          const chRaw = await fs.readFile(target.absPath, 'utf-8');
          hashParts.push(`${resolvedRel}:${sha256Hex(chRaw, 12)}`);
          chapters.push({
            id: `ch_${sha256Hex(resolvedRel, 10)}`,
            title: extractTitleFromMarkdown(chRaw, path.posix.basename(resolvedRel, path.posix.extname(resolvedRel))),
            section: 'front',
            relativePath: resolvedRel,
          });
        } else {
          chapters.push({
            id: `ch_${sha256Hex(resolvedRel, 10)}`,
            title: path.posix.basename(resolvedRel),
            section: 'front',
            relativePath: resolvedRel,
            missing: true,
          });
        }
        continue;
      }
      if (line.startsWith('@part')) {
        currentSection = 'part';
        const partTitle = line.replace(/^@part\s*/, '').trim();
        if (partTitle && !partTitle.endsWith('.md') && !partTitle.endsWith('.mdx')) {
          chapters.push({
            id: `part_${sha256Hex(`${mf.relPosix}:${partTitle}:${chapters.length}`, 10)}`,
            title: partTitle,
            section: 'part',
            relativePath: mf.relPosix,
          });
          continue;
        }
      }
      // File path entry (supports both root-relative like docs/ch1.md and manifest-dir-relative)
      const cleanEntry = line.replace(/^@part\s+/, '').trim();
      const relFromRoot = toPosix(path.posix.normalize(cleanEntry));
      const relFromManifestDir = basePrefix
        ? toPosix(path.posix.normalize(path.posix.join(basePrefix, cleanEntry)))
        : relFromRoot;
      const target = filesByRel.get(relFromRoot) || filesByRel.get(relFromManifestDir);
      const chosenRel = target ? target.relPosix : relFromRoot;
      if (target) {
        claimedPaths.add(chosenRel);
        const chRaw = await fs.readFile(target.absPath, 'utf-8');
        hashParts.push(`${chosenRel}:${sha256Hex(chRaw, 12)}`);
        chapters.push({
          id: `ch_${sha256Hex(chosenRel, 10)}`,
          title: extractTitleFromMarkdown(chRaw, path.posix.basename(chosenRel, path.posix.extname(chosenRel))),
          section: currentSection === 'front' ? 'front' : 'chapter',
          relativePath: chosenRel,
        });
      } else {
        chapters.push({
          id: `ch_${sha256Hex(chosenRel, 10)}`,
          title: path.posix.basename(chosenRel),
          section: 'chapter',
          relativePath: chosenRel,
          missing: true,
        });
      }
    }

    claimedPaths.add(mf.relPosix);
    const licenseMeta = await detectLicenseMeta(options.absRoot, filesByRel, basePrefix);
    const rule = matchSubpathRule(mf.relPosix, options.subpathRules, options.projectId, options.brandId);
    if (rule.ambiguous) {
      conflicts.push({
        kind: 'route_ambiguity',
        key: mf.relPosix,
        detail: `Multiple subpath rules tied for "${mf.relPosix}".`,
      });
    }
    rawWorks.push({
      relativePath: mf.relPosix,
      legacySlug: basePrefix ? path.posix.basename(basePrefix) : 'manifest-book',
      title: bookTitle,
      kind: 'book',
      projectId: rule.projectId,
      brandId: rule.brandId,
      contentFingerprint: sha256Hex(hashParts.join('\n'), 20),
      chapters,
      licenseMeta,
    });
  }

  // 3) POST-PACK.md work packs
  const postPackFiles = walked.files.filter((f) => path.basename(f.relPosix).toUpperCase() === 'POST-PACK.MD');
  for (const pf of postPackFiles) {
    if (claimedPaths.has(pf.relPosix)) continue;
    const raw = await fs.readFile(pf.absPath, 'utf-8');
    const dirRel = path.posix.dirname(pf.relPosix);
    const normalizedDirRel = dirRel === '.' ? pf.relPosix : dirRel;
    const folderSlug = dirRel === '.' ? path.basename(options.absRoot) : path.posix.basename(dirRel);
    const rule = matchSubpathRule(normalizedDirRel, options.subpathRules, options.projectId, options.brandId);
    claimedPaths.add(pf.relPosix);
    rawWorks.push({
      relativePath: normalizedDirRel,
      legacySlug: folderSlug,
      title: extractTitleFromMarkdown(raw, folderSlug),
      kind: 'work-pack',
      projectId: rule.projectId,
      brandId: rule.brandId,
      contentFingerprint: sha256Hex(raw, 20),
    });
  }

  // 4) Multilingual MDX & docs (content/docs/** vs content/sources/**)
  const mdxDrafts: Array<{ work: RawDiscoveredWork; normRoute: string }> = [];
  for (const f of walked.files) {
    if (claimedPaths.has(f.relPosix)) continue;
    const lower = f.relPosix.toLowerCase();
    const isMdx = lower.endsWith('.mdx');
    const isContentDocs = /(^|\/)content\/docs\//.test(lower);
    const isContentSources = /(^|\/)content\/sources\//.test(lower);
    if (!isMdx && !isContentDocs && !isContentSources) continue;
    if (!lower.endsWith('.mdx') && !lower.endsWith('.md')) continue;

    const raw = await fs.readFile(f.absPath, 'utf-8');
    const { meta } = parseFrontmatter(raw);
    const title = extractTitleFromMarkdown(raw, path.posix.basename(f.relPosix, path.posix.extname(f.relPosix)));
    const customComponents = isMdx ? extractCustomJsxComponents(raw) : [];
    const { locale, siteRoute, normalizedRoute } = detectLocaleFromPath(f.relPosix, meta);
    const rule = matchSubpathRule(f.relPosix, options.subpathRules, options.projectId, options.brandId);
    claimedPaths.add(f.relPosix);

    const work: RawDiscoveredWork = {
      relativePath: f.relPosix,
      legacySlug: path.posix.basename(f.relPosix, path.posix.extname(f.relPosix)),
      title,
      kind: isContentSources ? 'source-doc' : 'article',
      projectId: rule.projectId,
      brandId: rule.brandId,
      contentFingerprint: sha256Hex(raw, 20),
      siteRoute: meta.route || siteRoute,
      localePair: { locale, confirmed: false },
      customComponents: customComponents.length > 0 ? customComponents : undefined,
      internalOnly: isContentSources || undefined,
    };
    rawWorks.push(work);
    if (!isContentSources) {
      mdxDrafts.push({ work, normRoute: normalizedRoute });
    }
  }

  // Pair multilingual MDX siblings by normalizedRoute (unconfirmed by default)
  const byNormRoute = new Map<string, RawDiscoveredWork[]>();
  for (const item of mdxDrafts) {
    const arr = byNormRoute.get(item.normRoute) || [];
    arr.push(item.work);
    byNormRoute.set(item.normRoute, arr);
  }
  for (const group of byNormRoute.values()) {
    if (group.length < 2) continue;
    for (const w of group) {
      const sibling = group.find((other) => other !== w && other.localePair?.locale !== w.localePair?.locale);
      if (sibling && w.localePair) {
        w.localePair.pairedRelativePath = sibling.relativePath;
        w.localePair.confirmed = false;
      }
    }
  }

  // 5) Remaining Markdown: Single-file books, internal strategy/plans, code-repo evidence, or standalone articles
  const isCodeRepo =
    filesByRel.has('package.json') ||
    filesByRel.has('Cargo.toml') ||
    filesByRel.has('pyproject.toml') ||
    filesByRel.has('go.mod');

  for (const f of walked.files) {
    if (claimedPaths.has(f.relPosix)) continue;
    if (!f.relPosix.toLowerCase().endsWith('.md')) continue;
    const baseLower = path.posix.basename(f.relPosix).toLowerCase();
    const dirRel = path.posix.dirname(f.relPosix);
    const dirPrefix = dirRel === '.' ? '' : dirRel + '/';

    // Skip license files as standalone works
    if (baseLower.startsWith('license')) {
      claimedPaths.add(f.relPosix);
      continue;
    }

    const raw = await fs.readFile(f.absPath, 'utf-8');
    const { meta, body } = parseFrontmatter(raw);
    const rule = matchSubpathRule(f.relPosix, options.subpathRules, options.projectId, options.brandId);
    const headings = Array.from(body.matchAll(/^##\s+(.+)$/gm)).map((m, idx) => ({
      id: `sec_${idx + 1}_${sha256Hex(`${f.relPosix}:${m[1]}`, 8)}`,
      title: m[1].trim(),
      section: 'chapter' as const,
      relativePath: f.relPosix,
      headingAnchor: m[1].trim(),
    }));

    const hasBookSiblings =
      walked.files.some((other) => other.relPosix.startsWith(`${dirPrefix}assets/`) || other.relPosix.startsWith(`${dirPrefix}presentation/`));
    const chapterHeadingCount = headings.filter((h) =>
      /^(第[一二三四五六七八九十百千万零〇0-9]+[章节回篇卷部]|(chapter|part)\s+[0-9ivxlcdm]+)/i.test(h.title)
    ).length;
    const hasExplicitBookMeta = meta.kind === 'book' || meta.type === 'book';
    const hasExplicitArticleMeta = meta.kind === 'article' || meta.type === 'article';
    const hasBookTitleHint =
      baseLower.includes('guide') ||
      baseLower.includes('book') ||
      baseLower.includes('书稿') ||
      /书\.md$/i.test(baseLower);
    const isSingleFileBook =
      !hasExplicitArticleMeta &&
      (hasExplicitBookMeta ||
        chapterHeadingCount >= 2 ||
        (hasBookTitleHint && headings.length >= 2) ||
        (hasBookSiblings && headings.length >= 2));

    const isInternalPlan = /(weekly[-_]?plan|strategy|roadmap|ops[-_]?plan)/i.test(baseLower);

    let kind: WorkKind = 'article';
    let evidenceLevel: EvidenceLevel | undefined;
    if (isSingleFileBook && !isInternalPlan && baseLower !== 'readme.md' && baseLower !== 'changelog.md') {
      kind = 'book';
    } else if (isCodeRepo && (baseLower === 'readme.md' || baseLower === 'changelog.md' || baseLower.startsWith('release'))) {
      kind = 'code-evidence';
      evidenceLevel = baseLower === 'changelog.md' || baseLower.startsWith('release') ? 'released' : 'code_exists';
    }

    claimedPaths.add(f.relPosix);
    const licenseMeta = kind === 'book' ? await detectLicenseMeta(options.absRoot, filesByRel, dirRel === '.' ? '' : dirRel) : undefined;
    rawWorks.push({
      relativePath: f.relPosix,
      legacySlug: path.posix.basename(f.relPosix, '.md'),
      title: extractTitleFromMarkdown(raw, path.posix.basename(f.relPosix, '.md')),
      kind,
      projectId: rule.projectId,
      brandId: rule.brandId,
      contentFingerprint: sha256Hex(raw, 20),
      chapters: kind === 'book' ? headings : undefined,
      licenseMeta,
      evidenceLevel,
      internalOnly: isInternalPlan || undefined,
    });
  }

  return {
    gitMeta,
    rawWorks,
    media,
    lfsPointers,
    ignoredSample: walked.ignoredSample,
    ignoredCount: walked.ignoredCount,
    rejectedSymlinks: walked.rejectedSymlinks,
    conflicts,
  };
}

function summarizeCounts(
  works: SourceWorkPreviewItem[],
  media: IndexedMediaItem[],
  lfsPointers: LfsPointerEntry[],
  ignoredCount: number,
  rejectedSymlinks: RejectedSymlink[],
  conflicts: SourceConflict[]
): SourceScanCounts {
  const mediaByRole: Record<MediaRole, number> = { raw: 0, subtitle: 0, preview: 0, final: 0 };
  for (const m of media) mediaByRole[m.role] = (mediaByRole[m.role] || 0) + 1;
  return {
    worksTotal: works.length,
    books: works.filter((w) => w.kind === 'book').length,
    articles: works.filter((w) => w.kind === 'article').length,
    workPacks: works.filter((w) => w.kind === 'work-pack').length,
    sourceDocs: works.filter((w) => w.kind === 'source-doc').length,
    codeEvidence: works.filter((w) => w.kind === 'code-evidence').length,
    mediaTotal: media.length,
    mediaByRole,
    lfsPointers: lfsPointers.length,
    ignoredCount,
    rejectedSymlinks: rejectedSymlinks.length,
    conflicts: conflicts.length,
  };
}

async function loadExistingRecordsForSource(workspaceDir: string, sourceId: string): Promise<WorkRelationRecord[]> {
  const dir = worksMetaDir(workspaceDir);
  const out: WorkRelationRecord[] = [];
  try {
    const names = await fs.readdir(dir);
    for (const name of names) {
      if (!name.endsWith('.json')) continue;
      const rec = await readJsonSafe<WorkRelationRecord>(path.join(dir, name));
      if (rec && rec.sourceId === sourceId) out.push(rec);
    }
  } catch {
    // none yet
  }
  return out;
}

export async function previewContentSource(options: {
  workspaceDir: string;
  dirPath: string;
  label?: string;
  accessTier?: SourceAccessTier;
  projectId?: string;
  brandId?: string;
  subpathRules?: SourceSubpathRule[];
}): Promise<SourcePreviewResult> {
  const absWs = path.resolve(options.workspaceDir);
  const absRoot = path.resolve(options.dirPath);
  assertNotSensitiveRoot(absRoot);
  const st = await fs.stat(absRoot);
  if (!st.isDirectory()) {
    throw new Error('Selected source path is not a directory');
  }
  const sourceId = computeSourceId(absRoot, 'content_dir');
  const label = (options.label || '').trim() || path.basename(absRoot) || sourceId;
  const accessTier: SourceAccessTier = options.accessTier || 'index_only';

  const deviceMap = await loadDeviceSourceMap(absWs);
  const otherRoots = Object.entries(deviceMap.roots)
    .filter(([sid]) => sid !== sourceId)
    .map(([, p]) => p);

  const analyzed = await analyzeSourceDirectory({
    absRoot,
    sourceId,
    label,
    accessTier,
    projectId: options.projectId,
    brandId: options.brandId,
    subpathRules: options.subpathRules,
    excludedNestedAbsRoots: otherRoots,
  });

  const existingRecords = await loadExistingRecordsForSource(absWs, sourceId);
  const byRel = new Map(existingRecords.map((r) => [r.relativePath, r]));
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  const allLegacyOwners = new Map<string, Set<string>>();
  for (const [slug, ids] of Object.entries(manifest.legacySlugIndex || {})) {
    allLegacyOwners.set(slug, new Set(ids));
  }

  const works: SourceWorkPreviewItem[] = analyzed.rawWorks.map((rw) => {
    const existing = byRel.get(rw.relativePath);
    const workId = existing ? existing.workId : `pending:${sha256Hex(`${sourceId}:${rw.relativePath}`, 10)}`;
    const prevOwners = allLegacyOwners.get(rw.legacySlug);
    if (prevOwners && prevOwners.size > 0 && (!existing || !prevOwners.has(existing.workId))) {
      analyzed.conflicts.push({
        kind: 'slug_collision',
        key: rw.legacySlug,
        detail: `Slug "${rw.legacySlug}" already exists in another source; partitioned under ${sourceId}.`,
      });
    }
    return {
      workId,
      sourceId,
      relativePath: rw.relativePath,
      legacySlug: rw.legacySlug,
      title: rw.title,
      kind: rw.kind,
      projectId: rw.projectId,
      brandId: rw.brandId,
      availability: 'active',
      externalModified: existing?.baselineHash ? existing.baselineHash !== rw.contentFingerprint : false,
      baselineHash: existing?.baselineHash || rw.contentFingerprint,
      contentFingerprint: rw.contentFingerprint,
      chapters: rw.chapters,
      chapterCount: rw.chapters ? rw.chapters.filter((c) => c.section !== 'part').length : 0,
      siteRoute: rw.siteRoute,
      localePair: rw.localePair,
      customComponents: rw.customComponents,
      licenseMeta: rw.licenseMeta,
      evidenceLevel: rw.evidenceLevel,
      internalOnly: rw.internalOnly,
      linkedMediaCount: rw.linkedMedia?.length || 0,
      action: existing ? 'reuse' : 'create',
    };
  });

  const counts = summarizeCounts(
    works,
    analyzed.media,
    analyzed.lfsPointers,
    analyzed.ignoredCount,
    analyzed.rejectedSymlinks,
    analyzed.conflicts
  );

  return {
    ok: true,
    dryRun: true,
    sourceId,
    label,
    accessTier,
    gitMeta: analyzed.gitMeta,
    counts,
    works,
    mediaSample: analyzed.media.slice(0, 25),
    lfsPointers: analyzed.lfsPointers,
    ignoredSample: analyzed.ignoredSample,
    rejectedSymlinks: analyzed.rejectedSymlinks,
    conflicts: analyzed.conflicts,
    snapshotAt: new Date().toISOString(),
  };
}

async function rescanSingleSourceLocked(options: {
  absWs: string;
  sourceId: string;
  absRoot: string;
  label: string;
  accessTier: SourceAccessTier;
  projectId?: string;
  brandId?: string;
  subpathRules?: SourceSubpathRule[];
  excludedNestedAbsRoots: string[];
}): Promise<MountedSourceSnapshot> {
  const now = new Date().toISOString();
  const manifest = await loadWorkspaceIdentityManifest(options.absWs);
  const index = await loadSourcesIndex(options.absWs);
  const existingSnapshot = index.sources[options.sourceId];

  // Check if source directory is reachable (offline snapshot handling)
  let isReachable = false;
  try {
    const st = await fs.stat(options.absRoot);
    isReachable = st.isDirectory();
  } catch {
    isReachable = false;
  }

  if (!isReachable) {
    const offlineWorks: SourceWorkPreviewItem[] = (existingSnapshot?.works || []).map((w) => ({
      ...w,
      availability: 'offline',
    }));
    const offlineMedia: IndexedMediaItem[] = (existingSnapshot?.media || []).map((m) => ({
      ...m,
      availability: 'offline',
    }));
    const offlineSnap: MountedSourceSnapshot = {
      sourceId: options.sourceId,
      label: existingSnapshot?.label || options.label,
      accessTier: existingSnapshot?.accessTier || options.accessTier,
      status: 'offline',
      projectId: existingSnapshot?.projectId || options.projectId,
      brandId: existingSnapshot?.brandId || options.brandId,
      subpathRules: existingSnapshot?.subpathRules || options.subpathRules,
      gitMeta: existingSnapshot?.gitMeta || { isGitRepo: false },
      counts: existingSnapshot?.counts || summarizeCounts([], [], [], 0, [], []),
      works: offlineWorks,
      media: offlineMedia,
      lfsPointers: existingSnapshot?.lfsPointers || [],
      ignoredCount: existingSnapshot?.ignoredCount || 0,
      rejectedSymlinks: existingSnapshot?.rejectedSymlinks || [],
      conflicts: existingSnapshot?.conflicts || [],
      snapshotAt: existingSnapshot?.snapshotAt || now,
    };
    const srcEntry = manifest.sources.find((s) => s.sourceId === options.sourceId);
    if (srcEntry) {
      srcEntry.status = 'offline';
    }
    index.sources[options.sourceId] = offlineSnap;
    index.updatedAt = now;
    await atomicWriteJson(manifestFilePath(options.absWs), manifest);
    await atomicWriteJson(sourcesIndexPath(options.absWs), index);
    return offlineSnap;
  }

  const analyzed = await analyzeSourceDirectory({
    absRoot: options.absRoot,
    sourceId: options.sourceId,
    label: options.label,
    accessTier: options.accessTier,
    projectId: options.projectId,
    brandId: options.brandId,
    subpathRules: options.subpathRules,
    excludedNestedAbsRoots: options.excludedNestedAbsRoots,
  });

  const existingRecords = await loadExistingRecordsForSource(options.absWs, options.sourceId);
  const byRel = new Map<string, WorkRelationRecord>();
  const byFingerprint = new Map<string, WorkRelationRecord[]>();
  for (const r of existingRecords) {
    byRel.set(r.relativePath, r);
    const fp = r.contentFingerprint || r.baselineHash;
    if (fp) {
      const list = byFingerprint.get(fp) || [];
      list.push(r);
      byFingerprint.set(fp, list);
    }
  }

  const matchedWorkIds = new Set<string>();
  const previewWorks: SourceWorkPreviewItem[] = [];
  const rawRelSet = new Set(analyzed.rawWorks.map((r) => r.relativePath));

  // Pass 1: Match by exact relativePath, then unique contentFingerprint (rename/move)
  for (const rw of analyzed.rawWorks) {
    const partitionedSlug = `${options.sourceId}:${rw.relativePath}`;
    let existing = byRel.get(rw.relativePath);
    let movedFrom: string | undefined;
    let action: 'create' | 'reuse' | 'moved' = 'create';

    if (existing) {
      action = 'reuse';
    } else {
      // Check if an unmatched existing record moved/renamed here (unique fingerprint match)
      const fpMatches = (byFingerprint.get(rw.contentFingerprint) || []).filter(
        (cand) => !matchedWorkIds.has(cand.workId) && !rawRelSet.has(cand.relativePath)
      );
      if (fpMatches.length === 1) {
        existing = fpMatches[0];
        movedFrom = existing.relativePath;
        action = 'moved';
        // Remove old partitionedSlug pointer
        if (manifest.slugToWorkId[existing.partitionedSlug] === existing.workId) {
          delete manifest.slugToWorkId[existing.partitionedSlug];
        }
      } else if (fpMatches.length > 1) {
        analyzed.conflicts.push({
          kind: 'rename_ambiguous',
          key: rw.relativePath,
          detail: `Multiple prior works match fingerprint for "${rw.relativePath}"; author confirmation needed.`,
          candidates: fpMatches.map((m) => m.relativePath),
        });
      }
    }

    const workId = existing?.workId || manifest.slugToWorkId[partitionedSlug] || crypto.randomUUID();
    matchedWorkIds.add(workId);

    const baselineHash = existing?.baselineHash || rw.contentFingerprint;
    const externalModified = Boolean(existing && existing.baselineHash && existing.baselineHash !== rw.contentFingerprint);

    const revisions = existing ? [...existing.revisions] : [];
    const latestRev = revisions[revisions.length - 1];
    if (!latestRev || latestRev.contentHash !== rw.contentFingerprint) {
      revisions.push({
        revId: `rev_${sha256Hex(`${workId}:${rw.contentFingerprint}:${revisions.length}`, 10)}`,
        contentHash: rw.contentFingerprint,
        createdAt: now,
      });
    }

    const record: WorkRelationRecord = {
      schemaVersion: 1,
      workId,
      legacySlug: rw.legacySlug,
      partitionedSlug,
      sourceId: options.sourceId,
      relativePath: rw.relativePath,
      title: rw.title,
      kind: rw.kind,
      projectId: rw.projectId || existing?.projectId,
      brandId: rw.brandId || existing?.brandId,
      manuscriptState: existing?.manuscriptState || 'draft',
      revisions,
      editions: existing?.editions || [],
      linkedAssetIds: existing?.linkedAssetIds || [],
      linkedSlotIds: existing?.linkedSlotIds || [],
      linkedPublicationIds: existing?.linkedPublicationIds || [],
      availability: 'active',
      contentFingerprint: rw.contentFingerprint,
      baselineHash,
      externalModified,
      licenseMeta: rw.licenseMeta,
      localePair: rw.localePair,
      siteRoute: rw.siteRoute,
      customComponents: rw.customComponents,
      evidenceLevel: rw.evidenceLevel,
      chapters: rw.chapters,
      linkedMedia: rw.linkedMedia,
      internalOnly: rw.internalOnly,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await atomicWriteJson(path.join(worksMetaDir(options.absWs), `${workId}.json`), record);
    manifest.slugToWorkId[partitionedSlug] = workId;
    const leg = new Set(manifest.legacySlugIndex[rw.legacySlug] || []);
    leg.add(workId);
    manifest.legacySlugIndex[rw.legacySlug] = Array.from(leg);

    previewWorks.push({
      workId,
      sourceId: options.sourceId,
      relativePath: rw.relativePath,
      legacySlug: rw.legacySlug,
      title: rw.title,
      kind: rw.kind,
      projectId: record.projectId,
      brandId: record.brandId,
      availability: 'active',
      externalModified,
      baselineHash,
      contentFingerprint: rw.contentFingerprint,
      chapters: rw.chapters,
      chapterCount: rw.chapters ? rw.chapters.filter((c) => c.section !== 'part').length : 0,
      siteRoute: rw.siteRoute,
      localePair: rw.localePair,
      customComponents: rw.customComponents,
      licenseMeta: rw.licenseMeta,
      evidenceLevel: rw.evidenceLevel,
      internalOnly: rw.internalOnly,
      linkedMediaCount: rw.linkedMedia?.length || 0,
      action,
      movedFrom,
    });
  }

  // Pass 2: Mark disappeared works in this source as 'missing' (never delete history!),
  // EXCEPT items handed off to a more specific nested mounted root.
  const realAbsRoot = await fs.realpath(options.absRoot);
  const nestedRealRoots: string[] = [];
  for (const ex of options.excludedNestedAbsRoots) {
    try {
      const r = await fs.realpath(ex);
      if (r !== realAbsRoot && isInsideRoot(r, realAbsRoot)) {
        nestedRealRoots.push(r);
      }
    } catch {
      // ignore unreachable nested root
    }
  }
  for (const prev of existingRecords) {
    if (matchedWorkIds.has(prev.workId)) continue;
    const prevAbs = path.resolve(realAbsRoot, prev.relativePath);
    let ownedByNested = false;
    for (const nr of nestedRealRoots) {
      if (isInsideRoot(prevAbs, nr)) {
        ownedByNested = true;
        break;
      }
    }
    if (ownedByNested) {
      if (manifest.slugToWorkId[prev.partitionedSlug] === prev.workId) {
        delete manifest.slugToWorkId[prev.partitionedSlug];
      }
      continue;
    }
    const missingRec: WorkRelationRecord = {
      ...prev,
      availability: 'missing',
      updatedAt: now,
    };
    await atomicWriteJson(path.join(worksMetaDir(options.absWs), `${prev.workId}.json`), missingRec);
    previewWorks.push({
      workId: prev.workId,
      sourceId: prev.sourceId,
      relativePath: prev.relativePath,
      legacySlug: prev.legacySlug,
      title: prev.title,
      kind: prev.kind,
      projectId: prev.projectId,
      brandId: prev.brandId,
      availability: 'missing',
      externalModified: prev.externalModified,
      baselineHash: prev.baselineHash,
      contentFingerprint: prev.contentFingerprint || '',
      chapters: prev.chapters,
      chapterCount: prev.chapters ? prev.chapters.filter((c) => c.section !== 'part').length : 0,
      siteRoute: prev.siteRoute,
      localePair: prev.localePair,
      customComponents: prev.customComponents,
      licenseMeta: prev.licenseMeta,
      evidenceLevel: prev.evidenceLevel,
      internalOnly: prev.internalOnly,
      linkedMediaCount: prev.linkedMedia?.length || 0,
    });
  }

  // Resolve pairedWorkId for multilingual MDX siblings
  const relToWorkId = new Map(previewWorks.map((w) => [w.relativePath, w.workId]));
  for (const w of previewWorks) {
    if (w.localePair?.pairedRelativePath) {
      w.localePair.pairedWorkId = relToWorkId.get(w.localePair.pairedRelativePath);
    }
  }

  // Update PortableSourceEntry in manifest (no absolute paths!)
  const existingSourceEntry = manifest.sources.find((s) => s.sourceId === options.sourceId);
  const sourceEntry: PortableSourceEntry = {
    sourceId: options.sourceId,
    label: options.label,
    kind: 'content_dir',
    readOnly: true,
    addedAt: existingSourceEntry?.addedAt || now,
    accessTier: options.accessTier,
    grantEpoch: existingSourceEntry?.grantEpoch ?? 1,
    status: 'active',
    projectId: options.projectId,
    brandId: options.brandId,
    gitMeta: analyzed.gitMeta,
    subpathRules: options.subpathRules,
    lastScannedAt: now,
  };
  if (existingSourceEntry) {
    Object.assign(existingSourceEntry, sourceEntry);
  } else {
    manifest.sources.push(sourceEntry);
  }
  manifest.readModelEnabled = true;
  manifest.updatedAt = now;

  const counts = summarizeCounts(
    previewWorks,
    analyzed.media,
    analyzed.lfsPointers,
    analyzed.ignoredCount,
    analyzed.rejectedSymlinks,
    analyzed.conflicts
  );

  const snapshot: MountedSourceSnapshot = {
    sourceId: options.sourceId,
    label: options.label,
    accessTier: options.accessTier,
    status: 'active',
    projectId: options.projectId,
    brandId: options.brandId,
    subpathRules: options.subpathRules,
    gitMeta: analyzed.gitMeta,
    counts,
    works: previewWorks,
    media: analyzed.media,
    lfsPointers: analyzed.lfsPointers,
    ignoredCount: analyzed.ignoredCount,
    rejectedSymlinks: analyzed.rejectedSymlinks,
    conflicts: analyzed.conflicts,
    snapshotAt: now,
  };

  index.sources[options.sourceId] = snapshot;
  index.updatedAt = now;

  await atomicWriteJson(manifestFilePath(options.absWs), manifest);
  await atomicWriteJson(sourcesIndexPath(options.absWs), index);
  return snapshot;
}

export async function mountContentSource(options: {
  workspaceDir: string;
  dirPath: string;
  label?: string;
  accessTier?: SourceAccessTier;
  projectId?: string;
  brandId?: string;
  subpathRules?: SourceSubpathRule[];
}): Promise<MountedSourceSnapshot> {
  const absWs = path.resolve(options.workspaceDir);
  const absRoot = path.resolve(options.dirPath);
  assertNotSensitiveRoot(absRoot);
  const st = await fs.stat(absRoot);
  if (!st.isDirectory()) {
    throw new Error('Selected source path is not a directory');
  }
  return withWorkspaceLock(absWs, async () => {
    const sourceId = computeSourceId(absRoot, 'content_dir');
    const label = (options.label || '').trim() || path.basename(absRoot) || sourceId;
    const accessTier: SourceAccessTier = options.accessTier || 'index_only';
    const deviceMap = await loadDeviceSourceMap(absWs);
    deviceMap.roots[sourceId] = absRoot;
    deviceMap.updatedAt = new Date().toISOString();
    await atomicWriteJson(deviceMapFilePath(absWs), deviceMap);

    const otherRoots = Object.entries(deviceMap.roots)
      .filter(([sid]) => sid !== sourceId)
      .map(([, p]) => p);

    const snapshot = await rescanSingleSourceLocked({
      absWs,
      sourceId,
      absRoot,
      label,
      accessTier,
      projectId: options.projectId,
      brandId: options.brandId,
      subpathRules: options.subpathRules,
      excludedNestedAbsRoots: otherRoots,
    });

    // If this newly mounted source is nested inside an already-mounted parent source, rescan the parent so nested items are deduplicated
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    for (const parent of manifest.sources) {
      if (parent.sourceId === sourceId || parent.status === 'detached') continue;
      const parentAbs = deviceMap.roots[parent.sourceId];
      if (parentAbs && absRoot !== parentAbs && isInsideRoot(absRoot, parentAbs)) {
        const parentExcludes = Object.entries(deviceMap.roots)
          .filter(([sid]) => sid !== parent.sourceId)
          .map(([, p]) => p);
        await rescanSingleSourceLocked({
          absWs,
          sourceId: parent.sourceId,
          absRoot: parentAbs,
          label: parent.label,
          accessTier: parent.accessTier || 'index_only',
          projectId: parent.projectId,
          brandId: parent.brandId,
          subpathRules: parent.subpathRules,
          excludedNestedAbsRoots: parentExcludes,
        });
      }
    }

    return snapshot;
  });
}

export async function rescanContentSource(
  workspaceDir: string,
  sourceId: string
): Promise<{ ok: true; sources: MountedSourceSnapshot[] }> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const deviceMap = await loadDeviceSourceMap(absWs);
    const targets =
      sourceId === 'all'
        ? manifest.sources.filter((s) => s.kind === 'content_dir' && s.status !== 'detached')
        : manifest.sources.filter((s) => s.sourceId === sourceId && s.status !== 'detached');

    if (sourceId !== 'all' && targets.length === 0) {
      throw new Error(`Mounted source not found: ${sourceId}`);
    }

    const activeRoots = manifest.sources
      .filter((s) => s.status !== 'detached' && deviceMap.roots[s.sourceId])
      .map((s) => ({ sid: s.sourceId, root: deviceMap.roots[s.sourceId] }));

    const results: MountedSourceSnapshot[] = [];
    for (const s of targets) {
      const absRoot = deviceMap.roots[s.sourceId];
      if (!absRoot) continue;
      const excludes = activeRoots.filter((r) => r.sid !== s.sourceId).map((r) => r.root);
      const snap = await rescanSingleSourceLocked({
        absWs,
        sourceId: s.sourceId,
        absRoot,
        label: s.label,
        accessTier: s.accessTier || 'index_only',
        projectId: s.projectId,
        brandId: s.brandId,
        subpathRules: s.subpathRules,
        excludedNestedAbsRoots: excludes,
      });
      results.push(snap);
    }
    return { ok: true, sources: results };
  });
}

export async function detachContentSource(
  workspaceDir: string,
  sourceId: string
): Promise<{ ok: true; sourceId: string; status: 'detached'; affectedWorks: number }> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const now = new Date().toISOString();
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const index = await loadSourcesIndex(absWs);
    const entry = manifest.sources.find((s) => s.sourceId === sourceId);
    if (!entry) {
      throw new Error(`Mounted source not found: ${sourceId}`);
    }
    entry.status = 'detached';
    manifest.updatedAt = now;

    const existingRecords = await loadExistingRecordsForSource(absWs, sourceId);
    for (const rec of existingRecords) {
      const detachedRec: WorkRelationRecord = {
        ...rec,
        availability: 'detached',
        updatedAt: now,
      };
      await atomicWriteJson(path.join(worksMetaDir(absWs), `${rec.workId}.json`), detachedRec);
    }

    if (index.sources[sourceId]) {
      index.sources[sourceId] = {
        ...index.sources[sourceId],
        status: 'detached',
        works: index.sources[sourceId].works.map((w) => ({ ...w, availability: 'detached' })),
        media: index.sources[sourceId].media.map((m) => ({ ...m, availability: 'detached' })),
      };
      index.updatedAt = now;
    }

    await atomicWriteJson(manifestFilePath(absWs), manifest);
    await atomicWriteJson(sourcesIndexPath(absWs), index);
    return { ok: true, sourceId, status: 'detached', affectedWorks: existingRecords.length };
  });
}

export async function listMountedSources(workspaceDir: string): Promise<{
  ok: true;
  updatedAt: string;
  sources: Array<{
    sourceId: string;
    label: string;
    accessTier: SourceAccessTier;
    status: 'active' | 'detached' | 'offline';
    projectId?: string;
    brandId?: string;
    gitMeta: SourceGitMeta;
    counts: SourceScanCounts;
    snapshotAt: string;
  }>;
}> {
  const absWs = path.resolve(workspaceDir);
  const index = await loadSourcesIndex(absWs);
  const sources = Object.values(index.sources).map((s) => ({
    sourceId: s.sourceId,
    label: s.label,
    accessTier: s.accessTier,
    status: s.status,
    projectId: s.projectId,
    brandId: s.brandId,
    gitMeta: s.gitMeta,
    counts: s.counts,
    snapshotAt: s.snapshotAt,
  }));
  return { ok: true, updatedAt: index.updatedAt, sources };
}

export async function queryMountedSourceItems(options: {
  workspaceDir: string;
  sourceId: string;
  kind?: string;
  mediaRole?: string;
  locale?: string;
  availability?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  ok: true;
  mode: 'works' | 'media';
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: Array<SourceWorkPreviewItem | IndexedMediaItem>;
}> {
  const absWs = path.resolve(options.workspaceDir);
  const index = await loadSourcesIndex(absWs);
  const page = Math.max(1, Number(options.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(options.pageSize || 25)));
  const q = (options.q || '').trim().toLowerCase();
  const snapshots =
    options.sourceId === 'all'
      ? Object.values(index.sources).filter((s) => s.status !== 'detached')
      : index.sources[options.sourceId]
        ? [index.sources[options.sourceId]]
        : [];

  if (options.kind === 'media') {
    let mediaList = snapshots.flatMap((s) => s.media);
    if (options.mediaRole && options.mediaRole !== 'all') {
      mediaList = mediaList.filter((m) => m.role === options.mediaRole);
    }
    if (options.availability && options.availability !== 'all') {
      mediaList = mediaList.filter((m) => m.availability === options.availability);
    }
    if (q) {
      mediaList = mediaList.filter(
        (m) => m.name.toLowerCase().includes(q) || m.relativePath.toLowerCase().includes(q)
      );
    }
    const total = mediaList.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    return {
      ok: true,
      mode: 'media',
      total,
      page,
      pageSize,
      totalPages,
      items: mediaList.slice(start, start + pageSize),
    };
  }

  let worksList = snapshots.flatMap((s) => s.works);
  if (options.kind && options.kind !== 'all') {
    worksList = worksList.filter((w) => w.kind === options.kind);
  }
  if (options.locale && options.locale !== 'all') {
    worksList = worksList.filter((w) => w.localePair?.locale === options.locale);
  }
  if (options.availability && options.availability !== 'all') {
    if (options.availability === 'modified') {
      worksList = worksList.filter((w) => Boolean(w.externalModified));
    } else {
      worksList = worksList.filter((w) => w.availability === options.availability);
    }
  }
  if (q) {
    worksList = worksList.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.relativePath.toLowerCase().includes(q) ||
        (w.siteRoute || '').toLowerCase().includes(q)
    );
  }

  const total = worksList.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  return {
    ok: true,
    mode: 'works',
    total,
    page,
    pageSize,
    totalPages,
    items: worksList.slice(start, start + pageSize),
  };
}

export async function readMountedItemContent(options: {
  workspaceDir: string;
  workId: string;
  chapterPath?: string;
  fullText?: boolean;
}): Promise<{
  ok: true;
  work: SourceWorkPreviewItem;
  sourceLabel: string;
  accessTier: SourceAccessTier;
  activeChapterPath: string;
  format: 'markdown' | 'mdx-static' | 'manifest' | 'text';
  mdxExecuted: false;
  readOnly: true;
  offlineSnapshot: boolean;
  snapshotAt: string;
  content: string;
  truncated: boolean;
}> {
  const absWs = path.resolve(options.workspaceDir);
  const workId = options.workId.trim();
  if (!workId || workId.includes('/') || workId.includes('\\') || workId.includes('..')) {
    throw new Error('Invalid workId');
  }
  const index = await loadSourcesIndex(absWs);
  let foundSnap: MountedSourceSnapshot | undefined;
  let foundWork: SourceWorkPreviewItem | undefined;
  for (const snap of Object.values(index.sources)) {
    const hit = snap.works.find((w) => w.workId === workId);
    if (hit) {
      foundSnap = snap;
      foundWork = hit;
      break;
    }
  }
  if (!foundSnap || !foundWork) {
    throw new Error('Mounted work not found');
  }
  if (foundSnap.status === 'detached' || foundWork.availability === 'detached') {
    throw new Error('Source is detached; remount to inspect original content');
  }

  // Determine target relative path (strictly POSIX relative, never bare absolute path)
  let targetRel = foundWork.relativePath;
  if (foundWork.kind === 'work-pack' && !targetRel.toLowerCase().endsWith('.md')) {
    targetRel = path.posix.join(targetRel, 'POST-PACK.md');
  }
  if (options.chapterPath && options.chapterPath.trim()) {
    const reqCh = options.chapterPath.trim();
    if (path.isAbsolute(reqCh) || reqCh.includes('..') || reqCh.includes('\\')) {
      throw new Error('Invalid chapter path');
    }
    const allowed = (foundWork.chapters || []).some((c) => c.relativePath === reqCh);
    if (!allowed && reqCh !== targetRel) {
      throw new Error('Chapter path is not part of this work');
    }
    targetRel = reqCh;
  } else if (foundWork.kind === 'book' && foundWork.chapters && foundWork.chapters.length > 0) {
    const firstReadable = foundWork.chapters.find((c) => c.section !== 'part' && !c.missing);
    if (firstReadable) {
      targetRel = firstReadable.relativePath;
    }
  }

  const deviceMap = await loadDeviceSourceMap(absWs);
  const absRoot = deviceMap.roots[foundSnap.sourceId];
  if (!absRoot) {
    return {
      ok: true,
      work: foundWork,
      sourceLabel: foundSnap.label,
      accessTier: foundSnap.accessTier,
      activeChapterPath: targetRel,
      format: targetRel.toLowerCase().endsWith('.mdx') ? 'mdx-static' : 'markdown',
      mdxExecuted: false,
      readOnly: true,
      offlineSnapshot: true,
      snapshotAt: foundSnap.snapshotAt,
      content: `[离线快照 · 拍摄于 ${foundSnap.snapshotAt}] 本机目录映射不可用，请重新映射或重连来源目录后读取原文。`,
      truncated: false,
    };
  }

  // Verify realRoot and strict symlink/containment boundary
  let realRoot: string;
  try {
    realRoot = await fs.realpath(absRoot);
  } catch {
    return {
      ok: true,
      work: foundWork,
      sourceLabel: foundSnap.label,
      accessTier: foundSnap.accessTier,
      activeChapterPath: targetRel,
      format: targetRel.toLowerCase().endsWith('.mdx') ? 'mdx-static' : 'markdown',
      mdxExecuted: false,
      readOnly: true,
      offlineSnapshot: true,
      snapshotAt: foundSnap.snapshotAt,
      content: `[离线快照 · 拍摄于 ${foundSnap.snapshotAt}] 来源目录当前不可达，保留只读索引与章节结构。`,
      truncated: false,
    };
  }

  const absTarget = path.resolve(absRoot, targetRel);
  let realTarget: string;
  try {
    realTarget = await fs.realpath(absTarget);
  } catch {
    throw new Error('Target file is missing on disk');
  }
  if (!isInsideRoot(realTarget, realRoot)) {
    throw new Error('Access denied: target escapes authorized source root');
  }

  const raw = await fs.readFile(realTarget, 'utf-8');
  const maxChars = 60000;
  const truncated = !options.fullText && raw.length > maxChars;
  const content = truncated ? raw.slice(0, maxChars) + '\n\n... [只读预览已截断，原文件未修改]' : raw;
  const lower = targetRel.toLowerCase();
  const format = lower.endsWith('.mdx')
    ? 'mdx-static'
    : lower.endsWith('manifest.txt')
      ? 'manifest'
      : lower.endsWith('.md')
        ? 'markdown'
        : 'text';

  return {
    ok: true,
    work: foundWork,
    sourceLabel: foundSnap.label,
    accessTier: foundSnap.accessTier,
    activeChapterPath: targetRel,
    format,
    mdxExecuted: false,
    readOnly: true,
    offlineSnapshot: false,
    snapshotAt: foundSnap.snapshotAt,
    content,
    truncated,
  };
}

export async function exportSourceRegistry(workspaceDir: string): Promise<{
  ok: true;
  schemaVersion: 1;
  exportedAt: string;
  sources: PortableSourceEntry[];
  slugToWorkId: Record<string, string>;
  worksCount: number;
}> {
  const absWs = path.resolve(workspaceDir);
  const manifest = await loadWorkspaceIdentityManifest(absWs);
  return {
    ok: true,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    sources: manifest.sources.filter((s) => s.kind === 'content_dir'),
    slugToWorkId: { ...manifest.slugToWorkId },
    worksCount: Object.keys(manifest.slugToWorkId).length,
  };
}

export async function remapSourceRegistry(
  workspaceDir: string,
  roots: Record<string, string>
): Promise<{
  ok: true;
  remappedSourceIds: string[];
  preservedWorkIds: number;
}> {
  const absWs = path.resolve(workspaceDir);
  return withWorkspaceLock(absWs, async () => {
    const manifest = await loadWorkspaceIdentityManifest(absWs);
    const deviceMap = await loadDeviceSourceMap(absWs);
    const remappedSourceIds: string[] = [];

    for (const [sourceId, newDir] of Object.entries(roots)) {
      if (!newDir || typeof newDir !== 'string') continue;
      const absNew = path.resolve(newDir);
      assertNotSensitiveRoot(absNew);
      const st = await fs.stat(absNew);
      if (!st.isDirectory()) {
        throw new Error(`Remap path is not a directory for ${sourceId}`);
      }
      deviceMap.roots[sourceId] = absNew;
      remappedSourceIds.push(sourceId);
    }
    deviceMap.updatedAt = new Date().toISOString();
    await atomicWriteJson(deviceMapFilePath(absWs), deviceMap);

    let preservedWorkIds = 0;
    const activeRoots = manifest.sources
      .filter((s) => s.status !== 'detached' && deviceMap.roots[s.sourceId])
      .map((s) => ({ sid: s.sourceId, root: deviceMap.roots[s.sourceId] }));

    for (const sid of remappedSourceIds) {
      const entry = manifest.sources.find((s) => s.sourceId === sid);
      if (!entry) continue;
      const excludes = activeRoots.filter((r) => r.sid !== sid).map((r) => r.root);
      const snap = await rescanSingleSourceLocked({
        absWs,
        sourceId: sid,
        absRoot: deviceMap.roots[sid],
        label: entry.label,
        accessTier: entry.accessTier || 'index_only',
        projectId: entry.projectId,
        brandId: entry.brandId,
        subpathRules: entry.subpathRules,
        excludedNestedAbsRoots: excludes,
      });
      preservedWorkIds += snap.works.filter((w) => w.action === 'reuse' || w.availability === 'active').length;
    }

    return { ok: true, remappedSourceIds, preservedWorkIds };
  });
}
