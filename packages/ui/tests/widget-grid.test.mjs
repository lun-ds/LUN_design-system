import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampItem,
  freePlace,
  gridRows,
  keyStep,
  overlaps,
  placeItem,
} from '../src/widget-grid.ts';

// WG2: the grid of widgets.
const items = [
  { id: 'a', x: 0, y: 0, w: 4, h: 2 },
  { id: 'b', x: 4, y: 0, w: 4, h: 2 },
];

test('two items overlap only when they share a cell', () => {
  assert.equal(overlaps(items[0], items[1]), false);
  assert.equal(overlaps(items[0], { id: 'c', x: 3, y: 1, w: 2, h: 1 }), true);
});

test('a move to a free place is taken; a move onto another item is refused and nothing changes', () => {
  assert.deepEqual(placeItem(items, 'a', { y: 2 }, 12)?.[0], { id: 'a', x: 0, y: 2, w: 4, h: 2 });
  assert.equal(placeItem(items, 'a', { x: 2 }, 12), null);
  assert.equal(placeItem(items, 'missing', { x: 2 }, 12), null);
});

test('an item stays inside the columns: at least one cell, never wider than the grid, never left of it', () => {
  assert.deepEqual(clampItem({ id: 'a', x: 10, y: -1, w: 4, h: 0 }, 12), {
    id: 'a',
    x: 8,
    y: 0,
    w: 4,
    h: 1,
  });
  assert.deepEqual(clampItem({ id: 'a', x: 0, y: 0, w: 20, h: 1 }, 12).w, 12);
});

test('arrows move by one cell, Shift with the arrows resizes', () => {
  assert.deepEqual(keyStep('ArrowRight', false), { dx: 1, dy: 0 });
  assert.deepEqual(keyStep('ArrowDown', true), { dw: 0, dh: 1 });
  assert.equal(keyStep('Enter', false), null);
});

test('a new item goes to the first free place, row by row; the grid is as tall as its lowest item', () => {
  assert.deepEqual(freePlace(items, 4, 2, 12), { x: 8, y: 0 });
  assert.deepEqual(freePlace(items, 6, 1, 12), { x: 0, y: 2 });
  assert.equal(gridRows(items), 2);
});
