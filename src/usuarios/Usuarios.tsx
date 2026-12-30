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
import { api, mensaje, type Usuario } from "./api";
import { Editor, formato, type Operacion } from "./Formularios";

const columnas = {
  cedula: "Cédula",
  nombre: "Nombre",
  primero: "Primer Apellido",
  segundo: "Segundo Apellido",
  usuario: "Usuario",
  activo: "Estado",
};
type Columna = keyof typeof columnas;
type Seleccion = { accion: Operacion; u?: Usuario };

export default function Usuarios({
  cuenta,
  modulos,
  actualizar,
}: {
  cuenta: Usuario;
  modulos: string[];
  actualizar: () => void;
}) {
  const [datos, setDatos] = useState<Usuario[]>([]);
  const [editor, abrir] = useState<Seleccion>();
  const [error, setError] = useState("");
  const [buscar, setBuscar] = useState("");
  const [cantidad, limite] = useState(5);
  const [pagina, ir] = useState(1);
  const [orden, ordenar] = useState<{ campo: Columna; direccion: number }>();
  function cargar() {
    api
      .listar()
      .then((lista) => {
        setDatos(lista);
        setError("");
      })
      .catch((e) => {
        setError(mensaje(e));
        setDatos([]);
      });
  }
  useEffect(cargar, []);
  const termino = buscar.trim().toLowerCase();
  const filas = datos.filter((u) =>
    [
      u.usuario,
      u.cedula,
      formato(u.cedula),
      u.correo,
      u.telefono,
      [u.nombre, u.primero, u.segundo].join(" "),
    ].some((v) => v.toLowerCase().includes(termino)),
  );
  if (orden)
    filas.sort(
      (a, b) =>
        String(a[orden.campo]).localeCompare(String(b[orden.campo]), "es") * orden.direccion,
    );
  const total = Math.max(1, Math.ceil(filas.length / cantidad));
  const actual = Math.min(total, pagina);
  return (
    <section className="tarjeta usuarios">
      <div className="fila">
        <div>
          <h1>Usuarios</h1>
          <p>Gestión de usuarios del sistema</p>
        </div>
        <button onClick={() => abrir({ accion: "Agregar" })}>
          <Plus size={20} />
          Agregar Usuario
        </button>
      </div>
      <div className="fila">
        <div className="campo">
          <Search size={18} />
          <input
            type="search"
            placeholder="Buscar usuario..."
            aria-label="Buscar usuario"
            value={buscar}
            onChange={(e) => {
              setBuscar(e.target.value);
              ir(1);
            }}
          />
        </div>
        <label>
          Mostrar{" "}
          <select
            value={cantidad}
            onChange={(e) => {
              limite(Number(e.target.value));
              ir(1);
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
      <div className="tabla">
        <table>
          <thead>
            <tr>
              {(Object.keys(columnas) as Columna[]).map((c) => (
                <th
                  key={c}
                  aria-sort={
                    orden?.campo === c
                      ? orden.direccion === 1
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    className="icono"
                    onClick={() =>
                      ordenar({ campo: c, direccion: orden?.campo === c ? -orden.direccion : 1 })
                    }
                  >
                    {columnas[c]}
                    <ArrowUpDown size={14} />
                  </button>
                </th>
              ))}
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filas.slice((actual - 1) * cantidad, actual * cantidad).map((u) => (
              <tr key={u.id}>
                <td>{formato(u.cedula)}</td>
                <td>{u.nombre}</td>
                <td>{u.primero}</td>
                <td>{u.segundo}</td>
                <td>{u.usuario}</td>
                <td>
                  <span className={u.activo ? "activo" : "inactivo"}>
                    {u.activo ? "ACTIVO" : "INACTIVO"}
                  </span>
                </td>
                <td>
                  <div className="acciones">
                    {(
                      [
                        ["Ver", Eye, true],
                        ["Editar", Pencil, u.id !== 1 || cuenta.id === 1],
                        ["Permisos", ShieldCheck, u.id !== 1 && u.id !== cuenta.id],
                        ["Desactivar", Trash2, u.activo && u.id !== 1 && u.id !== cuenta.id],
                      ] as const
                    ).map(
                      ([accion, Icono, visible]) =>
                        visible && (
                          <button
                            className="icono"
                            key={accion}
                            title={accion}
                            aria-label={accion + " " + u.usuario}
                            onClick={() => abrir({ accion, u })}
                          >
                            <Icono size={18} />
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
      {!filas.length && !error && <p>No se encontraron usuarios.</p>}
      <footer>
        <button aria-label="Anterior" disabled={actual === 1} onClick={() => ir(actual - 1)}>
          <ChevronLeft size={16} />
        </button>
        {actual} / {total}
        <button aria-label="Siguiente" disabled={actual === total} onClick={() => ir(actual + 1)}>
          <ChevronRight size={16} />
        </button>
      </footer>
      {editor && (
        <Editor
          {...editor}
          modulos={modulos}
          cerrar={() => abrir(undefined)}
          fin={() => {
            abrir(undefined);
            cargar();
            actualizar();
          }}
        />
      )}
    </section>
  );
}
