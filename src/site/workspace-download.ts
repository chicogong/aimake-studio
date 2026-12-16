import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { JOURNAL_COVER_DECK, populateJournalStarter } from '../workspace/journal-starter.js';

export const journalDownloadPath = '/downloads/aimake-tech-journal.zip';

export async function writeJournalDownload(siteDir: string): Promise<void> {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-journal-download-'));
  try {
    await fs.mkdir(path.join(temp, 'exports'));
    await populateJournalStarter(temp);
    const archive = new JSZip();
    const folder = archive.folder('科技图刊')!;
    for (const dir of ['decks', 'sources', 'wiki', 'exports', 'outputs']) {
      for (const relative of (await fs.readdir(path.join(temp, dir), { recursive: true })).sort()) {
        const file = path.join(temp, dir, relative);
        if ((await fs.lstat(file)).isFile()) {
          folder.file(path.posix.join(dir, ...relative.split(path.sep)), await fs.readFile(file));
        }
      }
    }
    folder.file('.aimake/last-opened-deck.txt', JOURNAL_COVER_DECK + '\n');
    folder.file('从这里开始.md', [
      '# 科技图刊', '', '这是一份截至 2026-11-30 的创作档案。',
      '', '打开「exports/空间站的货单.html」或「exports/让雨停下来.html」可离线翻阅整份作品，页尾可下载带图的可编辑原稿。',
      '', '在 Aimake 的工作区菜单选择「打开文件夹」，选中解压后的「科技图刊」。从「素材与知识」查看原始报道和可继续编辑的知识笔记。',
      '', '两期图刊的制作决定保存在 outputs/。下一期创作时，可让接入本工作区的 AI 先读 wiki/index.md 和上期编辑手记，再补充新的来源。',
      '',
    ].join('\n'));
    const dest = path.join(siteDir, journalDownloadPath.slice(1));
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, await archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}
