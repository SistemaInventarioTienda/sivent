import { useState, useEffect, useCallback } from "react";
import {
  House,
  Users as UsersIcon,
  LogOut,
  ShoppingBag,
  Menu,
  UserCircle,
  KeyRound,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { api, errorMessage, type AppState } from "./users/api";
import { Login, ChangePassword, formatIdentification } from "./users/Forms";
import { UserForm } from "./users/UserForm";
import Users from "./users/Users";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./App.css";
import "./users/Users.css";

export default function App() {
  const [state, setState] = useState<AppState>();
  const [error, setError] = useState("");
  const [list, show] = useState(false);
  const [profile, open] = useState<"profile" | "password" | null>(null);
  const [compact, toggleCompact] = useState(window.innerWidth < 1000);
  const refresh = useCallback(() => {
    return api
      .state()
      .then(setState)
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const u = state?.account;
  const identifier = u?.id;
  useEffect(() => {
    if (!identifier) return;
    const timer = setInterval(() => void refresh(), 60000);
    return () => clearInterval(timer);
  }, [identifier, refresh]);
  if (error)
    return (
      <main className="center">
        <p role="alert">{error}</p>
        <button
          onClick={() => {
            setError("");
            void refresh();
          }}
        >
          Reintentar
        </button>
      </main>
    );
  if (!state) return <main className="center">Cargando…</main>;
  if (state.initial)
    return (
      <main className="center">
        <section className="card registration">
          <h1>Crear primer administrador</h1>
          <UserForm initial onComplete={refresh} />
        </section>
      </main>
    );
  if (!u)
    return (
      <Login
        onLogin={(s) => {
          show(false);
          open(null);
          setState(s);
        }}
      />
    );
  const authorized = u.permissions.includes("Usuarios");
  return (
    <div className={compact ? "application compact" : "application"}>
      <aside>
        <strong>
          <ShoppingBag />
          <span>SIVENT</span>
        </strong>
        <button aria-label="Inicio" title="Inicio" aria-current={!list} onClick={() => show(false)}>
          <House />
          <span>Inicio</span>
        </button>
        {authorized && (
          <button
            aria-label="Usuarios"
            title="Usuarios"
            aria-current={list}
            onClick={() => show(true)}
          >
            <UsersIcon />
            <span>Usuarios</span>
          </button>
        )}
        <button
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={async () => {
            try {
              await api.logout();
              setState({ account: null, initial: false, modules: [] });
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        >
          <LogOut />
          <span>Cerrar sesión</span>
        </button>
      </aside>
      <div className="main-content">
        <header>
          <button aria-label="Alternar menú" onClick={() => toggleCompact(!compact)}>
            <Menu />
          </button>
          <button className="icon" onClick={() => open("profile")}>
            <UserCircle />
            {u.username}
          </button>
        </header>
        <main>
          {list && authorized && <Users account={u} modules={state.modules} refresh={refresh} />}
        </main>
      </div>
      {profile === "profile" && (
        <Dialog open onClose={() => open(null)}>
          <DialogTitle>Mi perfil</DialogTitle>
          <DialogContent>
            <h3>
              {u.name} {u.first_surname} {u.second_surname}
            </h3>
            <p>
              {u.role} · {formatIdentification(u.identification)}
            </p>
            <p>
              {u.email} · {formatIdentification(u.phone, false)}
            </p>
            <button onClick={() => open("password")}>
              <KeyRound />
              Cambiar contraseña
            </button>
          </DialogContent>
        </Dialog>
      )}
      {profile === "password" && <ChangePassword close={() => open(null)} />}
    </div>
  );
}
