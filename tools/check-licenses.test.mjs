import { test } from 'node:test';
import assert from 'node:assert/strict';
import { licenseErrors } from './check-licenses.mjs';

const lock = (packages) => ({ packages: { '': {}, ...packages } });

test('production packages need an allowed licence; dev and workspace packages are not checked', () => {
  const { errors, checked } = licenseErrors(
    lock({
      'node_modules/a': { license: 'MIT' },
      'node_modules/b': { license: 'GPL-3.0' },
      'node_modules/c': {},
      'node_modules/d': { license: 'GPL-3.0', dev: true },
      'packages/ui': { license: 'UNLICENSED' },
      'node_modules/@lun-ds/ui': { link: true },
      'node_modules/tslib': { license: '0BSD' },
    }),
  );
  assert.equal(checked, 4);
  assert.deepEqual(errors, ['node_modules/b: GPL-3.0', 'node_modules/c: missing licence']);
});

test('an exception holds only for its own licence', () => {
  assert.equal(
    licenseErrors(lock({ 'node_modules/tslib': { license: 'GPL-3.0' } })).errors.length,
    1,
  );
});
