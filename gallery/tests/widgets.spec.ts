import { expect, test, type Page } from '@playwright/test';

// groups with dividers, global commands and widgets on a grid.
const grid = (page: Page, name = 'Screen') => page.getByRole('group', { name, exact: true });
const moves = (page: Page, name = 'Screen') =>
  grid(page, name).locator('xpath=..').locator('.widget-demo-state');
const item = (page: Page, title: string, name = 'Screen') =>
  grid(page, name).getByRole('group', { name: title, exact: true });

test('the Rail draws a divider only where the group changes, and a stop in the danger colour', async ({
  page,
}) => {
  await page.goto('/?page=rail-frame&size=m&view=all');
  const rail = page
    .getByRole('navigation')
    .filter({ has: page.getByRole('button', { name: 'Emergency stop', exact: true }) })
    .first();
  await expect(rail.locator('.shell-divider')).toHaveCount(2);
  // At rest only the stop's icon is in the danger colour; latched, the item is filled (GC3).
  const stop = rail.getByRole('button', { name: 'Emergency stop', exact: true });
  await expect(stop).toHaveAttribute('data-variant', 'text');
  await expect(stop.locator('.ui-icon[data-tone="danger"]')).toHaveCSS(
    'background-color',
    'rgb(155, 36, 35)',
  );
  const latched = page.getByRole('button', { name: 'Reset the emergency stop', exact: true });
  await expect(latched).toHaveAttribute('data-variant', 'danger');
  await expect(latched).toHaveAttribute('data-engaged', 'true');
  await expect(latched).toHaveCSS('background-color', 'rgb(155, 36, 35)');
  // Rails without groups stand as before.
  const plain = page
    .getByRole('navigation')
    .filter({ hasNot: page.getByRole('button', { name: /Emergency stop|emergency stop/ }) });
  for (const other of await plain.all())
    await expect(other.locator('.shell-divider')).toHaveCount(0);
});

test("a Stage's parts scroll in the Rail while the foot stays, without Home and without a flow line", async ({
  page,
}) => {
  await page.goto('/?page=rail-frame&size=m&view=all');
  const rail = page
    .getByRole('figure', { name: /A Stage's parts that do not fit/ })
    .getByRole('navigation', { name: 'Navigation' });
  await expect(rail.getByRole('button', { name: 'Home', exact: true })).toHaveCount(0);
  await expect(rail.locator('.flow-line')).toHaveCount(0);
  const area = rail.locator('.shell-rail-scroll');
  const stop = rail.getByRole('button', { name: 'Emergency stop', exact: true });
  // The foot's place within the Rail (the gallery page itself may scroll).
  const place = async () => (await stop.boundingBox())!.y - (await rail.boundingBox())!.y;
  const before = await place();
  // The parts do not fit: the area scrolls and fades its lower edge; the last part is reached by scrolling.
  await expect(area).toHaveAttribute('data-below', 'true');
  await expect(area).not.toHaveAttribute('data-above', 'true');
  const about = rail.getByRole('button', { name: 'About', exact: true });
  await about.scrollIntoViewIfNeeded();
  await expect(area).toHaveAttribute('data-above', 'true');
  await expect(about).toBeInViewport();
  // The foot has not moved.
  expect(await place()).toBe(before);
  // The area reaches past the Rail for the names, but takes no pointer there.
  const box = (await rail.boundingBox())!;
  const beside = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('.shell-rail-scroll') === null,
    { x: box.x + box.width + 20, y: box.y + box.height / 3 },
  );
  expect(beside).toBe(true);
});

test('the Peek keeps groups of actions apart', async ({ page }) => {
  await page.goto('/?page=peek-frame&size=m&view=all');
  const toolbar = page
    .getByRole('toolbar', { name: 'Actions' })
    .filter({ has: page.getByRole('button', { name: 'Export', exact: true }) });
  await expect(toolbar.locator('.shell-divider')).toHaveCount(1);
});

test.describe('widget grid', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?page=widget-grid&size=m&view=all');
    await grid(page).scrollIntoViewIfNeeded();
  });

  test('arrows move and Shift with the arrows resizes; an overlap is refused and reported nothing', async ({
    page,
  }) => {
    await item(page, 'Pressure').focus();
    await page.keyboard.press('ArrowDown');
    await expect(moves(page)).toHaveAttribute('data-moves', '0');
    await item(page, 'Events').focus();
    await page.keyboard.press('Shift+ArrowDown');
    await expect(moves(page)).toHaveAttribute('data-moves', '1');
    await page.keyboard.press('ArrowRight');
    await expect(moves(page)).toHaveAttribute('data-moves', '2');
    await expect(item(page, 'Events')).toHaveCSS('grid-column-start', '2');
  });

  test('a drag moves a widget in whole cells and reports once, when it ends', async ({ page }) => {
    const box = (await grid(page).boundingBox())!;
    const from = (await item(page, 'Events').boundingBox())!;
    const column = box.width / 12;
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x + 20 + column * 6, from.y + 20, { steps: 8 });
    await expect(moves(page)).toHaveAttribute('data-moves', '0');
    await page.mouse.up();
    await expect(moves(page)).toHaveAttribute('data-moves', '1');
    await expect(item(page, 'Events')).toHaveCSS('grid-column-start', '7');
    await expect(moves(page)).toHaveAttribute('data-selected', 'events');
  });

  test('the read-only grid takes no focus and no move', async ({ page }) => {
    const name = 'Screen, read only';
    await expect(item(page, 'Events', name)).not.toHaveAttribute('tabindex', /.*/);
    await expect(grid(page, name).locator('.ui-widget-resize')).toHaveCount(0);
    const from = (await item(page, 'Events', name).boundingBox())!;
    await page.mouse.move(from.x + 20, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(from.x + 300, from.y + 20, { steps: 6 });
    await page.mouse.up();
    await expect(moves(page, name)).toHaveAttribute('data-moves', '0');
  });

  test('a tile shows a scaled preview and its mark', async ({ page }) => {
    const tile = page.getByRole('region', { name: 'Test bench' });
    await expect(tile.locator('.stage-tile-preview .ui-widget-grid')).toHaveCount(1);
    await expect(tile.locator('.stage-tile-mark')).toHaveText('editable');
  });
});

