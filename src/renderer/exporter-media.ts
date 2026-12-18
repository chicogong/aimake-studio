import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import type { Browser } from 'playwright';
import type { DeckDocument } from '../schema/types.js';
import { compileDeckToHtml } from './html-compiler.js';
import { readDeckSlideImages } from './cover-image.js';
import { renderWeChatInlineHtml } from './wechat-inliner.js';
import { exportDeckToPptx } from './exporter-pptx.js';
import { buildCapCutDraft } from './capcut-draft-builder.js';
import { exportDeckToStoryboardV1 } from './storyboard-exporter.js';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

export interface SlideFramePlan {
  perSlideFrames: number[];
  slideFrameOffsets: number[];
  totalFrames: number;
}

export type VideoEncoderType = 'h264_videotoolbox' | 'libx264';

export interface VideoEncoderConfig {
  encoder: VideoEncoderType;
  args: string[];
}

let cachedEncoderConfig: VideoEncoderConfig | null = null;

export function resetVideoEncoderCacheForTesting(): void {
  cachedEncoderConfig = null;
}

/**
 * Probes whether the macOS hardware-accelerated H.264 VideoToolbox encoder is functional.
 */
export async function probeVideoToolboxSupport(ffmpegBin: string): Promise<boolean> {
  if (process.platform !== 'darwin') {
    return false;
  }
  try {
    await execFileAsync(
      ffmpegBin,
      [
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=16x16:d=0.04',
        '-c:v',
        'h264_videotoolbox',
        '-pix_fmt',
        'yuv420p',
        '-f',
        'null',
        '-',
      ],
      { timeout: 2500 }
    );
    return true;
  } catch {
    return false;
  }
}

export const BT709_COLOR_VUI_ARGS = [
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-color_range',
  'tv',
] as const;

/**
 * Builds deterministic FFmpeg audio mapping & loudness/sidechain-ducking args.
 * Supports: (1) VO only, (2) BGM only, or (3) VO + BGM with automatic sidechain ducking to -14 LUFS.
 */
export function buildAudioMixArgs(params: {
  audioInputIdx: number | null;
  bgmInputIdx: number | null;
  bgmVolume?: number;
  useShortest?: boolean;
}): string[] {
  const { audioInputIdx, bgmInputIdx, bgmVolume = 0.18, useShortest = true } = params;
  const shortestArg = useShortest ? ['-shortest'] : [];

  if (audioInputIdx !== null && bgmInputIdx !== null) {
    const vol = Math.max(0.02, Math.min(0.6, bgmVolume));
    const filter = [
      `[${audioInputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vo_sc][vo_mix]`,
      `[${bgmInputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${vol.toFixed(2)}[bgm_low]`,
      `[bgm_low][vo_sc]sidechaincompress=threshold=0.025:ratio=6:attack=25:release=320[bgm_duck]`,
      `[vo_mix][bgm_duck]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=11[aout]`,
    ].join(';');
    return [
      '-filter_complex',
      filter,
      '-map',
      '[aout]',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '192k',
      ...shortestArg,
    ];
  }

  if (audioInputIdx !== null) {
    return [
      '-map',
      `${audioInputIdx}:a:0`,
      '-af',
      'loudnorm=I=-14:TP=-1.0:LRA=11',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '192k',
      ...shortestArg,
    ];
  }

  if (bgmInputIdx !== null) {
    const vol = Math.max(0.05, Math.min(0.8, bgmVolume));
    return [
      '-map',
      `${bgmInputIdx}:a:0`,
      '-af',
      `volume=${vol.toFixed(2)},loudnorm=I=-15:TP=-1.2:LRA=11`,
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-b:a',
      '192k',
      ...shortestArg,
    ];
  }

  return [];
}

/**
 * Resolves the optimal video encoder for H.264 MP4 synthesis.
 * On macOS, probes h264_videotoolbox hardware encoder and gracefully falls back to CPU libx264.
 * Always attaches full BT.709 VUI color metadata to prevent washed-out playback in Safari/social apps.
 */
export async function resolveOptimalVideoEncoder(
  ffmpegBin: string,
  preferred?: 'auto' | VideoEncoderType
): Promise<VideoEncoderConfig> {
  if (preferred === 'libx264') {
    return {
      encoder: 'libx264',
      args: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-crf', '21', ...BT709_COLOR_VUI_ARGS],
    };
  }

  if (preferred === 'h264_videotoolbox') {
    const isSupported = await probeVideoToolboxSupport(ffmpegBin);
    if (isSupported) {
      return {
        encoder: 'h264_videotoolbox',
        args: ['-c:v', 'h264_videotoolbox', '-pix_fmt', 'yuv420p', '-b:v', '6M', ...BT709_COLOR_VUI_ARGS],
      };
    }
    return {
      encoder: 'libx264',
      args: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-crf', '21', ...BT709_COLOR_VUI_ARGS],
    };
  }

  // 'auto' mode:
  if (cachedEncoderConfig) {
    return cachedEncoderConfig;
  }

  if (process.platform === 'darwin') {
    const isSupported = await probeVideoToolboxSupport(ffmpegBin);
    if (isSupported) {
      cachedEncoderConfig = {
        encoder: 'h264_videotoolbox',
        args: ['-c:v', 'h264_videotoolbox', '-pix_fmt', 'yuv420p', '-b:v', '6M', ...BT709_COLOR_VUI_ARGS],
      };
      return cachedEncoderConfig;
    }
  }

  cachedEncoderConfig = {
    encoder: 'libx264',
    args: ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', '-crf', '21', ...BT709_COLOR_VUI_ARGS],
  };
  return cachedEncoderConfig;
}

/**
 * Computes deterministic slide frame allocations using cumulative timestamp difference anchoring.
 *
 * Avoids cumulative floating-point duration drift over long presentations (>10-20 slides) by tracking
 * the accumulated presentation timeline in milliseconds and calculating frame allocations as:
 *   endFrame = Math.round((accumulatedMs * fps) / 1000)
 *   slideFrames = Math.max(1, endFrame - prevEndFrame)
 *
 * This guarantees the alignment drift between video frames and audio total duration remains strictly
 * <= 0.5 frame (well within <= 1 frame) across any deck length.
 */
