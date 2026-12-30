import { useState, useRef, useEffect } from "react";
import { api, type Usuario } from "./api";
import { separarNombre, useConsultaHacienda } from "../comun/hacienda";
import { Formulario, Nuevas, formato, nueva, type Accion } from "./Formularios";

const campos = {
  cedula: "Cédula",
  nombre: "Nombre",
  primero: "Primer Apellido",
  segundo: "Segundo Apellido",
  correo: "Correo",
  telefono: "Teléfono",
  usuario: "Nombre de Usuario",
} as const;

export function Ficha({
  cuenta,
  inicial = false,
  lectura = false,
  cerrar,
  fin,
}: {
  cuenta?: Usuario;
  inicial?: boolean;
  lectura?: boolean;
  cerrar?: () => void;
  fin: () => void;
}) {
  const raiz = inicial || cuenta?.id === 1;
  const [cedula, setCedula] = useState("");
  const nombre = useRef<HTMLInputElement>(null);
  const primero = useRef<HTMLInputElement>(null);
  const segundo = useRef<HTMLInputElement>(null);
  const consulta = useConsultaHacienda(cedula);
  const partes = consulta?.nombre ? separarNombre(consulta.nombre) : null;
  useEffect(() => {
    if (!consulta?.nombre) return;
    const datos = separarNombre(consulta.nombre);
    if (!datos) return;
    for (const [ref, valor] of [
      [nombre, datos.nombre],
      [primero, datos.primero],
      [segundo, datos.segundo],
    ] as const) {
      if (ref.current && !ref.current.value.trim()) ref.current.value = valor;
    }
  }, [consulta]);
  const guardar: Accion = async (f) => {
    const valor = (key: string) => String(f.get(key));
    const datos = {
      cedula: valor("cedula").replace(/-/g, ""),
      telefono: valor("telefono").replace(/-/g, ""),
      nombre: valor("nombre"),
      primero: valor("primero"),
      segundo: valor("segundo"),
      correo: valor("correo"),
      usuario: valor("usuario"),
      rol: raiz ? "Administrador" : valor("rol"),
      activo: raiz || valor("estado") === "1",
    };
    if (cuenta) await api.editar(cuenta.id, datos);
    else await api.crear(datos, nueva(f), inicial);
    fin();
  };
  return (
    <Formulario
      guardar={lectura ? undefined : guardar}
      cancelar={cerrar}
      boton={inicial ? "Crear administrador" : "Guardar"}
    >
      <div className="rejilla">
        {(Object.keys(campos) as (keyof typeof campos)[]).map((k) => {
          const numero = k === "cedula" || k === "telefono";
          const valor = cuenta?.[k] ?? "";
          return (
            <label key={k}>
              {campos[k]}
              <input
                name={k}
                ref={
                  k === "nombre"
                    ? nombre
                    : k === "primero"
                      ? primero
                      : k === "segundo"
                        ? segundo
                        : undefined
                }
                required
                readOnly={lectura || (k === "cedula" && !!cuenta)}
                defaultValue={numero ? formato(valor, k === "cedula") : valor}
                type={k === "correo" ? "email" : "text"}
                minLength={numero ? (k === "cedula" ? 11 : 9) : 3}
                maxLength={k === "correo" ? 100 : 50}
                inputMode={numero ? "numeric" : undefined}
                onChange={
                  numero
                    ? (e) => {
                        e.target.value = formato(e.target.value, k === "cedula");
                        if (k === "cedula") setCedula(e.target.value.replace(/\D/g, ""));
                      }
                    : undefined
                }
              />
            </label>
          );
        })}
        {consulta?.error && <p role="status">{consulta.error}</p>}
        {consulta?.nombre && !partes && (
          <p role="status">
            Hacienda devolvió «{consulta.nombre}». Completa los nombres y apellidos manualmente.
          </p>
        )}
        {!inicial && (
          <>
            <label>
              Rol
              <select
                disabled={lectura || raiz}
                name="rol"
                defaultValue={cuenta?.rol ?? "Vendedor"}
              >
                <option>Vendedor</option>
                <option>Administrador</option>
              </select>
            </label>
            <label>
              Estado
              <select
                disabled={lectura || raiz}
                name="estado"
                defaultValue={cuenta?.activo === false ? "0" : "1"}
              >
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </label>
          </>
        )}
        {!cuenta && <Nuevas />}
      </div>
    </Formulario>
  );
}
