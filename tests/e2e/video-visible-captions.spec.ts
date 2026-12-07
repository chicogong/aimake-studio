import { expect, test, type Locator } from '@playwright/test';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { resolveWorkingFfmpegBinary } from '../../src/renderer/exporter-media.js';
import { startStudioServer } from '../../src/studio/studio-server.js';
import { initWorkspace } from '../../src/workspace/index.js';

function trackState(player: Locator) {
  return player.evaluate((el: HTMLVideoElement) => ({
    time: el.currentTime,
    tracks: Array.from(el.textTracks, track => ({
      label: track.label, mode: track.mode, kind: track.kind,
      active: Array.from(track.activeCues || [], cue => (cue as VTTCue).text),
    })),
  }));
}

async function expectCaption(player: Locator, time: number, text: string | null) {
  await player.scrollIntoViewIfNeeded();
  await expect.poll(() => player.evaluate((el: HTMLVideoElement) => ({media:el.readyState >= 1, track:el.querySelector('track')?.readyState, error:el.error?.message}))).toEqual({media:true,track:2,error:undefined});
  await player.evaluate((el: HTMLVideoElement, position) => { el.pause(); el.currentTime = position; }, time);
  await expect.poll(() => player.evaluate((el: HTMLVideoElement) => !el.seeking && el.readyState >= 2)).toBe(true);
  await expect.poll(async () => {
    const current = await trackState(player);
    return current.tracks.filter(track => track.mode === 'showing').map(track => track.active);
  }).toEqual([text ? [text] : []]);
}

test('displays one set of correctly timed subtitles on rough cuts, revisions, originals and reopened outputs', async ({ page, browser }, info) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-visible-captions-'));
  const workspace = path.join(root, 'workspace'), registryPath = path.join(root, 'registry.json');
  await initWorkspace(workspace, { name: '字幕预览', starter:'blank', registryPath, registerRecent:false });
  const studio = await startStudioServer({ workspaceDir:workspace, deckPath:workspace, registryPath });
  const observed: Record<string, unknown> = { browser: browser.browserType().name(), version: browser.version() };
  try {
    const video = path.join(root, '校准.mp4');
    await promisify(execFile)(await resolveWorkingFfmpegBinary(), ['-v','error','-f','lavfi','-i',
      'color=c=0x235583:s=640x360:r=25:d=8', '-c:v','libx264','-pix_fmt','yuv420p',video]);
    await page.setViewportSize({width:1280,height:860});
    await page.goto(studio.url);
    await page.getByRole('button',{name:'添加文字、链接或视频'}).click();
    await page.locator('.video-intake > summary').click();
    await page.locator('#video-source-file').setInputFiles(video);
    await page.locator('#video-subtitle-file').setInputFiles({ name:'校准.srt', mimeType:'text/plain',
      buffer:Buffer.from('1\n00:00:01,500 --> 00:00:03,000\nFirst cut.\n\n2\n00:00:05,000 --> 00:00:06,500\nSecond cut.\n') });
    const firstRequest = page.waitForResponse(r => r.url().endsWith('/api/video/rough-cut') && r.request().method() === 'POST');
    await page.getByRole('button',{name:'生成粗剪'}).click();
    const first = await (await firstRequest).json();
    const intake = page.locator('#video-cut-results'), initialPlayer = intake.locator('video');
    await expectCaption(initialPlayer, 0.9, 'First cut.');
    observed.roughCut = await trackState(initialPlayer);
    await expect(intake.getByRole('checkbox',{name:'显示字幕'})).toBeChecked();
    await expectCaption(initialPlayer, 0.05, null);
    await intake.getByRole('button',{name:'编辑字幕与片段'}).click();

    const editor = page.locator('#drawer-video-editor'), player = editor.locator('video');
    await expectCaption(player, 0.9, 'First cut.');
    await editor.getByLabel('字幕2文字').fill('Second after edit.');
    await editor.getByRole('button',{name:'上移片段2'}).click();
    const saveRequest = page.waitForResponse(r => r.url().endsWith('/api/video/edit-project') && r.request().method() === 'POST');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    const saved = await (await saveRequest).json();
    await expect(editor.locator('#video-editor-source')).toContainText(saved.project.slice(-6));
    await expectCaption(player, 0.9, 'Second after edit.');
    await player.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    await player.screenshot({path:info.outputPath('saved-captions-on.png')});
    observed.saved = await trackState(player);
    const control = editor.getByRole('checkbox',{name:'显示字幕'});
    await control.uncheck();
    await expect.poll(async () => (await trackState(player)).tracks.filter(track => track.mode === 'showing')).toHaveLength(0);
    await page.mouse.move(0,0);
    await player.screenshot({path:info.outputPath('saved-captions-off.png')});
    await control.check();
    await expectCaption(player, 0.9, 'Second after edit.');
    // Browser fullscreen controls change the native TextTrack mode directly.
    await player.evaluate((el: HTMLVideoElement) => { el.querySelector('track')!.track.mode = 'disabled'; });
    await expect(control).not.toBeChecked();
    await player.evaluate((el: HTMLVideoElement) => { el.querySelector('track')!.track.mode = 'showing'; });
    await expect(control).toBeChecked();
    await editor.getByRole('button',{name:'播放原片字幕2'}).click();
    await expect(editor.locator('#video-editor-mode')).toContainText('原片');
    await expect.poll(async () => (await trackState(player)).time).toBeGreaterThanOrEqual(5);
    await expectCaption(player, 5.6, 'Second after edit.');
    observed.source = await trackState(player);
    await expectCaption(player, 0.9, null);
    await editor.getByRole('button',{name:'回到成片'}).click();
    await expectCaption(player, 0.9, 'Second after edit.');
    await editor.getByRole('button',{name:'返回成片'}).click();
    const exported = page.locator('#export-preview-stage');
    await expectCaption(exported.locator('video'), 0.9, 'Second after edit.');
    await page.reload();
    if (!(await page.locator('#export-list').isVisible())) await page.getByRole('button',{name:'切换工作区栏'}).click();
    await page.route(url => url.searchParams.get('track') === 'vtt' && url.searchParams.get('rel') === 'video-cuts/'+first.project+'/rough-cut.srt',
      route => route.fulfill({status:503,body:'暂时不可用'}), {times:1});
    await page.locator('#export-list [data-preview-media="video-cuts/'+first.project+'/rough-cut.mp4"]').click();
    await expect(exported.getByRole('status')).toContainText('字幕加载失败');
    const retry = exported.getByRole('checkbox',{name:'显示字幕'});
    await retry.uncheck();
    await retry.check();
    await expectCaption(exported.locator('video'), 0.9, 'First cut.');
    await expect(exported.locator('[data-caption-status]')).toBeHidden();
    observed.reopenedOriginal = await trackState(exported.locator('video'));
    await page.locator('#export-list [data-preview-media="video-cuts/'+saved.project+'/rough-cut.mp4"]').click();
    await expectCaption(exported.locator('video'), 0.9, 'Second after edit.');
    observed.reopenedRevision = await trackState(exported.locator('video'));
    await fs.writeFile(info.outputPath('observed-tracks.json'),JSON.stringify(observed,null,2));
  } finally {
    await studio.close();
    await fs.rm(root,{recursive:true,force:true});
  }
});

