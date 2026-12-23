import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { initWorkspace } from '../src/workspace/workspace-manager.js';
import type { ScenarioStarter } from '../src/workspace/types.js';
import { serializePlaygroundWorks } from '../src/site/playground/samples.js';
import { getTemplateScenario, type TemplateScenario } from '../src/site/pages/i18n.js';
import { listMarketplaceCatalog } from '../src/marketplace/index.js';

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('multi-scenario onboarding', () => {
  const starters: ScenarioStarter[] = [
    'course-notes',
    'lifestyle-guide',
    'brand-launch',
    'reading-notes',
  ];

  it.each(starters)('creates %s starter workspace with editable deck, license note, wiki index, and HTML export', async (starter) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), `aimake-starter-${starter}-`));
    tempDirs.push(dir);

    const ws = await initWorkspace(dir, {
      name: `Test ${starter}`,
      starter,
      registerRecent: false,
    });

    expect(ws.config.name).toBe(`Test ${starter}`);

    const licensePath = path.join(dir, 'sources', 'media-license.md');
    const licenseContent = await fs.readFile(licensePath, 'utf-8');
    expect(licenseContent).toContain('CC0');

    const wikiIndexPath = path.join(dir, 'wiki', 'index.md');
    const wikiIndex = await fs.readFile(wikiIndexPath, 'utf-8');
    expect(wikiIndex.length).toBeGreaterThan(10);

    const decksDir = path.join(dir, 'decks');
    const deckFolders = await fs.readdir(decksDir);
    expect(deckFolders.length).toBeGreaterThanOrEqual(1);
    const mainDeckPath = path.join(decksDir, deckFolders[0], 'main.deck.md');
    const mainDeck = await fs.readFile(mainDeckPath, 'utf-8');
    expect(mainDeck).toContain('---');

    const exportsDir = path.join(dir, 'exports');
    const exportFiles = await fs.readdir(exportsDir);
    const htmlExports = exportFiles.filter((f) => f.endsWith('.html'));
    expect(htmlExports.length).toBeGreaterThanOrEqual(1);
    const htmlBody = await fs.readFile(path.join(exportsDir, htmlExports[0]), 'utf-8');
    expect(htmlBody).toContain('<!DOCTYPE html>');
    expect(htmlBody).toContain('data:image/png;base64,');
  });

  it('keeps at least half of playground works evergreen even after all news expire', () => {
    const futureDate = new Date('2027-06-01T00:00:00Z');
    const works = serializePlaygroundWorks([], futureDate);
    expect(works.length).toBeGreaterThanOrEqual(4);
    const evergreenCount = works.filter((w) => w.expiresAt === Number.MAX_SAFE_INTEGER).length;
    expect(evergreenCount).toBeGreaterThanOrEqual(Math.ceil(works.length / 2));
  });

  it('maps marketplace templates across all 5 scenarios', async () => {
    const catalog = await listMarketplaceCatalog();
    const found = new Set<TemplateScenario>();
    for (const tpl of catalog.templates) {
      found.add(getTemplateScenario(tpl));
    }
    expect(found.has('education')).toBe(true);
    expect(found.has('lifestyle')).toBe(true);
    expect(found.has('brand')).toBe(true);
    expect(found.has('business')).toBe(true);
    expect(found.has('news')).toBe(true);

    // Regression #160: explicit template ID overrides must take precedence over category fallbacks
    const byId = new Map(catalog.templates.map((t) => [t.id, t]));
    expect(getTemplateScenario(byId.get('ko-brand-lookbook')!)).toBe('brand');
    expect(getTemplateScenario(byId.get('apple-bento-launch')!)).toBe('brand');
    expect(getTemplateScenario(byId.get('apple-dark-keynote')!)).toBe('brand');
    expect(getTemplateScenario(byId.get('poster-risograph')!)).toBe('brand');
    expect(getTemplateScenario(byId.get('en-substack-digest')!)).toBe('news');
  });

  it('preserves existing empty directory inode and mode when initializing a starter (#170)', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-inode-keep-'));
    tempDirs.push(dir);
    await fs.chmod(dir, 0o755);
    const before = await fs.stat(dir);
    await initWorkspace(dir, { starter: 'course-notes', registerRecent: false });
    const after = await fs.stat(dir);
    expect(after.ino).toBe(before.ino);
    expect(after.mode & 0o777).toBe(0o755);
  });
});
