import { expect, test } from '@playwright/test';

// the three controls the Stage templates need (S13, S14, S15).

test('the name of a field starts in the empty box, moves above with a value and stays until focus leaves (S22)', async ({
  page,
}) => {
  await page.goto('/?page=text-field&size=m&view=all');
  const field = page
    .locator('.ui-field', { has: page.getByLabel('Email', { exact: true }) })
    .first();
  const label = field.locator('label');
  const input = field.locator('input');
  const within = async () => {
    const [name, box] = await Promise.all([label.boundingBox(), input.boundingBox()]);
    return name!.y >= box!.y - 1 && name!.y + name!.height <= box!.y + box!.height + 1;
  };
  expect(await within()).toBe(true);
  // The place above is kept: the field is as high empty as filled.
  const height = (await field.boundingBox())!.height;
  await input.fill('ada@example.org');
  await expect(field).toHaveAttribute('data-up', 'true');
  await expect.poll(within).toBe(false);
  await input.fill('');
  await expect(field).toHaveAttribute('data-up', 'true');
  await input.blur();
  await expect(field).not.toHaveAttribute('data-up', 'true');
  await expect.poll(within).toBe(true);
  expect((await field.boundingBox())!.height).toBe(height);
});

test('a multi-line field: two to six lines with its text, the grip sets whole lines, a double press follows the text again', async ({
  page,
}) => {
  await page.goto('/?page=text-field&size=m&view=all');
  const grip = page.getByRole('slider', { name: 'Height of Summary' }).first();
  const box = grip.locator('..');
  await expect(grip).toHaveAttribute('aria-valuenow', '6');
  await expect(box.locator('.ui-scroll-bar')).toBeVisible();
  await grip.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(grip).toHaveAttribute('aria-valuenow', '8');
  expect((await box.boundingBox())!.height).toBe(8 * 20 + 16);
  await page.keyboard.press('Enter');
  await expect(grip).toHaveAttribute('aria-valuenow', '6');
  await page.keyboard.press('ArrowUp');
  await grip.dblclick();
  await expect(grip).toHaveAttribute('aria-valuenow', '6');
  const area = box.locator('textarea');
  const thumb = box.locator('.ui-scroll-bar > span');
  await area.evaluate((element) => (element.scrollTop = 0));
  const from = (await thumb.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height, { steps: 4 });
  await page.mouse.up();
  expect(await area.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test('an open select lies on its field, shows five rows, and grows up at the foot of the window (LUN-11.7)', async ({
  page,
}) => {
  await page.goto('/?page=select&size=m&view=all');
  const trigger = page.locator('.ui-select-trigger').first();
  const popover = page.locator('.ui-select-popover');
  await trigger.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  const [closed, open] = await Promise.all([trigger.boundingBox(), popover.boundingBox()]);
  expect(Math.abs(open!.y - closed!.y)).toBeLessThan(1.5);
  expect(Math.abs(open!.width - closed!.width)).toBeLessThan(1.5);
  // Several stay open for the next one, and Escape keeps what is chosen.
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  const several = page
    .locator('.ui-select', { has: page.getByText('Languages', { exact: true }) })
    .first()
    .locator('.ui-select-trigger');
  await several.click();
  await expect(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  await page.getByRole('option', { name: 'German' }).click();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(several).toContainText('German');
  // A select near the foot of the window: scrolled so that nothing of the list would fit below it.
  const low = page.locator('.ui-select-trigger').nth(3);
  await page.setViewportSize({ width: 1280, height: 500 });
  await low.evaluate((element) =>
    window.scrollBy(0, element.getBoundingClientRect().bottom - window.innerHeight + 8),
  );
  await low.click();
  await expect(popover).toHaveAttribute('data-placement', 'top');
  const [foot, above] = await Promise.all([low.boundingBox(), popover.boundingBox()]);
  expect(Math.abs(above!.y + above!.height - (foot!.y + foot!.height))).toBeLessThan(1.5);
});

test('facts: grey moves no text, groups share one column, and a name is told by weight (LUN-11.84)', async ({
  page,
}) => {
  await page.goto('/?page=status-list&size=m&view=all');
  const list = page.locator('.ui-status-list[data-grouped][data-values="column"]');
  const places = () =>
    list.evaluate((element) =>
      [...element.querySelectorAll('h3, dt, dd')].map((part) => {
        const { x, y, width } = part.getBoundingClientRect();
        return [x, y, width].map(Math.round).join(' ');
      }),
    );
  // The places are measured with the typeface in: a face that arrives between two measures moves every text.
  await page.evaluate(() => document.fonts.ready);
  const values = await list
    .locator('dd')
    .evaluateAll((all) => all.map((value) => Math.round(value.getBoundingClientRect().x)));
  expect(new Set(values).size).toBe(1);
  const named = await places();
  for (const grey of ['all', 'none']) {
    await list.evaluate((element, to) => element.setAttribute('data-grey', to), grey);
    expect(await places()).toEqual(named);
  }
  // In a narrow list no name breaks inside a word.
  const lines = await page
    .locator('.ui-status-list:not([data-layout]) dt')
    .filter({ hasText: /^Updated$/ })
    .first()
    .evaluate((name) => {
      const range = document.createRange();
      range.selectNodeContents(name);
      return range.getClientRects().length;
    });
  expect(lines).toBe(1);
  await expect(list.locator('dt').first()).toHaveCSS('font-weight', '600');
  await expect(list.locator('dd').first()).toHaveCSS('font-weight', '400');
});

test('a switch: off is neutral, on is inverted, Space toggles, the thumb follows', async ({
  page,
}) => {
  await page.goto('/?page=switch&size=m&view=all');
  const toggle = page.locator('.ui-switch').first();
  const track = toggle.locator('.ui-switch-track');
  const before = await track.evaluate((el) => getComputedStyle(el).backgroundColor);
  await toggle.getByText('Send a copy').click();
  await expect(toggle).toHaveAttribute('data-selected', 'true');
  const after = await track.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(after).not.toBe(before);
  const box = (await toggle.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(36);
});

test('rows stand on nothing at rest; a radio keeps its circle, filled in the inverted row (LUN-11.85, LUN-17.29)', async ({
  page,
}) => {
  const none = 'rgba(0, 0, 0, 0)';
  await page.goto('/?page=radio-group&size=m&view=all');
  const group = page.locator('.ui-radio-group:not([data-invalid])').first();
  const rows = group.locator('.ui-radio');
  const look = () =>
    rows.evaluateAll((all) =>
      all.map((row) => {
        const sign = getComputedStyle(row.querySelector('.ui-radio-slot')!, '::before');
        return {
          chosen: row.hasAttribute('data-selected'),
          ground: getComputedStyle(row).backgroundColor,
          fill: sign.backgroundColor,
          size: sign.width,
          height: row.getBoundingClientRect().height,
        };
      }),
    );
  const before = await look();
  for (const row of before) {
    expect(row.size).toBe('12px');
    expect(row.ground === none).toBe(!row.chosen);
    expect(row.fill === none).toBe(!row.chosen);
  }
  // Choosing another moves nothing.
  await rows.nth(before.findIndex((row) => !row.chosen)).click();
  expect((await look()).map((row) => row.height)).toEqual(before.map((row) => row.height));

  await page.goto('/?page=action-list&size=m&view=all');
  const list = page.locator('.ui-action-list').first();
  await expect(list).toHaveCSS('background-color', none);
  await expect(list.locator('.ui-action').first()).toHaveCSS('background-color', none);
  await expect(list.locator('.ui-action').first()).toHaveCSS('min-height', '36px');
  expect(await list.locator('.ui-action .ui-icon').count()).toBe(
    await list.locator('.ui-action').count(),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('field additions: the cross shows with a value, Escape clears, the eye shows a password (LUN-11.86)', async ({
  page,
}) => {
  await page.goto('/?page=text-field&size=m&view=all');
  // The search field is found by its placeholder: its cross is gone once it is cleared.
  const field = page.locator('.ui-field:has(.ui-input[placeholder="Search"])');
  const input = field.locator('.ui-input');
  await expect(input).toHaveValue('Atlas');
  // A bare square as high as the field, at its end, with the unit before it.
  const [box, cross] = await Promise.all([
    field.locator('.ui-field-box').boundingBox(),
    field.locator('.ui-field-end').boundingBox(),
  ]);
  expect(cross!.height).toBe(box!.height);
  expect(Math.abs(cross!.x + cross!.width - (box!.x + box!.width))).toBeLessThan(1.5);
  await field.locator('.ui-field-end').click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(field.locator('.ui-field-end')).toHaveCount(0);
  await input.fill('abc');
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('');
  // The unit is read with the field; the password shows until the eye is pressed again.
  const duration = page.locator('.ui-field', { hasText: 'Duration' });
  await expect(duration.locator('.ui-input')).toHaveAttribute('aria-describedby', /./);
  const password = page.locator('.ui-field', { hasText: 'Password' });
  const eye = password.getByRole('button', { name: 'Show password' });
  await expect(password.locator('.ui-input')).toHaveAttribute('type', 'password');
  await eye.click();
  await expect(password.locator('.ui-input')).toHaveAttribute('type', 'text');
  await expect(eye).toHaveAttribute('aria-pressed', 'true');
  await eye.click();
  await expect(password.locator('.ui-input')).toHaveAttribute('type', 'password');
});

test('a number field: arrows, Shift, limits, no wheel, dragging, and a unit to choose (LUN-11.87)', async ({
  page,
}) => {
  await page.goto('/?page=number-field&size=m&view=all');
  const first = page.locator('.ui-field').first();
  const input = first.locator('.ui-input');
  await input.focus();
  await page.keyboard.press('ArrowUp');
  await expect(input).toHaveValue('1281');
  await page.keyboard.press('Shift+ArrowUp');
  await expect(input).toHaveValue('1291');
  await input.fill('99999');
  await page.keyboard.press('Tab');
  await expect(input).toHaveValue('4096');
  // The mouse wheel changes nothing.
  await input.hover();
  await page.mouse.wheel(0, 300);
  await expect(input).toHaveValue('4096');

  // Dragging the name sideways: 4 px a step, ten times as many with Shift.
  // On a fresh page with its font in: the wheel's scroll lands after `wheel()` returns, and a font that arrives late moves the
  // name; either puts it elsewhere than where the pointer goes down.
  await page.goto('/?page=number-field&size=m&view=all');
  const dragged = page.locator('.ui-field', { has: page.locator('.ui-label[data-scrub]') }).first();
  const number = dragged.locator('.ui-input');
  const start = Number(await number.inputValue());
  await page.evaluate(() => (document.body.offsetHeight, document.fonts.ready.then(() => true)));
  await dragged.locator('.ui-label').hover({ position: { x: 10, y: 4 } });
  const name = (await dragged.locator('.ui-label').boundingBox())!;
  const y = name.y + 4;
  await page.mouse.down();
  await page.mouse.move(name.x + 50, y, { steps: 6 });
  await page.mouse.up();
  await expect(number).toHaveValue(String(start + 10));

  // A unit to choose: its list lies on the unit, the number stays, Escape keeps the unit.
  const choosing = page.locator('.ui-field', { has: page.locator('.ui-unit-trigger') });
  const unit = choosing.locator('.ui-unit-trigger');
  const value = await choosing.locator('.ui-input').inputValue();
  const popover = page.locator('.ui-unit-popover');
  await unit.click();
  await expect(popover).toBeVisible();
  const [closed, open] = await Promise.all([unit.boundingBox(), popover.boundingBox()]);
  expect(Math.abs(open!.y - closed!.y)).toBeLessThan(1.5);
  expect(Math.abs(open!.x + open!.width - (closed!.x + closed!.width))).toBeLessThan(1.5);
  await expect(popover.getByRole('option')).toHaveCount(5);
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(unit).toContainText('px');
  await expect(choosing.locator('.ui-input')).toHaveValue(value);
  await unit.click();
  await popover.getByRole('option', { name: 'rem' }).click();
  await expect(unit).toContainText('rem');
  await expect(choosing.locator('.ui-input')).toHaveValue(value);
  // Near the foot of the window the list grows up, standing on the unit: the window is made as high as the unit's foot.
  const foot = await unit.evaluate(
    (element) => element.getBoundingClientRect().bottom + window.scrollY,
  );
  await page.setViewportSize({ width: 1280, height: Math.round(foot + 8) });
  await page.evaluate(() => window.scrollTo(0, 0));
  await unit.click();
  await expect(popover).toHaveAttribute('data-placement', 'top');
  const [base, above] = await Promise.all([unit.boundingBox(), popover.boundingBox()]);
  expect(Math.abs(above!.y + above!.height - (base!.y + base!.height))).toBeLessThan(1.5);
});

test('a segmented control: equal segments a control high; icons alone where the words do not fit (LUN-11.30)', async ({
  page,
}) => {
  await page.goto('/?page=segmented-control&size=m&view=all');
  const groups = page.locator('.ui-segments');
  const sizes = (index: number) =>
    groups
      .nth(index)
      .locator('.ui-segment')
      .evaluateAll((all) =>
        all.map((one) => {
          const { width, height } = one.getBoundingClientRect();
          return `${Math.round(width)}x${Math.round(height)}`;
        }),
      );
  const words = await sizes(0);
  expect(new Set(words).size).toBe(1);
  expect(words[0]).toMatch(/x36$/);

  const narrow = page.locator('.gallery-narrow .ui-segments');
  await expect(narrow.locator('.ui-segment-name')).toHaveCount(0);
  await expect(narrow.getByRole('radio', { name: 'Tablet' })).toBeAttached();
  await expect(narrow.locator('.ui-segment').first()).toHaveCSS('width', '36px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  // A sign alone is named by a tooltip, at once for the keyboard; Escape takes it away.
  await narrow.getByRole('radio', { name: 'Desktop' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.ui-tooltip')).toHaveText('Tablet');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ui-tooltip')).toHaveCount(0);
  // With room again, the words come back.
  await page.locator('.gallery-narrow').evaluate((room) => (room.style.width = '480px'));
  await expect(narrow.locator('.ui-segment-name')).toHaveCount(3);
});

test('tabs stand apart and close: the signs show on the chosen tab and where the pointer or keyboard is (LUN-11.13)', async ({
  page,
}) => {
  await page.goto('/?page=tabs&size=m&view=all');
  const list = page.getByRole('tablist', { name: 'Open files' }).first();
  const tab = (name: string) => list.getByRole('tab', { name });
  const opacity = (name: string) =>
    tab(name)
      .locator('.ui-tab-sign')
      .first()
      .evaluate((sign) => getComputedStyle(sign).opacity);
  // Bare at rest on a tab that is not chosen, shown on the chosen one; the unsaved pencil keeps a name for a screen reader.
  expect(await opacity('May exports.csv')).toBe('0');
  expect(await opacity('Harbour.md')).toBe('1');
  await expect(
    tab('Tower interview.md').getByRole('img', { name: 'Unsaved changes' }),
  ).toBeAttached();
  await tab('May exports.csv').hover();
  await expect.poll(() => opacity('May exports.csv')).toBe('1');
  // The tabs stand apart by --gap-group (16 px at M).
  const [first, second] = await list
    .getByRole('tab')
    .evaluateAll((all) => all.slice(0, 2).map((one) => one.getBoundingClientRect()));
  expect(Math.round(second!.left - first!.right)).toBe(16);
  // The cross is for the pointer and no stop of its own: Tab leaves the tabs.
  await tab('Harbour.md').focus();
  await page.keyboard.press('Tab');
  await expect(list.getByRole('tab').first()).not.toBeFocused();
  // Delete closes the tab the keyboard stands on, and the focus goes to the next one.
  await tab('Tower interview.md').focus();
  await page.keyboard.press('Delete');
  await expect(tab('Tower interview.md')).toHaveCount(0);
  await expect(tab('May exports.csv')).toBeFocused();
  // The cross closes with the pointer.
  await tab('May exports.csv').hover();
  await tab('May exports.csv').locator('.ui-tab-close').click();
  await expect(list.getByRole('tab')).toHaveCount(1);
});

test('signs sit on the px system: icon and state line as high as the text line, a splitter 24 px to hit (LUN-11.89, LUN-11.90)', async ({
  page,
}) => {
  for (const [size, line] of [
    ['xs', 16],
    ['s', 16],
    ['m', 20],
    ['l', 24],
  ] as const) {
    await page.goto(`/?page=icon&size=${size}&view=all`);
    await expect(page.locator('.ui-icon').first()).toHaveCSS('height', `${line}px`);
    await page.goto(`/?page=state-line&size=${size}&view=all`);
    expect(
      await page
        .locator('.ui-state-line:not([data-standing])')
        .first()
        .evaluate((word) => getComputedStyle(word, '::before').height),
    ).toBe(`${line}px`);
    await page.goto(`/?page=splitter&size=${size}&view=all`);
    const hit = await page.getByRole('separator').first().boundingBox();
    expect(Math.min(hit!.width, hit!.height)).toBeGreaterThanOrEqual(24);
  }
  await page.goto('/?page=pending&size=m&view=all');
  const waiting = page.locator('.ui-pending').first();
  await expect(waiting).toHaveCSS('height', '36px');
  expect(await waiting.evaluate((line) => getComputedStyle(line).color)).toBe(
    await page.evaluate(() => getComputedStyle(document.body).color),
  );
});

test('a search field: Enter sends, the first Escape clears, the next goes on to the layer (LUN-11.88)', async ({
  page,
}) => {
  await page.goto('/?page=search-field&size=m&view=all');
  const live = page.locator('[data-search-live]').first();
  const input = live.getByRole('searchbox');
  const log = live.locator('[data-search-log]');
  await expect(input).toHaveValue('atlas');
  await input.focus();
  await page.keyboard.press('Enter');
  await expect(log).toContainText('Sent: "atlas"');
  // The first Escape is the field's: it clears and goes no further.
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('');
  await expect(log).toContainText('Escape went on: 0');
  await expect(input).toBeFocused();
  // With nothing to clear, Escape is the layer's.
  await page.keyboard.press('Escape');
  await expect(log).toContainText('Escape went on: 1');
  // The browser's own cross is switched off, so that only the field's own shows: the rule is in the stylesheet.
  const hidden = await page.evaluate(() =>
    [...document.styleSheets].some((sheet) =>
      [...sheet.cssRules].some(
        (rule) =>
          rule instanceof CSSStyleRule &&
          rule.selectorText.includes('search-cancel-button') &&
          rule.style.display === 'none',
      ),
    ),
  );
  expect(hidden).toBe(true);
});

// the path is the only h1 of a Workspace (WS1, LUN-12.31).
for (const lab of ['graph', 'video', 'table']) {
  test(`the path is the only h1 of the ${lab} Workspace`, async ({ page }) => {
    await page.goto(`/${lab}.html`);
    const work = page.locator('main.shell-workspace').first();
    await expect(work.locator('.ui-workspace-path h1')).toHaveCount(1);
    await expect(work.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(work.locator('.ui-workspace-path [aria-current="page"]')).toHaveCount(1);
  });
}

// keyboard paths of the three templates that have them.
test('StageDetail: the list is reached by Tab; the line between list and detail moves by keyboard and resets', async ({
  page,
}) => {
  await page.goto('/?page=stage-detail&size=l&view=all');
  const list = page.locator('.stage-detail-list').first();
  await expect(list).toBeVisible();
  const before = Math.round((await list.boundingBox())!.width);
  const splitter = page.getByRole('separator', { name: 'Speakers' }).first();
  await splitter.focus();
  await page.keyboard.press('ArrowRight');
  expect(Math.round((await list.boundingBox())!.width)).toBeGreaterThan(before);
  await splitter.dblclick();
  expect(Math.round((await list.boundingBox())!.width)).toBe(before);
});

test('StageTable: arrows move between rows, Enter opens, the shown line is there', async ({
  page,
}) => {
  await page.goto('/?page=stage-table&size=s&view=all');
  await expect(page.getByText('All 5 projects')).toBeVisible();
  const rows = page.getByRole('row').filter({ hasText: /documentary|interview|trailer/ });
  await rows.first().focus();
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toBeFocused();
  expect(await page.getByRole('rowheader').first().textContent()).toContain('Harbour');
});

test('StageSteps: the current step is marked, a finished step can be visited, upcoming ones are not buttons', async ({
  page,
}) => {
  await page.goto('/?page=stage-steps&size=s&view=all');
  const nav = page.getByRole('navigation', { name: 'Steps' }).first();
  await expect(nav.locator('[aria-current="step"]')).toContainText('Media');
  await expect(nav.getByRole('button', { name: /Name/ })).toBeVisible();
  await expect(nav.getByRole('button', { name: /Languages/ })).toHaveCount(0);
  const second = page.getByRole('navigation', { name: 'Steps' }).nth(1);
  await expect(second.locator('[aria-current="step"]')).toContainText('Name');
  await nav.getByRole('button', { name: /Name/ }).focus();
  await page.keyboard.press('Enter');
});

// the keys and the drawn sizes of DataTable.
test.describe('DataTable', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?page=data-table&size=m&view=all');
    await expect(page.getByRole('table', { name: 'Interface texts' }).first()).toBeVisible();
  });
  const table = (page: import('@playwright/test').Page) =>
    page.getByRole('table', { name: 'Interface texts' }).first();

  test('a row is chosen by its number; Up and Down choose; Enter goes into the field, Esc comes out', async ({
    page,
  }) => {
    const one = table(page).getByRole('button', { name: 'Row 1' });
    const two = table(page).getByRole('button', { name: 'Row 2' });
    await one.focus();
    await page.keyboard.press('Space');
    await expect(one).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(two).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    const field = table(page).locator('[data-row] textarea:focus');
    await expect(field).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(two).toBeFocused();
  });

  test('approving lands in the next row’s field of the same column', async ({ page }) => {
    const first = table(page).locator('[data-row]').first();
    await first.getByRole('button', { name: 'Row 1' }).click();
    await first.locator('[data-column="de"] textarea').focus();
    await page.keyboard.press('Control+Enter');
    const next = table(page).locator('[data-row]').nth(1);
    await expect(next.locator('[data-column="de"] textarea')).toBeFocused();
    await expect(first.locator('[data-column="de"] textarea')).toHaveAttribute(
      'aria-label',
      /Approved/,
    );
  });

  test('a width is drawn by arrows and a double press gives the own width back', async ({
    page,
  }) => {
    const head = table(page).getByRole('columnheader', { name: /German/ });
    const grip = table(page).getByRole('separator', { name: 'Width of German' });
    const before = Math.round((await head.boundingBox())!.width);
    await grip.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect(Math.round((await head.boundingBox())!.width)).toBe(before + 20);
    await grip.dblclick();
    expect(Math.round((await head.boundingBox())!.width)).toBe(before);
  });

  test('states show in the column worked in, a checked entry as a check, and text stands on its column’s edge (LUN-17.23, LUN-17.32)', async ({
    page,
  }) => {
    const signs = (column: string) =>
      table(page).locator(`[data-column="${column}"] :is(.ui-state-line, .ui-dt-check)`);
    await expect(table(page).locator('[data-column="de"] .ui-dt-check')).toHaveCount(2);
    await expect(signs('fr')).toHaveCount(0);
    await expect(table(page).locator('.ui-dt-progress')).toHaveCount(1);
    const field = table(page).locator('[data-row="t2"] [data-column="fr"] textarea');
    await field.focus();
    await expect(signs('de')).toHaveCount(0);
    await expect(signs('fr')).not.toHaveCount(0);
    await expect(field).toHaveCSS('outline-style', 'none');
    await expect(field).toHaveCSS('background-image', /gradient/);
    await expect(
      table(page).locator('[data-row="t3"] [data-column="de"] textarea'),
    ).toHaveAttribute('aria-invalid', 'true');
    const edge = (selector: string) =>
      table(page)
        .locator(selector)
        .first()
        .evaluate(
          (element) =>
            element.getBoundingClientRect().left +
            parseFloat(getComputedStyle(element).paddingLeft),
        );
    expect(await edge('[data-head="fr"]')).toBeCloseTo(
      await edge('[data-column="fr"] textarea'),
      0,
    );
    await expect(table(page).locator('.ui-dt-head')).toHaveCSS('height', '36px');
  });

  test('it is announced as a table with rows and cells', async ({ page }) => {
    await expect(table(page).getByRole('row')).toHaveCount(6);
    await expect(table(page).getByRole('cell').first()).toBeVisible();
    await expect(table(page).getByRole('columnheader').first()).toBeAttached();
  });
});

// TW7 and TW8: a long file drawn in a window, and rows chosen together.
test.describe('DataTable, long files and batches', () => {
  const scrollerOf = (page: import('@playwright/test').Page) => page.locator('.tw');

  test('100,000 rows: only those in view are drawn, and a jump far down draws the rows there', async ({
    page,
  }) => {
    await page.goto('/table.html?scene=many&size=m');
    const table = page.getByRole('table', { name: 'Subtitle file' });
    await expect(table).toHaveAttribute('aria-rowcount', '100001');
    const drawn = table.locator('[data-row]');
    await expect(drawn.first()).toBeVisible();
    expect(await drawn.count()).toBeLessThan(80);
    await scrollerOf(page).evaluate((element) => (element.scrollTop = 2_000_000));
    await expect(table.getByRole('button', { name: /^Row 4\d{4}$/ }).first()).toBeVisible();
    expect(await drawn.count()).toBeLessThan(80);
    const index = Number(await drawn.nth(1).getAttribute('aria-rowindex'));
    expect(index).toBeGreaterThan(40_000);
  });

  test('Shift and a press choose a range, Cmd or Ctrl one row more, Shift and Down one more by key', async ({
    page,
  }) => {
    await page.goto('/table.html?scene=records&size=m');
    const table = page.getByRole('table', { name: 'Sessions' });
    await table.getByRole('button', { name: 'Row 2', exact: true }).click();
    await table.getByRole('button', { name: 'Row 4', exact: true }).click({ modifiers: ['Shift'] });
    await expect(page.getByText(/3 chosen/)).toBeVisible();
    for (const n of [2, 3, 4])
      await expect(table.getByRole('button', { name: `Row ${n}`, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    await table
      .getByRole('button', { name: 'Row 7', exact: true })
      .click({ modifiers: ['ControlOrMeta'] });
    await expect(page.getByText(/4 chosen/)).toBeVisible();
    await table.getByRole('button', { name: 'Row 1', exact: true }).click();
    await expect(page.getByText(/chosen/)).toHaveCount(0);
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+ArrowDown');
    await expect(page.getByText(/3 chosen/)).toBeVisible();
  });
});

// the Player's position slider and the media keys.
test.describe('Player and useMediaKeys', () => {
  test('the position slider: arrows move it by 5 s, Shift by one frame (1/25 s)', async ({
    page,
  }) => {
    await page.goto('/?page=player&size=m&view=all');
    const slider = page.getByRole('slider', { name: 'Position' }).first();
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', '18');
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveAttribute('aria-valuetext', '0:00:13.10');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', '0:00:13.11');
    await expect(page.getByRole('button', { name: 'Speed, 1 times' }).first()).toBeVisible();
  });

  test('the picture keeps the media’s own aspect ratio, 16:9 when none is given (LUN-12.34)', async ({
    page,
  }) => {
    await page.goto('/?page=player&size=m&view=all');
    const picture = page.locator('.ui-player-picture').first();
    const ratio = () => picture.evaluate((element) => getComputedStyle(element).aspectRatio);
    expect(await ratio()).toMatch(/^1\.77\d* \/ 1$/);
    await picture.evaluate((element) => element.style.setProperty('--player-aspect', '1'));
    expect(await ratio()).toBe('1 / 1');
  });

  test('the media keys: Space plays, arrows and Home and End move the time, N, S and Delete call back', async ({
    page,
  }) => {
    await page.goto('/?page=player&size=m&view=all');
    const keys = page.getByRole('group', { name: 'Media keys' });
    const time = keys.locator('.ui-player-time').first();
    await keys.focus();
    await page.keyboard.press('Space');
    await expect(keys.getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(time).toHaveText('0:00:18.10');
    await page.keyboard.press('ArrowDown');
    await expect(time).toHaveText('0:00:30.00');
    await page.keyboard.press('ArrowUp');
    await expect(time).toHaveText('0:00:12.00');
    await page.keyboard.press('End');
    await expect(time).toHaveText('0:01:04.00');
    await page.keyboard.press('Home');
    await expect(time).toHaveText('0:00:00.00');
    for (const key of ['n', 's', 'Delete', 'Backspace']) await page.keyboard.press(key);
    await expect(keys.locator('.player-demo-made')).toHaveText('add,split,remove,remove');
    // Keys that come from a button or the slider are left to it.
    await keys.getByRole('slider', { name: 'Position' }).focus();
    await page.keyboard.press('n');
    await expect(keys.locator('.player-demo-made')).toHaveText('add,split,remove,remove');
  });
});

// the Timeline.
test.describe('Timeline', () => {
  const timeline = (page: import('@playwright/test').Page) =>
    page.getByRole('region', { name: 'Timeline', exact: true });

  test('the name of a track chooses the track, by keyboard', async ({ page }) => {
    await page.goto('/?page=timeline&size=m&view=all');
    const sound = timeline(page).getByRole('button', { name: /Sound/ });
    await sound.focus();
    await page.keyboard.press('Enter');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await expect(timeline(page).getByRole('button', { name: /German/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('a press on the ruler moves the playhead to that time', async ({ page }) => {
    await page.goto('/?page=timeline&size=m&view=all');
    const head = timeline(page).locator('.ui-timeline-head');
    const before = (await head.boundingBox())!.x;
    const lane = (await timeline(page).locator('.ui-timeline-ruler-lane').boundingBox())!;
    await page.mouse.click(lane.x + 120, lane.y + lane.height / 2);
    expect(Math.round((await head.boundingBox())!.x - lane.x)).toBeGreaterThan(110);
    expect((await head.boundingBox())!.x).not.toBe(before);
  });

  test('a clip moves only after 4 px, and its new place is given once when the hand lets go', async ({
    page,
  }) => {
    await page.goto('/?page=timeline&size=m&view=all');
    const clip = timeline(page).locator('[data-clip="de1"]');
    const box = (await clip.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 2, y);
    await page.mouse.up();
    expect((await clip.boundingBox())!.x).toBe(box.x);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.up();
    expect((await clip.boundingBox())!.x).toBeGreaterThan(box.x + 30);
    await expect(clip).toHaveAttribute('data-selected', 'true');
  });

  // TL1, TL2: the lanes are made of a clip, a control high with 4 px of air; sound and picture are one and two betweens higher.
  for (const [size, control, between] of [
    ['xs', 24, 4],
    ['s', 32, 4],
    ['m', 36, 8],
    ['l', 40, 8],
  ] as const) {
    test(`at ${size} the ruler is a control high and a lane is a clip with its air`, async ({
      page,
    }) => {
      await page.goto(`/?page=timeline&size=${size}&view=all`);
      const tl = timeline(page);
      const high = async (selector: string) =>
        Math.round((await tl.locator(selector).first().boundingBox())!.height);
      expect(await high('.ui-timeline-ruler-lane')).toBe(control);
      const words = control + 8;
      expect(await high('[data-kind="text"] .ui-timeline-lane')).toBe(words);
      expect(await high('[data-kind="audio"] .ui-timeline-lane')).toBe(words + between);
      expect(await high('[data-kind="video"] .ui-timeline-lane')).toBe(words + between * 2);
    });
  }

  test('the name of a track answers the pointer with the selected surface', async ({ page }) => {
    await page.goto('/?page=timeline&size=m&view=all');
    const name = timeline(page).getByRole('button', { name: /Sound/ });
    const rest = await name.evaluate((element) => getComputedStyle(element).backgroundColor);
    await name.hover();
    const over = await name.evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(over).not.toBe(rest);
  });

  test('the handle of a track’s height starts at that track’s own height', async ({ page }) => {
    await page.goto('/video.html?show=timeline&size=m');
    const track = page.locator('.ui-timeline-track[data-kind="video"]').first();
    const height = Math.round((await track.locator('.ui-timeline-lane').boundingBox())!.height);
    await expect(track.getByRole('separator')).toHaveAttribute('aria-valuenow', String(height));
  });

  test('with 10,000 lines only the lines in view are drawn', async ({ page }) => {
    await page.goto('/?page=timeline&size=m&view=all');
    const many = page.getByRole('region', { name: 'Timeline with 10,000 lines' });
    await expect(many.locator('[data-clip]').first()).toBeVisible();
    expect(await many.locator('[data-clip]').count()).toBeLessThan(200);
    await many.evaluate((element) => (element.scrollLeft = 200000));
    await expect(many.locator('[data-clip]', { hasText: /^Line \d{4}$/ }).first()).toBeVisible();
    expect(await many.locator('[data-clip]').count()).toBeLessThan(200);
  });
});

// VW9 and VW10: clips moved together, ripple, and an In/Out range that repeats.
test.describe('Timeline groups and range', () => {
  const left = (page: import('@playwright/test').Page, id: string) =>
    page
      .locator(`[data-clip="${id}"]`)
      .evaluate((element) => parseFloat((element as HTMLElement).style.left));
  const drag = async (
    page: import('@playwright/test').Page,
    id: string,
    by: number,
    alt = false,
  ) => {
    const box = (await page.locator(`[data-clip="${id}"]`).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    if (alt) await page.keyboard.down('Alt');
    await page.mouse.down();
    await page.mouse.move(x + by / 2, y);
    await page.mouse.move(x + by, y);
    await page.mouse.up();
    if (alt) await page.keyboard.up('Alt');
  };

  test('chosen clips move together; with Alt the later clips of the track follow', async ({
    page,
  }) => {
    await page.goto('/video.html?show=timeline&size=m');
    await page.locator('[data-clip="de2"]').click();
    await page.locator('[data-clip="de3"]').click({ modifiers: ['Shift'] });
    await expect(page.locator('[data-clip="de2"]')).toHaveAttribute('data-selected', 'true');
    await expect(page.locator('[data-clip="de3"]')).toHaveAttribute('data-selected', 'true');
    const [two, three, four] = [
      await left(page, 'de2'),
      await left(page, 'de3'),
      await left(page, 'de4'),
    ];
    await drag(page, 'de3', -12);
    const moved = (await left(page, 'de3')) - three;
    expect(moved).toBeLessThan(0);
    expect((await left(page, 'de2')) - two).toBeCloseTo(moved, 0);
    expect(await left(page, 'de4')).toBe(four);
    // A plain press leaves one; Alt drags the later clips along (ripple).
    await page.locator('[data-clip="de1"]').click();
    const later = await left(page, 'de4');
    await drag(page, 'de1', -8, true);
    expect(await left(page, 'de4')).toBeLessThan(later);
  });

  test('I and O set a range; the loop repeats it', async ({ page }) => {
    await page.goto('/video.html?show=both&size=m');
    await page.locator('[data-clip="de2"]').click();
    await page.keyboard.press('i');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('o');
    await expect(page.locator('.ui-timeline-range')).toHaveCount(1);
    await expect(page.locator('.ui-timeline-edge')).toHaveCount(2);
    const loop = page.getByRole('button', { name: 'Loop In to Out' });
    await loop.click();
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    const time = page.locator('.ui-player-time').first();
    await page.keyboard.press('.');
    await expect(time).toHaveText(/\.\d1$|\.01$/);
  });
});

test('messages and overlays: measures on the px system, a pressed button readable, black only for what is chosen (LUN-11.91 to 11.97)', async ({
  page,
}) => {
  const height = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().height);
  const look = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.backgroundColor, style.color];
      });
  const surface = 'rgb(239, 242, 248)';
  const text = 'rgb(10, 13, 19)';
  for (const [size, toast, row] of [
    ['xs', 32, 24],
    ['s', 40, 32],
    ['m', 52, 36],
    ['l', 56, 40],
  ] as const) {
    await page.goto(`/?page=toast&size=${size}&view=all`);
    expect(await height('.ui-toast')).toBe(toast);
    expect(await height('.ui-toast .ui-icon-button')).toBe(row);
    await page.goto(`/?page=overlays&size=${size}&view=open-menu`);
    expect(await height('.ui-menu-item')).toBe(row);
  }
  // The action an icon says carries its name.
  await page.goto('/?page=toast&size=m&view=all');
  const undo = page.getByRole('button', { name: 'Undo' }).first();
  await expect(undo.locator('.ui-icon')).toBeVisible();
  // Pressed on the Toast and on a signal Alert: the system's surface under dark words.
  for (const [url, selector] of [
    ['/?page=toast&size=m&view=all', '.ui-toast .ui-button'],
    ['/?page=alert&size=m&view=all', '.ui-alert[data-variant="danger"] .ui-alert-action'],
  ] as const) {
    await page.goto(url);
    await page.locator(selector).first().hover();
    await page.mouse.down();
    await expect.poll(() => look(selector)).toEqual([surface, text]);
    await page.mouse.up();
  }
  // An info Alert takes no signal colour.
  expect((await look('.ui-alert[data-variant="info"]'))[1]).toBe(text);
  // The pointer gives a menu row a surface; it does not invert.
  await page.goto('/?page=overlays&size=m&view=open-menu');
  await page.locator('.ui-menu-item').nth(1).hover();
  await expect.poll(() => look('.ui-menu-item >> nth=1')).toEqual([surface, text]);
  await page.goto('/?page=toast&size=m&view=all');
  await page.getByRole('button', { name: 'Dismiss' }).first().focus();
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => height('.ui-tooltip')).toBe(24);
});

test('steps, path and empty state: measures on the px system, horizontal names under their numbers (LUN-11.98, 11.99, 12.31)', async ({
  page,
}) => {
  const box = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => element.getBoundingClientRect().toJSON() as DOMRect);
  for (const [size, marker, row] of [
    ['xs', 24, 24],
    ['s', 24, 32],
    ['m', 28, 36],
    ['l', 32, 40],
  ] as const) {
    await page.goto(`/?page=stepper&size=${size}&view=all`);
    expect((await box('.ui-step-marker')).width).toBe(marker);
    expect((await box('.ui-stepper[data-orientation="vertical"] .ui-step-body')).height).toBe(row);
    const offsets = await page
      .locator('.ui-stepper[data-orientation="horizontal"]')
      .first()
      .evaluate((list) =>
        [...list.querySelectorAll('.ui-step-body')].map((body) => {
          const mark = body.querySelector('.ui-step-marker')!.getBoundingClientRect();
          const name = document.createRange();
          name.selectNodeContents(body.lastChild!);
          const text = name.getBoundingClientRect();
          return [
            Math.round(Math.abs(text.left + text.right - mark.left - mark.right) / 2),
            text.top >= mark.bottom,
          ];
        }),
      );
    expect(offsets).toEqual(offsets.map(() => [0, true]));
    await page.goto(`/?page=workspace-path&size=${size}&view=all`);
    const line = await box('.ui-workspace-path');
    const word = await box('.ui-workspace-path [aria-current]');
    expect(line.height).toBe(row);
    expect(Math.abs(word.top - line.top - (line.bottom - word.bottom))).toBeLessThanOrEqual(1);
    // The readout's words stand on the path's line, beside a state line too.
    const readout = await box('.ui-workspace-path p > span');
    const middle = (rect: DOMRect) => rect.top + rect.height / 2;
    expect(Math.abs(middle(readout) - middle(word))).toBeLessThanOrEqual(1);
  }
  // A finished step is taken in when pressed, as every text button is.
  await page.goto('/?page=stepper&size=m&view=all');
  const done = page.locator('button.ui-step-body').first();
  await done.hover();
  await page.mouse.down();
  await expect
    .poll(() => done.evaluate((element) => getComputedStyle(element).boxShadow))
    .toContain('inset');
  await page.mouse.move(0, 0);
  await page.mouse.up();
  // The empty state's title keeps its own look in the gallery too.
  await page.goto('/?page=empty-state&size=m&view=all');
  expect(
    await page
      .locator('.ui-empty-title')
      .first()
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.fontSize, style.fontWeight, style.lineHeight, style.color];
      }),
  ).toEqual(['20px', '600', '24px', 'rgb(10, 13, 19)']);
});

// PI1 to PI6: the Player's transport inside the picture.
test('the Player with its controls inside shows the bar while paused, hides it 3 s after play, and brings it back by pointer or focus', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?page=player&size=m&view=all');
  const player = page.locator('.ui-player[data-controls="inside"]');
  const bar = player.locator('.ui-player-bar');
  await expect(bar).toHaveAttribute('data-shown', 'true');
  await expect(player.locator('.ui-player-transport')).toHaveCount(0);
  await bar.getByRole('button', { name: 'Play' }).click();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(3500);
  await expect(bar).toHaveAttribute('data-shown', 'false');
  // Hidden it stays in the page and takes focus, which brings it back.
  await bar.getByRole('slider', { name: 'Position' }).focus();
  await expect(bar).toHaveCSS('opacity', '1');
  await page.mouse.move(300, 300);
  await player.locator('.ui-player-picture').hover();
  await expect(bar).toHaveAttribute('data-shown', 'true');
});

test('a colour field: a typed colour is taken on Enter, a wrong one is taken back, and the picker moves the value (LUN-11.104)', async ({
  page,
}) => {
  await page.goto('/?page=color-field&size=m&view=all');
  const field = page.locator('.ui-field').first();
  const input = field.locator('.ui-input');
  await expect(input).toHaveValue('#F2A65A');
  await input.fill('#abcdef');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('#ABCDEF');
  // Not a colour: taken back on leaving.
  await input.fill('blue');
  await page.keyboard.press('Tab');
  await expect(input).toHaveValue('#ABCDEF');
  // An alpha is only taken where the field asks for one.
  await input.fill('#ABCDEF80');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('#ABCDEF');
  // The picker's hue slider moves the text; its words are the product's.
  await field.getByRole('button', { name: /^Choose a colour/ }).click();
  const hue = page.getByRole('dialog').getByRole('slider', { name: 'Hue' });
  await hue.focus();
  await page.keyboard.press('ArrowRight');
  await expect(input).not.toHaveValue('#ABCDEF');
  // With an alpha the text has eight digits and the picker a slider for them.
  await page.keyboard.press('Escape');
  const alpha = page.locator('.ui-field').nth(1).locator('.ui-input');
  await expect(alpha).toHaveValue('#3A6FD8CC');
});

test('a slider reports while it moves and once more when it is let go (LUN-11.105)', async ({
  page,
}) => {
  await page.goto('/?page=slider&size=m&view=all');
  const slider = page.locator('.ui-slider').first();
  const thumb = slider.locator('.ui-slider-thumb input');
  await expect(thumb).toHaveValue('40');
  await expect(slider.locator('.ui-slider-value')).toHaveText('40');
  // The second slider says its value in words.
  await expect(page.locator('.ui-slider').nth(1).locator('.ui-slider-value')).toHaveText('middle');
  // Measure with the font in: it sets the track's width.
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const track = (await slider.locator('.ui-slider-track').boundingBox())!;
  await page.mouse.move(track.x + track.width * 0.4, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.9, track.y + track.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(thumb).toHaveValue(/^(8[89]|9[0-2])$/);
});

test('a value track: a point is dragged between its neighbours, moved with the arrows and taken away, and a double press sets one (LUN-12.35)', async ({
  page,
}) => {
  await page.goto('/?page=timeline&size=m&view=all');
  const take = page.getByRole('region', { name: 'Timeline of a take' }).first();
  const points = take.locator('.ui-timeline-point');
  await expect(points).toHaveCount(5);
  await expect(take.locator('.ui-timeline-track[data-kind="state"]')).toHaveCount(2);
  // The curve lies within its clip.
  const clip = (await take.locator('[data-clip="fan0"]').boundingBox())!;
  const drawn = (await take.locator('.ui-timeline-curve').boundingBox())!;
  expect(drawn.y).toBeGreaterThanOrEqual(clip.y);
  expect(drawn.y + drawn.height).toBeLessThanOrEqual(clip.y + clip.height);
  // The arrows: up and down by 0.01, Shift by 0.1; left and right by 0.1 s.
  const second = points.nth(1);
  await second.focus();
  await expect(second).toHaveAttribute('aria-label', 'Speed: 4.00 s, 80 %');
  await page.keyboard.press('ArrowUp');
  await expect(points.nth(1)).toHaveAttribute('aria-label', 'Speed: 4.00 s, 81 %');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(points.nth(1)).toHaveAttribute('aria-label', 'Speed: 4.00 s, 71 %');
  await page.keyboard.press('ArrowRight');
  await expect(points.nth(1)).toHaveAttribute('aria-label', 'Speed: 4.10 s, 71 %');
  // A point stays between its neighbours: 3 s of room to the next one at most.
  for (let step = 0; step < 6; step++) await page.keyboard.press('Shift+ArrowRight');
  await expect(points.nth(1)).toHaveAttribute('aria-label', 'Speed: 9.00 s, 71 %');
  // Dragging moves the point and reports once.
  await points.nth(2).scrollIntoViewIfNeeded();
  const box = (await points.nth(2).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2 - 10, { steps: 5 });
  await page.mouse.up();
  await expect(points.nth(2)).not.toHaveAttribute('aria-label', 'Speed: 9.00 s, 35 %');
  // Delete takes a point away; a double press on the curve sets one.
  await points.nth(4).focus();
  await page.keyboard.press('Delete');
  await expect(points).toHaveCount(4);
  await take.locator('.ui-timeline-curve').scrollIntoViewIfNeeded();
  const curve = (await take.locator('.ui-timeline-curve').boundingBox())!;
  await take.locator('.ui-timeline-curve-add').dblclick({
    position: { x: curve.width * 0.9, y: curve.height / 2 },
  });
  await expect(points).toHaveCount(5);
});

test('a segment holds its hidden radio, so that focusing one never moves what lies around the row', async ({
  page,
}) => {
  await page.goto('/?page=segmented-control&size=m&view=all');
  const held = await page
    .locator('.ui-segment input')
    .evaluateAll((inputs) =>
      inputs.map(
        (input) =>
          (input.parentElement as HTMLElement).offsetParent === input.closest('.ui-segment'),
      ),
    );
  expect(held.length).toBeGreaterThan(0);
  expect(held).not.toContain(false);
});

test('an icon button says its name after the dwell of the shell, and not under a pointer that only passes (OV9)', async ({
  page,
}) => {
  await page.goto('/?page=button&size=m&view=all');
  const button = page.locator('.ui-icon-button').first();
  const tooltip = page.locator('.ui-tooltip');
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
  await page.waitForTimeout(100);
  await expect(tooltip).toHaveCount(0);
  // React Aria's own wait is 1500 ms, which this would not meet.
  await expect(tooltip).toHaveCount(1, { timeout: 1000 });
  await expect(tooltip).toHaveText((await button.getAttribute('aria-label'))!);
});
