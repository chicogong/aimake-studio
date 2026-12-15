import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { handleMcpRequest } from '../src/mcp/mcp-server.js';
import {
  getMarketResource, insertMarketResource, installMarketResource, listMarketResources, removeMarketResource,
} from '../src/marketplace/resources.js';

const component = getMarketResource('mermaid-request-flow');
let workspace: string;
beforeEach(async () => { workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-resource-')); });
afterEach(async () => { await fs.rm(workspace, { recursive: true, force: true }); });

it('keeps original CRLF, YAML, code fences and source notes when inserting in the middle of a deck', async () => {
  await Promise.all(Array.from({ length: 3 }, () => installMarketResource(process.cwd(), workspace, component)));
  const first = '---\r\ntitle: 资料\r\ntags: [one, two]\r\n---\r\n\r\n# 原稿\r\n\r\n```txt\r\n---\r\n```';
  const tail = '\r\n\r\n---\r\n\r\n# 来源\r\n\r\n<!-- 工作记录 -->\r\n';
  const edit = await insertMarketResource(workspace, component, first + tail, 0, async () => { throw Error('unexpected image'); });
  expect(edit.start).toBe(first.length);
  expect(edit.end).toBe(first.length);
  expect(edit.text.replaceAll('\r\n', '')).not.toContain('\n');
  expect(edit.text).toContain('UI[浏览器]');
  expect((await listMarketResources(workspace, 'Mermaid MIT')).map(r => [r.id, r.status])).toEqual([[component.id, 'installed']]);
  await removeMarketResource(workspace, component);
  await removeMarketResource(workspace, component);
  await expect(insertMarketResource(workspace, component, first + tail, 0, async () => '')).rejects.toThrow('请先将资源安装');
});

it('preserves edited installed files and declines installation through a redirected resource directory', async () => {
  await installMarketResource(process.cwd(), workspace, component);
  const store = path.join(workspace, '.aimake', 'installed-resources');
  const installed = path.join(store, component.id + '.md');
  await fs.writeFile(installed, '本地副本');
  await expect(removeMarketResource(workspace, component)).rejects.toThrow('本地变更');
  await expect(installMarketResource(process.cwd(), workspace, component)).rejects.toThrow('本地变更');
  expect(await fs.readFile(installed, 'utf8')).toBe('本地副本');
  expect((await listMarketResources(workspace, 'Mermaid'))[0].status).toBe('modified');
  await fs.rm(store, { recursive: true });
  const other = path.join(workspace, 'other');
  await fs.mkdir(other);
  await fs.symlink(other, store);
  await expect(installMarketResource(process.cwd(), workspace, component)).rejects.toThrow('安装目录');
  expect(await fs.readdir(other)).toEqual([]);
});

it('discovers licensing through the existing MCP market tools and supplies an editable, versioned workspace file', async () => {
  async function call(name: string, args: Record<string, unknown>) {
    const message = await handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
    return (message as { result: { isError?: boolean; content: { text: string }[] } }).result;
  }
  const found = await call('aimake_market_search', { q: 'Mermaid' });
  const [item] = JSON.parse(found.content[0].text).resources;
  expect(item).toMatchObject({ id: component.id, license: 'MIT', sourceUrl: component.sourceUrl });
  const invalid = await call('aimake_market_install', { itemSpec: item.id + '@0', workspaceDir: workspace });
  expect(invalid.isError).toBe(true);
  const installed = await call('aimake_market_install', { itemSpec: item.id + '@' + item.version, workspaceDir: workspace });
  const receipt = JSON.parse(installed.content[0].text);
  expect(receipt).toMatchObject({ resolvedType: 'component', verified: true, sha256: item.sha256 });
  expect(await fs.readFile(path.join(workspace, receipt.relativePath), 'utf8')).toContain('flowchart LR');
});
