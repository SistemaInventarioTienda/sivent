use super::{AppResult, Category, CategoryData, Subcategory, SubcategoryData};
use rusqlite::{Connection, params};

pub fn find_categories(
    db: &Connection,
    search: Option<&str>,
    active: Option<bool>,
) -> AppResult<Vec<Category>> {
    let mut query = db.prepare(
        "SELECT id, name, active, created_at, updated_at
         FROM categories
         WHERE (?1 IS NULL OR instr(name_key, ?1) > 0)
           AND (?2 IS NULL OR active = ?2)
         ORDER BY name_key, id",
    )?;

    Ok(query
        .query_map(params![search, active], |row| {
            Ok(Category {
                id: row.get(0)?,
                data: CategoryData {
                    name: row.get(1)?,
                    active: row.get(2)?,
                },
                created_at: row.get(3)?,
                updated_at: row.get(4)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?)
}

pub fn create_category(db: &Connection, data: &CategoryData, name_key: &str) -> AppResult<i64> {
    db.execute(
        "INSERT INTO categories (name, name_key, active)
         VALUES (?1, ?2, ?3)",
        params![data.name, name_key, data.active],
    )?;

    Ok(db.last_insert_rowid())
}

pub fn edit_category(
    db: &Connection,
    id: i64,
    data: &CategoryData,
    name_key: &str,
) -> AppResult<()> {
    let affected = db.execute(
        "UPDATE categories
         SET name = ?1,
             name_key = ?2,
             active = ?3,
             updated_at = unixepoch()
         WHERE id = ?4",
        params![data.name, name_key, data.active, id],
    )?;

    if affected == 0 {
        return Err("La categoría no existe.".into());
    }

    Ok(())
}

pub fn find_subcategories(
    db: &Connection,
    category_id: Option<i64>,
    search: Option<&str>,
    active: Option<bool>,
) -> AppResult<Vec<Subcategory>> {
    let mut query = db.prepare(
        "SELECT id, category_id, name, active, created_at, updated_at
         FROM subcategories
         WHERE (?1 IS NULL OR category_id = ?1)
           AND (?2 IS NULL OR instr(name_key, ?2) > 0)
           AND (?3 IS NULL OR active = ?3)
         ORDER BY name_key, id",
    )?;

    Ok(query
        .query_map(params![category_id, search, active], |row| {
            Ok(Subcategory {
                id: row.get(0)?,
                data: SubcategoryData {
                    category_id: row.get(1)?,
                    name: row.get(2)?,
                    active: row.get(3)?,
                },
                created_at: row.get(4)?,
                updated_at: row.get(5)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?)
}

pub fn create_subcategory(
    db: &Connection,
    data: &SubcategoryData,
    name_key: &str,
) -> AppResult<i64> {
    db.execute(
        "INSERT INTO subcategories (category_id, name, name_key, active)
         VALUES (?1, ?2, ?3, ?4)",
        params![data.category_id, data.name, name_key, data.active],
    )?;

    Ok(db.last_insert_rowid())
}

pub fn edit_subcategory(
    db: &Connection,
    id: i64,
    data: &SubcategoryData,
    name_key: &str,
) -> AppResult<()> {
    let affected = db.execute(
        "UPDATE subcategories
         SET category_id = ?1,
             name = ?2,
             name_key = ?3,
             active = ?4,
             updated_at = unixepoch()
         WHERE id = ?5",
        params![data.category_id, data.name, name_key, data.active, id],
    )?;

    if affected == 0 {
        return Err("La subcategoría no existe.".into());
    }

    Ok(())
}
