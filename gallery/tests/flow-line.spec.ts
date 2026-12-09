import { expect, test, type Page } from '@playwright/test';

// F1: the line that joins the steps of a flow. The fill is one transition when a step becomes done; under reduced
// motion and on E-Ink no transition runs; going back changes the line at once.

async function open(page: Page) {
  await page.goto('/?page=stepper&size=s&view=all');
  await expect(list(page)).toBeVisible();
  await page.evaluate(() => {
    const runs: string[] = [];
    (window as unknown as { runs: string[] }).runs = runs;
    document.addEventListener('transitionrun', (event) => {
      if ((event.target as HTMLElement).classList.contains('flow-line-fill'))
        runs.push(event.propertyName);
    });
  });
}
const runs = (page: Page) =>
  page.evaluate(() => (window as unknown as { runs: string[] }).runs.length);
// The first horizontal Stepper of the page is the one in mid flow.
const list = (page: Page) => page.getByRole('navigation', { name: /horizontal/ }).first();
const next = (page: Page) => list(page).locator('xpath=following-sibling::button').first();
const fillOf = (page: Page, index: number) => list(page).locator('.flow-line-fill').nth(index);
const scaleX = (page: Page, index: number) =>
  fillOf(page, index).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);

// The suite runs with reduced motion on (gallery/playwright.config.ts); the fill is tested with motion allowed.
test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('the segment to a step that becomes done fills once, with the panel duration and the standard curve', async ({
    page,
  }) => {
    await open(page);
    // Mid flow: the segments to Queue and Check are filled, the one to Export is not.
    expect([await scaleX(page, 0), await scaleX(page, 1), await scaleX(page, 2)]).toEqual([
      1, 1, 0,
    ]);
    const style = await fillOf(page, 2).evaluate((el) => {
      el.closest('.flow-line')!.setAttribute('data-filled', '');
      const css = getComputedStyle(el);
      const read = {
        duration: css.transitionDuration,
        easing: css.transitionTimingFunction,
        property: css.transitionProperty,
      };
      el.closest('.flow-line')!.removeAttribute('data-filled');
      return read;
    });
    expect(style).toEqual({
      duration: '0.3s',
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
      property: 'transform',
    });
    // Reading the style above toggled the attribute; let that settle and count from here.
    await page.waitForTimeout(600);
    await page.evaluate(() => ((window as unknown as { runs: string[] }).runs.length = 0));
    await next(page).click();
    await expect(list(page).locator('[aria-current=step]')).toContainText('Export');
    // It is a transition: a sample right after the click lies between 0 and 1 and the end state is 1.
    await expect.poll(() => runs(page)).toBe(1);
    await expect.poll(() => scaleX(page, 2)).toBe(1);
    await page.waitForTimeout(500);
    expect(await runs(page)).toBe(1);
    // Going back: no transition, the segment is empty at once.
    await list(page).getByRole('button', { name: 'Queue' }).click();
    expect(await scaleX(page, 2)).toBe(0);
    expect(await scaleX(page, 1)).toBe(0);
    expect(await runs(page)).toBe(1);
  });
});

for (const mode of ['reduced motion', 'E-Ink'] as const) {
  test(`under ${mode} no transition runs and the end state shows at once`, async ({ page }) => {
    // The default of the suite is reduced motion; E-Ink runs with motion allowed, so only the surface switches it off.
    if (mode === 'E-Ink') await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page);
    if (mode === 'E-Ink')
      await page.evaluate(() => document.documentElement.setAttribute('data-surface', 'eink'));
    await next(page).click();
    await expect(list(page).locator('[aria-current=step]')).toContainText('Export');
    expect(await scaleX(page, 2)).toBe(1);
    expect(await fillOf(page, 2).evaluate((el) => getComputedStyle(el).transitionDuration)).toBe(
      '0s',
    );
    expect(await runs(page)).toBe(0);
  });
}

test('the Rail steps show the line: filled to a done or selected step, coming after', async ({
  page,
}) => {
  await page.goto('/?page=rail-frame&size=s&view=all');
  const rail = page.locator('.shell-rail', { has: page.getByRole('button', { name: 'Queue' }) });
  const lines = rail.locator('.flow-line');
  await expect(lines).toHaveCount(3);
  await expect(rail.locator('.flow-line[data-filled]')).toHaveCount(2);
  const width = await lines.first().evaluate((el) => getComputedStyle(el).width);
  // G5: the flow line takes the graph's one thin width.
  expect(width).toBe('1px');
});
