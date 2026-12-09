import { expect, test } from '@playwright/test';
import { MANIFEST } from '../src/manifest';
import { expectAccessible } from '../test-support/a11y';
import { KNOWN } from '../test-support/known';

// DK1 to DK4: every gallery page in dark has no accessibility violation, and an icon follows the theme.
for (const meta of MANIFEST) {
  test(`dark | ${meta.id}`, async ({ page }) => {
    await page.goto(`/?page=${meta.id}&size=m&view=all&theme=dark`);
    await expect(page.locator('main.gallery > h1')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const frame of page.frames().slice(1)) await frame.waitForSelector('.shell-rail');
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    await expectAccessible(page, KNOWN[meta.id]?.['m/all'] ?? KNOWN[meta.id]?.['*']);
  });
}

test('in dark an icon is light and in light it is dark', async ({ page }) => {
  const colour = () =>
    page
      .locator('.ui-icon')
      .first()
      .evaluate((icon) => getComputedStyle(icon).backgroundColor);
  await page.goto('/?page=button&size=m&view=all');
  expect(await colour()).toBe('rgb(10, 13, 19)');
  await page.goto('/?page=button&size=m&view=all&theme=dark');
  expect(await colour()).toBe('rgb(242, 245, 251)');
});

test('in dark a card stands on the extra surface, in light on the page', async ({ page }) => {
  const ground = () =>
    page
      .locator('.stage-tile')
      .first()
      .evaluate((tile) => getComputedStyle(tile).backgroundColor);
  await page.goto('/?page=stage-tiles&size=m&view=all');
  expect(await ground()).toBe('rgb(255, 255, 255)');
  await page.goto('/?page=stage-tiles&size=m&view=all&theme=dark');
  expect(await ground()).toBe('rgb(14, 18, 26)');
});
