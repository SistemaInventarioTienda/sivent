pub mod comandos;
mod repositorio;
pub use repositorio::restaurar;
mod servicio;

use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct Datos {
    pub cedula: String,
    pub nombre: String,
    pub primero: String,
    pub segundo: String,
    pub telefono: String,
    pub correo: String,
    pub usuario: String,
    pub rol: String,
    pub activo: bool,
}

#[derive(Serialize)]
pub struct Usuario {
    pub id: i64,
    #[serde(flatten)]
    pub datos: Datos,
    pub permisos: Vec<String>,
}

#[derive(Serialize)]
pub struct Estado {
    pub inicial: bool,
    pub cuenta: Option<Usuario>,
    pub modulos: Vec<String>,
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
            && let Some(campo) = m.strip_prefix("UNIQUE constraint failed: usuarios.")
        {
            return Self(format!("Ya existe una cuenta con ese dato ({campo})."));
        }
        Self("No se pudo completar la operación en la base de datos.".into())
    }
}
type Resultado<T> = Result<T, Error>;
