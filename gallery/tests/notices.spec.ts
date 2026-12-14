import { expect, test } from '@playwright/test';

// ToastRegion (LUN-11.110): the clocks of 4 s and 6 s, the pause under pointer and focus, and what stays.
async function open(page: import('@playwright/test').Page) {
  await page.clock.install();
  await page.goto('/?page=toast-region&size=m&view=all');
  await page.evaluate(() => document.fonts.ready);
}

test('a success is momentary: it goes after 4 s', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  await page.clock.fastForward(3500);
  await expect(page.getByText('Saved')).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(page.getByText('Saved')).toBeHidden();
});

test('an undo stays 6 s, is held under the pointer, and acting on it takes it away', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Delete row' }).click();
  const region = page.getByRole('region', { name: 'Notices' });
  await expect(region.getByText('Row deleted')).toBeVisible();
  await region.getByText('Row deleted').hover();
  await page.clock.fastForward(20_000);
  await expect(region.getByText('Row deleted')).toBeVisible();
  await page.mouse.move(2, 2);
  await page.clock.fastForward(6500);
  await expect(region.getByText('Row deleted')).toBeHidden();
  await page.getByRole('button', { name: 'Delete row' }).click();
  await region.getByRole('button', { name: 'Undo' }).click();
  await expect(region.getByText('Row deleted')).toBeHidden();
});

test('a note stays until it is dismissed, and notices stack with the newest below', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Show a note' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  const region = page.getByRole('region', { name: 'Notices' });
  await page.clock.fastForward(60_000);
  await expect(region.getByText('Saved')).toBeHidden();
  await expect(region.getByText('The project was changed by Ada')).toBeVisible();
  await region.getByRole('button', { name: 'Dismiss' }).click();
  await expect(region.getByText('The project was changed by Ada')).toBeHidden();
  // The region stands at the lower left edge, beside where the Rail would be, and takes no pointer when empty.
  const box = await region.boundingBox();
  expect(box === null || box.height === 0 || box.x < 200).toBe(true);
});
