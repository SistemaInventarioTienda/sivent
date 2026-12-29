pub mod db;

use std::sync::Mutex;

use db::{conexion, migraciones};
use tauri::Manager;

/// Estado compartido: una conexión SQLite protegida por Mutex.
pub struct Bd(pub Mutex<rusqlite::Connection>);

mod hacienda;
mod usuarios;
use usuarios::comandos;
const MIGRACIONES: &[&str] = &[include_str!("db/001_usuarios.sql")];

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut conn = conexion::abrir(&dir.join(conexion::NOMBRE_BD))?;
            migraciones::ejecutar(&mut conn, MIGRACIONES)?;
            usuarios::restaurar(&conn)?;
            app.manage(Bd(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            comandos::estado,
            comandos::login,
            comandos::salir,
            comandos::listar,
            comandos::crear,
            comandos::editar,
            comandos::permisos,
            comandos::cambiar_clave,
            hacienda::consultar_identificacion
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
