import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initJob, renderJob } from '../src/jobs/job-bus.js';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import { attachPromoMediaToHandoff, runSellerPublish } from '../src/publisher/seller-router.js';
import { readChannelReceipt } from '../src/publisher/channel-receipt.js';

const execFileAsync = promisify(execFile);
const tempDirs: string[] = [];

async function makeTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-seller-p1-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Seller Closed-Loop Phase 1: Unified Publish Router, Promo Media & MCP Tools', () => {
  it('blocks outgoing publish when pre-flight sanitizer detects private paths or secrets', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('测试隐私门禁', {
      workspaceDir: ws,
      channels: ['x', 'xhs'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    const rendered = await renderJob(created.jobDir, { formats: ['html'] });
    const handoff = JSON.parse(await fs.readFile(rendered.handoffPath, 'utf8'));
    handoff.items[0].copy.body = `Leak test ${['/Users', 'alice', 'secret', 'project'].join('/')} and ${['sk', '1234567890abcdef123456'].join('-')}`;
    await fs.writeFile(rendered.handoffPath, JSON.stringify(handoff, null, 2), 'utf8');

    const res = await runSellerPublish({
      jobDir: created.jobDir,
      workspaceDir: ws,
      channels: ['x'],
      confirm: true,
      env: { ...process.env, AIMAKE_X_BEARER_TOKEN: 'test-token' },
    });

    expect(res.ok).toBe(false);
    expect(res.outcomes[0]!.status).toBe('blocked');
    expect(res.outcomes[0]!.preflight.ok).toBe(false);
    expect(res.outcomes[0]!.preflight.issues.some((i) => i.code === 'PRIVACY_OR_SECRET_LEAK')).toBe(true);
  });

  it('enforces human confirmation gate for X api_auto, then publishes idempotently with read-back & handoff writeback', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('Builder Seller 闭环首篇演练', {
      workspaceDir: ws,
      template: 'xhs-warm-magazine',
      channels: ['x', 'xhs', 'wechat'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    await renderJob(created.jobDir, { formats: ['html', 'wechat'], campaign: 'v2-3-dogfood' });

    const mockOrigin = ['http:', '', 'mock-x.local'].join('/');
    const fetchCalls: Array<{ url: string; method: string }> = [];
    let tweetSeq = 1000;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      expect(new Headers(init?.headers).has('authorization')).toBe(false);
      fetchCalls.push({ url, method });

      if (method === 'POST' && url.endsWith('/2/tweets')) {
        tweetSeq += 1;
        return new Response(JSON.stringify({ data: { id: `tw_${tweetSeq}` } }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (method === 'GET' && url.includes('/2/tweets/')) {
        return new Response(JSON.stringify({ data: { id: 'tw_1001', text: 'verified' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response('not found', { status: 404 });
    });

    // 1. Without confirm=true, api_auto MUST stop at awaiting_confirmation with zero network calls
    const gated = await runSellerPublish({
      jobDir: created.jobDir,
      workspaceDir: ws,
      channels: ['x'],
      confirm: false,
      env: { ...process.env, AIMAKE_CHANNEL_TEST_ORIGIN: mockOrigin, AIMAKE_X_BEARER_TOKEN: 'tok' },
    });
    expect(gated.ok).toBe(true);
    expect(gated.outcomes[0]!.status).toBe('awaiting_confirmation');
    expect(gated.outcomes[0]!.preview?.threadPosts?.length).toBeGreaterThanOrEqual(2);
    expect(fetchCalls).toHaveLength(0);

    // 2. With confirm=true, publishes thread + verifies read-back + writes receipt & handoff.json
    const live = await runSellerPublish({
      jobDir: created.jobDir,
      workspaceDir: ws,
      channels: ['x'],
      confirm: true,
      account: '@chicogong',
      env: { ...process.env, AIMAKE_CHANNEL_TEST_ORIGIN: mockOrigin, AIMAKE_X_BEARER_TOKEN: 'tok' },
    });
    expect(live.ok).toBe(true);
    const xOut = live.outcomes[0]!;
    expect(xOut.status).toBe('published');
    expect(xOut.externalPostId).toBe('tw_1001');
    expect(xOut.externalUrl).toContain('/chicogong/status/tw_1001');
    expect(xOut.receiptId).toBeTruthy();

    const callsAfterFirst = fetchCalls.length;
    expect(callsAfterFirst).toBeGreaterThanOrEqual(3); // 2 POSTs + 1 GET read-back

    // 3. Re-running same command is idempotent: zero additional API calls!
    const retry = await runSellerPublish({
      jobDir: created.jobDir,
      workspaceDir: ws,
      channels: ['x'],
      confirm: true,
      account: '@chicogong',
      env: { ...process.env, AIMAKE_CHANNEL_TEST_ORIGIN: mockOrigin, AIMAKE_X_BEARER_TOKEN: 'tok' },
    });
    expect(retry.outcomes[0]!.status).toBe('published');
    expect(fetchCalls.length).toBe(callsAfterFirst);

    const receipt = await readChannelReceipt(ws, xOut.receiptId!);
    expect(receipt.state).toBe('published');
    expect(receipt.externalPostId).toBe('tw_1001');

    const updatedHandoff = JSON.parse(await fs.readFile(live.handoffPath, 'utf8'));
    const xItem = updatedHandoff.items.find((i: { channel: string }) => i.channel === 'x');
    expect(xItem.status).toBe('published');
    expect(xItem.externalPostId).toBe('tw_1001');
    expect(xItem.receiptId).toBe(xOut.receiptId);
  });

  it('degrades xhs cdp_draft and wechat api_draft safely to manual_pack when local Chrome/creds are absent', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('小红书与公众号降级演练', {
      workspaceDir: ws,
      channels: ['xhs', 'wechat'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    await renderJob(created.jobDir, { formats: ['html', 'wechat'] });

    const res = await runSellerPublish({
      jobDir: created.jobDir,
      workspaceDir: ws,
      channels: ['xhs', 'wechat'],
      chromePort: 19999, // unreachable debug port
      env: {}, // no WeChat creds
    });

    expect(res.ok).toBe(true);
    expect(res.outcomes).toHaveLength(2);
    expect(res.outcomes[0]!.channel).toBe('xhs');
    expect(res.outcomes[0]!.effectiveMode).toBe('manual_pack');
    expect(res.outcomes[0]!.status).toBe('packaged');
    expect(res.outcomes[0]!.packDir).toBeTruthy();

    const noteTxt = await fs.readFile(path.join(res.outcomes[0]!.packDir!, 'note.txt'), 'utf8');
    expect(noteTxt).toContain('小红书与公众号降级演练');

    expect(res.outcomes[1]!.channel).toBe('wechat');
    expect(res.outcomes[1]!.effectiveMode).toBe('manual_pack');
    expect(res.outcomes[1]!.status).toBe('packaged');
  });

  it('mounts promo-studio MP4 video & cover into PublishHandoff v2 and exposes MCP publish_handoff / publish_draft', async () => {
    const ws = await makeTempWorkspace();
    const created = await initJob('Promo Video 挂载与 MCP 闭环', {
      workspaceDir: ws,
      channels: ['xhs', 'x', 'wechat'],
      now: new Date('2026-12-17T08:00:00Z'),
    });
    await renderJob(created.jobDir, { formats: ['html', 'wechat'] });

    // Create synthetic promo-studio MP4 & cover outside jobDir
    const promoDir = path.join(ws, 'promo-dist');
    await fs.mkdir(promoDir, { recursive: true });
    const mp4Path = path.join(promoDir, 'aimake-demo-9x16.mp4');
    const coverPath = path.join(promoDir, 'cover-editorial.png');
    await fs.writeFile(mp4Path, Buffer.from('00000018667479706d703432', 'hex'));
    await fs.writeFile(coverPath, Buffer.from('89504e470d0a1a0a', 'hex'));

    // 1. Direct attachPromoMediaToHandoff
    const mounted = await attachPromoMediaToHandoff(created.jobDir, {
      videoFiles: [mp4Path],
      coverImage: coverPath,
      channels: ['xhs', 'x'],
      campaign: 'promo-v6',
    });
    expect(mounted.mountedVideos).toEqual(['assets/aimake-demo-9x16.mp4']);
    expect(mounted.mountedCover).toBe('assets/cover-editorial.png');

    // 2. MCP tools/list includes aimake_publish_handoff & aimake_publish_draft
    const listResp = (await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' })) as {
      result: { tools: Array<{ name: string }> };
    };
    const toolNames = listResp.result.tools.map((t) => t.name);
    expect(toolNames).toContain('aimake_publish_handoff');
    expect(toolNames).toContain('aimake_publish_draft');

    // 3. MCP aimake_publish_handoff call
    const handoffResp = (await handleMcpRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'aimake_publish_handoff',
        arguments: {
          jobDir: created.jobDir,
          channels: ['xhs', 'x'],
          videoFiles: [mp4Path],
          coverImage: coverPath,
          campaign: 'promo-v6-mcp',
        },
      },
    })) as { result: { content: Array<{ text: string }> } };
    const handoffPayload = JSON.parse(handoffResp.result.content[0]!.text);
    expect(handoffPayload.ok).toBe(true);
    expect(handoffPayload.mountedVideos).toEqual(['assets/aimake-demo-9x16.mp4']);

    // 4. MCP aimake_publish_draft dry-run across x, xhs, wechat
    const draftResp = (await handleMcpRequest({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'aimake_publish_draft',
        arguments: {
          jobDir: created.jobDir,
          channels: ['x', 'xhs', 'wechat'],
          dryRun: true,
        },
      },
    })) as { result: { content: Array<{ text: string }> } };
    const draftPayload = JSON.parse(draftResp.result.content[0]!.text);
    expect(draftPayload.ok).toBe(true);
    expect(draftPayload.outcomes).toHaveLength(3);
    expect(draftPayload.outcomes.every((o: { status: string }) => o.status === 'dry_run')).toBe(true);
  });

  it('supports CLI aimake job bundle and aimake publish --channel x,xhs,wechat --dry-run --json', async () => {
    const ws = await makeTempWorkspace();
    const cli = path.resolve('src/cli.ts');
    const runCli = async (args: string[]) => {
      const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx/esm', cli, ...args], {
        cwd: process.cwd(),
        env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
      });
      return JSON.parse(stdout);
    };

    const initOut = await runCli([
      'job',
      'init',
      'Seller Phase 1 CLI 演练',
      '-w',
      ws,
      '--channels',
      'x,xhs,wechat',
      '--json',
    ]);
    expect(initOut.ok).toBe(true);

    const mp4 = path.join(ws, 'demo.mp4');
    await fs.writeFile(mp4, 'fake-mp4', 'utf8');

    const customBase = ['https:', '', 'chico.aimake.cc'].join('/');
    const bundleOut = await runCli([
      'job',
      'bundle',
      initOut.jobDir,
      '--channels',
      'x,xhs',
      '--video',
      mp4,
      '--campaign',
      'cli-dogfood',
      '--target-url',
      customBase,
      '--json',
    ]);
    expect(bundleOut.ok).toBe(true);
    expect(bundleOut.mountedVideos).toEqual(['assets/demo.mp4']);
    const bundledX = bundleOut.handoff.items.find((i: { channel: string }) => i.channel === 'x');
    expect(bundledX.targetUrl).toContain(`${customBase}/?utm_source=x`);
    expect(bundledX.targetUrl).toContain('utm_campaign=cli-dogfood');
    expect(bundledX.copy.pinnedComment).toContain(`${customBase}/?utm_source=x`);
    expect(bundledX.copy.pinnedComment).toContain('utm_campaign=cli-dogfood');

    const pubOut = await runCli([
      'publish',
      initOut.jobDir,
      '--channel',
      'x,xhs,wechat',
      '--dry-run',
      '--json',
    ]);
    expect(pubOut.ok).toBe(true);
    expect(pubOut.outcomes).toHaveLength(3);
    expect(pubOut.outcomes.map((o: { channel: string }) => o.channel)).toEqual(['x', 'xhs', 'wechat']);
  });

  it('preserves English job locale in pinnedComment when job bundle overrides --campaign or --target-url', async () => {
    const ws = await makeTempWorkspace();
    const { jobDir } = await initJob('English Launch Deck', {
      workspaceDir: ws,
      channels: ['x'],
      locale: 'en',
    });

    const customBase = ['https:', '', 'chico.aimake.cc'].join('/');
    const bundled = await attachPromoMediaToHandoff(jobDir, {
      channels: ['x', 'linkedin'],
      campaign: 'en-launch',
      targetBaseUrl: customBase,
    });

    const xItem = bundled.handoff.items.find((i) => i.channel === 'x');
    const liItem = bundled.handoff.items.find((i) => i.channel === 'linkedin');
    expect(xItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(xItem?.copy.pinnedComment).toContain('utm_campaign=en-launch');
    expect(xItem?.copy.pinnedComment).not.toContain('本组图文使用');
    expect(liItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(liItem?.copy.pinnedComment).toContain('utm_campaign=en-launch');
  });

  it('falls back to job.json locale when draft.deck.md omits frontmatter locale (#161)', async () => {
    const ws = await makeTempWorkspace();
    const { jobDir } = await initJob('Locale Fallback Deck', {
      workspaceDir: ws,
      channels: ['x'],
      locale: 'en',
    });
    await fs.writeFile(
      path.join(jobDir, 'draft.deck.md'),
      '---\ntitle: "Locale Fallback Deck"\n---\n\n# Slide 1\nBody text\n',
      'utf8'
    );
    const bundled = await attachPromoMediaToHandoff(jobDir, {
      channels: ['x', 'linkedin'],
      campaign: 'loc-en',
      targetBaseUrl: 'https://loc.example.com',
    });
    const xItem = bundled.handoff.items.find((i) => i.channel === 'x');
    const liItem = bundled.handoff.items.find((i) => i.channel === 'linkedin');
    expect(xItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(liItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(xItem?.copy.pinnedComment).not.toContain('本组图文使用');
  });

  it('uses job.json locale inside renderJob() when draft.deck.md omits frontmatter locale (#171)', async () => {
    const ws = await makeTempWorkspace();
    const { jobDir } = await initJob('RenderJob Locale Deck', {
      workspaceDir: ws,
      channels: ['x', 'linkedin'],
      locale: 'en',
    });
    await fs.writeFile(
      path.join(jobDir, 'draft.deck.md'),
      '---\ntitle: "RenderJob Locale Deck"\n---\n\n# Slide 1\nBody text\n',
      'utf8'
    );
    await renderJob(jobDir, { formats: ['html', 'wechat'] });
    // Bundle without --campaign / --target-url so renderJob()'s pinnedComment is preserved verbatim
    const bundled = await attachPromoMediaToHandoff(jobDir, { channels: ['x', 'linkedin'] });
    const xItem = bundled.handoff.items.find((i) => i.channel === 'x');
    const liItem = bundled.handoff.items.find((i) => i.channel === 'linkedin');
    expect(xItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(liItem?.copy.pinnedComment).toContain('Compiled locally with');
    expect(xItem?.copy.pinnedComment).not.toContain('本组图文使用');
  });
});
