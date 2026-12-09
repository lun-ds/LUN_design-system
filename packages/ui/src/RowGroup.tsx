import type { ReactNode } from 'react';

/*
 * Containers that bring the distance (LUN-11.79): no atom has a margin of its own, so atoms put into these stand right with nothing
 * set by hand. Buttons beside each other have theirs: `.ui-actions`.
 */

/** The rows of one block, such as checkboxes and switches: they stand on each other, only the block's outer corners are round. */
export function RowGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ui-rows" role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** The blocks of a form, a group gap apart. Where it holds a switch and signs stand before their text, all texts begin on one edge. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="ui-stack">{children}</div>;
}
