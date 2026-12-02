import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { test, expect } from '@playwright/test';
import { resolveWorkingFfmpegBinary } from '../../src/renderer/exporter-media.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

const execFileAsync = promisify(execFile);

const studioTest = test.extend<{ studio: { url: string; deckPath: string; workspace: string } }>({
  studio: async ({}, use) => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-calm2-e2e-'));
    const wsDir = path.join(tmpDir, 'launch-ws');
    const registryPath = path.join(tmpDir, 'recent.json');
    const cliPath = path.resolve(process.cwd(), 'dist', 'cli.js');

    await initWorkspace(wsDir, {
      name: '2026 新品发布工作区',
      scenario: 'product-launch',
      locale: 'zh-CN',
      cliPath,
      registryPath,
      registerRecent: true,
    });

    const deckPath = path.join(wsDir, 'decks', 'story.deck.md');
    await fs.copyFile(
      path.resolve(process.cwd(), 'examples/zh-creator-flywheel.deck.md'),
      deckPath
    );

    const studio = await startStudioServer({
      deckPath,
      workspaceDir: wsDir,
      vaultDir: path.join(wsDir, 'wiki'),
      exportBaseDir: path.join(wsDir, 'exports'),
      registryPath,
    });
    try {
      await use({ url: studio.url, deckPath, workspace: wsDir });
    } finally {
      await studio.close();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  },
});

studioTest('workspace skills, source intake and a one-click remix preserve the manuscript', async ({ page, studio }) => {
  const { deckPath } = studio;
  await page.goto(studio.url);
  await expect(page.locator('#workspace-name-label')).toContainText('2026 新品发布工作区');
  await page.getByRole('button', { name: '插件', exact: true }).click();
  await expect(page.locator('#drawer-plugins')).toBeVisible();
  await expect(page.locator('#skills-inspector-list details')).toHaveCount(7);
  const installedSkills = await fs.readdir(path.join(studio.workspace, '.agents', 'skills'), { withFileTypes: true });
  expect(installedSkills).toHaveLength(7);
  for (const skill of installedSkills) {
    expect(skill.isDirectory()).toBe(true);
    expect((await fs.lstat(path.join(studio.workspace, '.agents', 'skills', skill.name, 'SKILL.md'))).isFile()).toBe(true);
  }
  await page.locator('#skills-inspector-list summary').first().click();
  await expect(page.locator('#skills-inspector-list details[open] code')).toContainText('SKILL.md');
  await page.keyboard.press('Escape');

  await page.locator('[data-loop-step="intake"]').click();
  await expect(page.locator('#drawer-polish')).toHaveClass(/open/);
  const intakeRes = await page.request.post(`${studio.url}/api/workspace/source/ingest`, {
    data: {
      title: '新品发布会实录',
      content: '纯本地端到端闭环工作区，7 大预设 Skill 零全局污染。',
    },
  });
  expect(intakeRes.ok()).toBeTruthy();

  await page.locator('#btn-open-gallery').click();
  await expect(page.locator('#drawer-gallery')).toHaveClass(/open/);

  const installRes = await page.request.post(`${studio.url}/api/market/install`, {
    data: { itemId: 'pack-solopreneur-cn@1.0.0' },
  });
  expect(installRes.ok()).toBeTruthy();
  const installJson = await installRes.json();
  expect(installJson.installedRecords.length).toBeGreaterThanOrEqual(5);

  const remixBtn = page.locator('[data-remix-template="xhs-warm-magazine"]').first();
  await expect(remixBtn).toBeVisible();
  await remixBtn.click();
  await expect(page.locator('#toast')).toContainText('xhs-warm-magazine');

  const remixedRaw = await fs.readFile(deckPath, 'utf8');
  expect(remixedRaw).toContain('template: xhs-warm-magazine');
  expect(remixedRaw).toContain('为什么纯本地 LLM Wiki'); // User content preserved!
  const spoofedRes = await page.request.get(`${studio.url}/api/state`, {
    headers: { Host: 'evil.example.com' },
  });
  expect(spoofedRes.status()).toBe(400);
});

