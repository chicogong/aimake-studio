import fs from 'node:fs/promises';
import { portableManuscript } from '../renderer/portable-manuscript.js';
import { compileDeckToHtml } from '../renderer/html-compiler.js';
import type { DeckDocument } from '../schema/types.js';

export async function writeOfflineReader(
  file: string, deck: DeckDocument, markdown: string, filename: string
): Promise<void> {
  const [{ html }, editable] = await Promise.all([
    compileDeckToHtml(deck, { standaloneReader: true, requireLocalImages: true }),
    portableManuscript(deck, markdown),
  ]);
  // A native download works from file:// offline. Base64 keeps literal Markdown out of HTML and scripts.
  const data = Buffer.from(editable, 'utf8').toString('base64');
  const safeName = filename.replace(/[^\p{L}\p{N}._-]/gu, '-');
  const footer = `<footer class="aimake-delivery-footer"><a href="data:text/markdown;charset=utf-8;base64,${data}" download="${safeName}">下载可编辑稿</a></footer>`;
  const style = `<style>
    @media screen {
      body { flex-direction: column; }
      .aimake-delivery-footer { margin: 24px auto 16px; text-align: center; }
      .aimake-delivery-footer a { display: inline-block; padding: 9px 16px; border-radius: 6px; background: #252622; color: #fafaf7; font: 600 15px/1.5 system-ui, sans-serif; text-decoration: none; }
      .aimake-delivery-footer a:focus-visible { outline: 2px solid #205544; outline-offset: 4px; }
    }
    @media print { .aimake-delivery-footer { display: none; } }
  </style>`;
  const reader = html.replace('</head>', () => style + '</head>')
    .replace(/<\/body>(\s*<\/html>\s*)$/i, (_match, tail) => footer + '</body>' + tail);
  await fs.writeFile(file, reader, 'utf8');
}
