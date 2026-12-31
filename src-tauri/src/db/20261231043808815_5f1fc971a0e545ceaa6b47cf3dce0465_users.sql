CREATE TABLE roles (
    name TEXT PRIMARY KEY NOT NULL
);

INSERT INTO roles VALUES ('Administrador');

INSERT INTO roles VALUES ('Vendedor');

CREATE TABLE "users" (
    id INTEGER PRIMARY KEY,
    identification TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    first_surname TEXT NOT NULL,
    second_surname TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL REFERENCES roles(name),
    active INTEGER NOT NULL CHECK (active IN (0,1)),
    CHECK (id <> 1 OR (active = 1 AND role = 'Administrador'))
);

CREATE TABLE "permissions" (
    module TEXT PRIMARY KEY NOT NULL
);

INSERT INTO permissions VALUES ('Usuarios');

INSERT INTO permissions VALUES ('Productos');

INSERT INTO permissions VALUES ('Categorías');

INSERT INTO permissions VALUES ('Proveedores');

INSERT INTO permissions VALUES ('Clientes');

INSERT INTO permissions VALUES ('Compras');

INSERT INTO permissions VALUES ('Ventas');

INSERT INTO permissions VALUES ('Reportes');

INSERT INTO permissions VALUES ('Transacciones');

INSERT INTO permissions VALUES ('Proformas');

INSERT INTO permissions VALUES ('Cierre de caja');

CREATE TABLE "user_permission" (
    user_id INTEGER NOT NULL REFERENCES "users"(id),
    module TEXT NOT NULL REFERENCES "permissions"(module),
    PRIMARY KEY (user_id, module)
);

CREATE TABLE "session" (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    user_id INTEGER NOT NULL REFERENCES "users"(id),
    expires_at INTEGER NOT NULL,
    remember INTEGER NOT NULL,
    reference BLOB NOT NULL
);
