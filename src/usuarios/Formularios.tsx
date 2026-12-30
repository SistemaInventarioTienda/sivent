import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Lock, ShoppingBag, User } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { api, mensaje, type Usuario, type Estado } from "./api";

function Clave({
  nombre,
  texto,
  actual = false,
}: {
  nombre: string;
  texto: string;
  actual?: boolean;
}) {
  const [visible, mostrar] = useState(false);
  return (
    <div className="campo">
      <Lock size={20} />
      <input
        name={nombre}
        required
        minLength={actual ? 1 : 6}
        placeholder={texto}
        aria-label={texto}
        autoComplete={actual ? "current-password" : "new-password"}
        type={visible ? "text" : "password"}
      />
      <button
        type="button"
        className="icono"
        aria-label={(visible ? "Ocultar " : "Mostrar ") + texto}
        onClick={() => mostrar(!visible)}
      >
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
}

type Accion = (f: FormData) => Promise<void>;
function Formulario({
  children,
  guardar,
  cancelar,
  boton = "Guardar",
}: {
  children: ReactNode;
  guardar?: Accion;
  cancelar?: () => void;
  boton?: string;
}) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!guardar || ocupado) return;
        setOcupado(true);
        setError("");
        try {
          await guardar(new FormData(e.currentTarget));
        } catch (err) {
          setError(mensaje(err));
        } finally {
          setOcupado(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <footer>
        {cancelar && (
          <button disabled={ocupado} type="button" className="secundario" onClick={cancelar}>
            {guardar ? "Cancelar" : "Cerrar"}
          </button>
        )}
        {guardar && (
          <button disabled={ocupado} type="submit">
            {ocupado ? "Procesando…" : boton}
          </button>
        )}
      </footer>
    </form>
  );
}

export function Login({ entrar }: { entrar: (estado: Estado) => void }) {
  return (
    <main className="centro">
      <section className="tarjeta acceso">
        <ShoppingBag size={48} />
        <h1>Inicio de Sesión</h1>
        <Formulario
          boton="Iniciar Sesión"
          guardar={async (f) =>
            entrar(
              await api.login(String(f.get("usuario")), String(f.get("clave")), f.has("recordar")),
            )
          }
        >
          <div className="campo">
            <User size={20} />
            <input
              required
              name="usuario"
              autoComplete="username"
              aria-label="Usuario"
              placeholder="Usuario"
            />
          </div>
          <Clave nombre="clave" texto="Contraseña" actual />
          <label className="recordar">
            <input type="checkbox" name="recordar" />
            Recordar sesión durante 30 días
          </label>
        </Formulario>
      </section>
    </main>
  );
}

function nueva(f: FormData) {
  if (f.get("clave") !== f.get("confirmar")) throw "Las contraseñas no coinciden.";
  return String(f.get("clave"));
}
function Nuevas() {
  return (
    <>
      <Clave nombre="clave" texto="Contraseña nueva" />
      <Clave nombre="confirmar" texto="Confirmar contraseña" />
    </>
  );
}

export function CambiarClave({ cerrar }: { cerrar: () => void }) {
  return (
    <Dialog open onClose={cerrar}>
      <DialogTitle>Cambiar contraseña</DialogTitle>
      <DialogContent>
        <Formulario
          cancelar={cerrar}
          guardar={async (f) => {
            await api.cambiar(String(f.get("actual")), nueva(f));
            cerrar();
          }}
        >
          <Clave nombre="actual" texto="Contraseña actual" actual />
          <Nuevas />
        </Formulario>
      </DialogContent>
    </Dialog>
  );
}

export function formato(valor: string, cedula = true) {
  const n = valor.replace(/\D/g, "").slice(0, cedula ? 9 : 8);
  return cedula
    ? n.replace(/^(\d)(\d{1,4})(\d*)$/, (_, a, b, c) => [a, b, c].filter(Boolean).join("-"))
    : n.replace(/^(\d{4})(\d+)$/, "$1-$2");
}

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
                      }
                    : undefined
                }
              />
            </label>
          );
        })}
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

export type Operacion = "Agregar" | "Ver" | "Editar" | "Desactivar" | "Permisos";
export function Editor({
  accion,
  u,
  modulos,
  cerrar,
  fin,
}: {
  accion: Operacion;
  u?: Usuario;
  modulos: string[];
  cerrar: () => void;
  fin: () => void;
}) {
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={cerrar}>
      <DialogTitle>
        {accion === "Permisos" ? "Seleccionar permisos de usuario" : accion + " Usuario"}
      </DialogTitle>
      <DialogContent>
        {u && accion === "Permisos" ? (
          <Formulario
            cancelar={cerrar}
            guardar={async (f) => {
              await api.asignar(u.id, f.getAll("modulo").map(String));
              fin();
            }}
          >
            <p>{u.usuario}</p>
            <div className="rejilla">
              {modulos.map((m) => (
                <label key={m}>
                  <input
                    type="checkbox"
                    name="modulo"
                    value={m}
                    defaultChecked={u.permisos.includes(m)}
                  />
                  {m}
                </label>
              ))}
            </div>
          </Formulario>
        ) : u && accion === "Desactivar" ? (
          <Formulario
            cancelar={cerrar}
            boton="Desactivar"
            guardar={async () => {
              await api.editar(u.id, { ...u, activo: false });
              fin();
            }}
          >
            ¿Deseas desactivar a {u.usuario}?
          </Formulario>
        ) : (
          <Ficha cuenta={u} lectura={accion === "Ver"} cerrar={cerrar} fin={fin} />
        )}
      </DialogContent>
    </Dialog>
  );
}
