import { test, expect } from '@playwright/test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { resolveWorkingFfmpegBinary } from '../../src/renderer/exporter-media.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

test('imports a video and its captions in a blank studio and previews the rough cut', async ({ page }) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-video-intake-'));
  const workspace = path.join(root, 'workspace');
  const registryPath = path.join(root, 'recent.json');
  await initWorkspace(workspace, { starter: 'blank', name: '剪辑台', registryPath, registerRecent: false });
  const studio = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
  const originalModel = process.env.AIMAKE_WHISPER_MODEL;
  process.env.AIMAKE_WHISPER_MODEL = path.join(root, 'absent-model.bin');
  try {
    const source = path.join(root, '访谈.mp4');
    const ffmpeg = await resolveWorkingFfmpegBinary();
    await promisify(execFile)(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=s=160x120:r=12:d=6',
      '-f', 'lavfi', '-i', 'sine=frequency=400:duration=6', '-c:v', 'libx264', '-c:a', 'aac', '-y', source]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(studio.url);
    await page.locator('#btn-empty-intake').click();
    await page.locator('.video-intake > summary').click();
    await page.locator('#video-source-file').setInputFiles(source);
    let uploads = 0;
    page.on('request', req => { if (req.url().includes('/api/video/upload?')) uploads++; });
    await page.getByRole('button', { name: '生成粗剪' }).click();
    await expect(page.locator('#video-cut-status')).toContainText(/SRT\/VTT.*原片已保留，可在此选择字幕后重试/);
    await expect(page.locator('#video-source-file')).toHaveValue(/访谈[.]mp4$/);
    expect(uploads).toBe(1);
    await page.locator('#video-subtitle-file').setInputFiles({ name: '旁白.srt', mimeType: 'text/plain',
      buffer: Buffer.from('1\n00:00:00,500 --> 00:00:01,500\n第一句话。\n\n2\n00:00:04,000 --> 00:00:05,000\n第二句话。\n') });
    await page.getByRole('button', { name: '生成粗剪' }).click();
    await expect(page.locator('#video-cut-status')).toContainText('共 2 段', { timeout: 25000 });
    const player = page.locator('#video-cut-player');
    await expect(player).toBeVisible();
    await expect.poll(() => player.evaluate((el: HTMLVideoElement) => Number.isFinite(el.duration) && el.duration < 6)).toBe(true);
    for (const id of ['video-cut-download', 'video-cut-captions', 'video-cut-transcript', 'video-cut-edit-list']) {
      const href = await page.locator('#' + id).getAttribute('href');
      const response = await page.request.get(studio.url + href);
      expect(response.ok()).toBe(true);
      expect(response.headers()['content-disposition']).toContain('attachment');
    }
    await page.reload();
    await page.getByRole('button', {name: '切换工作区栏'}).click();
    const savedList = page.locator('#export-list [data-media-format="edit-list"]');
    await expect(savedList).toBeVisible();
    await page.locator('#export-list [data-media-format="mp4"]').click();
    await expect(page.getByRole('link', { name: '可编辑剪辑表' })).toBeVisible();
    const original = await fs.readFile(source);
    const folders = await fs.readdir(path.join(workspace, 'raw/video'));
    expect(folders).toHaveLength(1);
    expect(uploads).toBe(1);
    expect(await fs.readFile(path.join(workspace, 'raw/video', folders[0]!, '访谈.mp4'))).toEqual(original);
    await page.reload();
    await page.locator('#btn-empty-intake').click();
    await page.locator('.video-intake > summary').click();
    await expect(page.locator('#video-existing-source')).toContainText('访谈.mp4');
    await page.locator('#video-existing-source').selectOption({ index: 1 });
    const language = page.getByLabel('无字幕时的语音识别语言');
    await expect(language).toHaveValue('auto');
    await language.selectOption('en');
    await page.locator('#video-subtitle-file').setInputFiles({ name: '新版.srt', mimeType: 'text/plain',
      buffer: Buffer.from('1\n00:00:01,000 --> 00:00:02,000\n新版。\n') });
    const processing = page.waitForRequest(req => req.url().endsWith('/api/video/rough-cut') && req.method() === 'POST');
    await page.getByRole('button', { name: '生成粗剪' }).click();
    const payload = (await processing).postDataJSON();
    expect(payload.sourceRel).toMatch(/^raw\/video\/upload-/);
    expect(payload.language).toBe('en');
    await expect(page.locator('#video-cut-status')).toContainText('共 1 段');
    expect(await fs.readdir(path.join(workspace, 'raw/video'))).toEqual(folders);

  } finally {
    if (originalModel === undefined) delete process.env.AIMAKE_WHISPER_MODEL;
    else process.env.AIMAKE_WHISPER_MODEL = originalModel;
    await studio.close();
    await fs.rm(root, { recursive: true, force: true });
  }
});
