import { TextField } from './TextField';

/**
 * The field a search is typed in (LUN-11.88): the search icon in front, the cross always there, and its name as its placeholder,
 * never shown above. Enter sends it, not while an input method is still composing characters. The first Escape clears it; with
 * nothing to clear Escape goes on to the layer that holds the field. It keeps its width: only the Anchor and a toolbar's folding
 * search grow when taken (LUN-12.28, LUN-11.20).
 */
export function SearchField({
  label,
  clearLabel,
  value,
  defaultValue,
  onChange,
  onSubmit,
  isPending = false,
  autoFocus,
  'aria-describedby': describedBy,
}: {
  /** The accessible name, and the placeholder, such as "Search projects". */
  label: string;
  /** The word for the cross that clears the field. */
  clearLabel: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called with the text when Enter is pressed. Whether to search while typing is the product's. */
  onSubmit?: (value: string) => void;
  /** Searching is going on: the working line runs in the field's line lane. */
  isPending?: boolean;
  autoFocus?: boolean;
  'aria-describedby'?: string;
}) {
  return (
    <TextField
      label={label}
      type="search"
      icon="search"
      clearLabel={clearLabel}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      isPending={isPending}
      autoFocus={autoFocus}
      aria-describedby={describedBy}
      autoComplete="off"
      onKeyDown={(event) => {
        // React Aria stops every key it is given a handler for; the layer around the field is to hear Escape.
        event.continuePropagation();
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
        onSubmit?.((event.target as HTMLInputElement).value);
      }}
    />
  );
}
