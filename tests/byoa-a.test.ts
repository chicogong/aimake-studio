import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BrandSelectionRequiredError,
  NEUTRAL_DEFAULT_BRAND,
  buildV3PublishBundle,
  createPlainMarkdownWork,
  generateBrandedDeckFromPrompt,
  planFromPrompt,
} from '../src/studio/v3-conversational.js';
import type { V3BrandStore } from '../src/studio/v3-media-hub.js';
import {
  applyWorkspaceMigration,
  listWorkRelations,
  loadWorkspaceIdentityManifest,
  planWorkspaceMigration,
  rebuildWorkIdentityIndex,
  resolveWorkIdentity,
  rollbackWorkIdentityReadModel,
} from '../src/studio/work-identity.js';
import { startStudioServer } from '../src/studio/studio-server.js';

const tempDirs: string[] = [];
const prevConfigPath = process.env.AIMAKE_STUDIO_CONFIG_PATH;

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

async function sha256File(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

afterEach(async () => {
  if (prevConfigPath === undefined) {
    delete process.env.AIMAKE_STUDIO_CONFIG_PATH;
  } else {
    process.env.AIMAKE_STUDIO_CONFIG_PATH = prevConfigPath;
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
});

const EMPTY_BRANDS: V3BrandStore = {
  version: 3,
  updatedAt: '2026-12-22T00:00:00.000Z',
  creator: {
    name: '',
    handle: '',
    defaultLocale: 'zh-CN',
    socialAccounts: {},
  },
  products: [],
};

const TWO_BRANDS: V3BrandStore = {
  version: 3,
  updatedAt: '2026-12-22T00:00:00.000Z',
  creator: {
    name: 'Test Creator',
    handle: '@tester',
    defaultLocale: 'zh-CN',
    socialAccounts: {},
  },
  products: [
    {
      id: 'brand-alpha',
      name: 'Brand Alpha',
      tagline: 'Alpha tagline',
      tokens: {
        primary: '#111111',
        accent: '#e11d48',
        surface: '#ffffff',
        fontZh: 'PingFang SC',
        fontEn: 'Inter',
        fontMono: 'JetBrains Mono',
      },
      watermarkText: '@alpha',
      projects: [],
      linkedDirs: {},
    },
    {
      id: 'brand-beta',
      name: 'Brand Beta',
      tagline: 'Beta tagline',
      tokens: {
        primary: '#0f172a',
        accent: '#0ea5e9',
        surface: '#f8fafc',
        fontZh: 'PingFang SC',
        fontEn: 'Inter',
        fontMono: 'JetBrains Mono',
      },
      watermarkText: '@beta',
      projects: [],
      linkedDirs: {},
    },
  ],
};

describe('BYOA A — Empty-brand safety, brand mismatch guard & plain Markdown creation', () => {
  it('creates template deck and publish bundle when brands.products is empty without reading tokens crash', async () => {
    const ws = await makeTempDir('aimake-byoa-empty-brand-');
    const plan = planFromPrompt('写一篇 4 页架构复盘图文', EMPTY_BRANDS);
    expect(plan.productId).toBe(NEUTRAL_DEFAULT_BRAND.id);
    expect(plan.draftKind).toBe('template-scaffold');

    const asset = await generateBrandedDeckFromPrompt(ws, plan, EMPTY_BRANDS);
    expect(asset.id).toBeTruthy();
    expect(asset.productId).toBe(NEUTRAL_DEFAULT_BRAND.id);

    const mdContent = await fs.readFile(asset.filePath, 'utf-8');
    expect(mdContent).toContain(NEUTRAL_DEFAULT_BRAND.tokens.accent);
    expect(mdContent).toContain('draftKind: "template-scaffold"');

    const bundle = await buildV3PublishBundle(ws, asset, EMPTY_BRANDS);
    expect(bundle.files.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects mismatched productId explicitly instead of silently falling back to brands.products[0]', async () => {
    const ws = await makeTempDir('aimake-byoa-brand-mismatch-');
    expect(() => planFromPrompt('写一篇发布介绍', TWO_BRANDS, 'non-existent-brand')).toThrow(
      BrandSelectionRequiredError
    );

    const badPlan = {
      ...planFromPrompt('写一篇发布介绍', TWO_BRANDS, 'brand-beta'),
      productId: 'unauthorized-brand',
    };
    await expect(generateBrandedDeckFromPrompt(ws, badPlan, TWO_BRANDS)).rejects.toThrow(
      BrandSelectionRequiredError
    );
  });

  it('creates plain Markdown work with zero brand/account and preserves empty body without fabricating prose', async () => {
    const ws = await makeTempDir('aimake-byoa-plain-md-');
    const created = await createPlainMarkdownWork(ws, {
      title: '空正文测试笔记',
      body: '',
    });

    expect(created.workId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(created.filePath.startsWith(path.join(ws, 'works'))).toBe(true);

    const raw = await fs.readFile(created.filePath, 'utf-8');
    expect(raw).toContain('# 空正文测试笔记');
    expect(raw).not.toContain('为什么传统宣发方式不再够用');

    const resolvedByUuid = await resolveWorkIdentity(ws, created.workId);
    const resolvedBySlug = await resolveWorkIdentity(ws, created.legacySlug);
    expect(resolvedByUuid?.workId).toBe(created.workId);
    expect(resolvedBySlug?.workId).toBe(created.workId);
  });
});

describe('BYOA A — Read-only legacy migration, idempotency, crash-resume, rebuild & rollback', () => {
  it('supports dry-run, collision detection, crash-resume, idempotent re-import, rebuild, rollback with zero writes to source dirs', async () => {
    const root = await makeTempDir('aimake-byoa-mig-');
    const ws = path.join(root, 'management-root');
    const srcA = path.join(root, 'readonly-source-a');
    const srcB = path.join(root, 'readonly-source-b');
    await fs.mkdir(ws, { recursive: true });
    await fs.mkdir(path.join(srcA, 'shared-slug'), { recursive: true });
    await fs.mkdir(path.join(srcA, 'alpha-post'), { recursive: true });
    await fs.mkdir(path.join(srcB, 'shared-slug'), { recursive: true });

    const fileA1 = path.join(srcA, 'shared-slug', 'POST-PACK.md');
    const fileA2 = path.join(srcA, 'alpha-post', 'POST-PACK.md');
    const fileB1 = path.join(srcB, 'shared-slug', 'POST-PACK.md');
    const ledgerPath = path.join(srcA, 'ledger.jsonl');

    await fs.writeFile(fileA1, '# Source A Shared\n\n## 微信公众号\n\n正文 A\n', 'utf-8');
    await fs.writeFile(fileA2, '# Alpha Post\n\n## 小红书\n\n正文 Alpha\n', 'utf-8');
    await fs.writeFile(fileB1, '# Source B Shared\n\n## 微信公众号\n\n正文 B\n', 'utf-8');
    await fs.writeFile(
      ledgerPath,
      [
        JSON.stringify({
          type: 'schedule',
          workId: 'alpha-post',
          platform: 'xhs',
          status: 'scheduled',
          scheduledAt: '2026-12-25',
        }),
        JSON.stringify({
          eventId: 'evt-fixed-1',
          type: 'receipt',
          workId: 'alpha-post',
          platform: 'wechat',
          status: 'published',
          postUrl: 'https://example.com/p/1',
          publishedAt: '2026-12-22T01:00:00.000Z',
        }),
      ].join('\n') + '\n',
      'utf-8'
    );

    const beforeHashes = {
      fileA1: await sha256File(fileA1),
      fileA2: await sha256File(fileA2),
      fileB1: await sha256File(fileB1),
      ledger: await sha256File(ledgerPath),
    };

    // 1. Dry-run: detects slug collision & missing eventId, writes zero files
    const dryPlan = await planWorkspaceMigration({
      workspaceDir: ws,
      contentSources: [srcA, srcB],
      ledgerPath,
    });
    expect(dryPlan.dryRun).toBe(true);
    expect(dryPlan.counts.worksTotal).toBe(3);
    expect(dryPlan.conflicts.some((c) => c.kind === 'slug_collision')).toBe(true);
    expect(dryPlan.conflicts.some((c) => c.kind === 'missing_event_id')).toBe(true);
    expect(await pathExists(path.join(ws, '.aimake'))).toBe(false);

    // 2. Simulated interrupted migration (failAfterNWorks: 1)
    await expect(
      applyWorkspaceMigration({
        workspaceDir: ws,
        contentSources: [srcA, srcB],
        ledgerPath,
        failAfterNWorks: 1,
      })
    ).rejects.toThrow(/Simulated migration interruption/);

    // 3. Resume migration — completes all 3 works & 2 events with zero duplicates
    const resumed = await applyWorkspaceMigration({
      workspaceDir: ws,
      contentSources: [srcA, srcB],
      ledgerPath,
    });
    expect(resumed.counts.worksTotal).toBe(3);
    expect(resumed.counts.eventsTotal).toBe(2);

    const relationsAfterFirst = await listWorkRelations(ws);
    expect(relationsAfterFirst.length).toBe(3);
    const uuidsFirst = new Set(relationsAfterFirst.map((r) => r.workId));
    expect(uuidsFirst.size).toBe(3);

    // 4. Idempotent re-import — zero new works, zero new events
    const secondRun = await applyWorkspaceMigration({
      workspaceDir: ws,
      contentSources: [srcA, srcB],
      ledgerPath,
    });
    expect(secondRun.counts.newWorks).toBe(0);
    expect(secondRun.counts.newEvents).toBe(0);
    expect(secondRun.counts.duplicateEvents).toBe(2);

    // 5. Rebuild index — preserves UUIDs
    const rebuilt = await rebuildWorkIdentityIndex({
      workspaceDir: ws,
      contentSources: [srcA, srcB],
      ledgerPath,
    });
    expect(rebuilt.counts.worksTotal).toBe(3);
    const relationsAfterRebuild = await listWorkRelations(ws);
    expect(new Set(relationsAfterRebuild.map((r) => r.workId))).toEqual(uuidsFirst);

    // 6. Rollback read model — disables readModelEnabled while keeping sources untouched
    const rolled = await rollbackWorkIdentityReadModel(ws);
    expect(rolled.readModelEnabled).toBe(false);
    const manifest = await loadWorkspaceIdentityManifest(ws);
    expect(manifest?.readModelEnabled).toBe(false);

    // 7. Strict boundary check: zero .aimake written in read-only sources, SHA-256 byte-for-byte identical
    expect(await pathExists(path.join(srcA, '.aimake'))).toBe(false);
    expect(await pathExists(path.join(srcB, '.aimake'))).toBe(false);
    expect(await sha256File(fileA1)).toBe(beforeHashes.fileA1);
    expect(await sha256File(fileA2)).toBe(beforeHashes.fileA2);
    expect(await sha256File(fileB1)).toBe(beforeHashes.fileB1);
    expect(await sha256File(ledgerPath)).toBe(beforeHashes.ledger);
  });
});

describe('BYOA A — Studio server HTTP gates (409 brand mismatch, 422 preflight hard block, unified work identity)', () => {
  it('enforces 409 brand mismatch, 422 hard-block on BYO-CUA prompt, and unified work resolution', async () => {
    const ws = await makeTempDir('aimake-byoa-http-');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = path.join(ws, '.aimake', 'test-config.json');

    const sampleDeck = path.join(ws, 'sample.deck.md');
    await fs.writeFile(sampleDeck, '---\ntitle: Sample\n---\n\n# Sample\n', 'utf-8');
    const srv = await startStudioServer({
      deckPath: sampleDeck,
      workspaceDir: ws,
      host: '127.0.0.1',
      port: 0,
    });
    const baseUrl = srv.url;

    try {
      // 1. Empty-brand /api/v3/plan + /api/v3/create succeeds (no tokens crash)
      const planRes = await fetch(`${baseUrl}/api/v3/plan`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: '做一套 4 页极简架构图' }),
      });
      expect(planRes.status).toBe(200);
      const planData = (await planRes.json()) as { ok: boolean; plan: { productId: string } };
      expect(planData.ok).toBe(true);
      expect(planData.plan.productId).toBe('neutral');

      const createRes = await fetch(`${baseUrl}/api/v3/create`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ plan: planData.plan }),
      });
      expect(createRes.status).toBe(200);

      // 2. Mismatched selectedProductId returns HTTP 409 BRAND_MISMATCH
      const badBrandRes = await fetch(`${baseUrl}/api/v3/plan`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: '测试', selectedProductId: 'ghost-brand' }),
      });
      expect(badBrandRes.status).toBe(409);
      const badBrandData = (await badBrandRes.json()) as { code: string };
      expect(badBrandData.code).toBe('BRAND_MISMATCH');

      // 3. Create plain Markdown work containing a secret keyword for hard-block check
      const mdRes = await fetch(`${baseUrl}/api/v3/works/create-markdown`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '红线阻断测试稿',
          body: '这段正文包含敏感词 SECRET_TOKEN_XYZ，用于验证硬阻断。',
        }),
      });
      expect(mdRes.status).toBe(200);
      const mdData = (await mdRes.json()) as { ok: boolean; workId: string; legacySlug: string };
      expect(mdData.ok).toBe(true);
      expect(mdData.workId).toMatch(/^[0-9a-f-]{36}$/i);

      // 3b. Newly created Markdown work (UUID workId, directory relativePath) must open in V3 editor (#185)
      const editorRes = await fetch(`${baseUrl}/api/v3/works/${mdData.workId}/editor`);
      expect(editorRes.status).toBe(200);
      const editorData = (await editorRes.json()) as { ok: boolean; editor?: { content?: string } };
      expect(editorData.ok).toBe(true);
      expect(editorData.editor?.content).toContain('SECRET_TOKEN_XYZ');

      // 4. GET /api/v3/works returns canonicalWorkId & semantic counts
      const worksRes = await fetch(`${baseUrl}/api/v3/works?refresh=1`);
      expect(worksRes.status).toBe(200);
      const worksData = (await worksRes.json()) as {
        counts: { assetCount: number; workCount: number; channelTaskCount: number };
        works: Array<{ workId: string; canonicalWorkId: string }>;
      };
      expect(worksData.counts.workCount).toBeGreaterThanOrEqual(1);
      expect(worksData.works.some((w) => w.canonicalWorkId === mdData.workId)).toBe(true);

      // 5. Hard-block: POST /api/v3/works/cua-prompt with matching forbiddenTerms returns HTTP 422 without prompt
      const blockedRes = await fetch(`${baseUrl}/api/v3/works/cua-prompt`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          workId: mdData.workId, // resolved by canonical UUID!
          platform: 'wechat',
          forbiddenTerms: ['SECRET_TOKEN_XYZ'],
        }),
      });
      expect(blockedRes.status).toBe(422);
      const blockedData = (await blockedRes.json()) as { ok: boolean; blocked: boolean; code: string; prompt?: string };
      expect(blockedData.ok).toBe(false);
      expect(blockedData.blocked).toBe(true);
      expect(blockedData.code).toBe('PREFLIGHT_HARD_BLOCK');
      expect(blockedData.prompt).toBeUndefined();

      // 6. Clean preflight succeeds (HTTP 200) and resolves via canonical UUID
      const cleanRes = await fetch(`${baseUrl}/api/v3/works/cua-prompt`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          workId: mdData.workId,
          platform: 'wechat',
          forbiddenTerms: [],
        }),
      });
      expect(cleanRes.status).toBe(200);
      const cleanData = (await cleanRes.json()) as { ok: boolean; prompt: string };
      expect(cleanData.ok).toBe(true);
      expect(cleanData.prompt).toContain('红线阻断测试稿');

      // 7. Rendered /v3 HTML includes 680px responsive rules, plain-md modal & hard-block banner
      const htmlRes = await fetch(`${baseUrl}/v3`);
      expect(htmlRes.status).toBe(200);
      const html = await htmlRes.text();
      expect(html).toContain('@media (max-width: 799px)');
      expect(html).toContain('btn-create-markdown');
      expect(html).toContain('v3-hard-block-banner');
      expect(html).toContain('data-jump-work');
    } finally {
      await srv.close();
    }
  });
});

