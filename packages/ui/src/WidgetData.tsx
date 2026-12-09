import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { WidgetState } from './Widget';

/*
 * Data views for a widget (WV1 to WV12, LUN-11.100, LUN-11.101): LUN draws data as it draws everything else, in ink and thin line.
 * Colour never tells one part from another (LUN-4.6): a part is told by its place, its name and its number, and the one the pointer
 * or the keyboard is on inverts (LUN-11.85), as a chosen row does. Each view fills the body of a `Widget` and takes numbers and
 * words from the product; none holds a word of its own. A view with no data draws nothing: the widget says so in its state.
 * Nothing moves when a view appears (LUN-9.6). When its numbers change the shapes move to them once, in `--dur-panel` with the
 * standard curve, and not at all under reduced motion (LUN-9.3).
 */

const clean = (values: readonly number[]) =>
  values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
const plain = (value: number) => String(value);

/** The numbers a view shows, moving to new ones once; they stand still the first time and under reduced motion. */
function useTween(target: readonly number[]) {
  const [shown, setShown] = useState<readonly number[]>(target);
  const now = useRef<readonly number[]>(target);
  const key = target.join(',');
  useEffect(() => {
    // A computed duration comes back in seconds ('.3s') or in milliseconds.
    const text = getComputedStyle(document.documentElement).getPropertyValue('--dur-panel').trim();
    const ms = parseFloat(text) * (text.endsWith('ms') ? 1 : 1000) || 0;
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !ms;
    const from = now.current;
    const start = performance.now();
    let frame = 0;
    const step = (time: number) => {
      const t = quiet ? 1 : Math.min(1, (time - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      now.current = target.map((value, index) => {
        const was = from[index] ?? value;
        return was + (value - was) * eased;
      });
      setShown(now.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // The numbers themselves are the dependency; the array is new on every render.
  }, [key]);
  return shown;
}

/** The part the pointer or the keyboard is on: a list the arrows walk, its parts chosen by pointer, Home and End. */
function useChosen(count: number, start: number) {
  const [chosen, setChosen] = useState(start);
  const id = useId();
  const at = Math.max(0, Math.min(chosen, count - 1));
  const keys = (event: KeyboardEvent) => {
    const next =
      event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? at + 1
        : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? at - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? count - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setChosen(Math.max(0, Math.min(count - 1, next)));
  };
  return {
    at,
    set: setChosen,
    list: (label: string) =>
      ({
        role: 'listbox',
        tabIndex: 0,
        'aria-label': label,
        'aria-activedescendant': `${id}-${at}`,
        onKeyDown: keys,
      }) as const,
    option: (index: number) =>
      ({
        role: 'option',
        id: `${id}-${index}`,
        'aria-selected': index === at,
        'data-chosen': index === at || undefined,
        onPointerEnter: () => setChosen(index),
      }) as const,
    keys,
  };
}

/** The ring segment from angle `a0` to `a1` (radians, clockwise from the top) between the radii `big` and `small`, in a 100 box. */
const segment = (a0: number, a1: number, big: number, small: number) => {
  const point = (angle: number, radius: number) =>
    `${50 + radius * Math.sin(angle)} ${50 - radius * Math.cos(angle)}`;
  const flag = a1 - a0 > Math.PI ? 1 : 0;
  return `M${point(a0, big)}A${big} ${big} 0 ${flag} 1 ${point(a1, big)}L${point(a1, small)}A${small} ${small} 0 ${flag} 0 ${point(a0, small)}Z`;
};

const percent = (locale: string | undefined) =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });

/**
 * The share of parts of a whole (WV1): a ring of hollow segments and the parts as rows. The chosen part is inverted in the ring and
 * in its row. `caption` says what the centre counts, for example "of 102 devices".
 */
export function WidgetShare({
  label,
  parts,
  caption,
  locale,
}: {
  label: string;
  parts: readonly { name: string; value: number }[];
  caption: (total: number) => string;
  locale?: string;
}) {
  const values = clean(parts.map((part) => part.value));
  const shown = useTween(values);
  const choice = useChosen(parts.length, 0);
  const total = sum(values);
  if (!parts.length || !total) return null;
  const whole = sum(shown) || 1;
  const ratio = percent(locale);
  let angle = 0;
  return (
    <div className="ui-wd ui-wd-share">
      <div className="ui-wd-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {shown.map((value, index) => {
            const from = angle;
            angle += (value / whole) * Math.PI * 2;
            return (
              <path
                key={parts[index]!.name}
                d={segment(from + 0.02, Math.max(from + 0.03, angle - 0.02), 48, 34)}
                data-chosen={index === choice.at || undefined}
              />
            );
          })}
        </svg>
        <p className="ui-wd-centre">
          <b>{values[choice.at]}</b>
          <small>{caption(total)}</small>
        </p>
      </div>
      <ul className="ui-wd-rows" {...choice.list(label)}>
        {parts.map((part, index) => (
          <li key={part.name} {...choice.option(index)}>
            <span>{part.name}</span>
            <b>{values[index]}</b>
            <small>{ratio.format(values[index]! / total)}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bars (WV2): a ranking in the order given, the longest inverted, each with its number at the end. */
export function WidgetBars({
  label,
  rows,
}: {
  label: string;
  rows: readonly { name: string; value: number }[];
}) {
  const values = clean(rows.map((row) => row.value));
  const shown = useTween(values);
  if (!rows.length) return null;
  const top = Math.max(...shown, 1);
  const most = values.indexOf(Math.max(...values));
  return (
    <ul className="ui-wd ui-wd-bars" aria-label={label}>
      {rows.map((row, index) => (
        <li key={row.name} data-chosen={index === most || undefined}>
          <span>{row.name}</span>
          <i style={{ '--share': shown[index]! / top } as CSSProperties} />
          <b>{values[index]}</b>
        </li>
      ))}
    </ul>
  );
}

/**
 * Columns over time (WV3): the one the pointer or the arrows are on is inverted and its value is said above the chart, with the
 * product's words from `caption`.
 */
export function WidgetColumns({
  label,
  columns,
  caption,
  format = plain,
}: {
  label: string;
  columns: readonly { name: string; value: number }[];
  caption: (column: { name: string; value: number }) => string;
  format?: (value: number) => string;
}) {
  const values = clean(columns.map((column) => column.value));
  const shown = useTween(values);
  const choice = useChosen(columns.length, columns.length - 1);
  if (!columns.length) return null;
  const top = Math.max(...shown, 1);
  const column = columns[choice.at]!;
  return (
    <div className="ui-wd ui-wd-columns">
      <p className="ui-wd-value">
        <b>{format(values[choice.at]!)}</b> <small>{caption(column)}</small>
      </p>
      <ul {...choice.list(label)}>
        {shown.map((value, index) => (
          <li key={index} {...choice.option(index)}>
            <i style={{ '--share': value / top } as CSSProperties} />
            <small>{columns[index]!.name}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A trend (WV4): the line, a faint area under it, the last value as a dot and the top as a number. `caption` says how the last value
 * stands to the one before it.
 */
export function WidgetTrend({
  label,
  points,
  caption,
  format = plain,
}: {
  label: string;
  points: readonly number[];
  caption: (last: number, change: number) => string;
  format?: (value: number) => string;
}) {
  const values = points.filter(Number.isFinite);
  const shown = useTween(values);
  if (values.length < 2) return null;
  const low = Math.min(...shown);
  const high = Math.max(...shown);
  const at = (index: number) => ({
    x: (index / (shown.length - 1)) * 100,
    y: 100 - ((shown[index]! - low) / (high - low || 1)) * 100,
  });
  const line = shown.map((_, index) => `${at(index).x},${at(index).y}`).join(' ');
  const last = at(shown.length - 1);
  const top = at(shown.indexOf(high));
  const end = values[values.length - 1]!;
  return (
    <div className="ui-wd ui-wd-trend">
      <p className="ui-wd-value">
        <b>{format(end)}</b> <small>{caption(end, end - values[values.length - 2]!)}</small>
      </p>
      <div className="ui-wd-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
          <polygon points={`0,100 ${line} 100,100`} />
          <polyline points={line} />
        </svg>
        <span className="ui-wd-dot" style={{ left: `${last.x}%`, top: `${last.y}%` }} />
        <small className="ui-wd-mark" style={{ left: `${top.x}%`, top: `${top.y}%` }}>
          {format(Math.max(...values))}
        </small>
      </div>
    </div>
  );
}

/**
 * A gauge (WV5): a thin arc, the value as a heavier stroke over it from 0 to 100, a tick at the limit. The state is said in words
 * with the signal dot of `WidgetState` (LUN-4.9); the colour is the state's and never the value's alone.
 */
export function WidgetGauge({
  label,
  value,
  limit,
  caption,
  status,
}: {
  label: string;
  /** 0 to 100. */
  value: number;
  /** 0 to 100: a tick where the value turns from good to attention. */
  limit?: number;
  caption: string;
  status?: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'danger' };
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const [shown] = useTween([clamped]);
  const angle = Math.PI * (1 - (limit ?? 0) / 100);
  return (
    <div className="ui-wd ui-wd-gauge">
      <div
        className="ui-wd-arc"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
      >
        <svg viewBox="0 0 100 56" aria-hidden="true">
          <path className="ui-wd-track" d="M6 50A44 44 0 0 1 94 50" pathLength="100" />
          <path
            className="ui-wd-fill"
            d="M6 50A44 44 0 0 1 94 50"
            pathLength="100"
            strokeDasharray={`${shown} 100`}
          />
          {limit !== undefined && (
            <line
              className="ui-wd-limit"
              x1={50 + 49 * Math.cos(angle)}
              y1={50 - 49 * Math.sin(angle)}
              x2={50 + 39 * Math.cos(angle)}
              y2={50 - 39 * Math.sin(angle)}
            />
          )}
        </svg>
        <p className="ui-wd-centre">
          <b>{Math.round(clamped)}</b>
          <small>{caption}</small>
        </p>
      </div>
      {status && <WidgetState label={status.label} tone={status.tone} />}
    </div>
  );
}

/** A waffle (WV6): one hundred squares, as many filled as `value` (0 to 100), with `caption` under it. */
export function WidgetWaffle({
  label,
  value,
  caption,
}: {
  label: string;
  value: number;
  caption: string;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? Math.round(value) : 0));
  const [shown] = useTween([clamped]);
  return (
    <div className="ui-wd ui-wd-waffle">
      <div role="img" aria-label={`${label}: ${clamped} of 100`}>
        <div aria-hidden="true">
          {Array.from({ length: 100 }, (_, index) => (
            <i key={index} data-on={index < Math.round(shown!) || undefined} />
          ))}
        </div>
      </div>
      <p className="ui-wd-value">
        <b>{clamped}</b> <small>{caption}</small>
      </p>
    </div>
  );
}

/**
 * A heat grid (WV7): rows of cells in five steps, 0 to 4, that differ by their pattern as well as their ink (LUN-4.6): empty, a fine
 * hatch, a dense hatch, solid grey, solid ink. `levels` names the five steps, in words, for the cells' text; `scale` names the ends of
 * the legend.
 */
export function WidgetHeat({
  label,
  rows,
  levels,
  cellLabel,
  scale,
}: {
  label: string;
  rows: readonly { name: string; cells: readonly number[] }[];
  /** Five names, from least to most. */
  levels: readonly [string, string, string, string, string];
  cellLabel: (row: string, index: number, level: string) => string;
  scale: { less: string; more: string };
}) {
  if (!rows.length) return null;
  return (
    <div className="ui-wd ui-wd-heat">
      <table aria-label={label}>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {row.cells.map((cell, index) => {
                const level = Math.max(0, Math.min(4, Math.round(cell) || 0));
                const text = cellLabel(row.name, index, levels[level]!);
                return (
                  <td key={index} data-level={level} title={text}>
                    <span className="ui-visually-hidden">{text}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="ui-wd-scale" aria-hidden="true">
        <small>{scale.less}</small>
        {[0, 1, 2, 3, 4].map((level) => (
          <i key={level} data-level={level} />
        ))}
        <small>{scale.more}</small>
      </p>
    </div>
  );
}

/** A distribution (WV8): columns of a histogram on a line, the one at `middle` inverted; `value` and `caption` say what it means. */
export function WidgetDistribution({
  label,
  bins,
  middle,
  value,
  caption,
}: {
  label: string;
  bins: readonly number[];
  /** The index of the column that holds the middle, for example the median. */
  middle?: number;
  value: string;
  caption: string;
}) {
  const shown = useTween(clean(bins));
  if (!bins.length) return null;
  const top = Math.max(...shown, 1);
  return (
    <div className="ui-wd ui-wd-distribution">
      <p className="ui-wd-value">
        <b>{value}</b> <small>{caption}</small>
      </p>
      <div role="img" aria-label={label}>
        <ul aria-hidden="true">
          {shown.map((count, index) => (
            <li key={index} data-chosen={index === middle || undefined}>
              <i style={{ '--share': count / top } as CSSProperties} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * A day on a clock (WV9): 24 ticks round, each as long as the value of its hour. The hour the pointer or the arrows are on is
 * inverted and said in the centre; `caption` says it in the product's words.
 */
export function WidgetClock({
  label,
  hours,
  caption,
  format = plain,
  hour = 12,
}: {
  label: string;
  /** 24 values, from 00:00. */
  hours: readonly number[];
  /** The hour that is chosen first, for example the current one. */
  hour?: number;
  caption: (hour: number) => string;
  format?: (value: number) => string;
}) {
  const values = clean(hours.slice(0, 24));
  const shown = useTween(values);
  const [chosen, setChosen] = useState(Math.max(0, Math.min(23, Math.round(hour))));
  if (values.length < 24) return null;
  const top = Math.max(...values, 1) * 1.4;
  const pointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    setChosen(Math.round(((Math.atan2(x, -y) / (Math.PI * 2) + 1) % 1) * 24) % 24);
  };
  const keys = (event: KeyboardEvent) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    setChosen((chosen + step + 24) % 24);
  };
  return (
    <div className="ui-wd ui-wd-clock">
      <div
        className="ui-wd-dial"
        tabIndex={0}
        role="slider"
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={23}
        aria-valuenow={chosen}
        aria-valuetext={`${caption(chosen)}, ${format(values[chosen]!)}`}
        onPointerMove={pointer}
        onKeyDown={keys}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="ui-wd-axis" cx="50" cy="50" r="27" />
          {shown.map((value, index) => {
            const angle = (index / 24) * Math.PI * 2;
            const outer = 30 + (value / top) * 19;
            return (
              <line
                key={index}
                x1={50 + 30 * Math.sin(angle)}
                y1={50 - 30 * Math.cos(angle)}
                x2={50 + outer * Math.sin(angle)}
                y2={50 - outer * Math.cos(angle)}
                data-chosen={index === chosen || undefined}
              />
            );
          })}
        </svg>
        <p className="ui-wd-centre">
          <b>{format(values[chosen]!)}</b>
          <small>{caption(chosen)}</small>
        </p>
      </div>
    </div>
  );
}

/**
 * Stacked bars (WV10): the same parts in the same order in every line, as hollow boxes; the part chosen in the key above is
 * inverted in all lines at once and each line says its share of it.
 */
export function WidgetStack({
  label,
  parts,
  lines,
  locale,
}: {
  label: string;
  /** The names of the parts, in order. */
  parts: readonly string[];
  lines: readonly { name: string; values: readonly number[] }[];
  locale?: string;
}) {
  const rows = lines.map((line) => clean(parts.map((_, index) => line.values[index] ?? 0)));
  const shown = useTween(rows.flat());
  const choice = useChosen(parts.length, 0);
  if (!parts.length || !lines.length) return null;
  const ratio = percent(locale);
  return (
    <div className="ui-wd ui-wd-stack">
      <ul className="ui-wd-keys" {...choice.list(label)}>
        {parts.map((name, index) => (
          <li key={name} {...choice.option(index)}>
            {name}
          </li>
        ))}
      </ul>
      {lines.map((line, row) => {
        const all = sum(rows[row]!) || 1;
        const widths = shown.slice(row * parts.length, (row + 1) * parts.length);
        const whole = sum(widths) || 1;
        return (
          <div key={line.name} className="ui-wd-line">
            <span>{line.name}</span>
            <div
              role="img"
              aria-label={`${line.name}: ${parts.map((name, i) => `${name} ${ratio.format(rows[row]![i]! / all)}`).join(', ')}`}
            >
              {widths.map((width, index) => (
                <i
                  key={parts[index]}
                  style={{ flexGrow: width / whole }}
                  data-chosen={index === choice.at || undefined}
                />
              ))}
            </div>
            <b>{ratio.format(rows[row]![choice.at]! / all)}</b>
          </div>
        );
      })}
    </div>
  );
}

/**
 * A scatter (WV11): hollow points on two lines; the point nearest the pointer, or the next one along the x axis with the arrows,
 * is inverted and its numbers are said above the chart: `value` its y, `caption` the rest.
 */
export function WidgetScatter({
  label,
  points,
  caption,
  format = plain,
}: {
  label: string;
  points: readonly { x: number; y: number }[];
  caption: (point: { x: number; y: number }) => string;
  format?: (value: number) => string;
}) {
  const order = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => Number.isFinite(point.x) && Number.isFinite(point.y))
    .sort((a, b) => a.point.x - b.point.x);
  const shownY = useTween(points.map((point) => (Number.isFinite(point.y) ? point.y : 0)));
  const [chosen, setChosen] = useState(Math.floor(order.length / 2));
  if (!order.length) return null;
  const xs = order.map(({ point }) => point.x);
  const ys = order.map(({ point }) => point.y);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const left = (x: number) => ((x - x0) / (x1 - x0 || 1)) * 100;
  const top = (y: number) => 100 - ((y - y0) / (y1 - y0 || 1)) * 100;
  const at = Math.max(0, Math.min(chosen, order.length - 1));
  const point = order[at]!.point;
  const pointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    let best = 0;
    let near = Infinity;
    order.forEach(({ point: p, index }, place) => {
      const away = (left(p.x) - x) ** 2 + (top(shownY[index]!) - y) ** 2;
      if (away < near) [best, near] = [place, away];
    });
    setChosen(best);
  };
  const keys = (event: KeyboardEvent) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    setChosen(Math.max(0, Math.min(order.length - 1, at + step)));
  };
  return (
    <div className="ui-wd ui-wd-scatter">
      <p className="ui-wd-value">
        <b>{format(point.y)}</b> <small>{caption(point)}</small>
      </p>
      <div
        className="ui-wd-field"
        tabIndex={0}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={order.length - 1}
        aria-valuenow={at}
        aria-valuetext={`${format(point.y)}, ${caption(point)}`}
        onPointerMove={pointer}
        onKeyDown={keys}
      >
        {order.map(({ point: p, index }, place) => (
          <i
            key={index}
            data-chosen={place === at || undefined}
            style={{ left: `${left(p.x)}%`, top: `${top(shownY[index]!)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
