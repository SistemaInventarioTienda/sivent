import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import Categories from "./Categories";
import type { Category, Subcategory } from "./types";
import { ipc, food, drinks, grains, juice, mockCatalog } from "./catalogTestFixtures";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

beforeEach(() => {
  ipc.mockReset();
});

it("loads categories and displays only their associated subcategories", async () => {
  mockCatalog();

  render(<Categories />);

  expect(await screen.findByRole("heading", { name: "Categorías" })).toBeInTheDocument();
  expect(await screen.findByText("Alimentos")).toBeInTheDocument();
  expect(screen.getByText("Bebidas")).toBeInTheDocument();

  expect(screen.queryByText("Granos básicos")).toBeNull();
  expect(screen.queryByText("Jugos")).toBeNull();

  const foodToggle = screen.getByRole("button", {
    name: "Subcategorías de Alimentos",
  });

  const drinksToggle = screen.getByRole("button", {
    name: "Subcategorías de Bebidas",
  });

  fireEvent.click(foodToggle);

  const foodPanel = screen.getByRole("region", {
    name: "Subcategorías de Alimentos",
  });

  expect(foodToggle).toHaveAttribute("aria-expanded", "true");
  expect(within(foodPanel).getByText("Granos básicos")).toBeInTheDocument();
  expect(within(foodPanel).queryByText("Jugos")).toBeNull();

  fireEvent.click(drinksToggle);

  const drinksPanel = screen.getByRole("region", {
    name: "Subcategorías de Bebidas",
  });

  expect(foodToggle).toHaveAttribute("aria-expanded", "false");
  expect(drinksToggle).toHaveAttribute("aria-expanded", "true");
  expect(within(drinksPanel).getByText("Jugos")).toBeInTheDocument();
  expect(screen.queryByText("Granos básicos")).toBeNull();

  fireEvent.click(drinksToggle);

  expect(drinksToggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("Jugos")).toBeNull();
});

it("filters categories by name", async () => {
  mockCatalog();

  render(<Categories />);

  expect(await screen.findByText("Alimentos")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar categoría" }), {
    target: { value: "  BEBIDAS  " },
  });

  expect(screen.queryByText("Alimentos")).toBeNull();
  expect(screen.getByText("Bebidas")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox", { name: "Buscar categoría" }), {
    target: { value: "Inexistente" },
  });

  expect(screen.getByText("No se encontraron categorías.")).toBeInTheDocument();
});

