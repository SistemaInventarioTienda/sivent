CREATE TABLE categories (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER,
    CHECK (length(trim(name)) BETWEEN 3 AND 100)
);

CREATE TABLE subcategories (
    id INTEGER PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER,
    CHECK (length(trim(name)) BETWEEN 3 AND 100)
);

CREATE INDEX idx_subcategories_category_id
    ON subcategories(category_id);

CREATE TRIGGER prevent_category_deactivation
BEFORE UPDATE OF active ON categories
WHEN NEW.active = 0
    AND EXISTS (
        SELECT 1
        FROM subcategories
        WHERE category_id = OLD.id
            AND active = 1
    )
BEGIN
    SELECT RAISE(ABORT, 'active_subcategories');
END;

CREATE TRIGGER validate_subcategory_parent_insert
BEFORE INSERT ON subcategories
WHEN NEW.active = 1
    AND NOT EXISTS (
        SELECT 1
        FROM categories
        WHERE id = NEW.category_id
            AND active = 1
    )
BEGIN
    SELECT RAISE(ABORT, 'inactive_category');
END;

CREATE TRIGGER validate_subcategory_parent_update
BEFORE UPDATE OF category_id, active ON subcategories
WHEN NEW.active = 1
    AND NOT EXISTS (
        SELECT 1
        FROM categories
        WHERE id = NEW.category_id
            AND active = 1
    )
BEGIN
    SELECT RAISE(ABORT, 'inactive_category');
END;