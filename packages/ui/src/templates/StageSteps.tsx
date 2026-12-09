import type { ReactNode } from 'react';
import { Stepper } from '../Stepper';

/**
 * Steps on top, one question in the middle (LUN-12.29, S16). It draws the package's `Stepper` and the current question below it.
 * Back and Next are not props: the product puts them in the Peek, Back as a neutral action and Next as the commit. `onStep` is for a
 * finished step that is visited again.
 */
export function StageSteps({
  steps,
  current,
  label,
  onStep,
  children,
}: {
  steps: readonly { id: string; label: string }[];
  current: string;
  /** The name of the list of steps. */
  label: string;
  onStep?: (id: string) => void;
  /** The current question and its answer. */
  children: ReactNode;
}) {
  return (
    <div className="stage-steps">
      <Stepper label={label} steps={steps} current={current} onStep={onStep ?? (() => {})} />
      <div className="stage-steps-body">{children}</div>
    </div>
  );
}