studioTest('the AI launcher opens terminal preferences and prepares the selected host command', async ({ page, studio }) => {
  await page.goto(studio.url);
  await page.locator('#btn-open-ai').click();
  await expect(page.locator('#popover-ai')).toHaveClass(/open/);
  const workspace = await page.request.get(studio.url + '/api/workspace').then(response => response.json());
  await expect(page.locator('#ai-recipe option')).toHaveCount(workspace.recipes.length + 3);
  await expect(page.locator('#ai-recipe')).toContainText('自由创作');
  await expect(page.locator('#ai-recipe option[value="workspace-wiki"]')).toHaveText('整理知识库');
  await expect(page.locator('#ai-host option')).toHaveCount(7);
  await page.locator('#ai-recipe').selectOption('xhs-viral');
  await expect(page.locator('#ai-recipe')).toHaveValue('xhs-viral');
  await page.locator('#btn-launcher-settings').click();
  await page.locator('#studio-settings').getByRole('button', { name: '创作工具', exact: true }).click();
  await expect(page.locator('#terminal-picker-strip .term-pill')).toHaveCount(7);
  await page.locator('[data-pick-terminal="ghostty"]').click();
  await expect(page.locator('[data-pick-terminal="ghostty"]')).toHaveClass(/active/);

  const dryLaunch = await page.request.post(`${studio.url}/api/workspace/agents/launch`, {
    data: { host: 'opencode', terminal: 'ghostty', recipeId: 'xhs-viral', dryRun: true },
  });
  expect(dryLaunch.ok()).toBeTruthy();
  const dryLaunchJson = await dryLaunch.json();
  expect(dryLaunchJson.command).toContain('opencode');
  expect(dryLaunchJson.terminalUsed).toBe('ghostty');
  await page.keyboard.press('Escape');
  await expect(page.locator('#studio-settings')).toBeHidden();
});

