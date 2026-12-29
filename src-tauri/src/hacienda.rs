use serde::Deserialize;
use std::time::Duration;

#[derive(Deserialize)]
struct Response {
    #[serde(rename = "nombre")]
    name: String,
}

#[tauri::command]
pub async fn lookup_identification(identification: String) -> Result<String, String> {
    if identification.len() != 9 || !identification.bytes().all(|b| b.is_ascii_digit()) {
        return Err("La cédula debe tener nueve dígitos.".into());
    }
    let response = reqwest::Client::builder()
        .timeout(Duration::from_secs(8))
        .build()
        .map_err(|_| "No se pudo iniciar la consulta a Hacienda.")?
        .get("https://api.hacienda.go.cr/fe/ae")
        .query(&[("identificacion", identification)])
        .send()
        .await
        .map_err(|_| "No se pudo consultar Hacienda. Completa los datos manualmente.")?
        .error_for_status()
        .map_err(|_| "Hacienda no encontró la identificación. Completa los datos manualmente.")?
        .json::<Response>()
        .await
        .map_err(|_| "La respuesta de Hacienda no contiene un nombre válido.")?;
    if response.name.trim().is_empty() {
        return Err("Hacienda no devolvió un nombre. Completa los datos manualmente.".into());
    }
    Ok(response.name)
}
