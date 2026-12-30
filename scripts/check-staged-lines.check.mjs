import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const script = fileURLToPath(new URL("./check-staged-lines.mjs", import.meta.url));

test("valida el contenido preparado, el límite y las eliminaciones", () => {
  const dir = mkdtempSync(join(tmpdir(), "sivent-lineas-"));
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  const git = (...args) => execFileSync("git", args, { cwd: dir, env, stdio: "pipe" });
  const validar = () => spawnSync(process.execPath, [script], { cwd: dir, env, encoding: "utf8" });

  try {
    git("init");
    writeFileSync(join(dir, "ejemplo.ts"), "línea\n".repeat(300));
    git("add", "ejemplo.ts");
    writeFileSync(join(dir, "ejemplo.ts"), "línea\n".repeat(301));
    assert.equal(validar().status, 0, "usa el índice y acepta 300 líneas");
    git("add", "ejemplo.ts");
    const resultado = validar();
    assert.equal(resultado.status, 1);
    assert.match(resultado.stderr, /ejemplo\.ts: 301 líneas/);
    git("rm", "--cached", "ejemplo.ts");
    assert.equal(validar().status, 0);
    for (const carpeta of [".github", "docs", ".vscode"]) {
      mkdirSync(join(dir, carpeta));
      writeFileSync(join(dir, carpeta, "ejemplo.js"), "línea\n".repeat(301));
      git("add", `${carpeta}/ejemplo.js`);
    }
    assert.equal(validar().status, 0, "excluye las carpetas de documentación y configuración");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
