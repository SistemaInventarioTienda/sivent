use super::{Customer, CustomerData, repository};
use crate::{
    operation::{AppResult, Error},
    users,
};
use rusqlite::Connection;
use std::collections::HashSet;

fn authorize(db: &Connection) -> AppResult<()> {
    if !users::session(db)?
        .permissions
        .iter()
        .any(|p| p == "Clientes")
    {
        return Err("No tienes permiso para administrar clientes.".into());
    }
    Ok(())
}

pub fn list(db: &Connection) -> AppResult<Vec<Customer>> {
    authorize(db)?;
    repository::list(db)
}

pub fn set_active(db: &Connection, id: i64, active: bool) -> AppResult<()> {
    authorize(db)?;
    repository::set_active(db, id, active)
}

fn digits(value: &str, size: usize) -> bool {
    value.len() == size && value.bytes().all(|b| b.is_ascii_digit())
}

pub fn save(db: &Connection, id: Option<i64>, mut data: CustomerData) -> AppResult<()> {
    authorize(db)?;
    if !digits(&data.identification, 9) {
        return Err("La cédula debe tener 9 dígitos.".into());
    }
    for (field, label) in [
        (&mut data.name, "El nombre"),
        (&mut data.first_surname, "El primer apellido"),
        (&mut data.second_surname, "El segundo apellido"),
    ] {
        *field = field.trim().to_owned();
        if !(3..=50).contains(&field.chars().count()) {
            return Err(Error(format!(
                "{label} debe tener entre 3 y 50 caracteres."
            )));
        }
    }
    data.address = data.address.trim().to_owned();
    if data.address.is_empty() {
        return Err("Escribe la dirección del cliente.".into());
    }
    if data.phones.is_empty() {
        return Err("Agrega al menos un teléfono.".into());
    }
    let mut seen = HashSet::new();
    for (index, phone) in data.phones.iter().enumerate() {
        if !digits(phone, 8) {
            return Err(Error(format!(
                "El teléfono {} debe tener 8 dígitos.",
                index + 1
            )));
        }
        if !seen.insert(phone) {
            return Err(Error(format!(
                "El teléfono {phone} está repetido en el formulario."
            )));
        }
    }
    repository::save(db, id, &data)
}

#[cfg(test)]
mod tests;
