import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Focusable, Tooltip, TooltipTrigger } from 'react-aria-components';
import { Icon } from './Icon';
import {
  GRAPH_GRID,
  arrangeNodes,
  halfway,
  edgeKey,
  graphPath,
  graphRoute,
  graphSegments,
  graphSnap,
  nodesInRect,
  nodeHeight,
  nodeRows,
  nodeWidth,
  portAnchor,
  wirePaths,
  type GraphEdge,
  type GraphFrame,
  type GraphNode,
  type GraphPoint,
  type GraphPort,
  type GraphPortType,
} from './graph-geometry';

export { graphErrors } from './graph-geometry';
export type {
  GraphError,
  GraphEdge,
  GraphFrame,
  GraphLook,
  GraphNode,
  GraphPoint,
  GraphPort,
  GraphPortType,
} from './graph-geometry';

/**
 * the graph canvas decided as G1 to G9, ported from `gallery/src/graph.tsx`. One node
 * anatomy for every product; a product leaves parts out. It knows no product: positions, the selection and relays are the
 * product's, every word is a prop.
 */
type View = GraphPoint & { k: number };
/** The pan and zoom of a graph: where the origin of the world stands in the canvas, and the scale (0.3 to 2). */
export type GraphView = View;
export type GraphCanvasLabels = {
  /** The zoom at the bottom left, for example `(p) => \`${p} %\``. */
  zoom: (percent: number) => string;
  /** The name of the field at an open input. */
  field: (port: string, node: string) => string;
  /** Said after a selected node's name. */
  selected: string;
  /** The type of a port in words: shape and word carry it, never colour alone (G3). */
  type: Readonly<Record<GraphPortType, string>>;
  /** the name of an output port that starts a connection, for example `(p, n) => \`Connect ${p} of ${n}\``. Needed with `onConnect`. */
  connect?: (port: string, node: string) => string;
};
export type GraphKey = 'delete' | 'undo' | 'redo' | 'duplicate' | 'group' | 'escape';
type End = readonly [string, string];
/** While a connection is being made: where it starts, and which inputs can take it. */
type Connecting = { from: End; can: (to: End) => boolean; target: string | null } | null;

/** The type of a port as a shape in the text colour: filled when a wire is on it, open when not (G3). */
export function GraphPortShape({ type, on }: { type: GraphPortType; on: boolean }) {
  const fill = on ? 'currentColor' : 'none';
  const common = { fill, stroke: 'currentColor', strokeWidth: 1.5 };
  return (
    <svg className="ui-graph-port" viewBox="0 0 10 10" aria-hidden="true">
      {type === 'number' && <rect x="1" y="1" width="8" height="8" {...common} />}
      {type === 'bool' && (
        <>
          <rect
            x="1"
            y="1"
            width="8"
            height="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M1 9L9 1V9Z" fill={fill} stroke="currentColor" />
        </>
      )}
      {type === 'text' && <rect x="1" y="3.5" width="8" height="3" {...common} />}
      {type === 'event' && <path d="M5 0.8L9.2 5L5 9.2L0.8 5Z" {...common} />}
      {type === 'record' && (
        <>
          <rect x="1" y="1.25" width="8" height="2.5" {...common} />
          <rect x="1" y="6.25" width="8" height="2.5" {...common} />
        </>
      )}
      {type === 'flow' && <path d="M1.5 1L9 5L1.5 9Z" {...common} />}
      {type === 'image' && <circle cx="5" cy="5" r="4" {...common} />}
    </svg>
  );
}

