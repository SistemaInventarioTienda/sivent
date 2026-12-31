# SIVENT — Sistema de Inventario para Tienda

Aplicación de escritorio para gestión de inventario, ventas y caja de tiendas
pequeñas. Nació como proyecto universitario para una tienda real en Cariari,
Limón (Costa Rica), y hoy se reconstruye desde cero como producto.

## Stack

- **Escritorio:** Tauri 2 (núcleo en Rust)
- **Frontend:** React 19 + TypeScript + Vite
- **Base de datos:** SQLite (embebida, archivo local)
- **Calidad:** oxlint + oxfmt + Vitest · cargo fmt + clippy

## Requisitos

- Node.js LTS (ver `.nvmrc`)
- pnpm con el [instalador oficial](https://pnpm.io/installation) (la versión del proyecto se fija en `packageManager`)
- Rust vía [rustup](https://rustup.rs) (la versión se fija en `rust-toolchain.toml`)
- Dependencias de sistema por SO: [guía oficial de Tauri](https://v2.tauri.app/start/prerequisites/)

## Desarrollo

```bash
pnpm install
pnpm tauri dev
```

## Migraciones de base de datos

Crea una migración con `pnpm migration:create nombre_descriptivo` y escribe el SQL
en el archivo generado en `src-tauri/src/db`. El nombre incluye fecha UTC y un
identificador aleatorio; la aplicación descubre las migraciones al compilar y
registra cada archivo aplicado por su nombre. No renombres ni modifiques una
migración ya compartida: crea otra para cualquier cambio. Las migraciones se
aplican en orden de nombre, pero las pendientes también se aplican al cambiar
de rama. Evita dependencias entre migraciones creadas en ramas independientes.

Las bases creadas antes de estas migraciones requieren reiniciarse: cierra la
aplicación y respalda o elimina su archivo local `sivent.db` (y los archivos
`sivent.db-wal` y `sivent.db-shm` asociados). La aplicación creará una base nueva.
Esto elimina los datos de esa base.

## Calidad (debe pasar antes de todo PR)

```bash
pnpm check        # typecheck + lint + formato + tests frontend
pnpm rust:test    # tests Rust
pnpm rust:lint    # clippy sin warnings
```

## Flujo de trabajo

`main` protegida · ramas `feat/fix/chore` · PR con 1 aprobación · squash merge ·
[Conventional Commits](https://www.conventionalcommits.org).

El hook de pre-commit limita a 300 líneas físicas cada archivo de código preparado
para el commit (TypeScript, JavaScript, Rust, CSS, HTML y SQL). Cuenta también las
líneas vacías y los comentarios, después de aplicar el formato. Los archivos
existentes que excedan el límite deben dividirse cuando se incluyan en un commit.
Las carpetas `.github`, `docs` y `.vscode` se excluyen de la validación de líneas,
del lint y de la comprobación de formato.

## Licencia

[MIT](LICENSE)
