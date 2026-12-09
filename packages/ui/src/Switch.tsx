import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Switch as AriaSwitch } from 'react-aria-components';
import type { SignSide } from './choice';

/**
 * On or off, in place (LUN-11.65, S14): a setting that takes effect at once. A checkbox stays for a choice in a list and for what is
 * accepted with a commit. It is the checkbox's row: off is an outlined track, on a filled one, never Volcano: a switch is not a commit.
 * `children` is the visible name; without visible text pass `aria-label`.
 */
export function Switch({
  children,
  description,
  isSelected,
  defaultSelected,
  onChange,
  isDisabled,
  isPending = false,
  isInvalid = false,
  signSide = 'end',
  'aria-label': label,
  'aria-describedby': describedBy,
}: {
  children?: ReactNode;
  /** A second line under the name; part of the accessible name. */
  description?: string;
  isSelected?: boolean;
  defaultSelected?: boolean;
  onChange?: (on: boolean) => void;
  isDisabled?: boolean;
  /** The change is on its way (LUN-17.30): the switch stands at the new value, its thumb pulses, and it takes no further press. */
  isPending?: boolean;
  /** The error state (LUN-11.80): the row is red and shows no message of its own; the system says what is wrong. */
  isInvalid?: boolean;
  signSide?: SignSide;
  'aria-label'?: string;
  /** The id of the system's message about this switch. */
  'aria-describedby'?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  // Once it has run, the end of a run is drawn: the thumb turns full, softly, and stands.
  const [ran, setRan] = useState(false);
  if (isPending && !ran) setRan(true);
  // React Aria's switch has no busy and no invalid state of its own.
  useEffect(() => {
    if (isPending) input.current?.setAttribute('aria-busy', 'true');
    else input.current?.removeAttribute('aria-busy');
    if (isInvalid) input.current?.setAttribute('aria-invalid', 'true');
    else input.current?.removeAttribute('aria-invalid');
  }, [isPending, isInvalid]);
  return (
    <AriaSwitch
      aria-label={label}
      aria-describedby={describedBy}
      className="ui-switch"
      data-sign-side={signSide === 'start' ? 'start' : undefined}
      data-pending={isPending || undefined}
      data-done={(ran && !isPending) || undefined}
      // Not `data-invalid`: React Aria writes that one itself and would take it away.
      data-error={isInvalid || undefined}
      inputRef={input}
      isSelected={isSelected}
      defaultSelected={defaultSelected}
      onChange={onChange}
      isDisabled={isDisabled}
      isReadOnly={isPending}
    >
      <span className="ui-switch-track">
        <span className="ui-switch-thumb" />
      </span>
      {children && (
        <span className="ui-switch-label">
          <span>{children}</span>
          {description && <span className="ui-choice-description">{description}</span>}
        </span>
      )}
    </AriaSwitch>
  );
}
