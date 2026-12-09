import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { check } from './product-check.mjs';

const product = () => {
  const dir = mkdtempSync(join(tmpdir(), 'lun-product-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src/tokens.css'), ':root { --brand: #FF0000; --pad: 12px; }\n');
  writeFileSync(join(dir, 'src/view.css'), '.a { color: var(--brand); padding: var(--pad); }\n');
  return join(dir, 'src');
};

test('a product that takes every value from tokens passes', () => {
  const src = product();
  assert.deepEqual(check(src, [join(src, 'tokens.css')]), []);
  assert.equal(check(src).length, 1, 'without naming the token file it is a raw value');
});

test('a raw colour, a raw length and two primary actions are found', () => {
  const src = product();
  writeFileSync(join(src, 'bad.css'), '.b { color: #123456; margin: 7px; }\n');
  writeFileSync(
    join(src, 'View.tsx'),
    `<Button variant="primary" />\n<Button variant="primary" />\n`,
  );
  const found = check(src, [join(src, 'tokens.css')]);
  assert.equal(found.length, 2);
  assert.ok(found.some((line) => line.includes('2 primary actions')));
});

test('what 0.9 removed is found: an older measure, Tag, ActionList surface, TextField error', () => {
  const src = product();
  writeFileSync(
    join(src, 'old.tsx'),
    [
      "import { Tag } from '@lun-ds/ui';",
      "const a = { padding: 'var(--field-height)', gap: 'var(--gap)' };",
      '<ActionList surface="block" />',
      '<TextField error="x" />',
      "const fine = 'var(--gap-group)';",
    ].join('\n'),
  );
  const found = check(src, [join(src, 'tokens.css')]);
  assert.equal(found.length, 4);
  assert.ok(!found.some((line) => line.includes(':5:')), '--gap-group is not --gap');
});
