import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Splitter } from '../Splitter';
import { paneSizes } from '../pane-sizes';
import { clampSize } from '../split-math';

/**
 * List and detail: pick on the left, the detail on the right. The list keeps `--inspector-width` until the user moves the line
 * between them (LUN-17.16, reachable by keyboard, a double press gives the own width back); the width is remembered under `kind`
 * (LUN-17.18). Where the Stage is too narrow for both, the list stands above the detail (SD1). The list is a labelled section,
 * not a landmark of its own (A37).
 */
export function StageDetail({
  kind,
  list,
  listLabel,
  children,
}: {
  kind: string;
  list: ReactNode;
  /** The name of the list's section and of the splitter. */
  listLabel: string;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(() => paneSizes.get(kind));
  const [base, setBase] = useState(0);
  const [stacked, setStacked] = useState(false);
  const min = base * 0.75;
  const max = base * 2;
  const listWidth = clampSize(size ?? base, min, max);
  useLayoutEffect(() => {
    if (!root.current) return;
    setBase(parseFloat(getComputedStyle(root.current).getPropertyValue('--inspector-width')) || 0);
  }, []);
  // Stack when the list, the line and the detail's least width (the list's own minimum) do not fit, as WorkspaceSplit does.
  useLayoutEffect(() => {
    const box = root.current;
    if (!box || !base) return;
    const read = () => {
      const css = getComputedStyle(box);
      const need = listWidth + (parseFloat(css.getPropertyValue('--splitter-size')) || 0) + min;
      setStacked(box.clientWidth > 0 && box.clientWidth < need);
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => watch.disconnect();
  }, [base, listWidth, min]);
  const choose = (next: number | null) => {
    paneSizes.set(kind, next);
    setSize(next);
  };
  const style =
    size === null ? undefined : ({ '--stage-detail-list': `${size}px` } as CSSProperties);
  return (
    <div ref={root} className="stage-detail" style={style} data-stacked={stacked || undefined}>
      <section className="stage-detail-list" aria-label={listLabel}>
        {list}
      </section>
      {base > 0 && !stacked && (
        <div className="stage-detail-handle">
          <Splitter
            label={listLabel}
            orientation="vertical"
            value={listWidth}
            min={min}
            max={max}
            onChange={choose}
            onReset={() => choose(null)}
          />
        </div>
      )}
      <div className="stage-detail-main">{children}</div>
    </div>
  );
}
