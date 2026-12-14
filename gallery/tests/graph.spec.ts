import { expect, test, type Page } from '@playwright/test';

// editing in GraphCanvas.
const canvas = (page: Page, name = 'Editing') => page.getByRole('group', { name, exact: true });
const state = (page: Page) => canvas(page).locator('xpath=..').locator('.graph-demo-state');
const centre = async (page: Page, selector: string) => {
  const box = (await canvas(page).locator(selector).first().boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.beforeEach(async ({ page }) => {
  await page.goto('/?page=graph-canvas&size=m&view=all');
  await canvas(page).scrollIntoViewIfNeeded();
});

test('a drag from an output to an input that can take it connects; anywhere else connects nothing', async ({
  page,
}) => {
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '1');
  const from = await centre(page, '[data-port-out="belt:breath"]');
  const nowhere = await centre(page, '[data-node="clamp"] .ui-graph-name');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(nowhere.x, nowhere.y, { steps: 6 });
  await expect(canvas(page)).toHaveAttribute('data-connecting', '');
  // An input of another type steps back while the wire is drawn.
  await expect(canvas(page).locator('[data-port-in="clamp:max"]')).toHaveAttribute(
    'data-dim',
    'true',
  );
  await page.mouse.up();
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '1');
  const to = await centre(page, '[data-port-in="notes:event"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '2');
});

test('by keyboard: Enter on an output, arrows through the inputs that can take it, Enter connects, Esc cancels', async ({
  page,
}) => {
  const out = canvas(page).getByRole('button', { name: 'Connect Result of Keep within limits' });
  await out.focus();
  await page.keyboard.press('Enter');
  await expect(canvas(page).locator('[data-port-in="notes:value"]')).toHaveAttribute(
    'data-target',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(canvas(page)).not.toHaveAttribute('data-connecting', '');
  await out.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '2');
});

test('the page keeps the history: Mod+Z undoes a connection, Shift+Mod+Z brings it back', async ({
  page,
}) => {
  const out = canvas(page).getByRole('button', { name: 'Connect Result of Keep within limits' });
  await out.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '2');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '1');
  await page.keyboard.press('Shift+ControlOrMeta+z');
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '2');
});

test('a wire is chosen by a press and drawn darker; Delete removes it through the page', async ({
  page,
}) => {
  const wire = canvas(page).locator('[data-edge="belt:rate>clamp:value"]');
  const box = (await wire.boundingBox())!;
  // The middle of this wire is its run up or down.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(wire).toHaveAttribute('data-chosen', 'true');
  await canvas(page).locator('[data-node="belt"]').focus();
  await page.keyboard.press('Delete');
  await expect(state(page).locator('[data-edges]')).toHaveAttribute('data-edges', '0');
});

test('Shift on empty ground draws a marquee that selects what it touches', async ({ page }) => {
  const box = (await canvas(page).boundingBox())!;
  const belt = (await canvas(page).locator('[data-node="belt"]').boundingBox())!;
  const clamp = (await canvas(page).locator('[data-node="clamp"]').boundingBox())!;
  await page.keyboard.down('Shift');
  await page.mouse.move(belt.x - 8, box.y + 4);
  await page.mouse.down();
  await page.mouse.move(clamp.x + 20, belt.y + belt.height + 4, { steps: 6 });
  await expect(canvas(page).locator('.ui-graph-marquee')).toBeVisible();
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await expect(canvas(page).locator('[data-node][data-selected]')).toHaveCount(2);
  await expect(canvas(page).locator('.ui-graph-marquee')).toHaveCount(0);
});

test('a frame is chosen by its name, and a node shows the content the product gives it', async ({
  page,
}) => {
  await canvas(page).locator('[data-frame="input"]').click();
  await expect(state(page).locator('[data-frame-chosen]')).toHaveAttribute(
    'data-frame-chosen',
    'input',
  );
  await expect(canvas(page).locator('[data-node="notes"] .ui-graph-body table')).toBeVisible();
});

test('read only: nothing moves or connects, and the open input shows its value as text', async ({
  page,
}) => {
  const read = canvas(page, 'Read only');
  await read.scrollIntoViewIfNeeded();
  await expect(read.locator('[data-port-out]')).toHaveCount(0);
  await expect(read.locator('input')).toHaveCount(0);
  const node = read.locator('[data-node="clamp"]');
  const before = (await node.boundingBox())!;
  await page.mouse.move(before.x + 40, before.y + 15);
  await page.mouse.down();
  await page.mouse.move(before.x + 120, before.y + 60, { steps: 6 });
  await page.mouse.up();
  expect((await node.boundingBox())!.x).toBe(before.x);
  await expect(node).toHaveAttribute('data-selected', 'true');
});

