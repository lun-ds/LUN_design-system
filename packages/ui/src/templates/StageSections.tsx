import type { ReactNode } from 'react';
import { Heading } from 'react-aria-components';

/** Topics of one view, kept apart by white space alone. */
export function StageSections({ children }: { children: ReactNode }) {
  return <div className="stage-sections">{children}</div>;
}

/** A topic's title and help beside its controls. Where there is no room, as in a Split's side, the controls move under them. */
export function StageSection({
  title,
  help,
  children,
}: {
  title: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <section className="stage-section" aria-label={title}>
      <div className="stage-section-head">
        <Heading level={2} className="ui-heading">
          {title}
        </Heading>
        {help && <p className="ui-description">{help}</p>}
      </div>
      <div className="stage-section-body">{children}</div>
    </section>
  );
}
