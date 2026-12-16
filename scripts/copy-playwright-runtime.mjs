import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

export async function copyPlaywrightRuntime(destination) {
  const manifest = createRequire(import.meta.url).resolve('playwright/package.json');
  const core = createRequire(manifest).resolve('playwright-core/package.json');
  for (const [name, file] of [['playwright', manifest], ['playwright-core', core]]) {
    await fs.cp(path.dirname(file), path.join(destination, 'node_modules', name), { recursive: true });
  }
}
