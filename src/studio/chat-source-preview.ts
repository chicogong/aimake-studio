import { isDeepStrictEqual } from 'node:util';
import { getDeckSlideSourceRanges, serializeDeckMarkdown } from '../renderer/deck-parser.js';
import type { DeckDocument } from '../schema/types.js';

interface SourceEdit {
  start: number;
  end: number;
  before: string;
  after: string;
}

export function isTitleOnlyRequest(message: string): boolean {
  const requested = /(?:只|仅|單獨|单独)[^。！？\n]{0,28}(?<!副)标题|(?:只|僅|仅)[^。！？\n]{0,28}(?<!副)標題|\b(?:only|just)\b[^.\n]{0,60}\b(?:title|headline)\b|\b(?:title|headline)\s+only\b/i;
  return requested.test(message) && !/(?:标题|標題|title|headline)\s*(?:和|与|與|及|、|and)\s*(?:副标题|副標題|正文|口播|引文|subtitle|body|speech)/i.test(message);
}

function replaceSlideTitle(markdown: string, before: string, after: string): string | undefined {
  // Keep offsets while ignoring titles in examples, notes and comments.
  const readable = markdown.replace(
    /<!--[\s\S]*?-->|^\s*::: *speech[^\n]*\n[\s\S]*?^ *:::[ \t]*(?=\r?$)|^[ \t]*(\x60{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*(?=\r?$)/gm,
    (region) => region.replace(/[^\r\n]/g, ' ')
  );
  const heading = [...readable.matchAll(/^([ \t]*#{1,2} +)(\S[^\r\n]*?)([ \t]*)(?=\r?$)/gm)]
    .find((line) => line[2] === before);
  if (!heading) return undefined;

  const start = heading.index + heading[1].length;
  return markdown.slice(0, start) + after + markdown.slice(start + heading[2].length);
}

function diffSourceEdit(before: string, after: string): string[] {
  const previous = before ? before.split(/\r?\n/) : [];
  const next = after ? after.split(/\r?\n/) : [];
  let start = 0;
  while (start < previous.length && start < next.length && previous[start] === next[start]) start++;
  let end = 0;
  while (end < previous.length - start && end < next.length - start &&
    previous[previous.length - 1 - end] === next[next.length - 1 - end]) end++;

  return [
    ...previous.slice(start, previous.length - end).map((line) => '- ' + line),
    ...next.slice(start, next.length - end).map((line) => '+ ' + line),
  ];
}

export function buildChatSourcePreview(
  markdown: string,
  original: DeckDocument,
  updated: DeckDocument,
  affectedSlide: number,
  titleOnly = false
) {
  const ranges = getDeckSlideSourceRanges(markdown);
  const serialized = serializeDeckMarkdown(updated);
  const sections = getDeckSlideSourceRanges(serialized);
  const newline = markdown.includes('\r\n') ? '\r\n' : '\n';
  const slideMarkdown = (index: number) => {
    const section = sections[index];
    return serialized.slice(section.start, section.end).replace(/\n/g, newline);
  };
  const edits: SourceEdit[] = [];
  const addedCount = updated.slides.length - original.slides.length;

  if (ranges.length !== original.slides.length) {
    throw new Error('请先在源码编辑器中为作品保存一页 Markdown，再提交改稿。');
  }

  if (addedCount > 0) {
    const previous = ranges[affectedSlide - 1];
    const added = Array.from({ length: addedCount }, (_, index) => slideMarkdown(affectedSlide + index))
      .join(newline + newline + '---' + newline + newline);
    const separator = newline + newline + '---' + newline + newline;
    const offset = previous?.end ?? ranges[0].start;
    edits.push({
      start: offset,
      end: offset,
      before: '',
      after: previous ? separator + added : added + separator,
    });
  } else {
    for (let index = 0; index < original.slides.length; index++) {
      const previous = original.slides[index];
      const next = updated.slides[index];
      if (!next || isDeepStrictEqual(previous, next)) continue;

      const { start, end } = ranges[index];
      const before = markdown.slice(start, end);
      const changesTitleOnly = isDeepStrictEqual({ ...previous, title: next.title }, next);
      let after = changesTitleOnly ? replaceSlideTitle(before, previous.title, next.title) : undefined;
      if (titleOnly && after === undefined) {
        throw new Error('请在源码编辑器中确认当前页的 Markdown 标题，再提交标题修改。');
      }
      after ??= slideMarkdown(index);
      if (after !== before) edits.push({ start, end, before, after });
    }
  }

  let rewritten = markdown;
  for (const edit of edits.slice().reverse()) {
    rewritten = rewritten.slice(0, edit.start) + edit.after + rewritten.slice(edit.end);
  }

  return {
    markdown: rewritten,
    diffLines: edits.flatMap(({ before, after }) => diffSourceEdit(before, after)),
    beforeMarkdown: edits.map(({ before }) => before).filter(Boolean).join('\n\n'),
    afterMarkdown: edits.map(({ after }) => after).filter(Boolean).join('\n\n'),
  };
}
