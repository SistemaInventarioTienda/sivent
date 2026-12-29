import { invoke } from "@tauri-apps/api/core";

export interface Datos {
  cedula: string;
  nombre: string;
  primero: string;
  segundo: string;
  telefono: string;
  correo: string;
  usuario: string;
  rol: string;
  activo: boolean;
}
export interface Usuario extends Datos {
  id: number;
  permisos: string[];
}
export interface Estado {
  inicial: boolean;
  cuenta: Usuario | null;
  modulos: string[];
}

export const api = {
  estado: () => invoke<Estado>("estado"),
  login: (usuario: string, clave: string, recordar: boolean) =>
    invoke<Estado>("login", { usuario, clave, recordar }),
  salir: () => invoke<void>("salir"),
  listar: () => invoke<Usuario[]>("listar"),
  crear: (datos: Datos, clave: string, inicial: boolean) =>
    invoke<void>("crear", { datos, clave, inicial }),
  editar: (id: number, datos: Datos) => invoke<void>("editar", { id, datos }),
  asignar: (id: number, lista: string[]) => invoke<void>("permisos", { id, lista }),
  cambiar: (actual: string, nueva: string) => invoke<void>("cambiar_clave", { actual, nueva }),
};

export function mensaje(error: unknown) {
  return typeof error === "string"
    ? error
    : "No se pudo conectar con SIVENT. Abre la aplicación de escritorio.";
}
