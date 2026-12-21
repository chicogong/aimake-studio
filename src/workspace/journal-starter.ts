import fs from 'node:fs/promises';
import path from 'node:path';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { writeOfflineReader } from '../publisher/offline-reader.js';
import { CURATED_TECH_SAMPLES } from '../samples/catalog.js';
import { compoundOutputToWiki } from '../wiki/wiki-engine.js';
import { resolvePackageRoot } from './preset-skills.js';
import type { ScenarioStarter, WorkspaceStarter } from './types.js';

export const JOURNAL_COVER_DECK = 'decks/cygnus/xiaohongshu.deck.md';

export const SCENARIO_STARTER_META: Record<
  ScenarioStarter,
  { folder: string; coverDeck: string; defaultName: string; note: string }
> = {
  'course-notes': {
    folder: 'course',
    coverDeck: 'decks/course/main.deck.md',
    defaultName: '课程讲义起步包',
    note: '课程讲义与知识卡起步包。包含可编辑原稿、CC0 原创矢量示意图授权说明与离线可读成品。',
  },
  'lifestyle-guide': {
    folder: 'lifestyle',
    coverDeck: 'decks/lifestyle/main.deck.md',
    defaultName: '探店旅行起步包',
    note: '生活方式与探店路线起步包。包含可编辑原稿、CC0 原创矢量插画授权说明与离线可读成品。',
  },
  'brand-launch': {
    folder: 'brand',
    coverDeck: 'decks/brand/main.deck.md',
    defaultName: '小店上新起步包',
    note: '商业品牌与新品上新起步包。包含可编辑画册原稿、CC0 原创静物插画授权说明与离线可读成品。',
  },
  'reading-notes': {
    folder: 'reading',
    coverDeck: 'decks/reading/main.deck.md',
    defaultName: '读书笔记起步包',
    note: '读书笔记与个人成长起步包。包含可编辑精读原稿、CC0 原创封面插画授权说明与离线可读成品。',
  },
};

export function isScenarioStarter(starter: WorkspaceStarter): starter is ScenarioStarter {
  return starter in SCENARIO_STARTER_META;
}

export function getStarterCoverDeck(starter: WorkspaceStarter): string | undefined {
  if (starter === 'tech-journal') return JOURNAL_COVER_DECK;
  if (isScenarioStarter(starter)) return SCENARIO_STARTER_META[starter].coverDeck;
  return undefined;
}

const editions = [
  { key: 'cygnus_xl', folder: 'cygnus', note: '档案截稿于 2026-11-30。封面与实验页保留 NASA 实拍及署名。保留发射和预定捕获的区别，下期跟进实际捕获与安装。' },
  { key: 'genie_4_weather', folder: 'genie', note: '档案截稿于 2026-11-30。海岸是原创 AI 概念图。先介绍已公布的能力，再把未验证的连续性问题交给读者实验。' },
];

/** Rebuild the offline readers from the same manuscripts and images shipped with Studio. */
export async function populateJournalStarter(staging: string) {
  const examples = path.join(resolvePackageRoot(), 'examples');
  for (const subdir of ['sources', 'wiki']) {
    await fs.cp(path.join(examples, 'workspace-tech-journal', subdir), path.join(staging, subdir), { recursive: true });
  }
  for (const edition of editions) {
    const sample = CURATED_TECH_SAMPLES.find(entry => entry.key === edition.key);
    if (!sample?.photo || !sample.notes) throw new Error('缺少图刊样稿 ' + edition.key);
    const source = path.join(examples, sample.folder);
    const target = path.join(staging, 'decks', edition.folder);
    const files = [sample.deck, path.join('sources', sample.notes),
      ...[sample.photo, ...(sample.extraPhotos ?? [])].map(file => path.join('assets', file))];
    for (const file of files) {
      await fs.mkdir(path.dirname(path.join(target, file)), { recursive: true });
      await fs.copyFile(path.join(source, file), path.join(target, file));
    }
    const deckFile = path.join(target, sample.deck);
    const markdown = await fs.readFile(deckFile, 'utf8');
    const deck = parseDeckMarkdown(markdown, deckFile);
    const output = path.join(staging, 'exports', deck.frontmatter.title + '.html');
    await writeOfflineReader(output, deck, markdown, deck.frontmatter.title + '.deck.md');
    await compoundOutputToWiki(staging, deck, [output], edition.note);
  }
}

/** Populate one of the 4 non-tech scenario starter packs and compile its offline HTML export. */
export async function populateScenarioStarter(staging: string, starter: ScenarioStarter) {
  const meta = SCENARIO_STARTER_META[starter];
  const srcRoot = path.join(resolvePackageRoot(), 'examples', 'workspace-starters', starter);
  for (const subdir of ['decks', 'sources', 'wiki']) {
    await fs.cp(path.join(srcRoot, subdir), path.join(staging, subdir), { recursive: true });
  }
  const deckFile = path.join(staging, meta.coverDeck);
  const markdown = await fs.readFile(deckFile, 'utf8');
  const deck = parseDeckMarkdown(markdown, deckFile);
  const output = path.join(staging, 'exports', deck.frontmatter.title + '.html');
  await writeOfflineReader(output, deck, markdown, deck.frontmatter.title + '.deck.md');
  await compoundOutputToWiki(staging, deck, [output], meta.note);
}
