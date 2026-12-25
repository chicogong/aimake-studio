import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';
import JSZip from 'jszip';
import type { IntakeMetric, IntakeOptions, NormalizedSource } from './types.js';

const execFileAsync = promisify(execFile);

/** Cap uncompressed PDF FlateDecode stream output (10 MiB) to defend against decompression bombs. */
export const MAX_PDF_INFLATE_BYTES = 10 * 1024 * 1024;

export function isPdfFile(filePathOrExt: string): boolean {
  return /\.pdf$/i.test(filePathOrExt);
}

export function isDocxFile(filePathOrExt: string): boolean {
  return /\.docx$/i.test(filePathOrExt);
}

export function isXlsxFile(filePathOrExt: string): boolean {
  return /\.xlsx$/i.test(filePathOrExt);
}

export function isOfficeOrPdfFile(filePathOrExt: string): boolean {
  return isPdfFile(filePathOrExt) || isDocxFile(filePathOrExt) || isXlsxFile(filePathOrExt);
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeMdCell(raw: string): string {
  return raw.replace(/\r?\n+/g, ' ').replace(/\|/g, '\\|').trim();
}

function extractXmlTagText(xml: string, tagName: string): string | undefined {
  const re = new RegExp(`<(?:[a-z0-9_-]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-z0-9_-]+:)?${tagName}>`, 'i');
  const m = xml.match(re);
  if (!m) return undefined;
  const cleaned = decodeXmlEntities(m[1].replace(/<[^>]+>/g, '')).trim();
  return cleaned || undefined;
}

function extractParagraphRuns(pXml: string): string {
  const normalized = pXml
    .replace(/<w:tab\s*\/>/gi, '\t')
    .replace(/<w:br(?:\s[^>]*)?\/>/gi, '\n');
  const chunks: string[] = [];
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(normalized)) !== null) {
    chunks.push(decodeXmlEntities(match[1]));
  }
  return chunks.join('').replace(/[ \t]+\n/g, '\n').trim();
}

function renderDocxTable(tblXml: string): string {
  const rows: string[][] = [];
  const rowRe = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/gi;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRe.exec(tblXml)) !== null) {
    const cells: string[] = [];
    const cellRe = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/gi;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRe.exec(rowMatch[1])) !== null) {
      const pRe = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/gi;
      const cellParts: string[] = [];
      let pMatch: RegExpExecArray | null;
      while ((pMatch = pRe.exec(cellMatch[1])) !== null) {
        const text = extractParagraphRuns(pMatch[1]);
        if (text) cellParts.push(text);
      }
      cells.push(escapeMdCell(cellParts.join(' ')));
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return '';
  const colCount = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] || '-');
  const header = pad(rows[0]);
  const body = rows.slice(1).map(pad);
  return [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => ':---').join(' | ')} |`,
    ...body.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');
}

/**
 * Parse a Microsoft Word (.docx) binary buffer into structured Markdown with provenance.
 */
export async function parseDocxBufferToMarkdown(
  buffer: Buffer,
  fileName: string,
  options: IntakeOptions = {}
): Promise<NormalizedSource> {
  const now = new Date().toISOString();
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error(`Invalid .docx archive (${fileName}): missing word/document.xml`);
  }

  const docXml = await docFile.async('string');
  const coreXml = await zip.file('docProps/core.xml')?.async('string');
  const coreTitle = coreXml ? extractXmlTagText(coreXml, 'title') : undefined;
  const author = coreXml ? extractXmlTagText(coreXml, 'creator') : undefined;
  const title = options.title || coreTitle || path.basename(fileName, path.extname(fileName));

  const bodyMatch = docXml.match(/<w:body(?:\s[^>]*)?>([\s\S]*?)<\/w:body>/i);
  const bodyXml = bodyMatch ? bodyMatch[1] : docXml;

  // Walk top-level <w:p> and <w:tbl> blocks in document order
  const blocks: string[] = [];
  const blockRe = /<w:tbl(?:\s[^>]*)?>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRe.exec(bodyXml)) !== null) {
    const chunk = match[0];
    if (/^<w:tbl/i.test(chunk)) {
      const mdTable = renderDocxTable(chunk);
      if (mdTable) blocks.push(mdTable);
      continue;
    }

    const text = extractParagraphRuns(chunk);
    if (!text) continue;

    const styleMatch = chunk.match(/<w:pStyle\s+[^>]*w:val="([^"]+)"/i);
    const styleVal = styleMatch ? styleMatch[1] : '';
    const headingMatch = styleVal.match(/^(?:Heading|标题)\s*([1-6])$/i);
    if (/^Title$/i.test(styleVal)) {
      blocks.push(`# ${text}`);
    } else if (headingMatch) {
      const level = Math.min(6, Math.max(1, Number.parseInt(headingMatch[1], 10)));
      blocks.push(`${'#'.repeat(level)} ${text}`);
    } else if (/<w:numPr\b/i.test(chunk)) {
      blocks.push(`- ${text}`);
    } else {
      blocks.push(text);
    }
  }

  const metaLines = [
    `# ${title}`,
    '',
    `**Source File**: \`${fileName}\`  `,
    ...(author ? [`**Author**: \`${author}\`  `] : []),
    `**Captured At**: \`${now}\`  `,
    '',
  ];
  const bodyMd = blocks.length > 0 ? blocks.join('\n\n') : '*Empty Word document.*';
  const markdown = [...metaLines, bodyMd].join('\n');

  return {
    title,
    author,
    sourceType: 'document-docx',
    capturedAt: now,
    tags: Array.from(new Set(['Document', 'Word', 'DOCX', ...(options.tags || [])])),
    markdown,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
}

