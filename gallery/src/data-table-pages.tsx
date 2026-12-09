import { useRef, useState } from 'react';
import { DataTable, useTableKeys, type TableColumn, type TableRow } from '../../packages/ui/src';

// the gallery's `DataTable` page. Sample data only; the table itself is the package's.
const MARKS = {
  Open: 'open',
  Translated: 'done',
  Approved: 'checked',
  Planned: 'open',
  Recorded: 'done',
  Checked: 'checked',
} as const;
const LANGUAGES = [
  ['de', 'German'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['it', 'Italian'],
  ['nl', 'Dutch'],
  ['pt', 'Portuguese'],
  ['pl', 'Polish'],
  ['sv', 'Swedish'],
] as const;
const TEXTS = [
  ['menu.file.open', 'Open project…', 'Projekt öffnen…', 'Ouvrir un projet…'],
  ['menu.file.save', 'Save', 'Speichern', 'Enregistrer'],
  ['menu.file.export', 'Export subtitles', 'Untertitel exportieren', ''],
  ['button.retry', 'Try again', '', 'Réessayer'],
  ['label.speaker', 'Speaker', 'Sprecher', 'Intervenant'],
] as const;

const labels = {
  empty: 'Empty',
  row: (n: number) => (n === 0 ? 'Row' : `Row ${n}`),
  width: (name: string) => `Width of ${name}`,
  height: (n: number) => `Height of row ${n}`,
  done: (count: number, of: number) => `${count} of ${of}`,
};

export function DataTableDemo({
  scene,
  languages = 4,
}: {
  scene: 'translate' | 'records';
  languages?: number;
}) {
  const shown = LANGUAGES.slice(0, languages);
  const columns: TableColumn[] =
    scene === 'translate'
      ? [
          { id: 'source', label: 'English · Source', kind: 'read', grow: 1 },
          ...shown.map(([id, label]) => ({
            id,
            label,
            kind: 'write' as const,
            grow: 1,
            tracked: true,
          })),
        ]
      : [
          { id: 'name', label: 'Session', kind: 'text', grow: 2, sortable: true },
          { id: 'minutes', label: 'Minutes', kind: 'number', sortable: true },
          { id: 'state', label: 'State', kind: 'state', sortable: true },
          { id: 'note', label: 'Note', kind: 'write', grow: 2 },
        ];
  const [rows, setRows] = useState<TableRow[]>(() =>
    scene === 'translate'
      ? TEXTS.map(([label, source, ...targets], index) => ({
          id: `t${index}`,
          label,
          state: 'Open',
          cells: {
            source,
            ...Object.fromEntries(shown.map(([id], at) => [id, targets[at] ?? ''])),
          },
          states: Object.fromEntries(
            shown.map(([id], at) => [
              id,
              !targets[at] ? 'Open' : index < 2 - at ? 'Approved' : 'Translated',
            ]),
          ),
          findings: index === 3 ? { de: 'Longer than 80 characters' } : undefined,
        }))
      : [
          ['Baseline, eyes closed', '12', 'Checked'],
          ['Breathing, slow', '25', 'Recorded'],
          ['Counting task', '8', 'Planned'],
        ].map(([name, minutes, state], index) => ({
          id: `r${index}`,
          cells: { name: name!, minutes: minutes!, note: '' },
          state: state!,
          finding: index === 1 ? 'Signal lost for 40 s' : undefined,
        })),
  );
  const [selected, setSelected] = useState<string | null>(rows[1]?.id ?? null);
  const [active, setActive] = useState<string | null>(scene === 'translate' ? 'de' : null);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [sort, setSort] = useState<{ id: string; down: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Two queries: one selector list would give the row's first field, whatever the column worked in.
  const fieldOf = (id: string) =>
    box.current?.querySelector<HTMLElement>(
      `[data-row="${id}"] [data-column="${active}"] textarea`,
    ) ?? box.current?.querySelector<HTMLElement>(`[data-row="${id}"] textarea`);
  // Approve and go on: the entry one stands in becomes Approved, and focus lands in the next row's field.
  const finish = () => {
    const at = rows.findIndex((row) => row.id === selected);
    if (at < 0) return;
    setRows((all) =>
      all.map((row, index) =>
        index !== at
          ? row
          : active
            ? { ...row, states: { ...row.states, [active]: 'Approved' } }
            : { ...row, state: 'Checked' },
      ),
    );
    const next = rows[at + 1];
    if (!next) return;
    setSelected(next.id);
    requestAnimationFrame(() => fieldOf(next.id)?.focus());
  };
  const keys = useTableKeys({
    rows,
    selected,
    onSelect: setSelected,
    onCommit: finish,
    fieldOf,
  });
  const ordered = sort
    ? [...rows].sort(
        (a, b) =>
          (sort.id === 'state' ? a.state : (a.cells[sort.id] ?? '')).localeCompare(
            sort.id === 'state' ? b.state : (b.cells[sort.id] ?? ''),
            undefined,
            { numeric: true },
          ) * (sort.down ? -1 : 1),
      )
    : rows;
  const resize = (all: Record<string, number>, id: string, size: number | null) => {
    const next = { ...all };
    if (size === null) delete next[id];
    else next[id] = size;
    return next;
  };
  return (
    <div ref={box} onKeyDown={keys} style={{ maxHeight: 360, overflow: 'auto' }}>
      <DataTable
        label={scene === 'translate' ? 'Interface texts' : 'Sessions'}
        columns={columns}
        rows={ordered}
        marks={MARKS}
        labels={labels}
        selected={selected}
        active={active}
        sort={sort}
        widths={widths}
        heights={heights}
        onSelect={(id, column) => {
          setSelected(id);
          if (column && shown.some(([lang]) => lang === column)) setActive(column);
        }}
        onSort={(id) =>
          setSort((now) =>
            now?.id !== id ? { id, down: false } : now.down ? null : { id, down: true },
          )
        }
        onCell={(id, column, text) =>
          setRows((all) =>
            all.map((row) =>
              row.id === id
                ? {
                    ...row,
                    cells: { ...row.cells, [column]: text },
                    states: shown.some(([lang]) => lang === column)
                      ? { ...row.states, [column]: text ? 'Translated' : 'Open' }
                      : row.states,
                  }
                : row,
            ),
          )
        }
        onWidth={(id, width) => setWidths((now) => resize(now, id, width))}
        onHeight={(id, height) => setHeights((now) => resize(now, id, height))}
      />
    </div>
  );
}
