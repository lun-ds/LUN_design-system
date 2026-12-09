import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A state that needs a pointer or a key is shown at rest by setting the attribute that React Aria
 * would set (`data-hovered`, `data-focus-visible`, `data-pressed`) on the first control of the cell.
 * Real hover, focus and press are exercised by the keyboard tests, not by these pictures.
 */
const ATTRIBUTES: Record<string, string[]> = {
  hover: ['data-hovered'],
  'focus-visible': ['data-focused', 'data-focus-visible'],
  pressed: ['data-pressed'],
};
const CONTROL =
  '.ui-button, .ui-input, .ui-select-trigger, .ui-radio, .ui-tab, .ui-checkbox, .ui-menu-item';

export function Force({
  state,
  target = CONTROL,
  children,
}: {
  state: string;
  target?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current?.querySelector(target);
    for (const name of ATTRIBUTES[state] ?? []) element?.setAttribute(name, '');
  }, [state, target]);
  return (
    <div ref={ref} data-force={state}>
      {children}
    </div>
  );
}

/** Counts what the control inside did, so a keyboard test can see that Enter or Space acted. */
export function Probe({ children }: { children: (act: () => void) => ReactNode }) {
  const [count, setCount] = useState(0);
  return (
    <div data-probe data-count={count}>
      {children(() => setCount((n) => n + 1))}
    </div>
  );
}