studioTest('creators add a page, copy a current technology sample and switch appearance', async ({ page, studio }) => {
  await page.goto(studio.url);
  await page.locator('#btn-new-deck').click();
  await expect(page.locator('#modal-new-deck')).toHaveClass(/open/);
  await page.locator('#new-deck-title').fill('2026 交互体验实测作品');
  await page.locator('[data-new-tpl="apple-bento-launch"]').click();
  await page.locator('#btn-confirm-new-deck').click();
  await expect(page.locator('#toast')).toContainText('2026 交互体验实测作品');

  const initialPills = await page.locator('#slide-pills .slide-pill').count();
  await page.locator('#btn-add-slide').click();
  await expect(page.locator('#slide-pills .slide-pill')).toHaveCount(initialPills + 1);

  await page.locator('#btn-open-samples').click();
  await expect(page.locator('#drawer-gallery')).toHaveClass(/open/);
  const samples = await page.request.get(studio.url + '/api/samples').then((res) => res.json());
  await expect(page.locator('#gallery-samples-grid article')).toHaveCount(samples.items.length);
  if (samples.items.length) {
    await page.locator('#gallery-samples-grid [data-sample-mode="import"]').first().click();
    await expect(page.locator('#toast')).toContainText('已将「' + samples.items[0].title + '」复制到工作区');
  } else {
    await expect(page.locator('#gallery-samples-grid')).toContainText('近 30 天暂无已核验的新闻样稿');
    await page.keyboard.press('Escape');
  }

  await page.locator('#btn-open-cmdk').click();
  await expect(page.locator('#modal-cmdk')).toHaveClass(/open/);
  await page.locator('#cmdk-input').fill('浅色');
  await page.locator('#cmdk-list .cmdk-item').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

studioTest('delivery uses the system voice to export playable speech with downloadable captions', async ({ page, request, studio }) => {
  await fs.writeFile(studio.deckPath, [
    '---', 'title: 语音验收', 'locale: zh-CN', '---', '# 第一页', '::: speech', '今天可以听见中文。', ':::',
    '---', '# 第二页', '::: speech', '第二页说的是另一句话。每趟回家半小时，刚好一千趟。', ':::',
  ].join('\n'));
  await page.goto(studio.url);
  await page.locator('#btn-open-export').click();
  const voice = await request.get(studio.url + '/api/export/doctor').then(res => res.json()).then(result => result.systemVoice);
  const wavButton = page.locator('#btn-export-wav');
  if (!voice.ready) {
    await expect(wavButton).toBeDisabled();
    await expect(page.locator('#system-voice-status')).toHaveText(voice.hint);
    return;
  }
  await expect(page.locator('#system-voice-status')).toContainText(voice.voice);
  const responsePromise = page.waitForResponse(res => res.url().endsWith('/api/export') && res.request().method() === 'POST');
  await wavButton.click();
  const response = await responsePromise;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON().narrate).toBe('system');
  const result = await response.json();
  const preview = page.locator('#export-preview-stage');
  await expect(preview.locator('audio')).toHaveAttribute('src', result.audioUrl);
  await expect(preview.getByRole('link', { name: '下载字幕 SRT' })).toHaveAttribute('href', result.srtUrl + '&download=1');
  const [audio, captions, media] = await Promise.all([
    request.get(studio.url + result.audioUrl).then(res => res.body()),
    request.get(studio.url + result.srtUrl).then(res => res.text()),
    request.get(studio.url + '/api/media').then(res => res.json()),
  ]);
  expect(audio.toString('ascii', 0, 4)).toBe('RIFF');
  expect(result.voice).toMatchObject({ kind: 'system-voice', voice: voice.voice, locale: 'zh-CN' });
  expect(media.items.filter((item: { format: string }) => item.format === 'wav')).toHaveLength(1);
  expect(result.totalDurationMs).toBeGreaterThan(500);
  expect(captions).toContain('今天可以听见中文');
  expect(captions).toContain('第二页说的是另一句话');
  const videoResponse = page.waitForResponse(res => res.url().endsWith('/api/export') && res.request().method() === 'POST');
  await page.locator('#btn-export-mp4-narrated').click();
  const video = await videoResponse;
  expect(video.ok()).toBe(true);
  expect(video.request().postDataJSON().narrate).toBe('system');
  const take = await video.json();
  await expect(preview.locator('video')).toHaveAttribute('src', take.fileUrl);
  await expect(preview.getByRole('link', { name: '下载配音 WAV' })).toHaveAttribute('href', take.audioUrl + '&download=1');
  await expect(preview.getByRole('link', { name: '下载字幕 SRT' })).toHaveAttribute('href', take.srtUrl + '&download=1');
  expect(take.audioPath).not.toBe(result.audioPath);
  const { stdout: embedded } = await execFileAsync(await resolveWorkingFfmpegBinary(), [
    '-v', 'error', '-i', take.mp4Path, '-map', '0:s:0', '-f', 'srt', '-',
  ]);
  const sidecar = await fs.readFile(take.srtPath, 'utf8');
  expect(embedded.trim().replace(/\r\n/g, '\n')).toBe(sidecar.trim().replace(/\r\n/g, '\n'));
});

studioTest('narrated MP4 preserves each slide through its speech cue and serves HTTP byte ranges', async ({ request, studio }, testInfo) => {
  // Long slide timing in the draft makes an encoder that ignores speech cues stay on page one.
  await fs.copyFile(path.resolve('examples/news-cygnus-xl/assets/launch.jpg'), path.join(path.dirname(studio.deckPath), 'launch.jpg'));
  const markdown = [
    '---', 'title: 轨道观测', 'template: xhs-warm-magazine', 'aspect: "3:4"', 'secondsPerSlide: 90', '---',
    '<!-- scene: start | layout: cover | image-placement: background -->', '# 日照面', '![发射现场，摄影 NASA](./launch.jpg)', '::: speech', '镜头指向光照区。', ':::',
    '---', '<!-- scene: finish | layout: metrics -->', '# 地影面', '```metric', '- 采样读数: 88', '- 参考温度: 12', '```',
    '::: speech', '镜头进入地影。' + '记录暗面的变化。'.repeat(12), ':::', '',
  ].join('\n');
  await fs.writeFile(studio.deckPath, markdown);
  const exported = await test.step('synthesize both narration cues and encode the actual MP4', async () => {
    const response = await request.post(studio.url + '/api/export', {
      data: { workspaceDir: studio.workspace, deckRel: 'decks/story.deck.md', format: 'mp4', narrate: 'offline-fixture', fps: 6 },
    });
    expect(response.ok()).toBeTruthy();
    return response.json();
  });
  expect(exported.narrated).toBe(true);
  expect(await fs.readFile(exported.srtPath, 'utf8')).toContain('镜头进入地影。');
  const list = await request.get(studio.url + '/api/media').then(res => res.json());
  const item = list.items.find((file: { rel: string }) => file.rel.endsWith('.mp4'));
  expect(item.rel).toBe(path.basename(exported.mp4Path));
  const range = await request.get(studio.url + exported.fileUrl, { headers: { Range: 'bytes=0-31' } });
  expect(range.status()).toBe(206);
  expect(range.headers()['accept-ranges']).toBe('bytes');
  expect(range.headers()['content-range']).toBe('bytes 0-31/' + (await fs.stat(exported.mp4Path)).size);
  expect((await range.body()).subarray(4, 8).toString()).toBe('ftyp');

  await test.step('decode picture, narration and subtitle tracks and compare the settled pictures', async () => {
    const ffmpeg = await resolveWorkingFfmpegBinary();
    const { stderr } = await execFileAsync(ffmpeg, ['-hide_banner', '-i', exported.mp4Path,
      '-map', '0:v:0', '-map', '0:a:0', '-frames:v', '1', '-f', 'null', '-']);
    expect(stderr).toMatch(/Video: h264/);
    expect(stderr).toMatch(/Audio: aac/);
    expect(stderr).toMatch(/Subtitle: mov_text/);
    const [firstCue, secondCue] = exported.slideDurationsMs;
    expect(firstCue).toBeGreaterThan(0);
    expect(secondCue).toBeGreaterThan(firstCue);
    // Never reaching the draft's 90-second boundary must still give two different pictures.
    const readPicture = async (ms: number) => (await execFileAsync(ffmpeg, [
      '-v', 'error', '-ss', String(ms / 1000), '-i', exported.mp4Path, '-frames:v', '1',
      '-vf', 'scale=64:64', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
    ], { encoding: 'buffer' })).stdout;
    const first = await readPicture(firstCue / 2);
    const second = await readPicture(firstCue + secondCue / 2);
    expect(first.length).toBe(64 * 64 * 3);
    expect(second.length).toBe(first.length);
    const meanChannelDifference = first.reduce((total, channel, index) =>
      total + Math.abs(channel - second[index]), 0) / first.length;
    expect(meanChannelDifference).toBeGreaterThan(2);
    await testInfo.attach('narrated-media', { contentType: 'application/json', body: JSON.stringify({
      bytes: (await fs.stat(exported.mp4Path)).size, slideDurationsMs: exported.slideDurationsMs,
      meanChannelDifference,
    }) });
  });
});

test('Native macOS Aimake.app binary E2E: codesign verification, system-synced appearance, WKWebView load, NSStatusBar tray, aimake:// deep link & Retina snapshot', async () => {
  test.setTimeout(180_000);
  if (process.platform !== 'darwin') {
    test.skip();
    return;
  }

  const builtApp = path.resolve(process.cwd(), 'dist-desktop', 'Aimake.app');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-native-app-e2e-'));
  const appDir = path.join(tmpDir, 'Aimake.app');
  const appBin = path.join(appDir, 'Contents', 'MacOS', 'Aimake');
  const cliPath = path.join(appDir, 'Contents', 'Resources', 'dist', 'cli.js');
  const deckPath = path.join(tmpDir, 'native.deck.md');
  const reportPath = path.join(tmpDir, 'native-report.json');
  const launchEnv = {
    ...process.env,
    NODE_BINARY: process.execPath,
    AIMAKE_REGISTRY_PATH: path.join(tmpDir, 'recent.json'),
  };

  try {
    // Copy outside the checkout so resolution cannot fall back to its node_modules.
    await fs.cp(builtApp, appDir, { recursive: true, verbatimSymlinks: true });
    await execFileAsync('/usr/bin/codesign', ['--verify', '--deep', '--strict', appDir]);
    await execFileAsync('/usr/bin/plutil', ['-lint', path.join(appDir, 'Contents', 'Info.plist')]);
    await fs.copyFile(path.resolve(process.cwd(), 'examples/zh-creator-flywheel.deck.md'), deckPath);

    try {
      await execFileAsync(appBin, ['--deck', deckPath, '--workspace', tmpDir, '--self-test-json', reportPath],
        { timeout: 95_000, env: launchEnv });
    } catch (error) {
      const report = await fs.readFile(reportPath, 'utf8').catch(() => '');
      if (report) {
        await test.info().attach('Native self-test report', { body: report, contentType: 'application/json' });
        throw new Error('Native self-test failed: ' + report, { cause: error });
      }
      throw error;
    }

    const report = JSON.parse(await fs.readFile(reportPath, 'utf8'));
    expect(report.ok).toBe(true);
    expect(report.desktopShell).toBe('appkit-wkwebview');
    expect(report.hasStatusItem).toBe(true);
    expect(report.hasUpdateMenu).toBe(true);
    expect(report.hasRetinaStatusIcon).toBe(true);
    expect(report.menuCount).toBeGreaterThanOrEqual(4);
    expect(report.nativeBridgeVerified).toBe(true);
    expect(report.deepLinkTested).toBe(true);
    expect(report.canvasReady).toBe(true);
    expect(report.settingsVisible).toBe(true);
    expect(report.snapshotBytes).toBeGreaterThan(10_000);

    const exportDir = path.join(tmpDir, 'exports');
    await execFileAsync(
      process.execPath,
      [cliPath, 'render', deckPath, '-f', 'png', '-o', exportDir],
      { timeout: 30_000, cwd: tmpDir }
    );
    const firstImage = await fs.readFile(path.join(exportDir, 'slide-01.png'));
    expect(firstImage.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

    // A copied release with a missing CLI must fail even beside a working checkout.
    const failureReportPath = path.join(tmpDir, 'native-failure.json');
    const checkFailedLaunch = async (reason: string) => {
      await expect(execFileAsync(
        appBin,
        ['--deck', deckPath, '--workspace', tmpDir, '--self-test-json', failureReportPath],
        { timeout: 25_000, env: launchEnv }
      )).rejects.toMatchObject({ code: 1 });

      const failureReport = JSON.parse(await fs.readFile(failureReportPath, 'utf8'));
      expect(failureReport).toMatchObject({ ok: false, error: expect.stringMatching(reason) });
      expect(failureReport.error).not.toContain(tmpDir);
    };
    await fs.rm(cliPath);
    await checkFailedLaunch('^bundle-incomplete:');
    await fs.writeFile(cliPath, "import 'aimake-installer-missing-test-package';", 'utf8');
    await checkFailedLaunch('^runtime-incomplete:');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
