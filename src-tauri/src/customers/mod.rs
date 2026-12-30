pub mod commands;
mod repository;
mod service;
#[cfg(test)]
mod tests;

use serde::{Deserialize, Serialize};

#[derive(Deserialize, Serialize)]
pub struct CustomerData {
    pub identification: String,
    pub name: String,
    pub first_surname: String,
    pub second_surname: String,
    pub address: String,
    pub phones: Vec<String>,
}

#[derive(Serialize)]
pub struct Customer {
    pub id: i64,
    #[serde(flatten)]
    pub data: CustomerData,
    pub active: bool,
}
