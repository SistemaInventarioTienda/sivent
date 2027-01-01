use super::{Catalog, Classification, Product, ProductData};
use crate::operation::{AppResult, Error};
use rusqlite::{Connection, OptionalExtension, params};

pub fn list(db: &Connection) -> AppResult<Catalog> {
    let classifications = db
        .prepare(
            "SELECT s.id,s.name,c.id,c.name,s.active AND c.active
 FROM subcategories s JOIN categories c ON c.id=s.category_id ORDER BY c.name_key,s.name_key",
        )?
        .query_map([], |r| {
            Ok(Classification {
                id: r.get(0)?,
                name: r.get(1)?,
                category_id: r.get(2)?,
                category: r.get(3)?,
                active: r.get(4)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    let mut statement = db.prepare(
        "SELECT id, name, description, barcode, subcategory_id, purchase_cents,
                sale_cents, active, stock_hundredths, image IS NOT NULL
         FROM products ORDER BY name_key",
    )?;
    let products = statement
        .query_map([], |r| {
            Ok(Product {
                id: r.get(0)?,
                data: ProductData {
                    name: r.get(1)?,
                    description: r.get(2)?,
                    barcode: r.get(3)?,
                    subcategory_id: r.get(4)?,
                    purchase_cents: r.get(5)?,
                    sale_cents: r.get(6)?,
                    image: None,
                },
                active: r.get(7)?,
                stock_hundredths: r.get(8)?,
                has_image: r.get(9)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(Catalog {
        products,
        classifications,
    })
}

pub fn image(db: &Connection, id: i64) -> AppResult<Option<String>> {
    Ok(db.query_row("SELECT image FROM products WHERE id=?", [id], |r| r.get(0))?)
}

pub fn barcode_exists(db: &Connection, code: &str) -> AppResult<bool> {
    Ok(db.query_row(
        "SELECT EXISTS(SELECT 1 FROM products WHERE barcode=?)",
        [code],
        |r| r.get(0),
    )?)
}

fn check_classification(db: &Connection, id: i64) -> AppResult<()> {
    let valid: bool = db.query_row(
        "SELECT EXISTS(SELECT 1 FROM subcategories s JOIN categories c ON c.id=s.category_id
 WHERE s.id=? AND s.active AND c.active)",
        [id],
        |r| r.get(0),
    )?;
    if !valid {
        return Err("Selecciona una categoría y subcategoría activas.".into());
    }
    Ok(())
}

pub fn save(db: &Connection, user: i64, id: Option<i64>, data: &ProductData) -> AppResult<()> {
    check_classification(db, data.subcategory_id)?;
    let sql = if id.is_some() {
        "UPDATE products SET name=?1, name_key=?2, description=?3, barcode=?4,
             subcategory_id=?5, purchase_cents=?6, sale_cents=?7, image=?8,
             updated_by=?9, updated_at=unixepoch()
         WHERE id=?10"
    } else {
        "INSERT INTO products(name, name_key, description, barcode, subcategory_id,
             purchase_cents, sale_cents, image, created_by, id)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)"
    };
    let changed = db
        .execute(
            sql,
            params![
                data.name,
                data.name.to_lowercase(),
                data.description,
                data.barcode,
                data.subcategory_id,
                data.purchase_cents,
                data.sale_cents,
                data.image,
                user,
                id
            ],
        )
        .map_err(|err| match &err {
            rusqlite::Error::SqliteFailure(_, Some(m)) if m.ends_with("products.name_key") => {
                Error::from("Ya existe un producto con ese nombre.")
            }
            rusqlite::Error::SqliteFailure(_, Some(m)) if m.ends_with("products.barcode") => {
                Error::from("El código de barras ya está registrado.")
            }
            _ => err.into(),
        })?;
    if changed == 0 {
        return Err("El producto no existe.".into());
    }
    Ok(())
}

pub fn set_active(db: &Connection, user: i64, id: i64, active: bool) -> AppResult<()> {
    let (subcategory, stock): (i64, i64) = db
        .query_row(
            "SELECT subcategory_id,stock_hundredths FROM products WHERE id=?",
            [id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()?
        .ok_or("El producto no existe.")?;
    if active {
        check_classification(db, subcategory)?;
    } else if stock != 0 {
        return Err("No puedes desactivar un producto con existencias.".into());
    }
    db.execute(
        "UPDATE products SET active=?,updated_by=?,updated_at=unixepoch() WHERE id=?",
        params![active, user, id],
    )?;
    Ok(())
}
