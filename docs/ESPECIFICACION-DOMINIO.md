# SIVENT — Especificación de dominio

> Extraída del sistema universitario (repo viejo) el 2026-12-24.
> Estado: **borrador para revisión del equipo**. Las decisiones pendientes están en §10.
> Fuentes: código backend/frontend, dump SQL 2026-03-12 (25 tablas + 13 procedimientos),
> casos de prueba y minutas de los 5 sprints, `docs/Faltantes/faltantes.txt`. Rutas en §12.

## 1. Contexto de negocio

- Cliente real: **Tienda Zair y Snayder**, Cariari, Limón, Costa Rica. Tienda pequeña,
  opera en **una sola computadora local** (sin servidor, sin presupuesto de infraestructura).
- El sistema anterior era **Electron + React 18 + Node/Express + MySQL** (no PHP, pese al
  nombre de la carpeta). Se desarrolló en 5 sprints Scrum (mar–may 2025) y quedó sin
  mantenimiento. No hay datos en producción que migrar.
- **Local-first confirmado por el cliente**: los reportes programados por correo se
  cancelaron explícitamente porque requieren un servicio siempre activo (Sprint 4).
- Moneda: **colones (CRC)**. IVA estándar: **13%**. Zona horaria: `America/Costa_Rica` (UTC−6).
- Identidad costarricense: cédula (9 dígitos, formato `X-XXXX-XXXX`), teléfonos de 8 dígitos,
  IBAN de 22 caracteres (`CR` + 2 verificadores + `0` + 18 dígitos), **Sinpe Móvil** como
  método de pago de uso diario.

## 2. Actores y permisos

- Roles de catálogo: **Administrador** (control total) y **Vendedor** (ventas y consultas).
- Los permisos reales son **por usuario, no por rol** (tabla puente usuario↔permiso).
  Módulos con permiso booleano: usuarios, productos, categorías, proveedores, clientes,
  compras, ventas, reportes, transacciones, proformas, cierre de caja. Dashboard siempre visible.
- Login por nombre de usuario + contraseña (bcrypt). Sesión JWT: **1 día**, o **30 días**
  con "recordarme". Registro de cuentas es **interno** (solo un usuario autenticado crea cuentas).
- Reglas de usuarios: nadie se auto-elimina; el admin raíz (ID 1) no se elimina; cambio de
  contraseña exige la actual y dispara **correo de alerta**; unicidad de username, correo,
  teléfono y cédula.
- ⚠️ En el legacy la autorización era **solo cosmética** (el middleware `authorize()` nunca
  se usó; varias rutas ni siquiera exigían login). **En SIVENT cada comando Tauri valida el
  permiso en Rust.** Esto es corrección obligatoria, no opcional.

## 3. Modelo de datos

Nombres propuestos para SIVENT (SQLite) con su origen legacy. Tipos nuevos marcados con ★.

