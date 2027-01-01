pub mod db;

use std::sync::Mutex;

use db::{connection, migrations};
use tauri::Manager;

/// Shared SQLite connection protected by a mutex.
pub struct Database(pub Mutex<rusqlite::Connection>);

mod categories;
mod customers;
mod hacienda;
mod operation;
mod products;
mod users;

use categories::commands as category_commands;
use users::commands;
include!(concat!(env!("OUT_DIR"), "/migrations.rs"));

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let mut conn = connection::abrir(&dir.join(connection::NOMBRE_BD))?;
            migrations::ejecutar(&mut conn, MIGRATIONS)?;
            users::restore(&conn)?;
            app.manage(Database(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            customers::commands::list_customers,
            customers::commands::create_customer,
            customers::commands::edit_customer,
            customers::commands::set_customer_active,
            products::commands::list_products,
            products::commands::product_image,
            products::commands::create_product,
            products::commands::edit_product,
            products::commands::set_product_active,
            products::commands::generate_barcode,
            commands::state,
            commands::login,
            commands::logout,
            commands::list,
            commands::create,
            commands::edit,
            commands::permissions,
            commands::change_password,
            hacienda::lookup_identification,
            category_commands::list_categories,
            category_commands::create_category,
            category_commands::edit_category,
            category_commands::list_subcategories,
            category_commands::create_subcategory,
            category_commands::edit_subcategory
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
