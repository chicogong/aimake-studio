import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import { upsertSlideDirectorFocus } from '../src/studio/studio-server.js';
import { buildStudioShellHtml } from '../src/studio/studio-ui.js';

function parseToolPayload(resp: Record<string, unknown> | null): Record<string, unknown> {
  const result = resp?.result as { content?: Array<{ text?: string }>; isError?: boolean } | undefined;
  expect(result?.isError).not.toBe(true);
  const raw = result?.content?.[0]?.text ?? '{}';
  return JSON.parse(raw) as Record<string, unknown>;
}

const SAMPLE_DECK = `---
title: Aimake 测试作品
template: xhs-swiss-grid
aspect: 3:4
locale: zh-CN
---

<!-- scene: s1 | layout: hero | eyebrow: COVER -->
# 原始封面标题
## 原始副标题

- 要点一
- 要点二

---

<!-- scene: s2 | layout: bullets | eyebrow: DETAIL -->
# 第二页标题

- 细节 A
- 细节 B
`;

describe('Agent-on-Canvas MCP Bridge & Calm Studio UI Upgrade', () => {
  it('registers aimake_studio_open, aimake_deck_inspect, aimake_slide_patch, and aimake_deck_undo', async () => {
    const resp = await handleMcpRequest({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
    });
    const tools = ((resp?.result as { tools?: Array<{ name: string }> })?.tools || []).map((t) => t.name);
    expect(tools).toContain('aimake_studio_open');
    expect(tools).toContain('aimake_deck_inspect');
    expect(tools).toContain('aimake_slide_patch');
    expect(tools).toContain('aimake_deck_undo');
  });

  it('supports structured inspect -> surgical update/insert/delete -> disk revision undo', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-agent-canvas-'));
    try {
      const decksDir = path.join(tmpDir, 'decks');
      await fs.mkdir(decksDir, { recursive: true });
      const deckRel = 'decks/demo.deck.md';
      const deckPath = path.join(tmpDir, deckRel);
      await fs.writeFile(deckPath, SAMPLE_DECK, 'utf8');

      // 1. Inspect
      const inspectResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'aimake_deck_inspect',
          arguments: { workspaceDir: tmpDir, deckRel },
        },
      });
      const inspected = parseToolPayload(inspectResp);
      expect(inspected.slideCount).toBe(2);
      const slides = inspected.slides as Array<{ title: string; bullets: string[] }>;
      expect(slides[0].title).toBe('原始封面标题');
      expect(slides[1].bullets).toEqual(['细节 A', '细节 B']);

      // 2. Patch slide 0 + frontmatter
      const patchResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'aimake_slide_patch',
          arguments: {
            workspaceDir: tmpDir,
            deckRel,
            action: 'update',
            slideIndex: 0,
            frontmatter: { aspect: '16:9' },
            patch: {
              title: 'MCP 实时改写后的封面',
              bullets: ['新要点 1', '新要点 2'],
            },
            summary: 'AI 精修封面标题',
          },
        },
      });
      const patched = parseToolPayload(patchResp);
      expect(patched.ok).toBe(true);
      expect(typeof patched.revisionId).toBe('string');

      // Verify revision persisted on disk
      const revDir = path.join(tmpDir, '.aimake', 'revisions');
      const revFiles = await fs.readdir(revDir);
      expect(revFiles).toContain(`${patched.revisionId}.md`);

      // Verify updated slide
      const afterPatch = parseToolPayload(
        await handleMcpRequest({
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'aimake_deck_inspect',
            arguments: { deckPath },
          },
        })
      );
      expect((afterPatch.frontmatter as { aspect: string }).aspect).toBe('16:9');
      expect((afterPatch.slides as Array<{ title: string }>)[0].title).toBe('MCP 实时改写后的封面');

      // 3. Insert slide at index 1
      const insertResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'aimake_slide_patch',
          arguments: {
            workspaceDir: tmpDir,
            deckRel,
            action: 'insert',
            slideIndex: 1,
            patch: {
              title: 'AI 插入的过渡页',
              bullets: ['数据支撑'],
            },
          },
        },
      });
      const inserted = parseToolPayload(insertResp);
      expect(inserted.slideCount).toBe(3);

      // 4. Delete inserted slide at index 1
      const deleteResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: {
          name: 'aimake_slide_patch',
          arguments: {
            workspaceDir: tmpDir,
            deckRel,
            action: 'delete',
            slideIndex: 1,
          },
        },
      });
      const deleted = parseToolPayload(deleteResp);
      expect(deleted.slideCount).toBe(2);

      // 5. Rollback latest revision (restores the 3-slide state before delete)
      const undoResp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: {
          name: 'aimake_deck_undo',
          arguments: {
            workspaceDir: tmpDir,
            deckRel,
            revisionId: deleted.revisionId,
          },
        },
      });
      const undone = parseToolPayload(undoResp);
      expect(undone.ok).toBe(true);
      expect(undone.slideCount).toBe(3);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('reports offline status cleanly for aimake_studio_open when launch is false', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-open-'));
    try {
      const resp = await handleMcpRequest({
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: {
          name: 'aimake_studio_open',
          arguments: {
            workspaceDir: tmpDir,
            launch: false,
          },
        },
      });
      const data = parseToolPayload(resp);
      expect(data.ok).toBe(false);
      expect(data.running).toBe(false);
      expect(data.launched).toBe(false);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('builds Calm Optical Studio HTML with inline AI bar, director picker, live undo, and deduplicated topbar', () => {
    const html = buildStudioShellHtml();
    expect(html).toContain('#f1f2f3');
    expect(html).not.toContain('id="btn-open-workbench"');
    expect(html).toContain('id="inline-ai-bar"');
    expect(html).toContain('id="btn-inline-ai"');
    expect(html).toContain('id="btn-live-sync-undo"');
    expect(html).toContain('id="btn-director-pick"');
    expect(html).toContain('id="director-pick-overlay"');
  });

  it('persists and updates director focus directives in .deck.md without touching frontmatter or other slides', () => {
    const multiSlide = `${SAMPLE_DECK}\n---\n\n# 第二页标题\n- 要点 A\n`;
    const inserted = upsertSlideDirectorFocus(multiSlide, 1, 0.42, 0.68, 1.4);
    expect(inserted).toContain('title: Aimake 测试作品');
    expect(inserted).toContain('<!-- director: focus=[0.42,0.68] zoom=1.40 -->');
    expect(inserted).toContain('# 原始封面标题');
    expect(inserted).toContain('# 第二页标题');

    const updated = upsertSlideDirectorFocus(inserted, 1, 0.75, 0.25, 1.5);
    expect(updated).toContain('<!-- director: focus=[0.75,0.25] zoom=1.50 -->');
    expect(updated).not.toContain('focus=[0.42,0.68]');
  });
});
