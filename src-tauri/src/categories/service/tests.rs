use super::*;
use crate::db::{connection, migrations};

fn base() -> Connection {
    let mut db = connection::abrir_en_memoria().unwrap();

    migrations::ejecutar(&mut db, crate::MIGRATIONS).unwrap();

    db.execute_batch(
        "INSERT INTO users (
            id, identification, name, first_surname, second_surname,
            email, phone, username, password_hash, role, active
         ) VALUES (
            2, '123456789', 'Ana', 'Díaz', 'Pérez',
            'ana@example.com', '88888888', 'ana', 'hash', 'Vendedor', 1
         );

         INSERT INTO user_permission (user_id, module)
         VALUES (2, 'Categorías');

         INSERT INTO session (id, user_id, expires_at, remember, reference)
         VALUES (1, 2, unixepoch() + 3600, 1, randomblob(32));",
    )
    .unwrap();

    crate::users::restore(&db).unwrap();

    db
}

fn category_data(name: &str, active: bool) -> CategoryData {
    CategoryData {
        name: name.into(),
        active,
    }
}

fn subcategory_data(category_id: i64, name: &str, active: bool) -> SubcategoryData {
    SubcategoryData {
        category_id,
        name: name.into(),
        active,
    }
}

#[test]
fn category_operations() {
    let db = base();

    let id = create_category(&db, category_data("  Alimentos  ", true)).unwrap();

    let categories = list_categories(&db, None, None).unwrap();

    assert_eq!(categories.len(), 1);
    assert_eq!(categories[0].id, id);
    assert_eq!(categories[0].data.name, "Alimentos");
    assert!(categories[0].data.active);
    assert!(categories[0].created_at > 0);
    assert!(categories[0].updated_at.is_none());

    edit_category(&db, id, category_data("Alimentos básicos", true)).unwrap();

    let categories = list_categories(&db, Some("  ALIMENTOS  ".into()), Some(true)).unwrap();

    assert_eq!(categories.len(), 1);
    assert_eq!(categories[0].data.name, "Alimentos básicos");
    assert!(categories[0].updated_at.is_some());

    edit_category(&db, id, category_data("Alimentos básicos", false)).unwrap();

    assert!(list_categories(&db, None, Some(true)).unwrap().is_empty());
    assert_eq!(list_categories(&db, None, Some(false)).unwrap().len(), 1);

    edit_category(&db, id, category_data("Alimentos básicos", true)).unwrap();

    assert_eq!(list_categories(&db, None, Some(true)).unwrap().len(), 1);

    assert!(edit_category(&db, 999, category_data("Inexistente", true)).is_err());
}

#[test]
fn subcategory_operations() {
    let db = base();

    let food = create_category(&db, category_data("Alimentos", true)).unwrap();
    let drinks = create_category(&db, category_data("Bebidas", true)).unwrap();

    let grains = create_subcategory(&db, subcategory_data(food, "Granos básicos", true)).unwrap();

    create_subcategory(&db, subcategory_data(drinks, "Jugos", true)).unwrap();

    assert_eq!(list_subcategories(&db, None, None, None).unwrap().len(), 2);

    let subcategories =
        list_subcategories(&db, Some(food), Some("  BÁSICOS  ".into()), Some(true)).unwrap();

    assert_eq!(subcategories.len(), 1);
    assert_eq!(subcategories[0].id, grains);
    assert_eq!(subcategories[0].data.category_id, food);
    assert_eq!(subcategories[0].data.name, "Granos básicos");
    assert!(subcategories[0].created_at > 0);
    assert!(subcategories[0].updated_at.is_none());

    edit_subcategory(
        &db,
        grains,
        subcategory_data(food, "Granos naturales", false),
    )
    .unwrap();

    let subcategories = list_subcategories(&db, Some(food), None, Some(false)).unwrap();

    assert_eq!(subcategories.len(), 1);
    assert_eq!(subcategories[0].data.name, "Granos naturales");
    assert!(subcategories[0].updated_at.is_some());

    edit_subcategory(
        &db,
        grains,
        subcategory_data(food, "Granos naturales", true),
    )
    .unwrap();

    assert_eq!(
        list_subcategories(&db, Some(food), None, Some(true))
            .unwrap()
            .len(),
        1
    );

    assert!(edit_subcategory(&db, 999, subcategory_data(food, "Inexistente", true)).is_err());
}