export function computeCumulativeSlideFrames(
  slideCount: number,
  fps: number,
  options?: {
    slideDurationsMs?: number[];
    secondsPerSlide?: number;
    minTotalFrames?: number;
  }
): SlideFramePlan {
  if (slideCount <= 0) {
    return {
      perSlideFrames: [],
      slideFrameOffsets: [],
      totalFrames: options?.minTotalFrames ?? 12,
    };
  }

  const secondsPerSlide = options?.secondsPerSlide ?? 2;
  const defaultSlideMs = Math.max(1, Math.round(secondsPerSlide * 1000));
  const minTotalFrames = options?.minTotalFrames ?? 12;

  const perSlideFrames: number[] = [];
  const slideFrameOffsets: number[] = [];
  let accumulatedMs = 0;
  let prevEndFrame = 0;

  for (let idx = 0; idx < slideCount; idx++) {
    const rawMs = options?.slideDurationsMs?.[idx];
    const ms = typeof rawMs === 'number' && Number.isFinite(rawMs) && rawMs > 0
      ? rawMs
      : defaultSlideMs;

    accumulatedMs += ms;
    const endFrame = Math.round((accumulatedMs * fps) / 1000);
    const count = Math.max(1, endFrame - prevEndFrame);
    slideFrameOffsets.push(prevEndFrame);
    perSlideFrames.push(count);
    prevEndFrame += count;
  }

  const calculatedTotal = perSlideFrames.reduce((acc, n) => acc + n, 0);
  const totalFrames = Math.max(minTotalFrames, calculatedTotal);

  return {
    perSlideFrames,
    slideFrameOffsets,
    totalFrames,
  };
}

/**
 * Ensures all web fonts, images, and visual elements on the page or inside a target container
 * are fully loaded, decoded, and rasterized before screenshot capture.
 *
 * Includes timeout fallbacks to prevent hanging on unreachable remote images.
 */
export async function waitForAssetsAndFonts(
  page: import('playwright').Page,
  target?: string | number,
  timeoutMs = 3000
): Promise<void> {
  await page.evaluate(
    async ({ targetArg, timeout }) => {
      // 1. Await fonts ready
      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        try {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, timeout)),
          ]);
        } catch {
          // ignore font loading error/timeout
        }
      }

      // 2. Locate target element
      let root: Element | null = null;
      if (typeof targetArg === 'number') {
        const slides = document.querySelectorAll<HTMLElement>('.aimake-slide');
        root = slides[targetArg] || document.body;
      } else if (typeof targetArg === 'string' && targetArg) {
        root = document.querySelector(targetArg);
      } else {
        root = document.body || document.documentElement;
      }
      if (!root) return;

      // 3. Ensure all <img> tags are completed and decoded
      const images = Array.from(root.querySelectorAll<HTMLImageElement>('img'));
      let deadline = 0;
      try {
        await Promise.race([
          Promise.all(images.map(img => img.decode().catch(() => {}))),
          new Promise<void>(resolve => { deadline = window.setTimeout(resolve, timeout); }),
        ]);
      } finally {
        clearTimeout(deadline);
      }

      // Background Chromium may pause display frames. Capturing the screenshot requests a paint.
      root.getBoundingClientRect();
      let frame = 0;
      try {
        await Promise.race([
          new Promise<void>(resolve => {
            frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => resolve()); });
          }),
          new Promise<void>(resolve => { deadline = window.setTimeout(resolve, Math.min(timeout, 250)); }),
        ]);
      } finally {
        clearTimeout(deadline);
        cancelAnimationFrame(frame);
      }
    },
    { targetArg: target, timeout: timeoutMs }
  );
}

type Chromium = typeof import('playwright')['chromium'];
const missingBrowserDriver = 'Reinstall aimake-studio with optional dependencies enabled (npm install --include=optional aimake-studio).';

function browserInstallHint(): string {
  const { version } = require('playwright/package.json') as { version: string };
  return `Install Chrome or Edge, or run npx playwright@${version} install chromium.`;
}

async function launchAvailableBrowser(
  chromium: Chromium,
  timeout?: number
): Promise<{ browser: Browser; usesSystemBrowser: boolean }> {
  const options = { headless: true, timeout };
  try {
    const defaultExec = chromium.executablePath();
    if (defaultExec && fsSync.existsSync(defaultExec)) {
      return { browser: await chromium.launch(options), usesSystemBrowser: false };
    }
  } catch {
    // Fall through to system browser channels.
  }

  for (const channel of ['chrome', 'msedge'] as const) {
    try {
      return { browser: await chromium.launch({ ...options, channel }), usesSystemBrowser: true };
    } catch {
      // Try the next channel.
    }
  }

  return { browser: await chromium.launch(options), usesSystemBrowser: false };
}

/**
 * Zero-download browser resolver: dynamically loads optional Playwright so slim npm
 * installs stay fast, reusing Chrome/Edge or Playwright Chromium when exporting PNG/PDF/MP4.
 */
export async function launchSmartBrowser(): Promise<Browser> {
  const playwright = await import('playwright').catch(() => null);
  if (!playwright) {
    throw new Error('The browser driver is missing. ' + missingBrowserDriver);
  }

  try {
    const { browser } = await launchAvailableBrowser(playwright.chromium);
    return browser;
  } catch (error) {
    throw new Error('Could not start the browser for export. ' + browserInstallHint(), { cause: error });
  }
}

export async function checkExportBrowser(): Promise<{
  ready: boolean;
  hasPlaywright: boolean;
  hasSystemBrowser: boolean;
  installHint: string;
}> {
  const playwright = await import('playwright').catch(() => null);
  if (!playwright) {
    return { ready: false, hasPlaywright: false, hasSystemBrowser: false, installHint: missingBrowserDriver };
  }

  // Cold starts on macOS can take longer than three seconds, especially on first launch.
  const launched = await launchAvailableBrowser(playwright.chromium, 10000).catch(() => null);
  if (!launched) {
    return { ready: false, hasPlaywright: true, hasSystemBrowser: false, installHint: browserInstallHint() };
  }

  await launched.browser.close();
  return { ready: true, hasPlaywright: true, hasSystemBrowser: launched.usesSystemBrowser, installHint: '' };
}

export function getAimakeBinDir(homeDir?: string): string {
  return path.join(homeDir || os.homedir(), '.aimake', 'bin');
}