// a frame is chosen and marked; a drag on its name moves it with its nodes.
test('a drag on a frame name moves the frame with its node, and the chosen frame is marked', async ({
  page,
}) => {
  const name = canvas(page).locator('[data-frame="input"]');
  const node = canvas(page).locator('[data-node="belt"]');
  const before = (await node.boundingBox())!;
  const box = (await name.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 40, { steps: 6 });
  await page.mouse.up();
  const after = (await node.boundingBox())!;
  expect(after.x).toBeGreaterThan(before.x + 30);
  expect(after.y).toBeGreaterThan(before.y + 10);
  await expect(name).toHaveAttribute('data-chosen', 'true');
  // The frame went with its node.
  const moved = (await name.boundingBox())!;
  expect(moved.x).toBeGreaterThan(box.x + 30);
});

// G13: the view is the product's to keep, and the keys move the whole selection.
test('the view is reported, and a zoom around the pointer changes it', async ({ page }) => {
  const k = state(page).locator('[data-view-k]');
  await expect(k).toHaveAttribute('data-view-k', /\d\.\d\d/);
  const before = await k.getAttribute('data-view-k');
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -300);
  await page.keyboard.up('Control');
  await expect(k).not.toHaveAttribute('data-view-k', before!);
});

test('the arrows move every chosen node together', async ({ page }) => {
  const at = async (id: string) =>
    (await canvas(page).locator(`[data-node="${id}"]`).boundingBox())!;
  const [belt, clamp] = [await at('belt'), await at('clamp')];
  await canvas(page).locator('[data-node="belt"] .ui-graph-name').click();
  await canvas(page)
    .locator('[data-node="clamp"] .ui-graph-name')
    .click({ modifiers: ['Shift'] });
  await page.keyboard.press('ArrowRight');
  const [belt2, clamp2] = [await at('belt'), await at('clamp')];
  expect(belt2.x).toBeGreaterThan(belt.x);
  expect(clamp2.x - clamp.x).toBeCloseTo(belt2.x - belt.x, 0);
});

// G14: a wire let go on empty ground, a node put into a wire, a node entered.
test('a wire let go on empty ground tells the product where', async ({ page }) => {
  const from = await centre(page, '[data-port-out="belt:breath"]');
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20, { steps: 6 });
  await page.mouse.up();
  await expect(state(page).locator('[data-said]')).toHaveAttribute(
    'data-said',
    /^empty belt:breath /,
  );
});

test('Alt-drag of a node onto a wire asks the product to insert it; without Alt it only moves', async ({
  page,
}) => {
  const wire = canvas(page).locator('[data-edge] .ui-graph-wire-hit').first();
  const mid = await wire.evaluate((path: SVGGeometryElement) => {
    const point = path.getPointAtLength(path.getTotalLength() / 2);
    const m = path.getScreenCTM()!;
    return { x: point.x * m.a + m.e, y: point.y * m.d + m.f };
  });
  const name = await centre(page, '[data-node="notes"] .ui-graph-name');
  await page.mouse.move(name.x, name.y);
  await page.keyboard.down('Alt');
  await page.mouse.down();
  await page.mouse.move(mid.x, mid.y, { steps: 8 });
  await expect(canvas(page).locator('[data-edge][data-insert]')).toHaveCount(1);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await expect(state(page).locator('[data-said]')).toHaveAttribute(
    'data-said',
    'insert notes into belt:rate>clamp:value',
  );
});

test('a double press or Enter on a node enters it', async ({ page }) => {
  await canvas(page).locator('[data-node="clamp"] .ui-graph-name').dblclick();
  await expect(state(page).locator('[data-said]')).toHaveAttribute('data-said', 'enter clamp');
  await canvas(page).locator('[data-node="notes"]').focus();
  await page.keyboard.press('Enter');
  await expect(state(page).locator('[data-said]')).toHaveAttribute('data-said', 'enter notes');
});

// G15: arranging on the grid, and a drop on a node that accepts it.
test('Arrange fills rows on the grid, and as a tree it follows the wire', async ({ page }) => {
  const left = async (id: string) =>
    (await canvas(page).locator(`[data-node="${id}"]`).boundingBox())!.x;
  const demo = canvas(page).locator('xpath=..');
  await demo.getByRole('button', { name: 'Arrange on the grid' }).click();
  // Reading order: clamp, belt, notes in two columns: belt moves right of clamp.
  await expect.poll(async () => (await left('belt')) > (await left('clamp'))).toBe(true);
  await demo.getByRole('button', { name: 'Arrange as a tree' }).click();
  await expect.poll(async () => (await left('clamp')) > (await left('belt'))).toBe(true);
});

