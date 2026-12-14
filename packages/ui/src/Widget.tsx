import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { gridRows, keyStep, placeItem, type WidgetGridItem } from './widget-grid';

export { freePlace, gridRows, overlaps, placeItem, type WidgetGridItem } from './widget-grid';

/** The data type a `WidgetPicker` row carries while it is dragged onto a `WidgetGrid`. */
export const WIDGET_DRAG_TYPE = 'application/x-lun-widget';

/** How current a widget's data is, said in words by the product: `fresh`, `stale` (old), `missing` (none yet). */
export type WidgetFreshness = 'fresh' | 'stale' | 'missing';

/**
 * A widget (WG1, LUN-11.71): one block of a screen a person builds. A title, the state of its data in words when it is not fresh, and
 * its content. Stale or missing data is set back in `--text-secondary`; the content never pretends a value it does not have.
 */
export function Widget({
  title,
  state = 'fresh',
  stateLabel,
  children,
}: {
  title: string;
  state?: WidgetFreshness;
  /** The state in words, shown when the data is not fresh (for example "2 min old", "no data"). */
  stateLabel?: string;
  children?: ReactNode;
}) {
  return (
    <section className="ui-widget" data-state={state} aria-label={title}>
      <header className="ui-widget-head">
        <span className="ui-widget-title">{title}</span>
        {state !== 'fresh' && stateLabel && <span className="ui-widget-state">{stateLabel}</span>}
      </header>
      <div className="ui-widget-body">{children}</div>
    </section>
  );
}

/** One number with its unit, tabular, in the widget's own size. */
export function WidgetValue({ value, unit }: { value: string; unit?: string }) {
  return (
    <p className="ui-widget-value">
      <span>{value}</span>
      {unit && <small>{unit}</small>}
    </p>
  );
}

/** A state as a word with a dot; `tone` picks the signal colour of the dot, the word carries the meaning (never colour alone). */
export function WidgetState({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}) {
  return (
    <p className="ui-widget-status" data-tone={tone}>
      <span className="ui-widget-dot" aria-hidden="true" />
      {label}
    </p>
  );
}

/** A text, kept to the widget's width. */
export function WidgetText({ children }: { children: ReactNode }) {
  return <p className="ui-widget-text">{children}</p>;
}

/**
 * A line of values, still and never animated (LUN-9). `points` are drawn left to right over the widget's width; `min` and `max` fix
 * the scale, otherwise the values set it. `step` draws a value as held until the next one, for what changes by steps (a state, a
 * setting). `label` names the line for a screen reader.
 */
export function WidgetPlot({
  points,
  label,
  min,
  max,
  step = false,
}: {
  points: readonly number[];
  label: string;
  min?: number;
  max?: number;
  step?: boolean;
}) {
  const finite = points.filter(Number.isFinite);
  const low = min ?? Math.min(...finite);
  const high = max ?? Math.max(...finite);
  const span = high - low || 1;
  const at = (index: number, value: number) =>
    `${(index / Math.max(1, points.length - 1)) * 100},${100 - ((value - low) / span) * 100}`;
  let held: number | undefined;
  const line = points
    .flatMap((value, index) => {
      if (!Number.isFinite(value)) return [];
      // A step holds the value before it up to this one's place, then rises or falls at once.
      const before = step ? held : undefined;
      held = value;
      return before === undefined ? [at(index, value)] : [at(index, before), at(index, value)];
    })
    .join(' ');
  return (
    <svg
      className="ui-widget-plot"
      role="img"
      aria-label={label}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {finite.length > 1 && <polyline points={line} />}
    </svg>
  );
}

/** Rows of a time and a text, newest first, for events; `empty` is said when there are none. */
export function WidgetList({
  rows,
  empty,
}: {
  rows: readonly { id: string; time: string; text: string }[];
  empty: string;
}) {
  if (!rows.length) return <p className="ui-widget-text ui-widget-empty">{empty}</p>;
  return (
    <ul className="ui-widget-list">
      {rows.map((row) => (
        <li key={row.id}>
          <time>{row.time}</time>
          <span>{row.text}</span>
        </li>
      ))}
    </ul>
  );
}

const typing = (target: EventTarget | null) =>
  target instanceof Element &&
  !!target.closest('input, textarea, select, button, a, [contenteditable="true"]');

type Gesture = {
  id: string;
  mode: 'move' | 'resize';
  pointer: number;
  x: number;
  y: number;
  start: WidgetGridItem;
  column: number;
  row: number;
};

