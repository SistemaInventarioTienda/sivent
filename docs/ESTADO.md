# SIVENT — Estado del proyecto y hoja de ruta

> Actualizado: 2026-12-28
> Repo: `github.com/SistemaInventarioTienda/sivent` · Local: `~/Documentos/proyectos-mios/sivent`
> Repo histórico (especificación de dominio): `~/Documentos/proyectos-php/SistemaInventarioTienda`

## 1. Qué es SIVENT

Sistema de Inventario para Tienda. Aplicación de **escritorio** para gestión de
inventario, ventas y caja de tiendas pequeñas. Nació como proyecto universitario
(usado en una tienda real en Cariari, Limón, Costa Rica); ese sistema quedó sin
mantenimiento y **no hay datos en producción que migrar**. Hoy se reconstruye
desde cero con dos objetivos: portafolio/aprendizaje del equipo y, eventualmente,
producto real.

El sistema anterior era **Electron + React 18 (CRA) + Node/Express + Sequelize + MySQL**
(no PHP, pese al nombre de la carpeta del repo viejo).

**Equipo:** Aaron Matarrita, Daniel Briones, Josue Porras, Yeiler Montes.
~5 h por persona los fines de semana, con uso intensivo de IA.
Mayoría Linux, un macOS, todos con acceso a Windows. VS Code en todos.
Cero experiencia previa en Rust: aprenderlo es parte del objetivo.

## 2. Decisiones cerradas

| Área              | Decisión                                                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Escritorio        | Tauri 2 (núcleo Rust, webview nativo por SO)                                                                                  |
| Backend/núcleo    | Rust síncrono con `rusqlite` (sin async/tokio al inicio)                                                                      |
| Base de datos     | SQLite embebida (archivo local; backup = copiar archivo)                                                                      |
| Frontend          | React 19 + TypeScript estricto + Vite · MUI como única librería UI (cuando llegue la UI)                                      |
| Sin Docker        | App de escritorio nativa + BD embebida no encajan en contenedores; Docker volverá si algún día hay servidor de sincronización |
| Paquetería        | pnpm (único gestor), versión pineada en `packageManager` + `.npmrc`                                                           |
| Calidad JS/TS     | oxlint + oxfmt + `tsc --noEmit` + Vitest                                                                                      |
| Calidad Rust      | `cargo fmt` + `cargo clippy -D warnings` + `cargo test`                                                                       |
| Pre-commit        | husky + lint-staged (globs separados: oxlint solo JS/TS)                                                                      |
| Arquitectura Rust | comandos Tauri (IPC) → servicios (negocio) → repositorios (rusqlite) → SQLite                                                 |
| Git               | monorepo · trunk-based: ramas `feat/fix/chore` · PR con 1 aprobación · squash merge · Conventional Commits                    |
| Identidad         | app `SIVENT` · identifier `com.sistemainventariotienda.sivent`                                                                |
| Repo viejo        | Es **especificación de dominio**, no código a copiar                                                                          |
| Visibilidad       | Repo **público** (2026-12-24): Actions ilimitado, rulesets, seguridad gratis, portafolio visible                              |
| CI                | GitHub Actions: jobs `frontend` y `rust` obligatorios en cada PR (2026-12-28)                                                 |

## 3. Avance de infraestructura (bloques)

| Bloque | Contenido                                                       | Estado                                                                                                      |
| ------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1      | Scaffold Tauri + toolchains + VS Code + repo                    | ✅ Completo (PR inicial + fixes posteriores)                                                                |
| 2      | Capa de calidad: oxc, Vitest, test Rust, hooks                  | ✅ Completo — PR #1 mergeado                                                                                |
| 3      | Gobernanza: templates, Dependabot, licencia, README, protección | ✅ Completo — PR #2 + PR #4 mergeados · configuración GitHub aplicada · checks obligatorios activos         |
| 4      | CI: `ci.yml` con checks obligatorios                            | ✅ Completo — mergeado dentro del PR #4 (2026-12-28) · jobs verdes en `main` · checks conectados al ruleset |
| 5      | Release: `release.yml` + walking skeleton con SQLite            | ⬜ Pendiente = aceptación final de infra (módulo de usuarios propuesto como walking skeleton)               |

### Hecho y verificado

- Scaffold `create-tauri-app` (React + TS + pnpm), identidad SIVENT en
  `tauri.conf.json` (productName, título de ventana) e `index.html`.
- `rust-toolchain.toml` (stable + rustfmt/clippy), `.nvmrc` (26),
  `packageManager: pnpm@12.30.1`, `.npmrc` con `manage-package-manager-versions=true`.
- `.vscode/` (extensiones + settings) **trackeado en git** (negaciones en `.gitignore`).
- `.oxlintrc.json`: plugins react/react-hooks/typescript/unicorn/oxc;
  `correctness: error`, `suspicious: warn`; `no-explicit-any: error`;
  `react-in-jsx-scope: off` (runtime automático de JSX).
