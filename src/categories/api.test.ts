import { invoke } from "@tauri-apps/api/core";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "./api";
import type { CategoryData, SubcategoryData } from "./types";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const ipc = vi.mocked(invoke);

beforeEach(() => {
  ipc.mockReset();
});

it("lists categories with optional filters", async () => {
  ipc.mockResolvedValue([]);

  await api.listCategories();

  expect(ipc).toHaveBeenLastCalledWith("list_categories", {
    search: null,
    active: null,
  });

  await api.listCategories({
    search: "Alimentos",
    active: false,
  });

  expect(ipc).toHaveBeenLastCalledWith("list_categories", {
    search: "Alimentos",
    active: false,
  });
});

it("creates and edits a category", async () => {
  const data: CategoryData = {
    name: "Alimentos",
    active: true,
  };

  ipc.mockResolvedValueOnce(1).mockResolvedValueOnce(undefined);

  expect(await api.createCategory(data)).toBe(1);

  expect(ipc).toHaveBeenLastCalledWith("create_category", { data });

  await api.editCategory(1, data);

  expect(ipc).toHaveBeenLastCalledWith("edit_category", {
    id: 1,
    data,
  });
});

it("lists subcategories with optional filters", async () => {
  ipc.mockResolvedValue([]);

  await api.listSubcategories();

  expect(ipc).toHaveBeenLastCalledWith("list_subcategories", {
    categoryId: null,
    search: null,
    active: null,
  });

  await api.listSubcategories({
    categoryId: 1,
    search: "Granos",
    active: false,
  });

  expect(ipc).toHaveBeenLastCalledWith("list_subcategories", {
    categoryId: 1,
    search: "Granos",
    active: false,
  });
});

it("creates and edits a subcategory", async () => {
  const data: SubcategoryData = {
    category_id: 1,
    name: "Granos básicos",
    active: true,
  };

  ipc.mockResolvedValueOnce(2).mockResolvedValueOnce(undefined);

  expect(await api.createSubcategory(data)).toBe(2);

  expect(ipc).toHaveBeenLastCalledWith("create_subcategory", { data });

  await api.editSubcategory(2, data);

  expect(ipc).toHaveBeenLastCalledWith("edit_subcategory", {
    id: 2,
    data,
  });
});

it("propagates backend errors", async () => {
  const message = "Ya existe una categoría con ese nombre.";

  ipc.mockRejectedValueOnce(message);

  await expect(
    api.createCategory({
      name: "Alimentos",
      active: true,
    }),
  ).rejects.toBe(message);
});
