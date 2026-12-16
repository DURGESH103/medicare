import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  header: string;
  cell: (row: T, reload: () => void) => ReactNode;
  /** For amounts and counts. */
  numeric?: boolean;
  /** For buttons. The heading is only read aloud. */
  actions?: boolean;
}

interface DataTableProps<T> {
  /** Read aloud by screen readers. */
  caption: string;
  rows: T[];
  columns: Column<T>[];
  reload?: () => void;
  empty: string;
}

/**
 * A table where there is room for one, and a list of cards where there is not. The roles are written
 * out because browsers drop table semantics when `display` changes.
 */
export function DataTable<T extends { id: number }>({ caption, rows, columns, reload = () => {}, empty }: DataTableProps<T>) {
  if (rows.length === 0) return <p className="px-5 py-10 text-center text-a-muted">{empty}</p>;
  return (
    <div className="@container overflow-x-auto">
      <table role="table" className="w-full text-left text-[0.9375rem] @max-2xl:block">
        <caption className="sr-only">{caption}</caption>
        <thead role="rowgroup" className="@max-2xl:sr-only">
          <tr role="row" className="border-b border-a-line text-sm text-a-muted">
            {columns.map(({ header, numeric, actions }) => (
              <th key={header} role="columnheader" scope="col" className={cn("px-3 py-3 font-semibold whitespace-nowrap first:pl-5 last:pr-5", numeric && "text-right")}>
                {actions ? <span className="sr-only">{header}</span> : header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="@max-2xl:block">
          {rows.map((row) => (
            <tr key={row.id} role="row" className="border-b border-a-line last:border-0 @max-2xl:block @max-2xl:px-5 @max-2xl:py-4 @2xl:hover:bg-a-raised">
              {columns.map(({ header, cell, numeric, actions }, index) => (
                <td
                  key={header}
                  role="cell"
                  className={cn(
                    "@2xl:px-3 @2xl:py-3 @2xl:first:pl-5 @2xl:last:pr-5",
                    index > 0 && !actions && "@max-2xl:mt-1.5 @max-2xl:flex @max-2xl:justify-between @max-2xl:gap-6 @max-2xl:text-right",
                    actions && "@max-2xl:mt-3",
                    numeric && "tabular-nums @2xl:text-right",
                  )}
                >
                  {index > 0 && !actions && (
                    <span aria-hidden className="shrink-0 text-a-muted @2xl:hidden">
                      {header}
                    </span>
                  )}
                  <div className={cn("min-w-0", actions && "flex flex-wrap gap-2 @2xl:justify-end")}>{cell(row, reload)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
