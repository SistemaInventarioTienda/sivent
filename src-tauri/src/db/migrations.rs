//! Aplica migraciones identificadas por su nombre de archivo.
use super::error::DbError;
use rusqlite::Connection;

/// Cada migración y su registro se confirman en una sola transacción.
pub fn ejecutar(conn: &mut Connection, migrations: &[(&str, &str)]) -> Result<(), DbError> {
    let existe: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '_migrations')",
        [],
        |row| row.get(0),
    )?;
    if !existe {
        let version: u32 = conn.pragma_query_value(None, "user_version", |row| row.get(0))?;
        if version != 0 {
            return Err(DbError::BdAnterior);
        }
        conn.execute_batch("CREATE TABLE _migrations (id TEXT PRIMARY KEY NOT NULL);")?;
    }
    for &(id, sql) in migrations {
        let aplicada: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM _migrations WHERE id = ?1)",
            [id],
            |row| row.get(0),
        )?;
        if !aplicada {
            let tx = conn.transaction()?;
            tx.execute_batch(sql).map_err(|fuente| DbError::Migracion {
                version: id.to_owned(),
                fuente,
            })?;
            tx.execute("INSERT INTO _migrations (id) VALUES (?1)", [id])?;
            tx.commit()?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::connection::abrir_en_memoria;

    #[test]
    fn aplica_migraciones_de_ramas_diferentes_sin_repetirlas() {
        let mut db = abrir_en_memoria().unwrap();
        let a = ("20260101_a.sql", "CREATE TABLE a (id INTEGER);");
        let b = ("20260102_b.sql", "CREATE TABLE b (id INTEGER);");
        ejecutar(&mut db, &[a]).unwrap();
        ejecutar(&mut db, &[b]).unwrap();
        ejecutar(&mut db, &[a, b]).unwrap();
        let total: i64 = db
            .query_row("SELECT count(*) FROM _migrations", [], |r| r.get(0))
            .unwrap();
        assert_eq!(total, 2);
    }

    #[test]
    fn revierte_migracion_fallida_y_permite_reintentar() {
        let mut db = abrir_en_memoria().unwrap();
        assert!(
            ejecutar(
                &mut db,
                &[("bad", "CREATE TABLE x (id INTEGER); INVALID SQL;")]
            )
            .is_err()
        );
        ejecutar(&mut db, &[("bad", "CREATE TABLE x (id INTEGER);")]).unwrap();
    }

    #[test]
    fn rechaza_base_antigua() {
        let mut db = abrir_en_memoria().unwrap();
        db.pragma_update(None, "user_version", 3).unwrap();
        assert!(matches!(ejecutar(&mut db, &[]), Err(DbError::BdAnterior)));
    }
}
