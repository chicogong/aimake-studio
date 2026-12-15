import fsSync from 'node:fs';
import path from 'node:path';

export function defaultWorkspaceVault(workspaceDir: string): string {
  const wikiDir = path.join(workspaceDir, 'wiki');
  if (fsSync.existsSync(path.join(wikiDir, 'index.md'))) return workspaceDir;
  if (fsSync.existsSync(path.join(wikiDir, 'wiki', 'index.md'))) return wikiDir;
  const legacy = path.join(workspaceDir, 'vault');
  return fsSync.existsSync(path.join(legacy, 'wiki', 'index.md')) ? legacy : workspaceDir;
}
