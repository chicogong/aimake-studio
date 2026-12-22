import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  parseMarkdownWorkPack,
  runWorkPreflight,
  scanCreatorWorks,
  buildByoCuaPublishPrompt,
  buildByoCuaInspectPrompt,
} from '../src/studio/works-hub.js';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('works-hub (Creator Control Plane Phase 1)', () => {
  let tmpRoot: string;

  beforeEach(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-works-hub-'));
  });

  afterEach(async () => {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('parses multi-platform POST-PACK.md into structured channels and tags', () => {
    const md = [
      '# AI 订阅到底值不值',
      '',
      '**封面图**: `slide-01.png`',
      '',
      '## 小红书（图文）',
      '**标题**：每月 200 刀 AI 订阅，我停掉了 3 个',
      '**正文**：',
      '实测一个月，把重复能力的工具全砍掉了，只留下真正每天高频用的两个。',
      '#AI工具 #效率提升 #独立开发',
      '',
      '## 即刻（动态）',
      '算了一笔账，真正值回票价的不是最贵的模型，而是能接进工作流的那个。',
      '',
      '## X / Twitter',
      'Cut 3 overlapping AI subscriptions this month. Workflow fit beats benchmark charts every time.',
    ].join('\n');

    const parsed = parseMarkdownWorkPack(
      md,
      '/tmp/demo-pack',
      ['slide-01.png', 'slide-02.png'],
      'POST-PACK.md'
    );

    expect(parsed.title).toBe('AI 订阅到底值不值');
    expect(parsed.coverImage).toBe('slide-01.png');
    expect(parsed.channels.xhs?.title).toBe('每月 200 刀 AI 订阅，我停掉了 3 个');
    expect(parsed.channels.xhs?.tags).toEqual(['#AI工具', '#效率提升', '#独立开发']);
    expect(parsed.channels.jike?.body).toContain('算了一笔账');
    expect(parsed.channels.x?.body).toContain('Workflow fit beats benchmark charts');
  });

  it('catches forbidden terms, placeholders, over-length XHS title, and missing assets in preflight', async () => {
    const packDir = path.join(tmpRoot, 'bad-pack');
    await fs.mkdir(packDir, { recursive: true });

    const summary = await runWorkPreflight(
      {
        workId: 'bad-pack',
        title: 'Bad Pack',
        dirPath: packDir,
        assets: [{ name: 'missing-cover.png', absPath: path.join(packDir, 'missing-cover.png'), kind: 'image' }],
        channels: {
          xhs: {
            platform: 'xhs',
            label: '小红书',
            title: '这是一个故意超过二十个汉字长度限制的小红书标题测试样例',
            body: '包含占位符 [TBD] 和敏感词 SecretCorpInternal 的正文。',
            tags: [],
            assets: ['missing-cover.png'],
          },
        },
      },
      {
        forbiddenTerms: ['SecretCorpInternal'],
        checkFilesExist: true,
      }
    );

    expect(summary.ok).toBe(false);
    expect(summary.errorCount).toBeGreaterThanOrEqual(3);
    const codes = summary.issues.map((i) => i.code);
    expect(codes).toContain('FORBIDDEN_TERM_MATCH');
    expect(codes).toContain('UNRESOLVED_PLACEHOLDER');
    expect(codes).toContain('XHS_TITLE_TOO_LONG');
    expect(codes).toContain('MEDIA_FILE_MISSING');
  });

  it('scans social-works and jobs directories while skipping _experiments and dotfiles', async () => {
    const socialDir = path.join(tmpRoot, 'social-works');
    const jobsDir = path.join(tmpRoot, 'jobs');
    await fs.mkdir(path.join(socialDir, 'flagship-01'), { recursive: true });
    await fs.mkdir(path.join(socialDir, '_experiments'), { recursive: true });
    await fs.mkdir(path.join(socialDir, '.hidden'), { recursive: true });
    await fs.mkdir(path.join(jobsDir, 'job-2026-demo'), { recursive: true });

    await fs.writeFile(path.join(socialDir, 'flagship-01', 'slide-01.png'), Buffer.from('png'));
    await fs.writeFile(
      path.join(socialDir, 'flagship-01', 'POST-PACK.md'),
      '# Flagship Demo\n\n## 小红书\n**标题**：测试标题\n**正文**：正常正文内容 #AI\n',
      'utf8'
    );
    await fs.writeFile(
      path.join(socialDir, '_experiments', 'POST-PACK.md'),
      '# Should Skip\n',
      'utf8'
    );
    await fs.writeFile(
      path.join(jobsDir, 'job-2026-demo', 'cover.png'),
      Buffer.from('png')
    );

    const res = await scanCreatorWorks({
      workspaceDir: tmpRoot,
      socialWorksDir: socialDir,
      jobsDir,
    });

    const ids = res.works.map((w) => w.workId);
    expect(ids).toContain('flagship-01');
    expect(ids).toContain('job-2026-demo');
    expect(ids).not.toContain('_experiments');
    expect(ids).not.toContain('.hidden');

    const flagship = res.works.find((w) => w.workId === 'flagship-01')!;
    expect(flagship.preflight.ok).toBe(true);

    const publishPrompt = buildByoCuaPublishPrompt(flagship, 'xhs', { mode: 'draft-first' });
    expect(publishPrompt).toContain('【小红书】');
    expect(publishPrompt).toContain('Draft-First');
    expect(publishPrompt).toContain('aimake receipt record');
    expect(publishPrompt).toContain('slide-01.png');

    const inspectPrompt = buildByoCuaInspectPrompt(flagship, 'xhs', '<post_url>', 'T+24h');
    expect(inspectPrompt).toContain('T+24h');
    expect(inspectPrompt).toContain('<post_url>');
    expect(inspectPrompt).toContain('aimake metrics record');
  });

  it('renders /v3 Studio HTML with Works preview tab and syntactically valid client script', () => {
    const html = renderV3StudioHtml();
    expect(html).toContain('data-view="works"');
    expect(html).toContain('作品预览');
    const match = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    expect(() => new Function(match![1])).not.toThrow();
  });
});
