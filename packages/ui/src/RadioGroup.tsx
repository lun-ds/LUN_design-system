import { Radio, RadioGroup as AriaRadioGroup } from 'react-aria-components';
import type { SignSide } from './choice';

export type RadioOption = { id: string; label: string; description?: string };

/**
 * One exclusive choice as rows, bare at rest (LUN-17.29). Every row carries a circle, filled in the chosen row, which inverts.
 * A row's description is part of its accessible name. Without options it renders nothing: the caller shows an EmptyState.
 */
export function RadioGroup({
  label,
  options,
  value,
  onChange,
  invalid = false,
  signSide = 'end',
  'aria-describedby': describedBy,
}: {
  label: string;
  options: readonly RadioOption[];
  value: string;
  onChange: (id: string) => void;
  /** The error state (LUN-11.80): the rows are red and show no message of their own; the system says what is wrong. */
  invalid?: boolean;
  signSide?: SignSide;
  /** The id of the system's message about this choice. */
  'aria-describedby'?: string;
}) {
  if (options.length === 0) return null;
  return (
    <AriaRadioGroup
      aria-label={label}
      aria-describedby={describedBy}
      value={value}
      onChange={onChange}
      isInvalid={invalid}
      className="ui-radio-group"
      data-sign-side={signSide === 'start' ? 'start' : undefined}
    >
      {options.map((option) => (
        <Radio key={option.id} value={option.id} className="ui-radio">
          <span className="ui-radio-text">
            <span>{option.label}</span>
            {option.description && (
              <span className="ui-choice-description">{option.description}</span>
            )}
          </span>
          {/* The sign keeps its place in every row, so that choosing moves nothing. */}
          <span className="ui-radio-slot" aria-hidden="true" />
        </Radio>
      ))}
    </AriaRadioGroup>
  );
}
