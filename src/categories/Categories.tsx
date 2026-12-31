import { useEffect, useState, type Key } from "react";
import { Plus } from "lucide-react";
import { Button } from "../components/Button";
import { Page } from "../components/Page";
import { errorMessage } from "../common/errorMessage";
import { CategoryTable } from "./CatalogTables";
import { Editor } from "./Editor";
import { api } from "./api";
import { notifyCatalogSuccess } from "./notifications";
import type { Category, Subcategory, CatalogSelection } from "./types";
import "./Categories.css";

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [selection, setSelection] = useState<CatalogSelection>();
  const [expandedKey, setExpandedKey] = useState<Key>();
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading) return;

    let cancelled = false;

    Promise.all([api.listCategories(), api.listSubcategories()])
      .then(([categoryList, subcategoryList]) => {
        if (cancelled) return;

        setCategories(categoryList);
        setSubcategories(subcategoryList);
        setLoaded(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loading]);

  function reload() {
    setError("");
    setLoading(true);
  }

  return (
    <Page
      title="Categorías"
      description="Gestión de categorías de los productos del sistema"
      actions={
        <Button
          disabled={loading || !!error}
          onClick={() => setSelection({ entity: "category", action: "add" })}
        >
          <Plus size={20} aria-hidden="true" />
          Agregar categoría
        </Button>
      }
    >
      {loading && <p role="status">Cargando registros…</p>}

      {error && (
        <div className="catalog-error">
          <p role="alert">{error}</p>
          <Button onClick={reload}>Reintentar</Button>
        </div>
      )}

      {loaded && (
        <CategoryTable
          data={categories}
          subcategories={subcategories}
          expandedKey={expandedKey}
          disabled={loading || !!error}
          onExpandedChange={setExpandedKey}
          onCategoryAction={(action, category) =>
            setSelection({ entity: "category", action, category })
          }
          onSubcategoryAction={(action, subcategory) =>
            setSelection({ entity: "subcategory", action, subcategory })
          }
          onAddSubcategory={(category) =>
            setSelection({
              entity: "subcategory",
              action: "add",
              defaultCategoryId: category.id,
            })
          }
        />
      )}

      {selection && (
        <Editor
          selection={selection}
          categories={categories}
          close={() => setSelection(undefined)}
          onComplete={() => {
            notifyCatalogSuccess(selection);
            setSelection(undefined);
            reload();
          }}
        />
      )}
    </Page>
  );
}
