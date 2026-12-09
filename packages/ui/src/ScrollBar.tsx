import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';

/** Where a scrolling element stands: `at` from 0 to 1, and the share of its content that shows. Null while everything fits. */
export type Scrolled = { at: number; share: number };

/** Follows a scrolling element: on its scroll (`read`), on each render and when its size changes. */
export function useScrolled<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [scrolled, setScrolled] = useState<Scrolled | null>(null);
  const [, setResized] = useState(0);
  const read = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const room = element.scrollHeight - element.clientHeight;
    const next =
      room > 1
        ? {
            at: Math.min(1, element.scrollTop / room),
            share: element.clientHeight / element.scrollHeight,
          }
        : null;
    setScrolled((now) => (now?.at === next?.at && now?.share === next?.share ? now : next));
  }, []);
  useLayoutEffect(() => {
    read();
  });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    // A new width wraps the text anew: the component draws again and measures.
    let width = element.offsetWidth;
    let height = element.offsetHeight;
    const watch = new ResizeObserver(() => {
      if (element.offsetWidth === width && element.offsetHeight === height) return;
      width = element.offsetWidth;
      height = element.offsetHeight;
      setResized((count) => count + 1);
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  return { ref, scrolled, read };
}

/**
 * The scrollbar of a field or a list (LUN-11.82), in place of the browser's: the slim bar of LUN-11.76 upright. Its thumb is as long
 * as the share that shows and is dragged; a press beside it brings it there. Keys scroll the content itself, so the bar is hidden
 * from a screen reader, as a browser's is.
 */
export function ScrollBar({
  target,
  scrolled,
}: {
  target: RefObject<HTMLElement | null>;
  scrolled: Scrolled | null;
}) {
  const drag = useRef<{ y: number; top: number; per: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  if (!scrolled) return null;
  return (
    <span
      className="ui-scroll-bar"
      aria-hidden="true"
      data-dragging={dragging || undefined}
      onWheel={(event) => {
        target.current!.scrollTop += event.deltaY;
      }}
      onPointerDown={(event) => {
        // The focus stays where it is: in the field, or in the open list.
        event.preventDefault();
        const bar = event.currentTarget;
        const thumb = bar.firstElementChild as HTMLElement;
        const area = target.current!;
        bar.setPointerCapture(event.pointerId);
        // Screen px for one px of the bar, whatever a zoom around it, and content px for one px of the thumb's way.
        const scale = bar.getBoundingClientRect().height / bar.offsetHeight;
        const way = Math.max(1, bar.offsetHeight - thumb.offsetHeight);
        const per = (area.scrollHeight - area.clientHeight) / way / scale;
        const at = thumb.getBoundingClientRect();
        if (event.clientY < at.top || event.clientY > at.bottom)
          area.scrollTop += (event.clientY - (at.top + at.bottom) / 2) * per;
        drag.current = { y: event.clientY, top: area.scrollTop, per };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const from = drag.current;
        if (from) target.current!.scrollTop = from.top + (event.clientY - from.y) * from.per;
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      <span style={{ '--ui-share': scrolled.share, '--ui-at': scrolled.at } as CSSProperties} />
    </span>
  );
}
