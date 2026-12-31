import { toast } from "sonner";
import type { CatalogSelection } from "./types";

const successMessages = {
  add: "registrada",
  edit: "actualizada",
  activate: "reactivada",
  deactivate: "desactivada",
} as const;

const warningMessages = [
  "Ya existe una categoría con ese nombre.",
  "Ya existe una subcategoría con ese nombre.",
  "No puedes desactivar una categoría con subcategorías activas.",
  "La categoría seleccionada debe existir y estar activa.",
];

export function notifyCatalogSuccess(selection: CatalogSelection) {
  const entity = selection.entity === "category" ? "Categoría" : "Subcategoría";

  toast.success(`${entity} ${successMessages[selection.action]} correctamente.`);
}

export function notifyCatalogError(message: string) {
  if (warningMessages.includes(message)) {
    toast.warning(message);
    return;
  }

  toast.error(message);
}
