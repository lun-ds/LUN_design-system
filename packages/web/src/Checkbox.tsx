import { Icon } from './Icon';

export type CheckboxProps = {
  label: string;
  name: string;
  /** What the form sends when it is on; the browser's default is "on". */
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  required?: boolean;
  onChange?: (checked: boolean) => void;
};

/** A native checkbox with LUN's box and tick: on or off, one option (LUN-18.3). */
export function Checkbox({
  label,
  name,
  value,
  checked,
  defaultChecked,
  required,
  onChange,
}: CheckboxProps) {
  return (
    <label className="lun-check">
      <input
        className="lun-check-input"
        type="checkbox"
        name={name}
        value={value}
        required={required}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={onChange && ((event) => onChange(event.target.checked))}
      />
      <Icon name="check" />
      <span className="lun-check-label">{label}</span>
    </label>
  );
}
