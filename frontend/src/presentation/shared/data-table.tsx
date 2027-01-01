"use client";

import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type Row as TableRow,
  type SortingState,
} from "@tanstack/react-table";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import { RecordCards, type Column } from "./record-cards";
import { SortMenu } from "./sort-menu";
import { EmptyState, ErrorState, Loading } from "./states";

export type { Column };

const NARROW = "(max-width: 767px)";

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

function useIsNarrow(): boolean {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia?.(NARROW).matches ?? false,
    () => false,
  );
}

function compare<Data>(a: TableRow<Data>, b: TableRow<Data>, columnId: string): number {
  const first = a.getValue<string | number>(columnId);
  const second = b.getValue<string | number>(columnId);
  if (typeof first === "number" && typeof second === "number") return first - second;
  return String(first).localeCompare(String(second), "en", { sensitivity: "base", numeric: true });
}

/**
 * A table sorted by pressing its headings. Records without a value come last either way.
 * On narrow screens it is a list of cards with a sort menu.
 */
export function DataTable<Data>({
  label,
  columns,
  rows,
  rowKey,
  actions,
  emptyMessage,
  error,
  onRetry = () => {},
  defaultSort,
}: {
  label: string;
  columns: Column<Data>[];
  /** Undefined while the records are being fetched. */
  rows: Data[] | undefined;
  rowKey: (row: Data) => number;
  actions?: (row: Data) => ReactNode;
  emptyMessage: string;
  error?: unknown;
  onRetry?: () => void;
  defaultSort?: { id: string; desc: boolean };
}) {
  const [sorting, setSorting] = useState<SortingState>([
    defaultSort ?? { id: columns[0]?.id ?? "", desc: false },
  ]);
  const narrow = useIsNarrow();
  // The table object is used only here, so it does not matter that it cannot be memoized.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows ?? [],
    columns: columns.map((column) => ({
      id: column.id,
      accessorFn: (row: Data) => column.value(row) ?? undefined,
      sortingFn: compare<Data>,
      sortUndefined: "last" as const,
      sortDescFirst: false,
    })),
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getRowId: (row) => String(rowKey(row)),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // A failed reload keeps the rows already shown, so that a dialog opened from one of them
  // stays open with what was typed.
  const failure = error ? <ErrorState error={error} onRetry={onRetry} /> : null;
  if (!rows) return failure ?? <Loading />;
  if (rows.length === 0) return failure ?? <EmptyState message={emptyMessage} />;

  const sorted = table.getRowModel().rows.map((row) => row.original);
  const sort = sorting[0] ?? { id: "", desc: false };

  if (narrow) {
    return (
      <>
        {failure}
        <SortMenu columns={columns} sort={sort} onChange={(next) => setSorting([next])} />
        <RecordCards
          label={label}
          columns={columns}
          rows={sorted}
          rowKey={rowKey}
          actions={actions}
        />
      </>
    );
  }

  return (
    <>
      {failure}
      <div className="table-scroll">
        <table aria-label={label}>
          <thead>
            <tr>
              {columns.map((column) => {
                const direction = sort.id === column.id ? (sort.desc ? "desc" : "asc") : null;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    className={column.numeric ? "right" : undefined}
                    aria-sort={
                      direction === null
                        ? undefined
                        : direction === "asc"
                          ? "ascending"
                          : "descending"
                    }
                  >
                    <button
                      type="button"
                      className="heading"
                      onClick={() => table.getColumn(column.id)?.toggleSorting()}
                    >
                      {column.header}
                      <span aria-hidden="true">
                        {direction === "asc" ? " \u2191" : direction === "desc" ? " \u2193" : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
              {actions && (
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={column.id} className={column.numeric ? "right num" : undefined}>
                    {column.cell ? column.cell(row) : column.value(row)}
                  </td>
                ))}
                {actions && (
                  <td>
                    <div className="row-actions">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
