import type { ReactNode } from 'react';
import { Heading } from 'react-aria-components';

/** A topic inside a Stage: a heading of level 2, then its content. Topics stand apart by white space (LUN-17.12). */
export function StageGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stage-group">
      <Heading level={2} className="stage-heading">
        {title}
      </Heading>
      {children}
    </section>
  );
}
