import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import matter from 'gray-matter';
import { assertRealPathWithinRoot, sha256Hex } from '../speech/foundation.js';
import { renderWeChatInlineHtml } from '../renderer/wechat-inliner.js';
import { adaptContentForPlatforms, parsePublicationDeck } from './markdown-adapter.js';

export interface ArticleImage {
  digest: string;
  bytes: Uint8Array<ArrayBuffer>;
  type: 'image/jpeg' | 'image/png';
}

async function loadImage(source: string, reference: string): Promise<ArticleImage> {
  const maxBytes = 1024 * 1024;
  let bytes: Buffer;
  const data = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)$/i.exec(reference);
  if (data) {
    if (data[1].length > Math.ceil(maxBytes / 3) * 4) throw new Error('微信正文图片必须小于 1 MB。');
    bytes = Buffer.from(data[1], 'base64');
  } else {
    if (/^[a-z]+:|^[/\\]|[?#]/i.test(reference)) throw new Error('请将正文配图存为稿件旁的本地 JPEG 或 PNG，再提交微信草稿。');
    const folder = path.dirname(source);
    const file = path.resolve(folder, reference);
    try { await assertRealPathWithinRoot(folder, file); } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new Error('找不到稿件引用的本地图片。');
      throw error;
    }
    const stat = await fs.stat(file);
    if (!stat.isFile() || stat.size >= maxBytes) throw new Error('微信正文图片必须是小于 1 MB 的图片文件。');
    bytes = await fs.readFile(file);
  }
  if (bytes.length >= maxBytes) throw new Error('微信正文图片必须小于 1 MB。');
  const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!png && !jpg) throw new Error('微信正文图片仅支持 JPEG 或 PNG。');
  return { digest: sha256Hex(bytes), type: png ? 'image/png' : 'image/jpeg', bytes: Uint8Array.from(bytes) };
}

export async function prepareWeChatArticle(workspace: string, manuscript: string) {
  const source = path.resolve(workspace, manuscript);
  await assertRealPathWithinRoot(workspace, source);
  if (!source.endsWith('.md')) throw new Error('请选择工作区内的 Markdown 原稿。');
  const raw = await fs.readFile(source, 'utf8');
  const body = matter(raw.replace(/^---[a-zA-Z0-9_-]+\n/, '---\n')).content;
  if (!body.trim()) throw new Error('原稿正文为空，请先完成稿件。');
  const deck = parsePublicationDeck(raw, source);
  const { title, content } = adaptContentForPlatforms(raw, source, { targets: ['wechat'] }, deck).wechat;
  if (!title.trim() || Array.from(title).length > 32) throw new Error('微信草稿标题需要 1 至 32 个字。');
  let html = deck ? renderWeChatInlineHtml(deck, deck.slides.map(slide => slide.imageUrl)) : content;
  if (/<svg\b/i.test(html)) throw new Error('请将矢量图转成正文 JPEG 或 PNG 后再提交。');
  const images = new Map<string, ArticleImage>();
  const tags = [...html.matchAll(/<img\s+src="([^"]+)"/g)];
  let authoredImages = 0;
  marked.walkTokens(marked.lexer(body), token => {
    if (token.type === 'image') {
      if (token.href.startsWith('gen://')) throw new Error('请先将待生成图片替换为实际图片。');
      authoredImages++;
    }
    if (token.type === 'html' && /<img\b/i.test(token.raw)) throw new Error('请使用 Markdown 图片语法插入正文图片。');
  });
  if (authoredImages !== tags.length) throw new Error('部分原稿配图未进入排版。请让 Markdown 图片各自单独成行，分镜稿每页放一幅。');
  for (const [, attribute] of tags) {
    const reference = attribute.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    const image = await loadImage(source, reference);
    images.set(image.digest, image);
    html = html.replaceAll(`<img src="${attribute}"`, () => `<img src="aimake-image:${image.digest}"`);
  }
  const sourceUrl = deck?.slides.map(slide => slide.cite).find(url => url && /^https?:\/\//i.test(url));
  return { title, html, images: [...images.values()], sourceUrl, sourceHash: sha256Hex(raw), source: path.relative(workspace, source) };
}
