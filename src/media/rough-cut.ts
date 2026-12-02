import { mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { reportVideoProgress, runMediaTool, videoTool, type VideoTaskControl } from './runtime.js';
export type { VideoTaskControl } from './runtime.js';
import { importVideoFile } from './video-source.js';
import { transcribeVideo } from './video-asr.js';
import {
  isVideoEditRevision, loadVideoEditProject, maxVideoDurationMs, projectAudioMode, verifyVideoEditChanges, verifyVideoRanges,
  type VideoAudioMode, type VideoEditChanges, type VideoTranscriptSource,
} from './video-edit-project.js';
export { VideoEditConflictError } from './video-edit-project.js';
export type { VideoAudioMode, VideoEditChanges, VideoEditProject } from './video-edit-project.js';

import {
  proposeVideoRanges,
  readVideoCaptions,
  rebaseVideoCaptions,
  writeVideoCaptions,
  type VideoRange,
  type VideoCaption,
} from './video-timeline.js';

export interface VideoRoughCutOptions extends VideoTaskControl {
  outputDir: string;
  subtitles?: string;
  model?: string;
  language?: string;
}

interface MediaInfo {
  durationMs: number;
  hasAudio: boolean;
  subtitleIndex?: number;
}

export interface VideoRoughCutResult {
  projectDir: string;
  sourcePath: string;
  transcriptPath: string;
  editListPath: string;
  cutPath: string;
  subtitlesPath: string;
  sourceDurationMs: number;
  cutDurationMs: number;
  clipCount: number;
  transcriptSource: VideoTranscriptSource;
}

const containers = [
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi',
];

async function probeVideo(source: string, signal?: AbortSignal): Promise<MediaInfo> {
  let probe: string;
  try {
    ({ stdout: probe } = await runMediaTool(
      await videoTool('ffprobe'),
      ['-v', 'error', ...containers, '-show_format', '-show_streams', '-of', 'json', source],
      { timeout: 30_000, signal }
    ));
  } catch (e) {
    signal?.throwIfAborted();
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      throw new Error('请安装带 ffprobe 的 FFmpeg，以读取视频信息。');
    throw new Error('无法读取视频，请提供 MP4、MOV、MKV、WebM 或 AVI 文件。');
  }
  const { format, streams } = JSON.parse(probe) as {
    format: { duration?: string };
    streams: {
      codec_type: string;
      codec_name: string;
      index: number;
      disposition?: { attached_pic?: number };
    }[];
  };
  if (!streams.some((s) => s.codec_type === 'video' && !s.disposition?.attached_pic))
    throw new Error('素材中没有可剪辑的视频轨。');
  const durationMs = Math.round(Number(format.duration) * 1000);
  if (!Number.isFinite(durationMs) || durationMs <= 0 || durationMs > maxVideoDurationMs)
    throw new Error('请选择时长有效且在 30 分钟以内的视频。');
  return {
    durationMs,
    hasAudio: streams.some((s) => s.codec_type === 'audio'),
    subtitleIndex: streams.find(
      (s) =>
        s.codec_type === 'subtitle' &&
        ['subrip', 'webvtt', 'mov_text', 'ass', 'ssa', 'text'].includes(s.codec_name)
    )?.index,
  };
}

async function readCaptionsFile(file: string, durationMs: number, signal?: AbortSignal) {
  const info = await stat(file);
  if (!info.isFile() || info.size > 4 * 1024 * 1024) throw new Error('请选择 4 MiB 以内的 SRT 或 VTT 字幕。');
  return readVideoCaptions(await readFile(file, { encoding: 'utf8', signal }), durationMs);
}

async function encodeCut(
  ffmpeg: string,
  source: string,
  info: MediaInfo,
  cues: VideoCaption[],
  ranges: VideoRange[],
  destination: string,
  audioMode: VideoAudioMode = 'original',
  control: VideoTaskControl = {}
) {
  const { signal } = control;
  verifyVideoRanges(ranges, info.durationMs);
  const temp = await mkdtemp(path.join(destination, '.render-'));
  try {
    const files: string[] = [];
    reportVideoProgress(control, '剪辑片段', 0, ranges.length);
    for (const [i, r] of ranges.entries()) {
      const name = 'clip-' + i + '.mkv';
      const seconds = (r.sourceEndMs - r.sourceStartMs) / 1000;
      // Intermediate PCM avoids adding AAC encoder delay on every cut.
      const audio = info.hasAudio && audioMode === 'original'
        ? [
            '-map',
            '0:a:0',
            '-af',
            'aresample=48000:async=1:first_pts=0,apad',
            '-c:a',
            'pcm_s16le',
            '-ar',
            '48000',
            '-ac',
            '2',
          ]
        : [];
      await runMediaTool(
        ffmpeg,
        [
          '-nostdin',
          '-v',
          'error',
          '-ss',
          String(r.sourceStartMs / 1000),
          ...containers,
          '-i',
          source,
          '-map',
          '0:V:0',
          ...audio,
          '-sn',
          '-vf',
          'scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=25:start_time=0,tpad=stop_mode=clone:stop_duration=0.08',
          '-c:v',
          'libx264',
          '-threads',
          '2',
          '-preset',
          'veryfast',
          '-pix_fmt',
          'yuv420p',
          '-t',
          String(seconds),
          path.join(temp, name),
        ],
        { timeout: 300_000, signal }
      );
      reportVideoProgress(control, '剪辑片段', i + 1, ranges.length);
      files.push("file '" + name + "'\nduration " + seconds.toFixed(3));
    }
    reportVideoProgress(control, '封装成片');
    const playlist = path.join(temp, 'cuts.ffconcat');
    await writeFile(playlist, files.join('\n') + '\n');
    const subtitles = path.join(destination, 'rough-cut.srt');
    const retimed = rebaseVideoCaptions(cues, ranges);
    await writeFile(subtitles, writeVideoCaptions(retimed), { flag: 'wx' });
    const subtitleInput = retimed.length ? ['-i', subtitles] : [];
    const subtitleOutput = retimed.length ? ['-map', '1:s:0', '-c:s', 'mov_text'] : [];
    await runMediaTool(
      ffmpeg,
      [
        '-nostdin',
        '-v',
        'error',
        '-f',
        'concat',
        '-safe',
        '1',
        '-i',
        playlist,
        ...subtitleInput,
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        ...subtitleOutput,
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-movflags',
        '+faststart',
        path.join(destination, 'rough-cut.mp4'),
      ],
      { timeout: 300_000, signal }
    );
    if (audioMode === 'narration') {
      const { replaceWithSystemNarration } = await import('./video-narration.js');
      const durationMs = ranges.reduce((total, range) => total + range.sourceEndMs - range.sourceStartMs, 0);
      await replaceWithSystemNarration(path.join(destination, 'rough-cut.mp4'), retimed, durationMs, undefined, signal, control.onProgress, control.voiceCache);
    }
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function publishFolder<T>(
  parent: string,
  operation: (stage: string) => Promise<T>,
  signal?: AbortSignal
): Promise<{ folder: string; value: T }> {
  signal?.throwIfAborted();
  await mkdir(parent, { recursive: true });
  const base = await realpath(parent);
  const stage = await mkdtemp(path.join(base, '.aimake-video-'));
  try {
    const value = await operation(stage);
    const folder = path.join(base, 'video-' + randomUUID());
    signal?.throwIfAborted();
    await rename(stage, folder);
    if (signal?.aborted) {
      await rm(folder, { recursive: true, force: true });
      signal.throwIfAborted();
    }
    return { folder, value };
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

export async function prepareVideoRoughCut(
  input: string,
  options: VideoRoughCutOptions
): Promise<VideoRoughCutResult> {
  const { signal } = options;
  reportVideoProgress(options, '导入原片');
  const ffmpeg = await videoTool('ffmpeg');
  const { folder, value } = await publishFolder(options.outputDir, async (stage) => {
    const source = path.join(stage, 'source.media');
    await importVideoFile(input, source, signal);
    reportVideoProgress(options, '读取字幕');
    const info = await probeVideo(source, signal);
    const temp = await mkdtemp(path.join(stage, '.asr-'));
    let cues: VideoCaption[] = [];
    let origin: VideoRoughCutResult['transcriptSource'] = 'whisper';
    try {
      if (options.subtitles) {
        cues = await readCaptionsFile(options.subtitles, info.durationMs, signal);
        origin = 'sidecar';
      } else {
        if (info.subtitleIndex !== undefined) {
          const extracted = path.join(temp, 'embedded.srt');
          await runMediaTool(
            ffmpeg,
            [
              '-nostdin',
              '-v',
              'error',
              ...containers,
              '-i',
              source,
              '-map',
              '0:' + info.subtitleIndex,
              '-c:s',
              'srt',
              extracted,
            ],
            { timeout: 120_000, signal }
          );
          cues = await readCaptionsFile(extracted, info.durationMs, signal);
          if (cues.length) origin = 'embedded';
        }
        if (!cues.length) {
          if (!info.hasAudio) throw new Error('这段视频没有音轨，请提供外挂字幕来标记保留片段。');
          cues = await transcribeVideo(ffmpeg, source, temp, options.model, options.language ?? 'auto', options);
        }
      }
      if (!cues.length) throw new Error('没有识别到可用的对白字幕。可选择有时间码的 SRT/VTT 继续粗剪。');
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
    const ranges = proposeVideoRanges(cues, info.durationMs);
    const sourceName = path.basename(/^https?:\/\//i.test(input) ? new URL(input).pathname : input) || '视频';
    await writeFile(path.join(stage, 'transcript.srt'), writeVideoCaptions(cues));
    await writeFile(
      path.join(stage, 'edit-list.json'),
      JSON.stringify(
        { version: 1, sourceName, transcriptSource: origin, sourceDurationMs: info.durationMs, clips: ranges },
        null,
        2
      ) + '\n'
    );
    await encodeCut(ffmpeg, source, info, cues, ranges, stage, 'original', options);
    return {
      sourceDurationMs: info.durationMs,
      cutDurationMs: ranges.reduce((sum, r) => sum + r.sourceEndMs - r.sourceStartMs, 0),
      clipCount: ranges.length,
      transcriptSource: origin,
    };
  }, signal);
  return videoProjectResult(folder, value);
}

function videoProjectResult(
  folder: string,
  value: Pick<VideoRoughCutResult, 'sourceDurationMs' | 'cutDurationMs' | 'clipCount' | 'transcriptSource'>
): VideoRoughCutResult {
  return {
    projectDir: folder,
    sourcePath: path.join(folder, 'source.media'),
    transcriptPath: path.join(folder, 'transcript.srt'),
    editListPath: path.join(folder, 'edit-list.json'),
    cutPath: path.join(folder, 'rough-cut.mp4'),
    subtitlesPath: path.join(folder, 'rough-cut.srt'),
    ...value,
  };
}

export async function renderVideoEditList(editListPath: string, outputDir: string) {
  const folder = path.dirname(await realpath(editListPath));
  const list = JSON.parse(await readFile(editListPath, 'utf8'));
  if (list.version !== 1) throw new Error('不支持该剪辑表的版本。');
  // Complete Aimake projects produce a self-contained version that Studio can reopen.
  if (path.basename(editListPath) === 'edit-list.json' && list.sourceDurationMs && list.transcriptSource) {
    const snapshot = await readVideoEditProject(folder);
    const saved = await saveVideoEditVersion(folder, snapshot, outputDir);
    return { cutPath: saved.cutPath, subtitlesPath: saved.subtitlesPath };
  }
  // The CLI also accepts standalone user-authored edit lists beside their source and captions.
  const source = path.join(folder, 'source.media');
  const info = await probeVideo(source);
  verifyVideoRanges(list.clips, info.durationMs);
  const cues = await readCaptionsFile(path.join(folder, 'transcript.srt'), info.durationMs);
  const ffmpeg = await videoTool('ffmpeg');
  const result = await publishFolder(outputDir, (stage) =>
    encodeCut(ffmpeg, source, info, cues, list.clips, stage, projectAudioMode(list.audioMode))
  );
  return {
    cutPath: path.join(result.folder, 'rough-cut.mp4'),
    subtitlesPath: path.join(result.folder, 'rough-cut.srt'),
  };
}

export function readVideoEditProject(projectDir: string) {
  return loadVideoEditProject(projectDir);
}

export async function saveVideoEditVersion(
  projectDir: string,
  changes: VideoEditChanges,
  outputDir: string,
  control: VideoTaskControl = {}
): Promise<VideoRoughCutResult> {
  const { signal } = control;
  reportVideoProgress(control, '复制原片并核对版本');
  if (!isVideoEditRevision(changes?.revision)) throw new Error('请提供打开编辑器时的工程版本。');
  const ffmpeg = await videoTool('ffmpeg');
  const { folder, value } = await publishFolder(outputDir, async (stage) => {
    const source = path.join(stage, 'source.media');
    const base = await loadVideoEditProject(projectDir, { copySourceTo: source, expectedRevision: changes.revision, signal });
    const info = await probeVideo(source, signal);
    if (info.durationMs !== base.sourceDurationMs) throw new Error('剪辑表的时长与原片不一致，请核对工程。');
    verifyVideoEditChanges(changes, info.durationMs);
    const { clips, captions, audioMode } = changes;
    const manifest = {
      version: 1, sourceName: base.sourceName, transcriptSource: base.transcriptSource,
      sourceDurationMs: info.durationMs, audioMode, clips,
    };
    await writeFile(path.join(stage, 'edit-list.json'), JSON.stringify(manifest, null, 2) + '\n');
    await writeFile(path.join(stage, 'transcript.srt'), writeVideoCaptions(captions));
    await encodeCut(ffmpeg, source, info, captions, clips, stage, audioMode, control);
    reportVideoProgress(control, '核对原工程');
    await loadVideoEditProject(projectDir, { expectedRevision: base.revision, signal });
    return {
      sourceDurationMs: info.durationMs,
      cutDurationMs: clips.reduce((sum, clip) => sum + clip.sourceEndMs - clip.sourceStartMs, 0),
      clipCount: clips.length,
      transcriptSource: base.transcriptSource,
    };
  }, signal);
  return videoProjectResult(folder, value);
}
