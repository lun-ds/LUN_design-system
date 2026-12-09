export type TextFieldProps = {
  label: string;
  /** The name submitted with the form; it is also the id the label points at. */
  name: string;
  type?: 'text' | 'email' | 'tel' | 'url' | 'password' | 'number';
  /** Several lines (a `<textarea>`). */
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  autoComplete?: string;
  /** What is wanted, a quiet line under the field. */
  hint?: string;
  /** What is wrong, in words; the field is then invalid and the message is linked to it (LUN-11.4). */
  error?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

/**
 * A field on the contract `field.*` (LUN-18.2): the label above, the box, the hint and the message linked by
 * `aria-describedby`. The ids are `name`, `name-hint` and `name-message`, so a server template writes the same.
 */
export function TextField({
  label,
  name,
  type = 'text',
  multiline,
  rows = 4,
  required,
  autoComplete,
  hint,
  error,
  value,
  defaultValue,
  onChange,
}: TextFieldProps) {
  const described = [hint && `${name}-hint`, error && `${name}-message`].filter(Boolean).join(' ');
  const common = {
    className: 'lun-field-input',
    // One space: the box counts as empty by `:placeholder-shown`, which is how the name knows to stand in it (LUN-18.6).
    placeholder: ' ',
    id: name,
    name,
    required,
    autoComplete,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': described || undefined,
    value,
    defaultValue,
    onChange: onChange && ((event: { target: { value: string } }) => onChange(event.target.value)),
  };
  return (
    <div className="lun-field">
      <label className="lun-field-label" htmlFor={name}>
        {label}
      </label>
      <div className="lun-field-box">
        {multiline ? <textarea {...common} rows={rows} /> : <input {...common} type={type} />}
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
