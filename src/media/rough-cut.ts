import { mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { runMediaTool, videoTool } from './runtime.js';
import { importVideoFile } from './video-source.js';
import { transcribeVideo } from './video-asr.js';
import {
  proposeVideoRanges,
  readVideoCaptions,
  rebaseVideoCaptions,
  writeVideoCaptions,
  type VideoRange,
  type VideoCaption,
} from './video-timeline.js';

export interface VideoRoughCutOptions {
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
  transcriptSource: 'sidecar' | 'embedded' | 'whisper';
}

const containers = [
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi',
];
const maxDurationMs = 30 * 60 * 1000;

async function probeVideo(source: string): Promise<MediaInfo> {
  let probe: string;
  try {
    ({ stdout: probe } = await runMediaTool(
      await videoTool('ffprobe'),
      ['-v', 'error', ...containers, '-show_format', '-show_streams', '-of', 'json', source],
      { timeout: 30_000 }
    ));
  } catch (e) {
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
  if (!Number.isFinite(durationMs) || durationMs <= 0 || durationMs > maxDurationMs)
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

async function readCaptionsFile(file: string, durationMs: number) {
  const info = await stat(file);
  if (!info.isFile() || info.size > 4 * 1024 * 1024) throw new Error('请选择 4 MiB 以内的 SRT 或 VTT 字幕。');
  return readVideoCaptions(await readFile(file, 'utf8'), durationMs);
}

function verifyRanges(ranges: unknown, durationMs: number): asserts ranges is VideoRange[] {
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
  if (total > maxDurationMs) throw new Error('剪辑表的成片长度超过 30 分钟。');
}

async function encodeCut(
  ffmpeg: string,
  source: string,
  info: MediaInfo,
  cues: VideoCaption[],
  ranges: VideoRange[],
  destination: string
) {
  verifyRanges(ranges, info.durationMs);
  const temp = await mkdtemp(path.join(destination, '.render-'));
  try {
    const files: string[] = [];
    for (const [i, r] of ranges.entries()) {
      const name = 'clip-' + i + '.mkv';
      const seconds = (r.sourceEndMs - r.sourceStartMs) / 1000;
      // Intermediate PCM avoids adding AAC encoder delay on every cut.
      const audio = info.hasAudio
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
        { timeout: 300_000 }
      );
      files.push("file '" + name + "'\nduration " + seconds.toFixed(3));
    }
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
      { timeout: 300_000 }
    );
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

async function publishFolder<T>(
  parent: string,
  operation: (stage: string) => Promise<T>
): Promise<{ folder: string; value: T }> {
  await mkdir(parent, { recursive: true });
  const base = await realpath(parent);
  const stage = await mkdtemp(path.join(base, '.aimake-video-'));
  try {
    const value = await operation(stage);
    const folder = path.join(base, 'video-' + randomUUID());
    await rename(stage, folder);
    return { folder, value };
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

export async function prepareVideoRoughCut(
  input: string,
  options: VideoRoughCutOptions
): Promise<VideoRoughCutResult> {
  const ffmpeg = await videoTool('ffmpeg');
  const { folder, value } = await publishFolder(options.outputDir, async (stage) => {
    const source = path.join(stage, 'source.media');
    await importVideoFile(input, source);
    const info = await probeVideo(source);
    const temp = await mkdtemp(path.join(stage, '.asr-'));
    let cues: VideoCaption[] = [];
    let origin: VideoRoughCutResult['transcriptSource'] = 'whisper';
    try {
      if (options.subtitles) {
        cues = await readCaptionsFile(options.subtitles, info.durationMs);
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
            { timeout: 120_000 }
          );
          cues = await readCaptionsFile(extracted, info.durationMs);
          if (cues.length) origin = 'embedded';
        }
        if (!cues.length) {
          if (!info.hasAudio) throw new Error('这段视频没有音轨，请提供外挂字幕来标记保留片段。');
          cues = await transcribeVideo(ffmpeg, source, temp, options.model, options.language ?? 'auto');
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
    await encodeCut(ffmpeg, source, info, cues, ranges, stage);
    return {
      sourceDurationMs: info.durationMs,
      cutDurationMs: ranges.reduce((sum, r) => sum + r.sourceEndMs - r.sourceStartMs, 0),
      clipCount: ranges.length,
      transcriptSource: origin,
    };
  });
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
  const source = path.join(folder, 'source.media');
  const info = await probeVideo(source);
  const list = JSON.parse(await readFile(editListPath, 'utf8'));
  if (list.version !== 1) throw new Error('不支持该剪辑表的版本。');
  verifyRanges(list.clips, info.durationMs);
  const cues = await readCaptionsFile(path.join(folder, 'transcript.srt'), info.durationMs);
  const ffmpeg = await videoTool('ffmpeg');
  const result = await publishFolder(outputDir, (stage) =>
    encodeCut(ffmpeg, source, info, cues, list.clips, stage)
  );
  return {
    cutPath: path.join(result.folder, 'rough-cut.mp4'),
    subtitlesPath: path.join(result.folder, 'rough-cut.srt'),
  };
}
