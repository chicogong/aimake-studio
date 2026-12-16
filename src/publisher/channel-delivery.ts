import { prepareWeChatArticle, type ArticleImage } from './channel-article.js';
import { readChannelReceipt, receiptId, runChannelOperation, type ChannelReceipt } from './channel-receipt.js';

type RecordValue = Record<string, unknown>;
function record(value: unknown): RecordValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {};
}
function mediaId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,512}$/.test(value);
}

function runtime(env: NodeJS.ProcessEnv) {
  const testOrigin = env.AIMAKE_CHANNEL_TEST_ORIGIN;
  if (testOrigin && !/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(testOrigin)) throw new Error('渠道测试端点必须为 http://127.0.0.1:端口。');
  const prefix = testOrigin ? 'AIMAKE_TEST_' : 'AIMAKE_';
  function credential(name: string) {
    const value = env[prefix + name];
    if (!value) throw new Error(`当前进程缺少 ${prefix}${name}。`);
    return value;
  }
  return {
    residentSecrets: ['WECHAT_APP_SECRET', 'TELEGRAM_BOT_TOKEN'].map(name => env[prefix + name]).filter((value): value is string => !!value),
    scope: testOrigin || 'platform', environment: testOrigin ? 'local-test' as const : 'platform' as const,
    wechat: testOrigin || 'https://api.weixin.qq.com', telegram: testOrigin || 'https://api.telegram.org', credential,
  };
}

class ChannelError extends Error {
  constructor(readonly code: string, readonly rejected: boolean, readonly retrySeconds?: number) { super(code); }
}

async function post(url: URL, payload: RecordValue | FormData, platform: 'wechat' | 'telegram') {
  const multipart = payload instanceof FormData;
  let response: Response;
  let data: RecordValue;
  try {
    response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: multipart ? undefined : { 'content-type': 'application/json' },
      body: multipart ? payload : JSON.stringify(payload),
    });
  } catch { throw new ChannelError('transport_error', false); }
  try { data = record(await response.json()); }
  catch { throw new ChannelError(`http_${response.status}_unreadable`, false); }
  if (response.status >= 500) throw new ChannelError(`http_${response.status}`, false);
  if (platform === 'wechat' && typeof data.errcode === 'number' && data.errcode !== 0) {
    throw new ChannelError(`wechat_${data.errcode}`, data.errcode > 0);
  }
  if (platform === 'telegram' && data.ok === false && typeof data.error_code === 'number') {
    const retry = record(data.parameters).retry_after;
    throw new ChannelError(`telegram_${data.error_code}`, data.error_code >= 400 && data.error_code < 500,
      typeof retry === 'number' && Number.isSafeInteger(retry) && retry > 0 && retry <= 31_536_000 ? retry : undefined);
  }
  if (!response.ok) throw new ChannelError(`http_${response.status}`, false);
  return data;
}

function failure(receipt: ChannelReceipt, problem: unknown, sideEffect: boolean) {
  const error = problem instanceof ChannelError ? problem : new ChannelError('invalid_response', false);
  receipt.code = error.code;
  receipt.state = receipt.mediaId ? 'draft_unverified' : sideEffect && !error.rejected ? 'unknown' : 'rejected';
  if (error.retrySeconds) receipt.retryAt = new Date(Date.now() + 1000 * error.retrySeconds).toISOString();
}

function fileForm(image: ArticleImage) {
  const form = new FormData();
  form.append('media', new Blob([image.bytes], { type: image.type }), image.type === 'image/jpeg' ? 'image.jpg' : 'image.png');
  return form;
}

function includesCredential(value: string, credentials: string[]) {
  let decoded = value;
  try { decoded = decodeURIComponent(value); } catch { /* Plain article text may have literal percentage signs. */ }
  return credentials.some(secret => value.includes(secret) || decoded.includes(secret));
}

function validImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && ['mmbiz.qpic.cn', 'mmbiz.qlogo.cn'].includes(url.hostname) &&
      !url.username && !url.password && !url.port &&
      ![...url.searchParams.keys()].some(key => /^(?:access_token|appsecret|secret|token)$/i.test(key));
  } catch { return false; }
}

function visibleText(html: string) {
  return html.replace(/>\s+</g, '><').replace(/<\/(?:p|li|h[1-6]|th|td|section|tr|pre|blockquote|div|ul|ol)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '').replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|quot|lt|gt|apos|nbsp));/gi,
    (original, decimal: string, hex: string, name: string) => {
      if (name) return ({ amp: '&', quot: '"', lt: '<', gt: '>', apos: "'", nbsp: ' ' })[name.toLowerCase()] || original;
      const value = decimal ? Number(decimal) : parseInt(hex, 16);
      return Number.isInteger(value) && value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : original;
    }).replace(/\u200b/g, '').replace(/\s+/g, ' ').trim();
}

