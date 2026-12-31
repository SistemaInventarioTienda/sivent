CREATE TABLE customers (
    id INTEGER PRIMARY KEY,
    identification TEXT NOT NULL UNIQUE CHECK (length(identification) = 9 AND identification NOT GLOB '*[^0-9]*'),
    name TEXT NOT NULL,
    first_surname TEXT NOT NULL,
    second_surname TEXT NOT NULL,
    address TEXT NOT NULL CHECK (trim(address) <> ''),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE customer_phones (
    id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    phone TEXT NOT NULL UNIQUE CHECK (length(phone) = 8 AND phone NOT GLOB '*[^0-9]*')
);
CREATE INDEX customer_phones_by_customer ON customer_phones(customer_id);
