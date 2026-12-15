// A YAML comment travels in the editable file. Other Markdown tools ignore it.
// Both functions are also embedded in the static playground, so keep them self-contained.
export function writeHandoffPage(markdown: string, index: number): string {
  if (!Number.isSafeInteger(index) || index <= 0) return markdown;
  const opening = /^\uFEFF?---[ \t]*\r?\n/.exec(markdown);
  const marker = '# aimake:resume-page ' + (index + 1);
  if (!opening) return '---\n' + marker + ' bare\n---\n' + markdown;
  const newline = opening[0].endsWith('\r\n') ? '\r\n' : '\n';
  return opening[0] + marker + newline + markdown.slice(opening[0].length);
}

export function readHandoffPage(input: string): { markdown: string; index: number } {
  const marker = /^(\uFEFF?---[ \t]*\r?\n)# aimake:resume-page ([1-9]\d{0,6})( bare)?\r?\n/.exec(input);
  if (!marker) return { markdown: input, index: 0 };
  const remainder = input.slice(marker[0].length);
  if (marker[3] && !/^---\r?\n/.test(remainder)) return { markdown: input, index: 0 };
  const markdown = marker[3] ? remainder.replace(/^---\r?\n/, '') : marker[1] + remainder;
  return { markdown, index: Number(marker[2]) - 1 };
}
