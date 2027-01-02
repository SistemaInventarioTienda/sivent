import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/Button";
import { Page } from "../components/Page";
import { Modal } from "../components/Modal";
import { Form } from "../components/Form";
import { errorMessage } from "../common/errorMessage";
import { api, type Catalog, type Selection } from "./api";
import { ProductTable } from "./ProductTable";
import { ProductForm } from "./ProductForm";
import "./Products.css";

export default function Products() {
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState("");
  const [selection, open] = useState<Selection>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    let cancelled = false;
    api
      .list()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loading]);
  const options = catalog?.classifications.filter((c) => c.active) ?? [];
  function complete(message: string) {
    toast.success(message);
    open(undefined);
    setLoading(true);
  }
  const product = selection?.product;
  const verb = product?.active ? "Desactivar" : "Reactivar";
  return (
    <Page
      title="Productos"
      description="Catálogo, precios y existencias de la tienda"
      actions={
        <Button
          disabled={loading || !options.length || !!error}
          onClick={() => open({ action: "add" })}
        >
          <Plus size={20} />
          Agregar producto
        </Button>
      }
    >
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Button
            onClick={() => {
              setError("");
              setLoading(true);
            }}
          >
            Reintentar
          </Button>
        </>
      ) : !catalog ? (
        <p role="status">Cargando productos…</p>
      ) : (
        <>
          {!options.length && (
            <p>Para agregar productos, activa una categoría y una subcategoría en Categorías.</p>
          )}
          <ProductTable catalog={catalog} open={open} />
        </>
      )}
      {selection &&
        (selection.action === "toggle" && product ? (
          <Modal title={verb + " producto"} onClose={() => open(undefined)}>
            <Form
              onCancel={() => open(undefined)}
              buttonText={verb}
              onSave={async () => {
                await api.setActive(product.id, !product.active);
                complete(product.active ? "Producto desactivado." : "Producto reactivado.");
              }}
            >
              <p>
                ¿Quieres {verb.toLowerCase()} el producto <strong>{product.name}</strong>?
              </p>
            </Form>
          </Modal>
        ) : (
          <Modal
            fullWidth
            title={product ? "Editar producto" : "Agregar producto"}
            onClose={() => open(undefined)}
          >
            <ProductForm
              product={product}
              options={options}
              close={() => open(undefined)}
              onComplete={() =>
                complete(product ? "Producto actualizado." : "Producto registrado.")
              }
            />
          </Modal>
        ))}
    </Page>
  );
}
