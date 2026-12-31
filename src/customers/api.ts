import { invoke } from "@tauri-apps/api/core";

export type CustomerData = {
  identification: string;
  name: string;
  first_surname: string;
  second_surname: string;
  address: string;
  phones: string[];
};
export type Customer = CustomerData & { id: number; active: boolean };

export const api = {
  list: () => invoke<Customer[]>("list_customers"),
  create: (data: CustomerData) => invoke<void>("create_customer", { data }),
  edit: (id: number, data: CustomerData) => invoke<void>("edit_customer", { id, data }),
  setActive: (id: number, active: boolean) => invoke<void>("set_customer_active", { id, active }),
};
