use super::*;
use crate::db::{connection, migrations};

fn base() -> Connection {
    let mut db = connection::abrir_en_memoria().unwrap();
    migrations::ejecutar(&mut db, crate::MIGRATIONS).unwrap();
    repo::restore(&db).unwrap();
    db
}

#[test]
fn preserves_existing_users_and_permissions_on_restart() {
    let mut db = connection::abrir_en_memoria().unwrap();
    migrations::ejecutar(&mut db, crate::MIGRATIONS).unwrap();
    db.execute_batch("INSERT INTO users VALUES
        (1,'123456789','Ana','Díaz','Pérez','ana@example.com','88888888','ana','hash','Administrador',1);
        INSERT INTO user_permission VALUES (1,'Usuarios');").unwrap();
    migrations::ejecutar(&mut db, crate::MIGRATIONS).unwrap();
    repo::restore(&db).unwrap();
    let users = repo::find(&db, Some(1)).unwrap();
    assert_eq!(users[0].data.username, "ana");
    assert_eq!(users[0].permissions, vec!["Usuarios"]);
}

#[test]
fn restores_only_remembered_sessions() {
    let db = base();
    create(&db, data(1), "prueba", true).unwrap();
    for remember in [false, true] {
        login(&db, "ana1", "prueba", remember).unwrap();
        db.execute_batch("DROP TABLE temp.local_session").unwrap();
        repo::restore(&db).unwrap();
        assert_eq!(state(&db).unwrap().account.is_some(), remember);
    }
}

fn data(n: u8) -> UserData {
    UserData {
        name: "Ana".into(),
        first_surname: "Díaz".into(),
        second_surname: "Pérez".into(),
        username: format!("ana{n}"),
        email: format!("ANA{n}@example.com"),
        identification: format!("12345678{n}"),
        phone: format!("8888888{n}"),
        active: true,
        role: "Vendedor".into(),
    }
}

#[test]
fn access_and_permissions() {
    let db = base();
    assert!(state(&db).unwrap().initial);
    assert!(list(&db).is_err());
    assert!(create(&db, data(2), "prueba", false).is_err());
    create(&db, data(1), "prueba", true).unwrap();
    assert!(create(&db, data(2), "prueba", true).is_err());
    assert!(login(&db, "ana1", "incorrecta", false).is_err());
    let admin = login(&db, "ana1", "prueba", true).unwrap().account.unwrap();
    assert_eq!(admin.data.role, "Administrador");
    assert_eq!(admin.data.email, "ana1@example.com");
    assert!(
        edit(
            &db,
            1,
            UserData {
                active: false,
                ..admin.data
            }
        )
        .is_err()
    );
    assert!(permissions(&db, 1, vec![]).is_err());
    create(&db, data(2), "prueba", false).unwrap();
    assert!(
        edit(
            &db,
            2,
            UserData {
                email: data(1).email,
                ..data(2)
            }
        )
        .is_err()
    );
    edit(
        &db,
        2,
        UserData {
            active: false,
            ..data(2)
        },
    )
    .unwrap();
    assert!(login(&db, "ana2", "prueba", false).is_err());
    edit(&db, 2, data(2)).unwrap();
    logout(&db).unwrap();
    assert!(state(&db).unwrap().account.is_none());
    login(&db, "ana2", "prueba", false).unwrap();
    assert!(list(&db).is_err());
    assert!(permissions(&db, 2, vec!["Usuarios".into()]).is_err());
    login(&db, "ana1", "prueba", true).unwrap();
    permissions(&db, 2, vec!["Usuarios".into()]).unwrap();
    assert!(permissions(&db, 2, vec!["inválido".into()]).is_err());
    login(&db, "ana2", "prueba", false).unwrap();
    assert_eq!(list(&db).unwrap().len(), 2);
    assert!(
        edit(
            &db,
            2,
            UserData {
                active: false,
                ..data(2)
            }
        )
        .is_err()
    );
}

#[test]
fn password_and_expiration() {
    let db = base();
    assert!(create(&db, data(1), "corta", true).is_err());
    assert!(
        create(
            &db,
            UserData {
                identification: "1".into(),
                ..data(1)
            },
            "prueba",
            true
        )
        .is_err()
    );
    create(&db, data(1), "prueba", true).unwrap();
    login(&db, "ana1", "prueba", false).unwrap();
    assert!(change_password(&db, "incorrecta", "distinta").is_err());
    change_password(&db, "prueba", "distinta").unwrap();
    logout(&db).unwrap();
    assert!(login(&db, "ana1", "prueba", false).is_err());
    login(&db, "ana1", "distinta", true).unwrap();
    db.execute("UPDATE session SET expires_at=0", []).unwrap();
    assert!(list(&db).is_err());
}

#[test]
fn shared_module_permissions() {
    let db = base();

    assert!(crate::users::require_permission(&db, "Categorías").is_err());

    create(&db, data(1), "prueba", true).unwrap();
    login(&db, "ana1", "prueba", false).unwrap();

    assert_eq!(
        crate::users::require_permission(&db, "Categorías").unwrap(),
        1
    );

    create(&db, data(2), "prueba", false).unwrap();
    login(&db, "ana2", "prueba", false).unwrap();

    assert!(crate::users::require_permission(&db, "Categorías").is_err());

    login(&db, "ana1", "prueba", false).unwrap();
    permissions(&db, 2, vec!["Categorías".into()]).unwrap();

    login(&db, "ana2", "prueba", false).unwrap();

    assert_eq!(
        crate::users::require_permission(&db, "Categorías").unwrap(),
        2
    );

    assert!(crate::users::require_permission(&db, "Usuarios").is_err());

    logout(&db).unwrap();

    assert!(crate::users::require_permission(&db, "Categorías").is_err());
}