/**
 * The grid of widgets (WG2, LUN-11.72). `items` place each widget in whole cells; `renderItem` draws it. A press chooses an item; a
 * drag on its body moves it and a drag on its lower right corner resizes it, both on the grid. With an item focused the arrows move
 * it and Shift with the arrows resizes it. Items never overlap: a place that would overlap is refused and the item stays. `onLayout`
 * is called once when a move or resize ends, never while the hand moves. `readOnly` shows the same grid without any of this.
 */
export function WidgetGrid({
  label,
  items,
  renderItem,
  itemLabel,
  columns = 12,
  rowHeight,
  minRows = 4,
  selected = null,
  onSelect,
  onLayout,
  readOnly = false,
  ratio,
  dots = false,
  onDropItem,
}: {
  label: string;
  items: readonly WidgetGridItem[];
  renderItem: (item: WidgetGridItem) => ReactNode;
  /** The accessible name of an item, for example its widget's title. */
  itemLabel: (item: WidgetGridItem) => string;
  columns?: number;
  /** The height of one row in px. Left out, a row is two controls and the air around them high (LUN-11.72), so it follows the size. */
  rowHeight?: number;
  /** Rows shown at least, so that there is room to move into. */
  minRows?: number;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  onLayout?: (next: WidgetGridItem[]) => void;
  readOnly?: boolean;
  /** the screen's proportion, width to height. The grid is that shape; its rows follow from the columns. */
  ratio?: readonly [number, number];
  /** light dots at the corners of the cells, nowhere else. */
  dots?: boolean;
  /** something dragged in from a `WidgetPicker` is let go over a cell. The product places it. */
  onDropItem?: (kind: string, cell: { x: number; y: number }) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<WidgetGridItem | null>(null);
  const shown = preview ? items.map((item) => (item.id === preview.id ? preview : item)) : items;
  const refused = preview ? placeItem(items, preview.id, preview, columns) === null : false;
  const fixedRows = ratio
    ? Math.max(1, Math.round((columns * ratio[1]) / Math.max(1, ratio[0])))
    : null;
  const rows = fixedRows ?? Math.max(minRows, gridRows(shown) + (readOnly ? 0 : 1));
  const [dropping, setDropping] = useState(false);
  const cellSize = () => {
    const element = grid.current;
    if (!element) return { column: 1, row: 1 };
    if (fixedRows)
      return { column: element.clientWidth / columns, row: element.clientHeight / fixedRows };
    const style = getComputedStyle(element);
    const gapX = parseFloat(style.columnGap) || 0;
    const gapY = parseFloat(style.rowGap) || 0;
    return {
      column: (element.clientWidth + gapX) / columns,
      row: (parseFloat(style.gridTemplateRows) || 0) + gapY,
    };
  };
  const end = (commit: boolean) => {
    const done = gesture.current;
    gesture.current = null;
    const next = preview;
    setPreview(null);
    if (!commit || !done || !next) return;
    const same = ['x', 'y', 'w', 'h'].every(
      (key) => next[key as keyof WidgetGridItem] === done.start[key as keyof WidgetGridItem],
    );
    if (same) return;
    const placed = placeItem(items, next.id, next, columns);
    if (placed && (!fixedRows || placed.every((item) => item.y + item.h <= fixedRows)))
      onLayout?.(placed);
  };
  const cellAt = (event: { clientX: number; clientY: number }) => {
    const box = grid.current!.getBoundingClientRect();
    const size = cellSize();
    return {
      x: Math.max(0, Math.min(columns - 1, Math.floor((event.clientX - box.left) / size.column))),
      y: Math.max(0, Math.min(rows - 1, Math.floor((event.clientY - box.top) / size.row))),
    };
  };
  return (
    <div
      ref={grid}
      className="ui-widget-grid"
      role="group"
      aria-label={label}
      data-readonly={readOnly || undefined}
      data-ratio={fixedRows ? '' : undefined}
      data-dropping={dropping || undefined}
      style={
        {
          '--widget-columns': columns,
          ...(rowHeight ? { '--widget-row': `${rowHeight}px` } : {}),
          gridTemplateRows: fixedRows
            ? `repeat(${rows}, minmax(0, 1fr))`
            : `repeat(${rows}, var(--widget-row))`,
          ...(ratio ? { aspectRatio: `${ratio[0]} / ${ratio[1]}` } : {}),
        } as CSSProperties
      }
      onDragOver={(event) => {
        if (!onDropItem || readOnly || !event.dataTransfer.types.includes(WIDGET_DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(event) => {
        setDropping(false);
        const kind = event.dataTransfer.getData(WIDGET_DRAG_TYPE);
        if (!onDropItem || readOnly || !kind) return;
        event.preventDefault();
        onDropItem(kind, cellAt(event));
      }}
      onPointerMove={(event) => {
        const now = gesture.current;
        if (!now || now.pointer !== event.pointerId) return;
        const dx = Math.round((event.clientX - now.x) / now.column);
        const dy = Math.round((event.clientY - now.y) / now.row);
        const { start } = now;
        setPreview(
          now.mode === 'move'
            ? {
                ...start,
                x: Math.max(0, Math.min(columns - start.w, start.x + dx)),
                // With a proportion the screen ends at its last row.
                y: Math.max(0, Math.min((fixedRows ?? Infinity) - start.h, start.y + dy)),
              }
            : {
                ...start,
                w: Math.max(1, Math.min(columns - start.x, start.w + dx)),
                h: Math.max(1, Math.min((fixedRows ?? Infinity) - start.y, start.h + dy)),
              },
        );
      }}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
    >
      {shown.map((item) => {
        const moving = preview?.id === item.id;
        return (
          <div
            key={item.id}
            className="ui-widget-cell"
            data-item={item.id}
            data-selected={selected === item.id || undefined}
            data-moving={moving || undefined}
            data-refused={(moving && refused) || undefined}
            role="group"
            aria-label={itemLabel(item)}
            tabIndex={readOnly ? undefined : 0}
            style={{
              gridColumn: `${item.x + 1} / span ${item.w}`,
              gridRow: `${item.y + 1} / span ${item.h}`,
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || typing(event.target)) return;
              onSelect?.(item.id);
              if (readOnly) return;
              const resize = (event.target as Element).closest('.ui-widget-resize') !== null;
              const size = cellSize();
              gesture.current = {
                id: item.id,
                mode: resize ? 'resize' : 'move',
                pointer: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                start: items.find((entry) => entry.id === item.id) ?? item,
                column: size.column,
                row: size.row,
              };
              grid.current?.setPointerCapture(event.pointerId);
            }}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget || readOnly) return;
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect?.(item.id);
                return;
              }
              const step = keyStep(event.key, event.shiftKey);
              if (!step) return;
              event.preventDefault();
              const placed = placeItem(
                items,
                item.id,
                {
                  x: item.x + (step.dx ?? 0),
                  y: item.y + (step.dy ?? 0),
                  w: item.w + (step.dw ?? 0),
                  h: item.h + (step.dh ?? 0),
                },
                columns,
              );
              if (placed && (!fixedRows || placed.every((entry) => entry.y + entry.h <= fixedRows)))
                onLayout?.(placed);
            }}
          >
            {renderItem(item)}
            {!readOnly && (
              <span className="ui-widget-resize" aria-hidden="true">
                <svg viewBox="0 0 8 8">
                  <path d="M7 1 1 7M7 5 5 7" />
                </svg>
              </span>
            )}
          </div>
        );
      })}
      {dots && (
        <span className="ui-widget-dots" aria-hidden="true">
          {Array.from({ length: (columns + 1) * (rows + 1) }, (_, index) => (
            <i
              key={index}
              style={{
                left: `${((index % (columns + 1)) / columns) * 100}%`,
                top: `${(Math.floor(index / (columns + 1)) / rows) * 100}%`,
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}

/**
 * the widgets a person can add, as a list with a small preview each (as packages are listed). A row is dragged onto a
 * `WidgetGrid` (it carries `WIDGET_DRAG_TYPE`), or chosen with a press or Enter, which places it at the first free cell.
 */
export function WidgetPicker({
  label,
  items,
  onPick,
}: {
  label: string;
  items: readonly { id: string; label: string; help?: string; preview?: ReactNode }[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="ui-widget-picker" role="list" aria-label={label}>
      {items.map((item) => (
        <div
          key={item.id}
          role="listitem"
          className="ui-widget-picker-row"
          data-widget={item.id}
          draggable
          tabIndex={0}
          aria-label={item.label}
          onDragStart={(event) => {
            event.dataTransfer.setData(WIDGET_DRAG_TYPE, item.id);
            event.dataTransfer.effectAllowed = 'copy';
          }}
          onClick={() => onPick(item.id)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onPick(item.id);
          }}
        >
          {item.preview && (
            <div className="ui-widget-picker-preview" aria-hidden="true" inert>
              <div className="ui-widget-picker-preview-inner">{item.preview}</div>
            </div>
          )}
          <span className="ui-widget-picker-text">
            <b>{item.label}</b>
            {item.help && <small>{item.help}</small>}
          </span>
        </div>
      ))}
    </div>
  );
}
