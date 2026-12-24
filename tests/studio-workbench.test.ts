import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startStudioServer, type StudioServerHandle } from '../src/studio/studio-server.js';
import { StudioAcpBridge, isAcpProviderId } from '../src/studio/acp-bridge.js';

const STARTER_DECK = `---
title: Workbench QA Deck
template: apple-bento-launch
aspect: 16:9
locale: zh-CN
---

# 初始测试标题
副标题内容

- 第一条要点
- 第二条要点
`;

describe('Studio In-Page Workbench (Direct ACP Bridge & Anti-CSRF)', () => {
  const handles: StudioServerHandle[] = [];
  const tempDirs: string[] = [];

  afterEach(async () => {
    while (handles.length) {
      const h = handles.pop();
      if (h) await h.close();
    }
    while (tempDirs.length) {
      const dir = tempDirs.pop();
      if (dir) await fs.rm(dir, { recursive: true, force: true });
    }
  });

  async function bootServer() {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-wb-'));
    tempDirs.push(dir);
    const deckPath = path.join(dir, 'demo.deck.md');
    await fs.writeFile(deckPath, STARTER_DECK, 'utf8');
    const handle = await startStudioServer({ deckPath, workspaceDir: dir, port: 0 });
    handles.push(handle);
    return { dir, deckPath, handle };
  }

  it('validates supported ACP provider identifiers', () => {
    expect(isAcpProviderId('codebuddy')).toBe(true);
    expect(isAcpProviderId('agy')).toBe(true);
    expect(isAcpProviderId('unknown-agent')).toBe(false);
  });

  it('emits structured reasoning, tool, and approval trace events from ACP notifications', async () => {
    const bridge = new StudioAcpBridge(() => '/nonexistent');
    const events: Array<{ type: string; text?: string; toolCallId?: string; status?: string; toolInput?: unknown }> = [];
    bridge.subscribe((ev) => events.push(ev));

    const handleNotification = (bridge as unknown as {
      handleNotification: (method: string, params: Record<string, unknown>) => void;
    }).handleNotification.bind(bridge);

    handleNotification('session/update', {
      sessionId: 'sess-1',
      update: { sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: '分析当前分镜结构' } },
    });
    handleNotification('session/update', {
      sessionId: 'sess-1',
      update: {
        sessionUpdate: 'tool_call',
        toolCallId: 'tc-1',
        title: 'read_file',
        status: 'in_progress',
        rawInput: { path: 'demo.deck.md' },
      },
    });
    handleNotification('session/update', {
      sessionId: 'sess-1',
      update: {
        sessionUpdate: 'tool_call_update',
        toolCallId: 'tc-1',
        title: 'read_file',
        status: 'completed',
        rawOutput: { lines: 12 },
      },
    });
    handleNotification('session/update', {
      sessionId: 'sess-1',
      update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: '已完成分析。' } },
    });

    expect(events.map((e) => e.type)).toEqual(['reasoning', 'tool', 'tool', 'chunk']);
    expect(events[0].text).toBe('分析当前分镜结构');
    expect(events[1].toolCallId).toBe('tc-1');
    expect(events[1].status).toBe('in_progress');
    expect(events[1].toolInput).toEqual({ path: 'demo.deck.md' });
    expect(events[2].status).toBe('completed');
    expect(events[3].text).toBe('已完成分析。');
  });

  it('rejects cross-site Origin requests to mutating endpoints (Anti-CSRF)', async () => {
    const { handle } = await bootServer();
    const res = await fetch(`${handle.url}/api/v3/plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example',
      },
      body: JSON.stringify({ prompt: 'test' }),
    });
    expect(res.status).toBe(403);
  });
});
