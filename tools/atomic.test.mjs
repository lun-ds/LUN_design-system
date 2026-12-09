import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build, modules } from './atomic.mjs';

test('every module of the package has a level and a purpose', () => {
  assert.doesNotThrow(() => build());
});

test('a module without a level fails', () => {
  const extra = { id: 'Gadget', source: 'export function Gadget() {}' };
  assert.throws(() => build([...modules(), extra]), /no level for Gadget/);
});

test('an assembly lists what it is built from', () => {
  assert.match(build(), /\| Messages \| `Alert` \| [^|]+ \| `Button`, `Icon`, `IconButton` \|/);
});
