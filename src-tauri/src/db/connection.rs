//! Apertura de la conexión SQLite con los pragmas de SIVENT.

use std::path::Path;

use rusqlite::Connection;

use super::error::DbError;

///Nombre del archivo de BD dentro del directorio de datos.
pub const NOMBRE_BD: &str = "sivent.db";

/// Abre (o crea) la BD en `ruta` y aplica los pragmas del proyecto.
///
/// - WAL: lecturas no bloquean escrituras; mejor resistencia a cortes.
/// - foreign_keys: integridad referencial real (SQLite la trae apagada).
/// - busy_timeout: espera hasta 5 s si el archivo está bloqueado.
/// - synchronous NORMAL: recomendado con WAL (rápido y seguro).
pub fn abrir(ruta: &Path) -> Result<Connection, DbError> {
    let conn = Connection::open(ruta)?;
    preparar(&conn)?;
    Ok(conn)
}

/// Conexion en memoria para tests
#[cfg(test)]
pub fn abrir_en_memoria() -> Result<Connection, DbError> {
    let conn = Connection::open_in_memory()?;
    preparar(&conn)?;
    Ok(conn)
}

fn preparar(conn: &Connection) -> Result<(), DbError> {
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    conn.pragma_update(None, "busy_timeout", 5000)?;
    conn.pragma_update(None, "synchronous", "NORMAL")?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pragmas_aplicados_en_memoria() {
        let conn = abrir_en_memoria().unwrap();
        let fk: i64 = conn
            .pragma_query_value(None, "foreign_keys", |f| f.get(0))
            .unwrap();
        assert_eq!(fk, 1);
        let espera: i64 = conn
            .pragma_query_value(None, "busy_timeout", |f| f.get(0))
            .unwrap();
        assert_eq!(espera, 5000);
    }

    #[test]
    fn wal_aplicado_en_archivo() {
        let dir = std::env::temp_dir().join(format!("sivent-u1-wal-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let conn = abrir(&dir.join(NOMBRE_BD)).unwrap();
        let modo: String = conn
            .pragma_query_value(None, "journal_mode", |f| f.get(0))
            .unwrap();
        assert_eq!(modo, "wal");
        drop(conn);
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
