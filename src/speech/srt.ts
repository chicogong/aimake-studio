import type { SpeechSubtitle } from './providers.js';

export interface TimedSpeechChunk {
  slideId: string;
  chunkIndex: number;
  durationMs: number;
  subtitles: SpeechSubtitle[];
  fallbackText: string;
}

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/;
const CJK_BREAK_RE = /[。！？.!?;；,，、：: ]/;
const ASCII_WORD_RE = /[A-Za-z0-9._-]/;
const PROTECTED_PHRASES = [
  'Aimake Studio',
  'Promo Studio',
  'WorkDeck',
  'CapCut',
  'YouTube Shorts',
  'Apple Notes',
];

function isInsideProtectedSpan(text: string, idx: number): boolean {
  if (idx <= 0 || idx >= text.length) return false;
  // Never split inside an ASCII/Latin word or number token
  if (ASCII_WORD_RE.test(text[idx - 1]!) && ASCII_WORD_RE.test(text[idx]!)) {
    return true;
  }
  // Never split inside a known multi-word brand phrase (e.g. "Aimake Studio")
  const lower = text.toLowerCase();
  for (const phrase of PROTECTED_PHRASES) {
    const target = phrase.toLowerCase();
    let pos = lower.indexOf(target);
    while (pos !== -1) {
      if (idx > pos && idx < pos + target.length) {
        return true;
      }
      pos = lower.indexOf(target, pos + 1);
    }
  }
  return false;
}

