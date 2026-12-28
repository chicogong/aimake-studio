import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { V3_FLAGSHIP_TEMPLATES } from '../studio/v3-flagship.js';
import type { CanonicalPlatformKey } from './platform-registry.js';

export type CreativeStyleSource = 'aimake-template' | 'curated-aesthetic' | 'external-skill';

export interface CreativeStyleEntry {
  id: string;
  name: string;
  source: CreativeStyleSource;
  category: string;
  description: string;
  recommendedPlatforms: CanonicalPlatformKey[];
  aspectHints: string[];
  tags: string[];
  templateId?: string;
  skillPath?: string;
  palette?: string[];
}

export const CURATED_CREATIVE_STYLES: CreativeStyleEntry[] = [
  {
    id: 'pastel-perspective-carousel',
    name: 'Pastel Perspective Carousel (柔和撞色斜切卡)',
    source: 'curated-aesthetic',
    category: 'carousel',
    description: '高辨识度柔和撞色 + 居中倾斜实拍界面框 + 干净大字，适合小红书/即刻/X 爆款多图轮播。',
    recommendedPlatforms: ['xhs', 'jike', 'x', 'douyin'],
    aspectHints: ['3:4', '4:5'],
    tags: ['non-beige', 'carousel', 'xhs', 'product-showcase'],
    palette: ['#F6F1FF', '#2E1065', '#6D28D9', '#F472B6'],
  },
  {
    id: 'liquid-glass-showcase',
    name: 'Liquid Glass (液态玻璃通透质感)',
    source: 'curated-aesthetic',
    category: 'showcase',
    description: '高通透毛玻璃分层、微高光折射与浅景深，适合 AI 工具、macOS 应用与新品发布封面。',
    recommendedPlatforms: ['xhs', 'x', 'youtube', 'bilibili'],
    aspectHints: ['16:9', '3:4'],
    tags: ['glassmorphism', 'apple', 'launch', 'tech'],
    palette: ['#0B1120', '#38BDF8', '#E2E8F0'],
  },
  {
    id: 'scrapbook-collage',
    name: 'Imperfect-by-Design Scrapbook (手工拼贴手账风)',
    source: 'curated-aesthetic',
    category: 'editorial',
    description: '刻意保留纸张撕边、胶带、手写批注与高饱和贴纸，强反 AI 味，适合创作者故事与清单。',
    recommendedPlatforms: ['xhs', 'jike', 'wechat'],
    aspectHints: ['3:4', '1:1'],
    tags: ['anti-ai-slop', 'collage', 'storytelling'],
    palette: ['#FFFDF7', '#FF4D4F', '#1D4ED8', '#111827'],
  },
  {
    id: 'risograph-two-tone',
    name: 'Risograph Two-Tone Print (孔版双色印刷风)',
    source: 'curated-aesthetic',
    category: 'poster',
    description: '荧光粉+群青/祖母绿双色套印网点与粗体标题，适合趋势预测、年终复盘与观点海报。',
    recommendedPlatforms: ['xhs', 'x', 'bluesky', 'jike'],
    aspectHints: ['3:4', '16:9'],
    tags: ['risograph', 'print', 'trend', 'bold'],
    palette: ['#FAF7F2', '#0055FF', '#FF3B6B'],
  },
  {
    id: 'acid-brutalist-type',
    name: 'Acid Brutalist Typography (酸性粗野大字报)',
    source: 'curated-aesthetic',
    category: 'poster',
    description: '高反差黑底萤光绿/电光黄、超大字号冲击力与硬边框信息块，适合硬核工程发布与吐槽。',
    recommendedPlatforms: ['x', 'juejin', 'devto', 'bilibili'],
    aspectHints: ['16:9', '3:4'],
    tags: ['brutalist', 'developer', 'high-contrast'],
    palette: ['#09090B', '#D9F99D', '#FFFFFF'],
  },
  {
    id: 'swiss-editorial-grid',
    name: 'Swiss Editorial Grid (瑞士网格编辑部)',
    source: 'curated-aesthetic',
    category: 'article',
    description: '严格栅格、超大数字编号与克制黑白红排版，适合深度技术拆解与长文配图。',
    recommendedPlatforms: ['wechat', 'zhihu', 'juejin', 'devto'],
    aspectHints: ['16:9', '2.35:1', '3:4'],
    tags: ['swiss', 'editorial', 'clean', 'longform'],
    palette: ['#FFFFFF', '#111111', '#DC2626'],
  },
  {
    id: 'apple-dark-keynote',
    name: 'Apple Dark Keynote (暗黑发布会 Bento)',
    source: 'curated-aesthetic',
    category: 'keynote',
    description: '深色纯黑底 + Bento 数据卡片 + 渐变高亮指标，天然适配抖音/B站/YouTube 深色高对比封面。',
    recommendedPlatforms: ['douyin', 'bilibili', 'youtube', 'x'],
    aspectHints: ['16:9', '3:4', '4:3'],
    tags: ['dark-cover', 'bento', 'keynote', 'video'],
    palette: ['#050507', '#18181B', '#60A5FA', '#F8FAFC'],
  },
  {
    id: 'warm-paper-editorial',
    name: 'Warm Paper Editorial (暖纸质感专栏风)',
    source: 'curated-aesthetic',
    category: 'article',
    description: '低刺激米白纸底、衬线标题与舒适留白，适合微信公众号长文、知乎专栏与个人随笔。',
    recommendedPlatforms: ['wechat', 'zhihu', 'xhs'],
    aspectHints: ['2.35:1', '3:4'],
    tags: ['warm', 'essay', 'wechat', 'readable'],
    palette: ['#FAF8F4', '#1F2937', '#B45309'],
  },
  {
    id: 'geek-whiteboard',
    name: 'Geek Whiteboard (极客架构白板手绘风)',
    source: 'curated-aesthetic',
    category: 'technical',
    description: '工程架构图、流程箭头与手绘圈注，适合开源工具评测、系统设计与开发者教程。',
    recommendedPlatforms: ['juejin', 'devto', 'zhihu', 'x', 'bluesky'],
    aspectHints: ['16:9', '4:3'],
    tags: ['architecture', 'diagram', 'developer'],
    palette: ['#FFFFFF', '#0F172A', '#2563EB', '#F59E0B'],
  },
  {
    id: 'founder-story-carousel',
    name: 'Founder Story Carousel (独立开发者故事卡片)',
    source: 'curated-aesthetic',
    category: 'carousel',
    description: '真实截图 + 痛点前后对比 + 关键数字卡片，适合 Build-in-Public 进度播报与冷启动引流。',
    recommendedPlatforms: ['xhs', 'x', 'jike', 'linkedin', 'bluesky'],
    aspectHints: ['3:4', '16:9'],
    tags: ['indie-hacker', 'build-in-public', 'case-study'],
    palette: ['#0F172A', '#10B981', '#F8FAFC'],
  },
];

