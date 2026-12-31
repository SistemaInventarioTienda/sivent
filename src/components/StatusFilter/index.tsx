import { SelectField } from "../Fields";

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
    <SelectField
      label="Estado "
      value={value}
      onChange={(event) => onChange(event.target.value as StatusFilterValue)}
    >
      <option value="active">Activos</option>
      <option value="inactive">Inactivos</option>
      <option value="all">Todos</option>
    </SelectField>
  );
}
