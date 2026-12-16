import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDeckSlideSourceRanges, parseDeckMarkdown } from '../renderer/deck-parser.js';
import { getTemplatesRootDir } from '../renderer/html-compiler.js';
import { renderMermaidSvg } from '../renderer/mermaid-svg.js';
import { installMarketplaceItem, MARKETPLACE_DEFAULT_VERSION, parseItemSpec } from './registry.js';

interface MarketResource {
  id: string;
  kind: 'photo' | 'component';
  title: string;
  description: string;
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  usage: string;
  file: string;
  sha256: string;
}

const resources: MarketResource[] = [
  {
    id: 'nasa-ohalo', kind: 'photo', title: '太空菜园的实验舱',
    description: 'Ohalo III 实验装置实拍。可插入摄影页，配上自己的观察和图注。',
    author: 'NASA', sourceUrl: 'https://science.nasa.gov/science-research/biological-physical-sciences/nasas-ng-25-mission-to-launch-pioneering-space-crops-research/',
    license: 'NASA 媒体使用指南', licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    usage: '用于信息传播和教育时保留 NASA 署名。商业宣传另见原指南。',
    file: 'examples/news-cygnus-xl/assets/ohalo.jpg',
    sha256: '39c4e38780b74ef006254f89f8333666541658451eb987a137156a899aaac13e',
  },
  {
    id: 'mermaid-request-flow', kind: 'component', title: '请求分流图',
    description: '用一张图解释客户端、缓存与服务的关系。插入后可改节点文字和连线。',
    author: 'Mermaid · Aimake 中文适配', sourceUrl: 'https://mermaid.js.org/syntax/flowchart.html',
    license: 'MIT', licenseUrl: 'https://github.com/mermaid-js/mermaid/blob/develop/LICENSE',
    usage: '支持修改和再分发。原版权及许可声明随组件写入 Markdown 原稿。',
    file: 'examples/market-resources/request-flow.md',
    sha256: '3b5d6307026455dc3501eaef2dc3a4adfb2424d0b1f3e407a7ec03b2d8da500b',
  },
];

export class MarketResourceError extends Error {
  constructor(readonly statusCode: number, message: string) { super(message); }
}

export function findMarketResourceSpec(spec: string) {
  const { id, requestedVersion } = parseItemSpec(spec);
  const item = resources.find(entry => entry.id === id);
  if (item && requestedVersion && requestedVersion !== MARKETPLACE_DEFAULT_VERSION) {
    throw new MarketResourceError(404, '资源版本不存在');
  }
  return item;
}

export function getMarketResource(id: string): MarketResource {
  const item = resources.find(candidate => candidate.id === id);
  if (!item) throw new MarketResourceError(404, '找不到这项资源');
  return item;
}

function digest(bytes: Buffer) { return createHash('sha256').update(bytes).digest('hex'); }

// Each installation is a single, version-verified file. Independent items can be installed concurrently.
async function installedFile(workspace: string, item: MarketResource, create = false) {
  let dir = await fs.realpath(workspace);
  for (const part of ['.aimake', 'installed-resources']) {
    dir = path.join(dir, part);
    if (create) await fs.mkdir(dir).catch((err) => { if (err.code !== 'EEXIST') throw err; });
    const stat = await fs.lstat(dir).catch((err) => { if (err.code !== 'ENOENT') throw err; });
    if (stat && !stat.isDirectory()) throw new MarketResourceError(409, '资源安装目录须位于当前工作区');
  }
  return path.join(dir, item.id + path.extname(item.file));
}

async function installedBytes(workspace: string, item: MarketResource) {
  const file = await installedFile(workspace, item).catch(err => {
    if (err.code !== 'ENOENT') throw err;
  });
  if (!file) return;
  const stat = await fs.lstat(file).catch((err) => { if (err.code !== 'ENOENT') throw err; });
  if (!stat) return;
  if (!stat.isFile() || stat.size > 10 * 1024 * 1024) throw new MarketResourceError(409, '已安装文件有本地变更，请先移出安装目录');
  const bytes = await fs.readFile(file);
  if (digest(bytes) !== item.sha256) throw new MarketResourceError(409, '已安装文件有本地变更，请先移出安装目录');
  return bytes;
}