test.describe('screen editing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?page=widget-grid&size=m&view=all');
    await grid(page, 'Screen, 16 to 9').scrollIntoViewIfNeeded();
  });

  test('the grid keeps the proportion and shows dots only at the cell corners', async ({
    page,
  }) => {
    const box = (await grid(page, 'Screen, 16 to 9').boundingBox())!;
    expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.05);
    // 12 columns and 7 rows: 13 by 8 corners.
    await expect(grid(page, 'Screen, 16 to 9').locator('.ui-widget-dots i')).toHaveCount(13 * 8);
  });

  test('a widget is dragged from the picker into a cell, or added with Enter', async ({ page }) => {
    const count = page.locator('.screen-edit-demo .widget-demo-state');
    await expect(count).toHaveAttribute('data-count', '1');
    const target = grid(page, 'Screen, 16 to 9');
    const area = (await target.boundingBox())!;
    await page.locator('.ui-widget-picker-row[data-widget="line"]').dragTo(target, {
      targetPosition: { x: area.width * 0.6, y: area.height * 0.5 },
    });
    await expect(count).toHaveAttribute('data-count', '2');
    await page.locator('.ui-widget-picker-row[data-widget="value"]').focus();
    await page.keyboard.press('Enter');
    await expect(count).toHaveAttribute('data-count', '3');
  });
});

// widgets on the px system.
test.describe('widgets on the px system', () => {
  const rows = { xs: 56, s: 72, m: 88, l: 96 } as const;
  for (const [size, row] of Object.entries(rows)) {
    test(`at size ${size} a row follows the size and a widget of one row holds its value`, async ({
      page,
    }) => {
      await page.goto(`/?page=widget-grid&size=${size}&view=all`);
      const widget = item(page, 'Pressure').locator('.ui-widget');
      await widget.scrollIntoViewIfNeeded();
      await expect(item(page, 'Pressure')).toHaveCSS('height', `${row}px`);
      const fit = await widget.evaluate((card) => {
        const body = card.querySelector('.ui-widget-body')!;
        const css = getComputedStyle(card);
        return {
          holds: body.scrollHeight <= body.clientHeight + 1,
          corner: css.borderTopLeftRadius,
          air: css.paddingTop,
        };
      });
      expect(fit.holds).toBe(true);
      expect(fit.corner).toBe(size === 'xs' || size === 's' ? '7px' : '11px');
      expect(fit.air).toBe(size === 'xs' || size === 's' ? '4px' : '8px');
    });
  }

  test('the grip is seen only under the pointer, on focus or on the chosen widget, which stands on the selected surface', async ({
    page,
  }) => {
    await page.goto('/?page=widget-grid&size=m&view=all');
    const pressure = item(page, 'Pressure');
    const grip = pressure.locator('.ui-widget-resize');
    await pressure.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(grip).toHaveCSS('opacity', '0');
    await expect(grip).toHaveCSS('width', '24px');
    await pressure.hover();
    await expect(grip).toHaveCSS('opacity', '1');
    await expect(grip.locator('svg')).toHaveCount(1);
    await expect(pressure.locator('.ui-widget')).toHaveCSS('box-shadow', /rgba/);
    await page.mouse.move(0, 0);
    await pressure.click({ position: { x: 20, y: 20 } });
    await page.mouse.move(0, 0);
    await expect(grip).toHaveCSS('opacity', '1');
    await expect(grip).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const card = await pressure
      .locator('.ui-widget')
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    const idle = await item(page, 'Note')
      .locator('.ui-widget')
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(card).not.toBe(idle);
  });

  test('the picker row is bare at rest, a surface under the pointer, and the widget is in the middle of its well', async ({
    page,
  }) => {
    await page.goto('/?page=widget-grid&size=m&view=all');
    const row = page.locator('.ui-widget-picker-row[data-widget="value"]');
    await row.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const preview = row.locator('.ui-widget-picker-preview');
    await expect(preview).toHaveCSS('height', '72px');
    await expect(preview).toHaveCSS('width', '108px');
    const gaps = await preview.evaluate((well) => {
      const small = well.querySelector('.ui-widget')!.getBoundingClientRect();
      const box = well.getBoundingClientRect();
      return [small.top - box.top, box.bottom - small.bottom];
    });
    expect(Math.abs(gaps[0]! - gaps[1]!)).toBeLessThan(1);
    await row.hover();
    await expect(row).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });
});

