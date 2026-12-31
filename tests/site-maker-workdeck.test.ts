import { describe, expect, it } from 'vitest';
import { renderLandingHtml } from '../src/site/pages/landing.js';
import type { SiteLang } from '../src/site/pages/i18n.js';

describe('aimake.cc landing maker & WorkDeck integration', () => {
  const langs: SiteLang[] = ['zh', 'en', 'ja', 'ko'];

  for (const lang of langs) {
    it(`renders WorkDeck bridge, Maker section, Footer links, and JSON-LD for ${lang}`, () => {
      const html = renderLandingHtml(
        lang,
        [],
        [],
        `https://aimake.cc/${lang}/`,
        [],
        { renderedCards: new Map() }
      );

      expect(html).toContain('data-testid="workdeck-bridge"');
      expect(html).toContain('class="ai-compat-strip"');
      expect(html).not.toContain('class="ai-compat-dot"');
      expect(html).toContain('data-tool-icon="claude"');
      expect(html).toContain('data-tool-icon="codex"');
      expect(html).toContain('data-tool-icon="grok-build"');
      expect(html).toContain('data-tool-icon="opencode"');
      expect(html).not.toContain('class="ai-tools-grid"');
      expect(html).toContain('<details class="cli-disclosure" id="cli-reference">');
      expect(html).toContain('data-testid="maker-companion-section"');
      expect(html).toContain('data-testid="maker-workdeck-card"');
      expect(html).toContain('data-testid="maker-author-card"');
      expect(html).toContain('/brand/chico-avatar.png');
      expect(html).toContain('preload="none"');

      const expectedWorkdeckUrl =
        lang === 'zh'
          ? 'https://products.aimake.cc/workdeck/'
          : 'https://products.aimake.cc/workdeck/en.html';
      expect(html).toContain(expectedWorkdeckUrl);

      expect(html).toContain('https://chico.aimake.cc/');
      expect(html).toContain('https://blog.aimake.cc/');
      expect(html).toContain('https://books.aimake.cc/');
      expect(html).toContain('https://products.aimake.cc/');
      expect(html).toContain('https://realtime-ai.chat/');
      expect(html).toContain('https://aidone.cc/');
      expect(html).toContain('© 2027 Aimake Studio · Made by');

      // Zero employer / internal brand mentions in public landing copy
      expect(html).not.toMatch(/\b(Tencent|TRTC|TCCC)\b/i);
      expect(html).not.toContain('腾讯');
    });
  }
});
