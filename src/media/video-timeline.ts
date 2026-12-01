import { formatSrtTimestamp } from '../speech/srt.js';

export type VideoRange = { sourceStartMs: number; sourceEndMs: number };
export type VideoCaption = VideoRange & { text: string };

const timecode = /^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})$/;

function decodeTime(value: string): number {
  const m = timecode.exec(value);
  if (!m || Number(m[2]) >= 60 || Number(m[3]) >= 60) throw new Error('字幕时间码无效：' + value);
  return ((Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4]);
}

export function readVideoCaptions(value: string, durationMs: number): VideoCaption[] {
  const captions: VideoCaption[] = [];
  const blocks = value
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n[ \t]*\n/);
  for (const block of blocks) {
    const lines = block.split('\n');
    if (/^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(lines[0])) continue;
    const timing = lines.findIndex((line, i) => i < 2 && line.includes('-->'));
    if (timing < 0) continue;
    const match = /^(\S+)\s+-->\s+(\S+)/.exec(lines[timing].trim());
    if (!match) throw new Error('请核对字幕的起止时间。');
    const sourceStartMs = decodeTime(match[1]);
    const sourceEndMs = Math.min(durationMs, decodeTime(match[2]));
    const text = lines
      .slice(timing + 1)
      .join('\n')
      .replace(/<[^>]*>/g, '')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&amp;', '&')
      .trim();
    if (text && sourceEndMs > sourceStartMs) captions.push({ sourceStartMs, sourceEndMs, text });
  }
  return captions.sort((a, b) => a.sourceStartMs - b.sourceStartMs);
}

export function writeVideoCaptions(cues: VideoCaption[]): string {
  return cues
    .map((cue, index) => {
      const start = formatSrtTimestamp(cue.sourceStartMs);
      const end = formatSrtTimestamp(cue.sourceEndMs);
      const text = cue.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      return `${index + 1}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
}

// Snap generated edits to output frames and keep natural pauses shorter than one second.
export function proposeVideoRanges(cues: VideoCaption[], durationMs: number): VideoRange[] {
  const ranges: VideoRange[] = [];
  for (const cue of cues) {
    const start = Math.max(0, Math.floor((cue.sourceStartMs - 160) / 40) * 40);
    const end = Math.min(durationMs, Math.ceil((cue.sourceEndMs + 200) / 40) * 40);
    const last = ranges.at(-1);
    if (last && start - last.sourceEndMs < 680) last.sourceEndMs = Math.max(last.sourceEndMs, end);
    else ranges.push({ sourceStartMs: start, sourceEndMs: end });
  }
  return ranges;
}

export function rebaseVideoCaptions(cues: VideoCaption[], ranges: VideoRange[]): VideoCaption[] {
  let outputStart = 0;
  const result: VideoCaption[] = [];
  for (const range of ranges) {
    for (const cue of cues) {
      const start = Math.max(cue.sourceStartMs, range.sourceStartMs);
      const end = Math.min(cue.sourceEndMs, range.sourceEndMs);
      if (end > start)
        result.push({
          sourceStartMs: outputStart + start - range.sourceStartMs,
          sourceEndMs: outputStart + end - range.sourceStartMs,
          text: cue.text,
        });
    }
    outputStart += range.sourceEndMs - range.sourceStartMs;
  }
  return result;
}
