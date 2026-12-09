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

/**
 * A scene: one or several specimens of a gallery page alone, without the gallery's heading and captions (`scene` in
 * gallery/src/main.tsx), or a composition of gallery/src/identity-scenes.tsx. `labels` are the specimens' labels, or their beginnings.
 */
const scene = (name, page, size, labels, state) => ({
  name,
  url: `/?page=${page}&size=${size}&scene=${encodeURIComponent(labels.join('|'))}${state ? `&state=${state}` : ''}`,
  selector: '.gallery-scene .gallery-specimen',
  union: true,
  width: 1280,
});
const composed = (name, size = 'm') => ({
  name,
  url: `/?size=${size}&scene=${name}`,
  selector: '.gallery-scene .gallery-specimen',
  union: true,
  width: 1280,
});
const web = (name, page, selector) => ({
  name,
  url: `/web.html?page=${page}`,
  selector,
  width: 1280,
});
const buttons = ['primary', 'solid', 'ghost', 'text'];
export const SHOTS = [
  scene('buttons', 'button', 'm', ['ghost', 'primary', 'solid', 'danger', 'text', 'floating']),
  scene('buttons-xs', 'button', 'xs', buttons),
  scene('buttons-s', 'button', 's', buttons),
  scene('buttons-m', 'button', 'm', buttons),
  scene('buttons-l', 'button', 'l', buttons),
  scene('switch', 'switch', 'm', ['Switch']),
  scene('switch-on', 'switch', 'm', ['Switch'], 'selected'),
  scene('segmented-control', 'segmented-control', 'm', ['words']),
  scene('anchor-bar', 'anchor-bar', 'l', ['Closed']),
  scene('text-field', 'text-field', 'm', ['The name moves']),
  scene('text-field-states', 'text-field', 'm', ['With a shown name']),
  scene('checkbox', 'checkbox', 'm', ['mixed']),
  scene('radio-group', 'radio-group', 'm', ['single choice']),
  scene('person-row', 'person-row', 'm', ['a list of people']),
  scene('tabs', 'tabs', 'm', ['Closable']),
  scene('toast', 'toast', 'm', ['Toast']),
  scene('workspace-path', 'workspace-path', 'm', ['a path']),
  scene('stepper', 'stepper', 'm', ['vertical']),
  scene('data-table', 'data-table', 'm', ['text side by side']),
  scene('alert', 'alert', 'm', ['warning']),
  scene('progress-ring', 'progress-ring', 'm', ['measured']),
  scene('empty-state', 'empty-state', 'm', ['EmptyState']),
  scene('graph-canvas', 'graph-canvas', 'm', ['data: typed ports']),
  scene('shell', 'shell-frame', 'l', ['Workspace, Inspector open from the Peek']),
  scene('shell-rest', 'shell-frame', 'l', ['Workspace, Inspector closed']),
  scene('shell-stage', 'shell-frame', 'l', ['Stage over a Workspace']),
  scene('rail', 'rail-frame', 'l', ['Stage with steps']),
  scene('inspector', 'inspector-frame', 'l', ['Fixed']),
  composed('one-action'),
  composed('on-inverts'),
  composed('chosen-and-action'),
  // The Dialog alone, as it stands over its scrim.
  {
    name: 'dialog',
    url: '/?page=dialog-host&size=m&view=open-dialog',
    selector: '.ui-dialog',
    width: 1280,
    // Alone, without the scrim it stands over: its round corners stay clear.
    css: '.ui-dialog-overlay { background: transparent !important } html, body { background: transparent !important }',
    clear: true,
  },
  web('web-card', 'components', '.web-cards .lun-project-card'),
  web('web-footer', 'components', '.lun-footer'),
  web('web-fields', 'components', '.web-form'),
  web('web-video', 'components', '.lun-video'),
  web('web-article', 'components', '.lun-article'),
  { name: 'web-reel', url: '/web.html?page=site', selector: '.lun-reel', width: 1440 },
  {
    name: 'web-site',
    url: '/web.html?page=site',
    selector: 'body',
    width: 1440,
    height: 900,
    viewport: true,
  },
  {
    name: 'web-menu',
    url: '/web.html?page=site',
    selector: 'body',
    width: 1440,
    height: 900,
    viewport: true,
    click: 'open menu',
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
      if (shot.css) await page.addStyleTag({ content: shot.css });
      await page.waitForTimeout(300);
      const path = join(out, `${shot.name}.png`);
      if (shot.viewport) await page.screenshot({ path });
      else if (shot.union) {
        // One picture of all the specimens of the state, without the empty rest of the row.
        const clip = await page.locator(shot.selector).evaluateAll((all) => {
          const boxes = all.map((el) => el.getBoundingClientRect());
          const x = Math.min(...boxes.map((b) => b.left)) - 12;
          const y = Math.min(...boxes.map((b) => b.top)) - 12 + window.scrollY;
          const right = Math.max(...boxes.map((b) => b.right)) + 12;
          const bottom = Math.max(...boxes.map((b) => b.bottom)) + 12 + window.scrollY;
          return {
            x: Math.max(x, 0),
            y: Math.max(y, 0),
            width: right - Math.max(x, 0),
            height: bottom - Math.max(y, 0),
          };
        });
        await page.screenshot({ path, clip, fullPage: true });
      } else
        await page
          .locator(shot.selector)
          .first()
          .screenshot({ path, omitBackground: Boolean(shot.clear) });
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