export async function resolveWorkingFfmpegBinary(options?: { homeDir?: string }): Promise<string> {
  const binName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const managedBin = path.join(getAimakeBinDir(options?.homeDir), binName);
  const candidates: string[] = [managedBin, 'ffmpeg'];
  if (process.platform === 'darwin') {
    candidates.push('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg');
  }
  try {
    const installer = require('@ffmpeg-installer/ffmpeg') as { path?: string };
    if (installer?.path) candidates.push(installer.path);
  } catch {
    // optional dependency
  }

  const seen = new Set<string>();
  for (const bin of candidates) {
    if (!bin || seen.has(bin)) continue;
    seen.add(bin);
    if (path.isAbsolute(bin) && !fsSync.existsSync(bin)) continue;
    try {
      await execFileAsync(bin, ['-version'], { timeout: 3000 });
      return bin;
    } catch {
      // Try next candidate (guards against broken Homebrew dylibs or missing binaries)
    }
  }

  throw new Error(
    'FFmpeg not found. Install system ffmpeg (e.g. brew install ffmpeg) or run `aimake doctor --fix`.'
  );
}

export interface ExportRepairStepResult {
  attempted: boolean;
  ready: boolean;
  skipped?: boolean;
  method?: string;
  binaryPath?: string;
  error?: string;
}

export interface ExportRepairResult {
  ok: boolean;
  target: 'browser' | 'ffmpeg' | 'all';
  browser?: ExportRepairStepResult;
  ffmpeg?: ExportRepairStepResult;
  summary: string;
}

async function installManagedFfmpeg(homeDir: string, timeoutMs: number): Promise<ExportRepairStepResult> {
  const binDir = getAimakeBinDir(homeDir);
  const toolsDir = path.join(homeDir, '.aimake', 'tools', 'ffmpeg');
  const binName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const targetBin = path.join(binDir, binName);
  await fs.mkdir(binDir, { recursive: true });
  await fs.mkdir(toolsDir, { recursive: true });

  // Strategy 1: Install @ffmpeg-installer/ffmpeg into ~/.aimake/tools/ffmpeg and link into ~/.aimake/bin/ffmpeg
  try {
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    await execFileAsync(
      npmCmd,
      ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', toolsDir, '@ffmpeg-installer/ffmpeg'],
      { timeout: timeoutMs }
    );
    const localRequire = createRequire(path.join(toolsDir, 'package.json'));
    const installer = localRequire('@ffmpeg-installer/ffmpeg') as { path?: string };
    if (installer?.path && fsSync.existsSync(installer.path)) {
      await fs.rm(targetBin, { force: true });
      try {
        await fs.symlink(installer.path, targetBin);
      } catch {
        await fs.copyFile(installer.path, targetBin);
      }
      if (process.platform !== 'win32') {
        await fs.chmod(targetBin, 0o755).catch(() => {});
      }
      const resolved = await resolveWorkingFfmpegBinary({ homeDir });
      return { attempted: true, ready: true, method: 'managed-npm', binaryPath: resolved };
    }
  } catch {
    // Fall through to Homebrew on macOS
  }

  // Strategy 2 (macOS): Homebrew fallback
  if (process.platform === 'darwin') {
    for (const brewBin of ['/opt/homebrew/bin/brew', '/usr/local/bin/brew', 'brew']) {
      if (path.isAbsolute(brewBin) && !fsSync.existsSync(brewBin)) continue;
      try {
        await execFileAsync(brewBin, ['install', 'ffmpeg'], { timeout: timeoutMs });
        const resolved = await resolveWorkingFfmpegBinary({ homeDir });
        return { attempted: true, ready: true, method: 'homebrew', binaryPath: resolved };
      } catch {
        // Try next brew candidate
      }
    }
  }

  return {
    attempted: true,
    ready: false,
    error: '自动安装 FFmpeg 失败，请手动执行 brew install ffmpeg 或检查网络后重试。',
  };
}

