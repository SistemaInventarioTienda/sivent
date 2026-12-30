import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Sidebar } from "./Sidebar";

it("navigates between available pages", () => {
  const onNavigate = vi.fn();

  const { rerender } = render(
    <Sidebar
      activePage="home"
      permissions={["Usuarios"]}
      onNavigate={onNavigate}
      onLogout={vi.fn()}
    />,
  );

  expect(screen.getByRole("button", { name: "Inicio" })).toHaveAttribute("aria-current", "true");

  fireEvent.click(screen.getByRole("button", { name: "Usuarios" }));

  expect(onNavigate).toHaveBeenCalledWith("users");

  rerender(
    <Sidebar
      activePage="users"
      permissions={["Usuarios"]}
      onNavigate={onNavigate}
      onLogout={vi.fn()}
    />,
  );

  expect(screen.getByRole("button", { name: "Usuarios" })).toHaveAttribute("aria-current", "true");

  fireEvent.click(screen.getByRole("button", { name: "Inicio" }));

  expect(onNavigate).toHaveBeenCalledWith("home");
});

it("hides pages without permission", () => {
  render(<Sidebar activePage="home" permissions={[]} onNavigate={vi.fn()} onLogout={vi.fn()} />);

  expect(screen.getByRole("button", { name: "Inicio" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Usuarios" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Categorías" })).toBeNull();
});

it("navigates to categories when the user has permission", () => {
  const onNavigate = vi.fn();

  render(
    <Sidebar
      activePage="home"
      permissions={["Categorías"]}
      onNavigate={onNavigate}
      onLogout={vi.fn()}
    />,
  );

  expect(screen.queryByRole("button", { name: "Usuarios" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Categorías" }));

  expect(onNavigate).toHaveBeenCalledWith("categories");
});

it("requests logout when the logout button is clicked", () => {
  const onLogout = vi.fn();

  render(<Sidebar activePage="home" permissions={[]} onNavigate={vi.fn()} onLogout={onLogout} />);

  fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

  expect(onLogout).toHaveBeenCalledOnce();
});