describe('Creator identity invariants', () => {
  it('resolves identical names by root even with reversed ordering or a disconnected source', async () => {
    const {identifyScannedWorks, computeEventImportKey} = await import('../src/studio/work-identity.js');
    const root = await makeTempDir('aimake-identity-');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = path.join(root,'test.json');
    const workspaceDir = path.join(root,'ws');
    const contentSources = ['left','right'].map(name => path.join(root,name));
    const items = contentSources.map(dir => ({workId:'same',dirPath:path.join(dir,'same')}));
    for (const item of items) {
      await fs.mkdir(item.dirPath,{recursive:true});
      await fs.writeFile(path.join(item.dirPath,'POST-PACK.md'),'# Example\n\n## 微信公众号\n\nBody');
    }
    await applyWorkspaceMigration({workspaceDir,contentSources});
    const ids = (await identifyScannedWorks(workspaceDir,items)).map(w=>w.workId);
    expect(new Set(ids).size).toBe(2);
    expect(await resolveWorkIdentity(workspaceDir,'same')).toBeNull();
    expect((await identifyScannedWorks(workspaceDir,[items[1]]))[0].workId).toBe(ids[1]);
    expect((await planWorkspaceMigration({workspaceDir,contentSources:contentSources.reverse()})).counts.newWorks).toBe(0);
    const keys = ['T+24h','T+7d','T+30d'].map(window=>computeEventImportKey({workId:'demo',platform:'xhs',window},'test'));
    expect(new Set(keys).size).toBe(3);
  });
  it('keeps concurrent writes and recognizes the new works on rescan', async () => {
    const workspaceDir = await makeTempDir('aimake-writes-');
    process.env.AIMAKE_STUDIO_CONFIG_PATH = path.join(workspaceDir,'test.json');
    await Promise.all(['A','B','C','D'].map(title=>createPlainMarkdownWork(workspaceDir,{title,body:'hello'})));
    expect(Object.keys((await loadWorkspaceIdentityManifest(workspaceDir)).slugToWorkId)).toHaveLength(4);
    expect((await planWorkspaceMigration({workspaceDir})).counts.newWorks).toBe(0);
  });
});
