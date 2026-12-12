import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ACP_PROVIDER_IDS, StudioAcpBridge, isAcpProviderId, type AcpBridgeEvent } from '../src/studio/acp-bridge.js';
import { WORKBENCH_CSS, WORKBENCH_PANELS_MARKUP, WORKBENCH_SCRIPT } from '../src/studio/calm-ui/workbench.js';

describe('StudioAcpBridge Multi-Agent & Trace UI', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    while (tempDirs.length) {
      const dir = tempDirs.pop();
      if (dir) await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('registers all 7 ACP providers and validates provider ids', () => {
    const bridge = new StudioAcpBridge(() => '/nonexistent/cli.js');
    const providers = bridge.getProviders();
    expect(providers.map((p) => p.id)).toEqual([...ACP_PROVIDER_IDS]);
    expect(ACP_PROVIDER_IDS).toEqual([
      'aimake',
      'opencode',
      'agy',
      'codebuddy',
      'codex',
      'claude',
      'gemini',
    ]);
    for (const id of ACP_PROVIDER_IDS) {
      expect(isAcpProviderId(id)).toBe(true);
    }
    expect(isAcpProviderId('invalid')).toBe(false);
  });

  it('completes full stdio JSON-RPC handshake and emits reasoning, tool, approval, chunk, and complete events', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-acp-unit-'));
    tempDirs.push(dir);

    const mockCli = path.join(dir, 'mock-acp.mjs');
    await fs.writeFile(
      mockCli,
      `
import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
const out = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\\n');
let pendingPromptId = null;
rl.on('line', (line) => {
  if (!line.trim()) return;
  const m = JSON.parse(line);
  if (m.method === 'initialize') {
    out({ id: m.id, result: { protocolVersion: '2024-11-05', agentInfo: { name: 'MockTraceAgent', version: '1.0.0' } } });
  } else if (m.method === 'session/new') {
    out({ id: m.id, result: { sessionId: 'sess-mock-1' } });
  } else if (m.method === 'session/prompt') {
    pendingPromptId = m.id;
    out({ method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: '拆解分镜大纲…' } } } });
    out({ method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'tool_call', toolCallId: 'tc-read', title: 'read_deck', status: 'in_progress', rawInput: { file: 'demo.deck.md' } } } });
    out({ id: 77, method: 'session/request_permission', params: { sessionId: 'sess-mock-1', toolCall: { toolCallId: 'tc-read', title: 'read_deck' }, options: [{ optionId: 'allow', kind: 'allow_once' }] } });
  } else if (m.id === 77) {
    out({ method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'tool_call_update', toolCallId: 'tc-read', status: 'completed', rawOutput: { slides: 3 } } } });
    out({ method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: '已生成 3 页分镜结构。' } } } });
    out({ id: pendingPromptId, result: { stopReason: 'end_turn', message: '已生成 3 页分镜结构。' } });
  }
});
`,
      'utf8'
    );

    const bridge = new StudioAcpBridge(() => mockCli);
    const events: AcpBridgeEvent[] = [];
    bridge.subscribe((ev) => events.push(ev));

    const status = await bridge.connect(dir, 'aimake');
    expect(status.connected).toBe(true);
    expect(status.agentName).toBe('MockTraceAgent');

    const res = await bridge.prompt('生成 3 页分镜');
    expect(res.ok).toBe(true);
    expect(res.responseText).toBe('已生成 3 页分镜结构。');

    expect(events.some((e) => e.type === 'reasoning' && e.text === '拆解分镜大纲…')).toBe(true);
    expect(events.some((e) => e.type === 'tool' && e.toolCallId === 'tc-read' && e.toolName === 'read_deck' && e.status === 'in_progress')).toBe(true);
    expect(events.some((e) => e.type === 'approval' && e.toolCallId === 'tc-read' && e.status === 'denied')).toBe(true);
    expect(events.some((e) => e.type === 'tool' && e.toolCallId === 'tc-read' && e.toolName === 'read_deck' && e.status === 'completed')).toBe(true);
    expect(events.some((e) => e.type === 'chunk' && e.text === '已生成 3 页分镜结构。')).toBe(true);

    await bridge.stop();
    expect(bridge.getStatus().connected).toBe(false);
  });

  it('passes targetDeckPath & activeSlideIndex for built-in aimake and recreates session after cancel()', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-acp-fix-'));
    tempDirs.push(dir);

    const mockCli = path.join(dir, 'mock-aimake-acp.mjs');
    await fs.writeFile(
      mockCli,
      `
import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
const out = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\\n');
let sessionCounter = 0;
const cancelledSessions = new Set();
rl.on('line', (line) => {
  if (!line.trim()) return;
  const m = JSON.parse(line);
  if (m.method === 'initialize') {
    out({ id: m.id, result: { protocolVersion: '2024-11-05', agentInfo: { name: 'AimakeBuiltInMock', version: '1.0.0' } } });
  } else if (m.method === 'session/new') {
    sessionCounter += 1;
    out({ id: m.id, result: { sessionId: 'sess-' + sessionCounter, status: 'ready' } });
  } else if (m.method === 'session/cancel') {
    cancelledSessions.add(m.params.sessionId);
    out({ id: m.id, result: { ok: true, sessionId: m.params.sessionId, status: 'cancelled' } });
  } else if (m.method === 'session/prompt') {
    if (cancelledSessions.has(m.params.sessionId)) {
      out({ id: m.id, error: { code: -32603, message: 'Session ' + m.params.sessionId + ' is currently cancelled' } });
      return;
    }
    out({
      id: m.id,
      result: {
        sessionId: m.params.sessionId,
        status: 'completed',
        message: 'updated',
        echoTargetDeckPath: m.params.targetDeckPath,
        echoActiveSlideIndex: m.params.activeSlideIndex,
      },
    });
  }
});
`,
      'utf8'
    );

    const bridge = new StudioAcpBridge(() => mockCli);
    const initial = await bridge.connect(dir, 'aimake');
    expect(initial.sessionId).toBe('sess-1');

    // P1: verify targetDeckPath & activeSlideIndex are forwarded for built-in aimake
    const first = await bridge.prompt('优化第二页标题', {
      activeDeckRel: 'decks/product.deck.md',
      activeSlideIndex: 1,
    });
    expect(first.ok).toBe(true);
    expect((first.rawResult as Record<string, unknown>).echoTargetDeckPath).toBe(
      path.resolve(dir, 'decks/product.deck.md')
    );
    expect((first.rawResult as Record<string, unknown>).echoActiveSlideIndex).toBe(1);

    // P2: cancel marks sess-1 cancelled; bridge must rotate to a fresh session so follow-up prompt succeeds
    const cancelled = await bridge.cancel();
    expect(cancelled).toBe(true);
    expect(bridge.getStatus().connected).toBe(true);
    expect(bridge.getStatus().sessionId).toBe('sess-2');

    const second = await bridge.prompt('继续优化第三页', {
      activeDeckRel: 'decks/product.deck.md',
      activeSlideIndex: 2,
    });
    expect(second.ok).toBe(true);
    expect(second.sessionId).toBe('sess-2');

    await bridge.stop();
  });

  it('exports Trace-style ACP UI markup, CSS, and client script hooks', () => {
    expect(WORKBENCH_PANELS_MARKUP).toContain('value="codebuddy"');
    expect(WORKBENCH_PANELS_MARKUP).toContain('value="agy"');
    expect(WORKBENCH_CSS).toContain('.wb-trace-reasoning');
    expect(WORKBENCH_CSS).toContain('.wb-trace-step');
    expect(WORKBENCH_CSS).toContain('.wb-trace-approval');
    expect(WORKBENCH_SCRIPT).toContain('collapseTraceReasoning');
    expect(WORKBENCH_SCRIPT).toContain('upsertTraceToolStep');
  });
});
