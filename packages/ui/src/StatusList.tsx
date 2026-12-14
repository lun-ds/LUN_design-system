import { Children, isValidElement, type ReactNode } from 'react';

/**
 * One value at its object, read only (LUN chapter 11, StatusRow). A value is never left empty: where there is none, pass the
 * product's word for that ("Not set").
 */
export function StatusRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="ui-status-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Facts that belong together, under a title. Stands in a StatusList; the list's groups share one column for their names. */
export function StatusGroup({ title, children }: { title: string; children: ReactNode }) {
  if (Children.toArray(children).length === 0) return null;
  return (
    <section className="ui-status-group">
      <h3 className="ui-heading ui-status-title">{title}</h3>
      <dl className="ui-status-facts">{children}</dl>
    </section>
  );
}

/**
 * Read-only facts (LUN-11.84), as StatusRows or as StatusGroups of them. One layout:
 * - `rows` (the default): name and value on one line. `grey` says what lies on grey: nothing (the default), the `names`, or `all`;
 *   `values` says where a value stands: at the `end` of the row (the default), or in one `column` next to the names.
 * - `stacked`: the name above its value, as a field's name stands above its box. `columns`: the same, two beside each other.
 * Without rows it renders nothing.
 */
export function StatusList({
  children,
  layout = 'rows',
  grey = 'none',
  values = 'end',
}: {
  children: ReactNode;
  layout?: 'rows' | 'stacked' | 'columns';
  grey?: 'none' | 'names' | 'all';
  values?: 'end' | 'column';
}) {
  const parts = Children.toArray(children);
  if (parts.length === 0) return null;
  // A heading may not stand in a description list, so with groups each group is a list of its own.
  const grouped = parts.some((part) => isValidElement(part) && part.type === StatusGroup);
  const List = grouped ? 'div' : 'dl';
  const rows = layout === 'rows';
  return (
    <List
      className="ui-status-list"
      data-grouped={grouped || undefined}
      data-layout={rows ? undefined : layout}
      data-grey={rows && grey !== 'none' ? grey : undefined}
      data-values={rows && values !== 'end' ? values : undefined}
    >
      {children}
    </List>
  );
}
