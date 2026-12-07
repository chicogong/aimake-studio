import { test, expect } from '@playwright/test';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { initWorkspace } from '../../src/workspace/index.js';
import { resolveWorkingFfmpegBinary } from '../../src/renderer/exporter-media.js';
import { startStudioServer } from '../../src/studio/studio-server.js';

const execFileAsync = promisify(execFile);

test('opens a rough cut in Studio, recovers edits and exports a distinct version with retimed subtitles and no audio', async ({ page }, testInfo) => {
  test.setTimeout(60000);
  const root = await fs.mkdtemp(path.join(process.platform === 'darwin' ? '/tmp' : os.tmpdir(), 'aimake-cut-editor-'));
  const workspace = path.join(root, 'workspace');
  const other = path.join(root, 'other');
  const registryPath = path.join(root, 'recent.json');
  await initWorkspace(workspace, { name: '媒体工作室', starter: 'blank', registryPath });
  await initWorkspace(other, { name: '第二间工作室', starter: 'blank', registryPath });
  let studio = await startStudioServer({ workspaceDir: workspace, deckPath: workspace, registryPath });
  try {
    const ffmpeg = await resolveWorkingFfmpegBinary();
    const source = path.join(root, '访谈.mp4');
    await execFileAsync(ffmpeg, ['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=s=160x120:r=25:d=7',
      '-f','lavfi','-i','sine=frequency=450:duration=7','-c:v','libx264','-c:a','aac',source]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(studio.url);
    await page.getByRole('button', { name:'添加文字、链接或视频' }).click();
    await page.locator('.video-intake > summary').click();
    await page.locator('#video-source-file').setInputFiles(source);
    await page.locator('#video-subtitle-file').setInputFiles({ name: '原片.srt', mimeType:'text/plain',
      buffer: Buffer.from('1\n00:00:00,400 --> 00:00:01,500\n第一句。\n\n2\n00:00:04,000 --> 00:00:05,300\n第二句。\n') });
    const created = page.waitForResponse(r => r.url().endsWith('/api/video/rough-cut') && r.request().method() === 'POST');
    await page.getByRole('button', { name:'生成粗剪' }).click();
    const original = await (await created).json();
    await page.getByRole('button', { name:'编辑字幕与片段' }).click();
    const editor = page.locator('#drawer-video-editor');
    const field = editor.getByLabel('字幕2文字');
    await expect(field).toHaveValue('第二句。');
    await editor.getByRole('button',{name:'播放原片字幕2'}).click();
    const sourcePlayer = editor.getByLabel('原片 · 字幕2');
    await expect.poll(() => sourcePlayer.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThanOrEqual(4);
    await expect.poll(() => sourcePlayer.evaluate((el: HTMLVideoElement) => el.paused && Math.abs(el.currentTime - 5.3) < 0.09)).toBe(true);
    await editor.getByRole('button',{name:'回到成片'}).click();
    await expect(editor.getByLabel('已保存的成片')).toBeVisible();
    await field.fill('校对后的第二句。');
    await editor.getByRole('button',{name:'上移片段2'}).click();
    await editor.getByLabel('片段1开始秒').fill('3.7');
    await editor.getByLabel('字幕2开始秒').fill('4.1');
    await editor.getByRole('combobox',{name:'成片音轨'}).selectOption('muted');
    await expect(editor.locator('#video-edit-draft-status')).toContainText('草稿已保存在工作区');
    await editor.getByRole('button',{name:'恢复本版'}).click();
    await expect(field).toHaveValue('第二句。');
    await editor.getByRole('button',{name:'撤销修改'}).click();
    await expect(field).toHaveValue('校对后的第二句。');
    await expect(editor.locator('#video-edit-draft-status')).toContainText('草稿已保存在工作区');
    await page.getByRole('button',{name:'打开更多工作区'}).click();
    await page.locator('#recent-workspace-list [data-switch-workspace]').filter({hasText:'第二间工作室'}).click();
    await expect(page.locator('#workspace-tabs-list [aria-selected=true]')).toHaveText('第二间工作室');
    await expect(editor).toBeHidden();
    await page.getByRole('button',{name:'打开更多工作区'}).click();
    await page.locator('#opened-workspace-list [data-switch-workspace]').filter({hasText:'媒体工作室'}).click();
    await expect(editor).toBeVisible();
    await expect(field).toHaveValue('校对后的第二句。');
    await studio.close();
    studio = await startStudioServer({ workspaceDir: workspace, deckPath:workspace, registryPath });
    await page.goto(studio.url);
    await page.getByRole('button',{name:'切换工作区栏'}).click();
    await page.locator('#export-list [data-preview-media$="/edit-list.json"]').click();
    await page.getByRole('button',{name:'编辑字幕与片段'}).click();
    await expect(field).toHaveValue('校对后的第二句。');
    await expect(editor.getByLabel('片段1开始秒')).toHaveValue('3.7');
    await expect(editor.getByRole('combobox',{name:'成片音轨'})).toHaveValue('muted');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const mobile = testInfo.outputPath('video-editor-mobile.png');
    await page.screenshot({path:mobile});
    await testInfo.attach('video-editor-mobile', {path:mobile,contentType:'image/png'});
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const desktop = testInfo.outputPath('video-editor-desktop.png');
    await page.screenshot({path:desktop});
    await testInfo.attach('video-editor-desktop', {path:desktop,contentType:'image/png'});
    const projectPath = path.join(workspace, 'exports', 'video-cuts', original.project);
    const transcriptPath = path.join(projectPath, 'transcript.srt');
    const initialTranscript = await fs.readFile(transcriptPath, 'utf8');
    await fs.writeFile(transcriptPath, initialTranscript.replace('第一句。','外部修订。'));
    const rejected = page.waitForResponse(r => r.url().endsWith('/api/video/edit-project') && r.request().method() === 'POST');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    expect((await rejected).status()).toBe(409);
    await expect(field).toHaveValue('校对后的第二句。');
    await fs.writeFile(transcriptPath, initialTranscript);

    const saved = page.waitForResponse(r => r.url().endsWith('/api/video/edit-project') && r.request().method() === 'POST');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    const response = await saved;
    expect(response.ok()).toBe(true);
    const version = await response.json();
    expect(version.project).not.toBe(original.project);
    await expect(editor.locator('#video-editor-source')).toContainText(version.project.slice(-6));
    await expect(editor.getByRole('button',{name:'另存并预览'})).toBeDisabled();
    const newSrt = await (await page.request.get(studio.url + version.captions)).text();
    expect(newSrt).toMatch(/^1\s+00:00:00,400 --> [^\n]+\n校对后的第二句。/);
    expect(newSrt.indexOf('第一句。')).toBeGreaterThan(newSrt.indexOf('校对后的第二句。'));
    const firstSrt = await (await page.request.get(studio.url + original.captions)).text();
    expect(firstSrt).toContain('第二句。');
    expect(firstSrt).not.toContain('校对后的第二句。');
    const finalMp4 = path.join(workspace, 'exports', 'video-cuts', version.project, 'rough-cut.mp4');
    const probe = await execFileAsync('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','json',finalMp4]);
    expect(JSON.parse(probe.stdout).streams.map((track:{codec_type:string}) => track.codec_type)).toEqual(['video','subtitle']);
    const video = editor.locator('video');
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => Number.isFinite(el.duration) && el.duration > 2 && el.duration < 4)).toBe(true);
    await editor.getByRole('button',{name:'交给 AI'}).click();
    const goal = page.locator('#ai-custom-goal');
    await expect(goal).toHaveValue(new RegExp(version.project));
    await expect(goal).toHaveValue(/aimake_video_save_version/);
  } finally {
    await studio.close();
    await fs.rm(root,{recursive:true,force:true});
  }
});