| Entidad SIVENT                            | Tabla legacy                                  | Campos y restricciones clave                                                                                                                                                                        |
| ----------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `producto`                                | tsim_producto                                 | nombre, descripción, **código_barras UNIQUE** (autogenerado si vacío), imagen, precio_venta, precio_compra, **cantidad DECIMAL(10,2) inicial 0**, subcategoría FK, auditoría creado/actualizado_por |
| `categoria`                               | tsim_categoria                                | nombre UNIQUE (global), estado                                                                                                                                                                      |
| `subcategoria`                            | tsim_subcategoria                             | nombre UNIQUE global, **solo letras/espacios (incluye tildes y ñ)**, categoría FK                                                                                                                   |
| `cliente`                                 | tsit_cliente                                  | **cédula UNIQUE (9 dígitos)**, nombre + 2 apellidos (3–50, obligatorios), dirección obligatoria, foto                                                                                               |
| `telefono_cliente`                        | tsit_telefonocliente                          | 8 dígitos, **único globalmente entre clientes**, N por cliente                                                                                                                                      |
| `proveedor`                               | tsit_proveedor                                | identificador UNIQUE `SUP-{fecha}-{uuid8}`, nombre UNIQUE, tipo FK, qué_vende, **cuenta_iban UNIQUE** (formato CR), dirección                                                                       |
| `telefono_proveedor` / `correo_proveedor` | tsit_telefonoproveedor / tsit_correoproveedor | N por proveedor, teléfonos únicos globales                                                                                                                                                          |
| `tipo_proveedor`                          | tsim_tipoproveedor                            | Nacional, Internacional                                                                                                                                                                             |
| `usuario`                                 | tsit_usuario                                  | username UNIQUE, hash bcrypt, correo UNIQUE (minúscula), teléfono 8 dígitos, cédula UNIQUE, nombre + 2 apellidos, rol FK, estado                                                                    |
| `permiso` / `usuario_permiso`             | tsim_permiso / tsit_permisousuario            | catálogo de permisos por módulo; asignación por usuario (reemplazo total)                                                                                                                           |
| `config_tienda`                           | tsim_empresa                                  | nombre, teléfono, correo, dirección, eslogan (datos de tickets/proformas), **umbral_stock bajo (entero > 0, seed 10)**                                                                              |
| `venta`                                   | tsit_venta                                    | cliente FK **nullable** (venta anónima), fecha, método_pago, nota, tipo (contado/crédito), total, estado                                                                                            |
| `detalle_venta`                           | tsit_detalleventa                             | producto FK, precio_unitario, **% impuesto y % descuento por línea**, cantidad DECIMAL(10,2) ≥ 0.01                                                                                                 |
| `credito`                                 | tsit_credito                                  | venta FK (1:1), saldo_pendiente, fecha_vencimiento, fecha_ultimo_pago, estado                                                                                                                       |
| `abono`                                   | tsit_abono                                    | crédito FK, fecha, monto (0 < monto ≤ saldo)                                                                                                                                                        |
| `compra`                                  | tsit_compras                                  | proveedor FK, **fecha_compra (factura) vs fecha_entrada (recepción)**, total, método_pago, estado, auditoría                                                                                        |
| `detalle_compra`                          | tsit_detalles_compras                         | compra FK, producto FK (legacy usaba código de barras), precio_compra ≥ 1, cantidad > 0                                                                                                             |
| `transaccion`                             | tsit_transacciones                            | fecha, método_pago, monto ≥ 1, descripción, **tipo Ingreso/Egreso**, estado                                                                                                                         |
| `proforma`                                | tsit_proforma                                 | **código UNIQUE (ULID → Code128)**, fecha_creacion, **fecha_limite (validez)**, total, estado                                                                                                       |
| `detalle_proforma`                        | tsit_productos_proforma                       | proforma FK, producto FK, precio, impuesto, descuento (entero), cantidad                                                                                                                            |
| `notificacion`                            | tsit_notificaciones                           | producto FK, tipo STOCK_BAJO, cantidad, visto; **UNIQUE(producto, tipo)**                                                                                                                           |
| ★ `movimiento_inventario` (kardex)        | — no existía —                                | producto FK, tipo (compra/venta/anulación/ajuste), cantidad ±, referencia, fecha, usuario                                                                                                           |
| ★ `cierre_caja`                           | — no existía —                                | fecha, totales por concepto, efectivo_esperado, efectivo_contado, diferencia, usuario, documentos                                                                                                   |
| ★ `consecutivo`                           | FAC_consecutivos.json (archivo)               | serie FAC, año, último número (en BD, no en disco)                                                                                                                                                  |

**Dinero: céntimos enteros** (el legacy usaba `DOUBLE` — error que no repetimos).
**Cantidades: decimales (10,2)** — venta por peso/granel es posible (mínimo 0.01).

## 4. Máquinas de estado

### Venta

```
contado:  [nueva] ──► pagada (estado 1) ──► anulada (estado 2, ≤8 días, restaura stock)
crédito:  [nueva] ──► pendiente (estado 3) ──► pagada (saldo 0 vía abonos → estado 1)
                                   └────────► anulada (≤8 días; crédito → anulado)
```

- No se puede anular una venta a crédito **ya pagada** (saldo ≤ 0).
- Reportes/gráficas consideran válidas pagadas y pendientes (1 y 3).
- **El crédito no entra a caja hasta que se abona** (regla de recaudación central).

### Crédito

