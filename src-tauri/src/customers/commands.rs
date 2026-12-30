use super::{Customer, CustomerData, service};
use crate::{Database, operation::execute};
use tauri::State;

#[tauri::command]
pub fn list_customers(state: State<'_, Database>) -> Result<Vec<Customer>, String> {
    execute(state, service::list)
}

#[tauri::command]
pub fn create_customer(state: State<'_, Database>, data: CustomerData) -> Result<(), String> {
    execute(state, |db| service::save(db, None, data))
}

#[tauri::command]
pub fn edit_customer(
    state: State<'_, Database>,
    id: i64,
    data: CustomerData,
) -> Result<(), String> {
    execute(state, |db| service::save(db, Some(id), data))
}

#[tauri::command]
pub fn set_customer_active(
    state: State<'_, Database>,
    id: i64,
    active: bool,
) -> Result<(), String> {
    execute(state, |db| service::set_active(db, id, active))
}
