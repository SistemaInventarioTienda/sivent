import { useState, type Key } from "react";
import { Plus, Pencil, Ban, CircleCheck, type LucideIcon } from "lucide-react";
import { Button } from "../components/Button";
import { DataTable, type Column } from "../components/DataTable";
import { StatusFilter, matchesStatus, type StatusFilterValue } from "../components/StatusFilter";
import type { Category, Subcategory, CatalogOperation } from "./types";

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

function CatalogActions({
  name,
  active,
  disabled,
  onAction,
}: {
  name: string;
  active: boolean;
  disabled: boolean;
  onAction: (action: CatalogOperation) => void;
}) {
  const actions: [CatalogOperation, LucideIcon, string][] = [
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
      disabled={disabled}
      onClick={() => onAction(action)}
    >
      <Icon size={17} aria-hidden="true" />
    </Button>
  ));
}

function SubcategoryPanel({
  category,
  subcategories,
  disabled,
  onAdd,
  onAction,
}: {
  category: Category;
  subcategories: readonly Subcategory[];
  disabled: boolean;
  onAdd: (category: Category) => void;
  onAction: (action: CatalogOperation, subcategory: Subcategory) => void;
}) {
  const rows = subcategories.filter((subcategory) => subcategory.category_id === category.id);

  return (
    <section className="subcategory-panel" aria-label={`Subcategorías de ${category.name}`}>
      <div className="subcategory-panel-header">
        <h2>Subcategorías</h2>

        <Button disabled={disabled || !category.active} onClick={() => onAdd(category)}>
          <Plus size={17} aria-hidden="true" />
          Agregar subcategoría
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="subcategory-empty">No se encontraron subcategorías.</p>
      ) : (
        <ul className="subcategory-list">
          {rows.map((subcategory) => (
            <li key={subcategory.id} className="subcategory-row">
              <span className="subcategory-name">{subcategory.name}</span>

              <Status active={subcategory.active} />

              <div className="action-column">
                <div className="actions">
                  <CatalogActions
                    name={subcategory.name}
                    active={subcategory.active}
                    disabled={disabled}
                    onAction={(action) => onAction(action, subcategory)}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CategoryTable({
  data,
  subcategories,
  expandedKey,
  disabled = false,
  onExpandedChange,
  onCategoryAction,
  onSubcategoryAction,
  onAddSubcategory,
}: {
  data: readonly Category[];
  subcategories: readonly Subcategory[];
  expandedKey?: Key;
  disabled?: boolean;
  onExpandedChange: (key: Key | undefined) => void;
  onCategoryAction: (action: CatalogOperation, category: Category) => void;
  onSubcategoryAction: (action: CatalogOperation, subcategory: Subcategory) => void;
  onAddSubcategory: (category: Category) => void;
}) {
  const [status, setStatus] = useState<StatusFilterValue>("active");
  return (
    <DataTable
      data={data.filter((category) => matchesStatus(category.active, status))}
      renderFilter={(reset) => (
        <StatusFilter
          value={status}
          onChange={(value) => {
            setStatus(value);
            reset();
          }}
        />
      )}
      columns={categoryColumns}
      rowKey={(category) => category.id}
      searchLabel="Buscar categoría"
      matches={(category, term) => category.name.toLowerCase().includes(term)}
      emptyMessage="No se encontraron categorías."
      rowExpansion={{
        expandedKey,
        onChange: onExpandedChange,
        getLabel: (category) => `Subcategorías de ${category.name}`,
      }}
      renderActions={(category) => (
        <CatalogActions
          name={category.name}
          active={category.active}
          disabled={disabled}
          onAction={(action) => onCategoryAction(action, category)}
        />
      )}
      renderExpandedRow={(category) => (
        <SubcategoryPanel
          category={category}
          subcategories={subcategories}
          disabled={disabled}
          onAdd={onAddSubcategory}
          onAction={onSubcategoryAction}
        />
      )}
    />
  );
}
