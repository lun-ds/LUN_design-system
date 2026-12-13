import { expect, test, type Page } from '@playwright/test';
import { MANIFEST, SIZES, viewsOf } from '../src/manifest';
import { expectAccessible } from '../test-support/a11y';
import { expectLunRules } from '../test-support/lun-rules';
import { KNOWN } from '../test-support/known';
import { keyboardPaths } from '../test-support/keyboard';

async function open(page: Page, id: string, size: string, view: string) {
  const ready = MANIFEST.find((meta) => meta.id === id)?.ready;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/?page=${id}&size=${size}&view=${view}`);
  await expect(page.locator('main.gallery > h1')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (ready) await expect(page.locator(ready).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.density)).toBe(size);
  // A shell page holds whole shells in iframes: each is loaded, in its size, with its fonts, before a picture or a check.
  for (const frame of page.frames().slice(1)) {
    await frame.waitForSelector('.shell-rail');
    await frame.evaluate(() => document.fonts.ready);
  }
  return errors;
}

for (const meta of MANIFEST) {
  for (const size of SIZES) {
    for (const view of viewsOf(meta)) {
      const where = `${meta.id} | ${size} | ${view}`;

      test(`axe | ${where}`, async ({ page }) => {
        await open(page, meta.id, size, view);
        await expectAccessible(page, KNOWN[meta.id]?.[`${size}/${view}`] ?? KNOWN[meta.id]?.['*']);
      });

      test(`lun | ${where}`, async ({ page }) => {
        const errors = await open(page, meta.id, size, view);
        await expectLunRules(page);
        expect(errors).toEqual([]);
      });

      test(`screenshot | ${where}`, async ({ page }) => {
        test.skip(process.platform !== 'darwin', 'Baselines are recorded on macOS; skipped here.');
        await open(page, meta.id, size, view);
        await expect(page).toHaveScreenshot(`${meta.id}-${size}-${view}.png`, {
          fullPage: true,
          animations: 'disabled',
        });
      });
    }
  }

  // Keyboard paths do not depend on the size; the S step stands for all.
  test(`keyboard | ${meta.id}`, async ({ page }) => {
    const errors = await open(page, meta.id, 's', 'all');
    await keyboardPaths[meta.id](page);
    expect(errors).toEqual([]);
  });
}

test('the manifest lists every page the gallery shows', async ({ page }) => {
  await page.goto('/');
  const titles = await page.locator('.gallery-index strong').allTextContents();
  expect([...titles].sort()).toEqual(MANIFEST.map((meta) => meta.title).sort());
});

test('the index groups its pages, names a status for each and every page it links loads without an error', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto('/');
  const headings = await page.locator('.gallery h2').allTextContents();
  expect(headings).toEqual([
    'Shell',
    'Stage templates',
    'Workspaces',
    'Controls',
    'Feedback',
    'Other media',
  ]);
  // The catalogue of the twelve templates is linked first under Stage templates.
  await expect(
    page.locator('section[aria-labelledby="group-Stage templates"] li').first().getByRole('link'),
  ).toHaveAttribute('href', '/stages.html');
  const statuses = await page.locator('.gallery-index [data-status]').allTextContents();
  expect(statuses.length).toBe(MANIFEST.length);
  expect(statuses.every((s) => s === 'stable' || s === 'beta' || s === 'alpha')).toBe(true);
  // One link per page and window loads without a page error or a console error.
  const hrefs = await page
    .locator('.gallery-index li a')
    .evaluateAll((links) =>
      [...new Set(links.map((link) => link.getAttribute('href')!))].filter(
        (href) => !href.includes('page=') || /size=s$/.test(href),
      ),
    );
  expect(hrefs.length).toBeGreaterThan(40);
  let errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  for (const href of hrefs) {
    errors = [];
    await page.goto(href);
    await page.locator('#root > *').first().waitFor();
    expect(errors, href).toEqual([]);
  }
});
