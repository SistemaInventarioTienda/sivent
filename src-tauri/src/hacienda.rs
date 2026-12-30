use serde::Deserialize;
use std::time::Duration;

#[derive(Deserialize)]
struct Respuesta {
    nombre: String,
}

#[tauri::command]
pub async fn consultar_identificacion(identificacion: String) -> Result<String, String> {
    if identificacion.len() != 9 || !identificacion.bytes().all(|b| b.is_ascii_digit()) {
        return Err("La cédula debe tener nueve dígitos.".into());
    }
    let respuesta = reqwest::Client::builder()
        .timeout(Duration::from_secs(8))
        .build()
        .map_err(|_| "No se pudo iniciar la consulta a Hacienda.")?
        .get("https://api.hacienda.go.cr/fe/ae")
        .query(&[("identificacion", identificacion)])
        .send()
        .await
        .map_err(|_| "No se pudo consultar Hacienda. Completa los datos manualmente.")?
        .error_for_status()
        .map_err(|_| "Hacienda no encontró la identificación. Completa los datos manualmente.")?
        .json::<Respuesta>()
        .await
        .map_err(|_| "La respuesta de Hacienda no contiene un nombre válido.")?;
    if respuesta.nombre.trim().is_empty() {
        return Err("Hacienda no devolvió un nombre. Completa los datos manualmente.".into());
    }
    Ok(respuesta.nombre)
}