export async function repairExportDependencies(
  target: 'browser' | 'ffmpeg' | 'all' = 'all',
  options?: { homeDir?: string; timeoutMs?: number }
): Promise<ExportRepairResult> {
  const homeDir = options?.homeDir || os.homedir();
  const timeoutMs = options?.timeoutMs ?? 180_000;
  let browserStep: ExportRepairStepResult | undefined;
  let ffmpegStep: ExportRepairStepResult | undefined;

  if (target === 'browser' || target === 'all') {
    const initial = await checkExportBrowser();
    if (initial.ready) {
      browserStep = { attempted: false, ready: true, skipped: true };
    } else if (!initial.hasPlaywright) {
      browserStep = { attempted: false, ready: false, error: missingBrowserDriver };
    } else {
      try {
        const playwrightCli = require.resolve('playwright/cli');
        await execFileAsync(process.execPath, [playwrightCli, 'install', 'chromium'], { timeout: timeoutMs });
        const after = await checkExportBrowser();
        browserStep = after.ready
          ? { attempted: true, ready: true, method: 'playwright-chromium' }
          : { attempted: true, ready: false, method: 'playwright-chromium', error: after.installHint || 'Chromium 安装后仍无法启动' };
      } catch (err) {
        browserStep = {
          attempted: true,
          ready: false,
          method: 'playwright-chromium',
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  }

  if (target === 'ffmpeg' || target === 'all') {
    const existing = await resolveWorkingFfmpegBinary({ homeDir }).catch(() => null);
    if (existing) {
      ffmpegStep = { attempted: false, ready: true, skipped: true, binaryPath: existing };
    } else {
      ffmpegStep = await installManagedFfmpeg(homeDir, timeoutMs);
    }
  }

  const checks = [browserStep, ffmpegStep].filter((s): s is ExportRepairStepResult => Boolean(s));
  const ok = checks.every((s) => s.ready);
  const summaryParts: string[] = [];
  if (browserStep) {
    summaryParts.push(browserStep.ready ? (browserStep.skipped ? '浏览器已就绪' : '浏览器已修复') : '浏览器修复失败');
  }
  if (ffmpegStep) {
    summaryParts.push(ffmpegStep.ready ? (ffmpegStep.skipped ? 'FFmpeg 已就绪' : 'FFmpeg 已修复') : 'FFmpeg 修复失败');
  }
  return {
    ok,
    target,
    browser: browserStep,
    ffmpeg: ffmpegStep,
    summary: summaryParts.join(' · ') || '无需修复',
  };
}

export type CoverMatrixRatio = '16:9' | '3:4' | '9:16';

export interface CoverMatrixSpec {
  ratio: CoverMatrixRatio;
  width: number;
  height: number;
  fileName: string;
  platforms: string;
}

export const COVER_MATRIX_SPECS: readonly CoverMatrixSpec[] = [
  {
    ratio: '16:9',
    width: 1920,
    height: 1080,
    fileName: 'cover-16x9.png',
    platforms: 'YouTube / Bilibili / X / Official Site',
  },
  {
    ratio: '3:4',
    width: 1080,
    height: 1440,
    fileName: 'cover-3x4.png',
    platforms: 'Xiaohongshu / WeChat / Knowledge Cards',
  },
  {
    ratio: '9:16',
    width: 1080,
    height: 1920,
    fileName: 'cover-9x16.png',
    platforms: 'Douyin / Channels / Reels / Shorts',
  },
] as const;

/**
 * Builds immutable 1-slide cover DeckDocuments for each target aspect ratio (16:9, 3:4, 9:16).
 * Selects the first slide with layout === 'cover', falling back to slide 0.
 */
export function buildCoverMatrixDocs(
  doc: DeckDocument,
  ratios: CoverMatrixRatio[] = ['16:9', '3:4', '9:16']
): Array<{ spec: CoverMatrixSpec; doc: DeckDocument }> {
  if (!doc.slides.length) {
    throw new Error('Cannot build cover matrix from a deck with zero slides.');
  }
  const coverSlide = doc.slides.find((s) => s.layout === 'cover') ?? doc.slides[0];
  const specMap = new Map(COVER_MATRIX_SPECS.map((s) => [s.ratio, s]));
  return ratios.map((ratio) => {
    const spec = specMap.get(ratio);
    if (!spec) {
      throw new Error(`Unsupported cover ratio: ${ratio}`);
    }
    const singleDoc: DeckDocument = {
      ...doc,
      frontmatter: {
        ...doc.frontmatter,
        aspect: ratio,
      },
      slides: [{ ...coverSlide, index: 0 }],
    };
    return { spec, doc: singleDoc };
  });
}

/**
 * Renders a 3-ratio designer cover matrix (16:9, 3:4, 9:16) in a single shared browser session.
 * Automatically applies 9:16 social HUD safe-zone guards to the vertical cover.
 */
export async function exportDeckToCoverMatrix(
  doc: DeckDocument,
  outDir: string,
  options?: {
    ratios?: CoverMatrixRatio[];
    deviceScaleFactor?: number;
    showSafeZoneGuide?: boolean;
    customTemplatesDir?: string;
  }
): Promise<string[]> {
  await fs.mkdir(outDir, { recursive: true });
  const entries = buildCoverMatrixDocs(doc, options?.ratios);
  const browser = await launchSmartBrowser();
  const files: string[] = [];
  try {
    for (const { spec, doc: ratioDoc } of entries) {
      const isVertical = spec.ratio === '9:16';
      const { html, manifest } = await compileDeckToHtml(ratioDoc, {
        editable: false,
        singleSlideIndex: 0,
        videoMode: isVertical,
        showSafeZoneGuide: isVertical && Boolean(options?.showSafeZoneGuide),
        customTemplatesDir: options?.customTemplatesDir,
      });
      const context = await browser.newContext({
        viewport: { width: manifest.width, height: manifest.height },
        deviceScaleFactor: options?.deviceScaleFactor ?? 1,
      });
      try {
        const page = await context.newPage();
        await page.setContent(html, { waitUntil: 'load' });
        await waitForAssetsAndFonts(page, 0);
        await page.waitForSelector('.aimake-slide', { timeout: 5000 });
        const slideHandle = await page.$('.aimake-slide');
        const fullPath = path.join(outDir, spec.fileName);
        if (slideHandle) {
          await slideHandle.screenshot({ path: fullPath, type: 'png' });
        } else {
          await page.screenshot({ path: fullPath, type: 'png' });
        }
        files.push(fullPath);
      } finally {
        await context.close();
      }
    }
    return files;
  } finally {
    await browser.close().catch(() => {});
  }
}

export async function exportDeckToPngs(
  doc: DeckDocument,
  outDir: string,
  options?: { deviceScaleFactor?: number; customTemplatesDir?: string; suppressSpeechCaption?: boolean }
): Promise<string[]> {
  await fs.mkdir(outDir, { recursive: true });
  const { html, manifest } = await compileDeckToHtml(doc, {
    editable: false,
    customTemplatesDir: options?.customTemplatesDir,
    suppressSpeechCaption: options?.suppressSpeechCaption,
  });

  const browser = await launchSmartBrowser();
  try {
    const context = await browser.newContext({
      viewport: { width: manifest.width, height: manifest.height },
      deviceScaleFactor: options?.deviceScaleFactor ?? 2,
    });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await waitForAssetsAndFonts(page);
    await page.waitForSelector('.aimake-slide', { timeout: 5000 });

    const slideHandles = await page.$$('.aimake-slide');
    const files: string[] = [];
    for (let i = 0; i < slideHandles.length; i++) {
      const fileName = `slide-${String(i + 1).padStart(2, '0')}.png`;
      const fullPath = path.join(outDir, fileName);
      await slideHandles[i].screenshot({ path: fullPath, type: 'png' });
      files.push(fullPath);
    }
    return files;
  } finally {
    await browser.close();
  }
}

export async function exportDeckToPdf(
  doc: DeckDocument,
  outFile: string,
  options?: { customTemplatesDir?: string }
): Promise<string> {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  const { html, manifest } = await compileDeckToHtml(doc, {
    editable: false,
    customTemplatesDir: options?.customTemplatesDir,
  });

  // Inject print page-break CSS so each .aimake-slide maps 1:1 to a vector PDF page!
  const printStyle = `
  <style>
    @page { size: ${manifest.width}px ${manifest.height}px; margin: 0; }
    html, body { margin: 0 !important; padding: 0 !important; background: transparent !important; display: block !important; }
    #aimake-deck-root { display: block !important; gap: 0 !important; padding: 0 !important; }
    .aimake-slide { page-break-after: always; break-after: page; margin: 0 !important; box-shadow: none !important; }
    .aimake-slide:last-child { page-break-after: auto; break-after: auto; }
  </style>`;
  const pdfHtml = html.replace('</head>', `${printStyle}\n</head>`);

  const browser = await launchSmartBrowser();
  try {
    const page = await browser.newPage({
      viewport: { width: manifest.width, height: manifest.height },
    });
    await page.setContent(pdfHtml, { waitUntil: 'load' });
    await waitForAssetsAndFonts(page);
    await page.waitForSelector('.aimake-slide', { timeout: 5000 });
    await page.pdf({
      path: outFile,
      width: `${manifest.width}px`,
      height: `${manifest.height}px`,
      printBackground: true,
      margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
    });
    return outFile;
  } finally {
    await browser.close();
  }
}

export interface SrtSubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

function parseSrtTimestampSec(raw: string): number {
  const m = raw.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!m) return 0;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  const seconds = Number(m[3]);
  const millis = Number(m[4].padEnd(3, '0'));
  return hours * 3600 + minutes * 60 + seconds + millis / 1000;
}

/**
 * Parses an SRT subtitle file into sorted second-precision cues for burned-in frosted-pill rendering.
 */
export function parseSrtCues(srtText: string): SrtSubtitleCue[] {
  const blocks = srtText.replace(/\r\n?/g, '\n').trim().split(/\n{2,}/);
  const cues: SrtSubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx < 0) continue;
    const [startRaw, endRaw] = lines[timeIdx].split('-->');
    if (!startRaw || !endRaw) continue;
    const text = lines.slice(timeIdx + 1).join('\n').trim();
    if (!text) continue;
    const startSec = parseSrtTimestampSec(startRaw);
    const endSec = parseSrtTimestampSec(endRaw);
    if (endSec > startSec) {
      cues.push({ startSec, endSec, text });
    }
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

export function findSubtitleAtTime(cues: SrtSubtitleCue[], timeSec: number): string | null {
  for (const cue of cues) {
    if (timeSec >= cue.startSec && timeSec < cue.endSec) {
      return cue.text;
    }
  }
  return null;
}

export interface ResolvedVideoFrameState {
  clampedFrame: number;
  activeSlideIdx: number;
  localSlideFrame: number;
  timeSec: number;
}

/**
 * Maps an arbitrary frame index onto the exact active slide, local slide frame, and timestamp.
 * Shared by full MP4 synthesis and single-frame preview capture so preview matches final video 1:1.
 */
export function resolveVideoFrameState(
  frameIndex: number,
  fps: number,
  slideFrameOffsets: number[],
  totalFrames: number
): ResolvedVideoFrameState {
  const safeFps = Math.max(1, fps);
  const maxFrame = Math.max(0, totalFrames - 1);
  const clampedFrame = Math.max(0, Math.min(maxFrame, Math.round(frameIndex)));
  let activeSlideIdx = 0;
  for (let i = slideFrameOffsets.length - 1; i >= 0; i--) {
    if (clampedFrame >= slideFrameOffsets[i]) {
      activeSlideIdx = i;
      break;
    }
  }
  const localSlideFrame = clampedFrame - (slideFrameOffsets[activeSlideIdx] ?? 0);
  return {
    clampedFrame,
    activeSlideIdx,
    localSlideFrame,
    timeSec: clampedFrame / safeFps,
  };
}

/**
 * Deterministic frame-stepped HTML Motion -> H.264 MP4 exporter (`window.aimakeSeek(frame, fps)`).
 * Zero dropped frames, crisp typography, frosted-pill burned-in subtitles, 9:16 safe-zone guard.
 */
export async function exportDeckToMp4(
  doc: DeckDocument,
  outFile: string,
  options?: {
    fps?: number;
    secondsPerSlide?: number;
    slideDurationsMs?: number[];
    audioTrackPath?: string;
    bgmTrackPath?: string;
    bgmVolume?: number;
    subtitlesSrtPath?: string;
    subtitleLanguage?: string;
    burnSubtitles?: boolean;
    showSafeZoneGuide?: boolean;
    customTemplatesDir?: string;
    videoEncoder?: 'auto' | VideoEncoderType;
  }
): Promise<string> {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  const fps = options?.fps ?? doc.frontmatter.fps ?? 24;
  const secondsPerSlide = options?.secondsPerSlide ?? doc.frontmatter.secondsPerSlide ?? 2;
  const { slideFrameOffsets, totalFrames } = computeCumulativeSlideFrames(
    doc.slides.length,
    fps,
    {
      slideDurationsMs: options?.slideDurationsMs,
      secondsPerSlide,
      minTotalFrames: 12,
    }
  );

  let subtitleCues: SrtSubtitleCue[] = [];
  const shouldBurnSubtitles = Boolean(
    options?.subtitlesSrtPath && options?.burnSubtitles !== false
  );
  if (shouldBurnSubtitles && options?.subtitlesSrtPath) {
    try {
      const rawSrt = await fs.readFile(options.subtitlesSrtPath, 'utf8');
      subtitleCues = parseSrtCues(rawSrt);
    } catch {
      subtitleCues = [];
    }
  }

  const { html, manifest } = await compileDeckToHtml(doc, {
    editable: false,
    videoMode: true,
    burnSubtitles: shouldBurnSubtitles && subtitleCues.length > 0,
    showSafeZoneGuide: Boolean(options?.showSafeZoneGuide),
    customTemplatesDir: options?.customTemplatesDir,
  });

  // Ensure even pixel dimensions for yuv420p H.264 compatibility
  const width = manifest.width % 2 === 0 ? manifest.width : manifest.width + 1;
  const height = manifest.height % 2 === 0 ? manifest.height : manifest.height + 1;

  const motionViewportCss = `
  <style>
    html, body { margin: 0 !important; padding: 0 !important; width: ${width}px; height: ${height}px; overflow: hidden !important; }
    #aimake-deck-root { margin: 0 !important; padding: 0 !important; width: ${width}px; height: ${height}px; position: relative; }
  </style>`;
  const motionHtml = html.replace('</head>', `${motionViewportCss}\n</head>`);

  const ffmpegBin = await resolveWorkingFfmpegBinary();
  const encoderConfig = await resolveOptimalVideoEncoder(ffmpegBin, options?.videoEncoder);
  const browser = await launchSmartBrowser();
  let ffProc: any = null;

  try {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    await page.setContent(motionHtml, { waitUntil: 'load' });
    await waitForAssetsAndFonts(page);
    await page.waitForSelector('.aimake-slide', { timeout: 5000 });

    const hasCustomSeek = await page.evaluate(
      () => typeof (window as unknown as { aimakeSeek?: unknown }).aimakeSeek === 'function'
    );

    const ffArgs: string[] = [
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-framerate',
      String(fps),
      '-i',
      '-',
    ];

    let nextInputIdx = 1;
    let audioInputIdx: number | null = null;
    let bgmInputIdx: number | null = null;
    let subtitleInputIdx: number | null = null;

    if (options?.audioTrackPath) {
      ffArgs.push('-i', options.audioTrackPath);
      audioInputIdx = nextInputIdx++;
    }
    if (options?.bgmTrackPath) {
      ffArgs.push('-stream_loop', '-1', '-i', options.bgmTrackPath);
      bgmInputIdx = nextInputIdx++;
    }
    if (options?.subtitlesSrtPath) {
      ffArgs.push('-i', options.subtitlesSrtPath);
      subtitleInputIdx = nextInputIdx++;
    }

    ffArgs.push('-map', '0:v:0');
    const hasSoftSubtitles = subtitleInputIdx !== null;
    ffArgs.push(
      ...buildAudioMixArgs({
        audioInputIdx,
        bgmInputIdx,
        bgmVolume: options?.bgmVolume,
        useShortest: !hasSoftSubtitles,
      })
    );
    if (hasSoftSubtitles) {
      const subLang = options?.subtitleLanguage ?? 'zho';
      ffArgs.push('-map', `${subtitleInputIdx}:s:0`, '-c:s', 'mov_text', `-metadata:s:s:0`, `language=${subLang}`);
      if (bgmInputIdx !== null && audioInputIdx === null) {
        ffArgs.push('-t', (totalFrames / fps).toFixed(3));
      }
    }

    ffArgs.push(
      ...encoderConfig.args,
      '-movflags',
      '+faststart',
      '-metadata',
      'comment=Generated with Aimake (aimake.cc) — AI-Synthesized Media',
      outFile
    );

    const proc = spawn(ffmpegBin, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    ffProc = proc;
    const procStdin = proc.stdin;
    const procStderr = proc.stderr;
    if (!procStdin || !procStderr) {
      throw new Error('Failed to spawn FFmpeg with piped stdio');
    }

    let stderrLog = '';
    let stdinBroken = false;
    procStderr.on('data', (chunk: Buffer) => {
      stderrLog += chunk.toString();
    });
    procStdin.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EPIPE' || err.code === 'ERR_STREAM_DESTROYED') {
        stdinBroken = true;
      }
    });
    // Register close/error listener immediately before piping frames to avoid
    // missing early 'close' events (e.g. when -shortest completes before totalFrames).
    const ffClosePromise = new Promise<void>((resolve, reject) => {
      proc.once('close', (code: number | null) => {
        if (code === 0) resolve();
        else
          reject(
            new Error(
              `FFmpeg exited with code ${code} [encoder: ${encoderConfig.encoder}]: ${stderrLog.slice(-500)}`
            )
          );
      });
      proc.once('error', reject);
    });
    // Catch early rejection to avoid unhandled rejection during frame rendering
    ffClosePromise.catch(() => {});

    const entranceFrames = Math.ceil(Math.max(1, fps * 0.35));
    let settledFrame: Buffer | undefined;
    let lastSubtitle: string | null | undefined = undefined;

    for (let f = 0; f < totalFrames; f++) {
      if (stdinBroken || proc.exitCode !== null || procStdin.destroyed) {
        break;
      }
      let activeSlideIdx = 0;
      for (let i = slideFrameOffsets.length - 1; i >= 0; i--) {
        if (f >= slideFrameOffsets[i]) {
          activeSlideIdx = i;
          break;
        }
      }
      const localSlideFrame = f - (slideFrameOffsets[activeSlideIdx] ?? 0);
      const activeSubtitle =
        shouldBurnSubtitles && subtitleCues.length > 0
          ? findSubtitleAtTime(subtitleCues, f / fps)
          : null;
      if (localSlideFrame === 0 || activeSubtitle !== lastSubtitle) {
        settledFrame = undefined;
        lastSubtitle = activeSubtitle;
      }

      let pngBuf = settledFrame;
      if (!pngBuf) {
        const settled = await page.evaluate(
          ({ frame, frameRate, slideIdx, localFrame, hasCustomTiming, entranceFrames, subtitleText }) => {
            const w = window as unknown as {
              aimakeSeek?: (frame: number, fps: number, timing: { slideIndex: number; localFrame: number }) =>
                { holdUntilNextSlide?: boolean } | void;
              aimakeSetSubtitle?: (text: string | null) => void;
            };
            if (typeof w.aimakeSetSubtitle === 'function') {
              w.aimakeSetSubtitle(subtitleText);
            }
            if (hasCustomTiming && typeof w.aimakeSeek === 'function') {
              // A custom template that draws continuously can omit the hold signal.
              const result = w.aimakeSeek(frame, frameRate, { slideIndex: slideIdx, localFrame });
              if (result?.holdUntilNextSlide !== true) return false;
              const active = document.querySelectorAll('.aimake-slide')[slideIdx];
              // GIF/APNG, media and SVG animation can keep changing after DOM entrances settle.
              const movingImage = Array.from(active?.querySelectorAll('img') ?? []).some(img =>
                !img.currentSrc.startsWith('data:image/jpeg;'));
              return !movingImage && !active?.querySelector('canvas, video, animate, animateMotion, animateTransform') &&
                !document.getAnimations().some(a => a.pending || a.playState === 'running');
            } else {
              // Damped harmonic spring physics (stiffness=190, damping=21) for organic slide settle
              const tSec = localFrame / Math.max(1, frameRate);
              const w0 = Math.sqrt(190);
              const zeta = 21 / (2 * w0);
              const wd = w0 * Math.sqrt(1 - zeta * zeta);
              const springVal = tSec <= 0
                ? 0
                : tSec >= 0.65
                ? 1
                : 1 - Math.exp(-zeta * w0 * tSec) * (Math.cos(wd * tSec) + ((zeta * w0) / wd) * Math.sin(wd * tSec));
              const opacity = Math.min(1, 0.2 + 0.8 * Math.min(1, tSec / 0.22));
              document.querySelectorAll<HTMLElement>('.aimake-slide').forEach((el, idx) => {
                if (idx === slideIdx) {
                  el.style.display = 'flex';
                  el.style.opacity = String(opacity);
                  el.style.transform = `translateY(${((1 - springVal) * 24).toFixed(2)}px)`;
                } else {
                  el.style.display = 'none';
                }
              });
            }
            return localFrame >= Math.ceil(Math.max(entranceFrames, frameRate * 0.65));
          },
          {
            frame: f,
            frameRate: fps,
            slideIdx: activeSlideIdx,
            localFrame: localSlideFrame,
            hasCustomTiming: hasCustomSeek,
            entranceFrames,
            subtitleText: activeSubtitle,
          }
        );

        if (localSlideFrame === 0) {
          // Slide transition: wait for active slide elements and fonts before screenshotting
          await waitForAssetsAndFonts(page, activeSlideIdx, 2000);
        }

        pngBuf = await page.screenshot({ type: 'png' });
        if (settled) {
          settledFrame = pngBuf;
        }
      }

      if (stdinBroken || proc.exitCode !== null || procStdin.destroyed) {
        break;
      }
      const canWrite = procStdin.write(pngBuf);
      if (!canWrite && !stdinBroken) {
        await new Promise<void>((resolve) => {
          let resolved = false;
          const done = () => {
            if (resolved) return;
            resolved = true;
            procStdin.off('drain', done);
            procStdin.off('error', done);
            procStdin.off('close', done);
            proc.off('close', done);
            proc.off('exit', done);
            resolve();
          };
          if (proc.exitCode !== null || procStdin.destroyed) {
            resolve();
            return;
          }
          procStdin.once('drain', done);
          procStdin.once('error', done);
          procStdin.once('close', done);
          proc.once('close', done);
          proc.once('exit', done);
        });
      }
    }

    if (!procStdin.destroyed) {
      procStdin.end();
    }
    await ffClosePromise;

    return outFile;
  } finally {
    try {
      if (ffProc) {
        if (ffProc.stdin && !ffProc.stdin.destroyed) {
          try {
            ffProc.stdin.destroy();
          } catch {
            // ignore
          }
        }
        if (ffProc.exitCode === null && !ffProc.killed) {
          try {
            ffProc.kill('SIGKILL');
          } catch {
            // ignore
          }
        }
      }
    } finally {
      await browser.close().catch(() => {});
    }
  }
}

