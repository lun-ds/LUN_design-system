import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = (name) => readFileSync(new URL(name, dist), 'utf8');

test('every exported file exists', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const target of Object.values(pkg.exports)) {
    if (target.includes('*') || target.endsWith('package.json')) continue;
    assert.ok(existsSync(new URL(target.replace('./dist/', ''), dist)), target);
  }
});

test('the semantic roles and modes of the core are present', () => {
  const colors = read('colors.css');
  for (const role of [
    '--surface-page',
    '--surface-block',
    '--text-primary',
    '--text-tertiary',
    '--action',
    '--control-on',
    '--focus-ring',
  ])
    assert.ok(colors.includes(role), role);
  assert.ok(colors.includes('[data-theme="dark"]'));
  assert.ok(colors.includes('[data-surface="eink"]'));
  for (const token of ['--radius-surface', '--space-3', '--space-5', '--ease-std', '--dur-panel'])
    assert.ok(read('spacing.css').includes(token), token);
});

test('DINish is bundled (400, 500, 600), licensed and referenced relatively; Schibsted Grotesk is gone (T1)', () => {
  for (const w of ['Regular', 'Medium', 'SemiBold']) {
    assert.match(read('fonts.css'), new RegExp(`url\\('\\./fonts/DINish-${w}\\.woff2'\\)`));
    assert.ok(existsSync(new URL(`fonts/DINish-${w}.woff2`, dist)));
  }
  assert.match(read('fonts/dinish-OFL.txt'), /SIL OPEN FONT LICENSE/i);
  assert.ok(!existsSync(new URL('fonts/schibsted-grotesk.woff2', dist)));
  assert.doesNotMatch(
    read('styles.css') + read('fonts.css') + read('typography.css'),
    /https?:\/\/|schibsted/i,
  );
});
