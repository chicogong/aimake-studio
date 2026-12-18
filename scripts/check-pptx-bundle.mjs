import { copyFile, readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
await copyFile(require.resolve('pptxgenjs/LICENSE'), 'dist/LICENSE.pptxgenjs');
for (const name of await readdir('dist')) {
  if (!/\.(js|d\.ts)$/.test(name)) continue;
  const source = await readFile('dist/' + name, 'utf8');
  if (/(?:from\s*|(?:require|import)\s*\(\s*)['"]pptxgenjs['"]/.test(source)) {
    throw new Error(name + ' still needs a separate installation of pptxgenjs');
  }
}
