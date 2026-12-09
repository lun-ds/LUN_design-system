import { useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  Input,
  Label,
  Text,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from 'react-aria-components';
import { ClearButton, FieldSign, RevealButton, Unit } from './FieldEnds';
import type { IconName } from './Icon';
import { MultiLine } from './MultiLine';

export type TextFieldProps = Omit<AriaTextFieldProps, 'children' | 'className'> & {
  label: string;
  /** A quiet line under the field that says what is wanted. It is no message: an error leaves it as it is. */
  description?: string;
  autoComplete?: string;
  type?: 'text' | 'search' | 'password';
  /** The field shows its name: in the empty box, and above it with the first value (LUN-11.3). Without it the placeholder says it. */
  showLabel?: boolean;
  /** A text with line breaks (a subtitle): two to six lines with the text, and a grip for another height (LUN-11.82). */
  multiline?: boolean;
  /** `inside` and `above` look the same since 0.9: the name starts inside and moves above. `inside` shows the name. */
  labelPlacement?: 'above' | 'inside';
  /** The field's value is being saved or checked: the working line runs in its line lane. It can still be typed into. */
  isPending?: boolean;
  /** The name of the grip of a multi-line field for a screen reader, such as "Height of Notes". Without it the field's name. */
  gripLabel?: string;
  /** An icon in front, where it helps to know the field again (a search, an e-mail). It never replaces the name (LUN-11.86). */
  icon?: IconName;
  /** A unit at the end of the box, in the text colour, where typing never moves it. */
  unit?: string;
  /** The word for the cross that clears the field. It shows while the field holds something, and Escape clears too. A search has it. */
  clearLabel?: string;
  /** The word for the eye of a password field, which shows the password until it is pressed again. */
  showPasswordLabel?: string;
};

/**
 * A field a value is typed into. In error (`isInvalid`) its line is red until the system says it is solved; the message that says what
 * is wrong is the system's, linked with `aria-describedby` (LUN-11.81).
 */
export function TextField({
  label,
  description,
  autoComplete,
  type = 'text',
  showLabel = false,
  multiline = false,
  labelPlacement = 'above',
  isPending = false,
  gripLabel,
  icon,
  unit,
  clearLabel,
  showPasswordLabel,
  onChange,
  onBlur,
  defaultValue,
  ...props
}: TextFieldProps) {
  const shown = showLabel || labelPlacement === 'inside';
  const [typed, setTyped] = useState(String(defaultValue ?? ''));
  const value = props.value ?? typed;
  const input = useRef<HTMLInputElement>(null);
  const unitId = useId();
  const [revealed, setRevealed] = useState(false);
  // S22: an emptied field keeps its name above until focus leaves it, so that nothing jumps while a value is typed anew.
  const [held, setHeld] = useState(false);
  const clearable = Boolean(clearLabel) && !multiline && value !== '';
  const reveals = type === 'password' && Boolean(showPasswordLabel) && !multiline;
  const ends = Boolean(unit) || clearable || reveals;
  const change = (next: string) => {
    setTyped(next);
    if (next || value) setHeld(true);
    onChange?.(next);
  };
  const clear = () => {
    change('');
    input.current?.focus();
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    // A press in a layer that stands apart (a list opened from the field) is not the field's.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === 'Escape' && clearable) {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
  };
  const placeholder = shown ? undefined : label;
  return (
    <AriaTextField
      {...props}
      value={value}
      validationBehavior="aria"
      className="ui-field"
      data-labelled={shown || undefined}
      data-up={(shown && (value !== '' || held)) || undefined}
      data-pending={isPending || undefined}
      data-icon={(icon && !multiline) || undefined}
      data-ends={ends || undefined}
      aria-busy={isPending || undefined}
      aria-describedby={
        [props['aria-describedby'], unit && !multiline ? unitId : undefined]
          .filter(Boolean)
          .join(' ') || undefined
      }
      onChange={change}
      onBlur={(event) => {
        if (!value) setHeld(false);
        onBlur?.(event);
      }}
    >
      <Label className={shown ? 'ui-label' : 'ui-visually-hidden'}>{label}</Label>
      {multiline ? (
        <MultiLine gripLabel={gripLabel ?? label} placeholder={placeholder} />
      ) : (
        <div className="ui-field-box" onKeyDownCapture={keys}>
          {icon && <FieldSign icon={icon} />}
          <Input
            ref={input}
            className="ui-input"
            placeholder={placeholder}
            autoComplete={autoComplete}
            type={type === 'password' && revealed ? 'text' : type}
          />
          {unit && <Unit id={unitId} text={unit} />}
          {clearable && <ClearButton label={clearLabel!} onClear={clear} />}
          {reveals && (
            <RevealButton label={showPasswordLabel!} shown={revealed} onChange={setRevealed} />
          )}
        </div>
      )}
      {description && (
        <Text slot="description" className="ui-description">
          {description}
        </Text>
      )}
    </AriaTextField>
  );
}
