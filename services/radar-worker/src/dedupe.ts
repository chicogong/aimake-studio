import type { UnifiedRadarItem } from './types.js';

const TRACKING_PARAMS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'ref', 'source', 'spm', 'fbclid', 'gclid', 'mc_cid', 'mc_eid',
];

const SEO_FLUFF_TERMS = [
  'ultimate guide', 'top 10', 'top 5', 'game changer', 'revolutionize',
  'cheat sheet', 'secrets revealed', "you won't believe", '10x your', '震惊', '必看',
];

export function canonicalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    for (const p of TRACKING_PARAMS) u.searchParams.delete(p);
    const qs = u.searchParams.toString();
    const pathname = u.pathname.replace(/\/+$/, '') || '/';
    return `${u.protocol}//${u.host}${pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return '';
  }
}

export function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .slice(0, 72);
}

export function stableId(prefix: string, input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function calcAuthenticityScore(item: Partial<UnifiedRadarItem>): number {
  let score = 58;
  if (item.sourceKind === 'hackernews') score = 84;
  else if (item.sourceKind === 'github') score = 82;
  else if (item.sourceKind === 'rss' && item.source?.toLowerCase().includes('arxiv')) score = 86;
  else if (item.sourceKind === 'rss' || item.sourceKind === 'dailyhot') score = 70;

  if (typeof item.score === 'number' && item.score > 0) {
    score += Math.min(12, Math.round(Math.log10(item.score + 1) * 4));
  }
  const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
  for (const term of SEO_FLUFF_TERMS) {
    if (text.includes(term)) score -= 12;
  }
  return Math.max(10, Math.min(99, score));
}

export function dedupeAndRank(
  items: UnifiedRadarItem[],
  windowDays = 30,
  nowMs = Date.now()
): UnifiedRadarItem[] {
  const cutoffMs = nowMs - windowDays * 24 * 60 * 60 * 1000;
  const byUrl = new Map<string, UnifiedRadarItem>();
  const byTitle = new Map<string, string>();

  for (const raw of items) {
    const canon = canonicalizeUrl(raw.url);
    if (!canon) continue;
    const ts = Date.parse(raw.publishedAt);
    if (Number.isNaN(ts) || ts < cutoffMs || ts > nowMs + 24 * 60 * 60 * 1000) continue;

    const titleKey = normalizeTitleKey(raw.title);
    const existingUrl = byUrl.has(canon) ? canon : (titleKey ? byTitle.get(titleKey) : undefined);

    if (existingUrl && byUrl.has(existingUrl)) {
      const prev = byUrl.get(existingUrl)!;
      const mergedChannels = [...new Set([...prev.channels, ...raw.channels])];
      const mergedTags = [...new Set([...(prev.tags || []), ...(raw.tags || [])])];
      const crossSourceBoost = prev.source !== raw.source ? 6 : 0;
      byUrl.set(existingUrl, {
        ...prev,
        score: Math.max(prev.score || 0, raw.score || 0) + crossSourceBoost * 10,
        authenticityScore: Math.min(99, Math.max(prev.authenticityScore, raw.authenticityScore) + crossSourceBoost),
        discussionUrl: prev.discussionUrl || raw.discussionUrl,
        summary: (prev.summary?.length || 0) >= (raw.summary?.length || 0) ? prev.summary : raw.summary,
        channels: mergedChannels,
        tags: mergedTags.length ? mergedTags : undefined,
        voiceCategory: prev.voiceCategory || raw.voiceCategory,
      });
      continue;
    }

    const normalized: UnifiedRadarItem = { ...raw, url: canon };
    byUrl.set(canon, normalized);
    if (titleKey) byTitle.set(titleKey, canon);
  }

  return [...byUrl.values()].sort((a, b) => {
    const ageHoursA = Math.max(1, (nowMs - Date.parse(a.publishedAt)) / 3_600_000);
    const ageHoursB = Math.max(1, (nowMs - Date.parse(b.publishedAt)) / 3_600_000);
    const rankA = (a.authenticityScore + Math.log10((a.score || 1) + 1) * 14) / Math.pow(ageHoursA + 12, 0.32);
    const rankB = (b.authenticityScore + Math.log10((b.score || 1) + 1) * 14) / Math.pow(ageHoursB + 12, 0.32);
    return rankB - rankA;
  });
}
