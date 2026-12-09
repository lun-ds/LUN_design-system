import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Splitter } from './Splitter';
import { paneSizes } from './pane-sizes';
import { clampSize } from './split-math';

/** How a split shares its room by default: first to second. The user's drag replaces it, a double click brings it back. */
export type StageRatio = '1:1' | '2:1' | '1:2';

type Measure = {
  total: number;
  min1: number;
  min2: number;
  handle: number;
  second: number;
  stack: number;
};
const NONE: Measure = { total: 0, min1: 0, min2: 0, handle: 0, second: 0, stack: 0 };

/**
 * Two panes with a splitter between them (A49). `row` puts them side by side, `column` one above the other. Without a
 * `second` the first pane has the whole room and nothing is reserved. Each pane keeps its token minimum (`--split-min-inline`,
 * `--split-min-block`, or the pane's own `min-width` or `min-height`); a row without room for both stacks, and the splitter goes.
 * The size the user chose is the second pane's, remembered per `kind`.
 */
export function WorkspaceSplit({
  kind,
  label,
  first,
  second,
  orientation = 'row',
  ratio = '2:1',
  className = '',
  firstClass = '',
  secondClass = '',
  secondLabel,
}: {
  kind: string;
  /** The splitter's name for assistive technology. */
  label: string;
  first: ReactNode;
  second?: ReactNode;
  orientation?: 'row' | 'column';
  ratio?: StageRatio;
  className?: string;
  firstClass?: string;
  secondClass?: string;
  /** Makes the second pane a labelled section. */
  secondLabel?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  const two = useRef<HTMLElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(() => paneSizes.get(kind));
  const [measure, setMeasure] = useState(NONE);
  const row = orientation === 'row';
  const has = second !== undefined && second !== null && second !== false;
  useLayoutEffect(() => {
    const box = root.current;
    if (!box || !has) return;
    const read = () => {
      const [a, b, bar] = [one.current, two.current, handle.current];
      if (!a || !b || !bar) return;
      const css = (element: Element, property: string) =>
        parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0;
      const next: Measure = row
        ? {
            total: box.clientWidth,
            min1: css(a, 'min-width'),
            min2: css(b, 'min-width'),
            handle: css(bar, 'width'),
            second: b.offsetWidth,
            stack: css(box, 'scroll-padding-inline-start'),
          }
        : {
            total: box.clientHeight,
            min1: css(a, 'min-height'),
            min2: css(b, 'min-height'),
            handle: css(bar, 'height'),
            second: b.offsetHeight,
            stack: 0,
          };
      setMeasure((now) =>
        (Object.keys(next) as (keyof Measure)[]).every((key) => now[key] === next[key])
          ? now
          : next,
      );
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    watch.observe(box);
    if (two.current) watch.observe(two.current);
    return () => watch.disconnect();
  }, [row, has]);
  const stacked =
    row &&
    has &&
    measure.total > 0 &&
    measure.total < Math.max(measure.stack, measure.min1 + measure.min2 + measure.handle);
  const max = Math.max(measure.min2, measure.total - measure.handle - measure.min1);
  const shown = clampSize(size ?? measure.second, measure.min2, max);
  const choose = (next: number | null) => {
    paneSizes.set(kind, next);
    setSize(next);
  };
  const flex = size === null ? undefined : { flex: `0 1 ${size}px`, maxHeight: 'none' };
  const Second = secondLabel ? 'section' : 'div';
  return (
    <div
      ref={root}
      className={`workspace-split ${className}`}
      data-orientation={orientation}
      data-ratio={ratio}
      data-stacked={stacked || undefined}
      data-single={has ? undefined : ''}
    >
      <div ref={one} className={`workspace-split-pane ${firstClass}`}>
        {first}
      </div>
      {has && (
        <>
          <div ref={handle} className="workspace-split-handle" hidden={stacked}>
            <Splitter
              label={label}
              orientation={row ? 'vertical' : 'horizontal'}
              value={shown}
              min={measure.min2}
              max={max}
              reverse
              onChange={choose}
              onReset={() => choose(null)}
            />
          </div>
          <Second
            ref={two as never}
            className={`workspace-split-pane ${secondClass}`}
            aria-label={secondLabel}
            style={flex}
          >
            {second}
          </Second>
        </>
      )}
    </div>
  );
}