- `.oxfmtrc.json`: printWidth 100; ignora dist, coverage, src-tauri, pnpm-lock.
- Vitest: `vitest.config.ts` (jsdom), `src/test/setup.ts` con **cleanup explícito
  (`afterEach(cleanup)`)**, `src/App.test.tsx` (2 tests).
- Test Rust de `greet` en `src-tauri/src/lib.rs` (patrón: lógica testeable fuera del comando).
- Scripts: `pnpm check` (portón frontend), `pnpm rust:fmt|rust:lint|rust:test`.
- husky + `.lintstagedrc.json` corregido (oxlint solo recibe JS/TS; oxfmt el resto;
  rustfmt edition 2024 para `.rs`).
- `.github/`: template de PR, formularios de issue (bug/feature), `dependabot.yml`
  (npm + cargo + github-actions, semanal lunes, grupo de dev-deps).
- `LICENSE` MIT + README real de setup y flujo.
- **Configuración de GitHub aplicada el 2026-12-24 (vía API):** repo público;
  solo squash merge + auto-delete de ramas; ruleset `proteccion-main` activo
  (PR + 1 aprobación, dismiss stale approvals, historia lineal, sin force-push
  ni borrado, sin bypass); Dependabot alerts + security updates; secret scanning
  - push protection.
- **CI verificado el 2026-12-28:** `ci.yml` corrió en el PR #4 y en el push a `main`
  del merge: jobs `frontend` (17 s) y `rust` (3.5 min, caché caliente) verdes.
  El ruleset ahora exige `frontend` + `rust` con política estricta (rama al día con `main`).
- **Rustup instalado en la máquina de Yeiler (2026-12-26):** rustup 1.29.4 +
  rustc 1.101.0; `rust-toolchain.toml` ya se respeta.
- **Verificado el 2026-12-24:** `pnpm check` verde (typecheck, lint, formato, 2 tests);
  `cargo test` 1 passed; `cargo clippy --all-targets -D warnings` limpio.

### Fixes aplicados durante el camino (lecciones)

1. RTL no auto-limpia sin `afterEach` global → cleanup explícito en setup.
2. `react-in-jsx-scope` es falso positivo con runtime automático → regla off.
3. Newline final obligatorio (oxfmt) → settings de VS Code que lo insertan.
4. Node ≥25 **ya no trae corepack** → pin de pnpm a mano + `.npmrc`; instalador oficial de pnpm.
5. pnpm de sistema sin binario nativo → reinstalación oficial + symlink en
   `~/.local/bin/pnpm` (funciona en cualquier terminal, vieja o nueva).
