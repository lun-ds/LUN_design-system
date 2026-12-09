import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AnchorBar,
  DataTable,
  DialogHost,
  Icon,
  InspectorFrame,
  PeekFrame,
  RailFrame,
  ShellFrame,
  peekIsEmpty,
  useAnchorSearch,
  useInspectorPane,
  StateLine,
  WorkspacePath,
  useShellEsc,
  useTableKeys,
  type TableColumn,
  type TableRow,
  type InspectorPart,
  type PeekSlots,
} from '../../packages/ui/src';
import { SIZES, type Size } from './manifest';
import './table.css';
import './theme';

/**
 * the table Workspace to try. One table for two needs: working through rows of text side by side (a source that is
 * read, a target that is written) and looking through records with facts of different kinds. Nothing here is part of the
 * package.
 */
type Column = TableColumn;
type Row = TableRow;
type Scene = {
  title: string;
  use: string;
  columns: readonly Column[];
  rows: readonly Row[];
  states: readonly string[];
  /** The step that finishes a row and goes to the next: the Peek's commit. */
  commit?: { label: string; state: string };
  add?: string;
  /** Draw only the rows in view (TW7). */
  windowed?: boolean;
};

/** A state is a square and a word. The square's colour is the one the graph's progress line uses (LUN-12.22). */
const MARKS: Record<string, 'open' | 'done' | 'checked'> = {
  Open: 'open',
  Translated: 'done',
  Approved: 'checked',
  Planned: 'open',
  Recorded: 'done',
  Checked: 'checked',
};

