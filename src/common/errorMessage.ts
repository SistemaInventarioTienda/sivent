export function errorMessage(error: unknown) {
  return typeof error === "string"
    ? error
    : "No se pudo conectar con SIVENT. Abre la aplicación de escritorio.";
}
