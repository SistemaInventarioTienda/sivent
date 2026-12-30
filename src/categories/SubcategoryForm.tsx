import { Form, type Action } from "../components/Form";
import { TextField, SelectField } from "../components/Fields";
import { CustomSelect } from "../components/CustomSelect";
import { api } from "./api";
import type { Category, Subcategory, SubcategoryData } from "./types";

type SubcategoryFormProps = {
  subcategory?: Subcategory;
  categories: readonly Category[];
  defaultCategoryId?: number;
  readOnly?: boolean;
  close?: () => void;
  onComplete: () => void;
};

export function SubcategoryForm({
  subcategory,
  categories,
  defaultCategoryId,
  readOnly = false,
  close,
  onComplete,
}: SubcategoryFormProps) {
  const availableCategories = categories.filter(
    (category) => category.active || category.id === subcategory?.category_id,
  );

  const selectedCategoryId =
    subcategory?.category_id ??
    availableCategories.find((category) => category.id === defaultCategoryId)?.id;

  const onSave: Action = async (formData) => {
    const categoryId = subcategory ? Number(formData.get("category_id")) : selectedCategoryId;

    if (categoryId === undefined || !Number.isSafeInteger(categoryId) || categoryId <= 0) {
      throw "Debes seleccionar una categoría válida.";
    }

    const data: SubcategoryData = {
      category_id: categoryId,
      name: String(formData.get("name") ?? "").trim(),
      active: formData.get("state") === "1",
    };

    if (subcategory) {
      await api.editSubcategory(subcategory.id, data);
    } else {
      await api.createSubcategory(data);
    }

    onComplete();
  };

  return (
    <Form onSave={readOnly ? undefined : onSave} onCancel={close} buttonText="Guardar">
      <div className="grid">
        {subcategory && (
          <SelectField
            label="Categoría"
            name="category_id"
            required
            disabled={readOnly}
            defaultValue={selectedCategoryId ?? ""}
          >
            <option value="" disabled>
              Seleccionar categoría
            </option>

            {availableCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {!category.active && " (Inactiva)"}
              </option>
            ))}
          </SelectField>
        )}

        <TextField
          label="Nombre"
          name="name"
          type="text"
          required
          minLength={3}
          maxLength={100}
          pattern={"[\\p{Alphabetic} ]+"}
          title="El nombre solo puede contener letras y espacios."
          readOnly={readOnly}
          defaultValue={subcategory?.name ?? ""}
        />

        <CustomSelect
          label="Estado"
          name="state"
          disabled={readOnly}
          defaultValue={subcategory?.active === false ? "0" : "1"}
          options={[
            { value: "1", label: "Activo" },
            { value: "0", label: "Inactivo" },
          ]}
        />
      </div>
    </Form>
  );
}
