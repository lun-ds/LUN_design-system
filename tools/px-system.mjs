// The one px system (LUN-17.31). Two promises the gate keeps:
//   1. every measure of the system is a multiple of 4 px at every size;
//   2. the older measures are gone (2026-12-06): none is defined in the desktop tokens and no stylesheet of the package or
//      the gallery uses one.
// node tools/px-system.mjs --list   prints the current uses.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = [
  join(root, 'packages/ui/src'),
  join(root, 'packages/web/src'),
  join(root, 'gallery/src'),
];

export const SYSTEM = [
  'control-height',
  'control-line-height',
  'control-inset',
  'control-gap',
  'control-between',
  'gap-group',
  'gap-section',
  'pad-settings',
  'rail-width',
  'rail-pad',
  'shell-edge',
  'shell-gap',
];
export const OLDER = [
  'field-height',
  'legacy-inset',
  'target-min',
  'gap',
  'gap-compact',
  'pad-block',
  'icon-rail',
  'icon-list',
];

/** The values of the system's measures per size scope that are off the grid, as `size --token: value`. */
export function offGrid(tokensCss) {
  const errors = [];
  for (const [, selector, body] of tokensCss.matchAll(
    /^(:root|\[data-density='\w+'\]) \{([^}]*)\}/gm,
  ))
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*(\d+(?:\.\d+)?)px;/g))
      if (SYSTEM.includes(name) && Number(value) % 4 !== 0)
        errors.push(`${selector} --${name}: ${value}px`);
  return errors;
}

function stylesheets(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'assets' ? [] : stylesheets(path);
    return entry.name.endsWith('.css') && entry.name !== 'tokens.css' ? [path] : [];
  });
}

/** How often each stylesheet of the package and the gallery uses an older measure. */
export function olderUses(folders = source) {
  const uses = {};
  for (const folder of [folders].flat())
    for (const file of stylesheets(folder).sort()) {
      const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      const count = OLDER.reduce((sum, name) => sum + css.split(`var(--${name})`).length - 1, 0);
      if (count) uses[relative(root, file)] = count;
    }
  return uses;
}

/** The older measures the desktop tokens still define. */
export function olderDefined(tokensCss) {
  return OLDER.filter((name) => new RegExp(`^\\s*--${name}:`, 'm').test(tokensCss));
}

/** The token files of every medium that use or define an older measure. */
export function olderInKit() {
  const found = [];
  for (const entry of readdirSync(join(root, 'tokens'))) {
    const text = readFileSync(join(root, 'tokens', entry), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    if (
      OLDER.some(
        (name) => text.includes(`var(--${name})`) || new RegExp(`^\\s*--${name}:`, 'm').test(text),
      )
    )
      found.push(`tokens/${entry}`);
  }
  return found.sort();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(olderUses(), null, 2));
