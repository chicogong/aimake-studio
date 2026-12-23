import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isTwitterUrl, scrapeTwitterPost } from './x-scraper.js';
import { scrapeWebArticle } from './web-scraper.js';
import { isTableFile, parseTableToMarkdown } from './table-scraper.js';
import { isTranscriptFile, parseTranscriptToMarkdown } from './transcript-scraper.js';
import {
  isDocxFile,
  isOfficeOrPdfFile,
  isPdfFile,
  isXlsxFile,
  parseDocxBufferToMarkdown,
  parsePdfBufferToMarkdown,
  parseXlsxBufferToMarkdown,
} from './office-scraper.js';
import type { NormalizedSource, IntakeOptions } from './types.js';

export * from './types.js';
export * from './x-scraper.js';
export * from './web-scraper.js';
export * from './table-scraper.js';
export * from './transcript-scraper.js';
export * from './office-scraper.js';

/**
 * Universal source normalizer:
 * Ingests X (Twitter) URLs, WeChat articles, Zhihu answers, Web URLs, CSV/XLSX tables,
 * DOCX/PDF documents, and audio transcripts into standardized facts and Markdown with provenance.
 */
export async function normalizeSource(
  input: string,
  options: IntakeOptions = {}
): Promise<NormalizedSource> {
  const trimmed = input.trim();

  // 1. Web URL handlers
  if (/^https?:\/\//i.test(trimmed)) {
    if (isTwitterUrl(trimmed)) {
      return scrapeTwitterPost(trimmed, options);
    }
    return scrapeWebArticle(trimmed, options);
  }

  // 2. Local File handlers
  const absPath = path.resolve(process.cwd(), trimmed);
  const ext = path.extname(absPath).toLowerCase();
  const fileName = path.basename(absPath);

  // Binary Office & PDF documents (must be read as Buffer before UTF-8 decoding)
  if (isOfficeOrPdfFile(ext)) {
    const buffer = await fs.readFile(absPath);
    if (isDocxFile(ext)) {
      return parseDocxBufferToMarkdown(buffer, fileName, options);
    }
    if (isXlsxFile(ext)) {
      return parseXlsxBufferToMarkdown(buffer, fileName, options);
    }
    if (isPdfFile(ext)) {
      return parsePdfBufferToMarkdown(buffer, fileName, { ...options, filePath: absPath });
    }
  }

  const rawText = await fs.readFile(absPath, 'utf8');

  // CSV / TSV tabular spreadsheet
  if (isTableFile(ext)) {
    return parseTableToMarkdown(rawText, fileName, options);
  }

  // Audio / Video Subtitles & Transcripts
  if (isTranscriptFile(ext)) {
    return parseTranscriptToMarkdown(rawText, fileName, options);
  }

  // General Markdown or Text
  const now = new Date().toISOString();
  const title = options.title || path.basename(absPath, ext);
  const hash = crypto.createHash('sha256').update(rawText).digest('hex');

  return {
    title,
    sourceType: 'document',
    capturedAt: now,
    tags: Array.from(new Set(['Document', ext.slice(1).toUpperCase(), ...(options.tags || [])])),
    markdown: rawText,
    sha256: hash,
  };
}
