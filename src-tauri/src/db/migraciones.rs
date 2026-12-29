//! Runner de migraciones basado en `PRAGMA user_version` (decisión B, 2026-12-28).
//!
//! Cada migración es un script SQL; su posición en la lista (1-based) es la
//! versión que deja en la BD. Se aplican en orden, una sola vez, cada una en
//! su propia transacción: si falla, se revierte y la versión no avanza.

use rusqlite::Connection;

use super::error::DbError;

/// Versión de esquema que deja la lista de migraciones de la app.
pub fn version_del_codigo(migraciones: &[&str]) -> u32 {
    migraciones.len() as u32
}

/// Aplica las migraciones pendientes sobre `conn`.
///
/// La lista se recibe como parámetro para poder testear con fixtures; la app
/// pasa sus scripts reales (hoy `&[]`; en U2, `include_str!("001_usuarios.sql")`).
pub fn ejecutar(conn: &mut Connection, migraciones: &[&str]) -> Result<(), DbError> {
    let actual: u32 = conn.pragma_query_value(None, "user_version", |f| f.get(0))?;
    let del_codigo = version_del_codigo(migraciones);
    if actual > del_codigo {
        return Err(DbError::BdMasNueva {
            archivo: actual,
            codigo: del_codigo,
        });
    }
    for (indice, sql) in migraciones.iter().enumerate().skip(actual as usize) {
        let version = (indice + 1) as u32;
        let tx = conn.transaction()?;
        tx.execute_batch(sql)
            .map_err(|fuente| DbError::Migracion { version, fuente })?;
        tx.pragma_update(None, "user_version", version)?;
        tx.commit()?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::conexion::abrir_en_memoria;

    const M1: &str = "CREATE TABLE alpha (id INTEGER PRIMARY KEY);";
    const M2: &str = "CREATE TABLE beta (id INTEGER PRIMARY KEY);";

    fn version(conn: &Connection) -> u32 {
        conn.pragma_query_value(None, "user_version", |f| f.get(0))
            .unwrap()
    }

    fn existe_tabla(conn: &Connection, nombre: &str) -> bool {
        conn.query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?1",
            [nombre],
            |f| f.get::<_, i64>(0),
        )
        .unwrap()
            > 0
    }

    #[test]
    fn bd_fresca_aplica_todo() {
        let mut conn = abrir_en_memoria().unwrap();
        ejecutar(&mut conn, &[M1, M2]).unwrap();
        assert_eq!(version(&conn), 2);
        assert!(existe_tabla(&conn, "alpha"));
        assert!(existe_tabla(&conn, "beta"));
    }

    #[test]
    fn segunda_pasada_no_cambia_nada() {
        let mut conn = abrir_en_memoria().unwrap();
        ejecutar(&mut conn, &[M1, M2]).unwrap();
        ejecutar(&mut conn, &[M1, M2]).unwrap();
        assert_eq!(version(&conn), 2);
    }

    #[test]
    fn reanuda_desde_version_intermedia() {
        let mut conn = abrir_en_memoria().unwrap();
        ejecutar(&mut conn, &[M1]).unwrap();
        ejecutar(&mut conn, &[M1, M2]).unwrap();
        assert_eq!(version(&conn), 2);
        assert!(existe_tabla(&conn, "beta"));
    }

    #[test]
    fn migracion_invalida_revierte_y_no_avanza() {
        let mut conn = abrir_en_memoria().unwrap();
        let mala = "CREATE TABLE gamma (id INTEGER PRIMARY KEY); ESTO NO ES SQL;";
        let err = ejecutar(&mut conn, &[M1, mala]).unwrap_err();
        assert!(matches!(err, DbError::Migracion { version: 2, .. }));
        assert_eq!(version(&conn), 1);
        assert!(!existe_tabla(&conn, "gamma"));
    }

    #[test]
    fn bd_mas_nueva_que_el_codigo_es_error() {
        let mut conn = abrir_en_memoria().unwrap();
        ejecutar(&mut conn, &[M1, M2]).unwrap();
        let err = ejecutar(&mut conn, &[M1]).unwrap_err();
        assert!(matches!(
            err,
            DbError::BdMasNueva {
                archivo: 2,
                codigo: 1
            }
        ));
    }

    #[test]
    fn lista_vacia_no_toca_nada() {
        let mut conn = abrir_en_memoria().unwrap();
        ejecutar(&mut conn, &[]).unwrap();
        assert_eq!(version(&conn), 0);
    }
}