- Persistido: `1 activo con saldo · 0 pagado · 2 anulado`.
- Derivado para UI (no se guarda): saldo ≤ 0 → CANCELADO; hoy < vencimiento → ACTIVO;
  vencido → MOROSO. **Sin intereses, sin mora, sin límite de crédito por cliente.**

### Compra

- `activa → anulada`. ⚠️ Legacy no restauraba stock al anular (bug). SIVENT sí, en transacción.

### Proforma

- `vigente → vencida` (derivado: hoy > fecha_limite) `→ convertida a venta` (★ nuevo:
  el legacy no la marcaba) `| eliminada`. No reserva stock (es cotización).

### Transacción manual

- `activa → eliminada`, **editable/eliminable solo dentro de las primeras 24 h**.

### Catálogos (categorías, productos, clientes, proveedores, usuarios)

- `activo (1) ↔ inactivo (2)` — borrado lógico, reactivable.

## 5. Reglas de negocio por módulo

### 5.1 Venta

- **Fórmula por línea** (orden exacto):
  ```
  base      = cantidad × precio_unitario
  descuento = base × %descuento / 100
  IVA       = (base − descuento) × %impuesto / 100
  total     = base − descuento + IVA
  ```
  Descuentos e impuestos son **por línea**, porcentajes enteros (descuento).
- **Total siempre recalculado en el servidor** (el legacy confiaba el total al contado
  del frontend — bug). El estado se deriva del tipo de pago, no lo envía el cliente.
- Validaciones por línea: cantidad ≥ 0.01, precio > 0, **stock disponible ≥ cantidad**.
- Venta anónima permitida al contado; **crédito exige cliente identificado** (cédula).
- Crédito: crea registro con saldo = total, vencimiento del formulario (no fechas pasadas).
- **Anulación ≤ 8 días**, restaura stock en transacción, crédito asociado → anulado.
- Métodos de pago: **Efectivo, Sinpe Móvil, Tarjeta (crédito/débito), Transferencia
  bancaria, Cheque, Crédito, Pago mixto** (el mixto no tenía lógica real en legacy — §10).
- **Recibo PDF automático**: consecutivo `FAC-{año}-{7 dígitos}` con **reinicio anual**
  (migrar a tabla, no archivo JSON). Datos de la tienda desde config. Si el cliente tiene
  correo → se envía adjunto; si no → no se envía. Imprimible.
- Todo el flujo venta+detalle+stock+crédito+consecutivo debe ser **una transacción atómica**.

### 5.2 Crédito y abonos

- Abono: `0 < monto ≤ saldo_pendiente`; reduce saldo; actualiza fecha_ultimo_pago;
  saldo 0 → crédito pagado y venta pagada.
- **Corrección de abono solo ≤ 30 minutos** tras su registro (revierte el monto anterior
  y reaplica el nuevo, revalidando contra el saldo). No hay borrado de abonos.
- Los abonos suman al cierre de caja como ingresos del día en que se pagan.

### 5.3 Compras

- Proveedor por identificador; detalle por producto; precio_compra ≥ 1, cantidad > 0.
- `total = Σ precio × cantidad` (calculado en servidor). **Stock incrementado por línea.**
- fecha_compra (factura) puede ser distinta de fecha_entrada (recepción de mercadería).
- Atomicidad total (el legacy permitía éxito parcial por línea — bug).
- Anulación restaura stock (★ corrección).

### 5.4 Inventario, kardex y stock bajo

- Stock inicial del producto = 0; entra por compras; sale por ventas; ajustes manuales
  **con bitácora** (★ el legacy ajustaba sin auditoría).
- ★ **Kardex nuevo**: todo cambio de stock registra movimiento (tipo, cantidad ±,
  referencia, fecha, usuario). Es la base del reporte de inventario y de la auditoría.
- **Stock bajo**: cantidad < umbral configurable en config_tienda (seed 10). Notificación
  **única por producto** (se actualiza, no se duplica), con flag "visto"; se limpia cuando
  el stock se recupera. Badge de notificaciones activable/desactivable por usuario.
- En SIVENT las notificaciones se calculan al cambiar el stock (evento), no por polling
  de sockets cada 18 s (mecanismo legacy).

### 5.5 Cierre de caja

