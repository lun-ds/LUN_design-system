import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameType, outlineData } from './icons.mjs';

test('the outline data keeps each icon as its path data, sorted by name', () => {
  const data = outlineData({
    x: [
      ['path', { d: 'M18 6l-12 12' }],
      ['path', { d: 'M6 6l12 12' }],
    ],
    check: [['path', { d: 'M5 12l5 5' }]],
  });
  assert.deepEqual(Object.keys(data), ['check', 'x']);
  assert.deepEqual(data.x, ['M18 6l-12 12', 'M6 6l12 12']);
});

test('a filled, unstroked or half-transparent path keeps those attributes', () => {
  const data = outlineData({
    dot: [['path', { d: 'M12 12h.01', fill: 'currentColor', stroke: 'none' }]],
  });
  assert.deepEqual(data.dot, [{ d: 'M12 12h.01', fill: 'currentColor', stroke: 'none' }]);
});

test('other elements and attribute values are refused', () => {
  assert.throws(
    () => outlineData({ dot: [['circle', { cx: '12', cy: '12', r: '1' }]] }),
    /unsupported circle/,
  );
  assert.throws(
    () => outlineData({ dot: [['path', { d: 'M0 0', fill: 'red' }]] }),
    /unsupported path/,
  );
  assert.throws(() => outlineData({ 'Bad Name': [] }), /not an icon name/);
});

test('the IconName type lists every icon once and ends the union', () => {
  const source = nameType(['check', 'x'], '3.52.0');
  assert.match(source, /export type IconName =\n {2}\| 'check'\n {2}\| 'x';\n$/);
});
