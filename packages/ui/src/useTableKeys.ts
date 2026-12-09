import type { KeyboardEvent } from 'react';

/**
 * The keys of a table Workspace (TW5): Up and Down choose a row, Enter goes into the field of the chosen row, Esc comes out of a field
 * back to the row's handle, and Mod+Enter runs `onCommit` (the step that finishes the row). With `onChoose`, Shift and Up or Down choose
 * rows together (TW8). Put the handler on the element that holds
 * the table; keys typed in a field are left to the field, except Esc and Mod+Enter.
 */
export function useTableKeys({
  rows,
  selected,
  onSelect,
  onCommit,
  fieldOf,
  chosen = [],
  onChoose,
}: {
  rows: readonly { id: string }[];
  selected: string | null;
  onSelect: (row: string) => void;
  onCommit: () => void;
  /** The field of a row in the column being worked in. */
  fieldOf: (row: string) => HTMLElement | null | undefined;
  /** TW8: rows chosen together; with `onChoose`, Shift and Up or Down choose the next row as well. */
  chosen?: readonly string[];
  onChoose?: (rows: string[]) => void;
}) {
  return (event: KeyboardEvent<HTMLElement>) => {
    const field = event.target instanceof HTMLTextAreaElement ? event.target : null;
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      onCommit();
    } else if (field && event.key === 'Escape') {
      event.stopPropagation();
      field
        .closest<HTMLElement>('[data-row]')
        ?.querySelector<HTMLElement>('[data-handle]')
        ?.focus();
    } else if (!field && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const next =
        rows[rows.findIndex((row) => row.id === selected) + (event.key === 'ArrowDown' ? 1 : -1)];
      if (!next) return;
      if (event.shiftKey && onChoose && selected) {
        // Going back over a chosen row lets it go; going on chooses the next one too.
        const now = new Set(chosen.length ? chosen : [selected]);
        if (now.has(next.id)) now.delete(selected);
        else now.add(next.id);
        onChoose([...now]);
      } else if (onChoose && chosen.length) onChoose([]);
      onSelect(next.id);
      const root = event.currentTarget;
      requestAnimationFrame(() =>
        root.querySelector(`[data-row="${next.id}"]`)?.scrollIntoView({ block: 'nearest' }),
      );
    } else if (!field && event.key === 'Enter' && selected) {
      event.preventDefault();
      fieldOf(selected)?.focus();
    }
  };
}
