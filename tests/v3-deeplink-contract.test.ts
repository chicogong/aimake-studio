import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderV3StudioHtml } from '../src/studio/v3-ui/index.js';

describe('V3 Studio deep link and native self-test contracts', () => {
  const html = renderV3StudioHtml();

  it('references only existing DOM element IDs and data-view targets inside aimake:deeplink', () => {
    const listenerMatch = html.match(
      /window\.addEventListener\("aimake:deeplink",[\s\S]*?\n\}\);/
    );
    expect(listenerMatch).not.toBeNull();
    const listenerBody = listenerMatch![0];

    const navViews = new Set(
      [...html.matchAll(/class="v3-nav-btn[^"]*"\s+data-view="([^"]+)"/g)].map(
        (m) => m[1]
      )
    );
    expect(navViews.size).toBeGreaterThan(0);

    const viewAssignments = [
      ...listenerBody.matchAll(/state\.view\s*=\s*"([^"]+)"/g),
    ].map((m) => m[1]);
    expect(viewAssignments.length).toBeGreaterThan(0);
    for (const view of viewAssignments) {
      expect(navViews, `Unknown deep link view target: "${view}"`).toContain(view);
    }

    const htmlIds = new Set(
      [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
    );
    const referencedIds = [
      ...listenerBody.matchAll(/\$\("#([^"]+)"\)/g),
    ].map((m) => m[1]);
    expect(referencedIds.length).toBeGreaterThan(0);
    for (const id of referencedIds) {
      expect(htmlIds, `Missing DOM id referenced by aimake:deeplink: "#${id}"`).toContain(id);
    }
  });

  it('keeps AimakeApp.swift --self-test-json selectors aligned with V3 Studio HTML', async () => {
    const swiftPath = path.resolve(process.cwd(), 'desktop', 'macos', 'AimakeApp.swift');
    const swift = await fs.readFile(swiftPath, 'utf8');

    const probeStart = swift.indexOf('canvasReady: Boolean(');
    expect(probeStart).toBeGreaterThan(-1);
    const probeSlice = swift.slice(probeStart, probeStart + 1200);

    expect(probeSlice).not.toContain('status-deck-name');
    expect(probeSlice).not.toContain('preview-frame');
    expect(probeSlice).not.toContain('settings-title');
    expect(probeSlice).not.toContain('workspace-tabs-list');

    expect(html).toContain('id="content"');
    expect(html).toContain('class="v3-nav-btn');
    expect(html).toContain('data-view="');
    expect(html).toContain('id="brand-modal"');
    expect(probeSlice).toContain('getElementById("content")');
    expect(probeSlice).toContain('.v3-nav-btn[data-view]');
    expect(probeSlice).toContain("getElementById('brand-modal')");
  });
});
