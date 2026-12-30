use super::{Datos, Resultado, Usuario};
use rusqlite::{Connection, OptionalExtension, params};

pub fn vacio(db: &Connection) -> Resultado<bool> {
    Ok(
        db.query_row("SELECT NOT EXISTS(SELECT 1 FROM usuarios)", [], |r| {
            r.get(0)
        })?,
    )
}

pub fn modulos(db: &Connection) -> Resultado<Vec<String>> {
    let mut q = db.prepare("SELECT modulo FROM permisos ORDER BY rowid")?;
    Ok(q.query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

pub fn consultar(db: &Connection, id: Option<i64>) -> Resultado<Vec<Usuario>> {
    let mut q = db.prepare(
        "SELECT u.id, cedula, nombre, primero, segundo, telefono, correo, usuario,
                rol, activo, group_concat(p.modulo)
         FROM usuarios u LEFT JOIN usuario_permiso p ON u.id=p.usuario_id
         WHERE ?1 IS NULL OR u.id=?1 GROUP BY u.id ORDER BY u.id DESC",
    )?;
    Ok(q.query_map([id], |r| {
        Ok(Usuario {
            id: r.get(0)?,
            datos: Datos {
                cedula: r.get(1)?,
                nombre: r.get(2)?,
                primero: r.get(3)?,
                segundo: r.get(4)?,
                telefono: r.get(5)?,
                correo: r.get(6)?,
                usuario: r.get(7)?,
                rol: r.get(8)?,
                activo: r.get(9)?,
            },
            permisos: r
                .get::<_, Option<String>>(10)?
                .unwrap_or_default()
                .split_terminator(',')
                .map(String::from)
                .collect(),
        })
    })?
    .collect::<rusqlite::Result<_>>()?)
}

pub fn credenciales(db: &Connection, usuario: &str) -> Resultado<Option<(i64, String)>> {
    Ok(db
        .query_row(
            "SELECT id,clave_hash FROM usuarios WHERE usuario=? AND activo=1",
            [usuario],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?)
}

// La referencia de cada conexión impide que otra instancia cambie su identidad.
pub fn restaurar(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch(
        "CREATE TEMP TABLE sesion_local AS
         SELECT referencia FROM sesion WHERE recordar=1 AND vence>unixepoch();",
    )
}

pub fn iniciar(db: &Connection, id: i64, recordar: bool) -> Resultado<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute(
        "INSERT OR REPLACE INTO sesion VALUES(1,?,unixepoch()+86400*?,?,randomblob(32))",
        params![id, if recordar { 30 } else { 1 }, recordar],
    )?;
    tx.execute_batch(
        "DELETE FROM sesion_local;
                      INSERT INTO sesion_local SELECT referencia FROM sesion;",
    )?;
    tx.commit()?;
    Ok(())
}

pub fn cerrar(db: &Connection) -> Resultado<()> {
    db.execute(
        "DELETE FROM sesion WHERE referencia IN (SELECT referencia FROM sesion_local)",
        [],
    )?;
    Ok(())
}

pub fn actual(db: &Connection) -> Resultado<Option<Usuario>> {
    let id = db
        .query_row(
            "SELECT usuario_id FROM sesion JOIN sesion_local USING(referencia)
         JOIN usuarios ON usuarios.id=usuario_id WHERE activo=1 AND vence>unixepoch()",
            [],
            |r| r.get(0),
        )
        .optional()?;
    match id {
        Some(i) => Ok(consultar(db, Some(i))?.pop()),
        None => Ok(None),
    }
}

pub fn crear(db: &Connection, d: &Datos, hash: &str, raiz: bool) -> Resultado<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute(
        "INSERT INTO usuarios(cedula,nombre,primero,segundo,telefono,correo,usuario,rol,activo,clave_hash)
         VALUES(?,?,?,?,?,?,?,?,?,?)",
        params![d.cedula,d.nombre,d.primero,d.segundo,d.telefono,d.correo,d.usuario,d.rol,d.activo,hash],
    )?;
    if raiz {
        tx.execute(
            "INSERT INTO usuario_permiso SELECT 1,modulo FROM permisos",
            [],
        )?;
    }
    tx.commit()?;
    Ok(())
}

pub fn editar(db: &Connection, id: i64, d: &Datos) -> Resultado<()> {
    let n = db.execute(
        "UPDATE usuarios SET nombre=?,primero=?,segundo=?,telefono=?,correo=?,usuario=?,rol=?,activo=?
         WHERE id=? AND cedula=?",
        params![d.nombre,d.primero,d.segundo,d.telefono,d.correo,d.usuario,d.rol,d.activo,id,d.cedula],
    )?;
    if n == 0 {
        return Err("Usuario inexistente o cédula modificada.".into());
    }
    Ok(())
}

pub fn cambiar_clave(db: &Connection, id: i64, hash: &str) -> Resultado<()> {
    db.execute(
        "UPDATE usuarios SET clave_hash=? WHERE id=?",
        params![hash, id],
    )?;
    Ok(())
}

pub fn asignar(db: &Connection, id: i64, lista: Vec<String>) -> Resultado<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute("DELETE FROM usuario_permiso WHERE usuario_id=?", [id])?;
    for modulo in lista {
        tx.execute(
            "INSERT INTO usuario_permiso VALUES(?,?)",
            params![id, modulo],
        )?;
    }
    tx.commit()?;
    Ok(())
}
