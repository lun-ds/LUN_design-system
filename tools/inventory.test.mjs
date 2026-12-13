import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, generate, isAlpha, statusOf } from './inventory.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const src = join(root, 'packages/ui/src');

/** Every `.tsx` module an index exports, following `export … from './x'` into folders with an `index.ts`. */
export function exportedComponentModules(index) {
  const modules = [];
  for (const [, from] of readFileSync(index, 'utf8').matchAll(/^export [^;]*?from '(\.[^']+)'/gm)) {
    const target = resolve(dirname(index), from);
    if (existsSync(`${target}.tsx`)) modules.push(`${target}.tsx`);
    else if (existsSync(join(target, 'index.ts')))
      modules.push(...exportedComponentModules(join(target, 'index.ts')));
  }
  return modules;
}

const rowNames = (text) => new Set([...text.matchAll(/^\| (\w[\w-]*) \|/gm)].map((m) => m[1]));
const countIn = (text, heading) => Number(text.match(new RegExp(`${heading} \\((\\d+)`))?.[1]);
const rowsUnder = (text, heading) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(heading)) ?? '';
  return section
    .split('\n')
    .filter(
      (line) =>
        /^\| \w/.test(line) && !line.startsWith('| Module') && !line.startsWith('| Component'),
    ).length;
};

test('stable needs every check to pass', () => {
  assert.equal(statusOf({ axe: 'pass', screenshot: 'pass', keyboard: 'pass' }), 'stable');
  assert.equal(statusOf({ axe: 'known', screenshot: 'pass', keyboard: 'pass' }), 'beta');
  assert.equal(statusOf({ axe: 'pass', screenshot: 'fail', keyboard: 'pass' }), 'beta');
  assert.equal(statusOf({ axe: 'pass', keyboard: 'pass' }), 'beta');
  assert.equal(statusOf(undefined), 'beta');
});

test('every component module that packages/ui/src/index.ts exports has a row', () => {
  const rows = rowNames(generate());
  const modules = exportedComponentModules(join(src, 'index.ts'));
  assert.ok(modules.length > 0);
  const missing = modules
    .map((file) => file.replace(/^.*[\\/]/, '').replace('.tsx', ''))
    .filter((name) => !rows.has(name));
  assert.deepEqual(missing, [], `modules without an inventory row: ${missing.join(', ')}`);
});

test('every Stage template has a row', () => {
  const rows = rowNames(generate());
  const templates = readdirSync(join(src, 'templates'))
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => file.replace('.tsx', ''));
  assert.deepEqual(
    templates.filter((name) => !rows.has(name)),
    [],
  );
});

test('each count in a heading equals the rows below it', () => {
  const text = generate();
  for (const heading of [
    '@lun-ds/ui controls',
    '@lun-ds/ui Stage templates',
    '@lun-ds/ui shell frame',
  ]) {
    assert.equal(countIn(text, heading), rowsUnder(text, heading), heading);
  }
});

test('a failing check turns a module back to beta in the table', () => {
  const input = {
    ui: [{ name: 'Button', exports: ['Button'] }],
    templates: [],
    alpha: [],
  };
  const ok = { pages: { button: { axe: 'pass', screenshot: 'pass', keyboard: 'pass' } } };
  const bad = { pages: { button: { axe: 'pass', screenshot: 'fail', keyboard: 'pass' } } };
  assert.match(build({ ...input, status: ok }), /\| Button \| `Button` \| stable \|/);
  assert.match(build({ ...input, status: bad }), /\| Button \| `Button` \| beta \|/);
});

test('a part tagged @alpha stays alpha whatever the gate proves', () => {
  const pass = { axe: 'pass', screenshot: 'pass', keyboard: 'pass' };
  assert.equal(statusOf(pass, true), 'alpha');
  assert.equal(statusOf(pass, false), 'stable');
  assert.ok(isAlpha('/**\n * A colour.\n * @alpha\n */\nexport function ColorField() {}'));
  // A tag on a prop, which is not an export, does not make the component alpha.
  assert.ok(
    !isAlpha(
      'type P = {\n  /** @alpha */\n  a?: string;\n};\n/** A track. */\nexport function Timeline() {}',
    ),
  );
});

test('the gallery manifest marks exactly the modules that carry @alpha', () => {
  const manifest = readFileSync(new URL('../gallery/src/manifest.ts', import.meta.url), 'utf8');
  const marked = [...manifest.matchAll(/source: '(\w+)',[^}]*?alpha: true/g)]
    .map((m) => m[1])
    .sort();
  const tagged = readdirSync(new URL('../packages/ui/src/', import.meta.url))
    .filter((f) => f.endsWith('.tsx'))
    .filter((f) =>
      isAlpha(readFileSync(new URL(`../packages/ui/src/${f}`, import.meta.url), 'utf8')),
    )
    .map((f) => f.replace('.tsx', ''))
    .sort();
  assert.deepEqual(marked, tagged);
});
