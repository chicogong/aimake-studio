import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildStudioShellHtml } from '../src/studio/studio-ui.js';
import { CALM_STUDIO_SCRIPT } from '../src/studio/calm-ui/script.js';
import { WORKSPACE_THEME_CSS } from '../src/studio/calm-ui/theme.js';
import { startStudioServer, type StudioServerHandle } from '../src/studio/studio-server.js';

describe('Desktop Studio Calm Control Room (Step 3)', () => {
  it('uses the Gallery-White Editorial light theme tokens matching aimake.cc', () => {
    expect(WORKSPACE_THEME_CSS).toContain('--stage-bg: #f4f4f1;');
    expect(WORKSPACE_THEME_CSS).toContain('--chrome-bg: #fafaf9;');
    expect(WORKSPACE_THEME_CSS).toContain('--sidebar-bg: #fafaf9;');
    expect(WORKSPACE_THEME_CSS).toContain('--ink: #111111;');
    expect(WORKSPACE_THEME_CSS).toContain('--accent: #111111;');
  });

  it('keeps the topbar clean (2 modes) and mounts the unified editorial Jobs & Ops workspace view', () => {
    const html = buildStudioShellHtml();

    // Topbar remains uncluttered (only 编辑 | 预览)
    expect(html).not.toContain('id="btn-room-jobs"');
    expect(html).not.toContain('id="btn-room-ops"');
    expect(html).not.toContain('id="btn-sidebar-ops"');

    // Unified Editorial Jobs Bus entry + tabs
    expect(html).toContain('id="btn-sidebar-jobs"');
    expect(html).toContain('id="room-jobs-badge"');
    expect(html).toContain('id="drawer-jobs"');
    expect(html).toContain('data-jobs-tab="inbox"');
    expect(html).toContain('data-jobs-tab="ops"');
    expect(html).toContain('id="jobs-panel-inbox"');
    expect(html).toContain('id="jobs-panel-ops"');
    expect(html).toContain('id="job-idea-input"');
    expect(html).toContain('id="btn-create-job"');
    expect(html).toContain('id="ops-kpi-total"');
    expect(html).toContain('id="ops-kpi-views"');

    // Existing E2E contract preserved intact
    expect(html).toContain('data-loop-step="author"');
    expect(html).toContain('data-loop-step="stage"');
    expect(html).toContain('data-loop-step="deliver"');
    expect(html).toContain('data-loop-step="intake"');
    expect(html).toContain('id="btn-sidebar-radar"');
    expect(html).toContain('id="btn-toggle-chat"');
    expect(html).toContain('id="btn-dock-aspect"');
    expect(html).toContain('id="preview-frame"');
    expect(html).toContain('id="workspace-name-label"');
  });

  it('produces syntactically valid client JavaScript with Jobs & Ops handlers', () => {
    // Throws SyntaxError if any template literal or JS syntax is broken
    expect(() => new Function(CALM_STUDIO_SCRIPT)).not.toThrow();

    expect(CALM_STUDIO_SCRIPT).toContain("apiJson('/api/jobs')");
    expect(CALM_STUDIO_SCRIPT).toContain("apiJson('/api/jobs/open'");
    expect(CALM_STUDIO_SCRIPT).toContain("apiJson('/api/jobs/sync'");
    expect(CALM_STUDIO_SCRIPT).toContain("apiJson('/api/jobs/render'");
    expect(CALM_STUDIO_SCRIPT).toContain("apiJson('/api/jobs/ops'");
    expect(CALM_STUDIO_SCRIPT).toContain("function openJobsRoom(tabName = 'inbox')");
    expect(CALM_STUDIO_SCRIPT).toContain('function openOpsRoom()');
    expect(CALM_STUDIO_SCRIPT).toContain('const channelFormatMap');
  });

  describe('/api/jobs* HTTP integration', () => {
    let tmpDir: string;
    let deckPath: string;
    let handle: StudioServerHandle;
    let jobId = '';

    async function postJson(route: string, body: Record<string, unknown>) {
      const res = await fetch(`${handle.url}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as Record<string, any>;
      return { status: res.status, json };
    }

    beforeAll(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-jobs-'));
      deckPath = path.join(tmpDir, 'starter.deck.md');
      await fs.writeFile(
        deckPath,
        [
          '---',
          'title: Starter Deck',
          'template: xhs-warm-magazine',
          'aspect: 3:4',
          'locale: zh-CN',
          '---',
          '',
          '# Starter Slide',
          '',
          '- Hello world',
          '',
        ].join('\n'),
        'utf8'
      );
      handle = await startStudioServer({ deckPath, workspaceDir: tmpDir, port: 0 });
    });

    afterAll(async () => {
      if (handle) await handle.close();
      if (tmpDir) await fs.rm(tmpDir, { recursive: true, force: true });
    });

    it('returns an empty list before any job is created', async () => {
      const res = await fetch(`${handle.url}/api/jobs`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as { ok: boolean; jobs: unknown[] };
      expect(data.ok).toBe(true);
      expect(data.jobs).toEqual([]);
    });

    it('rejects empty ideas with 400', async () => {
      const { status } = await postJson('/api/jobs', { idea: '   ' });
      expect(status).toBe(400);
    });

    it('creates a job, rejects path traversal, syncs assets, renders, and updates ops metrics', async () => {
      // Create job
      const created = await postJson('/api/jobs', {
        idea: '2026 极简硬件与触觉旋钮设计拆解',
        template: 'xhs-warm-magazine',
        channels: ['xhs', 'wechat'],
        openInStage: false,
      });
      expect(created.status).toBe(200);
      expect(created.json.ok).toBe(true);
      jobId = created.json.manifest.id;
      expect(jobId).toBeTruthy();

      // Reject path traversal & malformed jobIds
      for (const badId of ['../secret', 'a/b', 'a\\b', '.', '..', '']) {
        const res = await postJson('/api/jobs/open', { jobId: badId });
        expect(res.status).toBe(400);
      }

      // Open job on stage
      const opened = await postJson('/api/jobs/open', { jobId });
      expect(opened.status).toBe(200);
      expect(opened.json.rel).toBe(`jobs/${jobId}/draft.deck.md`);

      // Sync assets
      const synced = await postJson('/api/jobs/sync', { jobId });
      expect(synced.status).toBe(200);
      expect(synced.json.ok).toBe(true);

      // Render offline formats (html + wechat) to produce publish/handoff.json
      const rendered = await postJson('/api/jobs/render', {
        jobId,
        formats: ['html', 'wechat'],
      });
      expect(rendered.status).toBe(200);
      expect(rendered.json.ok).toBe(true);

      // Mark channel published & append metrics snapshot
      const ops = await postJson('/api/jobs/ops', {
        jobId,
        channel: 'wechat',
        status: 'published',
        metrics: { views: 1280, likes: 96, saves: 54 },
      });
      expect(ops.status).toBe(200);
      expect(ops.json.ok).toBe(true);

      // Verify enriched GET /api/jobs reflects handoff + metrics
      const listRes = await fetch(`${handle.url}/api/jobs`);
      const listData = (await listRes.json()) as { ok: boolean; jobs: any[] };
      expect(listData.jobs).toHaveLength(1);
      const enriched = listData.jobs[0];
      expect(enriched.manifest.id).toBe(jobId);
      const wechatItem = enriched.handoff?.items?.find((it: any) => it.channel === 'wechat');
      expect(wechatItem?.status).toBe('published');
      expect(enriched.metrics?.snapshots?.at(-1)).toMatchObject({
        views: 1280,
        likes: 96,
        saves: 54,
      });
    });
  });
});
