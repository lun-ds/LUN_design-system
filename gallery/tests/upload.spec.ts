import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// FileUpload (LUN-11.111): files dragged onto the surface are added, and the surface shows that it takes them. A real file is dropped
// through the browser's own drag events (Chromium); a synthetic DataTransfer has no file system entry and React Aria skips it.
test('files dropped on the surface are listed, and a cross takes one away', async ({ page }) => {
  await page.goto('/?page=file-upload&size=m&view=all');
  await page.evaluate(() => document.fonts.ready);
  const path = test.info().outputPath('story.pdf');
  writeFileSync(path, 'hello');
  const zone = page.locator('.ui-upload-zone');
  const box = (await zone.boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const data = { items: [], files: [path], dragOperationsMask: 1 };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchDragEvent', { type: 'dragEnter', ...at, data });
  await cdp.send('Input.dispatchDragEvent', { type: 'dragOver', ...at, data });
  await expect(zone).toHaveAttribute('data-drop-target', 'true');
  await cdp.send('Input.dispatchDragEvent', { type: 'drop', ...at, data });
  await expect(page.getByText('story.pdf')).toBeVisible();
  await expect(zone).not.toHaveAttribute('data-drop-target');
  await page.getByRole('button', { name: 'Remove story.pdf' }).click();
  await expect(page.getByText('story.pdf')).toBeHidden();
});