function excelColLettersToIndex(letters: string): number {
  let idx = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function parseSharedStringsXml(xml: string): string[] {
  const strings: string[] = [];
  const siRe = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/gi;
  let siMatch: RegExpExecArray | null;
  while ((siMatch = siRe.exec(xml)) !== null) {
    const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi;
    const parts: string[] = [];
    let tMatch: RegExpExecArray | null;
    while ((tMatch = tRe.exec(siMatch[1])) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseWorksheetRows(sheetXml: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = [];
  const rowRe = /<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/gi;
  let rowMatch: RegExpExecArray | null;

  while ((rowMatch = rowRe.exec(sheetXml)) !== null) {
    const rowCells: string[] = [];
    const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/gi;
    let cellMatch: RegExpExecArray | null;
    let implicitCol = 0;

    while ((cellMatch = cellRe.exec(rowMatch[1])) !== null) {
      const attrs = cellMatch[1] ?? cellMatch[3] ?? '';
      const inner = cellMatch[2] ?? '';
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/i);
      const colIdx = refMatch ? excelColLettersToIndex(refMatch[1]) : implicitCol;
      implicitCol = colIdx + 1;

      const typeMatch = attrs.match(/\bt="([^"]+)"/i);
      const cellType = typeMatch ? typeMatch[1] : '';

      let value = '';
      if (cellType === 'inlineStr') {
        const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi;
        const parts: string[] = [];
        let tMatch: RegExpExecArray | null;
        while ((tMatch = tRe.exec(inner)) !== null) {
          parts.push(decodeXmlEntities(tMatch[1]));
        }
        value = parts.join('');
      } else {
        const vMatch = inner.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/i);
        const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (cellType === 's') {
          const sIdx = Number.parseInt(rawVal, 10);
          value = Number.isFinite(sIdx) && sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : rawVal;
        } else if (cellType === 'b') {
          value = rawVal === '1' ? 'TRUE' : 'FALSE';
        } else {
          value = rawVal;
        }
      }

      while (rowCells.length < colIdx) rowCells.push('');
      rowCells[colIdx] = escapeMdCell(value);
    }

    if (rowCells.some((c) => c.length > 0)) {
      rows.push(rowCells);
    }
  }
  return rows;
}

/**
 * Parse a Microsoft Excel (.xlsx) binary buffer into structured Markdown tables + metrics.
 */
export async function parseXlsxBufferToMarkdown(
  buffer: Buffer,
  fileName: string,
  options: IntakeOptions = {}
): Promise<NormalizedSource> {
  const now = new Date().toISOString();
  const zip = await JSZip.loadAsync(buffer);
  const workbookXml = await zip.file('xl/workbook.xml')?.async('string');
  if (!workbookXml) {
    throw new Error(`Invalid .xlsx archive (${fileName}): missing xl/workbook.xml`);
  }

  const coreXml = await zip.file('docProps/core.xml')?.async('string');
  const coreTitle = coreXml ? extractXmlTagText(coreXml, 'title') : undefined;
  const author = coreXml ? extractXmlTagText(coreXml, 'creator') : undefined;
  const title = options.title || coreTitle || `Workbook: ${fileName}`;

  const sharedStringsXml = await zip.file('xl/sharedStrings.xml')?.async('string');
  const sharedStrings = sharedStringsXml ? parseSharedStringsXml(sharedStringsXml) : [];

  // Map r:id -> target path from xl/_rels/workbook.xml.rels
  const relsXml = (await zip.file('xl/_rels/workbook.xml.rels')?.async('string')) || '';
  const relMap = new Map<string, string>();
  const relRe = /<Relationship\b([^>]+)\/?>/gi;
  let relMatch: RegExpExecArray | null;
  while ((relMatch = relRe.exec(relsXml)) !== null) {
    const attrs = relMatch[1];
    const idM = attrs.match(/\bId="([^"]+)"/i);
    const targetM = attrs.match(/\bTarget="([^"]+)"/i);
    if (idM && targetM) {
      const target = targetM[1].replace(/^\/+/, '');
      relMap.set(idM[1], target.startsWith('xl/') ? target : `xl/${target}`);
    }
  }

  const sheets: Array<{ name: string; path: string }> = [];
  const sheetRe = /<sheet\b([^>]+)\/?>/gi;
  let sheetMatch: RegExpExecArray | null;
  let sheetIdx = 1;
  while ((sheetMatch = sheetRe.exec(workbookXml)) !== null) {
    const attrs = sheetMatch[1];
    const nameM = attrs.match(/\bname="([^"]+)"/i);
    const ridM = attrs.match(/\br:id="([^"]+)"/i);
    const name = nameM ? decodeXmlEntities(nameM[1]) : `Sheet${sheetIdx}`;
    const sheetPath = (ridM && relMap.get(ridM[1])) || `xl/worksheets/sheet${sheetIdx}.xml`;
    sheets.push({ name, path: sheetPath });
    sheetIdx++;
  }

  const metrics: IntakeMetric[] = [];
  const sheetSections: string[] = [];
  let totalDataRows = 0;

  for (const sheet of sheets) {
    const sheetXml = await zip.file(sheet.path)?.async('string');
    if (!sheetXml) continue;
    const rows = parseWorksheetRows(sheetXml, sharedStrings);
    if (rows.length === 0) {
      sheetSections.push(`## Sheet: ${sheet.name}\n\n*Empty sheet.*`);
      continue;
    }

    const colCount = Math.max(...rows.map((r) => r.length));
    const pad = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] || '-');
    const headers = pad(rows[0]);
    const dataRows = rows.slice(1).map(pad);
    totalDataRows += dataRows.length;

    if (metrics.length < 6) {
      for (const row of dataRows) {
        if (metrics.length >= 6) break;
        if (row.length >= 2 && row[0] !== '-' && row[1] !== '-' && /\d/.test(row[1]) && row[1].length < 24) {
          const delta = row.length > 2 && /[%+-]/.test(row[2]) && row[2] !== '-' ? row[2] : undefined;
          metrics.push({ label: row[0], value: row[1], delta });
        }
      }
    }

    const mdTable = [
      `| ${headers.join(' | ')} |`,
      `| ${headers.map(() => ':---').join(' | ')} |`,
      ...dataRows.map((r) => `| ${r.join(' | ')} |`),
    ].join('\n');

    sheetSections.push(`## Sheet: ${sheet.name}\n\n${mdTable}`);
  }

  const metricBlock =
    metrics.length > 0
      ? [
          '## Extracted Bento Metrics',
          '```metric',
          ...metrics.map((m) => `${m.label} :: ${m.value}${m.delta ? ` | ${m.delta}` : ''}`),
          '```',
          '',
        ].join('\n')
      : '';

  const markdown = [
    `# ${title}`,
    '',
    `**Source File**: \`${fileName}\`  `,
    ...(author ? [`**Author**: \`${author}\`  `] : []),
    `**Sheets**: \`${sheets.length}\`  `,
    `**Data Rows**: \`${totalDataRows}\`  `,
    `**Captured At**: \`${now}\`  `,
    '',
    ...(metricBlock ? [metricBlock] : []),
    ...(sheetSections.length > 0 ? sheetSections : ['*Empty workbook.*']),
  ].join('\n');

  return {
    title,
    author,
    sourceType: 'table-xlsx',
    capturedAt: now,
    tags: Array.from(new Set(['Data', 'Table', 'Excel', 'XLSX', ...(options.tags || [])])),
    metrics,
    markdown,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
}

function decodePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    if (next === 'n') {
      out += '\n';
      i++;
    } else if (next === 'r') {
      out += '\r';
      i++;
    } else if (next === 't') {
      out += '\t';
      i++;
    } else if (next === 'b') {
      out += '\b';
      i++;
    } else if (next === 'f') {
      out += '\f';
      i++;
    } else if (next === '(' || next === ')' || next === '\\') {
      out += next;
      i++;
    } else if (next === '\r' || next === '\n') {
      i++;
      if (next === '\r' && raw[i + 1] === '\n') i++;
    } else if (/[0-7]/.test(next)) {
      let oct = next;
      if (/[0-7]/.test(raw[i + 2] || '')) oct += raw[i + 2];
      if (/[0-7]/.test(raw[i + 3] || '')) oct += raw[i + 3];
      out += String.fromCharCode(Number.parseInt(oct, 8));
      i += oct.length;
    } else {
      out += next;
      i++;
    }
  }
  return out;
}

function decodePdfHexString(hex: string): string {
  const cleaned = hex.replace(/\s+/g, '');
  const padded = cleaned.length % 2 === 1 ? `${cleaned}0` : cleaned;
  const bytes = Buffer.from(padded, 'hex');
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    // UTF-16BE BOM
    let out = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  return bytes.toString('latin1');
}

