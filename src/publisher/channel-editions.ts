import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  appendLedgerEvent,
  buildCalendarPlan,
  buildPublishedTimeline,
  defaultLedgerPath,
  readLedgerEvents,
  type CalendarSlot,
  type CreatorLedgerEvent,
  type ExtendedPlatformKey,
  type TimelineEntry,
} from '../studio/creator-ledger.js';
import { loadWorkEditorState } from '../studio/work-editor.js';
import { inspectByoaJob, listByoaJobs, shortRevFromHash } from '../jobs/byoa-handoff.js';
import {
  readChannelReceipt,
  receiptId as computeReceiptId,
  runChannelOperation,
  type ChannelReceipt,
} from './channel-receipt.js';

export type ChannelKey = 'wechat' | 'xhs';
export type ChannelCapabilityStatus = 'local_only' | 'manual_handoff' | 'api_verified' | 'restricted';
export type ChannelEditionReviewState = 'pending_review' | 'accepted' | 'needs_recheck';

export interface ExternalLinkItem {
  url: string;
  label?: string;
  domain: string;
  valid: boolean;
  reason?: string;
}

export interface ChannelCardItem {
  order: number;
  role: 'cover' | 'process' | 'checklist' | 'cta' | 'image';
  title?: string;
  caption: string;
  body?: string;
  assetRef?: string;
}

export interface ParagraphSnapshot {
  index: number;
  hash: string;
  text: string;
}

export interface AffectedParagraph {
  paragraphIndex: number;
  reason: 'source_modified' | 'source_removed';
  previousText: string;
  currentText?: string;
}

export interface ChannelEditionRecord {
  schemaVersion: 1;
  editionId: string;
  channel: ChannelKey;
  sourceWorkId: string;
  sourceJobId?: string;
  sourceProposalPath?: string;
  sourceBaseRev: string;
  sourceBaseHash: string;
  projectId: string;
  brandId: string;
  accountId: string;
  accountLabel: string;
  voiceMode: 'personal' | 'product_announcement' | 'neutral';
  byline: string;
  title: string;
  opening: string;
  body: string;
  cards: ChannelCardItem[];
  externalLinks: ExternalLinkItem[];
  tags: string[];
  // Strictly internal author area — NEVER included in reader preview/export
  authorChecks: string[];
  storyboardNotes: string[];
  evidenceRefs: string[];
  caveats: string[];
  /** Ambiguous/uncertain blocks awaiting explicit author classification (blocks delivery until cleared). */
  uncertainBlocks: string[];
  /** Explicit public release authorization; external_service processing does NOT imply publicAllowed: true. */
  publicAllowed: boolean;
  reviewState: ChannelEditionReviewState;
  acceptedAt?: string;
  acceptedBy?: string;
  approvalRevoked?: boolean;
  approvalRevokedReason?: string;
  editionRev: string;
  contentHash: string;
  sourceParagraphs: ParagraphSnapshot[];
  affectedParagraphs: AffectedParagraph[];
  simulationMode: 'local_sandbox';
  createdAt: string;
  updatedAt: string;
}

export interface ChannelCapabilityEntry {
  channel: ChannelKey | 'blog';
  label: string;
  status: ChannelCapabilityStatus;
  statusLabel: string;
  accountId: string;
  accountLabel: string;
  accountType: 'local_sandbox' | 'real_unauthorized';
  authTier: 'local_agent' | 'external_service' | 'none';
  simulated: boolean;
  lastCheckedAt: string;
  reason: string;
}

export interface ChannelCheckItem {
  key:
    | 'body_clean'
    | 'uncertain_blocks_resolved'
    | 'byline_present'
    | 'account_bound'
    | 'numbers_preserved'
    | 'versions_preserved'
    | 'cards_ready'
    | 'links_valid'
    | 'privacy_scope'
    | 'source_current';
  label: string;
  ok: boolean;
  detail: string;
  blocking: boolean;
}

export interface ChannelValidationResult {
  ok: boolean;
  checks: ChannelCheckItem[];
  missingNumbers: string[];
  missingVersions: string[];
  invalidLinks: ExternalLinkItem[];
  internalLeakHits: string[];
}

export interface ChannelScheduleRecord {
  slotId: string;
  editionId: string;
  editionRev: string;
  channel: ChannelKey;
  sourceWorkId: string;
  sourceBaseRev: string;
  accountId: string;
  scheduledAtUtc: string;
  timezone: string;
  displayLocalTime: string;
  localIso?: string;
  parseMode?: 'target_local' | 'explicit_offset';
  confirmationNotice?: string;
  intentWeek: string;
  status: 'scheduled' | 'canceled' | 'published' | 'unknown';
  receiptId?: string;
  simulated: true;
  updatedAt: string;
  notes?: string;
}

export interface ChannelEditionPreview {
  editionId: string;
  channel: ChannelKey;
  readerTitle: string;
  readerByline: string;
  readerOpening: string;
  readerBody: string;
  readerCards: ChannelCardItem[];
  readerLinks: Array<{ url: string; label?: string; domain: string }>;
  readerHtml: string;
  internalSummary: {
    authorChecksCount: number;
    storyboardNotesCount: number;
    evidenceRefsCount: number;
    caveatsCount: number;
  };
  validation: ChannelValidationResult;
  simulationNotice: string;
}

export interface ChannelDeliveryResult {
  ok: boolean;
  httpStatus: number;
  code?: string;
  message: string;
  idempotentReplay: boolean;
  idempotencyKey: string;
  receipt?: ChannelReceipt;
  bundleDir?: string;
  bundleFiles?: string[];
  ledgerEventId?: string;
  navigation?: {
    editionId: string;
    editionRev: string;
    sourceWorkId: string;
    sourceBaseRev: string;
    slotId: string;
    receiptId: string;
    simulatedUrl: string;
  };
}

const CAPABILITY_STATUS_LABELS: Record<ChannelCapabilityStatus, string> = {
  local_only: '仅本地',
  manual_handoff: '可人工交接',
  api_verified: '接口已验证',
  restricted: '当前受限',
};

const INTERNAL_SECTION_RE = /^#{2,3}\s*(?:[一二三四五六七八九十]+、|第\s*\d+\s*页[：:]\s*)?(作者检查|作者说明|内部说明|内部备注|分镜结构|分镜脚本|插图建议(?:与图注)?|图注|出处(?:与待人工判断差异)?|待人工判断|发布前人工核对清单|人工核对清单|证据引用|待核实|限制与待核实|检查清单|Author\s*Notes|Storyboard|Checklist)/i;
const INTERNAL_LINE_META_RE = /^(?:\*\*(?:读者问题|下一步行动|图\s*\d+\s*建议)\*\*\s*[：:]|\*图注\*\s*[：:]|出处\s*[：:]|仍需人工判断\s*[：:])/i;
const INTERNAL_LEAK_PATTERNS = [
  /<!--\s*internal/i,
  /<!--\s*author-notes/i,
  /\[作者检查\]/,
  /\[内部备注\]/,
  /\[分镜\]/,
  /\bpublicAllowed\s*[:=]?/i,
  /\bsourceId\s*:/i,
  /\bexternal_service\b/i,
  /\blocal_agent\b/i,
  /\bsrc_workspace\b/i,
  /\brev-[a-f0-9]{6,}\b/i,
  /\bsrc_[a-z0-9_]{6,}\b/i,
  /图\s*\d+\s*建议/,
  /\*?图注\*?\s*[：:]/,
  /仍需人工判断/,
  /人工核对清单/,
  /读者问题\s*[：:]/,
  /下一步行动\s*[：:]/,
  /^出处\s*[：:]/m,
  /放行\s*`?[^\n`]+`?.*进入简报/,
  /第\s*\d+(?:\s*[–-]\s*\d+)?\s*行/,
  /授权门禁/,
  /^主标题\s*[：:]/m,
  /^角标\s*[：:]/m,
  /\[(?:cover|process|checklist|cta|image)\]/i,
];
const UNCERTAIN_INLINE_RE = /(`?(?:external_service|local_agent|src_workspace|publicAllowed|sourceId|rev-[a-f0-9]{6,}|src_[a-z0-9_]{6,})`?)/i;
const inFlightDeliveries = new Map<string, Promise<ChannelDeliveryResult>>();

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function shortRev(hash: string): string {
  return `R${hash.slice(0, 8)}`;
}

function normalizeParagraphs(text: string): ParagraphSnapshot[] {
  return String(text || '')
    .split(/\r?\n\s*\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, index) => ({
      index,
      hash: sha256Hex(p.replace(/\s+/g, ' ')).slice(0, 12),
      text: p,
    }));
}

function editionsDir(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'channel-editions');
}

function editionFile(workspaceDir: string, editionId: string): string {
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(editionId)) {
    throw new Error(`非法的渠道版本标识：${editionId}`);
  }
  return path.join(editionsDir(workspaceDir), `${editionId}.json`);
}

function deliveriesRoot(workspaceDir: string): string {
  return path.join(path.resolve(workspaceDir), '.aimake', 'deliveries');
}

async function atomicWriteJson(target: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await fs.rename(tmp, target);
}

async function readJsonSafe<T>(target: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(target, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineMarkdownSafe(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

function renderSafeMarkdownHtml(markdown: string): string {
  const lines = String(markdown || '').split(/\r?\n/);
  const html: string[] = [];
  let inList = false;
  let paraBuf: string[] = [];

  const flushPara = () => {
    if (paraBuf.length > 0) {
      html.push(`<p>${paraBuf.map((l) => renderInlineMarkdownSafe(l)).join('<br>')}</p>`);
      paraBuf = [];
    }
  };
  const closeList = () => {
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushPara();
      closeList();
      continue;
    }
    if (/^###\s+/.test(trimmed)) {
      flushPara();
      closeList();
      html.push(`<h3>${renderInlineMarkdownSafe(trimmed.replace(/^###\s+/, ''))}</h3>`);
      continue;
    }
    if (/^##\s+/.test(trimmed)) {
      flushPara();
      closeList();
      html.push(`<h2>${renderInlineMarkdownSafe(trimmed.replace(/^##\s+/, ''))}</h2>`);
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      flushPara();
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${renderInlineMarkdownSafe(trimmed.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    closeList();
    paraBuf.push(trimmed);
  }
  flushPara();
  closeList();
  return html.join('\n');
}

function cardRoleLabelZh(role: ChannelCardItem['role'], order: number): string {
  if (role === 'cover') return '封面';
  if (role === 'checklist') return '核对清单';
  if (role === 'cta') return '行动引导';
  if (role === 'image') return `配图 ${order}`;
  return `第 ${order} 页`;
}

export function validateExternalLinks(links: Array<{ url: string; label?: string }>): ExternalLinkItem[] {
  const out: ExternalLinkItem[] = [];
  for (const item of links || []) {
    const raw = String(item?.url || '').trim();
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        out.push({
          url: raw,
          label: item.label,
          domain: '',
          valid: false,
          reason: `仅允许 http/https 外链，当前协议：${parsed.protocol}`,
        });
      } else {
        out.push({
          url: parsed.toString(),
          label: item.label,
          domain: parsed.hostname.toLowerCase(),
          valid: true,
        });
      }
    } catch {
      out.push({
        url: raw,
        label: item.label,
        domain: '',
        valid: false,
        reason: '链接格式无效，须为完整 http(s):// 地址',
      });
    }
  }
  return out;
}

function extractInlineUrls(text: string): Array<{ url: string; label?: string }> {
  const found: Array<{ url: string; label?: string }> = [];
  const seen = new Set<string>();
  const mdRe = /\[([^\]]+)\]\(([^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = mdRe.exec(text)) !== null) {
    const url = m[2].trim();
    if (!seen.has(url)) {
      seen.add(url);
      found.push({ label: m[1].trim(), url });
    }
  }
  return found;
}

function extractKeyNumbers(text: string): string[] {
  const hits = new Set<string>();
  const re = /\b\d+(?:\.\d+)?(?:\s*(?:%|米|km|天|小时|分钟|条|个|份|项|页|字|元|USD|ms|s))?\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const token = m[0].replace(/\s+/g, '');
    if (token.length >= 2 || /\d%/.test(token)) {
      hits.add(token);
    }
  }
  return Array.from(hits).slice(0, 30);
}

