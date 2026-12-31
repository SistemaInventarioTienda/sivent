use super::{AppResult, Category, CategoryData, Subcategory, SubcategoryData, repository as repo};
use crate::users::require_permission;
use rusqlite::Connection;

const MODULE: &str = "Categorías";

fn validate_name(name: &mut String) -> AppResult<String> {
    *name = name.trim().to_owned();

    if !(3..=100).contains(&name.chars().count()) {
        return Err("El nombre debe tener entre 3 y 100 caracteres.".into());
    }

    if name.chars().any(char::is_control) {
        return Err("El nombre contiene caracteres inválidos.".into());
    }

    Ok(name.to_lowercase())
}

fn validate_subcategory(data: &mut SubcategoryData) -> AppResult<String> {
    if data.category_id <= 0 {
        return Err("Debes seleccionar una categoría válida.".into());
    }

    let name_key = validate_name(&mut data.name)?;

    if !data
        .name
        .chars()
        .all(|character| character.is_alphabetic() || character == ' ')
    {
        return Err("El nombre de la subcategoría solo puede contener letras y espacios.".into());
    }

    Ok(name_key)
}

pub fn list_categories(
    db: &Connection,
    search: Option<String>,
    active: Option<bool>,
) -> AppResult<Vec<Category>> {
    require_permission(db, MODULE)?;

    let search = search.map(|value| value.trim().to_lowercase());

    repo::find_categories(db, search.as_deref(), active)
}

pub fn create_category(db: &Connection, mut data: CategoryData) -> AppResult<i64> {
    require_permission(db, MODULE)?;

    let name_key = validate_name(&mut data.name)?;

    repo::create_category(db, &data, &name_key)
}

pub fn edit_category(db: &Connection, id: i64, mut data: CategoryData) -> AppResult<()> {
    require_permission(db, MODULE)?;

    let name_key = validate_name(&mut data.name)?;

    repo::edit_category(db, id, &data, &name_key)
}

pub fn list_subcategories(
    db: &Connection,
    category_id: Option<i64>,
    search: Option<String>,
    active: Option<bool>,
) -> AppResult<Vec<Subcategory>> {
    require_permission(db, MODULE)?;

    let search = search.map(|value| value.trim().to_lowercase());

    repo::find_subcategories(db, category_id, search.as_deref(), active)
}

pub fn create_subcategory(db: &Connection, mut data: SubcategoryData) -> AppResult<i64> {
    require_permission(db, MODULE)?;

    let name_key = validate_subcategory(&mut data)?;

    repo::create_subcategory(db, &data, &name_key)
}

pub fn edit_subcategory(db: &Connection, id: i64, mut data: SubcategoryData) -> AppResult<()> {
    require_permission(db, MODULE)?;

    let name_key = validate_subcategory(&mut data)?;

    repo::edit_subcategory(db, id, &data, &name_key)
}

#[cfg(test)]
mod tests;
