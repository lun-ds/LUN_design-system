import { expect, test } from '@playwright/test';

// CodeField (LUN-11.115): what the editor does for code, that it stays calm until it has the focus, and that an error keeps the place.
test.beforeEach(async ({ page }) => {
  await page.goto('/?page=code-field&size=m&view=all');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.cm-content')).toBeVisible();
});

const colour = (page: import('@playwright/test').Page, cls: string) =>
  page
    .locator(`.ui-code-box .${cls}`)
    .first()
    .evaluate((el) => getComputedStyle(el).color);

test('indentation follows the line before, and brackets keep their place', async ({ page }) => {
  const editor = page.getByRole('textbox', { name: 'Script' });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('if (a) {');
  await page.keyboard.press('Enter');
  await page.keyboard.type('b();');
  const text = await page.locator('.cm-content').innerText();
  expect(text).toMatch(/if \(a\) \{\n\s{2}b\(\);/);
});

test('it is calm at rest and takes the syntax colours only while it has the focus', async ({
  page,
}) => {
  const ink = await page.locator('.ui-code-box').evaluate((el) => getComputedStyle(el).color);
  await page.getByRole('heading', { level: 1 }).first().click();
  expect(await colour(page, 'ui-code-keyword')).toBe(ink);
  await page.getByRole('textbox', { name: 'Script' }).click();
  expect(await colour(page, 'ui-code-keyword')).not.toBe(ink);
});

// MD26: the category tokens stood at 2.2:1 here; the syntax tokens have dark values of their own.
test('in the dark theme the syntax colours are the dark tokens', async ({ page }) => {
  await page.goto('/?page=code-field&size=m&view=all&theme=dark');
  await page.getByRole('textbox', { name: 'Script' }).click();
  expect(await colour(page, 'ui-code-keyword')).toBe('rgb(131, 170, 197)');
});

test('an error that comes while typing keeps the place and the undo', async ({ page }) => {
  const editor = page.getByRole('textbox', { name: 'Script' });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('// TODO');
  await expect(editor).toHaveAttribute('aria-invalid', 'true');
  await expect(editor).toBeFocused();
  await page.keyboard.type(' later');
  await expect(page.locator('.cm-content')).toContainText('// TODO later');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(page.locator('.cm-content')).not.toContainText('later');
});
