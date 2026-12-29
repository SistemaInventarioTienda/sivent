use super::{Datos, Estado, Resultado, Usuario, servicio};
use crate::Bd;
use rusqlite::Connection;
use tauri::State;

fn ejecutar<T>(
    bd: State<'_, Bd>,
    f: impl FnOnce(&Connection) -> Resultado<T>,
) -> Result<T, String> {
    let db = bd.0.lock().map_err(|_| "Base de datos no disponible.")?;
    f(&db).map_err(|e| e.0)
}

#[tauri::command]
pub fn estado(bd: State<'_, Bd>) -> Result<Estado, String> {
    ejecutar(bd, servicio::estado)
}

#[tauri::command(async)]
pub fn login(
    bd: State<'_, Bd>,
    usuario: String,
    clave: String,
    recordar: bool,
) -> Result<Estado, String> {
    ejecutar(bd, |db| servicio::login(db, &usuario, &clave, recordar))
}

#[tauri::command]
pub fn salir(bd: State<'_, Bd>) -> Result<(), String> {
    ejecutar(bd, servicio::salir)
}

#[tauri::command]
pub fn listar(bd: State<'_, Bd>) -> Result<Vec<Usuario>, String> {
    ejecutar(bd, servicio::listar)
}

#[tauri::command(async)]
pub fn crear(bd: State<'_, Bd>, datos: Datos, clave: String, inicial: bool) -> Result<(), String> {
    ejecutar(bd, |db| servicio::crear(db, datos, &clave, inicial))
}

#[tauri::command]
pub fn editar(bd: State<'_, Bd>, id: i64, datos: Datos) -> Result<(), String> {
    ejecutar(bd, |db| servicio::editar(db, id, datos))
}

#[tauri::command]
pub fn permisos(bd: State<'_, Bd>, id: i64, lista: Vec<String>) -> Result<(), String> {
    ejecutar(bd, |db| servicio::permisos(db, id, lista))
}

#[tauri::command(async)]
pub fn cambiar_clave(bd: State<'_, Bd>, actual: String, nueva: String) -> Result<(), String> {
    ejecutar(bd, |db| servicio::cambiar_clave(db, &actual, &nueva))
}
