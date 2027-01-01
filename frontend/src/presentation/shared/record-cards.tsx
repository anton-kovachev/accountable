import type { ReactNode } from "react";

export interface Column<Row> {
  id: string;
  header: string;
  /** What the column sorts by. Dates are "YYYY-MM-DD" text, money is cents. */
  value: (row: Row) => string | number | null;
  /** What is shown, when it differs from the value. */
  cell?: (row: Row) => ReactNode;
  numeric?: boolean;
}

/** The narrow-screen version of a table: one card per record. */
export function RecordCards<Row>({
  label,
  columns,
  rows,
  rowKey,
  actions,
}: {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => number;
  actions?: (row: Row) => ReactNode;
}) {
  const [title, ...details] = columns;
  return (
    <ul className="cards" aria-label={label}>
      {rows.map((row) => (
        <li key={rowKey(row)} className="card">
          {title && <h3>{title.cell ? title.cell(row) : title.value(row)}</h3>}
          <dl>
            {details.map((column) => (
              <div key={column.id}>
                <dt>{column.header}</dt>
                <dd className={column.numeric ? "num" : undefined}>
                  {column.cell ? column.cell(row) : column.value(row)}
                </dd>
              </div>
            ))}
          </dl>
          {actions && <div className="row-actions">{actions(row)}</div>}
        </li>
      ))}
    </ul>
  );
}
