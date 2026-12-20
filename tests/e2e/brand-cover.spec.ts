import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

test('brand cover fits the editable viewport and seeks between static slides', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('templates/video-brand-cover/template.html')).href);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.evaluate(() => {
    const renderer = window as unknown as {
      __AIMAKE_PAYLOAD__: object;
      renderDeck: (deck: object) => void;
      aimakeSeek: (frame: number, fps: number) => void;
    };
    renderer.__AIMAKE_PAYLOAD__ = { options: { editable: true } };
    renderer.renderDeck({ frontmatter: {}, slides: [{ title: 'One' }, { title: 'Two' }] });
    renderer.aimakeSeek(0, 30);
  });
  const slide = page.locator('.aimake-slide:visible');
  await expect(slide.locator('h1')).toHaveText('One');
  expect(await slide.evaluate(el => el.getBoundingClientRect().width)).toBeLessThanOrEqual(390);
  await page.evaluate(() => {
    (window as unknown as { aimakeSeek: (frame: number, fps: number) => void }).aimakeSeek(60, 30);
  });
  await expect(slide.locator('h1')).toHaveText('Two');
});
