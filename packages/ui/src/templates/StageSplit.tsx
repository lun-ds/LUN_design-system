import type { ReactNode } from 'react';
import { WorkspaceSplit, type StageRatio } from '../WorkspaceSplit';
import { useSplitLabel } from '../split-words';

export type { StageRatio };

/**
 * Main and side, each scrolling on its own, with a splitter between them. The side is deliberately a labelled section, not an
 * `aside`: a Stage has no complementary landmark (A37). `ratio` is where the splitter starts and returns to; `kind` names the
 * surface whose width the user's drag is remembered for. Below the room for both minimums the side stacks under the main.
 */
export function StageSplit({
  kind,
  main,
  side,
  sideLabel,
  ratio = '2:1',
}: {
  kind: string;
  main: ReactNode;
  side: ReactNode;
  sideLabel: string;
  ratio?: StageRatio;
}) {
  return (
    <WorkspaceSplit
      kind={kind}
      className="stage-split"
      firstClass="stage-split-main"
      secondClass="stage-split-side"
      ratio={ratio}
      label={useSplitLabel(sideLabel)}
      secondLabel={sideLabel}
      first={main}
      second={side}
    />
  );
}
