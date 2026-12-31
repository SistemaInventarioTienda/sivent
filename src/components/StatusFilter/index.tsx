import { ChevronDown, ListFilter } from "lucide-react";
import "./StatusFilter.css";

export type StatusFilterValue = "active" | "inactive" | "all";

export function matchesStatus(active: boolean, status: StatusFilterValue) {
  return status === "all" || active === (status === "active");
}

export function StatusFilter({
  value,
  onChange,
}: {
  value: StatusFilterValue;
  onChange: (value: StatusFilterValue) => void;
}) {
  return (
    <label className="status-filter">
      <span className="status-filter-label">
        <ListFilter size={16} aria-hidden="true" />
        Estado
      </span>
      <span className="status-filter-control">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value as StatusFilterValue)}
        >
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="all">Todos</option>
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </label>
  );
}
