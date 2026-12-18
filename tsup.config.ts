import { readFileSync } from 'node:fs';
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts', 'src/index.ts'],
  format: ['esm'],
  dts: { resolve: ['pptxgenjs'] },
  clean: true,
  platform: 'node',
  target: 'node18',
  define: {
    __JSZIP_BROWSER_SOURCE__: JSON.stringify(readFileSync(new URL(import.meta.resolve('jszip/dist/jszip.min.js')), 'utf8')),
  },
  banner: {
    js: `import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);`,
  },
  external: ['playwright', 'playwright-core', '@ffmpeg-installer/ffmpeg'],
  noExternal: [
    '@clack/prompts',
    'commander',
    'fast-glob',
    'gray-matter',
    'highlight.js',
    'image-size',
    'jsonc-parser',
    'jszip',
    'marked',
    'picocolors',
    'pptxgenjs',
    'proper-lockfile',
    'smol-toml',
    'yaml',
  ],
});
