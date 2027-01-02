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
         VALUES (2, 'Productos');

         INSERT INTO session (id, user_id, expires_at, remember, reference)
         VALUES (1, 2, unixepoch() + 3600, 1, randomblob(32));",
    )
    .unwrap();

    db.execute_batch(
        "INSERT INTO categories(name,name_key) VALUES ('Fruta','fruta');
    INSERT INTO subcategories(category_id,name,name_key) VALUES (1,'Cítricos','cítricos');",
    )
    .unwrap();
    crate::users::restore(&db).unwrap();

    db
}
fn data() -> ProductData {
    ProductData {
        name: " Limón ".into(),
        description: "Por kilo".into(),
        barcode: "00123".into(),
        subcategory_id: 1,
        purchase_cents: 101,
        sale_cents: 259,
        image: None,
    }
}

#[test]
fn lifecycle() {
    let db = base();
    save(&db, None, data()).unwrap();
    let catalog = list(&db).unwrap();
    assert_eq!(catalog.classifications[0].category, "Fruta");
    let row = &catalog.products[0];
    assert_eq!(row.data.name, "Limón");
    assert_eq!(row.stock_hundredths, 0);
    assert_eq!(row.data.barcode, "00123");
    let mut edit = data();
    edit.sale_cents = 301;
    edit.barcode.clear();
    edit.image=Some("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=".into());
    save(&db, Some(row.id), edit).unwrap();
    assert!(image(&db, row.id).unwrap().is_some());
    let updated = &list(&db).unwrap().products[0];
    assert_eq!(updated.data.sale_cents, 301);
    assert_eq!(updated.data.barcode.len(), 13);
    assert!(repo::barcode_exists(&db, &updated.data.barcode).unwrap());
    assert!(!repo::barcode_exists(&db, &generate_barcode(&db).unwrap()).unwrap());
    set_active(&db, row.id, false).unwrap();
    assert!(!list(&db).unwrap().products[0].active);
    set_active(&db, row.id, true).unwrap();
    assert!(list(&db).unwrap().products[0].active);
}

#[test]
fn validation_and_dependencies() {
    let db = base();
    save(&db, None, data()).unwrap();
    for invalid in [
        ProductData {
            name: "LIMÓN".into(),
            barcode: "222".into(),
            ..data()
        },
        ProductData {
            name: "Otro".into(),
            ..data()
        },
    ] {
        let message = save(&db, None, invalid).unwrap_err().0;
        assert!(message.contains("Ya existe") || message.contains("ya está registrado"));
    }
    for invalid in [
        ProductData {
            name: " ".into(),
            ..data()
        },
        ProductData {
            purchase_cents: 0,
            ..data()
        },
        ProductData {
            sale_cents: -1,
            ..data()
        },
        ProductData {
            subcategory_id: 99,
            ..data()
        },
        ProductData {
            image: Some("bad".into()),
            ..data()
        },
    ] {
        assert!(save(&db, Some(1), invalid).is_err());
    }
    assert!(db.execute("UPDATE subcategories SET active=0", []).is_err());
    db.execute("UPDATE products SET stock_hundredths=125", [])
        .unwrap();
    assert!(set_active(&db, 1, false).is_err());
    db.execute("UPDATE products SET stock_hundredths=0", [])
        .unwrap();
    set_active(&db, 1, false).unwrap();
    db.execute("UPDATE subcategories SET active=0", []).unwrap();
    assert!(set_active(&db, 1, true).is_err());
    assert!(save(&db, Some(1), data()).is_err());
}

#[test]
fn permission_required() {
    let db = base();
    save(&db, None, data()).unwrap();
    db.execute("DELETE FROM user_permission", []).unwrap();
    assert!(list(&db).is_err());
    assert!(generate_barcode(&db).is_err());
    assert!(image(&db, 1).is_err());
    assert!(set_active(&db, 1, false).is_err());
    assert!(save(&db, Some(1), data()).is_err());
}