it("creates a category and refreshes the table", async () => {
  mockCatalog();

  const newCategory: Category = {
    id: 3,
    name: "Limpieza",
    active: true,
    created_at: 1798646400,
    updated_at: null,
  };

  ipc.mockResolvedValueOnce(newCategory.id);
  mockCatalog([food, drinks, newCategory]);

  render(<Categories />);

  expect(await screen.findByText("Alimentos")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Agregar categoría" }));

  const dialog = screen.getByRole("dialog");

  fireEvent.change(within(dialog).getByLabelText("Nombre"), {
    target: { value: "Limpieza" },
  });

  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

  expect(await screen.findByText("Limpieza")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("create_category", {
    data: {
      name: "Limpieza",
      active: true,
    },
  });

  expect(screen.queryByRole("dialog")).toBeNull();
});

it("edits a category and displays the updated name", async () => {
  mockCatalog();

  const updatedCategory: Category = {
    ...food,
    name: "Alimentos básicos",
    updated_at: 1798646500,
  };

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([updatedCategory, drinks]);

  render(<Categories />);

  fireEvent.click(await screen.findByRole("button", { name: "Editar Alimentos" }));

  const dialog = screen.getByRole("dialog");

  expect(within(dialog).getByLabelText("Nombre")).toHaveValue("Alimentos");

  fireEvent.change(within(dialog).getByLabelText("Nombre"), {
    target: { value: "Alimentos básicos" },
  });

  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

  expect(await screen.findByText("Alimentos básicos")).toBeInTheDocument();
  expect(screen.queryByText("Alimentos", { exact: true })).toBeNull();

  expect(ipc).toHaveBeenCalledWith("edit_category", {
    id: 1,
    data: {
      name: "Alimentos básicos",
      active: true,
    },
  });
});

it("creates a subcategory inside its parent and preserves the expanded row", async () => {
  mockCatalog();

  const newSubcategory: Subcategory = {
    id: 3,
    category_id: 2,
    name: "Gaseosas",
    active: true,
    created_at: 1798646400,
    updated_at: null,
  };

  ipc.mockResolvedValueOnce(newSubcategory.id);
  mockCatalog([food, drinks], [grains, juice, newSubcategory]);

  render(<Categories />);

  const toggle = await screen.findByRole("button", {
    name: "Subcategorías de Bebidas",
  });

  fireEvent.click(toggle);

  const panel = screen.getByRole("region", {
    name: "Subcategorías de Bebidas",
  });

  fireEvent.click(within(panel).getByRole("button", { name: "Agregar subcategoría" }));

  const dialog = screen.getByRole("dialog");

  expect(within(dialog).queryByLabelText("Categoría")).toBeNull();

  fireEvent.change(within(dialog).getByLabelText("Nombre"), {
    target: { value: "Gaseosas" },
  });

  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

  expect(await within(panel).findByText("Gaseosas")).toBeInTheDocument();
  expect(within(panel).getByText("Jugos")).toBeInTheDocument();
  expect(within(panel).queryByText("Granos básicos")).toBeNull();
  expect(toggle).toHaveAttribute("aria-expanded", "true");

  expect(ipc).toHaveBeenCalledWith("create_subcategory", {
    data: {
      category_id: 2,
      name: "Gaseosas",
      active: true,
    },
  });

  expect(screen.queryByRole("dialog")).toBeNull();
});

it("edits a subcategory without collapsing its parent category", async () => {
  mockCatalog();

  const updatedSubcategory: Subcategory = {
    ...grains,
    name: "Granos naturales",
    updated_at: 1798646500,
  };

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([food, drinks], [updatedSubcategory, juice]);

  render(<Categories />);

  const toggle = await screen.findByRole("button", {
    name: "Subcategorías de Alimentos",
  });

  fireEvent.click(toggle);

  const panel = screen.getByRole("region", {
    name: "Subcategorías de Alimentos",
  });

  fireEvent.click(within(panel).getByRole("button", { name: "Editar Granos básicos" }));

  const dialog = screen.getByRole("dialog");

  fireEvent.change(within(dialog).getByLabelText("Nombre"), {
    target: { value: "Granos naturales" },
  });

  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));

  expect(await within(panel).findByText("Granos naturales")).toBeInTheDocument();
  expect(toggle).toHaveAttribute("aria-expanded", "true");

  expect(ipc).toHaveBeenCalledWith("edit_subcategory", {
    id: 1,
    data: {
      category_id: 1,
      name: "Granos naturales",
      active: true,
    },
  });
});

it("filters categories by active status while preserving the name search", async () => {
  mockCatalog([food, { ...drinks, active: false }]);
  render(<Categories />);
  expect(await screen.findByText("Alimentos")).toBeInTheDocument();
  const filter = screen.getByLabelText("Estado");
  expect(filter).toHaveValue("active");
  expect(screen.queryByText("Bebidas")).toBeNull();
  fireEvent.change(filter, { target: { value: "inactive" } });
  expect(screen.queryByText("Alimentos")).toBeNull();
  expect(screen.getByText("Bebidas")).toBeInTheDocument();
  fireEvent.change(filter, { target: { value: "all" } });
  expect(screen.getByText("Alimentos")).toBeInTheDocument();
  expect(screen.getByText("Bebidas")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Buscar categoría"), { target: { value: "bebidas" } });
  expect(screen.queryByText("Alimentos")).toBeNull();
  expect(screen.getByText("Bebidas")).toBeInTheDocument();
});
