import { useState, useEffect, useCallback } from "react";
import { House, Users, LogOut, ShoppingBag, Menu, UserCircle, KeyRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { api, mensaje, type Estado } from "./usuarios/api";
import { Login, CambiarClave, formato } from "./usuarios/Formularios";
import { Ficha } from "./usuarios/Ficha";
import Usuarios from "./usuarios/Usuarios";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./App.css";

export default function App() {
  const [estado, setEstado] = useState<Estado>();
  const [error, setError] = useState("");
  const [lista, mostrar] = useState(false);
  const [perfil, abrir] = useState<"perfil" | "clave" | null>(null);
  const [compacto, contraer] = useState(window.innerWidth < 1000);
  const actualizar = useCallback(() => {
    return api
      .estado()
      .then(setEstado)
      .catch((e) => setError(mensaje(e)));
  }, []);
  useEffect(() => {
    void actualizar();
  }, [actualizar]);
  const u = estado?.cuenta;
  const identificador = u?.id;
  useEffect(() => {
    if (!identificador) return;
    const timer = setInterval(() => void actualizar(), 60000);
    return () => clearInterval(timer);
  }, [identificador, actualizar]);
  if (error)
    return (
      <main className="centro">
        <p role="alert">{error}</p>
        <button
          onClick={() => {
            setError("");
            void actualizar();
          }}
        >
          Reintentar
        </button>
      </main>
    );
  if (!estado) return <main className="centro">Cargando…</main>;
  if (estado.inicial)
    return (
      <main className="centro">
        <section className="tarjeta registro">
          <h1>Crear primer administrador</h1>
          <Ficha inicial fin={actualizar} />
        </section>
      </main>
    );
  if (!u)
    return (
      <Login
        entrar={(s) => {
          mostrar(false);
          abrir(null);
          setEstado(s);
        }}
      />
    );
  const autorizado = u.permisos.includes("Usuarios");
  return (
    <div className={compacto ? "aplicacion compacta" : "aplicacion"}>
      <aside>
        <strong>
          <ShoppingBag />
          <span>SIVENT</span>
        </strong>
        <button
          aria-label="Inicio"
          title="Inicio"
          aria-current={!lista}
          onClick={() => mostrar(false)}
        >
          <House />
          <span>Inicio</span>
        </button>
        {autorizado && (
          <button
            aria-label="Usuarios"
            title="Usuarios"
            aria-current={lista}
            onClick={() => mostrar(true)}
          >
            <Users />
            <span>Usuarios</span>
          </button>
        )}
        <button
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={async () => {
            try {
              await api.salir();
              setEstado({ cuenta: null, inicial: false, modulos: [] });
            } catch (e) {
              setError(mensaje(e));
            }
          }}
        >
          <LogOut />
          <span>Cerrar sesión</span>
        </button>
      </aside>
      <div className="principal">
        <header>
          <button aria-label="Alternar menú" onClick={() => contraer(!compacto)}>
            <Menu />
          </button>
          <button className="icono" onClick={() => abrir("perfil")}>
            <UserCircle />
            {u.usuario}
          </button>
        </header>
        <main>
          {lista && autorizado && (
            <Usuarios cuenta={u} modulos={estado.modulos} actualizar={actualizar} />
          )}
        </main>
      </div>
      {perfil === "perfil" && (
        <Dialog open onClose={() => abrir(null)}>
          <DialogTitle>Mi perfil</DialogTitle>
          <DialogContent>
            <h3>
              {u.nombre} {u.primero} {u.segundo}
            </h3>
            <p>
              {u.rol} · {formato(u.cedula)}
            </p>
            <p>
              {u.correo} · {formato(u.telefono, false)}
            </p>
            <button onClick={() => abrir("clave")}>
              <KeyRound />
              Cambiar contraseña
            </button>
          </DialogContent>
        </Dialog>
      )}
      {perfil === "clave" && <CambiarClave cerrar={() => abrir(null)} />}
    </div>
  );
}
