import { CustomSelect } from "../components/CustomSelect";
import type { Classification } from "./api";

export function ClassificationFields({
  options,
  category,
  subcategory,
  change,
  filter = false,
}: {
  options: Classification[];
  category: number;
  subcategory: number;
  change: (category: number, subcategory: number) => void;
  filter?: boolean;
}) {
  const categories = new Map(options.map((c) => [c.category_id, c.category]));
  const children = options.filter((c) => !category || c.category_id === category);
  return (
    <>
      <CustomSelect
        label="Categoría"
        showLabel={!filter}
        value={String(category)}
        options={[
          { value: "0", label: filter ? "Todas las categorías" : "Seleccionar categoría" },
          ...Array.from(categories, ([id, label]) => ({ value: String(id), label })),
        ]}
        onChange={(value) => change(Number(value), 0)}
      />
      <CustomSelect
        label="Subcategoría"
        showLabel={!filter}
        disabled={!filter && !category}
        value={String(subcategory)}
        options={[
          { value: "0", label: filter ? "Todas las subcategorías" : "Seleccionar subcategoría" },
          ...children.map((c) => ({ value: String(c.id), label: c.name })),
        ]}
        onChange={(value) => change(category, Number(value))}
      />
    </>
  );
}
