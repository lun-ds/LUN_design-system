import { expect, test, type Locator, type Page } from '@playwright/test';
import { SIZES } from '../src/manifest';
import { expectAccessible } from '../test-support/a11y';

// the shell as a whole window, reached directly (the gallery pages show it in iframes). One test per behaviour
// The shell's e2e checks: the Rail's top items (A36), Esc order, focus return, focus on a Stage's heading (A48).

async function open(page: Page, scenario: string, size = 's') {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/shell.html?scenario=${scenario}&size=${size}`);
  await expect(page.locator('.shell-rail')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

const rail = (page: Page) => page.getByRole('navigation', { name: 'Navigation' });
const railNames = async (page: Page) =>
  (await rail(page).getByRole('button').all()).length > 0
    ? rail(page)
        .getByRole('button')
        .evaluateAll((buttons) =>
          buttons
            .filter((button) => button.getBoundingClientRect().width > 0)
            .map((button) => button.getAttribute('aria-label')),
        )
    : [];

async function tabTo(page: Page, target: Locator, max = 40) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el.contains(document.activeElement))) return;
  }
  throw new Error('Tab did not reach the target');
}

test.describe('Rail top (A36, LUN-17.6)', () => {
  test('a Workspace: Home first and current, nothing to leave', async ({ page }) => {
    await open(page, 'workspace-closed');
    const names = await railNames(page);
    expect(names[0]).toBe('Home');
    expect(names.filter((name) => /^(Back|Close)/.test(name ?? ''))).toEqual([]);
    await expect(rail(page).getByRole('button', { name: 'Home' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('a Stage over a Workspace with another Stage: Home, then Back', async ({ page }) => {
    await open(page, 'stage-over-workspace');
    expect((await railNames(page)).slice(0, 2)).toEqual(['Home', 'Back to Settings']);
  });

  test('a Stage with nothing below: Home, then Close', async ({ page }) => {
    await open(page, 'stage-alone');
    expect((await railNames(page)).slice(0, 2)).toEqual(['Home', 'Close Export']);
  });

  test('a mandatory step: no Home, Back or Close, and Esc does not leave it (A36a)', async ({
    page,
  }) => {
    await open(page, 'stage-mandatory');
    expect(await railNames(page)).toEqual(['Format', 'Target']);
    await page.getByRole('button', { name: 'Format' }).focus();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Export' })).toBeVisible();
    expect(await railNames(page)).toEqual(['Format', 'Target']);
  });

  test('Home leaves every Stage; Back goes one down; Esc does what the second item does', async ({
    page,
  }) => {
    await open(page, 'stage-over-workspace');
    await rail(page).getByRole('button', { name: 'Back to Settings' }).click();
    expect((await railNames(page)).slice(0, 2)).toEqual(['Home', 'Close Settings']);
    await page.getByRole('button', { name: 'Open Account' }).click();
    expect((await railNames(page)).slice(0, 2)).toEqual(['Home', 'Back to Settings']);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Atlas' })).toBeVisible();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await rail(page).getByRole('button', { name: 'Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Atlas' })).toBeVisible();
  });

  test('one icon names one job (LUN-12.18)', async ({ page }) => {
    for (const scenario of ['workspace-closed', 'stage-over-workspace', 'stage-alone']) {
      await open(page, scenario);
      const icons = await rail(page)
        .locator('.shell-rail-item:visible img, .shell-rail-item:visible .ui-icon')
        // An icon is a mask since its shape is the mask image.
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).maskImage));
      expect(new Set(icons).size, scenario).toBe(icons.length);
    }
  });
});

test.describe('keyboard', () => {
  test('Rail and Peek are reached by Tab, in that order', async ({ page }) => {
    await open(page, 'workspace-closed');
    await tabTo(page, rail(page).getByRole('button', { name: 'Home' }));
    await tabTo(
      page,
      page.getByRole('navigation', { name: 'Sections' }).getByRole('button').first(),
    );
    await tabTo(page, page.getByRole('toolbar', { name: 'Actions' }).getByRole('button').first());
  });

  test('a click or tap draws no focus ring, Tab does (LUN-11.5)', async ({ page }) => {
    const outline = () =>
      page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    await open(page, 'interactive');
    // A section chosen with the pointer moves focus to its heading by script: no ring.
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('button').first().click();
    await expect(page.locator('.shell-inspector-section h2:focus')).toHaveCount(1);
    expect(await outline()).toBe('none');
    // A clicked text field, where the browser would draw its own ring, and a shortcut key after it.
    await page.goto('/stages.html');
    const field = page.locator('input.ui-input').first();
    await field.click();
    await page.keyboard.type('ab');
    expect(await outline()).toBe('none');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    // A text field shows focus by the line at its foot, for the keyboard too, and never by a ring (LUN-11.81).
    expect(await outline()).toBe('none');
    await expect
      .poll(() =>
        field.evaluate((element) => getComputedStyle(element.parentElement!, '::after').opacity),
      )
      .toBe('1');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    expect(await outline()).toBe('solid');
  });

  test('a scrolling part keeps room for the focus ring at its edge', async ({ page }) => {
    await page.goto('/stages.html');
    const field = page.locator('.stage-frame-body input.ui-input').first();
    await field.click();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    const clipped = await field.evaluate((element) => {
      const style = getComputedStyle(element);
      const room = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
      const ring = element.getBoundingClientRect();
      const body = element.closest('.stage-frame-body')!.getBoundingClientRect();
      return ring.left - room < body.left || ring.right + room > body.right;
    });
    expect(clipped).toBe(false);
  });

  test('opening a Stage moves focus to its heading, which draws no ring (A48)', async ({
    page,
  }) => {
    await open(page, 'interactive');
    const settings = rail(page).getByRole('button', { name: 'Settings' });
    await settings.focus();
    await page.keyboard.press('Enter');
    const heading = page.getByRole('heading', { level: 1, name: 'Settings' });
    await expect(heading).toBeFocused();
    expect(await heading.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    // Closing returns focus to the item the Stage opened from.
    await page.keyboard.press('Escape');
    await expect(settings).toBeFocused();
  });

  test('focus returns down a stack of Stages, one layer per Esc', async ({ page }) => {
    await open(page, 'interactive');
    const settings = rail(page).getByRole('button', { name: 'Settings' });
    await settings.focus();
    await page.keyboard.press('Enter');
    // The Stage's heading takes focus when it opens; wait for it before moving on.
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused();
    const open_ = page.getByRole('button', { name: 'Open Account' });
    await open_.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Account' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(settings).toBeFocused();
  });

  test('Esc order: Dialog, then search, then Inspector', async ({ page }) => {
    await open(page, 'interactive');
    const section = page.getByRole('button', { name: 'Details' });
    await section.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.shell')).toHaveAttribute('data-inspected', 'true');
    await expect(page.getByRole('heading', { level: 2, name: 'Details' })).toBeFocused();
    const ask = page.getByRole('button', { name: 'Close project' });
    await ask.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // 1: the Dialog goes, everything else stays; focus returns to what opened it.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(ask).toBeFocused();
    await expect(page.locator('.shell')).toHaveAttribute('data-inspected', 'true');
    // The search is taken: focus leaving the bar closes it (S9), so it is opened again here.
    const search = page.getByRole('combobox', { name: 'Search' });
    await search.focus();
    await expect(page.locator('.shell-anchor-frame')).toHaveAttribute('data-open', 'true');
    // 2: the search.
    await page.keyboard.press('Escape');
    await expect(page.locator('.shell-anchor-frame')).not.toHaveAttribute('data-open', 'true');
    await expect(page.locator('.shell')).toHaveAttribute('data-inspected', 'true');
    // Focus goes back to where the search began.
    await expect(ask).toBeFocused();
    // 3: the Inspector, and focus returns to the work area it came from, not to the icon (which would open it again).
    await page.keyboard.press('Escape');
    await expect(page.locator('.shell')).not.toHaveAttribute('data-inspected', 'true');
    await expect(page.locator('main.shell-workspace')).toContainText('Atlas');
    expect(
      await page.evaluate(() =>
        document.querySelector('main.shell-workspace')?.contains(document.activeElement),
      ),
    ).toBe(true);
    await expect(section).not.toBeFocused();
  });

  test('Esc in a Stage: the Dialog first, then the Stage', async ({ page }) => {
    await open(page, 'interactive');
    await rail(page).getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('combobox', { name: 'Search' }).focus();
    await expect(page.locator('.shell-anchor-frame')).toHaveAttribute('data-open', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1, name: 'Atlas' })).toBeVisible();
  });

  test('a Dialog has one emphasised answer, and never Volcano (A31)', async ({ page }) => {
    await open(page, 'interactive');
    await page.getByRole('button', { name: 'Close project' }).click();
    const buttons = page.getByRole('dialog').getByRole('button');
    await expect(buttons).toHaveCount(3);
    const variants = await buttons.evaluateAll((all) =>
      all.map((b) => b.getAttribute('data-variant')),
    );
    expect(variants.filter((v) => v === 'solid')).toHaveLength(1);
    expect(variants).not.toContain('primary');
    expect(variants.at(-1)).toBe('solid');
  });
});

test.describe('Inspector and Peek', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('Peek mode: closed, then open; Fixed mode: open from the start', async ({ page }) => {
    await open(page, 'workspace-closed');
    await expect(page.locator('aside.shell-inspector-frame')).toBeHidden();
    await open(page, 'workspace-peek-open');
    await expect(page.locator('aside.shell-inspector-frame')).toBeVisible();
    await open(page, 'workspace-fixed');
    await expect(page.locator('aside.shell-inspector-frame')).toBeVisible();
  });

  test('in a narrow window an Inspector in Peek mode does not cut the Anchor (PA4, LUN-12.5)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1264, height: 700 });
    await open(page, 'workspace-peek-open', 'l');
    await page.waitForTimeout(400);
    const anchor = (await page.locator('.shell-anchor-frame').boundingBox())!;
    const inspector = (await page.locator('aside.shell-inspector-frame').boundingBox())!;
    expect(anchor.x + anchor.width).toBeLessThanOrEqual(inspector.x);
  });

  test('a Stage has no Inspector and no section icons (A37, LUN-17.7)', async ({ page }) => {
    await open(page, 'stage-over-workspace');
    await expect(page.locator('aside.shell-inspector-frame')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveCount(0);
    await expect(page.getByRole('toolbar', { name: 'Actions' })).toBeVisible();
  });

  test('the commit has a slot above the trash, alone, and keeps it (LUN-12.6, LUN-12.15)', async ({
    page,
  }) => {
    await open(page, 'workspace-closed');
    const commit = page.getByRole('button', { name: 'Apply' });
    await expect(commit).toHaveAttribute('data-variant', 'primary');
    await expect(page.locator('[data-variant="primary"]:visible')).toHaveCount(1);
    const slots = page.locator('.shell-peek-slot');
    await expect(slots).toHaveCount(2);
    const above = (await commit.boundingBox())!.y;
    const trash = (await page.getByRole('button', { name: 'Delete' }).boundingBox())!.y;
    expect(above).toBeLessThan(trash);
  });

  test('a section icon: passing over it opens nothing, resting opens, a press is at once (LUN-12.24)', async ({
    page,
  }) => {
    await open(page, 'workspace-closed');
    const shell = page.locator('.shell');
    const details = page.getByRole('button', { name: 'Details' });
    const timing = page.getByRole('button', { name: 'Timing' });
    await details.hover();
    await page.waitForTimeout(100);
    await page.mouse.move(400, 300);
    await page.waitForTimeout(400);
    await expect(shell).not.toHaveAttribute('data-inspected', 'true');
    await details.hover();
    await expect(shell).not.toHaveAttribute('data-inspected', 'true');
    await expect(shell).toHaveAttribute('data-inspected', 'true', { timeout: 1500 });
    await expect(page.locator('.shell-inspector-frame')).toHaveAttribute('aria-label', 'Details');
    // Another icon changes the section after the dwell; a press changes it at once.
    // A tooltip of the first icon may lie over the next one, so the pointer goes to its centre.
    const inspector = (await page.locator('.shell-inspector-frame').boundingBox())!;
    await page.mouse.move(inspector.x + 40, inspector.y + 200);
    await expect(page.locator('.ui-tooltip')).toHaveCount(0);
    const box = (await timing.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator('.shell-section-charge')).toHaveCount(1);
    await expect(page.locator('.shell-inspector-frame')).toHaveAttribute('aria-label', 'Details');
    await expect(page.locator('.shell-inspector-frame')).toHaveAttribute('aria-label', 'Timing', {
      timeout: 1500,
    });
    const review = (await page.getByRole('button', { name: 'Review' }).boundingBox())!;
    await page.mouse.click(review.x + review.width / 2, review.y + review.height / 2);
    await expect(page.locator('.shell-inspector-frame')).toHaveAttribute('aria-label', 'Review');
  });

  test('a Rail item with choices shows the dwell line on its left edge and opens the Branch after it (LUN-9.8, LUN-12.24)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 'stage-alone');
    await rail(page).getByRole('button', { name: 'Format' }).hover();
    const line = page.locator('.shell-rail .shell-section-charge .shell-section-progress');
    await expect(line).toHaveCount(1);
    expect(await line.evaluate((el) => getComputedStyle(el).animationName)).toBe('shell-dwell');
    await expect(page.getByRole('group', { name: 'Format' })).toBeVisible({ timeout: 1500 });
  });

  test('the dwell line runs once, and not under reduced motion (LUN-9.8)', async ({ page }) => {
    await open(page, 'workspace-closed');
    await page.getByRole('button', { name: 'Details' }).hover();
    const line = page.locator('.shell-section-charge .shell-section-progress');
    await expect(line).toHaveCount(1);
    const style = await line.evaluate((el) => {
      const { animationName, animationIterationCount, animationDuration } = getComputedStyle(el);
      return { animationName, animationIterationCount, animationDuration };
    });
    expect(style).toEqual({
      animationName: 'shell-dwell',
      animationIterationCount: '1',
      animationDuration: '0.3s',
    });
    await page.mouse.move(400, 300);
    await expect(page.locator('.shell-section-charge')).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.getByRole('button', { name: 'Details' }).hover();
    await expect(line).toHaveCount(1);
    expect(await line.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  });

  test('focus on a section icon opens its section; Enter moves focus to the heading (S1)', async ({
    page,
  }) => {
    await open(page, 'workspace-closed');
    const icon = page.getByRole('button', { name: 'Timing' });
    await icon.focus();
    await expect(page.locator('.shell')).toHaveAttribute('data-inspected', 'true');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: 'Timing' })).toBeFocused();
  });

  test('the commit and the trash are named bars while the Inspector is open, reached by Tab (S4)', async ({
    page,
  }) => {
    await open(page, 'workspace-peek-open');
    const apply = page.locator('.shell-peek-bar', { hasText: 'Apply' });
    const remove = page.locator('.shell-peek-bar', { hasText: 'Delete' });
    await expect(apply).toBeVisible();
    await expect(remove).toBeVisible();
    await tabTo(page, apply);
    await page.keyboard.press('Tab');
    await expect(remove).toBeFocused();
  });

  test('Peek mode: the Workspace keeps its width; Fixed mode: it gives way (S2, LUN-12.5)', async ({
    page,
  }) => {
    const width = () =>
      page.locator('main.shell-workspace').evaluate((el) => el.getBoundingClientRect().width);
    await open(page, 'workspace-closed');
    const closed = await width();
    await page.getByRole('button', { name: 'Details' }).click();
    await expect(page.locator('.shell')).toHaveAttribute('data-inspected', 'true');
    await page.waitForTimeout(500);
    expect(await width()).toBe(closed);
    await open(page, 'workspace-fixed');
    await page.waitForTimeout(500);
    expect(await width()).toBeLessThan(closed);
  });
});

test.describe('Rail and Branch (S7, LUN-12.26, LUN-12.27)', () => {
  const nav = (page: Page) => page.locator('.shell-rail');
  const width = async (page: Page) => Math.round((await nav(page).boundingBox())!.width);

  test('the Rail keeps its width on hover and on focus; an item shows its name beside it', async ({
    page,
  }) => {
    await open(page, 'workspace-closed');
    const rest = await width(page);
    const home = rail(page).getByRole('button', { name: 'Add-ons' });
    await home.hover();
    await page.waitForTimeout(500);
    expect(await width(page)).toBe(rest);
    await rail(page).getByRole('button', { name: 'Account' }).focus();
    await page.keyboard.press('Tab');
    expect(await width(page)).toBe(rest);
    // Keyboard focus shows the tag at once.
    const label = rail(page).locator('.shell-rail-item:focus-visible .shell-rail-label');
    await expect(label).toBeVisible();
    expect(await label.evaluate((el) => el.getAttribute('aria-hidden'))).toBe('true');
  });

  test('a press on an item with choices opens the Branch; choosing keeps it open with the new row inverted', async ({
    page,
  }) => {
    await open(page, 'stage-alone');
    const rest = await width(page);
    const format = rail(page).getByRole('button', { name: 'Format' });
    await format.click();
    const branch = page.getByRole('group', { name: 'Format' });
    await expect(branch).toBeVisible();
    await expect(format).toHaveAttribute('aria-expanded', 'true');
    expect(await width(page)).toBeGreaterThan(rest);
    // The Workspace under it keeps its place: the Branch lies over the content.
    const rows = branch.getByRole('button');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toHaveAttribute('aria-current', 'true');
    await rows.nth(1).click();
    await expect(branch).toBeVisible();
    await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(rows.nth(0)).not.toHaveAttribute('aria-current', 'true');
    // The keyboard: focus a row, Enter chooses, Esc closes and returns focus to the item.
    await rows.nth(0).focus();
    await page.keyboard.press('Enter');
    await expect(rows.nth(0)).toHaveAttribute('aria-current', 'true');
    await page.keyboard.press('Escape');
    await expect(branch).toBeHidden();
    await expect(format).toBeFocused();
    expect(await width(page)).toBe(rest);
  });

  test('keyboard: Enter opens the Branch and focus goes to the chosen row; a pointer leaves focus alone', async ({
    page,
  }) => {
    await open(page, 'stage-alone');
    const format = rail(page).getByRole('button', { name: 'Format' });
    const rows = page.locator('.shell-branch-choice');
    await format.focus();
    await page.keyboard.press('Enter');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(rows).toHaveCount(0);
    await expect(format).toBeFocused();
    // A pointer opens it without moving focus into it.
    await format.click();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).not.toBeFocused();
  });

  test('keyboard: Down, Up, Home and End move between rows; Enter chooses and keeps it open', async ({
    page,
  }) => {
    await open(page, 'stage-alone');
    const format = rail(page).getByRole('button', { name: 'Format' });
    const rows = page.locator('.shell-branch-choice');
    await format.focus();
    await page.keyboard.press('Space');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('End');
    await expect(rows.nth(1)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(rows).toHaveCount(2);
    // Reopened by keyboard: focus goes to the chosen row.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Enter');
    await expect(rows.nth(1)).toBeFocused();
  });

  test('keyboard: Tab leaves the Branch to the next Rail item; Shift+Tab goes back to the item', async ({
    page,
  }) => {
    await open(page, 'stage-alone');
    const format = rail(page).getByRole('button', { name: 'Format' });
    const target = rail(page).getByRole('button', { name: 'Target' });
    await format.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.shell-branch-choice').first()).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(format).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    await expect(page.locator('.shell-branch')).toBeVisible();
  });

  test('the Branch has the Inspector width at size L and a splitter that resets on a double press', async ({
    page,
  }) => {
    await open(page, 'stage-alone', 'l');
    await rail(page).getByRole('button', { name: 'Format' }).click();
    const branch = page.locator('.shell-branch');
    await expect(branch).toBeVisible();
    expect(Math.round((await branch.boundingBox())!.width)).toBe(400);
    const splitter = page.getByRole('separator', { name: 'Resize the Branch' });
    await expect(splitter).toBeVisible();
    await splitter.focus();
    await page.keyboard.press('ArrowRight');
    expect(Math.round((await branch.boundingBox())!.width)).toBeGreaterThan(400);
    await splitter.dblclick();
    expect(Math.round((await branch.boundingBox())!.width)).toBe(400);
  });
});

test.describe('Anchor (A35, LUN-17.2)', () => {
  test('at XS it is a Rail icon until opened', async ({ page }) => {
    await open(page, 'workspace-closed', 'xs');
    await expect(page.locator('.shell-anchor-frame')).toBeHidden();
    const icon = rail(page).getByRole('button', { name: 'Search' });
    await expect(icon).toBeVisible();
    await icon.click();
    await expect(page.locator('.shell-anchor-frame')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.shell-anchor-frame')).toBeHidden();
  });

  for (const size of SIZES.filter((size) => size !== 'xs'))
    test(`at ${size.toUpperCase()} it is drawn and the Rail has no search icon`, async ({
      page,
    }) => {
      await open(page, 'workspace-closed', size);
      await expect(page.locator('.shell-anchor-frame')).toBeVisible();
      await expect(rail(page).getByRole('button', { name: 'Search' })).toBeHidden();
    });
});

test.describe('Anchor taken (S9, LUN-12.28)', () => {
  const frame = (page: Page) => page.locator('.shell-anchor-frame');
  const cell = (page: Page) => page.locator('.ui-command-icon');
  const luminance = (color: string) => {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((value) => {
      const c = Number(value) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  test('a press anywhere on the bar takes it: 640 wide at size L, at once under reduced motion', async ({
    page,
  }) => {
    await open(page, 'interactive', 'l');
    const rest = (await frame(page).boundingBox())!;
    expect(Math.round(rest.width)).toBe(400);
    await page.mouse.click(rest.x + rest.width - 6, rest.y + rest.height / 2);
    await expect(frame(page)).toHaveAttribute('data-open', 'true');
    await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused();
    expect(Math.round((await frame(page).boundingBox())!.width)).toBe(640);
  });

  test('whenever the field has focus its icon cell is inverted, 3:1 against the card, with no ring', async ({
    page,
  }) => {
    await open(page, 'interactive', 'l');
    const field = page.getByRole('combobox', { name: 'Search' });
    const colors = () =>
      cell(page).evaluate((el) => {
        const own = getComputedStyle(el);
        const card = getComputedStyle(el.closest('.shell-anchor-frame')!);
        return { cell: own.backgroundColor, card: card.backgroundColor };
      });
    const before = await colors();
    await field.focus();
    await expect(frame(page)).toHaveAttribute('data-open', 'true');
    const taken = await colors();
    expect(taken.cell).not.toBe(before.cell);
    const [light, dark] = [luminance(taken.card), luminance(taken.cell)].sort((a, b) => b - a);
    expect((light! + 0.05) / (dark! + 0.05)).toBeGreaterThanOrEqual(3);
    expect(await field.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    // Focus leaving the bar closes it, and the cell is a plain cell again.
    await page.getByRole('button', { name: 'Close project' }).focus();
    await expect(frame(page)).not.toHaveAttribute('data-open', 'true');
    expect((await colors()).cell).toBe(before.cell);
  });

  test('a card around one field on the px system, results on the edge of the text typed, Escape clears before it closes (LUN-12.28)', async ({
    page,
  }) => {
    await open(page, 'interactive', 'l');
    expect(Math.round((await frame(page).boundingBox())!.height)).toBe(56);
    const field = page.getByRole('combobox', { name: 'Search' });
    await field.focus();
    await expect(cell(page)).toHaveCSS('width', '40px');
    await expect(field).toHaveAttribute('placeholder', 'Search');
    const edge = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate(
          (element) =>
            element.getBoundingClientRect().left +
            parseFloat(getComputedStyle(element).paddingLeft),
        );
    for (const part of ['.ui-command-result', '.ui-command-group'])
      expect(await edge(part)).toBeCloseTo(await edge('.ui-command-input'), 0);
    await field.fill('a');
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue('');
    await expect(frame(page)).toHaveAttribute('data-open', 'true');
    await field.fill('a');
    await page.locator('.ui-command-search .ui-field-end').click();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(frame(page)).not.toHaveAttribute('data-open', 'true');
    await expect(page.locator('.ui-command-search .ui-field-end')).toHaveCount(0);
  });

  test('arrows move through the results, Enter chooses, Esc closes and returns focus', async ({
    page,
  }) => {
    await open(page, 'interactive', 'l');
    const from = page.getByRole('button', { name: 'Close project' });
    await from.focus();
    const field = page.getByRole('combobox', { name: 'Search' });
    await field.focus();
    await expect(page.getByRole('listbox', { name: 'Search' })).toBeVisible();
    await page.keyboard.press('ArrowDown');
    const first = page.getByRole('option').first();
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(frame(page)).not.toHaveAttribute('data-open', 'true');
    await expect(from).toBeFocused();
    // The results are out of reach while closed.
    await expect(page.locator('.ui-command-results')).toHaveAttribute('inert', '');
    await field.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(frame(page)).not.toHaveAttribute('data-open', 'true');
  });
});

test.describe('empty Peek (A45, LUN-17.9)', () => {
  const look = (page: Page) =>
    page.locator('.shell-composite').evaluate((el) => {
      const style = getComputedStyle(el);
      return { display: style.display, shadow: style.boxShadow };
    });
  test('wide (the default) gives its width away, card keeps its surface, quiet draws none', async ({
    page,
  }) => {
    await open(page, 'empty-card');
    const card = await look(page);
    expect(card.display).not.toBe('none');
    expect(card.shadow).not.toBe('none');
    await open(page, 'empty-quiet');
    const quiet = await look(page);
    expect(quiet.display).not.toBe('none');
    expect(quiet.shadow).toBe('none');
    await open(page, 'empty-wide');
    expect((await look(page)).display).toBe('none');
    const right = await page
      .locator('main.shell-workspace')
      .evaluate((el) => getComputedStyle(el).right);
    const edge = await page
      .locator('.shell')
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--shell-edge'));
    expect(right).toBe(edge);
  });
});

test.describe('geometry follows the size (LUN-17.5)', () => {
  const widths = { xs: 32, s: 40, m: 52, l: 56 };
  for (const size of SIZES)
    test(`Rail and Peek are ${widths[size]} px at ${size.toUpperCase()}`, async ({ page }) => {
      await open(page, 'workspace-closed', size);
      const [railBox, peekBox] = await Promise.all([
        page.locator('.shell-rail').boundingBox(),
        page.locator('.shell-composite').boundingBox(),
      ]);
      expect(Math.round(railBox!.width)).toBe(widths[size]);
      expect(Math.round(peekBox!.width)).toBe(widths[size]);
    });
});

test('axe on a whole shell, Workspace, Stage and Dialog', async ({ page }) => {
  await open(page, 'workspace-peek-open');
  await expectAccessible(page);
  await open(page, 'stage-over-workspace');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Open Account' }).count();
  await open(page, 'interactive');
  await page.getByRole('button', { name: 'Close project' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectAccessible(page);
});

test('the shell on the px system: a card around buttons, one text edge for Branch and Inspector (LUN-17.5, LUN-12.27)', async ({
  page,
}) => {
  const box = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect);
  // Where the words of a pane begin, from the pane's own edge.
  const edge = async (pane: string, words: string) =>
    Math.round(
      (await page
        .locator(words)
        .first()
        .evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return range.getBoundingClientRect().left;
        })) - (await box(pane)).left,
    );
  for (const [size, card, slot, text] of [
    ['xs', 32, 24, 16],
    ['s', 40, 32, 20],
    ['m', 52, 36, 28],
    ['l', 56, 40, 36],
  ] as const) {
    await page.goto(`/shell.html?scenario=workspace-peek-open&size=${size}`);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect.poll(async () => (await box('.shell-rail')).width).toBe(card);
    expect((await box('.shell-peek')).width).toBe(card);
    expect((await box('.shell-peek .ui-icon-button')).height).toBe(slot);
    expect((await box('.shell-peek .ui-icon-button >> nth=1')).top).toBe(
      (await box('.shell-peek .ui-icon-button')).bottom + (size === 'xs' || size === 's' ? 4 : 8),
    );
    expect((await box('.shell-peek-bar')).height).toBe(slot);
    await expect
      .poll(() => edge('.shell-inspector-section', '.shell-inspector-section .ui-heading'))
      .toBe(text);
    await page.goto(`/shell.html?scenario=stage-export&size=${size}`);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.getByRole('button', { name: 'Format', exact: true }).click();
    await expect.poll(async () => (await box('.shell-branch-choice')).height).toBe(slot);
    await expect.poll(() => edge('.shell-branch', '.shell-branch .ui-heading')).toBe(text);
    expect(await edge('.shell-branch', '.shell-branch-choice')).toBe(text);
  }
});

test('the Stages on the px system: one text edge, a tile as a card around rows (LUN-17.33, LUN-17.34)', async ({
  page,
}) => {
  const open = async (layout: string, size: string) => {
    await page.goto(`/stages.html?layout=${layout}&size=${size}`);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect(page.locator('.stage-frame-title')).toBeVisible();
  };
  const box = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect);
  // Where the words of a part begin.
  const words = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return Math.round(range.getBoundingClientRect().left);
      });
  const style = (selector: string, property: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  for (const [size, row, tile, question, group] of [
    ['xs', 24, 12, '16px', '8px'],
    ['s', 32, 12, '18px', '12px'],
    ['m', 36, 20, '20px', '16px'],
    ['l', 40, 24, '24px', '20px'],
  ] as const) {
    await open('column', size);
    const edge = await words('.stage-frame-title');
    expect(await words('.stage-group .stage-heading')).toBe(edge);
    expect(await words('.stage-group .ui-label')).toBe(edge);
    expect((await box('.stage-frame-title')).height).toBe(row);

    await open('tiles', size);
    expect((await words('.stage-tile .stage-heading')) - (await box('.stage-tile')).left).toBe(
      tile,
    );
    expect(await style('.stage-tile', 'border-top-left-radius')).toBe(
      size === 'xs' || size === 's' ? '7px' : '11px',
    );

    await open('table', size);
    expect(await words('.stage-table-cell')).toBe(await words('.stage-frame-title'));
    expect((await box('.stage-table-cell')).height).toBe(row);
    const cell = page.locator('.stage-table-cell').first();
    const rest = await cell.evaluate((element) => getComputedStyle(element).backgroundColor);
    await cell.hover();
    await expect
      .poll(() => cell.evaluate((element) => getComputedStyle(element).backgroundColor))
      .not.toBe(rest);

    await open('overview', size);
    expect((await box('.stage-overview-pair .ui-action')).left).toBeGreaterThanOrEqual(
      (await box('.stage-frame-body')).left,
    );

    await open('rows', size);
    const name = await box('.stage-section .ui-heading');
    const control = await box('.stage-section-body .ui-select-trigger');
    expect(name.top + name.height / 2).toBe(control.top + control.height / 2);

    await open('steps', size);
    expect(await style('.stage-steps-body > h2', 'font-size')).toBe(question);
    expect(await style('.stage-steps-body', 'row-gap')).toBe(group);
  }
});

test.describe('Global commands over a Dialog (LUN-12.39)', () => {
  test('the stop stands over the scrim at its place, is in the Tab ring and does not dismiss the Dialog', async ({
    page,
  }) => {
    await open(page, 'dialog-stop');
    const before = await rail(page).getByRole('button', { name: 'Emergency stop' }).boundingBox();
    await page.getByRole('button', { name: 'Close project' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const stop = page.getByRole('group', { name: 'Navigation' }).getByRole('button', {
      name: 'Emergency stop',
    });
    await expect(stop).toBeVisible();
    // Same place as in the Rail, and nothing covers it: a press at its centre lands on it.
    const box = (await stop.boundingBox())!;
    expect(Math.abs(box.x - before!.x)).toBeLessThan(1);
    expect(Math.abs(box.y - before!.y)).toBeLessThan(1);
    const hit = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label'),
      { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    );
    expect(hit).toBe('Emergency stop');
    // Tab from Cancel through the answers reaches the stop and goes round again.
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      if (await stop.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(stop).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('group', { name: 'Navigation' }).getByRole('button', {
        name: 'Reset the emergency stop',
      }),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
    // A press with the pointer does not dismiss it either.
    await page
      .getByRole('group', { name: 'Navigation' })
      .getByRole('button', { name: 'Reset the emergency stop' })
      .click();
    await expect(dialog).toBeVisible();
    // Esc closes the Dialog, and the stop is back in the Rail.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(rail(page).getByRole('button', { name: 'Emergency stop' })).toBeVisible();
  });

  test('the lifted group is accessible', async ({ page }) => {
    await open(page, 'dialog-stop');
    await page.getByRole('button', { name: 'Close project' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectAccessible(page);
  });
});

test.describe('The shell in a small window (LUN-12.5, MAIND A14)', () => {
  test('Fixed mode acts as Peek mode where the Workspace would be left too narrow, and is fixed again beyond', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 640 });
    await open(page, 'workspace-fixed', 'm');
    const shell = page.locator('.shell');
    await expect(shell).toHaveAttribute('data-inspector-mode', 'fixed');
    await expect(page.locator('.shell-inspector-frame')).toBeVisible();
    await page.setViewportSize({ width: 640, height: 640 });
    await expect(shell).toHaveAttribute('data-inspector-mode', 'peek');
    await expect(page.locator('.shell-inspector-frame')).toBeHidden();
    // The Inspector is still there to open, over the Workspace: the section's icon shows it.
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('button').first().click();
    await expect(page.locator('.shell-inspector-frame')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 640 });
    await expect(shell).toHaveAttribute('data-inspector-mode', 'fixed');
  });

  test('the Peek scrolls its icons in a low window and keeps the commit and the trash in sight', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 210 });
    await open(page, 'workspace-closed', 'm');
    const area = page.locator('.shell-peek-scroll');
    const facts = await area.evaluate((element) => ({
      scrolls: element.scrollHeight > element.clientHeight,
      foot: document.querySelector('.shell-peek-foot')!.getBoundingClientRect().bottom,
    }));
    expect(facts.scrolls).toBe(true);
    expect(facts.foot).toBeLessThanOrEqual(210);
    await expect(area).toHaveAttribute('data-below', 'true');
  });
});
