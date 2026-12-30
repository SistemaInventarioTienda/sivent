use super::{AppResult, AppState, User, UserData, repository as repo};
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash::SaltString};
use rand_core::OsRng;
use rusqlite::Connection;

fn hash(password: &str) -> AppResult<String> {
    if password.chars().count() < 6 {
        return Err("La contraseña debe tener al menos 6 caracteres.".into());
    }
    Argon2::default()
        .hash_password(password.as_bytes(), &SaltString::generate(&mut OsRng))
        .map(|h| h.to_string())
        .map_err(|_| "No se pudo proteger la contraseña.".into())
}

fn verify(db: &Connection, username: &str, password: &str) -> AppResult<i64> {
    if let Some((id, h)) = repo::credentials(db, username.trim())?
        && let Ok(data) = PasswordHash::new(&h)
        && Argon2::default()
            .verify_password(password.as_bytes(), &data)
            .is_ok()
    {
        return Ok(id);
    }
    Err("Usuario o contraseña incorrectos.".into())
}

pub fn state(db: &Connection) -> AppResult<AppState> {
    let account = repo::current(db)?;
    let modules = if account.is_some() {
        repo::modules(db)?
    } else {
        vec![]
    };
    Ok(AppState {
        initial: repo::is_empty(db)?,
        account,
        modules,
    })
}

pub fn login(
    db: &Connection,
    username: &str,
    password: &str,
    remember: bool,
) -> AppResult<AppState> {
    let id = verify(db, username, password)?;
    repo::start(db, id, remember)?;
    state(db)
}

pub fn logout(db: &Connection) -> AppResult<()> {
    repo::close(db)
}

pub(crate) fn session(db: &Connection) -> AppResult<User> {
    repo::current(db)?.ok_or_else(|| "Inicia sesión de nuevo.".into())
}

fn authorized(db: &Connection) -> AppResult<i64> {
    let u = session(db)?;
    if !u.permissions.iter().any(|p| p == "Usuarios") {
        return Err("Sin permiso para administrar usuarios.".into());
    }
    Ok(u.id)
}

pub fn list(db: &Connection) -> AppResult<Vec<User>> {
    authorized(db)?;
    repo::find(db, None)
}

fn validate(d: &mut UserData) -> AppResult<()> {
    for s in [
        &mut d.name,
        &mut d.first_surname,
        &mut d.second_surname,
        &mut d.username,
    ] {
        *s = s.trim().to_owned();
        if !(3..=50).contains(&s.chars().count()) {
            return Err("Nombre, apellidos y usuario deben tener entre 3 y 50 caracteres.".into());
        }
    }
    if d.identification.len() != 9
        || d.phone.len() != 8
        || !d
            .identification
            .bytes()
            .chain(d.phone.bytes())
            .all(|b| b.is_ascii_digit())
    {
        return Err("Se requieren 9 dígitos de cédula y 8 de teléfono.".into());
    }
    d.email = d.email.trim().to_lowercase();
    if d.email.len() > 100
        || d.email.contains(char::is_whitespace)
        || !d.email.split_once('@').is_some_and(|(local, dom)| {
            !local.is_empty()
                && !dom.contains('@')
                && dom.contains('.')
                && dom.split('.').all(|s| !s.is_empty())
        })
    {
        return Err("Correo inválido.".into());
    }
    if !matches!(d.role.as_str(), "Administrador" | "Vendedor") {
        return Err("Rol inválido.".into());
    }
    Ok(())
}

pub fn create(db: &Connection, mut data: UserData, password: &str, initial: bool) -> AppResult<()> {
    if initial {
        if !repo::is_empty(db)? {
            return Err("El administrador ya existe.".into());
        }
        data.role = "Administrador".into();
        data.active = true;
    } else {
        authorized(db)?;
    }
    validate(&mut data)?;
    repo::create(db, &data, &hash(password)?, initial)
}

pub fn edit(db: &Connection, id: i64, mut data: UserData) -> AppResult<()> {
    let actor = authorized(db)?;
    if id == 1 && (actor != 1 || data.role != "Administrador" || !data.active) {
        return Err("El administrador principal está protegido.".into());
    }
    if id == actor && !data.active {
        return Err("No puedes desactivar tu cuenta.".into());
    }
    validate(&mut data)?;
    repo::edit(db, id, &data)
}

pub fn permissions(db: &Connection, id: i64, list: Vec<String>) -> AppResult<()> {
    let actor = authorized(db)?;
    if id == 1 || actor == id {
        return Err("No puedes modificar estos permisos.".into());
    }
    repo::assign(db, id, list)
}

pub fn change_password(db: &Connection, current: &str, new_password: &str) -> AppResult<()> {
    let u = session(db)?;
    verify(db, &u.data.username, current).map_err(|_| "La contraseña actual es incorrecta.")?;
    repo::change_password(db, u.id, &hash(new_password)?)
}

#[cfg(test)]
mod tests;
