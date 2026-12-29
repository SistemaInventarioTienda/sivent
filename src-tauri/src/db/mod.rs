//! Capa de base de datos: conexión, pragmas y migraciones.
//!
//! Patrón del proyecto: comandos Tauri → servicios → repositorios → SQLite.
//! Este módulo es el cimiento (U1); las tablas llegan en U2.
pub mod conexion;
pub mod error;
pub mod migraciones;
