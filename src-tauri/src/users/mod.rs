pub mod commands;
mod repository;
pub use repository::restore;
mod service;
use crate::operation::AppResult;
pub(crate) use service::session;

use rusqlite::Connection;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct UserData {
    pub identification: String,
    pub name: String,
    pub first_surname: String,
    pub second_surname: String,
    pub phone: String,
    pub email: String,
    pub username: String,
    pub role: String,
    pub active: bool,
}

#[derive(Serialize)]
pub struct User {
    pub id: i64,
    #[serde(flatten)]
    pub data: UserData,
    pub permissions: Vec<String>,
}

#[derive(Serialize)]
pub struct AppState {
    pub initial: bool,
    pub account: Option<User>,
    pub modules: Vec<String>,
}
pub(crate) fn require_permission(db: &Connection, module: &str) -> Result<i64, String> {
    let user = session(db).map_err(|error| error.0)?;
    if !user
        .permissions
        .iter()
        .any(|permission| permission == module)
    {
        return Err(format!(
            "Sin permiso para administrar {}.",
            module.to_lowercase()
        ));
    }
    Ok(user.id)
}
