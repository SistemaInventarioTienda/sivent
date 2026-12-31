import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Page } from "./Page";
import { Button } from "../Button";

it("renders the title, description, actions and content", () => {
  const onClick = vi.fn();

  render(
    <Page
      title="Categorías"
      description="Gestión de categorías del sistema"
      actions={<Button onClick={onClick}>Agregar categoría</Button>}
    >
      <p>Contenido de categorías</p>
    </Page>,
  );

  const page = screen.getByRole("region", { name: "Categorías" });

  expect(within(page).getByRole("heading", { level: 1, name: "Categorías" })).toBeInTheDocument();
  expect(within(page).getByText("Gestión de categorías del sistema")).toBeInTheDocument();
  expect(within(page).getByText("Contenido de categorías")).toBeInTheDocument();

  fireEvent.click(within(page).getByRole("button", { name: "Agregar categoría" }));

  expect(onClick).toHaveBeenCalledOnce();
});

it("renders a page without optional description and actions", () => {
  render(
    <Page title="Inventario">
      <p>Productos disponibles</p>
    </Page>,
  );

  const page = screen.getByRole("region", { name: "Inventario" });

  expect(within(page).getByRole("heading", { level: 1, name: "Inventario" })).toBeInTheDocument();
  expect(within(page).getByText("Productos disponibles")).toBeInTheDocument();
  expect(within(page).queryByRole("button")).toBeNull();
});
