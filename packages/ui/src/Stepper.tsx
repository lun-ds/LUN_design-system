import { Button } from './Button';
import { Icon } from './Icon';

/**
 * Steps of one task, joined by one quiet line (LUN-11.64, F1). A finished step is a button and can be revisited; the current step
 * carries `aria-current="step"`; an upcoming step is plain text and cannot be jumped to (LUN-11.27). The segment that leads to a
 * step that has been reached is drawn in the text colour, the others in `--line`; when `current` advances, the segment to the new
 * step fills once (LUN-9.7). Going back changes the segments at once. Horizontally the steps are equally wide and each name stands
 * centred under its marker; vertically the name stands beside it (LUN-11.98). Sizes follow the size setting (LUN-17.3).
 */
export function Stepper({
  label,
  steps,
  current,
  onStep,
  orientation = 'horizontal',
}: {
  /** The accessible name of the list. */
  label: string;
  steps: readonly { id: string; label: string }[];
  /** The id of the current step; every step before it is done. */
  current: string;
  onStep: (id: string) => void;
  orientation?: 'horizontal' | 'vertical';
}) {
  const at = steps.findIndex((step) => step.id === current);
  return (
    <nav aria-label={label}>
      <ol className="ui-stepper" data-orientation={orientation}>
        {steps.map((step, index) => {
          const state = index < at ? 'done' : index === at ? 'current' : 'upcoming';
          return (
            <li
              key={step.id}
              className="ui-step"
              data-state={state}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              {index > 0 && <FlowLine filled={index <= at} />}
              {state === 'done' ? (
                <Button variant="text" className="ui-step-body" onPress={() => onStep(step.id)}>
                  <StepMarker state={state} number={index + 1} />
                  {step.label}
                </Button>
              ) : (
                <span className="ui-step-body">
                  <StepMarker state={state} number={index + 1} />
                  {step.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepMarker({ state, number }: { state: string; number: number }) {
  return (
    <span aria-hidden="true" className="ui-step-marker">
      {state === 'done' ? <Icon name="check" /> : number}
    </span>
  );
}

/**
 * Internal (`RailFrame` uses it; `index.ts` does not export it: a public name needs the owner). The still line that joins two steps (F1). The fill is a state transition: when `filled` becomes true the inner bar grows from
 * 0 to 1 along the line once (`--dur-panel`, `--ease-std`); when it becomes false the bar goes at once. Reduced motion and E-Ink
 * show the end state at once (CSS).
 */
export function FlowLine({ filled, className = '' }: { filled: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={`flow-line ${className}`} data-filled={filled || undefined}>
      <span className="flow-line-fill" />
    </span>
  );
}
