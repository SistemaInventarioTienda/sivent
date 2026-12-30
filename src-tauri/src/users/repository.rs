use super::{AppResult, User, UserData};
use rusqlite::{Connection, OptionalExtension, params};

pub fn is_empty(db: &Connection) -> AppResult<bool> {
    Ok(db.query_row("SELECT NOT EXISTS(SELECT 1 FROM users)", [], |r| r.get(0))?)
}

pub fn modules(db: &Connection) -> AppResult<Vec<String>> {
    let mut q = db.prepare("SELECT module FROM permissions ORDER BY rowid")?;
    Ok(q.query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

pub fn find(db: &Connection, id: Option<i64>) -> AppResult<Vec<User>> {
    let mut q = db.prepare(
        "SELECT u.id, identification, name, first_surname, second_surname, phone, email, username,
                role, active, group_concat(p.module)
         FROM users u LEFT JOIN user_permission p ON u.id=p.user_id
         WHERE ?1 IS NULL OR u.id=?1 GROUP BY u.id ORDER BY u.id DESC",
    )?;
    Ok(q.query_map([id], |r| {
        Ok(User {
            id: r.get(0)?,
            data: UserData {
                identification: r.get(1)?,
                name: r.get(2)?,
                first_surname: r.get(3)?,
                second_surname: r.get(4)?,
                phone: r.get(5)?,
                email: r.get(6)?,
                username: r.get(7)?,
                role: r.get(8)?,
                active: r.get(9)?,
            },
            permissions: r
                .get::<_, Option<String>>(10)?
                .unwrap_or_default()
                .split_terminator(',')
                .map(String::from)
                .collect(),
        })
    })?
    .collect::<rusqlite::Result<_>>()?)
}

pub fn credentials(db: &Connection, username: &str) -> AppResult<Option<(i64, String)>> {
    Ok(db
        .query_row(
            "SELECT id,password_hash FROM users WHERE username=? AND active=1",
            [username],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?)
}

// Each connection retains its own session identity.
pub fn restore(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch(
        "CREATE TEMP TABLE local_session AS
         SELECT reference FROM session WHERE remember=1 AND expires_at>unixepoch();",
    )
}

pub fn start(db: &Connection, id: i64, remember: bool) -> AppResult<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute(
        "INSERT OR REPLACE INTO session VALUES(1,?,unixepoch()+86400*?,?,randomblob(32))",
        params![id, if remember { 30 } else { 1 }, remember],
    )?;
    tx.execute_batch(
        "DELETE FROM local_session;
                      INSERT INTO local_session SELECT reference FROM session;",
    )?;
    tx.commit()?;
    Ok(())
}

pub fn close(db: &Connection) -> AppResult<()> {
    db.execute(
        "DELETE FROM session WHERE reference IN (SELECT reference FROM local_session)",
        [],
    )?;
    Ok(())
}

pub fn current(db: &Connection) -> AppResult<Option<User>> {
    let id = db
        .query_row(
            "SELECT user_id FROM session JOIN local_session USING(reference)
         JOIN users ON users.id=user_id WHERE active=1 AND expires_at>unixepoch()",
            [],
            |r| r.get(0),
        )
        .optional()?;
    match id {
        Some(i) => Ok(find(db, Some(i))?.pop()),
        None => Ok(None),
    }
}

pub fn create(db: &Connection, d: &UserData, hash: &str, root: bool) -> AppResult<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute(
        "INSERT INTO users(identification,name,first_surname,second_surname,phone,email,username,role,active,password_hash)
         VALUES(?,?,?,?,?,?,?,?,?,?)",
        params![d.identification,d.name,d.first_surname,d.second_surname,d.phone,d.email,d.username,d.role,d.active,hash],
    )?;
    if root {
        tx.execute(
            "INSERT INTO user_permission SELECT 1,module FROM permissions",
            [],
        )?;
    }
    tx.commit()?;
    Ok(())
}

pub fn edit(db: &Connection, id: i64, d: &UserData) -> AppResult<()> {
    let n = db.execute(
        "UPDATE users SET name=?,first_surname=?,second_surname=?,phone=?,email=?,username=?,role=?,active=?
         WHERE id=? AND identification=?",
        params![d.name,d.first_surname,d.second_surname,d.phone,d.email,d.username,d.role,d.active,id,d.identification],
    )?;
    if n == 0 {
        return Err("Usuario inexistente o cédula modificada.".into());
    }
    Ok(())
}

pub fn change_password(db: &Connection, id: i64, hash: &str) -> AppResult<()> {
    db.execute(
        "UPDATE users SET password_hash=? WHERE id=?",
        params![hash, id],
    )?;
    Ok(())
}

pub fn assign(db: &Connection, id: i64, list: Vec<String>) -> AppResult<()> {
    let tx = db.unchecked_transaction()?;
    tx.execute("DELETE FROM user_permission WHERE user_id=?", [id])?;
    for module in list {
        tx.execute(
            "INSERT INTO user_permission VALUES(?,?)",
            params![id, module],
        )?;
    }
    tx.commit()?;
    Ok(())
}
