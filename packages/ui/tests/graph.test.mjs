import { test } from 'node:test';
import assert from 'node:assert/strict';
import { graphPath, graphRoute, graphSegments, wirePaths } from '../src/graph-geometry.ts';

// the geometry of wires (G5, G6, G7).
const straight = (key, from, to, a, b) => ({
  key,
  from,
  to,
  segments: graphSegments(graphRoute(a, b, []), [], 'angular'),
});
const arcs = (d) => (d.match(/Q/g) ?? []).length;

test('a wire runs out of its port to the side, turns once up or down, and comes in from the side', () => {
  const points = graphRoute({ x: 0, y: 0 }, { x: 100, y: 50 }, []);
  assert.deepEqual(points, [
    { x: 0, y: 0 },
    { x: 50, y: 0 },
    { x: 50, y: 50 },
    { x: 100, y: 50 },
  ]);
});

test('where two wires cross, the one drawn later lifts over the other, and only that one', () => {
  // A runs to the side at y 50; B runs up at x 50 (its turn) and crosses A's run.
  const a = straight('a', 'n1:o', 'n2:i', { x: 0, y: 50 }, { x: 200, y: 50 });
  const b = straight('b', 'n3:o', 'n4:i', { x: 0, y: 0 }, { x: 100, y: 100 });
  const drawn = wirePaths([a, b]);
  assert.equal(arcs(drawn.get('a')), 0);
  assert.equal(arcs(drawn.get('b')), 1);
  const swapped = wirePaths([b, a]);
  assert.equal(arcs(swapped.get('a')), 1);
  assert.equal(arcs(swapped.get('b')), 0);
});

test('wires that share a port are one wire that branches, so they never lift over each other', () => {
  const a = straight('a', 'n1:o', 'n2:i', { x: 0, y: 50 }, { x: 200, y: 50 });
  const b = straight('b', 'n1:o', 'n4:i', { x: 0, y: 0 }, { x: 100, y: 100 });
  const drawn = wirePaths([a, b]);
  assert.equal(arcs(drawn.get('a')) + arcs(drawn.get('b')), 0);
});

test('a relay leads the wire: it runs to the relay, then on to its port', () => {
  const points = graphRoute({ x: 0, y: 0 }, { x: 200, y: 0 }, [{ x: 60, y: 80 }]);
  assert.ok(points.some((point) => point.x === 60 && point.y === 80));
  assert.deepEqual(points[1], { x: 60, y: 0 });
});

test('curved wires lift where they cross, too', () => {
  const curve = (key, from, a, b) => ({
    key,
    from,
    to: `${key}:i`,
    segments: graphSegments(graphRoute(a, b, []), [], 'curved'),
  });
  const a = curve('a', 'n1:o', { x: 0, y: 0 }, { x: 300, y: 200 });
  const b = curve('b', 'n2:o', { x: 0, y: 200 }, { x: 300, y: 0 });
  assert.equal(arcs(wirePaths([a, b]).get('b')), 1);
});

test('the way back from the selection follows every wire upstream', () => {
  const edges = [
    { from: ['a', 'o'], to: ['b', 'i'] },
    { from: ['b', 'o'], to: ['c', 'i'] },
    { from: ['x', 'o'], to: ['y', 'i'] },
  ];
  assert.equal(graphPath(edges, new Set(['c'])).size, 2);
  assert.equal(graphPath(edges, new Set(['y'])).size, 1);
});

test('a marquee selects the nodes it touches, drawn in either direction', async () => {
  const { nodesInRect } = await import('../src/graph-geometry.ts');
  const nodes = [
    { id: 'a', look: 'process', name: 'A', kind: 'K', icon: 'page' },
    { id: 'b', look: 'process', name: 'B', kind: 'K', icon: 'page' },
  ];
  const positions = { a: { x: 0, y: 0 }, b: { x: 400, y: 0 } };
  assert.deepEqual(nodesInRect(nodes, positions, { x0: 150, y0: -10, x1: 250, y1: 10 }), ['a']);
  assert.deepEqual(nodesInRect(nodes, positions, { x1: -10, y1: -10, x0: 600, y0: 100 }), [
    'a',
    'b',
  ]);
  assert.deepEqual(nodesInRect(nodes, positions, { x0: 250, y0: 0, x1: 350, y1: 50 }), []);
});

// G15: arranging chosen nodes on the grid.
import { arrangeNodes } from '../src/graph-geometry.ts';
const box = (id) => ({ id, name: id, kind: 'k', w: 100 });
test('grid arranging fills rows in reading order from the top-left of what was chosen', () => {
  const nodes = ['a', 'b', 'c', 'd'].map(box);
  const out = arrangeNodes(
    nodes,
    [],
    { a: { x: 50, y: 50 }, b: { x: 400, y: 50 }, c: { x: 60, y: 300 }, d: { x: 90, y: 700 } },
    ['a', 'b', 'c', 'd'],
    'grid',
  );
  assert.deepEqual([out.a.x, out.a.y], [50, 50]);
  assert.equal(out.b.y, 50);
  assert.ok(out.b.x > out.a.x + 100);
  assert.equal(out.c.x, 50);
  assert.ok(out.c.y > 50);
  assert.equal(out.d.x, out.b.x);
  for (const p of Object.values(out)) assert.equal((p.x % 10) + (p.y % 10), 0);
});
test('tree arranging puts a node right of its source and keeps a loop finite', () => {
  const nodes = ['a', 'b', 'c'].map(box);
  const pos = { a: { x: 0, y: 0 }, b: { x: 0, y: 100 }, c: { x: 0, y: 200 } };
  const edges = [
    { from: ['a', 'o'], to: ['b', 'i'] },
    { from: ['b', 'o'], to: ['c', 'i'] },
  ];
  const out = arrangeNodes(nodes, edges, pos, ['a', 'b', 'c'], 'tree');
  assert.ok(out.a.x < out.b.x && out.b.x < out.c.x);
  const loop = [...edges, { from: ['c', 'o'], to: ['a', 'i'] }];
  assert.equal(Object.keys(arrangeNodes(nodes, loop, pos, ['a', 'b', 'c'], 'tree')).length, 3);
});

// G12: curved wires lift over each other as orthogonal ones do.
test('a curved wire that crosses another one hops, as an orthogonal one does', () => {
  const curved = (key, from, to, a, b) => ({
    key,
    from,
    to,
    segments: graphSegments(graphRoute(a, b, []), [], 'curved'),
  });
  const a = curved('a', 'n1:o', 'n2:i', { x: 0, y: 100 }, { x: 400, y: 100 });
  const b = curved('b', 'n3:o', 'n4:i', { x: 200, y: 0 }, { x: 200, y: 200 });
  const drawn = wirePaths([a, b]);
  assert.equal(arcs(drawn.get('a')) + arcs(drawn.get('b')) >= 1, true);
});
