pub mod commands;
mod repository;
pub use repository::restore;
mod service;
use crate::operation::AppResult;
pub(crate) use service::session;

use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct UserData {
    pub identification: String,
    pub name: String,
    pub first_surname: String,
    pub second_surname: String,
    pub phone: String,
    pub email: String,
    pub username: String,
    pub role: String,
    pub active: bool,
}

#[derive(Serialize)]
pub struct User {
    pub id: i64,
    #[serde(flatten)]
    pub data: UserData,
    pub permissions: Vec<String>,
}

#[derive(Serialize)]
pub struct AppState {
    pub initial: bool,
    pub account: Option<User>,
    pub modules: Vec<String>,
}
