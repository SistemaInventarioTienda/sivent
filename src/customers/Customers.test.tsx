import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import App from "../App";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);
const data = {
  identification: "123456789",
  name: "Ana",
  first_surname: "Díaz",
  second_surname: "Mora",
  address: "Cariari",
  phones: ["88888888", "22222222"],
};
const customer = { ...data, id: 3, active: true };

async function open() {
  ipc
    .mockResolvedValueOnce({ account: { id: 2, permissions: ["Clientes"] }, modules: ["Clientes"] })
    .mockResolvedValueOnce([
      customer,
      {
        ...customer,
        id: 4,
        active: false,
        name: "Juan",
        identification: "987654321",
        phones: ["99999999"],
      },
    ]);
  render(<App />);
  fireEvent.click(await screen.findByLabelText("Clientes"));
  await screen.findByText("2222-2222");
}
function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

it("filters active customers and finds secondary phones and accented names", async () => {
  await open();
  expect(screen.getByRole("region", { name: "Clientes" })).toHaveClass("page");
  expect(screen.getByLabelText("Ver Ana Díaz Mora")).toHaveClass("table-action--view");
  expect(screen.getByLabelText("Editar Ana Díaz Mora")).toHaveClass("table-action--edit");
  expect(screen.getByLabelText("Desactivar Ana Díaz Mora")).toHaveClass("table-action--deactivate");
  expect(screen.queryByText("Juan Díaz Mora")).toBeNull();
  expect(screen.queryByText("Cariari")).toBeNull();
  change("Estado", "all");
  expect(screen.getByText("Juan Díaz Mora")).toBeInTheDocument();
  change("Buscar cliente", "2222-2222");
  expect(screen.queryByText("Juan Díaz Mora")).toBeNull();
  change("Buscar cliente", "ana diaz");
  fireEvent.click(screen.getByLabelText("Ver Ana Díaz Mora"));
  expect(screen.getByDisplayValue("Cariari")).toHaveAttribute("readonly");
});

it("allows manual registration after a failed lookup", async () => {
  await open();
  ipc.mockRejectedValueOnce("offline").mockResolvedValueOnce(undefined).mockResolvedValueOnce([]);
  fireEvent.click(screen.getByText("Agregar Cliente"));
  change("Cédula", data.identification);
  expect(await screen.findByRole("status", {}, { timeout: 2500 })).toHaveTextContent("manualmente");
  change("Nombre", data.name);
  change("Primer Apellido", data.first_surname);
  change("Segundo Apellido", data.second_surname);
  change("Dirección", data.address);
  change("Teléfono 1", data.phones[0]);
  fireEvent.click(screen.getByText("Agregar teléfono"));
  change("Teléfono 2", data.phones[1]);
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(() => expect(ipc).toHaveBeenCalledWith("create_customer", { data }));
});

it("limits added phones to eight digits in the field and the saved data", async () => {
  await open();
  ipc.mockResolvedValueOnce(undefined).mockResolvedValueOnce([]);
  fireEvent.click(screen.getByLabelText("Editar Ana Díaz Mora"));
  fireEvent.click(screen.getByText("Agregar teléfono"));
  change("Teléfono 3", "abc");
  expect(screen.getByLabelText("Teléfono 3")).toHaveValue("");
  change("Teléfono 3", "1234-5678");
  change("Teléfono 3", "1234-56789");
  expect(screen.getByLabelText("Teléfono 3")).toHaveValue("1234-5678");
  change("Teléfono 3", "87a65 B4321-00");
  expect(screen.getByLabelText("Teléfono 3")).toHaveValue("8765-4321");
  fireEvent.click(screen.getByText("Guardar"));
  await waitFor(() =>
    expect(ipc).toHaveBeenCalledWith("edit_customer", {
      id: 3,
      data: { ...data, phones: [...data.phones, "87654321"] },
    }),
  );
});

it("preserves edits on duplicate phone errors", async () => {
  await open();
  ipc.mockRejectedValueOnce("El teléfono 22222222 ya pertenece a otro cliente.");
  fireEvent.click(screen.getByLabelText("Editar Ana Díaz Mora"));
  fireEvent.click(screen.getByLabelText("Quitar teléfono 1"));
  change("Dirección", "Limón");
  fireEvent.click(screen.getByText("Guardar"));
  expect(await screen.findByRole("alert")).toHaveTextContent("22222222");
  expect(screen.getByDisplayValue("Limón")).toBeInTheDocument();
  expect(ipc).toHaveBeenCalledWith("edit_customer", {
    id: 3,
    data: { ...data, address: "Limón", phones: ["22222222"] },
  });
});

it("confirms reactivation in the inactive filter", async () => {
  await open();
  change("Estado", "inactive");
  ipc.mockResolvedValueOnce(undefined).mockResolvedValueOnce([]);
  fireEvent.click(screen.getByLabelText("Activar Juan Díaz Mora"));
  fireEvent.click(screen.getByText("Activar"));
  await waitFor(() =>
    expect(ipc).toHaveBeenCalledWith("set_customer_active", { id: 4, active: true }),
  );
});