function resourceDetails(item: MarketResource) {
  const { file, ...details } = item;
  return { ...details, version: MARKETPLACE_DEFAULT_VERSION };
}

function matchingResources(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return resources.filter(item => words.every(word => [item.id, item.title, item.description, item.author, item.license,
    item.kind === 'photo' ? '摄影 科技素材' : '版式组件'].join(' ').toLowerCase().includes(word)));
}

export function searchMarketResources(query = '') {
  return matchingResources(query).map(resourceDetails);
}

function installedRelativePath(item: MarketResource) {
  return path.posix.join('.aimake', 'installed-resources', item.id + path.extname(item.file));
}

export async function listMarketResources(workspace: string, query = '') {
  return Promise.all(matchingResources(query).map(async item => {
    const status = await installedBytes(workspace, item).then(bytes => bytes ? 'installed' : 'available', err => {
      if (err instanceof MarketResourceError) return 'modified';
      throw err;
    });
    return { ...resourceDetails(item), status, relativePath: status === 'available' ? undefined : installedRelativePath(item) };
  }));
}

async function bundledBytes(root: string, item: MarketResource) {
  const bytes = await fs.readFile(path.join(root, item.file));
  if (digest(bytes) !== item.sha256) throw new MarketResourceError(409, '资源包校验失败，请检查 Aimake 安装文件');
  return bytes;
}

export async function previewMarketResource(root: string, item: MarketResource) {
  const bytes = await bundledBytes(root, item);
  if (item.kind === 'photo') return { type: 'image/jpeg', bytes };
  const code = parseDeckMarkdown(bytes.toString('utf8')).slides[0].diagram?.code;
  if (!code) throw new MarketResourceError(422, '无法读取组件的流程图');
  return { type: 'image/svg+xml', bytes: Buffer.from(renderMermaidSvg(code, { forceDirection: 'TD' })) };
}

export async function installMarketResource(root: string, workspace: string, item: MarketResource) {
  const receipt = { ...resourceDetails(item), resolvedType: item.kind, relativePath: installedRelativePath(item), verified: true };
  if (await installedBytes(workspace, item)) return receipt;
  const bytes = await bundledBytes(root, item);
  await fs.mkdir(workspace, { recursive: true });
  const file = await installedFile(workspace, item, true);
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temp, bytes, { flag: 'wx' });
    await fs.link(temp, file).catch(async err => {
      if (err.code !== 'EEXIST' || !await installedBytes(workspace, item)) throw err;
    });
  } finally {
    await fs.rm(temp, { force: true });
  }
  return receipt;
}

/** CLI and MCP accept the same versioned resource, pack and template specs. */
export async function installMarketSelection(spec: string, workspace: string) {
  const item = findMarketResourceSpec(spec);
  return item ? installMarketResource(path.dirname(getTemplatesRootDir()), workspace, item) : installMarketplaceItem(spec, workspace);
}

export async function removeMarketResource(workspace: string, item: MarketResource) {
  if (!await installedBytes(workspace, item)) return false;
  await fs.rm(await installedFile(workspace, item), { force: true });
  return true;
}

export async function insertMarketResource(
  workspace: string, item: MarketResource, markdown: string, after: number,
  storePhoto: (bytes: Buffer) => Promise<string>,
) {
  const range = getDeckSlideSourceRanges(markdown)[after];
  if (!range) throw new MarketResourceError(409, '请先选择作品中的一页');
  const bytes = await installedBytes(workspace, item);
  if (!bytes) throw new MarketResourceError(409, '请先将资源安装到当前工作区');
  let page: string;
  if (item.kind === 'photo') {
    const rel = await storePhoto(bytes);
    page = `<!-- layout: bullets | eyebrow: Ohalo III | cite-label: NASA · JSC2026E415098 | cite: ${item.sourceUrl} -->\n\n# ${item.title}\n\n![Ohalo III 实验装置，摄影 NASA，图号 JSC2026E415098](${rel})`;
  } else {
    page = bytes.toString('utf8').trim();
  }
  const text = '\n\n---\n\n' + page;
  return { start: range.end, end: range.end, text: markdown.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text };
}
