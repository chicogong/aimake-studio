import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { lookup } from 'node:dns/promises';
import { get as getHttp, type IncomingMessage } from 'node:http';
import { get as getHttps } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export const maxVideoBytes = 300 * 1024 * 1024;
const blocked = new BlockList();
for (const [address, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  blocked.addSubnet(address, bits, 'ipv4');
blocked.addSubnet('2001::', 32, 'ipv6');
blocked.addSubnet('2001:db8::', 32, 'ipv6');
blocked.addSubnet('2002::', 16, 'ipv6');

function isPublicAddress(address: string): boolean {
  return isIP(address) === 4
    ? !blocked.check(address, 'ipv4')
    : /^[23][\da-f]{3}:/i.test(address) && !blocked.check(address, 'ipv6');
}

async function openVideoUrl(url: URL, signal: AbortSignal, redirects = 0): Promise<IncomingMessage> {
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || redirects > 4) {
    throw new Error('请输入公开 HTTP(S) 视频直链。');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const records = await lookup(host, { all: true, verbatim: true });
  if (!records.length || records.some((r) => !isPublicAddress(r.address))) {
    throw new Error('视频直链必须指向公开网络地址。');
  }
  const selected = records[0];
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    const get = url.protocol === 'https:' ? getHttps : getHttp;
    const request = get(
      url,
      {
        signal,
        // Pin the checked address for this connection while keeping the HTTP host and TLS name.
        family: selected.family,
        agent: false,
        lookup: (_hostname, _options, callback) => callback(null, selected.address, selected.family),
      },
      resolve
    );
    request.on('error', reject);
  });
  if ([301, 302, 303, 307, 308].includes(response.statusCode ?? 0) && response.headers.location) {
    response.destroy();
    return openVideoUrl(new URL(response.headers.location, url), signal, redirects + 1);
  }
  if (
    response.statusCode !== 200 ||
    Number(response.headers['content-length']) > maxVideoBytes ||
    /^text\/html/i.test(response.headers['content-type'] ?? '')
  ) {
    response.destroy();
    throw new Error('请提供可直接下载的视频文件（最多 300 MiB）。');
  }
  return response;
}

export async function importVideoFile(input: string, target: string, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  let stream: Readable;
  if (/^https?:\/\//i.test(input)) {
    const timeout = AbortSignal.timeout(120_000);
    stream = await openVideoUrl(new URL(input), signal ? AbortSignal.any([signal, timeout]) : timeout);
  } else {
    const source = await stat(input);
    if (!source.isFile() || source.size > maxVideoBytes) throw new Error('请选择 300 MiB 以内的视频文件。');
    stream = createReadStream(input);
  }
  let bytes = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, next) {
      bytes += chunk.length;
      next(bytes > maxVideoBytes ? new Error('视频超过 300 MiB。') : null, chunk);
    },
  });
  await pipeline(stream, limit, createWriteStream(target, { flags: 'wx', mode: 0o600 }), { signal });
}
