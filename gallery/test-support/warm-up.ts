import { chromium, type FullConfig } from '@playwright/test';

/**
 * The development server bundles a page's dependencies on its first load and then reloads the page once. A test that is the first to
 * open a page would be cut off by that reload, so every page of the gallery is opened once before the tests begin.
 */
export default async function warmUp(config: FullConfig) {
  const base = config.projects[0]!.use.baseURL!;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const path of [
    '/',
    '/?page=button&size=m&view=all',
    '/shell.html',
    '/lab.html',
    '/stages.html',
    '/graph.html',
    '/video.html',
    '/table.html',
    '/web.html',
    '/web.html?page=components',
    '/web.html?page=site',
  ]) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
  }
  await browser.close();
}
