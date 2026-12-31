pub mod commands;
mod repository;
pub use repository::restore;
mod service;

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

#[derive(Debug)]
pub struct Error(String);
impl From<&str> for Error {
    fn from(s: &str) -> Self {
        Self(s.into())
    }
}
impl From<rusqlite::Error> for Error {
    fn from(e: rusqlite::Error) -> Self {
        if let rusqlite::Error::SqliteFailure(_, Some(m)) = &e
            && let Some(field) = m.strip_prefix("UNIQUE constraint failed: users.")
        {
            let label = match field {
                "identification" => "cédula",
                "email" => "correo",
                "phone" => "teléfono",
                "username" => "usuario",
                _ => "dato",
            };
            return Self(format!("Ya existe una cuenta con ese dato ({label})."));
        }
        Self("No se pudo completar la operación en la base de datos.".into())
    }
}
type AppResult<T> = Result<T, Error>;

fn session(db: &Connection) -> AppResult<User> {
    repository::current(db)?.ok_or_else(|| "Inicia sesión de nuevo.".into())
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
