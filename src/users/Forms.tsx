import { ShoppingBag, User as UserIcon } from "lucide-react";
import { Checkbox, IconField, PasswordField } from "../components/Fields/Fields";
import { Form } from "../components/Form/Form";
import { Modal } from "../components/Modal/Modal";
import { api, type User, type AppState } from "./api";
import { UserForm } from "./UserForm";
import { NewPasswords, newPassword } from "./Passwords";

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
          <IconField
            icon={<UserIcon size={20} />}
            required
            name="username"
            autoComplete="username"
            label="Usuario"
          />
          <PasswordField name="password" text="Contraseña" current />
          <Checkbox
            labelClassName="remember"
            name="remember"
            label="Recordar sesión durante 30 días"
          />
        </Form>
      </section>
    </main>
  );
}

export function ChangePassword({ close }: { close: () => void }) {
  return (
    <Modal onClose={close} title="Cambiar contraseña">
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
    </Modal>
  );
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
    <Modal
      fullWidth
      onClose={close}
      title={
        action === "permissions"
          ? "Seleccionar permisos de usuario"
          : operationLabels[action] + " Usuario"
      }
    >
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
              <Checkbox
                key={m}
                label={m}
                name="module"
                value={m}
                defaultChecked={u.permissions.includes(m)}
              />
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
        <UserForm account={u} readOnly={action === "view"} close={close} onComplete={onComplete} />
      )}
    </Modal>
  );
}