function readbackMatches(item: RecordValue, article: Awaited<ReturnType<typeof prepareWeChatArticle>>, receipt: ChannelReceipt) {
  if (item.title !== article.title || item.thumb_media_id !== receipt.coverId || typeof item.content !== 'string') return false;
  const text = visibleText(item.content);
  if (!text || text !== visibleText(article.html) || (article.sourceUrl && item.content_source_url !== article.sourceUrl)) return false;
  const expected = [...article.html.matchAll(/<img src="aimake-image:([a-f0-9]{64})"/g)]
    .map(match => receipt.images?.[match[1]]);
  const received = [...item.content.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => {
    const attrs = new Map([...tag.matchAll(/\s(data-src|src)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)]
      .map(([, name, quoted, single]) => [name.toLowerCase(), quoted || single]));
    return attrs.get('data-src') || attrs.get('src');
  });
  const pictureKey = (url?: string) => {
    if (!validImageUrl(url)) return undefined;
    const { hostname, pathname } = new URL(url);
    return hostname + pathname;
  };
  const links = (html: string) => [...html.matchAll(/<a\s[^>]*?\bhref\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)]
    .map(match => (match[1] || match[2]).replaceAll('&amp;', '&'));
  return expected.length === received.length && expected.every((url, index) =>
    !!pictureKey(url) && pictureKey(url) === pictureKey(received[index])) &&
    JSON.stringify(links(article.html)) === JSON.stringify(links(item.content));
}

export async function deliverWeChatDraft(opts: { workspace: string; file: string; account?: string; thumbMediaId?: string; recoverMediaId?: string }, env = process.env) {
  const host = runtime(env);
  const appid = host.credential('WECHAT_APP_ID');
  const secret = host.credential('WECHAT_APP_SECRET');
  if (!/^wx[a-zA-Z0-9]{16}$/.test(appid)) throw new Error('AIMAKE_WECHAT_APP_ID 需要填写公众号 AppID。');
  if (opts.account !== undefined && opts.account !== appid) throw new Error('指定公众号与当前运行时账号不符，请核对 AppID。');
  const article = await prepareWeChatArticle(opts.workspace, opts.file);
  if (opts.recoverMediaId && !mediaId(opts.recoverMediaId)) throw new Error('请输入有效的待核对草稿媒体 ID。');
  if (opts.thumbMediaId && !mediaId(opts.thumbMediaId)) throw new Error('请输入有效的微信永久封面素材 ID。');
  if (!opts.thumbMediaId && !article.images.length) throw new Error('请指定 --thumb-media-id，或在原稿中加入本地 JPEG/PNG 封面。');
  const inputs = [article.title, article.source, article.html, opts.thumbMediaId, opts.recoverMediaId].filter((value): value is string => !!value);
  if (inputs.some(value => includesCredential(value, host.residentSecrets))) throw new Error('稿件或素材 ID 含有运行时凭证，请先移除。');
  // Include the actual illustration bytes, even when the source file refers to them by relative path.
  const id = receiptId([host.scope, 'wechat-draft', appid, article.sourceHash, article.html, opts.thumbMediaId || 'first-image']);
  return runChannelOperation(opts.workspace, {
    id, channel: 'wechat-draft', environment: host.environment, recipient: appid, title: article.title,
    source: article.source, sourceHash: article.sourceHash, coverId: opts.thumbMediaId,
  }, async (receipt, save) => {
    const recovering = receipt.state === 'unknown' && receipt.step === 'draft_add' && !!opts.recoverMediaId;
    if (opts.recoverMediaId && !recovering) throw new Error('只有建稿结果未知的回执可以指定媒体 ID 重新核对。');
    let writing = false;
    async function startWrite(step: string) {
      receipt.step = step;
      receipt.state = 'unknown';
      await save(); // Persist the ambiguous state before issuing a non-idempotent request.
      writing = true;
    }
    try {
      receipt.step = 'stable_token';
      const auth = await post(new URL('/cgi-bin/stable_token', host.wechat), {
        grant_type: 'client_credential', appid, secret, force_refresh: false,
      }, 'wechat');
      if (typeof auth.access_token !== 'string' || !auth.access_token) throw new ChannelError('missing_access_token', true);
      const secrets = [...host.residentSecrets, auth.access_token];
      if (inputs.some(value => includesCredential(value, secrets))) throw new ChannelError('credential_in_draft', true);
      const endpoint = (route: string) => {
        const url = new URL('/cgi-bin/' + route, host.wechat);
        url.searchParams.set('access_token', auth.access_token as string);
        return url;
      };
      if (!receipt.mediaId && !recovering) {
        receipt.images ??= {};
        for (const image of article.images) {
          if (receipt.images[image.digest]) continue;
          await startWrite('upload_body_image');
          const result = await post(endpoint('media/uploadimg'), fileForm(image), 'wechat');
          if (!validImageUrl(result.url) || includesCredential(result.url, secrets)) throw new ChannelError('invalid_image_url', false);
          receipt.images[image.digest] = result.url;
          writing = false;
          receipt.state = 'preparing';
          await save();
        }
        const html = article.html.replace(/src="aimake-image:([a-f0-9]{64})"/g,
          (_, digest: string) => `src="${receipt.images![digest].replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`);
        if ([...html].length >= 20_000 || Buffer.byteLength(html) >= 1024 * 1024) throw new ChannelError('article_too_long', true);
        if (!receipt.coverId) {
          await startWrite('upload_cover');
          const url = endpoint('material/add_material');
          url.searchParams.set('type', 'image');
          const result = await post(url, fileForm(article.images[0]), 'wechat');
          if (!mediaId(result.media_id) || includesCredential(result.media_id, secrets)) throw new ChannelError('missing_cover_id', false);
          receipt.coverId = result.media_id;
          writing = false;
          receipt.state = 'preparing';
          await save();
        }
        await startWrite('draft_add');
        const result = await post(endpoint('draft/add'), { articles: [{
          article_type: 'news', title: article.title, content: html, thumb_media_id: receipt.coverId,
          ...(article.sourceUrl ? { content_source_url: article.sourceUrl } : {}),
        }] }, 'wechat');
        if (!mediaId(result.media_id) || includesCredential(result.media_id, secrets)) throw new ChannelError('missing_draft_id', false);
        receipt.mediaId = result.media_id;
        writing = false;
        receipt.state = 'draft_unverified';
        await save();
      }
      receipt.step = 'draft_get';
      const candidate = recovering ? opts.recoverMediaId : receipt.mediaId;
      const readback = await post(endpoint('draft/get'), { media_id: candidate }, 'wechat');
      const item = Array.isArray(readback.news_item) && readback.news_item.length === 1 ? record(readback.news_item[0]) : {};
      if (!readbackMatches(item, article, receipt)) {
        throw new ChannelError('draft_readback_mismatch', false);
      }
      receipt.mediaId = candidate;
      receipt.state = 'draft_saved';
    } catch (error) {
      if (error instanceof ChannelError && error.code === 'credential_in_draft') throw new Error('稿件或素材 ID 含有运行时凭证，请先移除。');
      failure(receipt, error, writing);
      if (recovering) {
        receipt.state = 'unknown';
        receipt.step = 'draft_add';
      }
    }
  }, !!opts.recoverMediaId);
}

