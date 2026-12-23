import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { archiveWorkspaceDeck } from '../src/studio/studio-server.js';
import { CALM_STUDIO_MARKUP } from '../src/studio/calm-ui/markup.js';

describe('Curated Portfolio & Split-Brain Routing Fixes', () => {
  it('archives a deck to .aimake/trash via archiveWorkspaceDeck, blocks traversal, and switches active deck', async () => {
    const workspaceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-deck-delete-'));
    const decksDir = path.join(workspaceDir, 'decks');
    await fs.mkdir(decksDir, { recursive: true });
    const first = path.join(decksDir, 'first.deck.md');
    const second = path.join(decksDir, 'second.deck.md');
    await fs.writeFile(first, '---\ntitle: First Deck\ntemplate: xhs-swiss-grid\n---\n# First\n');
    await fs.writeFile(second, '---\ntitle: Second Deck\ntemplate: apple-dark-keynote\n---\n# Second\n');

    try {
      // Reject non-markdown & path traversal
      await expect(archiveWorkspaceDeck(workspaceDir, '../etc/passwd', first)).rejects.toThrow();
      await expect(archiveWorkspaceDeck(workspaceDir, '../outside.md', first)).rejects.toThrow();

      // Archive active deck -> moves to .aimake/trash and activates second deck
      const res = await archiveWorkspaceDeck(workspaceDir, 'decks/first.deck.md', first);
      expect(res.deletedRel).toBe('decks/first.deck.md');
      expect(res.trashRel).toMatch(/^\.aimake\/trash\/.*first\.deck\.md$/);
      expect(res.activeDeckRel).toBe('decks/second.deck.md');

      // Original file is gone, trash copy exists
      await expect(fs.access(first)).rejects.toThrow();
      await expect(fs.access(path.join(workspaceDir, res.trashRel))).resolves.toBeUndefined();
    } finally {
      await fs.rm(workspaceDir, { recursive: true, force: true });
    }
  });

  it('keeps repo decks/ curated with evergreen flagship showcases and zero stale news', async () => {
    const decksDir = path.resolve(process.cwd(), 'decks');
    const files = (await fs.readdir(decksDir)).filter((f) => f.endsWith('.deck.md')).sort();
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      expect(file).not.toMatch(/deepseek|karpathy|mcp-open|claude-code|antigravity/i);
      const content = await fs.readFile(path.join(decksDir, file), 'utf8');
      expect(content).toMatch(/^---\n[\s\S]*?template:\s*\S+/);
      expect(content).not.toMatch(/黑五|DeepSeek-R1|Antigravity/i);
    }
  });

  it('restores only workspaceDir from lastStudioDocument in AimakeApp.swift so normal launches open /v3', async () => {
    const swiftPath = path.resolve(process.cwd(), 'desktop', 'macos', 'AimakeApp.swift');
    const source = await fs.readFile(swiftPath, 'utf8');
    expect(source).toContain('let studioPath = deckPath == nil ? "/v3" : "/"');
    expect(source).not.toContain('options.deckPath = file.path');
    expect(CALM_STUDIO_MARKUP).toContain('返回 v3 总控台');
  });
});
