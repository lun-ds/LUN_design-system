import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { dragSize, keySize, type Orientation } from './split-math';

const STEP = 16;

/**
 * The handle between two panes: drag it, or focus it and use the arrows (Home and End for the limits); a double click
 * gives the size back to the template's default. `value` is the size in pixels of the pane on one side of it, `reverse` says that
 * it is the pane after the handle. A `vertical` bar sits between columns, a `horizontal` one between rows.
 */
export function Splitter({
  label,
  orientation,
  value,
  min,
  max,
  reverse = false,
  onChange,
  onReset,
}: {
  label: string;
  orientation: Orientation;
  value: number;
  min: number;
  max: number;
  reverse?: boolean;
  onChange: (size: number) => void;
  onReset: () => void;
}) {
  const drag = useRef<{ from: number; start: number } | null>(null);
  const axis = orientation === 'vertical' ? 'clientX' : 'clientY';
  const down = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { from: event[axis], start: value };
    event.currentTarget.dataset.dragging = '';
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const begun = drag.current;
    if (begun) onChange(dragSize(begun.start, event[axis] - begun.from, reverse, min, max));
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = keySize(event.key, orientation, reverse, value, min, max, STEP);
    if (next === null) return;
    event.preventDefault();
    onChange(next);
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      className="ui-splitter"
      data-orientation={orientation}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuenow={Math.round(value)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      onDoubleClick={onReset}
    />
  );
}