const LANGUAGES = [
  ['de', 'German'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['it', 'Italian'],
  ['nl', 'Dutch'],
] as const;
const TEXTS: readonly (readonly [string, string, ...string[]])[] = [
  [
    'menu.file.open',
    'Open project…',
    'Projekt öffnen…',
    'Ouvrir un projet…',
    'Abrir proyecto…',
    'Apri progetto…',
  ],
  ['menu.file.save', 'Save', 'Speichern', 'Enregistrer', 'Guardar', 'Salva'],
  [
    'menu.file.export',
    'Export subtitles',
    'Untertitel exportieren',
    'Exporter les sous-titres',
    'Exportar subtítulos',
    '',
  ],
  [
    'dialog.unsaved.title',
    'Leave without saving?',
    'Ohne Speichern verlassen?',
    'Quitter sans enregistrer ?',
    '',
    '',
  ],
  [
    'dialog.unsaved.body',
    'Your changes to {name} will be lost if you leave now.',
    'Ihre Änderungen an {name} gehen verloren, wenn Sie die Seite jetzt verlassen, ohne vorher zu speichern.',
    'Vos modifications de {name} seront perdues si vous quittez maintenant.',
    '',
    '',
  ],
  ['toast.exported', 'Exported {count} files', '', '{count} fichiers exportés', '', ''],
  ['empty.projects', 'No projects yet', '', 'Aucun projet', 'Aún no hay proyectos', ''],
  ['button.retry', 'Try again', 'Erneut versuchen', 'Réessayer', 'Reintentar', 'Riprova'],
  ['label.speaker', 'Speaker', 'Sprecher', 'Intervenant', 'Hablante', 'Relatore'],
  ['label.duration', 'Duration', 'Dauer', 'Durée', 'Duración', 'Durata'],
];
const translate: Scene = {
  title: 'Interface texts',
  use: 'Side by side: a source to read, a column to write per language, a state per entry (translation, review)',
  states: ['Open', 'Translated', 'Approved'],
  commit: { label: 'Approve and go on', state: 'Approved' },
  columns: [
    { id: 'source', label: 'English · Source', kind: 'read', grow: 1 },
    ...LANGUAGES.map(([id, label]) => ({
      id,
      label,
      kind: 'write' as const,
      grow: 1,
      tracked: true,
    })),
  ],
  rows: TEXTS.map(([label, source, ...targets], index) => ({
    id: `t${index}`,
    label,
    state: 'Open',
    limit: index === 4 ? 80 : undefined,
    cells: {
      source,
      ...Object.fromEntries(LANGUAGES.map(([id], at) => [id, targets[at] ?? ''])),
    },
    // The first rows of each language are reviewed already, fewer with every language further right.
    states: Object.fromEntries(
      LANGUAGES.map(([id], at) => [
        id,
        !targets[at] ? 'Open' : index < 3 - at || index > 7 + at ? 'Approved' : 'Translated',
      ]),
    ),
    findings: index === 4 ? { de: 'Longer than 80 characters' } : undefined,
  })),
};
const records: Scene = {
  title: 'Sessions',
  use: 'Records: many rows with the same facts, sorted by a column, a note to write (sessions, files, measurements)',
  states: ['Planned', 'Recorded', 'Checked'],
  add: 'New session',
  columns: [
    { id: 'name', label: 'Session', kind: 'text', grow: 2, sortable: true },
    { id: 'person', label: 'Participant', kind: 'text', grow: 1, sortable: true },
    { id: 'date', label: 'Date', kind: 'text', sortable: true },
    { id: 'minutes', label: 'Minutes', kind: 'number', sortable: true },
    { id: 'state', label: 'State', kind: 'state', sortable: true },
    { id: 'note', label: 'Note', kind: 'write', grow: 2 },
  ],
  rows: (
    [
      ['Baseline, eyes closed', 'P-014', '2026-11-03', '12', 'Checked', ''],
      ['Baseline, eyes open', 'P-014', '2026-11-03', '12', 'Checked', ''],
      ['Breathing, slow', 'P-014', '2026-11-04', '25', 'Recorded', 'Belt slipped after minute 18.'],
      ['Breathing, paced', 'P-015', '2026-11-04', '25', 'Recorded', ''],
      ['Counting task', 'P-015', '2026-11-05', '8', 'Recorded', ''],
      ['Calm video', 'P-016', '2026-11-06', '31', 'Planned', ''],
      ['Counting task', 'P-016', '2026-11-06', '8', 'Planned', ''],
      ['Follow-up', 'P-014', '2026-11-12', '15', 'Planned', 'Ask about sleep.'],
    ] as const
  ).map(([name, person, date, minutes, state, note], index) => ({
    id: `r${index}`,
    cells: { name, person, date, minutes, note },
    state,
    finding: index === 2 ? 'Signal lost for 40 s' : undefined,
  })),
};
/** TW7: a long file (up to 100,000 entries): only the rows in view are drawn. */
const many: Scene = {
  title: 'Subtitle file',
  use: 'A long file: 100,000 rows, only those in view drawn (TW7)',
  states: ['Open', 'Translated', 'Approved'],
  commit: { label: 'Approve and go on', state: 'Approved' },
  windowed: true,
  columns: [
    { id: 'source', label: 'English · Source', kind: 'read', grow: 1 },
    { id: 'de', label: 'German', kind: 'write', grow: 1, tracked: true },
  ],
  rows: Array.from({ length: 100_000 }, (_, index) => ({
    id: `m${index}`,
    label: `line.${index + 1}`,
    state: 'Open',
    cells: {
      source: `Line ${index + 1}: the harbour wakes before the ferries.`,
      de: index % 3 === 0 ? `Zeile ${index + 1}: der Hafen erwacht vor den Fähren.` : '',
    },
    states: { de: index % 3 === 0 ? 'Translated' : 'Open' },
  })),
};
const SCENES = { translate, records, many } as const;
type SceneId = keyof typeof SCENES;

const mark = (state: string) => MARKS[state] ?? 'open';

function Mark({ state }: { state: string }) {
  return <StateLine state={mark(state)}>{state}</StateLine>;
}

const stateOf = (row: Row, column: Column) =>
  column.tracked ? (row.states?.[column.id] ?? 'Open') : row.state;

const resize = (all: Record<string, number>, id: string, size: number | null) => {
  const next = { ...all };
  if (size === null) delete next[id];
  else next[id] = size;
  return next;
};

type State = { scene: SceneId; size: Size };
function read(): State {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') ?? '';
  const size = params.get('size') ?? '';
  return {
    scene: scene in SCENES ? (scene as SceneId) : 'translate',
    size: (SIZES as readonly string[]).includes(size) ? (size as Size) : 'm',
  };
}

function Table() {
  const [state, setState] = useState(read);
  const scene: Scene = SCENES[state.scene];
  const [rows, setRows] = useState(scene.rows);
  const [selected, setSelected] = useState<string | null>(scene.rows[4]?.id ?? null);
  const [chosen, setChosen] = useState<string[]>([]);
  // The column being worked in, and which tracked columns are shown.
  const [col, setCol] = useState('de');
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [languages, setLanguages] = useState<Record<string, boolean>>({ nl: false });
  const [sort, setSort] = useState<{ id: string; down: boolean } | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [size, setSize] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const search = useAnchorSearch();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.documentElement.dataset.density = state.size;
    history.replaceState(null, '', `?${new URLSearchParams(state)}`);
  }, [state]);
  const choose = (id: SceneId) => {
    setState({ ...state, scene: id });
    setRows(SCENES[id].rows);
    setSelected(SCENES[id].rows[4]?.id ?? null);
    setChosen([]);
    setSort(null);
    setShown({});
    setCol('de');
    setWidths({});
    setHeights({});
  };

  const columns = scene.columns.filter((column) => languages[column.id] !== false);
  const tracked = columns.filter((column) => column.tracked);
  const active = tracked.find((column) => column.id === col) ?? tracked[0] ?? null;
  // A row is shown when one of its shown entries has a state that is shown.
  const visible = rows.filter((row) =>
    tracked.length > 0
      ? tracked.some((column) => shown[stateOf(row, column)] !== false)
      : shown[row.state] !== false,
  );
  const count = (entry: string) =>
    tracked.length > 0
      ? rows.reduce(
          (sum, row) => sum + tracked.filter((column) => stateOf(row, column) === entry).length,
          0,
        )
      : rows.filter((row) => row.state === entry).length;
  const value = (row: Row, id: string) => (id === 'state' ? row.state : (row.cells[id] ?? ''));
  const ordered = sort
    ? [...visible].sort(
        (a, b) =>
          value(a, sort.id).localeCompare(value(b, sort.id), undefined, { numeric: true }) *
          (sort.down ? -1 : 1),
      )
    : visible;
  const row = rows.find((entry) => entry.id === selected);
  const fieldOf = (id: string) =>
    box.current?.querySelector<HTMLElement>(
      `[data-row="${id}"] [data-column="${active?.id}"] .ui-dt-field`,
    ) ?? box.current?.querySelector<HTMLElement>(`[data-row="${id}"] .ui-dt-field`);
  const go = (by: number, intoField = false) => {
    const next = ordered[ordered.findIndex((entry) => entry.id === selected) + by];
    if (!next) return;
    setSelected(next.id);
    requestAnimationFrame(() => {
      box.current?.querySelector(`[data-row="${next.id}"]`)?.scrollIntoView({ block: 'nearest' });
      if (intoField) fieldOf(next.id)?.focus();
    });
  };
  const keys = useTableKeys({
    rows: ordered,
    selected,
    onSelect: (id) => setSelected(id),
    onCommit: () => finish(),
    fieldOf: (id) => fieldOf(id),
    chosen,
    onChoose: setChosen,
  });
  const commit = scene.commit;
  // The commit finishes the entry one stands in (a row, or one language of it) and goes on to the next row.
  const finish = () => {
    if (!row || !commit) return;
    setRows((all) =>
      all.map((entry) =>
        entry.id !== row.id
          ? entry
          : active
            ? { ...entry, states: { ...entry.states, [active.id]: commit.state } }
            : { ...entry, state: commit.state },
      ),
    );
    go(1, true);
  };

  const hidden = scene.states.filter((entry) => shown[entry] === false);
  const parts: InspectorPart[] = row
    ? [
        {
          id: 'row',
          label: row.label ?? row.cells[scene.columns[0]!.id] ?? 'Row',
          body: (
            <div className="tb-details">
              <dl className="tb-facts">
                {scene.columns
                  .filter((column) => column.kind !== 'write' && column.kind !== 'state')
                  .map((column) => (
                    <div key={column.id} data-wide={column.kind === 'read' || undefined}>
                      <dt>{column.label}</dt>
                      <dd>{row.cells[column.id]}</dd>
                    </div>
                  ))}
                {active && (
                  <div data-wide="">
                    <dt>{active.label}</dt>
                    <dd>{row.cells[active.id] || 'Empty'}</dd>
                  </div>
                )}
                <div>
                  <dt>State</dt>
                  <dd>
                    <Mark state={active ? stateOf(row, active) : row.state} />
                  </dd>
                </div>
                {row.limit && active && (
                  <div>
                    <dt>Length</dt>
                    <dd>
                      {(row.cells[active.id] ?? '').length} of {row.limit}
                    </dd>
                  </div>
                )}
              </dl>
              {(active ? row.findings?.[active.id] : row.finding) && (
                <p className="tb-about">{active ? row.findings?.[active.id] : row.finding}</p>
              )}
            </div>
          ),
        },
      ]
    : [];
  const sections = parts.map((part) => ({
    id: part.id,
    label: 'Row',
    icon: 'info-circle' as const,
  }));
  const pane = useInspectorPane({ mode: 'peek', sectionIds: sections.map((entry) => entry.id) });
  useShellEsc({ search: search.esc, inspector: pane.esc });
  const slots: PeekSlots = {
    actions: [
      {
        id: 'show',
        label: 'Show',
        icon: 'eye',
        run: () => {},
        choices: scene.states.map((id) => ({
          id,
          label: id,
          checked: shown[id] !== false,
          onChange: (on: boolean) => setShown((now) => ({ ...now, [id]: on })),
        })),
      },
      ...(scene.columns.some((column) => column.tracked)
        ? [
            {
              id: 'languages',
              label: 'Languages',
              icon: 'language' as const,
              run: () => {},
              choices: scene.columns
                .filter((column) => column.tracked)
                .map((column) => ({
                  id: column.id,
                  label: column.label,
                  checked: languages[column.id] !== false,
                  onChange: (on: boolean) => setLanguages((now) => ({ ...now, [column.id]: on })),
                })),
            },
          ]
        : []),
      ...(scene.add ? [{ id: 'add', label: scene.add, icon: 'plus' as const, run: () => {} }] : []),
    ],
    commit: commit && row ? { label: commit.label, icon: 'check', run: finish } : null,
    remove: scene.add && row ? { label: 'Delete the row', icon: 'trash', run: () => {} } : null,
  };

  return (
    <div className="table-lab">
      <form className="table-bar" aria-label="Table">
        <label>
          scene
          <select value={state.scene} onChange={(event) => choose(event.target.value as SceneId)}>
            {(Object.keys(SCENES) as SceneId[]).map((id) => (
              <option key={id} value={id}>
                {SCENES[id].use}
              </option>
            ))}
          </select>
        </label>
        <label>
          size
          <select
            value={state.size}
            onChange={(event) => setState({ ...state, size: event.target.value as Size })}
          >
            {SIZES.map((entry) => (
              <option key={entry}>{entry}</option>
            ))}
          </select>
        </label>
      </form>
      <div className="table-shell">
        <DialogHost>
          <ShellFrame
            workspaceLabel={scene.title}
            workspace={
              <div className="tw" ref={box} onKeyDown={keys}>
                <WorkspacePath
                  parts={['Harbour documentary', scene.title]}
                  aside={
                    <>
                      <span>
                        {ordered.length} of {rows.length} rows
                        {hidden.length > 0 && `, without ${hidden.join(' and ')}`}
                        {chosen.length > 1 && `, ${chosen.length} chosen`}
                      </span>
                      {scene.states.map((entry) => (
                        <StateLine key={entry} state={mark(entry)}>
                          {count(entry)} {entry.toLowerCase()}
                        </StateLine>
                      ))}
                    </>
                  }
                />
                <DataTable
                  label={scene.title}
                  columns={columns}
                  rows={ordered}
                  marks={MARKS}
                  labels={{
                    empty: 'Empty',
                    row: (n) => (n === 0 ? 'Row' : `Row ${n}`),
                    width: (name) => `Width of ${name}`,
                    height: (n) => `Height of row ${n}`,
                    done: (count, of) => `${count} of ${of}`,
                  }}
                  selected={selected}
                  windowed={scene.windowed}
                  chosen={chosen}
                  onChoose={setChosen}
                  sort={sort}
                  active={active?.id ?? null}
                  onSelect={(id, column) => {
                    setSelected(id);
                    if (column && tracked.some((entry) => entry.id === column)) setCol(column);
                  }}
                  widths={widths}
                  heights={heights}
                  onWidth={(id, width) => setWidths((now) => resize(now, id, width))}
                  onHeight={(id, height) => setHeights((now) => resize(now, id, height))}
                  onSort={(id) =>
                    setSort((now) =>
                      now?.id !== id ? { id, down: false } : now.down ? null : { id, down: true },
                    )
                  }
                  onCell={(id, column, text) =>
                    setRows((all) =>
                      all.map((entry) =>
                        entry.id === id
                          ? {
                              ...entry,
                              cells: { ...entry.cells, [column]: text },
                              // Writing in a tracked entry takes its review away: it is translated, or open again.
                              states: tracked.some((known) => known.id === column)
                                ? { ...entry.states, [column]: text ? 'Translated' : 'Open' }
                                : entry.states,
                            }
                          : entry,
                      ),
                    )
                  }
                />
                {ordered.length === 0 && (
                  <p className="tw-empty">
                    <Icon name="eye" /> Nothing is shown. Choose in Show what to see.
                  </p>
                )}
              </div>
            }
            rail={
              <RailFrame
                label="Navigation"
                home={{ label: 'Project', icon: 'topology-star-3', run: () => {}, current: false }}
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
                label="Row"
                resizeLabel="Inspector width"
                open={pane.expanded}
                contexts={{ [row?.id ?? 'none']: parts }}
                contextId={row?.id ?? 'none'}
                activeId={pane.activeId}
                focusRequest={pane.focusRequest}
                jumpRequest={pane.jumpRequest}
                size={size}
                onSize={setSize}
                onActive={(id) => pane.setActive(id)}
                onProgress={(id, at) => setProgress((now) => ({ ...now, [id]: at }))}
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
    <Table />
  </StrictMode>,
);
