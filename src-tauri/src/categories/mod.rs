pub mod commands;
mod repository;
mod service;

use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct CategoryData {
    pub name: String,
    pub active: bool,
}

#[derive(Serialize)]
pub struct Category {
    pub id: i64,
    #[serde(flatten)]
    pub data: CategoryData,
    pub created_at: i64,
    pub updated_at: Option<i64>,
}

#[derive(Deserialize, Serialize)]
pub struct SubcategoryData {
    pub category_id: i64,
    pub name: String,
    pub active: bool,
}

#[derive(Serialize)]
pub struct Subcategory {
    pub id: i64,
    #[serde(flatten)]
    pub data: SubcategoryData,
    pub created_at: i64,
    pub updated_at: Option<i64>,
}

#[derive(Debug)]
pub struct Error(String);

impl From<&str> for Error {
    fn from(message: &str) -> Self {
        Self(message.into())
    }
}

impl From<String> for Error {
    fn from(message: String) -> Self {
        Self(message)
    }
}

impl From<rusqlite::Error> for Error {
    fn from(error: rusqlite::Error) -> Self {
        if let rusqlite::Error::SqliteFailure(_, Some(message)) = &error {
            let description = match message.as_str() {
                "UNIQUE constraint failed: categories.name_key" => {
                    "Ya existe una categoría con ese nombre."
                }
                "UNIQUE constraint failed: subcategories.name_key" => {
                    "Ya existe una subcategoría con ese nombre."
                }
                "active_products" => "No puedes desactivar una subcategoría con productos activos.",
                "active_subcategories" => {
                    "No puedes desactivar una categoría con subcategorías activas."
                }
                "inactive_category" => "La categoría seleccionada debe existir y estar activa.",
                "FOREIGN KEY constraint failed" => "La categoría seleccionada no existe.",
                _ => "No se pudo completar la operación en la base de datos.",
            };

            return Self(description.into());
        }

        Self("No se pudo completar la operación en la base de datos.".into())
    }
}

pub type AppResult<T> = Result<T, Error>;
