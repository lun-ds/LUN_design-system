import type { ReactNode } from 'react';
import { Heading } from 'react-aria-components';

/** Items moving through columns (a workflow). Cards are `StageTile`s. Moving a card is the product's. */
export function StageBoard({ children }: { children: ReactNode }) {
  return <div className="stage-board">{children}</div>;
}

/** One column of a board: its title, how many it holds and its cards. */
export function StageBoardColumn({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="stage-board-column" aria-label={title}>
      <Heading level={2} className="stage-heading">
        {title}
        {count !== undefined && <span className="stage-board-count"> {count}</span>}
      </Heading>
      {children}
    </section>
  );
}
