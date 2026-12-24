# SIVENT — Estado del proyecto y hoja de ruta

> Actualizado: 2026-12-24
> Repo: `github.com/SistemaInventarioTienda/sivent` · Local: `~/Documentos/proyectos-mios/sivent`
> Repo histórico (especificación de dominio): `~/Documentos/proyectos-php/SistemaInventarioTienda`

## 1. Qué es SIVENT

Sistema de Inventario para Tienda. Aplicación de **escritorio** para gestión de
inventario, ventas y caja de tiendas pequeñas. Nació como proyecto universitario
(usado en una tienda real en Cariari, Limón, Costa Rica); ese sistema quedó sin
mantenimiento y **no hay datos en producción que migrar**. Hoy se reconstruye
desde cero con dos objetivos: portafolio/aprendizaje del equipo y, eventualmente,
producto real.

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

## 3. Avance de infraestructura (bloques)

| Bloque | Contenido                                                       | Estado                                                                                              |
| ------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1      | Scaffold Tauri + toolchains + VS Code + repo                    | ✅ Completo (PR inicial + fixes posteriores)                                                        |
| 2      | Capa de calidad: oxc, Vitest, test Rust, hooks                  | ✅ Completo — PR #1 mergeado                                                                        |
| 3      | Gobernanza: templates, Dependabot, licencia, README, protección | 🟡 Código mergeado (PR #2, squash ✅); **falta configuración en GitHub y decisión público/privado** |
| 4      | CI: `ci.yml` con checks obligatorios                            | ⬜ Pendiente                                                                                        |
| 5      | Release: `release.yml` + walking skeleton con SQLite            | ⬜ Pendiente = aceptación final de infra                                                            |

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
   en rama `fix/edicion-rust-y-docs` (pendiente de PR).
8. Copiar siempre **bloques de código crudos** del chat, no el markdown renderizado
   (el README se mutiló así una vez).
9. Las terminales abiertas antes de un cambio de PATH/rc no se actualizan solas.

## 4. Pendiente inmediato (cerrar Bloque 3)

- [ ] Push de `fix/edicion-rust-y-docs` (commits: fix edition + este documento) →
      PR → aprobación de un compañero → squash merge. _(La sesión de IA no tiene
      permiso de push; lo hace Yeiler.)_
- [ ] **Decisión: repo público o privado** (ver §5).
- [ ] Settings → General → Pull Requests: solo squash merging;
      "Automatically delete head branches" activado. (Hoy: los 3 métodos permitidos.)
- [ ] Protección de `main`: - Repo **público**: Ruleset `proteccion-main` (PR + 1 aprobación, dismiss stale
      approvals, linear history, block force pushes, restrict deletions, bypass vacío). - Repo **privado** (plan free): los rulesets no están disponibles → usar
      **branch protection rules** clásicas con el mismo efecto. - Los _status checks_ obligatorios se conectan en el Bloque 4 (antes no existen).
- [ ] Seguridad: Dependabot alerts + security updates; secret scanning + push
      protection (gratis solo en repo público).
- [ ] Prueba de fuego: push directo a `main` debe ser rechazado.
- [ ] Cada miembro: clonar y quedar desarrollando en <30 min siguiendo el README.

## 5. Decisiones abiertas

1. **Público vs privado (recomendado: público).** El repo nació privado por defecto.
   Consecuencias de privado en plan free: sin rulesets (usar branch protection),
   2.000 min/mes de Actions con macOS a razón 10x, sin secret scanning/push protection,
   y el portafolio no se ve. Público: minutos ilimitados, rulesets, seguridad gratis
   y visibilidad. Si hay razón de peso para privado, se adapta el plan (ya contemplado arriba).
2. **Rustup en todas las máquinas.** La máquina de Yeiler usa Rust de sistema de Arch
   (1.100.1, pacman) y **no tiene rustup**: ahí `rust-toolchain.toml` se ignora.
   Estándar del equipo: rustup (en Arch: remover el paquete `rust` e instalar rustup;
   requiere sudo). Mientras tanto, edition 2024 funciona con el Rust de sistema.
3. **Pinear versión exacta de Rust** en `rust-toolchain.toml` al preparar el primer
   release (hoy `stable`, aceptable en fase de aprendizaje).

## 6. Próximos bloques de infraestructura

### Bloque 4 — CI (`ci.yml` en cada PR)

- Job frontend (ubuntu): pnpm/action-setup (lee `packageManager`) + setup-node con
  caché → `pnpm install --frozen-lockfile` → `typecheck`, `lint`, `fmt:check`, `test`.
- Job Rust (ubuntu): dependencias webkit2gtk de Tauri → dtolnay/rust-toolchain +
  Swatinem/rust-cache → `cargo fmt --check`, `clippy -D warnings`, `cargo test`.
- Conectar ambos jobs como status checks obligatorios de la protección de `main`.

### Bloque 5 — Release + walking skeleton (aceptación de infra)

- `rusqlite` + migraciones + primer comando real (tabla demo) con test Rust y test
  frontend que lo invoque (mock de `invoke`).
- `release.yml` en tags `v*`: `tauri-apps/tauri-action`, matriz Windows + Linux
  (+ macOS según decisión de minutos), instaladores en GitHub Releases.
- Checklist de aceptación: ventana abre en los 3 SO · comando→servicio→SQLite→UI ·
  tests en ambos lados · CI verde · push directo rechazado · instalador de Windows
  probado en Windows real/VM · README setup <30 min.

## 7. Hoja de ruta de producto (después de infra)

- **Bloque 0 (en paralelo):** Rust básico en equipo (The Book + Rustlings); extracción
  de la especificación de dominio desde el repo viejo (modelos, reglas de venta,
  crédito, cierre de caja, proformas; los ✅ de `faltantes.txt` son conocimiento ganado).
- **MVP:** usuarios/roles/permisos por módulo · productos/categorías/subcategorías +
  código de barras · venta contado + kardex · cierre de caja.
- **Fase 2:** proveedores + compras · clientes + crédito · proformas.
- **Fase 3 (producto real):** reportes PDF/Excel · integración Hacienda · backups
  automáticos · instalador firmado + auto-actualización (updater de Tauri) · pulido.

## 8. Deuda y notas sueltas

- El PR #1 se mergeó con merge commit (no squash): historia pública, no se reescribe.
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
