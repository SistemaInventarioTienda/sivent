import { invoke } from "@tauri-apps/api/core";

export type Classification = {
  id: number;
  name: string;
  category_id: number;
  category: string;
  active: boolean;
};
export type ProductData = {
  name: string;
  description: string;
  barcode: string;
  subcategory_id: number;
  purchase_cents: number;
  sale_cents: number;
};
export type Product = ProductData & {
  id: number;
  stock_hundredths: number;
  active: boolean;
  has_image: boolean;
};
export type Catalog = { products: Product[]; classifications: Classification[] };
export type Selection =
  | { action: "add"; product?: undefined }
  | { action: "edit" | "toggle"; product: Product };

export const api = {
  list: () => invoke<Catalog>("list_products"),
  image: (id: number) => invoke<string | null>("product_image", { id }),
  generate: () => invoke<string>("generate_barcode"),
  save: (data: ProductData & { image: string | null }, id?: number) =>
    id === undefined
      ? invoke<void>("create_product", { data })
      : invoke<void>("edit_product", { id, data }),
  setActive: (id: number, active: boolean) => invoke<void>("set_product_active", { id, active }),
};
