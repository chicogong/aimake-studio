import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { assertRealParentWithinRoot, assertRealPathWithinRoot } from '../speech/foundation.js';
import { collectArticleAssets } from './article-assets.js';
import { compoundOutputToWiki } from '../wiki/wiki-engine.js';
import { adaptContentForPlatforms, parsePublicationDeck } from './markdown-adapter.js';
import { attemptBrowserPublish, editorUrls } from './browser-publisher.js';
import { writeOfflineReader } from './offline-reader.js';
import { isSafeRelativeImagePath, readDeckSlideImages, readSlideImage } from '../renderer/cover-image.js';
import { exportDeckBundle } from '../renderer/exporter-media.js';
import type { DeckDocument } from '../schema/types.js';
import {
  VALID_PUBLISH_PLATFORMS,
  type DeliveryCitation,
  type PlatformPublishResult,
  type PublishOptions,
  type PublishPlatform,
  type PublishSummary,
} from './types.js';

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'article';
}

const platformLabels: Record<PublishPlatform, string> = {
  wechat: '微信公众号', zhihu: '知乎专栏', juejin: '稀土掘金', xiaohongshu: '小红书', pack: '跨平台清单', all: '全部渠道',
};

function deliveryTargets(requested?: PublishPlatform[]): Exclude<PublishPlatform, 'all'>[] {
  const targets = new Set(requested?.length ? requested : ['all']);
  const invalid = [...targets].filter(target => target !== 'all' && !VALID_PUBLISH_PLATFORMS.some(item => item === target));
  if (invalid.length) {
    throw Object.assign(new Error(`Unsupported publish target(s): ${invalid.map(t => JSON.stringify(t)).join(', ')}. Supported targets: ${VALID_PUBLISH_PLATFORMS.join(', ')} (or 'all').`), {
      code: 'INVALID_ARGUMENTS', exitCode: 2,
    });
  }
  if (targets.has('all')) return [...VALID_PUBLISH_PLATFORMS];
  return [...targets] as Exclude<PublishPlatform, 'all'>[];
}

function collectCitations(deck: DeckDocument | null, markdown: string): DeliveryCitation[] {
  if (deck) return deck.slides.flatMap((s, i) => s.cite ? [{ url: s.cite, label: s.citeLabel, slide: i + 1 }] : []);
  const links = new Map<string, DeliveryCitation>();
  marked.walkTokens(marked.lexer(markdown), token => {
    if (token.type === 'link' && /^(https?:\/\/|(?:\.\/)?(?:sources|wiki)\/)/i.test(token.href)) {
      links.set(token.href, { url: token.href, label: token.text });
    }
  });
  return [...links.values()];
}

function isInside(root: string, file: string): boolean {
  const rel = path.relative(root, file);
  return Boolean(rel && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel));
}

