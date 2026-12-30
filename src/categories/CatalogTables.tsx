import { Eye, Pencil, Ban, CircleCheck, type LucideIcon } from "lucide-react";
import { Button } from "../components/Button";
import { DataTable, type Column } from "../components/DataTable";
import type { Category, Subcategory, CatalogOperation } from "./types";

type SubcategoryRow = Subcategory & {
  categoryName: string;
};

function Status({ active }: { active: boolean }) {
  return (
    <span className={`catalog-status ${active ? "catalog-active" : "catalog-inactive"}`}>
      {active ? "ACTIVO" : "INACTIVO"}
    </span>
  );
}

const categoryColumns: Column<Category>[] = [
  {
    field: "name",
    label: "Nombre",
  },
  {
    field: "active",
    label: "Estado",
    render: (category) => <Status active={category.active} />,
  },
];

const subcategoryColumns: Column<SubcategoryRow>[] = [
  {
    field: "name",
    label: "Nombre",
  },
  {
    field: "categoryName",
    label: "Categoría",
  },
  {
    field: "active",
    label: "Estado",
    render: (subcategory) => <Status active={subcategory.active} />,
  },
];

function CatalogActions({
  name,
  active,
  onAction,
}: {
  name: string;
  active: boolean;
  onAction: (action: CatalogOperation) => void;
}) {
  const actions: [CatalogOperation, LucideIcon, string][] = [
    ["view", Eye, "Ver"],
    ["edit", Pencil, "Editar"],
    active ? ["deactivate", Ban, "Desactivar"] : ["activate", CircleCheck, "Reactivar"],
  ];

  return actions.map(([action, Icon, label]) => (
    <Button
      key={action}
      variant="icon"
      className={`table-action table-action--${action}`}
      title={label}
      aria-label={`${label} ${name}`}
      onClick={() => onAction(action)}
    >
      <Icon size={17} aria-hidden="true" />
    </Button>
  ));
}

export function CategoryTable({
  data,
  onAction,
}: {
  data: readonly Category[];
  onAction: (action: CatalogOperation, category: Category) => void;
}) {
  return (
    <DataTable
      data={data}
      columns={categoryColumns}
      rowKey={(category) => category.id}
      searchLabel="Buscar categoría"
      matches={(category, term) => category.name.toLowerCase().includes(term)}
      emptyMessage="No se encontraron categorías."
      renderActions={(category) => (
        <CatalogActions
          name={category.name}
          active={category.active}
          onAction={(action) => onAction(action, category)}
        />
      )}
    />
  );
}

export function SubcategoryTable({
  data,
  categories,
  onAction,
}: {
  data: readonly Subcategory[];
  categories: readonly Category[];
  onAction: (action: CatalogOperation, subcategory: Subcategory) => void;
}) {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  const rows: SubcategoryRow[] = data.map((subcategory) => ({
    ...subcategory,
    categoryName: categoryNames.get(subcategory.category_id) ?? "Categoría desconocida",
  }));

  return (
    <DataTable
      data={rows}
      columns={subcategoryColumns}
      rowKey={(subcategory) => subcategory.id}
      searchLabel="Buscar subcategoría"
      matches={(subcategory, term) =>
        subcategory.name.toLowerCase().includes(term) ||
        subcategory.categoryName.toLowerCase().includes(term)
      }
      emptyMessage="No se encontraron subcategorías."
      renderActions={(subcategory) => (
        <CatalogActions
          name={subcategory.name}
          active={subcategory.active}
          onAction={(action) => onAction(action, subcategory)}
        />
      )}
    />
  );
}
