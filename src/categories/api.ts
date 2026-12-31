import { invoke } from "@tauri-apps/api/core";
import type {
  Category,
  CategoryData,
  CategoryFilters,
  Subcategory,
  SubcategoryData,
  SubcategoryFilters,
} from "./types";

export const api = {
  listCategories: (filters: CategoryFilters = {}) =>
    invoke<Category[]>("list_categories", {
      search: filters.search ?? null,
      active: filters.active ?? null,
    }),

  createCategory: (data: CategoryData) => invoke<number>("create_category", { data }),

  editCategory: (id: number, data: CategoryData) => invoke<void>("edit_category", { id, data }),

  listSubcategories: (filters: SubcategoryFilters = {}) =>
    invoke<Subcategory[]>("list_subcategories", {
      categoryId: filters.categoryId ?? null,
      search: filters.search ?? null,
      active: filters.active ?? null,
    }),

  createSubcategory: (data: SubcategoryData) => invoke<number>("create_subcategory", { data }),

  editSubcategory: (id: number, data: SubcategoryData) =>
    invoke<void>("edit_subcategory", { id, data }),
};
