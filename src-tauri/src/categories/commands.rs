use super::{AppResult, Category, CategoryData, Subcategory, SubcategoryData, service};
use crate::Database;
use rusqlite::Connection;
use tauri::State;

fn execute<T>(
    state: State<'_, Database>,
    operation: impl FnOnce(&Connection) -> AppResult<T>,
) -> Result<T, String> {
    let db = state.0.lock().map_err(|_| "Base de datos no disponible.")?;

    operation(&db).map_err(|error| error.0)
}

#[tauri::command]
pub fn list_categories(
    state: State<'_, Database>,
    search: Option<String>,
    active: Option<bool>,
) -> Result<Vec<Category>, String> {
    execute(state, |db| service::list_categories(db, search, active))
}

#[tauri::command]
pub fn create_category(state: State<'_, Database>, data: CategoryData) -> Result<i64, String> {
    execute(state, |db| service::create_category(db, data))
}

#[tauri::command]
pub fn edit_category(
    state: State<'_, Database>,
    id: i64,
    data: CategoryData,
) -> Result<(), String> {
    execute(state, |db| service::edit_category(db, id, data))
}

#[tauri::command]
pub fn list_subcategories(
    state: State<'_, Database>,
    category_id: Option<i64>,
    search: Option<String>,
    active: Option<bool>,
) -> Result<Vec<Subcategory>, String> {
    execute(state, |db| {
        service::list_subcategories(db, category_id, search, active)
    })
}

#[tauri::command]
pub fn create_subcategory(
    state: State<'_, Database>,
    data: SubcategoryData,
) -> Result<i64, String> {
    execute(state, |db| service::create_subcategory(db, data))
}

#[tauri::command]
pub fn edit_subcategory(
    state: State<'_, Database>,
    id: i64,
    data: SubcategoryData,
) -> Result<(), String> {
    execute(state, |db| service::edit_subcategory(db, id, data))
}
