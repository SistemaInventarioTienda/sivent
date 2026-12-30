use super::{CustomerData, service::*};
use crate::{
    MIGRATIONS,
    db::{connection, migrations},
    users,
};
use rusqlite::Connection;

fn setup() -> Connection {
    let mut db = connection::abrir_en_memoria().unwrap();
    migrations::ejecutar(&mut db, MIGRATIONS).unwrap();
    db.execute_batch("INSERT INTO users VALUES (1,'123456789','Ana','Díaz','Pérez','ana@example.com','88888888','ana','hash','Administrador',1);
    INSERT INTO user_permission VALUES(1,'Clientes');
    INSERT INTO session VALUES(1,1,unixepoch()+3600,1,randomblob(32));").unwrap();
    users::restore(&db).unwrap();
    db
}

fn data() -> CustomerData {
    CustomerData {
        identification: "123456789".into(),
        name: " Ana ".into(),
        first_surname: "Díaz".into(),
        second_surname: "Pérez".into(),
        address: "Cariari".into(),
        phones: vec!["88888888".into(), "22222222".into()],
    }
}

#[test]
fn requires_current_permission_for_every_operation() {
    let db = setup();
    save(&db, None, data()).unwrap();
    db.execute("DELETE FROM user_permission", []).unwrap();
    assert!(list(&db).is_err());
    assert!(save(&db, None, data()).unwrap_err().0.contains("permiso"));
    assert!(save(&db, Some(1), data()).is_err());
    assert!(set_active(&db, 1, false).is_err());
    db.execute("DELETE FROM session", []).unwrap();
    assert!(matches!(list(&db),Err(e) if e.0.contains("sesión")));
}

#[test]
fn edits_contacts_and_restores_inactive_customer() {
    let db = setup();
    save(&db, None, data()).unwrap();
    let customer = list(&db).unwrap().pop().unwrap();
    assert_eq!(customer.data.name, "Ana");
    assert_eq!(customer.data.phones, data().phones);
    set_active(&db, customer.id, false).unwrap();
    let mut edit = data();
    edit.phones.remove(0);
    edit.address = "Limón".into();
    save(&db, Some(customer.id), edit).unwrap();
    let updated = list(&db).unwrap().pop().unwrap();
    assert!(!updated.active);
    assert_eq!(updated.data.address, "Limón");
    assert_eq!(updated.data.phones, ["22222222"]);
    set_active(&db, customer.id, true).unwrap();
    assert!(list(&db).unwrap()[0].active);
    assert!(set_active(&db, 99, true).is_err());
}

#[test]
fn conflicts_roll_back_the_entire_contact() {
    let db = setup();
    save(&db, None, data()).unwrap();
    assert!(save(&db, None, data()).unwrap_err().0.contains("cédula"));
    let mut other = data();
    other.identification = "987654321".into();
    assert!(save(&db, None, other).unwrap_err().0.contains("88888888"));
    assert_eq!(list(&db).unwrap().len(), 1);
    let mut other = data();
    other.identification = "987654321".into();
    other.phones = vec!["99999999".into()];
    save(&db, None, other).unwrap();
    let mut edit = data();
    edit.name = "Juan".into();
    edit.phones = vec!["11111111".into(), "99999999".into()];
    assert!(save(&db, Some(1), edit).is_err());
    let original = list(&db).unwrap().pop().unwrap();
    assert_eq!(original.data.name, "Ana");
    assert_eq!(original.data.phones, data().phones);
}

#[test]
fn rejects_invalid_fields() {
    let db = setup();
    for invalid in [
        CustomerData {
            identification: "12345678a".into(),
            ..data()
        },
        CustomerData {
            address: " ".into(),
            ..data()
        },
        CustomerData {
            first_surname: "Li".into(),
            ..data()
        },
        CustomerData {
            phones: vec![],
            ..data()
        },
        CustomerData {
            phones: vec!["1234567a".into()],
            ..data()
        },
        CustomerData {
            phones: vec!["12345678".into(); 2],
            ..data()
        },
    ] {
        assert!(save(&db, None, invalid).is_err());
    }
    assert!(list(&db).unwrap().is_empty());
}
