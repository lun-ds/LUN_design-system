/**
 * the graph's model and geometry (G1, G3, G5, G6, G7), ported from the lab (`gallery/src/graph.tsx`,
 * `graph-scenes.ts`, `graph-wires.ts`). Pure functions and types only, so that they can be tested without a page. Where a
 * port meets its node comes from the model, never from measuring the page.
 */

export type GraphPortType = 'number' | 'bool' | 'text' | 'event' | 'record' | 'flow' | 'image';
export type GraphPort = {
  id: string;
  label: string;
  type: GraphPortType;
  /** The word for what the port carries where the type's word is too wide: a colour is a record named colour (LUN-11.44). Alpha. */
  typeLabel?: string;
  unit?: string;
  /** The one short value a port may show (an output), or the typed value of an input that has no wire. */
  value?: string;
  /** An input that is written at the node while no wire arrives. */
  field?: boolean;
  /** What is wrong with the value of a field, in words: the field shows it (a line in the danger colour, the words as its tooltip and its description). */
  error?: string;
  /** How many values travel: one, a list, or a tree of lists. */
  access?: 'list' | 'tree';
};
/** G2: where values come from is recessed, what works on them is flat, what acts or shows is raised. */
export type GraphLook = 'source' | 'process' | 'sink';
export type GraphNode = {
  id: string;
  /** Width in canvas units; 200 when not said. */
  w?: number;
  /** `node` has rows of ports, `compact` is one line, `item` is a thing without ports, `slot` adds, `note` is text. */
  variant?: 'node' | 'compact' | 'item' | 'slot' | 'note';
  look: GraphLook;
  name: string;
  kind: string;
  icon: import('./Icon').IconName;
  status?: string;
  /** A fault the system reports, in words. */
  fault?: string;
  /** The one value of a node that shows or holds a value. */
  value?: string;
  /** A node that holds something (a graph, a folder's things): how many are inside. */
  holds?: number;
  /** What the things inside are called. */
  holdsWord?: string;
  /** The node is set back: drawn as below 55 % zoom at every zoom, with its place and wires unchanged (LUN-11.106). Alpha. */
  back?: boolean;
  /** Two shares between 0 and 1: done, and checked over it (LUN-12.22). */
  progress?: readonly [number, number];
  ins?: readonly GraphPort[];
  outs?: readonly GraphPort[];
};
export type GraphEdge = {
  from: readonly [string, string];
  to: readonly [string, string];
  /** Where the wire turns, when the middle would lie on another wire. */
  mid?: number;
  /** G16: `reference` joins related items without data flow: it is drawn dotted with a small link sign, never carries a value and is not part of a path. */
  kind?: 'reference';
};
export type GraphFrame = {
  /** Given to `onSelectFrame` when present; the label otherwise. */
  id?: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The state of what the frame holds, in words after its name, such as running or frozen (LUN-11.74). Alpha. */
  status?: string;
  /** the nodes inside; a drag on the frame's name moves them together. */
  nodes?: readonly string[];
};

/** The canvas's own measures; the same values as the tokens `--graph-grid`, `--graph-node-width`, `--graph-row`. */
/** A port's value that the product found wrong, with where it stands, for a section of the Inspector that exists while there is one (LUN-11.44). */
export type GraphError = {
  node: string;
  nodeName: string;
  port: string;
  label: string;
  error: string;
};
export function graphErrors(nodes: readonly GraphNode[]): GraphError[] {
  return nodes.flatMap((node) =>
    [...(node.ins ?? []), ...(node.outs ?? [])].flatMap((port) =>
      port.error
        ? [
            {
              node: node.id,
              nodeName: node.name,
              port: port.id,
              label: port.label,
              error: port.error,
            },
          ]
        : [],
    ),
  );
}

export const GRAPH_GRID = 10;
const WIDTH = 200;
const HEAD = 60; // The first port's centre below a node's top edge.
const ROW = 30;

