import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fg from 'fast-glob';
import { estimateTokens, ingestSource, initWikiVault, rebuildWikiIndex, slugify } from './wiki-engine.js';

interface DistillOptions {
  workspace: string;
  template: string;
  locale: string;
  output?: string;
}

interface Evidence {
  text: string;
  line: number;
}

/** Select short, verbatim excerpts; preserve source line numbers through YAML and fenced blocks. */
function excerpts(content: string): Evidence[] {
  const lines = content.split(/\r?\n/);
  let inFrontmatter = lines[0]?.trim() === '---';
  let fence = '';
  const facts: Evidence[] = [];
  for (const [index, line] of lines.entries()) {
    const text = line.trim();
    if (inFrontmatter) {
      if (index > 0 && text === '---') inFrontmatter = false;
      continue;
    }
    const marker = /^(`{3,}|~{3,})/.exec(text)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence)) fence = '';
      continue;
    }
    if (fence || !text || /^(?:#|---|<!--|!\[|>\s*(?:Source:|Captured:|Tags:|SHA-256:))/.test(text)) continue;
    if (/^\[[^\]]+\]\([^)]+\)$|^https?:\/\/\S+$/i.test(text)) continue;
    facts.push({ text: text.length > 220 ? text.slice(0, 219) + '…' : text, line: index + 1 });
    if (facts.length === 4) break;
  }
  return facts;
}

function linkTo(fromDir: string, file: string): string {
  return path.relative(fromDir, file).split(path.sep).map(encodeURIComponent).join('/');
}

export async function distillWorkspace(sourceOrTopic: string | undefined, options: DistillOptions) {
  const workspace = path.resolve(options.workspace);
  const sourcesDir = path.join(workspace, 'sources');
  let files = (await fg('**/*.md', { cwd: sourcesDir, onlyFiles: true, followSymbolicLinks: false })).sort();
  if (sourceOrTopic && /\.md$/i.test(sourceOrTopic)) {
    const requested = path.relative(sourcesDir, path.resolve(workspace, sourceOrTopic)).split(path.sep).join('/');
    const selected = files.find(file => file === requested || file === sourceOrTopic);
    if (!selected) throw new Error('找不到工作区 sources/ 中的素材：' + sourceOrTopic);
    files = [selected];
  }
  const topic = (sourceOrTopic && !/\.md$/i.test(sourceOrTopic) ? sourceOrTopic : undefined) ||
    (files[0] ? path.basename(files[0], '.md') : '创作主题');
  const target = options.output ? path.resolve(options.output) : path.join(workspace, 'briefs', slugify(topic) + '.brief.md');
  const parent = path.dirname(target);
  const wikiPaths = new Set<string>();
  const groups: string[][] = [];
  await initWikiVault(workspace);
  for (const file of files) {
    const source = path.join(sourcesDir, file);
    const raw = await fs.readFile(source, 'utf8');
    const sourceTitle = raw.match(/^#\s+(.+)$/m)?.[1]?.trim() ||
      raw.match(/^title:\s*["']?([^"'\n\r]+)["']?/m)?.[1]?.trim() || path.basename(file, '.md');
    const reserved = ['index', 'archive-index', 'log'].includes(slugify(sourceTitle));
    const saved = await ingestSource(workspace, source, reserved ? { title: '素材 · ' + sourceTitle } : undefined);
    wikiPaths.add(path.relative(workspace, saved.wikiPath));
    const snapshot = await fs.readFile(saved.rawPath, 'utf8');
    const heading = '\n\n# ' + saved.title + '\n\n';
    const boundary = snapshot.indexOf(heading, snapshot.indexOf('\n---\n') + 4);
    if (boundary < 0) throw new Error('无法定位素材快照：' + path.basename(saved.rawPath));
    const start = boundary + heading.length;
    const offset = snapshot.slice(0, start).split('\n').length - 1;
    groups.push(excerpts(snapshot.slice(start)).map(fact => {
      const sourceLink = linkTo(parent, source) + '#L' + fact.line;
      const snapshotLink = linkTo(parent, saved.rawPath) + '#L' + (offset + fact.line);
      const label = file.replace(/[[\]\\]/g, '\\$&');
      return '- ' + fact.text + '  [' + label + ' L' + fact.line + '](' + sourceLink + ') · [快照](' + snapshotLink + ')';
    }));
  }
  if (!files.length) await rebuildWikiIndex(workspace);
  const header = [
    '---', 'title: ' + JSON.stringify(topic), 'targetTemplate: ' + JSON.stringify(options.template),
    'locale: ' + JSON.stringify(options.locale), 'flywheelStage: distill', 'method: extractive', '---', '',
    '# ' + topic.replace(/[\r\n]+/g, ' '), '', '## 成稿大纲', '',
  ];
  const rows: string[] = [];
  // Give every source a first excerpt before allocating extra space to any one of them.
  for (let i = 0; i < 4; i++) {
    for (const group of groups) {
      if (group[i] && estimateTokens([...header, ...rows, group[i]].join('\n')) <= 2750) rows.push(group[i]);
    }
  }
  const body = rows.length ? [
    '### 开篇观察', '', rows[0],
    ...(rows.length > 1 ? ['', '### 展开与佐证', '', ...rows.slice(1)] : []),
    '', '### 写作前核对', '', '按原文行号检查对象、时间和口径。对尚待验证的部分保留疑问。',
  ] : ['暂无可引用的素材正文。加入材料后可再次整理。'];
  const brief = [...header, ...body, '', '整理方式为本地规则摘录。', ''].join('\n');
  await fs.mkdir(parent, { recursive: true });
  const temporary = target + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temporary, brief, { flag: 'wx' });
    await fs.rename(temporary, target);
  } finally {
    await fs.rm(temporary, { force: true });
  }
  return {
    briefPath: path.relative(workspace, target), topic, template: options.template,
    method: 'extractive', usedModel: false, sourceCount: files.length, excerptCount: rows.length,
    wikiPaths: [...wikiPaths],
  };
}