function parseSkillFrontmatter(markdown: string): { name?: string; description?: string } {
  const fm = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return {};
  const block = fm[1];
  const nameMatch = block.match(/^name:\s*(.+)$/m);
  const descMatch = block.match(/^description:\s*(.+)$/m);
  const stripQuotes = (s?: string) => (s ? s.trim().replace(/^['"]|['"]$/g, '') : undefined);
  return {
    name: stripQuotes(nameMatch?.[1]),
    description: stripQuotes(descMatch?.[1]),
  };
}

function inferPlatformsFromSkillText(text: string): CanonicalPlatformKey[] {
  const lower = text.toLowerCase();
  const out: CanonicalPlatformKey[] = [];
  const add = (p: CanonicalPlatformKey) => {
    if (!out.includes(p)) out.push(p);
  };
  if (/小红书|xiaohongshu|carousel|poster|cover|xhs/.test(lower)) add('xhs');
  if (/抖音|douyin|9:16|vertical|promo|video/.test(lower)) add('douyin');
  if (/b站|bilibili|16:9|promo|video/.test(lower)) add('bilibili');
  if (/公众号|wechat|article|editorial/.test(lower)) add('wechat');
  if (/知乎|zhihu|article/.test(lower)) add('zhihu');
  if (/掘金|juejin|dev|code|tech/.test(lower)) add('juejin');
  if (/dev\.to|devto|github|open.?source|seo/.test(lower)) add('devto');
  if (/\bx\b|twitter|thread|launch/.test(lower)) add('x');
  if (/youtube|video|promo|en\b/.test(lower)) add('youtube');
  if (/bluesky|bsky|social/.test(lower)) add('bluesky');
  return out.length > 0 ? out : ['xhs', 'wechat', 'x'];
}

async function scanSkillsDirectory(dirPath: string): Promise<CreativeStyleEntry[]> {
  const resolved = path.resolve(dirPath);
  if (!fsSync.existsSync(resolved)) return [];
  const entries = await fs.readdir(resolved, { withFileTypes: true }).catch(() => []);
  const out: CreativeStyleEntry[] = [];

  for (const ent of entries) {
    if (!ent.isDirectory() || ent.name.startsWith('.')) continue;
    const skillFile = path.join(resolved, ent.name, 'SKILL.md');
    if (!fsSync.existsSync(skillFile)) continue;
    const raw = await fs.readFile(skillFile, 'utf8').catch(() => '');
    if (!raw) continue;
    const fm = parseSkillFrontmatter(raw);
    const id = `skill:${fm.name || ent.name}`;
    const desc = fm.description || `外部/工作区 Skill (${ent.name})`;
    out.push({
      id,
      name: fm.name || ent.name,
      source: 'external-skill',
      category: 'skill',
      description: desc,
      recommendedPlatforms: inferPlatformsFromSkillText(`${ent.name} ${desc}`),
      aspectHints: ['3:4', '16:9'],
      tags: ['skill', ent.name],
      skillPath: skillFile,
    });
  }

  return out;
}

export interface ListStylesOptions {
  workspaceDir?: string;
  extraSkillsDirs?: string[];
  includeHomeSkills?: boolean;
  repoRoot?: string;
}

export async function listCreativeStylesAndSkills(opts?: ListStylesOptions): Promise<{
  total: number;
  bySource: Record<CreativeStyleSource, number>;
  items: CreativeStyleEntry[];
}> {
  const items: CreativeStyleEntry[] = [];
  const seen = new Set<string>();
  const pushUnique = (entry: CreativeStyleEntry) => {
    if (seen.has(entry.id)) return;
    seen.add(entry.id);
    items.push(entry);
  };

  // 1. Curated diverse aesthetics (non-beige, multi-genre)
  for (const style of CURATED_CREATIVE_STYLES) {
    pushUnique(style);
  }

  // 2. Built-in Aimake V3 flagship templates
  for (const tpl of V3_FLAGSHIP_TEMPLATES) {
    pushUnique({
      id: `template:${tpl.id}`,
      name: `${tpl.nameZh} / ${tpl.nameEn} (${tpl.defaultAspect})`,
      source: 'aimake-template',
      category: tpl.theme,
      description: tpl.roleZh,
      recommendedPlatforms:
        tpl.defaultAspect === '16:9'
          ? ['bilibili', 'youtube', 'x', 'juejin']
          : tpl.defaultAspect === '9:16'
            ? ['douyin', 'xhs', 'youtube']
            : ['xhs', 'jike', 'wechat'],
      aspectHints: tpl.supportedAspects,
      tags: [...tpl.tags, tpl.defaultAspect, 'aimake-template'],
      templateId: tpl.id,
    });
  }

  // 3. Discover workspace, repo, and external Skills (SKILL.md)
  const candidateSkillDirs: string[] = [];
  if (opts?.workspaceDir) {
    const ws = path.resolve(opts.workspaceDir);
    candidateSkillDirs.push(path.join(ws, '.agents', 'skills'));
    candidateSkillDirs.push(path.join(ws, '.claude', 'skills'));
    candidateSkillDirs.push(path.join(ws, 'skills'));
  }
  if (opts?.repoRoot) {
    candidateSkillDirs.push(path.join(path.resolve(opts.repoRoot), 'skills'));
  }
  for (const extra of opts?.extraSkillsDirs || []) {
    if (extra && extra.trim()) candidateSkillDirs.push(path.resolve(extra.trim()));
  }
  if (opts?.includeHomeSkills !== false) {
    const homeGithubSkills = path.join(os.homedir(), 'Github', 'skills');
    if (fsSync.existsSync(homeGithubSkills)) {
      candidateSkillDirs.push(homeGithubSkills);
    }
  }

  const visitedDirs = new Set<string>();
  for (const dir of candidateSkillDirs) {
    const norm = path.resolve(dir);
    if (visitedDirs.has(norm)) continue;
    visitedDirs.add(norm);
    const found = await scanSkillsDirectory(norm);
    for (const s of found) pushUnique(s);
  }

  const bySource: Record<CreativeStyleSource, number> = {
    'curated-aesthetic': 0,
    'aimake-template': 0,
    'external-skill': 0,
  };
  for (const it of items) {
    bySource[it.source] += 1;
  }

  return {
    total: items.length,
    bySource,
    items,
  };
}

export async function resolveCreativeStyle(
  idOrQuery: string,
  opts?: ListStylesOptions
): Promise<CreativeStyleEntry | null> {
  const q = String(idOrQuery || '').trim().toLowerCase();
  if (!q) return null;
  const catalog = await listCreativeStylesAndSkills(opts);
  return (
    catalog.items.find((i) => i.id.toLowerCase() === q) ||
    catalog.items.find((i) => i.templateId?.toLowerCase() === q) ||
    catalog.items.find((i) => i.name.toLowerCase() === q) ||
    catalog.items.find((i) => i.id.toLowerCase().includes(q) || i.name.toLowerCase().includes(q)) ||
    null
  );
}

export async function recommendStylesForPlatform(
  platform: CanonicalPlatformKey,
  opts?: ListStylesOptions
): Promise<CreativeStyleEntry[]> {
  const catalog = await listCreativeStylesAndSkills(opts);
  return catalog.items.filter((i) => i.recommendedPlatforms.includes(platform));
}
