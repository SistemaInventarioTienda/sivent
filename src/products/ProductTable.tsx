import { useState } from "react";
import { Ban, CircleCheck, Pencil } from "lucide-react";
import { Button } from "../components/Button";
import { DataTable, type Column } from "../components/DataTable";
import { StatusFilter, matchesStatus, type StatusFilterValue } from "../components/StatusFilter";
import type { Catalog, Product, Selection } from "./api";
import { ClassificationFields } from "./ClassificationFields";

const money = new Intl.NumberFormat("es-CR", {
  style: "currency",
  currency: "CRC",
  minimumFractionDigits: 2,
});
type Row = Product & { category: string; subcategory: string };
const columns: Column<Row>[] = [
  {
    field: "name",
    label: "Producto",
    render: (p) => (
      <div className="product-cell">
        <strong>{p.name}</strong>
        <small>{p.barcode}</small>
        <small className="compact-class">
          {p.category} · {p.subcategory}
        </small>
      </div>
    ),
  },
  {
    field: "category",
    label: "Categoría",
    render: (p) => (
      <div className="product-cell">
        {p.category}
        <small>{p.subcategory}</small>
      </div>
    ),
  },
  { field: "purchase_cents", label: "Compra", render: (p) => money.format(p.purchase_cents / 100) },
  { field: "sale_cents", label: "Venta", render: (p) => money.format(p.sale_cents / 100) },
  {
    field: "stock_hundredths",
    label: "Existencias",
    render: (p) => (p.stock_hundredths / 100).toLocaleString("es-CR"),
  },
  {
    field: "active",
    label: "Estado",
    render: (p) => (
      <span className={p.active ? "active" : "inactive"}>{p.active ? "ACTIVO" : "INACTIVO"}</span>
    ),
  },
];

export function ProductTable({
  catalog,
  open,
}: {
  catalog: Catalog;
  open: (s: Selection) => void;
}) {
  const [status, setStatus] = useState<StatusFilterValue>("active");
  const [[category, subcategory], select] = useState([0, 0]);
  const classes = new Map(catalog.classifications.map((c) => [c.id, c]));
  const rows = catalog.products.flatMap((p) => {
    const c = classes.get(p.subcategory_id);
    if (
      !c ||
      !matchesStatus(p.active, status) ||
      (category && category !== c.category_id) ||
      (subcategory && subcategory !== c.id)
    )
      return [];
    return [{ ...p, category: c.category, subcategory: c.name }];
  });
  return (
    <div className="products">
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(p) => p.id}
        searchLabel="Buscar por nombre o código de barras"
        matches={(p, q) => p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)}
        emptyMessage={
          catalog.products.length
            ? "No se encontraron productos. Revisa la búsqueda y los filtros."
            : "Aún no hay productos registrados."
        }
        renderFilter={(reset) => (
          <>
            <ClassificationFields
              filter
              options={catalog.classifications}
              category={category}
              subcategory={subcategory}
              change={(c, s) => {
                select([c, s]);
                reset();
              }}
            />
            <StatusFilter
              value={status}
              onChange={(v) => {
                setStatus(v);
                reset();
              }}
            />
          </>
        )}
        renderActions={(product) => (
          <>
            <Button
              variant="icon"
              className="table-action table-action--edit"
              aria-label={"Editar " + product.name}
              title="Editar"
              onClick={() => open({ action: "edit", product })}
            >
              <Pencil size={17} />
            </Button>
            <Button
              variant="icon"
              className={
                "table-action table-action--" + (product.active ? "deactivate" : "activate")
              }
              title={product.active ? "Desactivar" : "Reactivar"}
              aria-label={(product.active ? "Desactivar " : "Reactivar ") + product.name}
              onClick={() => open({ action: "toggle", product })}
            >
              {product.active ? <Ban size={17} /> : <CircleCheck size={17} />}
            </Button>
          </>
        )}
      />
    </div>
  );
}
