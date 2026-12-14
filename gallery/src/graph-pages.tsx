import { useState } from 'react';
import {
  Button,
  GraphCanvas,
  GraphList,
  StatusGroup,
  StatusRow,
  StatusTable,
  graphErrors,
  type GraphView,
} from '../../packages/ui/src';
import { SCENES, TYPE_WORDS, type SceneId } from './graph-scenes';

// the gallery's graph pages, drawn from the package alone. The three scenes are sample data.
const start = (id: SceneId) =>
  Object.fromEntries(SCENES[id].nodes.map((node) => [node.id, { x: node.x, y: node.y }]));
const relaysOf = (id: SceneId) =>
  Object.fromEntries(
    SCENES[id].edges
      .filter((edge) => edge.via)
      .map((edge) => [`${edge.from.join(':')}>${edge.to.join(':')}`, edge.via!]),
  );

export function GraphDemo({
  scene,
  wires = 'curved',
}: {
  scene: SceneId;
  wires?: 'angular' | 'curved';
}) {
  const data = SCENES[scene];
  const [positions, setPositions] = useState(() => start(scene));
  const [relays, setRelays] = useState(() => relaysOf(scene));
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(data.selected ? [data.selected] : []),
  );
  return (
    <div className="graph-demo" style={{ position: 'relative', height: 420, overflow: 'hidden' }}>
      <GraphCanvas
        label={data.title}
        nodes={data.nodes}
        edges={data.edges}
        frames={data.frames}
        wireShape={wires}
        positions={positions}
        relays={relays}
        selected={selected}
        onPositions={setPositions}
        onRelays={setRelays}
        onSelected={setSelected}
        labels={{
          zoom: (percent) => `${percent} %`,
          field: (port, node) => `${port} of ${node}`,
          selected: 'selected',
          type: TYPE_WORDS,
        }}
      />
    </div>
  );
}

export function GraphListDemo({ scene }: { scene: SceneId }) {
  const data = SCENES[scene];
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(data.selected ? [data.selected] : []),
  );
  return (
    <GraphList
      label={data.title}
      nodes={data.nodes}
      edges={data.edges}
      selected={selected}
      onSelected={setSelected}
      labels={{ to: (names) => `to ${names}` }}
    />
  );
}

/**
 * editing. A small graph that connects by pointer and keyboard, takes a marquee, chooses a wire and a frame, shows
 * content in a node, and keeps its own history: undo and redo are the page's, the canvas only reports the keys.
 */
const EDIT_NODES = [
  {
    id: 'belt',
    look: 'source' as const,
    name: 'Chest belt',
    kind: 'Sensor',
    icon: 'activity' as const,
    outs: [
      { id: 'rate', label: 'Rate', type: 'number' as const },
      { id: 'breath', label: 'Breath', type: 'event' as const },
    ],
  },
  {
    id: 'clamp',
    look: 'process' as const,
    name: 'Keep within limits',
    kind: 'Numbers',
    icon: 'arrows-sort' as const,
    ins: [
      { id: 'value', label: 'Value', type: 'number' as const },
      { id: 'max', label: 'Maximum', type: 'number' as const, field: true, value: '20' },
    ],
    outs: [{ id: 'result', label: 'Result', type: 'number' as const }],
  },
  {
    id: 'notes',
    look: 'sink' as const,
    name: 'Note table',
    kind: 'Display',
    icon: 'table' as const,
    ins: [
      { id: 'value', label: 'Value', type: 'number' as const },
      { id: 'event', label: 'Marker', type: 'event' as const },
    ],
  },
];
type Edge = { from: readonly [string, string]; to: readonly [string, string] };
const EDIT_TYPES = {
  number: 'Number',
  bool: 'Yes or no',
  text: 'Text',
  event: 'Event',
  record: 'Record',
  flow: 'Next step',
  image: 'Picture',
};

