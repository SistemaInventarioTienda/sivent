import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Lock, ShoppingBag, User as UserIcon } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@mui/material";
import { api, errorMessage, type User, type AppState } from "./api";
import { UserForm } from "./UserForm";

function PasswordField({
  name,
  text,
  current = false,
}: {
  name: string;
  text: string;
  current?: boolean;
}) {
  const [visible, show] = useState(false);
  return (
    <div className="field">
      <Lock size={20} />
      <input
        name={name}
        required
        minLength={current ? 1 : 6}
        placeholder={text}
        aria-label={text}
        autoComplete={current ? "current-password" : "new-password"}
        type={visible ? "text" : "password"}
      />
      <button
        type="button"
        className="icon"
        aria-label={(visible ? "Ocultar " : "Mostrar ") + text}
        onClick={() => show(!visible)}
      >
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
}

export type Action = (f: FormData) => Promise<void>;
export function Form({
  children,
  onSave,
  onCancel,
  buttonText = "Guardar",
}: {
  children: ReactNode;
  onSave?: Action;
  onCancel?: () => void;
  buttonText?: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!onSave || busy) return;
        setBusy(true);
        setError("");
        try {
          await onSave(new FormData(e.currentTarget));
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <footer>
        {onCancel && (
          <button disabled={busy} type="button" className="secondary" onClick={onCancel}>
            {onSave ? "Cancelar" : "Cerrar"}
          </button>
        )}
        {onSave && (
          <button disabled={busy} type="submit">
            {busy ? "Procesando…" : buttonText}
          </button>
        )}
      </footer>
    </form>
  );
}

export function Login({ onLogin }: { onLogin: (state: AppState) => void }) {
  return (
    <main className="center">
      <section className="card login-card">
        <ShoppingBag size={48} />
        <h1>Inicio de Sesión</h1>
        <Form
          buttonText="Iniciar Sesión"
          onSave={async (f) =>
            onLogin(
              await api.login(
                String(f.get("username")),
                String(f.get("password")),
                f.has("remember"),
              ),
            )
          }
        >
          <div className="field">
            <UserIcon size={20} />
            <input
              required
              name="username"
              autoComplete="username"
              aria-label="Usuario"
              placeholder="Usuario"
            />
          </div>
          <PasswordField name="password" text="Contraseña" current />
          <label className="remember">
            <input type="checkbox" name="remember" />
            Recordar sesión durante 30 días
          </label>
        </Form>
      </section>
    </main>
  );
}

export function newPassword(f: FormData) {
  if (f.get("password") !== f.get("confirm")) throw "Las contraseñas no coinciden.";
  return String(f.get("password"));
}
export function NewPasswords() {
  return (
    <>
      <PasswordField name="password" text="Contraseña nueva" />
      <PasswordField name="confirm" text="Confirmar contraseña" />
    </>
  );
}

export function ChangePassword({ close }: { close: () => void }) {
  return (
    <Dialog open onClose={close}>
      <DialogTitle>Cambiar contraseña</DialogTitle>
      <DialogContent>
        <Form
          onCancel={close}
          onSave={async (f) => {
            await api.change(String(f.get("current")), newPassword(f));
            close();
          }}
        >
          <PasswordField name="current" text="Contraseña actual" current />
          <NewPasswords />
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function formatIdentification(value: string, identification = true) {
  const n = value.replace(/\D/g, "").slice(0, identification ? 9 : 8);
  return identification
    ? n.replace(/^(\d)(\d{1,4})(\d*)$/, (_, a, b, c) => [a, b, c].filter(Boolean).join("-"))
    : n.replace(/^(\d{4})(\d+)$/, "$1-$2");
}

export type Operation = "add" | "view" | "edit" | "deactivate" | "permissions";
export const operationLabels: Record<Operation, string> = {
  add: "Agregar",
  view: "Ver",
  edit: "Editar",
  deactivate: "Desactivar",
  permissions: "Permisos",
};
export function Editor({
  action,
  u,
  modules,
  close,
  onComplete,
}: {
  action: Operation;
  u?: User;
  modules: string[];
  close: () => void;
  onComplete: () => void;
}) {
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={close}>
      <DialogTitle>
        {action === "permissions"
          ? "Seleccionar permisos de usuario"
          : operationLabels[action] + " Usuario"}
      </DialogTitle>
      <DialogContent>
        {u && action === "permissions" ? (
          <Form
            onCancel={close}
            onSave={async (f) => {
              await api.assign(u.id, f.getAll("module").map(String));
              onComplete();
            }}
          >
            <p>{u.username}</p>
            <div className="grid">
              {modules.map((m) => (
                <label key={m}>
                  <input
                    type="checkbox"
                    name="module"
                    value={m}
                    defaultChecked={u.permissions.includes(m)}
                  />
                  {m}
                </label>
              ))}
            </div>
          </Form>
        ) : u && action === "deactivate" ? (
          <Form
            onCancel={close}
            buttonText="Desactivar"
            onSave={async () => {
              await api.edit(u.id, { ...u, active: false });
              onComplete();
            }}
          >
            ¿Deseas desactivar a {u.username}?
          </Form>
        ) : (
          <UserForm
            account={u}
            readOnly={action === "view"}
            close={close}
            onComplete={onComplete}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
