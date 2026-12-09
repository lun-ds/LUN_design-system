import { Icon } from './Icon';

export type SelectChoice = { value: string; label: string };

export type SelectProps = {
  label: string;
  name: string;
  choices: readonly SelectChoice[];
  required?: boolean;
  hint?: string;
  error?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

/** A native `<select>` in the field's box (LUN-18.3): the browser's own list opens, the form submits without a script. */
export function Select({
  label,
  name,
  choices,
  required,
  hint,
  error,
  value,
  defaultValue,
  onChange,
}: SelectProps) {
  const described = [hint && `${name}-hint`, error && `${name}-message`].filter(Boolean).join(' ');
  return (
    <div className="lun-field">
      <label className="lun-field-label" htmlFor={name}>
        {label}
      </label>
      <div className="lun-field-box">
        <select
          className="lun-field-input"
          id={name}
          name={name}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={described || undefined}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange && ((event) => onChange(event.target.value))}
        >
          {value === undefined && defaultValue === undefined ? <option value="" /> : null}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" />
      </div>
      {hint ? (
        <p className="lun-field-hint" id={`${name}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="lun-field-message" id={`${name}-message`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
