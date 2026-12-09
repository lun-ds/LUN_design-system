import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Icon } from './Icon';
import { StateLine } from './StateLine';

/** `read` is text to read, `write` a field that grows with its text, `number` stands at the right, `state` is a line and a word. */
export type TableColumn = {
  id: string;
  label: string;
  kind: 'read' | 'write' | 'number' | 'state' | 'text';
  /** Share of the free width; a column without it is as wide as its content. */
  grow?: number;
  sortable?: boolean;
  /** A written column whose every cell has a state of its own (a language). The states and the progress show while it is `active`. */
  tracked?: boolean;
};
export type TableRow = {
  id: string;
  /** A small label above the first read cell: a key, a context. */
  label?: string;
  cells: Record<string, string>;
  state: string;
  /** What is wrong, in words. */
  finding?: string;
  limit?: number;
  /** The state of each cell of a tracked column, and what is wrong with it. */
  states?: Record<string, string>;
  findings?: Record<string, string>;
};

/** Draws a line the user may move (LUN-17.16): the size at the press plus how far the hand has moved. A double press gives the own size back. */
function draw(
  axis: 'x' | 'y',
  least: number,
  set: (size: number | null) => void,
  label: string,
  now: number,
) {
  return {
    role: 'separator' as const,
    tabIndex: 0,
    'aria-label': label,
    'aria-valuenow': now,
    'aria-valuemin': least,
    'aria-orientation': axis === 'x' ? ('vertical' as const) : ('horizontal' as const),
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      event.stopPropagation();
      event.preventDefault();
      const grip = event.currentTarget;
      const box = grip.parentElement!.getBoundingClientRect();
      const [from, size] =
        axis === 'x'
          ? [event.clientX, box.width]
          : [event.clientY, grip.closest('[data-row]')!.getBoundingClientRect().height];
      grip.setPointerCapture(event.pointerId);
      const move = (now: PointerEvent) =>
        set(Math.max(least, Math.round(size + (axis === 'x' ? now.clientX : now.clientY) - from)));
      const stop = () => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', stop);
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', stop);
    },
    onDoubleClick: (event: ReactMouseEvent) => {
      event.stopPropagation();
      set(null);
    },
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
      const by = (
        axis === 'x' ? { ArrowLeft: -10, ArrowRight: 10 } : { ArrowUp: -10, ArrowDown: 10 }
      )[event.key as 'ArrowLeft'];
      if (!by) return;
      event.preventDefault();
      event.stopPropagation();
      const box = (
        axis === 'x'
          ? event.currentTarget.parentElement!
          : event.currentTarget.closest('[data-row]')!
      ).getBoundingClientRect();
      set(Math.max(least, Math.round((axis === 'x' ? box.width : box.height) + by)));
    },
  };
}

/**
 * The table to work in (TW1 to TW6): text side by side in many languages and records with facts of many kinds, in one grid. The head stays
 * on top and the first column stays left. A row is chosen by a press anywhere on it or by its number; the number of the chosen row is
 * inverted, the row itself only steps to a block, so that a field in it stays white (grey reads, white writes). A tracked column has a
 * state per cell and the count of what is done under its name; the column worked in (`active`) shows them: a done entry as a line at its
 * start, a checked one as a check at its end, and the progress as a line at the head's foot (LUN-17.23). The right edge of a column's
 * name sets its width and the lower edge of a row's number its height; the product keeps what is drawn (LUN-17.18).
 * Sorting and what is shown stay the product's: the table draws `sort` and calls `onSort`; it never sorts or filters itself.
 */
