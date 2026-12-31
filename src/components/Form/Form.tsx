import { useState, type ReactNode } from "react";
import { errorMessage } from "../../common/errorMessage";
import { Button } from "../Button";

export type Action = (f: FormData) => Promise<void>;
export function Form({
  children,
  onSave,
  onCancel,
  noValidate,
  onError,
  buttonText = "Guardar",
}: {
  children: ReactNode;
  onSave?: Action;
  onCancel?: () => void;
  noValidate?: boolean;
  onError?: (message: string) => void;
  buttonText?: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate={noValidate}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!onSave || busy) return;
        setBusy(true);
        setError("");
        try {
          await onSave(new FormData(e.currentTarget));
        } catch (err) {
          const message = errorMessage(err);

          if (onError) {
            onError(message);
          } else {
            setError(message);
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <footer>
        {onCancel && (
          <Button disabled={busy} variant="secondary" onClick={onCancel}>
            {onSave ? "Cancelar" : "Cerrar"}
          </Button>
        )}
        {onSave && (
          <Button disabled={busy} type="submit">
            {busy ? "Procesando…" : buttonText}
          </Button>
        )}
      </footer>
    </form>
  );
}
