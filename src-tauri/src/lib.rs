pub mod db;

use std::sync::Mutex;

use db::{conexion, migraciones};
use tauri::Manager;

/// Estado compartido: una conexión SQLite protegida por Mutex.
/// Los comandos (U3) la tomarán con `state.0.lock()`.
pub struct Bd(pub Mutex<rusqlite::Connection>);

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut conn = conexion::abrir(&dir.join(conexion::NOMBRE_BD))?;
            // En U2 se agregará aquí la migración 001_usuarios.sql.
            migraciones::ejecutar(&mut conn, &[])?;
            app.manage(Bd(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![greet])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greet_saluda_por_nombre() {
        assert_eq!(
            greet("SIVENT"),
            "Hello, SIVENT! You've been greeted from Rust!"
        );
    }
}