function extractVersionTokens(text: string): string[] {
  const hits = new Set<string>();
  const re = /\b(?:v\d+\.\d+(?:\.\d+)?|R[a-f0-9]{6,8})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    hits.add(m[0]);
  }
  return Array.from(hits);
}

export function separateBodyAndAuthorNotes(markdown: string, channel: ChannelKey): {
  title: string;
  opening: string;
  body: string;
  tags: string[];
  authorChecks: string[];
  storyboardNotes: string[];
  evidenceRefs: string[];
  caveats: string[];
  uncertainBlocks: string[];
  publicAllowed: boolean;
  cards: ChannelCardItem[];
  links: ExternalLinkItem[];
} {
  const cleaned = String(markdown || '');
  const authorChecks: string[] = [];
  const storyboardNotes: string[] = [];
  const evidenceRefs: string[] = [];
  const caveats: string[] = [];
  const uncertainBlocks: string[] = [];
  const cards: ChannelCardItem[] = [];
  const tags: string[] = [];
  const tagSet = new Set<string>();
  const explicitlyRestricted = /publicAllowed\s*[:=]\s*false/i.test(cleaned);
  const publicAllowed = !explicitlyRestricted && /publicAllowed\s*[:=]\s*true/i.test(cleaned);

  const withoutComments = cleaned.replace(
    /<!--\s*(?:author-notes|internal)[\s\S]*?-->/gi,
    (block) => {
      const inner = block
        .replace(/^<!--\s*(?:author-notes|internal)\s*/i, '')
        .replace(/-->$/, '')
        .trim();
      if (inner) authorChecks.push(inner);
      return '';
    },
  );

  const addTag = (t: string) => {
    const clean = t.trim().replace(/^#/, '');
    if (clean && !tagSet.has(clean)) {
      tagSet.add(clean);
      tags.push(clean);
    }
  };

  const lines = withoutComments.split(/\r?\n/);
  const readerLines: string[] = [];
  let currentInternal: 'checks' | 'storyboard' | 'evidence' | 'caveats' | null = null;
  let currentCard: { order: number; role: ChannelCardItem['role']; title: string; bodyLines: string[] } | null = null;
  let inXhsBodySection = false;
  let title = '';

  const isSourceOrAuthLine = (text: string): boolean => {
    return (
      /放行\s*`?[^\n`]+`?.*进入简报/.test(text) ||
      /第\s*\d+(?:\s*[–-]\s*\d+)?\s*行/.test(text) ||
      /授权门禁/.test(text) ||
      /未达门槛来源/.test(text) ||
      /拿本机授权顶替/.test(text) ||
      UNCERTAIN_INLINE_RE.test(text)
    );
  };

  const flushCard = () => {
    if (!currentCard) return;
    const bodyText = currentCard.bodyLines.join('\n').trim();
    cards.push({
      order: currentCard.order,
      role: currentCard.role,
      title: currentCard.title,
      caption: currentCard.title,
      body: bodyText,
    });
    currentCard = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^#\s+/.test(trimmed) && !title && !currentInternal && !currentCard) {
      title = trimmed.replace(/^#\s+/, '').trim();
      continue;
    }

    if (/^#{2,3}\s+/.test(trimmed)) {
      flushCard();
      inXhsBodySection = false;
      const headingText = trimmed.replace(/^#{2,3}\s+/, '').trim();

      if (INTERNAL_SECTION_RE.test(trimmed) || /授权门禁/.test(headingText)) {
        if (/分镜|插图建议|图注|storyboard/i.test(headingText)) currentInternal = 'storyboard';
        else if (/证据|出处|evidence/i.test(headingText)) currentInternal = 'evidence';
        else if (/待核实|限制|待人工判断|caveat/i.test(headingText)) currentInternal = 'caveats';
        else currentInternal = 'checks';
        if (/插图建议|图注|授权门禁/.test(headingText)) storyboardNotes.push(headingText);
        continue;
      }

      currentInternal = null;
      if (channel === 'xhs') {
        if (/^(?:封面|第\s*\d+\s*页)/.test(headingText)) {
          const cleanTitle = headingText.replace(/^(?:封面|第\s*\d+\s*页)[：:]?\s*/, '').replace(/[（(][^）)]*[）)]\s*$/, '').trim() || headingText;
          const role: ChannelCardItem['role'] = /封面/.test(headingText)
            ? 'cover'
            : /清单/.test(headingText)
              ? 'checklist'
              : 'process';
          currentCard = {
            order: cards.length + 1,
            role,
            title: cleanTitle,
            bodyLines: [],
          };
          continue;
        }
        if (/^正文与标签$/.test(headingText)) {
          inXhsBodySection = true;
          continue;
        }
      }
      readerLines.push(line);
      continue;
    }

    if (currentInternal) {
      if (!trimmed) continue;
      const item = trimmed.replace(/^[-*]\s*(?:\[[ xX]\]\s*)?/, '').trim();
      if (!item) continue;
      if (currentInternal === 'storyboard') {
        storyboardNotes.push(item);
        if (channel === 'xhs' && !/插图建议|图注/.test(item)) {
          cards.push({
            order: cards.length + 1,
            role: cards.length === 0 ? 'cover' : /清单/.test(item) ? 'checklist' : 'process',
            title: item,
            caption: item,
          });
        }
      } else if (currentInternal === 'evidence') {
        evidenceRefs.push(item);
      } else if (currentInternal === 'caveats') {
        caveats.push(item);
      } else {
        authorChecks.push(item);
      }
      continue;
    }

    if (INTERNAL_LINE_META_RE.test(trimmed)) {
      if (/^出处\s*[：:]/.test(trimmed)) evidenceRefs.push(trimmed);
      else if (/图\s*\d+\s*建议|图注/.test(trimmed)) storyboardNotes.push(trimmed);
      else if (/仍需人工判断/.test(trimmed)) caveats.push(trimmed);
      else authorChecks.push(trimmed);
      continue;
    }

    if (/<!--\s*(?:internal|author-notes)/i.test(trimmed) || /\[(?:作者检查|内部备注|分镜)\]/.test(trimmed)) {
      authorChecks.push(trimmed);
      continue;
    }

    if (currentCard) {
      if (!trimmed) continue;
      const item = trimmed.replace(/^[-*]\s*/, '').trim();
      if (!item) continue;
      const mainTitleMatch = item.match(/^主标题\s*[：:]\s*(.+)$/);
      if (mainTitleMatch) {
        storyboardNotes.push(item);
        currentCard.title = mainTitleMatch[1].replace(/\*\*/g, '').trim();
        continue;
      }
      const subTitleMatch = item.match(/^副标题\s*[：:]\s*(.+)$/);
      if (subTitleMatch) {
        storyboardNotes.push(item);
        currentCard.bodyLines.push(subTitleMatch[1].replace(/\*\*/g, '').trim());
        continue;
      }
      if (/^(?:角标|配图建议|画面建议)\s*[：:]/.test(item)) {
        storyboardNotes.push(item);
        continue;
      }
      if (isSourceOrAuthLine(item)) {
        evidenceRefs.push(item);
        continue;
      }
      currentCard.bodyLines.push(item.replace(/\*\*/g, ''));
      continue;
    }

    if (channel === 'xhs' && inXhsBodySection && trimmed) {
      const hashtagMatches = trimmed.match(/#[^\s#]+/g);
      if (hashtagMatches && trimmed.replace(/#[^\s#]+/g, '').trim() === '') {
        hashtagMatches.forEach(addTag);
        continue;
      }
    }

    if (trimmed && /^出处\s*[：:]/.test(trimmed)) {
      evidenceRefs.push(trimmed);
      continue;
    }
    if (trimmed && isSourceOrAuthLine(trimmed)) {
      uncertainBlocks.push(trimmed);
      continue;
    }
    readerLines.push(line);
  }
  flushCard();

  const readerText = readerLines.join('\n').trim();
  const paras = readerText.split(/\r?\n\s*\r?\n+/).map((p) => p.trim()).filter(Boolean);
  const opening = paras.length > 1 ? paras[0] : '';
  const body = paras.length > 1 ? paras.slice(1).join('\n\n') : readerText;

  if (channel === 'xhs' && cards.length === 0) {
    cards.push({ order: 1, role: 'cover', title: title || '封面图卡', caption: title || '封面图卡' });
    cards.push({ order: 2, role: 'process', title: '关键要点', caption: opening.slice(0, 60) || '关键步骤与过程图', body: opening.slice(0, 120) });
    cards.push({ order: 3, role: 'checklist', title: '可收藏要点清单', caption: '可收藏要点清单' });
  }

  const links = validateExternalLinks(extractInlineUrls(readerText));
  return {
    title: title || (channel === 'wechat' ? '公众号改编稿' : '小红书改编稿'),
    opening,
    body,
    tags,
    authorChecks,
    storyboardNotes,
    evidenceRefs,
    caveats,
    uncertainBlocks,
    publicAllowed,
    cards,
    links,
  };
}

function computeEditionHash(rec: Pick<ChannelEditionRecord, 'title' | 'opening' | 'body' | 'byline' | 'cards' | 'externalLinks' | 'accountId' | 'channel'>): string {
  return sha256Hex(
    JSON.stringify({
      channel: rec.channel,
      accountId: rec.accountId,
      byline: rec.byline,
      title: rec.title,
      opening: rec.opening,
      body: rec.body,
      cards: rec.cards,
      links: rec.externalLinks.map((l) => l.url),
    }),
  );
}

export function getChannelCapabilityMatrix(options?: {
  brandId?: string;
  projectId?: string;
  now?: string;
}): ChannelCapabilityEntry[] {
  const checkedAt = options?.now || new Date().toISOString();
  const scopeSuffix = options?.brandId ? `（${options.brandId}）` : '';
  return [
    {
      channel: 'wechat',
      label: '微信公众号',
      status: 'manual_handoff',
      statusLabel: CAPABILITY_STATUS_LABELS.manual_handoff,
      accountId: `sandbox_wechat_${options?.brandId || 'demo'}`,
      accountLabel: `本机模拟公众号${scopeSuffix}`,
      accountType: 'local_sandbox',
      authTier: 'local_agent',
      simulated: true,
      lastCheckedAt: checkedAt,
      reason: '默认生成本地内联 HTML 与素材清单；真实公众号草稿接口未授权，当前仅本机模拟。',
    },
    {
      channel: 'xhs',
      label: '小红书',
      status: 'local_only',
      statusLabel: CAPABILITY_STATUS_LABELS.local_only,
      accountId: `sandbox_xhs_${options?.brandId || 'demo'}`,
      accountLabel: `本机模拟小红书${scopeSuffix}`,
      accountType: 'local_sandbox',
      authTier: 'local_agent',
      simulated: true,
      lastCheckedAt: checkedAt,
      reason: '默认生成有序图卡、正文与检查清单；真实平台登录与自动发布未授权，当前仅本机模拟。',
    },
    {
      channel: 'blog',
      label: '自有博客 / MDX',
      status: 'local_only',
      statusLabel: CAPABILITY_STATUS_LABELS.local_only,
      accountId: `local_blog_${options?.projectId || 'demo'}`,
      accountLabel: '本地原稿基准',
      accountType: 'local_sandbox',
      authTier: 'local_agent',
      simulated: true,
      lastCheckedAt: checkedAt,
      reason: '原稿保持只读基准，仅用于对比、数字/版本核验和改源影响追踪。',
    },
  ];
}

export async function listChannelEditions(workspaceDir: string): Promise<ChannelEditionRecord[]> {
  const dir = editionsDir(workspaceDir);
  let files: string[] = [];
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith('.json'));
  } catch {
    return [];
  }
  const records: ChannelEditionRecord[] = [];
  for (const f of files) {
    const rec = await readJsonSafe<ChannelEditionRecord>(path.join(dir, f));
    if (rec && rec.schemaVersion === 1) records.push(rec);
  }
  return records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getChannelEdition(workspaceDir: string, editionId: string): Promise<ChannelEditionRecord | null> {
  return readJsonSafe<ChannelEditionRecord>(editionFile(workspaceDir, editionId));
}

export async function importChannelEditionFromE(options: {
  workspaceDir: string;
  jobId: string;
  channel: ChannelKey;
  byline?: string;
  accountId?: string;
  accountLabel?: string;
  voiceMode?: 'personal' | 'product_announcement' | 'neutral';
}): Promise<ChannelEditionRecord> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const inspected = await inspectByoaJob({ workspaceDir, jobId: options.jobId });
  if (!inspected.ok || !inspected.data) {
    throw new Error(inspected.error?.message || `未找到 E 交接任务 ${options.jobId}`);
  }
  const job = inspected.data;
  if (!job.workId) {
    throw new Error(`任务 ${options.jobId} 缺少关联作品 ID`);
  }
  const output = job.outputs.find((o) => String(o.channel).toLowerCase() === options.channel);
  if (!output) {
    throw new Error(`任务 ${options.jobId} 中未找到渠道 ${options.channel} 的待审/已审稿`);
  }

  const jobDir = path.join(workspaceDir, 'jobs', options.jobId);
  const jobInputs = await readJsonSafe<{ baseHash?: string; baseRev?: string; projectId?: string; brandId?: string }>(
    path.join(jobDir, 'inputs.json'),
  );
  const jobChecks = await readJsonSafe<{
    acceptedEditions?: Array<{ editionId?: string; channel?: string }>;
  }>(path.join(jobDir, 'checks.json'));
  const jobOutAbs = path.join(jobDir, output.path);
  const rawMd = await fs.readFile(jobOutAbs, 'utf8');
  const ed = await loadWorkEditorState({ workspaceDir, workId: job.workId });
  const parsed = separateBodyAndAuthorNotes(rawMd, options.channel);
  const now = new Date().toISOString();
  const isAlreadyAcceptedInE = Array.isArray(jobChecks?.acceptedEditions)
    ? jobChecks.acceptedEditions.some((a) => a.editionId === output.editionId || a.channel === options.channel)
    : false;
  const resolvedBrandId = job.brandId || jobInputs?.brandId || '';
  const resolvedProjectId = job.projectId || jobInputs?.projectId || '';
  const resolvedBaseHash = jobInputs?.baseHash || ed.diskHash;
  const resolvedBaseRev = job.baseRev || jobInputs?.baseRev || shortRevFromHash(resolvedBaseHash);

  const accountId = options.accountId || `sandbox_${options.channel}_${resolvedBrandId || 'demo'}`;
  const accountLabel =
    options.accountLabel ||
    `本机模拟${options.channel === 'wechat' ? '公众号' : '小红书'}（${resolvedBrandId || 'demo'}）`;
  const byline = options.byline !== undefined ? options.byline : '';

  const editionId = `ce_${options.channel}_${sha256Hex(`${options.jobId}:${output.editionId}:${options.channel}`).slice(0, 12)}`;
  const existing = await getChannelEdition(workspaceDir, editionId);
  const record: ChannelEditionRecord = {
    schemaVersion: 1,
    editionId,
    channel: options.channel,
    sourceWorkId: job.workId,
    sourceJobId: options.jobId,
    sourceProposalPath: output.path,
    sourceBaseRev: resolvedBaseRev,
    sourceBaseHash: resolvedBaseHash,
    projectId: resolvedProjectId,
    brandId: resolvedBrandId,
    accountId: existing?.accountId || accountId,
    accountLabel: existing?.accountLabel || accountLabel,
    voiceMode: existing?.voiceMode || options.voiceMode || 'personal',
    byline: existing ? existing.byline : byline,
    title: existing ? existing.title : parsed.title,
    opening: existing ? existing.opening : parsed.opening,
    body: existing ? existing.body : parsed.body,
    cards: existing ? existing.cards : parsed.cards,
    externalLinks: existing ? existing.externalLinks : parsed.links,
    tags: existing ? existing.tags : parsed.tags,
    authorChecks: existing ? existing.authorChecks : parsed.authorChecks,
    storyboardNotes: existing ? existing.storyboardNotes : parsed.storyboardNotes,
    evidenceRefs: existing ? existing.evidenceRefs : parsed.evidenceRefs,
    caveats: existing ? existing.caveats : parsed.caveats,
    uncertainBlocks: existing ? (existing.uncertainBlocks || []) : parsed.uncertainBlocks,
    publicAllowed: existing ? Boolean(existing.publicAllowed) : parsed.publicAllowed,
    reviewState: existing
      ? existing.reviewState
      : isAlreadyAcceptedInE
        ? 'accepted'
        : 'pending_review',
    acceptedAt: existing?.acceptedAt || (isAlreadyAcceptedInE ? now : undefined),
    acceptedBy: existing?.acceptedBy || (isAlreadyAcceptedInE ? 'byoa_e' : undefined),
    editionRev: '',
    contentHash: '',
    sourceParagraphs: normalizeParagraphs(ed.content),
    affectedParagraphs: existing?.affectedParagraphs || [],
    simulationMode: 'local_sandbox',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  record.contentHash = computeEditionHash(record);
  record.editionRev = shortRev(record.contentHash);
  await atomicWriteJson(editionFile(workspaceDir, editionId), record);
  return record;
}

export async function saveChannelEdition(options: {
  workspaceDir: string;
  editionId: string;
  patch: Partial<
    Pick<
      ChannelEditionRecord,
      | 'title'
      | 'opening'
      | 'body'
      | 'byline'
      | 'accountId'
      | 'accountLabel'
      | 'voiceMode'
      | 'cards'
      | 'tags'
      | 'authorChecks'
      | 'storyboardNotes'
      | 'evidenceRefs'
      | 'caveats'
      | 'uncertainBlocks'
      | 'publicAllowed'
    >
  > & { externalLinks?: Array<{ url: string; label?: string }> };
}): Promise<ChannelEditionRecord> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const existing = await getChannelEdition(workspaceDir, options.editionId);
  if (!existing) throw new Error(`未找到渠道版本 ${options.editionId}`);
  const now = new Date().toISOString();

  const accountChanged =
    typeof options.patch.accountId === 'string' &&
    options.patch.accountId.trim() &&
    options.patch.accountId.trim() !== existing.accountId;

  const updated: ChannelEditionRecord = {
    ...existing,
    ...(options.patch.title !== undefined ? { title: String(options.patch.title).trim() } : {}),
    ...(options.patch.opening !== undefined ? { opening: String(options.patch.opening) } : {}),
    ...(options.patch.body !== undefined ? { body: String(options.patch.body) } : {}),
    ...(options.patch.byline !== undefined ? { byline: String(options.patch.byline).trim() } : {}),
    ...(options.patch.accountId !== undefined ? { accountId: String(options.patch.accountId).trim() } : {}),
    ...(options.patch.accountLabel !== undefined ? { accountLabel: String(options.patch.accountLabel).trim() } : {}),
    ...(options.patch.voiceMode !== undefined ? { voiceMode: options.patch.voiceMode } : {}),
    ...(options.patch.cards !== undefined ? { cards: options.patch.cards } : {}),
    ...(options.patch.tags !== undefined ? { tags: options.patch.tags } : {}),
    ...(options.patch.externalLinks !== undefined
      ? { externalLinks: validateExternalLinks(options.patch.externalLinks) }
      : {}),
    ...(options.patch.authorChecks !== undefined ? { authorChecks: options.patch.authorChecks } : {}),
    ...(options.patch.storyboardNotes !== undefined ? { storyboardNotes: options.patch.storyboardNotes } : {}),
    ...(options.patch.evidenceRefs !== undefined ? { evidenceRefs: options.patch.evidenceRefs } : {}),
    ...(options.patch.caveats !== undefined ? { caveats: options.patch.caveats } : {}),
    ...(options.patch.uncertainBlocks !== undefined ? { uncertainBlocks: options.patch.uncertainBlocks } : {}),
    ...(options.patch.publicAllowed !== undefined ? { publicAllowed: Boolean(options.patch.publicAllowed) } : {}),
    updatedAt: now,
  };

  if (accountChanged && existing.reviewState === 'accepted') {
    updated.reviewState = 'pending_review';
    updated.approvalRevoked = true;
    updated.approvalRevokedReason = `目标账号已从 ${existing.accountId} 变更为 ${updated.accountId}，旧批准已失效`;
    updated.acceptedAt = undefined;
    updated.acceptedBy = undefined;
  }

  updated.contentHash = computeEditionHash(updated);
  updated.editionRev = shortRev(updated.contentHash);
  await atomicWriteJson(editionFile(workspaceDir, updated.editionId), updated);
  return updated;
}

export async function acceptChannelEdition(options: {
  workspaceDir: string;
  editionId: string;
  ifMatchRev: string;
  actor?: string;
}): Promise<{ ok: boolean; httpStatus: number; code?: string; message: string; edition?: ChannelEditionRecord }> {
  const workspaceDir = path.resolve(options.workspaceDir);
  const existing = await getChannelEdition(workspaceDir, options.editionId);
  if (!existing) {
    return { ok: false, httpStatus: 404, code: 'EDITION_NOT_FOUND', message: `未找到渠道版本 ${options.editionId}` };
  }
  if (!options.ifMatchRev || (options.ifMatchRev !== existing.editionRev && options.ifMatchRev !== existing.contentHash)) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'EDITION_VERSION_CONFLICT',
      message: `版本校验失败（传入 ${options.ifMatchRev || '空'}，当前版本 ${existing.editionRev}）`,
    };
  }
  const now = new Date().toISOString();
  const accepted: ChannelEditionRecord = {
    ...existing,
    reviewState: 'accepted',
    acceptedAt: now,
    acceptedBy: options.actor || 'creator',
    approvalRevoked: false,
    approvalRevokedReason: undefined,
    updatedAt: now,
  };
  await atomicWriteJson(editionFile(workspaceDir, accepted.editionId), accepted);
  return { ok: true, httpStatus: 200, message: '已采纳渠道稿件，现可进入排期与本机模拟交付。', edition: accepted };
}

export async function reconcileSourceChangesForWork(
  workspaceDir: string,
  workId: string,
): Promise<{
  workId: string;
  currentRev: string;
  currentHash: string;
  updatedEditions: Array<{ editionId: string; channel: ChannelKey; reviewState: ChannelEditionReviewState; affectedParagraphs: AffectedParagraph[] }>;
}> {
  const absWs = path.resolve(workspaceDir);
  const ed = await loadWorkEditorState({ workspaceDir: absWs, workId });
  const currentHash = ed.diskHash;
  const currentRev = shortRevFromHash(currentHash);
  const currentParas = normalizeParagraphs(ed.content);
  const all = (await listChannelEditions(absWs)).filter((r) => r.sourceWorkId === workId);
  const updatedEditions: Array<{
    editionId: string;
    channel: ChannelKey;
    reviewState: ChannelEditionReviewState;
    affectedParagraphs: AffectedParagraph[];
  }> = [];

  for (const rec of all) {
    if (rec.sourceBaseHash === currentHash) {
      updatedEditions.push({
        editionId: rec.editionId,
        channel: rec.channel,
        reviewState: rec.reviewState,
        affectedParagraphs: rec.affectedParagraphs,
      });
      continue;
    }

    const changed: AffectedParagraph[] = [];
    const prevParas = rec.sourceParagraphs || [];
    for (const prev of prevParas) {
      const curr = currentParas[prev.index];
      if (!curr) {
        changed.push({ paragraphIndex: prev.index, reason: 'source_removed', previousText: prev.text });
      } else if (curr.hash !== prev.hash) {
        changed.push({
          paragraphIndex: prev.index,
          reason: 'source_modified',
          previousText: prev.text,
          currentText: curr.text,
        });
      }
    }

    // Only flag paragraphs that actually appear/share key tokens in this channel edition
    const editionCorpus = `${rec.title}\n${rec.opening}\n${rec.body}\n${rec.evidenceRefs.join('\n')}`;
    const matchedAffected = changed.filter((ch) => {
      const tokens = extractKeyNumbers(ch.previousText)
        .concat(extractVersionTokens(ch.previousText))
        .concat(ch.previousText.slice(0, 12).trim() ? [ch.previousText.slice(0, 12).trim()] : []);
      return tokens.some((tok) => tok.length >= 2 && editionCorpus.includes(tok));
    });

    if (matchedAffected.length > 0) {
      rec.affectedParagraphs = matchedAffected;
      rec.reviewState = 'needs_recheck';
    }
    rec.sourceBaseHash = currentHash;
    rec.sourceBaseRev = currentRev;
    rec.sourceParagraphs = currentParas;
    rec.updatedAt = new Date().toISOString();
    await atomicWriteJson(editionFile(absWs, rec.editionId), rec);
    updatedEditions.push({
      editionId: rec.editionId,
      channel: rec.channel,
      reviewState: rec.reviewState,
      affectedParagraphs: rec.affectedParagraphs,
    });
  }

  return { workId, currentRev, currentHash, updatedEditions };
}

export function validateChannelEdition(
  edition: ChannelEditionRecord,
  sourceContent?: string,
): ChannelValidationResult {
  const readerCombined = `${edition.title}\n${edition.opening}\n${edition.body}\n${edition.cards.map((c) => c.caption).join('\n')}`;
  const internalLeakHits: string[] = [];
  for (const re of INTERNAL_LEAK_PATTERNS) {
    if (re.test(readerCombined)) internalLeakHits.push(re.source);
  }
  if (edition.authorChecks.some((chk) => chk.length > 10 && readerCombined.includes(chk))) {
    internalLeakHits.push('author_check_copied_to_body');
  }

  const invalidLinks = edition.externalLinks.filter((l) => !l.valid);
  const srcNumbers = sourceContent ? extractKeyNumbers(sourceContent) : [];
  const srcVersions = sourceContent ? extractVersionTokens(sourceContent) : [];
  const missingNumbers = srcNumbers.filter((n) => !readerCombined.includes(n));
  const missingVersions = srcVersions.filter((v) => !readerCombined.includes(v));

  const checks: ChannelCheckItem[] = [
    {
      key: 'body_clean',
      label: '正文与作者说明已分离',
      ok: internalLeakHits.length === 0,
      detail: internalLeakHits.length === 0 ? '读者可见正文不含内部检查或分镜标记' : `检测到内部内容混入正文：${internalLeakHits.join('、')}`,
      blocking: true,
    },
    {
      key: 'uncertain_blocks_resolved',
      label: '待归类段落已由作者确认',
      ok: (edition.uncertainBlocks || []).length === 0,
      detail:
        (edition.uncertainBlocks || []).length === 0
          ? '无待归类的模糊内部片段'
          : `仍有 ${(edition.uncertainBlocks || []).length} 段内容含内部标识或来源标记，需作者归类后方可交付`,
      blocking: true,
    },
    {
      key: 'byline_present',
      label: '署名 / 发布身份',
      ok: Boolean(edition.byline.trim()),
      detail: edition.byline.trim() ? `署名：${edition.byline}` : '缺少作者署名或发布身份，禁止送出',
      blocking: true,
    },
    {
      key: 'account_bound',
      label: '目标账号绑定',
      ok: Boolean(edition.accountId.trim()),
      detail: edition.accountId.trim() ? `${edition.accountLabel}（${edition.accountId}）` : '未绑定目标账号',
      blocking: true,
    },
    {
      key: 'links_valid',
      label: '外链安全（http/https 与域名）',
      ok: invalidLinks.length === 0,
      detail:
        invalidLinks.length === 0
          ? edition.externalLinks.length > 0
            ? `已核验域名：${edition.externalLinks.map((l) => l.domain).join('、')}`
            : '无外链'
          : `存在非法链接：${invalidLinks.map((l) => l.reason).join('；')}`,
      blocking: true,
    },
    {
      key: 'numbers_preserved',
      label: '关键数字保留',
      ok: missingNumbers.length === 0,
      detail: missingNumbers.length === 0 ? '未发现关键数字缺失' : `建议核对未出现的数字：${missingNumbers.slice(0, 6).join('、')}`,
      blocking: false,
    },
    {
      key: 'versions_preserved',
      label: '版本号一致',
      ok: missingVersions.length === 0,
      detail: missingVersions.length === 0 ? '关键版本号已保留' : `缺少原稿版本号：${missingVersions.join('、')}`,
      blocking: false,
    },
    {
      key: 'cards_ready',
      label: edition.channel === 'xhs' ? '小红书有序图卡' : '配图与排版结构',
      ok: edition.channel === 'xhs' ? edition.cards.length >= 1 : Boolean(edition.body.trim()),
      detail: edition.channel === 'xhs' ? `共 ${edition.cards.length} 张图卡` : '公众号正文可导出 HTML',
      blocking: false,
    },
    {
      key: 'privacy_scope',
      label: '模拟与公开授权边界',
      ok: Boolean(edition.publicAllowed),
      detail: edition.publicAllowed
        ? '已明确标记允许公开（仍仅在本机模拟环境预览）'
        : '受限（publicAllowed: false）· 仅可本机模拟，禁止导出公开包或外发（external_service 不等于允许公开）',
      blocking: false,
    },
    {
      key: 'source_current',
      label: '原稿版本同步状态',
      ok: edition.reviewState !== 'needs_recheck',
      detail:
        edition.reviewState === 'needs_recheck'
          ? `原稿有 ${edition.affectedParagraphs.length} 个受影响段落待复核`
          : `基于原稿 ${edition.sourceBaseRev}`,
      blocking: false,
    },
  ];

  const ok = checks.filter((c) => c.blocking).every((c) => c.ok);
  return { ok, checks, missingNumbers, missingVersions, invalidLinks, internalLeakHits };
}

export async function previewChannelEdition(
  workspaceDir: string,
  editionId: string,
): Promise<ChannelEditionPreview> {
  const absWs = path.resolve(workspaceDir);
  const edition = await getChannelEdition(absWs, editionId);
  if (!edition) throw new Error(`未找到渠道版本 ${editionId}`);
  const ed = await loadWorkEditorState({ workspaceDir: absWs, workId: edition.sourceWorkId }).catch(() => null);
  const validation = validateChannelEdition(edition, ed?.content);
  const validLinks = edition.externalLinks.filter((l) => l.valid).map((l) => ({
    url: l.url,
    label: l.label,
    domain: l.domain,
  }));

  const openingHtml = edition.opening ? renderSafeMarkdownHtml(edition.opening) : '';
  const bodyHtml = edition.body && edition.body !== edition.opening ? renderSafeMarkdownHtml(edition.body) : '';
  const cardsHtml =
    edition.channel === 'xhs' && edition.cards.length > 0
      ? `<ol class="xhs-cards">${edition.cards
          .map((c) => {
            const label = cardRoleLabelZh(c.role, c.order);
            const heading = (c.title || c.caption || '').trim();
            const headLine = !heading || heading === label ? label : `${label} · ${heading}`;
            const detail = c.body ? `<div class="xhs-card-body">${renderSafeMarkdownHtml(c.body)}</div>` : '';
            return `<li><strong>${escapeHtml(headLine)}</strong>${detail}</li>`;
          })
          .join('')}</ol>`
      : '';
  const tagsHtml =
    edition.tags && edition.tags.length > 0
      ? `<div class="xhs-tags" style="margin-top:8px;font-size:12px;color:var(--ink-secondary,#475569);">${edition.tags
          .map((t) => `<span>#${escapeHtml(t)}</span>`)
          .join(' ')}</div>`
      : '';

  const htmlParts: string[] = [
    `<article data-channel="${escapeHtml(edition.channel)}" data-edition="${escapeHtml(edition.editionRev)}">`,
    `<h1>${escapeHtml(edition.title)}</h1>`,
    edition.byline ? `<p class="byline">作者：${escapeHtml(edition.byline)}</p>` : '',
    openingHtml,
    bodyHtml,
    cardsHtml,
    tagsHtml,
    validLinks.length > 0
      ? `<ul class="refs">${validLinks.map((l) => `<li><a href="${escapeHtml(l.url)}" rel="noopener noreferrer">${escapeHtml(l.label || l.domain)}</a> <small>(${escapeHtml(l.domain)})</small></li>`).join('')}</ul>`
      : '',
    `</article>`,
  ];

  return {
    editionId: edition.editionId,
    channel: edition.channel,
    readerTitle: edition.title,
    readerByline: edition.byline,
    readerOpening: edition.opening,
    readerBody: edition.body,
    readerCards: edition.cards,
    readerLinks: validLinks,
    readerHtml: htmlParts.filter(Boolean).join('\n'),
    internalSummary: {
      authorChecksCount: edition.authorChecks.length,
      storyboardNotesCount: edition.storyboardNotes.length,
      evidenceRefsCount: edition.evidenceRefs.length,
      caveatsCount: edition.caveats.length,
    },
    validation,
    simulationNotice: '本机模拟预览 · 仅展示读者可见正文，已排除作者检查与分镜说明',
  };
}

interface WallParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function pad2(n: number): string {
  return String(Math.trunc(n)).padStart(2, '0');
}

function formatOffsetLabel(offsetMs: number): string {
  if (offsetMs === 0) return 'Z';
  const sign = offsetMs < 0 ? '-' : '+';
  const totalMin = Math.round(Math.abs(offsetMs) / 60_000);
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  return `${sign}${pad2(hh)}:${pad2(mm)}`;
}

const IANA_TZ_VALID_CACHE = new Map<string, boolean>();
const WALL_PARTS_FMT_CACHE = new Map<string, Intl.DateTimeFormat>();

function getWallPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = WALL_PARTS_FMT_CACHE.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    if (WALL_PARTS_FMT_CACHE.size > 128) WALL_PARTS_FMT_CACHE.clear();
    WALL_PARTS_FMT_CACHE.set(timeZone, fmt);
  }
  return fmt;
}

function isValidIanaTimeZone(tz: string): boolean {
  if (!tz || typeof tz !== 'string' || !tz.trim()) return false;
  const cached = IANA_TZ_VALID_CACHE.get(tz);
  if (cached !== undefined) return cached;
  let ok = false;
  try {
    getWallPartsFormatter(tz);
    ok = true;
  } catch {
    ok = false;
  }
  if (IANA_TZ_VALID_CACHE.size > 256) IANA_TZ_VALID_CACHE.clear();
  IANA_TZ_VALID_CACHE.set(tz, ok);
  return ok;
}

function getWallPartsInZone(utcMs: number, timeZone: string): WallParts {
  const fmt = getWallPartsFormatter(timeZone);
  let year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0;
  for (const part of fmt.formatToParts(utcMs)) {
    switch (part.type) {
      case 'year': year = Number(part.value); break;
      case 'month': month = Number(part.value); break;
      case 'day': day = Number(part.value); break;
      case 'hour': hour = Number(part.value); break;
      case 'minute': minute = Number(part.value); break;
      case 'second': second = Number(part.value); break;
    }
  }
  return {
    year,
    month,
    day,
    hour: hour === 24 ? 0 : hour,
    minute,
    second,
  };
}

function getZoneOffsetMsAt(utcMs: number, timeZone: string): number {
  const p = getWallPartsInZone(utcMs, timeZone);
  const wallAsUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const flooredUtcMs = Math.floor(utcMs / 1000) * 1000;
  return wallAsUtcMs - flooredUtcMs;
}

function sameWallParts(a: WallParts, b: WallParts): boolean {
  return (
    a.year === b.year &&
    a.month === b.month &&
    a.day === b.day &&
    a.hour === b.hour &&
    a.minute === b.minute &&
    a.second === b.second
  );
}

export function formatLocalDateTime(
  utcIso: string,
  timezone: string,
): { display: string; dateYmd: string; localIso: string; offset: string } {
  const utcMs = Date.parse(utcIso);
  const tz = isValidIanaTimeZone(timezone) ? timezone : 'UTC';
  const p = getWallPartsInZone(utcMs, tz);
  const offsetMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(utcMs / 1000) * 1000;
  const offset = formatOffsetLabel(offsetMs);
  const dateYmd = `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
  const timeHm = `${pad2(p.hour)}:${pad2(p.minute)}`;
  const localIso = `${dateYmd}T${timeHm}:${pad2(p.second)}${offset}`;
  return { display: `${dateYmd} ${timeHm} (${tz})`, dateYmd, localIso, offset };
}

export type ParsedScheduledDateTimeResult =
  | {
      ok: true;
      utcIso: string;
      timezone: string;
      mode: 'target_local' | 'explicit_offset';
      inputOffset?: string;
      local: { display: string; dateYmd: string; localIso: string; offset: string };
      confirmationNotice: string;
    }
  | {
      ok: false;
      code:
        | 'INVALID_TIMEZONE'
        | 'INVALID_DATETIME'
        | 'INVALID_OFFSET'
        | 'DST_NONEXISTENT_TIME'
        | 'DST_AMBIGUOUS_TIME';
      message: string;
    };

export function parseScheduledDateTime(
  rawInput: string,
  rawTimezone?: string,
): ParsedScheduledDateTimeResult {
  const timezone = (rawTimezone || 'Asia/Shanghai').trim();
  if (!isValidIanaTimeZone(timezone)) {
    return {
      ok: false,
      code: 'INVALID_TIMEZONE',
      message: `无效的目标时区「${timezone}」，请使用有效的 IANA 时区（如 Asia/Shanghai、America/Los_Angeles、UTC）。`,
    };
  }
  const input = String(rawInput || '').trim();
  const m = input.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})?$/i,
  );
  if (!m) {
    return {
      ok: false,
      code: 'INVALID_DATETIME',
      message: `排期时间格式无效「${input}」。请使用 YYYY-MM-DDTHH:mm[:ss][Z|±HH:mm] 格式。`,
    };
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] ? Number(m[6]) : 0;
  const ms = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
  const offsetStr = m[8] ? m[8].toUpperCase() : '';

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return {
      ok: false,
      code: 'INVALID_DATETIME',
      message: `排期日期或时间超出合法范围：「${input}」。`,
    };
  }
  const calCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calCheck.getUTCFullYear() !== year ||
    calCheck.getUTCMonth() + 1 !== month ||
    calCheck.getUTCDate() !== day
  ) {
    return {
      ok: false,
      code: 'INVALID_DATETIME',
      message: `排期日期不存在：「${m[1]}-${m[2]}-${m[3]}」。`,
    };
  }

  if (offsetStr) {
    let offsetMs = 0;
    let normalizedOffset = 'Z';
    if (offsetStr !== 'Z') {
      const sign = offsetStr[0] === '-' ? -1 : 1;
      const digits = offsetStr.slice(1).replace(':', '');
      const offH = Number(digits.slice(0, 2));
      const offM = Number(digits.slice(2, 4));
      if (offH > 14 || offM > 59 || (offH === 14 && offM > 0)) {
        return {
          ok: false,
          code: 'INVALID_OFFSET',
          message: `无效的时区偏移「${offsetStr}」，请使用 Z 或 -12:00 至 +14:00 之间的 ±HH:mm。`,
        };
      }
      offsetMs = sign * (offH * 60 + offM) * 60_000;
      normalizedOffset = `${sign < 0 ? '-' : '+'}${pad2(offH)}:${pad2(offM)}`;
    }
    const utcMs = Date.UTC(year, month - 1, day, hour, minute, second, ms) - offsetMs;
    const utcIso = new Date(utcMs).toISOString();
    const local = formatLocalDateTime(utcIso, timezone);
    return {
      ok: true,
      utcIso,
      timezone,
      mode: 'explicit_offset',
      inputOffset: normalizedOffset,
      local,
      confirmationNotice: `已按显式偏移 (${normalizedOffset}) 保留绝对时刻：${local.display}（UTC：${utcIso}）`,
    };
  }

  const targetWall: WallParts = { year, month, day, hour, minute, second };
  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const probeHours = [-36, -24, -12, -6, -2, 0, 2, 6, 12, 24, 36];
  const candidateOffsets = new Set<number>();
  for (const h of probeHours) {
    candidateOffsets.add(getZoneOffsetMsAt(naiveUtcMs + h * 3_600_000, timezone));
  }
  const matches: number[] = [];
  for (const offMs of candidateOffsets) {
    const candUtcMs = naiveUtcMs - offMs;
    if (sameWallParts(getWallPartsInZone(candUtcMs, timezone), targetWall)) {
      if (!matches.includes(candUtcMs)) matches.push(candUtcMs);
    }
  }
  matches.sort((a, b) => a - b);
  const naiveLabel = `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${pad2(second)}`;

  if (matches.length === 0) {
    return {
      ok: false,
      code: 'DST_NONEXISTENT_TIME',
      message: `目标时区 ${timezone} 在 ${naiveLabel} 处于夏令时跳变空洞（本地时间不存在）。请改用其他时间，或显式补充偏移（Z / ±HH:mm）。`,
    };
  }
  if (matches.length > 1) {
    const candidates = matches
      .map((cand) => {
        const f = formatLocalDateTime(new Date(cand).toISOString(), timezone);
        return `${f.localIso}（UTC ${new Date(cand).toISOString()}）`;
      })
      .join(' 或 ');
    return {
      ok: false,
      code: 'DST_AMBIGUOUS_TIME',
      message: `目标时区 ${timezone} 在 ${naiveLabel} 处于夏令时回拨重叠时段，存在 ${matches.length} 个可能时刻：${candidates}。请补充显式偏移（如 Z / ±HH:mm）以消歧。`,
    };
  }
  const utcIso = new Date(matches[0]).toISOString();
  const local = formatLocalDateTime(utcIso, timezone);
  return {
    ok: true,
    utcIso,
    timezone,
    mode: 'target_local',
    local,
    confirmationNotice: `已按 ${timezone} 本地时间解析（无偏移）：${local.display}（UTC：${utcIso}）`,
  };
}

