import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DataTable } from "./DataTable";
import { PasswordField } from "./Fields";
import { Form } from "./Form";

it("sorts and filters products across pages without requiring row actions", () => {
  const products = ["Café", "Arroz", "Sal", "Pan", "Leche", "Té"].map((name) => ({ name }));
  render(
    <DataTable
      data={products}
      columns={[{ field: "name", label: "Producto" }]}
      rowKey={(product) => product.name}
      searchLabel="Buscar producto"
      matches={(product, term) => product.name.toLowerCase().includes(term)}
      emptyMessage="Sin productos"
    />,
  );
  expect(screen.queryByText("Acciones")).toBeNull();
  const sort = screen.getByRole("button", { name: "Producto" });
  fireEvent.click(sort);
  expect(screen.getAllByRole("cell")[0]).toHaveTextContent("Arroz");
  fireEvent.click(sort);
  expect(screen.getAllByRole("cell")[0]).toHaveTextContent("Té");
  fireEvent.click(screen.getByLabelText("Siguiente"));
  expect(screen.getAllByRole("cell")).toHaveLength(1);
  expect(screen.getByRole("cell")).toHaveTextContent("Arroz");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: " CAFÉ " } });
  expect(screen.getByRole("cell")).toHaveTextContent("Café");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(screen.getByLabelText("Anterior")).toBeDisabled();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "10" } });
  expect(screen.getAllByRole("cell")).toHaveLength(6);
  expect(screen.getByLabelText("Siguiente")).toBeDisabled();
});

it("toggles password visibility without submitting the form", () => {
  const save = vi.fn();
  render(
    <Form onSave={save}>
      <PasswordField name="password" text="Clave" />
    </Form>,
  );
  const input = screen.getByLabelText("Clave");
  fireEvent.change(input, { target: { value: "prueba" } });
  fireEvent.click(screen.getByLabelText("Mostrar Clave"));
  expect(input).toHaveAttribute("type", "text");
  fireEvent.click(screen.getByLabelText("Ocultar Clave"));
  expect(input).toHaveAttribute("type", "password");
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Guardar"));
  expect(save.mock.calls[0][0].get("password")).toBe("prueba");
});
