import { expect, test } from '@playwright/test';
import { expectAccessible } from '../test-support/a11y';
import { ALPHA_KNOWN } from '../test-support/known';

// Alpha packages are shown at their natural width, not hardened: axe findings are recorded, not hidden,
// and the pages are not eligible for `stable`. There is no keyboard path to test.
const ALPHA = [{ id: 'web', width: 1280, height: 800 }];

for (const { id, width, height } of ALPHA) {
  test.describe(`alpha ${id}`, () => {
    test.use({ viewport: { width, height } });

    test(`axe | ${id} | alpha`, async ({ page }) => {
      await page.goto(`/${id}.html`);
      await expect(page.locator('h1').first()).toBeVisible();
      await expectAccessible(page, ALPHA_KNOWN[id]);
    });

    test(`screenshot | ${id} | alpha`, async ({ page }) => {
      test.skip(process.platform !== 'darwin', 'Baselines are recorded on macOS; skipped here.');
      await page.goto(`/${id}.html`);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${id}-alpha.png`, {
        fullPage: true,
        animations: 'disabled',
      });
    });
  });
}
