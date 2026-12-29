import { useState, useRef, useEffect } from "react";
import { api, type User } from "./api";
import { splitName, useHaciendaLookup } from "../common/hacienda";
import { Form, NewPasswords, formatIdentification, newPassword, type Action } from "./Forms";

const fields = {
  identification: "Cédula",
  name: "Nombre",
  first_surname: "Primer Apellido",
  second_surname: "Segundo Apellido",
  email: "Correo",
  phone: "Teléfono",
  username: "Nombre de Usuario",
} as const;

export function UserForm({
  account,
  initial = false,
  readOnly = false,
  close,
  onComplete,
}: {
  account?: User;
  initial?: boolean;
  readOnly?: boolean;
  close?: () => void;
  onComplete: () => void;
}) {
  const root = initial || account?.id === 1;
  const [identification, setIdentification] = useState("");
  const name = useRef<HTMLInputElement>(null);
  const first_surname = useRef<HTMLInputElement>(null);
  const second_surname = useRef<HTMLInputElement>(null);
  const lookup = useHaciendaLookup(identification);
  const parts = lookup?.name ? splitName(lookup.name) : null;
  useEffect(() => {
    if (!lookup?.name) return;
    const data = splitName(lookup.name);
    if (!data) return;
    for (const [ref, value] of [
      [name, data.name],
      [first_surname, data.first_surname],
      [second_surname, data.second_surname],
    ] as const) {
      if (ref.current && !ref.current.value.trim()) ref.current.value = value;
    }
  }, [lookup]);
  const onSave: Action = async (f) => {
    const value = (key: string) => String(f.get(key));
    const data = {
      identification: value("identification").replace(/-/g, ""),
      phone: value("phone").replace(/-/g, ""),
      name: value("name"),
      first_surname: value("first_surname"),
      second_surname: value("second_surname"),
      email: value("email"),
      username: value("username"),
      role: root ? "Administrador" : value("role"),
      active: root || value("state") === "1",
    };
    if (account) await api.edit(account.id, data);
    else await api.create(data, newPassword(f), initial);
    onComplete();
  };
  return (
    <Form
      onSave={readOnly ? undefined : onSave}
      onCancel={close}
      buttonText={initial ? "Crear administrador" : "Guardar"}
    >
      <div className="grid">
        {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => {
          const numeric = k === "identification" || k === "phone";
          const value = account?.[k] ?? "";
          return (
            <label key={k}>
              {fields[k]}
              <input
                name={k}
                ref={
                  k === "name"
                    ? name
                    : k === "first_surname"
                      ? first_surname
                      : k === "second_surname"
                        ? second_surname
                        : undefined
                }
                required
                readOnly={readOnly || (k === "identification" && !!account)}
                defaultValue={numeric ? formatIdentification(value, k === "identification") : value}
                type={k === "email" ? "email" : "text"}
                minLength={numeric ? (k === "identification" ? 11 : 9) : 3}
                maxLength={k === "email" ? 100 : 50}
                inputMode={numeric ? "numeric" : undefined}
                onChange={
                  numeric
                    ? (e) => {
                        e.target.value = formatIdentification(
                          e.target.value,
                          k === "identification",
                        );
                        if (k === "identification")
                          setIdentification(e.target.value.replace(/\D/g, ""));
                      }
                    : undefined
                }
              />
            </label>
          );
        })}
        {lookup?.error && <p role="status">{lookup.error}</p>}
        {lookup?.name && !parts && (
          <p role="status">
            Hacienda devolvió «{lookup.name}». Completa los nombres y apellidos manualmente.
          </p>
        )}
        {!initial && (
          <>
            <label>
              Rol
              <select
                disabled={readOnly || root}
                name="role"
                defaultValue={account?.role ?? "Vendedor"}
              >
                <option>Vendedor</option>
                <option>Administrador</option>
              </select>
            </label>
            <label>
              Estado
              <select
                disabled={readOnly || root}
                name="state"
                defaultValue={account?.active === false ? "0" : "1"}
              >
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </label>
          </>
        )}
        {!account && <NewPasswords />}
      </div>
    </Form>
  );
}