function NodeView({
  node,
  at,
  selected,
  dropping,
  wired,
  labels,
  onField,
  readOnly,
  connectable,
  connecting,
  renderBody,
  renderField,
}: {
  node: GraphNode;
  at: GraphPoint;
  selected: boolean;
  dropping: boolean;
  wired: ReadonlySet<string>;
  labels: GraphCanvasLabels;
  onField?: (node: string, port: string, value: string) => void;
  readOnly: boolean;
  connectable: boolean;
  connecting: Connecting;
  renderBody?: (node: GraphNode) => ReactNode;
  renderField?: (node: GraphNode, port: GraphPort) => ReactNode;
}) {
  const body = renderBody?.(node);
  const end = (port: GraphPort): End => [node.id, port.id];
  // While connecting, an input that cannot take the wire steps back; the one the keyboard is on shows the ring.
  const input = (port: GraphPort) => (
    <span
      className="ui-graph-port-in"
      data-port-in={`${node.id}:${port.id}`}
      data-dim={(connecting && !connecting.can(end(port))) || undefined}
      data-target={connecting?.target === `${node.id}:${port.id}` || undefined}
    >
      <GraphPortShape type={port.type} on={on(port)} />
    </span>
  );
  const output = (port: GraphPort) =>
    connectable ? (
      <span
        className="ui-graph-port-out"
        role="button"
        tabIndex={0}
        aria-label={labels.connect?.(port.label, node.name) ?? port.label}
        data-port-out={`${node.id}:${port.id}`}
        data-dim={
          (connecting && connecting.from.join(':') !== `${node.id}:${port.id}`) || undefined
        }
      >
        <GraphPortShape type={port.type} on={on(port)} />
      </span>
    ) : (
      <GraphPortShape type={port.type} on={on(port)} />
    );
  const variant = node.variant ?? 'node';
  const line = [
    node.kind,
    node.holds && [node.holds, node.holdsWord].filter(Boolean).join(' '),
    node.fault ? null : node.status,
  ]
    .filter(Boolean)
    .join(' · ');
  const ins = node.ins ?? [];
  const outs = node.outs ?? [];
  const on = (port: GraphPort) => wired.has(`${node.id}:${port.id}`);
  return (
    <div
      className="ui-graph-node"
      role="group"
      tabIndex={0}
      aria-label={`${node.name}, ${node.kind}${selected ? `, ${labels.selected}` : ''}`}
      data-node={node.id}
      data-variant={variant}
      data-look={node.look}
      data-selected={selected || undefined}
      data-drop={dropping || undefined}
      data-holds={node.holds ? '' : undefined}
      data-back={node.back || undefined}
      data-keeps-inspector=""
      style={{
        left: at.x,
        top: at.y,
        width: nodeWidth(node),
        height: variant === 'note' || body ? undefined : nodeHeight(node),
        minHeight: body ? nodeHeight(node) : undefined,
      }}
    >
      {variant === 'note' && <p className="ui-graph-note">{node.name}</p>}
      {variant === 'slot' && <Icon name={node.icon} />}
      {variant !== 'note' && variant !== 'slot' && (
        <div className="ui-graph-head">
          {variant === 'compact' && ins[0] && input(ins[0])}
          <Icon name={node.icon} />
          <div className="ui-graph-title">
            <span className="ui-graph-name">{node.name}</span>
            {variant !== 'compact' && (
              <span className="ui-graph-kind">
                {line}
                {node.fault && (
                  <>
                    {' · '}
                    <b className="ui-graph-fault">{node.fault}</b>
                  </>
                )}
              </span>
            )}
          </div>
          {node.value && <span className="ui-graph-value">{node.value}</span>}
          {variant === 'compact' && outs[0] && output(outs[0])}
        </div>
      )}
      {variant === 'node' &&
        Array.from({ length: nodeRows(node) }, (_, index) => {
          const [left, right] = [ins[index], outs[index]];
          return (
            <div className="ui-graph-row" key={index}>
              {left && (
                <span className="ui-graph-in" title={left.typeLabel ?? labels.type[left.type]}>
                  {input(left)}
                  <span className="ui-graph-label">{left.label}</span>
                  {left.field && !on(left) && renderField && renderField(node, left)}
                  {left.field && !on(left) && !renderField && readOnly && (
                    <span className="ui-graph-live">{left.value}</span>
                  )}
                  {left.field && !on(left) && !renderField && !readOnly && (
                    <NodeField
                      label={labels.field(left.label, node.name)}
                      value={left.value}
                      error={left.error}
                      onCommit={(value) => onField?.(node.id, left.id, value)}
                    />
                  )}
                </span>
              )}
              {right && (
                <span className="ui-graph-out" title={right.typeLabel ?? labels.type[right.type]}>
                  {right.value && (
                    <span className="ui-graph-live">
                      {right.value}
                      {right.unit && <small> {right.unit}</small>}
                    </span>
                  )}
                  <span className="ui-graph-label">{right.label}</span>
                  {output(right)}
                </span>
              )}
            </div>
          );
        })}
      {body && <div className="ui-graph-body">{body}</div>}
      {node.progress && (
        <span className="ui-graph-progress" aria-hidden="true">
          <i style={{ width: `${node.progress[0] * 100}%` }} />
          <i data-checked="" style={{ width: `${node.progress[1] * 100}%` }} />
        </span>
      )}
    </div>
  );
}

type Drag =
  | { mode: 'pan'; x: number; y: number; moved: boolean; start: View }
  | {
      mode: 'move';
      x: number;
      y: number;
      moved: boolean;
      start: Record<string, GraphPoint>;
      ids: string[];
    }
  | { mode: 'connect'; x: number; y: number; moved: boolean; from: End }
  | {
      mode: 'marquee';
      x: number;
      y: number;
      moved: boolean;
      start: GraphPoint;
      base: ReadonlySet<string>;
    }
  | {
      mode: 'relay';
      x: number;
      y: number;
      moved: boolean;
      key: string;
      index: number;
      start: GraphPoint;
    };

