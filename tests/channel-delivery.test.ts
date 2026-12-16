import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { deliverWeChatDraft, notifyTelegram } from '../src/publisher/channel-delivery.js';
import { readChannelReceipt } from '../src/publisher/channel-receipt.js';

const run = promisify(execFile);
const sample = path.resolve('examples/news-cygnus-xl');
let workspace: string, file: string, env: NodeJS.ProcessEnv, server: http.Server, origin: string;
let routes: string[], articles: Array<Record<string, string>>, images: Buffer[];
let simulate: 'none' | 'reject' | 'unknown' | 'read-failed' | 'mismatch' | 'wrong-image' | 'wrong-chat' | 'rate-limit' | 'no-id' | 'swapped-images' | 'changed-link' | 'secret-image' | 'secret-draft';
const account = 'wx' + '123456789abcdef0';
const botToken = '12345:' + 'test-bot-password';
const accessToken = 'ephemeral-access';
const appSecret = 'runtime-app-secret';
const opts = () => ({ workspace, file });
const notify = (draft: string) => notifyTelegram({ workspace, draft, chatId: '-1234' }, env);
const count = (route: string) => routes.filter(entry => entry === route).length;

beforeEach(async () => {
  workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-channel-'));
  file = 'story.md';
  await fs.writeFile(path.join(workspace, file), '# 临时栏目\n\n一条已经核对的事实。');
  simulate = 'none';
  routes = []; articles = []; images = [];
  server = http.createServer(async (req, res) => {
    const url = new URL(req.url!, 'http://127.0.0.1');
    const part: Buffer[] = [];
    for await (const chunk of req) part.push(Buffer.from(chunk));
    const body = Buffer.concat(part);
    const route = url.pathname.startsWith('/bot') ? 'sendMessage' : url.pathname.replace('/cgi-bin/', '');
    routes.push(route);
    const json = () => JSON.parse(body.toString('utf8'));
    const send = (value: unknown, status = 200) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    if (req.method !== 'POST') return send({ error: 'method' }, 405);
    if (route === 'sendMessage') {
      if (url.pathname !== '/bot' + botToken + '/sendMessage') return send({ ok: false, error_code: 401 }, 401);
      if (simulate === 'rate-limit') return send({ ok: false, error_code: 429, description: appSecret, parameters: { retry_after: 20 } }, 429);
      const { chat_id, text } = json();
      return send({ ok: true, result: { message_id: 189, text, chat: { id: simulate === 'wrong-chat' ? 1 : Number(chat_id) } } });
    }
    if (route === 'stable_token') {
      const { grant_type, secret, appid, force_refresh } = json();
      if (grant_type !== 'client_credential' || secret !== appSecret || appid !== account || force_refresh !== false) return send({ errcode: 40125, errmsg: appSecret });
      return send({ access_token: accessToken, expires_in: 7200 });
    }
    if (url.searchParams.get('access_token') !== accessToken) return send({ errcode: 40014 });
    if (route === 'media/uploadimg' || route === 'material/add_material') {
      if (!req.headers['content-type']?.startsWith('multipart/form-data; boundary=') || !body.includes('name="media"') ||
        !body.includes(Buffer.from([0xff, 0xd8, 0xff]))) return send({ errcode: 40004 });
      if (route === 'material/add_material') return send(url.searchParams.get('type') === 'image' ? { media_id: 'cover-id' } : { errcode: 40004 });
      if (simulate === 'secret-image') return send({ url: 'https://mmbiz.qpic.cn/body/photo?access_token=' + accessToken });
      images.push(body);
      return send({ url: `https://mmbiz.qpic.cn/mmbiz_jpg/photo-${images.length}/0?wx_fmt=jpeg` });
    }
    if (route === 'draft/add') {
      if (simulate === 'reject') return send({ errcode: 40007, errmsg: appSecret + accessToken });
      const [article] = json().articles;
      if (!article.title || !article.content || !article.thumb_media_id) return send({ errcode: 40035 });
      articles.push(article);
      if (simulate === 'secret-draft') return send({ media_id: accessToken });
      if (simulate === 'unknown') return req.socket.destroy();
      return send(simulate === 'no-id' ? {} : { media_id: 'draft-' + articles.length });
    }
    if (route === 'draft/get') {
      if (simulate === 'read-failed') return send({ errcode: -1, errmsg: accessToken });
      const i = Number(json().media_id.split('-')[1]) - 1;
      const article = { ...articles[i] };
      if (simulate === 'mismatch') article.content = '这是另一篇正文';
      if (simulate === 'wrong-image') article.content = article.content.replaceAll('/mmbiz_jpg/photo-2/0', '/removed');
      if (simulate === 'swapped-images') article.content = article.content.replaceAll(/photo-([12])/g, (_, n) => n === '1' ? 'photo-2' : 'photo-1');
      if (simulate === 'changed-link') article.content = article.content.replace('href="https://example.org/evidence"', 'href="https://example.org/other"');
      return send({ news_item: [article] });
    }
    send({}, 404);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address !== 'object') throw new Error('Missing local address');
  origin = 'http://127.0.0.1:' + address.port;
  env = { AIMAKE_CHANNEL_TEST_ORIGIN: origin, AIMAKE_TEST_WECHAT_APP_ID: account, AIMAKE_TEST_WECHAT_APP_SECRET: appSecret, AIMAKE_TEST_TELEGRAM_BOT_TOKEN: botToken };
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>(resolve => server.close(() => resolve()));
  await fs.rm(workspace, { recursive: true, force: true });
});

describe('native drafts and Telegram delivery via controlled HTTP', () => {
  it('runs the real CLI over both protocols with a two-photo edition, checked remote IDs and offline receipts', async () => {
    const journal = path.join(workspace, '科技图刊');
    const cliEntry = process.env.AIMAKE_TEST_CHANNEL_CLI ? [process.env.AIMAKE_TEST_CHANNEL_CLI] : ['--import', 'tsx', 'src/cli.ts'];
    await run(process.execPath, [...cliEntry, 'workspace', 'init', journal, '--starter', 'tech-journal', '--json'], { env: {PATH: process.env.PATH} });
    const approved = 'decks/cygnus/xiaohongshu.deck.md';
    for (const host of ['.agents', '.claude']) {
      const instructions = await fs.readFile(path.join(journal, host, 'skills', 'aimake-deliver-narrator/SKILL.md'), 'utf8');
      expect(instructions).toContain('aimake channel wechat-draft ' + approved);
      expect(instructions).toContain('separately requests a notification');
    }
    const cli = async (args: string[], credentials = env) => JSON.parse((await run(process.execPath,
      [...cliEntry, 'channel', ...args, '--workspace', journal, '--json'],
      { env: { PATH: process.env.PATH, ...credentials } })).stdout);
    const draft = await cli(['wechat-draft', approved, '--account', account]);
    expect(draft).toMatchObject({ title: '空间站的货单', state: 'draft_saved', environment: 'local-test', mediaId: 'draft-1', coverId: 'cover-id' });
    expect(routes).toEqual(['stable_token', 'media/uploadimg', 'media/uploadimg', 'material/add_material', 'draft/add', 'draft/get']);
    expect(articles[0].content).toContain('Ohalo III 种植装置。摄影 NASA');
    expect(articles[0].content).toContain('https://mmbiz.qpic.cn/mmbiz_jpg/photo-2/0');
    expect(articles[0].content).not.toMatch(/aimake-image|\.\/assets\/|data:image/);
    expect(articles[0].content_source_url).toContain('www.nasa.gov');
    const msg = await cli(['telegram-notify', draft.id, '--chat-id=-1234']);
    expect(msg).toMatchObject({ state: 'notified', messageId: 189, recipient: '-1234', parentReceipt: draft.id });
    expect(await cli(['status', msg.id], {})).toEqual(msg);
    expect(await cli(['wechat-draft', approved, '--account', account])).toEqual(draft);
    expect(await cli(['telegram-notify', draft.id, '--chat-id=-1234'])).toEqual(msg);
    expect(count('sendMessage')).toBe(1);
    expect(count('draft/add')).toBe(1);
    for (const r of [draft, msg]) {
      const stored = await fs.readFile(path.join(journal, '.aimake/channel-receipts', r.id, 'receipt.json'), 'utf8');
      for (const value of [botToken, appSecret, accessToken, workspace]) expect(stored).not.toContain(value);
    }
  }, 60_000);

  it('deduplicates concurrent jobs but gives changed image bytes or text a new revision', async () => {
    await fs.cp(sample, path.join(workspace, 'issue'), { recursive: true });
    file = 'issue/xiaohongshu.deck.md';
    const [a, b] = await Promise.all([deliverWeChatDraft(opts(), env), deliverWeChatDraft(opts(), env)]);
    expect(b.id).toBe(a.id);
    expect(count('draft/add')).toBe(1);
    await fs.copyFile(path.join(workspace, 'issue/assets/ohalo.jpg'), path.join(workspace, 'issue/assets/launch.jpg'));
    const photoRevision = await deliverWeChatDraft(opts(), env);
    expect(photoRevision.id).not.toBe(a.id);
    expect(photoRevision.mediaId).toBe('draft-2');
    await fs.appendFile(path.join(workspace, file), '\n补充编辑手记。');
    expect((await deliverWeChatDraft(opts(), env)).id).not.toBe(photoRevision.id);
  });

  it('retries only readback with the known media ID after a failed read or mismatched body', async () => {
    const input = { ...opts(), thumbMediaId: 'existing' };
    simulate = 'read-failed';
    const a = await deliverWeChatDraft(input, env);
    expect(a).toMatchObject({ state: 'draft_unverified', step: 'draft_get', mediaId: 'draft-1' });
    await expect(notify(a.id)).rejects.toThrow('已回读');
    simulate = 'mismatch';
    expect((await deliverWeChatDraft(input, env)).code).toBe('draft_readback_mismatch');
    simulate = 'none';
    expect((await deliverWeChatDraft(input, env)).state).toBe('draft_saved');
    expect(count('draft/add')).toBe(1);
    expect(count('draft/get')).toBe(3);
  });

  it.each(['wrong-image', 'swapped-images'] as const)('detects missing and reordered photographs (%s)', async mode => {
    await fs.cp(sample, path.join(workspace, 'issue'), { recursive: true });
    simulate = mode;
    expect(await deliverWeChatDraft({workspace, file:'issue/xiaohongshu.deck.md'}, env)).toMatchObject({state:'draft_unverified', code:'draft_readback_mismatch'});
  });

  it.each(['unknown', 'no-id'] as const)('blocks further writes after an ambiguous create (%s)', async mode => {
    simulate = mode;
    const input = { ...opts(), thumbMediaId: 'existing' };
    const a = await deliverWeChatDraft(input, env);
    expect(a).toMatchObject({ state: 'unknown', step: 'draft_add' });
    simulate = 'none';
    expect(await deliverWeChatDraft(input, env)).toEqual(a);
    expect(count('draft/add')).toBe(1);
    expect(articles).toHaveLength(1);
    const wrong = await deliverWeChatDraft({ ...input, recoverMediaId: 'draft-99' }, env);
    expect(wrong).toMatchObject({ state: 'unknown', code: 'draft_readback_mismatch' });
    const recovered = await deliverWeChatDraft({ ...input, recoverMediaId: 'draft-1' }, env);
    expect(recovered).toMatchObject({ state: 'draft_saved', mediaId: 'draft-1' });
    expect(count('draft/add')).toBe(1);
  });

  it('permits retry after an explicit rejection and keeps Telegram rate limits and uncertain delivery distinct', async () => {
    const input = { ...opts(), thumbMediaId: 'existing' };
    simulate = 'reject';
    const a = await deliverWeChatDraft(input, env);
    expect(a).toMatchObject({ state: 'rejected', code: 'wechat_40007' });
    expect(JSON.stringify(a)).not.toContain(appSecret);
    simulate = 'none';
    const draft = await deliverWeChatDraft(input, env);
    expect(draft.state).toBe('draft_saved');
    simulate = 'rate-limit';
    const limited = await notify(draft.id);
    expect(limited).toMatchObject({ state: 'rejected', code: 'telegram_429' });
    expect(Date.parse(limited.retryAt!)).toBeGreaterThan(Date.now());
    expect(await notify(draft.id)).toEqual(limited);
    expect(count('sendMessage')).toBe(1);
    simulate = 'wrong-chat';
    const other = { workspace, draft: draft.id, chatId: '89' };
    const uncertain = await notifyTelegram(other, env);
    expect(uncertain).toMatchObject({ state: 'unknown', code: 'message_receipt_mismatch' });
    expect(await notifyTelegram(other, env)).toEqual(uncertain);
    expect(count('sendMessage')).toBe(2);
  });

  it('checks the chosen account before networking and rejects changed evidence links during readback', async () => {
    await fs.writeFile(path.join(workspace, file), '# Research\n\n# Evidence preserved\n\n[Evidence](https://example.org/evidence)');
    const input = { ...opts(), thumbMediaId: 'cover' };
    await expect(deliverWeChatDraft({ ...input, account: 'wx-another' }, env)).rejects.toThrow('账号不符');
    expect(routes).toEqual([]);
    simulate = 'changed-link';
    expect(await deliverWeChatDraft(input, env)).toMatchObject({ state: 'draft_unverified', code: 'draft_readback_mismatch' });
    expect(articles[0].content).toContain('Evidence preserved');
  });

  it.each(['secret-image', 'secret-draft'] as const)('keeps echoed credentials out of receipts and notifications (%s)', async mode => {
    await fs.cp(sample, path.join(workspace, 'issue'), { recursive: true });
    simulate = mode;
    const receipt = await deliverWeChatDraft({ workspace, file: 'issue/xiaohongshu.deck.md' }, env);
    expect(receipt.state).toBe('unknown');
    const saved = JSON.stringify(await readChannelReceipt(workspace, receipt.id));
    expect(saved).not.toContain(accessToken);
    expect(saved).not.toContain(appSecret);
    await expect(notify(receipt.id)).rejects.toThrow('已回读');
    expect(count('sendMessage')).toBe(0);
  });

  it('keeps structured editorial facts in the remote article', async () => {
    file = 'evidence.deck.md';
    await fs.writeFile(path.join(workspace, file), [
      '---', 'title: 实验记录', '---', '# 观察', '', '| 项目 | 测量 |', '| --- | --- |', '| 光谱 | 640 nm |', '',
      '```chart', '- Probe A: 42', '```', '', '```steps', '1. 取样', '```', '',
      '```timeline', '- 10:00 | 到达 | 完成记录', '```', '', '```grid', '- 细节 | 第二份观察', '```',
    ].join('\n'));
    expect((await deliverWeChatDraft({ ...opts(), thumbMediaId: 'cover' }, env)).state).toBe('draft_saved');
    for (const fact of ['640 nm', 'Probe A', '42', '取样', '到达', '第二份观察']) expect(articles[0].content).toContain(fact);
  });

  it('stops before upload when an illustration was omitted or draft content contains a running credential', async () => {
    const input = { ...opts(), thumbMediaId: 'cover' };
    await fs.writeFile(path.join(workspace, file), '# Report\n\nInline ![picture](./image.jpg) in a paragraph');
    await expect(deliverWeChatDraft(input, env)).rejects.toThrow('找不到稿件引用的本地图片');
    await fs.writeFile(path.join(workspace, file), '# ' + botToken + '\n\nParagraph');
    await expect(deliverWeChatDraft(input, env)).rejects.toThrow('含有运行时凭证');
    expect(routes).toEqual([]);
    await fs.writeFile(path.join(workspace, file), '# ' + accessToken + '\n\nParagraph');
    await expect(deliverWeChatDraft(input, env)).rejects.toThrow('含有运行时凭证');
    expect(routes).toEqual(['stable_token']);
    expect((await fs.readdir(path.join(workspace, '.aimake'), {recursive: true})).some(name => name.endsWith('receipt.json'))).toBe(false);
  });

  it('uses only sandbox credentials for loopback tests and confines media and receipts to the workspace', async () => {
    await expect(deliverWeChatDraft(opts(), { AIMAKE_CHANNEL_TEST_ORIGIN: origin, AIMAKE_WECHAT_APP_ID: account })).rejects.toThrow('AIMAKE_TEST_WECHAT_APP_ID');
    await expect(deliverWeChatDraft(opts(), { ...env, AIMAKE_CHANNEL_TEST_ORIGIN: 'https://example.org' })).rejects.toThrow('127.0.0.1');
    await fs.writeFile(path.join(workspace, file), '# 图片\n\n![外链](https://example.org/test.jpg)');
    await expect(deliverWeChatDraft(opts(), env)).rejects.toThrow('本地 JPEG');
    await expect(readChannelReceipt(workspace, '../outside')).rejects.toThrow('有效');
    expect(routes).toEqual([]);
  });
});
