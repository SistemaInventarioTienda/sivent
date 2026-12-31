import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { expect, it, vi } from "vitest";
import Users from "./Users";
import type { User } from "./api";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

it("filters users by status and combines the filter with search", async () => {
  const user: User = {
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
  vi.mocked(invoke).mockResolvedValueOnce([
    user,
    { ...user, id: 2, username: "juan", name: "Juan", identification: "987654321", active: false },
  ]);
  render(<Users account={user} modules={[]} refresh={() => {}} />);
  expect(await screen.findByText("ana")).toBeInTheDocument();
  const filter = screen.getByLabelText("Estado");
  expect(filter).toHaveValue("active");
  expect(screen.queryByText("juan")).toBeNull();
  fireEvent.change(filter, { target: { value: "inactive" } });
  expect(screen.queryByText("ana")).toBeNull();
  expect(screen.getByText("juan")).toBeInTheDocument();
  fireEvent.change(filter, { target: { value: "all" } });
  expect(screen.getByText("ana")).toBeInTheDocument();
  expect(screen.getByText("juan")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Buscar usuario"), { target: { value: "juan" } });
  expect(screen.queryByText("ana")).toBeNull();
  expect(screen.getByText("juan")).toBeInTheDocument();
});