export interface VideoPreviewFrameResult {
  outputPath: string;
  frame: number;
  timeSec: number;
  slideIndex: number;
  totalFrames: number;
  subtitleText: string | null;
}

/**
 * Captures a single video-stage PNG frame at `atSec` without running FFmpeg.
 * Uses the exact same Spring Physics settle, 9:16 safe-zone guard, and frosted-pill subtitle overlay as exportDeckToMp4().
 */
export async function exportDeckVideoPreviewFrame(
  doc: DeckDocument,
  outPngFile: string,
  options: {
    atSec: number;
    fps?: number;
    secondsPerSlide?: number;
    slideDurationsMs?: number[];
    subtitlesSrtPath?: string;
    burnSubtitles?: boolean;
    showSafeZoneGuide?: boolean;
    customTemplatesDir?: string;
  }
): Promise<VideoPreviewFrameResult> {
  await fs.mkdir(path.dirname(outPngFile), { recursive: true });
  const fps = options.fps ?? doc.frontmatter.fps ?? 24;
  const secondsPerSlide = options.secondsPerSlide ?? doc.frontmatter.secondsPerSlide ?? 2;
  const { slideFrameOffsets, totalFrames } = computeCumulativeSlideFrames(
    doc.slides.length,
    fps,
    {
      slideDurationsMs: options.slideDurationsMs,
      secondsPerSlide,
      minTotalFrames: 12,
    }
  );

  const targetFrame = Math.round(Math.max(0, options.atSec) * fps);
  const state = resolveVideoFrameState(targetFrame, fps, slideFrameOffsets, totalFrames);

  let subtitleCues: SrtSubtitleCue[] = [];
  const shouldBurnSubtitles = Boolean(
    options.subtitlesSrtPath && options.burnSubtitles !== false
  );
  if (shouldBurnSubtitles && options.subtitlesSrtPath) {
    try {
      const rawSrt = await fs.readFile(options.subtitlesSrtPath, 'utf8');
      subtitleCues = parseSrtCues(rawSrt);
    } catch {
      subtitleCues = [];
    }
  }
  const activeSubtitle =
    shouldBurnSubtitles && subtitleCues.length > 0
      ? findSubtitleAtTime(subtitleCues, state.timeSec)
      : null;

  const { html, manifest } = await compileDeckToHtml(doc, {
    editable: false,
    videoMode: true,
    burnSubtitles: shouldBurnSubtitles && subtitleCues.length > 0,
    showSafeZoneGuide: Boolean(options.showSafeZoneGuide),
    customTemplatesDir: options.customTemplatesDir,
  });

  const width = manifest.width % 2 === 0 ? manifest.width : manifest.width + 1;
  const height = manifest.height % 2 === 0 ? manifest.height : manifest.height + 1;
  const motionViewportCss = `
  <style>
    html, body { margin: 0 !important; padding: 0 !important; width: ${width}px; height: ${height}px; overflow: hidden !important; }
    #aimake-deck-root { margin: 0 !important; padding: 0 !important; width: ${width}px; height: ${height}px; position: relative; }
  </style>`;
  const motionHtml = html.replace('</head>', `${motionViewportCss}\n</head>`);

  const browser = await launchSmartBrowser();
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    await page.setContent(motionHtml, { waitUntil: 'load' });
    await waitForAssetsAndFonts(page);
    await page.waitForSelector('.aimake-slide', { timeout: 5000 });

    await page.evaluate(
      ({ frame, frameRate, slideIdx, localFrame, subtitleText }) => {
        const w = window as unknown as {
          aimakeSeek?: (frame: number, fps: number, timing: { slideIndex: number; localFrame: number }) => void;
          aimakeSetSubtitle?: (text: string | null) => void;
        };
        if (typeof w.aimakeSetSubtitle === 'function') {
          w.aimakeSetSubtitle(subtitleText);
        }
        if (typeof w.aimakeSeek === 'function') {
          w.aimakeSeek(frame, frameRate, { slideIndex: slideIdx, localFrame });
        } else {
          const tSec = localFrame / Math.max(1, frameRate);
          const w0 = Math.sqrt(190);
          const zeta = 21 / (2 * w0);
          const wd = w0 * Math.sqrt(1 - zeta * zeta);
          const springVal = tSec <= 0
            ? 0
            : tSec >= 0.65
            ? 1
            : 1 - Math.exp(-zeta * w0 * tSec) * (Math.cos(wd * tSec) + ((zeta * w0) / wd) * Math.sin(wd * tSec));
          const opacity = Math.min(1, 0.2 + 0.8 * Math.min(1, tSec / 0.22));
          document.querySelectorAll<HTMLElement>('.aimake-slide').forEach((el, idx) => {
            if (idx === slideIdx) {
              el.style.display = 'flex';
              el.style.opacity = String(opacity);
              el.style.transform = `translateY(${((1 - springVal) * 24).toFixed(2)}px)`;
            } else {
              el.style.display = 'none';
            }
          });
        }
      },
      {
        frame: state.clampedFrame,
        frameRate: fps,
        slideIdx: state.activeSlideIdx,
        localFrame: state.localSlideFrame,
        subtitleText: activeSubtitle,
      }
    );

    await waitForAssetsAndFonts(page, state.activeSlideIdx, 2000);
    await page.screenshot({ path: outPngFile, type: 'png' });

    return {
      outputPath: outPngFile,
      frame: state.clampedFrame,
      timeSec: Number(state.timeSec.toFixed(3)),
      slideIndex: state.activeSlideIdx,
      totalFrames,
      subtitleText: activeSubtitle,
    };
  } finally {
    await browser.close().catch(() => {});
  }
}

