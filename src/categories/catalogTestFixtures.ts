import { invoke } from "@tauri-apps/api/core";
import { vi } from "vitest";
import type { Category, Subcategory } from "./types";

export const ipc = vi.mocked(invoke);

export const food: Category = {
  id: 1,
  name: "Alimentos",
  active: true,
  created_at: 1798646400,
  updated_at: null,
};

export const drinks: Category = {
  id: 2,
  name: "Bebidas",
  active: true,
  created_at: 1798646400,
  updated_at: null,
};

export const grains: Subcategory = {
  id: 1,
  category_id: 1,
  name: "Granos básicos",
  active: true,
  created_at: 1798646400,
  updated_at: null,
};

export const juice: Subcategory = {
  id: 2,
  category_id: 2,
  name: "Jugos",
  active: true,
  created_at: 1798646400,
  updated_at: null,
};

export function mockCatalog(
  categories: Category[] = [food, drinks],
  subcategories: Subcategory[] = [grains, juice],
) {
  ipc.mockResolvedValueOnce(categories).mockResolvedValueOnce(subcategories);
}