export function GraphCanvas({
  label,
  nodes,
  edges,
  frames = [],
  positions,
  selected,
  relays = {},
  wireShape = 'curved',
  fitRequest = 0,
  view: savedView,
  onView,
  onPositions,
  onSelected,
  onRelays,
  onField,
  labels,
  readOnly = false,
  onConnect,
  arrangeRequest = 0,
  arrange = 'grid',
  canDrop,
  onDropOnNode,
  onConnectEmpty,
  onInsert,
  onEnter,
  canConnect,
  selectedEdge = null,
  onSelectEdge,
  onSelectFrame,
  selectedFrame = null,
  renderBody,
  renderField,
  onKey,
}: {
  label: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  frames?: readonly GraphFrame[];
  positions: Readonly<Record<string, GraphPoint>>;
  selected: ReadonlySet<string>;
  /** Points a person has set on a wire to lead it, by the edge's key (`from.join(':') + '>' + to.join(':')`). */
  relays?: Readonly<Record<string, readonly GraphPoint[]>>;
  /** G12: curved is the default; `angular` (orthogonal) is the option. Both have the same width, colours and hops. */
  wireShape?: 'angular' | 'curved';
  /** Counts up to fit the view to the graph again. The view also fits when the canvas first shows. */
  fitRequest?: number;
  /** G13: the product keeps the view per graph. Given, the canvas shows it and does not fit when it first shows; without it the canvas keeps its own. */
  view?: GraphView;
  /** Called with every change of the view, so the product can keep it for the next time the graph opens. */
  onView?: (view: GraphView) => void;
  onPositions: (next: Record<string, GraphPoint>) => void;
  onSelected: (next: ReadonlySet<string>) => void;
  /** Without it a double press on a wire does nothing. */
  onRelays?: (next: Record<string, readonly GraphPoint[]>) => void;
  onField?: (node: string, port: string, value: string) => void;
  labels: GraphCanvasLabels;
  /** no moving, connecting, relays or fields; panning, zooming and choosing stay. */
  readOnly?: boolean;
  /** G15: each change arranges the chosen nodes (all of them when fewer than two are chosen) on the grid and reports it through `onPositions`; the product's Peek action is a button that raises it. */
  arrangeRequest?: number;
  /** `grid` fills rows in reading order; `tree` puts a node one column right of its furthest source. Default `grid`. */
  arrange?: 'grid' | 'tree';
  /** G15: whether the dragged nodes may be dropped on this node (a document on a folder). The target is highlighted on approach. */
  canDrop?: (nodes: string[], target: string) => boolean;
  /** G15: the nodes were let go on a target that `canDrop` accepted. They go back to where they were; the product applies the move as one undoable change. */
  onDropOnNode?: (nodes: string[], target: string) => void;
  /** G14: a wire released on empty ground. `at` is the place in the graph (snapped), `screen` the place in the window; the product opens its Anchor there with the nodes that fit, and connects the one chosen. */
  onConnectEmpty?: (from: End, at: GraphPoint, screen: GraphPoint) => void;
  /** G14: a node dropped on a wire with Alt held, or Alt+Enter on a node while a wire is chosen. The product splits the wire and connects the node into it, as one change. */
  onInsert?: (node: string, edge: GraphEdge) => void;
  /** G14: a double press or Enter on a node. The product shows the graph inside it and puts its level in the Workspace path. */
  onEnter?: (node: string) => void;
  /** A drag from an output port to an input port, or Enter on an output port, arrows and Enter by keyboard. */
  onConnect?: (from: End, to: End) => void;
  /** Whether an input can take a wire from an output; without it every input of another node can. */
  canConnect?: (from: End, to: End) => boolean;
  /** The chosen wire's key; it is drawn in `--text-primary`, never wider (G5). */
  selectedEdge?: string | null;
  onSelectEdge?: (key: string | null) => void;
  /** A press on a frame's name; it gets the frame's `id`, or its label. */
  onSelectFrame?: (id: string) => void;
  /** the chosen frame's `id` (or label); its name is drawn as chosen. */
  selectedFrame?: string | null;
  /** Content below a node's port rows (a table, a plot); the node grows by it, the ports keep their places. */
  renderBody?: (node: GraphNode) => ReactNode;
  /** Replaces the plain field at an open input. */
  renderField?: (node: GraphNode, port: GraphPort) => ReactNode;
  /** Keys the product acts on: Delete and Backspace, Mod+Z, Shift+Mod+Z, Mod+D, Mod+G, Esc. The canvas keeps no history. */
  onKey?: (key: GraphKey, event: KeyboardEvent) => void;
}) {
  const [draft, setDraft] = useState<{ from: End; at: GraphPoint } | null>(null);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(
    null,
  );
  const [keyboard, setKeyboard] = useState<{ from: End; index: number } | null>(null);
  const connectable = Boolean(onConnect) && !readOnly;
  const can = (from: End, to: End) =>
    from[0] !== to[0] && (canConnect ? canConnect(from, to) : true);
  const inputs = (from: End): End[] =>
    nodes.flatMap((node) =>
      (node.ins ?? []).map((port) => [node.id, port.id] as End).filter((to) => can(from, to)),
    );
  const element = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState<View>(savedView ?? { x: 0, y: 0, k: 1 });
  const view = savedView ?? inner;
  const viewNow = useRef(view);
  viewNow.current = view;
  // The wheel handler lives for the canvas's whole life, so it reads these through a ref.
  const hold = useRef({ controlled: savedView !== undefined, onView });
  hold.current = { controlled: savedView !== undefined, onView };
  const setView = (next: View) => {
    if (!hold.current.controlled) setInner(next);
    hold.current.onView?.(next);
  };
  const [insertInto, setInsertInto] = useState<string | null>(null);
  const [dropOn, setDropOn] = useState<string | null>(null);
  const touches = useRef(new Map<number, GraphPoint>());
  const pinch = useRef<{ dist: number; mid: GraphPoint; view: View } | null>(null);
  const drag = useRef<Drag | null>(null);
  const byId = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const at = (id: string) => positions[id] ?? { x: 0, y: 0 };
  const world = (event: { clientX: number; clientY: number }): GraphPoint => {
    const rect = element.current!.getBoundingClientRect();
    return {
      x: graphSnap((event.clientX - rect.left - view.x) / view.k),
      y: graphSnap((event.clientY - rect.top - view.y) / view.k),
    };
  };

  const free = (event: { clientX: number; clientY: number }): GraphPoint => {
    const rect = element.current!.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - view.x) / view.k,
      y: (event.clientY - rect.top - view.y) / view.k,
    };
  };
  const split = (value: string): End => {
    const at = value.indexOf(':');
    return [value.slice(0, at), value.slice(at + 1)];
  };
  const keyboardTargets = keyboard ? inputs(keyboard.from) : [];
  const keyboardTarget = keyboard ? keyboardTargets[keyboard.index] : undefined;
  const connecting: Connecting = draft
    ? { from: draft.from, can: (to) => can(draft.from, to), target: null }
    : keyboard
      ? {
          from: keyboard.from,
          can: (to) => can(keyboard.from, to),
          target: keyboardTarget ? keyboardTarget.join(':') : null,
        }
      : null;

  const fit = () => {
    const box = element.current;
    if (!box || nodes.length === 0) return;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (x: number, y: number, w: number, h: number) => {
      [x0, y0, x1, y1] = [
        Math.min(x0, x),
        Math.min(y0, y),
        Math.max(x1, x + w),
        Math.max(y1, y + h),
      ];
    };
    // G13: a node's whole body counts, so what `renderBody` adds is not cut off when the view fits.
    for (const node of nodes) {
      const body = box.querySelector<HTMLElement>(`[data-node="${CSS.escape(node.id)}"]`);
      grow(
        at(node.id).x,
        at(node.id).y,
        body?.offsetWidth || nodeWidth(node),
        body?.offsetHeight || nodeHeight(node),
      );
    }
    for (const frame of frames) grow(frame.x, frame.y, frame.w, frame.h);
    const pad = 4 * GRAPH_GRID;
    const k = Math.max(
      0.3,
      Math.min(
        1,
        (box.clientWidth - 2 * pad) / (x1 - x0),
        (box.clientHeight - 2 * pad) / (y1 - y0),
      ),
    );
    setView({
      k,
      x: (box.clientWidth - (x1 - x0) * k) / 2 - x0 * k,
      y: (box.clientHeight - (y1 - y0) * k) / 2 - y0 * k,
    });
  };
  // Fits when it first shows and on request; the positions at that moment are the ones meant. A view the product gives stays.
  const first = useRef(true);
  useLayoutEffect(() => {
    const keep = first.current && savedView !== undefined;
    first.current = false;
    if (!keep) fit();
  }, [fitRequest]);

  // G15: a raised request arranges the chosen nodes.
  const arranged = useRef(arrangeRequest);
  useEffect(() => {
    if (arranged.current === arrangeRequest) return;
    arranged.current = arrangeRequest;
    if (readOnly) return;
    const ids = selected.size > 1 ? [...selected] : nodes.map((node) => node.id);
    onPositions({ ...positions, ...arrangeNodes(nodes, edges, positions, ids, arrange) });
  }, [arrangeRequest]);

  // G13: a new selection that the shell or the edge hides is brought into view by panning just enough; the zoom stays.
  const seen = useRef(selected);
  useEffect(() => {
    if (seen.current === selected) return;
    seen.current = selected;
    const box = element.current;
    if (!box || selected.size === 0 || drag.current) return;
    const ground = box.querySelector<HTMLElement>('.ui-graph-safe')!.getBoundingClientRect();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const id of selected) {
      const node = box.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      [x0, y0, x1, y1] = [
        Math.min(x0, rect.left),
        Math.min(y0, rect.top),
        Math.max(x1, rect.right),
        Math.max(y1, rect.bottom),
      ];
    }
    if (x0 === Infinity) return;
    // Past a side: move by what sticks out; a selection larger than the ground shows its start.
    const [dx, dy] = [
      x0 < ground.left
        ? ground.left - x0
        : x1 > ground.right
          ? Math.max(ground.right - x1, ground.left - x0)
          : 0,
      y0 < ground.top
        ? ground.top - y0
        : y1 > ground.bottom
          ? Math.max(ground.bottom - y1, ground.top - y0)
          : 0,
    ];
    if (dx || dy)
      setView({ ...viewNow.current, x: viewNow.current.x + dx, y: viewNow.current.y + dy });
  }, [selected]);

  useEffect(() => {
    const box = element.current;
    if (!box) return;
    // A pinch or a wheel notch zooms around the pointer; two fingers pan.
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const now = viewNow.current;
      const notch = event.deltaX === 0 && Math.abs(event.deltaY) >= 50;
      if (!event.ctrlKey && !notch) {
        setView({ ...now, x: now.x - event.deltaX, y: now.y - event.deltaY });
        return;
      }
      const rect = box.getBoundingClientRect();
      const [px, py] = [event.clientX - rect.left, event.clientY - rect.top];
      const k = Math.max(
        0.3,
        Math.min(2, now.k * Math.exp(-event.deltaY * (notch ? 0.002 : 0.01))),
      );
      setView({ k, x: px - ((px - now.x) * k) / now.k, y: py - ((py - now.y) * k) / now.k });
    };
    box.addEventListener('wheel', wheel, { passive: false });
    return () => box.removeEventListener('wheel', wheel);
  }, []);

  const wired = useMemo(
    () => new Set(edges.flatMap((edge) => [edge.from.join(':'), edge.to.join(':')])),
    [edges],
  );
  const path = useMemo(() => graphPath(edges, selected), [edges, selected]);
  // Paint order: the way back from the selection lies on top, so it is the one that lifts over a crossing (G6).
  const ordered = [...edges].filter((edge) => byId.has(edge.from[0]) && byId.has(edge.to[0]));
  ordered.sort((a, b) => Number(path.has(a)) - Number(path.has(b)));
  const middles = new Map<string, GraphPoint>();
  const drawn = wirePaths(
    ordered.map((edge) => {
      const [from, to] = [byId.get(edge.from[0])!, byId.get(edge.to[0])!];
      const via = relays[edgeKey(edge)] ?? [];
      const points = graphRoute(
        portAnchor(from, at(from.id), edge.from[1], 'out'),
        portAnchor(to, at(to.id), edge.to[1], 'in'),
        via,
        edge.mid,
      );
      if (edge.kind === 'reference') middles.set(edgeKey(edge), halfway(points));
      return {
        key: edgeKey(edge),
        from: edge.from.join(':'),
        to: edge.to.join(':'),
        segments: graphSegments(points, via, wireShape),
      };
    }),
  );

  // The wire that follows the hand or the keyboard while a connection is made.
  const draftTo =
    draft?.at ??
    (() => {
      if (!keyboard || !keyboardTarget) return null;
      const node = byId.get(keyboardTarget[0]);
      return node ? portAnchor(node, at(node.id), keyboardTarget[1], 'in') : null;
    })();
  const draftFrom = connecting && byId.get(connecting.from[0]);
  const draftPath =
    draftFrom && draftTo
      ? (() => {
          const points = graphRoute(
            portAnchor(draftFrom, at(draftFrom.id), connecting.from[1], 'out'),
            draftTo,
            [],
          );
          return points.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join('');
        })()
      : null;
  const targetName = (() => {
    if (!keyboardTarget) return '';
    const node = byId.get(keyboardTarget[0]);
    const port = node?.ins?.find((entry) => entry.id === keyboardTarget[1]);
    return node && port ? `${port.label}, ${node.name}` : '';
  })();
  const editing = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));

  // each gesture has its own start, move and end; the pointer handlers below only choose one.
  type Press = { x: number; y: number; moved: boolean };
  type DragOf<M extends Drag['mode']> = Extract<Drag, { mode: M }>;
  type Pointer = { clientX: number; clientY: number };

  const startConnect = (press: Press, out: string, event: Pointer) => {
    drag.current = { ...press, mode: 'connect', from: split(out) };
    setDraft({ from: split(out), at: free(event) });
  };
  /** A press on a frame's name chooses it; returns whether a move of its nodes starts. */
  const chooseFrame = (press: Press, frame: string) => {
    onSelectFrame?.(frame);
    const members = frames.find((entry) => (entry.id ?? entry.label) === frame)?.nodes;
    if (readOnly || !members?.length) return false;
    drag.current = { ...press, mode: 'move', start: { ...positions }, ids: [...members] };
    return true;
  };
  const chooseEdge = (edge: string) => onSelectEdge?.(edge);
  const startRelay = (press: Press, relay: readonly string[]) => {
    const [key, index] = [relay[0]!, Number(relay[1])];
    drag.current = { ...press, mode: 'relay', key, index, start: relays[key]![index]! };
  };
  const startMove = (press: Press, id: string, shift: boolean) => {
    const next = shift
      ? new Set(
          selected.has(id) ? [...selected].filter((entry) => entry !== id) : [...selected, id],
        )
      : selected.has(id)
        ? selected
        : new Set([id]);
    onSelected(next);
    onSelectEdge?.(null);
    if (!readOnly)
      drag.current = { ...press, mode: 'move', start: { ...positions }, ids: [...next] };
  };
  // LUN-11.48: Shift on empty ground draws a marquee; what it touches joins the selection.
  const startMarquee = (press: Press, event: Pointer) => {
    drag.current = { ...press, mode: 'marquee', start: free(event), base: selected };
  };
  const startPan = (press: Press) => {
    drag.current = { ...press, mode: 'pan', start: view };
  };

  const movePan = (now: DragOf<'pan'>, dx: number, dy: number) =>
    setView({ ...now.start, x: now.start.x + dx, y: now.start.y + dy });
  const moveConnect = (now: DragOf<'connect'>, event: Pointer) =>
    setDraft({ from: now.from, at: free(event) });
  const moveMarquee = (now: DragOf<'marquee'>, event: Pointer) => {
    const end = free(event);
    const rect = { x0: now.start.x, y0: now.start.y, x1: end.x, y1: end.y };
    setMarquee(rect);
    onSelected(new Set([...now.base, ...nodesInRect(nodes, positions, rect)]));
  };
  const moveRelay = (now: DragOf<'relay'>, dx: number, dy: number) => {
    const moved = {
      x: graphSnap(now.start.x + dx / view.k),
      y: graphSnap(now.start.y + dy / view.k),
    };
    onRelays?.({
      ...relays,
      [now.key]: relays[now.key]!.map((entry, index) => (index === now.index ? moved : entry)),
    });
  };
  // G14: with Alt held, the wire under the pointer (not one of the node's own) is the place the node would be put into.
  const wireUnder = (event: Pointer & { altKey?: boolean }, ids: string[]) => {
    if (!event.altKey || !onInsert || ids.length !== 1) return null;
    const key = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find((entry) => entry.closest('[data-edge]'))
      ?.closest<SVGElement>('[data-edge]')?.dataset.edge;
    const edge = edges.find((entry) => edgeKey(entry) === key);
    return edge && edge.from[0] !== ids[0] && edge.to[0] !== ids[0] ? edge : null;
  };
  // G15: the node under the pointer (not one being dragged) that accepts the drop; Alt is the insert gesture, not this one.
  const dropTarget = (event: Pointer & { altKey?: boolean }, ids: string[]) => {
    if (!canDrop || !onDropOnNode || event.altKey) return null;
    const target = document
      .elementsFromPoint(event.clientX, event.clientY)
      .map((entry) => entry.closest<HTMLElement>('[data-node]')?.dataset.node)
      .find((entry) => entry && !ids.includes(entry));
    return target && canDrop(ids, target) ? target : null;
  };
  const moveNodes = (
    now: DragOf<'move'>,
    dx: number,
    dy: number,
    event: Pointer & { altKey?: boolean },
  ) => {
    const into = wireUnder(event, now.ids);
    setInsertInto(into ? edgeKey(into) : null);
    setDropOn(dropTarget(event, now.ids));
    const next = { ...now.start };
    for (const id of now.ids) {
      const from = now.start[id]!;
      next[id] = { x: graphSnap(from.x + dx / view.k), y: graphSnap(from.y + dy / view.k) };
    }
    onPositions(next);
  };

  // Letting go on an input that can take the wire connects; anywhere else connects nothing.
  const endConnect = (now: DragOf<'connect'>, event: Pointer) => {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const to = hit?.closest<HTMLElement>('[data-port-in]')?.dataset.portIn;
    if (to && can(now.from, split(to))) onConnect?.(now.from, split(to));
    // G14: let go on empty ground (no node, no wire, no frame) and the product may ask what to connect.
    else if (
      onConnectEmpty &&
      now.moved &&
      !hit?.closest('[data-node], [data-edge], [data-relay], [data-frame], .ui-graph-zoom')
    ) {
      const at = world(event);
      onConnectEmpty(
        now.from,
        { x: graphSnap(at.x), y: graphSnap(at.y) },
        { x: event.clientX, y: event.clientY },
      );
    }
    setDraft(null);
  };
  // Letting go of a node over a wire with Alt held puts it into the wire.
  const endMove = (now: DragOf<'move'>, event: Pointer & { altKey?: boolean }) => {
    const [edge, target] = now.moved
      ? [wireUnder(event, now.ids), dropTarget(event, now.ids)]
      : [null, null];
    setInsertInto(null);
    setDropOn(null);
    if (edge) {
      onPositions(now.start);
      onInsert?.(now.ids[0]!, edge);
    } else if (target) {
      onPositions(now.start);
      onDropOnNode?.(now.ids, target);
    }
  };
  // Letting go of a drag never selects; a press on empty ground clears.
  const endPan = (now: DragOf<'pan'>) => {
    if (now.moved) return;
    onSelected(new Set());
    onSelectEdge?.(null);
  };

  return (
    <div
      ref={element}
      className="ui-graph"
      role="group"
      aria-label={label}
      data-far={view.k < 0.55 || undefined}
      data-connecting={connecting ? '' : undefined}
      tabIndex={-1}
      onPointerDown={(event) => {
        if (!(event.target instanceof Element) || editing(event.target)) return;
        if (event.target.closest('.ui-graph-body')) return;
        // G13: two fingers zoom around the point between them and pan with it; whatever one finger began is dropped.
        if (event.pointerType === 'touch') {
          touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (touches.current.size === 2) {
            const [a, b] = [...touches.current.values()] as [GraphPoint, GraphPoint];
            const rect = element.current!.getBoundingClientRect();
            drag.current = null;
            setDraft(null);
            setMarquee(null);
            pinch.current = {
              dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
              mid: { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top },
              view: viewNow.current,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
            return;
          }
        }
        const press = { x: event.clientX, y: event.clientY, moved: false };
        const out = event.target.closest<HTMLElement>('[data-port-out]')?.dataset.portOut;
        const frame = event.target.closest<HTMLElement>('[data-frame]')?.dataset.frame;
        const edge = event.target.closest<SVGElement>('[data-edge]')?.dataset.edge;
        const relay = event.target.closest<HTMLElement>('[data-relay]')?.dataset.relay?.split('|');
        const id = event.target.closest<HTMLElement>('[data-node]')?.dataset.node;
        // G13: a press on a wire, a frame or the empty ground puts focus on the graph, so its keys work.
        if (!id && !out) event.currentTarget.focus({ preventScroll: true });
        setKeyboard(null);
        if (out && connectable) startConnect(press, out, event);
        else if (frame !== undefined && onSelectFrame) {
          if (!chooseFrame(press, frame)) return;
        } else if (edge && onSelectEdge && !relay) {
          chooseEdge(edge);
          return;
        } else if (relay && onRelays && !readOnly) startRelay(press, relay);
        else if (id) startMove(press, id, event.shiftKey);
        else if (event.shiftKey) startMarquee(press, event);
        else startPan(press);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (touches.current.has(event.pointerId))
          touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pinch.current && touches.current.size === 2) {
          const [a, b] = [...touches.current.values()] as [GraphPoint, GraphPoint];
          const [from, rect] = [pinch.current, element.current!.getBoundingClientRect()];
          const k = Math.max(
            0.3,
            Math.min(2, (from.view.k * (Math.hypot(a.x - b.x, a.y - b.y) || 1)) / from.dist),
          );
          const mid = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
          // The point of the world that lay under the fingers' middle stays under it.
          const world = {
            x: (from.mid.x - from.view.x) / from.view.k,
            y: (from.mid.y - from.view.y) / from.view.k,
          };
          setView({ k, x: mid.x - world.x * k, y: mid.y - world.y * k });
          return;
        }
        const now = drag.current;
        if (!now) return;
        const [dx, dy] = [event.clientX - now.x, event.clientY - now.y];
        if (Math.abs(dx) + Math.abs(dy) > 3) now.moved = true;
        if (!now.moved) return;
        switch (now.mode) {
          case 'pan':
            return movePan(now, dx, dy);
          case 'connect':
            return moveConnect(now, event);
          case 'marquee':
            return moveMarquee(now, event);
          case 'relay':
            return moveRelay(now, dx, dy);
          case 'move':
            return moveNodes(now, dx, dy, event);
        }
      }}
      onPointerCancel={(event) => {
        touches.current.delete(event.pointerId);
        if (touches.current.size < 2) pinch.current = null;
      }}
      onPointerUp={(event) => {
        touches.current.delete(event.pointerId);
        if (touches.current.size < 2) pinch.current = null;
        const now = drag.current;
        if (now?.mode === 'connect') endConnect(now, event);
        if (now?.mode === 'move') endMove(now, event);
        if (now?.mode === 'pan') endPan(now);
        setMarquee(null);
        drag.current = null;
      }}
      onDoubleClick={(event) => {
        if (!(event.target instanceof Element) || editing(event.target)) return;
        if (event.target.closest('.ui-graph-body')) return;
        // A double press on a wire sets a relay there; on a relay it takes it away; on empty ground it fits the view.
        const relay = event.target.closest<HTMLElement>('[data-relay]')?.dataset.relay?.split('|');
        const edge = event.target.closest<SVGElement>('[data-edge]')?.dataset.edge;
        if (relay && onRelays && !readOnly)
          onRelays({
            ...relays,
            [relay[0]!]: relays[relay[0]!]!.filter((_, index) => index !== Number(relay[1])),
          });
        else if (edge && onRelays && !readOnly)
          onRelays({
            ...relays,
            [edge]: [...(relays[edge] ?? []), world(event)].sort((a, b) => a.x - b.x),
          });
        else if (onEnter && !edge) {
          // The press captured the pointer, so the event's target is the graph; the node is what lies under the pointer.
          const node = document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest<HTMLElement>('[data-node]')?.dataset.node;
          if (node) onEnter(node);
          else if (!event.target.closest('[data-relay], [data-frame]')) fit();
        } else if (!event.target.closest('[data-node], [data-edge], [data-relay], [data-frame]'))
          fit();
      }}
      onKeyDown={(event) => {
        // Making a connection by keyboard: arrows go through the inputs that can take it, Enter connects, Esc cancels.
        if (keyboard) {
          const count = keyboardTargets.length;
          if (event.key === 'Escape') setKeyboard(null);
          else if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key) && count)
            setKeyboard({
              ...keyboard,
              index:
                (keyboard.index +
                  (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : count - 1)) %
                count,
            });
          else if ((event.key === 'Enter' || event.key === ' ') && keyboardTarget) {
            onConnect?.(keyboard.from, keyboardTarget);
            setKeyboard(null);
          } else return;
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (!(event.target instanceof HTMLElement) || editing(event.target)) return;
        const out = event.target.dataset.portOut;
        if (out && connectable && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          event.stopPropagation();
          setKeyboard({ from: split(out), index: 0 });
          return;
        }
        // G12: with a wire chosen, Alt+Left goes to the node it starts at and Alt+Right to the one it ends at; the view pans only if that node is hidden.
        if (
          selectedEdge &&
          event.altKey &&
          (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        ) {
          const edge = edges.find((entry) => edgeKey(entry) === selectedEdge);
          if (edge) {
            event.preventDefault();
            onSelected(new Set([event.key === 'ArrowLeft' ? edge.from[0] : edge.to[0]]));
            return;
          }
        }
        const mod = event.metaKey || event.ctrlKey;
        const key: GraphKey | null =
          event.key === 'Escape'
            ? 'escape'
            : readOnly
              ? null
              : event.key === 'Delete' || event.key === 'Backspace'
                ? 'delete'
                : mod && event.key.toLowerCase() === 'z'
                  ? event.shiftKey
                    ? 'redo'
                    : 'undo'
                  : mod && event.key.toLowerCase() === 'y'
                    ? 'redo'
                    : mod && event.key.toLowerCase() === 'd'
                      ? 'duplicate'
                      : mod && event.key.toLowerCase() === 'g'
                        ? 'group'
                        : null;
        if (key && onKey) {
          event.preventDefault();
          event.stopPropagation();
          onKey(key, event.nativeEvent);
          return;
        }
        const id = event.target.dataset.node;
        if (!id && !(event.target === event.currentTarget && selected.size)) return;
        const step = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        }[event.key];
        if (step && !readOnly) {
          event.preventDefault();
          // G13: the arrows move the chosen nodes together; on a node that is not chosen, that node alone.
          const ids = id && !selected.has(id) ? [id] : [...selected];
          const next = { ...positions };
          for (const moved of ids)
            next[moved] = {
              x: at(moved).x + step[0]! * GRAPH_GRID,
              y: at(moved).y + step[1]! * GRAPH_GRID,
            };
          onPositions(next);
        } else if (id && event.altKey && event.key === 'Enter' && onInsert && selectedEdge) {
          // G14: Alt+Enter puts the focused node into the chosen wire, the keyboard's way of the Alt-drag.
          const edge = edges.find((entry) => edgeKey(entry) === selectedEdge);
          if (edge && edge.from[0] !== id && edge.to[0] !== id) {
            event.preventDefault();
            onInsert(id, edge);
          }
        } else if (id && event.key === 'Enter' && onEnter) {
          event.preventDefault();
          onEnter(id);
        } else if (id && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          onSelected(new Set([id]));
        }
      }}
    >
      <div
        className="ui-graph-world"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        {frames.map((frame) => (
          <div
            key={frame.id ?? frame.label}
            className="ui-graph-frame"
            style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }}
          >
            <span
              data-frame={onSelectFrame ? (frame.id ?? frame.label) : undefined}
              data-chosen={selectedFrame === (frame.id ?? frame.label) || undefined}
              data-movable={(frame.nodes?.length && !readOnly) || undefined}
            >
              {frame.label}
              {frame.status && <small>{` · ${frame.status}`}</small>}
            </span>
          </div>
        ))}
        <svg className="ui-graph-wires" width="1" height="1" aria-hidden="true">
          {ordered.map((edge) => {
            const port = byId.get(edge.from[0])!.outs?.find((entry) => entry.id === edge.from[1]);
            const d = drawn.get(edgeKey(edge))!;
            return (
              <g
                key={edgeKey(edge)}
                className="ui-graph-wire"
                data-edge={edgeKey(edge)}
                data-access={port?.access}
                data-kind={edge.kind}
                data-path={path.has(edge) || undefined}
                data-chosen={selectedEdge === edgeKey(edge) || undefined}
                data-insert={insertInto === edgeKey(edge) || undefined}
              >
                <path d={d} />
                {port?.access === 'list' && <path d={d} className="ui-graph-wire-gap" />}
                <path d={d} className="ui-graph-wire-hit" />
              </g>
            );
          })}
          {draftPath && (
            <g className="ui-graph-wire ui-graph-wire-draft">
              <path d={draftPath} />
            </g>
          )}
        </svg>
        {[...middles].map(([key, middle]) => (
          <span
            key={key}
            className="ui-graph-reference"
            aria-hidden="true"
            style={{ left: middle.x, top: middle.y }}
          >
            <Icon name="link" />
          </span>
        ))}
        {Object.entries(relays).flatMap(([edge, points]) =>
          points.map((point, index) => (
            <span
              key={`${edge}|${index}`}
              className="ui-graph-relay"
              data-relay={`${edge}|${index}`}
              style={{ left: point.x, top: point.y }}
            />
          )),
        )}
        {nodes.map((node) => (
          <NodeView
            key={node.id}
            node={node}
            at={at(node.id)}
            selected={selected.has(node.id)}
            dropping={dropOn === node.id}
            wired={wired}
            labels={labels}
            onField={onField}
            readOnly={readOnly}
            connectable={connectable}
            connecting={connecting}
            renderBody={renderBody}
            renderField={renderField}
          />
        ))}
        {marquee && (
          <div
            className="ui-graph-marquee"
            style={{
              left: Math.min(marquee.x0, marquee.x1),
              top: Math.min(marquee.y0, marquee.y1),
              width: Math.abs(marquee.x1 - marquee.x0),
              height: Math.abs(marquee.y1 - marquee.y0),
            }}
          />
        )}
      </div>
      <span className="ui-graph-safe" aria-hidden="true" />
      <output className="ui-graph-zoom">{labels.zoom(Math.round(view.k * 100))}</output>
      <span className="ui-visually-hidden" aria-live="polite">
        {targetName}
      </span>
    </div>
  );
}

/** The field at an open input: the value is the port's, what is typed is kept until Enter or blur commits it, Esc gives it up. */
function NodeField({
  label,
  value,
  error,
  onCommit,
}: {
  label: string;
  value?: string;
  error?: string;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const said = useId();
  const commit = () => {
    if (draft !== null && draft !== (value ?? '')) onCommit(draft);
    setDraft(null);
  };
  const input = (
    <input
      className="ui-graph-field"
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? said : undefined}
      value={draft ?? value ?? ''}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        } else if (event.key === 'Escape' && draft !== null) {
          event.stopPropagation();
          setDraft(null);
        }
      }}
    />
  );
  // One tree with or without an error, so that the field keeps its focus when an error comes (Enter commits, the product answers).
  return (
    <>
      <TooltipTrigger isDisabled={!error}>
        <Focusable>{input}</Focusable>
        <Tooltip className="ui-tooltip">{error}</Tooltip>
      </TooltipTrigger>
      {error && (
        <span id={said} className="ui-visually-hidden">
          {error}
        </span>
      )}
    </>
  );
}
