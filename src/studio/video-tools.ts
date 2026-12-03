import path from 'node:path';
import { locateWhisperModel, runMediaTool, videoTool } from '../media/runtime.js';

async function available(name: 'ffmpeg' | 'ffprobe' | 'whisper-cli') {
  try {
    await runMediaTool(await videoTool(name), [name === 'whisper-cli' ? '--help' : '-version'], {
      timeout: 4000, maxBuffer: 256 * 1024,
    });
    return true;
  } catch {
    return false;
  }
}

export async function inspectVideoTools() {
  const [ffmpeg, ffprobe, whisper, model] = await Promise.all([
    available('ffmpeg'), available('ffprobe'), available('whisper-cli'),
    locateWhisperModel(undefined).then(file => path.basename(file)).catch(() => null),
  ]);
  return { ffmpeg, ffprobe, whisper, model, captionCutReady: ffmpeg && ffprobe,
    transcriptionReady: ffmpeg && ffprobe && whisper && Boolean(model) };
}
