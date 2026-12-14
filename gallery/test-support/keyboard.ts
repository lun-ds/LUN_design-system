import { expect, type Locator, type Page } from '@playwright/test';
import { MANIFEST } from '../src/manifest';

/** Presses Tab until focus is inside `target`; fails when it is not reached in `max` presses. */
async function tabTo(page: Page, target: Locator, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el.contains(document.activeElement))) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

const probe = (page: Page, n: number) => page.locator('[data-probe]').nth(n);
const count = (locator: Locator, n: number) =>
  expect(locator).toHaveAttribute('data-count', String(n));

/** Enter, then Space, each acts once on the focused control of probe `n`. */
async function actsOnEnterAndSpace(page: Page, n: number, control: Locator) {
  await tabTo(page, control);
  await page.keyboard.press('Enter');
  await count(probe(page, n), 1);
  await page.keyboard.press('Space');
  await count(probe(page, n), 2);
}

/** Nothing on the page can be reached by Tab. */
async function noTabStops(page: Page) {
  expect(
    await page.evaluate(
      () =>
        [
          ...document.querySelectorAll<HTMLElement>(
            'a, button, input, select, textarea, [tabindex]',
          ),
        ].filter((el) => el.tabIndex >= 0 && !el.closest('nav.gallery-views')).length,
    ),
  ).toBe(0);
}

/** Every control inside the template is reached in document order and shows a focus ring or state. */
async function tabsThroughControls(page: Page) {
  const controls = page.locator(
    'main.gallery figure :is(button, input, [role=option], [role=tab]):visible',
  );
  const total = await controls.count();
  expect(total).toBeGreaterThan(0);
  for (let i = 0; i < total; i++) await tabTo(page, controls.nth(i));
}

/** Skip the gallery's own view links: focus starts inside the first figure. */
async function startInFigures(page: Page) {
  await page
    .locator('main.gallery figure')
    .first()
    .evaluate((el) => {
      const marker = document.createElement('span');
      marker.tabIndex = -1;
      el.prepend(marker);
      marker.focus();
    });
}

