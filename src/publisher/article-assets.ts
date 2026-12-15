import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { marked, type Tokens } from 'marked';
import { assertRealPathWithinRoot } from '../speech/foundation.js';

function inside(root: string, filename: string) {
  const rel = path.relative(root, filename);
  return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

const imageExtension = /\.(?:avif|bmp|gif|ico|jpe?g|png|svg|tiff?|webp)$/i;

function imageFilename(href: string): { filename: string; suffix: string } | undefined {
  if (/^(?:https?:|data:image\/|\/\/|#)/i.test(href)) return;
  const [, target, suffix] = /^([^?#]*)([\s\S]*)$/.exec(href)!;
  let filename: string;
  try { filename = decodeURIComponent(target); }
  catch { throw new Error('图片路径包含无效的 URL 编码。'); }
  if (!filename || /^[a-z][a-z\d+.-]*:|^\/|\\/i.test(filename) ||
      !imageExtension.test(filename)) {
    throw new Error('请以相对路径引用工作区中的图片文件。');
  }
  return { filename, suffix };
}

/** Resolve parsed image tokens without changing the source manuscript or Markdown examples. */
export async function collectArticleAssets(raw: string, source: string, workspace: string) {
  const root = await fs.realpath(workspace);
  const sourceDir = await fs.realpath(path.dirname(source));
  if (!inside(root, sourceDir)) throw new Error('原稿所在目录超出工作区。');
  const originalBody = matter(raw.replace(/^---[a-zA-Z0-9_-]+\n/, '---\n')).content;
  const body = originalBody.replace(/\r\n?/g, '\n');
  const prefix = raw.slice(0, raw.length - originalBody.length);
  const occurrences: { start: number; token: Tokens.Image; file: string; suffix: string }[] = [];
  let cursor = 0;
  marked.walkTokens(marked.lexer(body), token => {
    // Consume code, comments and escapes before searching for the next real image.
    if (!['image', 'code', 'codespan', 'html', 'escape'].includes(token.type)) return;
    const start = body.indexOf(token.raw, cursor);
    if (start >= 0) cursor = start + token.raw.length;
    if (token.type !== 'image') return;
    const parsed = token as Tokens.Image;
    const image = imageFilename(parsed.href);
    if (!image) return;
    if (start < 0) throw new Error('无法定位稿件中的图片引用，请检查图片 Markdown。');
    const file = path.resolve(sourceDir, image.filename);
    if (!inside(root, file)) throw new Error('图片路径超出工作区。');
    occurrences.push({ start, token: parsed, file, suffix: image.suffix });
  });
  // Keep the original bytes and relative links, including references to a shared parent folder.
  const anchor = occurrences.some(image => !inside(sourceDir, image.file)) ? root : sourceDir;
  const packedPath = (file: string) => path.posix.join('source', ...path.relative(anchor, file).split(path.sep));
  const files = new Map<string, string>();
  for (const file of new Set(occurrences.map(image => image.file))) {
    const real = await fs.realpath(file).catch(() => undefined);
    if (!real) throw new Error('找不到稿件引用的图片 ' + path.relative(root, file));
    await assertRealPathWithinRoot(root, real);
    if (!(await fs.stat(real)).isFile() || !imageExtension.test(real)) {
      throw new Error('配图引用需要指向工作区中的图片文件。');
    }
    files.set(packedPath(file), real);
  }
  let channelBody = body;
  // Channel files live at the kit root. Inline resolved targets also work for reference-style images.
  for (const { start, token, file, suffix } of occurrences.reverse()) {
    const url = './' + packedPath(file).split('/').map(part => encodeURIComponent(part).replace(/[()]/g, c => c === '(' ? '%28' : '%29')).join('/') + suffix;
    const alt = token.text.replace(/[\\\[\]]/g, '\\$&');
    const title = token.title ? ' "' + token.title.replace(/["\\]/g, '\\$&') + '"' : '';
    channelBody = channelBody.slice(0, start) + `![${alt}](${url}${title})` + channelBody.slice(start + token.raw.length);
  }
  return { sourceCopy: packedPath(path.join(sourceDir, path.basename(source))), files, channelMarkdown: occurrences.length ? prefix + channelBody : raw };
}
