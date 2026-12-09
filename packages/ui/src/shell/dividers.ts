import { createElement, type ReactNode } from 'react';

/** LUN-12.40: the items of a list with a small divider wherever the group changes between two neighbours. */
export function withDividers<T extends { id: string; group?: string }>(
  items: readonly T[],
  render: (item: T) => ReactNode,
): ReactNode[] {
  return items.flatMap((entry, index) =>
    index > 0 && entry.group !== items[index - 1].group
      ? [
          createElement('span', {
            key: `divider:${entry.id}`,
            className: 'shell-divider',
            'aria-hidden': 'true',
          }),
          render(entry),
        ]
      : [render(entry)],
  );
}
