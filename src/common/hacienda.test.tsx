import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { beforeEach, expect, it, vi } from "vitest";
import { UserForm } from "../users/UserForm";
import { splitName } from "./hacienda";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
beforeEach(() => {
  vi.mocked(invoke).mockReset();
});

it("splits compound names and leaves incomplete names for manual entry", () => {
  expect(splitName("  MARIA   JOSE MORA SOLIS  ")).toEqual({
    name: "MARIA JOSE",
    first_surname: "MORA",
    second_surname: "SOLIS",
  });
  expect(splitName("MARIA MORA")).toBeNull();
});

it("looks up identification without overwriting manual input", async () => {
  let respond!: (value: string) => void;
  vi.mocked(invoke).mockImplementation(
    () =>
      new Promise((resolve) => {
        respond = resolve as (value: string) => void;
      }),
  );
  render(<UserForm initial onComplete={() => {}} />);
  fireEvent.change(screen.getByLabelText("Cédula"), { target: { value: "123456789" } });
  await waitFor(() =>
    expect(invoke).toHaveBeenCalledWith("lookup_identification", {
      identification: "123456789",
    }),
  );
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "MANUAL" } });
  respond("MARIA JOSE MORA SOLIS");
  await waitFor(() => expect(screen.getByLabelText("Primer Apellido")).toHaveValue("MORA"));
  expect(screen.getByLabelText("Nombre")).toHaveValue("MANUAL");
  expect(screen.getByLabelText("Segundo Apellido")).toHaveValue("SOLIS");
});

it("keeps fields editable when Hacienda fails", async () => {
  vi.mocked(invoke).mockRejectedValue("error");
  render(<UserForm initial onComplete={() => {}} />);
  fireEvent.change(screen.getByLabelText("Cédula"), { target: { value: "123456789" } });
  expect(await screen.findByRole("status")).toHaveTextContent("Completa los datos manualmente");
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Ana" } });
  expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
});
