import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Heading } from 'react-aria-components';

/** The frame of every Stage: title, an optional line of tertiary text, then the body, which scrolls. */
export function StageFrame({
  title,
  secondary,
  children,
}: {
  title: string;
  secondary?: string;
  children: ReactNode;
}) {
  // The body scrolls on its own; when it does, the keyboard can reach it (WCAG 2.1.1).
  const body = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const element = body.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const measure = () => setScrolls(element.scrollHeight > element.clientHeight);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    for (const child of element.children) watch.observe(child);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="stage-frame">
      <header className="stage-frame-head">
        <Heading level={1} className="stage-frame-title">
          {title}
        </Heading>
        {secondary && <p className="stage-frame-secondary">{secondary}</p>}
      </header>
      <div ref={body} className="stage-frame-body" tabIndex={scrolls ? 0 : undefined}>
        {children}
      </div>
    </div>
  );
}
