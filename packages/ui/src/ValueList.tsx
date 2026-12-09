import { IconButton } from './Button';
import { Select } from './Select';

/** One thing that may be in a list, and the values it can take: a language and its levels, a unit of measure and its units. */
export type ValueKind = { id: string; label: string; options: readonly string[] };

/**
 * A list of choices where each carries a value (PS1, LUN-11.102): a list shows what is set, one field adds the others. A row is a
 * `Select` with the kind's name inside it and a way to remove it; a new one starts at the kind's first value. The host gives the kinds,
 * their values and every word. `values` holds the kinds that are in the list, by kind, with their value.
 */
export function ValueList({
  label,
  kinds,
  values,
  onChange,
  addLabel,
  removeLabel,
}: {
  /** The name of the list for a screen reader. */
  label: string;
  kinds: readonly ValueKind[];
  values: Readonly<Record<string, string>>;
  onChange: (next: Record<string, string>) => void;
  /** The name and placeholder of the field that adds one. It goes away when every kind is in. */
  addLabel: string;
  /** The name of the button that removes a kind. */
  removeLabel: (kind: string) => string;
}) {
  const missing = kinds.filter(({ id }) => !(id in values));
  return (
    <div className="ui-value-list" role="group" aria-label={label}>
      {kinds
        .filter(({ id }) => id in values)
        .map((kind) => (
          <div className="ui-value-row" key={kind.id}>
            <Select
              label={kind.label}
              labelPlacement="inside"
              choices={kind.options.map((option) => ({ id: option, label: option }))}
              value={values[kind.id]!}
              onChange={(value) => onChange({ ...values, [kind.id]: value })}
            />
            <IconButton
              icon="trash"
              label={removeLabel(kind.label)}
              variant="text"
              onPress={() =>
                onChange(
                  Object.fromEntries(Object.entries(values).filter(([id]) => id !== kind.id)),
                )
              }
            />
          </div>
        ))}
      {missing.length > 0 && (
        <Select
          label={addLabel}
          placeholder={addLabel}
          choices={missing}
          value=""
          onChange={(id) =>
            onChange({ ...values, [id]: kinds.find((kind) => kind.id === id)!.options[0]! })
          }
        />
      )}
    </div>
  );
}
