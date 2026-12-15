import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectAccessible } from '../test-support/a11y';

async function chooseDocumentView(page: Page, option: string) {
  const rail = page.getByRole('navigation', { name: 'Field notes navigation' });
  const button = rail.getByRole('button', { name: 'Document view', exact: true });
  await button.press('Enter');
  await rail
    .getByRole('group', { name: 'Document view', exact: true })
    .getByRole('button', { name: option, exact: true })
    .press('Enter');
  await button.press('Enter');
}

async function inspectDocument(page: Page, section: string) {
  await page
    .getByRole('navigation', { name: 'Inspector sections' })
    .getByRole('button', { name: section, exact: true })
    .click();
  // A press on a Peek icon moves focus to the section's heading after the render; wait for it, or a key pressed next lands there.
  await expect(page.locator('.shell-inspector-section h2:focus')).toHaveCount(1);
}

async function select(page: Page, label: string, option: string) {
  await page
    .locator('.ui-select')
    .filter({ has: page.getByText(label, { exact: true }) })
    .getByRole('button')
    .click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** Sets one group of the comment filter, which unfolds in the Inspector, then folds it again. */
async function filterComments(page: Page, group: string, option: string) {
  const toggle = page.getByRole('button', { name: 'Filter comments' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page
    .getByRole('radiogroup', { name: group })
    .getByRole('radio', { name: option, exact: true })
    .press('Space');
  await toggle.click();
}

// The Lab takes the built stylesheet, which gives a time in seconds ('.3s'): read as milliseconds there would be no dwell.
test('with the built stylesheet a section icon shows its dwell line before the Inspector opens (LUN-12.24)', async ({
  page,
}) => {
  await page.goto('/lab.html?view=write');
  const shell = page.locator('.shell');
  await page
    .getByRole('navigation', { name: 'Inspector sections' })
    .getByRole('button', { name: 'Paragraph', exact: true })
    .hover();
  await expect(page.locator('.shell-peek .shell-section-charge')).toHaveCount(1);
  await expect(shell).toHaveAttribute('data-inspected', 'true', { timeout: 1500 });
  await expect(page.locator('.shell-section-charge')).toHaveCount(0);
});

test('Lab switches between separate Write and Translate previews from its own navigation', async ({
  page,
}) => {
  await page.goto('/lab.html?view=document');
  const navigation = page.getByRole('navigation', { name: 'Lab prototypes' });
  const preview = page.getByRole('region', { name: 'LUN preview' });
  const peek = preview.getByRole('navigation', { name: 'Inspector sections' });
  const write = navigation.getByRole('link', { name: 'Write', exact: true });
  const translate = navigation.getByRole('link', { name: 'Translate', exact: true });
  await expect(write).toHaveAttribute('aria-current', 'page');
  await expect(preview.getByRole('textbox', { name: 'Document text' })).toBeVisible();
  await expect(peek.getByRole('button', { name: 'Typography' })).toBeVisible();
  await expect(preview.getByRole('button', { name: 'Document mode' })).toHaveCount(0);

  await expect(peek.getByRole('button', { name: 'Page setup' })).toHaveCount(0);
  await expect(preview.getByRole('region', { name: 'Single', exact: true })).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
  await chooseDocumentView(page, 'Page overview');
  await expect(preview.getByRole('region', { name: 'Page overview', exact: true })).toBeVisible();
  await translate.press('Enter');
  await expect(page).toHaveURL(/view=translate/);
  await expect(translate).toHaveAttribute('aria-current', 'page');
  await expect(peek.getByRole('button', { name: 'Glossary' })).toBeVisible();
  await expect(peek.getByRole('button', { name: 'Typography' })).toHaveCount(0);
  await expect(preview.getByRole('button', { name: 'Document mode' })).toHaveCount(0);
  await expect(peek.getByRole('button', { name: 'Page setup' })).toHaveCount(0);
  await expect(preview.getByRole('region', { name: 'Single', exact: true })).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
  await chooseDocumentView(page, 'Source and target');
  await expect(preview.getByRole('region', { name: 'Target', exact: true })).toBeVisible();
  await write.click();
  await expect(preview.getByRole('region', { name: 'Page overview', exact: true })).toBeVisible();
  await page.goBack();
  await expect(translate).toHaveAttribute('aria-current', 'page');
  await expect(preview.getByRole('region', { name: 'Target', exact: true })).toBeVisible();
});

test('Document lab flows across A4 pages, formats text, and keeps manual breaks in undo history', async ({
  page,
}) => {
  await page.goto('/lab.html');
  const editor = page.getByRole('textbox', { name: 'Document text' });
  await expect(editor.getByRole('article')).toHaveCount(3);
  const [first, second] = await editor.getByRole('article').all();
  const a4 = (await first!.boundingBox())!;
  expect(a4.height / a4.width).toBeCloseTo(297 / 210, 2);
  expect((await second!.boundingBox())!.y).toBeGreaterThan(a4.y);
  const paragraph = editor.locator('[data-paper-block="paragraph-0-0"]').first();
  await paragraph.click();
  await paragraph.evaluate((node) =>
    getSelection()!.setBaseAndExtent(node.firstChild!, 0, node.firstChild!, 17),
  );
  await inspectDocument(page, 'Typography');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await expect(paragraph.locator('b')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.insertText(' A longer field note.'.repeat(290));
  await expect.poll(() => editor.getByRole('article').count()).toBeGreaterThan(3);
  expect(
    await page.evaluate(() => !!getSelection()?.focusNode?.parentElement?.closest('.ui-sheet')),
  ).toBe(true);
  await paragraph
    .locator('b')
    .first()
    .evaluate((node) => {
      const selection = getSelection()!;
      const end = selection.focusNode!;
      const offset = selection.focusOffset;
      const start = node.firstChild!;
      selection.setBaseAndExtent(start, 17, end, offset);
    });
  await page.keyboard.press('Backspace');
  await expect(editor.getByRole('article')).toHaveCount(3);
  await page.keyboard.press('Control+z');
  await expect.poll(() => editor.getByRole('article').count()).toBeGreaterThan(3);
  await page.keyboard.press('Control+z');
  await expect(editor.getByRole('article')).toHaveCount(3);
  await page.keyboard.press('Control+Enter');
  await expect(editor.getByRole('article')).toHaveCount(4);
  await page.keyboard.press('Control+z');
  await expect(editor.getByRole('article')).toHaveCount(3);
  await chooseDocumentView(page, 'Page overview');
  await expect(page.getByRole('button', { name: 'Open page 2' })).toBeVisible();
  await page.setViewportSize({ width: 560, height: 700 });
  await page.getByRole('button', { name: 'Open page 2' }).click();
  await expect(editor.getByRole('article', { name: 'Page 2', exact: true })).toBeInViewport();
});

test('Document lab selects a sentence and word, writes in both layouts and reveals the original', async ({
  page,
}) => {
  await page.goto('/lab.html');
  await page.getByRole('link', { name: 'Translate', exact: true }).click();
  const sourceText = 'Secure the mooring line before the crew steps onto the quay.';
  const original = page.getByRole('button', { name: sourceText, exact: true });
  await original.hover();
  const hover = await original.evaluate((node) => getComputedStyle(node).backgroundColor);
  const readingColor = await original.evaluate((node) => getComputedStyle(node).color);
  await original.click();
  await expect(original).toHaveAttribute('aria-pressed', 'true');
  await expect(original).toHaveAttribute('data-quiet-source', '');
  expect(await original.evaluate((node) => getComputedStyle(node).color)).not.toBe(readingColor);
  expect(await original.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(hover);
  await page.keyboard.press('ArrowRight');
  await expect(original.locator('.ui-word')).toHaveText('Secure');
  const word = await original.evaluate((node) => {
    const afterSecure = node.lastChild!;
    const range = document.createRange();
    range.setStart(afterSecure, 6);
    range.setEnd(afterSecure, 12);
    const rect = range.getBoundingClientRect();
    return [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
  });
  await page.mouse.click(...word);
  await expect(original.locator('.ui-word')).toHaveText('mooring');
  await page.keyboard.press('Enter');
  const editor = page.getByRole('textbox', { name: /Translate sentence/ });
  await expect(editor).toBeFocused();
  await page.keyboard.insertText('Die Festmacherleine sichern.');
  await expect(editor).toHaveText('Die Festmacherleine sichern.');
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Die Festmacherleine sichern.', exact: true }),
  ).toBeVisible();
  await inspectDocument(page, 'Sentence');
  await page.getByRole('button', { name: 'Show original' }).click();
  await expect(original).toBeVisible();
  await chooseDocumentView(page, 'Source and target');
  const source = page.getByRole('region', { name: 'Source', exact: true });
  const target = page.getByRole('region', { name: 'Target', exact: true });
  const targetSentence = source.getByRole('button', { name: /Dr\. Weber meets/ });
  await expect(targetSentence).toHaveText(/Dr\. Weber meets the crew/);
  await targetSentence.click();
  await expect(target.getByRole('textbox', { name: /Translate sentence/ })).toBeFocused();
  await page.keyboard.insertText('Dr. Weber trifft die Mannschaft.');
  await page.keyboard.press('Enter');
  await expect(
    target.getByRole('button', { name: 'Dr. Weber trifft die Mannschaft.' }),
  ).toBeVisible();
  await expect(target.getByRole('button', { name: 'Die Festmacherleine sichern.' })).toBeVisible();
  await source.getByRole('button', { name: sourceText, exact: true }).click();
  await expect(target.getByRole('textbox', { name: /Translate sentence/ })).toHaveText(
    'Die Festmacherleine sichern.',
  );
  await inspectDocument(page, 'Glossary');
  await expect(page.getByRole('heading', { name: 'Mooring line' })).toBeVisible();
});

test('Translate keeps native text drag selection and makes a full paragraph ready for translation', async ({
  page,
}) => {
  await page.goto('/lab.html?view=translate');
  const block = page.locator('p[data-paper-block="paragraph-0-1"]');
  const points = await block.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const first = walker.nextNode()!;
    let last = first;
    for (let next = walker.nextNode(); next; next = walker.nextNode()) last = next;
    const box = (node: Node, offset: number) => {
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      const rect = range.getBoundingClientRect();
      return { left: rect.left, right: rect.right, y: rect.y + rect.height / 2 };
    };
    return {
      start: box(first, 0),
      part: box(first, 'Secure the mooring line'.length - 1),
      end: box(last, last.textContent!.length - 1),
    };
  });
  await page.mouse.move(points.start.left - 6, points.start.y);
  await page.mouse.down();
  await page.mouse.move(points.part.right, points.part.y, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => getSelection()?.toString()))
    .toBe('Secure the mooring line');
  await expect(block.locator('[aria-pressed="true"]')).toHaveCount(0);

  const sourceText = (await block.textContent())!.trim();
  await page.mouse.move(points.end.right + 6, points.end.y);
  await page.mouse.down();
  await page.mouse.move(points.start.left - 6, points.start.y, { steps: 20 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(sourceText);
  await expect(block.locator('[aria-pressed="true"]')).toHaveText(sourceText);
  await page.keyboard.press('Shift+KeyD');
  await expect(page.getByRole('textbox', { name: 'Translate paragraph' })).toHaveText('D');
});

test('Translate marks a full paragraph and starts writing at the source without losing it', async ({
  page,
}) => {
  await page.goto('/lab.html?view=translate');
  const sentence = page.getByRole('button', {
    name: 'Secure the mooring line before the crew steps onto the quay.',
    exact: true,
  });
  const paragraph = page.getByRole('button', {
    name: /^Secure the mooring line.*Check the tide board/,
  });
  await sentence.click({ modifiers: ['Shift'] });
  await expect(paragraph).toHaveAttribute('aria-pressed', 'true');
  await expect(paragraph).toHaveAttribute('data-quiet-source', '');
  await expect(paragraph).toBeFocused();

  await page.keyboard.press('Shift+KeyD');
  const editor = page.getByRole('textbox', { name: 'Translate paragraph', exact: true });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveText('D');
  await page.keyboard.press('Control+z');
  await expect(paragraph).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sentence).toBeFocused();
  await page.keyboard.press('Shift+Enter');
  await expect(paragraph).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(editor).toBeFocused();
  await page.keyboard.insertText('Die Mannschaft sichert die Festmacherleine.');
  await inspectDocument(page, 'Paragraph');
  await page.getByRole('button', { name: 'Show original', exact: true }).click();
  await expect(paragraph).toBeVisible();
  await chooseDocumentView(page, 'Source and target');
  const source = page.getByRole('region', { name: 'Source', exact: true });
  const target = page.getByRole('region', { name: 'Target', exact: true });
  await expect(
    source.getByRole('button', { name: /^Secure the mooring line.*Check the tide board/ }),
  ).toBeVisible();
  await expect(
    target.getByRole('button', { name: 'Die Mannschaft sichert die Festmacherleine.' }),
  ).toBeVisible();
});

test('Document lab keeps the source link while a translation splits across pages', async ({
  page,
}) => {
  await page.goto('/lab.html');
  await page.getByRole('link', { name: 'Translate', exact: true }).click();
  await chooseDocumentView(page, 'Source and target');
  const source = page.getByRole('region', { name: 'Source', exact: true });
  const target = page.getByRole('region', { name: 'Target', exact: true });
  const sentence = source.getByRole('button', { name: /Dr\. Weber meets/ });
  await sentence.click();
  await expect(target.getByRole('textbox', { name: /Translate sentence/ })).toBeFocused();
  await page.keyboard.insertText('Dr. Weber trifft die Mannschaft. '.repeat(110));
  const parts = target.locator('[data-editing]');
  await expect.poll(() => parts.count()).toBeGreaterThan(1);
  await page.keyboard.insertText('Ende.');
  await expect(parts.last()).toContainText('Ende.');
  await expect(sentence).toHaveAttribute('aria-pressed', 'true');
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await source.getByRole('button', { name: 'The morning watch begins on the east quay.' }).click();
  await sentence.click();
  await expect(parts.last()).toContainText('Ende.');
});

test('Document rail and inspector change the selected paragraph and keep page tools outside the paper', async ({
  page,
}) => {
  await page.goto('/lab.html');
  const paragraph = page.locator('[data-paper-block="paragraph-0-0"]').first();
  await paragraph.click();
  await inspectDocument(page, 'Typography');
  await select(page, 'Typeface', 'Serif');
  await select(page, 'Font size', '20 pt');
  await expect(paragraph).toHaveCSS('font-family', 'Georgia, serif');
  await expect(paragraph).toHaveAttribute('data-paper-size', '20');
  await paragraph.click();
  await paragraph.evaluate((node) =>
    getSelection()!.setBaseAndExtent(node.firstChild!, 0, node.firstChild!, 17),
  );
  await inspectDocument(page, 'Typography');
  await select(page, 'Typeface', 'Monospace');
  await expect(paragraph.locator('span[data-paper-family="mono"]')).toHaveText('The morning watch');
  await expect(paragraph).toHaveCSS('font-family', 'Georgia, serif');
  await paragraph.click();
  await inspectDocument(page, 'Paragraph');
  await page.getByRole('button', { name: 'Align center', exact: true }).press('Enter');
  await expect(page.getByRole('button', { name: 'Align center', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await select(page, 'Line spacing', 'Double');
  await page.getByRole('button', { name: 'Numbered list', exact: true }).press('Enter');
  await expect(page.getByRole('button', { name: 'Numbered list', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(paragraph).toHaveCSS('text-align', 'center');
  await expect(paragraph).toHaveAttribute('data-paper-list', 'number');
  await expect(paragraph).toHaveAttribute('data-paper-leading', '2');
  await page.getByRole('combobox', { name: 'Search' }).fill('mooring line');
  await page.getByRole('option', { name: 'Replace “mooring line” in Field notes' }).click();
  await page.getByRole('textbox', { name: 'Replace with' }).fill('dock line');
  await page.getByRole('button', { name: 'Replace 3 matches' }).click();
  await expect(page.getByRole('textbox', { name: 'Document text' })).toContainText(
    'Release the dock line',
  );
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Document text' })).toContainText(
    'Release the mooring line',
  );
  await expectAccessible(page);
});

test('Document translation inspector applies memory, approves per language, and reports terminology findings', async ({
  page,
}) => {
  await page.goto('/lab.html');
  await page.getByRole('link', { name: 'Translate', exact: true }).click();
  await chooseDocumentView(page, 'Source and target');
  const source = page.getByRole('region', { name: 'Source', exact: true });
  const target = page.getByRole('region', { name: 'Target', exact: true });
  const sentence = source.getByRole('button', {
    name: 'Secure the mooring line before the crew steps onto the quay.',
  });
  const editor = target.getByRole('textbox', { name: /Translate sentence/ });
  await sentence.click();
  await inspectDocument(page, 'Translation memory');
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Apply match' }).first().click();
  await expect(editor).toContainText('Festmacherleine');
  await expect(editor).toBeFocused();
  await page.keyboard.press('Control+Enter');
  await inspectDocument(page, 'Languages');
  await expect(page.getByText(/1 of .*segments approved/)).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Link source and target' })).toHaveCount(0);
  const inspectorSpacing = await page
    .getByText('Source language', { exact: true })
    .evaluate((label) => {
      const group = label.closest('.paper-translate-group')!;
      const section = label.closest('.paper-translate-controls')!;
      const style = getComputedStyle(section);
      return {
        group: getComputedStyle(group).rowGap,
        inner: style.getPropertyValue('--control-between').trim(),
        section: style.rowGap,
        outer: style.getPropertyValue('--gap-group').trim(),
      };
    });
  expect(inspectorSpacing.group).toBe(inspectorSpacing.inner);
  expect(inspectorSpacing.section).toBe(inspectorSpacing.outer);
  await select(page, 'Target language', 'French');
  await expect(page.getByText(/0 of .*segments approved/)).toBeVisible();
  await sentence.click();
  await page.keyboard.insertText('Attacher la corde');
  await inspectDocument(page, 'Findings');
  await page.getByRole('button', { name: 'Run checks', exact: true }).click();
  await expect(
    page
      .getByRole('group', { name: 'Findings' })
      .getByRole('button', { name: /Check approved term “amarre”/ }),
  ).toBeVisible();
  await inspectDocument(page, 'Glossary');
  await page.getByRole('button', { name: 'Insert amarre', exact: true }).click();
  await expect(editor).toContainText('amarre');
  await page.getByRole('button', { name: 'Add glossary term', exact: true }).click();
  await page.getByRole('textbox', { name: 'Source term', exact: true }).fill('mooring line');
  await page.getByRole('textbox', { name: 'Target term', exact: true }).fill('amarre');
  await expect(page.getByText('This source term already exists.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Source term', exact: true }).fill('harbor signal');
  await page.getByRole('textbox', { name: 'Target term', exact: true }).fill('signal du port');
  await page.getByRole('button', { name: 'Save draft term' }).click();
  await expect(page.getByRole('heading', { name: 'harbor signal', exact: true })).toBeVisible();
  await inspectDocument(page, 'Translation memory');
  await page.getByRole('textbox', { name: 'Concordance search' }).fill('signals absent');
  await expect(page.getByRole('heading', { name: 'No concordance results' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Concordance search' }).fill('harbor signal');
  await expect(page.getByText('Departure checklist', { exact: true })).toBeVisible();
  await inspectDocument(page, 'Languages');
  await select(page, 'Target language', 'German');
  await expect(page.getByText(/1 of .*segments approved/)).toBeVisible();
  await expect(target.getByRole('button', { name: /Die Festmacherleine sichern/ })).toBeVisible();
});

test('3D lab offers standard views, keyboard orbit and numeric transforms', async ({ page }) => {
  await page.goto('/lab.html?view=spatial');
  const viewport = page.locator('.lab-viewport');
  await expect(viewport).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(viewport.getByText('Support bracket', { exact: true })).toHaveCount(0);
  await expect(viewport.getByRole('switch')).toHaveCount(0);
  await inspectDocument(page, 'Objects');
  await expect(page.getByRole('radio', { name: 'Support bracket', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'Mounting plate', exact: true }).press('Space');
  await expect(page.getByRole('radio', { name: 'Mounting plate', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Transform', exact: true })).toHaveCount(0);
  await inspectDocument(page, 'Camera');
  await page.getByRole('radio', { name: 'Front', exact: true }).press('Space');
  const scene = page.getByRole('img', { name: /^3D assembly/ });
  await inspectDocument(page, 'Objects');
  const bounds = (await scene.boundingBox())!;
  const scale = Math.min(bounds.width, bounds.height) / 164;
  await page.mouse.click(
    bounds.x + bounds.width / 2 + 27 * scale,
    bounds.y + bounds.height / 2 - 2 * scale,
  );
  await inspectDocument(page, 'Objects');
  await expect(page.getByRole('radio', { name: 'Sensor housing', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'Support bracket', exact: true }).press('Space');
  await page.keyboard.press('Escape');
  const cube = page.getByRole('button', { name: 'Orientation cube', exact: true });
  await scene.focus();
  await page.keyboard.press('ArrowRight');
  await expect(cube).toHaveAttribute('aria-description', /^Orbit\./);
  await inspectDocument(page, 'Transform');
  const position = page.getByRole('textbox', { name: 'X (mm)' });
  await position.fill('12');
  await position.press('Tab');
  await expect(position).toHaveValue('12');
  await page.getByRole('switch', { name: 'Handles on selection' }).press('Space');
  await expect(page.getByRole('switch', { name: 'Show transform handles' })).toBeVisible();
});

test('3D orientation cube snaps a face, drags the camera and has a keyboard route', async ({
  page,
}) => {
  await page.goto('/lab.html?view=spatial');
  const cube = page.getByRole('button', { name: 'Orientation cube', exact: true });
  await expect(cube).toHaveAttribute('aria-description', /^Isometric\./);
  const bounds = (await cube.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width * 0.66, bounds.y + bounds.height * 0.59);
  await expect(cube).toHaveAttribute('aria-description', /^Front\./);
  await page.mouse.move(bounds.x + bounds.width * 0.5, bounds.y + bounds.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.75, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(cube).toHaveAttribute('aria-description', /^Orbit\./);
  await cube.press('Home');
  await expect(cube).toHaveAttribute('aria-description', /^Isometric\./);
  await cube.press('Enter');
  await expect(cube).toHaveAttribute('aria-description', /^Front\./);
  await inspectDocument(page, 'Camera');
  await page.getByRole('switch', { name: 'Perspective projection' }).press('Space');
  await expect(cube).toHaveAttribute('aria-description', /^Perspective\./);
});

test('3D comments read as a conversation: a mark jumps to its group, a comment unfolds its replies and a field', async ({
  page,
}) => {
  await page.goto('/lab.html?view=spatial');
  await page.getByRole('button', { name: 'Comments on Sensor housing' }).click();
  const thread = page.getByRole('listitem', { name: 'Thread by Maya Laurent' });
  // The mark opened its thread in the whole list: inverted, replies joined below, a field to answer.
  await expect(thread).toHaveAttribute('data-open', 'true');
  // Who wrote stands at the left: one's own marker is inverted, everyone else's is quiet.
  await expect(thread.locator('.ui-convo-author').first()).toHaveAttribute('data-tone', 'current');
  await expect(
    page
      .getByRole('listitem', { name: 'Thread by Elliot Park' })
      .first()
      .locator('.ui-convo-author')
      .first(),
  ).toHaveAttribute('data-tone', 'quiet');
  const groups = page.locator('.ui-comment-group');
  await expect(groups.first()).toHaveAttribute('aria-label', 'Comments on Sensor mount');
  await expect(thread.locator('small', { hasText: 'Elliot Park' })).toBeVisible();
  await expectAccessible(page);
  const field = page.getByRole('textbox', { name: 'Reply to your comment' });
  await field.click();
  await page.keyboard.type('Clearance');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('confirmed.');
  await expect(field).toHaveValue('Clearance\nconfirmed.');
  await page.keyboard.press('Enter');
  await expect(
    thread.locator('.ui-convo-question', { hasText: /Clearance\s+confirmed\./ }),
  ).toBeVisible();
  // A press anywhere else folds the thread with its replies.
  await page.getByRole('heading', { name: 'Comments', exact: true }).click();
  await expect(thread).not.toHaveAttribute('data-open');
  await expect(thread.locator('.ui-convo-question', { hasText: /Clearance/ })).toHaveCount(0);
  await expect(thread).toContainText('2 replies');
  // Pressing the comment unfolds it again; Escape folds it.
  await thread.getByRole('button', { name: /Check clearance/ }).click();
  await expect(thread).toHaveAttribute('data-open', 'true');
  await expect(field).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(thread).not.toHaveAttribute('data-open');
  // The check resolves and dims it; the filter unfolds in place.
  await thread.getByRole('button', { name: 'Resolve thread' }).click();
  await expect(thread).toHaveAttribute('data-resolved', 'true');
  await filterComments(page, 'Show', 'Resolved');
  await filterComments(page, 'People', 'Maya Laurent');
  await expect(page.getByText('Resolved threads · Maya Laurent')).toBeVisible();
  await expect(page.getByRole('listitem', { name: /^Thread by/ })).toHaveCount(1);
  // A resolved comment rests as one quiet row; pressing it unfolds it, and there it reopens.
  await thread.getByRole('button', { name: /Check clearance/ }).click();
  await thread.getByRole('button', { name: 'Reopen thread' }).click();
  await expect(thread).toHaveCount(0);
  await filterComments(page, 'Show', 'All threads');
  await filterComments(page, 'People', 'Everyone');
  // Scrolling the list to a group makes its part the focus of the Workspace.
  const bracket = page.getByRole('region', { name: 'Comments on Support bracket', exact: true });
  const distance = await bracket.evaluate((element) => {
    const body = element.closest('.shell-inspector-body')!;
    return (
      element.getBoundingClientRect().top -
      body.getBoundingClientRect().top -
      parseFloat(getComputedStyle(body).scrollPaddingTop)
    );
  });
  const box = (await bracket.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y);
  await page.mouse.wheel(0, distance);
  await expect(page.getByRole('button', { name: 'Add comment on Support bracket' })).toBeVisible();
  // "Add" at the top comments on the selection, in its group.
  await page.getByRole('button', { name: 'Add comment on Support bracket' }).click();
  const draft = bracket.getByRole('textbox', { name: 'Comment on Support bracket' });
  await expect(draft).toBeFocused();
  await page.keyboard.type('Check the connector.');
  await page.keyboard.press('Enter');
  await expect(
    bracket
      .getByRole('listitem')
      .filter({ hasText: 'Check the connector.' })
      .locator('.ui-convo-author')
      .first(),
  ).toHaveAttribute('data-tone', 'current');
});

test('3D transform locks the selected arrow or ring until release', async ({ page }) => {
  await page.goto('/lab.html?view=spatial');
  await inspectDocument(page, 'Camera');
  await page.getByRole('radio', { name: 'Front', exact: true }).press('Space');
  await page.keyboard.press('Escape');
  const scene = page.getByRole('img', { name: /^3D assembly/ });
  const rect = (await scene.boundingBox())!;
  const scale = Math.min(rect.width, rect.height) / 164;
  const x = rect.x + rect.width / 2 - 24 * scale;
  const y = rect.y + rect.height / 2 - 7 * scale;
  await page.mouse.move(x + 34 * scale, y);
  await expect(scene).toHaveAttribute('data-active-handle', 'move0');
  await page.mouse.down();
  await page.mouse.move(x + 42 * scale, y + 12 * scale, { steps: 6 });
  await expect(page.getByText('Move X · 8 mm', { exact: true })).toBeVisible();
  await page.mouse.up();
  const center = x + 8 * scale;
  await page.mouse.move(center + (22 * scale) / Math.SQRT2, y - (22 * scale) / Math.SQRT2);
  await expect(scene).toHaveAttribute('data-active-handle', 'rotate2');
  await page.mouse.down();
  await page.mouse.move(center - (22 * scale) / Math.SQRT2, y - (22 * scale) / Math.SQRT2, {
    steps: 6,
  });
  await expect(page.locator('.lab-transform-value')).toContainText('Rotate Z');
  await page.mouse.up();
  await page.getByRole('button', { name: 'Transform', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'X (mm)' })).toHaveValue('8');
  await expect(page.getByRole('textbox', { name: 'Z (°)' })).not.toHaveValue('0');
});

test('Review layer in Write: comments both ways, marks shown or hidden, comment on the selection', async ({
  page,
}) => {
  await page.goto('/lab.html?view=write');
  await page.getByRole('button', { name: 'Comments on Harbor field notes ¶2' }).click();
  const scale = page.getByRole('listitem', { name: 'Thread by Maya Laurent' }).first();
  await expect(scale).toContainText('second line required');
  await expect(scale).toHaveAttribute('data-open', 'true');
  // The page's own comments come first, before the paragraphs.
  await expect(page.locator('.ui-comment-group').first()).toHaveAttribute(
    'aria-label',
    'Comments on Harbor field notes',
  );
  await page.getByRole('button', { name: /Name the fixed scale/ }).click();
  await expect(page.getByRole('button', { name: 'Comments on Inspection ¶2' })).toHaveAttribute(
    'data-variant',
    'solid',
  );
  const pins = page.getByRole('button', { name: /^Comments on / });
  await expect(pins).toHaveCount(3);
  await page.getByRole('button', { name: 'Review marks' }).click();
  await page.getByRole('checkbox', { name: 'Resolved comments', exact: true }).press('Space');
  await expect(pins).toHaveCount(2);
  await page.getByRole('checkbox', { name: 'Comments', exact: true }).press('Space');
  await expect(pins).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('.ui-sheet [data-paper-block="paragraph-0-0"]').click();
  // "Add" at the top of Comments writes on the selection; the Peek has no comment action of its own.
  await expect(page.getByRole('button', { name: 'Comment on Harbor field notes ¶1' })).toHaveCount(
    0,
  );
  await inspectDocument(page, 'Comments');
  await page.getByRole('button', { name: 'Add comment on Harbor field notes ¶1' }).click();
  const field = page.getByRole('textbox', { name: 'Comment on Harbor field notes ¶1' });
  await expect(field).toBeFocused();
  await page.keyboard.type('Name the ferry.');
  await page.keyboard.press('Enter');
  const first = page.getByRole('region', {
    name: 'Comments on Harbor field notes ¶1',
    exact: true,
  });
  const ferry = first
    .getByRole('listitem', { name: 'Thread by Maya Laurent' })
    .filter({ hasText: 'Name the ferry.' });
  await expect(ferry).toBeVisible();
  // Its menu shows once it is open: move it to another place, or delete it; both undo from the Toast.
  await expect(ferry.getByRole('button', { name: 'Comment actions' })).toHaveCount(0);
  await ferry.getByRole('button', { name: 'Name the ferry.' }).click();
  await ferry.getByRole('button', { name: 'Comment actions' }).click();
  await page.getByRole('menuitem', { name: 'Move…' }).click();
  await ferry.getByRole('button', { name: /Move to/ }).click();
  await page.getByRole('option', { name: 'The page', exact: true }).click();
  const top = page.getByRole('region', { name: 'Comments on Harbor field notes', exact: true });
  await expect(top).toContainText('Name the ferry.');
  await expect(page.getByText('Comment moved to the page')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  // The Toast lies outside Peek and Inspector: pressing it lets the Inspector in Peek mode go (LUN-12.24).
  await inspectDocument(page, 'Comments');
  await expect(first).toContainText('Name the ferry.');
  await ferry.getByRole('button', { name: 'Name the ferry.' }).click();
  await ferry.getByRole('button', { name: 'Comment actions' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(page.getByText('Comment deleted')).toBeVisible();
  await expect(page.getByText('Name the ferry.')).toHaveCount(0);
});

test('Replace in Write leaves a match out, applies as one change and undoes it from the Toast', async ({
  page,
}) => {
  await page.goto('/lab.html?view=write');
  await page.getByRole('combobox', { name: 'Search' }).fill('mooring line');
  await page.getByRole('option', { name: 'Replace “mooring line” in Field notes' }).click();
  await expect(page.getByRole('heading', { name: 'Replace', exact: true })).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Search' })).toBeHidden();
  const firstMatch = page.getByRole('checkbox', { name: 'Include Harbor field notes ¶2' });
  await page.keyboard.press('Tab');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(firstMatch).toBeFocused();
  await page.keyboard.press('Space');
  await expect(firstMatch).not.toBeChecked();
  await page.getByRole('textbox', { name: 'Replace with' }).fill('dock line');
  await page.getByRole('button', { name: 'Replace 2 matches' }).click();
  const text = page.getByRole('textbox', { name: 'Document text' });
  await expect(text).toContainText('Check the dock line');
  await expect(text).toContainText('Secure the mooring line');
  await expect(page.getByText('2 matches replaced')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(text).toContainText('Check the mooring line');
});

test('Audit in Translate tells unchecked from clear, jumps to a finding, and prints its report', async ({
  page,
}) => {
  await page.goto('/lab.html?view=translate');
  const rail = page.getByRole('navigation', { name: 'Field notes navigation' });
  await rail.getByRole('button', { name: 'Audit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Not checked' })).toBeVisible();
  await page.getByRole('button', { name: 'Check document' }).click();
  await expect(
    page.getByRole('heading', { name: 'No findings in the completed checks' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', {
      name: 'Secure the mooring line before the crew steps onto the quay.',
      exact: true,
    })
    .click();
  await page.keyboard.type('Die Leine sichern');
  await rail.getByRole('button', { name: 'Audit', exact: true }).click();
  await page.getByRole('button', { name: 'Check again' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Check approved term “Festmacherleine”' });
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(
    page
      .getByRole('group', { name: 'Findings' })
      .getByRole('button', { name: /Check approved term “Festmacherleine”/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await rail.getByRole('button', { name: 'Audit', exact: true }).click();
  await expect(page.getByText(/3 findings/)).toBeVisible();
  await rail.getByRole('button', { name: 'Report', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Field notes · Audit report' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Include scope' }).press('Space');
  await expect(page.getByRole('heading', { name: 'Scope', exact: true })).toHaveCount(0);
  await page.evaluate(() => {
    window.print = () => (document.body.dataset.printed = 'true');
  });
  await page.getByRole('button', { name: 'Save PDF' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'true');
});

test('Review layer in 3D and Video: findings, a comment on a clip and replace in names and subtitles', async ({
  page,
}) => {
  await page.goto('/lab.html?view=spatial');
  await inspectDocument(page, 'Transform');
  await page.getByRole('textbox', { name: 'Y (mm)' }).fill('-6');
  await page.keyboard.press('Enter');
  await inspectDocument(page, 'Findings');
  await page.getByRole('button', { name: 'Run checks', exact: true }).click();
  await expect(
    page
      .getByRole('group', { name: 'Findings' })
      .getByRole('button', { name: /Sits below the mounting plate/ }),
  ).toBeVisible();
  await page.getByRole('combobox', { name: 'Search' }).fill('Sensor');
  await page.getByRole('option', { name: 'Replace “Sensor” in Sensor mount' }).click();
  await page.getByRole('textbox', { name: 'Replace with' }).fill('Camera');
  await page.getByRole('button', { name: 'Replace 1 match' }).click();
  await inspectDocument(page, 'Objects');
  await expect(page.getByRole('radio', { name: 'Camera housing' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await inspectDocument(page, 'Objects');
  await expect(page.getByRole('radio', { name: 'Sensor housing' })).toBeVisible();

  await page.goto('/lab.html?view=video');
  await inspectDocument(page, 'Findings');
  await page.getByRole('button', { name: 'Run checks', exact: true }).click();
  await expect(
    page.getByRole('group', { name: 'Findings' }).getByRole('button', { name: /55 characters/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Comments on German 2' }).click();
  await expect(page.getByRole('listitem', { name: 'Thread by Maya Laurent' })).toContainText(
    'bewegten sich',
  );
  await page.getByRole('combobox', { name: 'Search' }).fill('harbour');
  await page.getByRole('option', { name: 'Replace “harbour” in Episode 1 subtitles' }).click();
  await page.getByRole('textbox', { name: 'Replace with' }).fill('port');
  await page.getByRole('button', { name: 'Replace 1 match' }).click();
  await expect(page.getByText('1 match replaced')).toBeVisible();
});

test('Jobs lab is a queue: progress along each row, cancel with undo, retry, clear finished', async ({
  page,
}) => {
  await page.goto('/lab.html?view=jobs');
  await page.getByRole('button', { name: 'Background jobs, 2 jobs, 48% complete' }).click();
  const jobs = page.getByRole('list', { name: 'Jobs' });
  await expect(jobs.getByRole('listitem')).toHaveCount(5);
  await expectAccessible(page);
  // BJ1: the Rail's entry has a ring around its icon while jobs run.
  await expect(page.locator('.shell-rail-foot .ui-ring')).toHaveCount(1);
  await expect(page.getByRole('progressbar', { name: 'Harbor briefing progress' })).toHaveAttribute(
    'aria-valuenow',
    '72',
  );
  await expect(page.getByRole('progressbar', { name: 'Harbor b-roll progress' })).toHaveAttribute(
    'aria-valuetext',
    'Failed at 38%',
  );
  await page.getByRole('button', { name: 'Cancel Harbor briefing' }).click();
  await expect(jobs.getByRole('listitem')).toHaveCount(4);
  await expect(page.getByText('Export PDF canceled')).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(jobs.getByRole('listitem')).toHaveCount(5);
  await page.getByRole('button', { name: 'Retry Harbor b-roll' }).click();
  await expect(jobs.getByRole('listitem').filter({ hasText: 'Harbor b-roll' })).toContainText(
    'Waiting',
  );
  await page.getByRole('button', { name: 'Clear finished' }).click();
  await expect(jobs.getByRole('listitem')).toHaveCount(4);
  await expect(jobs).not.toContainText('Arrival notes');
  await expect(page.getByText('1 finished job cleared')).toBeVisible();
  await page.keyboard.press('Escape');
  await select(page, 'Job state', 'One measured job');
  await page.getByRole('button', { name: /Background jobs, 1 job/ }).press('Enter');
  await expect(page.getByRole('progressbar')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await select(page, 'Job state', 'Activity without an estimate');
  await page.getByRole('button', { name: 'Background jobs, 2 jobs running' }).click();
  for (const bar of await page.getByRole('progressbar').all()) {
    await expect(bar).not.toHaveAttribute('aria-valuenow');
    await expect(bar).toHaveAttribute('aria-valuetext', 'Running');
  }
  await page.getByRole('button', { name: 'Cancel Harbor briefing' }).click();
  await page.getByRole('button', { name: 'Cancel Dockside interview' }).click();
  await expect(page.getByRole('heading', { name: 'No jobs' })).toBeVisible();
});

test('Settings lab: the approved rows and contacts, key bindings, a display saved in the Peek', async ({
  page,
}) => {
  await page.goto('/lab.html?view=settings');
  const rail = page.getByRole('navigation', { name: 'Settings navigation' });
  // General opens first, in the approved Stage "Rows": name and help left, its switch or field right.
  await expect(page.getByRole('heading', { name: 'General', level: 1 })).toBeVisible();
  const autosave = page.getByRole('switch', { name: 'Save automatically' });
  await expect(autosave).toBeChecked();
  await autosave.press('Space');
  await expect(autosave).not.toBeChecked();
  await rail.getByRole('button', { name: 'People', exact: true }).click();
  const elliot = page.getByRole('button', { name: /Elliot Park/ });
  await elliot.press('Enter');
  await expect(elliot).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('heading', { name: 'Elliot Park' })).toBeVisible();
  await select(page, 'Add language', 'German');
  await expect(page.getByRole('button', { name: 'Remove German' })).toBeVisible();
  await rail.getByRole('button', { name: 'Units', exact: true }).click();
  const weight = page.getByRole('button', { name: /Weight/ });
  await weight.click();
  await page.getByRole('option', { name: 'lb', exact: true }).click();
  await expect(weight).toContainText('lb');
  await rail.getByRole('button', { name: 'Shortcuts', exact: true }).click();
  const split = page.getByRole('button', { name: /^Change shortcut for Split clip/ });
  await split.click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('alert')).toContainText('Space already runs “Play or pause”');
  await expect(split).toHaveAccessibleName('Change shortcut for Split clip, now S');
  await split.click();
  await page.keyboard.press('KeyK');
  await expect(split).toHaveAccessibleName('Change shortcut for Split clip, now K');
  await page.getByRole('button', { name: 'Restore default' }).click();
  await expect(split).toHaveAccessibleName('Change shortcut for Split clip, now S');
  await rail.getByRole('button', { name: 'Display', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Wide Inspector' }).press('Space');
  await expect(page.locator('.lab-mini-shell')).toHaveAttribute('data-wide', 'true');
  await expect(page.getByRole('button', { name: 'Save display' })).toBeVisible();
  await rail.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Save the display changes?');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'People', exact: true })).toBeVisible();
});

test('The Lab shows what the package already holds beside what it tries', async ({ page }) => {
  await page.goto('/lab.html?view=write&size=large');
  await page
    .getByRole('navigation', { name: 'Lab sections' })
    .getByRole('link', { name: 'Approved' })
    .click();
  const approved = page.getByRole('navigation', { name: 'Approved in the package' });
  await approved.getByRole('link', { name: 'Stages', exact: true }).click();
  await expect(approved.getByRole('link', { name: 'Stages', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const frame = page.frameLocator('iframe[title="Approved: Stages"]');
  await expect(frame.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('iframe.lab-reference')).toHaveAttribute('src', /size=l$/);
  await page
    .getByRole('navigation', { name: 'Lab sections' })
    .getByRole('link', { name: 'Prototypes' })
    .click();
  await page
    .getByRole('navigation', { name: 'Lab prototypes' })
    .getByRole('link', { name: 'Jobs' })
    .click();
  await expect(page.locator('iframe.lab-reference')).toHaveCount(0);
});

test('The Lab has two modes and a few groups; every page of every group opens', async ({
  page,
}) => {
  await page.goto('/lab.html?show=buttons&size=medium');
  const modes = page.getByRole('navigation', { name: 'Mode' });
  const sections = page.getByRole('navigation', { name: 'Lab sections' });
  await expect(modes.getByRole('link', { name: 'Desktop' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  // Six groups hold what used to be 35 tabs, and the page of the chosen group is named under them.
  await expect(sections.getByRole('link')).toHaveCount(6);
  await expect(sections.getByRole('link', { name: 'Controls' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const pages = page.getByRole('navigation', { name: 'Showcase' });
  await expect(pages.getByRole('link')).toHaveCount(10);
  await expect(pages.getByRole('link', { name: 'Buttons' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await pages.getByRole('link', { name: 'Fields' }).click();
  await expect(page.getByRole('region', { name: 'LUN preview' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Interface size/ })).toBeVisible();
});

test('Web mode shows @lun-ds/web in its own frame and takes a width instead of a size', async ({
  page,
}) => {
  await page.goto('/lab.html?show=buttons&size=medium');
  await page.getByRole('navigation', { name: 'Mode' }).getByRole('link', { name: 'Web' }).click();
  await expect(page.getByRole('button', { name: /Interface size/ })).toHaveCount(0);
  const frame = page.frameLocator('iframe[title="Web: Specimens"]');
  await expect(frame.getByRole('heading', { name: 'Specimens of @lun-ds/web' })).toBeVisible();
  await expect(frame.getByRole('textbox', { name: 'Email', exact: true })).toBeVisible();
  const sections = page.getByRole('navigation', { name: 'Lab sections' });
  await sections.getByRole('link', { name: 'Site' }).click();
  await expect(page.locator('.lab-web')).toHaveAttribute('data-width', '1280');
  await page.getByRole('button', { name: /Width/ }).click();
  await page.getByRole('option', { name: 'Phone, 360 px' }).click();
  await expect(page.locator('.lab-web')).toHaveAttribute('data-width', '360');
  const site = page.frameLocator('iframe[title="Web: Sample site"]');
  await expect(site.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(site.getByRole('button', { name: 'open menu' })).toBeVisible();
  await sections.getByRole('link', { name: 'Components' }).click();
  await page
    .getByRole('navigation', { name: 'Web components' })
    .getByRole('link', { name: 'Header scroll' })
    .click();
  await expect(
    page
      .frameLocator('iframe[title="Web: Header scroll"]')
      .getByRole('heading', { name: 'The header while the page scrolls' }),
  ).toBeVisible();
  await sections.getByRole('link', { name: 'Contract' }).click();
  await expect(
    page
      .frameLocator('iframe[title="Web: Fixtures and parity"]')
      .getByRole('heading', { level: 1 })
      .first(),
  ).toBeVisible();
});

test('The showcase room shows the package atom by atom, by theme, with what each part is built from', async ({
  page,
}) => {
  await page.goto('/lab.html?show=atom&size=medium');
  const showcase = page.getByRole('navigation', { name: 'Showcase' });
  await expect(showcase.getByRole('link', { name: 'Atoms' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('heading', { name: 'Atoms', level: 1 })).toBeVisible();
  for (const theme of ['Actions', 'Choices', 'Input', 'Signs', 'Structure'])
    await expect(page.getByRole('region', { name: theme })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Button, IconButton' })).toContainText(
    'Variants and forms',
  );
  // A switch hides a native input; pressing it must not scroll the window and leave white below the Lab.
  await page.getByRole('article', { name: 'Switch' }).getByText('Send a copy').first().click();
  expect(await page.evaluate(() => document.documentElement.scrollTop)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    await page.evaluate(() => innerHeight),
  );
  await expectAccessible(page);
  await showcase.getByRole('link', { name: 'Molecules' }).click();
  await expect(page.getByRole('article', { name: 'Alert' })).toContainText(
    'Built from Button, Icon, IconButton',
  );
  await expectAccessible(page);
  for (const level of ['organism', 'template']) {
    await page.goto(`/lab.html?show=${level}&size=medium`);
    await expect(page.locator('.lab-part').first()).toBeVisible();
    await expectAccessible(
      page,
      level === 'organism'
        ? {
            'target-size':
              'GraphCanvas: at the zoom that fits the card, a node’s number fields are smaller than 24 px; the graph owns the canvas.',
          }
        : {},
    );
  }
  await page.goto('/lab.html?show=molecule&size=medium');
  await page
    .getByRole('article', { name: 'Alert' })
    .getByRole('link', { name: 'All states' })
    .click();
  await expect(page.locator('iframe.lab-reference')).toHaveAttribute('src', /page=alert/);
});

test('The button study: the package buttons on the 4 px grid in four sizes, square icon buttons, lines inside, long text wrapping at 240 px', async ({
  page,
}) => {
  await page.goto('/lab.html?show=atom&size=medium');
  const study = page.locator('.lab-button-study');
  const matrix = study.getByRole('region', { name: 'Variants and forms' });
  await expect(matrix.locator('tbody tr')).toHaveCount(6);
  await expect(matrix.locator('tbody tr').first().locator('td')).toHaveCount(4);
  await expect(study.getByRole('region', { name: 'Icon buttons' })).toContainText('Dwell line');
  // BT1: height and square, and the icon as high as the text line, per size.
  const sizes = study
    .getByRole('region', { name: 'Sizes and spacing' })
    .locator('.lab-button-size');
  await expect(sizes).toHaveCount(4);
  const measured: number[][] = [];
  for (const row of await sizes.all()) {
    const text = (await row.locator('[data-measure="before"] .ui-button').boundingBox())!;
    const square = (await row.locator('[data-measure="icon"] .ui-button').boundingBox())!;
    const icon = (await row.locator('[data-measure="before"] .ui-icon').boundingBox())!;
    expect(square.width).toBe(square.height);
    measured.push([text.height, square.height, icon.width]);
  }
  expect(measured).toEqual([
    [24, 24, 16],
    [32, 32, 16],
    [36, 36, 20],
    [40, 40, 24],
  ]);
  // BT5: the lines lie inside the button, clear of its edge.
  const lines = study.getByRole('region', { name: 'Lines inside the button' });
  await expect(lines.locator('dl').nth(2)).toContainText(/Icon to scroll line\s*4 px/);
  await expect(lines.locator('dl').nth(2)).toContainText(/Text to working line\s*4 px/);
  // BT4: a long text wraps at 240 px and adds whole text lines, or is cut on one line.
  const long = study.getByRole('region', { name: 'Long text' }).locator('.ui-button');
  const cut = (await long.nth(0).boundingBox())!;
  const wrapped = (await long.nth(1).boundingBox())!;
  expect(cut.height).toBe(36);
  expect(wrapped.width).toBeLessThanOrEqual(240);
  expect(wrapped.height).toBeGreaterThan(36);
  expect((wrapped.height - 36) % 20).toBe(0);
  await study.locator('.lab-button-controls .ui-switch').first().click();
  await expect(sizes.first().locator('.lab-button-measures')).toContainText('Height');
  await expectAccessible(page);
});

test('Lab keeps stacked documents apart at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/lab.html?view=translate');
  await chooseDocumentView(page, 'Source and target');
  const source = page.locator('.paper-pair .workspace-split-pane').first();
  const target = page.locator('.paper-pair .workspace-split-pane').last();
  const sourceBox = (await source.boundingBox())!;
  const targetBox = (await target.boundingBox())!;
  expect(targetBox.y).toBeGreaterThanOrEqual(sourceBox.y + sourceBox.height);
});

test('StageDetail stacks the list above the detail when the Stage is too narrow for both', async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 800 });
  await page.goto('/lab.html?view=settings');
  await page
    .getByRole('navigation', { name: 'Settings navigation' })
    .getByRole('button', { name: 'People', exact: true })
    .click();
  const detail = page.locator('.stage-detail');
  await expect(detail).toHaveAttribute('data-stacked', 'true');
  await expect(detail.getByRole('separator')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Maya Laurent' })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(detail).not.toHaveAttribute('data-stacked');
  await expect(detail.getByRole('separator')).toHaveCount(1);
});

test('Inspector text starts on the edge of its heading, blocks hang out (LUN-12.16)', async ({
  page,
}) => {
  const cases = [
    ['write', 'Typography'],
    ['write', 'Outline'],
    ['spatial', 'Transform'],
    ['spatial', 'Comments'],
  ] as const;
  for (const [view, section] of cases) {
    await page.goto(`/lab.html?view=${view}`);
    await page
      .getByRole('navigation', { name: 'Inspector sections' })
      .getByRole('button', { name: section, exact: true })
      .click();
    const edges = await page.evaluate((name) => {
      // How far the text starts inside the box that holds it: the block inset for free text.
      const start = (node: Element) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = range.getClientRects()[0]?.left ?? NaN;
        return Math.round(text - node.parentElement!.getBoundingClientRect().left);
      };
      const heading = [...document.querySelectorAll('h2')].find(
        (element) => element.textContent?.trim() === name && element.getClientRects().length,
      )!;
      const body = heading.closest('section')!;
      const free = body.querySelectorAll(
        ':is(.ui-field, .ui-select) > .ui-label, .stage-group > :is(.stage-heading, p), .paper-inspector-controls > small, .ui-comment-bar > p',
      );
      return { heading: start(heading), free: [...free].map(start) };
    }, section);
    expect(edges.free.length, section).toBeGreaterThan(0);
    for (const edge of edges.free) expect(edge, section).toBe(edges.heading);
  }
});

test('Inspector: fields and bare rows hang out, their text on the text edge; buttons stand on it (IN2)', async ({
  page,
}) => {
  const cases = [
    ['write', 'Typography'],
    ['write', 'Comments'],
    ['spatial', 'Camera'],
    ['translate', 'Languages'],
  ] as const;
  for (const [view, section] of cases) {
    await page.goto(`/lab.html?view=${view}`);
    await page
      .getByRole('navigation', { name: 'Inspector sections' })
      .getByRole('button', { name: section, exact: true })
      .click();
    const edges = await page.evaluate((name) => {
      const heading = [...document.querySelectorAll('h2')].find(
        (element) => element.textContent?.trim() === name && element.getClientRects().length,
      )!;
      const range = document.createRange();
      range.selectNodeContents(heading);
      const text = Math.round(range.getClientRects()[0]!.left);
      const body = heading.closest('section')!;
      const left = (selector: string) =>
        [...body.querySelectorAll<HTMLElement>(selector)]
          .filter((element) => element.getClientRects().length)
          .map((element) => Math.round(element.getBoundingClientRect().left));
      const lineStarts = (selector: string) => {
        const all = left(selector);
        return all.filter((value) => value === Math.min(...all));
      };
      // A bare row hangs out as a field does; its words stand on the text edge.
      const words = [...body.querySelectorAll<HTMLElement>('.ui-switch, .ui-checkbox, .ui-radio')]
        .filter((element) => element.getClientRects().length && !element.dataset.signSide)
        .map((element) =>
          Math.round(
            element.getBoundingClientRect().left +
              parseFloat(getComputedStyle(element).paddingLeft),
          ),
        );
      return {
        text,
        words,
        fields: lineStarts('.ui-select-trigger, .ui-input, .ui-switch, .ui-radio-group'),
        blocks: lineStarts(
          // A button that ends a field's row (Send) is not where a line starts.
          '.ui-button:not(.ui-select-trigger, [data-variant="text"], .ui-field + *)',
        ),
      };
    }, section);
    for (const edge of edges.fields) expect(edge, section).toBeLessThan(edges.text);
    for (const edge of edges.blocks) expect(edge, section).toBe(edges.text);
    for (const edge of edges.words) expect(edge, section).toBe(edges.text);
  }
});

test('Video: Space plays wherever the pointer left focus, a field keeps it; tracks take their own height', async ({
  page,
}) => {
  await page.goto('/lab.html?view=video');
  await page.locator('[data-clip="v1"]').click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Search' }).fill('a b');
  await expect(page.getByRole('combobox', { name: 'Search' })).toHaveValue('a b');
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.keyboard.press('Escape');
  await inspectDocument(page, 'Comments');
  await expect(page.getByRole('button', { name: 'Add comment on Picture 2' })).toBeVisible();
  await page.keyboard.press('Escape');
  const lane = page.locator('.ui-timeline-grid > :nth-child(4) .ui-timeline-lane');
  const before = (await lane.boundingBox())!.height;
  const handle = page.getByRole('separator', { name: 'Music track height' });
  await handle.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await lane.boundingBox())!.height).toBeGreaterThan(before + 20);
  await handle.dblclick();
  await expect
    .poll(async () => Math.round((await lane.boundingBox())!.height))
    .toBe(Math.round(before));
});

test('3D surface reaches under Rail and Peek; the cube and the path keep to the safe area', async ({
  page,
}) => {
  await page.goto('/lab.html?view=spatial');
  const canvas = (await page.locator('.lab-scene-canvas').first().boundingBox())!;
  const rail = (await page
    .getByRole('navigation', { name: 'Sensor mount navigation' })
    .boundingBox())!;
  const cube = (await page.locator('.lab-orientation-cube').boundingBox())!;
  expect(canvas.x).toBeLessThan(rail.x + rail.width);
  expect(cube.x).toBeGreaterThan(rail.x + rail.width);
});

for (const view of ['write', 'translate', 'spatial', 'video', 'jobs', 'settings', 'ask', 'point']) {
  test(`Lab ${view} has no automated accessibility violations on entry`, async ({ page }) => {
    await page.goto(`/lab.html?view=${view}`);
    await expect(page.locator('.lab-shell')).toBeVisible();
    await expectAccessible(page);
  });
}

// Ask: the Anchor as the entry to work with an assistant, a proposal of the Lab.
async function takeAskBar(page: Page) {
  await page.goto('/lab.html?view=ask');
  const field = page.locator('.ui-ask-input');
  await field.click();
  return field;
}

test('Lab Ask: the first character lists commands or who can be addressed, and a person gets a comment', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  await field.fill('/');
  await expect(page.getByRole('option', { name: /New chat about Atlas/ })).toBeVisible();
  await expect(page.getByRole('option', { name: /New chat without context/ })).toBeVisible();
  await field.fill('@');
  await expect(page.getByRole('option', { name: 'Assistant' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expectAccessible(page);
  await field.fill('@ell');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('aria-label', 'Comment for Elliot Park');
  await field.fill('Please check the figure.');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Comment for Elliot Park on Atlas');
  await expect(field).toHaveAttribute('aria-label', 'Search');
});

test('Lab Ask: a question is answered in the chat, and a change the answer prepares is applied in the Peek', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  await field.fill('@');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('aria-label', 'Ask Assistant');
  await field.fill('x');
  // Enter while an input method composes belongs to the composition (LUN-11.88).
  await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
  await expect(field).toHaveValue('x');
  await field.fill('shorten paragraph 2');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toContainText('Paragraph 2 can lose its last sentence.');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.getByRole('status')).toContainText('Paragraph 2 changed');
  await expect(page.locator('#ui-ask-para-1')).toHaveText(
    'The eastern quay was rebuilt in 2024. The work took fourteen months and closed two berths for most of that time.',
  );
});

test('Lab Ask: a chat of another place goes there, and the asking bar names no context', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  await page.getByRole('option', { name: /Night shift quotes/ }).click();
  await expect(field).toHaveAttribute('aria-label', 'Ask Assistant');
  await expect(page.locator('.ui-ask-bar .ui-command-context')).toHaveCount(0);
  await expect(page.locator('.lab-workspace')).toContainText(
    'The controller has worked in the tower',
  );
  await expect(page.getByRole('log', { name: 'Night shift quotes' })).toBeVisible();
  await expect(field).toBeFocused();
  await field.fill('/new');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log')).toHaveCount(0);
});

test('Lab Ask: Escape clears the field, lets go of the assistant, then closes and gives focus back', async ({
  page,
}) => {
  await page.goto('/lab.html?view=ask');
  const from = page.getByRole('button', { name: 'Atlas', exact: true });
  await from.focus();
  const field = page.locator('.ui-ask-input');
  await field.focus();
  await field.fill('@');
  await page.keyboard.press('Enter');
  await field.fill('x');
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('aria-label', 'Ask Assistant');
  await page.keyboard.press('Escape');
  await expect(field).toHaveAttribute('aria-label', 'Search');
  await expect(page.locator('.ui-ask-bar')).toHaveAttribute('data-open', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ui-ask-bar')).not.toHaveAttribute('data-open');
  await expect(from).toBeFocused();
});

test('Lab Ask: the icon cell switches to asking, the chats stand as tabs, and what was not sent is kept', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  // Nothing moves under the pointer on switching: the cell and the field's start stay where they are.
  const place = async () => {
    const [cell, input] = [
      await page.locator('.ui-ask-cell').boundingBox(),
      await field.boundingBox(),
    ];
    return [cell!.x, cell!.y, input!.x, input!.y];
  };
  const searching = await place();
  await page.getByRole('button', { name: 'Searching: switch to asking' }).click();
  await expect(field).toHaveAttribute('aria-label', 'Ask Assistant');
  await expect.poll(place).toEqual(searching);
  await expect(page.getByRole('tab', { name: 'Berth figures' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  // The card keeps its height from chat to chat, and the handle at its top changes it.
  const bar = page.locator('.ui-ask-bar');
  await expect.poll(async () => (await bar.boundingBox())!.height).toBeGreaterThan(300);
  const before = (await bar.boundingBox())!.height;
  await page.getByRole('tab', { name: 'Quay works' }).click();
  await expect(page.getByRole('log', { name: 'Quay works' })).toBeVisible();
  await expect(field).toBeFocused();
  expect((await bar.boundingBox())!.height).toBe(before);
  await page.getByRole('separator', { name: 'Height of the conversation' }).focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await bar.boundingBox())!.height).toBe(before + 16);
  // The handle is hit above the card's edge too, so that it leaves the tabs free (AK8).
  const edge = (await bar.boundingBox())!;
  await page.mouse.move(edge.x + edge.width / 2, edge.y - 6);
  await page.mouse.down();
  await page.mouse.move(edge.x + edge.width / 2, edge.y - 38, { steps: 4 });
  await expect.poll(async () => (await bar.boundingBox())!.height).toBeGreaterThan(before + 16);
  await page.mouse.move(edge.x + edge.width / 2, edge.y - 6, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await bar.boundingBox())!.height).toBe(before + 16);
  await field.focus();
  // Arrows stand only where more tabs lie; the plus always.
  await expect(page.getByRole('button', { name: 'Earlier chats' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Later chats' }).click();
  await expect(page.getByRole('button', { name: 'Earlier chats' })).toBeVisible();
  await expect(field).toBeFocused();
  await page.getByRole('button', { name: 'New chat' }).click();
  await expect(page.getByRole('tab', { name: 'New chat' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(field).toBeFocused();
  // A new chat stands in a card of the same height, its tab in view.
  expect((await bar.boundingBox())!.height).toBe(before + 16);
  await expect(page.getByRole('tab', { name: 'New chat' })).toBeInViewport({ ratio: 0.9 });
  // Closing takes the tab away, not the chat: the neighbour stands, and search still finds it.
  await page.getByRole('tab', { name: 'New chat' }).locator('.ui-tab-close').click();
  await page.getByRole('tab', { name: 'Quay works' }).click();
  await page.getByRole('tab', { name: 'Quay works' }).locator('.ui-tab-close').click();
  await expect(page.getByRole('tab', { name: 'Quay works' })).toHaveCount(0);
  await expect(page.getByRole('tab', { selected: true })).toHaveText('Arrival plan');
  await expect(bar).toHaveAttribute('data-open', 'true');
  await expect(field).toBeFocused();
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCount(0);
  await field.fill('Where is the tower?');
  await expectAccessible(page);
  await page.locator('.lab-header').click();
  await expect(page.locator('.ui-ask-bar')).not.toHaveAttribute('data-open');
  await expect(field).toHaveValue('Where is the tower?');
  await field.click();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(page.getByRole('log')).toContainText('Where is the tower?');
});

test('Lab Ask: what goes with a question stands above the field, and how thoroughly is one icon', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  await page.getByRole('button', { name: 'Searching: switch to asking' }).click();
  const sent = page.getByRole('group', { name: 'Goes with the question' });
  await expect(sent).toContainText('Atlas');
  await page.locator('#ui-ask-para-1').click();
  await expect(sent).toContainText('Paragraph 2');
  await expect(field).toBeFocused();
  await page.getByRole('button', { name: 'Remove Atlas' }).click();
  await expect(sent).not.toContainText('Atlas');
  await expect(field).toBeFocused();
  await field.fill('/mark');
  await page.getByRole('option', { name: /Add paragraph 3/ }).click();
  await expect(sent).toContainText('Paragraph 3');
  // The choice unfolds in the card; the conversation gives up its room, so the card keeps its height.
  const card = page.locator('.ui-ask-bar');
  const tall = (await card.boundingBox())!.height;
  const thinking = page.getByRole('radiogroup', { name: 'Thinking' });
  await page.getByRole('button', { name: 'How thorough: Auto' }).click();
  await expect(thinking).toBeVisible();
  // Meanwhile what goes with the question is out of the way.
  await expect(sent).toBeHidden();
  await expect.poll(async () => (await card.boundingBox())!.height).toBe(tall);
  await thinking.getByText('Thorough').click();
  await expect(page.getByRole('button', { name: 'How thorough: Thorough' })).toBeVisible();
  await expect(field).toBeFocused();
  await page.getByRole('radiogroup', { name: 'Model' }).getByText('Stand-in B').click();
  await expect(field).toBeFocused();
  // More options than the row holds: arrows step through them.
  await expect(page.getByRole('button', { name: 'Model: earlier options' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Model: more options' }).click();
  await expect(page.getByRole('button', { name: 'Model: earlier options' })).toBeVisible();
  await expect(field).toBeFocused();
  // Choosing at the far end moves nothing but the row.
  const line = page.locator('.ui-ask-context');
  const left = (await line.boundingBox())!.x;
  await page.getByRole('radiogroup', { name: 'Model' }).getByText('Stand-in E').click();
  await expect(field).toBeFocused();
  expect((await line.boundingBox())!.x).toBe(left);
  await page.getByRole('button', { name: 'Model: earlier options' }).click();
  await page.getByRole('radiogroup', { name: 'Model' }).getByText('Stand-in B').click();
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(thinking).toBeHidden();
  await expect(sent).toBeVisible();
  await expect(card).toHaveAttribute('data-open', 'true');
  // With the keyboard the focus goes into the choice.
  await page.getByRole('button', { name: /How thorough/ }).press('Enter');
  await expect(thinking.getByRole('radio', { name: 'Thorough' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();
  await field.fill('What do these say?');
  await page.keyboard.press('Enter');
  const log = page.getByRole('log');
  await expect(log).toContainText('Thorough · Stand-in B');
  const read = log.getByRole('group', { name: 'Read for this answer' }).last();
  await expect(read.getByRole('button', { name: /Paragraph 3/ })).toBeVisible();
  await expect(sent).not.toContainText('Paragraph 2');
});

test('Lab Ask: the chat tells a person from the assistant, and what is referred to or attached from its words', async ({
  page,
}) => {
  const field = await takeAskBar(page);
  await page.getByRole('button', { name: 'Searching: switch to asking' }).click();
  const log = page.getByRole('log');
  await expect(log).toContainText('You');
  await expect(log).toContainText('Assistant');
  // Earlier exchanges wait, folded; they open where they stand.
  await expect(log.getByRole('button', { name: 'Source 3' })).toHaveCount(0);
  const earlier = log.getByRole('button', { name: /Where do the berth figures come from/ });
  await expect(earlier).toHaveAttribute('aria-expanded', 'false');
  await earlier.click();
  await expect(log.getByRole('group', { name: 'Sent along' }).first()).toContainText('Paragraph 1');
  // A number in the answer leads to the paragraph.
  await log.getByRole('button', { name: 'Source 3' }).click();
  await field.focus();
  const tab = (name: string) => page.getByRole('tab', { name }).click();
  await tab('Quay works');
  await expect(log.getByRole('button', { name: /Change to paragraph 2/ })).toContainText(
    'Discarded',
  );
  await tab('Arrival plan');
  await log.getByRole('button', { name: 'Tomorrow' }).click();
  await expect(log).toContainText('“Tomorrow”');
  await expect(log.getByRole('group', { name: 'Answer with' })).toHaveCount(0);
  await tab('Bulk carriers');
  await log.getByRole('button', { name: /Export the berth list/ }).click();
  await expect(log.getByRole('group', { name: 'berths.csv' })).toContainText('no file is made');
  await expectAccessible(page);
  await log.getByRole('button', { name: 'Try again' }).click();
  await expect(log.getByRole('group', { name: 'Not answered' })).toBeVisible();
  await tab('With Elliot');
  await expect(log).toContainText('Elliot Park');
  await expectAccessible(page);
  // A change waits, is applied in the Peek, and the chat says so.
  await field.fill('tighten it');
  await page.keyboard.press('Enter');
  const change = log.getByRole('button', { name: /Change to paragraph 2/ });
  await expect(change).toContainText('Waiting in the Peek');
  await page.getByRole('button', { name: 'Apply change' }).click();
  // Taken again, the card shows what has happened meanwhile.
  await field.click();
  await expect(change).toContainText('Applied');
});

// Point: telling an assistant what is meant by pointing at it, a proposal of the Lab.
const meant = (page: Page, id: string) => page.locator(`[data-point="${id}"]`);
// The video's player has a status of its own (its time).
const said = (page: Page) => page.locator('p[role="status"]');
async function pressOn(page: Page, target: Locator, dx = 0.5, dy = 0.5) {
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width * dx, box.y + box.height * dy);
}
async function openPoint(page: Page, wait = 'At once') {
  await page.goto('/lab.html?view=point');
  await select(page, 'Wait', wait);
}

test('Lab Point: while Option is held a press marks a thing and a press beside the things a place; letting go gives the field', async ({
  page,
}) => {
  await openPoint(page);
  await page.keyboard.down('Alt');
  // The first press shows an armed mode at once.
  await pressOn(page, meant(page, 'p2'));
  const below = (await meant(page, 'p4').boundingBox())!;
  await page.mouse.click(below.x - 16, below.y + below.height + 4);
  await expect(said(page)).toContainText('Marked: 1 Paragraph 2, 2 after Paragraph 4.');
  await page.keyboard.up('Alt');
  const field = page.locator('.ui-ask-input');
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-label', 'Tell Assistant');
  await expectAccessible(page);
  // A second press on a marked thing takes its mark away; the numbers keep their names.
  await page.keyboard.down('Alt');
  await pressOn(page, meant(page, 'p2'));
  await page.keyboard.up('Alt');
  await expect(said(page)).toContainText('Marked: 2 after Paragraph 4.');
  // Escape in the empty field lets go of the marks, one at a time.
  await page.keyboard.press('Escape');
  await expect(page.locator('.lab-point-mark')).toHaveCount(0);
  // A stretch of text chosen before the key goes down is what is meant.
  await meant(page, 'p3').evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
  });
  await page.keyboard.down('Alt');
  await expect(said(page)).toContainText('in Paragraph 3');
  await page.keyboard.up('Alt');
});

test('Lab Point: a drag marks what it covers; another key or leaving the window lets go of the mode', async ({
  page,
}) => {
  await openPoint(page);
  const first = (await meant(page, 'p1').boundingBox())!;
  const second = (await meant(page, 'p2').boundingBox())!;
  await page.keyboard.down('Alt');
  await page.mouse.move(first.x - 8, first.y + 4);
  await page.mouse.down();
  await page.mouse.move(second.x + 80, second.y + 8, { steps: 4 });
  // What the drag covers comes forward before the hand lets go.
  await expect(page.locator('.lab-point-front')).toHaveCount(2);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await expect(said(page)).toContainText('Marked: 1 Paragraph 1 and 1 more.');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  // Option with another key is a character or a shortcut, not pointing.
  await page.keyboard.down('Alt');
  await expect(page.locator('.lab-point-catch')).toHaveCount(1);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.lab-point-catch')).toHaveCount(0);
  await page.keyboard.up('Alt');
  await page.keyboard.down('Alt');
  await expect(page.locator('.lab-point-catch')).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.locator('.lab-point-catch')).toHaveCount(0);
  await page.keyboard.up('Alt');
  await expect(page.locator('.ui-ask-input')).not.toBeFocused();
});

test('Lab Point: a sentence about a mark comes back as a proposal on the thing, kept in the Peek or by its grip, or dropped', async ({
  page,
}) => {
  await openPoint(page);
  const tell = async (id: string) => {
    await page.keyboard.down('Alt');
    await pressOn(page, meant(page, id));
    await page.keyboard.up('Alt');
    await page.keyboard.type('shorten');
    await page.keyboard.press('Enter');
    await expect(said(page)).toContainText('one change proposed');
  };
  await tell('p1');
  const shorter =
    'The eastern quay was rebuilt in 2024. The work took fourteen months and closed two berths for most of that time.';
  await expect(meant(page, 'p1').locator('ins')).toHaveText(shorter);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Keep change' }).click();
  await expect(meant(page, 'p1')).toHaveText(shorter);

  // Pulled towards oneself the proposal is kept; a short pull falls back.
  await tell('p3');
  const grip = page.getByRole('button', { name: 'Keep the change in Paragraph 3' });
  const box = (await grip.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 10, { steps: 2 });
  await page.mouse.up();
  await expect(meant(page, 'p3').locator('ins')).toHaveCount(1);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 30, { steps: 3 });
  await page.mouse.up();
  await expect(meant(page, 'p3')).toHaveText(
    'Three shipping lines returned in the first quarter. A fourth is in talks.',
  );

  await tell('p5');
  await page.getByRole('button', { name: 'Drop change' }).click();
  await expect(meant(page, 'p5')).toHaveText(
    'The next step is the rail link. Its plan is due in spring, and the funding is open.',
  );
});

test('Lab Point: the contours of neighbouring proposals never touch', async ({ page }) => {
  await openPoint(page);
  const field = page.locator('.ui-ask-input');
  await field.click();
  await field.fill('shorten all');
  await page.keyboard.press('Enter');
  const contours = page.locator('.lab-point-contour');
  await expect(contours).toHaveCount(5);
  // The drawn line, its wave included, and its own width (2 px) on both sides.
  const boxes = await contours.evaluateAll((all) =>
    all.map((svg) => svg.querySelector('path')!.getBoundingClientRect()),
  );
  for (const [index, box] of boxes.slice(1).entries())
    expect(box.top, `contour ${index + 2}`).toBeGreaterThan(boxes[index].bottom + 2);
});

test('Lab Point: a run goes thing by thing; the thing in work is taken back, a sentence waits for the next step, and the run is stopped', async ({
  page,
}) => {
  await openPoint(page, '20 seconds');
  const field = page.locator('.ui-ask-input');
  await field.click();
  await field.fill('shorten all');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('working on Paragraph 1, 1 of 5');
  await expectAccessible(page);
  // The bar's own way to take it back; a press on the thing does the same.
  await page.getByRole('button', { name: 'Leave Paragraph 1 to me' }).click();
  await expect(said(page)).toContainText(
    'Left Paragraph 1 to you. Lab stand-in: working on Paragraph 2, 1 of 4',
  );
  await pressOn(page, meant(page, 'p2'));
  await expect(said(page)).toContainText(
    'Left Paragraph 2 to you. Lab stand-in: working on Paragraph 3, 1 of 3',
  );
  await page.keyboard.down('Alt');
  const last = (await meant(page, 'p5').boundingBox())!;
  await page.mouse.click(last.x - 16, last.y + last.height + 4);
  await page.keyboard.up('Alt');
  await page.keyboard.type('add a line here');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Waits for the next step: “add a line here”.');
  await page.getByRole('button', { name: /Assistant at work/ }).click();
  await expect(said(page)).toContainText('Stopped. What was done stays as a proposal.');
});

test('Lab Point: the cell latches the mode, the bar marks a thing by name, and Escape lets go step by step', async ({
  page,
}) => {
  await openPoint(page);
  // At rest a press on the cell takes the bar, as in Ask; the cell of a taken bar latches.
  await page.getByRole('button', { name: 'Latch pointing' }).click();
  await expect(page.locator('.lab-point-catch')).toHaveCount(0);
  await page.getByRole('button', { name: 'Latch pointing' }).click();
  await expect(page.locator('.lab-point-catch')).toHaveCount(1);
  await pressOn(page, meant(page, 'p2'));
  await expect(said(page)).toContainText('Marked: 1 Paragraph 2.');
  const field = page.locator('.ui-ask-input');
  await field.fill('@paragraph 4');
  await expect(page.getByRole('option', { name: /Paragraph 4/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Marked: 1 Paragraph 2, 2 Paragraph 4.');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('.lab-point-mark')).toHaveCount(0);
  await expect(page.locator('.lab-point-catch')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.lab-point-catch')).toHaveCount(0);
});

test('Lab Point: in the video a press marks a clip and a press on a lane a time, and the clip is moved there', async ({
  page,
}) => {
  await openPoint(page);
  await select(page, 'Medium', 'Video');
  const clip = page.locator('[data-clip="en2"]');
  const ruler = (await page.locator('.ui-timeline-ruler-lane').boundingBox())!;
  const lane = (await page.locator('.ui-timeline-lane').nth(1).boundingBox())!;
  await page.keyboard.down('Alt');
  await pressOn(page, clip);
  await page.mouse.click(ruler.x + 8.2 * 40, lane.y + lane.height / 2);
  await page.keyboard.up('Alt');
  await expect(said(page)).toContainText('Marked: 1 English 3, 2 English at 0:00:08.05.');
  await page.keyboard.type('move 1 there');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('one change proposed');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Keep change' }).click();
  const moved = (await clip.boundingBox())!;
  expect(Math.abs(moved.x - (ruler.x + 8.2 * 40))).toBeLessThan(2);
});

test('Lab Point: a fluid proposal sets when it is kept; the history keeps what was said and changed, and a change is undone by itself', async ({
  page,
}) => {
  await openPoint(page);
  const tell = async (id: string) => {
    await page.keyboard.down('Alt');
    await pressOn(page, meant(page, id));
    await page.keyboard.up('Alt');
    await page.keyboard.type('shorten');
    await page.keyboard.press('Enter');
    await expect(said(page)).toContainText('one change proposed');
  };
  await tell('p2');
  // The fluid form is the default: the proposal is drawn by a contour, not by the straight line.
  await expect(page.locator('.lab-point-contour')).toHaveCount(1);
  await expect(page.locator('.lab-point-front[data-fresh]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Keep change' }).click();
  await expect(page.locator('.lab-point-contour')).toHaveCount(0);
  await tell('p4');
  await page.getByRole('button', { name: 'Keep change' }).click();

  await page.getByRole('button', { name: 'History' }).first().click();
  const lines = page.locator('.lab-point-history > li');
  await expect(lines.first()).toHaveText(/^You Kept: Paragraph 4 shorter, by Assistant/);
  await expect(lines.nth(2)).toHaveText('You “shorten”, with 1 Paragraph 4');
  await expect(lines.last()).toContainText('Start The report as it was');
  await expectAccessible(page);
  // The older change is undone by itself; the newer one stays.
  await page.getByRole('button', { name: 'Undo Paragraph 2 shorter' }).click();
  await expect(meant(page, 'p2')).toHaveText(
    'Since the reopening the cranes run on shore power. Noise at night fell below the limit for the first time, which the neighbours had asked for since 2019.',
  );
  await expect(meant(page, 'p4')).toHaveText(
    'The pilots report shorter waiting times at the entrance.',
  );
  await expect(lines.first()).toHaveText(/^You Undid: Paragraph 2 shorter/);
  // Mod+Z outside a field undoes the newest change that can be undone.
  await page.keyboard.press('ControlOrMeta+z');
  await expect(meant(page, 'p4')).toHaveText(
    'The pilots report shorter waiting times at the entrance. They also report more small craft in the fairway on weekends.',
  );
});

test('Lab Point: an undo that would meet a later change is closed and going back is offered; a mark filters the history', async ({
  page,
}) => {
  await openPoint(page);
  const tell = async (id: string) => {
    await page.keyboard.down('Alt');
    await pressOn(page, meant(page, id));
    await page.keyboard.up('Alt');
    await page.keyboard.type('shorten');
    await page.keyboard.press('Enter');
    await expect(said(page)).toContainText('one change proposed');
    await page.getByRole('button', { name: 'Keep change' }).click();
  };
  await tell('p2');
  await tell('p2');
  await tell('p5');
  await expect(meant(page, 'p2')).toHaveText('Since the reopening the cranes run.');
  await page.getByRole('button', { name: 'History' }).first().click();
  const first = page
    .locator('.lab-point-history > li')
    .filter({ hasText: 'Kept: Paragraph 2' })
    .last();
  await expect(first).toContainText('A later change or a proposal builds on it.');
  await expect(first.getByRole('button', { name: /^Undo/ })).toHaveCount(0);
  await first.getByRole('button', { name: /^Back to here/ }).click();
  await expect(meant(page, 'p2')).toHaveText('Since the reopening the cranes run on shore power.');
  // Going back is a line of its own: what came between stays in the history.
  await expect(page.locator('.lab-point-history > li').first()).toHaveText(
    /^You Back to: Kept: Paragraph 2 shorter/,
  );
  await expect(
    page.locator('.lab-point-history > li').filter({ hasText: 'Kept: Paragraph 5' }),
  ).toHaveCount(1);
  // What is marked filters the history to the lines about it.
  await page.keyboard.down('Alt');
  await pressOn(page, meant(page, 'p5'));
  await page.keyboard.up('Alt');
  // The Inspector of the Peek closed when the work was pressed; opened again it shows the marked thing's lines.
  await page.getByRole('button', { name: 'History' }).first().click();
  await expect(page.getByText('What concerns Paragraph 5')).toBeVisible();
  await expect(
    page.locator('.lab-point-history > li').filter({ hasText: '“shorten”, with 1 Paragraph 2' }),
  ).toHaveCount(0);
});

test.describe('Lab Point on touch', () => {
  test.use({ hasTouch: true });
  test('the edge held by one finger lets the other mark; letting go gives the field', async ({
    page,
  }) => {
    await openPoint(page);
    await select(page, 'Hold on touch', 'An edge');
    const edge = (await page.locator('.lab-point-edge').boundingBox())!;
    const target = (await meant(page, 'p4').boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const hold = { x: edge.x + edge.width / 2, y: edge.y + edge.height / 2, id: 1 };
    const tap = { x: target.x + 40, y: target.y + 8, id: 2 };
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [hold] });
    await expect(page.locator('.lab-point-edge[data-held]')).toHaveCount(1);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [hold, tap] });
    // `touchEnd` names the finger that lifts.
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [tap] });
    await expect(said(page)).toContainText('Marked: 1 Paragraph 4.');
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [hold] });
    await expect(page.locator('.ui-ask-input')).toBeFocused();
  });
});
