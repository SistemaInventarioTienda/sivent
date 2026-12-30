import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "../components/Button";
import { Form, type Action } from "../components/Form";
import { TextField } from "../components/Fields";
import { splitName, useHaciendaLookup } from "../common/hacienda";
import { formatIdentification } from "../users/formatIdentification";
import { api, type Customer } from "./api";

const fields = [
  ["name", "Nombre"],
  ["first_surname", "Primer Apellido"],
  ["second_surname", "Segundo Apellido"],
] as const;

function displayNumber(value: string, identification = true) {
  const valid = identification ? /^\d{0,9}$/ : /^\d{0,8}$/;
  return valid.test(value) ? formatIdentification(value, identification) : value;
}

export function CustomerForm({
  customer,
  readOnly,
  close,
  onComplete,
}: {
  customer?: Customer;
  readOnly: boolean;
  close: () => void;
  onComplete: () => void;
}) {
  const [identification, setIdentification] = useState(customer?.identification ?? "");
  const [names, setNames] = useState<Partial<Record<(typeof fields)[number][0], string>>>({});
  const lookup = useHaciendaLookup(customer ? "" : identification);
  const suggested = lookup?.name ? splitName(lookup.name) : null;
  const [phones, setPhones] = useState(() =>
    (customer?.phones ?? [""]).map((value, id) => ({ id, value })),
  );
  const nextId = useRef(phones.length);
  const save: Action = async (form) => {
    const value = (field: string) => String(form.get(field)).trim();
    const data = {
      identification,
      name: value("name"),
      first_surname: value("first_surname"),
      second_surname: value("second_surname"),
      address: value("address"),
      phones: phones.map((p) => p.value),
    };
    if (customer) await api.edit(customer.id, data);
    else await api.create(data);
    onComplete();
  };
  return (
    <Form noValidate onSave={readOnly ? undefined : save} onCancel={close}>
      <div className="grid">
        <TextField
          label="Cédula"
          inputMode="numeric"
          required
          readOnly={!!customer}
          placeholder="0-0000-0000"
          value={displayNumber(identification)}
          onChange={(e) => setIdentification(e.target.value.replace(/-/g, ""))}
        />
        {fields.map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            name={key}
            required
            readOnly={readOnly}
            maxLength={50}
            value={names[key] ?? customer?.[key] ?? suggested?.[key] ?? ""}
            onChange={(e) => setNames({ ...names, [key]: e.target.value })}
          />
        ))}
        {lookup?.error && (
          <p className="customer-wide" role="status">
            {lookup.error}
          </p>
        )}
        {lookup?.name && !suggested && (
          <p className="customer-wide" role="status">
            Hacienda devolvió «{lookup.name}». Completa el nombre y los apellidos manualmente.
          </p>
        )}
        <label className="customer-wide">
          Dirección
          <textarea
            name="address"
            required
            rows={2}
            readOnly={readOnly}
            defaultValue={customer?.address}
          />
        </label>
        {phones.map(({ id, value }, index) => (
          <div key={id} className="customer-phone">
            <TextField
              label={"Teléfono " + (index + 1)}
              inputMode="numeric"
              required
              placeholder="0000-0000"
              readOnly={readOnly}
              value={displayNumber(value, false)}
              onChange={(e) =>
                setPhones(
                  phones.map((p) =>
                    p.id === id ? { id, value: e.target.value.replace(/-/g, "") } : p,
                  ),
                )
              }
            />
            {!readOnly && phones.length > 1 && (
              <Button
                variant="icon"
                aria-label={"Quitar teléfono " + (index + 1)}
                onClick={() => setPhones(phones.filter((p) => p.id !== id))}
              >
                <X size={18} />
              </Button>
            )}
          </div>
        ))}
        {!readOnly && (
          <Button
            className="add-phone"
            variant="secondary"
            onClick={() => setPhones([...phones, { id: nextId.current++, value: "" }])}
          >
            <Plus size={16} />
            Agregar teléfono
          </Button>
        )}
      </div>
    </Form>
  );
}
