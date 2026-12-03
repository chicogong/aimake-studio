import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { stringify } from 'yaml';
import { readSlideImage } from '../renderer/cover-image.js';
import { serializeDeckMarkdown } from '../renderer/deck-parser.js';
import type { DeckDocument } from '../schema/types.js';
import { assertRealParentWithinRoot, assertRealPathWithinRoot } from '../speech/foundation.js';
import { parseMarkdown } from './lwc-core/frontmatter.js';

const recordName = /^\d{4}-\d{2}-\d{2}-.+-[a-f0-9]{16}\.md$/u;
const clean = (value: string) => value.replace(/\s+/g, ' ').trim();

function localReference(root: string, file: string) {
  const relative = path.relative(path.resolve(root), path.resolve(file));
  return relative.startsWith('..' + path.sep) || path.isAbsolute(relative) || relative === '..'
    ? undefined : relative.split(path.sep).join('/');
}

async function writeImmutable(root: string, target: string, content: string | Buffer) {
  await assertRealParentWithinRoot(root, target);
  const temp = path.join(path.dirname(target), '.' + randomUUID() + '.tmp');
  try {
    await fs.writeFile(temp, content, { flag: 'wx' });
    try {
      await fs.link(temp, target);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      await assertRealPathWithinRoot(root, target);
      return false;
    }
  } finally {
    await fs.rm(temp, { force: true });
  }
}

async function snapshotEdition(root: string, deck: DeckDocument) {
  const directory = path.join(root, 'outputs', 'editions');
  await assertRealParentWithinRoot(root, directory);
  await fs.mkdir(directory, { recursive: true });
  await assertRealPathWithinRoot(root, directory);
  const archived = structuredClone(deck);
  for (const slide of archived.slides) {
    const embedded = await readSlideImage(deck, slide);
    if (!embedded) continue;
    const comma = embedded.indexOf(',');
    const bytes = Buffer.from(embedded.slice(comma + 1), 'base64');
    const sha = createHash('sha256').update(bytes).digest('hex');
    const subtype = embedded.slice('data:image/'.length, embedded.indexOf(';'));
    const asset = sha + '.' + (subtype === 'jpeg' ? 'jpg' : subtype);
    const assetDir = path.join(directory, 'assets');
    await fs.mkdir(assetDir, { recursive: true });
    await writeImmutable(root, path.join(assetDir, asset), bytes);
    slide.imageUrl = './assets/' + asset;
  }
  const markdown = serializeDeckMarkdown(archived);
  const id = createHash('sha256').update(markdown).digest('hex');
  const snapshot = 'outputs/editions/' + id + '.deck.md';
  await writeImmutable(root, path.join(root, snapshot), markdown);
  return snapshot;
}

/** Write an immutable, local recollection of one edition. No model or external service is called. */
export async function recordCreativeWork(root: string, slug: string, deck: DeckDocument, artifacts: string[], decision = '') {
  const { title, template, aspect, edition, accentColor, persona, locale } = deck.frontmatter;
  if (decision.length > 1000) throw new Error('编辑手记最多可写 1000 个字符。');
  const deckRef = deck.sourcePath && localReference(root, deck.sourcePath);
  const day = new Date().toISOString().slice(0, 10);
  const artifactsForReader = artifacts.map(file => localReference(root, file) ?? ('工作区外文件 · ' + path.basename(file)));
  const references = [...new Set(artifactsForReader)].sort();
  const snapshot = await snapshotEdition(root, deck);
  const hash = createHash('sha256').update(snapshot).update(JSON.stringify([deckRef, references, decision])).digest('hex');
  const record = day + '-' + slug + '-' + hash.slice(0, 16) + '.md';
  const target = path.join(root, 'outputs', record);
  await assertRealParentWithinRoot(root, target);
  const meta = { kind: 'aimake-creative-memory', title, date: day, template, aspect, edition, accentColor, persona, locale, deck: deckRef, snapshot, editorNotePreview: clean(decision).slice(0, 56) || undefined };
  const body = [
    '---', stringify(meta).trimEnd(), '---', '', '# ' + clean(title), '',
    '## 下期可沿用的编辑决定', decision.trim() || '本期未填写编辑手记。', '',
    '## 版式与节奏', [template, aspect, edition, accentColor, persona, locale].filter(Boolean).join(' · '),
    deck.slides.map(slide => slide.layout + (slide.imagePlacement === 'background' ? '（满版配图）' : '')).join(' → '),
    '', '## 本期内容与出处',
    ...deck.slides.map(slide => {
      const evidence = slide.metrics.map(metric => metric.label + ' ' + metric.value).join('，');
      const detail = [slide.subtitle, slide.bodyParagraphs[0] ?? slide.bullets[0], evidence].filter(Boolean).join(' · ');
      return '- ' + clean(slide.title) + (detail ? ' — ' + clean(detail).slice(0, 360) : '') +
        (slide.cite ? '\n  来源 ' + (slide.citeLabel ? clean(slide.citeLabel) + ' · ' : '') + clean(slide.cite) : '');
    }),
    '', '## 本地交付', '本期定稿：' + snapshot, ...(deckRef ? ['原稿：' + deckRef] : []),
    ...references.map(file => '- ' + file), '',
  ].join('\n');
  if (await writeImmutable(root, target, body)) {
    await fs.appendFile(path.join(root, 'wiki', 'log.md'), '- **COMPOUND** [[' + '../outputs/' + record + '|' + clean(title) + ']]\n', 'utf8');
  }
  return target;
}

export async function readCreativeMemory(root: string, record: string) {
  const filename = path.basename(record);
  if (record !== 'outputs/' + filename || !recordName.test(filename)) throw new Error('请选择当前知识库中的作品记录。');
  const target = path.join(root, record);
  await assertRealPathWithinRoot(root, target);
  const { data, content } = parseMarkdown(await fs.readFile(target, 'utf8'));
  if (data.kind !== 'aimake-creative-memory') throw new Error('所选文件不是作品记录。');
  return { record, title: String(data.title), date: String(data.date), template: String(data.template),
    editorNotePreview: typeof data.editorNotePreview === 'string' ? data.editorNotePreview : undefined,
    snapshot: typeof data.snapshot === 'string' ? data.snapshot : undefined,
    deck: typeof data.deck === 'string' ? data.deck : undefined,
    markdown: content.trim().slice(0, 6000), truncated: content.trim().length > 6000 };
}

export async function listCreativeMemories(root: string) {
  const dir = path.join(root, 'outputs');
  try {
    await assertRealPathWithinRoot(root, dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const entries = (await fs.readdir(dir, { withFileTypes: true })).filter(entry => entry.isFile() && recordName.test(entry.name));
  const rows = await Promise.all(entries.map(async entry => ({ name: entry.name, mtime: (await fs.stat(path.join(dir, entry.name))).mtimeMs })));
  const latest = rows.sort((a, b) => b.mtime - a.mtime || a.name.localeCompare(b.name)).slice(0, 30);
  return Promise.all(latest.map(async entry => {
    const { record, title, date, template, deck, snapshot, editorNotePreview } = await readCreativeMemory(root, 'outputs/' + entry.name);
    return { record, title, date, template, deck, snapshot, editorNotePreview };
  }));
}
