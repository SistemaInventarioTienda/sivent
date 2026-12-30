import { Form, type Action } from "../components/Form";
import { TextField } from "../components/Fields";
import { CustomSelect } from "../components/CustomSelect";
import { api } from "./api";
import { notifyCatalogError } from "./notifications";
import type { Category, CategoryData } from "./types";

type CategoryFormProps = {
  category?: Category;
  readOnly?: boolean;
  close?: () => void;
  onComplete: () => void;
};

export function CategoryForm({ category, readOnly = false, close, onComplete }: CategoryFormProps) {
  const onSave: Action = async (formData) => {
    const data: CategoryData = {
      name: String(formData.get("name") ?? "").trim(),
      active: formData.get("state") === "1",
    };

    if (category) {
      await api.editCategory(category.id, data);
    } else {
      await api.createCategory(data);
    }

    onComplete();
  };

  return (
    <Form
      onSave={readOnly ? undefined : onSave}
      onCancel={close}
      onError={notifyCatalogError}
      buttonText="Guardar"
    >
      <div className="grid">
        <TextField
          label="Nombre"
          name="name"
          type="text"
          required
          minLength={3}
          maxLength={100}
          readOnly={readOnly}
          defaultValue={category?.name ?? ""}
        />

        <CustomSelect
          label="Estado"
          name="state"
          disabled={readOnly}
          defaultValue={category?.active === false ? "0" : "1"}
          options={[
            { value: "1", label: "Activo" },
            { value: "0", label: "Inactivo" },
          ]}
        />
      </div>
    </Form>
  );
}
