CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    image TEXT,
    barcode TEXT NOT NULL UNIQUE CHECK(length(barcode) BETWEEN 1 AND 64),
    subcategory_id INTEGER NOT NULL REFERENCES subcategories(id),
    purchase_cents INTEGER NOT NULL CHECK(purchase_cents > 0),
    sale_cents INTEGER NOT NULL CHECK(sale_cents > 0),
    stock_hundredths INTEGER NOT NULL DEFAULT 0 CHECK(stock_hundredths >= 0),
    active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
    created_by INTEGER NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_by INTEGER REFERENCES users(id),
    updated_at INTEGER,
    CHECK(active OR stock_hundredths = 0)
) STRICT;

CREATE INDEX products_subcategory ON products(subcategory_id);

CREATE TRIGGER prevent_subcategory_deactivation
BEFORE UPDATE OF active ON subcategories
WHEN NEW.active = 0 AND EXISTS (
    SELECT 1 FROM products WHERE subcategory_id = OLD.id AND active = 1
)
BEGIN
    SELECT RAISE(ABORT, 'active_products');
END;
