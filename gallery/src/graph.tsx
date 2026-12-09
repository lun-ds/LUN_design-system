import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AnchorBar,
  DialogHost,
  InspectorFrame,
  PeekFrame,
  RailFrame,
  ShellFrame,
  TextField,
  peekIsEmpty,
  useAnchorSearch,
  useInspectorPane,
  WorkspacePath,
  useShellEsc,
  type InspectorPart,
  type PeekSlots,
  GraphCanvas,
  GraphList,
  GraphPortShape,
} from '../../packages/ui/src';
import { SIZES, type Size } from './manifest';
import {
  SCENES,
  TYPE_WORDS,
  type GraphNode,
  type Port,
  type Scene,
  type SceneId,
} from './graph-scenes';
import './graph.css';
import './theme';

/**
 * the graph view to try. One node anatomy for every product; a scene uses as much of it as it needs. Nothing here is
 * part of the package, and nothing here is a rule yet: the brief lists where it leaves the chapters.
 */
const LOOKS = { source: 'Brings values in', process: 'Works on them', sink: 'Acts or shows' };

type Pos = { x: number; y: number };

function Details({ scene, node }: { scene: Scene; node: GraphNode }): InspectorPart[] {
  const source = (port: Port) => {
    const edge = scene.edges.find((entry) => entry.to[0] === node.id && entry.to[1] === port.id);
    return edge ? `from ${scene.nodes.find((entry) => entry.id === edge.from[0])?.name}` : null;
  };
  const ports = [...(node.ins ?? []), ...(node.outs ?? [])].filter((port) => port.label);
  const parts: InspectorPart[] = [
    {
      id: 'node',
      label: node.name,
      body: (
        <div className="g-details">
          <TextField label="Name" showLabel defaultValue={node.name} />
          {node.about && <p className="g-about">{node.about}</p>}
          <dl className="g-facts">
            <div>
              <dt>Kind</dt>
              <dd>{node.kind}</dd>
            </div>
            <div>
              <dt>Part</dt>
              <dd>{LOOKS[node.look]}</dd>
            </div>
            {(node.fault ?? node.status) && (
              <div>
                <dt>State</dt>
                <dd>{node.fault ?? node.status}</dd>
              </div>
            )}
            {node.holds && (
              <div>
                <dt>Inside</dt>
                <dd>
                  {node.holds} {node.holdsWord ?? 'nodes'}
                </dd>
              </div>
            )}
          </dl>
        </div>
      ),
    },
  ];
  if (ports.length > 0)
    parts.push({
      id: 'ports',
      label: 'Ports',
      body: (
        <ul className="g-ports">
          {ports.map((port) => (
            <li key={port.id}>
              <GraphPortShape type={port.type} on />
              <span className="ui-graph-name">{port.label}</span>
              <span className="ui-graph-kind">
                {[
                  TYPE_WORDS[port.type],
                  port.unit,
                  port.access === 'list' && 'a list',
                  source(port) ?? (port.value && `now ${port.value}`),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      ),
    });
  return parts;
}

type State = { scene: SceneId; size: Size; wires: 'angular' | 'curved'; view: 'graph' | 'list' };
function read(): State {
  const params = new URLSearchParams(location.search);
  const pick = <T extends string>(key: string, values: readonly T[], fallback: T) =>
    values.includes(params.get(key) as T) ? (params.get(key) as T) : fallback;
  return {
    scene: pick('scene', Object.keys(SCENES) as SceneId[], 'data'),
    size: pick('size', SIZES, 'm'),
    wires: pick('wires', ['angular', 'curved'], 'curved'),
    view: pick('view', ['graph', 'list'], 'graph'),
  };
}
const relaysOf = (scene: Scene) =>
  Object.fromEntries(
    scene.edges
      .filter((edge) => edge.via)
      .map((edge) => [`${edge.from.join(':')}>${edge.to.join(':')}`, edge.via!]),
  );
const start = (scene: Scene) =>
  Object.fromEntries(scene.nodes.map((node) => [node.id, { x: node.x, y: node.y }]));

function Graph() {
  const [state, setState] = useState(read);
  const scene: Scene = SCENES[state.scene];
  const [positions, setPositions] = useState(() => start(scene));
  const [relays, setRelays] = useState<Record<string, readonly Pos[]>>(() => relaysOf(scene));
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(scene.selected ? [scene.selected] : []),
  );
  const [fitRequest, setFitRequest] = useState(0);
  const [size, setSize] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const search = useAnchorSearch();
  useEffect(() => {
    document.documentElement.dataset.density = state.size;
    history.replaceState(null, '', `?${new URLSearchParams(state)}`);
  }, [state]);
  const choose = (id: SceneId) => {
    setState({ ...state, scene: id });
    setPositions(start(SCENES[id]));
    setRelays(relaysOf(SCENES[id]));
    setSelected(new Set(SCENES[id].selected ? [SCENES[id].selected!] : []));
  };

  const one = selected.size === 1 ? scene.nodes.find((node) => selected.has(node.id)) : undefined;
  const parts = one ? Details({ scene, node: one }) : [];
  const sections = parts.map((part) => ({
    id: part.id,
    label: part.id === 'node' ? 'Node' : part.label,
    icon: part.id === 'node' ? ('info-circle' as const) : ('link' as const),
  }));
  const pane = useInspectorPane({ mode: 'peek', sectionIds: sections.map((entry) => entry.id) });
  useShellEsc({ search: search.esc, inspector: pane.esc });
  // LUN-12.6 and LUN-11.54: saving is neutral, the one Volcano is the step that makes the graph act.
  const slots: PeekSlots = {
    actions: [
      { id: 'add', label: 'Add a node', icon: 'plus', run: () => {} },
      {
        id: 'fit',
        label: 'Fit the view',
        icon: 'arrows-maximize',
        run: () => setFitRequest((n) => n + 1),
      },
      {
        id: 'view',
        label: state.view === 'graph' ? 'Show as a list' : 'Show as a graph',
        icon: state.view === 'graph' ? 'list' : 'topology-star-3',
        run: () => setState({ ...state, view: state.view === 'graph' ? 'list' : 'graph' }),
      },
    ],
    commit: scene.commit ? { label: scene.commit, icon: 'player-play', run: () => {} } : null,
    remove:
      selected.size > 0
        ? {
            label: 'Delete',
            icon: 'trash',
            run: () => setSelected(new Set()),
          }
        : null,
  };

  return (
    <div className="graph-lab">
      <form className="graph-bar" aria-label="Graph">
        {(
          [
            ['scene', Object.keys(SCENES)],
            ['size', SIZES],
            ['wires', ['angular', 'curved']],
            ['view', ['graph', 'list']],
          ] as const
        ).map(([key, values]) => (
          <label key={key}>
            {key}
            <select
              value={state[key]}
              onChange={(event) =>
                key === 'scene'
                  ? choose(event.target.value as SceneId)
                  : setState({ ...state, [key]: event.target.value })
              }
            >
              {values.map((value) => (
                <option key={value} value={value}>
                  {key === 'scene' ? SCENES[value as SceneId].use : value}
                </option>
              ))}
            </select>
          </label>
        ))}
      </form>
      <div className="graph-shell">
        <DialogHost>
          <ShellFrame
            workspaceLabel={scene.title}
            workspace={
              <>
                <WorkspacePath parts={[scene.title]} float={state.view === 'graph'} />
                {state.view === 'graph' ? (
                  <GraphCanvas
                    key={state.scene}
                    label={scene.title}
                    nodes={scene.nodes}
                    edges={scene.edges}
                    frames={scene.frames}
                    wireShape={state.wires}
                    positions={positions}
                    relays={relays}
                    selected={selected}
                    fitRequest={fitRequest}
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
                ) : (
                  <GraphList
                    label={scene.title}
                    nodes={scene.nodes}
                    edges={scene.edges}
                    selected={selected}
                    onSelected={setSelected}
                    labels={{ to: (names) => `to ${names}` }}
                  />
                )}
              </>
            }
            rail={
              <RailFrame
                label="Navigation"
                home={{ label: scene.title, icon: 'topology-star-3', run: () => {}, current: true }}
                foot={[{ id: 'settings', label: 'Settings', icon: 'settings', run: () => {} }]}
              />
            }
            peek={
              <PeekFrame
                sections={sections}
                selectedId={pane.activeId ?? undefined}
                open={pane.expanded}
                progress={progress}
                navLabel="Sections"
                toolbarLabel="Actions"
                slots={slots}
                onEnter={pane.enter}
                onLeave={pane.iconLeave}
                chargingId={pane.chargingId}
                onSelect={pane.select}
              />
            }
            inspector={
              <InspectorFrame
                label={one?.name ?? 'Details'}
                resizeLabel="Inspector width"
                open={pane.expanded}
                contexts={{ [one?.id ?? 'none']: parts }}
                contextId={one?.id ?? 'none'}
                activeId={pane.activeId}
                focusRequest={pane.focusRequest}
                jumpRequest={pane.jumpRequest}
                size={size}
                onSize={setSize}
                onActive={(id) => pane.setActive(id)}
                onProgress={(id, value) => setProgress((now) => ({ ...now, [id]: value }))}
              />
            }
            inspected={pane.expanded}
            inspectorMode={pane.mode}
            inspectorSize={size}
            compositeRef={pane.composite}
            onCompositeLeave={pane.leave}
            peekIsEmpty={peekIsEmpty(sections.length, slots)}
            anchor={
              <AnchorBar
                label="Search"
                context={scene.title}
                clearLabel="Clear"
                moreLabel="More"
                emptyLabel="No matches"
                providers={[]}
                open={search.open}
                inputRef={search.input}
                onOpenChange={search.onOpenChange}
                onChoose={() => true}
              />
            }
          />
        </DialogHost>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Graph />
  </StrictMode>,
);
