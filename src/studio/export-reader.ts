import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';

interface ReaderScope {
  directory: string;
  singleFile?: string;
  directoryDev: number;
  directoryIno: number;
}

type ServeAsset = (req: http.IncomingMessage, res: http.ServerResponse, directory: string, relative: string) => Promise<void>;

const readerContentTypes: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm',
  '.webm': 'video/webm', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.vtt': 'text/vtt; charset=utf-8', '.zip': 'application/zip', '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

export function readerContentType(file: string, fallback: string): string {
  return readerContentTypes[path.extname(file).toLowerCase()] ?? fallback;
}

// One listener serves per-work origins. The browser resolves *.localhost on loopback.
// A file at the top of exports/ has no private directory, so it grants access only to itself.
export class ExportReaders {
  private readonly hosts = new Map<string, ReaderScope>();
  private readonly sites = new Map<string, string>();
  private readonly server: http.Server;
  private port?: Promise<number>;
  private closed = false;
  private generation = 0;

  constructor(private readonly serve: ServeAsset) {
    this.server = http.createServer((req, res) => {
      this.handle(req, res).catch(() => {
        if (res.headersSent) res.destroy();
        else { res.writeHead(404); res.end(); }
      });
    });
  }

  async open(exportBase: string, realFile: string): Promise<string> {
    const generation = this.generation;
    const directory = path.dirname(realFile);
    const root = await fs.realpath(exportBase);
    const rel = path.relative(root, realFile);
    if (path.isAbsolute(rel) || rel.split(path.sep).some(part => !part || part.startsWith('.'))) {
      throw new Error('请选择导出目录中的作品。');
    }
    const filename = path.basename(realFile);
    const singleFile = directory === root ? filename : undefined;
    const key = singleFile ? realFile : directory;
    const info = await fs.stat(directory);
    if (this.closed || generation !== this.generation) throw new Error('工作区已关闭。');
    this.port ??= this.listen().catch(error => {
      this.port = undefined;
      throw error;
    });
    const port = await this.port;
    if (this.closed || generation !== this.generation) throw new Error('工作区已切换。');
    let host = this.sites.get(key);
    if (host) {
      const old = this.hosts.get(host);
      if (old?.directoryDev !== info.dev || old.directoryIno !== info.ino) {
        this.hosts.delete(host);
        host = undefined;
      }
    }
    if (!host) {
      host = 'work-' + randomBytes(18).toString('hex') + '.localhost:' + port;
      this.sites.set(key, host);
      this.hosts.set(host, { directory, singleFile, directoryDev: info.dev, directoryIno: info.ino });
    }
    return 'http://' + host + '/' + encodeURIComponent(filename);
  }

  private listen(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => {
        this.server.off('error', reject);
        resolve((this.server.address() as AddressInfo).port);
      });
    });
  }

  private async handle(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', [
      "default-src 'self' data: blob:", "script-src 'self' 'unsafe-inline' blob:",
      "style-src 'self' 'unsafe-inline' data:", "img-src 'self' data: blob: https:",
      "connect-src 'self' data: blob:", "worker-src blob:", "object-src 'none'",
      "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'",
    ].join('; '));

    const host = req.headers.host;
    const scope = host && this.hosts.get(host);
    if (!scope || req.headers['service-worker'] || (req.headers.origin && req.headers.origin !== 'http://' + host)) {
      res.writeHead(403); res.end(); return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return;
    }
    const url = new URL(req.url ?? '/', 'http://' + host);
    const parts = url.pathname.slice(1).split('/').map(decodeURIComponent);
    if (parts.at(-1) === '') parts[parts.length - 1] = 'index.html';
    if (url.host !== host || parts.some(part => !part || part.startsWith('.') || /[\\/\0]/.test(part))) {
      res.writeHead(404); res.end(); return;
    }
    const relative = parts.join('/');
    if (scope.singleFile && relative !== scope.singleFile) { res.writeHead(404); res.end(); return; }

    // A work folder can be moved or replaced while its reader tab is open.
    const info = await fs.lstat(scope.directory);
    if (!info.isDirectory() || info.dev !== scope.directoryDev || info.ino !== scope.directoryIno ||
        (await fs.realpath(scope.directory)) !== scope.directory || this.hosts.get(host) !== scope) {
      res.writeHead(410); res.end(); return;
    }
    await this.serve(req, res, scope.directory, relative);
  }

  invalidate(): void {
    this.generation++;
    this.hosts.clear();
    this.sites.clear();
    this.server.closeAllConnections();
  }

  async close(): Promise<void> {
    this.closed = true;
    this.invalidate();
    if (this.port) {
      await this.port.catch(() => {});
      if (this.server.listening) await new Promise<void>(resolve => this.server.close(() => resolve()));
    }
  }
}
