//! Errores del módulo de base de datos (a mano, sin dependencias extra).

use std::fmt;

/// Error de base de datos de SIVENT.
#[derive(Debug)]
pub enum DbError {
    /// Error del motor SQLite.
    Sqlite(rusqlite::Error),
    /// Error de entrada/salida al preparar el archivo de BD.
    Io(std::io::Error),
    /// Una migración falló; su transacción se revirtió.
    Migracion {
        version: u32,
        fuente: rusqlite::Error,
    },
    /// El archivo de BD tiene una versión más nueva que el código.
    BdMasNueva { archivo: u32, codigo: u32 },
}

impl fmt::Display for DbError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Sqlite(e) => write!(f, "error de SQLite: {e}"),
            Self::Io(e) => write!(f, "error de E/S al preparar la BD: {e}"),
            Self::Migracion { version, fuente } => {
                write!(f, "fallo la migracion {version} (revertida): {fuente}")
            }
            Self::BdMasNueva { archivo, codigo } => write!(
                f,
                "La BD tiene la version {archivo} pero la app solo conoce hasta {codigo}; \
                actualiza la aplicacion."
            ),
        }
    }
}

impl std::error::Error for DbError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Sqlite(e) | Self::Migracion { fuente: e, .. } => Some(e),
            Self::Io(e) => Some(e),
            Self::BdMasNueva { .. } => None,
        }
    }
}

impl From<rusqlite::Error> for DbError {
    fn from(e: rusqlite::Error) -> Self {
        Self::Sqlite(e)
    }
}

impl From<std::io::Error> for DbError {
    fn from(e: std::io::Error) -> Self {
        Self::Io(e)
    }
}