test('distinguishes imported originals whose name, displayed timestamp and size are identical', async ({ page }, info) => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-source-labels-'));
  const workspace = path.join(root,'workspace'), registryPath = path.join(root,'registry.json');
  await initWorkspace(workspace,{name:'同名原片',starter:'blank',registryPath,registerRecent:false});
  const studio = await startStudioServer({workspaceDir:workspace,deckPath:workspace,registryPath});
  try {
    const uploaded: string[] = [], videos: Buffer[] = [];
    const ffmpeg = await resolveWorkingFfmpegBinary();
    for (const color of ['blue','red']) {
      const file = path.join(root,color+'.mp4');
      await promisify(execFile)(ffmpeg,['-v','error','-f','lavfi','-i',
        'color=c='+color+':s=160x120:d=1','-c:v','libx264',file]);
      videos.push(await fs.readFile(file));
    }
    const length = Math.max(...videos.map(video => video.length)) + 8;
    for (const video of videos) {
      // A valid MP4 free box makes the input sizes exactly equal without changing the pictures.
      const padding = Buffer.alloc(length - video.length);
      padding.writeUInt32BE(padding.length);
      padding.write('free',4);
      const response = await page.request.post(studio.url+'/api/video/upload?'+new URLSearchParams({workspace,filename:'现场.mp4'}),{data:Buffer.concat([video,padding])});
      expect(response.ok()).toBeTruthy();
      const { sourceRel } = await response.json();
      await fs.utimes(path.join(workspace,sourceRel),1700000000,1700000000);
      uploaded.push(sourceRel);
    }
    await page.goto(studio.url);
    await page.getByRole('button',{name:'添加文字、链接或视频'}).click();
    await page.locator('.video-intake > summary').click();
    const select = page.getByRole('combobox',{name:'工作区已导入原片'});
    await expect(select.locator('option')).toHaveCount(3);
    const options = await select.locator('option').evaluateAll(options => options.slice(1).map(option => ({value:(option as HTMLOptionElement).value,label:option.textContent!})));
    expect(options[0].label.split(' · ').slice(1)).toEqual(options[1].label.split(' · ').slice(1));
    expect(options[0].label).not.toBe(options[1].label);
    expect(new Set(options.map(x => x.value))).toEqual(new Set(uploaded));
    const player = page.getByLabel('所选原片');
    const summary = page.locator('#video-existing-preview > summary');
    for (const [index, choice] of options.entries()) {
      await select.selectOption({label:choice.label});
      await expect(select).toHaveValue(choice.value);
      if (index === 0) await summary.click();
      const expectedColor = choice.value === uploaded[0] ? 'blue' : 'red';
      await expect.poll(() => player.evaluate((el: HTMLVideoElement) => el.readyState >= 1 && new URL(el.currentSrc).searchParams.get('rel'))).toBe(choice.value);
      await player.evaluate((el: HTMLVideoElement) => { el.currentTime=0.4; });
      await expect.poll(() => player.evaluate((el: HTMLVideoElement) => {
        if (el.seeking || el.readyState < 2) return null;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(el,0,0,1,1);
        const [r,,b] = ctx.getImageData(0,0,1,1).data;
        return r > 200 && b < 32 ? 'red' : b > 200 && r < 32 ? 'blue' : null;
      })).toBe(expectedColor);
      await page.locator('#video-existing-field').screenshot({path:info.outputPath('selected-'+expectedColor+'.png')});
      const url = await player.getAttribute('src');
      const range = await page.request.get(studio.url + url,{headers:{Range:'bytes=0-15'}});
      expect(range.status()).toBe(206);
      expect((await range.body()).length).toBe(16);
      expect(range.headers()['content-type']).toBe('video/mp4');
    }
    await select.selectOption('');
    await expect(summary).toBeHidden();
    await expect(player).not.toHaveAttribute('src', /.+/);
    await fs.mkdir(info.outputDir,{recursive:true});
    await fs.writeFile(info.outputPath('source-options.json'),JSON.stringify({sourceBytes:length,options},null,2));
  } finally {
    await studio.close();
    await fs.rm(root,{recursive:true,force:true});
  }
});
