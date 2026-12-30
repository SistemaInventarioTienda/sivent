import "./DataTable.css";
import { useState, type Key, type ReactNode } from "react";
import { Search, ArrowUpDown } from "lucide-react";
import { Button } from "../Button";
import { IconField } from "../Fields";
import { PageSizeSelect } from "../PageSizeSelect";
import { Pagination } from "../Pagination";

export type Column<T> = {
  field: keyof T & string;
  label: string;
  render?: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  data: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => Key;
  searchLabel: string;
  matches: (row: T, term: string) => boolean;
  emptyMessage: string;
  error?: string;
  actions?: (row: T) => ReactNode;
};

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchLabel,
  matches,
  emptyMessage,
  error,
  actions,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const [page, goTo] = useState(1);
  const [sort, setSort] = useState<{ field: Column<T>["field"]; direction: number }>();

  const term = search.trim().toLowerCase();
  const rows = data.filter((row) => matches(row, term));
  if (sort)
    rows.sort(
      (a, b) => String(a[sort.field]).localeCompare(String(b[sort.field]), "es") * sort.direction,
    );
  const total = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(total, page);

  return (
    <>
      <div className="row">
        <IconField
          icon={<Search size={18} />}
          type="search"
          label={searchLabel}
          placeholder={searchLabel + "..."}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            goTo(1);
          }}
        />
        <PageSizeSelect
          value={pageSize}
          onChange={(value) => {
            setPageSize(value);
            goTo(1);
          }}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {columns.map(({ field, label }) => (
                <th
                  key={field}
                  aria-sort={
                    sort?.field === field
                      ? sort.direction === 1
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <Button
                    variant="icon"
                    onClick={() =>
                      setSort({ field, direction: sort?.field === field ? -sort.direction : 1 })
                    }
                  >
                    {label}
                    <ArrowUpDown size={14} />
                  </Button>
                </th>
              ))}
              {actions && <th className="action-column">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * pageSize, current * pageSize).map((row) => (
              <tr key={rowKey(row)}>
                {columns.map(({ field, render }) => (
                  <td key={field}>{render ? render(row) : String(row[field] ?? "")}</td>
                ))}
                {actions && (
                  <td className="action-column">
                    <div className="actions">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && !error && <p>{emptyMessage}</p>}
      <Pagination page={current} pageSize={pageSize} totalRecords={rows.length} onChange={goTo} />
    </>
  );
}
