import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The column: one task at a readable width, in the Stage's column. `aside` is the one picture of LUN-17.15 (S18), one that helps the
 * task at hand and never decoration; it stands beside the column and only where the Stage is wide enough for both, never stacked.
 */
export function StageSingle({
  children,
  aside,
  asideLabel,
}: {
  children: ReactNode;
  aside?: ReactNode;
  /** The name of the picture's section; needed with `aside`. */
  asideLabel?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const has = aside !== undefined && aside !== null && aside !== false;
  useLayoutEffect(() => {
    const box = root.current;
    if (!box || !has || typeof ResizeObserver === 'undefined') return;
    const read = () => {
      const css = (property: string) =>
        parseFloat(getComputedStyle(box).getPropertyValue(property)) || 0;
      // Room for the column at its measure, the gap and a picture at the Inspector's width.
      setWide(
        box.clientWidth >= css('--prompt-width') + css('--gap-section') + css('--inspector-width'),
      );
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => watch.disconnect();
  }, [has]);
  if (!has) return <div className="stage-single">{children}</div>;
  return (
    <div ref={root} className="stage-single-pair" data-wide={wide || undefined}>
      <div className="stage-single">{children}</div>
      {wide && (
        <section className="stage-aside" aria-label={asideLabel}>
          {aside}
        </section>
      )}
    </div>
  );
}