- Diario, **irreversible**, genera **PDF + Excel**.
- Fórmula legacy: `TOTAL = ventas(pagadas) + abonos − compras`.
  ⚠️ Defectos a corregir: excluía abonos de créditos ya pagados (el último abono desaparecía),
  y las transacciones SINPE se mostraban pero **no entraban al TOTAL** (§10 decisión).
- ★ Mejoras SIVENT: **persistir el cierre** con arqueo (efectivo esperado vs contado,
  sobrante/faltante), y snapshot de los movimientos incluidos.

### 5.6 Proformas

- Cotización con **fecha_limite ≥ hoy**; código propio ULID impreso como **Code128**;
  mismas líneas que una venta (precio, impuesto, descuento, cantidad). No reserva stock.
- Documento imprimible (PDF) con datos de la tienda, badge Válida/Vencida.
- **Conversión a venta**: hidrata el formulario de venta (cliente, nota, productos).
  ★ SIVENT: marcar la proforma como convertida y validar vigencia al convertir.

### 5.7 Transacciones manuales (caja chica / SINPE)

- Ingresos/egresos no asociados a ventas/compras: método, monto ≥ 1, descripción, tipo.
- **Edición/borrado solo < 24 h**; luego bloqueadas (flag visual de "ya no editable").

### 5.8 Clientes y proveedores (validaciones CR)

- Cliente: cédula 9 dígitos única; nombre + 2 apellidos obligatorios; dirección obligatoria;
  **teléfonos obligatorios al crear y únicos globalmente**; baja no debe dejar créditos
  pendientes huérfanos (★ validar).
- Proveedor: identificador autogenerado `SUP-…`; nombre único; tipo Nacional/Internacional;
  **IBAN CR `^CR\d{2}0\d{18}$` único** (la validación existía pero estaba comentada — bug);
  teléfonos y correos múltiples, únicos globalmente.
- **API Hacienda** (`https://api.hacienda.go.cr/fe/ae?identificacion=<cédula>`): autocompleta
  nombre/apellidos por cédula. **Si la API falla, los campos quedan editables a mano**
  (lección de faltantes.txt: nunca bloquear el sistema por una integración externa).

### 5.9 Productos y categorías

- Código de barras: si viene vacío se autogenera (`PROD` + timestamp + aleatorios),
  único entre productos activos. Imagen por producto (fallback si no hay).
- Categoría → subcategoría → producto. Select de subcategoría **deshabilitado hasta
  elegir categoría**; en edición se conserva la selección.
- Nombres de subcategoría: solo letras y espacios (tildes/ñ incluidas), únicos globales.
- Bajas deben verificar dependencias (★ el legacy dejaba huérfanos).

### 5.10 Reportes y dashboard

- **6 tipos de reporte** (PDF/Excel, rango de fechas, permiso de reportes):
  ComprasXProveedor · VentasXCliente · Transacciones · Productos · ProveedoresActivos ·
  ClientesCreditoActivo. Historial de reportes generados con re-descarga.
- El reporte de productos incluye columna en blanco **"U.Fis" → hoja de conteo físico**.
- Dashboard: **top 5 productos más vendidos** (barras), **ventas mensuales** (líneas),
  **stock vs vendido** por producto (filtro por categoría).
- Regla de recaudación mensual: **contado del mes + abonos recibidos en el mes**
  (★ corregir: el legacy atribuía los abonos al mes de la venta, no al del pago).
- Reportes programados por correo: **cancelados por el cliente** (local-first). No van al MVP.

### 5.11 Integraciones y periféricos

- **Escáner de barras HID** (pistola que teclea): buffer global que se resetea si pasan
  > 100 ms entre teclas (distingue escáner de tipeo humano); Enter dispara la búsqueda.
  > No debe interferir cuando el foco está en un input de texto.
- Correos (SMTP): recibo de venta y alerta de cambio de contraseña. Requiere configuración
  de cuenta (legacy: Gmail con app-password). Decisión de alcance en §10.
- Respaldo: el legacy hacía mysqldump al arrancar. En SIVENT: **copia del archivo SQLite**
  (backup = copiar archivo), manual al inicio y automático periódico (fase producto).

## 6. Validaciones transversales (resumen)

