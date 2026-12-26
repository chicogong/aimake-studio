import { buildDefaultProductBrand, saveV3Brands } from '../../src/studio/v3-media-hub.js';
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
      await fs.rm(tmpDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }
  },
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

studioTest('v3 preserves nested deck choices and labels all eight layouts', async ({ page, studio }) => {
  const base = studio.url + '/api/v3';
  // New workspaces start without sample products. Register the requested brand explicitly.
  await saveV3Brands(studio.workspace, {
    creator: {name: 'Test', handle: '@creator', defaultLocale: 'zh-CN', socialAccounts: {}},
    products: [buildDefaultProductBrand('aimake-studio')],
    contentSources: [],
    updatedAt: new Date().toISOString(),
  });
  const response = await page.request.post(base + '/create', {
    data: { plan: { title: 'Inspector QA', productId: 'aimake-studio', templateId: 'video-brand-cover', pageCount: 2 } },
  });
  expect(response.ok()).toBeTruthy();
  const { asset, plan } = await response.json();
  expect(plan).toMatchObject({ title: 'Inspector QA', productId: 'aimake-studio', templateId: 'video-brand-cover' });
  const { templates } = await (await page.request.get(base + '/templates')).json();
  expect(templates).toHaveLength(8);
  await page.goto(studio.url + '/v3');
  await page.locator(`.v3-card[data-open-asset="${asset.id}"]`).click();
  await page.locator('[data-inspector-tab="info"]').click();
  await expect(page.locator('#sel-deck-template option')).toHaveText(
    templates.map((t: { nameZh: string }) => t.nameZh)
  );
});

studioTest('v3 captures the selected playback time instead of the default poster', async ({ page, studio }) => {
  const ffmpeg = await resolveWorkingFfmpegBinary();
  const filePath = path.join(studio.workspace, 'seek.webm');
  await execFileAsync(ffmpeg, [
    '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=10:duration=3',
    '-c:v', 'libvpx', '-threads', '1', filePath,
  ]);
  const response = await page.request.post(studio.url + '/api/v3/assets/import', {
    data: { title: 'Frame QA', kind: 'video', filePath },
  });
  expect(response.ok()).toBeTruthy();
  const { asset } = await response.json();
  await page.goto(studio.url + '/v3');
  await page.locator(`.v3-card[data-open-asset="${asset.id}"]`).click();
  const video = page.locator('.v3-stage-video');
  await expect(video).toHaveJSProperty('videoWidth', 160);
  await video.evaluate(async (el: HTMLVideoElement) => {
    el.pause();
    await new Promise<void>(resolve => {
      el.addEventListener('seeked', () => resolve(), { once: true });
      el.currentTime = 1.5;
    });
  });
  const captured = page.waitForResponse(r => r.url().endsWith('/capture-cover'));
  await page.locator('#btn-capture-cover').click();
  const result = await captured;
  expect(result.request().postDataJSON()).toEqual({ timeSec: 1.5 });
  expect(result.ok()).toBeTruthy();
  const { coverPath } = await result.json();
  expect((await fs.stat(coverPath)).size).toBeGreaterThan(0);
  // The response precedes the workspace refresh. Keep the fixture alive until it finishes.
  await expect(page.locator('#toast')).toHaveText('已保存当前帧作为封面');
  await page.close();
});

studioTest('creator keeps article sections, follows canonical links and compares independent windows', async ({ page, studio }) => {
  const api = studio.url + '/api/v3';
  const response = await page.request.post(api + '/works/create-markdown', {
    data: { title: 'A local draft', body: 'Introduction\n\n## Part two\nLast paragraph' },
  });
  expect(response.ok()).toBeTruthy();
  const {workId} = await response.json();
  const platform = 'wechat';
  for (const [window,views,saves] of [['T+24h',800,32],['T+7d',1200,72],['T+30d',1500,80]]) {
    expect((await page.request.post(api + '/metrics', {data:{workId,platform,window,views,saves}})).ok()).toBeTruthy();
  }
  await page.goto(studio.url + '/v3?view=insights');
  await expect(page.locator('.v3-windows')).toContainText('6.0%');
  await page.locator('[data-analyze-work]').click();
  await expect(page).toHaveURL(new RegExp(workId));
  await page.reload();
  await expect(page.locator('.v3-works-stage')).toContainText('Last paragraph');
  for (const width of [1440,1024,680,390]) {
    await page.setViewportSize({width,height:880});
    const field = page.locator('#input-work-forbidden');
    await field.scrollIntoViewIfNeeded();
    await expect(field).toBeInViewport({ratio:0.96});
  }
  await page.locator('#input-work-forbidden').fill('paragraph');
  await page.locator('#btn-recheck-work').click();
  await expect(page.locator('#btn-copy-cua-prompt')).toBeDisabled();
});
