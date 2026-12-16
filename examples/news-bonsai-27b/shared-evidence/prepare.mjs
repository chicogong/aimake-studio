import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [workspace, evidenceFile] = process.argv.slice(2);
if (!workspace) {
  throw new Error('Usage: node prepare.mjs <new-workspace-directory> [evidence.json]');
}

const evidence = JSON.parse(
  await readFile(evidenceFile ?? new URL('./evidence.json', import.meta.url), 'utf8'),
);
for (const key of ['compressedWeightGb', 'fp16WeightGb']) {
  if (typeof evidence[key] !== 'number' || !Number.isFinite(evidence[key]) || evidence[key] <= 0) {
    throw new Error(`Expected a positive GB value for ${key}`);
  }
}
for (const key of ['releaseUrl', 'modelCardUrl']) {
  const value = evidence[key];
  if (typeof value !== 'string' || /[\s<>()]/u.test(value) || new URL(value).protocol !== 'https:') {
    throw new Error(`Expected an HTTPS URL for ${key}`);
  }
}

const draftFiles = [
  ['linkedin.deck.in', 'decks/linkedin.deck.md'],
  ['shorts.deck.in', 'decks/shorts.deck.md'],
  ['linkedin-post.in', 'linkedin-post.md'],
  ['xiaohongshu.deck.in', 'decks/xiaohongshu.deck.md'],
  ['vertical.zh-CN.deck.in', 'decks/vertical.zh-CN.deck.md'],
  ['chinese-post.in', 'chinese-post.md'],
  ['file-size.in', 'sources/file-size.md'],
];
const drafts = await Promise.all(
  draftFiles.map(async ([template, destination]) => {
    const text = await readFile(new URL(template, import.meta.url), 'utf8');
    const draft = text.replace(/\{\{(\w+)\}\}/gu, (_, key) => {
      if (!['compressedWeightGb', 'fp16WeightGb', 'releaseUrl', 'modelCardUrl'].includes(key)) {
        throw new Error(`Unknown placeholder ${key} in ${template}`);
      }
      return String(evidence[key]);
    });
    return [destination, draft];
  }),
);

// Require a new workspace so that the specimen cannot overwrite a hand-edited draft.
await mkdir(workspace);
await Promise.all(['decks', 'sources'].map((dir) => mkdir(join(workspace, dir))));
await Promise.all(
  drafts.map(([destination, text]) => writeFile(join(workspace, destination), text, { flag: 'wx' })),
);
