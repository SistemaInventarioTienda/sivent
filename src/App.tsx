import { useState, useEffect, useCallback } from "react";
import {
  House,
  Contact,
  Users as UsersIcon,
  LogOut,
  ShoppingBag,
  Menu,
  UserCircle,
  KeyRound,
} from "lucide-react";
import { Modal } from "./components/Modal";
import { Button } from "./components/Button";
import { errorMessage } from "./common/errorMessage";
import { formatIdentification } from "./users/formatIdentification";
import { api, type AppState } from "./users/api";
import { Login, ChangePassword } from "./users/Forms";
import { UserForm } from "./users/UserForm";
import Customers from "./customers/Customers";
import Users from "./users/Users";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./App.css";
import "./users/Users.css";

export default function App() {
  const [state, setState] = useState<AppState>();
  const [error, setError] = useState("");
  const [page, show] = useState<"home" | "users" | "customers">("home");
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
        <Button
          onClick={() => {
            setError("");
            void refresh();
          }}
        >
          Reintentar
        </Button>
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
          show("home");
          open(null);
          setState(s);
        }}
      />
    );
  const canManageCustomers = u.permissions.includes("Clientes");
  const authorized = u.permissions.includes("Usuarios");
  return (
    <div className={compact ? "application compact" : "application"}>
      <aside>
        <strong>
          <ShoppingBag />
          <span>SIVENT</span>
        </strong>
        <Button
          aria-label="Inicio"
          title="Inicio"
          aria-current={page === "home"}
          onClick={() => show("home")}
        >
          <House />
          <span>Inicio</span>
        </Button>
        {authorized && (
          <Button
            aria-label="Usuarios"
            title="Usuarios"
            aria-current={page === "users"}
            onClick={() => show("users")}
          >
            <UsersIcon />
            <span>Usuarios</span>
          </Button>
        )}
        {canManageCustomers && (
          <Button
            aria-label="Clientes"
            title="Clientes"
            aria-current={page === "customers"}
            onClick={() => show("customers")}
          >
            <Contact />
            <span>Clientes</span>
          </Button>
        )}
        <Button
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
        </Button>
      </aside>
      <div className="main-content">
        <header>
          <Button aria-label="Alternar menú" onClick={() => toggleCompact(!compact)}>
            <Menu />
          </Button>
          <Button variant="icon" onClick={() => open("profile")}>
            <UserCircle />
            {u.username}
          </Button>
        </header>
        <main>
          {page === "customers" && canManageCustomers && <Customers />}
          {page === "users" && authorized && (
            <Users account={u} modules={state.modules} refresh={refresh} />
          )}
        </main>
      </div>
      {profile === "profile" && (
        <Modal onClose={() => open(null)} title="Mi perfil">
          <h3>
            {u.name} {u.first_surname} {u.second_surname}
          </h3>
          <p>
            {u.role} · {formatIdentification(u.identification)}
          </p>
          <p>
            {u.email} · {formatIdentification(u.phone, false)}
          </p>
          <Button onClick={() => open("password")}>
            <KeyRound />
            Cambiar contraseña
          </Button>
        </Modal>
      )}
      {profile === "password" && <ChangePassword close={() => open(null)} />}
    </div>
  );
}
