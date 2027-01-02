use super::{ProductData, service};
use crate::{Database, operation::execute};
use tauri::State;

#[tauri::command]
pub fn list_products(state: State<'_, Database>) -> Result<super::Catalog, String> {
    execute(state, service::list)
}

#[tauri::command]
pub fn create_product(state: State<'_, Database>, data: ProductData) -> Result<(), String> {
    execute(state, |db| service::save(db, None, data))
}

#[tauri::command]
pub fn edit_product(state: State<'_, Database>, id: i64, data: ProductData) -> Result<(), String> {
    execute(state, |db| service::save(db, Some(id), data))
}

#[tauri::command]
pub fn set_product_active(state: State<'_, Database>, id: i64, active: bool) -> Result<(), String> {
    execute(state, |db| service::set_active(db, id, active))
}

#[tauri::command]
pub fn generate_barcode(state: State<'_, Database>) -> Result<String, String> {
    execute(state, service::generate_barcode)
}

#[tauri::command]
pub fn product_image(state: State<'_, Database>, id: i64) -> Result<Option<String>, String> {
    execute(state, |db| service::image(db, id))
}