export function GraphEditDemo({ readOnly = false }: { readOnly?: boolean }) {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({
    belt: { x: 0, y: 40 },
    clamp: { x: 280, y: 0 },
    notes: { x: 560, y: 40 },
  });
  const [past, setPast] = useState<Edge[][]>([]);
  const [future, setFuture] = useState<Edge[][]>([]);
  const [edges, setEdges] = useState<Edge[]>([{ from: ['belt', 'rate'], to: ['clamp', 'value'] }]);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [edge, setEdge] = useState<string | null>(null);
  const [frame, setFrame] = useState('');
  const [view, setView] = useState<GraphView>();
  const [said, setSaid] = useState('');
  // The field at the clamp node: the product keeps the value, and says what is wrong with it.
  const [max, setMax] = useState('20');
  const [commits, setCommits] = useState(0);
  const nodes = EDIT_NODES.map((node) =>
    node.id === 'clamp'
      ? {
          ...node,
          ins: (node.ins ?? []).map((port) =>
            port.id === 'max'
              ? {
                  ...port,
                  value: max,
                  error:
                    max.trim() !== '' && Number.isFinite(Number(max)) ? undefined : 'Not a number',
                }
              : port,
          ),
        }
      : node,
  );
  const [arranged, setArranged] = useState({ request: 0, mode: 'grid' as 'grid' | 'tree' });
  const change = (next: Edge[]) => {
    setPast((now) => [...now, edges]);
    setFuture([]);
    setEdges(next);
  };
  const key = (e: Edge) => `${e.from.join(':')}>${e.to.join(':')}`;
  return (
    <div className="graph-demo" style={{ position: 'relative', height: 360, overflow: 'hidden' }}>
      <GraphCanvas
        label={readOnly ? 'Read only' : 'Editing'}
        readOnly={readOnly}
        nodes={nodes}
        onField={(_, __, value) => {
          setMax(value);
          setCommits((now) => now + 1);
        }}
        edges={edges}
        // the frame follows its node; a drag on its name moves both.
        frames={[
          {
            id: 'input',
            label: 'Input',
            x: positions.belt!.x - 20,
            y: positions.belt!.y - 30,
            w: 240,
            h: 150,
            nodes: ['belt'],
          },
        ]}
        selectedFrame={frame || null}
        positions={positions}
        view={view}
        arrangeRequest={arranged.request}
        arrange={arranged.mode}
        canDrop={(_, target) => target === 'clamp'}
        onDropOnNode={(nodes, target) => setSaid(`drop ${nodes.join(',')} on ${target}`)}
        onView={setView}
        selected={selected}
        selectedEdge={edge}
        onPositions={setPositions}
        onSelected={setSelected}
        onSelectEdge={setEdge}
        onSelectFrame={setFrame}
        // An input takes one wire, and only of its own type.
        canConnect={(from, to) => {
          const out = EDIT_NODES.find((n) => n.id === from[0])?.outs?.find((p) => p.id === from[1]);
          const into = EDIT_NODES.find((n) => n.id === to[0])?.ins?.find((p) => p.id === to[1]);
          return (
            Boolean(out && into && out.type === into.type) &&
            !edges.some((e) => e.to.join(':') === to.join(':'))
          );
        }}
        onConnect={(from, to) => change([...edges, { from, to }])}
        onConnectEmpty={(from, at) => setSaid(`empty ${from.join(':')} ${at.x},${at.y}`)}
        onInsert={(node, wire) =>
          setSaid(`insert ${node} into ${wire.from.join(':')}>${wire.to.join(':')}`)
        }
        onEnter={(node) => setSaid(`enter ${node}`)}
        onKey={(name) => {
          if (name === 'undo' && past.length) {
            setFuture((now) => [edges, ...now]);
            setEdges(past.at(-1)!);
            setPast((now) => now.slice(0, -1));
          } else if (name === 'redo' && future.length) {
            setPast((now) => [...now, edges]);
            setEdges(future[0]!);
            setFuture((now) => now.slice(1));
          } else if (name === 'delete' && edge) {
            change(edges.filter((e) => key(e) !== edge));
            setEdge(null);
          }
        }}
        renderBody={(node) =>
          node.id === 'notes' ? (
            <StatusTable
              label="Last values"
              columns={[
                { id: 'name', label: 'Name' },
                { id: 'value', label: 'Value', align: 'end' },
              ]}
              rows={[{ id: 'last', cells: { name: 'Last', value: '14' } }]}
            />
          ) : null
        }
        labels={{
          zoom: (percent) => `${percent} %`,
          field: (port, node) => `${port} of ${node}`,
          selected: 'selected',
          type: EDIT_TYPES,
          connect: (port, node) => `Connect ${port} of ${node}`,
        }}
      />
      {!readOnly && (
        <div style={{ position: 'absolute', left: 0, bottom: 0, display: 'flex', gap: 4 }}>
          <Button onPress={() => setArranged({ request: arranged.request + 1, mode: 'grid' })}>
            Arrange on the grid
          </Button>
          <Button onPress={() => setArranged({ request: arranged.request + 1, mode: 'tree' })}>
            Arrange as a tree
          </Button>
        </div>
      )}
      {/* What the Inspector shows as a section of its own while a value is wrong, and only then (LUN-11.44). */}
      {graphErrors(nodes).length > 0 && (
        <div style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <StatusGroup title="Errors">
            {graphErrors(nodes).map((entry) => (
              <StatusRow
                key={`${entry.node}:${entry.port}`}
                label={`${entry.nodeName}: ${entry.label}`}
                value={entry.error}
              />
            ))}
          </StatusGroup>
        </div>
      )}
      <p
        className="graph-demo-state"
        style={{ position: 'absolute', right: 0, bottom: 0, margin: 0 }}
      >
        <span data-edges={edges.length}>{edges.length} wires</span>,{' '}
        <span data-past={past.length}>{past.length} to undo</span>
        {said && <span data-said={said}>, {said}</span>}
        <span data-commits={commits} />
        {view && <span data-view-k={view.k.toFixed(2)} />}
        {frame && <span data-frame-chosen={frame}>, frame {frame}</span>}
      </p>
    </div>
  );
}
