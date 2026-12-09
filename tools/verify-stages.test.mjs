import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NPM_STAGES, stageList } from './verify-stages.mjs';

const scripts = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
).scripts;
const labels = (options) => stageList(options).map((stage) => stage.label);

test('the full list runs every check, with Playwright before the inventory', () => {
  const all = labels();
  for (const label of [
    'format',
    'lint',
    'typecheck',
    'tokens:check',
    'check:rules',
    'workspace tests',
    'link check',
    'licence check',
    'pack:all',
    'check:consumer',
    'playwright',
    'inventory',
  ])
    assert.ok(all.includes(label), label);
  assert.ok(all.indexOf('playwright') < all.indexOf('inventory'));
  assert.ok(all.indexOf('build') < all.indexOf('workspace tests'));
  assert.ok(all.indexOf('build') < all.indexOf('typecheck'));
  assert.ok(all.indexOf('pack:all') < all.indexOf('check:consumer'));
});

test('--quick leaves out Playwright and nothing else', () => {
  assert.deepEqual(
    labels(),
    labels({ quick: true }).flatMap((label, i, quickList) =>
      i === quickList.indexOf('inventory') ? ['playwright', label] : [label],
    ),
  );
  assert.ok(!labels({ quick: true }).includes('playwright'));
});

test('every stage runs a script or command that exists', () => {
  for (const { args, label } of NPM_STAGES) {
    if (args[0] === 'run') assert.ok(scripts[args[1]], `${label}: no script ${args[1]}`);
    else assert.equal(args[0], 'test', label);
  }
  assert.equal(new Set(labels()).size, labels().length, 'labels are unique');
});
