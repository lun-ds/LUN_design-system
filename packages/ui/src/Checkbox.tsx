import { Checkbox as AriaCheckbox } from 'react-aria-components';
import { Icon } from './Icon';
import type { SignSide } from './choice';

/** An independent yes or no as a row, bare at rest: the box inverts, the row does not (A44, LUN-17.29). */
export function Checkbox({
  label,
  checked,
  onChange,
  description,
  mixed = false,
  invalid = false,
  signSide = 'end',
  'aria-describedby': describedBy,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** A second line under the name; part of the accessible name. */
  description?: string;
  /** Some of what the checkbox stands for is chosen, as "all rows" over a table with a few chosen. */
  mixed?: boolean;
  /** The error state (LUN-11.80): the row is red and shows no message of its own; the system says what is wrong. */
  invalid?: boolean;
  signSide?: SignSide;
  /** The id of the system's message about this choice. */
  'aria-describedby'?: string;
}) {
  return (
    <AriaCheckbox
      className="ui-checkbox"
      data-sign-side={signSide === 'start' ? 'start' : undefined}
      aria-describedby={describedBy}
      isSelected={checked}
      isIndeterminate={mixed}
      isInvalid={invalid}
      onChange={onChange}
    >
      {({ isSelected, isIndeterminate }) => (
        <>
          <span className="ui-checkbox-label">
            <span>{label}</span>
            {description && <span className="ui-choice-description">{description}</span>}
          </span>
          <span className="ui-checkbox-box" aria-hidden="true">
            {isIndeterminate ? <Icon name="minus" /> : isSelected && <Icon name="check" />}
          </span>
        </>
      )}
    </AriaCheckbox>
  );
}