function extractPdfInfoField(latin1: string, field: 'Title' | 'Author'): string | undefined {
  const litRe = new RegExp(`\\/${field}\\s*\\(((?:\\\\.|[^\\\\)])*)\\)`);
  const litM = latin1.match(litRe);
  if (litM) {
    const val = decodePdfLiteralString(litM[1]).trim();
    if (val) return val;
  }
  const hexRe = new RegExp(`\\/${field}\\s*<([0-9a-fA-F\\s]+)>`);
  const hexM = latin1.match(hexRe);
  if (hexM) {
    const val = decodePdfHexString(hexM[1]).trim();
    if (val) return val;
  }
  return undefined;
}

function extractTextFromPdfContentStream(streamText: string): string[] {
  const lines: string[] = [];
  const btRe = /\bBT\b([\s\S]*?)\bET\b/g;
  let btMatch: RegExpExecArray | null;

  while ((btMatch = btRe.exec(streamText)) !== null) {
    const block = btMatch[1];
    const blockParts: string[] = [];

    // Match Tj, ', ", and TJ array operators in order
    const opRe =
      /\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|")|<([0-9a-fA-F\s]+)>\s*(?:Tj|'|")|\[((?:[^\]])*?)\]\s*TJ/g;
    let opMatch: RegExpExecArray | null;
    while ((opMatch = opRe.exec(block)) !== null) {
      if (opMatch[1] !== undefined) {
        blockParts.push(decodePdfLiteralString(opMatch[1]));
      } else if (opMatch[2] !== undefined) {
        blockParts.push(decodePdfHexString(opMatch[2]));
      } else if (opMatch[3] !== undefined) {
        const arrParts: string[] = [];
        const itemRe = /\(((?:\\.|[^\\)])*)\)|<([0-9a-fA-F\s]+)>/g;
        let itemMatch: RegExpExecArray | null;
        while ((itemMatch = itemRe.exec(opMatch[3])) !== null) {
          if (itemMatch[1] !== undefined) arrParts.push(decodePdfLiteralString(itemMatch[1]));
          else if (itemMatch[2] !== undefined) arrParts.push(decodePdfHexString(itemMatch[2]));
        }
        blockParts.push(arrParts.join(''));
      }
    }

    const joined = blockParts.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) lines.push(joined);
  }
  return lines;
}