function encodeScheduleNotes(meta: {
  slotId: string;
  editionId: string;
  editionRev: string;
  sourceWorkId: string;
  sourceBaseRev: string;
  timezone: string;
  receiptId?: string;
  simulated: true;
  note?: string;
}): string {
  return `BYOA_F:${JSON.stringify(meta)}`;
}

function decodeScheduleNotes(notes?: string): Record<string, unknown> | null {
  if (!notes || !notes.startsWith('BYOA_F:')) return null;
  try {
    return JSON.parse(notes.slice('BYOA_F:'.length)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function scheduleChannelEdition(options: {
  workspaceDir: string;
  editionId: string;
  slotId?: string;
  scheduledAt: string;
  timezone?: string;
  intentWeek?: string;
  ledgerPath?: string;
  note?: string;
}): Promise<{ ok: boolean; httpStatus: number; code?: string; message: string; schedule?: ChannelScheduleRecord; event?: CreatorLedgerEvent }> {
  const absWs = path.resolve(options.workspaceDir);
  const edition = await getChannelEdition(absWs, options.editionId);
  if (!edition) return { ok: false, httpStatus: 404, code: 'EDITION_NOT_FOUND', message: '未找到渠道版本' };
  if (edition.reviewState !== 'accepted') {
    return {
      ok: false,
      httpStatus: 409,
      code: 'EDITION_NOT_ACCEPTED',
      message: '待审或待复核稿件需先明确采纳，才能排期与交付。',
    };
  }
  const parsedTime = parseScheduledDateTime(options.scheduledAt, options.timezone);
  if (!parsedTime.ok) {
    return { ok: false, httpStatus: 400, code: parsedTime.code, message: parsedTime.message };
  }
  const timezone = parsedTime.timezone;
  const utcIso = parsedTime.utcIso;
  const local = parsedTime.local;
  const slotId = options.slotId || `slot_${edition.channel}_${sha256Hex(`${edition.editionId}:${utcIso}`).slice(0, 10)}`;
  const ledgerPath = options.ledgerPath || defaultLedgerPath(absWs);
  const now = new Date().toISOString();

  const event: CreatorLedgerEvent = {
    eventId: `ev_sched_${crypto.randomUUID().slice(0, 10)}`,
    type: 'schedule',
    ts: now,
    workId: edition.sourceWorkId,
    workTitle: edition.title,
    platform: edition.channel as ExtendedPlatformKey,
    status: 'scheduled',
    channelType: 'manual',
    account: edition.accountId,
    wave: options.intentWeek || local.dateYmd,
    scheduledAt: utcIso,
    notes: encodeScheduleNotes({
      slotId,
      editionId: edition.editionId,
      editionRev: edition.editionRev,
      sourceWorkId: edition.sourceWorkId,
      sourceBaseRev: edition.sourceBaseRev,
      timezone,
      simulated: true,
      note: options.note,
    }),
  };
  await appendLedgerEvent(ledgerPath, event);

  return {
    ok: true,
    httpStatus: 200,
    message: `已排入本机模拟日历：${parsedTime.confirmationNotice}`,
    schedule: {
      slotId,
      editionId: edition.editionId,
      editionRev: edition.editionRev,
      channel: edition.channel,
      sourceWorkId: edition.sourceWorkId,
      sourceBaseRev: edition.sourceBaseRev,
      accountId: edition.accountId,
      scheduledAtUtc: utcIso,
      timezone,
      displayLocalTime: local.display,
      localIso: local.localIso,
      parseMode: parsedTime.mode,
      confirmationNotice: parsedTime.confirmationNotice,
      intentWeek: options.intentWeek || local.dateYmd,
      status: 'scheduled',
      simulated: true,
      updatedAt: now,
      notes: options.note,
    },
    event,
  };
}

export async function rescheduleChannelSlot(options: {
  workspaceDir: string;
  editionId: string;
  slotId: string;
  newScheduledAt: string;
  timezone?: string;
  confirmed?: boolean;
  ledgerPath?: string;
}): Promise<{ ok: boolean; httpStatus: number; code?: string; message: string; schedule?: ChannelScheduleRecord }> {
  if (!options.confirmed) {
    return {
      ok: false,
      httpStatus: 409,
      code: 'CONFIRMATION_REQUIRED',
      message: '改期不会自动同步外部定时任务，请明确二次确认后再修改排期。',
    };
  }
  return scheduleChannelEdition({
    workspaceDir: options.workspaceDir,
    editionId: options.editionId,
    slotId: options.slotId,
    scheduledAt: options.newScheduledAt,
    timezone: options.timezone,
    ledgerPath: options.ledgerPath,
    note: 'rescheduled_confirmed',
  });
}

export async function cancelChannelSlot(options: {
  workspaceDir: string;
  editionId: string;
  slotId: string;
  reason?: string;
  ledgerPath?: string;
}): Promise<{ ok: boolean; httpStatus: number; message: string; eventId?: string }> {
  const absWs = path.resolve(options.workspaceDir);
  const edition = await getChannelEdition(absWs, options.editionId);
  if (!edition) return { ok: false, httpStatus: 404, message: '未找到渠道版本' };
  const ledgerPath = options.ledgerPath || defaultLedgerPath(absWs);
  const priorEvents = await readLedgerEvents(ledgerPath).catch(() => []);
  let preservedTimezone = 'Asia/Shanghai';
  for (let i = priorEvents.length - 1; i >= 0; i -= 1) {
    const ev = priorEvents[i];
    const meta = decodeScheduleNotes(ev.notes);
    if (
      meta &&
      meta.slotId === options.slotId &&
      typeof meta.timezone === 'string' &&
      meta.timezone.trim()
    ) {
      preservedTimezone = meta.timezone.trim();
      break;
    }
  }
  const event: CreatorLedgerEvent = {
    eventId: `ev_cancel_${crypto.randomUUID().slice(0, 10)}`,
    type: 'schedule',
    ts: new Date().toISOString(),
    workId: edition.sourceWorkId,
    workTitle: edition.title,
    platform: edition.channel as ExtendedPlatformKey,
    status: 'archived',
    channelType: 'manual',
    account: edition.accountId,
    notes: encodeScheduleNotes({
      slotId: options.slotId,
      editionId: edition.editionId,
      editionRev: edition.editionRev,
      sourceWorkId: edition.sourceWorkId,
      sourceBaseRev: edition.sourceBaseRev,
      timezone: preservedTimezone,
      simulated: true,
      note: options.reason || 'slot_canceled',
    }),
  };
  await appendLedgerEvent(ledgerPath, event);
  return { ok: true, httpStatus: 200, message: '已撤销排期槽（未触发任何外部操作）。', eventId: event.eventId };
}

export async function deliverChannelEdition(options: {
  workspaceDir: string;
  editionId: string;
  slotId: string;
  mode: 'local_bundle' | 'local_sandbox_draft' | 'real_platform';
  intent?: 'draft' | 'publish';
  simulateTimeout?: boolean;
  ledgerPath?: string;
}): Promise<ChannelDeliveryResult> {
  const absWs = path.resolve(options.workspaceDir);
  const edition = await getChannelEdition(absWs, options.editionId);
  if (!edition) {
    return {
      ok: false,
      httpStatus: 404,
      code: 'EDITION_NOT_FOUND',
      message: `未找到渠道版本 ${options.editionId}`,
      idempotentReplay: false,
      idempotencyKey: '',
    };
  }

  // Hard block real platform delivery without authorization
  if (options.mode === 'real_platform') {
    return {
      ok: false,
      httpStatus: 403,
      code: 'REAL_CHANNEL_UNAUTHORIZED',
      message: '真实渠道尚未授权或未配置凭据，已阻止任何外发写入；当前仅支持本地交付包或本机模拟草稿。',
      idempotentReplay: false,
      idempotencyKey: '',
    };
  }

  if (edition.reviewState !== 'accepted') {
    return {
      ok: false,
      httpStatus: 409,
      code: 'EDITION_NOT_ACCEPTED',
      message: '待审或待复核稿件仅支持预览与比对，请先明确采纳后再交付。',
      idempotentReplay: false,
      idempotencyKey: '',
    };
  }

  const ed = await loadWorkEditorState({ workspaceDir: absWs, workId: edition.sourceWorkId }).catch(() => null);
  const preview = await previewChannelEdition(absWs, edition.editionId);
  if (!preview.validation.ok) {
    const failed = preview.validation.checks.filter((c) => c.blocking && !c.ok).map((c) => c.label);
    return {
      ok: false,
      httpStatus: 422,
      code: 'PREFLIGHT_BLOCKED',
      message: `送出前检查未通过：${failed.join('、')}`,
      idempotentReplay: false,
      idempotencyKey: '',
    };
  }

  const intent = options.intent || 'draft';
  if (intent === 'publish' && !edition.publicAllowed) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'PUBLIC_NOT_ALLOWED',
      message: '当前稿件未获公开授权（publicAllowed: false），外部处理权限不等于允许公开，已阻止公开导出或发布。',
      idempotentReplay: false,
      idempotencyKey: '',
    };
  }
  const idempotencyKey = computeReceiptId([
    edition.accountId,
    edition.channel,
    edition.editionRev,
    options.slotId,
    intent,
    options.mode,
  ]);

  // Concurrent double-click deduplication within the same process (checked & set synchronously before any await)
  const pending = inFlightDeliveries.get(idempotencyKey);
  if (pending) {
    const first = await pending;
    return {
      ...first,
      code: first.ok ? 'IDEMPOTENT_REPLAY' : first.code,
      message: first.ok
        ? '并发重复提交已合并，返回首次交付回执（未重复写入）。'
        : first.message,
      idempotentReplay: true,
    };
  }

  const workPromise = (async (): Promise<ChannelDeliveryResult> => {
  // Check if a persisted receipt already exists (survives process restarts!)
  let existingReceipt: ChannelReceipt | null = null;
  try {
    existingReceipt = await readChannelReceipt(absWs, idempotencyKey);
  } catch {
    existingReceipt = null;
  }

  if (existingReceipt && existingReceipt.state === 'unknown') {
    return {
      ok: false,
      httpStatus: 409,
      code: 'UNKNOWN_OUTCOME_NO_AUTO_RETRY',
      message: '上一次交付超时导致结果未知，已持久锁定禁止自动重发；请先核对回执后再决定后续操作。',
      idempotentReplay: true,
      idempotencyKey,
      receipt: existingReceipt,
    };
  }

  if (existingReceipt && ['draft_saved', 'published', 'notified'].includes(existingReceipt.state)) {
    return {
      ok: true,
      httpStatus: 200,
      code: 'IDEMPOTENT_REPLAY',
      message: '命中持久幂等回执，已返回原交付结果（未重复发送）。',
      idempotentReplay: true,
      idempotencyKey,
      receipt: existingReceipt,
    };
  }
  const bundleDir = path.join(deliveriesRoot(absWs), `${edition.editionId}-${edition.editionRev}`);
  const bundleFiles: string[] = [];
  await fs.mkdir(bundleDir, { recursive: true });
  if (edition.channel === 'wechat') {
    await fs.writeFile(path.join(bundleDir, 'wechat.html'), preview.readerHtml + '\n', 'utf8');
    await fs.writeFile(
      path.join(bundleDir, 'assets-manifest.json'),
      JSON.stringify({ editionId: edition.editionId, channel: 'wechat', simulated: true, cards: edition.cards }, null, 2) + '\n',
      'utf8',
    );
    bundleFiles.push('wechat.html', 'assets-manifest.json');
  } else {
    await fs.writeFile(path.join(bundleDir, 'xhs-body.md'), `${preview.readerTitle}\n\n${preview.readerOpening}\n\n${preview.readerBody}\n`, 'utf8');
    await fs.writeFile(
      path.join(bundleDir, 'xhs-cards.json'),
      JSON.stringify({ editionId: edition.editionId, channel: 'xhs', simulated: true, cards: edition.cards }, null, 2) + '\n',
      'utf8',
    );
    bundleFiles.push('xhs-body.md', 'xhs-cards.json');
  }
  await fs.writeFile(
    path.join(bundleDir, 'checklist.json'),
    JSON.stringify({ editionId: edition.editionId, editionRev: edition.editionRev, sourceBaseRev: edition.sourceBaseRev, validation: preview.validation }, null, 2) + '\n',
    'utf8',
  );
  bundleFiles.push('checklist.json');

  const simulatedUrl = `http://localhost/sandbox/${edition.channel}/${edition.editionId}/${edition.editionRev}`;
  const receipt = await runChannelOperation(
    absWs,
    {
      id: idempotencyKey,
      channel: edition.channel,
      environment: 'local-test',
      recipient: edition.accountId,
      title: edition.title,
      source: ed?.relativePath || edition.sourceWorkId,
      sourceHash: edition.contentHash,
    },
    async (rec, save) => {
      rec.step = 'draft_add';
      rec.state = 'preparing';
      await save();
      if (options.simulateTimeout) {
        rec.state = 'unknown';
        rec.code = 'SANDBOX_TIMEOUT';
        return;
      }
      rec.state = options.mode === 'local_sandbox_draft' ? 'draft_saved' : 'notified';
      rec.step = 'completed';
      rec.externalPostId = `sandbox_${idempotencyKey.slice(0, 12)}`;
      rec.externalUrl = simulatedUrl;
    },
  );

  const ledgerPath = options.ledgerPath || defaultLedgerPath(absWs);
  // Look up original scheduled slot time & timezone so draft/unknown receipts NEVER jump the calendar date to today
  const existingEvents = await readLedgerEvents(ledgerPath).catch(() => []);
  let slotScheduledAt: string | undefined;
  let slotTimezone = 'Asia/Shanghai';
  for (const ev of existingEvents) {
    const meta = decodeScheduleNotes(ev.notes);
    if (meta && meta.slotId === options.slotId) {
      if (ev.scheduledAt) slotScheduledAt = ev.scheduledAt;
      if (typeof meta.timezone === 'string' && meta.timezone) slotTimezone = meta.timezone;
    }
  }
  const ledgerStatus: CreatorLedgerEvent['status'] =
    receipt.state === 'unknown'
      ? 'failed'
      : receipt.state === 'draft_saved'
        ? 'draft'
        : options.mode === 'local_bundle' && intent === 'draft'
          ? 'draft'
          : 'published';
  const ledgerEvent: CreatorLedgerEvent = {
    eventId: `ev_rcpt_${crypto.randomUUID().slice(0, 10)}`,
    type: 'receipt',
    ts: new Date().toISOString(),
    workId: edition.sourceWorkId,
    workTitle: edition.title,
    platform: edition.channel as ExtendedPlatformKey,
    status: ledgerStatus,
    channelType: 'manual',
    account: edition.accountId,
    postId: receipt.externalPostId,
    postUrl: receipt.externalUrl,
    scheduledAt: slotScheduledAt,
    publishedAt: ledgerStatus === 'published' ? receipt.updatedAt : undefined,
    notes: encodeScheduleNotes({
      slotId: options.slotId,
      editionId: edition.editionId,
      editionRev: edition.editionRev,
      sourceWorkId: edition.sourceWorkId,
      sourceBaseRev: edition.sourceBaseRev,
      timezone: slotTimezone,
      receiptId: receipt.id,
      simulated: true,
      note: receipt.state === 'unknown' ? 'unknown_outcome_timeout' : options.mode,
    }),
  };
  await appendLedgerEvent(ledgerPath, ledgerEvent);

  if (receipt.state === 'unknown') {
    return {
      ok: false,
      httpStatus: 504,
      code: 'UNKNOWN_OUTCOME',
      message: '本机模拟交付超时，已记录「结果未知」回执。禁止自动重发，请先核对回执状态。',
      idempotentReplay: false,
      idempotencyKey,
      receipt,
      bundleDir,
      bundleFiles,
      ledgerEventId: ledgerEvent.eventId,
    };
  }

  return {
    ok: true,
    httpStatus: 200,
    message:
      options.mode === 'local_sandbox_draft'
        ? '已保存本机模拟草稿并写入统一日历/回执账本。'
        : '已生成本地交付包并写入统一日历/回执账本。',
    idempotentReplay: false,
    idempotencyKey,
    receipt,
    bundleDir,
    bundleFiles,
    ledgerEventId: ledgerEvent.eventId,
    navigation: {
      editionId: edition.editionId,
      editionRev: edition.editionRev,
      sourceWorkId: edition.sourceWorkId,
      sourceBaseRev: edition.sourceBaseRev,
      slotId: options.slotId,
      receiptId: receipt.id,
      simulatedUrl,
    },
  };
  })();
  inFlightDeliveries.set(idempotencyKey, workPromise);
  try {
    return await workPromise;
  } finally {
    inFlightDeliveries.delete(idempotencyKey);
  }
}

export async function classifyUncertainBlock(options: {
  workspaceDir: string;
  editionId: string;
  blockIndex: number;
  target: 'reader' | 'author_check' | 'evidence' | 'storyboard' | 'caveat' | 'remove';
}): Promise<ChannelEditionRecord> {
  const absWs = path.resolve(options.workspaceDir);
  const existing = await getChannelEdition(absWs, options.editionId);
  if (!existing) throw new Error(`未找到渠道版本 ${options.editionId}`);
  const blocks = [...(existing.uncertainBlocks || [])];
  if (options.blockIndex < 0 || options.blockIndex >= blocks.length) {
    throw new Error('无效的待归类段落索引');
  }
  const [text] = blocks.splice(options.blockIndex, 1);
  const patch: Parameters<typeof saveChannelEdition>[0]['patch'] = { uncertainBlocks: blocks };
  if (options.target === 'reader') {
    patch.body = existing.body ? `${existing.body}\n\n${text}` : text;
  } else if (options.target === 'author_check') {
    patch.authorChecks = [...existing.authorChecks, text];
  } else if (options.target === 'evidence') {
    patch.evidenceRefs = [...existing.evidenceRefs, text];
  } else if (options.target === 'storyboard') {
    patch.storyboardNotes = [...existing.storyboardNotes, text];
  } else if (options.target === 'caveat') {
    patch.caveats = [...existing.caveats, text];
  }
  return saveChannelEdition({ workspaceDir: absWs, editionId: options.editionId, patch });
}

export async function getEditionSourceSnapshot(
  workspaceDir: string,
  editionId: string,
): Promise<{
  editionId: string;
  sourceWorkId: string;
  sourceBaseRev: string;
  sourceBaseHash: string;
  paragraphs: ParagraphSnapshot[];
  currentRev: string;
  currentMatchesBase: boolean;
}> {
  const absWs = path.resolve(workspaceDir);
  const edition = await getChannelEdition(absWs, editionId);
  if (!edition) throw new Error(`未找到渠道版本 ${editionId}`);
  const ed = await loadWorkEditorState({ workspaceDir: absWs, workId: edition.sourceWorkId }).catch(() => null);
  const currentHash = ed?.diskHash || edition.sourceBaseHash;
  const currentRev = shortRevFromHash(currentHash);
  return {
    editionId: edition.editionId,
    sourceWorkId: edition.sourceWorkId,
    sourceBaseRev: edition.sourceBaseRev,
    sourceBaseHash: edition.sourceBaseHash,
    paragraphs: edition.sourceParagraphs || [],
    currentRev,
    currentMatchesBase: currentHash === edition.sourceBaseHash,
  };
}

export async function reconcileChannelReceipt(options: {
  workspaceDir: string;
  idempotencyKey: string;
  resolution: 'mark_draft_saved' | 'mark_rejected';
  ledgerPath?: string;
}): Promise<{ ok: boolean; httpStatus: number; message: string; receipt?: ChannelReceipt }> {
  const absWs = path.resolve(options.workspaceDir);
  let receipt: ChannelReceipt;
  try {
    receipt = await readChannelReceipt(absWs, options.idempotencyKey);
  } catch {
    return { ok: false, httpStatus: 404, message: '未找到指定回执' };
  }
  const updated = await runChannelOperation(
    absWs,
    {
      id: receipt.id,
      channel: receipt.channel,
      environment: receipt.environment,
      recipient: receipt.recipient,
      title: receipt.title,
      source: receipt.source,
      sourceHash: receipt.sourceHash,
    },
    async (rec) => {
      rec.step = 'reconciled';
      if (options.resolution === 'mark_draft_saved') {
        rec.state = 'draft_saved';
        rec.externalPostId = rec.externalPostId || `sandbox_reconciled_${rec.id.slice(0, 10)}`;
        rec.externalUrl = rec.externalUrl || `http://localhost/sandbox/${rec.channel}/${rec.id.slice(0, 10)}`;
      } else {
        rec.state = 'rejected';
      }
    },
    true,
  );
  return {
    ok: true,
    httpStatus: 200,
    message:
      options.resolution === 'mark_draft_saved'
        ? '已人工核对并确认本机模拟草稿存在。'
        : '已标记该回执未落盘，可重新发起新排期交付。',
    receipt: updated,
  };
}

export async function getUnifiedChannelWorkspace(options: {
  workspaceDir: string;
  ledgerPath?: string;
}): Promise<{
  simulationMode: 'local_sandbox';
  simulationNotice: string;
  editions: ChannelEditionRecord[];
  capabilities: ChannelCapabilityEntry[];
  availableEJobs: Array<{ jobId: string; workId: string; baseRev: string; channels: string[]; state: string }>;
  calendarSlots: Array<CalendarSlot & { editionMeta: Record<string, unknown> | null; timezone?: string; displayLocalTime?: string; localIso?: string }>;
  timeline: Array<TimelineEntry & { editionMeta: Record<string, unknown> | null }>;
  sandboxReceipts: Array<TimelineEntry & { editionMeta: Record<string, unknown> | null; persistedState?: string }>;
}> {
  const absWs = path.resolve(options.workspaceDir);
  const ledgerPath = options.ledgerPath || defaultLedgerPath(absWs);
  const [editions, jobsEnvelope, events] = await Promise.all([
    listChannelEditions(absWs),
    listByoaJobs(absWs).catch(() => null),
    readLedgerEvents(ledgerPath).catch(() => []),
  ]);
  const jobsList = jobsEnvelope?.ok && Array.isArray(jobsEnvelope.data) ? jobsEnvelope.data : [];

  const calendar = buildCalendarPlan(ledgerPath, events, []);
  const timeline = buildPublishedTimeline(events, []);

  return {
    simulationMode: 'local_sandbox',
    simulationNotice: '本机模拟环境 · 不会登录真实账号或对外发送内容',
    editions,
    capabilities: getChannelCapabilityMatrix({
      brandId: editions[0]?.brandId,
      projectId: editions[0]?.projectId,
    }),
    availableEJobs: jobsList
      .filter((j) => j.outputs.some((o) => o.channel === 'wechat' || o.channel === 'xhs'))
      .map((j) => ({
        jobId: j.jobId,
        workId: j.workId || '',
        baseRev: j.baseRev || '',
        channels: j.outputs.map((o) => o.channel),
        state: j.state,
      })),
    calendarSlots: calendar.slots.map((s) => {
      const meta = decodeScheduleNotes(s.notes);
      const tz = typeof meta?.timezone === 'string' && meta.timezone ? meta.timezone : 'Asia/Shanghai';
      const local = s.scheduledAt ? formatLocalDateTime(s.scheduledAt, tz) : undefined;
      return {
        ...s,
        editionMeta: meta,
        timezone: tz,
        displayLocalTime: local?.display,
        localIso: local?.localIso,
      };
    }),
    timeline: timeline.chronological
      .filter((t) => {
        const meta = decodeScheduleNotes(t.notes);
        return t.status === 'published' && !meta?.simulated;
      })
      .map((t) => ({
        ...t,
        editionMeta: decodeScheduleNotes(t.notes),
      })),
    sandboxReceipts: await Promise.all(
      timeline.chronological
        .filter((t) => {
          const meta = decodeScheduleNotes(t.notes);
          return Boolean(meta?.simulated) || t.status !== 'published';
        })
        .map(async (t) => {
          const meta = decodeScheduleNotes(t.notes);
          let persistedState: string | undefined;
          if (typeof meta?.receiptId === 'string' && meta.receiptId) {
            try {
              const r = await readChannelReceipt(absWs, meta.receiptId);
              persistedState = r.state;
            } catch {
              persistedState = undefined;
            }
          }
          return { ...t, editionMeta: meta, persistedState };
        }),
    ),
  };
}