test('a node dragged onto one that accepts it marks it, and letting go asks the product; the node stays', async ({
  page,
}) => {
  const before = (await canvas(page).locator('[data-node="notes"]').boundingBox())!;
  const name = await centre(page, '[data-node="notes"] .ui-graph-name');
  const target = await centre(page, '[data-node="clamp"] .ui-graph-name');
  await page.mouse.move(name.x, name.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 8 });
  await expect(canvas(page).locator('[data-node="clamp"]')).toHaveAttribute('data-drop', 'true');
  await page.mouse.up();
  await expect(state(page).locator('[data-said]')).toHaveAttribute(
    'data-said',
    'drop notes on clamp',
  );
  const after = (await canvas(page).locator('[data-node="notes"]').boundingBox())!;
  expect(after.x).toBeCloseTo(before.x, 0);
  await expect(canvas(page).locator('[data-drop]')).toHaveCount(0);
});

// G16: a reference joins related items without data flow.
test('a reference is a dotted wire with a link sign, and a path does not follow it', async ({
  page,
}) => {
  const tree = page.getByRole('group', { name: /Harbour/ }).first();
  await tree.scrollIntoViewIfNeeded();
  const reference = tree.locator('[data-edge][data-kind="reference"]');
  await expect(reference).toHaveCount(1);
  await expect(tree.locator('.ui-graph-reference')).toHaveCount(1);
  await expect(reference.locator('path').first()).toHaveCSS('stroke-dasharray', /2px, 4px|2, 4/);
  // The way back from the chosen node never runs over it.
  await expect(reference).not.toHaveAttribute('data-path', /.*/);
});

// G12: curves are the default, and a chosen wire leads to either of its ends.
test('wires are curved by default, and Alt with the arrows goes to the end of a chosen wire', async ({
  page,
}) => {
  const wire = canvas(page).locator('[data-edge] path').first();
  expect(await wire.getAttribute('d')).toContain('C');
  const hit = canvas(page).locator('[data-edge] .ui-graph-wire-hit').first();
  const mid = await hit.evaluate((path: SVGGeometryElement) => {
    const point = path.getPointAtLength(path.getTotalLength() / 2);
    const m = path.getScreenCTM()!;
    return { x: point.x * m.a + m.e, y: point.y * m.d + m.f };
  });
  await page.mouse.click(mid.x, mid.y);
  await page.keyboard.press('Alt+ArrowRight');
  await expect(canvas(page).locator('[data-node="clamp"]')).toHaveAttribute(
    'data-selected',
    'true',
  );
  await canvas(page)
    .locator('[data-edge] .ui-graph-wire-hit')
    .first()
    .evaluate(() => 0);
});

test('a field at a node commits on Enter or blur, never per keystroke, and Esc gives it up (MAIND A1)', async ({
  page,
}) => {
  const field = canvas(page).getByRole('textbox', { name: /Maximum/ });
  const commits = state(page).locator('[data-commits]');
  await expect(field).toHaveValue('20');
  await expect(commits).toHaveAttribute('data-commits', '0');
  await field.click();
  await field.selectText();
  await page.keyboard.type('35');
  await expect(commits).toHaveAttribute('data-commits', '0');
  await page.keyboard.press('Enter');
  await expect(commits).toHaveAttribute('data-commits', '1');
  await expect(field).toHaveValue('35');
  // Esc gives up what was typed; leaving the field commits it.
  await page.keyboard.type('9');
  await expect(field).toHaveValue('359');
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('35');
  await page.keyboard.type('4');
  await page.getByRole('heading', { level: 1 }).first().click();
  await expect(commits).toHaveAttribute('data-commits', '2');
  await expect(field).toHaveValue('354');
});

test('a value the product finds wrong shows a line, says why in words and is read as invalid', async ({
  page,
}) => {
  const field = canvas(page).getByRole('textbox', { name: /Maximum/ });
  await expect(field).not.toHaveAttribute('aria-invalid');
  await field.click();
  await field.selectText();
  await page.keyboard.type('9x');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(/Not a number/);
  // The words stand as its tooltip at once under the keyboard focus.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field).toBeFocused();
  await expect(page.locator('.ui-tooltip')).toHaveText('Not a number');
  // The Inspector's section of errors exists while there is one: the product lists them from `graphErrors`.
  await expect(page.getByRole('heading', { name: 'Errors' })).toBeVisible();
  await field.fill('12');
  await page.keyboard.press('Enter');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await expect(page.getByRole('heading', { name: 'Errors' })).toBeHidden();
});