function extractPdfTextPureNode(buffer: Buffer): { text: string; pageCount: number; title?: string; author?: string } {
  const latin1 = buffer.toString('latin1');
  const title = extractPdfInfoField(latin1, 'Title');
  const author = extractPdfInfoField(latin1, 'Author');
  const pageMatches = latin1.match(/\/Type\s*\/Page\b(?!s)/g);
  const pageCount = pageMatches ? pageMatches.length : 1;

  const lines: string[] = [];
  const streamRe = /<<((?:(?!<<|>>)[\s\S])*?)>>\s*stream(?:\r\n|\n|\r)/g;
  let m: RegExpExecArray | null;

  while ((m = streamRe.exec(latin1)) !== null) {
    const dict = m[1];
    const startIdx = m.index + m[0].length;
    const endIdx = latin1.indexOf('endstream', startIdx);
    if (endIdx === -1) break;

    let rawStream = buffer.subarray(startIdx, endIdx);
    // Respect explicit /Length when present and valid; otherwise trim a single trailing EOL before endstream
    const lenMatch = dict.match(/\/Length\s+(\d+)/);
    const declaredLen = lenMatch ? Number.parseInt(lenMatch[1], 10) : NaN;
    if (Number.isFinite(declaredLen) && declaredLen >= 0 && declaredLen <= rawStream.length) {
      rawStream = rawStream.subarray(0, declaredLen);
    } else if (rawStream.length >= 2 && rawStream[rawStream.length - 2] === 0x0d && rawStream[rawStream.length - 1] === 0x0a) {
      rawStream = rawStream.subarray(0, rawStream.length - 2);
    } else if (rawStream.length >= 1 && (rawStream[rawStream.length - 1] === 0x0a || rawStream[rawStream.length - 1] === 0x0d)) {
      rawStream = rawStream.subarray(0, rawStream.length - 1);
    }

    let contentStr = '';
    if (/\/FlateDecode\b/.test(dict)) {
      try {
        contentStr = zlib.inflateSync(rawStream, { maxOutputLength: MAX_PDF_INFLATE_BYTES }).toString('latin1');
      } catch {
        try {
          contentStr = zlib.inflateRawSync(rawStream, { maxOutputLength: MAX_PDF_INFLATE_BYTES }).toString('latin1');
        } catch {
          continue;
        }
      }
    } else if (/\/Filter\b/.test(dict)) {
      // Skip unsupported image/binary filters (e.g., DCTDecode / JPXDecode)
      continue;
    } else {
      contentStr = rawStream.toString('latin1');
    }

    if (contentStr.includes('BT') && contentStr.includes('ET')) {
      lines.push(...extractTextFromPdfContentStream(contentStr));
    }
  }

  return {
    text: lines.join('\n\n').trim(),
    pageCount,
    title,
    author,
  };
}

async function tryPdftotextFallback(filePath?: string): Promise<string> {
  if (!filePath) return '';
  try {
    const { stdout } = await execFileAsync('pdftotext', ['-layout', filePath, '-'], {
      timeout: 10_000,
      maxBuffer: 10 * 1024 * 1024,
    });
    return stdout.trim();
  } catch {
    return '';
  }
}

function hasCidOrToUnicodeFont(buffer: Buffer): boolean {
  const latin1 = buffer.toString('latin1');
  return /\/Identity-H\b|\/ToUnicode\b|\/CIDFontType[02]\b|\/Subtype\s*\/Type0\b/.test(latin1);
}

function looksGarbledPdfText(text: string): boolean {
  if (!text) return false;
  let controlCount = 0;
  let highLatinCount = 0;
  let cjkCount = 0;
  let nonSpace = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x20 || code === 0x0a || code === 0x0d || code === 0x09) continue;
    nonSpace++;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) {
      controlCount++;
    } else if (code >= 0x80 && code <= 0xff) {
      highLatinCount++;
    } else if (code >= 0x4e00 && code <= 0x9fff) {
      cjkCount++;
    }
  }
  if (nonSpace === 0) return true;
  if (controlCount / nonSpace >= 0.03) return true;
  if (cjkCount === 0 && highLatinCount / nonSpace >= 0.15) return true;
  return false;
}

/**
 * Parse a local PDF (.pdf) binary buffer into structured Markdown with provenance.
 */
export async function parsePdfBufferToMarkdown(
  buffer: Buffer,
  fileName: string,
  options: IntakeOptions & { filePath?: string } = {}
): Promise<NormalizedSource> {
  const now = new Date().toISOString();
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new Error(`Invalid .pdf file (${fileName}): missing %PDF- header`);
  }

  const parsed = extractPdfTextPureNode(buffer);
  let extractedText = parsed.text;
  let extractor = 'builtin';

  const shouldFallback =
    !extractedText ||
    hasCidOrToUnicodeFont(buffer) ||
    looksGarbledPdfText(extractedText);

  if (shouldFallback && options.filePath) {
    const fallback = await tryPdftotextFallback(options.filePath);
    if (fallback) {
      extractedText = fallback;
      extractor = 'pdftotext';
    }
  }

  const title = options.title || parsed.title || path.basename(fileName, path.extname(fileName));
  const body =
    extractedText ||
    '*No extractable text layer found in this PDF (it may be a scanned image PDF — run OCR before importing).*';

  const markdown = [
    `# ${title}`,
    '',
    `**Source File**: \`${fileName}\`  `,
    ...(parsed.author ? [`**Author**: \`${parsed.author}\`  `] : []),
    `**Pages**: \`${parsed.pageCount}\`  `,
    `**Extractor**: \`${extractor}\`  `,
    `**Captured At**: \`${now}\`  `,
    '',
    body,
  ].join('\n');

  return {
    title,
    author: parsed.author,
    sourceType: 'document-pdf',
    capturedAt: now,
    tags: Array.from(new Set(['Document', 'PDF', ...(options.tags || [])])),
    markdown,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
  };
}
