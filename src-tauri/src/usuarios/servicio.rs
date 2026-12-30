use super::{Datos, Estado, Resultado, Usuario, repositorio as repo};
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash::SaltString};
use rand_core::OsRng;
use rusqlite::Connection;

fn hash(clave: &str) -> Resultado<String> {
    if clave.chars().count() < 6 {
        return Err("La contraseña debe tener al menos 6 caracteres.".into());
    }
    Argon2::default()
        .hash_password(clave.as_bytes(), &SaltString::generate(&mut OsRng))
        .map(|h| h.to_string())
        .map_err(|_| "No se pudo proteger la contraseña.".into())
}

fn verificar(db: &Connection, usuario: &str, clave: &str) -> Resultado<i64> {
    if let Some((id, h)) = repo::credenciales(db, usuario.trim())?
        && let Ok(datos) = PasswordHash::new(&h)
        && Argon2::default()
            .verify_password(clave.as_bytes(), &datos)
            .is_ok()
    {
        return Ok(id);
    }
    Err("Usuario o contraseña incorrectos.".into())
}

pub fn estado(db: &Connection) -> Resultado<Estado> {
    let cuenta = repo::actual(db)?;
    let modulos = if cuenta.is_some() {
        repo::modulos(db)?
    } else {
        vec![]
    };
    Ok(Estado {
        inicial: repo::vacio(db)?,
        cuenta,
        modulos,
    })
}

pub fn login(db: &Connection, usuario: &str, clave: &str, recordar: bool) -> Resultado<Estado> {
    let id = verificar(db, usuario, clave)?;
    repo::iniciar(db, id, recordar)?;
    estado(db)
}

pub fn salir(db: &Connection) -> Resultado<()> {
    repo::cerrar(db)
}

fn sesion(db: &Connection) -> Resultado<Usuario> {
    repo::actual(db)?.ok_or_else(|| "Inicia sesión de nuevo.".into())
}

fn autorizado(db: &Connection) -> Resultado<i64> {
    let u = sesion(db)?;
    if !u.permisos.iter().any(|p| p == "Usuarios") {
        return Err("Sin permiso para administrar usuarios.".into());
    }
    Ok(u.id)
}

pub fn listar(db: &Connection) -> Resultado<Vec<Usuario>> {
    autorizado(db)?;
    repo::consultar(db, None)
}

fn validar(d: &mut Datos) -> Resultado<()> {
    for s in [
        &mut d.nombre,
        &mut d.primero,
        &mut d.segundo,
        &mut d.usuario,
    ] {
        *s = s.trim().to_owned();
        if !(3..=50).contains(&s.chars().count()) {
            return Err("Nombre, apellidos y usuario deben tener entre 3 y 50 caracteres.".into());
        }
    }
    if d.cedula.len() != 9
        || d.telefono.len() != 8
        || !d
            .cedula
            .bytes()
            .chain(d.telefono.bytes())
            .all(|b| b.is_ascii_digit())
    {
        return Err("Se requieren 9 dígitos de cédula y 8 de teléfono.".into());
    }
    d.correo = d.correo.trim().to_lowercase();
    if d.correo.len() > 100
        || d.correo.contains(char::is_whitespace)
        || !d.correo.split_once('@').is_some_and(|(local, dom)| {
            !local.is_empty()
                && !dom.contains('@')
                && dom.contains('.')
                && dom.split('.').all(|s| !s.is_empty())
        })
    {
        return Err("Correo inválido.".into());
    }
    if !matches!(d.rol.as_str(), "Administrador" | "Vendedor") {
        return Err("Rol inválido.".into());
    }
    Ok(())
}

pub fn crear(db: &Connection, mut datos: Datos, clave: &str, inicial: bool) -> Resultado<()> {
    if inicial {
        if !repo::vacio(db)? {
            return Err("El administrador ya existe.".into());
        }
        datos.rol = "Administrador".into();
        datos.activo = true;
    } else {
        autorizado(db)?;
    }
    validar(&mut datos)?;
    repo::crear(db, &datos, &hash(clave)?, inicial)
}

pub fn editar(db: &Connection, id: i64, mut datos: Datos) -> Resultado<()> {
    let actor = autorizado(db)?;
    if id == 1 && (actor != 1 || datos.rol != "Administrador" || !datos.activo) {
        return Err("El administrador principal está protegido.".into());
    }
    if id == actor && !datos.activo {
        return Err("No puedes desactivar tu cuenta.".into());
    }
    validar(&mut datos)?;
    repo::editar(db, id, &datos)
}

pub fn permisos(db: &Connection, id: i64, lista: Vec<String>) -> Resultado<()> {
    let actor = autorizado(db)?;
    if id == 1 || actor == id {
        return Err("No puedes modificar estos permisos.".into());
    }
    repo::asignar(db, id, lista)
}

pub fn cambiar_clave(db: &Connection, actual: &str, nueva: &str) -> Resultado<()> {
    let u = sesion(db)?;
    verificar(db, &u.datos.usuario, actual).map_err(|_| "La contraseña actual es incorrecta.")?;
    repo::cambiar_clave(db, u.id, &hash(nueva)?)
}

#[cfg(test)]
mod tests;
