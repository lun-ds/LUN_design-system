import type { ReactNode } from 'react';
import { Cell, Column, Row, Table, TableBody, TableHeader } from 'react-aria-components';

/**
 * Many items with the same facts (LUN-17.10). What is shown, and adding to it, are Peek actions; `shown` is the one line in the Stage
 * that says what is shown, so the table never looks complete when it is not (LUN-12.30, S17). The first column is the row's name.
 * With `onOpen` a row can be reached by the arrows and opened with Enter. No sorting, selection or column resize here.
 */
export function StageTable({
  label,
  shown,
  columns,
  rows,
  onOpen,
  empty,
}: {
  label: string;
  shown?: string;
  columns: readonly { id: string; label: string; align?: 'start' | 'end' }[];
  rows: readonly { id: string; cells: readonly ReactNode[] }[];
  onOpen?: (id: string) => void;
  /** What stands when there are no rows (an `EmptyState`). */
  empty: ReactNode;
}) {
  return (
    <div className="stage-table-view">
      {shown && <p className="stage-note">{shown}</p>}
      <div className="stage-table-scroll">
        <Table
          aria-label={label}
          className="stage-table"
          onRowAction={onOpen ? (key) => onOpen(String(key)) : undefined}
        >
          <TableHeader>
            {columns.map((column, index) => (
              <Column
                key={column.id}
                id={column.id}
                isRowHeader={index === 0}
                className="stage-table-head"
                data-align={column.align === 'end' ? 'end' : undefined}
              >
                {column.label}
              </Column>
            ))}
          </TableHeader>
          <TableBody renderEmptyState={() => <div className="stage-table-empty">{empty}</div>}>
            {rows.map((row) => (
              <Row key={row.id} id={row.id} className="stage-table-row">
                {row.cells.map((cell, index) => (
                  <Cell
                    key={columns[index]?.id ?? index}
                    className="stage-table-cell"
                    data-align={columns[index]?.align === 'end' ? 'end' : undefined}
                  >
                    {cell}
                  </Cell>
                ))}
              </Row>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