/** A relative source reference resolves beside a deck first, then inside the selected workspace. */
async function snapshotCitations(
  dir: string, source: string, workspace: string, citations: DeliveryCitation[], sourceCopy: string
): Promise<string[]> {
  const copied = new Set<string>();
  for (const cite of citations) {
    const rel = cite.url.split('#')[0].replace(/^\.\//, '');
    if (!/^(sources|wiki)\/.+\.(md|txt|csv|tsv)$/i.test(rel) || rel.includes('\\') || rel.split('/').includes('..')) continue;
    const bundled = path.posix.join(path.posix.dirname(sourceCopy), rel);
    if (!copied.has(bundled)) {
      for (const dirName of new Set([path.dirname(source), workspace])) {
        const root = await fs.realpath(dirName);
        const sourceRoot = path.join(root, rel.split('/')[0]);
        const actual = await fs.realpath(path.join(root, rel)).catch(() => undefined);
        if (!actual || !isInside(sourceRoot, actual) || !(await fs.stat(actual)).isFile()) continue;
        const target = path.join(dir, bundled);
        await fs.mkdir(path.dirname(target), { recursive: true });
        await fs.copyFile(actual, target);
        copied.add(bundled);
        break;
      }
    }
    if (copied.has(bundled)) cite.bundledPath = bundled;
  }
  return [...copied];
}

/** Preserve the editable manuscript and its local raster artwork at the same relative paths. */
async function snapshotSource(dir: string, sourceCopy: string, raw: Buffer, deck: DeckDocument | null, articleFiles?: Map<string, string>): Promise<string[]> {
  await fs.mkdir(path.join(dir, path.dirname(sourceCopy)), { recursive: true });
  await fs.writeFile(path.join(dir, sourceCopy), raw);
  const copied = new Set([sourceCopy]);
  for (const [bundled, original] of articleFiles || []) {
    await fs.mkdir(path.join(dir, path.dirname(bundled)), { recursive: true });
    await fs.copyFile(original, path.join(dir, bundled));
    copied.add(bundled);
  }
  for (const slide of deck?.slides || []) {
    if (!deck || !isSafeRelativeImagePath(slide.imageUrl)) continue;
    const asset = path.normalize(slide.imageUrl);
    if (asset === '..' || asset.startsWith('..' + path.sep)) continue;
    const filename = path.join('source', asset);
    if (copied.has(filename)) continue;
    const data = await readSlideImage(deck, slide);
    if (!data) continue;
    await fs.mkdir(path.join(dir, path.dirname(filename)), { recursive: true });
    await fs.writeFile(path.join(dir, filename), Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'));
    copied.add(filename);
  }
  return [...copied];
}

/** Publish a complete directory atomically. Existing deliveries keep their original files. */
async function installBundle(staging: string, preferred: string, slug: string, custom: boolean): Promise<string> {
  try {
    await fs.rename(staging, preferred);
    return preferred;
  } catch (err) {
    if (!['ENOTEMPTY', 'EEXIST'].includes((err as NodeJS.ErrnoException).code || '')) throw err;
    const prefix = custom ? path.join(preferred, slug + '-') : preferred + '-';
    const available = await fs.mkdtemp(prefix);
    try {
      await fs.rename(staging, available);
      return available;
    } catch (error) {
      await fs.rmdir(available).catch(() => {});
      throw error;
    }
  }
}

async function journalDelivery(workspace: string, summary: PublishSummary): Promise<void> {
  const directory = path.join(workspace, 'wiki');
  const file = path.join(directory, 'published.md');
  await fs.mkdir(directory, { recursive: true });
  try {
    await fs.writeFile(file, '# 作品交付记录\n', { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  const receiptLink = path.relative(directory, path.resolve(workspace, summary.receiptPath))
    .split(path.sep).map(encodeURIComponent).join('/');
  await fs.appendFile(file, [
    '', `## ${summary.timestamp} · ${summary.title.replace(/[\r\n]+/g, ' ')}`,
    `- 原稿 \`${summary.sourceFile}\``,
    `- [本地交付回执](${receiptLink})`,
    ...(summary.memoryRecord ? [`- 作品记忆 \`${summary.memoryRecord}\``] : []),
    `- 渠道 ${summary.results.map(r => `${r.platform} (${r.status})`).join('、')}`, '',
  ].join('\n'));
}

export async function publishContent(sourceFile: string, options: PublishOptions = {}): Promise<PublishSummary> {
  const targets = deliveryTargets(options.targets);
  if (options.draft === false) {
    throw Object.assign(new Error('Direct publishing is unavailable. Use draft mode to prepare the files and finish publication in the platform editor.'), { code: 'INVALID_ARGUMENTS', exitCode: 2 });
  }
  if ((options.editorNote?.length ?? 0) > 1000) {
    throw Object.assign(new Error('编辑手记最多可写 1000 个字符。'), { code: 'INVALID_ARGUMENTS', exitCode: 2 });
  }
  const workspace = path.resolve(options.workspaceDir || process.cwd());
  const source = path.resolve(workspace, sourceFile);
  if (options.workspaceDir) {
    await assertRealParentWithinRoot(workspace, source);
    await assertRealPathWithinRoot(workspace, source);
  }
  const raw = await fs.readFile(source);
  const markdown = raw.toString('utf8');
  const deck = parsePublicationDeck(markdown, source);
  if (options.editorNote && !deck) {
    throw Object.assign(new Error('编辑手记适用于 .deck.md 作品。'), { code: 'INVALID_ARGUMENTS', exitCode: 2 });
  }
  const imageRoot = !options.workspaceDir && !isInside(workspace, source) ? path.dirname(source) : workspace;
  const article = deck ? undefined : await collectArticleAssets(markdown, source, imageRoot);
  const sourceCopy = article?.sourceCopy || path.posix.join('source', path.basename(source));
  const slideImages = deck ? await readDeckSlideImages(deck) : undefined;
  const adapted = adaptContentForPlatforms(article?.channelMarkdown ?? markdown, source, { ...options, targets }, deck, slideImages);
  const title = adapted.all.title;
  const timestamp = new Date().toISOString();
  const slug = timestamp.slice(0, 10) + '-' + slugify(title);
  const preferred = options.outDir ? path.resolve(workspace, options.outDir) : path.join(workspace, 'exports', 'publish', slug);
  const parent = path.dirname(preferred);
  await fs.mkdir(parent, { recursive: true });
  const staging = await fs.mkdtemp(path.join(parent, '.aimake-delivery-'));
  try {
    const artifacts = await snapshotSource(staging, sourceCopy, raw, deck, article?.files);
    const citations = collectCitations(deck, markdown);
    artifacts.push(...await snapshotCitations(staging, source, workspace, citations, sourceCopy));
    let cardExportError: string | undefined;
    if (deck) {
      await writeOfflineReader(path.join(staging, 'work.html'), deck, markdown, path.basename(source, '.deck.md') + '.deck.md');
      artifacts.push('work.html');
      if (targets.includes('xiaohongshu')) {
        const cardDir = path.join(staging, 'cards');
        try {
          const pngs = await exportDeckBundle(deck, 'png', cardDir);
          artifacts.push(...pngs.map(file => path.relative(staging, file)));
        } catch {
          await fs.rm(cardDir, { recursive: true, force: true });
          cardExportError = 'PNG export did not finish. The HTML artwork and caption are available; retry the PNG export with a local browser.';
        }
      }
    }
    const results: PlatformPublishResult[] = [];
    for (const platform of targets) {
      const item = adapted[platform];
      const content = platform === 'pack' ? JSON.stringify({
        ...item.metadata,
        sourcePath: sourceCopy,
        artifacts: [...new Set([...artifacts, ...targets.map(target => adapted[target].fileName)])],
        receipt: 'receipt.json',
      }, null, 2) + '\n' : item.content;
      await fs.writeFile(path.join(staging, item.fileName), content);
      artifacts.push(item.fileName);
      const incomplete = platform === 'xiaohongshu' && cardExportError;
      results.push({
        platform, status: incomplete ? 'partial' : 'packaged', filePath: item.fileName, wordCount: item.wordCount,
        ...(incomplete ? { error: cardExportError } : {}),
        ...(platform === 'pack' ? {} : { editorUrl: editorUrls[platform] }),
      });
    }
    const fm = deck?.frontmatter;
    const receipt = {
      title, timestamp, sourceFile: path.relative(workspace, source),
      sourceSha256: createHash('sha256').update(raw).digest('hex'),
      citations,
      ...(fm ? { style: { template: fm.template, aspect: fm.aspect, edition: fm.edition, persona: fm.persona, accentColor: fm.accentColor, locale: fm.locale } } : {}),
      artifacts, results,
    };
    await fs.writeFile(path.join(staging, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
    await fs.writeFile(path.join(staging, 'README.md'), [
      `# ${title}`, '', '## 交付文件', '',
      ...results.map(r => {
        const channel = r.editorUrl ? `[${platformLabels[r.platform]}](${r.editorUrl})` : platformLabels[r.platform];
        return `- ${channel} · \`${r.filePath}\``;
      }),
      ...(deck ? ['- [阅读完整作品](work.html)'] : []),
      ...(artifacts.some(file => file.startsWith('cards/')) ? ['- `cards/` 中的图卡可按页码顺序上传，配文保存在 `xiaohongshu.txt`。'] : []),
      '', `[打开可编辑原稿](${sourceCopy.split('/').map(encodeURIComponent).join('/')})。配图保存在 \`source/\`，来源、版式与渠道交付状态见 [交付回执](receipt.json)。\n`,
    ].join('\n'));
    const directory = await installBundle(staging, preferred, slug, Boolean(options.outDir));
    if (options.browser) {
      for (const result of results) {
        const platform = result.platform;
        if (platform === 'wechat' || platform === 'zhihu' || platform === 'juejin') {
          const handoff = await attemptBrowserPublish(platform, title, adapted[platform].content, options);
          Object.assign(result, handoff);
        }
      }
      const next = path.join(directory, '.receipt.tmp');
      await fs.writeFile(next, JSON.stringify(receipt, null, 2) + '\n');
      await fs.rename(next, path.join(directory, 'receipt.json'));
    }
    const summary: PublishSummary = {
      ...receipt, bundleDir: path.relative(workspace, directory), receiptPath: path.relative(workspace, path.join(directory, 'receipt.json')),
      results: results.map(result => ({ ...result, filePath: path.join(directory, result.filePath!) })),
    };
    const outputInsideWorkspace = isInside(workspace, directory);
    const shouldJournal = !options.noJournal && (Boolean(options.workspaceDir) || Boolean(options.editorNote) || outputInsideWorkspace);
    const hasWorkspace = !options.noJournal && (
      options.workspaceDir ||
      options.editorNote ||
      (outputInsideWorkspace && await fs.access(path.join(workspace, 'wiki', 'index.md')).then(() => true, () => false))
    );
    if (deck && hasWorkspace) {
      try {
        const files = [...artifacts, 'receipt.json'].map(file => path.join(directory, file));
        const record = await compoundOutputToWiki(workspace, deck, files, options.editorNote);
        summary.memoryRecord = path.relative(workspace, record).split(path.sep).join('/');
      } catch {
        summary.memoryError = '交付包已生成，写入作品记忆失败。';
      }
    }
    if (shouldJournal) {
      try {
        await journalDelivery(workspace, summary);
      } catch {
        summary.journalError = '交付包已生成，写入工作区交付日志失败。';
      }
    }
    return summary;
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}
