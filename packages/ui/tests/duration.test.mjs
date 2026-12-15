import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duration } from '../src/duration.ts';

const withToken = (value) => {
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => value });
  return duration({}, '--dur-dwell');
};

test('a time token reads the same in milliseconds and in seconds, as the built stylesheet writes it', () => {
  assert.equal(withToken('300ms'), 300);
  assert.equal(withToken(' .3s'), 300);
  assert.equal(withToken('0s'), 0);
  assert.ok(Number.isNaN(withToken('')));
});
