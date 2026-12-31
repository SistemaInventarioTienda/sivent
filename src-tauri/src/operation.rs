use crate::Database;
use rusqlite::Connection;
use tauri::State;
#[derive(Debug)]
pub struct Error(pub String);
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
        if let rusqlite::Error::SqliteFailure(_, Some(message)) = &e
            && message == "UNIQUE constraint failed: customers.identification"
        {
            return Self("Ya existe un cliente con esa cédula.".into());
        }
        Self("No se pudo completar la operación en la base de datos.".into())
    }
}
pub type AppResult<T> = Result<T, Error>;
pub fn execute<T>(
    state: State<'_, Database>,
    f: impl FnOnce(&Connection) -> AppResult<T>,
) -> Result<T, String> {
    let db = state.0.lock().map_err(|_| "Base de datos no disponible.")?;
    f(&db).map_err(|e| e.0)
}
