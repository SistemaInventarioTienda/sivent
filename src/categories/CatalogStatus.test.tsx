import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, expect, it, vi } from "vitest";
import Categories from "./Categories";
import { ipc, food, grains, mockCatalog } from "./catalogTestFixtures";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

beforeEach(() => {
  ipc.mockReset();
  vi.clearAllMocks();
});

it("deactivates and reactivates a category", async () => {
  mockCatalog([food], []);

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([{ ...food, active: false }], []);

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([food], []);

  render(<Categories />);

  fireEvent.click(await screen.findByRole("button", { name: "Desactivar Alimentos" }));

  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Desactivar" }));

  await waitFor(() => expect(screen.queryByText("Alimentos")).toBeNull());
  fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "all" } });
  const reactivate = await screen.findByRole("button", {
    name: "Reactivar Alimentos",
  });

  expect(screen.getByText("INACTIVO")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("edit_category", {
    id: 1,
    data: {
      name: "Alimentos",
      active: false,
    },
  });

  fireEvent.click(reactivate);

  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Reactivar" }));

  expect(await screen.findByRole("button", { name: "Desactivar Alimentos" })).toBeInTheDocument();
  expect(screen.getByText("ACTIVO")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("edit_category", {
    id: 1,
    data: {
      name: "Alimentos",
      active: true,
    },
  });
});

it("deactivates and reactivates a subcategory", async () => {
  mockCatalog([food], [grains]);

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([food], [{ ...grains, active: false }]);

  ipc.mockResolvedValueOnce(undefined);
  mockCatalog([food], [grains]);

  render(<Categories />);

  fireEvent.click(await screen.findByRole("button", { name: "Subcategorías de Alimentos" }));

  const panel = screen.getByRole("region", {
    name: "Subcategorías de Alimentos",
  });

  fireEvent.click(within(panel).getByRole("button", { name: "Desactivar Granos básicos" }));

  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Desactivar" }));

  const reactivate = await within(panel).findByRole("button", {
    name: "Reactivar Granos básicos",
  });

  expect(within(panel).getByText("INACTIVO")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("edit_subcategory", {
    id: 1,
    data: {
      category_id: 1,
      name: "Granos básicos",
      active: false,
    },
  });

  fireEvent.click(reactivate);

  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Reactivar" }));

  expect(
    await within(panel).findByRole("button", { name: "Desactivar Granos básicos" }),
  ).toBeInTheDocument();

  expect(within(panel).getByText("ACTIVO")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("edit_subcategory", {
    id: 1,
    data: {
      category_id: 1,
      name: "Granos básicos",
      active: true,
    },
  });
});

it("prevents adding subcategories to an inactive category", async () => {
  mockCatalog([{ ...food, active: false }], []);

  render(<Categories />);

  fireEvent.change(await screen.findByLabelText("Estado"), { target: { value: "inactive" } });
  fireEvent.click(await screen.findByRole("button", { name: "Subcategorías de Alimentos" }));

  const panel = screen.getByRole("region", {
    name: "Subcategorías de Alimentos",
  });

  expect(within(panel).getByRole("button", { name: "Agregar subcategoría" })).toBeDisabled();
  expect(within(panel).getByText("No se encontraron subcategorías.")).toBeInTheDocument();
});

it("keeps the confirmation open when category deactivation fails", async () => {
  mockCatalog([food], [grains]);

  ipc.mockRejectedValueOnce("No puedes desactivar una categoría con subcategorías activas.");

  render(<Categories />);

  fireEvent.click(await screen.findByRole("button", { name: "Desactivar Alimentos" }));

  const dialog = screen.getByRole("dialog");

  fireEvent.click(within(dialog).getByRole("button", { name: "Desactivar" }));

  await waitFor(() => {
    expect(toast.warning).toHaveBeenCalledWith(
      "No puedes desactivar una categoría con subcategorías activas.",
    );
  });

  expect(within(dialog).queryByRole("alert")).toBeNull();

  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(ipc).toHaveBeenCalledTimes(3);

  fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("ACTIVO")).toBeInTheDocument();
});

it("retries loading the catalog after an error", async () => {
  ipc.mockRejectedValueOnce("No se pudo cargar el catálogo.");
  ipc.mockResolvedValueOnce([]);

  mockCatalog([], []);

  render(<Categories />);

  expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo cargar el catálogo.");

  expect(screen.getByRole("button", { name: "Agregar categoría" })).toBeDisabled();

  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

  await waitFor(() => {
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("No se encontraron categorías.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar categoría" })).toBeEnabled();
  });
});