#[test]
fn invalid_names_and_duplicates() {
    let db = base();

    let invalid_names = [
        String::new(),
        "  ".into(),
        "AB".into(),
        "A".repeat(101),
        "Nombre\ninválido".into(),
    ];

    for name in invalid_names {
        assert!(create_category(&db, category_data(&name, true)).is_err());
    }

    let food = create_category(&db, category_data("Alimentos", true)).unwrap();

    let drinks = create_category(&db, category_data("Bebidas", true)).unwrap();

    assert_eq!(
        create_category(&db, category_data("  ALIMENTOS  ", true))
            .unwrap_err()
            .0,
        "Ya existe una categoría con ese nombre."
    );

    assert!(edit_category(&db, drinks, category_data("ALIMENTOS", true)).is_err());

    for name in ["AB", "Granos 123", "Granos@", "Granos-básicos"] {
        assert!(create_subcategory(&db, subcategory_data(food, name, true)).is_err());
    }

    let grains = create_subcategory(&db, subcategory_data(food, "Granos básicos", true)).unwrap();

    let juices = create_subcategory(&db, subcategory_data(drinks, "Jugos", true)).unwrap();

    assert_eq!(
        create_subcategory(&db, subcategory_data(drinks, "GRANOS BÁSICOS", true))
            .unwrap_err()
            .0,
        "Ya existe una subcategoría con ese nombre."
    );

    assert!(
        edit_subcategory(
            &db,
            juices,
            subcategory_data(drinks, "Granos básicos", true)
        )
        .is_err()
    );

    edit_subcategory(&db, grains, subcategory_data(food, "GRANOS BÁSICOS", true)).unwrap();
}

#[test]
fn category_and_subcategory_dependencies() {
    let db = base();

    let food = create_category(&db, category_data("Alimentos", true)).unwrap();
    let drinks = create_category(&db, category_data("Bebidas", false)).unwrap();

    let grains = create_subcategory(&db, subcategory_data(food, "Granos", true)).unwrap();

    assert_eq!(
        edit_category(&db, food, category_data("Alimentos", false))
            .unwrap_err()
            .0,
        "No puedes desactivar una categoría con subcategorías activas."
    );

    assert!(create_subcategory(&db, subcategory_data(0, "Otro", true)).is_err());

    assert!(create_subcategory(&db, subcategory_data(999, "Otro", true)).is_err());

    assert!(create_subcategory(&db, subcategory_data(999, "Otro", false)).is_err());

    assert!(create_subcategory(&db, subcategory_data(drinks, "Jugos", true)).is_err());

    assert!(edit_subcategory(&db, grains, subcategory_data(drinks, "Granos", true)).is_err());

    edit_subcategory(&db, grains, subcategory_data(food, "Granos", false)).unwrap();

    edit_category(&db, food, category_data("Alimentos", false)).unwrap();

    assert!(edit_subcategory(&db, grains, subcategory_data(food, "Granos", true)).is_err());

    edit_category(&db, food, category_data("Alimentos", true)).unwrap();

    edit_subcategory(&db, grains, subcategory_data(food, "Granos", true)).unwrap();

    assert_eq!(
        list_subcategories(&db, Some(food), None, Some(true))
            .unwrap()
            .len(),
        1
    );
}

fn assert_access_denied(db: &Connection, expected: &str) {
    let results = [
        list_categories(db, None, None).map(|_| ()),
        create_category(db, category_data("Alimentos", true)).map(|_| ()),
        edit_category(db, 1, category_data("Alimentos", true)),
        list_subcategories(db, None, None, None).map(|_| ()),
        create_subcategory(db, subcategory_data(1, "Granos", true)).map(|_| ()),
        edit_subcategory(db, 1, subcategory_data(1, "Granos", true)),
    ];

    for result in results {
        assert_eq!(result.unwrap_err().0, expected);
    }
}

#[test]
fn category_permissions_and_session() {
    let db = base();

    assert!(list_categories(&db, None, None).is_ok());
    assert!(list_subcategories(&db, None, None, None).is_ok());

    db.execute(
        "DELETE FROM user_permission
         WHERE user_id = 2 AND module = 'Categorías'",
        [],
    )
    .unwrap();

    assert_access_denied(&db, "Sin permiso para administrar categorías.");

    db.execute(
        "INSERT INTO user_permission (user_id, module)
         VALUES (2, 'Categorías')",
        [],
    )
    .unwrap();

    assert!(list_categories(&db, None, None).is_ok());

    db.execute("UPDATE session SET expires_at = 0", []).unwrap();

    assert_access_denied(&db, "Inicia sesión de nuevo.");

    db.execute("DELETE FROM session", []).unwrap();

    assert_access_denied(&db, "Inicia sesión de nuevo.");
}
