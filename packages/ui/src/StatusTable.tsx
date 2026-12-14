export type StatusColumn = { id: string; label: string; align?: 'start' | 'end' };
export type StatusTableRow = { id: string; cells: Readonly<Record<string, string>> };

/**
 * Facts in more than two columns, read only and small, as a note or a node holds them (alpha, LUN-11.113): the cells of a StatusList's
 * rows, a control high with their words an inset in, the head in the names' weight, no line between rows (LUN-11.85). A column of
 * figures sets `align="end"`. `grey` says what lies on grey as the StatusList's does: nothing (the default), the `head`, or `all`.
 * `label` names the table. A table to work in is a `DataTable`; this one is not chosen, sorted or edited.
 * @alpha
 */
export function StatusTable({
  label,
  columns,
  rows,
  grey = 'none',
}: {
  label: string;
  columns: readonly StatusColumn[];
  rows: readonly StatusTableRow[];
  grey?: 'none' | 'head' | 'all';
}) {
  if (rows.length === 0) return null;
  return (
    <table
      className="ui-status-table"
      aria-label={label}
      data-grey={grey !== 'none' ? grey : undefined}
    >
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.id} scope="col" data-align={column.align}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            {columns.map((column) => (
              <td key={column.id} data-align={column.align}>
                {row.cells[column.id] ?? ''}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
