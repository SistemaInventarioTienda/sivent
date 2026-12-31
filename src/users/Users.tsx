import { useEffect, useState } from "react";
import { Plus, Eye, Pencil, Ban, ShieldCheck } from "lucide-react";
import { Button } from "../components/Button/Button";
import { DataTable, type Column } from "../components/DataTable/DataTable";
import { StatusFilter, matchesStatus, type StatusFilterValue } from "../components/StatusFilter";
import { errorMessage } from "../common/errorMessage";
import { api, type User } from "./api";
import { Editor, operationLabels, type Operation } from "./Forms";
import { formatIdentification } from "./formatIdentification";

const columns: Column<User>[] = [
  {
    field: "identification",
    label: "Cédula",
    render: (u) => formatIdentification(u.identification),
  },
  { field: "name", label: "Nombre" },
  { field: "first_surname", label: "Primer Apellido" },
  { field: "second_surname", label: "Segundo Apellido" },
  { field: "username", label: "Usuario" },
  {
    field: "active",
    label: "Estado",
    render: (u) => (
      <span className={u.active ? "active" : "inactive"}>{u.active ? "ACTIVO" : "INACTIVO"}</span>
    ),
  },
];

function matchesUser(u: User, term: string) {
  return [
    u.username,
    u.identification,
    formatIdentification(u.identification),
    u.email,
    u.phone,
    [u.name, u.first_surname, u.second_surname].join(" "),
  ].some((v) => v.toLowerCase().includes(term));
}

type Selection = { action: Operation; u?: User };

export default function Users({
  account,
  modules,
  refresh,
}: {
  account: User;
  modules: string[];
  refresh: () => void;
}) {
  const [status, setStatus] = useState<StatusFilterValue>("active");
  const [data, setData] = useState<User[]>([]);
  const [editor, open] = useState<Selection>();
  const [error, setError] = useState("");
  function load() {
    api
      .list()
      .then((list) => {
        setData(list);
        setError("");
      })
      .catch((e) => {
        setError(errorMessage(e));
        setData([]);
      });
  }
  useEffect(load, []);
  return (
    <section className="card users-page">
      <div className="row">
        <div>
          <h1>Usuarios</h1>
          <p>Gestión de usuarios del sistema</p>
        </div>
        <Button onClick={() => open({ action: "add" })}>
          <Plus size={20} />
          Agregar Usuario
        </Button>
      </div>

      <DataTable
        data={data.filter((user) => matchesStatus(user.active, status))}
        renderFilter={(reset) => (
          <StatusFilter
            value={status}
            onChange={(value) => {
              setStatus(value);
              reset();
            }}
          />
        )}
        columns={columns}
        rowKey={(u) => u.id}
        searchLabel="Buscar usuario"
        matches={matchesUser}
        emptyMessage="No se encontraron usuarios."
        error={error}
        renderActions={(u) =>
          (
            [
              ["view", Eye, true],
              ["edit", Pencil, u.id !== 1 || account.id === 1],
              ["permissions", ShieldCheck, u.id !== 1 && u.id !== account.id],
              ["deactivate", Ban, u.active && u.id !== 1 && u.id !== account.id],
            ] as const
          ).map(
            ([action, Icon, visible]) =>
              visible && (
                <Button
                  variant="icon"
                  className={`table-action table-action--${action}`}
                  key={action}
                  title={operationLabels[action]}
                  aria-label={operationLabels[action] + " " + u.username}
                  onClick={() => open({ action, u })}
                >
                  <Icon size={17} aria-hidden="true" />
                </Button>
              ),
          )
        }
      />
      {editor && (
        <Editor
          {...editor}
          modules={modules}
          close={() => open(undefined)}
          onComplete={() => {
            open(undefined);
            load();
            refresh();
          }}
        />
      )}
    </section>
  );
}
