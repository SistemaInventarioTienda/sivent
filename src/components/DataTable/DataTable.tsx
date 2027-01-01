import "./DataTable.css";
import { Fragment, useState, type Key, type ReactNode } from "react";
import { Search, ArrowUpDown, ArrowUp, ArrowDown, ChevronRight } from "lucide-react";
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
  renderActions?: (row: T) => ReactNode;
  renderFilter?: (reset: () => void) => ReactNode;
  rowExpansion?: {
    expandedKey?: Key;
    onChange: (key: Key | undefined) => void;
    getLabel: (row: T) => string;
  };
  renderExpandedRow?: (row: T) => ReactNode;
};

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchLabel,
  matches,
  emptyMessage,
  error,
  renderActions,
  renderFilter,
  rowExpansion,
  renderExpandedRow,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const [page, goTo] = useState(1);
  const [sort, setSort] = useState<{ field: Column<T>["field"]; direction: number }>();

  const term = search.trim().toLowerCase();
  const rows = data.filter((row) => matches(row, term));
  if (sort)
    rows.sort(
      (a, b) =>
        String(a[sort.field]).localeCompare(String(b[sort.field]), "es", {
          numeric: typeof a[sort.field] === "number",
        }) * sort.direction,
    );
  const total = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(total, page);

  return (
    <>
      <div className="row table-toolbar">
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
        <div className="table-toolbar-controls">
          {renderFilter?.(() => goTo(1))}
          <PageSizeSelect
            value={pageSize}
            onChange={(value) => {
              setPageSize(value);
              goTo(1);
            }}
          />
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className={rowExpansion ? "table-container expandable-table" : "table-container"}>
        <table>
          <thead>
            <tr>
              {rowExpansion && <th className="expand-column" aria-label="Expandir fila" />}
              {columns.map(({ field, label }) => {
                const direction = sort?.field === field ? sort.direction : 0;
                const SortIcon =
                  direction === 1 ? ArrowUp : direction === -1 ? ArrowDown : ArrowUpDown;

                return (
                  <th
                    key={field}
                    aria-sort={
                      direction === 1 ? "ascending" : direction === -1 ? "descending" : "none"
                    }
                  >
                    <Button
                      variant="icon"
                      className="sort-button"
                      onClick={() => {
                        setSort((previous) => ({
                          field,
                          direction: previous?.field === field ? -previous.direction : 1,
                        }));
                        goTo(1);
                      }}
                    >
                      {label}
                      <SortIcon size={16} className="sort-indicator" aria-hidden="true" />
                    </Button>
                  </th>
                );
              })}
              {renderActions && <th className="action-column">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * pageSize, current * pageSize).map((row) => {
              const key = rowKey(row);
              const expanded = rowExpansion?.expandedKey === key;

              return (
                <Fragment key={key}>
                  <tr>
                    {rowExpansion && (
                      <td className="expand-column">
                        <Button
                          variant="icon"
                          className="expand-button"
                          aria-label={rowExpansion.getLabel(row)}
                          aria-expanded={expanded}
                          onClick={() => rowExpansion.onChange(expanded ? undefined : key)}
                        >
                          <ChevronRight size={18} aria-hidden="true" />
                        </Button>
                      </td>
                    )}

                    {columns.map(({ field, render }) => (
                      <td key={field}>{render ? render(row) : String(row[field] ?? "")}</td>
                    ))}

                    {renderActions && (
                      <td className="action-column">
                        <div className="actions">{renderActions(row)}</div>
                      </td>
                    )}
                  </tr>

                  {expanded && renderExpandedRow && (
                    <tr className="expanded-row">
                      <td
                        className="expanded-cell"
                        colSpan={columns.length + (renderActions ? 1 : 0) + 1}
                      >
                        {renderExpandedRow(row)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && !error && <p>{emptyMessage}</p>}
      <Pagination page={current} pageSize={pageSize} totalRecords={rows.length} onChange={goTo} />
    </>
  );
}