export function formatSrtTimestamp(milliseconds: number): string {
  const value = Math.max(0, Math.round(milliseconds));
  const hours = Math.floor(value / 3_600_000);
  const minutes = Math.floor((value % 3_600_000) / 60_000);
  const seconds = Math.floor((value % 60_000) / 1000);
  const millis = value % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

/**
 * Wraps subtitle text cleanly:
 * - CJK text wraps semantically at 8–14 code points per line without orphan 1–2 char tails,
 *   never splitting inside ASCII/Latin words or protected brand phrases (e.g. "Aimake Studio").
 * - Latin/spaced text wraps by word boundaries up to 42 characters per line.
 */
export function wrapSubtitleLines(
  rawText: string,
  options?: { cjkMinChars?: number; cjkMaxChars?: number; latinMaxChars?: number }
): string[] {
  const cjkMin = options?.cjkMinChars ?? 8;
  const cjkMax = options?.cjkMaxChars ?? 14;
  const latinMax = options?.latinMaxChars ?? 42;

  const normalized = rawText.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  if (CJK_RE.test(normalized)) {
    const points = [...normalized];
    if (points.length <= cjkMax) return [normalized];

    const lines: string[] = [];
    let start = 0;
    while (start < points.length) {
      const rem = points.length - start;
      if (rem <= cjkMax) {
        const tail = points.slice(start).join('').trim();
        if (tail) lines.push(tail);
        break;
      }

      let minCut = cjkMin;
      let maxCut = cjkMax;

      if (rem === cjkMax + 1) {
        // e.g. 15 chars -> 8 + 7 balanced split
        minCut = cjkMin;
        maxCut = Math.min(cjkMax, rem - (cjkMin - 1));
      } else if (rem <= cjkMax * 2) {
        // e.g. 16..28 chars -> guarantee both lines fall in [8, 14]
        minCut = Math.max(cjkMin, rem - cjkMax);
        maxCut = Math.min(cjkMax, rem - cjkMin);
      } else if (rem === cjkMax * 2 + 1) {
        // e.g. 29 chars -> avoid leaving 15 so remaining stays >= 16
        minCut = cjkMin;
        maxCut = cjkMax - 1;
      }

      const sliceText = points.slice(start).join('');
      let chosenEnd = -1;
      // 1. Prefer natural punctuation/space breaks that don't split protected spans
      for (let cut = maxCut; cut >= minCut; cut -= 1) {
        const idx = start + cut;
        if (CJK_BREAK_RE.test(points[idx - 1]!) && !isInsideProtectedSpan(sliceText, cut)) {
          chosenEnd = idx;
          break;
        }
      }

      // 2. Also check slightly shorter punctuation breaks (down to 4 chars) to avoid mid-word splits
      if (chosenEnd === -1) {
        for (let cut = minCut - 1; cut >= 4; cut -= 1) {
          const idx = start + cut;
          if (/[。！？.!?;；,，、：:]/.test(points[idx - 1]!) && !isInsideProtectedSpan(sliceText, cut)) {
            chosenEnd = idx;
            break;
          }
        }
      }

      // 2.5. Prefer CJK word boundaries via Intl.Segmenter to avoid splitting 2-char Chinese words
      if (chosenEnd === -1 && typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const estimatedLines = Math.max(2, Math.ceil(rem / Math.round((cjkMin + cjkMax) / 2)));
        const balanced = Math.min(maxCut, Math.max(minCut, Math.ceil(rem / estimatedLines)));
        const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
        let bestCut = -1;
        let bestDist = Infinity;
        let cpPos = 0;
        for (const seg of segmenter.segment(sliceText)) {
          cpPos += [...seg.segment].length;
          if (cpPos > maxCut) break;
          if (cpPos >= minCut && !isInsideProtectedSpan(sliceText, cpPos)) {
            const dist = Math.abs(cpPos - balanced);
            if (dist < bestDist) {
              bestDist = dist;
              bestCut = cpPos;
            }
          }
        }
        if (bestCut !== -1) {
          chosenEnd = start + bestCut;
        }
      }

      // 3. Fallback to balanced cut, nudging out of any protected ASCII word / brand phrase
      if (chosenEnd === -1) {
        const estimatedLines = Math.max(2, Math.ceil(rem / Math.round((cjkMin + cjkMax) / 2)));
        const balanced = Math.ceil(rem / estimatedLines);
        let cutLen = Math.min(maxCut, Math.max(minCut, balanced));
        if (isInsideProtectedSpan(sliceText, cutLen)) {
          // Try backing up before the protected token first
          let back = cutLen;
          while (back > 2 && isInsideProtectedSpan(sliceText, back)) back -= 1;
          let fwd = cutLen;
          while (fwd < rem && isInsideProtectedSpan(sliceText, fwd)) fwd += 1;
          if (back >= 4) {
            cutLen = back;
          } else if (fwd <= cjkMax + 6) {
            cutLen = fwd;
          }
        }
        chosenEnd = start + cutLen;
      }

      const line = points.slice(start, chosenEnd).join('').trim();
      if (line) lines.push(line);
      start = chosenEnd;
      while (start < points.length && points[start] === ' ') {
        start += 1;
      }
    }

    return lines;
  }

  // Latin word wrapping
  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= latinMax || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface SrtCue {
  beginTimeMs: number;
  endTimeMs: number;
  lines: string[];
}

function expandSubtitleToCues(
  text: string,
  beginTimeMs: number,
  endTimeMs: number,
  maxLinesPerCue = 2
): SrtCue[] {
  const lines = wrapSubtitleLines(text);
  if (lines.length === 0) return [];
  if (lines.length <= maxLinesPerCue) {
    return [{ beginTimeMs, endTimeMs, lines }];
  }

  const groups: string[][] = [];
  for (let i = 0; i < lines.length; i += maxLinesPerCue) {
    groups.push(lines.slice(i, i + maxLinesPerCue));
  }

  const totalWeight = groups.reduce(
    (sum, grp) => sum + grp.reduce((s, line) => s + Math.max(1, [...line].length), 0),
    0
  );
  const spanMs = Math.max(groups.length, endTimeMs - beginTimeMs);

  const cues: SrtCue[] = [];
  let cursorMs = beginTimeMs;
  let consumedWeight = 0;

  for (let idx = 0; idx < groups.length; idx += 1) {
    const group = groups[idx]!;
    const groupWeight = group.reduce((s, line) => s + Math.max(1, [...line].length), 0);
    consumedWeight += groupWeight;
    const nextEndMs =
      idx === groups.length - 1
        ? endTimeMs
        : Math.max(
            cursorMs + 1,
            beginTimeMs + Math.round((spanMs * consumedWeight) / totalWeight)
          );
    cues.push({
      beginTimeMs: cursorMs,
      endTimeMs: Math.max(cursorMs + 1, nextEndMs),
      lines: group,
    });
    cursorMs = Math.min(endTimeMs, nextEndMs);
  }

  return cues;
}

export function buildSrt(chunks: readonly TimedSpeechChunk[]): string {
  let offsetMs = 0;
  let cueIndex = 1;
  const entries: string[] = [];

  for (const chunk of chunks) {
    const rawSubtitles =
      chunk.subtitles.length > 0
        ? chunk.subtitles
        : [
            {
              text: chunk.fallbackText,
              beginTimeMs: 0,
              endTimeMs: chunk.durationMs,
              beginIndex: 0,
              endIndex: chunk.fallbackText.length,
            },
          ];

    for (const sub of rawSubtitles) {
      const start = offsetMs + Math.min(chunk.durationMs, Math.max(0, sub.beginTimeMs));
      const end =
        offsetMs +
        Math.min(chunk.durationMs, Math.max(sub.endTimeMs, sub.beginTimeMs + 1));
      const cues = expandSubtitleToCues(sub.text, start, Math.max(start + 1, end));
      for (const cue of cues) {
        entries.push(
          `${cueIndex}\n${formatSrtTimestamp(cue.beginTimeMs)} --> ${formatSrtTimestamp(cue.endTimeMs)}\n${cue.lines.join('\n')}\n`
        );
        cueIndex += 1;
      }
    }

    offsetMs += chunk.durationMs;
  }

  return entries.length > 0 ? `${entries.join('\n')}\n` : '';
}