// data views for widgets.
test.describe('data views', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?page=widget-data&size=m&view=all');
  });

  test('the part under the pointer is inverted with its row and says its number', async ({
    page,
  }) => {
    const parts = page.getByRole('listbox', { name: 'Devices by kind' });
    await parts.scrollIntoViewIfNeeded();
    const centre = page.locator('.ui-wd-share .ui-wd-centre b');
    await expect(centre).toHaveText('46');
    await parts.getByRole('option', { name: /Sensors/ }).hover();
    await expect(centre).toHaveText('19');
    await expect(parts.getByRole('option', { name: /Sensors/ })).toHaveCSS(
      'background-color',
      'rgb(10, 13, 19)',
    );
    await expect(page.locator('.ui-wd-ring path[data-chosen]')).toHaveCSS(
      'fill',
      'rgb(10, 13, 19)',
    );
  });

  test('the heat grid differs by pattern as well as ink', async ({ page }) => {
    const levels = await page
      .locator('.ui-wd-scale i')
      .evaluateAll((cells) =>
        cells.map((cell) => getComputedStyle(cell).backgroundImage !== 'none'),
      );
    expect(levels).toEqual([false, true, true, false, false]);
    await expect(page.locator('.ui-wd-heat td').first().locator('.ui-visually-hidden')).toHaveText(
      /Mo 0:00, none/,
    );
  });

  test('under reduced motion the shapes go straight to new numbers, otherwise they move once', async ({
    page,
  }) => {
    await page.goto('/lab.html?show=widgets&size=m');
    await page
      .getByRole('group', { name: 'Widgets', exact: true })
      .getByRole('button', { name: /Part/ })
      .click();
    await page.getByRole('option', { name: 'Data views', exact: true }).click();
    const fill = page.locator('.ui-wd-fill');
    // Every value the arc is drawn with, counted from here on.
    await fill.evaluate((arc) => {
      const seen = new Set<string | null>([arc.getAttribute('stroke-dasharray')]);
      (window as unknown as { seen: Set<string | null> }).seen = seen;
      new MutationObserver(() => seen.add(arc.getAttribute('stroke-dasharray'))).observe(arc, {
        attributes: true,
      });
    });
    const drawn = () => page.evaluate(() => (window as unknown as { seen: Set<string> }).seen.size);
    await page.getByRole('button', { name: 'Change the data' }).click();
    await page.waitForTimeout(600);
    expect(await drawn()).toBe(2);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.getByRole('button', { name: 'Change the data' }).click();
    await page.waitForTimeout(600);
    expect(await drawn()).toBeGreaterThan(5);
  });
});

test('a drag that starts on a slider in a widget sets the value and does not move the widget (LUN-11.105)', async ({
  page,
}) => {
  await page.goto('/?page=slider&size=m&view=all');
  const area = grid(page, 'Screen with a slider');
  await area.scrollIntoViewIfNeeded();
  const widget = item(page, 'Level', 'Screen with a slider');
  const value = widget.locator('.ui-slider-thumb input');
  // Measure with the font in: it sets the track's width.
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const track = (await widget.locator('.ui-slider-track').boundingBox())!;
  const thumb = (await widget.locator('.ui-slider-thumb').boundingBox())!;
  const y = track.y + track.height / 2;
  // From the thumb, and then from the track beside it: the value follows and the widget stays where it is.
  await page.mouse.move(thumb.x + thumb.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.9, y, { steps: 6 });
  await page.mouse.up();
  await expect(value).toHaveValue(/^(8[6-9]|9[0-4])$/);
  await expect(widget).toHaveCSS('grid-column-start', '1');
  await page.mouse.move(track.x + track.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.2, y, { steps: 6 });
  await page.mouse.up();
  await expect(value).toHaveValue(/^(1[6-9]|2[0-4])$/);
  await expect(widget).toHaveCSS('grid-column-start', '1');
});
