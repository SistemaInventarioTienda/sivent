CREATE TABLE roles (
    nombre TEXT PRIMARY KEY NOT NULL
);
INSERT INTO roles VALUES ('Administrador'), ('Vendedor');

CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY,
    cedula TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL,
    primero TEXT NOT NULL,
    segundo TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    telefono TEXT NOT NULL UNIQUE,
    usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
    clave_hash TEXT NOT NULL,
    rol TEXT NOT NULL REFERENCES roles(nombre),
    activo INTEGER NOT NULL CHECK (activo IN (0,1)),
    CHECK (id <> 1 OR (activo = 1 AND rol = 'Administrador'))
);

CREATE TABLE permisos (
    modulo TEXT PRIMARY KEY NOT NULL
);
INSERT INTO permisos VALUES ('Usuarios'), ('Productos'), ('Categorías'), ('Proveedores'),
    ('Clientes'), ('Compras'), ('Ventas'), ('Reportes'), ('Transacciones'),
    ('Proformas'), ('Cierre de caja');

CREATE TABLE usuario_permiso (
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    modulo TEXT NOT NULL REFERENCES permisos(modulo),
    PRIMARY KEY (usuario_id, modulo)
);

CREATE TABLE sesion (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    vence INTEGER NOT NULL,
    recordar INTEGER NOT NULL,
    referencia BLOB NOT NULL
);
