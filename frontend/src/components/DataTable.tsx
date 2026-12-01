import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Column<Row> {
  id: string;
  header: string;
  render: (row: Row) => ReactNode;
  sortValue?: (row: Row) => string | number;
}

interface DataTableProps<Row> {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowId: (row: Row) => string | number;
}

type SortDirection = "ascending" | "descending";

const SORT_ICONS = { ascending: ArrowUp, descending: ArrowDown, none: ArrowUpDown };

function compare(first: string | number, second: string | number) {
  return typeof first === "number" && typeof second === "number"
    ? first - second
    : String(first).localeCompare(String(second));
}

export function DataTable<Row>({ caption, columns, rows, rowId }: DataTableProps<Row>) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<{ columnId: string; direction: SortDirection } | null>(null);
  const sortColumn = columns.find(({ id }) => id === sort?.columnId);
  const sortValue = sortColumn?.sortValue;
  const sortedRows = sortValue
    ? [...rows].sort(
        (a, b) => compare(sortValue(a), sortValue(b)) * (sort?.direction === "descending" ? -1 : 1),
      )
    : rows;

  const toggleSort = (columnId: string) =>
    setSort((current) => ({
      columnId,
      direction:
        current?.columnId === columnId && current.direction === "ascending" ? "descending" : "ascending",
    }));

  return (
    <>
      <table role="table" className="block w-full border-collapse md:table">
        <caption className="mb-3 block text-start text-lg font-semibold md:table-caption">{caption}</caption>
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className="mb-3 flex flex-wrap gap-2 md:table-row">
            {columns.map(({ id, header, sortValue: isSortable }) => {
              const direction = sort?.columnId === id ? sort.direction : "none";
              const Icon = SORT_ICONS[direction];
              return (
                <th
                  key={id}
                  scope="col"
                  role="columnheader"
                  aria-sort={isSortable ? direction : undefined}
                  className={
                    isSortable
                      ? "block border-border text-start md:table-cell md:border-b-2"
                      : "sr-only border-border text-start md:not-sr-only md:table-cell md:border-b-2 md:p-3"
                  }
                >
                  {isSortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(id)}
                      className="inline-flex min-h-12 items-center gap-2 rounded-slab border-2 border-border px-3 font-semibold md:border-transparent"
                    >
                      {header}
                      <Icon aria-hidden className="size-4" />
                    </button>
                  ) : (
                    header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" className="grid gap-3 md:table-row-group">
          {sortedRows.map((row) => (
            <tr
              key={rowId(row)}
              role="row"
              className="block rounded-slab border-2 border-border p-4 md:table-row md:border-0 md:p-0"
            >
              {columns.map(({ id, header, render }) => (
                <td
                  key={id}
                  role="cell"
                  className="flex gap-3 py-1 md:table-cell md:border-b md:border-border md:p-3"
                >
                  <span aria-hidden className="min-w-28 text-text-muted md:hidden">
                    {header}
                  </span>
                  <span>{render(row)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="sr-only">
        {sortColumn && t("common.sortedBy", { column: sortColumn.header })}
      </p>
    </>
  );
}
