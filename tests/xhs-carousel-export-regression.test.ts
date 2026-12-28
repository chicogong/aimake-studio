import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const TEMPLATE_PATH = path.resolve(process.cwd(), 'templates/xhs-pastel-carousel/template.html');

describe('xhs-pastel-carousel export & print regression (#193)', () => {
  it('forces all slides visible in @media print so inline display:none never hides pages 2+', async () => {
    const html = await fs.readFile(TEMPLATE_PATH, 'utf8');
    const printBlockMatch = html.match(/@media print\s*\{[\s\S]*?\n\s*\}/);
    expect(printBlockMatch).not.toBeNull();
    const printBlock = printBlockMatch![0];
    expect(printBlock).toMatch(/\.aimake-carousel-nav\s*\{[^}]*display:\s*none\s*!important/);
    expect(printBlock).toMatch(/\.aimake-slide\s*\{[^}]*display:\s*flex\s*!important/);
  });

  it('guards interactive carousel hiding in headless, print, and ?export=1 contexts', async () => {
    const html = await fs.readFile(TEMPLATE_PATH, 'utf8');
    expect(html).toContain('if (navigator.webdriver) return true;');
    expect(html).toContain('/HeadlessChrome/i.test(navigator.userAgent');
    expect(html).toContain("window.matchMedia('print').matches");
    expect(html).toContain("get('export') === '1'");
  });

  it('attaches beforeprint/afterprint listeners with cleanup to unhide slides during browser print/PDF export', async () => {
    const html = await fs.readFile(TEMPLATE_PATH, 'utf8');
    expect(html).toContain("window.addEventListener('beforeprint', handleBeforePrint)");
    expect(html).toContain("window.addEventListener('afterprint', handleAfterPrint)");
    expect(html).toContain("window.removeEventListener('beforeprint', handleBeforePrint)");
    expect(html).toContain("window.removeEventListener('afterprint', handleAfterPrint)");
  });
});
