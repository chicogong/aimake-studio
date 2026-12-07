import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import path from 'node:path';
import { maxVideoBytes } from './video-source.js';
import { readVideoCaptions, writeVideoCaptions, type VideoCaption, type VideoRange } from './video-timeline.js';

export type VideoAudioMode = 'original' | 'muted' | 'narration';
export type VideoTranscriptSource = 'sidecar' | 'embedded' | 'whisper';

export interface VideoEditChanges {
  revision: string;
  clips: VideoRange[];
  captions: VideoCaption[];
  audioMode: VideoAudioMode;
}

export interface VideoEditProject extends VideoEditChanges {
  sourceName: string;
  sourceDurationMs: number;
  transcriptSource: VideoTranscriptSource;
}

export class VideoEditConflictError extends Error {
  readonly code = 'VIDEO_EDIT_CONFLICT';

  constructor() {
    super('原工程已变更，请重新打开后核对，再另存版本。');
    this.name = 'VideoEditConflictError';
  }
}

const maxTextBytes = 4 * 1024 * 1024;
export const maxVideoDurationMs = 30 * 60 * 1000;

function isAudioMode(mode: unknown): mode is VideoAudioMode {
  return mode === 'original' || mode === 'muted' || mode === 'narration';
}

export function projectAudioMode(value: unknown): VideoAudioMode {
  if (value === undefined) return 'original';
  if (!isAudioMode(value)) throw new Error('剪辑表中的音轨设置无效。');
  return value;
}

export function verifyVideoRanges(ranges: unknown, durationMs: number): asserts ranges is VideoRange[] {
  if (!Array.isArray(ranges) || !ranges.length || ranges.length > 600)
    throw new Error('剪辑表需要包含 1–600 个有效片段。');
  let total = 0;
  for (const r of ranges) {
    if (
      !r ||
      !Number.isSafeInteger(r.sourceStartMs) ||
      !Number.isSafeInteger(r.sourceEndMs) ||
      r.sourceStartMs < 0 ||
      r.sourceEndMs > durationMs ||
      r.sourceEndMs - r.sourceStartMs < 40
    ) {
      throw new Error('每个片段的起止时间应在原片范围内，且至少保留一帧（40 ms）。');
    }
    total += r.sourceEndMs - r.sourceStartMs;
  }
  if (total > maxVideoDurationMs) throw new Error('剪辑表的成片长度超过 30 分钟。');
}

function verifyCaptions(captions: unknown, durationMs: number): asserts captions is VideoCaption[] {
  if (!Array.isArray(captions)) throw new Error('请提供原片时间轴上的字幕。');
  let previousStart = 0;
  for (const cue of captions) {
    if (!cue || !Number.isSafeInteger(cue.sourceStartMs) || !Number.isSafeInteger(cue.sourceEndMs) ||
        cue.sourceStartMs < previousStart || cue.sourceEndMs <= cue.sourceStartMs || cue.sourceEndMs > durationMs) {
      throw new Error('字幕应按原片时间排列，每条的起止时间都须在原片范围内。');
    }
    if (typeof cue.text !== 'string' || !cue.text.trim() ||
        /[\u0000-\u0008\u000b-\u001f\u007f]|\n[ \t]*\n/.test(cue.text)) {
      throw new Error('请填写字幕文字，同一条字幕中可换行，空白段落请拆成独立字幕。');
    }
    previousStart = cue.sourceStartMs;
  }
  if (Buffer.byteLength(writeVideoCaptions(captions)) > maxTextBytes) {
    throw new Error('工程字幕超过 4 MiB。');
  }
}

export function isVideoEditRevision(revision: unknown): revision is string {
  return typeof revision === 'string' && /^[a-f0-9]{64}$/.test(revision);
}

export function verifyVideoEditChanges(changes: VideoEditChanges, durationMs: number): void {
  if (!changes || !isVideoEditRevision(changes.revision) || !isAudioMode(changes.audioMode)) {
    throw new Error('请提供有效的工程版本与音轨设置。');
  }
  verifyVideoRanges(changes.clips, durationMs);
  verifyCaptions(changes.captions, durationMs);
}