export const graphSnap = (value: number) => Math.round(value / GRAPH_GRID) * GRAPH_GRID;
export const edgeKey = (edge: GraphEdge) => `${edge.from.join(':')}>${edge.to.join(':')}`;
export const nodeWidth = (node: GraphNode) => node.w ?? WIDTH;
const rows = (node: GraphNode) => Math.max(node.ins?.length ?? 0, node.outs?.length ?? 0);
export const nodeRows = rows;
export function nodeHeight(node: GraphNode) {
  if (node.variant === 'compact') return 40;
  if (node.variant === 'item' || node.variant === 'slot' || node.variant === 'note') return 60;
  return 50 + ROW * rows(node);
}
/** Where a port meets the node's edge. */
export function portAnchor(
  node: GraphNode,
  at: GraphPoint,
  port: string,
  side: 'in' | 'out',
): GraphPoint {
  const x = side === 'in' ? at.x : at.x + nodeWidth(node);
  if (node.variant === 'compact') return { x, y: at.y + 20 };
  if (node.variant === 'item' || node.variant === 'slot') return { x, y: at.y + 30 };
  const index = (side === 'in' ? node.ins : node.outs)?.findIndex((entry) => entry.id === port);
  return { x, y: at.y + HEAD + ROW * Math.max(0, index ?? 0) };
}
/** The way of a wire as corners: out of its port, through its relays, into its port, always at right angles. */
export function graphRoute(
  a: GraphPoint,
  b: GraphPoint,
  via: readonly GraphPoint[],
  mid?: number,
): GraphPoint[] {
  const points = [a];
  let last = a;
  for (const relay of via) {
    points.push({ x: relay.x, y: last.y }, relay);
    last = relay;
  }
  if (b.x - last.x >= 2 * GRAPH_GRID) {
    const turn = via.length === 0 && mid !== undefined ? mid : graphSnap((last.x + b.x) / 2);
    points.push({ x: turn, y: last.y }, { x: turn, y: b.y });
  } else {
    const [out, back, between] = [
      last.x + 2 * GRAPH_GRID,
      b.x - 2 * GRAPH_GRID,
      graphSnap((last.y + b.y) / 2),
    ];
    points.push(
      { x: out, y: last.y },
      { x: out, y: between },
      { x: back, y: between },
      { x: back, y: b.y },
    );
  }
  points.push(b);
  return points;
}
/** The legs a wire is drawn with: straight runs between the corners, or one curve between each stop (port, relay, port). */
export function graphSegments(
  points: readonly GraphPoint[],
  via: readonly GraphPoint[],
  shape: 'angular' | 'curved',
): GraphSegment[] {
  if (shape === 'angular') return points.slice(1).map((q, index) => [points[index]!, q]);
  const stops = [points[0]!, ...via, points.at(-1)!];
  return stops.slice(1).map((q, index) => {
    const p = stops[index]!;
    const pull = Math.max(4 * GRAPH_GRID, Math.abs(q.x - p.x) / 2);
    return [p, { x: p.x + pull, y: p.y }, { x: q.x - pull, y: q.y }, q];
  });
}
/** LUN-11.48: the nodes a marquee touches, in canvas units. */
/** G16: the point halfway along a wire's route, where a reference shows its sign. */
export function halfway(points: readonly GraphPoint[]): GraphPoint {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i]!.x, p.y - points[i]!.y));
  let left = lengths.reduce((a, b) => a + b, 0) / 2;
  for (const [i, length] of lengths.entries()) {
    const [a, b] = [points[i]!, points[i + 1]!];
    if (left <= length) {
      const t = length ? left / length : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= length;
  }
  return points.at(-1) ?? { x: 0, y: 0 };
}

/**
 * G15: where chosen nodes stand when arranged on the grid. `grid` fills rows in reading order; `tree` puts a node one column right of
 * its furthest source and orders each column by where its sources stand. The block keeps the top-left corner of what was chosen.
 */
