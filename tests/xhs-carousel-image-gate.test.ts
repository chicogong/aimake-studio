import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { computeAutoPreflightScore, computePublishWeight } from '../src/studio/work-rating.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';
import { scanCreatorWorks } from '../src/studio/works-hub.js';

const tmpDirs: string[] = [];
const PNG_HEADER = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

async function makeWorkspaceWithWork(workId: string, files: string[]): Promise<{ root: string; socialWorksDir: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-xhs-gate-'));
  tmpDirs.push(root);
  const socialWorksDir = path.join(root, 'social-works');
  const workDir = path.join(socialWorksDir, workId);
  await fs.mkdir(workDir, { recursive: true });
  for (const name of files) {
    await fs.writeFile(path.join(workDir, name), name.endsWith('.mp4') ? Buffer.from('ftypmp42') : PNG_HEADER);
  }
  await fs.writeFile(
    path.join(workDir, 'POST-PACK.md'),
    `# 测试作品\n\n## 小红书\n\n### 标题\n测试小红书轮播门禁\n\n### 正文\n这是一篇用来验证小红书单图告警与多图通过逻辑的测试正文。\n\n### 标签\n#Aimake #测试\n`,
    'utf-8',
  );
  return { root, socialWorksDir };
}

afterEach(async () => {
  while (tmpDirs.length > 0) {
    const dir = tmpDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Xiaohongshu carousel image gate', () => {
  it('warns XHS_SINGLE_IMAGE and applies -15 preflight penalty when XHS has only 1 non-EN cover image', async () => {
    const { root, socialWorksDir } = await makeWorkspaceWithWork('single-cover', [
      '01-cover.png',
      '01-cover-en.png',
    ]);
    const { works } = await scanCreatorWorks({
      workspaceDir: root,
      socialWorksDir,
      bypassCache: true,
    });
    expect(works).toHaveLength(1);
    const issue = works[0].preflight.issues.find((it) => it.code === 'XHS_SINGLE_IMAGE');
    expect(issue).toBeDefined();
    expect(issue?.severity).toBe('warn');
    expect(issue?.channel).toBe('xhs');

    const autoScore = computeAutoPreflightScore(works[0].preflight);
    expect(autoScore).toBe(85);
    expect(computePublishWeight(90, autoScore)).toBe(89);
  });

  it('passes without XHS_SINGLE_IMAGE when XHS has 3+ carousel slides or a video', async () => {
    const multi = await makeWorkspaceWithWork('multi-slide', [
      '01-cover.png',
      '02-data.png',
      '03-rules.png',
      '04-checklist.png',
    ]);
    const multiRes = await scanCreatorWorks({
      workspaceDir: multi.root,
      socialWorksDir: multi.socialWorksDir,
      bypassCache: true,
    });
    expect(multiRes.works[0].preflight.issues.some((it) => it.code === 'XHS_SINGLE_IMAGE')).toBe(false);
    expect(computeAutoPreflightScore(multiRes.works[0].preflight)).toBe(100);

    const video = await makeWorkspaceWithWork('video-note', [
      '01-cover.png',
      'demo.mp4',
    ]);
    const videoRes = await scanCreatorWorks({
      workspaceDir: video.root,
      socialWorksDir: video.socialWorksDir,
      bypassCache: true,
    });
    expect(videoRes.works[0].preflight.issues.some((it) => it.code === 'XHS_SINGLE_IMAGE')).toBe(false);
    expect(computeAutoPreflightScore(videoRes.works[0].preflight)).toBe(100);
  });

  it('renders image-count pill and 1-click copy carousel prompt button in V3 UI', () => {
    const html = renderV3StudioHtml({ workspace: '/tmp/demo', port: 4399 });
    expect(html).toContain('图 · 缺内页');
    expect(html).toContain('btn-copy-xhs-carousel-prompt');
    expect(html).toContain('复制小红书补图指令');
    // Regression guard: prevent flex-column scroll containers from shrinking & clipping .v3-device-frame
    expect(html).toContain('.v3-stage-scroll > * { flex-shrink: 0; }');
    expect(html).toContain('.v3-device-frame { width: 100%; max-width: 420px; flex-shrink: 0;');
  });
});
