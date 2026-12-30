import { Form } from "../components/Form";
import { Modal } from "../components/Modal";
import { CategoryForm } from "./CategoryForm";
import { SubcategoryForm } from "./SubcategoryForm";
import { api } from "./api";
import type { Category, CatalogSelection } from "./types";

const operationLabels = {
  add: "Agregar",
  view: "Ver",
  edit: "Editar",
  activate: "Reactivar",
  deactivate: "Desactivar",
} as const;

type EditorProps = {
  selection: CatalogSelection;
  categories: readonly Category[];
  close: () => void;
  onComplete: () => void;
};

export function Editor({ selection, categories, close, onComplete }: EditorProps) {
  const { entity, action } = selection;
  const entityLabel = entity === "category" ? "categoría" : "subcategoría";
  const title = `${operationLabels[action]} ${entityLabel}`;

  if (selection.action === "activate" || selection.action === "deactivate") {
    const active = selection.action === "activate";
    const name =
      selection.entity === "category" ? selection.category.name : selection.subcategory.name;

    return (
      <Modal title={title} onClose={close} fullWidth>
        <Form
          buttonText={operationLabels[action]}
          onCancel={close}
          onSave={async () => {
            if (selection.entity === "category") {
              await api.editCategory(selection.category.id, {
                name: selection.category.name,
                active,
              });
            } else {
              await api.editSubcategory(selection.subcategory.id, {
                category_id: selection.subcategory.category_id,
                name: selection.subcategory.name,
                active,
              });
            }

            onComplete();
          }}
        >
          <p>
            ¿Deseas {active ? "reactivar" : "desactivar"} la {entityLabel} <strong>{name}</strong>?
          </p>
        </Form>
      </Modal>
    );
  }

  return (
    <Modal title={title} onClose={close} fullWidth>
      {selection.entity === "category" ? (
        <CategoryForm
          category={selection.action === "add" ? undefined : selection.category}
          readOnly={action === "view"}
          close={close}
          onComplete={onComplete}
        />
      ) : (
        <SubcategoryForm
          subcategory={selection.action === "add" ? undefined : selection.subcategory}
          defaultCategoryId={selection.action === "add" ? selection.defaultCategoryId : undefined}
          categories={categories}
          readOnly={action === "view"}
          close={close}
          onComplete={onComplete}
        />
      )}
    </Modal>
  );
}
