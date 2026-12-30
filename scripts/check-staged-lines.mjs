import { execFileSync } from "node:child_process";
import { extname } from "node:path";

const limite = 300;
const excluidos = new Set([".github", "docs", ".vscode"]);
const extensiones = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".rs",
  ".css",
  ".html",
  ".sql",
]);

try {
  const archivos = execFileSync(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    {
      encoding: "utf8",
    },
  )
    .split("\0")
    .filter(
      (archivo) =>
        !excluidos.has(archivo.split("/")[0]) && extensiones.has(extname(archivo).toLowerCase()),
    );

  let errores = false;
  for (const archivo of archivos) {
    const contenido = execFileSync("git", ["show", `:${archivo}`], { encoding: "utf8" });
    const lineas =
      contenido === "" ? 0 : contenido.split("\n").length - Number(contenido.endsWith("\n"));
    if (lineas > limite) {
      console.error(`${archivo}: ${lineas} líneas (máximo: ${limite}).`);
      errores = true;
    }
  }
  if (errores) {
    console.error("Divide los archivos que superan el límite antes de hacer el commit.");
    process.exitCode = 1;
  }
} catch (error) {
  console.error("No se pudieron validar los archivos preparados:", error.message);
  process.exitCode = 1;
}
