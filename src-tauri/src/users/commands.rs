use super::{AppResult, AppState, User, UserData, service};
use crate::Database;
use rusqlite::Connection;
use tauri::State;

fn execute<T>(
    state: State<'_, Database>,
    f: impl FnOnce(&Connection) -> AppResult<T>,
) -> Result<T, String> {
    let db = state.0.lock().map_err(|_| "Base de datos no disponible.")?;
    f(&db).map_err(|e| e.0)
}

#[tauri::command]
pub fn state(state: State<'_, Database>) -> Result<AppState, String> {
    execute(state, service::state)
}

#[tauri::command(async)]
pub fn login(
    state: State<'_, Database>,
    username: String,
    password: String,
    remember: bool,
) -> Result<AppState, String> {
    execute(state, |db| {
        service::login(db, &username, &password, remember)
    })
}

#[tauri::command]
pub fn logout(state: State<'_, Database>) -> Result<(), String> {
    execute(state, service::logout)
}

#[tauri::command]
pub fn list(state: State<'_, Database>) -> Result<Vec<User>, String> {
    execute(state, service::list)
}

#[tauri::command(async)]
pub fn create(
    state: State<'_, Database>,
    data: UserData,
    password: String,
    initial: bool,
) -> Result<(), String> {
    execute(state, |db| service::create(db, data, &password, initial))
}

#[tauri::command]
pub fn edit(state: State<'_, Database>, id: i64, data: UserData) -> Result<(), String> {
    execute(state, |db| service::edit(db, id, data))
}

#[tauri::command]
pub fn permissions(state: State<'_, Database>, id: i64, list: Vec<String>) -> Result<(), String> {
    execute(state, |db| service::permissions(db, id, list))
}

#[tauri::command(async)]
pub fn change_password(
    state: State<'_, Database>,
    current: String,
    new_password: String,
) -> Result<(), String> {
    execute(state, |db| {
        service::change_password(db, &current, &new_password)
    })
}