export async function notifyTelegram(opts: { workspace: string; draft: string; chatId: string }, env = process.env) {
  const host = runtime(env);
  const token = host.credential('TELEGRAM_BOT_TOKEN');
  const bot = /^(\d+):[a-zA-Z0-9_-]+$/.exec(token)?.[1];
  if (!bot || !/^-?[1-9]\d*$/.test(opts.chatId) || !Number.isSafeInteger(Number(opts.chatId))) {
    throw new Error('请检查 Telegram bot token 与收件人的数字 chat ID。');
  }
  const draft = await readChannelReceipt(opts.workspace, opts.draft);
  if (draft.channel !== 'wechat-draft' || draft.state !== 'draft_saved' || draft.environment !== host.environment ||
      !mediaId(draft.mediaId)) throw new Error('通知需要同一环境中已回读的公众号草稿回执。');
  if ([draft.title, draft.mediaId, draft.source].some(value => includesCredential(value, host.residentSecrets))) throw new Error('草稿回执含有机器人凭证，请先核对。');
  const id = receiptId([host.scope, 'telegram', bot, opts.chatId, draft.id]);
  const content = `公众号草稿已保存，等待审核。《${draft.title}》\n草稿媒体 ID：${draft.mediaId}`;
  return runChannelOperation(opts.workspace, {
    id, channel: 'telegram', environment: host.environment, recipient: opts.chatId, parentReceipt: draft.id,
    title: draft.title, source: draft.source, sourceHash: draft.sourceHash,
  }, async (receipt, save) => {
    receipt.step = 'sendMessage';
    receipt.state = 'unknown';
    await save();
    try {
      const response = await post(new URL(`/bot${token}/sendMessage`, host.telegram), { chat_id: opts.chatId, text: content }, 'telegram');
      const message = record(response.result);
      if (response.ok !== true || !Number.isSafeInteger(message.message_id) || Number(message.message_id) <= 0 ||
        String(record(message.chat).id) !== opts.chatId || message.text !== content) throw new ChannelError('message_receipt_mismatch', false);
      receipt.messageId = Number(message.message_id);
      receipt.state = 'notified';
    } catch (error) { failure(receipt, error, true); }
  });
}
