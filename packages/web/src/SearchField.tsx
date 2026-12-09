import { Icon } from './Icon';

export type SearchFieldProps = {
  /** Its name: the placeholder and the accessible label; it is never shown above the box (LUN-11.88). */
  label: string;
  /** Where the form goes; without a script it is a plain GET. */
  action: string;
  name?: string;
  defaultValue?: string;
};

/** A search form: the icon in front is the submit button, Enter sends it too (LUN-11.88, LUN-18.3). */
export function SearchField({ label, action, name = 'q', defaultValue }: SearchFieldProps) {
  return (
    <form className="lun-search" role="search" action={action} method="get">
      <div className="lun-field-box">
        <button className="lun-field-action" type="submit" aria-label={label}>
          <Icon name="search" />
        </button>
        <input
          className="lun-field-input"
          type="search"
          name={name}
          aria-label={label}
          placeholder={label}
          defaultValue={defaultValue}
        />
      </div>
    </form>
  );
}
