export interface CategoryData {
  name: string;
  active: boolean;
}

export interface Category extends CategoryData {
  id: number;
  created_at: number;
  updated_at: number | null;
}

export interface SubcategoryData {
  category_id: number;
  name: string;
  active: boolean;
}

export interface Subcategory extends SubcategoryData {
  id: number;
  created_at: number;
  updated_at: number | null;
}

export interface CategoryFilters {
  search?: string;
  active?: boolean;
}

export interface SubcategoryFilters extends CategoryFilters {
  categoryId?: number;
}

export type CatalogOperation = "view" | "edit" | "activate" | "deactivate";

export type CatalogSelection =
  | { entity: "category"; action: "add" }
  | { entity: "subcategory"; action: "add"; defaultCategoryId?: number }
  | { entity: "category"; action: CatalogOperation; category: Category }
  | { entity: "subcategory"; action: CatalogOperation; subcategory: Subcategory };