export function DataTable({
  label,
  columns,
  rows,
  marks,
  selected,
  active,
  sort,
  widths,
  heights,
  onSelect,
  onSort,
  onCell,
  onWidth,
  onHeight,
  labels,
  windowed = false,
  chosen = [],
  onChoose,
}: {
  label: string;
  columns: readonly TableColumn[];
  rows: readonly TableRow[];
  /** A product's state words, each as a line of LUN-12.22. */
  marks: Readonly<Record<string, 'open' | 'done' | 'checked'>>;
  selected: string | null;
  /** The column being worked in, when a tracked column is. */
  active: string | null;
  sort: { id: string; down: boolean } | null;
  /** Widths and heights the user has drawn. A column or row without one sizes itself. */
  widths: Readonly<Record<string, number>>;
  heights: Readonly<Record<string, number>>;
  onSelect: (row: string, column?: string) => void;
  onSort: (id: string) => void;
  onCell: (row: string, column: string, value: string) => void;
  onWidth: (column: string, width: number | null) => void;
  onHeight: (row: string, height: number | null) => void;
  labels: {
    /** The placeholder of a field with no text. */
    empty: string;
    /** The name of row `n` (counted from 1): its handle. */
    row: (n: number) => string;
    width: (column: string) => string;
    height: (n: number) => string;
    /** How many of the column's entries are done: "3 of 10". */
    done: (count: number, of: number) => string;
  };
  /**
   * TW7: draw only the rows in view of the nearest scrolling ancestor (and a little beyond), so that 100,000 rows stay smooth. Rows of
   * unknown height are estimated from those measured; the chosen row is always drawn, so focus and keys keep working.
   */
  windowed?: boolean;
  /** TW8: rows chosen together for a batch action, besides the one row being worked in (`selected`). */
  chosen?: readonly string[];
  /**
   * With it, Shift and a press on a row choose the rows from the selected one to it, Cmd or Ctrl and a press add or remove one row, and
   * a plain press leaves only the selected row (`useTableKeys` gives Shift and the arrows).
   */
  onChoose?: (rows: string[]) => void;
}) {
  const uid = useId();
  // A separator that can be focused tells its value: the size it has now, measured after every render and when the table resizes.
  const root = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<{
    columns: Record<string, number>;
    rows: Record<string, number>;
  }>({ columns: {}, rows: {} });
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const measure = () => {
      const next = {
        columns: Object.fromEntries(
          [...box.querySelectorAll<HTMLElement>('[data-head]')].map((el) => [
            el.dataset.head!,
            Math.round(el.offsetWidth),
          ]),
        ),
        rows: Object.fromEntries(
          [...box.querySelectorAll<HTMLElement>('[data-row]')].map((el) => [
            el.dataset.row!,
            Math.round(el.offsetHeight),
          ]),
        ),
      };
      setSizes((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  });
  // TW7: what is in view, measured against the nearest scrolling ancestor; heights measured once a row has been drawn.
  const start = useRef<HTMLDivElement>(null);
  const measured = useRef(new Map<string, number>());
  const [view, setView] = useState({ top: 0, height: 0 });
  const [measures, setMeasures] = useState(0);
  useLayoutEffect(() => {
    if (!windowed) return;
    const table = root.current;
    if (!table) return;
    let scroller: HTMLElement | null = table.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY))
      scroller = scroller.parentElement;
    const area = scroller ?? document.documentElement;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const first = start.current?.getBoundingClientRect().top ?? 0;
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const next = { top: Math.max(0, top - first), height: area.clientHeight || innerHeight };
        setView((now) =>
          Math.abs(now.top - next.top) < 1 && now.height === next.height ? now : next,
        );
      });
    };
    update();
    const target = scroller ?? window;
    target.addEventListener('scroll', update, { passive: true });
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    watch?.observe(area);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener('scroll', update);
      watch?.disconnect();
    };
  }, [windowed]);
  useLayoutEffect(() => {
    if (!windowed) return;
    let changed = false;
    for (const element of root.current?.querySelectorAll<HTMLElement>('[data-row]') ?? []) {
      const height = element.offsetHeight;
      if (Math.abs((measured.current.get(element.dataset.row!) ?? 0) - height) > 0.5) {
        measured.current.set(element.dataset.row!, height);
        changed = true;
      }
    }
    if (changed) setMeasures((now) => now + 1);
  });
  // Where each row starts. Typing changes a row's text, not where rows stand, so this is computed again only when the rows' order, their
  // drawn heights or a measure change: that keeps a key press in a long file cheap.
  const order = `${rows.length}:${rows[0]?.id}:${rows.at(-1)?.id}`;
  const offsets = useMemo(() => {
    const result = new Float64Array(rows.length + 1);
    if (!windowed) return result;
    let sum = 0;
    let count = 0;
    for (const value of measured.current.values()) {
      sum += value;
      count++;
    }
    const estimate = count ? sum / count : 44;
    for (let index = 0; index < rows.length; index++) {
      const id = rows[index]!.id;
      result[index + 1] = result[index]! + (heights[id] ?? measured.current.get(id) ?? estimate);
    }
    return result;
    // `order` stands for the rows' order; their text does not move them.
  }, [windowed, order, heights, measures]);
  /** The first row whose end lies below a height, by halving. */
  const rowAt = (y: number) => {
    let low = 0;
    let high = rows.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (offsets[middle + 1]! <= y) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const beyond = 400;
  const shown: number[] = [];
  if (windowed) {
    const from = rowAt(view.top - beyond);
    const to = Math.min(rows.length, rowAt(view.top + (view.height || 800) + beyond) + 1);
    const current = rows.findIndex((row) => row.id === selected);
    if (current >= 0 && current < from) shown.push(current);
    for (let index = from; index < to; index++) shown.push(index);
    if (current >= to) shown.push(current);
  }

  // TW8: a press with Shift chooses a range from the selected row, with Cmd or Ctrl one row more or less.
  const choose = (
    event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean },
    id: string,
  ): boolean => {
    if (!onChoose) return false;
    if (event.shiftKey) {
      const from = rows.findIndex((row) => row.id === selected);
      const to = rows.findIndex((row) => row.id === id);
      if (from < 0 || to < 0) return false;
      const [low, high] = from < to ? [from, to] : [to, from];
      onChoose(rows.slice(low, high + 1).map((row) => row.id));
      return true;
    }
    if (event.metaKey || event.ctrlKey) {
      const now = new Set(chosen.length ? chosen : selected ? [selected] : []);
      if (now.has(id)) now.delete(id);
      else now.add(id);
      onChoose([...now]);
      return true;
    }
    if (chosen.length) onChoose([]);
    return false;
  };
  const isChosen = new Set(chosen);

  const mark = (state: string) => marks[state] ?? 'open';
  const stateOf = (row: TableRow, column: TableColumn) =>
    column.tracked ? (row.states?.[column.id] ?? 'Open') : row.state;
  const template = `var(--dt-handle) ${columns
    .map((column) =>
      widths[column.id]
        ? `${widths[column.id]}px`
        : column.grow
          ? `minmax(var(--table-column-min), ${column.grow}fr)`
          : 'max-content',
    )
    .join(' ')}`;
  const cell = (row: TableRow, column: TableColumn): ReactNode => {
    const value = column.kind === 'state' ? row.state : (row.cells[column.id] ?? '');
    if (column.kind === 'state')
      return (
        <>
          <StateLine state={mark(row.state)}>{row.state}</StateLine>
          {row.finding && <span className="ui-dt-finding">{row.finding}</span>}
        </>
      );
    if (column.kind === 'write') {
      const finding = row.findings?.[column.id];
      // Encoded: `aria-describedby` is a list parted by spaces, and a product's ids may hold one.
      const about = finding ? `${uid}-${encodeURIComponent(`${row.id} ${column.id}`)}` : undefined;
      // The state of a tracked entry, in the column worked in: a check is told from the line by its shape, not by its colour.
      const reached = column.tracked && column.id === active ? mark(stateOf(row, column)) : 'open';
      return (
        <>
          {reached === 'done' && <StateLine standing state="done" />}
          {reached === 'checked' && (
            <span className="ui-dt-check">
              <Icon name="check" />
            </span>
          )}
          <textarea
            className="ui-dt-field"
            rows={1}
            aria-label={`${column.label}, ${row.label ?? row.cells[columns[0]!.id]}${
              column.tracked ? `, ${stateOf(row, column)}` : ''
            }`}
            aria-invalid={finding ? true : undefined}
            aria-describedby={about}
            placeholder={labels.empty}
            value={value}
            onChange={(event) => onCell(row.id, column.id, event.target.value)}
            onFocus={() => onSelect(row.id, column.id)}
          />
          {finding && (
            <span id={about} className="ui-dt-finding">
              {finding}
            </span>
          )}
        </>
      );
    }
    return (
      <>
        {column.kind === 'read' && row.label && <small className="ui-dt-label">{row.label}</small>}
        <span>{value}</span>
      </>
    );
  };
  // A tracked column's progress, counted in one pass over the rows.
  const progress = (column: TableColumn) => {
    let done = 0;
    let checked = 0;
    for (const row of rows) {
      const state = mark(stateOf(row, column));
      if (state !== 'open') done++;
      if (state === 'checked') checked++;
    }
    const of = rows.length || 1;
    return { done: done / of, checked: checked / of };
  };
  const shares = Object.fromEntries(
    columns.filter((column) => column.tracked).map((column) => [column.id, progress(column)]),
  );
  const share = (column: TableColumn, reached: 'done' | 'checked') =>
    shares[column.id]?.[reached] ?? 0;
  return (
    <div
      ref={root}
      className="ui-data-table"
      role="table"
      aria-label={label}
      aria-rowcount={windowed ? rows.length + 1 : undefined}
      style={{ '--dt-columns': template } as CSSProperties}
    >
      <div className="ui-dt-head" role="row">
        <span role="columnheader" aria-label={labels.row(0)} className="ui-dt-stays" />
        {columns.map((column, index) => (
          <span
            key={column.id}
            role="columnheader"
            data-head={column.id}
            data-kind={column.kind}
            data-active={(column.tracked && column.id === active) || undefined}
            className={index === 0 ? 'ui-dt-stays ui-dt-stays-first' : undefined}
            aria-sort={
              sort?.id === column.id ? (sort.down ? 'descending' : 'ascending') : undefined
            }
          >
            {column.sortable ? (
              <button type="button" className="ui-dt-sort" onClick={() => onSort(column.id)}>
                {column.label}
                {sort?.id === column.id && <i data-down={sort.down || undefined} />}
              </button>
            ) : (
              column.label
            )}
            {column.tracked && (
              <small>
                {labels.done(Math.round(share(column, 'done') * rows.length), rows.length)}
              </small>
            )}
            {column.tracked && column.id === active && (
              <span className="ui-dt-progress" aria-hidden="true">
                <i style={{ width: `${share(column, 'done') * 100}%` }} />
                <i data-checked="" style={{ width: `${share(column, 'checked') * 100}%` }} />
              </span>
            )}
            <i
              className="ui-dt-grip-column"
              {...draw(
                'x',
                60,
                (width) => onWidth(column.id, width),
                labels.width(column.label),
                sizes.columns[column.id] ?? 0,
              )}
            />
          </span>
        ))}
      </div>
      {windowed && <div ref={start} className="ui-dt-spacer" role="presentation" />}
      {(windowed ? shown : rows.map((_, index) => index)).flatMap((index, at, list) => {
        const row = rows[index]!;
        // In a window, the rows not drawn keep their room as one empty block before the next drawn row.
        const before = at === 0 ? 0 : offsets[list[at - 1]! + 1]!;
        const gap = windowed ? offsets[index]! - before : 0;
        return [
          gap > 0.5 ? (
            <div
              key={`gap-${index}`}
              className="ui-dt-spacer"
              role="presentation"
              style={{ height: gap }}
            />
          ) : null,
          <div
            key={row.id}
            className="ui-dt-row"
            role="row"
            aria-rowindex={windowed ? index + 2 : undefined}
            data-row={row.id}
            data-keeps-inspector=""
            data-selected={row.id === selected || undefined}
            data-chosen={(isChosen.has(row.id) && row.id !== selected) || undefined}
            data-sized={heights[row.id] ? '' : undefined}
            style={heights[row.id] ? { height: heights[row.id] } : undefined}
            onPointerDown={(event) => {
              if (choose(event, row.id) && !event.shiftKey) return;
              onSelect(row.id);
            }}
          >
            {/* The row's number is its header; the cell has no box of its own. */}
            <div role="rowheader" className="ui-dt-rowhead">
              <i
                className="ui-dt-grip-row ui-dt-stays"
                {...draw(
                  'y',
                  32,
                  (height) => onHeight(row.id, height),
                  labels.height(index + 1),
                  sizes.rows[row.id] ?? 0,
                )}
              />
              <button
                type="button"
                className="ui-dt-handle ui-dt-stays"
                data-handle=""
                aria-label={labels.row(index + 1)}
                aria-pressed={row.id === selected || isChosen.has(row.id)}
                onClick={(event) => {
                  // Safari does not focus a button that is pressed; without this the arrows would go to the page and not to the table.
                  event.currentTarget.focus({ preventScroll: true });
                  if (event.shiftKey || event.metaKey || event.ctrlKey) return;
                  onSelect(row.id);
                }}
              >
                {index + 1}
              </button>
            </div>
            {columns.map((column, at) => (
              <div
                key={column.id}
                role="cell"
                className={`ui-dt-cell${at === 0 ? ' ui-dt-stays ui-dt-stays-first' : ''}`}
                data-kind={column.kind}
                data-column={column.id}
                data-tracked={column.tracked || undefined}
              >
                {cell(row, column)}
              </div>
            ))}
          </div>,
        ];
      })}
      {windowed && offsets[rows.length]! - offsets[(shown.at(-1) ?? -1) + 1]! > 0.5 && (
        <div
          className="ui-dt-spacer"
          role="presentation"
          style={{
            height: offsets[rows.length]! - offsets[(shown.at(-1) ?? -1) + 1]!,
          }}
        />
      )}
    </div>
  );
}
