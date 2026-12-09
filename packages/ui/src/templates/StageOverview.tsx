import type { ReactNode } from 'react';

/** A start page: a few figures, then up to two `StageGroup`s side by side, stacked when narrow. */
export function StageOverview({ figures, children }: { figures?: ReactNode; children: ReactNode }) {
  return (
    <div className="stage-overview">
      {figures && <div className="stage-overview-figures">{figures}</div>}
      <div className="stage-overview-pair">{children}</div>
    </div>
  );
}