export function arrangeNodes(
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  positions: Readonly<Record<string, GraphPoint>>,
  ids: readonly string[],
  mode: 'grid' | 'tree',
): Record<string, GraphPoint> {
  const [GAP_X, GAP_Y] = [GRAPH_GRID * 4, GRAPH_GRID * 2];
  const chosen = nodes.filter((node) => ids.includes(node.id));
  const at = (id: string) => positions[id] ?? { x: 0, y: 0 };
  if (!chosen.length) return {};
  const origin = {
    x: graphSnap(Math.min(...chosen.map((node) => at(node.id).x))),
    y: graphSnap(Math.min(...chosen.map((node) => at(node.id).y))),
  };
  const reading = [...chosen].sort((a, b) => at(a.id).y - at(b.id).y || at(a.id).x - at(b.id).x);
  // Which column and which place in it each node takes.
  const place = new Map<string, [number, number]>();
  if (mode === 'grid') {
    const columns = Math.ceil(Math.sqrt(reading.length));
    reading.forEach((node, index) =>
      place.set(node.id, [index % columns, Math.floor(index / columns)]),
    );
  } else {
    const inside = edges.filter(
      (e) => ids.includes(e.from[0]) && ids.includes(e.to[0]) && e.from[0] !== e.to[0],
    );
    const depth = new Map(reading.map((node) => [node.id, 0]));
    // Longest path from a source; a loop stops after as many rounds as there are nodes.
    for (let round = 0; round < reading.length; round++)
      for (const e of inside)
        depth.set(
          e.to[0],
          Math.max(depth.get(e.to[0])!, Math.min(depth.get(e.from[0])! + 1, reading.length - 1)),
        );
    const rowOf = new Map<string, number>();
    for (const column of new Set(depth.values())) {
      const members = reading.filter((node) => depth.get(node.id) === column);
      const centre = (id: string) => {
        const from = inside.filter((e) => e.to[0] === id).map((e) => rowOf.get(e.from[0]) ?? 0);
        return from.length ? from.reduce((a, b) => a + b, 0) / from.length : -1;
      };
      members.sort((a, b) => centre(a.id) - centre(b.id));
      members.forEach((node, row) => {
        rowOf.set(node.id, row);
        place.set(node.id, [column, row]);
      });
    }
  }
  const [wide, high] = [new Map<number, number>(), new Map<number, number>()];
  for (const node of chosen) {
    const [column, row] = place.get(node.id)!;
    wide.set(column, Math.max(wide.get(column) ?? 0, nodeWidth(node)));
    high.set(row, Math.max(high.get(row) ?? 0, nodeHeight(node)));
  }
  const offset = (sizes: Map<number, number>, index: number, gap: number) => {
    let total = 0;
    for (let i = 0; i < index; i++) total += graphSnap((sizes.get(i) ?? 0) + gap);
    return total;
  };
  return Object.fromEntries(
    chosen.map((node) => {
      const [column, row] = place.get(node.id)!;
      return [
        node.id,
        { x: origin.x + offset(wide, column, GAP_X), y: origin.y + offset(high, row, GAP_Y) },
      ];
    }),
  );
}

export function nodesInRect(
  nodes: readonly GraphNode[],
  positions: Readonly<Record<string, GraphPoint>>,
  rect: { x0: number; y0: number; x1: number; y1: number },
): string[] {
  const [left, right] = [Math.min(rect.x0, rect.x1), Math.max(rect.x0, rect.x1)];
  const [top, bottom] = [Math.min(rect.y0, rect.y1), Math.max(rect.y0, rect.y1)];
  return nodes
    .filter((node) => {
      const at = positions[node.id];
      if (!at) return false;
      return (
        at.x < right &&
        at.x + nodeWidth(node) > left &&
        at.y < bottom &&
        at.y + nodeHeight(node) > top
      );
    })
    .map((node) => node.id);
}
/** LUN-12.20: the wires that lead from the selection back to where it starts. */
export function graphPath(
  edges: readonly GraphEdge[],
  selected: ReadonlySet<string>,
): Set<GraphEdge> {
  const reached = new Set(selected);
  const found = new Set<GraphEdge>();
  for (let grew = true; grew;) {
    grew = false;
    for (const edge of edges)
      if (edge.kind !== 'reference' && reached.has(edge.to[0]) && !found.has(edge)) {
        found.add(edge);
        reached.add(edge.from[0]);
        grew = true;
      }
  }
  return found;
}