test('cancels an active save and reconnects to the next save after a reload', async ({ page }) => {
  test.setTimeout(80000);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-cut-editor-job-'));
  const workspace = path.join(root,'workspace');
  const registryPath = path.join(root,'recent.json');
  await initWorkspace(workspace, {name:'粗剪任务',starter:'blank',registryPath,registerRecent:false});
  const studio = await startStudioServer({workspaceDir:workspace,deckPath:workspace,registryPath});
  try {
    const ffmpeg = await resolveWorkingFfmpegBinary();
    const source = path.join(root,'现场.mp4');
    await execFileAsync(ffmpeg,['-v','error','-f','lavfi','-i','testsrc2=s=320x180:r=25:d=60',
      '-f','lavfi','-i','sine=frequency=280:duration=60','-c:v','libx264','-c:a','aac',source]);
    const upload = await page.request.post(studio.url + '/api/video/upload?' + new URLSearchParams({workspace,filename:'现场.mp4'}), {data:await fs.readFile(source)});
    expect(upload.status()).toBe(201);
    const subtitles = Array.from({length:30},(_,i) => {
      const sec = String(2*i).padStart(2,'0');
      return (i+1) + '\n00:00:' + sec + ',000 --> 00:00:' + sec + ',600\n第' + (i+1) + '句话。\n';
    }).join('\n');
    const response = await page.request.post(studio.url+'/api/video/rough-cut',{data:{
      workspaceDir:workspace,sourceRel:(await upload.json()).sourceRel,subtitleExt:'srt',subtitles,
    }});
    expect(response.ok()).toBe(true);
    const original = await response.json();
    const editor = page.locator('#drawer-video-editor');
    const openOriginal = async () => {
      await page.locator('#export-list [data-preview-media="video-cuts/' + original.project + '/rough-cut.mp4"]').click();
      await page.getByRole('button',{name:'编辑字幕与片段'}).click();
    };
    await page.setViewportSize({width:1280,height:850});
    await page.goto(studio.url);
    await openOriginal();
    await editor.getByLabel('字幕1文字').fill('中断后保留的修改。');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    await editor.getByRole('button',{name:'取消本次生成'}).click({timeout:10000});
    await expect(editor.locator('#video-editor-status')).toContainText('取消');
    await expect(editor.getByLabel('字幕1文字')).toHaveValue('中断后保留的修改。');
    const projectRoot = path.join(workspace,'exports/video-cuts');
    expect((await fs.readdir(projectRoot)).filter(f => f.startsWith('video-'))).toEqual([original.project]);

    const request = page.waitForRequest(r => r.url().endsWith('/api/video/edit-project') && r.method()==='POST');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    const {jobId} = (await request).postDataJSON();
    expect(typeof jobId).toBe('string');
    const trackingUrl = studio.url+'/api/video/jobs?'+new URLSearchParams({workspace,id:jobId});
    await expect.poll(async () => {
      const started = await page.request.get(trackingUrl);
      return started.ok() && (await started.json()).status === 'running';
    }).toBe(true);
    const rememberedId = () => page.evaluate(() => Object.keys(sessionStorage)
      .filter(key => key.startsWith('aimake-video-edit-job:')).map(key => sessionStorage.getItem(key)));
    expect(await rememberedId()).toContain(jobId);
    await page.reload();
    expect(await rememberedId()).toContain(jobId);
    await openOriginal();
    await expect(editor.locator('#video-editor-status')).toContainText('已另存新版',{timeout:30000});
    const status = await page.request.get(studio.url+'/api/video/jobs?'+new URLSearchParams({workspace,id:jobId}));
    const job = await status.json();
    expect(job.status).toBe('completed');
    expect(job.result.project).not.toBe(original.project);
    expect((await fs.readdir(projectRoot)).filter(f => f.startsWith('video-')).sort()).toEqual([original.project,job.result.project].sort());
    await expect(editor.getByLabel('字幕1文字')).toHaveValue('中断后保留的修改。');
    await expect(editor.getByRole('button',{name:'另存并预览'})).toBeDisabled();

    // Lose the response after the real service has published. Reconnect must find that same render.
    let losePoll = false;
    let publishedId = '';
    await page.route('**/api/video/edit-project', async route => {
      if (route.request().method() !== 'POST') return route.continue();
      const upstream = await route.fetch();
      expect(upstream.ok()).toBe(true);
      publishedId = (await upstream.json()).project;
      losePoll = true;
      await route.abort('connectionfailed');
    });
    await page.route('**/api/video/jobs?*', route => losePoll ? route.abort('connectionfailed') : route.continue());
    await editor.getByLabel('字幕1文字').fill('连回同一份成片。');
    await editor.getByRole('button',{name:'另存并预览'}).click();
    const reconnect = editor.getByRole('button',{name:'重新连接'});
    await expect(reconnect).toBeEnabled({timeout:30000});
    await page.unroute('**/api/video/edit-project');
    await page.unroute('**/api/video/jobs?*');
    await reconnect.click();
    await expect(editor.locator('#video-editor-source')).toContainText(publishedId.slice(-6));
    await expect(editor.getByLabel('字幕1文字')).toHaveValue('连回同一份成片。');
    const finals = (await fs.readdir(projectRoot)).filter(f => f.startsWith('video-'));
    expect(finals.sort()).toEqual([original.project,job.result.project,publishedId].sort());
  } finally {
    await studio.close();
    await fs.rm(root,{recursive:true,force:true});
  }
});
