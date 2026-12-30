import { fireEvent, render, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import App from "./App";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const cuenta = {
  id: 1,
  usuario: "ana",
  nombre: "Ana",
  primero: "Díaz",
  segundo: "Pérez",
  cedula: "123456789",
  telefono: "88888888",
  correo: "ana@example.com",
  permisos: ["Usuarios"],
  activo: true,
  rol: "Administrador",
};
const login = { inicial: false, cuenta: null, modulos: [] };
const sesion = { ...login, cuenta, modulos: ["Usuarios"] };
const ipc = vi.mocked(invoke);

it("ofrece crear el primer administrador en una base vacía", async () => {
  ipc
    .mockResolvedValueOnce({ ...login, inicial: true })
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(login);
  render(<App />);
  expect(await screen.findByText("Crear primer administrador")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Cédula"), { target: { value: "123456789" } });
  expect(screen.getByDisplayValue("1-2345-6789")).toBeInTheDocument();
  for (const [campo, value] of Object.entries({
    Nombre: cuenta.nombre,
    "Primer Apellido": cuenta.primero,
    "Segundo Apellido": cuenta.segundo,
    Teléfono: cuenta.telefono,
    Correo: cuenta.correo,
    "Nombre de Usuario": cuenta.usuario,
    "Contraseña nueva": "prueba",
    "Confirmar contraseña": "distinta",
  }))
    fireEvent.change(screen.getByLabelText(campo), { target: { value } });
  fireEvent.click(screen.getByText("Crear administrador"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Las contraseñas no coinciden");
  fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "prueba" } });
  fireEvent.click(screen.getByText("Crear administrador"));
  expect(await screen.findByText("Iniciar Sesión")).toBeInTheDocument();
  expect(ipc).toHaveBeenCalledWith("crear", {
    inicial: true,
    clave: "prueba",
    datos: expect.objectContaining({
      cedula: cuenta.cedula,
      telefono: cuenta.telefono,
      rol: "Administrador",
      activo: true,
    }),
  });
});

it("inicia sesión, deja inicio vacío y permite buscar usuarios y salir", async () => {
  ipc
    .mockResolvedValueOnce(login)
    .mockResolvedValueOnce(sesion)
    .mockResolvedValueOnce([cuenta])
    .mockResolvedValueOnce(undefined);
  render(<App />);
  fireEvent.change(await screen.findByLabelText("Usuario"), { target: { value: "ana" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "prueba" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("Iniciar Sesión"));
  const boton = await screen.findByRole("button", { name: "Usuarios" });
  expect(ipc).toHaveBeenCalledWith("login", { usuario: "ana", clave: "prueba", recordar: true });
  expect(screen.getByRole("main")).toBeEmptyDOMElement();
  fireEvent.click(boton);
  expect(await screen.findByText("1-2345-6789")).toBeInTheDocument();
  expect(screen.queryByLabelText("Desactivar ana")).toBeNull();
  fireEvent.change(screen.getByLabelText("Buscar usuario"), { target: { value: "otro" } });
  expect(screen.getByText("No se encontraron usuarios.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));
  expect(await screen.findByText("Iniciar Sesión")).toBeInTheDocument();
});

it("oculta Usuarios cuando falta el permiso", async () => {
  ipc.mockResolvedValueOnce({ ...sesion, cuenta: { ...cuenta, permisos: [] } });
  render(<App />);
  await screen.findByRole("button", { name: "Inicio" });
  expect(screen.queryByRole("button", { name: "Usuarios" })).toBeNull();
});
