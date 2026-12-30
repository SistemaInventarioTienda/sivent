import { invoke } from "@tauri-apps/api/core";

export interface UserData {
  identification: string;
  name: string;
  first_surname: string;
  second_surname: string;
  phone: string;
  email: string;
  username: string;
  role: string;
  active: boolean;
}
export interface User extends UserData {
  id: number;
  permissions: string[];
}
export interface AppState {
  initial: boolean;
  account: User | null;
  modules: string[];
}

export const api = {
  state: () => invoke<AppState>("state"),
  login: (username: string, password: string, remember: boolean) =>
    invoke<AppState>("login", { username, password, remember }),
  logout: () => invoke<void>("logout"),
  list: () => invoke<User[]>("list"),
  create: (data: UserData, password: string, initial: boolean) =>
    invoke<void>("create", { data, password, initial }),
  edit: (id: number, data: UserData) => invoke<void>("edit", { id, data }),
  assign: (id: number, list: string[]) => invoke<void>("permissions", { id, list }),
  change: (current: string, newPassword: string) =>
    invoke<void>("change_password", { current, newPassword }),
};

export function errorMessage(error: unknown) {
  return typeof error === "string"
    ? error
    : "No se pudo conectar con SIVENT. Abre la aplicación de escritorio.";
}
