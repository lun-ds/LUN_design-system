// The identity as PDF (identity/pdf): every deck of identity/html printed with one slide to a page of 1920 by 1080 px.
//   node tools/identity-pdf.mjs            writes identity/pdf/<deck>.pdf
//   node tools/identity-pdf.mjs --shots D  also writes one PNG per slide to the folder D (to look at them)
// The decks load nothing from outside the repository, so this needs no network.
/* global document */
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const html = join(root, 'identity/html');
const pdf = join(root, 'identity/pdf');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export const decks = () =>
  readdirSync(html)
    .filter((file) => /^\d\d-.*\.html$/.test(file))
    .sort();
/** The number of pages of a PDF that Chromium wrote. */
export const pages = (bytes) =>
  (bytes.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
export const slides = (deck) =>
  (readFileSync(join(html, deck), 'utf8').match(/<section\b/g) ?? []).length;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const shots = process.argv.includes('--shots')
    ? process.argv[process.argv.indexOf('--shots') + 1]
    : null;
  const server = createServer((request, response) => {
    const path = join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (!path.startsWith(root) || !existsSync(path) || statSync(path).isDirectory()) {
      response.writeHead(404);
      return response.end();
    }
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    response.end(readFileSync(path));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  mkdirSync(pdf, { recursive: true });
  if (shots) mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const outside = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(base) && !request.url().startsWith('data:'))
      outside.push(request.url());
  });
  let failed = 0;
  for (const deck of decks()) {
    await page.goto(`${base}/identity/html/${deck}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ media: 'print' });
    const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    const name = deck.replace('.html', '.pdf');
    writeFileSync(join(pdf, name), bytes);
    const want = slides(deck);
    const got = pages(bytes);
    if (got !== want) failed++;
    console.log(
      `${got === want ? 'wrote' : 'WRONG'} identity/pdf/${name}: ${got} pages, ${want} slides`,
    );
    if (shots) {
      const all = page.locator('main.deck > section');
      for (let i = 0; i < want; i++)
        await all.nth(i).screenshot({
          path: join(shots, `${deck.slice(0, 2)}-${String(i + 1).padStart(2, '0')}.png`),
        });
    }
    await page.emulateMedia({ media: 'screen' });
  }
  await browser.close();
  server.close();
  if (outside.length)
    console.error(`loaded from outside the repository:\n  ${[...new Set(outside)].join('\n  ')}`);
  process.exit(failed || outside.length ? 1 : 0);
}
