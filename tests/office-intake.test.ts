import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import {
  isDocxFile,
  isOfficeOrPdfFile,
  isPdfFile,
  isXlsxFile,
  normalizeSource,
  parseDocxBufferToMarkdown,
  parsePdfBufferToMarkdown,
  parseXlsxBufferToMarkdown,
} from '../src/intake/index.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-office-intake-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

async function buildSampleDocx(): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
      xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:title>Q4 Product Brief</dc:title>
      <dc:creator>Editorial Team</dc:creator>
    </cp:coreProperties>`
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>
        <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Executive Summary</w:t></w:r></w:p>
        <w:p><w:r><w:t>Local-first Markdown &amp; Visual Studio.</w:t></w:r></w:p>
        <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Zero cloud lock-in</w:t></w:r></w:p>
        <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Multi-format export</w:t></w:r></w:p>
        <w:tbl>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Metric</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Value</w:t></w:r></w:p></w:tc>
          </w:tr>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Templates</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>37</w:t></w:r></w:p></w:tc>
          </w:tr>
        </w:tbl>
      </w:body>
    </w:document>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function buildSampleXlsx(): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
      xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:title>Growth Metrics</dc:title>
      <dc:creator>Ops</dc:creator>
    </cp:coreProperties>`
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <sheets>
        <sheet name="KPIs" sheetId="1" r:id="rId1"/>
        <sheet name="Channels" sheetId="2" r:id="rId2"/>
      </sheets>
    </workbook>`
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Target="worksheets/sheet1.xml"/>
      <Relationship Id="rId2" Target="worksheets/sheet2.xml"/>
    </Relationships>`
  );
  zip.file(
    'xl/sharedStrings.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <si><t>Metric</t></si>
      <si><t>Value</t></si>
      <si><t>Delta</t></si>
      <si><t>Weekly Installs</t></si>
      <si><t>+42%</t></si>
      <si><t>Channel</t></si>
      <si><t>Active</t></si>
    </sst>`
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <sheetData>
        <row r="1">
          <c r="A1" t="s"><v>0</v></c>
          <c r="B1" t="s"><v>1</v></c>
          <c r="C1" t="s"><v>2</v></c>
        </row>
        <row r="2">
          <c r="A2" t="s"><v>3</v></c>
          <c r="B2"><v>1280</v></c>
          <c r="C2" t="s"><v>4</v></c>
        </row>
      </sheetData>
    </worksheet>`
  );
  zip.file(
    'xl/worksheets/sheet2.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
    <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
      <sheetData>
        <row r="1">
          <c r="A1" t="s"><v>5</v></c>
          <c r="C1" t="s"><v>6</v></c>
        </row>
        <row r="2">
          <c r="A2" t="inlineStr"><is><t>WeChat</t></is></c>
          <c r="C2" t="b"><v>1</v></c>
        </row>
      </sheetData>
    </worksheet>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

function buildSamplePdf(opts: { compressed?: boolean; emptyText?: boolean } = {}): Buffer {
  const content = opts.emptyText
    ? 'q 100 0 0 100 0 0 cm Q'
    : 'BT /F1 12 Tf 72 720 Td (Aimake Studio PDF Intake) Tj 0 -20 Td [(Local-first ) -10 (Markdown Compiler)] TJ ET';
  const streamBytes = opts.compressed ? zlib.deflateSync(Buffer.from(content, 'latin1')) : Buffer.from(content, 'latin1');
  const filterDict = opts.compressed ? `/Filter /FlateDecode /Length ${streamBytes.length}` : `/Length ${streamBytes.length}`;

  const header = Buffer.from(
    `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n5 0 obj\n<< /Title (Release Notes PDF) /Author (Aimake Bot) >>\nendobj\n4 0 obj\n<< ${filterDict} >>\nstream\n`,
    'latin1'
  );
  const footer = Buffer.from('\nendstream\nendobj\n%%EOF\n', 'latin1');
  return Buffer.concat([header, streamBytes, footer]);
}

describe('Local Office (.docx / .xlsx) & PDF (.pdf) Intake', () => {
  it('detects supported binary document extensions accurately', () => {
    expect(isDocxFile('report.DOCX')).toBe(true);
    expect(isXlsxFile('metrics.xlsx')).toBe(true);
    expect(isPdfFile('whitepaper.pdf')).toBe(true);
    expect(isOfficeOrPdfFile('notes.md')).toBe(false);
  });

  it('parses .docx headings, bullets, XML entities, tables, and core metadata', async () => {
    const buf = await buildSampleDocx();
    const res = await parseDocxBufferToMarkdown(buf, 'q4-brief.docx');

    expect(res.sourceType).toBe('document-docx');
    expect(res.title).toBe('Q4 Product Brief');
    expect(res.author).toBe('Editorial Team');
    expect(res.tags).toContain('DOCX');
    expect(res.markdown).toContain('# Executive Summary');
    expect(res.markdown).toContain('Local-first Markdown & Visual Studio.');
    expect(res.markdown).toContain('- Zero cloud lock-in');
    expect(res.markdown).toContain('| Metric | Value |');
    expect(res.markdown).toContain('| Templates | 37 |');
    expect(res.sha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it('parses multi-sheet .xlsx with sharedStrings, inlineStr, booleans, sparse columns, and metrics', async () => {
    const buf = await buildSampleXlsx();
    const res = await parseXlsxBufferToMarkdown(buf, 'growth.xlsx');

    expect(res.sourceType).toBe('table-xlsx');
    expect(res.title).toBe('Growth Metrics');
    expect(res.author).toBe('Ops');
    expect(res.metrics).toEqual([{ label: 'Weekly Installs', value: '1280', delta: '+42%' }]);
    expect(res.markdown).toContain('## Sheet: KPIs');
    expect(res.markdown).toContain('| Weekly Installs | 1280 | +42% |');
    expect(res.markdown).toContain('## Sheet: Channels');
    expect(res.markdown).toContain('| WeChat | - | TRUE |');
  });

  it('parses uncompressed and FlateDecode .pdf buffers and handles scanned/empty PDFs gracefully', async () => {
    const plainRes = await parsePdfBufferToMarkdown(buildSamplePdf({ compressed: false }), 'plain.pdf');
    expect(plainRes.sourceType).toBe('document-pdf');
    expect(plainRes.title).toBe('Release Notes PDF');
    expect(plainRes.author).toBe('Aimake Bot');
    expect(plainRes.markdown).toContain('Aimake Studio PDF Intake');
    expect(plainRes.markdown).toContain('Local-first Markdown Compiler');

    const flateRes = await parsePdfBufferToMarkdown(buildSamplePdf({ compressed: true }), 'compressed.pdf');
    expect(flateRes.markdown).toContain('Aimake Studio PDF Intake');
    expect(flateRes.markdown).toContain('Local-first Markdown Compiler');

    const scannedRes = await parsePdfBufferToMarkdown(buildSamplePdf({ emptyText: true }), 'scanned.pdf');
    expect(scannedRes.markdown).toContain('No extractable text layer found');
  });

  it('routes local .docx, .xlsx, and .pdf files through normalizeSource()', async () => {
    const dir = await makeTempDir();
    const docxPath = path.join(dir, 'brief.docx');
    const xlsxPath = path.join(dir, 'metrics.xlsx');
    const pdfPath = path.join(dir, 'notes.pdf');

    await fs.writeFile(docxPath, await buildSampleDocx());
    await fs.writeFile(xlsxPath, await buildSampleXlsx());
    await fs.writeFile(pdfPath, buildSamplePdf({ compressed: true }));

    const [docxRes, xlsxRes, pdfRes] = await Promise.all([
      normalizeSource(docxPath),
      normalizeSource(xlsxPath),
      normalizeSource(pdfPath),
    ]);

    expect(docxRes.sourceType).toBe('document-docx');
    expect(docxRes.markdown).toContain('Executive Summary');
    expect(xlsxRes.sourceType).toBe('table-xlsx');
    expect(xlsxRes.markdown).toContain('Weekly Installs');
    expect(pdfRes.sourceType).toBe('document-pdf');
    expect(pdfRes.markdown).toContain('Aimake Studio PDF Intake');
  });

  it('safely skips oversized FlateDecode streams exceeding MAX_PDF_INFLATE_BYTES', async () => {
    const bombStream = zlib.deflateSync(Buffer.alloc(11 * 1024 * 1024, 0x20));
    const safeStream = zlib.deflateSync(
      Buffer.from('BT /F1 12 Tf 72 720 Td (Safe Stream After Bomb) Tj ET', 'latin1')
    );
    const pdf = Buffer.concat([
      Buffer.from(
        `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n` +
          `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n` +
          `3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents [4 0 R 5 0 R] >>\nendobj\n` +
          `4 0 obj\n<< /Filter /FlateDecode /Length ${bombStream.length} >>\nstream\n`,
        'latin1'
      ),
      bombStream,
      Buffer.from(
        `\nendstream\nendobj\n5 0 obj\n<< /Filter /FlateDecode /Length ${safeStream.length} >>\nstream\n`,
        'latin1'
      ),
      safeStream,
      Buffer.from('\nendstream\nendobj\n%%EOF\n', 'latin1'),
    ]);

    const res = await parsePdfBufferToMarkdown(pdf, 'bomb-guarded.pdf');
    expect(res.sourceType).toBe('document-pdf');
    expect(res.markdown).toContain('Safe Stream After Bomb');
  });

  it('falls back to pdftotext on Chinese/CIDFont PDFs whose builtin output is garbled (#181)', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-pdf-cid-'));
    const fakeBin = path.join(tmpDir, 'bin');
    const origPath = process.env.PATH || '';
    try {
      await fs.mkdir(fakeBin, { recursive: true });
      const mockPdfToText = path.join(fakeBin, 'pdftotext');
      await fs.writeFile(mockPdfToText, '#!/bin/sh\nprintf "中文 PDF 实测标题\\n正文内容正常提取\\n"\n', 'utf8');
      await fs.chmod(mockPdfToText, 0o755);

      const garbledStream = Buffer.from('BT /F1 12 Tf <000100020003000400050006> Tj ET', 'latin1');
      const cidPdf = Buffer.from(
        `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n` +
          `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n` +
          `3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n` +
          `4 0 obj\n<< /Length ${garbledStream.length} >>\nstream\n${garbledStream.toString('latin1')}\nendstream\nendobj\n` +
          `5 0 obj\n<< /Type /Font /Subtype /Type0 /Encoding /Identity-H >>\nendobj\n%%EOF\n`,
        'latin1'
      );
      const pdfPath = path.join(tmpDir, 'zh-cid.pdf');
      await fs.writeFile(pdfPath, cidPdf);

      process.env.PATH = `${fakeBin}${path.delimiter}${origPath}`;
      const res = await parsePdfBufferToMarkdown(cidPdf, 'zh-cid.pdf', { filePath: pdfPath });
      expect(res.markdown).toContain('**Extractor**: `pdftotext`');
      expect(res.markdown).toContain('中文 PDF 实测标题');
    } finally {
      process.env.PATH = origPath;
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('exits non-zero when aimake intake fails to parse a corrupt PDF (#182)', async () => {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const execFileAsync = promisify(execFile);
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aimake-intake-err-'));
    try {
      const corruptPath = path.join(tmpDir, 'corrupt.pdf');
      await fs.writeFile(corruptPath, 'not-a-pdf', 'utf8');
      const cliPath = path.resolve(process.cwd(), 'dist', 'cli.js');
      let exitCode = 0;
      let stdout = '';
      try {
        const res = await execFileAsync(process.execPath, [cliPath, 'intake', corruptPath, '-w', tmpDir, '--json'], {
          env: { ...process.env, AIMAKE_CLI_DIRECT_RUN: '1' },
        });
        stdout = res.stdout;
      } catch (err: unknown) {
        const e = err as { code?: number; stdout?: string };
        exitCode = e.code ?? 1;
        stdout = e.stdout || '';
      }
      expect(exitCode).toBe(1);
      const parsed = JSON.parse(stdout) as { ingested: Array<{ status: string }> };
      expect(parsed.ingested[0]?.status).toBe('error');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