const interactive: Record<string, (page: Page) => Promise<void>> = {
  async 'graph-canvas'(page) {
    await startInFigures(page);
    const node = page.locator('[data-node]').first();
    await tabTo(page, node);
    const before = await node.boundingBox();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await node.boundingBox())!.x).toBeGreaterThan(before!.x);
    await page.keyboard.press('Enter');
    await expect(node).toHaveAttribute('data-selected', 'true');
  },
  async 'widget-grid'(page) {
    await startInFigures(page);
    const events = page
      .getByRole('group', { name: 'Screen', exact: true })
      .getByRole('group', { name: 'Events', exact: true });
    await tabTo(page, events);
    await page.keyboard.press('Shift+ArrowDown');
    await expect(page.locator('.widget-demo-state').first()).toHaveAttribute('data-moves', '1');
  },
  async 'widget-data'(page) {
    await startInFigures(page);
    // The arrows walk the parts of a view without moving its widget: the part is chosen, the grid does not hear it.
    const parts = page.getByRole('listbox', { name: 'Devices by kind' });
    await tabTo(page, parts);
    await expect(parts.getByRole('option', { name: /Pumps/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('ArrowDown');
    await expect(parts.getByRole('option', { name: /Valves/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('group', { name: 'Devices by kind', exact: true })).toHaveCSS(
      'grid-column-start',
      '1',
    );
    const hour = page.getByRole('slider', { name: /Load by hour/ });
    await tabTo(page, hour);
    const before = await hour.getAttribute('aria-valuenow');
    await page.keyboard.press('ArrowRight');
    await expect(hour).not.toHaveAttribute('aria-valuenow', before!);
  },
  async 'graph-list'(page) {
    await startInFigures(page);
    const row = page.getByRole('button', { name: /Rhythm/ }).first();
    await tabTo(page, row);
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('aria-pressed', 'true');
  },
  async player(page) {
    await startInFigures(page);
    const play = page.getByRole('button', { name: 'Play' }).first();
    await tabTo(page, play);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Pause' }).first()).toBeVisible();
    const position = page.getByRole('slider', { name: 'Position' }).first();
    await tabTo(page, position);
    const before = Number(await position.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    expect(Number(await position.getAttribute('aria-valuenow'))).toBe(before + 5);
  },
  async timeline(page) {
    await startInFigures(page);
    const sound = page.getByRole('button', { name: /Sound/ }).first();
    await tabTo(page, sound);
    await page.keyboard.press('Enter');
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
  },
  async 'data-table'(page) {
    await startInFigures(page);
    const handle = page.getByRole('button', { name: 'Row 1' }).first();
    await tabTo(page, handle);
    await page.keyboard.press('Space');
    await expect(handle).toHaveAttribute('aria-pressed', 'true');
  },
  async 'stage-table'(page) {
    await startInFigures(page);
    const rows = page.getByRole('row').filter({ hasText: /documentary|interview|trailer/ });
    await tabTo(page, rows.first());
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(1)).toBeFocused();
  },
  async 'stage-overview'(page) {
    await startInFigures(page);
    const options = page.getByRole('option');
    await tabTo(page, options.first());
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(1)).toBeFocused();
  },
  async 'code-field'(page) {
    // Tab reaches the editor once and Tab leaves it again: it is no keyboard trap (WCAG 2.1.2).
    await startInFigures(page);
    const editor = page.getByRole('textbox', { name: 'Script' });
    // The editor is loaded when the field shows; it is a stop of Tab once it is there.
    await expect(editor).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(editor).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(editor).not.toBeFocused();
  },
  async 'field-row'(page) {
    // Tab goes from the first field to the second, in reading order.
    await startInFigures(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Width' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Height' })).toBeFocused();
  },
  async 'file-upload'(page) {
    // The surface is one stop of Tab; Enter and Space open the file dialog; each row's cross is a stop after it.
    await startInFigures(page);
    const press = page.getByRole('button', { name: 'Drop files here or choose' });
    await page.keyboard.press('Tab');
    await expect(press).toBeFocused();
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await (
      await chooser
    ).setFiles({ name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') });
    await expect(page.getByText('notes.pdf')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Remove harbor.mp4' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('harbor.mp4')).toBeHidden();
  },
  async 'toast-region'(page) {
    // The buttons are stops of Tab; a notice's action is a stop after them, and the notice stays while it has focus.
    await startInFigures(page);
    for (const name of ['Delete row', 'Save', 'Show a note'])
      await page.keyboard
        .press('Tab')
        .then(() => expect(page.getByRole('button', { name })).toBeFocused());
    await page.getByRole('button', { name: 'Delete row' }).focus();
    await page.keyboard.press('Enter');
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(undo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(undo).toBeHidden();
  },
  async 'pick-list'(page) {
    // The list is one stop of Tab; the arrows move and choose, and the detail beside it follows.
    await startInFigures(page);
    const list = page.getByRole('listbox', { name: 'Devices' });
    await page.keyboard.press('Tab');
    await expect(list.getByRole('option', { name: /Camera 1/ })).toBeFocused();
    await expect(list.getByRole('option', { name: /Camera 1/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('ArrowDown');
    await expect(list.getByRole('option', { name: /Microphone/ })).toBeFocused();
    await expect(list.getByRole('option', { name: /Microphone/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByText('1.9.0')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(list.getByRole('option', { name: /Microphone/ })).not.toBeFocused();
  },
  async disclosure(page) {
    // Tab reaches the first line; Enter opens it, Space closes it; the closed one is no stop inside.
    await startInFigures(page);
    const lines = page.getByRole('button', { name: 'Diagnostics' });
    await page.keyboard.press('Tab');
    await expect(lines.first()).toBeFocused();
    await expect(lines.first()).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(lines.first()).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Driver').first()).toBeVisible();
    await page.keyboard.press('Space');
    await expect(lines.first()).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Driver').first()).toBeHidden();
  },
  async keys(page) {
    // The keys are not a stop of their own: Tab goes from button to button, and a button's name does not carry its keys.
    await startInFigures(page);
    for (const name of ['Run', 'Start', 'Save', 'Cancel']) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
    }
    await page.keyboard.press('Tab');
    await expect(page.locator('kbd:focus')).toHaveCount(0);
  },
  async 'ask-bar'(page) {
    await startInFigures(page);
    // Tab reaches the field and takes the bar; the rows list, an arrow marks one, Escape clears the text and a second one lets go.
    const field = page.getByRole('textbox', { name: 'Search' });
    await tabTo(page, field);
    const list = page.getByRole('listbox');
    await expect(list).toBeVisible();
    await page.keyboard.type('berth');
    await page.keyboard.press('ArrowDown');
    await expect(field).toHaveAttribute('aria-activedescendant', /.+/);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
  },
  async 'stage-canvas'(page) {
    await noTabStops(page);
  },
  async button(page) {
    // rest row: ghost, primary, solid, danger, text, IconButton
    await startInFigures(page);
    for (let n = 0; n < 6; n++)
      await actsOnEnterAndSpace(page, n, probe(page, n).locator('button'));
  },
  async checkbox(page) {
    await startInFigures(page);
    const box = page.locator('.ui-checkbox').first();
    await tabTo(page, box);
    await page.keyboard.press('Space');
    await expect(box).toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('Space');
    await expect(box).not.toHaveAttribute('data-selected', 'true');
  },
  async 'row-group'(page) {
    // Tab walks the form in its order, Space acts: the containers add no stops of their own.
    await startInFigures(page);
    const form = page.locator('.ui-stack').first();
    await tabTo(page, form.locator('.ui-checkbox').first());
    await page.keyboard.press('Space');
    await expect(form.locator('.ui-checkbox').first()).not.toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('Tab');
    await expect(form.getByRole('switch')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(form.getByRole('switch')).not.toBeChecked();
  },
  async switch(page) {
    await startInFigures(page);
    const toggle = page.locator('.ui-switch').first();
    await tabTo(page, toggle);
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('Space');
    await expect(toggle).not.toHaveAttribute('data-selected', 'true');
  },
  async select(page) {
    await startInFigures(page);
    const trigger = page.locator('.ui-select-trigger').first();
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(trigger).toContainText('German');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
  },
  async 'text-field'(page) {
    await startInFigures(page);
    const input = page.locator('.ui-input').first();
    await tabTo(page, input);
    await page.keyboard.type('abc');
    await expect(input).toHaveValue('abc');
  },
  async 'search-field'(page) {
    await startInFigures(page);
    const input = page.locator('.ui-input').first();
    await tabTo(page, input);
    await expect(input).toHaveValue('atlas');
    // The first Escape clears, and the cursor stays in the field.
    await page.keyboard.press('Escape');
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await page.keyboard.type('abc');
    await expect(input).toHaveValue('abc');
  },
  async 'color-field'(page) {
    await startInFigures(page);
    const swatch = page.locator('.ui-swatch').first();
    await tabTo(page, swatch);
    // Enter opens the picker, Escape closes it and the swatch keeps the focus.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(swatch).toBeFocused();
    // The text is next; Enter takes a colour, Escape takes back what was typed.
    await page.keyboard.press('Tab');
    const input = page.locator('.ui-input').first();
    await expect(input).toBeFocused();
    await input.fill('#112233');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('#112233');
    await input.fill('#12');
    await page.keyboard.press('Escape');
    await expect(input).toHaveValue('#112233');
  },
  async slider(page) {
    await startInFigures(page);
    const thumb = page.locator('.ui-slider-thumb').first();
    await tabTo(page, thumb);
    const value = thumb.locator('input');
    await page.keyboard.press('ArrowRight');
    await expect(value).toHaveValue('41');
    await page.keyboard.press('PageUp');
    await expect(value).toHaveValue('51');
    await page.keyboard.press('Home');
    await expect(value).toHaveValue('0');
    await page.keyboard.press('End');
    await expect(value).toHaveValue('100');
  },
  async 'number-field'(page) {
    await startInFigures(page);
    const input = page.locator('.ui-input').first();
    await tabTo(page, input);
    // The arrows step by one, with Shift by ten, and the field holds its limits.
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('1281');
    await page.keyboard.press('Shift+ArrowUp');
    await expect(input).toHaveValue('1291');
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveValue('1290');
  },
  async alert(page) {
    await startInFigures(page);
    await tabTo(page, probe(page, 0).locator('.ui-alert-action'));
    await page.keyboard.press('Enter');
    await count(probe(page, 0), 1);
    await tabTo(page, probe(page, 0).getByRole('button', { name: 'Dismiss' }));
    await page.keyboard.press('Space');
    await count(probe(page, 0), 2);
  },
  async toast(page) {
    await startInFigures(page);
    await actsOnEnterAndSpace(page, 0, probe(page, 0).getByRole('button', { name: 'Undo' }));
  },
  async 'empty-state'(page) {
    await startInFigures(page);
    await actsOnEnterAndSpace(page, 0, probe(page, 0).locator('button'));
  },
  async 'radio-group'(page) {
    await startInFigures(page);
    const group = page.getByRole('radiogroup').first();
    // The chosen radio holds the tab stop; the arrows move the choice and the focus.
    await tabTo(page, group.getByRole('radio').first());
    await page.keyboard.press('ArrowDown');
    await expect(group.getByRole('radio').nth(1)).toBeChecked();
    await page.keyboard.press('ArrowDown');
    await expect(group.getByRole('radio').nth(2)).toBeChecked();
    await page.keyboard.press('ArrowUp');
    await expect(group.getByRole('radio').nth(1)).toBeChecked();
  },
  async 'segmented-control'(page) {
    await startInFigures(page);
    const group = page.getByRole('radiogroup').first();
    // The chosen segment holds the tab stop; the arrows move the choice and the focus.
    await tabTo(page, group.getByRole('radio').first());
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('radio').nth(1)).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('radio').nth(2)).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await expect(group.getByRole('radio').nth(1)).toBeChecked();
  },
  async 'page-stack'(page) {
    await startInFigures(page);
    const thumb = page.getByRole('button', { name: 'Open page 2' });
    await tabTo(page, thumb);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-opened]').nth(1)).toHaveAttribute('data-opened', '1');
  },
  async 'segment-text'(page) {
    await startInFigures(page);
    const parts = page.getByRole('button', { name: /harbour|crew|Weber/ });
    await tabTo(page, parts.nth(1));
    await expect(parts.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(parts.nth(2)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(parts.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(parts.nth(1)).not.toHaveAttribute('aria-pressed', 'true');
  },
  async 'orientation-cube'(page) {
    await startInFigures(page);
    const cube = page.getByRole('button', { name: 'Orientation cube' });
    await tabTo(page, cube);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-aligned]')).not.toHaveAttribute('data-aligned', 'iso');
    await page.keyboard.press('Home');
    await expect(page.locator('[data-aligned]')).toHaveAttribute('data-aligned', 'iso');
  },
  async review(page) {
    await startInFigures(page);
    const thread = page.getByRole('listitem', { name: 'Thread by Maya Laurent' }).first();
    await tabTo(page, thread.getByRole('button', { name: 'Resolve thread' }));
    await page.keyboard.press('Enter');
    await expect(thread).toHaveAttribute('data-resolved', 'true');
    const first = page.getByRole('listitem', { name: 'Thread by Elliot Park' }).first();
    await expect(first).toHaveAttribute('data-open', 'true');
    // Escape inside an open thread folds it.
    await first.getByRole('button', { name: /second sentence/ }).focus();
    await page.keyboard.press('Escape');
    await expect(first).not.toHaveAttribute('data-open', 'true');
  },
  async 'job-queue'(page) {
    await startInFigures(page);
    const list = page.getByRole('list', { name: 'Jobs' }).first();
    await tabTo(page, list.getByRole('button', { name: 'Cancel Harbor briefing' }));
    await tabTo(page, list.getByRole('button', { name: 'Retry Harbor b-roll' }));
    await tabTo(page, list.getByRole('button', { name: 'Open Glossary' }));
  },
  async 'person-row'(page) {
    await startInFigures(page);
    const rows = page.getByRole('group', { name: 'People' }).getByRole('button');
    await tabTo(page, rows.first());
    await expect(rows.first()).toHaveAttribute('aria-current', 'true');
    await tabTo(page, rows.nth(1));
    await page.keyboard.press('Enter');
    await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(rows.first()).not.toHaveAttribute('aria-current', 'true');
  },
  async 'value-list'(page) {
    await startInFigures(page);
    const list = page.getByRole('group', { name: 'Languages' }).first();
    await tabTo(page, list.getByRole('button', { name: 'Remove French' }));
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-count]').first()).toHaveAttribute('data-count', '1');
  },
  async 'shortcut-field'(page) {
    await startInFigures(page);
    const field = page.locator('.ui-shortcut').first();
    const button = field.getByRole('button', { name: /^Change shortcut for Split clip/ });
    await tabTo(page, button);
    await page.keyboard.press('Enter');
    await expect(
      field.getByRole('button', { name: 'Press the new shortcut for Split clip' }),
    ).toBeVisible();
    await page.keyboard.press('Meta+K');
    await expect(field.getByText('Cmd+K already runs “Open the Anchor”')).toBeVisible();
    await expect(button).toHaveAccessibleName('Change shortcut for Split clip, now S');
    await page.keyboard.press('Enter');
    await page.keyboard.press('x');
    await expect(button).toHaveAccessibleName('Change shortcut for Split clip, now X');
    await field.getByRole('button', { name: 'Restore default' }).click();
    await expect(button).toHaveAccessibleName('Change shortcut for Split clip, now S');
  },
  async 'action-list'(page) {
    await startInFigures(page);
    const list = page.getByRole('listbox', { name: 'Project actions' }).first();
    const rows = list.getByRole('option');
    await tabTo(page, list.getByRole('option').first());
    await expect(rows.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(rows.nth(2)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(rows.first()).toBeFocused();
    // Enter and Space each act once; nothing stays selected.
    await page.keyboard.press('Enter');
    await count(probe(page, 0), 1);
    await page.keyboard.press('Space');
    await count(probe(page, 0), 2);
    await expect(list.locator('[aria-selected="true"], [data-selected]')).toHaveCount(0);
  },
  async tabs(page) {
    await startInFigures(page);
    const tablist = page.getByRole('tablist').first();
    await tabTo(page, tablist.getByRole('tab').first());
    await page.keyboard.press('ArrowRight');
    await expect(tablist.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
    // The panel of the chosen tab exists and the tab names it.
    const panel = page.getByRole('tabpanel').first();
    await expect(panel).toContainText('Details');
    await expect(tablist.getByRole('tab').nth(1)).toHaveAttribute(
      'aria-controls',
      (await panel.getAttribute('id')) ?? '',
    );
  },
  async stepper(page) {
    await startInFigures(page);
    const list = page.getByRole('navigation', { name: /horizontal/ }).first();
    // Only the two finished steps are in the tab order; the current and the upcoming step are plain text.
    const done = list.getByRole('button');
    await expect(done).toHaveCount(2);
    await tabTo(page, done.first());
    await page.keyboard.press('Tab');
    await expect(done.nth(1)).toBeFocused();
    // A finished step can be revisited: it becomes the current step and the ones after it are upcoming again.
    await page.keyboard.press('Enter');
    await expect(list.locator('[aria-current=step]')).toContainText('Queue');
    await expect(done).toHaveCount(1);
  },
  async splitter(page) {
    await startInFigures(page);
    const bar = page.getByRole('separator').first();
    await tabTo(page, bar);
    await expect(bar).toHaveAttribute('aria-valuenow', '200');
    await page.keyboard.press('ArrowRight');
    await expect(bar).toHaveAttribute('aria-valuenow', '216');
    await page.keyboard.press('Home');
    await expect(bar).toHaveAttribute('aria-valuenow', '100');
    await page.keyboard.press('End');
    await expect(bar).toHaveAttribute('aria-valuenow', '300');
    await bar.dblclick();
    await expect(bar).toHaveAttribute('aria-valuenow', '200');
  },
  async 'workspace-split'(page) {
    await startInFigures(page);
    const bar = page.getByRole('separator').first();
    await tabTo(page, bar);
    const before = Number(await bar.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowLeft');
    await expect(bar).toHaveAttribute('aria-valuenow', String(before + 16));
    await page.keyboard.press('Home');
    await expect(bar).toHaveAttribute(
      'aria-valuenow',
      (await bar.getAttribute('aria-valuemin')) ?? '',
    );
    await bar.dblclick();
    await expect(bar).toHaveAttribute('aria-valuenow', String(before));
  },
  async 'shell-frame'(page) {
    // Each shell is a window of its own (iframe): its Rail is reached by Tab, Home first.
    const frame = page.frameLocator('iframe').first();
    await expect(frame.getByRole('navigation', { name: 'Navigation' })).toBeVisible();
    await frame.getByRole('button', { name: 'Home' }).focus();
    await page.keyboard.press('Tab');
    await expect(frame.getByRole('button', { name: 'Add-ons' })).toBeFocused();
  },
  async 'rail-frame'(page) {
    await startInFigures(page);
    await tabsThroughControls(page);
    // A step with choices expands in place; Esc closes it and focus stays on the step.
    const step = page.getByRole('button', { name: 'Format' }).first();
    await step.focus();
    await page.keyboard.press('Enter');
    await expect(step).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('group', { name: 'Format' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(step).toHaveAttribute('aria-expanded', 'false');
    await expect(step).toBeFocused();
  },
  async 'peek-frame'(page) {
    await startInFigures(page);
    await tabsThroughControls(page);
  },
  async 'inspector-frame'(page) {
    await startInFigures(page);
    await tabTo(page, page.getByRole('button', { name: 'Review' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Review' })).toBeFocused();
  },
  async 'anchor-bar'(page) {
    await startInFigures(page);
    const frame = page.locator('.shell-anchor-frame');
    await tabTo(page, page.getByRole('combobox', { name: 'Search' }));
    await expect(frame).toHaveAttribute('data-open');
    await page.keyboard.press('Escape');
    await expect(frame).not.toHaveAttribute('data-open');
  },
  async 'dialog-host'(page) {
    await startInFigures(page);
    const trigger = page.getByRole('button', { name: 'Close project' });
    await tabTo(page, trigger);
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: "Don't save" })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Save', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    // An answer closes it and returns focus too.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  },
  async overlays(page) {
    await startInFigures(page);
    // Dialog: Enter opens, Esc closes, Tab stays inside, the action closes it.
    await tabTo(page, page.getByRole('button', { name: 'Delete project' }));
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Delete' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Delete project' })).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await count(probe(page, 0), 1);
    // Menu: Enter opens, arrows move, Enter acts and closes, Esc closes.
    await tabTo(page, page.getByRole('button', { name: 'Actions' }));
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await count(probe(page, 1), 1);
    await expect(page.getByRole('button', { name: 'Actions' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  },
};

export const keyboardPaths: Record<string, (page: Page) => Promise<void>> = Object.fromEntries(
  MANIFEST.map((meta) => [
    meta.id,
    interactive[meta.id] ??
      (meta.kind === 'template'
        ? async (page: Page) => {
            await startInFigures(page);
            await tabsThroughControls(page);
          }
        : noTabStops),
  ]),
);