| Campo               | Regla                                                                      |
| ------------------- | -------------------------------------------------------------------------- |
| Cédula              | exactamente 9 dígitos (formato UI `X-XXXX-XXXX`), única por persona        |
| Teléfono CR         | exactamente 8 dígitos, único global entre clientes / entre proveedores     |
| Correo              | formato válido, ≤100, **siempre minúscula**, único                         |
| IBAN proveedor      | `CR` + 2 dígitos + `0` + 18 dígitos (22 chars), único                      |
| Nombres/apellidos   | 3–50 caracteres; subcategorías solo letras/espacios                        |
| Montos              | > 0 (céntimos enteros en SIVENT); abono ≤ saldo                            |
| Cantidades          | DECIMAL(10,2), mínimo 0.01 en ventas; > 0 en compras                       |
| Porcentajes         | impuesto ≥ 0, descuento ≥ 0 entero                                         |
| Fechas              | vencimiento de crédito y límite de proforma no pueden ser pasadas; hora CR |
| Username/contraseña | username ≥ 3 único; contraseña ≥ 6, hash bcrypt                            |

## 7. Convenciones del legacy que NO copiamos

- Dinero en `DOUBLE` → **céntimos enteros**.
- Estados inconsistentes (venta 1/3/2, crédito 1/0/2, proforma eliminada=0, compras
  ESTADO varchar) → **enums explícitos y unificados** en Rust.
- Fechas mezcladas (`getDateCR()` vs `new Date()` del servidor) → **todo en hora CR**.
- Claves de negocio engañosas (`ID_CLIENTE` recibía cédula; detalle de compra por código
  de barras) → **FKs por ID, cédula como campo único**.
- Consecutivo en archivo JSON → tabla en BD.
- Permisos decorativos → autorización real por comando.
- Sin transacciones en venta/stock → **atomicidad siempre**.

## 8. Defectos del legacy → correcciones obligatorias en SIVENT

1. Total de venta al contado confiado al frontend → recalcular siempre en Rust.
2. Estado de la venta enviado por el cliente → derivar del tipo de pago.
3. Venta sin transacción (stock con Promise.all) → transacción atómica completa.
4. Sin kardex ni auditoría de ajustes → tabla de movimientos obligatoria.
5. Anular compra no restauraba stock → restaurar.
6. Cierre de caja: abonos de créditos pagados excluidos, SINPE fuera del TOTAL,
   sin persistencia ni arqueo → corregir y persistir (§10 decide SINPE).
7. Búsqueda de ventas excluía ventas anónimas (INNER JOIN cliente) → LEFT JOIN.
8. Reporte de transacciones incluía eliminadas; clientes sin teléfono excluidos del
   reporte de crédito → filtros correctos.
9. Abonos atribuidos al mes de la venta en gráficas → mes del abono.
10. Autorización inexistente en backend → permiso verificado en cada comando.
11. Bajas sin verificar dependencias (categorías, clientes con crédito) → validar.
12. Validaciones comentadas (productos, IBAN, unicidad en update) → activas siempre.
13. Notificaciones por polling de sockets (18 s) → evento al cambiar stock.
14. `getSaleDetails` siempre 500; `Sp_SearchCredits` referenciaba columnas inexistentes;
    guarda de 8 días de compras invertida → reescribir limpio (no portar el bug).

## 9. Lo que preservamos tal cual (es el negocio real)

- Fórmula de línea con descuento e IVA por línea; cantidades fraccionarias; precios
  compra/venta separados.
- Venta anónima al contado; crédito exige cliente; saldo + vencimiento sin intereses;
  abonos parciales; **ventanas de corrección: abonos 30 min, transacciones 24 h,
  anulación de venta 8 días** (confirmar valores con el equipo, §10).
- Semántica "crédito no entra a caja hasta abonarse"; cierre diario irreversible PDF+Excel.
- Consecutivo `FAC-{año}-{7d}` con reinicio anual; recibo con datos de tienda/cliente.
- Catálogos: roles, permisos por usuario, tipos de proveedor, categorías→subcategorías.
- Identidad CR: cédula, teléfonos 8 dígitos únicos, IBAN CR, Sinpe Móvil, API Hacienda
  con fallback manual.
- Proformas con validez y Code128 convertibles a venta; umbral de stock bajo configurable;
  notificación única por producto con "visto".
