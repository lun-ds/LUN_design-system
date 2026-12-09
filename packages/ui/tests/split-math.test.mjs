import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampSize, dragSize, keySize } from '../src/split-math.ts';

test('a size stays within its limits, and a hostile number falls back to the minimum', () => {
  assert.equal(clampSize(50, 100, 300), 100);
  assert.equal(clampSize(500, 100, 300), 300);
  assert.equal(clampSize(200, 100, 300), 200);
  assert.equal(clampSize(Number.NaN, 100, 300), 100);
  assert.equal(clampSize(200, 100, 50), 100);
});

test('dragging a bar moves the pane before it, or the reversed pane the other way', () => {
  assert.equal(dragSize(200, 30, false, 100, 300), 230);
  assert.equal(dragSize(200, 30, true, 100, 300), 170);
  assert.equal(dragSize(200, -500, false, 100, 300), 100);
});

test('arrows move the bar the way they point, Home and End go to the limits, other keys do nothing', () => {
  assert.equal(keySize('ArrowRight', 'vertical', true, 200, 100, 300, 16), 184);
  assert.equal(keySize('ArrowLeft', 'vertical', true, 200, 100, 300, 16), 216);
  assert.equal(keySize('ArrowDown', 'horizontal', true, 200, 100, 300, 16), 184);
  assert.equal(keySize('ArrowDown', 'vertical', true, 200, 100, 300, 16), null);
  assert.equal(keySize('ArrowLeft', 'vertical', true, 290, 100, 300, 16), 300);
  assert.equal(keySize('Home', 'vertical', true, 200, 100, 300, 16), 100);
  assert.equal(keySize('End', 'horizontal', false, 200, 100, 300, 16), 300);
  assert.equal(keySize('a', 'vertical', false, 200, 100, 300, 16), null);
});
