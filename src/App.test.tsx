import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("Muestra el encabezado de bienvenida", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("Tiene el campo para escribir el nombre", () => {
    render(<App />);
    expect(screen.getByPlaceholderText("Enter a name...")).toBeInTheDocument();
  });
});
