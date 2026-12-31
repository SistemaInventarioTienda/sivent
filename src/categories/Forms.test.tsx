import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { beforeEach, expect, it, vi } from "vitest";
import { CategoryForm } from "./CategoryForm";
import { SubcategoryForm } from "./SubcategoryForm";
import type { Category, Subcategory } from "./types";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

const ipc = vi.mocked(invoke);

const category: Category = {
  id: 1,
  name: "Alimentos",
  active: true,
  created_at: 1798646400,
  updated_at: null,
};

const inactiveCategory: Category = {
  id: 2,
  name: "Bebidas",
  active: false,
  created_at: 1798646400,
  updated_at: null,
};

const subcategory: Subcategory = {
  id: 1,
  category_id: 2,
  name: "Jugos",
  active: false,
  created_at: 1798646400,
  updated_at: null,
};

beforeEach(() => {
  ipc.mockReset();
  vi.clearAllMocks();
});

it("creates a category using the form data", async () => {
  const onComplete = vi.fn();

  ipc.mockResolvedValueOnce(1);

  render(<CategoryForm onComplete={onComplete} />);

  fireEvent.change(screen.getByLabelText("Nombre"), {
    target: { value: "Alimentos" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(ipc).toHaveBeenCalledWith("create_category", {
      data: {
        name: "Alimentos",
        active: true,
      },
    });
    expect(onComplete).toHaveBeenCalledOnce();
  });
});

it("edits an existing category", async () => {
  const onComplete = vi.fn();

  ipc.mockResolvedValueOnce(undefined);

  render(<CategoryForm category={category} onComplete={onComplete} />);

  expect(screen.getByLabelText("Nombre")).toHaveValue("Alimentos");

  fireEvent.change(screen.getByLabelText("Nombre"), {
    target: { value: "Alimentos básicos" },
  });

  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Estado" }));
  fireEvent.click(screen.getByRole("option", { name: "Inactivo" }));

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(ipc).toHaveBeenCalledWith("edit_category", {
      id: 1,
      data: {
        name: "Alimentos básicos",
        active: false,
      },
    });
    expect(onComplete).toHaveBeenCalledOnce();
  });
});

it("renders a category in read-only mode", () => {
  const close = vi.fn();

  render(<CategoryForm category={category} readOnly close={close} onComplete={vi.fn()} />);

  expect(screen.getByLabelText("Nombre")).toHaveAttribute("readonly");
  expect(screen.getByRole("combobox", { name: "Estado" })).toHaveAttribute("aria-disabled", "true");
  expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));

  expect(close).toHaveBeenCalledOnce();
  expect(ipc).not.toHaveBeenCalled();
});

it("creates a subcategory using an active category", async () => {
  const onComplete = vi.fn();

  ipc.mockResolvedValueOnce(1);

  render(
    <SubcategoryForm
      categories={[category, inactiveCategory]}
      defaultCategoryId={1}
      onComplete={onComplete}
    />,
  );

  expect(screen.queryByLabelText("Categoría")).toBeNull();

  fireEvent.change(screen.getByLabelText("Nombre"), {
    target: { value: "Granos básicos" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(ipc).toHaveBeenCalledWith("create_subcategory", {
      data: {
        category_id: 1,
        name: "Granos básicos",
        active: true,
      },
    });
    expect(onComplete).toHaveBeenCalledOnce();
  });
});

it("preserves an inactive parent category when editing a subcategory", async () => {
  const onComplete = vi.fn();

  ipc.mockResolvedValueOnce(undefined);

  render(
    <SubcategoryForm
      subcategory={subcategory}
      categories={[category, inactiveCategory]}
      onComplete={onComplete}
    />,
  );

  expect(screen.queryByLabelText("Categoría")).toBeNull();
  expect(screen.getByRole("combobox", { name: "Estado" })).toHaveTextContent("Inactivo");

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(ipc).toHaveBeenCalledWith("edit_subcategory", {
      id: 1,
      data: {
        category_id: 2,
        name: "Jugos",
        active: false,
      },
    });
    expect(onComplete).toHaveBeenCalledOnce();
  });
});

it("displays backend validation errors", async () => {
  const onComplete = vi.fn();

  ipc.mockRejectedValueOnce("Ya existe una categoría con ese nombre.");

  render(<CategoryForm onComplete={onComplete} />);

  fireEvent.change(screen.getByLabelText("Nombre"), {
    target: { value: "Alimentos" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  await waitFor(() => {
    expect(toast.warning).toHaveBeenCalledWith("Ya existe una categoría con ese nombre.");
  });

  expect(screen.queryByRole("alert")).toBeNull();
  expect(onComplete).not.toHaveBeenCalled();
});
