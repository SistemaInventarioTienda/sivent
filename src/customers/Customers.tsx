import { useEffect, useState } from "react";
import { Eye, Pencil, Plus, UserCheck, UserX } from "lucide-react";
import { Button } from "../components/Button";
import { DataTable, type Column } from "../components/DataTable";
import { SelectField } from "../components/Fields";
import { Modal } from "../components/Modal";
import { Form } from "../components/Form";
import { errorMessage } from "../common/errorMessage";
import { formatIdentification } from "../users/formatIdentification";
import { api, type Customer } from "./api";
import { CustomerForm } from "./CustomerForm";
import "./Customers.css";

function fullName(c: Customer) {
  return [c.name, c.first_surname, c.second_surname].join(" ");
}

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

type Selection =
  | { action: "add"; customer?: undefined }
  | { action: "view" | "edit" | "toggle"; customer: Customer };

export default function Customers() {
  const [data, setData] = useState<Customer[]>();
  const [status, setStatus] = useState("active");
  const [selection, open] = useState<Selection>();
  const [error, setError] = useState("");
  function load() {
    api
      .list()
      .then((rows) => {
        setError("");
        setData(rows);
      })
      .catch((e) => {
        setData(undefined);
        setError(errorMessage(e));
      });
  }
  useEffect(load, []);
  const close = () => open(undefined);
  function complete() {
    close();
    load();
  }
  const customer = selection?.customer;
  const toggleLabel = customer?.active ? "Desactivar" : "Activar";
  return (
    <section className="card users-page customers-page">
      <div className="row">
        <div>
          <h1>Clientes</h1>
          <p>Datos de contacto y estado de los clientes</p>
        </div>
        <Button onClick={() => open({ action: "add" })}>
          <Plus size={20} />
          Agregar Cliente
        </Button>
      </div>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Button onClick={load}>Reintentar</Button>
        </>
      ) : !data ? (
        <p role="status">Cargando clientes…</p>
      ) : (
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
                key={action}
                title={label}
                aria-label={label + " " + fullName(c)}
                onClick={() => open({ action, customer: c })}
              >
                <Icon size={18} />
              </Button>
            ))
          }
        />
      )}
      {selection &&
        (selection.action === "toggle" && customer ? (
          <Modal title={toggleLabel + " cliente"} onClose={close}>
            <Form
              onCancel={close}
              buttonText={toggleLabel}
              onSave={async () => {
                await api.setActive(customer.id, !customer.active);
                complete();
              }}
            >
              <p>
                ¿Quieres {toggleLabel.toLowerCase()} a {fullName(customer)} (
                {formatIdentification(customer.identification)})?
              </p>
            </Form>
          </Modal>
        ) : (
          <Modal
            fullWidth
            title={
              selection.action === "view"
                ? "Detalle del cliente"
                : customer
                  ? "Editar cliente"
                  : "Agregar cliente"
            }
            onClose={close}
          >
            <CustomerForm
              customer={customer}
              readOnly={selection.action === "view"}
              close={close}
              onComplete={complete}
            />
          </Modal>
        ))}
    </section>
  );
}
