import { fireEvent, render, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import App from "./App";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const account = {
  id: 1,
  username: "ana",
  name: "Ana",
  first_surname: "Díaz",
  second_surname: "Pérez",
  identification: "123456789",
  phone: "88888888",
  email: "ana@example.com",
  permissions: ["Usuarios"],
  active: true,
  role: "Administrador",
};
const login = { initial: false, account: null, modules: [] };
const session = { ...login, account, modules: ["Usuarios"] };
const ipc = vi.mocked(invoke);

it("offers first administrator setup when the database is empty", async () => {
  ipc
    .mockResolvedValueOnce({ ...login, initial: true })
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(login);
  render(<App />);
  expect(await screen.findByText("Crear primer administrador")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Cédula"), {
    target: { value: "123456789" },
  });
  expect(screen.getByDisplayValue("1-2345-6789")).toBeInTheDocument();
  for (const [field, value] of Object.entries({
    Nombre: account.name,
    "Primer Apellido": account.first_surname,
    "Segundo Apellido": account.second_surname,
    Teléfono: account.phone,
    Correo: account.email,
    "Nombre de Usuario": account.username,
    "Contraseña nueva": "prueba",
    "Confirmar contraseña": "distinta",
  }))
    fireEvent.change(screen.getByLabelText(field), { target: { value } });
  fireEvent.click(screen.getByText("Crear administrador"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Las contraseñas no coinciden");
  fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
    target: { value: "prueba" },
  });
  fireEvent.click(screen.getByText("Crear administrador"));
  expect(await screen.findByText("Iniciar Sesión")).toBeInTheDocument();
  expect(ipc).toHaveBeenCalledWith("create", {
    initial: true,
    password: "prueba",
    data: expect.objectContaining({
      identification: account.identification,
      phone: account.phone,
      role: "Administrador",
      active: true,
    }),
  });
});

it("logs in, shows an empty home, searches users and logs out", async () => {
  ipc
    .mockResolvedValueOnce(login)
    .mockResolvedValueOnce(session)
    .mockResolvedValueOnce([account])
    .mockResolvedValueOnce(undefined);
  render(<App />);
  fireEvent.change(await screen.findByLabelText("Usuario"), {
    target: { value: "ana" },
  });
  fireEvent.change(screen.getByLabelText("Contraseña"), {
    target: { value: "prueba" },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Iniciar Sesión"));
  const buttonText = await screen.findByRole("button", { name: "Usuarios" });
  expect(ipc).toHaveBeenCalledWith("login", {
    username: "ana",
    password: "prueba",
    remember: true,
  });
  expect(screen.getByRole("main")).toBeEmptyDOMElement();
  fireEvent.click(buttonText);
  expect(await screen.findByText("1-2345-6789")).toBeInTheDocument();

  expect(screen.getByRole("button", { name: "Ver ana" })).toHaveClass("table-action--view");
  expect(screen.getByRole("button", { name: "Editar ana" })).toHaveClass("table-action--edit");

  expect(screen.queryByLabelText("Desactivar ana")).toBeNull();
  fireEvent.change(screen.getByLabelText("Buscar usuario"), {
    target: { value: "otro" },
  });
  expect(screen.getByText("No se encontraron usuarios.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
  expect(await screen.findByText("Iniciar Sesión")).toBeInTheDocument();
});

it("hides modules without permission", async () => {
  ipc.mockResolvedValueOnce({
    ...session,
    account: { ...account, permissions: [] },
  });

  render(<App />);
  await screen.findByRole("button", { name: "Inicio" });

  expect(screen.queryByRole("button", { name: "Usuarios" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Categorías" })).toBeNull();
});

it("opens the categories page when the user has permission", async () => {
  ipc
    .mockResolvedValueOnce({
      ...session,
      account: { ...account, permissions: ["Categorías"] },
      modules: ["Categorías"],
    })
    .mockResolvedValueOnce([
      {
        id: 1,
        name: "Alimentos",
        active: true,
        created_at: 1798646400,
        updated_at: null,
      },
    ])
    .mockResolvedValueOnce([]);

  render(<App />);

  const categoriesButton = await screen.findByRole("button", { name: "Categorías" });

  expect(screen.queryByRole("button", { name: "Usuarios" })).toBeNull();

  fireEvent.click(categoriesButton);

  expect(await screen.findByRole("heading", { name: "Categorías" })).toBeInTheDocument();

  expect(await screen.findByText("Alimentos")).toBeInTheDocument();

  expect(ipc).toHaveBeenCalledWith("list_categories", {
    search: null,
    active: null,
  });

  expect(ipc).toHaveBeenCalledWith("list_subcategories", {
    categoryId: null,
    search: null,
    active: null,
  });
});

it("collapses and expands the sidebar", async () => {
  ipc.mockResolvedValueOnce(session);
  render(<App />);

  const toggle = await screen.findByRole("button", { name: "Alternar menú" });
  const sidebar = screen.getByRole("complementary");
  const initiallyExpanded = window.innerWidth >= 1000;

  expect(toggle).toHaveAttribute("aria-controls", "app-sidebar");
  expect(sidebar).toHaveAttribute("id", "app-sidebar");
  expect(toggle).toHaveAttribute("aria-expanded", String(initiallyExpanded));

  fireEvent.click(toggle);

  expect(toggle).toHaveAttribute("aria-expanded", String(!initiallyExpanded));
  expect(screen.getByRole("button", { name: "Inicio" })).toBeInTheDocument();

  fireEvent.click(toggle);

  expect(toggle).toHaveAttribute("aria-expanded", String(initiallyExpanded));
});
