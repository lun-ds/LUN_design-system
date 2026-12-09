import type { KeyboardEvent } from 'react';
import { ListBox, ListBoxItem } from 'react-aria-components';
import { Icon, type IconName } from './Icon';

export type Action = { id: string; label: string; description?: string; icon?: IconName };

/**
 * Rows that each start one action, bare at rest (LUN-11.63, V5). Every row ends with its icon, or with an arrow where it names none,
 * so that it is never taken for text. Nothing stays selected:
 * a row acts and returns to rest. Built on a React Aria ListBox with `selectionMode="none"`, so the arrows,
 * Home and End move and Enter acts through React Aria and Space through a key handler of ours (React Aria's Space selects). A row's description is part of its accessible name.
 * Without actions it renders nothing: the caller shows an EmptyState.
 */
export function ActionList({
  label,
  actions,
  onAction,
}: {
  label: string;
  actions: readonly Action[];
  onAction: (id: string) => void;
}) {
  if (actions.length === 0) return null;
  // The wrapper only listens for Space; it has no box of its own.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // React Aria acts on Enter only (Space selects); with no selection Space acts too.
    if (event.key !== ' ') return;
    const row = (event.target as HTMLElement).closest('[role="option"]');
    const rows = [...event.currentTarget.querySelectorAll('[role="option"]')];
    const action = row ? actions[rows.indexOf(row)] : undefined;
    if (!action) return;
    event.preventDefault();
    onAction(action.id);
  };
  return (
    <div className="ui-action-keys" onKeyDownCapture={onKeyDown}>
      <ListBox
        aria-label={label}
        selectionMode="none"
        onAction={(key) => onAction(String(key))}
        className="ui-action-list"
      >
        {actions.map((action) => (
          <ListBoxItem
            key={action.id}
            id={action.id}
            textValue={action.label}
            className="ui-action"
          >
            <span className="ui-action-text">
              <span>{action.label}</span>
              {action.description && (
                <span className="ui-action-description">{action.description}</span>
              )}
            </span>
            <Icon name={action.icon ?? 'arrow-right'} />
          </ListBoxItem>
        ))}
      </ListBox>
    </div>
  );
}
