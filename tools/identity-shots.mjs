// The pictures of the identity decks (identity/html/img): every one is a photograph of the current packages, taken from the gallery,
// so a deck never shows a component that the package does not draw. Run after a component changes its look:
//   node tools/identity-shots.mjs
// The pictures under img/ref are not made here: they are the kept views of the reference prototypes, which are no longer in the tree.
/* global document, window, fetch, setTimeout */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = join(root, 'identity/html/img');
const base = 'http://127.0.0.1:5199';

/** name, address, what to photograph (a selector; the first match), and the window's width. */
const component = (name, page, size = 'm', view = 'all', first = false) => ({
  name,
  url: `/?page=${page}&size=${size}&view=${view}`,
  // The specimens of the first state, or only the first of them where one fills a slide by itself.
  selector: first ? '.gallery-specimen' : '.gallery-state:first-of-type .gallery-specimen',
  union: !first,
  width: 1280,
});
export const SHOTS = [
  component('button', 'button'),
  component('switch', 'switch'),
  component('segmented-control', 'segmented-control'),
  component('text-field', 'text-field'),
  component('checkbox', 'checkbox'),
  component('radio-group', 'radio-group'),
  component('select', 'select'),
  component('search-field', 'search-field'),
  component('anchor-bar', 'anchor-bar'),
  component('person-row', 'person-row'),
  component('tabs', 'tabs'),
  {
    name: 'dialog',
    url: '/?page=dialog-host&size=m&view=open-dialog',
    selector: 'body',
    width: 1280,
    height: 720,
    viewport: true,
  },
  component('stepper', 'stepper'),
  component('workspace-path', 'workspace-path'),
  component('data-table', 'data-table', 'm', 'all', true),
  component('alert', 'alert'),
  component('toast', 'toast'),
  component('progress-ring', 'progress-ring'),
  component('empty-state', 'empty-state'),
  component('widget-grid', 'widget-grid', 'm', 'all', true),
  component('graph-canvas', 'graph-canvas', 'm', 'all', true),
  component('status-list', 'status-list'),
  component('value-list', 'value-list'),
  component('shortcut-field', 'shortcut-field'),
  component('shell-frame', 'shell-frame', 'l', 'all', true),
  component('rail-frame', 'rail-frame', 'l', 'all', true),
  component('peek-frame', 'peek-frame', 'l', 'all', true),
  component('inspector-frame', 'inspector-frame', 'l', 'all', true),
  component('stage-steps', 'stage-steps', 'l', 'all', true),
  component('stage-sections', 'stage-sections', 'l', 'all', true),
  component('player', 'player', 'm', 'all', true),
  component('timeline', 'timeline', 'm', 'all', true),
  component('button-xs', 'button', 'xs'),
  component('button-s', 'button', 's'),
  component('button-l', 'button', 'l'),
  component('stage-frame', 'stage-frame', 'l', 'all', true),
  { name: 'web-reel', url: '/web.html?page=site', selector: '.lun-reel', width: 1440 },
  {
    name: 'web-menu',
    url: '/web.html?page=site',
    selector: 'body',
    width: 1440,
    height: 900,
    viewport: true,
    click: 'open menu',
  },
  { name: 'web-cards', url: '/web.html?page=components', selector: '.web-cards', width: 1280 },
  { name: 'web-footer', url: '/web.html?page=components', selector: '.lun-footer', width: 1280 },
  { name: 'web-fields', url: '/web.html?page=components', selector: '.web-form', width: 1280 },
  { name: 'web-video', url: '/web.html?page=components', selector: '.lun-video', width: 1280 },
  { name: 'web-article', url: '/web.html?page=components', selector: '.lun-article', width: 1280 },
  {
    name: 'web-site',
    url: '/web.html?page=site',
    selector: 'body',
    width: 1440,
    height: 900,
    viewport: true,
  },
  {
    name: 'web-site-phone',
    url: '/web.html?page=site',
    selector: 'body',
    width: 390,
    height: 844,
    viewport: true,
  },
  {
    name: 'web-header-float',
    url: '/web.html?page=header-demo&scroll=float',
    selector: 'body',
    width: 1280,
    height: 800,
    viewport: true,
    scroll: 600,
  },
];

async function reachable() {
  try {
    return (await fetch(base)).ok;
  } catch {
    return false;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(out, { recursive: true });
  let server;
  if (!(await reachable())) {
    server = spawn('npm', ['run', 'gallery'], { cwd: root, stdio: 'ignore' });
    for (let i = 0; i < 60 && !(await reachable()); i++)
      await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch();
  let failed = 0;
  for (const shot of SHOTS) {
    const page = await browser.newPage({
      viewport: { width: shot.width, height: shot.height ?? 900 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    try {
      await page.goto(base + shot.url, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      if (shot.scroll) await page.evaluate((y) => window.scrollTo(0, y), shot.scroll);
      if (shot.click) await page.getByRole('button', { name: shot.click }).click();
      await page.waitForTimeout(300);
      const path = join(out, `${shot.name}.png`);
      if (shot.viewport) await page.screenshot({ path });
      else if (shot.union) {
        // One picture of all the specimens of the state, without the empty rest of the row.
        const clip = await page.locator(shot.selector).evaluateAll((all) => {
          const boxes = all.map((el) => el.getBoundingClientRect());
          const x = Math.min(...boxes.map((b) => b.left)) - 16;
          const y = Math.min(...boxes.map((b) => b.top)) - 4 + window.scrollY;
          const right = Math.max(...boxes.map((b) => b.right)) + 16;
          const bottom = Math.max(...boxes.map((b) => b.bottom)) + 16 + window.scrollY;
          return {
            x: Math.max(x, 0),
            y: Math.max(y, 0),
            width: right - Math.max(x, 0),
            height: bottom - Math.max(y, 0),
          };
        });
        await page.screenshot({ path, clip, fullPage: true });
      } else await page.locator(shot.selector).first().screenshot({ path });
      console.log(`wrote identity/html/img/${shot.name}.png`);
    } catch (error) {
      failed++;
      console.error(`${shot.name}: ${String(error).split('\n')[0]}`);
    }
    await page.close();
  }
  await browser.close();
  server?.kill();
  process.exit(failed ? 1 : 0);
}
