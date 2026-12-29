pub mod db;

use std::sync::Mutex;

use db::{conexion, migraciones};
use tauri::Manager;

/// Shared SQLite connection protected by a mutex.
pub struct Database(pub Mutex<rusqlite::Connection>);

pub mod categories;
mod hacienda;
mod users;
use users::commands;
const MIGRATIONS: &[&str] = &[
    include_str!("db/001_users.sql"),
    include_str!("db/002_english_schema.sql"),
    include_str!("db/003_categories.sql"),
];

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut conn = conexion::abrir(&dir.join(conexion::NOMBRE_BD))?;
            migraciones::ejecutar(&mut conn, MIGRATIONS)?;
            users::restore(&conn)?;
            app.manage(Database(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::state,
            commands::login,
            commands::logout,
            commands::list,
            commands::create,
            commands::edit,
            commands::permissions,
            commands::change_password,
            hacienda::lookup_identification
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