export async function exportDeckBundle(
  doc: DeckDocument,
  format: 'png' | 'wechat' | 'pdf' | 'pptx' | 'mp4' | 'html' | 'capcut' | 'cover' | 'storyboard',
  outTarget: string,
  options?: {
    fps?: number;
    secondsPerSlide?: number;
    slideDurationsMs?: number[];
    audioTrackPath?: string;
    bgmTrackPath?: string;
    bgmVolume?: number;
    subtitlesSrtPath?: string;
    subtitleLanguage?: string;
    burnSubtitles?: boolean;
    showSafeZoneGuide?: boolean;
    customTemplatesDir?: string;
    installLocal?: boolean;
    targetApp?: 'capcut' | 'jianying' | 'auto';
    videoEncoder?: 'auto' | VideoEncoderType;
  }
): Promise<string[]> {
  if (format === 'wechat') {
    await fs.mkdir(path.dirname(outTarget), { recursive: true });
    const slideImages = await readDeckSlideImages(doc);
    const inlineHtml = renderWeChatInlineHtml(doc, slideImages);
    await fs.writeFile(outTarget, inlineHtml, 'utf8');
    return [outTarget];
  }
  if (format === 'storyboard') {
    return exportDeckToStoryboardV1(doc, outTarget, {
      secondsPerSlide: options?.secondsPerSlide,
      slideDurationsMs: options?.slideDurationsMs,
    });
  }
  if (format === 'html') {
    await fs.mkdir(path.dirname(outTarget), { recursive: true });
    const { html } = await compileDeckToHtml(doc, {
      standaloneReader: true,
      customTemplatesDir: options?.customTemplatesDir,
    });
    await fs.writeFile(outTarget, html, 'utf8');
    return [outTarget];
  }
  if (format === 'png') {
    return exportDeckToPngs(doc, outTarget, { customTemplatesDir: options?.customTemplatesDir });
  }
  if (format === 'cover') {
    return exportDeckToCoverMatrix(doc, outTarget, {
      showSafeZoneGuide: options?.showSafeZoneGuide,
      customTemplatesDir: options?.customTemplatesDir,
    });
  }
  if (format === 'pdf') {
    return [await exportDeckToPdf(doc, outTarget, { customTemplatesDir: options?.customTemplatesDir })];
  }
  if (format === 'pptx') {
    await fs.mkdir(path.dirname(outTarget), { recursive: true });
    return [await exportDeckToPptx(doc, outTarget)];
  }
  if (format === 'mp4') {
    return [
      await exportDeckToMp4(doc, outTarget, {
        fps: options?.fps,
        secondsPerSlide: options?.secondsPerSlide,
        slideDurationsMs: options?.slideDurationsMs,
        audioTrackPath: options?.audioTrackPath,
        bgmTrackPath: options?.bgmTrackPath,
        bgmVolume: options?.bgmVolume,
        subtitlesSrtPath: options?.subtitlesSrtPath,
        subtitleLanguage: options?.subtitleLanguage,
        burnSubtitles: options?.burnSubtitles,
        showSafeZoneGuide: options?.showSafeZoneGuide,
        customTemplatesDir: options?.customTemplatesDir,
        videoEncoder: options?.videoEncoder,
      }),
    ];
  }
  if (format === 'capcut') {
    const slidesDir = path.join(outTarget, 'slides');
    let slideImages: string[] = [];
    if ((options as any)?.slideImages && Array.isArray((options as any).slideImages)) {
      slideImages = (options as any).slideImages;
    } else {
      try {
        const existing = await fs.readdir(slidesDir);
        const pngs = existing
          .filter((f) => f.endsWith('.png'))
          .sort()
          .map((f) => path.join(slidesDir, f));
        if (pngs.length >= doc.slides.length && pngs.length > 0) {
          slideImages = pngs;
        }
      } catch {
        // ignore
      }
      if (slideImages.length === 0) {
        slideImages = await exportDeckToPngs(doc, slidesDir, {
          customTemplatesDir: options?.customTemplatesDir,
          suppressSpeechCaption: true,
        });
      }
    }
    const res = await buildCapCutDraft(doc, {
      outputDir: outTarget,
      installLocal: options?.installLocal,
      targetApp: options?.targetApp,
      audioTrackPath: options?.audioTrackPath,
      bgmTrackPath: options?.bgmTrackPath,
      bgmVolume: options?.bgmVolume,
      subtitlesSrtPath: options?.subtitlesSrtPath,
      slideDurationsMs: options?.slideDurationsMs,
      slideImages,
      fps: options?.fps,
      localProjectsDir: (options as any)?.localProjectsDir,
    });
    const paths = [res.contentPath, res.metaPath, res.coverPath, ...slideImages];
    if (res.localDraftPath) {
      paths.push(res.localDraftPath);
    }
    return paths;
  }
  throw new Error(`Unsupported format: ${format}`);
}