async function projectDirectory(projectDir: string): Promise<string> {
  const parent = await realpath(path.dirname(path.resolve(projectDir)));
  const folder = path.join(parent, path.basename(path.resolve(projectDir)));
  if (!(await lstat(folder)).isDirectory() || await realpath(folder) !== folder) {
    throw new Error('请选择真实的粗剪工程目录。');
  }
  return folder;
}

async function openProjectFile(folder: string, name: string, limit: number) {
  const filename = path.join(folder, name);
  if (!(await lstat(filename)).isFile()) throw new Error('工程缺少普通文件：' + name);
  const file = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const [info, named, resolved] = await Promise.all([file.stat(), lstat(filename), realpath(filename)]);
    if (!info.isFile() || info.size > limit || resolved !== filename || info.dev !== named.dev || info.ino !== named.ino) {
      throw new Error('工程文件无效或超出大小限制：' + name);
    }
    return file;
  } catch (error) {
    await file.close();
    throw error;
  }
}

async function readProjectText(folder: string, name: string, signal?: AbortSignal): Promise<string> {
  const file = await openProjectFile(folder, name, maxTextBytes);
  try {
    return await file.readFile({ encoding: 'utf8', signal });
  } finally {
    await file.close();
  }
}

// Hash the exact bytes copied, including when another process replaces the named source.
async function hashProjectSource(folder: string, copyTo?: string, signal?: AbortSignal): Promise<string> {
  const source = await openProjectFile(folder, 'source.media', maxVideoBytes);
  try {
    const copy = copyTo ? await open(copyTo, 'wx', 0o600) : undefined;
    try {
      const hash = createHash('sha256');
      let size = 0;
      for await (const bytes of source.createReadStream({ autoClose: false, signal })) {
        signal?.throwIfAborted();
        size += bytes.length;
        if (size > maxVideoBytes) throw new Error('原片超过 300 MiB。');
        hash.update(bytes);
        if (copy) await copy.writeFile(bytes);
      }
      if (size === 0) throw new Error('工程中的原片为空。');
      return hash.digest('hex');
    } finally {
      await copy?.close();
    }
  } finally {
    await source.close();
  }
}

export async function loadVideoEditProject(
  projectDir: string,
  options: { copySourceTo?: string; expectedRevision?: string; signal?: AbortSignal } = {}
): Promise<VideoEditProject> {
  options.signal?.throwIfAborted();
  const folder = await projectDirectory(projectDir);
  const manifest = await readProjectText(folder, 'edit-list.json', options.signal);
  const transcript = await readProjectText(folder, 'transcript.srt', options.signal);
  const sourceDigest = await hashProjectSource(folder, options.copySourceTo, options.signal);
  const revision = createHash('sha256')
    .update(JSON.stringify([path.basename(folder), sourceDigest, manifest, transcript]))
    .digest('hex');
  if (options.expectedRevision && options.expectedRevision !== revision) throw new VideoEditConflictError();
  const list = JSON.parse(manifest);
  const sourceDurationMs = list?.sourceDurationMs;
  if (list?.version !== 1 || !Number.isSafeInteger(sourceDurationMs) || sourceDurationMs < 1 || sourceDurationMs > maxVideoDurationMs) {
    throw new Error('剪辑表中的版本或原片时长无效。');
  }
  const transcriptSource = list.transcriptSource;
  if (!['sidecar', 'embedded', 'whisper'].includes(transcriptSource)) throw new Error('剪辑表中的字幕来源无效。');
  const audioMode = projectAudioMode(list.audioMode);
  const sourceName = list.sourceName === undefined ? '视频' : list.sourceName;
  if (typeof sourceName !== 'string' || !sourceName.trim()) throw new Error('剪辑表中的原片名称无效。');

  verifyVideoRanges(list.clips, sourceDurationMs);
  const captions = readVideoCaptions(transcript, Number.MAX_SAFE_INTEGER);
  const blocks = transcript.trim() ? transcript.trim().split(/\r?\n[ \t]*\r?\n/).length : 0;
  if (captions.length !== blocks) throw new Error('原片字幕格式无效，请检查时间码与字幕文字。');
  verifyCaptions(captions, sourceDurationMs);
  return { sourceName, sourceDurationMs, revision, clips: list.clips, captions, audioMode, transcriptSource };
}
