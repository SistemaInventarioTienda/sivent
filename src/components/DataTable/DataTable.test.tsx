import { fireEvent, render, screen } from "@testing-library/react";
import { useState, type Key } from "react";
import { expect, it } from "vitest";
import { DataTable } from "./DataTable";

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
  const column = screen.getByRole("columnheader", { name: "Producto" });

  expect(column).toHaveAttribute("aria-sort", "none");

  fireEvent.click(sort);
  expect(column).toHaveAttribute("aria-sort", "ascending");
  expect(screen.getAllByRole("cell")[0]).toHaveTextContent("Arroz");

  fireEvent.click(sort);
  expect(column).toHaveAttribute("aria-sort", "descending");
  expect(screen.getAllByRole("cell")[0]).toHaveTextContent("Té");
  expect(screen.getByText("Mostrando 1–5 de 6 registros")).toBeInTheDocument();

  fireEvent.click(screen.getByLabelText("Siguiente"));
  expect(screen.getAllByRole("cell")).toHaveLength(1);
  expect(screen.getByRole("cell")).toHaveTextContent("Arroz");
  expect(screen.getByText("Mostrando 6–6 de 6 registros")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Página 1" }));
  expect(screen.getAllByRole("cell")).toHaveLength(5);
  expect(screen.getByLabelText("Anterior")).toBeDisabled();

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: " CAFÉ " } });
  expect(screen.getByRole("cell")).toHaveTextContent("Café");
  expect(screen.getByText("Mostrando 1–1 de 1 registros")).toBeInTheDocument();

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(screen.getByLabelText("Anterior")).toBeDisabled();

  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Registros por página" }));
  fireEvent.click(screen.getByRole("option", { name: "10" }));

  expect(screen.getAllByRole("cell")).toHaveLength(6);
  expect(screen.getByText("Mostrando 1–6 de 6 registros")).toBeInTheDocument();
  expect(screen.getByLabelText("Siguiente")).toBeDisabled();
});

function ExpandableTable() {
  const [expandedKey, setExpandedKey] = useState<Key>();

  const data = [
    { id: 1, name: "Alimentos" },
    { id: 2, name: "Bebidas" },
  ];

  return (
    <DataTable
      data={data}
      columns={[{ field: "name", label: "Nombre" }]}
      rowKey={(row) => row.id}
      searchLabel="Buscar categoría"
      matches={(row, term) => row.name.toLowerCase().includes(term)}
      emptyMessage="Sin categorías"
      rowExpansion={{
        expandedKey,
        onChange: setExpandedKey,
        getLabel: (row) => `Subcategorías de ${row.name}`,
      }}
      renderExpandedRow={(row) => <p>Detalles de {row.name}</p>}
    />
  );
}

it("expands and collapses individual rows", () => {
  render(<ExpandableTable />);

  const food = screen.getByRole("button", { name: "Subcategorías de Alimentos" });
  const drinks = screen.getByRole("button", { name: "Subcategorías de Bebidas" });

  expect(food).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("Detalles de Alimentos")).toBeNull();

  fireEvent.click(food);

  expect(food).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("Detalles de Alimentos")).toBeInTheDocument();

  fireEvent.click(drinks);

  expect(food).toHaveAttribute("aria-expanded", "false");
  expect(drinks).toHaveAttribute("aria-expanded", "true");
  expect(screen.queryByText("Detalles de Alimentos")).toBeNull();
  expect(screen.getByText("Detalles de Bebidas")).toBeInTheDocument();

  fireEvent.click(drinks);

  expect(drinks).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("Detalles de Bebidas")).toBeNull();
});
