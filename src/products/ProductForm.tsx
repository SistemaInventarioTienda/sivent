import { useEffect, useState } from "react";
import { Barcode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/Button";
import { TextField } from "../components/Fields";
import { Form } from "../components/Form";
import { errorMessage } from "../common/errorMessage";
import { ClassificationFields } from "./ClassificationFields";
import { api, type Classification, type Product } from "./api";

export function cents(value: string) {
  const match = /^(\d{1,10})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  const amount = match ? Number(match[1] + (match[2] ?? "").padEnd(2, "0")) : 0;
  if (!amount) throw "Escribe precios mayores que cero, con hasta 10 enteros y 2 decimales.";
  return amount;
}

export function ProductForm({
  product,
  options,
  close,
  onComplete,
}: {
  product?: Product;
  options: Classification[];
  close: () => void;
  onComplete: () => void;
}) {
  const current = options.find((c) => c.id === product?.subcategory_id);
  const [[category, subcategory], select] = useState([current?.category_id ?? 0, current?.id ?? 0]);
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(!!product?.has_image);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!product?.has_image) return;
    let cancelled = false;
    api
      .image(product.id)
      .then((value) => {
        if (!cancelled) setImage(value);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product]);

  async function generate() {
    setBusy(true);
    try {
      setBarcode(await api.generate());
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function upload(file: File) {
    if (file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Selecciona una imagen PNG o JPEG de hasta 2 MB.");
      return;
    }
    const reader = new FileReader();
    setBusy(true);
    reader.addEventListener("load", () => setImage(String(reader.result)));
    reader.addEventListener("error", () => toast.error("No se pudo leer la imagen."));
    reader.addEventListener("loadend", () => setBusy(false));
    reader.readAsDataURL(file);
  }

  if (failed)
    return (
      <p role="alert">No se pudo cargar la imagen. Cierra el formulario y vuelve a intentarlo.</p>
    );
  return (
    <Form
      onCancel={close}
      onSave={async (form) => {
        if (busy) throw "Espera a que termine la carga.";
        if (!subcategory) throw "Selecciona la categoría y la subcategoría.";
        await api.save(
          {
            name: String(form.get("name")).trim(),
            description: String(form.get("description")).trim(),
            barcode: barcode.trim(),
            subcategory_id: subcategory,
            purchase_cents: cents(String(form.get("purchase"))),
            sale_cents: cents(String(form.get("sale"))),
            image,
          },
          product?.id,
        );
        onComplete();
      }}
    >
      <div className="grid product-form">
        <TextField
          label="Nombre"
          name="name"
          defaultValue={product?.name}
          maxLength={120}
          required
        />
        <div className="product-code">
          <TextField
            label="Código de barras"
            placeholder="Automático"
            value={barcode}
            maxLength={64}
            disabled={busy}
            onChange={(e) => setBarcode(e.target.value)}
          />
          <Button
            variant="secondary"
            title="Generar código de barras"
            aria-label="Generar código de barras"
            disabled={busy}
            onClick={generate}
          >
            <Barcode />
          </Button>
        </div>
        {product && !current && (
          <small className="product-wide">
            La clasificación anterior está inactiva. Selecciona otra para guardar.
          </small>
        )}
        <ClassificationFields
          category={category}
          subcategory={subcategory}
          options={options}
          change={(c, s) => select([c, s])}
        />
        <TextField
          label="Precio de compra (₡)"
          name="purchase"
          required
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={product && (product.purchase_cents / 100).toFixed(2).replace(".", ",")}
        />
        <TextField
          label="Precio de venta (₡)"
          name="sale"
          required
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={product && (product.sale_cents / 100).toFixed(2).replace(".", ",")}
        />
        <label className="product-wide">
          Descripción (opcional)
          <textarea
            name="description"
            rows={2}
            maxLength={1000}
            defaultValue={product?.description}
          />
        </label>
        <div className="product-wide product-image">
          {image && <img src={image} alt="Vista previa del producto" />}
          <label>
            <span>{image ? "Cambiar imagen" : "Elegir imagen"}</span> PNG o JPEG, hasta 2 MB
            <input
              type="file"
              aria-label="Imagen del producto"
              accept="image/png,image/jpeg"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
                e.target.value = "";
              }}
            />
          </label>
          {image && (
            <Button variant="secondary" disabled={busy} onClick={() => setImage(null)}>
              Quitar imagen
            </Button>
          )}
        </div>
      </div>
    </Form>
  );
}
