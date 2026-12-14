import { useLayoutEffect, useRef, useState } from 'react';

/**
 * A part that scrolls when its items do not fit (the Rail's middle, the Peek's icons): what lies beyond each edge, so that the edge
 * fades (`data-above`, `data-below`, LUN-12.26). Put `scroller` on the area and `measure` on its `onScroll`.
 */
export function useScrollEdges() {
  const scroller = useRef<HTMLDivElement>(null);
  const [beyond, setBeyond] = useState({ above: false, below: false });
  const measure = () => {
    const area = scroller.current;
    if (!area) return;
    const above = area.scrollTop > 0;
    const below = area.scrollTop + area.clientHeight < area.scrollHeight - 1;
    setBeyond((was) => (was.above === above && was.below === below ? was : { above, below }));
  };
  useLayoutEffect(() => {
    const area = scroller.current;
    if (!area) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    for (const child of Array.from(area.children)) observer.observe(child);
    return () => observer.disconnect();
  });
  return { scroller, beyond, measure };
}