export type GraphPoint = { x: number; y: number };
type Point = GraphPoint;
/** Two points are a straight run, four a curve (start, two handles, end). */
export type GraphSegment = readonly Point[];
type Segment = GraphSegment;
export type GraphWire = { key: string; from: string; to: string; segments: readonly Segment[] };
type Bounds = { left: number; right: number; top: number; bottom: number };
type Step = Bounds & {
  a: Point;
  b: Point;
  segment: number;
  t0: number;
  t1: number;
  start: number;
  length: number;
};
type Route = { segments: readonly Segment[]; steps: Step[]; length: number };
/** The hop's reach either side of a crossing and its lift; the same value as the token `--graph-hop`. */
const RADIUS = 6;
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const delta = (a: Point, b: Point): Point => ({ x: b.x - a.x, y: b.y - a.y });
const xy = (p: Point) => `${+p.x.toFixed(3)} ${+p.y.toFixed(3)}`;
const bounds = (a: Point, b: Point): Bounds => ({
  left: Math.min(a.x, b.x),
  right: Math.max(a.x, b.x),
  top: Math.min(a.y, b.y),
  bottom: Math.max(a.y, b.y),
});
const overlaps = (a: Bounds, b: Bounds) =>
  a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom;

function split(segment: Segment, t: number): [Point[], Point[]] {
  let row = [...segment];
  const left = [row[0]!];
  const right = [row.at(-1)!];
  while (row.length > 1) {
    row = row.slice(1).map((p, i) => mix(row[i]!, p, t));
    left.push(row[0]!);
    right.unshift(row.at(-1)!);
  }
  return [left, right];
}

function route(segments: readonly Segment[]): Route {
  const steps: Step[] = [];
  let length = 0;
  function flatten(points: Segment, segment: number, t0: number, t1: number, depth = 0) {
    const [a, b] = [points[0]!, points.at(-1)!];
    const chord = delta(a, b);
    const squared = chord.x ** 2 + chord.y ** 2;
    const flat = points.slice(1, -1).every((p) => {
      const t = squared
        ? Math.max(0, Math.min(1, ((p.x - a.x) * chord.x + (p.y - a.y) * chord.y) / squared))
        : 0;
      return distance(p, mix(a, b, t)) <= 0.25;
    });
    if (!flat && depth < 10) {
      const [left, right] = split(points, 0.5);
      const tm = (t0 + t1) / 2;
      flatten(left, segment, t0, tm, depth + 1);
      flatten(right, segment, tm, t1, depth + 1);
    } else {
      const size = distance(a, b);
      if (size) steps.push({ ...bounds(a, b), a, b, segment, t0, t1, start: length, length: size });
      length += size;
    }
  }
  segments.forEach((points, i) => flatten(points, i, 0, 1));
  return { segments, steps, length };
}

function at(path: Route, offset: number) {
  let [low, high] = [0, path.steps.length - 1];
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (path.steps[middle]!.start + path.steps[middle]!.length < offset) low = middle + 1;
    else high = middle;
  }
  const step = path.steps[low]!;
  const t =
    step.t0 + (step.t1 - step.t0) * Math.max(0, Math.min(1, (offset - step.start) / step.length));
  const [a, b, c, d] = path.segments[step.segment]! as [Point, Point, Point?, Point?];
  const s = 1 - t;
  const point =
    c && d
      ? {
          x: a.x * s ** 3 + 3 * b.x * s * s * t + 3 * c.x * s * t * t + d.x * t ** 3,
          y: a.y * s ** 3 + 3 * b.y * s * s * t + 3 * c.y * s * t * t + d.y * t ** 3,
        }
      : mix(a, b, t);
  const tangent =
    c && d
      ? {
          x: (b.x - a.x) * s * s + 2 * (c.x - b.x) * s * t + (d.x - c.x) * t * t,
          y: (b.y - a.y) * s * s + 2 * (c.y - b.y) * s * t + (d.y - c.y) * t * t,
        }
      : delta(a, b);
  return { segment: step.segment, t, point, tangent };
}

