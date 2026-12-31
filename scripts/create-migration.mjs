import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const name = process.argv[2];
if (!name || !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(name) || process.argv.length !== 3) {
  console.error("Uso: pnpm migration:create <nombre_en_minusculas_con_guiones_bajos>");
  process.exit(1);
}
const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "");
const id = randomUUID().replaceAll("-", "");
const filename = `${timestamp}_${id}_${name}.sql`;
const path = resolve("src-tauri", "src", "db", filename);
await writeFile(path, "-- Escribe aquí la migración SQL.\n", { flag: "wx" });
console.log(`Migración creada: ${path}`);
