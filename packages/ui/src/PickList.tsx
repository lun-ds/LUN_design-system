import { ListBox, ListBoxItem, type Selection } from 'react-aria-components';
import type { IconName } from './Icon';
import { Icon } from './Icon';

export type PickItem = { id: string; label: string; description?: string; icon?: IconName };

/**
 * Rows of which one is chosen and stays chosen (LUN-11.109): the list of a list and detail, a device, a node, a file. The chosen row
 * is inverted, the pointer gives another the selected surface, and no row has an arrow, which would say it acts (LUN-11.63). Built on a
 * React Aria ListBox: the arrows, Home, End and the first letters move and choose, as the detail beside a list follows it, and the list is one stop of Tab.
 * `value` is the id of the chosen row, or null while none is. Controlled: a press calls `onChange`. A row's description is part of its
 * accessible name. Without items it renders nothing: the caller shows an EmptyState.
 * @alpha
 */
export function PickList({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly PickItem[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ListBox
      aria-label={label}
      selectionMode="single"
      selectionBehavior="replace"
      disallowEmptySelection
      selectedKeys={value === null ? [] : [value]}
      onSelectionChange={(keys: Selection) => {
        const next = keys === 'all' ? undefined : [...keys][0];
        if (next !== undefined) onChange(String(next));
      }}
      className="ui-pick"
    >
      {items.map((item) => (
        <ListBoxItem
          key={item.id}
          id={item.id}
          textValue={item.label}
          className="ui-action ui-pick-row"
        >
          {item.icon && <Icon name={item.icon} />}
          <span className="ui-action-text">
            <span>{item.label}</span>
            {item.description && <span className="ui-action-description">{item.description}</span>}
          </span>
        </ListBoxItem>
      ))}
    </ListBox>
  );
}