function portion(path: Route, start: number, end: number): string {
  const [a, b] = [at(path, start), at(path, end)];
  let result = '';
  for (let i = a.segment; i <= b.segment; i++) {
    const t0 = i === a.segment ? a.t : 0;
    const t1 = i === b.segment ? b.t : 1;
    if (t1 <= t0) continue;
    let segment = split(path.segments[i]!, t1)[0];
    if (t0) segment = split(segment, t0 / t1)[1];
    if (segment.length === 2 && !distance(segment[0]!, segment[1]!)) continue;
    result +=
      segment.length === 2 ? `L${xy(segment[1]!)}` : `C${segment.slice(1).map(xy).join(' ')}`;
  }
  return result;
}

function crossing(a: Step, b: Step, upper: Route, lower: Route): number | undefined {
  if (!overlaps(a, b)) return;
  const [u, v] = [delta(a.a, a.b), delta(b.a, b.b)];
  const denominator = cross(u, v);
  if (Math.abs(denominator) < 1e-7) return;
  const between = delta(a.a, b.a);
  const [t, s] = [cross(between, v) / denominator, cross(between, u) / denominator];
  if (t < 0 || t > 1 || s < 0 || s > 1) return;
  const [x, y] = [a.start + a.length * t, b.start + b.length * s];
  if (x <= RADIUS || x >= upper.length - RADIUS || y <= RADIUS || y >= lower.length - RADIUS)
    return;
  // Both wires must pass through each other, not merely touch at a bend.
  const side = (p: Point, origin: Point, direction: Point) => cross(delta(origin, p), direction);
  if (
    side(at(upper, x - 0.5).point, b.a, v) * side(at(upper, x + 0.5).point, b.a, v) >= 0 ||
    side(at(lower, y - 0.5).point, a.a, u) * side(at(lower, y + 0.5).point, a.a, u) >= 0
  )
    return;
  return x;
}

/**
 * The order given is the paint order: only the later wire lifts over a crossing. Wires that share a port are one wire that
 * branches or joins, so they never lift over each other.
 */
export function wirePaths(wires: readonly GraphWire[]): Map<string, string> {
  const routes = wires.map((wire) => route(wire.segments));
  const hits: number[][] = routes.map(() => []);
  const ordered = routes
    .flatMap((path, index) => path.steps.map((step) => ({ step, index })))
    .sort((a, b) => a.step.left - b.step.left);
  for (let i = 0; i < ordered.length; i++) {
    const a = ordered[i]!;
    for (let j = i + 1; j < ordered.length && ordered[j]!.step.left <= a.step.right; j++) {
      const b = ordered[j]!;
      const [first, second] = [wires[a.index]!, wires[b.index]!];
      if (a.index === b.index || first.from === second.from || first.to === second.to) continue;
      const [upper, lower] = a.index > b.index ? [a, b] : [b, a];
      const offset = crossing(upper.step, lower.step, routes[upper.index]!, routes[lower.index]!);
      if (offset !== undefined) hits[upper.index]!.push(offset);
    }
  }
  return new Map(
    routes.map((path, index) => {
      const wire = wires[index]!;
      const intervals: { start: number; end: number }[] = [];
      for (const offset of hits[index]!.sort((a, b) => a - b)) {
        const previous = intervals.at(-1);
        if (previous && offset - RADIUS <= previous.end) previous.end = offset + RADIUS;
        else intervals.push({ start: offset - RADIUS, end: offset + RADIUS });
      }
      let d = `M${xy(wire.segments[0]![0]!)}`;
      let cursor = 0;
      for (const { start, end } of intervals) {
        const [a, b] = [at(path, start).point, at(path, end).point];
        const size = distance(a, b);
        if (size < 1e-7) continue;
        // The arc always lifts upwards, or to the right on a run that goes up or down.
        let normal = { x: -(b.y - a.y) / size, y: (b.x - a.x) / size };
        if (normal.y > 0 || (normal.y === 0 && normal.x < 0))
          normal = { x: -normal.x, y: -normal.y };
        const control = {
          x: (a.x + b.x) / 2 + normal.x * RADIUS * 2,
          y: (a.y + b.y) / 2 + normal.y * RADIUS * 2,
        };
        d += `${portion(path, cursor, start)}Q${xy(control)} ${xy(b)}`;
        cursor = end;
      }
      return [wire.key, d + portion(path, cursor, path.length)] as const;
    }),
  );
}
