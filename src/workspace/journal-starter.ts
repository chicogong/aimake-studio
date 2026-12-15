import fs from 'node:fs/promises';
import path from 'node:path';
import { parseDeckMarkdown } from '../renderer/deck-parser.js';
import { writeOfflineReader } from '../publisher/offline-reader.js';
import { CURATED_TECH_SAMPLES } from '../samples/catalog.js';
import { compoundOutputToWiki } from '../wiki/wiki-engine.js';
import { resolvePackageRoot } from './preset-skills.js';

export const JOURNAL_COVER_DECK = 'decks/cygnus/xiaohongshu.deck.md';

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
