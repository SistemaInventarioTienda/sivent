import { Form } from "../components/Form";
import { Modal } from "../components/Modal";
import { formatIdentification } from "../users/formatIdentification";
import { api } from "./api";
import { CustomerForm } from "./CustomerForm";
import { fullName, type Selection } from "./types";

export function Editor({
  selection,
  close,
  onComplete,
}: {
  selection: Selection;
  close: () => void;
  onComplete: () => void;
}) {
  const customer = selection.customer;
  const toggleLabel = customer?.active ? "Desactivar" : "Activar";
  return selection.action === "toggle" && customer ? (
    <Modal title={toggleLabel + " cliente"} onClose={close}>
      <Form
        onCancel={close}
        buttonText={toggleLabel}
        onSave={async () => {
          await api.setActive(customer.id, !customer.active);
          onComplete();
        }}
      >
        <p>
          ¿Quieres {toggleLabel.toLowerCase()} a {fullName(customer)} (
          {formatIdentification(customer.identification)})?
        </p>
      </Form>
    </Modal>
  ) : (
    <Modal
      fullWidth
      title={
        selection.action === "view"
          ? "Detalle del cliente"
          : customer
            ? "Editar cliente"
            : "Agregar cliente"
      }
      onClose={close}
    >
      <CustomerForm
        customer={customer}
        readOnly={selection.action === "view"}
        close={close}
        onComplete={onComplete}
      />
    </Modal>
  );
}
