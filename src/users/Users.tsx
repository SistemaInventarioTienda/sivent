import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  ShieldCheck,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, errorMessage, type User } from "./api";
import { Editor, formatIdentification, operationLabels, type Operation } from "./Forms";

const columns = {
  identification: "Cédula",
  name: "Nombre",
  first_surname: "Primer Apellido",
  second_surname: "Segundo Apellido",
  username: "Usuario",
  active: "Estado",
};
type Column = keyof typeof columns;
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
  const [data, setData] = useState<User[]>([]);
  const [editor, open] = useState<Selection>();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(5);
  const [page, goTo] = useState(1);
  const [sort, setSort] = useState<{ field: Column; direction: number }>();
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
  const term = search.trim().toLowerCase();
  const rows = data.filter((u) =>
    [
      u.username,
      u.identification,
      formatIdentification(u.identification),
      u.email,
      u.phone,
      [u.name, u.first_surname, u.second_surname].join(" "),
    ].some((v) => v.toLowerCase().includes(term)),
  );
  if (sort)
    rows.sort(
      (a, b) => String(a[sort.field]).localeCompare(String(b[sort.field]), "es") * sort.direction,
    );
  const total = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(total, page);
  return (
    <section className="card users-page">
      <div className="row">
        <div>
          <h1>Usuarios</h1>
          <p>Gestión de usuarios del sistema</p>
        </div>
        <button onClick={() => open({ action: "add" })}>
          <Plus size={20} />
          Agregar Usuario
        </button>
      </div>
      <div className="row">
        <div className="field">
          <Search size={18} />
          <input
            type="search"
            placeholder="Buscar usuario..."
            aria-label="Buscar usuario"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              goTo(1);
            }}
          />
        </div>
        <label>
          Mostrar{" "}
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              goTo(1);
            }}
          >
            {[5, 10, 15].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>{" "}
          por página
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {(Object.keys(columns) as Column[]).map((c) => (
                <th
                  key={c}
                  aria-sort={
                    sort?.field === c ? (sort.direction === 1 ? "ascending" : "descending") : "none"
                  }
                >
                  <button
                    className="icon"
                    onClick={() =>
                      setSort({ field: c, direction: sort?.field === c ? -sort.direction : 1 })
                    }
                  >
                    {columns[c]}
                    <ArrowUpDown size={14} />
                  </button>
                </th>
              ))}
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice((current - 1) * pageSize, current * pageSize).map((u) => (
              <tr key={u.id}>
                <td>{formatIdentification(u.identification)}</td>
                <td>{u.name}</td>
                <td>{u.first_surname}</td>
                <td>{u.second_surname}</td>
                <td>{u.username}</td>
                <td>
                  <span className={u.active ? "active" : "inactive"}>
                    {u.active ? "ACTIVO" : "INACTIVO"}
                  </span>
                </td>
                <td>
                  <div className="actions">
                    {(
                      [
                        ["view", Eye, true],
                        ["edit", Pencil, u.id !== 1 || account.id === 1],
                        ["permissions", ShieldCheck, u.id !== 1 && u.id !== account.id],
                        ["deactivate", Trash2, u.active && u.id !== 1 && u.id !== account.id],
                      ] as const
                    ).map(
                      ([action, Icon, visible]) =>
                        visible && (
                          <button
                            className="icon"
                            key={action}
                            title={operationLabels[action]}
                            aria-label={operationLabels[action] + " " + u.username}
                            onClick={() => open({ action, u })}
                          >
                            <Icon size={18} />
                          </button>
                        ),
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && !error && <p>No se encontraron usuarios.</p>}
      <footer>
        <button aria-label="Anterior" disabled={current === 1} onClick={() => goTo(current - 1)}>
          <ChevronLeft size={16} />
        </button>
        {current} / {total}
        <button
          aria-label="Siguiente"
          disabled={current === total}
          onClick={() => goTo(current + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </footer>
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
