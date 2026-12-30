import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { beforeEach, expect, it, vi } from "vitest";
import { Ficha } from "../usuarios/Ficha";
import { separarNombre } from "./hacienda";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
beforeEach(() => {
  vi.mocked(invoke).mockReset();
});

it("separa nombres compuestos y deja los nombres incompletos para edición manual", () => {
  expect(separarNombre("  MARIA   JOSE MORA SOLIS  ")).toEqual({
    nombre: "MARIA JOSE",
    primero: "MORA",
    segundo: "SOLIS",
  });
  expect(separarNombre("MARIA MORA")).toBeNull();
});

it("consulta la cédula y conserva los campos escritos durante la consulta", async () => {
  let responder!: (valor: string) => void;
  vi.mocked(invoke).mockImplementation(
    () =>
      new Promise((resolve) => {
        responder = resolve as (valor: string) => void;
      }),
  );
  render(<Ficha inicial fin={() => {}} />);
  fireEvent.change(screen.getByLabelText("Cédula"), { target: { value: "123456789" } });
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith("consultar_identificacion", {
      identificacion: "123456789",
    }),
  );
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "MANUAL" } });
  responder("MARIA JOSE MORA SOLIS");
  await waitFor(() => expect(screen.getByLabelText("Primer Apellido")).toHaveValue("MORA"));
  expect(screen.getByLabelText("Nombre")).toHaveValue("MANUAL");
  expect(screen.getByLabelText("Segundo Apellido")).toHaveValue("SOLIS");
});

it("mantiene los campos editables si Hacienda falla", async () => {
  vi.mocked(invoke).mockRejectedValue("error");
  render(<Ficha inicial fin={() => {}} />);
  fireEvent.change(screen.getByLabelText("Cédula"), { target: { value: "123456789" } });
  expect(await screen.findByRole("status")).toHaveTextContent("Completa los datos manualmente");
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Ana" } });
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
});