- Usuarios: no auto-eliminación, admin raíz protegido, cambio de contraseña con verificación
  y correo de alerta, sesión persistente con "recordarme".

## 10. Decisiones abiertas para el equipo

1. **¿Las transacciones SINPE entran al TOTAL del cierre de caja?** El legacy las mostraba
   pero no las sumaba (probable bug). Recomendación: sí, sumando ingresos y restando egresos.
2. **Arqueo de caja** (efectivo esperado vs contado, diferencia): ¿entra al MVP?
   Recomendación: sí, es el corazón del cierre y el legacy no lo tenía.
3. **Ventanas de tiempo** (8 días / 30 min / 24 h): ¿se conservan? ¿configurables?
   Recomendación: conservar como constantes en Rust al inicio; configurar después.
4. **Pago mixto**: existía como opción pero sin lógica real. ¿Se implementa en fase 2
   (varios métodos por venta) o se elimina de la lista? Recomendación: fase 2.
5. **Límite de crédito por cliente**: el legacy no tenía. ¿Se agrega en fase 2?
   Recomendación: sí, configurable por cliente (opcional).
6. **Permisos**: ¿mantenemos booleanos por usuario (como legacy) o roles con permisos
   base + overrides? Recomendación MVP: permisos por usuario (simple, ya conocido).
7. **API Hacienda**: ¿MVP o fase 3? El legacy la usaba al registrar clientes/usuarios.
   Recomendación: fase 2 (el registro manual funciona sin ella; siempre con fallback).
8. **Correos (recibo + alerta contraseña)**: requieren SMTP configurado. ¿MVP con
   configuración opcional, o fase 3? Recomendación: fase 3 (local-first, sin dependencias).
9. **Proforma convertida**: ¿se marca y se bloquea re-conversión? Recomendación: sí.
10. **Kardex**: tipos de movimiento propuestos: compra, venta, anulación_venta,
    anulación_compra, ajuste_manual. ¿Faltan tipos (devolución, merma)? Decidir en bloque
    de diseño del MVP.

## 11. Trazabilidad con el roadmap

| Fase       | Módulos de esta spec                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MVP**    | §5.10 usuarios/permisos · §5.9 productos/categorías/barras · §5.1 venta contado + §5.4 kardex · §5.5 cierre de caja (con arqueo) · §5.11 escáner |
| **Fase 2** | §5.3 compras + proveedores · §5.8 clientes + §5.2 crédito/abonos · §5.6 proformas · §5.7 transacciones · Hacienda · pago mixto                   |
| **Fase 3** | §5.10 reportes PDF/Excel completos + dashboard · correos · backups automáticos · instalador firmado + updater                                    |

Nota: el orden legacy fue al revés (ventas primero, compras/crédito después, reportes al
final, notificaciones último). Nuestro MVP recorta a lo esencial de caja e inventario.

## 12. Fuentes (repo viejo)

Base: `~/Documentos/proyectos-php/SistemaInventarioTienda`

- Esquema + procedimientos + seeds: `backup/2026-03-12/scriptCompletoFinal.sql`
  (25 tablas, 13 SPs; el dump 2026-01-17 tiene las mismas tablas/SPs).
- Backend: `ProyectoIngenieria/backend/` — controllers (sale, credit, shopping,
  transaction, proforma, report ~2980 líneas, cashClosing, user, client, supplier,
  product, category, subcategory, notification, config, auth), `logic/`, `schemas/`
  (Zod), `middlewares/`, `libs/` (jwt, date, backup, barcode, encryptData),
  `utils/sendEmail.js`, `Socket/socket.js`, `tests/`.
- Frontend: `ProyectoIngenieria/frontend/` — `src/pages/` (18 pantallas),
  `src/hooks/useSaleForm.js` (cálculo y estado), `useBarcodeScanner.js`,
  `src/context/authPermissions.jsx`, `src/config/entities/*Config.js` (modelo de datos),
  `src/api/hacienda.js`, `src/constants/paymentOptions.js`.
- Documentos: `docs/documentacion/Sprint_1..5/` (planning, casos de prueba, reviews),
  `docs/Faltantes/faltantes.txt` (lecciones de UX y validaciones).
