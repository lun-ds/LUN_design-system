import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OLDER, offGrid, olderDefined, olderInKit, olderUses } from './px-system.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('every measure of the one px system is on the 4 px grid at every size', () => {
  assert.deepEqual(offGrid(read('../packages/ui/src/tokens.css')), []);
});

test('an off-grid measure of the system is found', () => {
  assert.deepEqual(offGrid(':root {\n  --control-inset: 10px;\n  --gap: 6px;\n}'), [
    ':root --control-inset: 10px',
  ]);
});

test('no stylesheet of the package or the gallery uses an older measure, and the desktop tokens define none', () => {
  assert.deepEqual(olderUses(), {});
  assert.deepEqual(olderDefined(read('../packages/ui/src/tokens.css')), []);
});

test('the tokens of every medium use and define none either', () => {
  assert.deepEqual(olderInKit(), []);
});

test('the fields, the select, the facts, the action rows, the segments and the tabs use no older measure', () => {
  const css = read('../packages/ui/src/controls.css');
  const part = (from, to) => css.slice(css.indexOf(from), css.indexOf(to, css.indexOf(from)));
  const converted =
    part('/* Fields (LUN-11.3', '.ui-label {\n  font-size') +
    part('/* A select is pressed', '/* Splitter') +
    part('/* Facts (LUN-11.84)', '.ui-action-keys {') +
    part('/* Rows that each start one action', '/* The segmented control') +
    part('/* The segmented control', '/* Tabs stand apart') +
    part('/* Tabs stand apart', '.ui-tab-panel {') +
    part('/* The additions to a field', '/* The slim scrollbar of a field');
  assert.ok(converted.length > 4000);
  for (const name of OLDER) assert.ok(!converted.includes(`var(--${name})`), name);
});
