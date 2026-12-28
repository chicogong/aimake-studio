import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { MarketplaceTemplateEntry } from '../marketplace/index.js';
import type { FeaturedWork } from './featured-works.js';
import { getPlaygroundCopy, type PlaygroundLocale } from './playground/i18n.js';
import {
  buildPlaygroundSamples,
  escapeJsonForScript,
  EVERGREEN_LIVE_DEMO_WORKS,
  EVERGREEN_SCENE_LIST,
  loadPlaygroundTemplatePayloads,
  serializePlaygroundWorks,
} from './playground/samples.js';
import { buildPlaygroundStyles } from './playground/styles.js';
import { buildPlaygroundMarkup } from './playground/markup.js';
import {
  buildPlaygroundShellBootstrapScript,
  buildPlaygroundShellFooterScript,
} from './playground/client-shell.js';
import { buildPlaygroundParserScript } from './playground/client-parser.js';
import { buildPlaygroundRenderScript } from './playground/client-render.js';
import { buildPlaygroundExportScript } from './playground/client-export.js';

export {
  extractTemplatePaletteFromCss,
  type PlaygroundBundleData,
  type TemplatePalette,
} from './playground/palette.js';

declare const __JSZIP_BROWSER_SOURCE__: string;

export interface BuildWebPlaygroundOptions {
  brandMark?: string;
  featuredWorks?: FeaturedWork[];
  asOf?: Date;
  locale?: PlaygroundLocale;
}

export async function buildWebPlaygroundHtml(
  templates: MarketplaceTemplateEntry[],
  packageRoot: string,
  options: BuildWebPlaygroundOptions = {}
): Promise<string> {
  const copy = getPlaygroundCopy(options.locale);
  const templatePayloads = await loadPlaygroundTemplatePayloads(templates, packageRoot);
  const jsonTemplates = escapeJsonForScript(templatePayloads);
  const featuredWorks = options.featuredWorks ?? [];
  const works = serializePlaygroundWorks(featuredWorks, options.asOf);
  const jsonWorks = escapeJsonForScript(works);
  const jsonEvergreenWorks = escapeJsonForScript(EVERGREEN_LIVE_DEMO_WORKS);
  const jsonEvergreenScenes = escapeJsonForScript(EVERGREEN_SCENE_LIST);
  const samples = buildPlaygroundSamples(featuredWorks);
  const jsonSamples = escapeJsonForScript(samples);
  const jszipBrowserSource =
    typeof __JSZIP_BROWSER_SOURCE__ === 'string'
      ? __JSZIP_BROWSER_SOURCE__
      : await fs.readFile(createRequire(import.meta.url).resolve('jszip/dist/jszip.min.js'), 'utf8');

  const clientScript = [
    buildPlaygroundShellBootstrapScript({
      jsonTemplates,
      jsonSamples,
      jsonWorks,
      jsonEvergreenWorks,
      jsonEvergreenScenes,
      featuredWorks,
    }),
    buildPlaygroundParserScript(),
    buildPlaygroundRenderScript(),
    buildPlaygroundExportScript(jszipBrowserSource),
    buildPlaygroundShellFooterScript(),
  ].join('\n\n');

  return `<!DOCTYPE html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${copy.pageTitle}</title>
  <meta name="description" content="${copy.pageDescription}" />
  <link rel="canonical" href="https://aimake.cc/playground/" />
  ${options.brandMark ? `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(options.brandMark)}" />` : ''}
  <script>
    (function () {
      var appearance = 'system';
      try {
        var saved = localStorage.getItem('aimake-playground-appearance') || localStorage.getItem('aimake-theme');
        if (['system', 'light', 'paper', 'dark'].includes(saved)) appearance = saved;
      } catch (_) {}
      document.documentElement.dataset.theme = appearance;
    })();
  </script>
  <style>${buildPlaygroundStyles()}</style>
</head>
<body>
${buildPlaygroundMarkup(templates, { brandMark: options.brandMark, locale: options.locale })}


  <script>
${clientScript}

  </script>
</body>
</html>`;
}
