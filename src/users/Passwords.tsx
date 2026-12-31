import { PasswordField } from "../components/Fields/Fields";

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
