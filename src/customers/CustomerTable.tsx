import { useState } from "react";
import { Eye, Pencil, UserCheck, UserX } from "lucide-react";
import { Button } from "../components/Button";
import { DataTable, type Column } from "../components/DataTable";
import { SelectField } from "../components/Fields";
import { formatIdentification } from "../users/formatIdentification";
import type { Customer } from "./api";
import { fullName, type Selection } from "./types";

const columns: Column<Customer>[] = [
  {
    field: "identification",
    label: "Cédula",
    render: (c) => formatIdentification(c.identification),
  },
  { field: "name", label: "Nombre completo", render: fullName },
  {
    field: "phones",
    label: "Teléfonos",
    render: (c) =>
      c.phones.map((phone) => <div key={phone}>{formatIdentification(phone, false)}</div>),
  },
  {
    field: "active",
    label: "Estado",
    render: (c) => (
      <span className={c.active ? "active" : "inactive"}>{c.active ? "ACTIVO" : "INACTIVO"}</span>
    ),
  },
];

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, "");
}

function matches(c: Customer, term: string) {
  const query = normalize(term);
  return [fullName(c), c.identification, c.address, ...c.phones].some((value) =>
    normalize(value).includes(query),
  );
}

export function CustomerTable({
  data,
  onAction,
}: {
  data: Customer[];
  onAction: (selection: Selection) => void;
}) {
  const [status, setStatus] = useState("active");
  return (
    <DataTable
      data={data.filter((c) => status === "all" || c.active === (status === "active"))}
      columns={columns}
      rowKey={(c) => c.id}
      searchLabel="Buscar cliente"
      matches={matches}
      emptyMessage="No se encontraron clientes. Revisa la búsqueda y el estado."
      renderFilter={(reset) => (
        <SelectField
          label="Estado "
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            reset();
          }}
        >
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="all">Todos</option>
        </SelectField>
      )}
      renderActions={(c) =>
        (
          [
            ["view", "Ver", Eye],
            ["edit", "Editar", Pencil],
            ["toggle", c.active ? "Desactivar" : "Activar", c.active ? UserX : UserCheck],
          ] as const
        ).map(([action, label, Icon]) => (
          <Button
            variant="icon"
            className={`table-action table-action--${action === "toggle" ? (c.active ? "deactivate" : "activate") : action}`}
            key={action}
            title={label}
            aria-label={label + " " + fullName(c)}
            onClick={() => onAction({ action, customer: c })}
          >
            <Icon size={17} aria-hidden="true" />
          </Button>
        ))
      }
    />
  );
}
