import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDeckMarkdown } from '../src/renderer/deck-parser.js';
import { processChatMessage } from '../src/studio/chat-engine.js';
import { buildChatSourcePreview, isTitleOnlyRequest } from '../src/studio/chat-source-preview.js';
import { startStudioServer, type StudioServerHandle } from '../src/studio/studio-server.js';

const fixture = [
  '---',
  'title: "试用笔记" # 保留原格式',
  'aspect: "3:4"',
  '---',
  '',
  '<!-- scene: start | eyebrow: 试用手记 -->',
  '# 原题   ',
  '',
  '- 保留要点',
  '',
  '::: speech',
  '保留口播',
  ':::',
  '',
  '---',
  '',
  '<!-- scene: follow | cite: https://example.com/original -->',
  '# 后续原题',
  '',
  '一段不能被重新序列化的内容。 ',
  '',
  '~~~text',
  '---',
  '# 围栏里的标题',
  '~~~',
  '',
].join('\r\n');

const digest = (text: string) => createHash('sha256').update(text).digest('hex');
const post = (server: StudioServerHandle, route: string, payload: object) =>
  fetch(server.url + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

describe('Studio source proposals and drafts', () => {
  it('shares the workspace Wiki with the Studio and the explicit AI runner', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-shared-wiki-'));
    const deckPath = path.join(workspace, 'current.deck.md');
    const deckMarkdown = '---\ntitle: Project brief\n---\n\n# Keep precise evidence\n';
    await fs.mkdir(path.join(workspace, 'wiki'));
    await fs.writeFile(path.join(workspace, 'wiki', 'index.md'), '# Project knowledge\n\n- [Evidence](wiki/evidence.md)\n');
    await fs.writeFile(path.join(workspace, 'wiki', 'evidence.md'), '# Evidence\n\nLocal project evidence.\n');
    await fs.writeFile(deckPath, deckMarkdown);
    const server = await startStudioServer({ deckPath, workspaceDir: workspace });
    try {
      const overview = await fetch(server.url + '/api/wiki/overview').then(reply => reply.json());
      expect(await fs.realpath(overview.vaultDir)).toBe(await fs.realpath(workspace));
      const run = (includeWikiContext: boolean) => post(server, '/api/ai/run', {
        prompt: '请校对当前稿', driver: 'deterministic', includeWikiContext,
      }).then(reply => reply.json());
      expect((await run(true)).suggestedDeckMarkdown).toContain('cite: wiki/evidence.md');
      expect((await run(false)).suggestedDeckMarkdown).not.toContain('cite: wiki/evidence.md');
      expect(await fs.readFile(deckPath, 'utf8')).toBe(deckMarkdown);
      await expect(fs.stat(path.join(workspace, 'wiki', 'wiki', 'index.md'))).rejects.toHaveProperty('code', 'ENOENT');
    } finally {
      await server.close();
      await fs.rm(workspace, { recursive: true, force: true });
    }
  });

  it('changes one requested title without reformatting any other source bytes', async () => {
    const deck = parseDeckMarkdown(fixture);
    const message = '只把第二张的标题改短，保留原文链接';
    const result = await processChatMessage({
      message,
      activeSlideIndex: 1,
      deck,
      backend: 'cli:opencode',
      detectedClisOverride: [{ id: 'opencode', label: 'OpenCode CLI', binary: 'opencode', available: true }],
      cliRunner: async () => [
        'SUMMARY: 缩短第二张的标题',
        '<aimake-slide>',
        '<!-- scene: injected | eyebrow: 不应插入 -->',
        '# 新标题',
        '',
        '- 不应增加的要点',
        '</aimake-slide>',
      ].join('\n'),
    });
    const preview = buildChatSourcePreview(fixture, deck, result.updatedDeck!, 1, isTitleOnlyRequest(message));
    expect(preview.markdown).toBe(fixture.replace('# 后续原题', '# 新标题'));
    expect(preview.diffLines).toEqual(['- # 后续原题', '+ # 新标题']);
  });

  it('stages without writing, applies once, and restores exact source bytes', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-proposal-'));
    const deckPath = path.join(workspace, 'test.deck.md');
    await fs.writeFile(deckPath, fixture);
    const server = await startStudioServer({ deckPath, workspaceDir: workspace });
    const generation = { message: '加一页关于具身智能', activeSlideIndex: 0, backend: 'offline' };
    try {
      const rejected = await post(server, '/api/chat', generation).then((reply) => reply.json());
      expect(rejected.proposalId).toEqual(expect.any(String));
      expect(await fs.readFile(deckPath, 'utf8')).toBe(fixture);
      expect((await post(server, '/api/chat/discard', { proposalId: rejected.proposalId })).status).toBe(200);
      expect((await post(server, '/api/chat/apply', { proposalId: rejected.proposalId })).status).toBe(409);
      expect(await fs.readFile(deckPath, 'utf8')).toBe(fixture);

      const candidate = await post(server, '/api/chat', generation).then((reply) => reply.json());
      const attempts = await Promise.all([
        post(server, '/api/chat/apply', { proposalId: candidate.proposalId }),
        post(server, '/api/chat/apply', { proposalId: candidate.proposalId }),
      ]);
      expect(attempts.map((reply) => reply.status).sort()).toEqual([200, 409]);
      const { revisionId } = await attempts.find((reply) => reply.ok)!.json();
      expect(await fs.readFile(deckPath, 'utf8')).toContain('一段不能被重新序列化的内容。 \r\n');
      expect((await post(server, '/api/chat/rollback', { revisionId, workspaceDir: workspace, deckRel: 'test.deck.md' })).status).toBe(200);
      expect(await fs.readFile(deckPath, 'utf8')).toBe(fixture);

      const stale = await post(server, '/api/chat', generation).then((reply) => reply.json());
      const laterEdit = fixture.replace('原题', '外部改稿');
      await fs.writeFile(deckPath, laterEdit);
      expect((await post(server, '/api/chat/apply', { proposalId: stale.proposalId })).status).toBe(409);
      expect(await fs.readFile(deckPath, 'utf8')).toBe(laterEdit);
    } finally {
      await server.close();
      await fs.rm(workspace, { recursive: true, force: true });
    }
  });

  it('recovers drafts after a server restart and rejects stale draft versions and manuscript saves', async () => {
    const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-studio-draft-'));
    const deckRel = 'test.deck.md';
    const deckPath = path.join(workspace, deckRel);
    const draftValue = fixture.replace('原题', '未保存改稿');
    const baseHash = digest(fixture);
    await fs.writeFile(deckPath, fixture);
    let server = await startStudioServer({ deckPath, workspaceDir: workspace });
    try {
      const draft = await post(server, '/api/markdown/draft', {
        workspaceDir: workspace, deckRel, baseHash, value: draftValue, version: null,
      }).then((reply) => reply.json());
      expect(draft.version).toEqual(expect.any(String));
      await server.close();
      server = await startStudioServer({ deckPath, workspaceDir: workspace });
      const reloaded = await fetch(server.url + '/api/state').then((reply) => reply.json());
      expect(reloaded.rawMarkdown).toBe(fixture);
      expect(reloaded.editorDraft).toEqual({ baseHash, version: draft.version, value: draftValue });

      const attempt = (value: string) => post(server, '/api/markdown/draft', {
        workspaceDir: workspace, deckRel, baseHash, value, version: draft.version,
      });
      const concurrent = await Promise.all([attempt('第一份后续草稿'), attempt('第二份后续草稿')]);
      expect(concurrent.map((reply) => reply.status).sort()).toEqual([200, 409]);

      const external = fixture.replace('原题', '外部另有修改');
      await fs.writeFile(deckPath, external);
      expect((await post(server, '/api/markdown', {
        workspaceDir: workspace, deckRel, baseHash, rawMarkdown: draftValue,
      })).status).toBe(409);
      expect((await post(server, '/api/markdown', {
        workspaceDir: path.join(workspace, 'moved'), deckRel, baseHash, rawMarkdown: draftValue,
      })).status).toBe(409);
      expect(await fs.readFile(deckPath, 'utf8')).toBe(external);
    } finally {
      await server.close();
      await fs.rm(workspace, { recursive: true, force: true });
    }
  });
});
