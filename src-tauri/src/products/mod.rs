pub mod commands;
mod repository;
mod service;

use serde::{Deserialize, Serialize};

#[derive(Serialize)]
pub struct Classification {
    id: i64,
    name: String,
    category_id: i64,
    category: String,
    active: bool,
}

#[derive(Deserialize, Serialize)]
pub struct ProductData {
    name: String,
    description: String,
    barcode: String,
    subcategory_id: i64,
    purchase_cents: i64,
    sale_cents: i64,
    #[serde(skip_serializing)]
    image: Option<String>,
}

#[derive(Serialize)]
pub struct Product {
    id: i64,
    #[serde(flatten)]
    data: ProductData,
    active: bool,
    stock_hundredths: i64,
    has_image: bool,
}

#[derive(Serialize)]
pub struct Catalog {
    products: Vec<Product>,
    classifications: Vec<Classification>,
}
