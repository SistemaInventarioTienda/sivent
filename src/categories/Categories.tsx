import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "../components/Button";
import { Page } from "../components/Page";
import { SelectField } from "../components/Fields";
import { errorMessage } from "../common/errorMessage";
import { CategoryTable, SubcategoryTable } from "./CatalogTables";
import { Editor } from "./Editor";
import { api } from "./api";
import type { Category, Subcategory, CatalogSelection } from "./types";
import "./Categories.css";

type CatalogView = "categories" | "subcategories";

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [view, setView] = useState<CatalogView>("categories");
  const [selection, setSelection] = useState<CatalogSelection>();
  const [categoryId, setCategoryId] = useState<number>();
  const [active, setActive] = useState<boolean>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading) return;

    let cancelled = false;

    Promise.all([api.listCategories(), api.listSubcategories()])
      .then(([categoryList, subcategoryList]) => {
        if (cancelled) return;

        setCategories(categoryList);
        setSubcategories(subcategoryList);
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

  function changeView(nextView: CatalogView) {
    setView(nextView);
    setActive(undefined);
  }

  const visibleCategories = categories.filter(
    (category) => active === undefined || category.active === active,
  );

  const visibleSubcategories = subcategories.filter(
    (subcategory) =>
      (categoryId === undefined || subcategory.category_id === categoryId) &&
      (active === undefined || subcategory.active === active),
  );

  const hasActiveCategories = categories.some((category) => category.active);
  const isCategoryView = view === "categories";
  const selectedCategory = categories.find((category) => category.id === categoryId);

  return (
    <Page
      title="Categorías y Subcategorías"
      description="Gestión de la clasificación de productos del sistema"
      actions={
        <Button
          disabled={loading || !!error || (!isCategoryView && !hasActiveCategories)}
          onClick={() => {
            if (isCategoryView) {
              setSelection({ entity: "category", action: "add" });
            } else {
              setSelection({
                entity: "subcategory",
                action: "add",
                defaultCategoryId: selectedCategory?.active ? selectedCategory.id : undefined,
              });
            }
          }}
        >
          <Plus size={20} aria-hidden="true" />
          {isCategoryView ? "Agregar categoría" : "Agregar subcategoría"}
        </Button>
      }
    >
      <div className="catalog-toolbar">
        <div className="catalog-views" role="group" aria-label="Vista del catálogo">
          <Button
            variant="secondary"
            aria-pressed={isCategoryView}
            onClick={() => changeView("categories")}
          >
            Categorías
          </Button>

          <Button
            variant="secondary"
            aria-pressed={!isCategoryView}
            onClick={() => changeView("subcategories")}
          >
            Subcategorías
          </Button>
        </div>

        {!loading && !error && (
          <div className="catalog-filters">
            {!isCategoryView && (
              <SelectField
                label="Categoría"
                value={categoryId ?? ""}
                onChange={(event) =>
                  setCategoryId(event.target.value ? Number(event.target.value) : undefined)
                }
              >
                <option value="">Todas las categorías</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {!category.active && " (Inactiva)"}
                  </option>
                ))}
              </SelectField>
            )}

            <SelectField
              label="Estado"
              value={active === undefined ? "" : active ? "1" : "0"}
              onChange={(event) =>
                setActive(event.target.value ? event.target.value === "1" : undefined)
              }
            >
              <option value="">Todos</option>
              <option value="1">Activo</option>
              <option value="0">Inactivo</option>
            </SelectField>
          </div>
        )}
      </div>

      {loading && <p role="status">Cargando registros…</p>}

      {error && (
        <div className="catalog-error">
          <p role="alert">{error}</p>
          <Button onClick={reload}>Reintentar</Button>
        </div>
      )}

      {!loading && !error && (
        <>
          {!isCategoryView && !hasActiveCategories && (
            <p role="status" className="catalog-message">
              Debes registrar o reactivar una categoría antes de agregar una subcategoría.
            </p>
          )}

          {isCategoryView ? (
            <CategoryTable
              key={`categories-${active}`}
              data={visibleCategories}
              onAction={(action, category) =>
                setSelection({ entity: "category", action, category })
              }
            />
          ) : (
            <SubcategoryTable
              key={`subcategories-${categoryId}-${active}`}
              data={visibleSubcategories}
              categories={categories}
              onAction={(action, subcategory) =>
                setSelection({ entity: "subcategory", action, subcategory })
              }
            />
          )}
        </>
      )}

      {selection && (
        <Editor
          selection={selection}
          categories={categories}
          close={() => setSelection(undefined)}
          onComplete={() => {
            setSelection(undefined);
            reload();
          }}
        />
      )}
    </Page>
  );
}
