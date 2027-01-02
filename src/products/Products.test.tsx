import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import App from "../App";
import { cents } from "./ProductForm";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);
const product = {
  id: 1,
  name: "Café",
  barcode: "00123",
  description: "",
  subcategory_id: 1,
  purchase_cents: 125,
  sale_cents: 205,
  stock_hundredths: 125,
  active: true,
  has_image: false,
};
const catalog = {
  products: [
    product,
    { ...product, id: 2, name: "Pan", barcode: "445", subcategory_id: 2, active: false },
  ],
  classifications: [
    { id: 1, name: "Molido", category: "Bebidas", category_id: 1, active: true },
    { id: 2, name: "Integral", category: "Panadería", category_id: 2, active: true },
  ],
};

async function open() {
  ipc
    .mockReset()
    .mockResolvedValueOnce({ account: { id: 1, permissions: ["Productos"] } })
    .mockResolvedValueOnce(catalog);
  render(<App />);
  fireEvent.click(await screen.findByLabelText("Productos"));
  await screen.findByText("Café");
}

it("filters by barcode, name, state and classification", async () => {
  await open();
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "001" } });
  expect(screen.getByText("Café")).toBeVisible();
  fireEvent.change(search, { target: { value: "pan" } });
  expect(screen.queryByText("Pan")).toBeNull();
  fireEvent.change(screen.getByLabelText(/Estado/), { target: { value: "all" } });
  expect(screen.getByText("Pan")).toBeVisible();
  fireEvent.change(search, { target: { value: "" } });
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Categoría" }));
  fireEvent.click(await screen.findByRole("option", { name: "Bebidas" }));
  expect(screen.queryByText("Pan")).toBeNull();
  expect(screen.getByText("Café")).toBeVisible();
});

it("generates a code and saves prices as integer cents", async () => {
  await open();
  ipc
    .mockResolvedValueOnce("2012345678903")
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(catalog);
  fireEvent.click(screen.getByLabelText("Editar Café"));
  fireEvent.click(screen.getByLabelText("Generar código de barras"));
  await screen.findByDisplayValue("2012345678903");
  fireEvent.change(screen.getByLabelText(/Precio de venta/), { target: { value: "15,07" } });
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(() =>
    expect(ipc).toHaveBeenCalledWith("edit_product", {
      id: 1,
      data: expect.objectContaining({
        purchase_cents: 125,
        sale_cents: 1507,
        barcode: "2012345678903",
        subcategory_id: 1,
      }),
    }),
  );
});

it("shows dependency errors without closing the dialog", async () => {
  await open();
  ipc.mockRejectedValueOnce("El producto tiene existencias.");
  fireEvent.click(screen.getByLabelText("Desactivar Café"));
  fireEvent.click(screen.getByText("Desactivar"));
  expect(await screen.findByRole("alert")).toHaveTextContent("El producto tiene existencias.");
  expect(ipc).toHaveBeenCalledWith("set_product_active", { id: 1, active: false });
});

it("rejects invalid amounts without rounding", () => {
  expect(cents("1.01")).toBe(101);
  expect(cents("0,1")).toBe(10);
  for (const text of ["0", "-5", "2.345", "1e2", ""]) expect(() => cents(text)).toThrow();
});

it("requires an active classification before creating a product", async () => {
  await open();
  ipc.mockResolvedValueOnce(undefined).mockResolvedValueOnce(catalog);
  fireEvent.click(screen.getByText("Agregar producto"));
  for (const [label, value] of [
    ["Nombre", "Naranja"],
    ["Precio de compra (₡)", "1,01"],
    ["Precio de venta (₡)", "2"],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByText("Guardar"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Selecciona la categoría");
  for (const [name, option] of [
    ["Categoría", "Bebidas"],
    ["Subcategoría", "Molido"],
  ] as const) {
    fireEvent.mouseDown(screen.getByRole("combobox", { name }));
    fireEvent.click(await screen.findByRole("option", { name: option }));
  }
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(() =>
    expect(ipc).toHaveBeenCalledWith("create_product", {
      data: {
        name: "Naranja",
        description: "",
        purchase_cents: 101,
        sale_cents: 200,
        barcode: "",
        subcategory_id: 1,
        image: null,
      },
    }),
  );
});
