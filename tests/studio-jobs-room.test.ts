import { describe, expect, it } from 'vitest';
import { buildStudioShellHtml } from '../src/studio/studio-ui.js';
import { CALM_STUDIO_SCRIPT } from '../src/studio/calm-ui/script.js';
import { WORKSPACE_THEME_CSS } from '../src/studio/calm-ui/theme.js';

describe('Desktop Studio Calm Control Room (Step 3)', () => {
  it('uses the Gallery-White Editorial light theme tokens matching aimake.cc', () => {
    expect(WORKSPACE_THEME_CSS).toContain('--stage-bg: #f4f4f1;');
    expect(WORKSPACE_THEME_CSS).toContain('--chrome-bg: #fafaf9;');
    expect(WORKSPACE_THEME_CSS).toContain('--sidebar-bg: #fafaf9;');
    expect(WORKSPACE_THEME_CSS).toContain('--ink: #111111;');
    expect(WORKSPACE_THEME_CSS).toContain('--accent: #111111;');
  });

  it('mounts Inbox (Jobs) and Ops room views alongside legacy E2E selectors', () => {
    const html = buildStudioShellHtml();

    // New Calm Control Room selectors
    expect(html).toContain('id="btn-room-jobs"');
    expect(html).toContain('data-room-view="jobs"');
    expect(html).toContain('id="btn-room-ops"');
    expect(html).toContain('data-room-view="ops"');
    expect(html).toContain('id="btn-sidebar-jobs"');
    expect(html).toContain('id="btn-sidebar-ops"');
    expect(html).toContain('id="drawer-jobs"');
    expect(html).toContain('id="drawer-ops"');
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
    expect(CALM_STUDIO_SCRIPT).toContain('function openJobsRoom()');
    expect(CALM_STUDIO_SCRIPT).toContain('function openOpsRoom()');
  });
});
