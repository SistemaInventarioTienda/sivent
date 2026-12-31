import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PasswordField } from "./Fields";
import { Form } from "../Form";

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
