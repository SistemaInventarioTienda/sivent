import type { Customer } from "./api";

export type Selection =
  | { action: "add"; customer?: undefined }
  | { action: "view" | "edit" | "toggle"; customer: Customer };

export function fullName(customer: Customer) {
  return [customer.name, customer.first_surname, customer.second_surname].join(" ");
}
