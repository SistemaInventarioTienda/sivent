use super::{Catalog, ProductData, repository as repo};
use crate::{
    operation::{AppResult, Error},
    users::require_permission,
};
use base64::{Engine, engine::general_purpose::STANDARD};
use rand_core::{OsRng, RngCore};
use rusqlite::Connection;

fn authorize(db: &Connection) -> AppResult<i64> {
    require_permission(db, "Productos").map_err(Error)
}

pub fn list(db: &Connection) -> AppResult<Catalog> {
    authorize(db)?;
    repo::list(db)
}

pub fn image(db: &Connection, id: i64) -> AppResult<Option<String>> {
    authorize(db)?;
    repo::image(db, id)
}

pub fn generate_barcode(db: &Connection) -> AppResult<String> {
    authorize(db)?;
    unique_code(db)
}

fn unique_code(db: &Connection) -> AppResult<String> {
    loop {
        // Prefijo de uso interno y dígito de control EAN-13.
        let prefix = format!("20{:010}", OsRng.next_u64() % 10_000_000_000);
        let sum: u32 = prefix
            .bytes()
            .zip([1, 3].into_iter().cycle())
            .map(|(n, w)| u32::from(n - b'0') * w)
            .sum();
        let code = format!("{prefix}{}", (10 - sum % 10) % 10);
        if !repo::barcode_exists(db, &code)? {
            return Ok(code);
        }
    }
}

fn valid_image(value: &str) -> bool {
    let Some((kind, encoded)) = value.split_once(',') else {
        return false;
    };
    if encoded.len() > 2_800_000 {
        return false;
    }
    let Ok(bytes) = STANDARD.decode(encoded) else {
        return false;
    };
    bytes.len() <= 2 * 1024 * 1024
        && match kind {
            "data:image/png;base64" => bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
            "data:image/jpeg;base64" => bytes.starts_with(&[255, 216, 255]),
            _ => false,
        }
}

pub fn save(db: &Connection, id: Option<i64>, mut data: ProductData) -> AppResult<()> {
    let user = authorize(db)?;
    data.name = data.name.trim().into();
    data.description = data.description.trim().into();
    data.barcode = data.barcode.trim().into();
    if !(1..=120).contains(&data.name.chars().count()) || data.name.chars().any(char::is_control) {
        return Err("Escribe un nombre de hasta 120 caracteres.".into());
    }
    if data.description.chars().count() > 1000 {
        return Err("La descripción admite hasta 1000 caracteres.".into());
    }
    if data.barcode.is_empty() {
        data.barcode = unique_code(db)?;
    }
    if data.barcode.len() > 64 || !data.barcode.bytes().all(|c| c.is_ascii_graphic()) {
        return Err("Usa hasta 64 caracteres ASCII sin espacios para el código de barras.".into());
    }
    if [data.purchase_cents, data.sale_cents]
        .iter()
        .any(|n| !(1..=999_999_999_999).contains(n))
    {
        return Err("Los precios deben estar entre ₡0,01 y ₡9 999 999 999,99.".into());
    }
    if data
        .image
        .as_deref()
        .is_some_and(|value| !valid_image(value))
    {
        return Err("Selecciona una imagen PNG o JPEG de hasta 2 MB.".into());
    }
    repo::save(db, user, id, &data)
}

pub fn set_active(db: &Connection, id: i64, active: bool) -> AppResult<()> {
    repo::set_active(db, authorize(db)?, id, active)
}

#[cfg(test)]
mod tests;