6. lint-staged: oxlint falla si recibe archivos no-JS → globs separados.
7. `edition = "2026"` no existe (ciclo 2015/2018/2021/2024/2027) → corregido a 2024
   (mergeado en PR #4).
8. Copiar siempre **bloques de código crudos** del chat, no el markdown renderizado
   (el README se mutiló así una vez).
9. Las terminales abiertas antes de un cambio de PATH/rc no se actualizan solas.

## 4. Pendiente inmediato (aceptación de infra)

- [x] Push de `fix/edicion-rust-y-docs` → PR #4 aprobado y squash mergeado (2026-12-28).
- [x] CI en cada PR + checks `frontend`/`rust` conectados como obligatorios.
- [ ] Prueba de fuego: push directo a `main` debe ser rechazado:

```bash
git commit --allow-empty -m "chore: prueba de proteccion (debe rechazarse)"
git push origin main        # debe fallar por el ruleset
git reset --hard origin/main
```

- [ ] Cada miembro: clonar y quedar desarrollando en <30 min siguiendo el README.
- [ ] PR #3 (TypeScript 6→7, major): rebase hecho, CI verde (2026-12-28); revisar en
      equipo con calma, sin auto-merge.

## 5. Decisiones abiertas

1. **Rustup en el resto del equipo.** Yeiler ya migró (✅ 2026-12-26). Estándar:
   rustup (en Arch: remover el paquete `rust` e instalar rustup; requiere sudo).
   El CI usa rustup (dtolnay/rust-toolchain), así que la versión queda garantizada
   en los checks aunque alguna máquina local se desvíe.
2. **Pinear versión exacta de Rust** en `rust-toolchain.toml` al preparar el primer
   release (hoy `stable`, aceptable en fase de aprendizaje).
3. **Decisiones de dominio (§10 de la spec):** 10 puntos para revisar en equipo —
   SINPE en el total del cierre, arqueo en el MVP, ventanas de tiempo (8 d/30 min/24 h),
   pago mixto, límite de crédito, modelo de permisos, fase de Hacienda y correos,
   marcado de proforma convertida, tipos de movimiento del kardex.
4. **Módulo de usuarios (primer módulo propuesto):** 6 decisiones técnicas pendientes
   de OK — orden infra→usuarios · migraciones (`PRAGMA user_version` a mano vs
   `refinery`) · hash (argon2id vs bcrypt) · "recordarme" fuera del MVP · bootstrap
   del primer admin por asistente de primera ejecución · permisos booleanos por usuario.

## 6. Bloques de infraestructura restantes

### Bloque 4 — CI ✅ COMPLETO (2026-12-28)

- `ci.yml` mergeado dentro del PR #4 (no hubo rama separada). Jobs `frontend`
  (pnpm/action-setup@v6 + setup-node@v7 con `.nvmrc` y caché → install frozen →
  typecheck/lint/fmt:check/test) y `rust` (deps WebKit/GTK de Tauri →
  dtolnay/rust-toolchain@stable + Swatinem/rust-cache@v2 → fmt --check,
  clippy -D warnings, test) en ubuntu-latest, en cada PR y push a `main`;
  concurrency con cancelación; permisos `contents: read`.
- Checks conectados al ruleset `proteccion-main` (id 30434787) vía API.
- Nota: el job `github_actions` de Dependabot falló antes del merge por no encontrar
  workflows (`dependency_file_not_found`); inocuo, se resuelve solo en la siguiente corrida.

### Bloque 5 — Release + walking skeleton (aceptación de infra)

- Walking skeleton propuesto: **módulo de usuarios** (§7) — atraviesa todas las capas
  (comando→servicio→repositorio→SQLite→UI) sin lógica de negocio compleja.
- `release.yml` en tags `v*`: `tauri-apps/tauri-action`, matriz Windows + Linux
  (+ macOS según decisión de minutos), instaladores en GitHub Releases.
- Checklist de aceptación: ventana abre en los 3 SO · comando→servicio→SQLite→UI ·
  tests en ambos lados · CI verde · push directo rechazado · instalador de Windows
  probado en Windows real/VM · README setup <30 min.

## 7. Hoja de ruta de producto

- **Bloque 0 — dominio ✅ (2026-12-24/28):** especificación extraída del repo viejo →
  `docs/ESPECIFICACION-DOMINIO.md` (12 secciones: modelo de datos, máquinas de estado,
  reglas por módulo, validaciones CR, 14 correcciones obligatorias al legacy,
  10 decisiones abiertas). Fuentes: dump SQL (25 tablas + 13 SPs), backend/frontend,
  casos de prueba y minutas de los 5 sprints, `faltantes.txt`.
- **Primer módulo propuesto: usuarios/registro** (walking skeleton). Bloques:
  U1 cimiento de BD (rusqlite bundled, `Mutex<Connection>`, pragmas WAL/FK, runner de
  migraciones, tests en memoria) · U2 esquema y lógica de usuarios (argon2, validaciones
  CR, repositorio+servicios) · U3 comandos Tauri + sesión + bootstrap del primer admin ·
  U4 pantallas (login, lista, registro). Pendiente de las 6 decisiones de §5.
- **MVP:** usuarios/roles/permisos por módulo · productos/categorías/subcategorías +
  código de barras · venta contado + kardex · cierre de caja.
- **Fase 2:** proveedores + compras · clientes + crédito · proformas.
- **Fase 3 (producto real):** reportes PDF/Excel · integración Hacienda · backups
  automáticos · instalador firmado + auto-actualización (updater de Tauri) · pulido.

## 8. Deuda y notas sueltas

- El PR #1 se mergeó con merge commit (no squash): historia pública, no se reescribe.
- El `ci.yml` viajó dentro del PR #4: el squash dejó un solo commit con fix + docs + CI.
- El `.zshrc` personal de Yeiler tiene errores previos (oh-my-zsh inexistente, typo
  `alia` en aliases): ruido de terminal ajeno al proyecto; limpiar cuando se quiera.
- Repo universitario: README pendiente de reescritura si se conserva como pieza de portafolio.
- Firma de instaladores y updater: fase de producto, no antes.

## 9. Comandos del día a día

```bash
pnpm install          # dependencias (pnpm usa la versión de packageManager)
pnpm tauri dev        # app de escritorio en desarrollo
pnpm check            # portón frontend: typecheck + lint + formato + tests
pnpm rust:test        # tests Rust
pnpm rust:lint        # clippy sin warnings
pnpm rust:fmt         # formatear Rust
pnpm fmt              # formatear frontend (primera pasada tras archivos nuevos)
```

## 10. Flujo de trabajo del equipo

1. Rama corta desde `main` actualizada: `feat/…`, `fix/…`, `chore/…`.
2. Commits con Conventional Commits; el pre-commit formatea y corrige solo lo tocado.
3. `pnpm check` + checks Rust en verde antes del PR.
4. PR con template · 1 aprobación de otro miembro · squash merge · rama borrada.
5. `main` siempre verde y protegida; nadie (ni admins) se salta las reglas.
6. IA en modo sugerencia por defecto: entrega código y ubicación exacta en chat;
   escrituras directas solo bajo petición explícita del equipo.
